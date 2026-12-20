import http from 'node:http';
import type { AppConfig } from '../config.js';
import type { DockerAdapter, DockerContainerRaw, DockerEnv } from '../types.js';

export class SocketAdapter implements DockerAdapter {
  readonly kind = 'socket' as const;
  private socketPath: string | null = null;
  private tcpHost: string | null = null;
  private tcpPort = 2375;

  constructor(private readonly cfg: AppConfig) {
    const raw = cfg.dockerHost;
    if (raw.startsWith('tcp://')) {
      const u = new URL(raw.replace(/^tcp:\/\//, 'http://'));
      this.tcpHost = u.hostname;
      this.tcpPort = Number(u.port) || 2375;
    } else if (raw.startsWith('unix://')) {
      this.socketPath = raw.slice('unix://'.length);
    } else {
      this.socketPath = raw;
    }
  }

  private requestOptions(apiPath: string): http.RequestOptions {
    if (this.tcpHost) {
      return { host: this.tcpHost, port: this.tcpPort, path: apiPath, method: 'GET' };
    }
    return { socketPath: this.socketPath!, path: apiPath, method: 'GET' };
  }

  private requestBuffer(apiPath: string): Promise<{ status: number; body: Buffer }> {
    return new Promise((resolve, reject) => {
      const req = http.request(this.requestOptions(apiPath), (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode ?? 500, body: Buffer.concat(chunks) }));
      });
      req.on('error', reject);
      req.end();
    });
  }

  async listEnvs(): Promise<DockerEnv[]> {
    const urlHost = this.tcpHost ?? this.cfg.publicHost;
    return [{ id: 'local', name: 'local', urlHost }];
  }

  async listContainers(_envId: string): Promise<DockerContainerRaw[]> {
    const res = await this.requestBuffer('/containers/json?all=true');
    if (res.status >= 400) throw new Error(`Docker socket /containers/json failed (${res.status})`);
    return JSON.parse(res.body.toString('utf8')) as DockerContainerRaw[];
  }

  async inspectContainer(_envId: string, containerId: string): Promise<Record<string, unknown>> {
    const res = await this.requestBuffer(`/containers/${encodeURIComponent(containerId)}/json`);
    if (res.status >= 400) throw new Error(`Docker socket inspect failed (${res.status})`);
    return JSON.parse(res.body.toString('utf8')) as Record<string, unknown>;
  }

  async getContainerStats(_envId: string, containerId: string): Promise<Record<string, unknown> | null> {
    const res = await this.requestBuffer(`/containers/${encodeURIComponent(containerId)}/stats?stream=false`);
    if (res.status >= 400) return null;
    return JSON.parse(res.body.toString('utf8')) as Record<string, unknown>;
  }

  async getContainerLogs(_envId: string, containerId: string, tail: number): Promise<Buffer> {
    const q = new URLSearchParams({
      stdout: '1',
      stderr: '1',
      timestamps: '1',
      tail: String(tail),
    });
    const res = await this.requestBuffer(`/containers/${encodeURIComponent(containerId)}/logs?${q.toString()}`);
    if (res.status >= 400) throw new Error(`Docker socket logs failed (${res.status})`);
    return res.body;
  }

  streamContainerLogs(
    _envId: string,
    containerId: string,
    tail: number,
    onChunk: (buf: Buffer) => void,
    onError: (err: Error) => void,
    onEnd: () => void,
  ): () => void {
    const q = new URLSearchParams({
      follow: '1',
      stdout: '1',
      stderr: '1',
      timestamps: '1',
      tail: String(tail),
    });
    const req = http.request(
      this.requestOptions(`/containers/${encodeURIComponent(containerId)}/logs?${q.toString()}`),
      (res) => {
        if ((res.statusCode ?? 500) >= 400) {
          onError(new Error(`Docker socket log stream failed (${res.statusCode})`));
          return;
        }
        res.on('data', onChunk);
        res.on('end', onEnd);
        res.on('error', onError);
      },
    );
    req.on('error', onError);
    req.end();
    return () => req.destroy();
  }

  containerDeepLink(): string | null {
    return null;
  }
}

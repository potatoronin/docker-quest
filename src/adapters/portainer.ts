import type { AppConfig } from '../config.js';
import type { DockerAdapter, DockerContainerRaw, DockerEnv } from '../types.js';

interface EndpointRow {
  Id: number;
  Name: string;
  URL: string;
  PublicURL?: string;
}

function deriveEndpointUrlHost(row: EndpointRow, fallbackHost: string): string {
  const pub = row.PublicURL?.trim();
  if (pub) {
    try {
      const href = pub.includes('://') ? pub : `http://${pub}`;
      return new URL(href).hostname;
    } catch {
      /* ignore */
    }
  }
  const raw = row.URL ?? '';
  if (raw.startsWith('unix://') || raw.startsWith('npipe://')) {
    return fallbackHost;
  }
  try {
    const u = new URL(raw);
    if (u.hostname) return u.hostname;
  } catch {
    /* ignore */
  }
  return fallbackHost;
}

export class PortainerAdapter implements DockerAdapter {
  readonly kind = 'portainer' as const;
  private jwt: string | null = null;

  constructor(private readonly cfg: AppConfig) {}

  private async authenticate(): Promise<string> {
    const res = await fetch(`${this.cfg.portainerUrl}/api/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        Username: this.cfg.portainerUser,
        Password: this.cfg.portainerPass,
      }),
    });
    const text = await res.text();
    if (!res.ok) {
      throw new Error(`Portainer auth failed (${res.status}): ${text.slice(0, 200)}`);
    }
    const data = JSON.parse(text) as { jwt?: string };
    if (!data.jwt) throw new Error('Portainer auth missing jwt');
    return data.jwt;
  }

  private async getJwt(): Promise<string> {
    if (!this.jwt) this.jwt = await this.authenticate();
    return this.jwt;
  }

  private async pFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const token = await this.getJwt();
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    let res = await fetch(`${this.cfg.portainerUrl}${path}`, { ...init, headers });
    if (res.status === 401) {
      this.jwt = null;
      const next = await this.getJwt();
      headers.set('Authorization', `Bearer ${next}`);
      res = await fetch(`${this.cfg.portainerUrl}${path}`, { ...init, headers });
    }
    return res;
  }

  async listEnvs(): Promise<DockerEnv[]> {
    const fallbackHost = new URL(this.cfg.portainerUrl).hostname || this.cfg.publicHost;
    const res = await this.pFetch('/api/endpoints');
    const text = await res.text();
    if (!res.ok) throw new Error(`Portainer /api/endpoints failed (${res.status}): ${text.slice(0, 200)}`);
    const rows = JSON.parse(text) as EndpointRow[];
    return rows.map((e) => ({
      id: String(e.Id),
      name: e.Name,
      urlHost: deriveEndpointUrlHost(e, fallbackHost),
    }));
  }

  async listContainers(envId: string): Promise<DockerContainerRaw[]> {
    const res = await this.pFetch(`/api/endpoints/${encodeURIComponent(envId)}/docker/containers/json?all=true`);
    const text = await res.text();
    if (!res.ok) throw new Error(`Portainer containers failed (${res.status}): ${text.slice(0, 200)}`);
    return JSON.parse(text) as DockerContainerRaw[];
  }

  async inspectContainer(envId: string, containerId: string): Promise<Record<string, unknown>> {
    const res = await this.pFetch(`/api/endpoints/${encodeURIComponent(envId)}/docker/containers/${encodeURIComponent(containerId)}/json`);
    const text = await res.text();
    if (!res.ok) throw new Error(`Portainer inspect failed (${res.status}): ${text.slice(0, 200)}`);
    return JSON.parse(text) as Record<string, unknown>;
  }

  async getContainerStats(envId: string, containerId: string): Promise<Record<string, unknown> | null> {
    const res = await this.pFetch(`/api/endpoints/${encodeURIComponent(envId)}/docker/containers/${encodeURIComponent(containerId)}/stats?stream=false`);
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  }

  async getContainerLogs(envId: string, containerId: string, tail: number): Promise<Buffer> {
    const q = new URLSearchParams({
      stdout: '1',
      stderr: '1',
      timestamps: '1',
      tail: String(tail),
    });
    const res = await this.pFetch(`/api/endpoints/${encodeURIComponent(envId)}/docker/containers/${encodeURIComponent(containerId)}/logs?${q.toString()}`);
    if (!res.ok) throw new Error(`Portainer logs failed (${res.status})`);
    const ab = await res.arrayBuffer();
    return Buffer.from(ab);
  }

  streamContainerLogs(
    envId: string,
    containerId: string,
    tail: number,
    onChunk: (buf: Buffer) => void,
    onError: (err: Error) => void,
    onEnd: () => void,
  ): () => void {
    const ac = new AbortController();
    const q = new URLSearchParams({
      follow: '1',
      stdout: '1',
      stderr: '1',
      timestamps: '1',
      tail: String(tail),
    });
    this.pFetch(`/api/endpoints/${encodeURIComponent(envId)}/docker/containers/${encodeURIComponent(containerId)}/logs?${q.toString()}`, {
      signal: ac.signal,
    })
      .then(async (res) => {
        if (!res.ok || !res.body) {
          throw new Error(`Portainer stream failed (${res.status})`);
        }
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) onChunk(Buffer.from(value));
        }
        onEnd();
      })
      .catch((err) => {
        if (!ac.signal.aborted) {
          onError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => ac.abort();
  }

  containerDeepLink(envId: string, containerId: string): string | null {
    return `${this.cfg.portainerUrl}/#!/${envId}/docker/containers/${containerId}`;
  }
}

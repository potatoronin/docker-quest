import net from 'node:net';
import type { QuestStore } from '../db/sqlite.js';
import type { ContainerUnit, DockerAdapter, ProbeResult } from '../types.js';

function tcpProbe(host: string, port: number, timeoutMs = 2500): Promise<{ ok: boolean; latencyMs: number }> {
  return new Promise((resolve) => {
    const started = Date.now();
    const socket = net.createConnection({ host, port });
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve({ ok, latencyMs: Date.now() - started });
    };
    socket.setTimeout(timeoutMs);
    socket.on('connect', () => finish(true));
    socket.on('timeout', () => finish(false));
    socket.on('error', () => finish(false));
  });
}

export class ProbeService {
  private lastXpProbeAt = new Map<string, number>();

  constructor(
    private readonly adapter: DockerAdapter,
    private readonly store: QuestStore,
  ) {}

  async probeUnit(unit: ContainerUnit): Promise<{ result: ProbeResult; xpAwarded: number }> {
    const nowIso = new Date().toISOString();

    if (unit.state !== 'running') {
      const result: ProbeResult = {
        ok: false,
        statusCode: null,
        latencyMs: null,
        label: 'Stopped',
        checkedAt: nowIso,
      };
      this.store.saveProbe(unit.envName, unit.name, unit.url, result);
      return { result, xpAwarded: 0 };
    }

    let result: ProbeResult;

    if (this.adapter.kind === 'mock') {
      const ms = 7 + Math.floor(Math.random() * 14);
      result = {
        ok: true,
        statusCode: unit.url ? 200 : null,
        latencyMs: ms,
        label: unit.url ? `200 OK · ${ms}ms` : unit.primaryPort ? `TCP ${unit.primaryPort} OK · ${ms}ms` : `Healthy · ${ms}ms`,
        checkedAt: nowIso,
      };
    } else if (unit.url && unit.labels['dq.probe'] !== 'none') {
      const probePath = unit.labels['dq.probe']?.startsWith('/') ? unit.labels['dq.probe'] : '';
      const targetUrl = `${unit.url.replace(/\/+$/, '')}${probePath}`;
      const started = Date.now();
      try {
        const res = await fetch(targetUrl, {
          method: 'GET',
          signal: AbortSignal.timeout(3000),
          redirect: 'manual',
        });
        const latencyMs = Date.now() - started;
        const ok = res.status >= 200 && res.status < 400;
        result = {
          ok,
          statusCode: res.status,
          latencyMs,
          label: `${res.status} · ${latencyMs}ms`,
          checkedAt: nowIso,
        };
      } catch {
        const latencyMs = Date.now() - started;
        result = {
          ok: false,
          statusCode: null,
          latencyMs,
          label: 'Unreachable',
          checkedAt: nowIso,
        };
      }
    } else if (unit.primaryPort != null && unit.url) {
      const host = new URL(unit.url).hostname;
      const tcp = await tcpProbe(host, unit.primaryPort);
      result = {
        ok: tcp.ok,
        statusCode: null,
        latencyMs: tcp.latencyMs,
        label: tcp.ok ? `TCP ${unit.primaryPort} OK · ${tcp.latencyMs}ms` : `TCP ${unit.primaryPort} Timeout`,
        checkedAt: nowIso,
      };
    } else {
      result = {
        ok: true,
        statusCode: null,
        latencyMs: null,
        label: 'Running (No Port)',
        checkedAt: nowIso,
      };
    }

    this.store.saveProbe(unit.envName, unit.name, unit.url, result);

    let xpAwarded = 0;
    const key = `${unit.envName}:${unit.name}`;
    const prev = this.lastXpProbeAt.get(key) ?? 0;
    if (result.ok && Date.now() - prev > 60 * 60 * 1000) {
      this.lastXpProbeAt.set(key, Date.now());
      xpAwarded = 10;
      this.store.awardXp(10, `Probed ${unit.name} (${result.label})`, 'probe', unit.envName, unit.name);
      this.store.advanceQuest('roll-call', 1);
    } else {
      this.store.addActivity('probe', `Probed ${unit.name} -> ${result.label}`, 0, unit.envName, unit.name);
    }

    return { result, xpAwarded };
  }
}

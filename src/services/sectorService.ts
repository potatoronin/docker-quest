import type { QuestStore } from '../db/sqlite.js';
import {
  classifyUnit,
  cleanContainerName,
  computeCpuPct,
  computeMemory,
  normalizePorts,
  parseDepends,
  primaryPublishedTcpPort,
} from '../lib/classify.js';
import { demuxDockerLogs } from '../lib/dockerLogs.js';
import { maskEnvVars } from '../lib/secrets.js';
import type {
  ContainerInspectDetail,
  ContainerUnit,
  DockerAdapter,
  DockerEnv,
  LogLine,
  ProbeResult,
  UnitArchetype,
} from '../types.js';

const DEFAULT_SLOTS: Record<UnitArchetype, Array<{ x: number; y: number }>> = {
  vault: [
    { x: 0.25, y: 0.44 },
    { x: 0.22, y: 0.56 },
  ],
  middle: [
    { x: 0.50, y: 0.27 },
    { x: 0.38, y: 0.26 },
    { x: 0.62, y: 0.27 },
  ],
  app: [
    { x: 0.49, y: 0.62 },
    { x: 0.72, y: 0.45 },
    { x: 0.64, y: 0.63 },
    { x: 0.37, y: 0.48 },
    { x: 0.60, y: 0.38 },
  ],
  worker: [
    { x: 0.26, y: 0.68 },
    { x: 0.18, y: 0.34 },
    { x: 0.34, y: 0.74 },
  ],
  ghost: [
    { x: 0.83, y: 0.80 },
    { x: 0.75, y: 0.82 },
    { x: 0.88, y: 0.73 },
  ],
};

function defaultPosition(archetype: UnitArchetype, idx: number): { x: number; y: number } {
  const slots = DEFAULT_SLOTS[archetype];
  if (idx < slots.length) return slots[idx];
  const angle = (idx * 2.39996) % (Math.PI * 2);
  return {
    x: Number(Math.min(0.86, Math.max(0.14, 0.5 + Math.cos(angle) * 0.24)).toFixed(3)),
    y: Number(Math.min(0.82, Math.max(0.20, 0.5 + Math.sin(angle) * 0.22)).toFixed(3)),
  };
}

export class SectorService {
  private statsCache = new Map<string, { at: number; cpuPct: number; memUsedMb: number; memLimitMb: number; memPct: number }>();

  constructor(
    private readonly adapter: DockerAdapter,
    private readonly store: QuestStore,
    private readonly readOnly: boolean,
  ) {}

  private async getCachedStats(envId: string, containerId: string, state: string) {
    if (state.toLowerCase() !== 'running') {
      return { cpuPct: 0, memUsedMb: 0, memLimitMb: 0, memPct: 0 };
    }
    const key = `${envId}:${containerId}`;
    const cached = this.statsCache.get(key);
    if (cached && Date.now() - cached.at < 4000) {
      return cached;
    }
    try {
      const raw = await this.adapter.getContainerStats(envId, containerId);
      const cpuPct = computeCpuPct(raw);
      const mem = computeMemory(raw);
      const entry = { at: Date.now(), cpuPct, memUsedMb: mem.usedMb, memLimitMb: mem.limitMb, memPct: mem.pct };
      this.statsCache.set(key, entry);
      return entry;
    } catch {
      return { cpuPct: 0, memUsedMb: 0, memLimitMb: 0, memPct: 0 };
    }
  }

  async getSectorSnapshot(envFilter?: string): Promise<{
    adapter: string;
    readOnly: boolean;
    envs: DockerEnv[];
    units: ContainerUnit[];
    fetchedAt: string;
  }> {
    const envs = await this.adapter.listEnvs();
    const targetEnvs = envFilter && envFilter !== 'all'
      ? envs.filter((e) => e.id === envFilter || e.name === envFilter)
      : envs;

    const positions = this.store.getPositions();
    const probes = this.store.getProbes();
    const units: ContainerUnit[] = [];

    for (const env of targetEnvs) {
      const rawList = await this.adapter.listContainers(env.id);
      const archetypeCounts: Record<UnitArchetype, number> = {
        vault: 0,
        middle: 0,
        app: 0,
        worker: 0,
        ghost: 0,
      };

      const mapped = await Promise.all(
        rawList.map(async (c): Promise<ContainerUnit> => {
          const name = cleanContainerName(c.Names);
          const labels = { ...(c.Labels ?? {}) };
          const ports = normalizePorts(c.Ports);
          const primaryPort = primaryPublishedTcpPort(ports);
          const customUrl = labels['dq.url']?.trim();
          const url = customUrl || (primaryPort != null ? `http://${env.urlHost}:${primaryPort}` : null);
          const { archetype, isProtected, tier } = classifyUnit(c.State, c.Image, labels, primaryPort);
          const slotIdx = archetypeCounts[archetype]++;
          const savedPos = positions.get(`${env.name}:${name}`);
          const fallbackPos = defaultPosition(archetype, slotIdx);
          const stats = await this.getCachedStats(env.id, c.Id, c.State);

          const defaultProbe: ProbeResult = c.State.toLowerCase() === 'running'
            ? { ok: true, statusCode: null, latencyMs: null, label: url ? 'Ready' : 'Running', checkedAt: null }
            : { ok: false, statusCode: null, latencyMs: null, label: 'Stopped', checkedAt: null };
          const savedProbe = probes.get(`${env.name}:${name}`) ?? defaultProbe;

          return {
            id: c.Id,
            shortId: c.Id.slice(0, 12),
            envId: env.id,
            envName: env.name,
            name,
            image: c.Image,
            state: c.State.toLowerCase(),
            status: c.Status,
            created: c.Created,
            archetype,
            protected: isProtected,
            tier,
            depends: parseDepends(labels),
            networks: Object.keys(c.NetworkSettings?.Networks ?? {}),
            ports,
            primaryPort,
            url,
            portUrl: this.adapter.containerDeepLink(env.id, c.Id),
            labels,
            cpuPct: stats.cpuPct,
            memUsedMb: stats.memUsedMb,
            memLimitMb: stats.memLimitMb,
            memPct: stats.memPct,
            restartCount: 0,
            errorBurst: 0,
            probe: savedProbe,
            position: savedPos ?? { ...fallbackPos, pinned: false },
          };
        }),
      );
      units.push(...mapped);
    }

    return {
      adapter: this.adapter.kind,
      readOnly: this.readOnly,
      envs,
      units,
      fetchedAt: new Date().toISOString(),
    };
  }

  async inspectUnit(envId: string, containerId: string): Promise<ContainerInspectDetail> {
    const raw = await this.adapter.inspectContainer(envId, containerId);
    const cfg = (raw.Config ?? {}) as { Image?: string; Cmd?: string[]; Env?: string[]; Labels?: Record<string, string> };
    const st = (raw.State ?? {}) as {
      Status?: string;
      StartedAt?: string;
      Health?: { Status?: string; Log?: Array<{ Start?: string; End?: string; ExitCode?: number; Output?: string }> };
    };
    const net = (raw.NetworkSettings ?? {}) as {
      Ports?: Record<string, Array<{ HostIp?: string; HostPort?: string }> | null>;
      Networks?: Record<string, { IPAddress?: string; Gateway?: string }>;
    };
    const mountsRaw = (raw.Mounts ?? []) as Array<{
      Type?: string;
      Source?: string;
      Destination?: string;
      Mode?: string;
      RW?: boolean;
    }>;

    const ports: ContainerInspectDetail['ports'] = [];
    for (const [key, bindings] of Object.entries(net.Ports ?? {})) {
      const [portStr, type = 'tcp'] = key.split('/');
      const privatePort = Number(portStr);
      if (!bindings || bindings.length === 0) {
        ports.push({ privatePort, type });
      } else {
        for (const b of bindings) {
          ports.push({
            ip: b.HostIp,
            privatePort,
            publicPort: b.HostPort ? Number(b.HostPort) : undefined,
            type,
          });
        }
      }
    }

    const nameRaw = String(raw.Name ?? containerId);
    return {
      id: String(raw.Id ?? containerId),
      name: nameRaw.startsWith('/') ? nameRaw.slice(1) : nameRaw,
      image: String(cfg.Image ?? ''),
      state: String(st.Status ?? 'unknown'),
      startedAt: String(st.StartedAt ?? ''),
      restartCount: Number(raw.RestartCount ?? 0),
      healthStatus: st.Health?.Status ?? null,
      healthLogs: (st.Health?.Log ?? []).slice(-5).map((l) => ({
        start: String(l.Start ?? ''),
        end: String(l.End ?? ''),
        exitCode: Number(l.ExitCode ?? 0),
        output: String(l.Output ?? '').trim(),
      })),
      command: Array.isArray(cfg.Cmd) ? cfg.Cmd.join(' ') : String(cfg.Cmd ?? ''),
      networks: Object.entries(net.Networks ?? {}).map(([n, info]) => ({
        name: n,
        ipAddress: String(info.IPAddress ?? ''),
        gateway: String(info.Gateway ?? ''),
      })),
      ports,
      mounts: mountsRaw.map((m) => ({
        type: String(m.Type ?? ''),
        source: String(m.Source ?? ''),
        destination: String(m.Destination ?? ''),
        mode: String(m.Mode ?? ''),
        rw: Boolean(m.RW),
      })),
      env: maskEnvVars(cfg.Env ?? []),
      labels: { ...(cfg.Labels ?? {}) },
    };
  }

  async getLogs(envId: string, containerId: string, tail = 200): Promise<LogLine[]> {
    const buf = await this.adapter.getContainerLogs(envId, containerId, Math.min(2000, Math.max(10, tail)));
    return demuxDockerLogs(buf);
  }
}

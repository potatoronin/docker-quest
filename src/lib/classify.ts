import type { DockerContainerRaw, PortMapping, UnitArchetype } from '../types.js';

const DB_IMAGE_RE = /(mariadb|mysql|postgres|postgresql|redis|valkey|mongo|mongodb|influxdb|clickhouse)/i;
const MIDDLE_IMAGE_RE = /(nginx|traefik|caddy|haproxy|envoy|portainer|bob)/i;
const WORKER_IMAGE_RE = /(runner|cron|worker|agent|backup|sync|watchtower)/i;

export function cleanContainerName(names: string[]): string {
  const raw = names[0] ?? '';
  return raw.startsWith('/') ? raw.slice(1) : raw;
}

export function normalizePorts(rawPorts: DockerContainerRaw['Ports'] = []): PortMapping[] {
  return rawPorts
    .filter((p) => p.PrivatePort != null)
    .map((p) => ({
      ip: p.IP,
      privatePort: p.PrivatePort!,
      publicPort: p.PublicPort,
      type: p.Type ?? 'tcp',
    }));
}

export function primaryPublishedTcpPort(ports: PortMapping[]): number | null {
  const tcp = ports
    .filter((p) => p.publicPort != null && p.type === 'tcp')
    .map((p) => p.publicPort!);
  if (tcp.length === 0) return null;
  return Math.min(...tcp);
}

export function parseDepends(labels: Record<string, string>): string[] {
  const raw = labels['depends'] ?? labels['dq.depends'] ?? '';
  if (!raw.trim()) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function classifyUnit(
  state: string,
  image: string,
  labels: Record<string, string>,
  primaryPort: number | null,
): { archetype: UnitArchetype; isProtected: boolean; tier: string } {
  const st = state.toLowerCase();
  const tierLabel = (labels['tier'] ?? '').trim().toLowerCase();
  const protectLabel = (labels['dq.protect'] ?? '').trim().toLowerCase() === 'true';
  const isDb = DB_IMAGE_RE.test(image) || tierLabel === 'vault' || tierLabel === 'db';

  if (st !== 'running' && st !== 'restarting' && st !== 'paused') {
    return { archetype: 'ghost', isProtected: isDb || protectLabel, tier: tierLabel || 'ghost' };
  }
  if (isDb) {
    return { archetype: 'vault', isProtected: true, tier: tierLabel || 'vault' };
  }
  if (tierLabel === 'middle' || MIDDLE_IMAGE_RE.test(image)) {
    return { archetype: 'middle', isProtected: protectLabel, tier: tierLabel || 'middle' };
  }
  if (tierLabel === 'worker' || (primaryPort == null && WORKER_IMAGE_RE.test(image))) {
    return { archetype: 'worker', isProtected: protectLabel, tier: tierLabel || 'worker' };
  }
  if (tierLabel === 'app' || primaryPort != null) {
    return { archetype: 'app', isProtected: protectLabel, tier: tierLabel || 'app' };
  }
  return { archetype: 'worker', isProtected: protectLabel, tier: tierLabel || 'worker' };
}

export function computeCpuPct(stats: Record<string, unknown> | null): number {
  if (!stats) return 0;
  const cpu = stats.cpu_stats as { cpu_usage?: { total_usage?: number }; system_cpu_usage?: number; online_cpus?: number } | undefined;
  const pre = stats.precpu_stats as { cpu_usage?: { total_usage?: number }; system_cpu_usage?: number } | undefined;
  if (!cpu?.cpu_usage?.total_usage || !pre?.cpu_usage?.total_usage) return 0;
  const cpuDelta = cpu.cpu_usage.total_usage - pre.cpu_usage.total_usage;
  const sysDelta = (cpu.system_cpu_usage ?? 0) - (pre.system_cpu_usage ?? 0);
  if (cpuDelta <= 0 || sysDelta <= 0) return 0;
  const cpus = cpu.online_cpus ?? 1;
  return Number(((cpuDelta / sysDelta) * cpus * 100).toFixed(1));
}

export function computeMemory(stats: Record<string, unknown> | null): { usedMb: number; limitMb: number; pct: number } {
  if (!stats) return { usedMb: 0, limitMb: 0, pct: 0 };
  const mem = stats.memory_stats as { usage?: number; limit?: number; stats?: { cache?: number; inactive_file?: number } } | undefined;
  if (!mem?.usage) return { usedMb: 0, limitMb: 0, pct: 0 };
  const cache = mem.stats?.inactive_file ?? mem.stats?.cache ?? 0;
  const usedBytes = Math.max(0, mem.usage - cache);
  const limitBytes = mem.limit ?? 0;
  const usedMb = Math.round(usedBytes / (1024 * 1024));
  const limitMb = Math.round(limitBytes / (1024 * 1024));
  const pct = limitMb > 0 ? Math.min(100, Math.round((usedMb / limitMb) * 100)) : 0;
  return { usedMb, limitMb, pct };
}

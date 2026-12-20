export type UnitArchetype = 'vault' | 'middle' | 'app' | 'worker' | 'ghost';

export type ThemeId = 'harbor-town' | 'retro-dx';
export type SkyMode = 'day' | 'sunset' | 'night';

export interface DockerEnv {
  id: string;
  name: string;
  urlHost: string;
}

export interface PortMapping {
  ip?: string;
  privatePort: number;
  publicPort?: number;
  type: string;
}

export interface ProbeResult {
  ok: boolean;
  statusCode: number | null;
  latencyMs: number | null;
  label: string;
  checkedAt: string | null;
}

export interface ContainerUnit {
  id: string;
  shortId: string;
  envId: string;
  envName: string;
  name: string;
  image: string;
  state: string;
  status: string;
  created: number;
  archetype: UnitArchetype;
  protected: boolean;
  tier: string;
  depends: string[];
  networks: string[];
  ports: PortMapping[];
  primaryPort: number | null;
  url: string | null;
  portUrl: string | null;
  labels: Record<string, string>;
  cpuPct: number;
  memUsedMb: number;
  memLimitMb: number;
  memPct: number;
  restartCount: number;
  errorBurst: number;
  probe: ProbeResult;
  position: { x: number; y: number; pinned: boolean };
}

export interface MaskedEnvVar {
  key: string;
  value: string;
  masked: boolean;
}

export interface ContainerMount {
  type: string;
  source: string;
  destination: string;
  mode: string;
  rw: boolean;
}

export interface ContainerInspectDetail {
  id: string;
  name: string;
  image: string;
  state: string;
  startedAt: string;
  restartCount: number;
  healthStatus: string | null;
  healthLogs: Array<{ start: string; end: string; exitCode: number; output: string }>;
  command: string;
  networks: Array<{ name: string; ipAddress: string; gateway: string }>;
  ports: PortMapping[];
  mounts: ContainerMount[];
  env: MaskedEnvVar[];
  labels: Record<string, string>;
}

export type LogLevel = 'ERR' | 'WARN' | 'INFO';

export interface LogLine {
  ts: string;
  stream: 'stdout' | 'stderr';
  level: LogLevel;
  text: string;
}

export interface OperatorProfile {
  callsign: string;
  xp: number;
  level: number;
  streakDays: number;
  theme: ThemeId;
  skyMode: SkyMode;
  crtEnabled: boolean;
  soundEnabled: boolean;
  calmMode: boolean;
}

export interface QuestItem {
  id: number;
  questKey: string;
  title: string;
  description: string;
  category: string;
  targetCount: number;
  progressCount: number;
  xpReward: number;
  status: 'active' | 'completed';
}

export interface ActivityEntry {
  id: number;
  eventType: string;
  envName: string | null;
  containerName: string | null;
  summary: string;
  xpDelta: number;
  createdAt: string;
}

export interface DockerContainerRaw {
  Id: string;
  Names: string[];
  Image: string;
  Created: number;
  Ports: Array<{ IP?: string; PrivatePort?: number; PublicPort?: number; Type?: string }>;
  Labels: Record<string, string>;
  State: string;
  Status: string;
  NetworkSettings?: { Networks?: Record<string, unknown> };
}

export interface DockerAdapter {
  readonly kind: 'portainer' | 'socket' | 'mock';
  listEnvs(): Promise<DockerEnv[]>;
  listContainers(envId: string): Promise<DockerContainerRaw[]>;
  inspectContainer(envId: string, containerId: string): Promise<Record<string, unknown>>;
  getContainerStats(envId: string, containerId: string): Promise<Record<string, unknown> | null>;
  getContainerLogs(envId: string, containerId: string, tail: number): Promise<Buffer>;
  streamContainerLogs(
    envId: string,
    containerId: string,
    tail: number,
    onChunk: (buf: Buffer) => void,
    onError: (err: Error) => void,
    onEnd: () => void,
  ): () => void;
  containerDeepLink(envId: string, containerId: string): string | null;
}

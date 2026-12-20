import 'dotenv/config';
import path from 'node:path';

export type AdapterMode = 'auto' | 'portainer' | 'socket' | 'mock';

export interface AppConfig {
  port: number;
  readOnly: boolean;
  adapter: AdapterMode;
  portainerUrl: string;
  portainerUser: string;
  portainerPass: string;
  dockerHost: string;
  publicHost: string;
  sqlitePath: string;
  pollIntervalMs: number;
}

function parseAdapter(raw: string | undefined): AdapterMode {
  const v = (raw ?? 'auto').trim().toLowerCase();
  if (v === 'portainer' || v === 'socket' || v === 'mock') return v;
  return 'auto';
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT) || 9005,
    readOnly: (process.env.READ_ONLY ?? 'true').trim().toLowerCase() !== 'false',
    adapter: parseAdapter(process.env.ADAPTER),
    portainerUrl: (process.env.PORTAINER_URL ?? '').trim().replace(/\/+$/, ''),
    portainerUser: (process.env.PORTAINER_USER ?? '').trim(),
    portainerPass: (process.env.PORTAINER_PASS ?? '').trim(),
    dockerHost: (process.env.DOCKER_HOST ?? 'unix:///var/run/docker.sock').trim(),
    publicHost: (process.env.PUBLIC_HOST ?? 'localhost').trim(),
    sqlitePath: path.resolve(process.env.SQLITE_PATH ?? './data/docker-quest.sqlite'),
    pollIntervalMs: Math.max(2000, Number(process.env.POLL_INTERVAL_MS) || 5000),
  };
}

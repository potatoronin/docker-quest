import fs from 'node:fs';
import type { AppConfig } from '../config.js';
import type { DockerAdapter } from '../types.js';
import { MockAdapter } from './mock.js';
import { PortainerAdapter } from './portainer.js';
import { SocketAdapter } from './socket.js';

export function createAdapter(cfg: AppConfig): DockerAdapter {
  if (cfg.adapter === 'mock') {
    return new MockAdapter();
  }
  if (cfg.adapter === 'portainer') {
    return new PortainerAdapter(cfg);
  }
  if (cfg.adapter === 'socket') {
    return new SocketAdapter(cfg);
  }

  // Auto-detection priority: Portainer -> Docker Socket -> Mock
  if (cfg.portainerUrl && cfg.portainerUser && cfg.portainerPass) {
    return new PortainerAdapter(cfg);
  }
  if (cfg.dockerHost.startsWith('tcp://')) {
    return new SocketAdapter(cfg);
  }
  const sockPath = cfg.dockerHost.startsWith('unix://')
    ? cfg.dockerHost.slice('unix://'.length)
    : cfg.dockerHost;
  if (sockPath && fs.existsSync(sockPath)) {
    return new SocketAdapter(cfg);
  }
  return new MockAdapter();
}

import type { DockerAdapter, DockerContainerRaw, DockerEnv } from '../types.js';

interface MockSeed {
  envId: string;
  raw: DockerContainerRaw;
  cpuPct: number;
  memUsedMb: number;
  memLimitMb: number;
  restartCount: number;
  env: string[];
  mounts: Array<{ Type: string; Source: string; Destination: string; Mode: string; RW: boolean }>;
  logs: string[];
}

const NOW_SEC = Math.floor(Date.now() / 1000);

const MOCK_ENVS: DockerEnv[] = [
  { id: '1', name: 'nuc', urlHost: '192.168.50.3' },
  { id: '2', name: 'pi-edge', urlHost: '192.168.50.4' },
];

const MOCK_CONTAINERS: MockSeed[] = [
  {
    envId: '1',
    raw: {
      Id: 'mock-mariadb-001',
      Names: ['/mariadb'],
      Image: 'mariadb:11.4',
      Created: NOW_SEC - 29 * 86400,
      Ports: [{ IP: '0.0.0.0', PrivatePort: 3306, PublicPort: 3306, Type: 'tcp' }],
      Labels: { tier: 'vault', 'dq.protect': 'true' },
      State: 'running',
      Status: 'Up 29 days (healthy)',
      NetworkSettings: { Networks: { dev: {} } },
    },
    cpuPct: 3.4,
    memUsedMb: 318,
    memLimitMb: 512,
    restartCount: 0,
    env: ['MYSQL_ROOT_PASSWORD=super-secret-root', 'MYSQL_DATABASE=personal', 'TZ=Europe/Helsinki'],
    mounts: [{ Type: 'volume', Source: 'mariadb_data', Destination: '/var/lib/mysql', Mode: 'rw', RW: true }],
    logs: [
      '2026-12-19T13:10:02Z [Note] InnoDB: Buffer pool(s) load completed at 261219 13:10:02',
      '2026-12-19T13:14:19Z [Note] Connection accepted for finance@172.18.0.4',
      '2026-12-19T13:17:44Z [Note] Connection accepted for habits@172.18.0.5',
    ],
  },
  {
    envId: '1',
    raw: {
      Id: 'mock-bob-002',
      Names: ['/bob'],
      Image: 'tw/bob:20261212',
      Created: NOW_SEC - 14 * 86400,
      Ports: [{ IP: '0.0.0.0', PrivatePort: 9003, PublicPort: 9003, Type: 'tcp' }],
      Labels: { tier: 'middle', depends: 'mariadb', cicd: 'gitlab', 'dq.probe': '/api/status' },
      State: 'running',
      Status: 'Up 14 days',
      NetworkSettings: { Networks: { dev: {} } },
    },
    cpuPct: 1.2,
    memUsedMb: 46,
    memLimitMb: 128,
    restartCount: 0,
    env: ['PORT=9003', 'PORTAINER_PASS=bob-secret-pw', 'MYSQL_HOST=mariadb'],
    mounts: [],
    logs: [
      '2026-12-19T13:12:01Z Portainer sync: 2 environments discovered',
      '2026-12-19T13:15:30Z GET /api/infra/apps -> 200 (11ms)',
    ],
  },
  {
    envId: '1',
    raw: {
      Id: 'mock-finance-003',
      Names: ['/finance'],
      Image: 'tw/finance:20261212',
      Created: NOW_SEC - 14 * 86400,
      Ports: [{ IP: '0.0.0.0', PrivatePort: 9000, PublicPort: 9001, Type: 'tcp' }],
      Labels: { tier: 'app', depends: 'mariadb', cicd: 'gitlab' },
      State: 'running',
      Status: 'Up 14 days',
      NetworkSettings: { Networks: { dev: {} } },
    },
    cpuPct: 1.8,
    memUsedMb: 112,
    memLimitMb: 256,
    restartCount: 0,
    env: ['PORT=9000', 'MYSQL_HOST=mariadb', 'MYSQL_PASSWORD=finance-secret', 'PAY_ANCHOR_DAY=15'],
    mounts: [{ Type: 'volume', Source: 'pf-data', Destination: '/app/data', Mode: 'rw', RW: true }],
    logs: [
      '2026-12-19T13:08:12Z MySQL pool connected (personal_auditor_v2)',
      '2026-12-19T13:16:04Z WARN Slow query 142ms on /api/dashboard-series',
      '2026-12-19T13:19:50Z GET /api/dashboard -> 200 (14ms)',
    ],
  },
  {
    envId: '1',
    raw: {
      Id: 'mock-habits-004',
      Names: ['/habits'],
      Image: 'tw/habits:20261212',
      Created: NOW_SEC - 6 * 86400,
      Ports: [{ IP: '0.0.0.0', PrivatePort: 9004, PublicPort: 9004, Type: 'tcp' }],
      Labels: { tier: 'app', depends: 'mariadb,bob', cicd: 'gitlab' },
      State: 'running',
      Status: 'Up 6 days',
      NetworkSettings: { Networks: { dev: {} } },
    },
    cpuPct: 0.9,
    memUsedMb: 36,
    memLimitMb: 128,
    restartCount: 0,
    env: ['PORT=9004', 'MYSQL_HOST=mariadb', 'TZ=Europe/Helsinki'],
    mounts: [],
    logs: [
      '2026-12-19T13:02:11Z Habits server listening on :9004',
      '2026-12-19T13:18:09Z POST /api/checkins -> 201 (6ms)',
      '2026-12-19T13:21:14Z ERROR ECONNREFUSED transient retry succeeded',
    ],
  },
  {
    envId: '1',
    raw: {
      Id: 'mock-runner-005',
      Names: ['/gitlab-runner'],
      Image: 'gitlab/gitlab-runner:alpine',
      Created: NOW_SEC - 29 * 86400,
      Ports: [],
      Labels: { tier: 'worker', depends: 'bob', cicd: 'gitlab' },
      State: 'running',
      Status: 'Up 29 days',
      NetworkSettings: { Networks: { dev: {} } },
    },
    cpuPct: 4.1,
    memUsedMb: 125,
    memLimitMb: 256,
    restartCount: 0,
    env: ['RUNNER_TOKEN=glrt-secret-runner-token', 'DOCKER_HOST=unix:///var/run/docker.sock'],
    mounts: [{ Type: 'bind', Source: '/var/run/docker.sock', Destination: '/var/run/docker.sock', Mode: 'rw', RW: true }],
    logs: [
      '2026-12-19T12:45:00Z Job deploy:finance succeeded in 24s',
      '2026-12-19T13:19:00Z Polling GitLab coordinator...',
    ],
  },
  {
    envId: '1',
    raw: {
      Id: 'mock-backup-006',
      Names: ['/backup-sync'],
      Image: 'tw/backup-sync:20261130',
      Created: NOW_SEC - 19 * 86400,
      Ports: [],
      Labels: { tier: 'worker' },
      State: 'exited',
      Status: 'Exited (0) 9 days ago',
      NetworkSettings: { Networks: { bridge: {} } },
    },
    cpuPct: 0,
    memUsedMb: 0,
    memLimitMb: 128,
    restartCount: 0,
    env: ['NAS_HOST=192.168.50.10', 'NAS_API_KEY=nas-secret-key'],
    mounts: [{ Type: 'bind', Source: '/mnt/nas', Destination: '/backup', Mode: 'rw', RW: true }],
    logs: [
      '2026-12-10T02:00:01Z Snapshot archive synced to NAS',
      '2026-12-10T02:00:19Z WARN Container exited with code 0',
    ],
  },
  {
    envId: '2',
    raw: {
      Id: 'mock-pihole-007',
      Names: ['/pihole'],
      Image: 'pihole/pihole:latest',
      Created: NOW_SEC - 40 * 86400,
      Ports: [{ IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' }],
      Labels: { tier: 'middle', 'dq.protect': 'true' },
      State: 'running',
      Status: 'Up 40 days (healthy)',
      NetworkSettings: { Networks: { host: {} } },
    },
    cpuPct: 2.3,
    memUsedMb: 84,
    memLimitMb: 256,
    restartCount: 0,
    env: ['WEBPASSWORD=pihole-admin-pw', 'TZ=Europe/Helsinki'],
    mounts: [],
    logs: [
      '2026-12-19T13:15:00Z FTL DNS active: 14,210 queries blocked today',
    ],
  },
];

export class MockAdapter implements DockerAdapter {
  readonly kind = 'mock' as const;

  async listEnvs(): Promise<DockerEnv[]> {
    return MOCK_ENVS;
  }

  async listContainers(envId: string): Promise<DockerContainerRaw[]> {
    return MOCK_CONTAINERS.filter((m) => m.envId === envId).map((m) => m.raw);
  }

  private findSeed(envId: string, containerId: string): MockSeed {
    const found = MOCK_CONTAINERS.find((m) => m.envId === envId && (m.raw.Id === containerId || m.raw.Names[0] === `/${containerId}`));
    if (!found) throw new Error(`Container not found: ${envId}/${containerId}`);
    return found;
  }

  async inspectContainer(envId: string, containerId: string): Promise<Record<string, unknown>> {
    const seed = this.findSeed(envId, containerId);
    const portsObj: Record<string, Array<{ HostIp: string; HostPort: string }>> = {};
    for (const p of seed.raw.Ports) {
      if (p.PrivatePort != null && p.PublicPort != null) {
        portsObj[`${p.PrivatePort}/${p.Type ?? 'tcp'}`] = [{ HostIp: p.IP ?? '0.0.0.0', HostPort: String(p.PublicPort) }];
      }
    }
    return {
      Id: seed.raw.Id,
      Name: seed.raw.Names[0],
      Config: {
        Image: seed.raw.Image,
        Cmd: ['node', 'dist/server.js'],
        Env: seed.env,
        Labels: seed.raw.Labels,
      },
      State: {
        Status: seed.raw.State,
        StartedAt: new Date(seed.raw.Created * 1000).toISOString(),
        Health: {
          Status: seed.raw.State === 'running' ? 'healthy' : 'none',
          Log: [],
        },
      },
      RestartCount: seed.restartCount,
      Mounts: seed.mounts,
      NetworkSettings: {
        Ports: portsObj,
        Networks: Object.fromEntries(
          Object.keys(seed.raw.NetworkSettings?.Networks ?? {}).map((n, idx) => [
            n,
            { IPAddress: `172.18.0.${idx + 2}`, Gateway: '172.18.0.1' },
          ]),
        ),
      },
    };
  }

  async getContainerStats(envId: string, containerId: string): Promise<Record<string, unknown> | null> {
    const seed = this.findSeed(envId, containerId);
    if (seed.raw.State !== 'running') return null;
    const jitter = Math.sin(Date.now() / 4000) * 0.4;
    const cpuPct = Math.max(0.2, seed.cpuPct + jitter);
    const sysDelta = 1_000_000_000;
    const cpuDelta = Math.round((cpuPct / 100) * sysDelta);
    return {
      cpu_stats: {
        cpu_usage: { total_usage: 5_000_000_000 + cpuDelta },
        system_cpu_usage: 100_000_000_000 + sysDelta,
        online_cpus: 1,
      },
      precpu_stats: {
        cpu_usage: { total_usage: 5_000_000_000 },
        system_cpu_usage: 100_000_000_000,
      },
      memory_stats: {
        usage: seed.memUsedMb * 1024 * 1024,
        limit: seed.memLimitMb * 1024 * 1024,
        stats: { inactive_file: 0 },
      },
    };
  }

  async getContainerLogs(envId: string, containerId: string, tail: number): Promise<Buffer> {
    const seed = this.findSeed(envId, containerId);
    const sliced = seed.logs.slice(-Math.max(1, tail));
    return Buffer.from(sliced.join('\n') + '\n', 'utf8');
  }

  streamContainerLogs(
    envId: string,
    containerId: string,
    tail: number,
    onChunk: (buf: Buffer) => void,
    onError: (err: Error) => void,
    _onEnd: () => void,
  ): () => void {
    let timer: NodeJS.Timeout | null = null;
    this.getContainerLogs(envId, containerId, tail)
      .then((buf) => {
        onChunk(buf);
        const seed = this.findSeed(envId, containerId);
        if (seed.raw.State !== 'running') return;
        let tick = 0;
        timer = setInterval(() => {
          tick += 1;
          const ts = new Date().toISOString();
          const line =
            tick % 7 === 0
              ? `${ts} WARN Heartbeat latency slightly elevated (118ms)`
              : `${ts} [heartbeat] ${seed.raw.Names[0].slice(1)} ok (tick #${tick})`;
          onChunk(Buffer.from(line + '\n', 'utf8'));
        }, 3500);
      })
      .catch(onError);

    return () => {
      if (timer) clearInterval(timer);
    };
  }

  containerDeepLink(): string | null {
    return null;
  }
}

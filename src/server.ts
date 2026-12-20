import express, { type Express } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAdapter } from './adapters/index.js';
import { loadConfig } from './config.js';
import { QuestStore } from './db/sqlite.js';
import { createStreamDemuxer } from './lib/dockerLogs.js';
import { ProbeService } from './services/probeService.js';
import { SectorService } from './services/sectorService.js';
import type { SkyMode, ThemeId } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '..', 'public');

export function createApp() {
  const cfg = loadConfig();
  const store = new QuestStore(cfg.sqlitePath);
  const adapter = createAdapter(cfg);
  const sector = new SectorService(adapter, store, cfg.readOnly);
  const probes = new ProbeService(adapter, store);

  const inspectedLogsSet = new Set<string>();
  const inspectedGhostsSet = new Set<string>();

  const app: Express = express();
  app.use(express.json());
  app.use(express.static(publicDir));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      readOnly: cfg.readOnly,
      adapter: adapter.kind,
      uptimeSec: Math.round(process.uptime()),
    });
  });

  app.get('/api/sector', async (req, res) => {
    try {
      const env = typeof req.query.env === 'string' ? req.query.env : undefined;
      res.json(await sector.getSectorSnapshot(env));
    } catch (e) {
      res.status(500).json({ error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get('/api/containers/:env/:id', async (req, res) => {
    try {
      const detail = await sector.inspectUnit(req.params.env, req.params.id);
      if (detail.state !== 'running' && !inspectedGhostsSet.has(detail.id)) {
        inspectedGhostsSet.add(detail.id);
        store.awardXp(15, `Inspected dry-dock unit ${detail.name}`, 'inspect', req.params.env, detail.name);
        store.advanceQuest('ghost-buster', 1);
      }
      res.json(detail);
    } catch (e) {
      res.status(500).json({ error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get('/api/containers/:env/:id/logs', async (req, res) => {
    try {
      const tail = Number(req.query.tail) || 200;
      const lines = await sector.getLogs(req.params.env, req.params.id, tail);
      const level = typeof req.query.level === 'string' ? req.query.level.toUpperCase() : 'ALL';
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

      const filtered = lines.filter((l) => {
        if (level !== 'ALL' && l.level !== level) return false;
        if (q && !l.text.toLowerCase().includes(q)) return false;
        return true;
      });

      const logKey = `${req.params.env}:${req.params.id}`;
      if (!inspectedLogsSet.has(logKey)) {
        inspectedLogsSet.add(logKey);
        store.awardXp(5, `Reviewed logs for ${req.params.id.slice(0, 12)}`, 'logs', req.params.env, req.params.id.slice(0, 12));
        store.advanceQuest('log-diver', 1);
      }

      res.json({ lines: filtered, total: lines.length });
    } catch (e) {
      res.status(500).json({ error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get('/api/containers/:env/:id/logs/stream', (req, res) => {
    const tail = Math.min(500, Math.max(10, Number(req.query.tail) || 100));
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const demux = createStreamDemuxer((line) => {
      res.write(`event: log\ndata: ${JSON.stringify(line)}\n\n`);
    });

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);

    const stop = adapter.streamContainerLogs(
      req.params.env,
      req.params.id,
      tail,
      demux,
      (err) => {
        res.write(`event: error\ndata: ${JSON.stringify({ message: err.message })}\n\n`);
      },
      () => {
        res.write('event: end\ndata: {}\n\n');
      },
    );

    req.on('close', () => {
      clearInterval(keepAlive);
      stop();
    });
  });

  app.post('/api/probes/run', async (req, res) => {
    try {
      const env = typeof req.body?.env === 'string' ? req.body.env : undefined;
      const containerId = typeof req.body?.containerId === 'string' ? req.body.containerId : undefined;
      const snap = await sector.getSectorSnapshot(env);
      const targets = containerId ? snap.units.filter((u) => u.id === containerId) : snap.units;

      const results = [];
      let totalXp = 0;
      for (const unit of targets) {
        const out = await probes.probeUnit(unit);
        totalXp += out.xpAwarded;
        results.push({ id: unit.id, name: unit.name, envName: unit.envName, probe: out.result });
      }
      res.json({ results, xpAwarded: totalXp, profile: store.getProfile(), quests: store.listQuests() });
    } catch (e) {
      res.status(500).json({ error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post('/api/containers/:env/:id/action', (_req, res) => {
    if (cfg.readOnly) {
      res.status(403).json({ error: 'Read-only mode is enabled (READ_ONLY=true). Container mutations are disabled.' });
      return;
    }
    res.status(501).json({ error: 'Container lifecycle mutations are planned for Iteration 2.' });
  });

  app.put('/api/layout/position', (req, res) => {
    const { envName, containerName, x, y } = req.body ?? {};
    if (typeof envName !== 'string' || typeof containerName !== 'string' || typeof x !== 'number' || typeof y !== 'number') {
      res.status(400).json({ error: 'envName, containerName, x, and y are required' });
      return;
    }
    store.savePosition(envName, containerName, Math.min(0.92, Math.max(0.08, x)), Math.min(0.90, Math.max(0.10, y)));
    res.json({ ok: true });
  });

  app.post('/api/layout/reset', (req, res) => {
    const envName = typeof req.body?.envName === 'string' && req.body.envName !== 'all' ? req.body.envName : undefined;
    store.resetPositions(envName);
    res.json({ ok: true });
  });

  app.get('/api/gamification', (_req, res) => {
    res.json({
      profile: store.getProfile(),
      quests: store.listQuests(),
      activity: store.listActivity(25),
      bookmarks: store.listBookmarks(30),
    });
  });

  app.patch('/api/profile/preferences', (req, res) => {
    const b = req.body ?? {};
    const patch: Partial<{
      theme: ThemeId;
      skyMode: SkyMode;
      crtEnabled: boolean;
      soundEnabled: boolean;
      calmMode: boolean;
    }> = {};
    if (b.theme === 'harbor-town' || b.theme === 'retro-dx') patch.theme = b.theme;
    if (b.skyMode === 'day' || b.skyMode === 'sunset' || b.skyMode === 'night') patch.skyMode = b.skyMode;
    if (typeof b.crtEnabled === 'boolean') patch.crtEnabled = b.crtEnabled;
    if (typeof b.soundEnabled === 'boolean') patch.soundEnabled = b.soundEnabled;
    if (typeof b.calmMode === 'boolean') patch.calmMode = b.calmMode;
    res.json({ profile: store.updatePreferences(patch) });
  });

  app.post('/api/logs/bookmark', (req, res) => {
    const { envName, containerName, logTs, stream, lineText, note } = req.body ?? {};
    if (typeof envName !== 'string' || typeof containerName !== 'string' || typeof lineText !== 'string') {
      res.status(400).json({ error: 'envName, containerName, and lineText are required' });
      return;
    }
    const id = store.addBookmark(envName, containerName, String(logTs ?? ''), String(stream ?? 'stdout'), lineText, String(note ?? ''));
    res.status(201).json({ id, bookmarks: store.listBookmarks(30) });
  });

  return { app, cfg, store, adapter };
}

const isEntrypoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  const { app, cfg, store, adapter } = createApp();
  const server = app.listen(cfg.port, () => {
    console.log(`Docker Quest listening on http://0.0.0.0:${cfg.port} (adapter=${adapter.kind}, readOnly=${cfg.readOnly})`);
  });

  const shutdown = () => {
    server.close(() => {
      store.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

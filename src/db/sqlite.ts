import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { ActivityEntry, OperatorProfile, ProbeResult, QuestItem, SkyMode, ThemeId } from '../types.js';

export class QuestStore {
  private db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    if (dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }
    this.migrate();
    this.seedDefaults();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS operator_profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        callsign TEXT NOT NULL DEFAULT 'Commander',
        xp INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 1,
        streak_days INTEGER NOT NULL DEFAULT 1,
        last_active_date TEXT,
        theme TEXT NOT NULL DEFAULT 'harbor-town',
        sky_mode TEXT NOT NULL DEFAULT 'day',
        crt_enabled INTEGER NOT NULL DEFAULT 1,
        sound_enabled INTEGER NOT NULL DEFAULT 0,
        calm_mode INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS unit_positions (
        env_name TEXT NOT NULL,
        container_name TEXT NOT NULL,
        x REAL NOT NULL,
        y REAL NOT NULL,
        pinned INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (env_name, container_name)
      );

      CREATE TABLE IF NOT EXISTS app_probes (
        env_name TEXT NOT NULL,
        container_name TEXT NOT NULL,
        probe_url TEXT,
        last_status INTEGER,
        last_latency_ms INTEGER,
        last_ok INTEGER,
        last_label TEXT,
        last_checked_at TEXT,
        PRIMARY KEY (env_name, container_name)
      );

      CREATE TABLE IF NOT EXISTS quests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        quest_key TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        target_count INTEGER NOT NULL DEFAULT 1,
        progress_count INTEGER NOT NULL DEFAULT 0,
        xp_reward INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        completed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS activity_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        env_name TEXT,
        container_name TEXT,
        summary TEXT NOT NULL,
        xp_delta INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS log_bookmarks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        env_name TEXT NOT NULL,
        container_name TEXT NOT NULL,
        log_ts TEXT,
        stream TEXT,
        line_text TEXT NOT NULL,
        note TEXT,
        created_at TEXT NOT NULL
      );
    `);
  }

  private seedDefaults(): void {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const existing = this.db.prepare('SELECT id FROM operator_profile WHERE id = 1').get();
    if (!existing) {
      this.db
        .prepare(
          `INSERT INTO operator_profile (id, callsign, xp, level, streak_days, last_active_date, theme, sky_mode, crt_enabled, sound_enabled, calm_mode, updated_at)
           VALUES (1, 'Commander', 0, 1, 1, ?, 'harbor-town', 'day', 1, 0, 0, ?)`,
        )
        .run(today, now);
    }

    const questCount = (this.db.prepare('SELECT COUNT(*) AS cnt FROM quests').get() as { cnt: number }).cnt;
    if (questCount === 0) {
      const insertQuest = this.db.prepare(
        `INSERT INTO quests (quest_key, title, description, category, target_count, progress_count, xp_reward, status, created_at)
         VALUES (?, ?, ?, 'daily', ?, 0, ?, 'active', ?)`,
      );
      insertQuest.run('roll-call', 'Roll Call', 'Probe 3 container apps', 3, 30, now);
      insertQuest.run('log-diver', 'Log Diver', 'Inspect logs for 2 containers', 2, 25, now);
      insertQuest.run('ghost-buster', 'Dry Dock Inspection', 'Inspect an exited container', 1, 30, now);
    }
  }

  getProfile(): OperatorProfile {
    const row = this.db.prepare('SELECT * FROM operator_profile WHERE id = 1').get() as Record<string, unknown>;
    return {
      callsign: String(row.callsign),
      xp: Number(row.xp),
      level: Number(row.level),
      streakDays: Number(row.streak_days),
      theme: (row.theme === 'retro-dx' ? 'retro-dx' : 'harbor-town') as ThemeId,
      skyMode: (row.sky_mode === 'sunset' || row.sky_mode === 'night' ? row.sky_mode : 'day') as SkyMode,
      crtEnabled: Number(row.crt_enabled) === 1,
      soundEnabled: Number(row.sound_enabled) === 1,
      calmMode: Number(row.calm_mode) === 1,
    };
  }

  updatePreferences(patch: Partial<Pick<OperatorProfile, 'theme' | 'skyMode' | 'crtEnabled' | 'soundEnabled' | 'calmMode' | 'callsign'>>): OperatorProfile {
    const current = this.getProfile();
    const next = {
      callsign: patch.callsign ?? current.callsign,
      theme: patch.theme ?? current.theme,
      skyMode: patch.skyMode ?? current.skyMode,
      crtEnabled: patch.crtEnabled ?? current.crtEnabled,
      soundEnabled: patch.soundEnabled ?? current.soundEnabled,
      calmMode: patch.calmMode ?? current.calmMode,
    };
    this.db
      .prepare(
        `UPDATE operator_profile
         SET callsign = ?, theme = ?, sky_mode = ?, crt_enabled = ?, sound_enabled = ?, calm_mode = ?, updated_at = ?
         WHERE id = 1`,
      )
      .run(
        next.callsign,
        next.theme,
        next.skyMode,
        next.crtEnabled ? 1 : 0,
        next.soundEnabled ? 1 : 0,
        next.calmMode ? 1 : 0,
        new Date().toISOString(),
      );
    return this.getProfile();
  }

  awardXp(delta: number, summary: string, eventType = 'xp', envName?: string, containerName?: string): OperatorProfile {
    const current = this.getProfile();
    const nextXp = Math.max(0, current.xp + delta);
    const nextLevel = Math.floor(nextXp / 100) + 1;
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE operator_profile SET xp = ?, level = ?, updated_at = ? WHERE id = 1')
      .run(nextXp, nextLevel, now);
    this.addActivity(eventType, summary, delta, envName ?? null, containerName ?? null);
    return this.getProfile();
  }

  addActivity(eventType: string, summary: string, xpDelta = 0, envName: string | null = null, containerName: string | null = null): void {
    this.db
      .prepare(
        `INSERT INTO activity_log (event_type, env_name, container_name, summary, xp_delta, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(eventType, envName, containerName, summary, xpDelta, new Date().toISOString());
  }

  listActivity(limit = 25): ActivityEntry[] {
    const rows = this.db
      .prepare('SELECT id, event_type, env_name, container_name, summary, xp_delta, created_at FROM activity_log ORDER BY id DESC LIMIT ?')
      .all(limit) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: Number(r.id),
      eventType: String(r.event_type),
      envName: r.env_name ? String(r.env_name) : null,
      containerName: r.container_name ? String(r.container_name) : null,
      summary: String(r.summary),
      xpDelta: Number(r.xp_delta),
      createdAt: String(r.created_at),
    }));
  }

  listQuests(): QuestItem[] {
    const rows = this.db.prepare('SELECT * FROM quests ORDER BY id ASC').all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: Number(r.id),
      questKey: String(r.quest_key),
      title: String(r.title),
      description: String(r.description),
      category: String(r.category),
      targetCount: Number(r.target_count),
      progressCount: Number(r.progress_count),
      xpReward: Number(r.xp_reward),
      status: r.status === 'completed' ? 'completed' : 'active',
    }));
  }

  advanceQuest(questKey: string, amount = 1): { completedNow: boolean; quest: QuestItem | null } {
    const row = this.db.prepare('SELECT * FROM quests WHERE quest_key = ?').get(questKey) as Record<string, unknown> | undefined;
    if (!row || row.status === 'completed') {
      return { completedNow: false, quest: null };
    }
    const target = Number(row.target_count);
    const nextProgress = Math.min(target, Number(row.progress_count) + amount);
    const completedNow = nextProgress >= target;
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE quests SET progress_count = ?, status = ?, completed_at = ? WHERE quest_key = ?')
      .run(nextProgress, completedNow ? 'completed' : 'active', completedNow ? now : null, questKey);

    if (completedNow) {
      this.awardXp(Number(row.xp_reward), `Quest completed: ${String(row.title)}`, 'quest_done');
    }
    const updated = this.listQuests().find((q) => q.questKey === questKey) ?? null;
    return { completedNow, quest: updated };
  }

  getPositions(): Map<string, { x: number; y: number; pinned: boolean }> {
    const rows = this.db.prepare('SELECT env_name, container_name, x, y, pinned FROM unit_positions').all() as Array<Record<string, unknown>>;
    const map = new Map<string, { x: number; y: number; pinned: boolean }>();
    for (const r of rows) {
      map.set(`${String(r.env_name)}:${String(r.container_name)}`, {
        x: Number(r.x),
        y: Number(r.y),
        pinned: Number(r.pinned) === 1,
      });
    }
    return map;
  }

  savePosition(envName: string, containerName: string, x: number, y: number): void {
    this.db
      .prepare(
        `INSERT INTO unit_positions (env_name, container_name, x, y, pinned, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)
         ON CONFLICT(env_name, container_name) DO UPDATE SET x = excluded.x, y = excluded.y, pinned = 1, updated_at = excluded.updated_at`,
      )
      .run(envName, containerName, x, y, new Date().toISOString());
  }

  resetPositions(envName?: string): void {
    if (envName) {
      this.db.prepare('DELETE FROM unit_positions WHERE env_name = ?').run(envName);
    } else {
      this.db.prepare('DELETE FROM unit_positions').run();
    }
  }

  getProbes(): Map<string, ProbeResult> {
    const rows = this.db.prepare('SELECT * FROM app_probes').all() as Array<Record<string, unknown>>;
    const map = new Map<string, ProbeResult>();
    for (const r of rows) {
      map.set(`${String(r.env_name)}:${String(r.container_name)}`, {
        ok: Number(r.last_ok) === 1,
        statusCode: r.last_status != null ? Number(r.last_status) : null,
        latencyMs: r.last_latency_ms != null ? Number(r.last_latency_ms) : null,
        label: String(r.last_label ?? 'Unchecked'),
        checkedAt: r.last_checked_at ? String(r.last_checked_at) : null,
      });
    }
    return map;
  }

  saveProbe(envName: string, containerName: string, probeUrl: string | null, result: ProbeResult): void {
    this.db
      .prepare(
        `INSERT INTO app_probes (env_name, container_name, probe_url, last_status, last_latency_ms, last_ok, last_label, last_checked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(env_name, container_name) DO UPDATE SET
           probe_url = excluded.probe_url,
           last_status = excluded.last_status,
           last_latency_ms = excluded.last_latency_ms,
           last_ok = excluded.last_ok,
           last_label = excluded.last_label,
           last_checked_at = excluded.last_checked_at`,
      )
      .run(
        envName,
        containerName,
        probeUrl,
        result.statusCode,
        result.latencyMs,
        result.ok ? 1 : 0,
        result.label,
        result.checkedAt,
      );
  }

  addBookmark(envName: string, containerName: string, logTs: string, stream: string, lineText: string, note = ''): number {
    const res = this.db
      .prepare(
        `INSERT INTO log_bookmarks (env_name, container_name, log_ts, stream, line_text, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(envName, containerName, logTs, stream, lineText, note, new Date().toISOString());
    return Number(res.lastInsertRowid);
  }

  listBookmarks(limit = 50): Array<Record<string, unknown>> {
    return this.db.prepare('SELECT * FROM log_bookmarks ORDER BY id DESC LIMIT ?').all(limit) as Array<Record<string, unknown>>;
  }

  close(): void {
    this.db.close();
  }
}

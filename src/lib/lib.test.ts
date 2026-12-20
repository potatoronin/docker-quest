import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { QuestStore } from '../db/sqlite.js';
import { classifyUnit, parseDepends, primaryPublishedTcpPort } from './classify.js';
import { demuxDockerLogs, stripAnsi } from './dockerLogs.js';
import { maskEnvVars } from './secrets.js';

describe('secrets masking', () => {
  it('masks sensitive keys while leaving normal env vars intact', () => {
    const out = maskEnvVars([
      'PORT=9005',
      'MYSQL_PASSWORD=supersecret',
      'RUNNER_TOKEN=glrt-1234',
      'PUBLIC_HOST=192.168.50.3',
    ]);
    assert.equal(out[0].value, '9005');
    assert.equal(out[0].masked, false);
    assert.equal(out[1].value, '••••••••');
    assert.equal(out[1].masked, true);
    assert.equal(out[2].value, '••••••••');
    assert.equal(out[2].masked, true);
    assert.equal(out[3].value, '192.168.50.3');
  });
});

describe('docker log demuxer', () => {
  it('demuxes 8-byte multiplexed frames and strips ANSI', () => {
    const makeFrame = (stream: number, text: string) => {
      const payload = Buffer.from(text, 'utf8');
      const header = Buffer.alloc(8);
      header[0] = stream;
      header.writeUInt32BE(payload.length, 4);
      return Buffer.concat([header, payload]);
    };
    const buf = Buffer.concat([
      makeFrame(1, '2026-12-20T12:00:00Z \x1B[32mServer ready\x1B[0m\n'),
      makeFrame(2, '2026-12-20T12:00:01Z ERROR ECONNREFUSED db:3306\n'),
    ]);
    const lines = demuxDockerLogs(buf);
    assert.equal(lines.length, 2);
    assert.equal(lines[0].stream, 'stdout');
    assert.equal(lines[0].level, 'INFO');
    assert.equal(lines[0].text, 'Server ready');
    assert.equal(lines[1].stream, 'stderr');
    assert.equal(lines[1].level, 'ERR');
    assert.equal(stripAnsi('\x1B[31mhi\x1B[0m'), 'hi');
  });
});

describe('unit classification', () => {
  it('classifies DBs as protected vaults, parses depends and lowest TCP port', () => {
    const db = classifyUnit('running', 'mariadb:11.4', {}, 3306);
    assert.equal(db.archetype, 'vault');
    assert.equal(db.isProtected, true);

    const exited = classifyUnit('exited', 'tw/backup:1', {}, null);
    assert.equal(exited.archetype, 'ghost');

    assert.deepEqual(parseDepends({ depends: 'mariadb, bob' }), ['mariadb', 'bob']);
    assert.equal(
      primaryPublishedTcpPort([
        { privatePort: 9000, publicPort: 9005, type: 'tcp' },
        { privatePort: 9000, publicPort: 9001, type: 'tcp' },
        { privatePort: 53, publicPort: 53, type: 'udp' },
      ]),
      9001,
    );
  });
});

describe('QuestStore (in-memory SQLite)', () => {
  it('persists preferences, XP, quests, and layout positions', () => {
    const store = new QuestStore(':memory:');
    assert.equal(store.getProfile().theme, 'harbor-town');

    const updated = store.updatePreferences({ theme: 'retro-dx', skyMode: 'night', crtEnabled: false });
    assert.equal(updated.theme, 'retro-dx');
    assert.equal(updated.skyMode, 'night');
    assert.equal(updated.crtEnabled, false);

    store.awardXp(120, 'Test award');
    assert.equal(store.getProfile().xp, 120);
    assert.equal(store.getProfile().level, 2);

    store.savePosition('nuc', 'finance', 0.42, 0.61);
    assert.deepEqual(store.getPositions().get('nuc:finance'), { x: 0.42, y: 0.61, pinned: true });
    store.resetPositions('nuc');
    assert.equal(store.getPositions().size, 0);

    const res = store.advanceQuest('ghost-buster', 1);
    assert.equal(res.completedNow, true);
    store.close();
  });
});

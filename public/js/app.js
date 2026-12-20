import {
  getGamification,
  getInspect,
  getLogs,
  getSector,
  openLogStream,
  resetLayout,
  runProbes,
  saveBookmark,
  savePosition,
  savePreferences,
} from './api.js';
import { SoundEngine } from './audio.js';
import { HarborRenderer } from './renderers/harborRenderer.js';
import { RetroRenderer } from './renderers/retroRenderer.js';

const sound = new SoundEngine();
const renderers = {
  'harbor-town': new HarborRenderer(),
  'retro-dx': new RetroRenderer(),
};

const state = {
  adapter: 'mock',
  readOnly: true,
  envs: [],
  activeEnv: 'all',
  units: [],
  selectedId: null,
  selectedUnit: null,
  view: 'world',
  theme: 'harbor-town',
  skyMode: 'day',
  crtEnabled: true,
  calmMode: false,
  profile: { xp: 0, level: 1, callsign: 'Commander', theme: 'harbor-town', skyMode: 'day', crtEnabled: true, soundEnabled: false, calmMode: false },
  quests: [],
  bookmarks: [],
  logLines: [],
  logLevel: 'ALL',
  logQuery: '',
  liveStream: false,
  stopLogStream: null,
  bubbles: new Map(),
};

const el = (id) => document.getElementById(id);
const canvas = el('worldCanvas');
const ctx = canvas.getContext('2d');
let cw = 800, ch = 500;
let dragging = null;
let dragOffset = { x: 0, y: 0 };
let radialTarget = null;

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function toast(text) {
  const layer = el('toastLayer');
  const div = document.createElement('div');
  div.className = 'xp-toast';
  div.textContent = text;
  layer.appendChild(div);
  setTimeout(() => div.remove(), 2000);
}

function setTicker(text) {
  el('activityTicker').textContent = text;
}

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  cw = Math.max(300, rect.width);
  ch = Math.max(420, rect.height);
  canvas.width = cw * dpr;
  canvas.height = ch * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);

function applyThemeChrome() {
  const isRetro = state.theme === 'retro-dx';
  document.body.classList.toggle('theme-retro', isRetro);
  document.body.classList.toggle('theme-harbor', !isRetro);
  sound.mode = state.theme;

  el('btnThemeHarbor').classList.toggle('active', !isRetro);
  el('btnThemeRetro').classList.toggle('active', isRetro);
  el('btnCrt').classList.toggle('hidden', !isRetro);
  el('crtLayer').classList.toggle('hidden', !(isRetro && state.crtEnabled));
  el('btnCrt').textContent = state.crtEnabled ? 'CRT: ON' : 'CRT: OFF';
  el('brandBadge').textContent = isRetro ? 'DX' : '⚓';
  el('brandTitle').textContent = isRetro ? 'DOCKER QUEST DX' : 'Docker Quest';
  el('legendFlow').textContent = isRetro ? '🚚 Couriers = depends' : '🚚 Trucks = depends';
  el('legendHealth').textContent = isRetro ? '👾 Boss = issue · Zzz = exited' : '💨 Smoke = running · ⛈️ Cloud = issue';

  const skyLabels = { day: '☀️ Day', sunset: '🌅 Sunset', night: '🌙 Night' };
  el('btnSky').textContent = skyLabels[state.skyMode] || '☀️ Day';
  el('btnSound').textContent = sound.enabled ? '🔔 On' : '🔔 Off';
}

function renderProfileAndQuests() {
  const p = state.profile;
  const ranks = ['Deckhand', 'Deckhand', 'Dock Tech', 'Dock Tech', 'Harbor Eng', 'Fleet Cmdr', 'Kernel Admiral'];
  const rank = ranks[Math.min(p.level, ranks.length - 1)] || 'Kernel Admiral';
  el('rankLabel').textContent = `Lv ${p.level} · ${rank}`;
  el('xpValue').textContent = `${p.xp} XP`;
  el('xpBar').style.width = `${p.xp % 100}%`;

  const qList = el('questList');
  qList.innerHTML = state.quests
    .map((q) => {
      const done = q.status === 'completed';
      const label = done ? `✓ ${q.title}` : `${q.title}: ${q.progressCount}/${q.targetCount} (+${q.xpReward} XP)`;
      return `<span class="quest-chip ${done ? 'done' : ''}">${esc(label)}</span>`;
    })
    .join('');
}

function renderEnvSelect() {
  const sel = el('envSelect');
  const current = state.activeEnv;
  sel.innerHTML = '<option value="all">All Sectors</option>' +
    state.envs.map((e) => `<option value="${esc(e.id)}">${esc(e.name)} (${esc(e.urlHost)})</option>`).join('');
  sel.value = current;
}

function renderUnitHeader() {
  const u = state.selectedUnit;
  if (!u) {
    el('selName').textContent = 'Select a unit';
    el('selTier').textContent = '—';
    el('selMeta').textContent = '';
    el('selCpu').textContent = '—';
    el('selMem').textContent = '—';
    el('selStatus').textContent = '—';
    el('selProbeBadge').textContent = '—';
    el('actOpenApp').classList.add('hidden');
    el('actPortainer').classList.add('hidden');
    return;
  }

  const dotColor = u.state !== 'running' ? 'var(--muted)' : u.probe.ok ? 'var(--success)' : 'var(--error)';
  el('selDot').style.background = dotColor;
  el('selName').textContent = u.name;
  el('selTier').textContent = u.archetype;
  el('selMeta').textContent = `${u.envName} · ${u.image}`;
  el('selCpu').textContent = `${u.cpuPct.toFixed(1)}%`;
  el('selMem').textContent = u.memLimitMb ? `${u.memUsedMb}/${u.memLimitMb}M` : `${u.memUsedMb}M`;
  el('selStatus').textContent = u.state;
  el('selProbeBadge').textContent = u.probe.label;

  const openA = el('actOpenApp');
  if (u.url && u.primaryPort && u.archetype !== 'vault') {
    openA.href = u.url;
    openA.classList.remove('hidden');
  } else {
    openA.classList.add('hidden');
  }

  const portA = el('actPortainer');
  if (u.portUrl) {
    portA.href = u.portUrl;
    portA.classList.remove('hidden');
  } else {
    portA.classList.add('hidden');
  }
}

function renderLogs() {
  const box = el('logLines');
  const strip = el('heatStrip');
  const q = state.logQuery.trim().toLowerCase();
  const filtered = state.logLines.filter((l) => {
    if (state.logLevel !== 'ALL' && l.level !== state.logLevel) return false;
    if (q && !l.text.toLowerCase().includes(q)) return false;
    return true;
  });

  if (filtered.length === 0) {
    box.innerHTML = '<div class="log-ts">No log lines match the current filter.</div>';
  } else {
    box.innerHTML = filtered
      .map(
        (l, idx) =>
          `<div class="log-row" data-log-idx="${idx}" title="Click to bookmark line"><span class="log-ts">[${esc(l.ts)}]</span><span class="log-lvl-${l.level}">${l.level}</span> ${esc(l.text)}</div>`,
      )
      .join('');
    box.querySelectorAll('.log-row').forEach((row) => {
      row.addEventListener('click', async () => {
        const line = filtered[Number(row.dataset.logIdx)];
        if (!line || !state.selectedUnit) return;
        const out = await saveBookmark({
          envName: state.selectedUnit.envName,
          containerName: state.selectedUnit.name,
          logTs: line.ts,
          stream: line.stream,
          lineText: line.text,
        });
        state.bookmarks = out.bookmarks;
        renderBookmarks();
        toast(`Saved log line from ${state.selectedUnit.name}`);
      });
    });
  }

  strip.innerHTML = state.logLines
    .slice(-60)
    .map((l) => {
      const col = l.level === 'ERR' ? 'var(--error)' : l.level === 'WARN' ? 'var(--warning)' : 'transparent';
      return `<div class="heat-tick" style="background:${col}"></div>`;
    })
    .join('');

  box.scrollTop = box.scrollHeight;
}

function renderBookmarks() {
  const list = el('bookmarkList');
  if (state.bookmarks.length === 0) {
    list.innerHTML = '<div class="log-ts">Click any log line in the Logs tab to save it here.</div>';
    return;
  }
  list.innerHTML = state.bookmarks
    .map(
      (b) =>
        `<div class="kv-row"><span class="kv-key">${esc(b.container_name)} [${esc(b.log_ts)}]</span><span class="kv-val">${esc(b.line_text)}</span></div>`,
    )
    .join('');
}

async function loadInspectForSelected() {
  const u = state.selectedUnit;
  if (!u) return;
  try {
    const detail = await getInspect(u.envId, u.id);
    el('inspCmd').textContent = detail.command || '—';
    el('inspNetworks').innerHTML = detail.networks.length
      ? detail.networks.map((n) => `<span class="pill mono">${esc(n.name)} ${esc(n.ipAddress)}</span>`).join('')
      : '<span class="log-ts">No networks</span>';
    el('inspPorts').innerHTML = detail.ports.length
      ? detail.ports
          .map((p) => `<div class="kv-row"><span class="kv-key">${p.publicPort ? `${p.publicPort} → ${p.privatePort}` : `${p.privatePort}`}</span><span class="kv-val">${esc(p.type)}</span></div>`)
          .join('')
      : '<div class="log-ts">No exposed ports</div>';
    el('inspMounts').innerHTML = detail.mounts.length
      ? detail.mounts
          .map((m) => `<div class="kv-row"><span class="kv-key">${esc(m.destination)}</span><span class="kv-val">${esc(m.source)} (${m.rw ? 'rw' : 'ro'})</span></div>`)
          .join('')
      : '<div class="log-ts">No mounts</div>';
    el('inspEnv').innerHTML = detail.env.length
      ? detail.env.map((e) => `<div class="kv-row"><span class="kv-key">${esc(e.key)}</span><span class="kv-val">${esc(e.value)}</span></div>`).join('')
      : '<div class="log-ts">No env vars</div>';
    el('inspLabels').innerHTML = Object.keys(detail.labels).length
      ? Object.entries(detail.labels).map(([k, v]) => `<div class="kv-row"><span class="kv-key">${esc(k)}</span><span class="kv-val">${esc(v)}</span></div>`).join('')
      : '<div class="log-ts">No labels</div>';
  } catch (e) {
    el('inspCmd').textContent = `Error: ${e.message}`;
  }
}

function stopLiveLogs() {
  if (state.stopLogStream) {
    state.stopLogStream();
    state.stopLogStream = null;
  }
  el('btnLiveLogs').classList.remove('btn-live-on');
  el('btnLiveLogs').textContent = '● Live';
}

async function loadLogsForSelected() {
  const u = state.selectedUnit;
  if (!u) return;
  stopLiveLogs();
  try {
    const out = await getLogs(u.envId, u.id, 200);
    state.logLines = out.lines;
    renderLogs();
    await refreshGamification();
  } catch (e) {
    state.logLines = [{ ts: 'err', stream: 'stderr', level: 'ERR', text: e.message }];
    renderLogs();
  }
}

function toggleLiveLogs() {
  const u = state.selectedUnit;
  if (!u) return;
  if (state.stopLogStream) {
    stopLiveLogs();
    setTicker(`Stopped live log stream for ${u.name}`);
    return;
  }
  state.logLines = [];
  renderLogs();
  el('btnLiveLogs').classList.add('btn-live-on');
  el('btnLiveLogs').textContent = '■ Streaming';
  setTicker(`Streaming live logs for ${u.name}...`);
  state.stopLogStream = openLogStream(
    u.envId,
    u.id,
    (line) => {
      state.logLines.push(line);
      if (state.logLines.length > 400) state.logLines.shift();
      renderLogs();
    },
    () => {
      stopLiveLogs();
    },
  );
}

function renderMatrix() {
  const q = el('matrixSearch').value.trim().toLowerCase();
  const st = el('matrixState').value;
  const tbody = el('matrixBody');
  const rows = state.units.filter((u) => {
    if (st !== 'all' && u.state !== st) return false;
    if (q) {
      const hay = `${u.name} ${u.image} ${u.envName} ${u.archetype} ${u.primaryPort ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  tbody.innerHTML = rows
    .map((u) => {
      const col = u.state !== 'running' ? 'var(--muted)' : u.probe.ok ? 'var(--success)' : 'var(--error)';
      return `<tr data-id="${esc(u.id)}" class="${u.id === state.selectedId ? 'selected' : ''}">
        <td class="mono"><strong>${esc(u.name)}</strong></td>
        <td>${esc(u.envName)}</td>
        <td>${esc(u.archetype)}</td>
        <td><span class="status-dot" style="display:inline-block;margin-right:6px;background:${col}"></span>${esc(u.state)}</td>
        <td class="mono">${u.cpuPct.toFixed(1)}% · ${u.memUsedMb}/${u.memLimitMb || '?'}M</td>
        <td class="mono">${esc(u.probe.label)}</td>
        <td class="text-right">
          <button class="ctrl-btn" data-m="probe" data-id="${esc(u.id)}" type="button">Hail</button>
          <button class="ctrl-btn" data-m="logs" data-id="${esc(u.id)}" type="button">Logs</button>
        </td>
      </tr>`;
    })
    .join('');

  tbody.querySelectorAll('tr').forEach((tr) => {
    tr.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-m]');
      const id = btn ? btn.dataset.id : tr.dataset.id;
      const u = state.units.find((x) => x.id === id);
      if (!u) return;
      selectUnit(u);
      if (btn?.dataset.m === 'probe') probeSelected();
      if (btn?.dataset.m === 'logs') switchTab('logs');
    });
  });
}

function selectUnit(u) {
  state.selectedId = u.id;
  state.selectedUnit = u;
  sound.click();
  renderUnitHeader();
  renderMatrix();
  loadLogsForSelected();
  loadInspectForSelected();
}

function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  el('tabLogs').classList.toggle('hidden', tab !== 'logs');
  el('tabInspect').classList.toggle('hidden', tab !== 'inspect');
  el('tabBookmarks').classList.toggle('hidden', tab !== 'bookmarks');
}

async function probeSelected(target = state.selectedUnit) {
  if (!target) return;
  sound.scan();
  renderers[state.theme].triggerSweep();
  try {
    const out = await runProbes({ env: target.envId, containerId: target.id });
    for (const r of out.results) {
      const unit = state.units.find((u) => u.id === r.id);
      if (unit) unit.probe = r.probe;
      state.bubbles.set(r.id, { text: r.probe.label, ok: r.probe.ok, until: performance.now() + 2600 });
    }
    state.profile = out.profile;
    state.quests = out.quests;
    renderProfileAndQuests();
    renderUnitHeader();
    renderMatrix();
    if (out.xpAwarded > 0) {
      sound.xp();
      toast(`+${out.xpAwarded} XP · Probed ${target.name}`);
    }
    setTicker(`Probed ${target.name} → ${out.results[0]?.probe.label ?? 'done'}`);
  } catch (e) {
    sound.alert();
    setTicker(`Probe failed: ${e.message}`);
  }
}

async function probeAll() {
  sound.scan();
  renderers[state.theme].triggerSweep();
  try {
    const out = await runProbes({ env: state.activeEnv });
    for (const r of out.results) {
      const unit = state.units.find((u) => u.id === r.id);
      if (unit) unit.probe = r.probe;
      state.bubbles.set(r.id, { text: r.probe.label, ok: r.probe.ok, until: performance.now() + 2800 });
    }
    state.profile = out.profile;
    state.quests = out.quests;
    renderProfileAndQuests();
    renderUnitHeader();
    renderMatrix();
    if (out.xpAwarded > 0) {
      sound.xp();
      toast(`+${out.xpAwarded} XP · Radar Sweep`);
    }
    setTicker(`Radar sweep complete: ${out.results.length} units checked`);
  } catch (e) {
    setTicker(`Sweep failed: ${e.message}`);
  }
}

async function refreshSector() {
  const snap = await getSector(state.activeEnv);
  state.adapter = snap.adapter;
  state.readOnly = snap.readOnly;
  state.envs = snap.envs;
  state.units = snap.units;

  el('adapterPill').textContent = `adapter: ${snap.adapter}`;
  el('readOnlyPill').classList.toggle('hidden', !snap.readOnly);
  renderEnvSelect();

  if (state.selectedId) {
    state.selectedUnit = state.units.find((u) => u.id === state.selectedId) ?? null;
  }
  if (!state.selectedUnit && state.units.length > 0) {
    state.selectedUnit = state.units[0];
    state.selectedId = state.selectedUnit.id;
    loadLogsForSelected();
    loadInspectForSelected();
  }
  renderUnitHeader();
  renderMatrix();
}

async function refreshGamification() {
  const g = await getGamification();
  state.profile = g.profile;
  state.quests = g.quests;
  state.bookmarks = g.bookmarks;
  state.theme = g.profile.theme;
  state.skyMode = g.profile.skyMode;
  state.crtEnabled = g.profile.crtEnabled;
  state.calmMode = g.profile.calmMode;
  sound.enabled = g.profile.soundEnabled;
  applyThemeChrome();
  renderProfileAndQuests();
  renderBookmarks();
}

async function setTheme(nextTheme) {
  state.theme = nextTheme;
  applyThemeChrome();
  sound.click();
  await savePreferences({ theme: nextTheme });
}

// Command Palette
function openPalette() {
  el('paletteBackdrop').classList.remove('hidden');
  const input = el('paletteInput');
  input.value = '';
  renderPalette('');
  input.focus();
}

function closePalette() {
  el('paletteBackdrop').classList.add('hidden');
}

function renderPalette(query) {
  const q = query.trim().toLowerCase();
  const items = [
    { label: 'Theme: Cozy Cartoon Harbor Town', meta: 'harbor-town', run: () => setTheme('harbor-town') },
    { label: 'Theme: 16-Bit Retro Game DX', meta: 'retro-dx', run: () => setTheme('retro-dx') },
    { label: 'Action: Hail / Probe All Apps', meta: 'radar', run: () => probeAll() },
    ...state.units.map((u) => ({
      label: `Inspect ${u.name}${u.primaryPort ? ` :${u.primaryPort}` : ''}`,
      meta: `${u.envName} · ${u.state}`,
      run: () => selectUnit(u),
    })),
  ].filter((i) => !q || `${i.label} ${i.meta}`.toLowerCase().includes(q));

  const box = el('paletteResults');
  box.innerHTML = items
    .map((item, idx) => `<button class="palette-item" data-p-idx="${idx}" type="button"><span>${esc(item.label)}</span><span class="mono" style="color:var(--muted)">${esc(item.meta)}</span></button>`)
    .join('');
  box.querySelectorAll('.palette-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      items[Number(btn.dataset.pIdx)].run();
      closePalette();
    });
  });
}

// Canvas Pointer Events
const radial = el('radialMenu');
const hideRadial = () => { radial.classList.add('hidden'); radialTarget = null; };

canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2) return;
  hideRadial();
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const hit = renderers[state.theme].hitTest(x, y, cw, ch, state.units);
  if (hit) {
    selectUnit(hit);
    dragging = hit;
    dragOffset = { x: hit.position.x * cw - x, y: hit.position.y * ch - y };
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const r = canvas.getBoundingClientRect();
  const norm = renderers[state.theme].toNormalized(e.clientX - r.left + dragOffset.x, e.clientY - r.top + dragOffset.y, cw, ch);
  dragging.position.x = norm.x;
  dragging.position.y = norm.y;
});

window.addEventListener('pointerup', async () => {
  if (!dragging) return;
  const unit = dragging;
  dragging = null;
  await savePosition(unit.envName, unit.name, unit.position.x, unit.position.y).catch(() => {});
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const hit = renderers[state.theme].hitTest(x, y, cw, ch, state.units);
  if (!hit) { hideRadial(); return; }
  selectUnit(hit);
  radialTarget = hit;
  el('radialCenter').textContent = hit.name;
  radial.style.left = `${Math.max(110, Math.min(cw - 110, x))}px`;
  radial.style.top = `${Math.max(110, Math.min(ch - 110, y))}px`;
  radial.classList.remove('hidden');
});

radial.querySelectorAll('button[data-radial]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!radialTarget) return;
    const act = btn.dataset.radial;
    if (act === 'logs') switchTab('logs');
    if (act === 'inspect') switchTab('inspect');
    if (act === 'probe') probeSelected(radialTarget);
    if (act === 'open' && radialTarget.url) window.open(radialTarget.url, '_blank', 'noopener');
    hideRadial();
  });
});

// UI Wiring
el('btnThemeHarbor').onclick = () => setTheme('harbor-town');
el('btnThemeRetro').onclick = () => setTheme('retro-dx');
el('btnViewWorld').onclick = () => {
  el('canvasWrap').classList.remove('hidden');
  el('matrixWrap').classList.add('hidden');
  el('btnViewWorld').classList.add('active');
  el('btnViewMatrix').classList.remove('active');
  resizeCanvas();
};
el('btnViewMatrix').onclick = () => {
  el('canvasWrap').classList.add('hidden');
  el('matrixWrap').classList.remove('hidden');
  el('btnViewMatrix').classList.add('active');
  el('btnViewWorld').classList.remove('active');
  renderMatrix();
};
el('btnSky').onclick = async () => {
  const order = ['day', 'sunset', 'night'];
  state.skyMode = order[(order.indexOf(state.skyMode) + 1) % order.length];
  applyThemeChrome();
  await savePreferences({ skyMode: state.skyMode });
};
el('btnCrt').onclick = async () => {
  state.crtEnabled = !state.crtEnabled;
  applyThemeChrome();
  await savePreferences({ crtEnabled: state.crtEnabled });
};
el('btnSound').onclick = async () => {
  sound.enabled = !sound.enabled;
  applyThemeChrome();
  if (sound.enabled) sound.xp();
  await savePreferences({ soundEnabled: sound.enabled });
};
el('btnProbeAll').onclick = probeAll;
el('actProbe').onclick = () => probeSelected();
el('btnResetLayout').onclick = async () => {
  await resetLayout(state.activeEnv);
  await refreshSector();
  setTicker('Reset container positions to auto-layout');
};
el('envSelect').onchange = async (e) => {
  state.activeEnv = e.target.value;
  state.selectedId = null;
  state.selectedUnit = null;
  await refreshSector();
};
el('btnPalette').onclick = openPalette;
el('paletteBackdrop').addEventListener('click', (e) => { if (e.target === el('paletteBackdrop')) closePalette(); });
el('paletteInput').addEventListener('input', (e) => renderPalette(e.target.value));
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openPalette();
  } else if (e.key === 'Escape') {
    closePalette();
    hideRadial();
  }
});

document.querySelectorAll('.tab-btn').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
document.querySelectorAll('.lvl-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.logLevel = btn.dataset.lvl;
    document.querySelectorAll('.lvl-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderLogs();
  });
});
el('logSearch').addEventListener('input', (e) => { state.logQuery = e.target.value; renderLogs(); });
el('btnLiveLogs').addEventListener('click', toggleLiveLogs);
el('matrixSearch').addEventListener('input', renderMatrix);
el('matrixState').addEventListener('change', renderMatrix);

function frame(now) {
  if (!el('canvasWrap').classList.contains('hidden')) {
    renderers[state.theme].render(ctx, cw, ch, now, state);
  }
  requestAnimationFrame(frame);
}

async function boot() {
  resizeCanvas();
  await refreshGamification();
  await refreshSector();
  setInterval(() => refreshSector().catch(() => {}), 8000);
  requestAnimationFrame(frame);
}

boot();

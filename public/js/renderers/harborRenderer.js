const INK = '#1e293b';

const SKY = {
  day: {
    seaTop: '#38bdf8', seaMid: '#0ea5e9', seaBot: '#0369a1',
    cliff: '#b47b48', sand: '#fde68a', grass: '#7dd87d', grassHi: '#9be79b',
    road: '#d6d3d1', windowLit: '#fef08a', glow: 0.16, tint: 0,
  },
  sunset: {
    seaTop: '#fb923c', seaMid: '#0284c7', seaBot: '#1e3a8a',
    cliff: '#9a5b3c', sand: '#fcd34d', grass: '#65a30d', grassHi: '#84cc16',
    road: '#cbd5e1', windowLit: '#fde047', glow: 0.45, tint: 0.12,
  },
  night: {
    seaTop: '#0f2942', seaMid: '#0b2239', seaBot: '#071424',
    cliff: '#5c4033', sand: '#94835b', grass: '#2d6a4f', grassHi: '#40916c',
    road: '#64748b', windowLit: '#facc15', glow: 0.85, tint: 0.30,
  },
};

const TREES = [
  { x: 0.16, y: 0.28, s: 1.0, type: 'pine' },
  { x: 0.19, y: 0.31, s: 0.78, type: 'bush' },
  { x: 0.36, y: 0.22, s: 0.9, type: 'round' },
  { x: 0.63, y: 0.26, s: 0.85, type: 'pine' },
  { x: 0.67, y: 0.29, s: 0.72, type: 'round' },
  { x: 0.36, y: 0.75, s: 0.9, type: 'bush' },
  { x: 0.62, y: 0.69, s: 0.95, type: 'round' },
  { x: 0.16, y: 0.54, s: 0.8, type: 'round' },
];

export class HarborRenderer {
  constructor() {
    this.sweepUntil = 0;
    this.sweepStart = 0;
    this.smoke = [];
    this.rain = [];
    this.trucks = new Map();
    this.gulls = [
      { x: 0.14, y: 0.14, sp: 0.00018, ph: 0 },
      { x: 0.76, y: 0.18, sp: 0.00014, ph: 2.1 },
    ];
  }

  triggerSweep() {
    this.sweepStart = performance.now();
    this.sweepUntil = this.sweepStart + 1800;
  }

  hitTest(x, y, cw, ch, units) {
    for (let i = units.length - 1; i >= 0; i--) {
      const u = units[i];
      const ux = u.position.x * cw;
      const uy = u.position.y * ch;
      if (Math.hypot(ux - x, uy - y) <= 36) return u;
    }
    return null;
  }

  toNormalized(x, y, cw, ch) {
    return {
      x: Math.min(0.90, Math.max(0.10, x / cw)),
      y: Math.min(0.86, Math.max(0.14, y / ch)),
    };
  }

  ink(ctx, fill, lw = 2.4) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  box25D(ctx, cx, cy, w, h, d, frontCol, sideCol, topCol = null) {
    ctx.beginPath();
    ctx.moveTo(cx + w / 2, cy - h);
    ctx.lineTo(cx + w / 2 + d, cy - h - d * 0.55);
    ctx.lineTo(cx + w / 2 + d, cy - d * 0.55);
    ctx.lineTo(cx + w / 2, cy);
    ctx.closePath();
    this.ink(ctx, sideCol, 2.4);

    if (topCol) {
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy - h);
      ctx.lineTo(cx - w / 2 + d, cy - h - d * 0.55);
      ctx.lineTo(cx + w / 2 + d, cy - h - d * 0.55);
      ctx.lineTo(cx + w / 2, cy - h);
      ctx.closePath();
      this.ink(ctx, topCol, 2.4);
    }

    ctx.beginPath();
    ctx.rect(cx - w / 2, cy - h, w, h);
    this.ink(ctx, frontCol, 2.4);
  }

  win(ctx, x, y, w, h, lit, sky, arched = false) {
    ctx.beginPath();
    if (arched) ctx.roundRect(x, y, w, h, [w / 2, w / 2, 1, 1]);
    else ctx.roundRect(x, y, w, h, 2);
    this.ink(ctx, lit ? sky.windowLit : '#475569', 1.6);
    if (lit && sky.glow > 0.25) {
      ctx.save();
      ctx.globalAlpha = sky.glow * 0.35;
      ctx.fillStyle = sky.windowLit;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, w * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawTree(ctx, px, py, s, type, now) {
    const sway = Math.sin(now * 0.002 + px) * 1.4;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath(); ctx.ellipse(px + 3, py + 2, 13 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (type === 'bush') {
      ctx.beginPath();
      ctx.arc(px - 6 * s, py - 4 * s, 8 * s, 0, Math.PI * 2);
      ctx.arc(px + 6 * s, py - 3 * s, 7 * s, 0, Math.PI * 2);
      ctx.arc(px, py - 8 * s, 9 * s, 0, Math.PI * 2);
      this.ink(ctx, '#22c55e', 2);
      return;
    }
    ctx.beginPath(); ctx.roundRect(px - 3 * s, py - 12 * s, 6 * s, 14 * s, 2); this.ink(ctx, '#92400e', 2);
    if (type === 'pine') {
      for (let tier = 0; tier < 2; tier++) {
        const ty = py - (10 + tier * 10) * s;
        const tw = (15 - tier * 3.5) * s;
        ctx.beginPath();
        ctx.moveTo(px - tw, ty); ctx.lineTo(px + sway, ty - 17 * s); ctx.lineTo(px + tw, ty);
        ctx.closePath();
        this.ink(ctx, tier === 0 ? '#15803d' : '#16a34a', 2.2);
      }
    } else {
      ctx.beginPath(); ctx.arc(px + sway * 0.6, py - 20 * s, 13 * s, 0, Math.PI * 2); this.ink(ctx, '#16a34a', 2.2);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(px - 4 * s + sway * 0.6, py - 24 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawWaterTower(ctx, u, x, y, sky, now) {
    ctx.beginPath(); ctx.ellipse(x, y + 20, 27, 10, 0, 0, Math.PI * 2); this.ink(ctx, '#cbd5e1', 2.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 2); ctx.lineTo(x - 20, y + 20);
    ctx.moveTo(x + 16, y - 2); ctx.lineTo(x + 20, y + 20);
    ctx.moveTo(x - 17, y + 4); ctx.lineTo(x + 18, y + 16);
    ctx.moveTo(x + 17, y + 4); ctx.lineTo(x - 18, y + 16);
    ctx.stroke();

    ctx.beginPath(); ctx.roundRect(x - 24, y - 36, 48, 36, 9); this.ink(ctx, '#e2e8f0', 2.5);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x - 16, y - 30, 32, 22, 6); ctx.clip();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 16, y - 30, 32, 22);
    if (u.state === 'running') {
      const fillH = Math.max(6, ((u.memPct || 40) / 100) * 20);
      const wave = Math.sin(now * 0.005) * 2;
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(x - 16, y - 8);
      ctx.lineTo(x - 16, y - 8 - fillH + wave);
      ctx.quadraticCurveTo(x, y - 8 - fillH - wave, x + 16, y - 8 - fillH + wave);
      ctx.lineTo(x + 16, y - 8); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(x - 16, y - 30, 32, 22, 6); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();

    ctx.beginPath(); ctx.arc(x + 25, y - 18, 7, 0, Math.PI * 2); this.ink(ctx, '#ef4444', 2);
    ctx.beginPath(); ctx.moveTo(x - 28, y - 34); ctx.lineTo(x, y - 54); ctx.lineTo(x + 28, y - 34); ctx.closePath();
    this.ink(ctx, '#0ea5e9', 2.5);
  }

  drawLighthouse(ctx, u, x, y, sky, now) {
    const sweeping = now < this.sweepUntil;
    if (sweeping || (sky.glow > 0.3 && u.state === 'running')) {
      const ang = sweeping
        ? ((now - this.sweepStart) / 1800) * Math.PI * 2.2
        : (now * 0.0008) % (Math.PI * 2);
      ctx.save();
      ctx.translate(x - 4, y - 44);
      ctx.rotate(ang);
      const len = sweeping ? 320 : 170;
      const grad = ctx.createLinearGradient(0, 0, len, 0);
      grad.addColorStop(0, sweeping ? 'rgba(253, 224, 71, 0.72)' : 'rgba(253, 224, 71, 0.36)');
      grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, -45); ctx.lineTo(len, 45); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    this.box25D(ctx, x + 17, y + 18, 22, 18, 9, '#fef3c7', '#e2c992');
    ctx.beginPath();
    ctx.moveTo(x + 4, y); ctx.lineTo(x + 17, y - 10); ctx.lineTo(x + 30, y);
    ctx.lineTo(x + 38, y - 5); ctx.lineTo(x + 26, y - 14); ctx.lineTo(x + 17, y - 10);
    ctx.closePath(); this.ink(ctx, '#dc2626', 2.2);
    this.win(ctx, x + 12, y + 6, 9, 8, u.state === 'running', sky);

    const tx = x - 4;
    ctx.beginPath();
    ctx.moveTo(tx - 15, y + 20); ctx.lineTo(tx - 9, y - 34); ctx.lineTo(tx + 9, y - 34); ctx.lineTo(tx + 15, y + 20);
    ctx.closePath(); this.ink(ctx, '#f8fafc', 2.5);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tx - 15, y + 20); ctx.lineTo(tx - 9, y - 34); ctx.lineTo(tx + 9, y - 34); ctx.lineTo(tx + 15, y + 20);
    ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(tx - 16, y + 2, 32, 10);
    ctx.fillRect(tx - 16, y - 22, 32, 10);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(tx - 15, y + 20); ctx.lineTo(tx - 9, y - 34); ctx.lineTo(tx + 9, y - 34); ctx.lineTo(tx + 15, y + 20);
    ctx.closePath(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();

    ctx.beginPath(); ctx.roundRect(tx - 13, y - 38, 26, 5, 2); this.ink(ctx, '#334155', 2);
    ctx.beginPath(); ctx.roundRect(tx - 9, y - 50, 18, 12, 3); this.ink(ctx, u.state === 'running' ? '#fde047' : '#94a3b8', 2.2);
    ctx.beginPath(); ctx.moveTo(tx - 12, y - 50); ctx.lineTo(tx, y - 62); ctx.lineTo(tx + 12, y - 50); ctx.closePath(); this.ink(ctx, '#dc2626', 2.4);
  }

  drawBank(ctx, u, x, y, sky, now) {
    this.box25D(ctx, x - 2, y + 20, 54, 6, 12, '#e2e8f0', '#94a3b8');
    this.box25D(ctx, x - 2, y + 14, 48, 30, 12, '#fef9c3', '#e5d48b');
    for (const cx of [-20, -10, 6, 16]) {
      ctx.beginPath(); ctx.rect(x + cx - 2, y - 14, 5, 28); this.ink(ctx, '#ffffff', 1.8);
    }
    this.win(ctx, x - 8, y - 4, 12, 18, u.state === 'running', sky, true);
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 32); ctx.lineTo(x + 12, y - 39); ctx.lineTo(x + 36, y - 22); ctx.lineTo(x + 24, y - 16);
    ctx.closePath(); this.ink(ctx, '#059669', 2.4);
    ctx.beginPath();
    ctx.moveTo(x - 29, y - 16); ctx.lineTo(x - 2, y - 34); ctx.lineTo(x + 25, y - 16);
    ctx.closePath(); this.ink(ctx, '#10b981', 2.4);

    const coinRx = Math.max(3, Math.abs(Math.cos(now * 0.003)) * 10);
    ctx.beginPath(); ctx.ellipse(x - 2, y - 46, coinRx, 10, 0, 0, Math.PI * 2); this.ink(ctx, '#facc15', 2.2);
    if (coinRx > 6) {
      ctx.fillStyle = '#92400e'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('$', x - 2, y - 45);
    }
  }

  drawClocktower(ctx, u, x, y, sky, now) {
    this.box25D(ctx, x + 13, y - 16, 8, 22, 5, '#cbd5e1', '#94a3b8');
    this.box25D(ctx, x - 3, y + 18, 36, 20, 11, '#e7e5e4', '#a8a29e');
    this.box25D(ctx, x - 3, y - 2, 36, 26, 11, '#ffedd5', '#fed7aa');
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 48); ctx.lineTo(x + 10, y - 54); ctx.lineTo(x + 28, y - 34); ctx.lineTo(x + 16, y - 28);
    ctx.closePath(); this.ink(ctx, '#c2410c', 2.4);
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 28); ctx.lineTo(x - 3, y - 49); ctx.lineTo(x + 18, y - 28);
    ctx.closePath(); this.ink(ctx, '#f97316', 2.4);

    ctx.beginPath(); ctx.arc(x - 3, y - 15, 11, 0, Math.PI * 2); this.ink(ctx, '#ffffff', 2.2);
    const ang = (now * 0.0022) % (Math.PI * 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 15); ctx.lineTo(x - 3 + Math.cos(ang) * 7, y - 15 + Math.sin(ang) * 7);
    ctx.moveTo(x - 3, y - 15); ctx.lineTo(x - 3, y - 22);
    ctx.stroke();
    this.win(ctx, x - 9, y + 2, 12, 16, u.state === 'running', sky, true);
  }

  drawCrane(ctx, u, x, y, _sky, now) {
    this.box25D(ctx, x - 4, y + 18, 44, 24, 12, '#cbd5e1', '#94a3b8', '#eab308');
    ctx.beginPath(); ctx.roundRect(x - 18, y, 22, 18, 2); this.ink(ctx, '#334155', 2);
    ctx.beginPath(); ctx.rect(x - 15, y + 9, 8, 8); this.ink(ctx, '#fb923c', 1.6);
    const swing = Math.sin(now * 0.002) * 5;
    ctx.beginPath(); ctx.rect(x + 10, y - 24, 7, 18); this.ink(ctx, '#facc15', 2.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(x + 6, y - 24); ctx.lineTo(x + 34, y - 40 + swing * 0.35); ctx.stroke();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x + 34, y - 40 + swing * 0.35); ctx.lineTo(x + 32 + swing * 0.45, y - 16); ctx.stroke();
    this.box25D(ctx, x + 32 + swing * 0.45, y - 6, 12, 10, 4, '#fb923c', '#c2410c', '#fdba74');
  }

  drawTugboat(ctx, u, x, y, sky, now) {
    const bob = Math.sin(now * 0.003) * 3;
    const by = y + bob;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(x, by + 16, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 27, by + 2); ctx.quadraticCurveTo(x, by + 8, x + 27, by + 2);
    ctx.lineTo(x + 20, by + 16); ctx.quadraticCurveTo(x, by + 21, x - 21, by + 16);
    ctx.closePath(); this.ink(ctx, u.state === 'exited' ? '#64748b' : '#ef4444', 2.5);
    ctx.beginPath(); ctx.roundRect(x - 16, by - 12, 24, 15, 5); this.ink(ctx, '#f8fafc', 2.2);
    this.win(ctx, x - 11, by - 8, 13, 7, u.state === 'running', sky);
    ctx.beginPath(); ctx.roundRect(x - 2, by - 22, 8, 10, 2); this.ink(ctx, '#334155', 2);
    if (u.state !== 'running') {
      const zOff = (now * 0.025) % 16;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.font = 'bold 12px monospace';
      ctx.strokeText('Zzz', x + 20, by - 14 - zOff * 0.5);
      ctx.fillText('Zzz', x + 20, by - 14 - zOff * 0.5);
    }
  }

  render(ctx, cw, ch, now, state) {
    const sky = SKY[state.skyMode] || SKY.day;
    const units = state.units;
    const calm = state.calmMode;

    ctx.clearRect(0, 0, cw, ch);
    const sea = ctx.createLinearGradient(0, 0, 0, ch);
    sea.addColorStop(0, sky.seaTop); sea.addColorStop(0.55, sky.seaMid); sea.addColorStop(1, sky.seaBot);
    ctx.fillStyle = sea; ctx.fillRect(0, 0, cw, ch);

    if (!calm) {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
      for (let wy = 28; wy < ch; wy += 48) {
        for (let wx = ((wy * 1.9 + now * 0.016) % 130) - 40; wx < cw; wx += 130) {
          ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 12, wy - 4, wx + 24, wy); ctx.stroke();
        }
      }
    }

    const ix = cw * 0.10, iy = ch * 0.14, iw = cw * 0.72, ih = ch * 0.70;
    const foam = calm ? 0 : Math.sin(now * 0.003) * 2.5;
    ctx.beginPath(); ctx.roundRect(ix - 16 - foam, iy - 6, iw + 32 + foam * 2, ih + 34 + foam, 60);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(ix - 10, iy + 14, iw + 20, ih + 12, 54); this.ink(ctx, sky.cliff, 3);
    ctx.beginPath(); ctx.roundRect(ix - 10, iy - 6, iw + 20, ih + 12, 52); this.ink(ctx, sky.sand, 3);
    ctx.beginPath(); ctx.roundRect(ix + 6, iy + 8, iw - 12, ih - 16, 40); this.ink(ctx, sky.grass, 2.4);
    ctx.fillStyle = sky.grassHi; ctx.beginPath(); ctx.ellipse(cw * 0.42, ch * 0.36, iw * 0.28, ih * 0.18, -0.1, 0, Math.PI * 2); ctx.fill();

    // Wooden Dry Dock Pier
    const px = cw * 0.69, py = ch * 0.72;
    for (const lx of [px + 10, px + 60, px + 110]) {
      ctx.beginPath(); ctx.roundRect(lx, py + 44, 8, 18, 2); this.ink(ctx, '#5c3a21', 2);
    }
    ctx.beginPath(); ctx.roundRect(px, py, Math.max(150, cw * 0.22), 50, 8); this.ink(ctx, '#92400e', 2.5);
    ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'left';
    ctx.fillText('DRY DOCK SLIP', px + 10, py + 16);

    // Dependency Roads
    const byName = new Map(units.map((u) => [u.name.toLowerCase(), u]));
    for (const u of units) {
      for (const depName of u.depends) {
        const dep = byName.get(depName.toLowerCase());
        if (!dep) continue;
        const x0 = dep.position.x * cw, y0 = dep.position.y * ch + 16;
        const x2 = u.position.x * cw, y2 = u.position.y * ch + 16;
        const mx = (x0 + x2) / 2, my = (y0 + y2) / 2 + 12;
        const broken = dep.state !== 'running' || (u.probe && !u.probe.ok && u.probe.checkedAt);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.lineWidth = 8; ctx.strokeStyle = broken ? '#ef4444' : sky.road; ctx.stroke();

        if (!calm && dep.state === 'running' && u.state === 'running') {
          const key = `${dep.id}->${u.id}`;
          const prev = this.trucks.get(key) ?? Math.random();
          const t = (prev + 0.0028) % 1;
          this.trucks.set(key, t);
          const q = 1 - t;
          const tx = q * q * x0 + 2 * q * t * mx + t * t * x2;
          const ty = q * q * y0 + 2 * q * t * my + t * t * y2;
          ctx.beginPath(); ctx.roundRect(tx - 6, ty - 5, 12, 8, 3); this.ink(ctx, '#38bdf8', 1.8);
        }
      }
    }

    for (const tr of TREES) {
      this.drawTree(ctx, tr.x * cw, tr.y * ch, tr.s, tr.type, calm ? 0 : now);
    }

    const sorted = [...units].sort((a, b) => a.position.y - b.position.y);
    for (const u of sorted) {
      const ux = u.position.x * cw;
      const uy = u.position.y * ch;
      if (!calm && u.state === 'running' && u.archetype === 'app' && Math.random() < 0.035) {
        this.smoke.push({ x: ux + 12, y: uy - 34, r: 4, a: 0.7 });
      }
      if (!calm && u.probe && !u.probe.ok && u.probe.checkedAt && u.state === 'running' && Math.random() < 0.3) {
        this.rain.push({ x: ux + (Math.random() - 0.5) * 38, y: uy - 50, life: 1 });
      }
    }

    this.smoke = this.smoke.filter((p) => p.a > 0.05);
    for (const p of this.smoke) {
      p.y -= 0.45; p.x += 0.2; p.r += 0.08; p.a -= 0.01;
      ctx.globalAlpha = p.a; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    for (const u of sorted) {
      const x = u.position.x * cw;
      const y = u.position.y * ch;
      const isSel = u.id === state.selectedId;
      const isUnhealthy = u.state === 'running' && u.probe && !u.probe.ok && Boolean(u.probe.checkedAt);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath(); ctx.ellipse(x + 4, y + 22, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
      if (isSel) {
        ctx.beginPath(); ctx.ellipse(x, y + 21, 36, 14, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.2; ctx.stroke();
      }

      if (u.archetype === 'vault') this.drawWaterTower(ctx, u, x, y, sky, now);
      else if (u.archetype === 'middle') this.drawLighthouse(ctx, u, x, y, sky, now);
      else if (u.archetype === 'worker') this.drawCrane(ctx, u, x, y, sky, now);
      else if (u.archetype === 'ghost') this.drawTugboat(ctx, u, x, y, sky, now);
      else if (u.name.toLowerCase().includes('finance') || u.name.toLowerCase().includes('bank')) this.drawBank(ctx, u, x, y, sky, now);
      else this.drawClocktower(ctx, u, x, y, sky, now);

      if (isUnhealthy) {
        const cy = y - 62 + Math.sin(now * 0.006) * 2;
        ctx.beginPath();
        ctx.arc(x - 12, cy, 12, 0, Math.PI * 2);
        ctx.arc(x + 2, cy - 4, 15, 0, Math.PI * 2);
        ctx.arc(x + 17, cy + 1, 11, 0, Math.PI * 2);
        this.ink(ctx, '#475569', 2.2);
        ctx.beginPath(); ctx.moveTo(x + 2, cy + 8); ctx.lineTo(x - 4, cy + 18); ctx.lineTo(x + 2, cy + 18); ctx.lineTo(x - 3, cy + 28);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.stroke();
      }

      const label = u.primaryPort ? `${u.name} :${u.primaryPort}` : u.name;
      ctx.font = 'bold 12px monospace';
      const tw = ctx.measureText(label).width + 14;
      ctx.beginPath(); ctx.roundRect(x - tw / 2, y + 29, tw, 21, 8);
      this.ink(ctx, isSel ? '#fef08a' : '#ffffff', 2.2);
      ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 40);

      const bubble = state.bubbles.get(u.id);
      if (bubble && bubble.until > now) {
        const bw = ctx.measureText(bubble.text).width + 14;
        ctx.beginPath(); ctx.roundRect(x - bw / 2, y - 78, bw, 22, 8);
        this.ink(ctx, bubble.ok ? '#dcfce7' : '#fee2e2', 2);
        ctx.fillStyle = '#0f172a'; ctx.fillText(bubble.text, x, y - 67);
      }
    }

    this.rain = this.rain.filter((r) => r.life > 0);
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 2;
    for (const r of this.rain) {
      r.y += 2.8; r.life -= 0.05;
      ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 2, r.y + 7); ctx.stroke();
    }

    if (!calm) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      for (const g of this.gulls) {
        g.x = (g.x + g.sp) % 1.1;
        const gx = (g.x - 0.05) * cw;
        const gy = g.y * ch + Math.sin(now * 0.004 + g.ph) * 4;
        const flap = Math.sin(now * 0.01 + g.ph) * 3;
        ctx.beginPath();
        ctx.moveTo(gx - 7, gy - flap); ctx.quadraticCurveTo(gx - 3, gy - 4, gx, gy);
        ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 7, gy - flap); ctx.stroke();
      }
    }

    if (sky.tint > 0) {
      ctx.fillStyle = `rgba(15, 23, 42, ${sky.tint * 0.25})`;
      ctx.fillRect(0, 0, cw, ch);
    }
  }
}

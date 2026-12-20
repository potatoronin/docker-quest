const VW = 384;
const VH = 240;

const PAL = {
  '.': null,
  k: '#181425', w: '#ffffff', s: '#b8c4d8', S: '#7b8aa8', d: '#4c5773',
  c: '#5ce1e6', C: '#209cee', b: '#1e579c', r: '#ff4d4d', R: '#b91c3b',
  g: '#5ee86b', G: '#269447', e: '#145c3c', y: '#ffe64d', Y: '#e89d1e',
  o: '#ff8c3b', O: '#c94c24', t: '#d99a5b', T: '#9c5a3c', m: '#5e3429',
  p: '#b76ee8', P: '#7e3bb5', a: '#ffe0a3',
};

const SPRITES = {
  pine: [
    '.....k.....','....kgk....','....kGk....','...kggGk...','...kGegk...',
    '..kgggGek..','..kGGeGGk..','.kggggGGek.','.kGGeeeeGk.','kggggGGGekk',
    'keeeeeeeekk','....kTk....','....kmk....','....kmk....','...kkkkk...',
  ],
  oak: [
    '...kkkkkkk...','..kgggggGGk..','.kggwggggGGk.','kggggggGGGGek','kgggGGGGGGekk',
    'kggGGGGeeeekk','.kGGeeeeeekk.','..kkkkkkkkk..','.....kTk.....','.....kTm.....',
    '.....kTm.....','.....kmk.....','....kkkkk....',
  ],
  vault: [
    '........kkkk........','.......kcccck.......','......kccwwcck......','.....kbbbbbbbbk.....',
    '....ksSSSSSSSSdk....','...kssssssssssSdk...','...ksccccccccSSdk...','...kscwwcccccSSdk...',
    '...ksccccccccSSdk...','...ksccCccCccSSdk...','...ksccccccccSSdk...','...ksCCccccCCSSdk...',
    '...kssssssssssSdk...','...kdddddSSdddddk...','..kkkkkkkkkkkkkkkk..','..ksSSSSSddSSSSSdk..',
    '..ksSddddkkddddSdk..','..ksk..kccck..kSdk..','..ksk..kcCck..kSdk..','..ksk..kbbbk..kSdk..',
    '..kdk..kkkkk..kddk..','.kddk.........kdddk.','.kkkk.........kkkkk.',
  ],
  middle: [
    '.....kkkk...........','....krrrrk..........','...krrRRrrk.........','...kkkkkkkk.........',
    '...kyaaayyk.........','...kyaaaayk.........','..kkkkkkkkkk........','..kddddddddk........',
    '...kwwwwwSk.........','...kwwwwwSk.........','...krrrrrRk.........','...krrrrrRk.........',
    '..kwwwwwwSSk........','..kwwwwwwSSk........','..krrrrrrRRk........','..krrrrrrRRk........',
    '.kwwwwwwwwSSk.......','.kwwwwwwwwSSk.......','.krrrrrrrRRRk.kkkkk.','.kwwwwwwwwSSkkooOOk.',
    '.kwwwwwwwwSSkooooOOk','kssssssssssdkkkkkkkk','kssddssssssdkssaaSSk','kssddssssssdkssaaSSk',
    'kddmmdddddddkssttmSk','kkkkkkkkkkkkkkkkkkkk',
  ],
  bank: [
    '..........kkkk..........','........kggggggk........','......kggggggggGGk......','....kggggggggggggGGk....',
    '..kggggggggggggggggGGk..','.kkkkkkkkkkkkkkkkkkkkkk.','.kswwwwwwwwwwwwwwwwwwSk.','.ksSssssssssssssssssSSk.',
    '.ksk.kssdk.kssdk.kskSSk.','.ksk.kssdk.kssdk.kskSSk.','.ksk.kssdk.kaadk.kskSSk.','.ksk.kssdk.kaadk.kskSSk.',
    '.ksk.kssdk.kattk.kskSSk.','.ksk.kssdk.kattk.kskSSk.','.kssSSSSSSSkattkSSSSSSk.','.kdddddddddTTTTddddddddk',
    'kssssssssssssssssssssssk','kddddddddddddddddddddddk','kkkkkkkkkkkkkkkkkkkkkkkk',
  ],
  app: [
    '.......kkkk.........','......koooOk........','.....kkoooOOk...kkk.','....kooooooOOk..ksk.',
    '...kkooooooOOOk.kdk.','..koooooooooOOOkddk.','.kkkkkkkkkkkkkkkkkk.','.ktttttttTTTTtttttk.',
    '.kttkkkkkkTTTTttttk.','.kttkwwwwkTTTTtaatk.','.kttkwkkwkTTTTtaatk.','.kttkwkwwkTTTTttttk.',
    '.kttkwwwwkTTTTttttk.','.kttkkkkkkTTTTttttk.','.kmmmmmmmmmmmmmmmmk.','.ksSSSSSSddSSSSSSdk.',
    '.ksSaaSSSddSSaaSSdk.','.ksSaaSSSddSSaaSSdk.','.kssmmmmmddmmmmmsdk.','.kddmmmmddddmmmmddk.',
    'kkkkkkkkkkkkkkkkkkkk',
  ],
  worker: [
    '..........kkkkkkkkkkkk','.........kyyyyyyyyyyyk','.........kyk.k....k..k','.........kyk......k..k',
    '.........kyk.....kOOk.','.kkkkkkkkkyk.....kOOk.','ksssssssskyk.....kkkk.','kssssssssSyk..........',
    'kssddddddSyk..........','ksdddddddkkk..........','ksdkkkkkkdSk..........','ksdkddddkdSk..........',
    'ksdkdoookdSk..........','ksdkdOOOkdSk..........','ksdkddddkdSk..........','kddddddddddk..........',
    'kkkkkkkkkkkk..........',
  ],
  ghost: [
    '.......kkk..........','.......kdk..........','.....kkkkkkk........','....kwwaawwSk.......',
    '....kwwwwwwSk.......','.kkkkkkkkkkkkkkk....','krrrrrrrrrrrrrrRk...','krroorrrrrrRrrRRk...',
    'kRRRRRRRRRRRRRRk....','.kmmmmmmmmmmmmk.....','..kkkkkkkkkkkk......',
  ],
  boss: [
    '.....kkkkkk.......','...kkpppppPkk.....','.kkppppppppPPkk...','kppppwppppppPPPk..',
    'kppkrrkppkrrkPPk..','kppkrrkppkrrkPPk..','kPPPPPPPPPPPPPPk..','.kkkkkkyykkkkkk...',
    '......kyyk........','.....kyyk.........','......kyk.........',
  ],
  coin0: ['..kkk..','.kyyyk.','kywyYYk','kyyYyyk','kyyYYyk','.kYYYk.','..kkk..'],
  coin1: ['..kkk..','..kyk..','.kywYk.','.kyYYk.','.kyYYk.','..kYk..','..kkk..'],
  courier: ['.kkkkkkk.','krrrrwrrk','krrrrrrRk','kkkkkkkkk','.kk...kk.'],
};

const SKY_PAL = {
  day: { waterA: '#1d7cd6', waterB: '#1661b5', foam: '#8ce8ff', sand: '#e8c47c', sandShade: '#c49354', cliff: '#7d4d3a', grassA: '#3eb857', grassB: '#339e4b', grassC: '#5ce06b', road: '#c2b9a7', roadDark: '#8c8374', win: '#ffe0a3', tint: null },
  sunset: { waterA: '#3a579a', waterB: '#25396e', foam: '#ffb385', sand: '#d49d6a', sandShade: '#a66b46', cliff: '#5e332d', grassA: '#338f4d', grassB: '#266e3d', grassC: '#58b85a', road: '#a89f96', roadDark: '#736b66', win: '#ffd147', tint: 'rgba(180, 70, 50, 0.12)' },
  night: { waterA: '#13284f', waterB: '#0c1b38', foam: '#4f8fba', sand: '#7a725e', sandShade: '#544b3d', cliff: '#382524', grassA: '#1f5e48', grassB: '#174738', grassC: '#2b7d5b', road: '#5c6678', roadDark: '#3f4757', win: '#ffe64d', tint: 'rgba(8, 12, 34, 0.24)' },
};

const TREES = [
  { nx: 0.16, ny: 0.28, k: 'pine' }, { nx: 0.19, ny: 0.34, k: 'oak' },
  { nx: 0.36, ny: 0.24, k: 'oak' },  { nx: 0.64, ny: 0.26, k: 'pine' },
  { nx: 0.67, ny: 0.31, k: 'oak' },  { nx: 0.16, ny: 0.58, k: 'pine' },
  { nx: 0.38, ny: 0.78, k: 'oak' },  { nx: 0.62, ny: 0.74, k: 'pine' },
];

export class RetroRenderer {
  constructor() {
    this.buf = document.createElement('canvas');
    this.buf.width = VW;
    this.buf.height = VH;
    this.bctx = this.buf.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;
    this.scanR = -1;
    this.couriers = new Map();
    this.smoke = [];
  }

  triggerSweep() {
    this.scanR = 6;
  }

  hitTest(x, y, cw, ch, units) {
    const vx = (x / cw) * VW;
    const vy = (y / ch) * VH;
    for (let i = units.length - 1; i >= 0; i--) {
      const u = units[i];
      const ux = u.position.x * VW;
      const uy = u.position.y * VH;
      if (Math.abs(ux - vx) <= 16 && vy >= uy - 28 && vy <= uy + 10) return u;
    }
    return null;
  }

  toNormalized(x, y, cw, ch) {
    return {
      x: Math.min(0.90, Math.max(0.10, x / cw)),
      y: Math.min(0.88, Math.max(0.15, y / ch)),
    };
  }

  px(x, y, w, h, col) {
    this.bctx.fillStyle = col;
    this.bctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  drawSprite(grid, cx, bottomY, override = null) {
    const h = grid.length;
    const w = grid[0].length;
    const sx = Math.round(cx - w / 2);
    const sy = Math.round(bottomY - h);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const ch = grid[r][c];
        if (ch === '.') continue;
        const col = (override && override[ch]) || PAL[ch];
        if (col) {
          this.bctx.fillStyle = col;
          this.bctx.fillRect(sx + c, sy + r, 1, 1);
        }
      }
    }
  }

  render(ctx, cw, ch, now, state) {
    const sky = SKY_PAL[state.skyMode] || SKY_PAL.day;
    const units = state.units;
    const frame2 = state.calmMode ? 0 : Math.floor(now / 420) % 2;
    const frame4 = state.calmMode ? 0 : Math.floor(now / 220) % 4;

    this.px(0, 0, VW, VH, sky.waterB);
    this.px(0, 0, VW, 150, sky.waterA);
    for (let dx = 0; dx < VW; dx += 4) {
      this.px(dx, 148, 2, 2, sky.waterB);
      this.px(dx + 2, 150, 2, 2, sky.waterA);
    }
    if (state.skyMode === 'night') {
      for (let sx = 12; sx < VW; sx += 29) {
        const sy = ((sx * 17) % 24) + 4;
        this.px(sx, sy, 1, 1, ((sx + frame2) % 3) === 0 ? PAL.w : PAL.c);
      }
    }
    for (let wy = 10; wy < VH - 8; wy += 18) {
      for (let wx = ((wy * 3) % 34) + 6; wx < VW - 10; wx += 38) {
        const shift = (((wx + wy) % 2 === 0 ? frame2 : 1 - frame2) * 2);
        this.px(wx + shift, wy, 6, 1, sky.foam);
        this.px(wx + shift + 2, wy + 1, 2, 1, sky.foam);
      }
    }

    const ix = 34, iy = 28, iw = 282, ih = 178;
    const foam = frame2 ? 2 : 1;
    this.px(ix - 3 - foam, iy - 1, iw + 6 + foam * 2, ih + 14 + foam, sky.foam);
    this.px(ix - 2, iy - 2, iw + 4, ih + 14, PAL.k);
    this.px(ix, iy + ih - 4, iw, 14, sky.cliff);
    this.px(ix, iy, iw, ih, sky.sand);
    this.px(ix, iy + ih - 6, iw, 6, sky.sandShade);
    this.px(ix + 7, iy + 7, iw - 14, ih - 16, PAL.k);
    this.px(ix + 8, iy + 8, iw - 16, ih - 18, sky.grassA);
    for (let gy = iy + 12; gy < iy + ih - 16; gy += 12) {
      for (let gx = ix + 14; gx < ix + iw - 18; gx += 16) {
        if (((gx + gy) % 24) === 0) this.px(gx, gy, 3, 2, sky.grassB);
        if (((gx * 7 + gy) % 19) === 0) this.px(gx + 5, gy + 3, 2, 2, sky.grassC);
      }
    }

    const px = 276, py = 174;
    this.px(px - 1, py - 1, 84, 34, PAL.k);
    this.px(px, py, 82, 32, PAL.T);
    for (let pl = px + 6; pl < px + 80; pl += 8) this.px(pl, py, 1, 32, PAL.m);
    this.px(px + 3, py - 8, 2, 8, PAL.k);
    this.px(px + 2, py - 10, 4, 3, frame2 ? PAL.y : PAL.o);

    const byName = new Map(units.map((u) => [u.name.toLowerCase(), u]));
    for (const u of units) {
      for (const depName of u.depends) {
        const dep = byName.get(depName.toLowerCase());
        if (!dep) continue;
        const x1 = Math.round(dep.position.x * VW), y1 = Math.round(dep.position.y * VH) + 4;
        const x2 = Math.round(u.position.x * VW), y2 = Math.round(u.position.y * VH) + 4;
        const midX = Math.round((x1 + x2) / 2);
        const broken = dep.state !== 'running' || (u.probe && !u.probe.ok && u.probe.checkedAt);
        const seg = (ax, ay, bx, by) => {
          const rx = Math.min(ax, bx) - 3, ry = Math.min(ay, by) - 3;
          const rw = Math.abs(bx - ax) + 6, rh = Math.abs(by - ay) + 6;
          this.px(rx - 1, ry - 1, rw + 2, rh + 2, PAL.k);
          this.px(rx, ry, rw, rh, broken ? PAL.r : sky.roadDark);
          this.px(rx + 1, ry + 1, rw - 2, rh - 2, broken ? PAL.O : sky.road);
        };
        seg(x1, y1, midX, y1); seg(midX, y1, midX, y2); seg(midX, y2, x2, y2);

        if (!state.calmMode && dep.state === 'running' && u.state === 'running') {
          const key = `${dep.id}->${u.id}`;
          const prev = this.couriers.get(key) ?? Math.random();
          const t = (prev + 0.0028) % 1;
          this.couriers.set(key, t);
          let cx, cy;
          if (t < 0.33) { cx = x1 + (midX - x1) * (t / 0.33); cy = y1; }
          else if (t < 0.66) { cx = midX; cy = y1 + (y2 - y1) * ((t - 0.33) / 0.33); }
          else { cx = midX + (x2 - midX) * ((t - 0.66) / 0.34); cy = y2; }
          this.drawSprite(SPRITES.courier, cx, cy + 2, { r: PAL.c, R: PAL.d });
        }
      }
    }

    for (const tr of TREES) {
      this.drawSprite(SPRITES[tr.k], Math.round(tr.nx * VW), Math.round(tr.ny * VH));
    }

    if (this.scanR >= 0) {
      this.scanR += 4;
      const ox = VW / 2, oy = VH / 2;
      for (let a = 0; a < Math.PI * 2; a += 0.14) {
        this.px(ox + Math.cos(a) * this.scanR, oy + Math.sin(a) * this.scanR, 2, 2, PAL.y);
      }
      if (this.scanR > 260) this.scanR = -1;
    }

    const sorted = [...units].sort((a, b) => a.position.y - b.position.y);
    for (const u of sorted) {
      const isUnhealthy = u.state === 'running' && u.probe && !u.probe.ok && Boolean(u.probe.checkedAt);
      const bx = Math.round(u.position.x * VW) + (isUnhealthy && frame4 % 2 === 0 ? 1 : 0);
      const by = Math.round(u.position.y * VH) + (u.archetype === 'ghost' && frame2 ? 1 : 0);

      if (u.id === state.selectedId) {
        const cy = by - 31 + (frame2 ? 1 : 0);
        this.px(bx - 3, cy - 3, 7, 1, PAL.k);
        this.px(bx - 2, cy - 2, 5, 1, PAL.y);
        this.px(bx - 1, cy - 1, 3, 1, PAL.y);
        this.px(bx, cy, 1, 1, PAL.y);
      }

      this.px(bx - 10, by + 1, 20, 3, 'rgba(24, 20, 37, 0.35)');
      const spriteKey = u.archetype === 'app' && u.name.toLowerCase().includes('finance') ? 'bank' : u.archetype;
      this.drawSprite(SPRITES[spriteKey] || SPRITES.app, bx, by + 2, { a: u.state === 'running' ? sky.win : PAL.d });

      if (spriteKey === 'bank' && u.state === 'running') {
        this.drawSprite(frame2 ? SPRITES.coin0 : SPRITES.coin1, bx, by - 20 - frame2);
      }
      if (u.archetype === 'vault' && u.state === 'running' && frame2) {
        this.px(bx - 2, by - 14, 1, 1, PAL.w);
        this.px(bx + 2, by - 12, 1, 1, PAL.w);
      }
      if (isUnhealthy) {
        this.drawSprite(SPRITES.boss, bx, by - 24 + frame2);
      }
    }

    if (sky.tint) {
      this.bctx.fillStyle = sky.tint;
      this.bctx.fillRect(0, 0, VW, VH);
    }

    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, 0, 0, VW, VH, 0, 0, cw, ch);

    const sx = cw / VW;
    const sy = ch / VH;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const u of sorted) {
      const cx = u.position.x * cw;
      const cy = u.position.y * ch;
      const isSel = u.id === state.selectedId;
      const label = u.primaryPort ? `${u.name}:${u.primaryPort}` : u.name;
      const tw = ctx.measureText(label).width + 12;
      const lx = Math.round(cx - tw / 2);
      const ly = Math.round(cy + 8);
      ctx.fillStyle = PAL.k; ctx.fillRect(lx - 2, ly - 2, tw + 4, 21);
      ctx.fillStyle = isSel ? '#ffe64d' : '#181425'; ctx.fillRect(lx, ly, tw, 17);
      ctx.fillStyle = isSel ? '#181425' : '#f1f5f9';
      ctx.fillText(label, cx, ly + 9);

      const bubble = state.bubbles.get(u.id);
      if (bubble && bubble.until > now) {
        const bw = ctx.measureText(bubble.text).width + 12;
        const bx = Math.round(cx - bw / 2);
        const by = Math.round(cy - 34 * sy);
        ctx.fillStyle = PAL.k; ctx.fillRect(bx - 2, by - 2, bw + 4, 22);
        ctx.fillStyle = bubble.ok ? '#5ee86b' : '#ff4d4d'; ctx.fillRect(bx, by, bw, 18);
        ctx.fillStyle = '#181425'; ctx.fillText(bubble.text, cx, by + 9);
      }
    }
  }
}

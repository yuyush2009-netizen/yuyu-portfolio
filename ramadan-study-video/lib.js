// Shared helpers: math, easing, text, speech bubbles, UI, transitions.
export const LW = 1920, LH = 1080;
export const C = {
  navy: '#141B3D', indigo: '#2A2F6E', ink: '#1B2150', gold: '#F4B942', goldD: '#C98A1E',
  orange: '#F28C38', red: '#D64545', teal: '#1FA39A', tealD: '#167A73', cream: '#FFF4DF',
  pink: '#E86A92', purple: '#7B5EA7', white: '#FFFFFF', green: '#3DBE6E', sky: '#4FB3F0',
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const sstep = (k) => k * k * (3 - 2 * k);
export const eOut = (k) => 1 - Math.pow(1 - k, 3);
export const eIn = (k) => k * k * k;
export const eInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const eBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
export const eElastic = (k) => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (2 * Math.PI / 3)) + 1);
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
// pop-in scale: 0 → overshoot → 1
export const pop = (t, t0, d = 0.35) => (t < t0 ? 0 : eBack(seg(t, t0, t0 + d)));

export const FONT = {
  title: (s) => `700 ${s}px Marhey`,
  titleM: (s) => `600 ${s}px Marhey`,
  body: (s) => `700 ${s}px "Baloo Bhaijaan 2"`,
  bodyX: (s) => `800 ${s}px "Baloo Bhaijaan 2"`,
  latin: (s) => `900 ${s}px Montserrat`,
};

export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// greedy RTL word wrap
export function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function text(ctx, str, x, y, { font = FONT.body(48), color = C.white, align = 'center', rtl = true, stroke = null, strokeW = 0, shadow = null, alpha = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = font; ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = shadow; ctx.shadowBlur = 0; ctx.shadowOffsetY = 6; }
  if (stroke) { ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.strokeText(str, x, y); ctx.shadowColor = 'transparent'; }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.restore();
}

// ── speech bubble ────────────────────────────────────────────────
// tip = point the tail aims at (speaker's head). Box sits above the tip.
// words reveal one by one (whole words, so Arabic joining is never broken).
export function bubble(ctx, t, { t0, t1, tipX, tipY, str, who, cast, maxW = 640, side = 0, size = 46, place = 'above', dx = 0 }) {
  if (t < t0 || t > t1 + 0.25) return;
  const k = eBack(seg(t, t0, t0 + 0.32));
  const out = seg(t, t1, t1 + 0.22);
  const sc = k * (1 - eIn(out));
  if (sc <= 0.01) return;
  ctx.save();
  ctx.font = FONT.body(size);
  const lines = wrap(ctx, str, maxW);
  const lh = size * 1.32;
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const bw = tw + 70, bh = lines.length * lh + 46;
  let bx = tipX - bw / 2 + side * bw * 0.28 + dx;
  bx = clamp(bx, 30, LW - bw - 30);
  let by = place === 'above' ? tipY - 46 - bh : tipY + 46;
  by = clamp(by, 28, LH - bh - 28);
  // scale from tail tip
  ctx.translate(tipX, tipY); ctx.scale(sc, sc); ctx.translate(-tipX, -tipY);
  ctx.globalAlpha = clamp(sc * 1.4);
  const col = cast[who].color;
  // shadow plate
  ctx.fillStyle = 'rgba(10,12,40,0.28)'; rr(ctx, bx + 8, by + 10, bw, bh, 34); ctx.fill();
  // tail
  const tx = clamp(tipX, bx + 50, bx + bw - 50);
  const baseY = place === 'above' ? by + bh - 4 : by + 4;
  ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(tx - 26, baseY); ctx.quadraticCurveTo(tx - 6, (baseY + tipY) / 2, tipX, tipY + (place === 'above' ? -10 : 10)); ctx.quadraticCurveTo(tx + 6, (baseY + tipY) / 2 + 6, tx + 26, baseY); ctx.closePath(); ctx.fill(); ctx.stroke();
  rr(ctx, bx, by, bw, bh, 34); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.white; ctx.fillRect(tx - 22, baseY - (place === 'above' ? 6 : 2), 44, 8);
  // name tag
  ctx.font = FONT.bodyX(28); const nw = ctx.measureText(cast[who].name).width + 34;
  ctx.fillStyle = col; rr(ctx, bx + bw - nw - 26, by - 22, nw, 42, 21); ctx.fill();
  text(ctx, cast[who].name, bx + bw - 26 - nw / 2, by - 1, { font: FONT.bodyX(28), color: C.white });
  // words, revealed right→left
  const nWords = str.split(' ').length;
  const shown = Math.ceil(nWords * clamp((t - t0 - 0.12) / Math.min(1.4, nWords * 0.11)));
  let count = 0;
  ctx.font = FONT.body(size); ctx.direction = 'rtl'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
  lines.forEach((ln, i) => {
    const words = ln.split(' ');
    const lw = ctx.measureText(ln).width;
    let x = bx + bw / 2 + lw / 2;
    const y = by + 23 + lh * (i + 0.5) + 2;
    for (const w of words) {
      const ww = ctx.measureText(w + ' ').width;
      if (count < shown) { ctx.fillStyle = C.ink; ctx.fillText(w, x, y); }
      x -= ww; count++;
    }
  });
  ctx.restore();
}

// ── khayamiya fabric tile (Egyptian Ramadan tent-fabric pattern) ────────────
let _tile = null;
export function khayamiyaTile(scale = 1) {
  if (_tile) return _tile;
  const S = Math.round(180 * scale); const c = new OffscreenCanvas(S, S); const g = c.getContext('2d');
  const u = S / 180;
  g.fillStyle = '#F7E7C6'; g.fillRect(0, 0, S, S);
  // central star-diamond medallion
  const star = (cx, cy, r, n, col, rot = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n; const rr2 = i % 2 ? r * 0.5 : r; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } g.closePath(); g.fillStyle = col; g.fill(); };
  g.fillStyle = '#C8342F'; g.beginPath(); g.moveTo(90 * u, 8 * u); g.lineTo(172 * u, 90 * u); g.lineTo(90 * u, 172 * u); g.lineTo(8 * u, 90 * u); g.closePath(); g.fill();
  g.fillStyle = '#F7E7C6'; g.beginPath(); g.moveTo(90 * u, 26 * u); g.lineTo(154 * u, 90 * u); g.lineTo(90 * u, 154 * u); g.lineTo(26 * u, 90 * u); g.closePath(); g.fill();
  star(90 * u, 90 * u, 58 * u, 8, '#1E5BA8', Math.PI / 8);
  star(90 * u, 90 * u, 34 * u, 8, '#F2B233');
  g.fillStyle = '#1F8F5F'; g.beginPath(); g.arc(90 * u, 90 * u, 12 * u, 0, Math.PI * 2); g.fill();
  // corner quarter-flowers
  for (const [cx, cy] of [[0, 0], [S, 0], [0, S], [S, S]]) { star(cx, cy, 30 * u, 6, '#1F8F5F'); g.fillStyle = '#F2B233'; g.beginPath(); g.arc(cx, cy, 10 * u, 0, Math.PI * 2); g.fill(); }
  _tile = c; return c;
}

// full-screen fabric wipe, right → left. p: 0..1, fully covered at p=0.5
export function fabricWipe(ctx, p) {
  if (p <= 0 || p >= 1) return;
  const bandW = LW + 520;
  const x = lerp(LW + 60, -bandW - 60, eInOut(p));
  ctx.save();
  ctx.beginPath();
  // zig-zag leading/trailing edges
  ctx.moveTo(x + 120, 0);
  for (let y = 0; y <= LH; y += 60) ctx.lineTo(x + ((y / 60) % 2 ? 60 : 120), y);
  ctx.lineTo(x + bandW - 120, LH);
  for (let y = LH; y >= 0; y -= 60) ctx.lineTo(x + bandW - ((y / 60) % 2 ? 60 : 120), y);
  ctx.closePath();
  ctx.save(); ctx.clip();
  const pat = ctx.createPattern(khayamiyaTile(), 'repeat');
  ctx.translate(x * 0.35, 0);
  ctx.fillStyle = pat; ctx.fillRect(-x * 0.35 - 10, 0, LW + 40 + Math.abs(x), LH);
  ctx.restore();
  ctx.lineWidth = 14; ctx.strokeStyle = '#C8342F'; ctx.stroke();
  ctx.restore();
}

// ── section banner (top-right) and time-of-day chip (top-left) ─────────
export function sectionBanner(ctx, t, t0, n, label) {
  const k = eBack(seg(t, t0 + 0.55, t0 + 1.05)); if (k <= 0) return;
  ctx.save();
  ctx.font = FONT.title(46); const w = ctx.measureText(label).width + 150;
  const x = LW - 40 - w * k + (1 - k) * 0, y = 34;
  ctx.globalAlpha = clamp(k * 1.2);
  ctx.fillStyle = 'rgba(10,12,40,0.25)'; rr(ctx, x + 6, y + 8, w, 86, 43); ctx.fill();
  ctx.fillStyle = C.ink; rr(ctx, x, y, w, 86, 43); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = C.gold; ctx.stroke();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x + w - 46, y + 43, 32, 0, Math.PI * 2); ctx.fill();
  text(ctx, n, x + w - 46, y + 45, { font: FONT.title(42), color: C.ink });
  text(ctx, label, x + w - 92, y + 44, { font: FONT.title(44), color: C.white, align: 'right' });
  ctx.restore();
}
export function timeChip(ctx, t, t0, label, kind) {
  const k = eBack(seg(t, t0 + 0.75, t0 + 1.2)); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(k * 1.2);
  ctx.font = FONT.bodyX(36); const w = ctx.measureText(label).width + 110;
  const x = 40, y = 40;
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(255,255,255,0.92)'; rr(ctx, 0, 0, w, 74, 37); ctx.fill();
  icon(ctx, kind, 44, 37, 24);
  text(ctx, label, w - 24, 39, { font: FONT.bodyX(36), color: C.ink, align: 'right' });
  ctx.restore();
}

// tiny time-of-day icons
export function icon(ctx, kind, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  if (kind === 'moon' || kind === 'night' || kind === 'predawn') {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.rect(-r, -r, 2 * r, 2 * r); ctx.arc(r * 0.45, -r * 0.25, r * 0.85, 0, Math.PI * 2); ctx.fill('evenodd');
  } else if (kind === 'dawn' || kind === 'sunset') {
    ctx.fillStyle = kind === 'dawn' ? '#F7A072' : C.orange;
    ctx.beginPath(); ctx.arc(0, r * 0.25, r * 0.8, Math.PI, 0); ctx.fill();
    ctx.fillRect(-r * 1.1, r * 0.3, r * 2.2, r * 0.18);
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5; ctx.fillRect(Math.cos(a) * r * 1.05 - 2, r * 0.25 + Math.sin(a) * r * 1.05 - 2, 5, 5); }
  } else {
    ctx.fillStyle = kind === 'asr' ? C.orange : C.gold;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05); ctx.stroke(); }
  }
  ctx.restore();
}

// check / cross badges
export function badge(ctx, x, y, r, ok, sc = 1) {
  if (sc <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.fillStyle = ok ? C.green : C.red; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.white; ctx.lineWidth = r * 0.24; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (ok) { ctx.moveTo(-r * 0.45, 0); ctx.lineTo(-r * 0.1, r * 0.35); ctx.lineTo(r * 0.5, -r * 0.35); }
  else { ctx.moveTo(-r * 0.38, -r * 0.38); ctx.lineTo(r * 0.38, r * 0.38); ctx.moveTo(r * 0.38, -r * 0.38); ctx.lineTo(-r * 0.38, r * 0.38); }
  ctx.stroke(); ctx.restore();
}

// sparkle star
export function sparkle(ctx, x, y, r, a = 1, col = C.gold) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.quadraticCurveTo(0, 0, 0, r); ctx.quadraticCurveTo(0, 0, -r, 0); ctx.quadraticCurveTo(0, 0, 0, -r); ctx.fill();
  ctx.restore();
}

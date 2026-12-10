// window.AD.render(t) draws frame t (seconds) — the live preview and the offline renderer share it.
// Timing (scenes, dialogue, cues) lives in story.json.
import { LW, LH, C, clamp, lerp, seg, sstep, eOut, eIn, eInOut, eBack, hash, pop, FONT, rr, text, bubble, fabricWipe, sectionBanner, timeChip, badge, sparkle } from './lib.js';
import * as A from './art.js';

const FPS = 30;
let S, DURATION = 180;
const cv = document.getElementById('stage'); cv.width = LW; cv.height = LH;
const ctx = cv.getContext('2d');

// ─────────────────────────── dialogue timing ───────────────────────────
function prep() {
  const L = S.lines;
  L.forEach((ln, i) => {
    const sc = S.scenes.find((s) => ln.t >= s.t0 && ln.t < s.t1);
    const nxt = L[i + 1];
    ln.t1 = ln.end ?? Math.min(nxt ? nxt.t - 0.14 : sc.t1 - 0.3, sc.t1 - 0.3);
    const n = ln.text.split(' ').length;
    ln.talkEnd = Math.min(ln.t1 - 0.05, ln.t + 0.3 + n * 0.33);
  });
}
const lineAt = (who, t) => S.lines.find((l) => l.who === who && t >= l.t && t < l.talkEnd);
function mouth(who, t) {
  const l = lineAt(who, t); if (!l) return 0;
  const v = Math.abs(Math.sin(t * 13.3 + who.charCodeAt(0))) * (0.55 + 0.45 * Math.abs(Math.sin(t * 4.1 + 1.7)));
  return clamp(0.12 + 0.88 * v) * clamp((l.talkEnd - t) / 0.08) * clamp((t - l.t) / 0.06);
}
const talking = (who, t) => !!lineAt(who, t);
function blink(t, seed) { const p = 2.9 + hash(seed) * 1.8; const ph = (t + hash(seed + 5) * p) % p; return ph < 0.12 ? 1 : 0; }

// ─────────────────────────── poses ───────────────────────────
const mixA = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const ARM = {
  fold: [0.5, -1.9], down: [0.18, 0.1], head: [2.7, 0.84], up: [2.95, 0.15], hip: [0.75, -2.5],
  write: (t) => [0.42 + 0.05 * Math.sin(t * 9), -1.72 + 0.14 * Math.sin(t * 11)],
  wave: (t) => [2.4, -0.45 + 0.45 * Math.sin(t * 8)],
  point: [1.75, 0.25], chest: [0.35, -2.45], cheer: [2.75, -0.35],
};
function boy(o) { return A.person(ctx, { kind: 'boy', mouth: mouth('Y', o.t), blink: blink(o.t, 1), legs: 'hidden', ...o }); }
function girl(o) { return A.person(ctx, { kind: 'girl', mouth: mouth('M', o.t), blink: blink(o.t, 2), legs: 'hidden', ...o }); }
function nour(t, x, y, s, o = {}) {
  const talk = talking('N', t);
  const armR = o.armR ?? (talk ? [1.35 + 0.45 * Math.sin(t * 3.2), 0.5 + 0.3 * Math.sin(t * 4.7)] : [0.9, 0.5]);
  const armL = o.armL ?? (talk ? [1.0 + 0.25 * Math.sin(t * 2.6 + 1), 0.5] : [0.9, 0.5]);
  return A.nour(ctx, x, y, s, t, { mouth: mouth('N', t), blink: blink(t, 3), armR, armL, ...o });
}
const tipOf = (r, dy = -8) => [r.top[0], r.top[1] + dy];

// ─────────────────────────── small FX & icons ───────────────────────────
function zzz(x, y, t, a = 1) {
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.55 + i / 3) % 1);
    text(ctx, 'z', x + k * 70 + Math.sin(t * 2 + i) * 8, y - k * 150, { font: FONT.latin(30 + k * 34), color: '#FFFFFF', rtl: false, alpha: a * Math.sin(k * Math.PI), stroke: C.indigo, strokeW: 6 });
  }
}
function sparkBurst(x, y, t, t0, n = 8, R = 150, col = C.gold) {
  const k = seg(t, t0, t0 + 0.9); if (k <= 0 || k >= 1) return;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + hash(i) * 0.4; const r = eOut(k) * R * (0.7 + hash(i + 3) * 0.5); sparkle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 18 * (1 - k) + 6, 1 - k * k, col); }
}
function poof(x, y, t, t0, R = 170) {
  const k = seg(t, t0, t0 + 0.6); if (k <= 0 || k >= 1) return;
  ctx.save(); ctx.globalAlpha = 1 - k;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const r = eOut(k) * R; ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FFE7A0'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 46 * (1 - k * 0.6), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function stress(x, y, t, a = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(t * 3); ctx.strokeStyle = '#2A1A12'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); for (let i = 0; i < 60; i++) { const ang = i * 0.42, r = 10 + i * 0.55; ctx.lineTo(Math.cos(ang) * r * 1.5, Math.sin(ang) * r * 0.8); } ctx.stroke(); ctx.restore();
}
function sweat(x, y, t, a = 1) {
  const k = (t * 0.9) % 1; ctx.save(); ctx.globalAlpha = a * (1 - k); ctx.fillStyle = '#8FD3FF';
  const yy = y + k * 40; ctx.beginPath(); ctx.moveTo(x, yy - 18); ctx.quadraticCurveTo(x + 12, yy, x, yy + 6); ctx.quadraticCurveTo(x - 12, yy, x, yy - 18); ctx.fill(); ctx.restore();
}
function splash(x, y, t, t0) {
  const k = seg(t, t0, t0 + 0.7); if (k <= 0 || k >= 1) return;
  ctx.save(); ctx.fillStyle = '#7CC8FF';
  for (let i = 0; i < 14; i++) { const a = -Math.PI + (i / 13) * Math.PI * 1.0 + (hash(i) - 0.5) * 0.3; const v = 230 + hash(i + 7) * 160; const px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 420 * k * k; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(px, py, 9, 13, a, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function beams(x, y, w, h, a, dir = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const g = ctx.createLinearGradient(x, y, x + dir * 900, y + 700); g.addColorStop(0, `rgba(255,236,170,${0.20 * a})`); g.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = g; const ox = x + (i / 4) * w * dir;
    ctx.beginPath(); ctx.moveTo(ox, y + i * h * 0.12); ctx.lineTo(ox + dir * w * 0.18, y + i * h * 0.12); ctx.lineTo(ox + dir * 1000, y + h + 520); ctx.lineTo(ox + dir * 760, y + h + 560); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function lampGlow(x, y, r, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,190,90,${0.35 * a})`); g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function ic(kind, x, y, r, col = C.white) {
  ctx.save(); ctx.translate(x, y);
  const k = r / 55;
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  switch (kind) {
    case 'atom': case 'flask': case 'quran': ctx.scale(k, k); A.ICON[kind](ctx, 0, 0); break;
    case 'math': text(ctx, 'π', 0, 2, { font: FONT.latin(r * 1.2), color: col, rtl: false }); break;
    case 'book': ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(0, -r * 0.45); ctx.quadraticCurveTo(-r * 0.4, -r * 0.65, -r * 0.8, -r * 0.5); ctx.lineTo(-r * 0.8, r * 0.5); ctx.quadraticCurveTo(-r * 0.4, r * 0.35, 0, r * 0.55); ctx.quadraticCurveTo(r * 0.4, r * 0.35, r * 0.8, r * 0.5); ctx.lineTo(r * 0.8, -r * 0.5); ctx.quadraticCurveTo(r * 0.4, -r * 0.65, 0, -r * 0.45); ctx.lineTo(0, r * 0.55); ctx.stroke(); break;
    case 'zzz': text(ctx, 'Zz', 0, 2, { font: FONT.latin(r * 0.95), color: col, rtl: false }); break;
    case 'drop': ctx.beginPath(); ctx.moveTo(0, -r * 0.75); ctx.quadraticCurveTo(r * 0.65, r * 0.05, r * 0.45, r * 0.4); ctx.arc(0, r * 0.25, r * 0.5, 0.3, Math.PI - 0.3); ctx.quadraticCurveTo(-r * 0.65, r * 0.05, 0, -r * 0.75); ctx.fill(); break;
    case 'window': ctx.lineWidth = r * 0.12; ctx.strokeRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2); ctx.beginPath(); ctx.moveTo(0, -r * 0.6); ctx.lineTo(0, r * 0.6); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(r * 0.6, 0); ctx.stroke(); break;
    case 'pen': ctx.rotate(-0.7); ctx.fillRect(-r * 0.14, -r * 0.7, r * 0.28, r * 1.1); ctx.beginPath(); ctx.moveTo(-r * 0.14, r * 0.45); ctx.lineTo(0, r * 0.75); ctx.lineTo(r * 0.14, r * 0.45); ctx.fill(); break;
    case 'clock': ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.4); ctx.moveTo(0, 0); ctx.lineTo(r * 0.3, r * 0.1); ctx.stroke(); break;
    case 'brain': ctx.lineWidth = r * 0.11; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.28, -r * 0.15, r * 0.34, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(s * r * 0.3, r * 0.25, r * 0.3, 0, Math.PI * 2); ctx.stroke(); } break;
    case 'repeat': ctx.lineWidth = r * 0.13; ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0.3, Math.PI * 1.6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(r * 0.62, -r * 0.05); ctx.lineTo(r * 0.5, r * 0.4); ctx.lineTo(r * 0.2, r * 0.12); ctx.fill(); break;
    case 'mosque': ctx.beginPath(); ctx.arc(0, r * 0.05, r * 0.42, Math.PI, 0); ctx.fill(); ctx.fillRect(-r * 0.5, r * 0.05, r, r * 0.45); ctx.fillRect(r * 0.55, -r * 0.55, r * 0.14, r * 1.05); ctx.fillRect(-r * 0.69, -r * 0.55, r * 0.14, r * 1.05); break;
    case 'tv': ctx.lineWidth = r * 0.12; rr(ctx, -r * 0.75, -r * 0.45, r * 1.5, r * 1.0, r * 0.15); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.8); ctx.lineTo(0, -r * 0.48); ctx.lineTo(r * 0.3, -r * 0.8); ctx.stroke(); break;
    case 'walk': ctx.beginPath(); ctx.arc(r * 0.1, -r * 0.6, r * 0.16, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.moveTo(r * 0.05, -r * 0.4); ctx.lineTo(-r * 0.1, r * 0.1); ctx.lineTo(-r * 0.4, r * 0.65); ctx.moveTo(-r * 0.1, r * 0.1); ctx.lineTo(r * 0.3, r * 0.65); ctx.moveTo(-r * 0.4, -r * 0.1); ctx.lineTo(0, -r * 0.3); ctx.lineTo(r * 0.4, -r * 0.05); ctx.stroke(); break;
  }
  ctx.restore();
}
// info-column pill (RTL: icon circle on the right, label to its left)
function pill(cx, cy, w, h, col, label, kind, sc, { size = 44, ok = null, okSc = 0 } = {}) {
  if (sc <= 0.01) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(10,12,40,0.28)'; rr(ctx, -w / 2 + 6, -h / 2 + 9, w, h, h / 2); ctx.fill();
  ctx.fillStyle = C.white; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(w / 2 - h / 2, 0, h / 2 - 9, 0, Math.PI * 2); ctx.fill();
  ic(kind, w / 2 - h / 2, 0, h * 0.36);
  text(ctx, label, w / 2 - h - 12, 3, { font: FONT.bodyX(size), color: C.ink, align: 'right' });
  if (ok !== null) badge(ctx, -w / 2 + 4, -h / 2 + 8, h * 0.28, ok, okSc);
  ctx.restore();
}
// in-and-out scale helper for timed UI elements
const life = (t, a, b, din = 0.38, dout = 0.25) => (t < a || t > b ? 0 : eBack(seg(t, a, a + din)) * (1 - eIn(seg(t, b - dout, b))));
const COL = 1705; // info column x

function shoppingBag(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#8A5A3B'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 4, 22, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#E0B07A'; ctx.beginPath(); ctx.moveTo(-46, 6); ctx.lineTo(46, 6); ctx.lineTo(52, 110); ctx.lineTo(-52, 110); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3DBE6E'; ctx.beginPath(); ctx.ellipse(-20, 2, 16, 26, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#D9A066'; ctx.beginPath(); ctx.ellipse(18, -2, 26, 12, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#C8342F'; ctx.fillRect(-52, 50, 104, 14);
  ctx.restore();
}
function rooftop() {
  const g = ctx.createLinearGradient(0, 985, 0, LH); g.addColorStop(0, '#3A2E5C'); g.addColorStop(1, '#221A3A');
  ctx.fillStyle = g; ctx.fillRect(0, 985, LW, LH - 985);
  ctx.fillStyle = '#4B3D73'; ctx.fillRect(0, 975, LW, 16);
}
const clockAng = (h, m) => [((h % 12) + m / 60) / 12 * Math.PI * 2, (m / 60) * Math.PI * 2];

// ─────────────────────────── shared sets ───────────────────────────
// study room: window left, desk centre, info column right
function studyRoom(t, key, { clock = null, beamsA = 0, lamp = 0, curtains = 0 } = {}) {
  A.wall(ctx, key);
  A.windowFrame(ctx, 300, 170, 460, 390, key, t, { curtains });
  beams(300, 170, 460, 390, beamsA, 1);
  A.bunting(ctx, t, -20, LW + 20, 10, 42, 26);
  if (clock) A.wallClock(ctx, 1160, 210, 54, ...clockAng(...clock));
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.ellipse(1160, 1000, 640, 40, 0, 0, Math.PI * 2); ctx.fill();
  void lamp;
}
function deskFront(t, { lamp = 0, book = 1, stack = 1, flip = 0 } = {}) {
  A.deskTop(ctx, 820, 700, 680);
  A.deskLamp(ctx, 905, 702, lamp);
  if (stack) A.bookStack(ctx, 1420, 702, 4, 0.8);
  if (book) A.openBook(ctx, 1160, 716, 0.9, '#1E5BA8', t, flip);
}
function tableRoom(t, key) {
  A.wall(ctx, key);
  A.windowFrame(ctx, 1320, 130, 380, 320, key, t);
  A.bunting(ctx, t, -20, LW + 20, 10, 42, 26);
  A.hangingLantern(ctx, 960, 40, 0.75, t, '#C8342F', key === 'sunset' ? 0.7 : 1);
}

// ═══════════════════════════ SCENES ═══════════════════════════
// each returns bubble anchors: { Y:{tip,place,dx,maxW}, ... }
const SC = {};

SC.hook = (t) => {
  A.wall(ctx, 'night');
  A.windowFrame(ctx, 300, 170, 460, 390, 'night', t);
  A.bunting(ctx, t, -20, LW + 20, 10, 42, 26);
  const spin = t < 3.6 ? t * t * 1.6 : 3.6 * 3.6 * 1.6 + (t - 3.6) * 0.3;
  A.wallClock(ctx, 1720, 260, 82, spin * 0.083, spin);
  if (t < 3.6) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(1720, 260, 108 + i * 14, -0.5 - t * 3 - i, 0.4 - t * 3 - i); ctx.stroke(); } ctx.restore(); }
  // Mariam walks in from the right
  const mk = seg(t, 7.0, 7.9);
  const mx = lerp(2150, 1610, eOut(mk));
  const slump = seg(t, 10.6, 10.95);
  const toHead = seg(t, 3.9, 4.25) * (1 - seg(t, 10.4, 10.7));
  const Yr = boy({
    t, x: 1160, y: 780 + slump * 16,
    armL: mixA(mixA(ARM.fold, ARM.head, toHead), [0.3, -1.6], slump), armR: mixA(mixA(ARM.fold, ARM.head, toHead), [0.3, -1.6], slump),
    eyes: t < 4 ? 'wide' : slump > 0.5 ? 'sleepy' : 'open', brow: 'worry', mouthType: t < 4 ? 'o' : 'frown',
    tilt: toHead * Math.sin(t * 5) * 0.06 + slump * 0.14, look: t >= 7.2 && t < 10.6 ? [0.8, 0] : [0, 0.3],
  });
  let Mr = null;
  if (t >= 7.0) {
    Mr = girl({
      t, x: mx, y: 770 + slump * 14, legs: mk < 1 ? 'walk' : 'stand', walk: t * 10,
      armL: mk < 1 ? [0.2 + Math.sin(t * 10) * 0.25, 0.2] : mixA(ARM.down, [0.05, 0.05], slump), armR: mk < 1 ? [0.2 - Math.sin(t * 10) * 0.25, 0.2] : mixA(ARM.hip, [0.05, 0.05], slump),
      eyes: slump > 0.5 ? 'sleepy' : 'open', brow: 'worry', mouthType: 'frown', look: [-0.8, 0], tilt: slump * -0.12,
    });
  }
  deskFront(t, { lamp: 1, stack: 0 });
  A.bookStack(ctx, 1410, 702, 7, 0.85); A.bookStack(ctx, 1290, 702, 3, 0.7);
  A.tint(ctx, 'night'); lampGlow(1000, 640, 420, 1);
  if (t > 4 && t < 10.6) stress(Yr.top[0] + 90, Yr.top[1] + 10, t, seg(t, 4, 4.3));
  if (t < 10.6) sweat(Yr.head[0] - 70, Yr.head[1] - 30, t, seg(t, 0.4, 0.7));
  // big "!" pop at the start
  const ex = life(t, 0.25, 3.4, 0.35);
  if (ex > 0) { ctx.save(); ctx.translate(1450, 420); ctx.scale(ex, ex); A.burst(ctx, 0, 0, 90, 10, C.red); text(ctx, '!', 0, 6, { font: FONT.latin(110), color: C.white, rtl: false }); ctx.restore(); }
  if (slump > 0) { ctx.save(); ctx.globalAlpha = (1 - seg(t, 11.3, 11.9)) * slump; ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(1380 - i * 34 + (t - 10.6) * -30, 560 - i * 30 - (t - 10.6) * 20, 16 + i * 6, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  return { Y: { tip: tipOf(Yr), maxW: 600 }, M: Mr ? { tip: tipOf(Mr), maxW: 560 } : null };
};

SC.title = (t) => {
  A.nightSky(ctx, t, { lanterns: [[470, 130], [1480, 120], [1730, 260]] });
  const k1 = eBack(seg(t, 12.35, 12.85)), k2 = eOut(seg(t, 12.9, 13.4)), k3 = eBack(seg(t, 13.5, 13.95));
  const fl = Math.sin(t * 1.6) * 6;
  ctx.save(); ctx.translate(960, 400 + fl); ctx.scale(k1, k1);
  text(ctx, 'يومك في رمضان', 0, 0, { font: FONT.title(168), color: C.gold, stroke: C.ink, strokeW: 22, shadow: 'rgba(0,0,0,0.35)' });
  ctx.restore();
  text(ctx, 'إزاي تظبط مذاكرتك ونومك ووقتك؟', 960, 580 + (1 - k2) * 40 + fl, { font: FONT.title(70), color: C.white, alpha: k2, stroke: C.ink, strokeW: 12 });
  if (k3 > 0) {
    ctx.save(); ctx.translate(960, 715 + fl); ctx.scale(k3, k3);
    ctx.font = FONT.bodyX(48); const w = ctx.measureText('لطلاب الثانوية العامة').width + 110;
    ctx.fillStyle = C.red; rr(ctx, -w / 2, -42, w, 84, 42); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.gold; ctx.stroke();
    text(ctx, 'لطلاب الثانوية العامة', 0, 3, { font: FONT.bodyX(48), color: C.white });
    ctx.restore();
  }
  for (let i = 0; i < 7; i++) sparkle(ctx, 960 + Math.cos(i * 0.9 + t * 0.4) * (620 + i * 20), 400 + Math.sin(i * 1.7 + t * 0.6) * 200, 16 + 8 * Math.sin(t * 3 + i), 0.5 + 0.5 * Math.sin(t * 2.4 + i) * k1);
  return {};
};

const WHEEL = [['السحور', '#2A2F6E', C.white], ['بعد الفجر', '#F7A072', C.ink], ['نوم', '#7CC6F2', C.ink], ['الضهر', '#F4B942', C.ink], ['العصر', '#F28C38', C.white], ['الفطار', '#D64545', C.white], ['التراويح', '#7B5EA7', C.white], ['بالليل', '#141B3D', C.white]];
function dayWheel(cx, cy, r, t, t0, rot = 0, sc = 1) {
  if (sc <= 0) return;
  const k0 = eBack(seg(t, t0, t0 + 0.5)) * sc; if (k0 <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k0, k0);
  ctx.fillStyle = 'rgba(10,12,40,0.35)'; ctx.beginPath(); ctx.arc(10, 16, r + 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(0, 0, r + 22, 0, Math.PI * 2); ctx.fill();
  const n = WHEEL.length;
  WHEEL.forEach(([lbl, col, tc], i) => {
    const ki = eOut(seg(t, t0 + 0.25 + i * 0.22, t0 + 0.6 + i * 0.22)); if (ki <= 0) return;
    const a0 = rot - Math.PI / 2 + (i / n) * Math.PI * 2, a1 = a0 + (Math.PI * 2) / n;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * ki, a0 + 0.012, a1 - 0.012); ctx.closePath(); ctx.fill();
    const am = (a0 + a1) / 2;
    text(ctx, lbl, Math.cos(am) * r * 0.66, Math.sin(am) * r * 0.66, { font: FONT.bodyX(r * 0.1), color: tc, alpha: seg(t, t0 + 0.5 + i * 0.22, t0 + 0.8 + i * 0.22) });
  });
  ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

SC.intro = (t) => {
  A.nightSky(ctx, t); rooftop();
  const out = eInOut(seg(t, 26.6, 27.5));
  const surpr = t > 19.95 && t < 21.4;
  const Yr = boy({ t, x: lerp(640, 250, out), y: 780, s: 0.92, legs: 'stand', armL: ARM.down, armR: t > 23 && t < 27 ? ARM.hip : ARM.down, eyes: surpr ? 'wide' : 'open', mouthType: surpr ? 'o' : 'smile', look: [0.7, -0.2], brow: surpr ? 'up' : 'n' });
  const Mr = girl({ t, x: lerp(1280, 1720, out), y: 780, s: 0.92, legs: 'stand', armL: ARM.down, armR: t > 21.4 && t < 26 ? ARM.chest : ARM.down, eyes: surpr ? 'wide' : t > 23.4 && t < 26.6 ? 'happy' : 'open', mouthType: surpr ? 'o' : 'smile', look: [-0.7, -0.2], brow: surpr ? 'up' : 'n' });
  const ns = pop(t, 19.9, 0.45);
  let Nr = null;
  if (ns > 0) {
    const nx = lerp(960, 1360, out), ny = lerp(520, 500, out), s = lerp(1.0, 0.8, out) * ns;
    Nr = nour(t, nx, ny, s, t > 20.2 && t < 21.8 ? { armR: ARM.cheer, armL: ARM.cheer, eyes: 'happy' } : {});
  }
  poof(960, 520, t, 19.85);
  sparkBurst(960, 480, t, 20.1, 10, 260);
  dayWheel(780, 560, 330, t, 27.2, (t - 27.2) * 0.12);
  if (t >= 27.2) { const k = seg(t, 27.6, 28.2); ctx.save(); ctx.globalAlpha = k; A.nour(ctx, 780, 600, 0.42, t, { blink: blink(t, 9), eyes: 'happy', glow: 0.5 }); ctx.restore(); }
  return { Y: { tip: tipOf(Yr) }, M: { tip: tipOf(Mr) }, N: Nr ? { tip: tipOf(Nr, -6), maxW: 660 } : null };
};

SC.suhoor = (t) => {
  tableRoom(t, 'predawn');
  A.nour; // (Nour drawn later, in front of wall)
  const wake = seg(t, 34.7, 35.0);
  const asleep = 1 - wake;
  const bounce = Math.sin(seg(t, 34.7, 35.3) * Math.PI) * -26;
  const Yr = boy({
    t, x: 760, y: 800 + bounce, armL: ARM.fold, armR: t > 46 ? ARM.fold : ARM.fold,
    tilt: asleep * 0.42, lean: asleep * 0.12, eyes: asleep > 0.5 ? 'closed' : t < 36.2 ? 'wide' : t > 38.8 && t < 41.5 ? 'happy' : 'open',
    mouthType: asleep > 0.5 ? 'flat' : t < 36.2 ? 'o' : 'smile', brow: t < 36.2 && asleep < 0.5 ? 'up' : 'n', look: t > 34.6 && t < 38 ? [-0.9, -0.3] : [0, 0.4],
  });
  const tea = t >= 46.0;
  const Mr = girl({
    t, x: 1160, y: 800, armL: ARM.fold, armR: tea ? mixA(ARM.fold, [0.25, -2.55], seg(t, 46.0, 46.3)) : ARM.fold,
    eyes: t < 35 ? 'sleepy' : t > 47.9 ? 'happy' : 'open', look: t > 34.6 && t < 46 ? [-0.9, -0.2] : [0, 0], mouthType: 'smile',
  });
  if (asleep > 0.5) zzz(Yr.top[0] + 30, Yr.top[1] + 10, t);
  const Nr = nour(t, 330, 520, 0.7, t > 47.9 && t < 49.4 ? { armR: ARM.point } : {});
  A.table(ctx, 300, 720, 1320, 'predawn');
  // alarm clock
  const al = life(t, 31.0, 38.4, 0.3);
  if (al > 0) { ctx.save(); ctx.translate(960, 716); ctx.scale(al, al); A.alarmClock(ctx, 0, 0, 1, t, t > 31.2 && t < 33.4); ctx.restore(); }
  // suhoor food (فول، بيض، زبادي، وعيش)
  const foods = [['foul', 470, 38.9, 'فول'], ['eggs', 960, 39.4, 'بيض'], ['yogurt', 1320, 39.9, 'زبادي'], ['bread', 640, 40.4, 'عيش']];
  for (const [f, x, ts, lb] of foods) {
    const k = pop(t, ts, 0.4); if (k <= 0) continue;
    ctx.save(); ctx.translate(x, 712); ctx.scale(k, k); A.food(ctx, f, 0, 0, 1, t); ctx.restore();
    const kl = pop(t, ts + 0.15, 0.35);
    if (kl > 0) { ctx.save(); ctx.translate(x, 800); ctx.scale(kl, kl); ctx.font = FONT.bodyX(34); const w = ctx.measureText(lb).width + 40; ctx.fillStyle = C.ink; rr(ctx, -w / 2, -26, w, 52, 26); ctx.fill(); text(ctx, lb, 0, 2, { font: FONT.bodyX(34), color: C.gold }); ctx.restore(); }
  }
  // water
  const kw = pop(t, 43.4, 0.4);
  if (kw > 0) {
    for (const [i, x] of [[0, 1480], [1, 1560]]) { ctx.save(); ctx.translate(x, 712); ctx.scale(kw, kw); A.food(ctx, 'water', 0, 0, 0.8 + i * 0.1); ctx.restore(); }
    const kl = pop(t, 43.6, 0.35); ctx.save(); ctx.translate(1520, 800); ctx.scale(kl, kl); ctx.font = FONT.bodyX(34); const w = ctx.measureText('مية على مراحل').width + 40; ctx.fillStyle = '#1E5BA8'; rr(ctx, -w / 2, -26, w, 52, 26); ctx.fill(); text(ctx, 'مية على مراحل', 0, 2, { font: FONT.bodyX(34), color: C.white }); ctx.restore();
  }
  // less salt / sugar
  [['ملح', 1500, 44.4], ['سكريات', 1650, 44.9]].forEach(([lb, x, ts]) => {
    const k = life(t, ts, 46.0, 0.35); if (k <= 0) return;
    ctx.save(); ctx.translate(x, 560); ctx.scale(k, k);
    ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.red; ctx.stroke();
    text(ctx, lb, 0, 2, { font: FONT.bodyX(lb.length > 4 ? 28 : 36), color: C.ink });
    ctx.restore(); badge(ctx, x + 44, 516, 22, false, pop(t, ts + 0.25, 0.3) * k);
  });
  if (tea) { const [hx, hy] = Mr.handR; ctx.save(); ctx.translate(hx - 10, hy + 26); ctx.scale(0.85, 0.85); A.food(ctx, 'tea', 0, 0, 1); ctx.restore(); }
  const ok = pop(t, 48.2, 0.35);
  if (ok > 0) { ctx.save(); ctx.translate(1420, 470); ctx.scale(ok, ok); ctx.font = FONT.bodyX(36); const w = ctx.measureText('كوباية واحدة بس').width + 100; ctx.fillStyle = C.white; rr(ctx, -w / 2, -32, w, 64, 32); ctx.fill(); text(ctx, 'كوباية واحدة بس', 20, 2, { font: FONT.bodyX(36), color: C.ink }); badge(ctx, -w / 2 + 36, 0, 22, true, 1); ctx.restore(); }
  A.tint(ctx, 'predawn');
  lampGlow(960, 200, 380, 0.9);
  return { Y: { tip: tipOf(Yr), maxW: 560 }, M: { tip: tipOf(Mr), maxW: 520 }, N: { tip: tipOf(Nr, -6), maxW: 640 } };
};

SC.fajr = (t) => {
  const win = eInOut(seg(t, 68.4, 69.2));
  studyRoom(t, 'dawn', { clock: [5, 10 + (t - 50) * 0.5], beamsA: win });
  const droop = seg(t, 62.7, 63.2) * (1 - seg(t, 66.9, 67.1));
  const fresh = t > 66.9;
  const Yr = boy({
    t, x: 1160, y: 780, armL: ARM.fold, armR: droop > 0.5 ? ARM.fold : ARM.write(t),
    tilt: droop * 0.3 + Math.sin(t * 2) * 0.01, eyes: droop > 0.5 ? (t > 64.5 ? 'closed' : 'sleepy') : fresh && t < 68 ? 'wide' : t > 70 ? 'happy' : 'open',
    mouthType: droop > 0.5 && t < 63.8 ? 'o' : fresh && t < 68 ? 'o' : 'smile', look: t > 68.4 && t < 70 ? [-1, -0.3] : talking('N', t) && t < 55 ? [-1, -0.2] : [0, 0.8],
    brow: fresh && t < 68 ? 'up' : 'n',
  });
  if (droop > 0.6 && t > 64.5) zzz(Yr.top[0] + 40, Yr.top[1] + 20, t, droop);
  const Nr = nour(t, 470, 545, 0.75);
  deskFront(t, { lamp: 1 - win * 0.8, flip: seg(t, 70.4, 71.0) });
  A.tint(ctx, 'dawn');
  lampGlow(990, 620, 320, 1 - win * 0.8);
  splash(Yr.head[0], Yr.head[1], t, 66.9);
  if (t > 66.9 && t < 67.8) for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(124,200,255,0.9)'; ctx.beginPath(); ctx.arc(Yr.head[0] - 50 + i * 20, Yr.head[1] + 30 + ((t - 66.9) * 120 + i * 13) % 60, 6, 0, Math.PI * 2); ctx.fill(); }
  // info column
  [['فيزيا', '#1E5BA8', 'atom', 55.9], ['كيميا', '#1F8F5F', 'flask', 56.4], ['رياضة', '#C8342F', 'math', 56.9]].forEach(([lb, col, k, ts], i) => pill(COL, 300 + i * 150, 330, 116, col, lb, k, life(t, ts, 59.5)));
  const tr = life(t, 59.6, 66.0);
  if (tr > 0) { ctx.save(); ctx.translate(COL, 450); ctx.scale(tr, tr); A.timerRing(ctx, 0, 0, 125, eInOut(seg(t, 59.8, 61.4)) * 0.9, '1:30', 'ساعة ونص', '#F28C38'); ctx.restore(); }
  [['اغسل وشك', '#1E5BA8', 'drop', 66.9], ['افتح الشباك', '#F28C38', 'window', 68.4], ['مسألة سهلة', '#3DBE6E', 'pen', 69.9]].forEach(([lb, col, k, ts], i) => pill(COL, 300 + i * 150, 330, 116, col, lb, k, life(t, ts, 71.6), { size: 40 }));
  return { Y: { tip: tipOf(Yr), maxW: 560 }, N: { tip: tipOf(Nr, -6), maxW: 680 } };
};

SC.sleep = (t) => {
  A.wall(ctx, 'morning');
  A.windowFrame(ctx, 1460, 150, 340, 400, 'morning', t, { curtains: 0.85 });
  beams(1460, 150, 340, 400, 0.45, -1);
  A.bunting(ctx, t, -20, LW + 20, 10, 42, 26);
  A.bed(ctx, 500, 640, 900);
  A.sleeper(ctx, 640, 640, 1, t);
  zzz(720, 520, t);
  const Nr = nour(t, 1240, 540, 0.72, t > 81 && t < 83 ? { armR: [1.9, -0.6], armL: [1.9, -0.6] } : {});
  ctx.fillStyle = 'rgba(20,25,80,0.10)'; ctx.fillRect(0, 0, LW, LH);
  // sleep bars panel
  const pk = life(t, 76.2, 84.7, 0.4);
  if (pk > 0) { ctx.save(); ctx.translate(470, 300); ctx.scale(pk, pk); ctx.translate(-470, -300); A.sleepBars(ctx, 100, 180, t, 76.6); ctx.restore(); }
  sparkBurst(470, 440, t, 79.6, 8, 260);
  // "no all-nighters" stamp
  const sk = life(t, 81.0, 84.7, 0.35);
  if (sk > 0) {
    ctx.save(); ctx.translate(1620, 800); ctx.scale(sk, sk); ctx.rotate(-0.05);
    ctx.fillStyle = 'rgba(10,12,40,0.3)'; rr(ctx, -176, -96, 360, 200, 26); ctx.fill();
    ctx.fillStyle = C.navy; rr(ctx, -180, -100, 360, 200, 26); ctx.fill();
    A.phone(ctx, -100, -10, 0.5, t, 0, -0.2);
    ctx.fillStyle = '#FFE39A'; ctx.beginPath(); ctx.arc(-40, -50, 26, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.navy; ctx.beginPath(); ctx.arc(-28, -58, 22, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'سهر', 70, -30, { font: FONT.title(52), color: C.white });
    text(ctx, 'للصبح', 70, 36, { font: FONT.title(44), color: C.gold });
    ctx.restore();
    const st = eBack(seg(t, 81.6, 81.95)) * sk;
    if (st > 0) { ctx.save(); ctx.translate(1620, 958); ctx.rotate(-0.08); ctx.scale(st * 1.0 + (1 - seg(t, 81.6, 81.8)) * 0.6, st * 1.0 + (1 - seg(t, 81.6, 81.8)) * 0.6); ctx.strokeStyle = C.red; ctx.lineWidth = 10; rr(ctx, -170, -50, 340, 100, 16); ctx.stroke(); ctx.fillStyle = 'rgba(214,69,69,0.85)'; rr(ctx, -160, -40, 320, 80, 12); ctx.fill(); text(ctx, 'ممنوع!', 0, 4, { font: FONT.title(64), color: C.white }); ctx.restore(); }
  }
  return { N: { tip: tipOf(Nr, -6), maxW: 640 } };
};

SC.dhuhr = (t) => {
  studyRoom(t, 'noon', { clock: [1, 15 + (t - 85) * 0.6] });
  const stretch = seg(t, 93.6, 94.0) * (1 - seg(t, 97.2, 97.5));
  const phoneLook = t > 97.6 && t < 100.4;
  const fastWrite = t > 89.2 && t < 93.2;
  const writeArm = fastWrite ? [0.42 + 0.06 * Math.sin(t * 20), -1.72 + 0.16 * Math.sin(t * 24)] : ARM.write(t);
  const Mr = girl({
    t, x: 1160, y: 780, armL: mixA(ARM.fold, ARM.up, stretch), armR: mixA(t > 98.6 && t < 100.4 ? [1.1, -1.2] : writeArm, ARM.up, stretch),
    eyes: stretch > 0.5 ? 'happy' : phoneLook && t < 98.5 ? 'wide' : t > 102.4 ? 'happy' : 'open', look: t < 89 && t > 85.8 ? [-1, -0.3] : phoneLook ? [1, 0.6] : [0, 0.8],
    mouthType: phoneLook && t < 98.5 ? 'o' : 'smile', tilt: stretch * Math.sin(t * 3) * 0.08,
  });
  const Nr = nour(t, 470, 545, 0.75);
  // phone on the desk → into the drawer
  const dk = eIn(seg(t, 100.0, 100.4));
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, LW, 702); ctx.clip();
  A.phone(ctx, 1430, 648 + dk * 160, 0.55, t, t > 97.6 && t < 98.5 ? 1 : 0, 0);
  ctx.restore();
  deskFront(t, { lamp: 0, stack: 0 });
  A.bookStack(ctx, 1300, 702, 2, 0.6);
  if (t > 100.35 && t < 100.8) { const k = seg(t, 100.35, 100.8); ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = C.ink; ctx.lineWidth = 6; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1380 + i * 30, 840 - k * 30); ctx.lineTo(1385 + i * 30, 810 - k * 40); ctx.stroke(); } ctx.restore(); }
  A.tint(ctx, 'noon');
  // pomodoro timer
  const tr = life(t, 88.6, 102.2);
  if (tr > 0) {
    let p, lbl, sub, col;
    if (t < 93.2) { const k = seg(t, 89.2, 93.2); p = k; const rem = Math.ceil(50 * (1 - k)); lbl = `${String(rem).padStart(2, '0')}:00`; sub = 'مذاكرة'; col = C.red; }
    else { const k = seg(t, 93.4, 97.4); p = k; const rem = Math.ceil(10 * (1 - k)); lbl = `${String(rem).padStart(2, '0')}:00`; sub = 'راحة'; col = C.green; }
    const sh = t > 93.2 && t < 93.9 ? Math.sin(t * 70) * 0.08 * (1 - seg(t, 93.2, 93.9)) : 0;
    ctx.save(); ctx.translate(COL, 430); ctx.rotate(sh); ctx.scale(tr, tr); A.timerRing(ctx, 0, 0, 130, p, lbl, sub, col); ctx.restore();
    const lk = life(t, 89.6, 102.2);
    if (lk > 0) { ctx.save(); ctx.translate(COL, 640); ctx.scale(lk, lk); ctx.fillStyle = C.ink; rr(ctx, -170, -34, 340, 68, 34); ctx.fill(); text(ctx, '٥٠ مذاكرة + ١٠ راحة', 0, 3, { font: FONT.bodyX(34), color: C.gold }); ctx.restore(); }
  }
  if (t > 93.4 && t < 97.5) ic('walk', COL, 250, 60 * life(t, 93.6, 97.4), C.green);
  const pb = life(t, 100.5, 102.2, 0.35);
  if (pb > 0) pill(1440, 560, 300, 90, C.purple, 'بعيد عنك', 'tv', pb, { size: 36, ok: true, okSc: pop(t, 100.8, 0.3) });
  [['الدروس', '#1E5BA8', 'book', 102.8], ['حل الواجبات', '#3DBE6E', 'pen', 103.6]].forEach(([lb, col, k, ts], i) => pill(COL, 340 + i * 160, 340, 116, col, lb, k, life(t, ts, 107.6), { size: 42, ok: true, okSc: pop(t, ts + 0.6, 0.3) }));
  return { M: { tip: tipOf(Mr), maxW: 560 }, N: { tip: tipOf(Nr, -6), maxW: 680 } };
};

SC.asr = (t) => {
  studyRoom(t, 'asr', { clock: [4, 5 + (t - 108) * 0.6] });
  const go = seg(t, 116.6, 117.9);
  const walking = t >= 116.6 && go < 1;
  const standing = t >= 116.6;
  const x = lerp(1160, 1630, eInOut(go));
  const bravo = t > 120.2;
  const Yr = boy({
    t, x, y: standing ? lerp(780, 762, seg(t, 116.6, 116.9)) : 780, legs: standing ? (walking ? 'walk' : 'stand') : 'hidden', walk: t * 9,
    armL: standing ? (walking ? [0.2 + Math.sin(t * 9) * 0.25, 0.2] : bravo ? ARM.cheer : ARM.down) : ARM.fold,
    armR: standing ? [0.35, 0.05] : t > 112.9 && t < 113.4 ? [0.55, -1.3] : ARM.fold,
    eyes: !standing ? (t < 112.4 ? 'sleepy' : 'open') : bravo ? 'happy' : 'open', mouthType: !standing && t < 112.4 ? 'flat' : bravo ? 'grin' : 'smile',
    tilt: !standing && t < 112.4 ? 0.08 + Math.sin(t * 1.5) * 0.04 : 0, look: standing ? [0.2, 0] : t > 109 && t < 116 && talking('N', t) ? [-1, -0.2] : [0, 0.7],
  });
  if (standing) { const [hx, hy] = Yr.handR; shoppingBag(hx, hy + 4, 0.9); }
  const Nr = nour(t, 470, 545, 0.75, bravo && t < 122 ? { armR: ARM.cheer, armL: ARM.cheer, eyes: 'happy' } : {});
  deskFront(t, { lamp: 0, flip: seg(t, 112.9, 113.5) });
  A.tint(ctx, 'asr');
  sparkBurst(Yr.head[0], Yr.head[1], t, 120.2, 10, 220);
  // energy battery
  const bk = life(t, 108.9, 112.3);
  if (bk > 0) {
    const lv = lerp(1, 0.3, eInOut(seg(t, 109.4, 111.2)));
    ctx.save(); ctx.translate(COL, 440); ctx.scale(bk, bk);
    ctx.fillStyle = 'rgba(10,12,40,0.3)'; rr(ctx, -104, -176, 220, 360, 30); ctx.fill();
    ctx.fillStyle = C.white; rr(ctx, -110, -180, 220, 360, 30); ctx.fill(); ctx.fillStyle = C.ink; rr(ctx, -40, -208, 80, 34, 10); ctx.fill();
    ctx.fillStyle = lv > 0.6 ? C.green : lv > 0.4 ? C.gold : C.red; rr(ctx, -90, 160 - 320 * lv, 180, 320 * lv, 18); ctx.fill();
    text(ctx, `${Math.round(lv * 100)}%`, 0, 0, { font: FONT.latin(54), color: C.ink, rtl: false });
    ctx.restore();
    text(ctx, 'طاقتك', COL, 680, { font: FONT.title(44), color: C.ink, alpha: bk });
  }
  [['حاجة خفيفة', '#1E5BA8', 'book', 112.9], ['وردك', '#1F8F5F', 'quran', 113.8], ['قيلولة ٢٠ د', '#7B5EA7', 'zzz', 114.7]].forEach(([lb, col, k, ts], i) => pill(COL, 300 + i * 150, 330, 116, col, lb, k, life(t, ts, 116.5), { size: 40 }));
  return { Y: { tip: tipOf(Yr), maxW: 560 }, N: { tip: tipOf(Nr, -6), maxW: 680 } };
};

SC.iftar = (t) => {
  // cannon shake handled by camera
  tableRoom(t, 'sunset');
  const full = seg(t, 135.7, 137.1);
  const boing = t > 137.2 ? Math.sin((t - 137.2) * 18) * 18 * Math.exp(-(t - 137.2) * 4) : 0;
  const Yr = boy({
    t, x: 760, y: 800 - boing - eOut(full) * 46, armL: full > 0 ? mixA(ARM.fold, [0.9, -2.4], full) : ARM.fold, armR: full > 0 ? mixA(ARM.fold, [0.9, -2.4], full) : t > 127.6 && t < 131 ? [0.35, -2.2] : ARM.fold,
    belly: eOut(full), eyes: full > 0.6 ? 'closed' : t > 124.2 && t < 127 ? 'happy' : 'open', mouthType: full > 0.4 ? 'o' : 'grin', lean: -full * 0.06, look: talking('N', t) ? [-1, -0.2] : [0, 0.4],
  });
  const Mr = girl({
    t, x: 1160, y: 800, armL: t > 125 && t < 126.6 ? [0.35, -2.6] : ARM.fold, armR: t > 125 && t < 126.6 ? [0.35, -2.6] : ARM.fold,
    eyes: t > 124.2 && t < 127 ? 'happy' : t > 136 ? 'happy' : 'open', mouthType: t > 136 ? 'grin' : 'smile', look: t > 135.6 ? [-1, 0] : talking('N', t) ? [-1, -0.2] : [0, 0.4],
  });
  const Nr = nour(t, 330, 520, 0.7);
  A.table(ctx, 300, 720, 1320, 'sunset');
  const dishes = [['dates', 640, 127.6], ['water', 1110, 127.75], ['soup', 470, 130.0], ['rice', 960, 130.3], ['konafa', 1330, 130.6], ['juice', 1500, 130.9]];
  for (const [f, x, ts] of dishes) { const k = pop(t, ts, 0.4); if (k <= 0) continue; ctx.save(); ctx.translate(x, 712); ctx.scale(k, k); A.food(ctx, f, 0, 0, f === 'rice' ? 1.1 : 1, t); ctx.restore(); }
  pill(1500, 560, 330, 96, '#1F8F5F', 'صلّوا المغرب', 'mosque', life(t, 128.6, 131.6), { size: 38 });
  A.tint(ctx, 'sunset');
  lampGlow(960, 200, 380, 0.7);
  // iftar cannon burst
  const ck = life(t, 123.95, 125.0, 0.22, 0.3);
  if (ck > 0) {
    ctx.save(); ctx.translate(960, 300); ctx.scale(ck, ck);
    A.burst(ctx, 0, 0, 330, 16, C.gold); A.burst(ctx, 0, 0, 250, 16, C.orange);
    text(ctx, 'مدفع الإفطار!', 0, 6, { font: FONT.title(84), color: C.white, stroke: C.ink, strokeW: 14 });
    ctx.restore();
  }
  if (t > 124 && t < 125.2) { const k = seg(t, 124, 125.2); ctx.save(); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#F7F3EA'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(1440 + i * 24, 360 - k * 80 - i * 8, 20 + k * 40, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
  if (full > 0.3) for (let i = 0; i < 3; i++) { const a = t * 3 + (i * Math.PI * 2) / 3; sparkle(ctx, Yr.head[0] + Math.cos(a) * 90, Yr.top[1] + 4 + Math.sin(a) * 22, 14, full, C.gold); }
  return { Y: { tip: tipOf(Yr), maxW: 560 }, M: { tip: tipOf(Mr), maxW: 520 }, N: { tip: tipOf(Nr, -6), maxW: 640 } };
};

SC.night = (t) => {
  studyRoom(t, 'night', { clock: [10, 5 + (t - 140) * 0.8] });
  const yawn = t > 155 && t < 157.8;
  const Yr = boy({
    t, x: 1070, y: 780, armL: yawn ? mixA(ARM.fold, ARM.up, seg(t, 156.2, 156.6)) : ARM.fold, armR: yawn ? mixA(ARM.write(t), ARM.up, seg(t, 156.2, 156.6)) : ARM.write(t),
    eyes: yawn && t > 156.2 ? 'closed' : 'open', mouthType: yawn && t > 156.4 ? 'o' : 'smile', look: talking('N', t) ? [-1, -0.2] : t > 145.6 && t < 147 ? [1, 0] : [0, 0.8],
  });
  const Mr = girl({
    t, x: 1385, y: 780, armL: ARM.fold, armR: t > 145.6 && t < 147.2 ? [0.4, -2.4] : ARM.write(t + 1.3),
    eyes: t > 147.2 && t < 149 ? 'sleepy' : t > 152 ? 'happy' : 'open', mouthType: t > 147.2 && t < 149.2 ? 'flat' : 'smile', look: talking('N', t) ? [-1, -0.2] : [0, 0.8],
  });
  const Nr = nour(t, 470, 545, 0.75);
  A.deskTop(ctx, 820, 700, 680); A.deskLamp(ctx, 870, 702, 1);
  A.openBook(ctx, 1070, 716, 0.8, '#C8342F'); A.openBook(ctx, 1385, 716, 0.75, '#1F8F5F');
  A.tint(ctx, 'night');
  lampGlow(980, 620, 460, 1.1);
  // info column: 2 hours, then the series rule, then tomorrow's plan
  pill(COL, 270, 330, 100, C.gold, 'ساعتين', 'clock', life(t, 141.4, 145.5), { size: 44 });
  [['حفظ', '#7B5EA7', 'brain', 142.6], ['مراجعة', '#1E5BA8', 'repeat', 143.3], ['حل امتحانات', '#C8342F', 'pen', 144.0]].forEach(([lb, col, k, ts], i) => pill(COL, 400 + i * 128, 330, 100, col, lb, k, life(t, ts, 145.5), { size: 40 }));
  const tv = life(t, 146.0, 151.4);
  if (tv > 0) {
    ctx.save(); ctx.translate(COL, 420); ctx.scale(tv, tv);
    ctx.fillStyle = C.ink; rr(ctx, -160, -110, 320, 210, 22); ctx.fill();
    const g = ctx.createLinearGradient(0, -90, 0, 80); g.addColorStop(0, '#6A5AE0'); g.addColorStop(1, '#E86A92'); ctx.fillStyle = g; rr(ctx, -140, -92, 280, 172, 12); ctx.fill();
    ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(-22, -40); ctx.lineTo(34, -6); ctx.lineTo(-22, 28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.ink; ctx.fillRect(-12, 100, 24, 30); rr(ctx, -70, 126, 140, 16, 8); ctx.fill();
    ctx.restore();
    const hk = pop(t, 147.6, 0.35) * tv; if (hk > 0) { ctx.save(); ctx.translate(COL, 640); ctx.scale(hk, hk); ctx.fillStyle = C.gold; rr(ctx, -150, -38, 300, 76, 38); ctx.fill(); text(ctx, 'حلقة واحدة', 0, 3, { font: FONT.title(42), color: C.ink }); ctx.restore(); }
    badge(ctx, COL + 150, 320, 34, true, pop(t, 148.2, 0.3) * tv);
    const ak = pop(t, 149.0, 0.35) * tv; if (ak > 0) { ctx.save(); ctx.translate(COL, 740); ctx.scale(ak, ak); text(ctx, 'بعد الخطة.. مش قبلها', 0, 0, { font: FONT.bodyX(34), color: C.white, stroke: C.ink, strokeW: 8 }); ctx.restore(); }
  }
  const nk = life(t, 151.6, 157.7);
  if (nk > 0) A.noteSheet(ctx, 1690, 470, 0.9 * nk, ['مراجعة كيميا', 'امتحان فيزيا', 'حفظ عربي'], seg(t, 151.9, 153.9), t);
  if (yawn && t > 156.6) zzz(Yr.top[0] + 50, Yr.top[1] + 30, t, seg(t, 156.6, 157));
  return { Y: { tip: tipOf(Yr), maxW: 540 }, M: { tip: tipOf(Mr), maxW: 400, dx: -60 }, N: { tip: tipOf(Nr, -6), maxW: 680 } };
};

SC.recap = (t) => {
  A.nightSky(ctx, t); rooftop();
  const away = eInOut(seg(t, 165.3, 165.9));
  // header
  const hk = life(t, 158.5, 165.7);
  if (hk > 0) { ctx.save(); ctx.translate(1400, 140); ctx.scale(hk, hk); ctx.fillStyle = C.gold; rr(ctx, -190, -50, 380, 100, 50); ctx.fill(); text(ctx, 'الخلاصة', 0, 4, { font: FONT.title(64), color: C.ink }); ctx.restore(); }
  if (away < 1) {
    ctx.save(); ctx.globalAlpha = 1 - away; ctx.translate(0, away * 300);
    dayWheel(540, 560, 330, t, 158.6, (t - 158.6) * 0.15);
    A.nour(ctx, 540, 600, 0.42, t, { blink: blink(t, 9), eyes: 'happy', glow: 0.5 });
    S.rules.forEach((r, i) => {
      const k = pop(t, 159.0 + i * 0.3, 0.4); if (k <= 0) return;
      const y = 290 + i * 128;
      ctx.save(); ctx.translate(1400, y); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(ctx, -414, -46, 840, 100, 50); ctx.fill();
      ctx.fillStyle = C.white; rr(ctx, -420, -52, 840, 100, 50); ctx.fill();
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(370, -2, 36, 0, Math.PI * 2); ctx.fill();
      text(ctx, '١٢٣٤٥'[i], 370, 0, { font: FONT.title(40), color: C.ink });
      text(ctx, r, 316, 0, { font: FONT.bodyX(42), color: C.ink, align: 'right' });
      badge(ctx, -366, -2, 30, true, pop(t, 160.8 + i * 0.9, 0.3));
      ctx.restore();
    });
    ctx.restore();
  }
  let res = {};
  if (t > 165.4) {
    const k = pop(t, 165.5, 0.45);
    const Yr = boy({ t, x: 470, y: 780 + (1 - k) * 400, s: 0.92, legs: 'stand', armL: ARM.down, armR: ARM.wave(t), eyes: 'happy', mouthType: 'grin' });
    const Mr = girl({ t, x: 1450, y: 780 + (1 - k) * 400, s: 0.92, legs: 'stand', armL: ARM.wave(t + 0.5), armR: ARM.down, eyes: 'happy', mouthType: 'grin' });
    const Nr = nour(t, 960, 560, 1.0 * k);
    poof(960, 560, t, 165.4, 150);
    res = { N: { tip: tipOf(Nr, -6), maxW: 700 } }; void Yr; void Mr;
  }
  return res;
};

SC.outro = (t) => {
  A.nightSky(ctx, t, { lanterns: [[470, 80], [1500, 80], [1740, 200]] }); rooftop();
  const k1 = eBack(seg(t, 170.5, 171.0)), k2 = eOut(seg(t, 171.2, 171.7)), k3 = eBack(seg(t, 175.6, 176.1));
  const fl = Math.sin(t * 1.6) * 5;
  ctx.save(); ctx.translate(960, 200 + fl); ctx.scale(k1, k1);
  text(ctx, 'رمضان كريم', 0, 0, { font: FONT.title(150), color: C.gold, stroke: C.ink, strokeW: 20, shadow: 'rgba(0,0,0,0.35)' });
  ctx.restore();
  text(ctx, 'وبالتوفيق في الامتحانات يا أبطال', 960, 340 + (1 - k2) * 30 + fl, { font: FONT.title(62), color: C.white, alpha: k2, stroke: C.ink, strokeW: 10 });
  if (k3 > 0) { ctx.save(); ctx.translate(960, 450); ctx.scale(k3, k3); ctx.font = FONT.bodyX(44); const w = ctx.measureText('نظّم وقتك.. والبركة هتيجي').width + 110; ctx.fillStyle = C.red; rr(ctx, -w / 2, -40, w, 80, 40); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.gold; ctx.stroke(); text(ctx, 'نظّم وقتك.. والبركة هتيجي', 0, 3, { font: FONT.bodyX(44), color: C.white }); ctx.restore(); }
  boy({ t, x: 520, y: 790, s: 0.88, legs: 'stand', armL: ARM.down, armR: ARM.wave(t), eyes: 'happy', mouthType: 'grin' });
  girl({ t, x: 1400, y: 790, s: 0.88, legs: 'stand', armL: ARM.wave(t + 0.5), armR: ARM.down, eyes: 'happy', mouthType: 'grin' });
  nour(t, 960, 700, 0.85, { armR: ARM.cheer, armL: ARM.cheer, eyes: 'happy' });
  sparkBurst(960, 200, t, 170.5, 12, 520);
  sparkBurst(960, 450, t, 175.6, 12, 600);
  const fade = seg(t, 179.0, 180.0);
  if (fade > 0) { ctx.fillStyle = `rgba(8,10,30,${fade})`; ctx.fillRect(0, 0, LW, LH); }
  return {};
};

// ═══════════════════════════ FRAME ═══════════════════════════
const ICONK = { suhoor: 'predawn', fajr: 'dawn', sleep: 'morning', dhuhr: 'noon', asr: 'asr', iftar: 'sunset', night: 'night' };
const IRIS = [12, 19, 158, 170];
const sceneAt = (t) => S.scenes.find((s) => t >= s.t0 && t < s.t1) ?? S.scenes[S.scenes.length - 1];

function drawScene(sc, t) {
  ctx.save();
  const k = seg(t, sc.t0, sc.t1);
  const z = 1 + 0.035 * sstep(k);
  let sx = 0, sy = 0;
  if (sc.id === 'iftar' && t > 124 && t < 124.8) { const a = (1 - seg(t, 124, 124.8)) * 16; sx = Math.sin(t * 91) * a; sy = Math.cos(t * 77) * a; }
  ctx.translate(LW / 2 + sx, LH / 2 + sy); ctx.scale(z, z); ctx.translate(-LW / 2, -LH / 2);
  const anchors = SC[sc.id](t, sc) || {};
  ctx.restore();
  return anchors;
}

function render(t) {
  t = clamp(t, 0, DURATION - 1e-4);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const sc = sceneAt(t);
  const anchors = drawScene(sc, t);
  // iris transitions into title / intro / recap / outro
  for (const b of IRIS) {
    if (t >= b && t < b + 0.6) {
      const k = eInOut(seg(t, b, b + 0.6));
      // draw previous scene, then cut a growing circle to reveal the new one
      const prev = sceneAt(b - 0.001);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, LW, LH); ctx.arc(960, 540, k * 1150, 0, Math.PI * 2, true); ctx.clip('evenodd');
      drawScene(prev, b - 0.001);
      ctx.restore();
      ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 16 * (1 - k); ctx.beginPath(); ctx.arc(960, 540, k * 1150, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  // dialogue bubbles
  for (const ln of S.lines) {
    if (t < ln.t || t > ln.t1 + 0.25) continue;
    const a = anchors[ln.who]; if (!a) continue;
    bubble(ctx, t, { t0: ln.t, t1: ln.t1, tipX: a.tip[0], tipY: a.tip[1], str: ln.text, who: ln.who, cast: S.cast, maxW: a.maxW ?? 620, place: a.place ?? 'above', dx: a.dx ?? 0, size: 46 });
  }
  // section UI
  if (sc.section) { sectionBanner(ctx, t, sc.t0, sc.n, sc.section); timeChip(ctx, t, sc.t0, sc.chip, ICONK[sc.id]); }
  // fabric wipes at section boundaries
  for (const s of S.scenes) if (s.section) { const p = seg(t, s.t0 - 0.6, s.t0 + 0.6); if (p > 0 && p < 1) fabricWipe(ctx, p); }
}

async function boot() {
  S = await (await fetch('story.json')).json();
  DURATION = S.duration;
  prep();
  const fonts = ['700 60px Marhey', '600 60px Marhey', '700 46px "Baloo Bhaijaan 2"', '800 46px "Baloo Bhaijaan 2"', '900 60px Montserrat'];
  await Promise.all(fonts.map((f) => document.fonts.load(f, 'رمضان كريم يا أبطال 0123 ١٢٣ zZ!')));
  await document.fonts.ready;
  render(0);
  window.AD = { render, DURATION, FPS, W: LW, H: LH, ready: true };
  document.dispatchEvent(new Event('ad-ready'));
}
boot().catch((e) => { console.error(e); window.AD_ERROR = String((e && e.stack) || e); });

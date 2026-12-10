// Flat-vector artwork: characters (Youssef, Mariam, Nour the lantern), sets and props.
import { LW, LH, C, clamp, lerp, rr, text, FONT, hash, sparkle } from './lib.js';

const SKIN = '#E9B48A', SKIN_D = '#D39A70', SKIN2 = '#F0C29C', SKIN2_D = '#DBA67C';

// ════════════════════════════ SKY / WINDOW ════════════════════════════
export const SKY = {
  night:   { top: '#0B1035', bot: '#2B2F78', moon: 1, sun: 0, stars: 1, city: '#0A0D2A', lights: 1, tint: 'rgba(25,30,95,0.38)' },
  predawn: { top: '#0E1442', bot: '#3A3D8C', moon: 1, sun: 0, stars: 0.8, city: '#0C1030', lights: 0.6, tint: 'rgba(30,35,105,0.32)' },
  dawn:    { top: '#3B3F8F', bot: '#F7A072', moon: 0.35, sun: 0.15, sunY: 0.95, sunCol: '#FFD8A0', stars: 0.25, city: '#2A2552', lights: 0.25, tint: 'rgba(255,150,130,0.10)' },
  morning: { top: '#7CC6F2', bot: '#DDF3FF', moon: 0, sun: 1, sunY: 0.45, sunCol: '#FFF1B0', stars: 0, city: '#6C86A8', lights: 0, tint: null },
  noon:    { top: '#3FA7EE', bot: '#BFE6FF', moon: 0, sun: 1, sunY: 0.22, sunCol: '#FFF6C8', stars: 0, city: '#6A8BB0', lights: 0, tint: null },
  asr:     { top: '#8EC9E8', bot: '#FFD59A', moon: 0, sun: 1, sunY: 0.55, sunCol: '#FFC96B', stars: 0, city: '#7B7AA0', lights: 0, tint: 'rgba(255,190,110,0.10)' },
  sunset:  { top: '#5B3F8F', bot: '#FF8A3D', moon: 0, sun: 1, sunY: 0.86, sunCol: '#FF6A3D', stars: 0.1, city: '#3A2246', lights: 0.4, tint: 'rgba(255,120,60,0.14)' },
};

function skyline(ctx, x, y, w, h, col, lights, seed = 3) {
  ctx.save(); ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(x, y + h);
  const R = (i) => hash(seed * 31 + i);
  let cx = x; let i = 0;
  while (cx < x + w) {
    const bw = 40 + R(i) * 70, bh = h * (0.25 + R(i + 9) * 0.45);
    ctx.lineTo(cx, y + h - bh); ctx.lineTo(cx + bw, y + h - bh); cx += bw; i++;
  }
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  // mosque: dome + two minarets
  const mx = x + w * 0.55, base = y + h;
  ctx.beginPath(); ctx.arc(mx, base - h * 0.62, h * 0.22, Math.PI, 0); ctx.fill();
  ctx.fillRect(mx - h * 0.26, base - h * 0.62, h * 0.52, h * 0.62);
  for (const s of [-1, 1]) {
    const px = mx + s * h * 0.42; ctx.fillRect(px - 7, base - h * 1.02, 14, h * 1.02);
    ctx.beginPath(); ctx.moveTo(px - 10, base - h * 1.02); ctx.lineTo(px, base - h * 1.18); ctx.lineTo(px + 10, base - h * 1.02); ctx.fill();
    ctx.fillRect(px - 12, base - h * 0.8, 24, 6);
  }
  ctx.beginPath(); ctx.moveTo(mx, base - h * 0.84); ctx.lineTo(mx, base - h * 0.95); ctx.lineWidth = 4; ctx.strokeStyle = col; ctx.stroke();
  if (lights > 0) {
    ctx.fillStyle = `rgba(255,210,120,${0.85 * lights})`;
    for (let j = 0; j < 26; j++) { const lx = x + R(j + 50) * w, ly = y + h - R(j + 80) * h * 0.35 - 6; ctx.fillRect(lx, ly, 6, 8); }
  }
  ctx.restore();
}

export function skyFill(ctx, x, y, w, h, key, t = 0) {
  const S = SKY[key];
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, S.top); g.addColorStop(1, S.bot);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  if (S.stars) { for (let i = 0; i < 40; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2 + i); ctx.fillStyle = `rgba(255,255,255,${S.stars * (0.4 + 0.6 * tw) * 0.9})`; const sx = x + hash(i) * w, sy = y + hash(i + 99) * h * 0.6; ctx.fillRect(sx, sy, 3, 3); } }
  if (S.moon) { ctx.save(); ctx.globalAlpha = S.moon; ctx.fillStyle = '#FFE9A8'; ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.25, h * 0.09, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = S.top; ctx.beginPath(); ctx.arc(x + w * 0.72 + h * 0.045, y + h * 0.25 - h * 0.025, h * 0.08, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  if (S.sun) { const sy = y + h * S.sunY; const r = h * 0.12; const gl = ctx.createRadialGradient(x + w * 0.3, sy, 0, x + w * 0.3, sy, r * 3); gl.addColorStop(0, S.sunCol); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(x, y, w, h); ctx.fillStyle = S.sunCol; ctx.beginPath(); ctx.arc(x + w * 0.3, sy, r, 0, Math.PI * 2); ctx.fill(); }
  skyline(ctx, x, y + h * 0.62, w, h * 0.38, S.city, S.lights);
}

export function windowFrame(ctx, x, y, w, h, key, t, { curtains = 0 } = {}) {
  ctx.save();
  ctx.fillStyle = '#8A5A3B'; rr(ctx, x - 22, y - 22, w + 44, h + 44, 14); ctx.fill();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  skyFill(ctx, x, y, w, h, key, t);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#A46C46';
  ctx.fillRect(x + w / 2 - 7, y, 14, h); ctx.fillRect(x, y + h * 0.42 - 7, w, 14);
  ctx.fillStyle = '#7A4C30'; ctx.fillRect(x - 40, y + h + 18, w + 80, 22);
  if (curtains) {
    for (const s of [0, 1]) {
      ctx.fillStyle = '#D9534F';
      const cx = s ? x + w + 30 : x - 30;
      ctx.beginPath(); ctx.moveTo(cx, y - 40);
      const inner = s ? cx - w * 0.5 * curtains : cx + w * 0.5 * curtains;
      ctx.lineTo(inner, y - 40); ctx.quadraticCurveTo(inner + (s ? 30 : -30), y + h * 0.5, s ? cx - 40 : cx + 40, y + h + 40); ctx.lineTo(cx, y + h + 40); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5C3A24'; ctx.fillRect(x - 70, y - 52, w + 140, 14);
  }
  ctx.restore();
}

// ════════════════════════════ ROOM PIECES ════════════════════════════
export function wall(ctx, key) {
  const night = key === 'night' || key === 'predawn';
  const g = ctx.createLinearGradient(0, 0, 0, 780);
  g.addColorStop(0, night ? '#3C3F7A' : key === 'sunset' ? '#E7B48A' : '#F3DDBD');
  g.addColorStop(1, night ? '#2C2E62' : key === 'sunset' ? '#D79A72' : '#E9CDA6');
  ctx.fillStyle = g; ctx.fillRect(0, 0, LW, 780);
  // subtle wallpaper diamonds
  ctx.fillStyle = night ? 'rgba(255,255,255,0.035)' : 'rgba(150,90,40,0.06)';
  for (let yy = 40; yy < 760; yy += 80) for (let xx = (yy / 80) % 2 ? 40 : 0; xx < LW; xx += 80) { ctx.beginPath(); ctx.moveTo(xx, yy - 14); ctx.lineTo(xx + 14, yy); ctx.lineTo(xx, yy + 14); ctx.lineTo(xx - 14, yy); ctx.fill(); }
  // floor
  const f = ctx.createLinearGradient(0, 760, 0, LH);
  f.addColorStop(0, night ? '#4A3528' : '#B9805A'); f.addColorStop(1, night ? '#2E2119' : '#8E5B3C');
  ctx.fillStyle = f; ctx.fillRect(0, 760, LW, LH - 760);
  ctx.fillStyle = night ? '#24180F' : '#7A4C30'; ctx.fillRect(0, 752, LW, 16);
}
export function tint(ctx, key) { const S = SKY[key]; if (S && S.tint) { ctx.fillStyle = S.tint; ctx.fillRect(0, 0, LW, LH); } }

// Ramadan bunting with khayamiya-coloured flags + mini lanterns
export function bunting(ctx, t, x0 = -20, x1 = LW + 20, y = 70, sag = 70, n = 22) {
  const cols = ['#C8342F', '#F2B233', '#1E5BA8', '#1F8F5F', '#E86A92'];
  ctx.save(); ctx.strokeStyle = '#5C3A24'; ctx.lineWidth = 3;
  const P = (u) => [lerp(x0, x1, u), y + Math.sin(u * Math.PI) * sag];
  ctx.beginPath(); for (let i = 0; i <= 40; i++) { const [px, py] = P(i / 40); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n; const [px, py] = P(u); const sw = Math.sin(t * 2.2 + i) * 0.06;
    ctx.save(); ctx.translate(px, py); ctx.rotate(sw);
    ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.lineTo(0, 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(9, 24); ctx.lineTo(0, 36); ctx.lineTo(-9, 24); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// small decorative hanging fanoos
export function hangingLantern(ctx, x, y, s, t, col = '#C8342F', glow = 1) {
  const sw = Math.sin(t * 1.6 + x) * 0.07;
  ctx.save(); ctx.translate(x, 0); ctx.rotate(sw);
  ctx.strokeStyle = '#5C3A24'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, y); ctx.stroke();
  ctx.translate(0, y); ctx.scale(s, s);
  if (glow) { const g = ctx.createRadialGradient(0, 60, 0, 0, 60, 140); g.addColorStop(0, `rgba(255,200,90,${0.45 * glow})`); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.fillRect(-150, -80, 300, 300); }
  ctx.fillStyle = C.goldD; ctx.beginPath(); ctx.moveTo(-22, 18); ctx.quadraticCurveTo(0, -12, 22, 18); ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(-28, 16, 56, 10);
  const gg = ctx.createLinearGradient(-34, 0, 34, 0); gg.addColorStop(0, col); gg.addColorStop(0.5, '#FFE7A0'); gg.addColorStop(1, col);
  ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(-26, 26); ctx.lineTo(-36, 70); ctx.lineTo(-24, 112); ctx.lineTo(24, 112); ctx.lineTo(36, 70); ctx.lineTo(26, 26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.goldD; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, 112); ctx.moveTo(-36, 70); ctx.lineTo(36, 70); ctx.stroke();
  ctx.fillStyle = C.gold; ctx.fillRect(-26, 110, 52, 10); ctx.beginPath(); ctx.moveTo(-16, 120); ctx.lineTo(0, 146); ctx.lineTo(16, 120); ctx.fill();
  ctx.restore();
}

export function shelf(ctx, x, y) {
  ctx.fillStyle = '#7A4C30'; ctx.fillRect(x, y, 360, 16);
  const cols = ['#1E5BA8', '#C8342F', '#1F8F5F', '#F2B233', '#7B5EA7', '#E86A92', '#167A73', '#D9534F'];
  let bx = x + 14;
  for (let i = 0; i < 11; i++) { const bw = 20 + hash(i * 7) * 14, bh = 70 + hash(i * 3) * 40; ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(bx, y - bh, bw, bh); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx + 4, y - bh + 12, bw - 8, 4); bx += bw + 3; }
  ctx.save(); ctx.translate(bx + 40, y); ctx.fillStyle = '#3DBE6E'; ctx.beginPath(); ctx.ellipse(0, -46, 30, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#B0623A'; ctx.fillRect(-20, -22, 40, 22); ctx.restore();
}

export function wallClock(ctx, x, y, r, hA, mA) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(0, 0, r + 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.ink; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ctx.beginPath(); ctx.arc(Math.sin(a) * r * 0.82, -Math.cos(a) * r * 0.82, i % 3 ? 3 : 6, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(hA) * r * 0.5, -Math.cos(hA) * r * 0.5); ctx.stroke();
  ctx.strokeStyle = C.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(mA) * r * 0.75, -Math.cos(mA) * r * 0.75); ctx.stroke();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// desk front (drawn AFTER the seated character, hides the legs)
export function deskTop(ctx, x, y, w) {
  ctx.fillStyle = '#9A633F'; rr(ctx, x, y, w, 26, 8); ctx.fill();
  ctx.fillStyle = '#7E4F31'; ctx.fillRect(x + 20, y + 26, w - 40, LH - y);
  ctx.fillStyle = '#6A4128'; for (const dx of [0.08, 0.55]) { rr(ctx, x + w * dx + 20, y + 70, w * 0.37 - 20, 90, 8); ctx.fill(); }
  ctx.fillStyle = C.gold; for (const dx of [0.08, 0.55]) { ctx.fillRect(x + w * dx + w * 0.18, y + 110, 40, 8); }
}
export function deskLamp(ctx, x, y, on = 1, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  if (on) { ctx.fillStyle = `rgba(255,220,140,${0.28 * on})`; ctx.beginPath(); ctx.moveTo(60, -150); ctx.lineTo(260, 10); ctx.lineTo(-60, 10); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = C.ink; rr(ctx, -40, -14, 80, 16, 6); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-20, -110); ctx.lineTo(50, -170); ctx.stroke();
  ctx.save(); ctx.translate(50, -170); ctx.rotate(0.7); ctx.fillStyle = C.teal; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.lineTo(24, -48); ctx.lineTo(-24, -48); ctx.closePath(); ctx.fill();
  if (on) { ctx.fillStyle = '#FFF3B0'; ctx.beginPath(); ctx.ellipse(0, 2, 30, 8, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore(); ctx.restore();
}
export function bookStack(ctx, x, y, n = 4, s = 1) {
  const cols = ['#1E5BA8', '#C8342F', '#1F8F5F', '#F2B233', '#7B5EA7'];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < n; i++) { const w = 150 - (i % 2) * 18, off = (hash(i) - 0.5) * 20; ctx.fillStyle = cols[i % cols.length]; rr(ctx, -w / 2 + off, -(i + 1) * 30, w, 28, 5); ctx.fill(); ctx.fillStyle = '#FFF4DF'; ctx.fillRect(-w / 2 + off + 8, -(i + 1) * 30 + 6, w - 22, 16); ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(-w / 2 + off + 8, -(i + 1) * 30 + 12, w - 22, 3); }
  ctx.restore();
}
export function openBook(ctx, x, y, s = 1, col = '#1E5BA8', t = 0, flip = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-130, 0); ctx.lineTo(0, 14); ctx.lineTo(130, 0); ctx.lineTo(130, 10); ctx.lineTo(0, 24); ctx.lineTo(-130, 10); ctx.fill();
  for (const s2 of [-1, 1]) { ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(s2 * 60, -14, s2 * 122, -4); ctx.lineTo(s2 * 122, 2); ctx.quadraticCurveTo(s2 * 60, -6, 0, 14); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(s2 * 122, -4); ctx.lineTo(s2 * 118, -62); ctx.quadraticCurveTo(s2 * 60, -74, 0, -52); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#B8C2E0'; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(s2 * 16, -40 + k * 11); ctx.lineTo(s2 * (100 - k * 6), -48 + k * 11); ctx.stroke(); } }
  if (flip > 0 && flip < 1) { ctx.fillStyle = '#F4F6FF'; ctx.beginPath(); const fx = Math.cos(flip * Math.PI) * 118; ctx.moveTo(0, 10); ctx.lineTo(fx, -6 - Math.sin(flip * Math.PI) * 30); ctx.lineTo(fx * 0.96, -64 - Math.sin(flip * Math.PI) * 30); ctx.lineTo(0, -52); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

// ════════════════════════════ CHARACTERS ════════════════════════════
// P: { kind:'boy'|'girl', x, y (hips), s, t, mouth 0..1, blink 0..1, eyes:'open'|'happy'|'closed'|'wide'|'sleepy',
//      brow:'n'|'worry'|'up'|'angry', mouthType:'smile'|'flat'|'o'|'frown'|'grin', look:[dx,dy], tilt, lean,
//      armL:[a1,a2], armR:[a1,a2], legs:'hidden'|'stand'|'walk', walk, belly 0..1 }
// returns { head:[x,y], top:[x,y], handL:[x,y], handR:[x,y] } in screen space.
export function person(ctx, P) {
  const boy = P.kind === 'boy';
  const shirt = boy ? '#1FA39A' : '#F4B942', shirtD = boy ? '#167A73' : '#D69A22';
  const pants = boy ? '#2C3E73' : '#3A3576';
  const skin = boy ? SKIN : SKIN2, skinD = boy ? SKIN_D : SKIN2_D;
  const s = P.s ?? 1, t = P.t ?? 0;
  const breathe = 1 + Math.sin(t * 2.4 + (boy ? 0 : 1.3)) * 0.012;
  ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s, s); ctx.rotate(P.lean ?? 0);
  const M = ctx.getTransform();
  // legs
  if (P.legs === 'stand' || P.legs === 'walk') {
    for (const side of [-1, 1]) {
      const ph = P.legs === 'walk' ? Math.sin((P.walk ?? 0) + (side > 0 ? Math.PI : 0)) : 0;
      const a = ph * 0.42, knee = Math.max(0, -Math.cos((P.walk ?? 0) + (side > 0 ? Math.PI : 0))) * (P.legs === 'walk' ? 0.5 : 0);
      const hx = side * 30, kx = hx + Math.sin(a) * 100, ky = Math.cos(a) * 100, fx = kx + Math.sin(a - knee) * 100, fy = ky + Math.cos(a - knee) * 100;
      ctx.strokeStyle = pants; ctx.lineWidth = 40; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(hx, -6); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = boy ? '#F3F3F3' : '#C8342F'; ctx.beginPath(); ctx.ellipse(fx + side * 8, fy + 16, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = boy ? '#C8342F' : '#8E1F1C'; ctx.fillRect(fx + side * 8 - 28, fy + 22, 56, 8);
    }
  }
  // torso
  ctx.save(); ctx.scale(1, breathe);
  const belly = P.belly ?? 0;
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.moveTo(-66, 6); ctx.lineTo(66, 6);
  ctx.bezierCurveTo(72 + belly * 70, -60, 84, -150, 74, -176); ctx.quadraticCurveTo(60, -196, 30, -198);
  ctx.lineTo(-30, -198); ctx.quadraticCurveTo(-60, -196, -74, -176); ctx.bezierCurveTo(-84, -150, -72 - belly * 70, -60, -66, 6); ctx.closePath(); ctx.fill();
  if (belly > 0.01) { ctx.fillStyle = shirt; ctx.beginPath(); ctx.ellipse(0, -84, 70 + belly * 70, 66 + belly * 58, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-30 - belly * 20, -110 - belly * 20, 20 + belly * 14, 12 + belly * 8, -0.5, 0, Math.PI * 2); ctx.fill(); }
  if (boy) {
    ctx.fillStyle = shirtD; rr(ctx, -46, -78 + belly * 30, 92, 52, 18); ctx.fill();
    ctx.fillStyle = shirt; rr(ctx, -40, -74, 80, 8, 4); ctx.fill();
    ctx.strokeStyle = '#EAF7F5'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const sx of [-16, 16]) { ctx.beginPath(); ctx.moveTo(sx, -186); ctx.lineTo(sx + sx * 0.1, -140); ctx.stroke(); }
    ctx.fillStyle = shirtD; ctx.beginPath(); ctx.ellipse(0, -196, 54, 18, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#7B5EA7'; ctx.beginPath(); ctx.moveTo(-26, 6); ctx.lineTo(26, 6); ctx.lineTo(22, -170); ctx.lineTo(-22, -170); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shirtD; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-22, -168); ctx.moveTo(26, 4); ctx.lineTo(22, -168); ctx.stroke();
    ctx.fillStyle = C.white; for (const by of [-120, -80, -40]) { ctx.beginPath(); ctx.arc(-34, by, 4, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  // head
  const tilt = P.tilt ?? 0;
  ctx.save(); ctx.translate(0, -205 * breathe); ctx.rotate(tilt); ctx.translate(0, -78);
  const headM = ctx.getTransform();
  if (boy) {
    ctx.fillStyle = skin; ctx.fillRect(-20, 50, 40, 40);
    for (const sx of [-1, 1]) { ctx.fillStyle = skinD; ctx.beginPath(); ctx.arc(sx * 76, 8, 15, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.fill();
    // hair
    ctx.fillStyle = '#2A1A12'; ctx.beginPath(); ctx.moveTo(-80, 4); ctx.bezierCurveTo(-92, -70, -40, -104, 6, -98); ctx.bezierCurveTo(60, -96, 94, -62, 80, 4);
    ctx.quadraticCurveTo(76, -26, 62, -36); ctx.quadraticCurveTo(46, -22, 28, -40); ctx.quadraticCurveTo(10, -24, -8, -42); ctx.quadraticCurveTo(-26, -24, -44, -40); ctx.quadraticCurveTo(-62, -26, -70, -34); ctx.quadraticCurveTo(-76, -18, -80, 4); ctx.fill();
  } else {
    ctx.fillStyle = '#C24F78';
    ctx.beginPath(); ctx.moveTo(-96, 6); ctx.bezierCurveTo(-112, 70, -120, 110, -110, 132); ctx.lineTo(110, 132); ctx.bezierCurveTo(120, 110, 112, 70, 96, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.pink; ctx.beginPath(); ctx.ellipse(0, 6, 96, 106, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, 16, 64, 74, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.pink; ctx.beginPath(); ctx.ellipse(0, 6, 96, 106, 0, 0, Math.PI * 2); ctx.ellipse(0, 22, 64, 70, 0, 0, Math.PI * 2); ctx.fill('evenodd');
    ctx.strokeStyle = '#C24F78'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(0, 22, 66, 72, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(-58, 96, 8, 0, Math.PI * 2); ctx.fill();
  }
  // face
  const fy = boy ? 6 : 22;
  const look = P.look ?? [0, 0];
  const eyes = P.eyes ?? 'open';
  const blink = P.blink ?? 0;
  for (const sx of [-1, 1]) {
    const ex = sx * (boy ? 29 : 25) + look[0] * 6, ey = fy + look[1] * 4;
    ctx.save(); ctx.strokeStyle = '#2A1A12'; ctx.fillStyle = '#2A1A12'; ctx.lineCap = 'round'; ctx.lineWidth = 6;
    if (eyes === 'closed' || blink > 0.5) { ctx.beginPath(); ctx.arc(ex, ey - 2, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else if (eyes === 'happy') { ctx.beginPath(); ctx.arc(ex, ey + 6, 11, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    else if (eyes === 'sleepy') { ctx.beginPath(); ctx.ellipse(ex, ey + 2, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = skin; ctx.fillRect(ex - 12, ey - 12, 24, 11); ctx.beginPath(); ctx.moveTo(ex - 12, ey - 1); ctx.lineTo(ex + 12, ey - 1); ctx.stroke(); }
    else if (eyes === 'wide') { ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(ex, ey, 15, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#2A1A12'; ctx.beginPath(); ctx.arc(ex + look[0] * 3, ey, 7, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.beginPath(); ctx.ellipse(ex, ey, 9, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(ex + 3, ey - 4, 3.2, 0, Math.PI * 2); ctx.fill(); }
    if (!boy && eyes !== 'closed') { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex + sx * 9, ey - 8); ctx.lineTo(ex + sx * 15, ey - 13); ctx.stroke(); }
    // brows
    const brow = P.brow ?? 'n';
    const by = ey - 24 - (brow === 'up' ? 8 : 0);
    const inner = brow === 'worry' ? -7 : brow === 'angry' ? 7 : 0;
    ctx.lineWidth = boy ? 7 : 5; ctx.beginPath(); ctx.moveTo(ex - sx * 13, by + inner); ctx.lineTo(ex + sx * 12, by - inner * 0.3); ctx.stroke();
    ctx.restore();
  }
  // cheeks + nose
  ctx.fillStyle = 'rgba(232,106,146,0.28)'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 46, fy + 28, 13, 9, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = skinD; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, fy + 16, 6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  // mouth
  const my = fy + 38, m = P.mouth ?? 0, mt = P.mouthType ?? 'smile';
  ctx.lineWidth = 5; ctx.strokeStyle = '#5A1C1C'; ctx.fillStyle = '#7A1E2A';
  if (mt === 'o') { ctx.beginPath(); ctx.ellipse(0, my + 4, 13 + m * 4, 16 + m * 6, 0, 0, Math.PI * 2); ctx.fill(); }
  else if (m > 0.08) {
    const h = 6 + m * 22, w = 28 - m * 4;
    ctx.beginPath(); ctx.moveTo(-w / 2 - 4, my - 2); ctx.quadraticCurveTo(0, my + 4, w / 2 + 4, my - 2); ctx.quadraticCurveTo(w / 2, my + h, 0, my + h); ctx.quadraticCurveTo(-w / 2, my + h, -w / 2 - 4, my - 2); ctx.fill();
    ctx.fillStyle = '#E86A7A'; ctx.beginPath(); ctx.ellipse(0, my + h - 5, w * 0.3, h * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mt === 'frown') { ctx.beginPath(); ctx.arc(0, my + 14, 13, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke(); }
  else if (mt === 'flat') { ctx.beginPath(); ctx.moveTo(-12, my + 2); ctx.lineTo(12, my + 2); ctx.stroke(); }
  else if (mt === 'grin') { ctx.beginPath(); ctx.moveTo(-22, my - 2); ctx.quadraticCurveTo(0, my + 30, 22, my - 2); ctx.closePath(); ctx.fill(); ctx.fillStyle = C.white; ctx.fillRect(-15, my - 1, 30, 6); }
  else { ctx.beginPath(); ctx.arc(0, my - 6, 16, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
  ctx.restore(); // head
  const headTop = new DOMPoint(0, -110).matrixTransform(headM);
  const headC = new DOMPoint(0, 0).matrixTransform(headM);
  // arms
  const hands = {};
  for (const side of [-1, 1]) {
    const A = side < 0 ? (P.armL ?? [0.18, 0.1]) : (P.armR ?? [0.18, 0.1]);
    const sx = side * 70, sy = -170 * breathe;
    const d1 = [side * Math.sin(A[0]), Math.cos(A[0])];
    const ex = sx + d1[0] * 86, ey = sy + d1[1] * 86;
    const a2 = A[0] + A[1]; const d2 = [side * Math.sin(a2), Math.cos(a2)];
    const hx = ex + d2[0] * 80, hy = ey + d2[1] * 80;
    ctx.strokeStyle = boy ? shirt : shirt; ctx.lineWidth = 32; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = shirtD; ctx.lineWidth = 32; ctx.beginPath(); ctx.moveTo(hx - d2[0] * 10, hy - d2[1] * 10); ctx.lineTo(hx - d2[0] * 4, hy - d2[1] * 4); ctx.stroke();
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(hx + d2[0] * 8, hy + d2[1] * 8, 17, 0, Math.PI * 2); ctx.fill();
    const hp = new DOMPoint(hx + d2[0] * 8, hy + d2[1] * 8).matrixTransform(M);
    hands[side < 0 ? 'handL' : 'handR'] = [hp.x, hp.y];
  }
  ctx.restore();
  return { head: [headC.x, headC.y], top: [headTop.x, headTop.y], ...hands };
}

// sleeping Youssef under a blanket
export function sleeper(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const br = Math.sin(t * 1.6) * 6;
  // pillow
  ctx.fillStyle = C.white; rr(ctx, -150, -70, 230, 110, 50); ctx.fill();
  // head (lying)
  ctx.save(); ctx.translate(-40, -40); ctx.rotate(-0.25);
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A1A12'; ctx.beginPath(); ctx.moveTo(-72, 10); ctx.bezierCurveTo(-84, -60, -36, -94, 6, -88); ctx.bezierCurveTo(54, -86, 84, -56, 72, 4); ctx.quadraticCurveTo(50, -30, 20, -34); ctx.quadraticCurveTo(-20, -20, -50, -36); ctx.quadraticCurveTo(-66, -14, -72, 10); ctx.fill();
  ctx.strokeStyle = '#2A1A12'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 26, 8, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  ctx.fillStyle = 'rgba(232,106,146,0.3)'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 42, 30, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#7A1E2A'; ctx.beginPath(); ctx.ellipse(0, 40, 7, 5 + Math.abs(Math.sin(t * 1.6)) * 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // blanket
  ctx.fillStyle = '#1E5BA8'; ctx.beginPath(); ctx.moveTo(-20, 30); ctx.bezierCurveTo(60, -60 - br, 360, -70 - br, 560, -10); ctx.lineTo(580, 90); ctx.lineTo(-40, 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#F2B233'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(80 + i * 85, 10 - Math.sin(i * 0.9) * 14 - br * 0.6, 10, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#E9F0FF'; ctx.beginPath(); ctx.moveTo(-30, 40); ctx.bezierCurveTo(30, -10 - br, 90, -20 - br, 130, -14 - br); ctx.lineTo(120, 20); ctx.lineTo(-30, 60); ctx.fill();
  ctx.restore();
}

// ════════════════════════════ NOUR — the talking lantern ════════════════════════════
export function nour(ctx, x, y, s, t, o = {}) {
  const bob = Math.sin(t * 2.1) * 10, sway = Math.sin(t * 1.3) * 0.05 + (o.tilt ?? 0);
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(sway); ctx.scale(s, s);
  const flick = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3);
  const g = ctx.createRadialGradient(0, -10, 10, 0, -10, 300);
  g.addColorStop(0, `rgba(255,205,100,${0.55 * flick * (o.glow ?? 1)})`); g.addColorStop(1, 'rgba(255,205,100,0)');
  ctx.fillStyle = g; ctx.fillRect(-320, -330, 640, 640);
  // arms (behind)
  const arm = (side, a1, a2) => {
    const sx = side * 82, sy = -6;
    const ex = sx + side * Math.sin(a1) * 52, ey = sy + Math.cos(a1) * 52;
    const a = a1 + a2; const hx = ex + side * Math.sin(a) * 46, hy = ey + Math.cos(a) * 46;
    ctx.strokeStyle = C.goldD; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.fill();
  };
  arm(-1, ...(o.armL ?? [0.9, 0.5])); arm(1, ...(o.armR ?? [0.9, 0.5]));
  // ring + cap
  ctx.strokeStyle = C.goldD; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, -178, 18, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(-56, -112); ctx.quadraticCurveTo(0, -196, 56, -112); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.goldD; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 18, -128 + Math.abs(i) * 6, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = C.goldD; rr(ctx, -68, -116, 136, 22, 8); ctx.fill();
  // body: side panels coloured glass, centre panel warm (face)
  const body = [[-64, -94], [-86, -8], [-64, 82], [64, 82], [86, -8], [64, -94]];
  ctx.beginPath(); body.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
  const gg = ctx.createRadialGradient(0, -6, 10, 0, -6, 110); gg.addColorStop(0, '#FFF6D6'); gg.addColorStop(0.7, '#FFD37A'); gg.addColorStop(1, '#F29B38');
  ctx.fillStyle = gg; ctx.fill();
  for (const sd of [-1, 1]) {
    ctx.fillStyle = sd < 0 ? 'rgba(200,52,47,0.75)' : 'rgba(30,91,168,0.7)';
    ctx.beginPath(); ctx.moveTo(sd * 64, -94); ctx.lineTo(sd * 86, -8); ctx.lineTo(sd * 64, 82); ctx.lineTo(sd * 44, 82); ctx.lineTo(sd * 54, -8); ctx.lineTo(sd * 44, -94); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = C.goldD; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath(); body.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-44, -94); ctx.lineTo(-54, -8); ctx.lineTo(-44, 82); ctx.moveTo(44, -94); ctx.lineTo(54, -8); ctx.lineTo(44, 82); ctx.stroke();
  ctx.fillStyle = C.goldD; rr(ctx, -70, 78, 140, 20, 8); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(-46, 98); ctx.lineTo(0, 146); ctx.lineTo(46, 98); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.goldD; ctx.beginPath(); ctx.arc(0, 150, 8, 0, Math.PI * 2); ctx.fill();
  // face
  const blink = o.blink ?? 0, eyes = o.eyes ?? 'open', m = o.mouth ?? 0, look = o.look ?? [0, 0];
  for (const sd of [-1, 1]) {
    const ex = sd * 20 + look[0] * 4, ey = -24 + look[1] * 3;
    if (blink > 0.5 || eyes === 'closed') { ctx.strokeStyle = '#4A2A10'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, ey, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else if (eyes === 'happy') { ctx.strokeStyle = '#4A2A10'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, ey + 6, 10, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    else { ctx.fillStyle = C.white; ctx.beginPath(); ctx.ellipse(ex, ey, 12, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3A2108'; ctx.beginPath(); ctx.arc(ex + look[0] * 3, ey + 2 + look[1] * 2, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(ex + 3, ey - 2, 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.fillStyle = 'rgba(232,106,146,0.45)'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 34, 0, 9, 6, 0, 0, Math.PI * 2); ctx.fill(); }
  if (m > 0.08) { ctx.fillStyle = '#7A2A10'; ctx.beginPath(); ctx.ellipse(0, 12, 11, 4 + m * 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#F07A6A'; ctx.beginPath(); ctx.ellipse(0, 14 + m * 6, 6, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.strokeStyle = '#7A2A10'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 4, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
  const NM = ctx.getTransform(); const tp = new DOMPoint(0, -200).matrixTransform(NM), hd = new DOMPoint(0, -20).matrixTransform(NM);
  const hr = new DOMPoint(110, -40).matrixTransform(NM);
  ctx.restore();
  return { top: [tp.x, tp.y], head: [hd.x, hd.y], side: [hr.x, hr.y] };
}

// ════════════════════════════ PROPS ════════════════════════════
export function table(ctx, x, y, w, key) {
  ctx.fillStyle = '#7E4F31'; ctx.fillRect(x + 40, y + 30, 30, LH - y); ctx.fillRect(x + w - 70, y + 30, 30, LH - y);
  ctx.fillStyle = '#FFF4DF'; rr(ctx, x - 20, y - 10, w + 40, 40, 10); ctx.fill();
  // khayamiya tablecloth drape
  ctx.save(); ctx.beginPath(); ctx.rect(x - 20, y + 20, w + 40, 130); ctx.clip();
  const cols = ['#C8342F', '#F2B233', '#1E5BA8', '#1F8F5F'];
  ctx.fillStyle = '#F7E7C6'; ctx.fillRect(x - 20, y + 20, w + 40, 130);
  for (let i = 0; i * 60 < w + 40; i++) { ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.moveTo(x - 20 + i * 60, y + 20); ctx.lineTo(x + 10 + i * 60, y + 60); ctx.lineTo(x + 40 + i * 60, y + 20); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 20 + i * 60 + 30, y + 150); ctx.lineTo(x + 10 + i * 60 + 30, y + 100); ctx.lineTo(x + 40 + i * 60 + 30, y + 150); ctx.fill(); }
  ctx.fillStyle = '#C8342F'; ctx.fillRect(x - 20, y + 76, w + 40, 10);
  ctx.restore();
  void key;
}
export function plate(ctx, x, y, r = 70) { ctx.fillStyle = '#E8ECF5'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.white; ctx.beginPath(); ctx.ellipse(x, y - 3, r * 0.78, r * 0.24, 0, 0, Math.PI * 2); ctx.fill(); }
export function food(ctx, kind, x, y, s = 1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  switch (kind) {
    case 'foul': // قدرة فول
      ctx.fillStyle = '#8A8F99'; ctx.beginPath(); ctx.moveTo(-50, -60); ctx.quadraticCurveTo(-70, 0, -40, 10); ctx.lineTo(40, 10); ctx.quadraticCurveTo(70, 0, 50, -60); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6B7079'; ctx.fillRect(-56, -66, 112, 12); ctx.fillRect(-14, -96, 28, 30);
      ctx.fillStyle = '#7A4A26'; ctx.beginPath(); ctx.ellipse(0, -60, 46, 10, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.25 * Math.sin(t * 3 + i)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14 + i * 14, -110); ctx.quadraticCurveTo(-24 + i * 14, -130 - Math.sin(t * 2 + i) * 6, -10 + i * 14, -150); ctx.stroke(); }
      break;
    case 'eggs': plate(ctx, 0, 0, 62); for (const ex of [-22, 22]) { ctx.fillStyle = C.white; ctx.beginPath(); ctx.ellipse(ex, -6, 26, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#F2B233'; ctx.beginPath(); ctx.arc(ex, -8, 9, 0, Math.PI * 2); ctx.fill(); } break;
    case 'yogurt': ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(-30, -70); ctx.lineTo(30, -70); ctx.lineTo(24, 0); ctx.lineTo(-24, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1E5BA8'; ctx.fillRect(-27, -50, 53, 22); ctx.fillStyle = '#C0C6D4'; ctx.fillRect(-32, -76, 64, 8); break;
    case 'bread': for (const [bx, by] of [[-24, 0], [20, -10]]) { ctx.fillStyle = '#D9A066'; ctx.beginPath(); ctx.ellipse(bx, by, 50, 18, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#E8B97E'; ctx.beginPath(); ctx.ellipse(bx, by - 6, 42, 11, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#C08048'; for (let k = 0; k < 6; k++) { ctx.fillRect(bx - 30 + k * 11, by - 8 + (k % 2) * 4, 3, 3); } } break;
    case 'water': { ctx.fillStyle = 'rgba(160,215,255,0.55)'; ctx.beginPath(); ctx.moveTo(-26, -90); ctx.lineTo(26, -90); ctx.lineTo(20, 0); ctx.lineTo(-20, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(80,170,240,0.7)'; ctx.beginPath(); ctx.moveTo(-23, -60); ctx.lineTo(23, -60); ctx.lineTo(20, 0); ctx.lineTo(-20, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14, -80); ctx.lineTo(-11, -14); ctx.stroke(); break; }
    case 'tea': ctx.fillStyle = 'rgba(200,120,60,0.85)'; ctx.beginPath(); ctx.moveTo(-22, -60); ctx.lineTo(22, -60); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-22, -64, 44, 8); ctx.strokeStyle = '#3DBE6E'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8, -62); ctx.lineTo(16, -86); ctx.stroke(); ctx.fillStyle = '#3DBE6E'; ctx.beginPath(); ctx.ellipse(18, -90, 8, 5, -0.5, 0, Math.PI * 2); ctx.fill(); break;
    case 'dates': plate(ctx, 0, 0, 70); for (let i = 0; i < 7; i++) { const dx = -40 + (i % 4) * 26 + (i > 3 ? 13 : 0), dy = -8 - (i > 3 ? 14 : 0); ctx.fillStyle = '#6B2E15'; ctx.beginPath(); ctx.ellipse(dx, dy, 16, 9, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(dx - 4, dy - 3, 6, 2.5, 0.3, 0, Math.PI * 2); ctx.fill(); } break;
    case 'soup': ctx.fillStyle = C.white; ctx.beginPath(); ctx.ellipse(0, -30, 60, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-60, -30); ctx.quadraticCurveTo(-56, 20, 0, 20); ctx.quadraticCurveTo(56, 20, 60, -30); ctx.fill(); ctx.fillStyle = '#F29B38'; ctx.beginPath(); ctx.ellipse(0, -30, 50, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3DBE6E'; for (let k = 0; k < 4; k++) ctx.fillRect(-26 + k * 16, -34 + (k % 2) * 4, 6, 4); break;
    case 'juice': ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(-34, -120); ctx.lineTo(34, -120); ctx.lineTo(40, 0); ctx.lineTo(-40, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#F28C38'; ctx.beginPath(); ctx.moveTo(-32, -90); ctx.lineTo(32, -90); ctx.lineTo(38, -4); ctx.lineTo(-38, -4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(46, -60, 22, -1.2, 1.2); ctx.stroke(); break;
    case 'rice': plate(ctx, 0, 0, 95); ctx.fillStyle = '#FFF8E6'; ctx.beginPath(); ctx.ellipse(0, -18, 70, 30, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#C8742E'; for (const [cx, cy, r] of [[-30, -44, 22], [24, -40, 24]]) { ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.7, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#E8D7B8'; ctx.fillRect(cx + r * 0.6, cy - 4, 18, 8); ctx.fillStyle = '#C8742E'; } break;
    case 'konafa': ctx.fillStyle = '#8A8F99'; ctx.beginPath(); ctx.ellipse(0, 0, 80, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#E8A23A'; ctx.beginPath(); ctx.ellipse(0, -6, 72, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#C47A1E'; ctx.lineWidth = 2; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.moveTo(-60 + k * 9, -14); ctx.quadraticCurveTo(-56 + k * 9, -4, -60 + k * 9 + 5, 4); ctx.stroke(); } ctx.fillStyle = '#3DBE6E'; for (let k = 0; k < 5; k++) ctx.fillRect(-30 + k * 14, -10, 5, 5); break;
  }
  ctx.restore();
}

export function alarmClock(ctx, x, y, s, t, ringing) {
  const sh = ringing ? Math.sin(t * 60) * 0.12 : 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sh); ctx.scale(s, s);
  for (const sd of [-1, 1]) { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(sd * 34, -70, 20, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(0, -40, 50, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(0, -40, 38, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -66); ctx.moveTo(0, -40); ctx.lineTo(16, -34); ctx.stroke();
  ctx.strokeStyle = C.red; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-34, 12); ctx.moveTo(26, 0); ctx.lineTo(34, 12); ctx.stroke();
  if (ringing) { ctx.strokeStyle = C.gold; ctx.lineWidth = 5; for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, -40, 70 + k * 16, sd > 0 ? -0.5 : Math.PI - 0.5 + 0, sd > 0 ? 0.5 : Math.PI + 0.5); ctx.stroke(); } }
  ctx.restore();
}

export function phone(ctx, x, y, s, t, buzz = 0, rot = 0) {
  ctx.save(); ctx.translate(x + (buzz ? Math.sin(t * 90) * 5 : 0), y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = C.ink; rr(ctx, -40, -76, 80, 152, 16); ctx.fill();
  const g = ctx.createLinearGradient(0, -66, 0, 66); g.addColorStop(0, '#6A5AE0'); g.addColorStop(1, '#E86A92'); ctx.fillStyle = g; rr(ctx, -33, -64, 66, 128, 10); ctx.fill();
  if (buzz) { ctx.fillStyle = C.white; for (let k = 0; k < 3; k++) { rr(ctx, -26, -52 + k * 30, 52, 22, 6); ctx.fill(); } ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(34, -70, 16, 0, Math.PI * 2); ctx.fill(); text(ctx, '٩', 34, -68, { font: FONT.bodyX(22) }); }
  ctx.restore();
}

export function timerRing(ctx, x, y, r, p, label, sub, col = C.red) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(0, 0, r + 24, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 26; ctx.strokeStyle = '#E3E6F2'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p)); ctx.stroke();
  text(ctx, label, 0, -8, { font: FONT.latin(r * 0.5), color: C.ink, rtl: false });
  if (sub) text(ctx, sub, 0, r * 0.45, { font: FONT.bodyX(r * 0.24), color: col });
  ctx.restore();
}

export function card(ctx, x, y, w, h, title, col, iconFn, sc = 1, rot = 0) {
  if (sc <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(10,12,40,0.25)'; rr(ctx, -w / 2 + 8, -h / 2 + 10, w, h, 26); ctx.fill();
  ctx.fillStyle = C.white; rr(ctx, -w / 2, -h / 2, w, h, 26); ctx.fill();
  ctx.fillStyle = col; rr(ctx, -w / 2, -h / 2, w, h * 0.58, [26, 26, 0, 0]); ctx.fill();
  if (iconFn) iconFn(ctx, 0, -h * 0.21);
  text(ctx, title, 0, h * 0.25, { font: FONT.title(h * 0.17), color: C.ink });
  ctx.restore();
}
// subject icons
export const ICON = {
  atom: (ctx, x, y) => { ctx.save(); ctx.translate(x, y); ctx.strokeStyle = C.white; ctx.lineWidth = 6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 52, 18, (i * Math.PI) / 3, 0, Math.PI * 2); ctx.stroke(); } ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore(); },
  flask: (ctx, x, y) => { ctx.save(); ctx.translate(x, y); ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(-12, -46); ctx.lineTo(12, -46); ctx.lineTo(12, -14); ctx.lineTo(42, 40); ctx.lineTo(-42, 40); ctx.lineTo(-12, -14); ctx.closePath(); ctx.fill(); ctx.fillStyle = C.green; ctx.beginPath(); ctx.moveTo(-28, 14); ctx.lineTo(28, 14); ctx.lineTo(38, 34); ctx.lineTo(-38, 34); ctx.closePath(); ctx.fill(); ctx.restore(); },
  math: (ctx, x, y) => { text(ctx, 'π √x', x, y, { font: FONT.latin(54), color: C.white, rtl: false }); },
  quran: (ctx, x, y) => { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#1F8F5F'; rr(ctx, -40, -50, 80, 100, 8); ctx.fill(); ctx.strokeStyle = C.gold; ctx.lineWidth = 4; rr(ctx, -30, -40, 60, 80, 6); ctx.stroke(); ctx.fillStyle = C.gold; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, r = i % 2 ? 9 : 18; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); },
};

export function noteSheet(ctx, x, y, s, items, progress, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.04); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(10,12,40,0.25)'; rr(ctx, -200 + 10, -250 + 12, 400, 500, 12); ctx.fill();
  ctx.fillStyle = '#FFFDF4'; rr(ctx, -200, -250, 400, 500, 12); ctx.fill();
  ctx.fillStyle = C.red; ctx.fillRect(-200, -250, 400, 70);
  text(ctx, 'خطة بكرة', 0, -214, { font: FONT.title(40), color: C.white });
  items.forEach((it, i) => {
    const yy = -130 + i * 86;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; rr(ctx, 120, yy - 22, 44, 44, 8); ctx.stroke();
    const k = clamp(progress * items.length - i);
    if (k > 0) { ctx.save(); ctx.beginPath(); ctx.rect(104 - 290 * k, yy - 34, 290 * k, 68); ctx.clip(); text(ctx, it, 100, yy, { font: FONT.bodyX(38), color: '#2C3E73', align: 'right' }); ctx.restore(); }
    if (k >= 1) { ctx.strokeStyle = C.green; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(128, yy); ctx.lineTo(140, yy + 12); ctx.lineTo(160, yy - 14); ctx.stroke(); }
  });
  ctx.restore(); void t;
}

export function sleepBars(ctx, x, y, t, t0) {
  const rows = [['٣ ساعات بالليل', 3, '#2A2F6E', t0 + 0.6], ['٤ ساعات بعد الفجر', 4, '#F29B38', t0 + 1.8]];
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; rr(ctx, x - 20, y - 30, 760, 300, 28); ctx.fill();
  rows.forEach(([lbl, h, col, ts], i) => {
    const k = clamp((t - ts) / 0.8); const yy = y + 20 + i * 90;
    text(ctx, lbl, x + 700, yy + 22, { font: FONT.bodyX(36), color: C.ink, align: 'right' });
    ctx.fillStyle = '#E3E6F2'; rr(ctx, x + 10, yy, 360, 44, 22); ctx.fill();
    ctx.fillStyle = col; rr(ctx, x + 10, yy, Math.max(44, 360 * (h / 7) * 1.0 * k * (7 / 4)), 44, 22); if (k > 0) ctx.fill();
  });
  const k3 = clamp((t - t0 - 3.0) / 0.5);
  if (k3 > 0) { ctx.globalAlpha = k3; ctx.fillStyle = C.ink; rr(ctx, x + 10, y + 196, 700, 56, 28); ctx.fill(); text(ctx, '= ٧ ساعات نوم', x + 360, y + 226, { font: FONT.title(40), color: C.gold }); }
  ctx.restore();
}

export function burst(ctx, x, y, r, n, col, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const ang = (i * Math.PI) / n; const rr2 = i % 2 ? r * 0.62 : r; ctx.lineTo(Math.cos(ang) * rr2, Math.sin(ang) * rr2); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

export function bed(ctx, x, y, w) {
  ctx.fillStyle = '#7A4C30'; rr(ctx, x - 40, y - 180, 40, 300, 10); ctx.fill(); rr(ctx, x + w, y - 60, 36, 180, 10); ctx.fill();
  ctx.fillStyle = '#9A633F'; rr(ctx, x - 10, y + 20, w + 30, 60, 10); ctx.fill();
  ctx.fillStyle = '#F3F6FF'; rr(ctx, x - 6, y - 20, w + 20, 50, 16); ctx.fill();
}

export function nightSky(ctx, t, { lanterns = 1 } = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, LH); g.addColorStop(0, '#0B1035'); g.addColorStop(0.65, '#2B2F78'); g.addColorStop(1, '#4B3F8F');
  ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
  for (let i = 0; i < 110; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.3); ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * tw})`; const sx = hash(i + 7) * LW, sy = hash(i + 177) * LH * 0.7; const r = 1 + hash(i + 3) * 2; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); }
  for (let i = 0; i < 6; i++) sparkle(ctx, hash(i + 40) * LW, hash(i + 60) * 500 + 60, 8 + 6 * Math.sin(t * 2 + i), 0.6 + 0.4 * Math.sin(t * 3 + i));
  // crescent
  ctx.save(); const cg = ctx.createRadialGradient(260, 220, 0, 260, 220, 260); cg.addColorStop(0, 'rgba(255,225,140,0.35)'); cg.addColorStop(1, 'rgba(255,225,140,0)'); ctx.fillStyle = cg; ctx.fillRect(0, 0, 600, 520);
  ctx.beginPath(); ctx.arc(260, 220, 100, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#FFE39A'; ctx.beginPath(); ctx.rect(0, 0, 600, 520); ctx.arc(310, 190, 92, 0, Math.PI * 2); ctx.fill('evenodd'); ctx.restore();
  skyline(ctx, -20, LH - 300, LW + 40, 300, '#0A0D2A', 1, 11);
  if (lanterns) { const cols = ['#C8342F', '#1E5BA8', '#1F8F5F', '#C8342F', '#7B5EA7']; const pos = Array.isArray(lanterns) ? lanterns : [[470, 150], [760, 260], [1180, 200], [1480, 300], [1720, 170]]; pos.forEach(([lx, ly], i) => hangingLantern(ctx, lx, ly, 0.9, t, cols[i % 5], 0.9)); }
}

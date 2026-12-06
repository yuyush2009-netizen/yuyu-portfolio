// EV Car Center — "Before you replace it" — 56 s vertical Reel
// Deterministic: every frame is a pure function of time t (seconds).
// window.AD.render(t) draws frame t; preview and offline renderer both use it.

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

// ───────────────────────────── setup ─────────────────────────────
const QS = new URLSearchParams(location.search);
const SCALE = +QS.get('scale') || 1;              // 1 → 1080×1920, 2 → 2160×3840
const LW = 1080, LH = 1920;                       // logical canvas units
const W = LW * SCALE, H = LH * SCALE;
const DURATION = 56, FPS = 30;

const C = {
  cobalt: '#1543d6', cobalt2: '#0d2c9e', navy: '#040b2a', ink: '#020617',
  lime: '#86ea2f', limeHot: '#b6ff5c', steel: '#d6deef', white: '#ffffff',
};
const SAFE = { x0: 90, x1: 990, y0: 250, y1: 1540 };   // Reels/Feed UI-safe zone

// ───────────────────────────── math ─────────────────────────────
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const sstep = (k) => k * k * (3 - 2 * k);
const eInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eOut = (k) => 1 - Math.pow(1 - k, 3);
const eOut4 = (k) => 1 - Math.pow(1 - k, 4);
const eOutExpo = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
const eIn = (k) => k * k * k;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// keyframe track: [[t, value(s)...], ...] with per-segment easing
function track(keys, t, ease = eInOut) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) { const k = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); }
  }
  return keys[keys.length - 1].slice(1);
}

// ───────────────────────────── canvas ─────────────────────────────
const canvas = document.getElementById('stage');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const layer = new OffscreenCanvas(W, H);           // photo grading / masking layer
const lctx = layer.getContext('2d');

function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

// ───────────────────────────── three.js ─────────────────────────────
const glCanvas = document.createElement('canvas');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
RectAreaLightUniformsLib.init();

function bgTexture(top, mid, bot, glow) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  if (glow) { const r = g.createRadialGradient(32, 150, 0, 32, 150, 120); r.addColorStop(0, glow); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function studioEnv(lime = 1.0, key = 3.0) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0a1638, side: THREE.BackSide })));
  const panel = (w, h, col, k, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(36, 18, 0xffffff, key, [-20, 24, 16]);       // big soft key, top-left
  panel(6, 50, 0xeef3ff, 3.0, [26, 2, 10]);          // tall strip, right
  panel(50, 4, 0xffffff, 2.0, [0, 30, -10]);         // top strip
  panel(46, 10, 0x2456ff, 1.1, [0, -24, -6]);        // cobalt bounce, below
  panel(30, 30, 0x0a2a9c, 0.8, [0, 4, -40]);         // cobalt back wall
  panel(40, 40, 0x9fb4ea, 0.9, [10, 0, 36]);         // broad front fill (flat steel faces)
  panel(3, 40, 0xffffff, 4.0, [18, 0, 30]);          // bright front-right strip
  panel(0.9, 30, 0x8cff36, lime, [-30, -6, -8]);     // thin lime strip, grazing (edge reflections only)
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.035).texture; pm.dispose(); return tex;
}

function makeComposer(scene, camera) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(renderer, rt);
  comp.setPixelRatio(1); comp.setSize(W, H);
  comp.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 5, aperture: 0.002, maxblur: 0.01 });
  comp.addPass(bokeh);
  comp.addPass(new OutputPass());
  return { comp, bokeh };
}

// lathe around Z axis (profile given as [r, z] pairs)
function lathe(pts, segs = 160) {
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), segs);
  g.rotateX(Math.PI / 2); return g;
}
function chamferRing(r0, r1, z0, z1, c) {
  return [[r0 + c, z0], [r1 - c, z0], [r1, z0 + c], [r1, z1 - c], [r1 - c, z1], [r0 + c, z1], [r0, z1 - c], [r0, z0 + c], [r0 + c, z0]];
}

// ─────────────── Scene A: bearing + hybrid gearbox housing ───────────────
const A = {};
{
  const scene = new THREE.Scene();
  scene.background = bgTexture('#0b2a9a', '#06174f', '#020717', 'rgba(40,90,255,0.35)');
  scene.environment = studioEnv(0.9, 4.2);
  const cam = new THREE.PerspectiveCamera(30, LW / LH, 0.05, 400);

  const steel = new THREE.MeshPhysicalMaterial({ color: 0xe2e7ef, metalness: 1, roughness: 0.16, clearcoat: 0.3, clearcoatRoughness: 0.2 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf4f6fa, metalness: 1, roughness: 0.045 });
  const cageM = new THREE.MeshStandardMaterial({ color: 0x8e96a2, metalness: 1, roughness: 0.34 });
  const cast = new THREE.MeshStandardMaterial({ color: 0xaab1bb, metalness: 0.9, roughness: 0.52, envMapIntensity: 0.9 });
  const castDark = new THREE.MeshStandardMaterial({ color: 0x6f7784, metalness: 0.85, roughness: 0.58, envMapIntensity: 0.7 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.2, roughness: 0.75 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xff6a12, metalness: 0.0, roughness: 0.45, emissive: 0x2a0a00 });

  // bearing (axis = Z). Pitch radius 2.3, ball r 0.42, width 1.6
  const pc = 2.3, rg = 0.445, w = 0.8, c = 0.07;
  const bearing = new THREE.Group();
  {
    const land = 2.6, zg = Math.sqrt(rg * rg - (land - pc) ** 2);
    const outer = [[land + c, -w], [3.1 - c, -w], [3.1, -w + c], [3.1, w - c], [3.1 - c, w], [land + c, w], [land, w - c], [land, zg]];
    for (let i = 1; i < 24; i++) { const z = zg - (2 * zg * i) / 24; outer.push([pc + Math.sqrt(rg * rg - z * z), z]); }
    outer.push([land, -zg], [land, -w + c], [land + c, -w]);
    bearing.add(new THREE.Mesh(lathe(outer), steel));
    const li = 2.0, zi = Math.sqrt(rg * rg - (pc - li) ** 2);
    const inner = [[1.5 + c, -w], [li - c, -w], [li, -w + c], [li, -zi]];
    for (let i = 1; i < 24; i++) { const z = -zi + (2 * zi * i) / 24; inner.push([pc - Math.sqrt(rg * rg - z * z), z]); }
    inner.push([li, zi], [li, w - c], [li - c, w], [1.5 + c, w], [1.5, w - c], [1.5, -w + c], [1.5 + c, -w]);
    A.inner = new THREE.Mesh(lathe(inner), steel); bearing.add(A.inner);
    A.cage = new THREE.Group(); bearing.add(A.cage);
    const ballG = new THREE.SphereGeometry(0.42, 64, 40);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const b = new THREE.Mesh(ballG, chrome); b.position.set(Math.cos(a) * pc, Math.sin(a) * pc, 0); A.cage.add(b);
    }
    for (const z of [-0.4]) {   // rear cage ring (front left open so the balls read)
      const ring = new THREE.Mesh(lathe(chamferRing(2.12, 2.48, z - 0.035, z + 0.035, 0.02), 128), cageM);
      A.cage.add(ring);
    }
  }
  scene.add(bearing); A.bearing = bearing;

  // shaft (fixed with housing)
  const shaft = new THREE.Mesh(lathe([[0.01, 5.2], [1.3, 5.2], [1.46, 5.04], [1.46, -7], [0.01, -7]], 96), new THREE.MeshPhysicalMaterial({ color: 0xc9ced8, metalness: 1, roughness: 0.22 }));
  scene.add(shaft);
  // spline grooves on shaft tip
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.6), castDark);
    g.position.set(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 4.2); g.rotation.z = a; scene.add(g);
  }

  // housing — bell + flange + bolt bosses + ribs, then transmission case behind
  const housing = new THREE.Group();
  housing.add(new THREE.Mesh(lathe([[3.16, 0.5], [4.5, 0.5], [4.9, 0.2], [5.05, -1.0], [10.8, -4.6], [11.4, -5.0], [12.6, -5.0], [12.72, -5.15], [12.72, -6.1], [12.6, -6.25], [3.16, -6.25], [3.16, 0.5]], 180), cast));
  // inner bore lip ring (darker)
  housing.add(new THREE.Mesh(lathe(chamferRing(3.14, 3.5, 0.42, 0.62, 0.04), 128), castDark));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.1;
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.9, 28), cast);
    boss.rotation.x = Math.PI / 2; boss.position.set(Math.cos(a) * 12.0, Math.sin(a) * 12.0, -4.6); housing.add(boss);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 6), steel);
    bolt.rotation.x = Math.PI / 2; bolt.position.set(Math.cos(a) * 12.0, Math.sin(a) * 12.0, -4.05); housing.add(bolt);
  }
  {
    // radial ribs lying on the cone (generator from r=5.05,z=-1.0 to r=10.8,z=-4.6)
    const d = new THREE.Vector2(10.8 - 5.05, -4.6 + 1.0); const L = d.length(); d.normalize();
    const n = new THREE.Vector2(-d.y, d.x);              // outward normal in (r,z)
    const beta = Math.atan2(n.y, n.x);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      const g = new THREE.Group(); g.rotation.z = a - Math.PI / 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, L * 0.9), cast);
      rib.rotation.x = beta;
      rib.position.set(0, (5.05 + 10.8) / 2 + n.x * 0.18, (-1.0 - 4.6) / 2 + n.y * 0.18);
      g.add(rib); housing.add(g);
    }
  }
  // transmission case behind the bell
  const caseM = new THREE.Mesh(lathe([[0.01, -6.25], [10.6, -6.25], [10.9, -6.6], [10.9, -13.5], [10.2, -14.6], [0.01, -14.6]], 120), castDark);
  housing.add(caseM);
  const motor = new THREE.Mesh(lathe([[0.01, -6.4], [6.4, -6.4], [6.8, -6.9], [6.8, -16.5], [6.2, -17.2], [0.01, -17.2]], 96), cast);
  motor.position.set(7.5, -4.5, 0); housing.add(motor);
  // HV junction: orange connector block + cable (as on the real hybrid unit)
  const junction = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.8, 3.2), cast); junction.position.set(3.5, 10.6, -10.5); housing.add(junction);
  const plug = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 1.8), orange); plug.position.set(3.5, 12.0, -10.5); housing.add(plug);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.5, 12.6, -10.5), new THREE.Vector3(4.5, 15.5, -11.5), new THREE.Vector3(9.5, 17.5, -15), new THREE.Vector3(18, 16, -22)]), 64, 0.7, 20), orange);
  housing.add(cable);
  const plug2 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 32), black); plug2.position.set(-6.5, 8.5, -11); plug2.rotation.z = 0.6; housing.add(plug2);
  scene.add(housing); A.housing = housing;

  // lights: rim + key for the rough cast surfaces; lime point for the inner-race glint
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-10, 14, 12); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7aa2ff, 1.4); rim.position.set(14, 4, -10); scene.add(rim);
  A.limePt = new THREE.PointLight(0x9cff40, 0, 4.5, 2.0); scene.add(A.limePt);
  scene.add(new THREE.HemisphereLight(0x3060ff, 0x020410, 0.35));

  A.scene = scene; A.cam = cam; Object.assign(A, makeComposer(scene, cam));
}

// ─────────────── Scene B: HV battery pack (layout after the supplied photo) ───────────────
const B = {};
{
  const scene = new THREE.Scene();
  scene.background = bgTexture('#091f78', '#051244', '#020615', 'rgba(30,70,230,0.25)');
  scene.environment = studioEnv(0.25, 2.0);
  scene.environmentIntensity = 0.32;
  const cam = new THREE.PerspectiveCamera(32, LW / LH, 0.1, 200);
  const R = rng(7);
  const trayM = new THREE.MeshStandardMaterial({ color: 0x2b313b, metalness: 0.8, roughness: 0.45 });
  const modM = new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.35, roughness: 0.5 });
  const lidM = new THREE.MeshStandardMaterial({ color: 0x6f7986, metalness: 1.0, roughness: 0.42 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xc5ccd6, metalness: 1.0, roughness: 0.26 });
  const labelM = new THREE.MeshStandardMaterial({ color: 0xb9c0ca, metalness: 0, roughness: 0.85 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xff6410, metalness: 0, roughness: 0.42 });
  const copper = new THREE.MeshStandardMaterial({ color: 0xd88a4a, metalness: 1, roughness: 0.3 });
  const blackM = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, metalness: 0.2, roughness: 0.6 });
  const g = new THREE.Group();
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  // tray + side rails with bolts
  box(7.0, 0.35, 17.4, trayM, 0, 0.0, 0);
  for (const sx of [-3.45, 3.45]) {
    box(0.22, 0.6, 17.4, trayM, sx, 0.3, 0);
    for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 6), alu); b.position.set(sx, 0.64, -8 + i * 1.45); g.add(b); }
  }
  // modules: 2 columns × 5 rows
  const rows = [-6.4, -3.2, 0.0, 3.2, 6.4];
  const topY = 1.35;
  B.rows = rows;
  for (const z of rows) for (const x of [-1.6, 1.6]) {
    box(2.9, 1.15, 2.85, modM, x, 0.75, z);
    box(2.6, 0.06, 2.55, lidM, x, topY, z);
    box(0.6, 0.02, 0.36, labelM, x - 0.6, topY + 0.04, z - 0.5);
    for (const gx of [-0.45, 0.45]) box(0.05, 0.03, 2.3, modM, x + gx, topY + 0.04, z);
    for (const tx of [-1.05, 1.05]) {  // terminals
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 16), copper); t.position.set(x + tx, topY + 0.12, z + 1.05); g.add(t);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.3), orange); cap.position.set(x + tx, topY + 0.14, z - 1.05); g.add(cap);
    }
    // bus bar strip across module
    box(2.2, 0.05, 0.16, copper, x, topY + 0.06, z + 1.05);
  }
  // central BMS / junction box (silver) at the front, like the reference
  box(3.1, 1.1, 2.4, alu, 0, 1.9, 6.4);
  box(2.7, 0.04, 2.0, lidM, 0, 2.47, 6.4);
  for (let i = 0; i < 6; i++) box(0.18, 0.3, 0.5, blackM, -1.2 + i * 0.48, 2.25, 7.75);
  // orange HV cables snaking between rows
  const tube = (pts, r = 0.1) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 80, r, 14), orange); g.add(m); };
  tube([[-1.6 + 1.05, 1.55, 6.4 - 1.05], [-0.2, 1.9, 4.6], [0.0, 1.6, 2.0], [-0.1, 1.55, -1.1], [-1.6 + 1.05, 1.55, -3.2 - 1.05]]);
  tube([[1.6 - 1.05, 1.55, 6.4 - 1.05], [0.25, 1.85, 4.9], [0.35, 1.6, 1.0], [0.3, 1.55, -4.6], [1.6 - 1.05, 1.55, -6.4 - 1.05]]);
  tube([[0, 2.0, 5.2], [-1.0, 2.2, 4.6], [-2.5, 1.7, 3.9], [-3.3, 1.0, 3.2]], 0.1);
  tube([[0.8, 2.0, 7.6], [1.8, 2.1, 8.4], [3.0, 1.3, 8.6]], 0.1);
  for (const z of rows) { const cn = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.42), orange); cn.position.set(0, 1.5, z + 1.3); g.add(cn); }
  // small harness wires (black)
  for (let i = 0; i < 8; i++) {
    const z0 = -7 + R() * 13, x0 = (R() < 0.5 ? -1 : 1) * (2.9 + R() * 0.3);
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x0, 1.4, z0), new THREE.Vector3(x0 * 0.85, 1.6, z0 + 0.8), new THREE.Vector3(x0 * 0.6, 1.45, z0 + 1.6)]), 24, 0.04, 8), blackM); g.add(m);
  }
  scene.add(g); B.pack = g;
  // inspection light: a narrow area light + a thin lime blade that travels along Z
  B.blade = new THREE.RectAreaLight(0xeaf1ff, 0, 9.5, 0.55); B.blade.rotation.x = -Math.PI / 2; scene.add(B.blade);
  B.line = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.025, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9dff4a).multiplyScalar(2.2) }));
  scene.add(B.line);
  B.lineGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.32), new THREE.MeshBasicMaterial({ color: 0x7cff2a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
  B.lineGlow.rotation.x = -Math.PI / 2; scene.add(B.lineGlow);
  const rim = new THREE.DirectionalLight(0x6f95ff, 0.9); rim.position.set(-8, 6, -12); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0.25); fill.position.set(8, 10, 10); scene.add(fill);
  scene.add(new THREE.HemisphereLight(0x2850ff, 0x01030a, 0.25));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x030a24, metalness: 0.6, roughness: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.18; scene.add(floor);
  B.scene = scene; B.cam = cam; Object.assign(B, makeComposer(scene, cam));
}

// ───────────────────────────── timeline helpers ─────────────────────────────
// bearing inner-race angle: fast spin → tick at T_TICK → decays to a slow idle
const T_TICK = 1.2;
function raceAngle(t) {
  if (t < T_TICK) return 9 * t;
  const u = t - T_TICK; return 9 * T_TICK + 0.35 * u + 3.2 * 0.9 * (1 - Math.exp(-u / 0.9));
}

function setLook(cam, p, tgt, fov) { cam.position.set(p[0], p[1], p[2]); cam.lookAt(tgt[0], tgt[1], tgt[2]); if (fov && cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }

function renderA(t) {
  const th = raceAngle(t);
  A.inner.rotation.z = th; A.cage.rotation.z = th * 0.42;
  A.cage.children.forEach((o, i) => { if (o.geometry.type === 'SphereGeometry') o.rotation.set(th * 1.7, th * 0.9, 0); });
  // bearing travels forward along its own axis (Z) out of the bore, housing static
  const bz = lerp(0, 3.0, eInOut(seg(t, 7.0, 11.2)));
  A.bearing.position.z = bz;
  // camera: extreme macro → pull back reveal → frontal match-cut framing
  const shake = t > T_TICK && t < T_TICK + 0.25 ? Math.exp(-(t - T_TICK) / 0.06) * 0.018 : 0;
  const K = [
    [0.0, 4.25, 0.55, 3.85, 2.30, 0.05, 0.0, 30],
    [6.0, 4.95, 1.05, 5.40, 2.05, 0.15, 0.0, 31],
    [8.6, 6.8, 3.6, 12.0, 0.8, 0.6, 0.6, 32],
    [11.4, 17.0, 11.0, 33.0, 0.4, -0.6, -3.0, 36],
    [13.3, 15.5, 9.0, 37.0, 0.3, -0.8, -3.4, 36],
    [15.0, 0.0, 0.0, 137.5, 0.0, 0.0, -5.0, 36],
  ];
  const ease = (k) => eInOut(k);
  const v = track(K, t, ease);
  setLook(A.cam, [v[0] + shake, v[1] - shake * 0.6, v[2] + bz * (t < 6 ? 1 : 0)], [v[3] + shake * 0.5, v[4], v[5] + bz * (t < 6 ? 1 : 0)], v[6]);
  // lime glint as the race slows
  A.limePt.position.set(1.15, -0.9 + 0.5 * Math.sin(th * 0.5), 1.7 + bz);
  A.limePt.intensity = 9 * sstep(seg(t, 1.25, 2.2)) * (1 - 0.8 * seg(t, 7.5, 9.5));
  // depth of field: macro on bearing → housing during pull-back → rack focus to the bearing
  const pB = new THREE.Vector3(2.3, 0, 0.42 + bz), pH = new THREE.Vector3(0, 6.5, -2.2), camP = A.cam.position;
  const dB = camP.distanceTo(pB), dH = camP.distanceTo(pH);
  let focus, ap, mb;
  if (t < 6.6) { focus = dB; ap = 0.006; mb = 0.01; }
  else if (t < 9.6) { const k = sstep(seg(t, 6.6, 7.8)); focus = lerp(dB, dH, k); ap = lerp(0.006, 0.0024, k); mb = 0.011; }
  else if (t < 13.4) { const k = sstep(seg(t, 9.6, 10.5)); focus = lerp(dH, dB, k); ap = 0.0024; mb = 0.011; }
  else { const k = sstep(seg(t, 13.4, 14.4)); focus = lerp(dB, camP.distanceTo(new THREE.Vector3(0, 0, -5)), k); ap = lerp(0.0024, 0.0003, k); mb = 0.01; }
  const u = A.bokeh.uniforms; u.focus.value = focus; u.aperture.value = ap; u.maxblur.value = mb;
  A.comp.render();
  return glCanvas;
}

function renderB(t) {
  // t is global time; scene covers 23 → 34.8
  const sweep = seg(t, 23.6, 31.6);
  const z = lerp(8.6, -8.6, eInOut(sweep));
  const on = sstep(seg(t, 23.3, 23.9)) * (1 - sstep(seg(t, 32.2, 33.0)));
  B.blade.position.set(0, 3.6, z); B.blade.intensity = 10 * on;
  B.line.position.set(0, 1.62, z); B.line.visible = on > 0.02; B.line.scale.x = 0.2 + 0.8 * on;
  B.lineGlow.position.set(0, 1.45, z); B.lineGlow.material.opacity = 0.09 * on;
  const K = [
    [23.0, 9.6, 6.4, 18.5, -0.2, 0.4, 2.4, 36],
    [33.0, 8.6, 5.6, 7.5, 0.0, 0.4, -5.2, 36],
  ];
  const v = track(K, t, (k) => k * 0.2 + eInOut(k) * 0.8);
  setLook(B.cam, [v[0], v[1], v[2]], [v[3], v[4], v[5]], v[6]);
  const fz = B.cam.position.distanceTo(new THREE.Vector3(0, 1.4, clamp(z, -6, 6)));
  const u = B.bokeh.uniforms; u.focus.value = fz; u.aperture.value = 0.0022; u.maxblur.value = 0.009;
  B.comp.render();
  return glCanvas;
}

// ───────────────────────────── 2D drawing ─────────────────────────────
function S() { ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); }
function bg(ctx2, t, glowY = 0.55) {
  const g = ctx2.createLinearGradient(0, 0, 0, LH);
  g.addColorStop(0, '#0c2a9c'); g.addColorStop(0.5, '#071a63'); g.addColorStop(1, C.ink);
  ctx2.fillStyle = g; ctx2.fillRect(0, 0, LW, LH);
  const r = ctx2.createRadialGradient(LW / 2, LH * glowY, 0, LW / 2, LH * glowY, 900);
  r.addColorStop(0, 'rgba(36,86,255,0.55)'); r.addColorStop(1, 'rgba(36,86,255,0)');
  ctx2.fillStyle = r; ctx2.fillRect(0, 0, LW, LH);
}

// photo plate: source point (ax,ay) lands on screen (cx,cy) at scale s; feathered into the blue world
function photo(img, { ax, ay, cx, cy, s, alpha = 1, fadeTop = [0, 0], fadeBot = [LH, LH], fadeSides = 0, grade = 0.22, bright = 1, edgeNavy = 0 }) {
  lctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1;
  lctx.clearRect(0, 0, LW, LH);
  lctx.imageSmoothingQuality = 'high';
  const x = cx - ax * s, y = cy - ay * s, w = img.width * s, h = img.height * s;
  lctx.filter = bright !== 1 ? `brightness(${bright}) contrast(1.06) saturate(0.95)` : 'contrast(1.06) saturate(0.95)';
  lctx.drawImage(img, x, y, w, h);
  lctx.filter = 'none';
  // cool grade inside the plate
  lctx.save(); lctx.beginPath(); lctx.rect(x, y, w, h); lctx.clip();
  lctx.globalCompositeOperation = 'soft-light'; lctx.globalAlpha = grade; lctx.fillStyle = '#1d4dff'; lctx.fillRect(x, y, w, h);
  lctx.globalCompositeOperation = 'multiply'; lctx.globalAlpha = grade * 0.5; lctx.fillStyle = '#5a76d8'; lctx.fillRect(x, y, w, h);
  if (edgeNavy) {   // pull the plate's own edges toward the surrounding navy before the alpha feather
    lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = edgeNavy;
    const ecx = x + w / 2, ecy = y + h / 2;
    lctx.translate(ecx, ecy); lctx.scale(1, h / w);
    const rg = lctx.createRadialGradient(0, 0, w * 0.28, 0, 0, w * 0.62);
    rg.addColorStop(0, 'rgba(7,24,92,0)'); rg.addColorStop(1, 'rgba(7,24,92,1)');
    lctx.fillStyle = rg; lctx.fillRect(-w, -w, 2 * w, 2 * w);
    lctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  }
  lctx.restore();
  // feather (screen space)
  lctx.globalCompositeOperation = 'destination-in'; lctx.globalAlpha = 1;
  const g = lctx.createLinearGradient(0, 0, 0, LH);
  const st = (p, a) => g.addColorStop(clamp(p / LH), `rgba(0,0,0,${a})`);
  st(Math.max(0, y), 0); st(Math.max(y + 1, fadeTop[0]), 0); st(Math.max(y + 2, fadeTop[1]), 1); st(Math.min(y + h - 2, fadeBot[0]), 1); st(Math.min(y + h - 1, fadeBot[1]), 0); st(Math.min(LH, y + h), 0);
  lctx.fillStyle = g; lctx.fillRect(0, 0, LW, LH);
  if (fadeSides) {
    const gs = lctx.createLinearGradient(x, 0, x + w, 0);
    const f = clamp(fadeSides / w, 0, 0.49);
    gs.addColorStop(0, 'rgba(0,0,0,0)'); gs.addColorStop(f, 'rgba(0,0,0,1)'); gs.addColorStop(1 - f, 'rgba(0,0,0,1)'); gs.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = gs; lctx.fillRect(0, 0, LW, LH);
  }
  lctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.drawImage(layer, 0, 0); ctx.restore();
}

const FONTS = { head: (s) => `${s}px Lalezar`, sub: (s) => `700 ${s}px Alexandria`, subB: (s) => `800 ${s}px Alexandria`, latin: (s) => `900 ${s}px Montserrat`, latinM: (s) => `800 ${s}px Montserrat` };

// Animated text line. spans: [[text, color], ...] in logical (reading) order.
// Whole words/lines animate together; reveal wipes in reading direction, so Arabic letters stay joined.
function line(t, spans, o) {
  const { font = 'head', size = 120, y, x = LW / 2, tin, tout = 1e9, dur = 0.55, rtl = true, maxW = SAFE.x1 - SAFE.x0, shadow = true, glow = null } = o;
  if (t < tin || t > tout + 0.4) return;
  if (typeof spans === 'string') spans = [[spans, C.white]];
  let sz = size;
  ctx.font = FONTS[font](sz); ctx.direction = rtl ? 'rtl' : 'ltr';
  let full = ctx.measureText(spans.map((s) => s[0]).join('')).width;
  if (full > maxW) { sz = size * maxW / full; ctx.font = FONTS[font](sz); full = ctx.measureText(spans.map((s) => s[0]).join('')).width; }
  const p = seg(t, tin, tin + dur), e = eOut4(p);
  const q = seg(t, tout, tout + 0.35);
  const a = e * (1 - q);
  if (a <= 0.001) return;
  const dy = (1 - eOut(p)) * 34 - eIn(q) * 20;
  ctx.save();
  ctx.globalAlpha = a;
  // reading-direction wipe
  const L = x - full / 2 - 40, R = x + full / 2 + 40, wv = (R - L) * eOutExpo(p);
  ctx.beginPath();
  if (rtl) ctx.rect(R - wv, y - sz * 1.6, wv, sz * 2.6); else ctx.rect(L, y - sz * 1.6, wv, sz * 2.6);
  ctx.clip();
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  if (shadow) { ctx.shadowColor = 'rgba(1,4,20,0.62)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 6; }
  // lay out spans in reading order
  let cursor = rtl ? x + full / 2 : x - full / 2;
  for (const [txt, col] of spans) {
    const wsp = ctx.measureText(txt).width;
    const drawX = rtl ? cursor - wsp : cursor;
    ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = rtl ? 'right' : 'left';
    ctx.fillStyle = col;
    if (glow && col === C.lime) { ctx.save(); ctx.shadowColor = 'rgba(134,234,47,0.55)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 0; ctx.fillText(txt, rtl ? cursor : cursor, y + dy); ctx.restore(); }
    ctx.fillText(txt, rtl ? cursor : cursor, y + dy);
    cursor = rtl ? cursor - wsp : cursor + wsp;
    void drawX;
  }
  ctx.restore();
}

// legibility scrim
function scrim(y0, y1, a = 0.6, col = '2,8,34') {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.35, `rgba(${col},${a})`); g.addColorStop(0.65, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, y0, LW, y1 - y0);
}
function vignette(a = 0.55) {
  const r = ctx.createRadialGradient(LW / 2, LH * 0.48, LW * 0.35, LW / 2, LH * 0.5, LH * 0.72);
  r.addColorStop(0, 'rgba(1,4,18,0)'); r.addColorStop(1, `rgba(1,4,18,${a})`);
  ctx.fillStyle = r; ctx.fillRect(0, 0, LW, LH);
}
let grains = [];
function makeGrain() {
  const R = rng(99);
  for (let k = 0; k < 6; k++) {
    const c = new OffscreenCanvas(270, 480); const g = c.getContext('2d'); const id = g.createImageData(270, 480);
    for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() - 0.5) * 150; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    g.putImageData(id, 0, 0); grains.push(c);
  }
}
function grain(t, a = 0.06) {
  const f = Math.floor(t * FPS) % grains.length;
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(grains[f], 0, 0, LW, LH); ctx.restore();
}
function flash(t, t0, d = 0.28, col = '255,255,255', a = 0.5) {
  const k = seg(t, t0 - d * 0.35, t0 + d);
  if (k <= 0 || k >= 1) return;
  const v = (k < 0.26 ? k / 0.26 : 1 - (k - 0.26) / 0.74) * a;
  ctx.fillStyle = `rgba(${col},${v})`; ctx.fillRect(0, 0, LW, LH);
}
// horizontal light streak across frame (transition accent)
function streak(t, t0, d = 0.5, yy = LH / 2) {
  const k = seg(t, t0, t0 + d); if (k <= 0 || k >= 1) return;
  const x = lerp(-600, LW + 600, eInOut(k));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - 500, 0, x + 500, 0);
  g.addColorStop(0, 'rgba(134,234,47,0)'); g.addColorStop(0.5, 'rgba(160,255,80,0.55)'); g.addColorStop(1, 'rgba(134,234,47,0)');
  ctx.fillStyle = g; ctx.fillRect(0, yy - 3, LW, 6);
  ctx.globalAlpha = 0.25; ctx.fillRect(0, yy - 40, LW, 80); ctx.restore();
}

// ───────────────────────────── assets ─────────────────────────────
let IMG = {};
const LOGO_RING = { cx: 913, cy: 908, r: 836, w: 70 };   // measured on assets/logo_ev.png (outer ring centre-line)

// ───────────────────────────── scenes ─────────────────────────────
function scene1and2(t) {
  const gl = renderA(t);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gl, 0, 0); ctx.restore(); S();
  vignette(0.5);
  if (t < 6.2) {
    scrim(200, 760, 0.55 * sstep(seg(t, 1.0, 1.4)) * (1 - seg(t, 5.6, 6.1)));
    line(t, [['صوت بالجير؟', C.white]], { size: 168, y: 470, tin: T_TICK, dur: 0.38, tout: 5.6 });
    line(t, [['قبل ما تبدّله، ', C.steel], ['افحصه', C.lime]], { font: 'sub', size: 60, y: 600, tin: 2.15, tout: 5.6, glow: true });
  } else {
    const a = sstep(seg(t, 9.3, 9.8)) * (1 - seg(t, 13.6, 14.2));
    scrim(180, 760, 0.5 * a);
    line(t, [['ممكن تكون', C.white]], { size: 132, y: 400, tin: 9.55, tout: 13.6 });
    line(t, [['بليّة ', C.lime], ['الجير', C.white]], { size: 158, y: 560, tin: 9.85, tout: 13.6, glow: true });
    line(t, [['كيا نيرو وهيونداي أيونيك هايبرد', C.steel]], { font: 'sub', size: 50, y: 670, tin: 11.0, tout: 13.6 });
  }
}

// workshop photo: circle centre (895,920) r≈108 in assets/src/workshop_gearbox.png
function scene3(t) {
  bg(ctx, t);
  const img = IMG.gear;
  // match-cut: circle lands where the 3D flange circle ended (screen centre, r≈300) then pulls back,
  // then a restrained push toward the gearbox (still photo → camera move only)
  const k1 = eOut4(seg(t, 15.0, 17.0));
  const k2 = eInOut(seg(t, 17.0, 23.0));
  const s = lerp(lerp(2.4, 0.98, k1), 1.16, k2);
  const ax = lerp(lerp(895, 640, k1), 800, k2), ay = lerp(lerp(920, 700, k1), 760, k2);
  const cx = lerp(lerp(540, 540, k1), 560, k2), cy = lerp(lerp(960, 900, k1), 880, k2);
  photo(img, { ax, ay, cx, cy, s, fadeTop: [cy - ay * s, cy - ay * s + 160], fadeBot: [cy + (img.height - ay) * s - 340, cy + (img.height - ay) * s - 10], fadeSides: 40, grade: 0.18 });
  vignette(0.45);
  scrim(1140, 1620, 0.72);
  line(t, [['بنفحص الجير', C.white]], { size: 140, y: 1330, tin: 16.0, tout: 22.4 });
  line(t, [['وبنحدّد ', C.steel], ['مصدر الصوت', C.lime]], { font: 'subB', size: 66, y: 1450, tin: 19.2, tout: 22.4, glow: true });
}

function scene4(t) {
  const gl = renderB(t);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gl, 0, 0); ctx.restore(); S();
  vignette(0.5);
  if (t < 33) {
    scrim(200, 700, 0.45 * sstep(seg(t, 23.3, 23.8)) * (1 - seg(t, 32.2, 32.8)));
    line(t, [['فحص البطارية', C.white]], { size: 150, y: 440, tin: 23.6, tout: 32.3 });
    line(t, [['وتشخيص أعطالها', C.lime]], { font: 'subB', size: 70, y: 565, tin: 25.4, tout: 32.3, glow: true });
  }
}

// car + battery photo: battery centre ≈ (925,500), image centre (590,390)
function scene5(t, alpha = 1) {
  const img = IMG.car;
  const k = eInOut(seg(t, 33.0, 37.2));
  const s = lerp(1.9, 0.94, k);
  const ax = lerp(925, 600, k), ay = lerp(505, 430, k);
  const cx = lerp(540, 540, k), cy = lerp(1060, 1180, k);
  const drift = seg(t, 37.4, 42) * 14;
  const top = cy - ay * s, bot = cy + (img.height - ay) * s;
  photo(img, { ax: ax + drift * 0.6, ay, cx, cy, s: s * (1 + drift * 0.0016), alpha: alpha * sstep(seg(t, 32.95, 33.1)), fadeTop: [top, top + 230], fadeBot: [bot - 260, bot], fadeSides: 190, grade: 0.12, bright: 1.0, edgeNavy: 0.85 });
}
function scene5text(t) {
  scrim(200, 780, 0.25);
  line(t, [['ناوي تشتري', C.white]], { size: 140, y: 380, tin: 35.3, tout: 41.6 });
  line(t, [['هايبرد أو كهربا؟', C.white]], { size: 140, y: 530, tin: 35.55, tout: 41.6 });
  line(t, [['افحص بطاريتها ', C.white], ['قبل الشراء', C.lime]], { font: 'subB', size: 66, y: 660, tin: 37.6, tout: 41.6, glow: true });
}

// workshop signage: sign occupies top of assets/src/workshop_sign.png
function scene6(t) {
  bg(ctx, t, 0.75);
  const img = IMG.sign;
  const k = eOut4(seg(t, 42.0, 44.8));   // eases to a full stop so the name can be read
  const s = lerp(1.28, 1.0, k);
  const ax = lerp(620, 590, k), ay = 0;
  const cx = 540, cy = lerp(200, 245, k);
  photo(img, { ax, ay, cx, cy, s, fadeTop: [cy, cy + 30], fadeBot: [cy + 640, cy + 960], fadeSides: 30, grade: 0.14, alpha: sstep(seg(t, 41.95, 42.15)) });
  vignette(0.35);
  line(t, [['EV ', C.lime], ['Car Center', C.white]], { font: 'latin', size: 104, y: 1215, tin: 43.0, tout: 48.5, rtl: false, glow: true });
  line(t, [['صيانة سيارات الهايبرد والكهرباء', C.white]], { font: 'subB', size: 62, y: 1335, tin: 43.7, tout: 48.5 });
  line(t, [['بإدارة المهندس وسيم الجعبري', C.steel]], { font: 'sub', size: 50, y: 1430, tin: 44.6, tout: 48.5 });
}

// end card
const END = { logoCx: 540, logoCy: 640, logoW: 520 };
function scene7(t) {
  // deep blue field
  const g = ctx.createLinearGradient(0, 0, 0, LH);
  g.addColorStop(0, '#0d2fae'); g.addColorStop(0.55, '#081d74'); g.addColorStop(1, '#030a2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, LW, LH);
  const r = ctx.createRadialGradient(END.logoCx, END.logoCy, 0, END.logoCx, END.logoCy, 760);
  r.addColorStop(0, 'rgba(48,104,255,0.55)'); r.addColorStop(1, 'rgba(48,104,255,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, LW, LH);
  // logo geometry on screen
  const sc = END.logoW / IMG.logo.width;
  const lx = END.logoCx - IMG.logo.width * sc / 2, ly = END.logoCy - IMG.logo.height * sc / 2;
  const rcx = lx + LOGO_RING.cx * sc, rcy = ly + LOGO_RING.cy * sc, rr = LOGO_RING.r * sc, rw = LOGO_RING.w * sc;
  // moving lime arc resolving into the ring
  const ka = seg(t, 49.0, 50.55);
  const arcA = sstep(seg(t, 49.0, 49.25)) * (1 - sstep(seg(t, 50.35, 50.75)));
  if (arcA > 0) {
    const head = lerp(-Math.PI * 0.9, Math.PI * 1.32, eInOut(ka));
    const len = lerp(0.25, 1.55, eInOut(ka)) * Math.PI;
    const rad = lerp(rr * 1.55, rr, eOut(ka));
    ctx.save(); ctx.globalAlpha = arcA; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(134,234,47,0.9)'; ctx.shadowBlur = 40;
    ctx.strokeStyle = C.lime; ctx.lineWidth = lerp(rw * 0.5, rw, ka);
    ctx.beginPath(); ctx.arc(rcx, rcy, rad, head - len, head); ctx.stroke();
    ctx.fillStyle = '#eaffd6'; ctx.beginPath(); ctx.arc(rcx + Math.cos(head) * rad, rcy + Math.sin(head) * rad, rw * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const la = sstep(seg(t, 50.3, 50.85));
  if (la > 0) {
    const s2 = lerp(0.965, 1, eOut(seg(t, 50.3, 51.0)));
    ctx.save(); ctx.globalAlpha = la;
    ctx.translate(END.logoCx, END.logoCy); ctx.scale(s2, s2); ctx.translate(-END.logoCx, -END.logoCy);
    ctx.shadowColor = 'rgba(134,234,47,0.35)'; ctx.shadowBlur = 50;
    ctx.drawImage(IMG.logo, lx, ly, IMG.logo.width * sc, IMG.logo.height * sc);
    ctx.restore();
  }
  // copy + phone (separate LTR layer), complete by 51.0 and then held still
  line(t, [['اتصل واحجز موعد فحص', C.white]], { size: 104, y: 1100, tin: 50.15, dur: 0.5 });
  phone(t);
}
function phone(t) {
  const tin = 50.35, p = seg(t, tin, tin + 0.6); if (p <= 0) return;
  const e = eOut4(p);
  const y = 1300, sz = 150;
  ctx.save();
  ctx.font = FONTS.latin(sz); ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let w = ctx.measureText('0594196538').width; let fs = sz;
  if (w > 860) { fs = sz * 860 / w; ctx.font = FONTS.latin(fs); w = 860; }
  // pill
  const pw = w + 110, ph = fs * 1.42, px = LW / 2 - pw / 2, py = y - ph / 2;
  ctx.globalAlpha = e;
  ctx.fillStyle = 'rgba(2,8,40,0.55)'; ctx.strokeStyle = C.lime; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(px, py + (1 - e) * 20, pw, ph, ph / 2); ctx.fill(); ctx.stroke();
  // LTR wipe
  ctx.beginPath(); ctx.rect(px, py - 20, pw * eOutExpo(p), ph + 60); ctx.clip();
  ctx.shadowColor = 'rgba(0,0,20,0.6)'; ctx.shadowBlur = 20;
  ctx.fillStyle = C.white; ctx.fillText('0594196538', LW / 2, y + fs * 0.04 + (1 - e) * 20);
  ctx.restore();
  // small label under number
  line(t, [['EV Car Center', C.steel]], { font: 'latinM', size: 40, y: 1440, tin: 50.6, rtl: false, shadow: false });
}

// ───────────────────────────── frame ─────────────────────────────
function render(t) {
  t = clamp(t, 0, DURATION - 1e-6);
  S();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  if (t < 15) scene1and2(t);
  else if (t < 23) scene3(t);
  else if (t < 33) scene4(t);
  else if (t < 42) {
    bg(ctx, t); scene5(t);
    vignette(0.4);
    scene5text(t);
  }
  else if (t < 49) scene6(t);
  else scene7(t);
  S();
  // transition accents
  streak(t, 22.75, 0.5, 980); streak(t, 41.75, 0.5, 900); streak(t, 48.6, 0.45, 640);
  flash(t, 15.0, 0.22, '200,220,255', 0.35); flash(t, 23.0, 0.22, '170,255,110', 0.18); flash(t, 42.0, 0.24, '200,220,255', 0.3);
  // fade from/to deep blue at 48.7–49.0
  if (t > 48.55 && t < 49.0) { ctx.fillStyle = `rgba(8,26,110,${sstep(seg(t, 48.55, 49.0))})`; ctx.fillRect(0, 0, LW, LH); }
  // end card is held perfectly still from 51.0: no grain there either
  grain(t, t >= 49 ? 0 : 0.055);
}
// ───────────────────────────── boot ─────────────────────────────
async function boot() {
  const fonts = ['168px Lalezar', '700 60px Alexandria', '800 60px Alexandria', '900 100px Montserrat', '800 40px Montserrat'];
  await Promise.all(fonts.map((f) => document.fonts.load(f, 'صوت بالجير؟ EV 0594196538')));
  await document.fonts.ready;
  const [gear, car, sign, logo] = await Promise.all(['assets/src/workshop_gearbox.png', 'assets/src/car_battery.png', 'assets/src/workshop_sign.png', 'assets/logo_ev.png'].map(loadImg));
  IMG = { gear, car, sign, logo };
  makeGrain();
  // warm up both 3D pipelines (shader compile) so the first rendered frame is clean
  renderA(0); renderB(23.5);
  render(0);
  window.AD = { render, DURATION, FPS, W, H, ready: true };
  document.dispatchEvent(new Event('ad-ready'));
}
boot().catch((e) => { console.error(e); window.AD_ERROR = String(e && e.stack || e); });

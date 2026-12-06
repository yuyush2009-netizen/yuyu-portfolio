// Offline renderer: headless Chromium draws every frame with window.AD.render(t),
// parallel workers write lossless chunks, then ffmpeg builds the master + social MP4.
//
//   node tools/render.mjs                 → 1080×1920 (default)
//   node tools/render.mjs --scale 2       → 2160×3840 master
//   node tools/render.mjs --workers 3 --from 0 --to 1680
//
// Needs: Node 18+, Playwright with Chromium, ffmpeg. Run tools/sfx.py first (audio/ev_sfx_stereo48k.wav).
import { chromium } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
import { serve } from './stills.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SCALE = +arg('scale', 1), WORKERS = +arg('workers', 3), FPS = 30, DUR = 56;
const TOTAL = DUR * FPS;
const FROM = +arg('from', 0), TO = +arg('to', TOTAL);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'out'); const TMP = path.join(OUT, `.chunks_x${SCALE}`);
fs.mkdirSync(TMP, { recursive: true });
const W = 1080 * SCALE, H = 1920 * SCALE;

const srv = await serve(); const port = srv.address().port;
const chunks = [];
const per = Math.ceil((TO - FROM) / WORKERS);
const t0 = Date.now();
let done = 0;

async function worker(k, a, b) {
  const file = path.join(TMP, `chunk_${String(a).padStart(5, '0')}.mkv`);
  chunks.push(file);
  if (fs.existsSync(file + '.ok')) { done += b - a; return; }          // resumable
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-c:v', 'ffv1', '-level', '3', '-pix_fmt', 'yuv444p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('pageerror', (e) => console.error(`[w${k}]`, e.message));
  await pg.goto(`http://localhost:${port}/index.html?render=1&scale=${SCALE}`);
  await pg.waitForFunction(() => window.AD?.ready || window.AD_ERROR, null, { timeout: 300000 });
  const err = await pg.evaluate(() => window.AD_ERROR); if (err) throw new Error(err);
  for (let f = a; f < b; f++) {
    const b64 = await pg.evaluate((t) => { window.AD.render(t); return document.getElementById('stage').toDataURL('image/png').slice(22); }, f / FPS);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    done++;
    if (done % 30 === 0) { const el = (Date.now() - t0) / 1000; console.log(`${done}/${TO - FROM} frames  ${el.toFixed(0)}s  eta ${(el / done * (TO - FROM - done)).toFixed(0)}s`); }
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  fs.writeFileSync(file + '.ok', '');
  await br.close();
}
const jobs = [];
for (let k = 0; k < WORKERS; k++) { const a = FROM + k * per, b = Math.min(TO, a + per); if (a < b) jobs.push(worker(k, a, b)); }
await Promise.all(jobs);
srv.close();
chunks.sort();
if (FROM !== 0 || TO !== TOTAL) { console.log('partial render done'); process.exit(0); }

// concat → masters
const list = path.join(TMP, 'list.txt');
fs.writeFileSync(list, chunks.map((c) => `file '${c}'`).join('\n'));
const audio = path.join(ROOT, 'audio', 'ev_sfx_stereo48k.wav');
const tag = SCALE === 1 ? '1080x1920' : `${W}x${H}`;
const run = (args) => { console.log('ffmpeg', args.join(' ')); const r = spawnSync('ffmpeg', args, { stdio: 'inherit' }); if (r.status) process.exit(r.status); };
const color = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
// 1) master: visually lossless H.264 High 4:2:0 (CRF 13) + 48 kHz PCM in .mov
run(['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', audio,
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '13', '-profile:v', 'high', '-pix_fmt', 'yuv420p', ...color,
  '-r', '30', '-c:a', 'pcm_s24le', '-ar', '48000', '-t', '56', path.join(OUT, `EVCarCenter_Reel56_master_${tag}_30p.mov`)]);
// 2) social delivery: 1080×1920 H.264 High 4.1, AAC 48 kHz, faststart
const vf = SCALE === 1 ? [] : ['-vf', 'scale=1080:1920:flags=lanczos'];
run(['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', audio, ...vf,
  '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '14M', '-bufsize', '28M', '-profile:v', 'high', '-level', '4.1',
  '-pix_fmt', 'yuv420p', ...color, '-r', '30', '-g', '60', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-t', '56',
  path.join(OUT, 'EVCarCenter_Reel56_1080x1920.mp4')]);
console.log('done in', ((Date.now() - t0) / 60000).toFixed(1), 'min');

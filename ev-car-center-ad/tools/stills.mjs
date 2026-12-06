// node tools/stills.mjs <outdir> t1 t2 ...   — render individual frames to PNG (for checking)
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.json': 'application/json' };
export function serve() { return new Promise((res) => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, () => res(s)); }); }
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [, , out, ...ts] = process.argv; fs.mkdirSync(out, { recursive: true });
  const srv = await serve(); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 300)); });
  p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await p.goto(`http://localhost:${port}/index.html?render=1`);
  await p.waitForFunction(() => window.AD?.ready || window.AD_ERROR, null, { timeout: 120000 });
  const err = await p.evaluate(() => window.AD_ERROR); if (err) { console.log(err); process.exit(1); }
  for (const t of ts) {
    const t0 = Date.now();
    const data = await p.evaluate((t) => { window.AD.render(+t); return document.getElementById('stage').toDataURL('image/png'); }, t);
    fs.writeFileSync(path.join(out, `f_${String(t).padStart(5, '0')}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log(t, Date.now() - t0, 'ms');
  }
  await b.close(); srv.close();
}

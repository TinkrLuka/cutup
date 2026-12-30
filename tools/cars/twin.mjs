// Your car on the real road in both games: node tools/cars/twin.mjs <folder> <piece>:<metre> ...
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { root } from './browser.mjs';
const [out, ...spots] = process.argv.slice(2), b64 = (f) => readFileSync(f).toString('base64'); mkdirSync(out, { recursive: true });
const { chromium } = await import(root + 'node_modules/playwright-core/index.mjs'), { createServer } = await import(root + 'node_modules/vite/dist/node/index.js');
const server = await createServer({ root, configFile: false, server: { port: 5498, host: '127.0.0.1', hmr: false }, cacheDir: (process.env.TMPDIR ?? '/tmp') + '/cutup-cars-twin', logLevel: 'error' }); await server.listen();
const chrome = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const letters = Object.fromEntries([['banner', 'banner'], ['seat', 'seat'], ['spoke', 'spoke'], ['veil', 'bumper'], ['badge', 'badge'], ['nos', 'nos']].map(([k, f]) => [k, 'data:image/png;base64,' + b64(`${root}../game/carlook/pictures/mine-${f}.png`)]));
for (const spot of spots) {
  const [piece, at] = spot.split(':'), name = `${out}/road${piece}-${at}`;
  const g = spawnSync('python3', [root + '../tools/unseen.py', '--size', '1280x720', '--', `--piece=${piece}`, `--at=${at}`, '--no-traffic', `--shot=${name}-native.png`], { encoding: 'utf8' }); for (const l of (g.stdout + g.stderr).split('\n')) if (/ERROR/.test(l)) console.log(l);
  if (!existsSync(`${name}-native.json`)) continue; const q = JSON.parse(readFileSync(`${name}-native.json`)), p = await chrome.newPage({ viewport: { width: q.size[0], height: q.size[1] } }); p.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300))); p.setDefaultTimeout(90000);
  await p.goto('http://127.0.0.1:5498/export-cars.html?twin'); await p.waitForFunction(() => window.ready); await p.evaluate(([q, l]) => window.twin(q, l), [q, letters]); await p.screenshot({ path: `${name}-browser.png` });
  const r = await p.evaluate(async ([a, b]) => { const load = async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); return i; }, A = await load(a), B = await load(b), W = A.width, H = A.height, read = (i) => { const k = new OffscreenCanvas(W, H), g = k.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, W, H); }, p = read(A), q = read(B); let s = 0; for (let i = 0; i < p.data.length; i += 4) for (let k = 0; k < 3; k++) { const d = Math.abs(p.data[i + k] - q.data[i + k]); s += d; p.data[i + k] = Math.min(255, d * 5); } const k = new OffscreenCanvas(W, H); k.getContext('2d').putImageData(p, 0, 0); const c = document.createElement('canvas'); c.width = W * 1.5; c.height = H / 2; const g = c.getContext('2d'); [A, B, k].forEach((x, i) => g.drawImage(x, i * W / 2, 0, W / 2, H / 2)); return [c.toDataURL('image/jpeg', 0.85).split(',')[1], s / (W * H * 3)]; }, [b64(`${name}-browser.png`), b64(`${name}-native.png`)]);
  writeFileSync(`${name}.jpg`, Buffer.from(r[0], 'base64')); console.log(name.split('/').pop(), `whole picture: middle difference ${r[1].toFixed(2)} of 255`); await p.close();
}
await chrome.close(); await server.close(); process.exit(0);

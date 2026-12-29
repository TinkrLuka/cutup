// Does skipping unchanged objects (src/render/still.ts) save time, and does it ever skip something it should not?
// OUT=folder TOWN=x node tools/still-town.mjs x,y,heading [seconds of driving]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 5600 + Math.floor(Math.random() * 90), server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 }), log = []; page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 300)); }); page.on('pageerror', (e) => log.push(String(e).slice(0, 300)));
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${process.env.TOWN ?? 'shibuya'}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.waitForTimeout(1000);
const [x, y, h] = process.argv[2].split(',').map(Number), secs = Number(process.argv[3] ?? 10);
console.log(process.env.TOWN, await page.evaluate(async ([x, y, h, secs]) => {
  const c = window.cutup, { renderer, scene, camera, tokyo, quality } = c, still = quality.still, dev = renderer.backend.device.queue, q = c.road.lane(y - 6000, x, h * Math.PI / 180), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  quality.auto = false; c.car.place(c.road, q.s, q.d, 0, q.yaw); c.traffic.setEnabled(true, c.car); c.rig.snap(); await wait(2500);
  // 1: the same picture again and again, with and without
  const loop = renderer.getAnimationLoop(); renderer.setAnimationLoop(null); const t = { true: [], false: [] };
  for (let k = 0; k < 60; k++) for (const on of [true, false]) { still.on = on; const a = performance.now(); tokyo.render(renderer, scene, camera, c.notInPaint); t[on].push(performance.now() - a); await dev.onSubmittedWorkDone(); }
  const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1].toFixed(2), low = (a) => a[a.length >> 3].toFixed(2); still.on = true;
  const text = `script per picture: ${mid(t.false)} -> ${mid(t.true)} ms (quiet moments ${low(t.false)} -> ${low(t.true)})`;
  // 2: drive on with the checker
  still.check = new Map(); still.skipped = 0; renderer.setAnimationLoop(loop); c.car.place(c.road, q.s, q.d, 14, q.yaw); await wait(secs * 1000);
  return `${text}\n  skipped ${still.skipped} looks; wrongly: ${still.check.size ? [...still.check].map(([k, n]) => `${k} x${n}`).join('; ') : 'none'}`;
}, [x, y, h, secs])); if (log.length) console.log('messages:', [...new Set(log)].slice(0, 6).join('\n'));
await browser.close(); await server.close?.(); process.exit(0);

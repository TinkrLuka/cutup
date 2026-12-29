// Two builds against each other in the same minute, taking turns, so that a busy computer troubles both alike.
// node tools/versus.mjs old-folder new-folder town x,y,heading
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const [a, b, town, v] = process.argv.slice(2), port = 5500 + Math.floor(Math.random() * 90), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] }), pages = [];
for (const [i, outDir] of [a, b].entries()) {
  await preview({ build: { outDir }, preview: { port: port + i, strictPort: true, open: false }, logLevel: 'error' });
  const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 }); await page.goto(`http://127.0.0.1:${port + i}/?test&map=tokyo&town=${town}`);
  await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.waitForTimeout(700);
  await page.evaluate(async ([x, y, h]) => { const c = window.cutup, q = c.road.lane(y - 6000, x, h * Math.PI / 180); c.quality.auto = false; c.renderer.setPixelRatio(1.75); c.car.place(c.road, q.s, q.d, 0, q.yaw); c.traffic.setEnabled(true, c.car); c.rig.snap(); await new Promise((r) => setTimeout(r, 2500)); c.renderer.setAnimationLoop(null); }, v.split(',').map(Number)); pages.push(page);
}
const burst = (page) => page.evaluate(async () => { const { renderer, scene, camera, tokyo, notInPaint } = window.cutup, dev = renderer.backend.device.queue, cpu = [], all = []; await dev.onSubmittedWorkDone();
  for (let i = 0; i < 40; i++) { const t = performance.now(); tokyo.render(renderer, scene, camera, notInPaint); cpu.push(performance.now() - t); await dev.onSubmittedWorkDone(); all.push(performance.now() - t); } return { cpu, all }; });
const sum = [{ cpu: [], all: [] }, { cpu: [], all: [] }]; for (let k = 0; k < 8; k++) for (const i of k % 2 ? [1, 0] : [0, 1]) { await pages[i].bringToFront(); const r = await burst(pages[i]); sum[i].cpu.push(...r.cpu); sum[i].all.push(...r.all); }
const at = (l, q) => l.sort((p, r) => p - r)[Math.floor(l.length * q)].toFixed(1), say = (s) => `script ${at(s.cpu, 0.5)} (slowest tenth ${at(s.cpu, 0.9)}), until drawn ${at(s.all, 0.5)} (${at(s.all, 0.9)})`;
console.log(`${town}\n  old ${say(sum[0])}\n  new ${say(sum[1])}`); await browser.close(); process.exit(0);

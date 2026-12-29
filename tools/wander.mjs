// Pictures from the driver's seat at spots spread over towns: node tools/wander.mjs seed count town ...   OUT=dist folder
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const [seed = '1', count = '4', ...towns] = process.argv.slice(2), port = 5700 + Math.floor(Math.random() * 90); mkdirSync('shots', { recursive: true });
const server = await preview({ build: { outDir: process.env.OUT ?? 'dist' }, preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
for (const town of towns) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.25 }), log = [];
  page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(m.text().slice(0, 300)); }); page.on('pageerror', (e) => log.push(String(e.stack ?? e).slice(0, 500)));
  await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${town}`); await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {});
  await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
  for (let n = 0; n < Number(count); n++) {
    const at = await page.evaluate(([k, first]) => {
      const c = window.cutup, L = c.road.town.net.lanes.filter((l) => !l.turn && l.long > 40), l = L[Math.floor(((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1 * L.length)], i = Math.max(1, Math.floor(l.at.length * 0.35)), h = Math.atan2(l.x[i] - l.x[i - 1], l.y[i] - l.y[i - 1]);
      const q = c.road.lane(l.y[i] - 6000, l.x[i], h + c.road.town.psi); c.car.place(c.road, q.s, q.d, 8, q.yaw); if (first) c.traffic.setEnabled(true, c.car); c.rig.snap(); return `${l.x[i].toFixed(0)},${l.y[i].toFixed(0)},${(h * 57.3).toFixed(0)}`;
    }, [Number(seed) * 97 + n * 7.7, n === 0]);
    await page.waitForTimeout(900); await page.screenshot({ path: `shots/w-${town}-${n}.jpg`, type: 'jpeg', quality: 88 }); console.log(town, n, at);
  }
  if (log.length) console.log([...new Set(log)].slice(0, 4).join('\n')); await page.close();
}
await browser.close(); await server.close(); process.exit(0);

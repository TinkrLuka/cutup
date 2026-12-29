// Gets into the police car the way a player does, and looks at it from all sides. node tools/swap.mjs [part] ; OUT=dist folder
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
mkdirSync('shots', { recursive: true });
const port = 4199, server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 }), log = [];
page.on('pageerror', (e) => log.push(String(e.stack ?? e))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 400)); });
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&scale=2&part=${encodeURIComponent(process.argv[2] ?? 'office canyon')}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 25000 }).catch(async () => { console.log("not ready:", await page.evaluate(() => document.getElementById("load-text")?.textContent), log.slice(0, 5)); process.exit(1); });
const swap = async () => { const t = Date.now(), was = await page.evaluate(() => window.cutup.driving); await page.keyboard.press('KeyC'); await page.waitForFunction((was) => window.cutup.driving !== was && !window.cutup.changing, was, { timeout: 15000 }).catch(async () => { console.log('no swap from', was, await page.evaluate(() => [window.cutup.driving, window.cutup.changing, window.cutup.garage.open, document.getElementById('load-text')?.textContent]), log); process.exit(1); }); return Date.now() - t; };
await page.evaluate(() => { const c = window.cutup; c.traffic.setEnabled(false, c.car); c.car.place(c.road, 200, 0, 0); c.rig.snap(); });
console.log('police car after', await swap(), 'ms, back', await swap(), 'ms, again', await swap(), 'ms');
await page.addStyleTag({ content: '#hud, #help, #perf, #keys, .hud { display: none !important }' });
await page.keyboard.press('KeyF');
for (const [name, at, to, fov] of [['front', [-5.5, 1.5, 6.5], [0, 0.6, 0], 36], ['side', [4.2, 1.2, 3.4], [0, 0.6, 0], 40], ['back', null], ['near', [-2.6, 1.1, -5.5], [0, 0.7, -1], 38]]) {
  await page.evaluate(([at, to, fov]) => { const c = window.cutup, p = c.car.pose; c.eye = at ? { at: [p.s + at[2], p.d + at[0], at[1]], to: [p.s + to[2], p.d + to[0], to[1]], fov } : null; }, [at, to, fov]);
  await page.waitForTimeout(500);
  await page.waitForFunction(() => window.cutup.ride.beacon.lamps[0].level > 0.5, null, { polling: 'raf', timeout: 4000 }).catch(() => {});
  await page.screenshot({ path: `shots/swap-${name}.png` });
}
console.log(log.length ? log.slice(0, 6).join('\n') : 'console clean');
await browser.close(); await server.close(); process.exit(0);

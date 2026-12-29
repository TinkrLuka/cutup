// Pictures of a town in a hidden Chrome: node tools/town.mjs out x,y,heading[,mph[,seconds]][@x,y,h,x,y,h,angle] ...   OUT=dist folder, TOWN=name
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const [out = 'town', ...rest] = process.argv.slice(2), port = 5800 + Math.floor(Math.random() * 90); mkdirSync('shots', { recursive: true });
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 1.5 }), log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 600)}`); }); page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 700)}`));
const t0 = Date.now(); await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${process.env.TOWN ?? 'shibuya'}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {}); console.log('ready in', Date.now() - t0, 'ms');
await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
let n = 0; for (const a of rest) {
  const [car, eye] = a.split('@'), [x, y, h, mph = 0, wait = 1.2] = car.split(',').map(Number), e = eye?.split(',').map(Number);
  await page.evaluate(([x, y, h, mph, e]) => { const c = window.cutup; c.eye = e ? { at: [e[1] - 6000, e[0], e[2]], to: [e[4] - 6000, e[3], e[5]], fov: e[6] ?? 45 } : null; const q = c.road.lane(y - 6000, x, h * Math.PI / 180 + c.road.town.psi); c.car.place(c.road, q.s, q.d, mph / 2.237, q.yaw); c.traffic.setEnabled(true, c.car); c.rig.snap(); }, [x, y, h, mph, e]);
  await page.waitForTimeout(wait * 1000); await page.screenshot({ path: `shots/${out}-${n++}.jpg`, type: 'jpeg', quality: 90 });
  console.log(a, await page.evaluate(() => { const c = window.cutup, i = c.renderer.info.render; return `cars ${c.traffic.live.reduce((a, b) => a + b, 0)}, draws ${i.drawCalls}, triangles ${i.triangles}`; }));
}
console.log(log.slice(0, 12).join('\n')); await browser.close(); await server.close(); process.exit(0);

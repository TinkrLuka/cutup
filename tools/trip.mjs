// Leaves a town through a gate and takes a picture every so many metres until the next town: node tools/trip.mjs town gate [metres [most [seed]]]   OUT=dist folder, ALONE=1 without traffic, CHECK=1 looks for things that changed but were not drawn anew
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const [town = 'shibuya', gate = '0', every = '420', most = '16', seed = '3'] = process.argv.slice(2), port = 5800 + Math.floor(Math.random() * 90); mkdirSync('shots', { recursive: true });
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 1.5 }), log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 600)}`); }); page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 700)}`));
const t0 = Date.now(); await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${town}&seed=${seed}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {}); console.log('ready in', Date.now() - t0, 'ms');
if (process.env.CHECK) await page.evaluate(() => { window.cutup.quality.still.check = new Map(); }); // see src/render/still.ts
await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
await page.evaluate((g) => { const c = window.cutup, t = c.road.town, q = t.gates[g], x = q.x - Math.sin(q.out) * 14, y = q.y - Math.cos(q.out) * 14, r = c.road.lane(y - 6000, x, q.out + t.psi); c.car.place(c.road, r.s, r.d, 20, r.yaw); c.traffic.setEnabled(true, c.car); c.rig.snap(); }, Number(gate));
await page.waitForFunction(() => !window.cutup.road.inTown, null, { timeout: 20000 });
for (let n = 0; n < Number(most); n++) {
  for (let gone = 0, d = n ? Number(every) : 60; gone < d; gone += 105) { await page.evaluate((d) => { const c = window.cutup, { road, car } = c, s = car.pose.s + d; if (road.inTown) return; c.sim.crash.release(0); car.repair(); c.traffic.setEnabled(false, car); car.place(road, s, 1.8, 24); c.rig.snap(); }, Math.min(105, d - gone)); await page.waitForTimeout(260); }
  if (!process.env.ALONE) await page.evaluate(() => { window.cutup.traffic.setEnabled(true, window.cutup.car); });
  await page.waitForTimeout(900); await page.evaluate(() => { const c = window.cutup, { road, car } = c, s = car.pose.s; if (road.inTown) return; c.sim.crash.release(0); car.repair(); car.place(road, s, 1.8, 12); c.rig.snap(); }); await page.waitForTimeout(1000); const what = await page.evaluate(() => { const c = window.cutup, s = c.car.pose.s, i = c.renderer.info.render; return { town: c.road.inTown, part: c.road.chain.findLast((p) => p.s0 <= s)?.part.plan.name, s: Math.round(s), draws: i.drawCalls, triangles: i.triangles }; });
  await page.screenshot({ path: `shots/t-${town}-${gate}-${n}.jpg`, type: 'jpeg', quality: 90 }); console.log(n, JSON.stringify(what)); if (what.town) break;
}
if (process.env.CHECK) console.log('wrongly skipped:', await page.evaluate(() => [...window.cutup.quality.still.check].map(([k, n]) => `${k} x${n}`).join('; ') || 'nothing'));
console.log(log.slice(0, 12).join('\n')); await browser.close(); await server.close(); process.exit(0);

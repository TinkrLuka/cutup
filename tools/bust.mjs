// A front wheel jammed, a rear wheel torn off: what it looks like while driving. node tools/bust.mjs ; OUT=dist folder
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 4198, server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 }), log = [];
page.on('pageerror', (e) => log.push(String(e.stack ?? e))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 400)); });
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&scale=2&part=${encodeURIComponent('office canyon')}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 40000 });
for (const [name, wheel, stress] of [['jam', 0, 18], ['gone', 2, 30], ['two', 1, 30]]) {
  await page.evaluate(([wheel, stress]) => { const c = window.cutup, d = c.model.damage; if (wheel !== 1) c.act('KeyR'); c.traffic.setEnabled(false, c.car); c.car.place(c.road, 200, 0, 20); c.rig.snap(); const w = d.wheels[wheel]; for (let k = 0; k < 12 && c.model.damage.wheelBust(wheel) < stress / 20 - 0.05; k++) { if (stress < 20) { w.stress = stress; d.hit(w.centre.x, w.centre.y, w.centre.z, 1, 0, 0, 0.3, 0.3); } else d.hit(w.centre.x, w.centre.y, w.centre.z, wheel & 1 ? -1 : 1, 0, 0, 9, 0.6); while (d.busy) d.update(50); } }, [wheel, stress]);
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1300);
  await page.screenshot({ path: `shots/bust-${name}.png` });
  console.log(name, await page.evaluate(() => { const c = window.cutup; return JSON.stringify({ bust: [...c.car.bust].map((v) => +v.toFixed(2)), mph: Math.round(c.car.speed * 2.237), turns: [...c.car.wheelW].map(Math.round), wrecked: c.car.dead, side: +c.car.pose.d.toFixed(2) }); }));
  await page.keyboard.up('KeyW');
}
await page.evaluate(() => window.cutup.act('KeyR')); await page.waitForTimeout(300);
console.log('repaired', await page.evaluate(() => [...window.cutup.car.bust].join()), log.length ? log.slice(0, 5).join('\n') : 'console clean');
await browser.close(); await server.close(); process.exit(0);

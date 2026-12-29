// Checks the slider panel, a flip and skids in a hidden Chrome window. node tools/panel.mjs   (build first)
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 5400 + Math.floor(Math.random() * 90);
const server = await preview({ preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 1 });
const log = [];
page.on('console', (m) => { if (m.type() !== 'log' && m.type() !== 'info') log.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => log.push(String(e).slice(0, 400)));
const shot = (n) => page.screenshot({ path: `shots/${n}.png` });
await page.goto(`http://127.0.0.1:${port}/?test&tune`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 });
await page.waitForTimeout(500);
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
await shot('p1-panel');
await page.fill('#panel [type=search]', '');
await page.click('#panel [type=search]');
await page.keyboard.type('flip');
await page.waitForTimeout(200);
const seen = await page.evaluate(() => [...document.querySelectorAll('#panel .slider')].filter((e) => e.offsetParent).length);
await page.evaluate(() => { const i = document.getElementById('s-flipAt'); i.value = '9'; i.dispatchEvent(new Event('input')); });
await page.waitForTimeout(400);
await shot('p2-search');
console.log('typing "flip" shows', seen, 'sliders; traffic still on:', await page.evaluate(() => window.cutup.traffic.enabled), '; saved:', await page.evaluate(() => localStorage.getItem('cutup.tune.v1')));
await page.reload();
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 });
console.log('after reload:', await page.evaluate(() => JSON.stringify(window.cutup.settings.changes())));
await page.evaluate(() => { window.cutup.settings.reset('all'); });
await page.waitForTimeout(300);
/** Put one car ahead and hit it. */
const stage = (mph, offset, angle, npc, sec) => page.evaluate(([mph, offset, angle, npc]) => {
  const { sim, car, traffic: t, crash, model, rig, road } = window.cutup;
  sim.reset(0); model.damage.repair();
  for (let i = 0; i < t.live.length; i++) { t.live[i] = 0; crash.release(i + 1); }
  t.density = 0.031;
  const v = mph / 2.237, s = car.pose.s;
  car.place(road, s, offset, v);
  car.pose.yaw += angle; car.vx = Math.sin(car.pose.yaw) * v; car.vz = -Math.cos(car.pose.yaw) * v; car.refresh(); rig.snap();
  if (npc) { t.live[0] = 1; t.kind[0] = 0; t.s[0] = t.ps[0] = s + 25; t.d[0] = t.pd[0] = 0; t.lane[0] = t.goal[0] = 2; t.speed[0] = t.cruise[0] = 24; t.halfLen[0] = 2.3; t.halfWid[0] = 0.92; t.height[0] = 1.5; t.hurt[0] = t.wreck[0] = 0; t.yaw[0] = 0; t.timer0(); }
}, [mph, offset, angle, npc]);
await stage(165, 1.1, 0, true);
for (let i = 0; i < 5; i++) { await page.waitForTimeout(420); await shot(`f1-${i}`); }
console.log('car hit:', await page.evaluate(() => { const c = window.cutup.crash; return `you rolled ${c.rolled[0].toFixed(1)}, other ${c.rolled[1].toFixed(1)}`; }));
await stage(140, 9, 0.45, false);
for (let i = 0; i < 5; i++) { await page.waitForTimeout(420); await shot(`f2-${i}`); }
console.log('wall:', await page.evaluate(() => { const c = window.cutup.crash; return `you rolled ${c.rolled[0].toFixed(1)}`; }));
await page.evaluate(() => { const { sim, traffic: t, car } = window.cutup; sim.reset(0); t.density = 0.9; });
await page.keyboard.press('KeyQ');
await page.evaluate(() => { const { car, road, rig } = window.cutup; car.place(road, car.pose.s, 0, 32); rig.snap(); });
await page.keyboard.down('KeyW'); await page.keyboard.down('KeyD'); await page.waitForTimeout(150); await page.keyboard.down('Space'); await page.waitForTimeout(350); await page.keyboard.up('Space');
await page.waitForTimeout(500); await shot('d1-drift');
console.log(log.length ? log.join('\n') : 'console clean');
await browser.close(); await server.close(); process.exit(0);

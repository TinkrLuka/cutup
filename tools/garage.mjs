// Pictures and checks of the money, the garage and the paint in a hidden Chrome. node tools/garage.mjs [shop|paint|drive] [tokyo]   (build first)
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const mode = process.argv[2] ?? 'shop', map = process.argv[3] === 'tokyo' ? 'tokyo' : 'highway';
mkdirSync('shots', { recursive: true });
const port = 5600 + Math.floor(Math.random() * 90);
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 1 });
const log = [];
page.on('console', (m) => { if (m.type() !== 'log' && m.type() !== 'info') log.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => log.push(String(e).slice(0, 400)));
const shot = (n) => page.screenshot({ path: `shots/g-${map}-${n}.png` });
const key = async (...ks) => { for (const k of ks) { await page.keyboard.press(k); await page.waitForTimeout(60); } };
const go = async () => { await page.goto(`http://127.0.0.1:${port}/?test&map=${map}`); await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.waitForTimeout(500); };
const bank = () => page.evaluate(() => { const b = window.cutup.bank; return { money: Math.round(b.money), owned: [...b.owned], fitted: b.fitted, wearing: b.wearing, hp: window.cutup.car.tune.power, kg: window.cutup.car.tune.mass }; });
const tab = async (name) => { await page.click(`#menu nav button:has(b:text-is("${name}"))`); await page.waitForTimeout(1500); };
await go();
if (mode === 'shop') {
  await page.evaluate(() => { localStorage.setItem('cutup.settings.v2', '{"grip/tune.mass":2700,"density":0.5}'); });
  await go();
  console.log('old sliders:', await page.evaluate(() => JSON.stringify([window.cutup.car.tune.mass, window.cutup.settings.density, localStorage.getItem('cutup.settings.v2'), localStorage.getItem('cutup.settings.backup')])));
  await key('KeyP'); await shot('1-pause');
  console.log('slider panel on P:', await page.evaluate(() => !document.getElementById('panel').hidden));
  await key('Escape');
  await page.evaluate(() => { window.cutup.bank.earn(2150); });
  await key('KeyG'); await page.waitForTimeout(1800); await shot('2-garage');
  await key('ArrowRight', 'ArrowDown'); await page.waitForTimeout(300); await shot('3-part');
  await key('ArrowUp', 'Enter'); await page.waitForTimeout(300); await shot('4-bought');
  console.log('bought by keys:', JSON.stringify(await bank()));
  await tab('Brakes'); await shot('5-brakes');
  await tab('Body kits'); await shot('6-kits');
  await key('Escape'); await page.waitForTimeout(700); await shot('7-road');
  await go(); console.log('after reload:', JSON.stringify(await bank()));
}
if (mode === 'paint') {
  await page.evaluate(() => { window.cutup.bank.earn(90000); });
  await key('KeyG'); await page.waitForTimeout(1200); await tab('Paint');
  for (const [i, n] of [[0, 'orange'], [3, 'white'], [6, 'blue'], [5, 'black']]) { await page.click(`#menu [data-item="${i}"]`); await page.waitForTimeout(1300); await shot(`paint-${n}`); }
  await page.click('#menu [data-item="6"]'); await page.click('#menu [data-act]');
  await tab('Finish'); await page.click('#menu [data-item="2"]'); await page.waitForTimeout(1200); await shot('finish-matte');
  await tab('Wheel colour'); await page.click('#menu [data-item="5"]'); await page.click('#menu [data-act]'); await page.waitForTimeout(1200); await shot('wheels-gold');
  await tab('Window tint'); await page.click('#menu [data-item="3"]'); await page.click('#menu [data-act]'); await page.waitForTimeout(1200); await shot('tint');
  await tab('Brake colour'); await page.click('#menu [data-item="1"]'); await page.click('#menu [data-act]'); await page.waitForTimeout(1200); await shot('calipers');
  await key('Escape'); await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await shot('blue-driving'); await page.keyboard.up('KeyW');
}
if (mode === 'drive') {
  // near miss, drift, crash and repair, seen on screen; then what a frame costs with and without the money code
  await page.evaluate(() => { const c = window.cutup, { car, traffic: t, road } = c; c.sim.reset(0); const s = car.pose.s; t.setEnabled(true, car); for (let i = 0; i < t.live.length; i++) if (t.live[i]) { t.live[i] = 0; c.crash.release(i + 1); } t.density = 0.001;
    car.place(road, s, 2, 45); c.rig.snap(); [25, 60, 95].forEach((x, i) => { t.live[i] = 1; t.kind[i] = 0; t.s[i] = t.ps[i] = s + x; t.d[i] = t.pd[i] = 4.4; t.speed[i] = t.cruise[i] = 22; t.halfLen[i] = 2.3; t.halfWid[i] = 0.92; t.height[i] = 1.5; t.lane[i] = t.goal[i] = 3; }); });
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1300); await shot('pay-1'); await page.waitForTimeout(1300); await shot('pay-2');
  await page.keyboard.down('Shift'); await page.keyboard.down('KeyD'); await page.waitForTimeout(900); await shot('drift'); await page.keyboard.up('KeyD'); await page.keyboard.up('Shift'); await page.waitForTimeout(1200); await shot('drift-paid');
  await page.keyboard.up('KeyW');
  console.log('earned:', JSON.stringify(await bank()));
  await page.evaluate(() => { const c = window.cutup; c.bank.earn(500); c.car.hurt = 0.8; }); await key('KeyR'); await page.waitForTimeout(250); await shot('repair');
  const cost = await page.evaluate(async () => {
    const c = window.cutup, e = c.earner, f = e.step.bind(e); let ms = 0, n = 0; c.sim.reset(40); c.traffic.density = 0.9; c.traffic.setEnabled(false, c.car); c.traffic.setEnabled(true, c.car);
    e.step = (...a) => { const t = performance.now(); f(...a); ms += performance.now() - t; n++; };
    c.probe.n = 0; c.probe.on = true; await new Promise((r) => setTimeout(r, 12000)); c.probe.on = false;
    const q = (a, p) => +[...a.slice(0, c.probe.n)].sort((x, y) => x - y)[Math.floor((c.probe.n - 1) * p)].toFixed(1);
    return { moneyMsPerFrame: +(ms / c.probe.n).toFixed(4), steps: n, frames: c.probe.n, frameMs: [q(c.probe.dt, 0.5), q(c.probe.dt, 0.99), q(c.probe.dt, 1)], scriptMs: [q(c.probe.cpu, 0.5), q(c.probe.cpu, 0.99)] };
  });
  console.log(JSON.stringify(cost));
}
console.log(log.length ? [...new Set(log)].join('\n') : 'console clean');
await browser.close(); await server.close(); process.exit(0);

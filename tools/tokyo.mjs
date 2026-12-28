// Pictures and speed of the Tokyo map in a hidden Chrome. Needs `npx vite build` first.
// node tools/tokyo.mjs shot 1390 1450,2,60 ...   car at metre, across, mph, seconds @ free camera at s,d,h, to s,d,h, angle    node tools/tokyo.mjs drive   whole route, frame times
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const [mode = 'shot', ...rest] = process.argv.slice(2);
mkdirSync('shots', { recursive: true });
const port = 5700 + Math.floor(Math.random() * 90);
const server = await preview({ preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: mode === 'shot' ? 1.5 : 2 });
const log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 500)}`); });
page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 700)}`));
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo${mode === 'shot' ? '&scale=1.5' : ''}`);
const t0 = Date.now();
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {});
console.log('ready in', Date.now() - t0, 'ms');
await page.waitForTimeout(700);
if (mode === 'shot') {
  await page.addStyleTag({ content: '#hud, #help, #perf, #keys, .hud { display: none !important } body > *:not(canvas) { display: none !important }' });
  for (const a of rest) {
    const [car, eye] = a.split('@'), [s, d = 0, mph = 0, free = 0] = car.split(',').map(Number), e = eye?.split(',').map(Number);
    await page.evaluate((e) => { window.cutup.eye = e ? { at: e.slice(0, 3), to: e.slice(3, 6), fov: e[6] ?? 40 } : null; }, e ?? null);
    await page.evaluate(([s, d, mph]) => { const c = window.cutup; c.traffic.setEnabled(false, c.car); c.car.place(c.road, s, d, mph / 2.237); c.traffic.setEnabled(true, c.car); c.rig.snap(); }, [s, d, mph]);
    await page.waitForTimeout(free ? free * 1000 : 260);
    await page.screenshot({ path: `shots/t-${s}${e ? '-eye' : ''}.png` });
  }
} else if (mode === 'cost') {
  const out = await page.evaluate(async (s) => {
    const c = window.cutup, { renderer, scene, camera, tokyo, model, trafficMesh } = c, q = renderer.backend.device.queue;
    c.car.place(c.road, s, 0, 0); c.rig.snap(); c.quality.auto = false; c.quality.scale = 2; renderer.setPixelRatio(2);
    await new Promise((r) => setTimeout(r, 900)); renderer.setAnimationLoop(null);
    const time = async (f) => { for (let i = 0; i < 4; i++) f(); await q.onSubmittedWorkDone(); let best = 1e9; for (let k = 0; k < 4; k++) { const t = performance.now(); for (let i = 0; i < 12; i++) f(); await q.onSubmittedWorkDone(); best = Math.min(best, (performance.now() - t) / 12); } return best.toFixed(2); };
    const all = () => tokyo.render(renderer, scene, camera, c.notInPaint), res = [];
    res.push(`everything ${await time(all)} ms at ${renderer.domElement.width}x${renderer.domElement.height}`);
    const mir = tokyo.mirror.draw; tokyo.mirror.draw = () => {}; res.push(`without mirror ${await time(all)}`); tokyo.mirror.draw = mir;
    const n = tokyo.cubeFaces; tokyo.cubeFaces = 0; res.push(`without paint reflections ${await time(all)}`); tokyo.cubeFaces = n;
    const sh = tokyo.shutter.value; res.push(`sharpness 1.5: ${await (async () => { renderer.setPixelRatio(1.5); const t = await time(all); renderer.setPixelRatio(2); return t; })()}`); void sh;
    tokyo.mirrorScale = 0.4; res.push(`smaller mirror ${await time(all)}`); tokyo.mirrorScale = 0.7;
    for (const [name, o] of [['road', tokyo.wetRoad], ['city', tokyo.city.group], ['RX-7', model.root], ['traffic', trafficMesh.group], ['halos', tokyo.halos]]) { o.visible = false; if (name === 'RX-7') { const v = Object.getOwnPropertyDescriptor(o, 'visible'); Object.defineProperty(o, 'visible', { get: () => false, set() {}, configurable: true }); res.push(`without ${name} ${await time(all)}`); Object.defineProperty(o, 'visible', v); } else if (name === 'road') { const m = o.scale.x; o.geometry.drawRange.count = 0; res.push(`without ${name} ${await time(all)}`); o.geometry.drawRange.count = Infinity; } else res.push(`without ${name} ${await time(all)}`); o.visible = true; }
    return res;
  }, Number(rest[0]) || 1390);
  console.log(out.join('\n'));
} else {
  // follow the middle of the road with real steering, as fast as each bend allows
  const top = Number(rest[0]) || 110;
  await page.evaluate((top) => {
    const c = window.cutup, p = { x: 0, z: 0, psi: 0, k: 0 }; c.probe.on = true; window.where = [];
    c.car.place(c.road, 12, 0, 10);
    window.pilot = () => {
      const me = c.car.pose, v = c.car.speed;
      let want = top / 2.237;
      for (let a = 0; a < 90; a += 6) { const k = Math.abs(c.road.at(me.s + a, p).k); if (k > 0.002) want = Math.min(want, Math.sqrt(6 / k + 2 * 6 * a)); }
      c.road.at(me.s + 6 + v * 0.35, p);
      const err = Math.atan2(p.x - me.x, -(p.z - me.z)) - me.yaw, e = Math.atan2(Math.sin(err), Math.cos(err));
      const q = c.input.controls; window.drive = { steer: Math.max(-1, Math.min(1, e * 3.2)), throttle: v < want ? 1 : 0, brake: v > want + 2 ? 0.7 : 0 };
      Object.assign(q, window.drive);
      if (c.probe.n) window.where[c.probe.n - 1] = me.s;
    };
    const poll = c.input.poll.bind(c.input); c.input.poll = () => { poll(); window.pilot(); };
  }, top);
  const until = Date.now() + 150000; let s = 0, was = 0;
  while (Date.now() < until) { await page.waitForTimeout(1000); s = await page.evaluate(() => window.cutup.car.pose.s); if (s < was - 500) break; was = Math.max(was, s); }
  const r = await page.evaluate(() => {
    const { probe: p, road, quality } = window.cutup, n = p.n, dt = [...p.dt.slice(5, n)], w = window.where.slice(5, n), out = {};
    const sum = (a) => { const b = [...a].sort((x, y) => x - y); return { frames: b.length, mean: +(b.reduce((x, y) => x + y, 0) / b.length).toFixed(2), p99: +b[Math.floor(b.length * 0.99)].toFixed(1), worst: +b[b.length - 1].toFixed(1), late: b.filter((x) => x > 20).length }; };
    out.all = sum(dt); for (const k in road.parts) { const [a, b] = road.parts[k], some = dt.filter((_, i) => w[i] >= a && w[i] < b); if (some.length) out[k] = sum(some); }
    out.cpu = sum(p.cpu.slice(5, n)); out.gpu = sum(p.gpu.slice(5, p.g)); out.sharpness = quality.scale; out.changes = quality.changes;
    out.slowest = dt.map((d, i) => [Math.round(w[i]), +d.toFixed(0)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x.join('m ')).join(', ');
    return out;
  });
  console.log('reached metre', Math.round(was)); for (const k in r) console.log(k, JSON.stringify(r[k]));
}
console.log(log.length ? [...new Set(log)].slice(0, 6).join('\n') : 'console clean');
await browser.close(); await server.close?.(); process.exit(0);

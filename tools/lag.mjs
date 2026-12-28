// Where the time of a frame goes, and the worst single frames. node tools/lag.mjs cost|cpu|spikes|slow [phone]
//   cost    draws the same picture many times with one thing left out each time
//   cpu     processor time per part of the game (phone: slowed 4 times)
//   spikes  first crash, first broken glass, reset, new traffic, each timed on its own; input delay
import { chromium } from 'playwright-core';
import { build, preview } from 'vite';
const mode = process.argv[2] ?? 'cost', phone = process.argv.includes('phone'), port = 5700 + Math.floor(Math.random() * 90);
const outDir = process.env.DIST ?? (mode === 'cpu' ? 'node_modules/.lag' : 'dist');
if (mode === 'cpu') await build({ logLevel: 'error', build: { outDir, minify: false, emptyOutDir: true } });
const server = await preview({ build: { outDir }, preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 });
const page = await ctx.newPage(), log = [], cdp = await ctx.newCDPSession(page);
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.text().slice(0, 200)); });
page.on('pageerror', (e) => log.push(String(e).slice(0, 200)));
if (phone && mode !== 'cost') await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const gl = phone && mode !== 'cost';
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${port}/?test${phone ? '&phone' : ''}${gl ? '&webgl' : ''}${mode === 'cost' ? `&scale=${phone ? 1.25 : 1.5}` : ''}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 });
console.log(phone ? 'phone' : 'desktop', 'loaded in', Date.now() - t0, 'ms', await page.evaluate(() => window.cutup.backend));
await page.waitForTimeout(1500);
const place = (mph) => page.evaluate((mph) => { const c = window.cutup; c.car.place(c.road, 900, 0, mph / 2.237); c.rig.snap(); }, mph);
if (mode === 'cost') {
  console.log(await page.evaluate(async () => {
    const { renderer, scene, camera, model, trafficMesh, traffic, crash, effects } = window.cutup, out = [];
    await new Promise((r) => setTimeout(r, 1500));
    renderer.setAnimationLoop(null);
    const queue = renderer.backend.device.queue;
    const time = async () => { const best = []; for (let k = 0; k < 5; k++) { await queue.onSubmittedWorkDone(); const t = performance.now(); for (let i = 0; i < 24; i++) renderer.render(scene, camera); await queue.onSubmittedWorkDone(); best.push((performance.now() - t) / 24); } return Math.min(...best); };
    const sun = scene.children.find((o) => o.isDirectionalLight), road = scene.children.filter((o) => o !== model.root && o !== trafficMesh.group && !o.isLight && o !== effects.group && o !== model.glass?.group);
    renderer.render(scene, camera);
    const all = await time(); const info = renderer.info.render;
    out.push(`whole picture ${all.toFixed(2)} ms, ${info.drawCalls} draws, ${Math.round(info.triangles / 1000)}k triangles`);
    const without = async (name, off, on) => { off(); renderer.render(scene, camera); const d = info.drawCalls, tr = info.triangles; out.push(`without ${name}: ${(await time()).toFixed(2)} ms, ${d} draws, ${Math.round(tr / 1000)}k`); on(); };
    await without('redrawing shadows', () => { sun.shadow.autoUpdate = false; }, () => { sun.shadow.autoUpdate = true; });
    await without('the RX-7', () => { model.root.visible = false; }, () => { model.root.visible = true; });
    const inside = []; model.root.traverse((o) => { if (o.name === 'interior' || o.name === 'steering') inside.push(o); });
    await without('its interior', () => inside.forEach((o) => { o.visible = false; }), () => inside.forEach((o) => { o.visible = true; }));
    const paint = []; model.root.traverse((o) => { if (o.isMesh && /^(orange|black|hoodblack|gloss|frit|smoke)$/.test(o.material.name)) paint.push(o); });
    await without('its paint', () => paint.forEach((o) => { o.visible = false; }), () => paint.forEach((o) => { o.visible = true; }));
    const wheels = model.wheels; await without('its wheels', () => wheels.forEach((o) => { o.visible = false; }), () => wheels.forEach((o) => { o.visible = true; }));
    await without('traffic', () => { trafficMesh.group.visible = false; }, () => { trafficMesh.group.visible = true; });
    await without('road', () => road.forEach((o) => { o.visible = false; }), () => road.forEach((o) => { o.visible = true; }));
    model.damage.hit(0, 0.6, -2.3, 0, 0, 1, 16, 1); while (model.damage.busy) model.damage.update(50); model.glass.update(0.016); renderer.render(scene, camera);
    out.push(`all glass broken, first moment: ${(await time()).toFixed(2)} ms`);
    for (let i = 0; i < 120; i++) { model.glass.update(0.016); } renderer.render(scene, camera);
    out.push(`two seconds later: ${(await time()).toFixed(2)} ms`);
    return out.join('\n');
  }));
}
if (mode === 'cpu') {
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  const parts = { 'physics, player': /^step$/, };
  const run = async (name, ms) => {
    const n0 = await page.evaluate(() => { window.count = 0; cancelAnimationFrame(window.counting); const f = () => { window.count++; window.counting = requestAnimationFrame(f); }; f(); return 0; });
    await cdp.send('Profiler.start'); await page.waitForTimeout(ms);
    const { profile } = await cdp.send('Profiler.stop'), frames = await page.evaluate(() => window.count);
    const by = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
    const incl = new Map(), self = new Map(); let busy = 0;
    profile.samples.forEach((id, i) => {
      const dt = profile.timeDeltas[i] / 1000; let first = by.get(id).callFrame.functionName; if (first === '(idle)' || first === '(program)') return; busy += dt;
      const k0 = `${first || '?'}:${by.get(id).callFrame.lineNumber}`; self.set(k0, (self.get(k0) ?? 0) + dt);
      const seen = new Set(); for (let k = id; k !== undefined; k = up.get(k)) { const c = by.get(k).callFrame, key = `${c.functionName || '?'}:${c.lineNumber}`; if (!seen.has(key)) { seen.add(key); incl.set(key, (incl.get(key) ?? 0) + dt); } }
    });
    const show = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${(v / frames).toFixed(2)}`).join(' | ');
    console.log(`${name}: ${frames} frames, ${(busy / frames).toFixed(2)} ms of script per frame\n  with everything below it: ${show(incl, 34)}\n  itself: ${show(self, 16)}`);
  };
  // held on the shoulder at 70 mph beside dense traffic, so every run sees the same things
  await page.evaluate(() => { const c = window.cutup; setInterval(() => { c.car.place(c.road, c.car.pose.s, -12.2, 31); }, 60); });
  await page.waitForTimeout(700); await run('whole car', 5000);
  await page.evaluate(() => { const d = window.cutup.model.damage; d.hit(0, 0.6, -2.3, 0, 0, 1, 16, 1); }); await page.waitForTimeout(1500); await run('damaged car', 5000);
}
if (mode === 'slow') {
  // a device that is far too slow: does the game give up sharpness and cars before it gives up smoothness?
  const burn = (ms) => page.evaluate((ms) => { cancelAnimationFrame(window.b); const { quality } = window.cutup; const f = () => { const t = performance.now(), cost = ms * quality.scale ** 2 / 1.5625; while (performance.now() - t < cost); window.b = requestAnimationFrame(f); }; f(); }, ms);
  const look = async (n) => console.log(n, await page.evaluate(() => new Promise((r) => { const l = []; let p = 0; const f = (t) => { if (p) l.push(t - p); p = t; l.length < 90 ? requestAnimationFrame(f) : r(`${(1000 / (l.reduce((a, b) => a + b) / l.length)).toFixed(0)} fps, sharpness ${window.cutup.quality.scale}, cars up to ${window.cutup.traffic.limit}`); }; requestAnimationFrame(f); })));
  await page.keyboard.down('KeyW'); await look('normal:');
  await burn(22); await look('suddenly 22 ms of extra picture work a frame:'); await page.waitForTimeout(5000); await look('5 seconds later:');
}
if (mode === 'spikes') {
  await page.evaluate(() => {
    window.f = []; let l = 0, mark = 'driving';
    window.say = (m) => { mark = m; };
    const c = window.cutup, P = globalThis.WebGL2RenderingContext?.prototype; window.built = 0;
    if (P) { const o = P.linkProgram; P.linkProgram = function (q) { window.built++; return o.call(this, q); }; }
    const w = (t) => { if (l) window.f.push([mark, t - l, window.built]); l = t; requestAnimationFrame(w); }; requestAnimationFrame(w);
  });
  const during = async (name, act, ms = 1300) => { await page.evaluate((n) => window.say(n), name); await act(); await page.waitForTimeout(ms); };
  const car = (mph, ahead, off = 0.5) => page.evaluate(([mph, ahead, off]) => { const { sim, car, traffic: t, crash, rig, road } = window.cutup; for (let i = 0; i < t.live.length; i++) { t.live[i] = 0; crash.release(i + 1); } const s = car.pose.s; car.place(road, s, off, mph / 2.237); rig.snap(); t.live[0] = 1; t.kind[0] = 0; t.s[0] = t.ps[0] = s + ahead; t.d[0] = t.pd[0] = 0; t.lane[0] = t.goal[0] = 2; t.speed[0] = t.cruise[0] = 24; t.halfLen[0] = 2.3; t.halfWid[0] = 0.92; t.height[0] = 1.5; t.hurt[0] = t.wreck[0] = 0; t.yaw[0] = 0; }, [mph, ahead, off]);
  const R = () => page.evaluate(() => window.cutup.act('KeyR'));
  await page.keyboard.down('KeyW');
  await during('driving', async () => {}, 4000);
  await during('first crash with glass', () => car(145, 22), 2500);
  await during('first reset', R); await during('second crash', () => car(145, 22), 2500); await during('second reset', R);
  await during('small bump', () => car(80, 16)); await during('new traffic', () => page.evaluate(() => { window.cutup.act('KeyT'); window.cutup.act('KeyT'); }), 1500);
  await during('switch Grip and Drift', () => page.evaluate(() => { window.cutup.act('KeyQ'); }), 800);
  await during('piled crashes', async () => { for (let i = 0; i < 4; i++) { await place(140); await page.waitForTimeout(1500); } }, 500);
  const f = await page.evaluate(() => window.f), names = [...new Set(f.map((x) => x[0]))];
  for (const n of names) { const l = f.filter((x) => x[0] === n), d = l.map((x) => x[1]).sort((a, b) => a - b); console.log(`${n}: ${d.length} frames, worst ${d.at(-1).toFixed(0)} ms, over 20 ms: ${d.filter((x) => x > 20).length}, shaders built ${l.at(-1)[2] - l[0][2]}`); }
  await R(); await page.waitForTimeout(600);
  // from a real key event to the first frame whose picture already uses it
  console.log('steering:', await page.evaluate(async () => { const c = window.cutup, out = []; for (let i = 0; i < 12; i++) { dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' })); await new Promise((r) => setTimeout(r, 180 + i * 7)); const before = c.model.wheels[0].rotation.y; let n = 0; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' })); do { await new Promise(requestAnimationFrame); await Promise.resolve(); n++; await new Promise((r) => queueMicrotask(r)); } while (Math.abs(c.model.wheels[0].rotation.y - before) < 1e-5 && n < 10); out.push(n); } return `answers after ${Math.min(...out)} to ${Math.max(...out)} frames`; }));
}
if (log.length) console.log('CONSOLE', [...new Set(log)].slice(0, 5).join('\n'));
await browser.close(); await server.close(); process.exit(0);

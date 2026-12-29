// How smooth and how heavy the night road is, always at the same places. Needs a build first.
// node tools/pace.mjs [seconds per place]     OUT=<folder> another build   AUTO=1 sharpness may change   ONLY=tunnel,rain   LONG=60 one long drive (RAIN=1)    SHOT=1 pictures
// A slow Mac: CPU=3 the processor three times slower, GPU=4 four times the dots at each sharpness, as if the graphics chip were four times smaller. CAR=cop police car with siren, MAP=highway the day map
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const secs = Number(process.argv[2]) || 8, port = 5800 + Math.floor(Math.random() * 90);
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--enable-dawn-features=allow_unsafe_apis', '--disable-dawn-features=timestamp_quantization'] });
const big = Math.sqrt(Number(process.env.GPU) || 1), page = await browser.newPage({ viewport: { width: Math.round(1470 * big), height: Math.round(870 * big) }, deviceScaleFactor: 2 }), log = new Set();
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.add(`${m.type()}: ${m.text().slice(0, 300)}`); }); page.on('pageerror', (e) => log.add(`pageerror: ${String(e.stack ?? e).slice(0, 500)}`));

await page.addInitScript(() => {
  performance.setResourceTimingBufferSize(2000);
  // the graphics chip's own clock, per pass
  const E = GPUCommandEncoder.prototype, D = GPUDevice.prototype, T = GPUTexture.prototype, begin = E.beginRenderPass, make = D.createCommandEncoder, view = T.createView, names = new WeakMap(), pool = []; let dev, now = null;
  D.createCommandEncoder = function (d) { dev ??= this; return make.call(this, d); };
  T.createView = function (d) { const v = view.call(this, d), full = document.getElementById('view').width, k = d?.baseMipLevel ?? 0; names.set(v, k ? 'softer copies' : this.depthOrArrayLayers === 6 ? 'paint' : `${(this.width / full).toFixed(2)}${this.sampleCount > 1 ? 'x4' : ''} ${this.format.slice(0, 5)}`); return v; };
  E.beginRenderPass = function (d) { if (now && !d.timestampWrites && now.n.length < 60) { const i = now.n.length; now.n.push(names.get(d.colorAttachments[0]?.view) ?? 'other'); d = { ...d, colorAttachments: d.colorAttachments, timestampWrites: { querySet: now.set, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 } }; } return begin.call(this, d); };
  window.chip = [];
  window.chipNext = (tag) => { const w = now; now = null; if (!dev?.features.has('timestamp-query')) return;
    if (w?.n.length) { const e = make.call(dev), c = w.n.length * 2; e.resolveQuerySet(w.set, 0, c, w.a, 0); e.copyBufferToBuffer(w.a, 0, w.b, 0, c * 8); dev.queue.submit([e.finish()]); const out = { tag: w.tag, by: {}, whole: 0, a: 0, b: 0 }; window.chip.push(out); w.b.mapAsync(1).then(() => { const v = new BigUint64Array(w.b.getMappedRange()), l = w.n.map((n, i) => [n, Number(v[i * 2] - v[0]) / 1e6, Number(v[i * 2 + 1] - v[0]) / 1e6]).sort((a, b) => a[2] - b[2]); out.a = Number(v[0]) / 1e6; out.b = out.a + l.at(-1)[2]; let till = 0; for (const [n, a, b] of l) { const t = Math.max(0, b - Math.max(a, till)); out.by[n] = (out.by[n] ?? 0) + t; out.whole += t; till = Math.max(till, b); } w.b.unmap(); pool.push(w); }); } else if (w) pool.push(w);
    now = pool.pop() ?? { set: dev.createQuerySet({ type: 'timestamp', count: 120 }), a: dev.createBuffer({ size: 960, usage: 0x204 }), b: dev.createBuffer({ size: 960, usage: 9 }) }; now.n = []; now.tag = tag; };
});
const t0 = Date.now(); await page.goto(`http://127.0.0.1:${port}/?test&map=${process.env.MAP ?? 'tokyo'}&seed=3${process.env.CAR ? `&car=${process.env.CAR}` : ''}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 80000 });
const places = process.env.MAP === 'highway' ? [['highway', '', 0, 0], ['highway pile-up', '', 0, 1]] : process.env.LONG ? [['long drive', 'yellow tunnel', process.env.RAIN ? 1 : 0, 0]] : [['tunnel', 'yellow tunnel', 0, 0], ['bridge', 'rainbow bridge', 0, 0], ['canyon', 'office canyon', 0, 0], ['canyon rain', 'office canyon', 1, 0], ['pile-up rain', 'long bends', 1, 1], ['pile-up dry', 'old town', 0, 1]].filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').some((o) => n.includes(o)));
const took = Date.now() - t0, bytes = await page.evaluate(() => performance.getEntriesByType('resource').reduce((n, r) => n + r.encodedBodySize, 0));
console.log(`loaded in ${(took / 1000).toFixed(1)} s, ${(bytes / 1e6).toFixed(1)} MB`);
await page.evaluate((auto) => {
  const c = window.cutup, mid = window.mid = (a, p = 0.5) => a.length ? +[...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(1) : 0; void mid;
  if (!auto) { c.quality.auto = false; c.quality.scale = 1.75; c.renderer.setPixelRatio(1.75); }
  const p = { x: 0, z: 0, psi: 0, k: 0 }; let aim = 0, lane = 0;
  window.pilot = () => { const me = c.car.pose, v = c.car.speed, L = c.traffic; let want = 45;
    for (let a = 0; a < 90; a += 6) { const k = Math.abs(c.road.at(me.s + a, p).k); if (k > 0.002) want = Math.min(want, Math.sqrt(6 / k + 12 * a)); }
    const lanes = [-3.4, 0, 3.4], room = lanes.map((d) => { let r = 160; for (let i = 0; i < L.live.length; i++) if (L.live[i]) { const x = L.s[i] - me.s; if (x > -7 && x < r && Math.abs(L.d[i] - d) < 2.3) r = x < 7 ? 0 : x; } return r + (Math.abs(d - lane) < 1 ? 25 : 0) - Math.abs(d - me.d) * 4; });
    lane = lanes[room.indexOf(Math.max(...room))]; aim += Math.max(-0.05, Math.min(0.05, lane - aim));
    for (let i = 0; i < L.live.length; i++) if (L.live[i]) { const x = L.s[i] - me.s; if (x > 0 && x < 60 && Math.abs(L.d[i] - me.d) < 2.2) want = Math.min(want, L.speed[i] + Math.max(0, x - 11) * 0.5); }
    c.road.at(me.s + 6 + v * 0.35, p); p.x += Math.cos(p.psi) * aim; p.z += Math.sin(p.psi) * aim; const err = Math.atan2(p.x - me.x, -(p.z - me.z)) - me.yaw, e = Math.atan2(Math.sin(err), Math.cos(err));
    Object.assign(c.input.controls, { steer: Math.max(-1, Math.min(1, e * 3.2)), throttle: v < want ? 1 : 0, brake: v > want + 2 ? 0.7 : 0 }); };
  const poll = c.input.poll.bind(c.input); c.input.poll = () => { poll(); if (window.driving) window.pilot(); };
}, !!process.env.AUTO);
if (process.env.CAR === 'cop') await page.keyboard.press('KeyF');
if (process.env.CPU) { await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) }); await page.waitForTimeout(3000); }
const all = [];
for (const [name, part, rain, crash] of places) {
  const r = await page.evaluate(async ([name, part, rain, crash, secs, small]) => {
    const c = window.cutup, P = c.probe, mid = window.mid, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let s = c.car.pose.s; if (c.road.chain) for (let k = 0; k < 40; k++) { c.road.ensure(s + 2400); const q = c.road.chain.find((x) => x.part.plan.name === part && x.s0 > c.car.pose.s - 1); if (q) { s = q.s0 + 40; break; } s = c.road.chain.at(-1).s0; }
    c.road.ensure(s + 2400); c.act('KeyR'); c.shower && (c.shower.weather.mode = rain ? 'on' : 'off'); if (c.shower) for (let i = 0; i < 900; i++) c.shower.weather.step(0.1);
    c.traffic.setEnabled(false, c.car); c.car.place(c.road, s, 0, 30); c.traffic.setEnabled(true, c.car); c.rig.snap(); window.driving = !crash; await wait(900);
    P.on = true; const n0 = P.n = 0; P.g = 0; window.chip.length = 0; let on = true; const trail = [], halved = [], end = performance.now() + secs * 1000, at = [], tick = () => { if (!on) return; at[P.n] = c.car.pose.s; { const q = c.quality; halved[P.n] = q.half; const k = `${q.scale}${q.saving ? '-' + q.saving : ''}${q.half ? ' at 30' : ''}`; if (trail.at(-1)?.[0] !== k) trail.push([k, ((performance.now() - (end - secs * 1000)) / 1000).toFixed(1)]); } window.chipNext(name); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    let next = 0;
    while (performance.now() < end) { if (crash && performance.now() > next) { next = performance.now() + 1200; let best = 1e9, d = 0; const me = c.car.pose, L = c.traffic; for (let i = 0; i < L.live.length; i++) if (L.live[i]) { const x = L.s[i] - me.s; if (x > 0 && x < best) { best = x; d = L.d[i]; } } if (!c.sim.tumbling && best < 60) { const y = Math.max(-3, Math.min(3, (d - me.d) * 2)), sn = Math.sin(me.yaw), cs = Math.cos(me.yaw); c.car.vx = sn * 45 + cs * y; c.car.vz = -cs * 45 + sn * y; } } await wait(100); }
    on = false; await wait(120); const n = P.n, dt = [...P.dt.slice(n0 + 2, n)], cpu = [...P.cpu.slice(n0 + 2, n)], done = [...P.gpu.slice(0, P.g)], live = window.chip.filter((x) => x.whole); P.on = false; window.chip.length = 0;
    // flat out: the same picture as fast as it goes, so the chip runs at full clock
    const { renderer, scene, camera, tokyo } = c, loop = small ? null : renderer.getAnimationLoop?.() ?? null; if (loop && tokyo) { renderer.setAnimationLoop(null); renderer.setPixelRatio(3); /* so many dots that the chip, not the script, sets the pace */ for (let i = 0; i < 72; i++) { window.chipNext(i < 24 ? 'x' : 'flat'); tokyo.render(renderer, scene, camera, c.notInPaint); if (i % 24 === 23) await renderer.backend.device.queue.onSubmittedWorkDone(); } window.chipNext('x'); await wait(150); renderer.setPixelRatio(c.quality.scale); renderer.setAnimationLoop(loop); }
    const flat = window.chip.filter((x) => x.tag === 'flat' && x.whole), runs = [0, 24].map((k) => flat.slice(k, k + 24)).filter((l) => l.length > 20).map((l) => (Math.max(...l.map((x) => x.b)) - Math.min(...l.map((x) => x.a))) / l.length), by = {}; for (const f of flat) for (const k in f.by) (by[k] ??= []).push(f.by[k]);
    const jumps = dt.filter((x, i) => i && Math.abs(x - dt[i - 1]) > 9).length;
    return { name, trail: trail.slice(0, 14).map((x) => `${x[0]}@${x[1]}s`).join(' '), jumps, rate: +(dt.length / dt.reduce((a, b) => a + b, 0) * 1000).toFixed(0), pictures: dt.length, late: dt.filter((x, i) => x > (halved[i + 2] ? 35 : 18)).length, worst: mid(dt, 1), script: mid(cpu), scriptHigh: mid(cpu, 0.95), scriptWorst: mid(cpu, 1), done: mid(done), doneHigh: mid(done, 0.95), chip: mid(live.map((x) => x.whole)), flat: runs.length ? +Math.min(...runs).toFixed(2) : 0, by: Object.entries(by).map(([k, a]) => [k, +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x.join(' ')).join(', '), sharp: c.quality.scale, draws: c.drawn ?? 0, slow: dt.map((d, i) => [d, i]).filter((x) => x[0] > 18).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([d, i]) => `${Math.round(at[i + 2] ?? 0)}m ${d.toFixed(0)}/${cpu[i]?.toFixed(0)}`).join(' ') };
  }, [name, part, rain, crash, Number(process.env.LONG) || secs, !!process.env.GPU]);
  all.push(r); console.log(`${r.name.padEnd(13)} late ${String(r.late).padStart(3)} of ${r.pictures}, worst ${r.worst}, ${r.rate} a second, ${r.jumps} jumps, steps ${r.trail} | script ${r.script} / ${r.scriptHigh} / ${r.scriptWorst} | done after ${r.done} / ${r.doneHigh} | chip in play ${r.chip}, at 3x sharpness ${r.flat} (${r.by}) | sharp ${r.sharp}, ${r.draws} draws${r.slow ? ' | ' + r.slow : ''}`);
  if (process.env.SHOT) { mkdirSync('shots', { recursive: true }); await page.screenshot({ path: `shots/pace-${name.replace(' ', '-')}.png` }); }
}
const sum = (k) => all.reduce((a, r) => a + r[k], 0); console.log(`TOTAL late ${sum('late')} of ${sum('pictures')}, worst ${Math.max(...all.map((r) => r.worst))}, mean chip at 3x ${(sum('flat') / all.length).toFixed(2)}, mean script ${(sum('script') / all.length).toFixed(2)}`);
console.log(log.size ? [...log].slice(0, 5).join('\n') : 'console clean');
await browser.close(); await server.close?.(); process.exit(0);

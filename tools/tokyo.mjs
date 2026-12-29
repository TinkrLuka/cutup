// Pictures and speed of the Tokyo map in a hidden Chrome. Needs `npx vite build` first.
// node tools/tokyo.mjs shot 1390 1450,2,60 ...   car at metre, across, mph, seconds @ free camera at s,d,h, to s,d,h, angle    node tools/tokyo.mjs drive   whole route, frame times
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [mode = 'shot', ...rest] = process.argv.slice(2);
mkdirSync('shots', { recursive: true });
const port = 5700 + Math.floor(Math.random() * 90);
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 });
const log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 500)}`); });
page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 700)}`));
await page.goto(`http://127.0.0.1:${port}/?test&map=${process.env.MAP ?? 'tokyo'}${process.env.PART ? '&part=' + encodeURIComponent(process.env.PART) : ''}${process.env.AT ? '&at=' + process.env.AT : ''}${mode === 'shot' ? '&scale=2' : ''}${process.env.AA ? '&aa=' + process.env.AA : ''}`);
const t0 = Date.now();
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {});
console.log('ready in', Date.now() - t0, 'ms');
await page.waitForTimeout(700);
if (mode === 'shot') {
  await page.addStyleTag({ content: '#hud, #help, #perf, #keys, .hud { display: none !important } body > *:not(canvas) { display: none !important }' });
  for (const k of (process.env.KEYS ?? '').split(',').filter(Boolean)) await page.keyboard.down(k);
  for (const a of rest) {
    const [car, eye] = a.split('@'), [s, d = 0, mph = 0, free = 0] = car.split(',').map(Number), e = eye?.split(',').map(Number);
    await page.evaluate((e) => { window.cutup.eye = e ? { at: e.slice(0, 3), to: e.slice(3, 6), fov: e[6] ?? 40 } : null; }, e ?? null);
    await page.evaluate(([s, d, mph]) => { const c = window.cutup; c.traffic.setEnabled(false, c.car); c.road.ensure(s + 2400); c.car.place(c.road, s, d, mph / 2.237); c.traffic.setEnabled(true, c.car); c.rig.snap(); }, [s, d, mph]);
    await page.waitForTimeout(free ? free * 1000 : 260);
    await page.screenshot({ path: `shots/t-${s}${e ? '-eye' : ''}.png` });
  }
} else if (mode === 'cost') {
  const out = await page.evaluate(async (s) => {
    const c = window.cutup, { renderer, scene, camera, tokyo, model, trafficMesh } = c, q = renderer.backend.device.queue;
    c.car.place(c.road, s, 0, 0); c.rig.snap(); c.quality.auto = false; c.quality.scale = 2; renderer.setPixelRatio(2);
    await new Promise((r) => setTimeout(r, 900)); renderer.setAnimationLoop(null);
    const burst = async () => { const t = performance.now(); for (let i = 0; i < 10; i++) all(); await q.onSubmittedWorkDone(); return (performance.now() - t) / 10; };
    const all = () => tokyo.render(renderer, scene, camera, c.notInPaint), res = [], mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
    const hide = (o) => () => { const d = Object.getOwnPropertyDescriptor(o, 'visible'); Object.defineProperty(o, 'visible', { get: () => false, set() {}, configurable: true }); return () => Object.defineProperty(o, 'visible', d); };
    const set = (o, k, v) => () => { const was = o[k]; o[k] = v; return () => { o[k] = was; }; };
    const tests = { mirror: set(tokyo.mirror, 'draw', () => {}), 'paint reflections': set(tokyo, 'cubeFaces', 0), 'full sharpness (1.5 instead of 2)': () => { renderer.setPixelRatio(1.5); return () => renderer.setPixelRatio(2); }, 'bigger mirror (0.45 instead)': set(tokyo, 'mirrorScale', 0.45), 'road picture': () => { tokyo.wetRoad.geometry.drawRange.count = 3; return () => { tokyo.wetRoad.geometry.drawRange.count = Infinity; }; }, city: hide(tokyo.city.group), 'RX-7': hide(model.root), traffic: hide(trafficMesh.group), halos: hide(tokyo.halos), 'blur, glow and film': set(tokyo, 'plain', true) };
    for (let i = 0; i < 6; i++) await burst();
    const base = [];
    for (const k in tests) { const d = []; for (let i = 0; i < 5; i++) { const a = await burst(); const back = tests[k](); all(); await q.onSubmittedWorkDone(); const b = await burst(); back(); base.push(a); d.push(a - b); } res.push(`${k}: ${mid(d).toFixed(2)} ms`); }
    res.unshift(`everything: ${mid(base).toFixed(2)} ms at ${renderer.domElement.width}x${renderer.domElement.height}`);
    return res;
  }, Number(rest[0]) || 1390);
  console.log(out.join('\n'));
} else if (mode === 'sparkle') {
  // creep forward 6 cm a picture: anything on the road that flashes for a single picture is a glitch
  await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
  for (const from of rest.length ? rest.map(Number) : [1590, 1650, 1420]) {
    const shots = [];
    await page.evaluate(() => { const c = window.cutup; c.traffic.setEnabled(false, c.car); c.tokyo.shutter.value = 0; });
    for (let i = 0; i < 22; i++) { await page.evaluate(async (s) => { const c = window.cutup; c.car.place(c.road, s, 0, 0); c.rig.snap(); for (let k = 0; k < 3; k++) await new Promise(requestAnimationFrame); }, from + i * 0.06); shots.push((await page.screenshot({ clip: process.env.FULL ? { x: 0, y: 0, width: 1470, height: 560 } : { x: 0, y: 330, width: 1470, height: 420 }, scale: 'css' })).toString('base64')); }
    const r = await page.evaluate(async (shots) => {
      const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), L = [];
      for (const b of shots) { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()); g.canvas.width = i.width; g.canvas.height = i.height; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data, l = new Float32Array(d.length / 4); for (let k = 0; k < l.length; k++) l[k] = Math.max(d[k * 4], d[k * 4 + 1], d[k * 4 + 2]); L.push(l); }
      let flash = 0, worst = 0; const map = new Float32Array(L[0].length); for (let f = 1; f + 1 < L.length; f++) for (let k = 0; k < L[f].length; k++) { const a = L[f][k] - L[f - 1][k], b = L[f][k] - L[f + 1][k], v = Math.sign(a) === Math.sign(b) ? Math.min(Math.abs(a), Math.abs(b)) : 0; if (v > 25) { flash++; map[k]++; } if (v > worst) worst = v; }
      const d = g.getImageData(0, 0, g.canvas.width, g.canvas.height); for (let k = 0; k < map.length; k++) if (map[k]) { d.data[k * 4] = 255; d.data[k * 4 + 1] = Math.min(255, map[k] * 25); d.data[k * 4 + 2] = 255; } g.putImageData(d, 0, 0);
      return { map: g.canvas.toDataURL('image/png').slice(22), flashesPerPicture: +(flash / (L.length - 2)).toFixed(1), strongest: Math.round(worst) };
    }, shots);
    writeFileSync(`shots/sparkle-${from}.png`, Buffer.from(r.map, 'base64')); delete r.map; console.log(from, JSON.stringify(r));
  }
} else if (mode === 'pile') {
  // drive hard into heavy traffic again and again without resets, and say what each slow picture was busy with
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  const out = await page.evaluate(async (secs) => {
    const c = window.cutup, rows = [], all = [], slow = [], kinds = {}; let was = 0;
    window.MARKER = function MARKER() { const t = performance.now(); while (performance.now() - t < 30); return t; }; const mark = window.MARKER();
    const cost = {}, wrap = (o, k, name) => { const f = o[k]; o[k] = function (...a) { const t = performance.now(), r = f.apply(this, a); cost[name] = (cost[name] ?? 0) + performance.now() - t; return r; }; };
    wrap(c.sim, 'step', 'sim'); wrap(c.trafficMesh, 'update', 'cars'); wrap(c.trafficMesh, 'work', 'bendWork'); wrap(c.trafficMesh, 'copy', 'copy'); wrap(c.model.damage, 'update', 'myBend'); wrap(c.model.damage, 'hit', 'myHit'); wrap(c.renderer, 'render', 'render'); if (c.effects?.update) wrap(c.effects, 'update', 'effects');
    for (const k of c.trafficMesh.copies) wrap(k.damage, 'hit', 'carHit');
    const made = []; for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createTexture']) { const o = GPUDevice.prototype[k]; GPUDevice.prototype[k] = function (d) { made.push(k.slice(6, 14) + ' ' + (d?.label ?? '').slice(0, 30)); return o.call(this, d); }; }
    c.probe.on = true; c.probe.n = 0;
    const tick = (t) => {
      const ms = was ? t - was : 0; was = t; if (ms) { all.push(ms); (kinds[c.trafficMesh.copies.some((x) => x.owner >= 0) ? 'with wreck' : 'clean'] ??= []).push([t - ms, t]); }
      if (ms > 18) { slow.push([t - ms, t]); rows.push(`${Math.round(c.car.pose.s)} m, ${Math.round(c.car.speed * 2.237)} mph, ${c.sim.tumbling ? 'crash' : 'drive'}: ${ms.toFixed(0)} ms | ${Object.entries(cost).filter((e) => e[1] > 0.7).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ')} | made ${[...new Set(made)].slice(0, 4).join('+') || 0} | sharp ${c.quality.scale}, bodies ${[...c.crash.active].filter(Boolean).length}, bent ${c.trafficMesh.copies.filter((x) => x.owner >= 0).length}`); }
      for (const k in cost) cost[k] = 0; made.length = 0;
      requestAnimationFrame(tick);
    }; requestAnimationFrame(tick);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let crashes = 0;
    for (const s of [1560, 1300, 2050, 700]) {
      c.traffic.setEnabled(false, c.car); c.car.place(c.road, s, 0, 45); c.traffic.setEnabled(true, c.car); c.rig.snap();
      const end = performance.now() + secs * 250;
      while (performance.now() < end) {
        let best = 1e9; const me = c.car.pose; let d = 0;
        for (let i = 0; i < c.traffic.live.length; i++) if (c.traffic.live[i]) { const x = c.traffic.s[i] - me.s; if (x > 0 && x < best) { best = x; d = c.traffic.d[i]; } }
        if (!c.sim.tumbling && best < 60) { c.car.vx = Math.sin(me.yaw) * 45 + Math.cos(me.yaw) * Math.max(-3, Math.min(3, (d - me.d) * 2)); c.car.vz = -Math.cos(me.yaw) * 45 + Math.sin(me.yaw) * Math.max(-3, Math.min(3, (d - me.d) * 2)); crashes++; }
        await wait(1200);
      }
    }
    all.sort((a, b) => a - b); const cpu = [...c.probe.cpu.slice(0, c.probe.n)].sort((a, b) => a - b), q = (a, p) => +a[Math.floor((a.length - 1) * p)].toFixed(1);
    return { rows, slow, kinds, mark, line: { pushes: crashes, frames: all.length, late: all.filter((x) => x > 18).length, p99: q(all, 0.99), worst: q(all, 1), cpuP50: q(cpu, 0.5), cpuP99: q(cpu, 0.99), cpuWorst: q(cpu, 1), sharp: c.quality.scale, changes: c.quality.changes } };
  }, Number(rest[0]) || 40);
  console.log(JSON.stringify(out.line)); console.log(out.rows.slice(0, 30).join('\n'));
  const { profile } = await cdp.send('Profiler.stop'), names = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const k of n.children ?? []) up.set(k, n.id);
  let at = profile.startTime, zero = 0; const list = profile.samples.map((id, i) => { at += profile.timeDeltas[i]; if (!zero && names.get(id).callFrame.functionName === 'MARKER') zero = at / 1000 - out.mark; return [at / 1000, id, profile.timeDeltas[i] / 1000]; });
  // what a picture costs before and after there is a wreck, by function
  for (const [name, spans] of Object.entries(out.kinds)) {
    const own = {}; let j = 0; for (const [t, id, d] of list) { while (j < spans.length && spans[j][1] < t - zero) j++; if (j < spans.length && t - zero >= spans[j][0]) { const f = names.get(id).callFrame, k = `${f.functionName || '?'}:${f.lineNumber}`; own[k] = (own[k] ?? 0) + d; } }
    console.log(`PER PICTURE ${name} (${spans.length}): ` + Object.entries(own).sort((x, y) => y[1] - x[1]).slice(0, 16).map(([k, v]) => `${(v / spans.length).toFixed(2)} ${k}`).join(' | '));
  }
  // the slowest pictures: which functions was the processor in, with their callers
  for (const [a, b] of out.slow.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, 6)) {
    const own = {}; for (const [t, id, d] of list) if (t - zero > a - 2 && t - zero < b + 40) { const path = []; for (let n = id; n && path.length < 5; n = up.get(n)) path.push(names.get(n).callFrame.functionName || '?'); const k = path.join(' < '); own[k] = (own[k] ?? 0) + d; }
    console.log(`${(b - a).toFixed(0)} ms: ` + Object.entries(own).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${v.toFixed(0)} ${k}`).join(' | '));
  }
} else if (mode === 'crash') {
  const out = await page.evaluate(async () => {
    const c = window.cutup, res = [], made = [], hits = []; let was = 0, now = 'idle';
    for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createShaderModule', 'createTexture', 'createComputePipeline']) { const o = GPUDevice.prototype[k]; GPUDevice.prototype[k] = function (d) { made.push(`${k} ${d?.label ?? ''}`.slice(0, 70)); return o.call(this, d); }; }
    const tick = (t) => { if (was && t - was > 22) res.push(`${now}: ${(t - was).toFixed(0)} ms, built ${[...new Set(made)].join(' + ') || 'nothing'} (${made.length})`); made.length = 0; was = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), at = (s, mph) => { c.traffic.setEnabled(false, c.car); c.car.place(c.road, s, 0, mph / 2.237); c.traffic.setEnabled(true, c.car); c.rig.snap(); };
    for (const [s, mph] of [[1400, 60], [1400, 140], [1650, 150], [1650, 150], [1750, 170], [700, 120], [2150, 120], [2450, 120]]) {
      now = `at ${s} m`; at(s, mph); await wait(300);
      // drive into whatever is ahead
      const pull = setInterval(() => { let best = 1e9, d = 0; for (let i = 0; i < c.traffic.live.length; i++) if (c.traffic.live[i]) { const x = c.traffic.s[i] - c.car.pose.s; if (x > 0 && x < best) { best = x; d = c.traffic.d[i]; } } if (!c.sim.tumbling && best < 200) { const e = d - c.car.pose.d; c.car.vx += Math.cos(c.car.pose.yaw) * Math.sign(e) * Math.min(0.5, Math.abs(e)); c.car.vz += Math.sin(c.car.pose.yaw) * Math.sign(e) * Math.min(0.5, Math.abs(e)); } }, 16);
      now += ` ${mph} mph crash`; await wait(4500); clearInterval(pull); hits.push(`${now}: hurt ${c.car.hurt.toFixed(2)}, bent cars ${c.trafficMesh.copies.filter((x) => x.owner >= 0).length}, speed now ${(c.car.speed * 2.237).toFixed(0)}`); now += ', reset'; c.act('KeyR'); await wait(600);
    }
    return { res, hits };
  });
  console.log(out.hits.join('\n')); console.log(out.res.join('\n') || 'no frame over 22 ms');
} else {
  // follow the middle of the road with real steering, as fast as each bend allows
  const top = Number(rest[0]) || 110;
  await page.evaluate(([top, from]) => {
    const c = window.cutup, p = { x: 0, z: 0, psi: 0, k: 0 }; c.probe.on = true; window.where = [];
    c.car.place(c.road, from, 0, 10);
    window.pilot = () => {
      const me = c.car.pose, v = c.car.speed;
      let want = top / 2.237;
      for (let a = 0; a < 90; a += 6) { const k = Math.abs(c.road.at(me.s + a, p).k); if (k > 0.002) want = Math.min(want, Math.sqrt(6 / k + 2 * 6 * a)); }
      // the lane with most room, moved into gently; slow down behind whoever is left
      const wide = c.road.edge(me.s) > 5, lanes = wide ? [-3.4, 0, 3.4] : [0], room = lanes.map((d) => { let r = 160; for (let i = 0; i < c.traffic.live.length; i++) if (c.traffic.live[i]) { const x = c.traffic.s[i] - me.s; if (x > -7 && x < r && Math.abs(c.traffic.d[i] - d) < 2.3) r = x < 7 ? 0 : x; } return r + (Math.abs(d - (window.lane ?? 0)) < 1 ? 25 : 0) - Math.abs(d - me.d) * 4; });
      const pick = lanes[room.indexOf(Math.max(...room))]; window.lane = pick; window.aim = (window.aim ?? 0) + Math.max(-0.05, Math.min(0.05, pick - (window.aim ?? 0)));
      for (let i = 0; i < c.traffic.live.length; i++) if (c.traffic.live[i]) { const x = c.traffic.s[i] - me.s; if (x > 0 && x < 60 && Math.abs(c.traffic.d[i] - me.d) < 2.2) want = Math.min(want, c.traffic.speed[i] + Math.max(0, x - 11) * 0.5); }
      c.road.at(me.s + 6 + v * 0.35, p); p.x += Math.cos(p.psi) * window.aim; p.z += Math.sin(p.psi) * window.aim;
      const err = Math.atan2(p.x - me.x, -(p.z - me.z)) - me.yaw, e = Math.atan2(Math.sin(err), Math.cos(err));
      const q = c.input.controls; window.drive = { steer: Math.max(-1, Math.min(1, e * 3.2)), throttle: v < want ? 1 : 0, brake: v > want + 2 ? 0.7 : 0 };
      Object.assign(q, window.drive);
      (window.sharp ??= []).push(c.quality.scale);
      if (c.probe.n) window.where[c.probe.n - 1] = me.s;
    };
    const poll = c.input.poll.bind(c.input); c.input.poll = () => { poll(); window.pilot(); };
  }, [top, Number(rest[1]) || 12]);
  const until = Date.now() + (Number(process.env.SECS) || 150) * 1000; let s = 0, was = 0;
  while (Date.now() < until) { await page.waitForTimeout(1000); s = await page.evaluate(() => window.cutup.car.pose.s); if (s < was - 500) break; was = Math.max(was, s); }
  const r = await page.evaluate(() => {
    const { probe: p, road, quality } = window.cutup, n = p.n, dt = [...p.dt.slice(5, n)], w = window.where.slice(5, n), out = {};
    const sum = (a) => { const b = [...a].sort((x, y) => x - y); return { frames: b.length, mean: +(b.reduce((x, y) => x + y, 0) / b.length).toFixed(2), p99: +b[Math.floor(b.length * 0.99)].toFixed(1), worst: +b[b.length - 1].toFixed(1), late: b.filter((x) => x > 20).length }; };
    out.all = sum(dt); for (const k in road.parts) { const [a, b] = road.parts[k], some = dt.filter((_, i) => w[i] >= a && w[i] < b); if (some.length) out[k] = sum(some); }
    out.cpu = sum(p.cpu.slice(5, n)); out.gpu = sum(p.gpu.slice(5, p.g)); out.sharpness = quality.scale; out.changes = quality.changes; const sh = window.sharp, by = {}; for (const x of sh) by[x] = (by[x] ?? 0) + 1; out.sharpnessShare = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v / sh.length * 100) + '%']));
    out.slowest = dt.map((d, i) => [Math.round(w[i]), +d.toFixed(0)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x.join('m ')).join(', ');
    return out;
  });
  console.log('reached metre', Math.round(was)); for (const k in r) console.log(k, JSON.stringify(r[k]));
}
console.log(log.length ? [...new Set(log)].slice(0, 6).join('\n') : 'console clean');
await browser.close(); await server.close?.(); process.exit(0);

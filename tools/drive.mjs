// Drives the built game in a hidden Chrome window with fake key presses.
// node tools/drive.mjs shots | perf | gl | near | soak | extras | alive | profile | hits | crash       (needs `npx vite build` first)
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const mode = process.argv[2] ?? 'shots';
const extra = process.argv[3] ?? '';
mkdirSync('shots', { recursive: true });
const port = 5300 + Math.floor(Math.random() * 90);
const server = await preview({ preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--autoplay-policy=user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: ['shots', 'gl', 'alive', 'crash'].includes(mode) ? 1 : 2 });
const log = [];
page.on('console', (m) => { if (m.type() !== 'log' && m.type() !== 'info') log.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
page.on('pageerror', (e) => log.push(`pageerror: ${String(e).slice(0, 400)}`));
const wait = (ms) => page.waitForTimeout(ms);
const key = page.keyboard;
const state = () => page.evaluate(() => { const c = window.cutup; return { mph: +(c.car.speed * 2.237).toFixed(0), beta: +(c.car.beta * 57.3).toFixed(1), d: +c.car.pose.d.toFixed(1), s: +c.car.pose.s.toFixed(0), gear: c.car.gear, near: c.traffic.nearMisses, crash: c.traffic.crashes, wall: c.car.wallHits, scale: c.quality.scale, busy: +c.quality.busy.toFixed(1), sound: c.sound.state, origin: c.origin().originShifts, backend: c.backend }; });
const setSpeed = (mph, lane = 0) => page.evaluate(([m, d]) => { const c = window.cutup; c.car.place(c.road, c.car.pose.s, d, m / 2.237); c.rig.snap(); }, [mph, lane]);
/** Steers with the real keys toward open road, pressing and releasing like a person. */
const autopilot = (on, cruise = 130) => page.evaluate(([on, cruise]) => {
  const c = window.cutup;
  clearInterval(window.pilot);
  const send = (code, down) => { if ((window.held ??= {})[code] !== down) { window.held[code] = down; dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code })); } };
  if (!on) { for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) send(k, false); return; }
  const p = { x: 0, z: 0, psi: 0, k: 0 };
  let lane = 2;
  window.pilot = setInterval(() => {
    const car = c.car, tr = c.traffic, me = car.pose;
    let best = -1e9;
    for (let l = 0; l < 5; l++) {
      const x = (l - 2) * 3.7;
      let room = 200;
      if (tr.enabled) for (let i = 0; i < c.traffic.live.length; i++) if (tr.live[i]) {
        const ds = tr.s[i] - me.s;
        if (ds > -5 && ds < room && Math.abs(tr.d[i] - x) < 2.4) room = ds;
      }
      const score = room - Math.abs(l - lane) * 14 - Math.abs(x - me.d) * 2;
      if (score > best) { best = score; lane = l; }
    }
    const look = 6 + car.speed * 0.55;
    c.road.at(me.s + look, p);
    const tx = p.x + Math.cos(p.psi) * (lane - 2) * 3.7 - me.x, tz = p.z + Math.sin(p.psi) * (lane - 2) * 3.7 - me.z;
    const want = Math.atan2(tx, -tz) - (me.yaw + car.beta) - car.yawRate * 0.22;
    const e = Math.atan2(Math.sin(want), Math.cos(want));
    send('KeyD', e > 0.012); send('KeyA', e < -0.012);
    c.road.at(me.s + car.speed * 1.6, p);
    const vmax = Math.min(cruise / 2.237, Math.sqrt(9 / Math.max(Math.abs(p.k), 1e-5)));
    send('KeyW', car.speed < vmax); send('KeyS', car.speed > vmax + 4);
  }, 16);
}, [on, cruise]);
const shot = (name) => page.screenshot({ path: `shots/${mode === 'gl' ? 'gl-' : ''}${name}.png` }).then(() => state()).then((s) => console.log(name, JSON.stringify(s)));

const t0 = Date.now();
await page.goto(`http://127.0.0.1:${port}/?test${mode === 'gl' ? '&webgl' : ''}${extra}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 30000 });
console.log('ready in', Date.now() - t0, 'ms', await page.evaluate(() => `${window.cutup.backend}, sound before a key: ${window.cutup.sound.state}`));

await page.evaluate(() => { if (window.cutup.traffic.enabled) window.cutup.act('KeyT'); }); // each run chooses its own traffic

if (mode === 'shots' || mode === 'gl') {
  await wait(300);
  await shot('1-start');
  await key.down('KeyW'); await wait(900); await shot('2-launch'); await wait(1500); await key.up('KeyW');
  await key.down('KeyS'); await wait(450); await shot('3-braking'); await key.up('KeyS');
  await setSpeed(140); await autopilot(true, 160); await wait(2500); await shot('4-fast-chase');
  await key.press('KeyC'); await wait(1200); await shot('5-fast-hood'); await key.press('KeyC');
  await key.press('KeyT'); await wait(6000); await shot('6-traffic'); await key.press('KeyC'); await wait(900); await shot('7-traffic-hood'); await key.press('KeyC');
  await key.press('KeyT'); await autopilot(false); await key.press('KeyQ'); await setSpeed(85, -4);
  await key.down('KeyW'); await key.down('KeyD'); await wait(150); await key.down('Space'); await wait(330); await key.up('Space'); await wait(700); await shot('8-drift');
  await key.up('KeyD'); await wait(1200); await shot('9-recovered'); await key.up('KeyW'); await key.press('KeyP'); await wait(300); await shot('10-panel');
}
if (mode === 'perf') {
  const cars = await page.evaluate(() => window.cutup.traffic.live.length);
  const measure = async (name, seconds) => {
    await page.evaluate(() => { const p = window.cutup.probe; p.n = p.g = 0; p.on = true; });
    await wait(seconds * 1000);
    const r = await page.evaluate(() => {
      const p = window.cutup.probe; p.on = false;
      const st = (a, n) => { const s = Array.from(a.subarray(0, n)).sort((x, y) => x - y); const q = (f) => +(s[Math.min(n - 1, Math.floor(n * f))] ?? 0).toFixed(2); return { mean: +(s.reduce((x, y) => x + y, 0) / n).toFixed(2), p50: q(.5), p99: q(.99), max: q(1) }; };
      let late = 0; for (let i = 0; i < p.n; i++) if (p.dt[i] > 25) late++;
      return { frames: p.n, lateFrames: late, frame: st(p.dt, p.n), cpu: st(p.cpu, p.n), cpuPlusGpu: st(p.gpu, p.g), heapMB: +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) };
    });
    console.log(name, JSON.stringify(r), JSON.stringify(await state()));
  };
  await setSpeed(120); await autopilot(true, 150); await wait(1500);
  await measure('traffic off', 10);
  await page.evaluate(() => { window.cutup.settings.density = 1; window.cutup.traffic.density = 1; });
  await key.press('KeyT'); await wait(1500);
  await measure(`traffic on, pool of ${cars}`, 10);
}
if (mode === 'soak') {
  // 45 seconds of weaving at full density; lists every slow frame and what the game was doing.
  await page.evaluate(() => { window.cutup.settings.density = 1; window.cutup.traffic.density = 1; });
  await setSpeed(120); await key.press('KeyT'); await autopilot(true, 150); await wait(1000);
  await page.evaluate(() => { const c = window.cutup, p = c.probe; p.n = p.g = 0; p.on = true; window.slow = []; let seen = 0;
    const watch = () => { while (seen < p.n) { if (p.dt[seen] > 20 || p.cpu[seen] > 8) window.slow.push(`frame ${seen}: ${p.dt[seen].toFixed(0)}ms cpu ${p.cpu[seen].toFixed(1)} s=${c.car.pose.s.toFixed(0)} shifts=${c.origin().originShifts} res=${c.quality.changes}`); seen++; } requestAnimationFrame(watch); }; watch(); });
  await wait(45000);
  console.log(JSON.stringify(await page.evaluate(() => ({ frames: window.cutup.probe.n, slow: window.slow }))), JSON.stringify(await state()));
}
if (mode === 'near') {
  // Pass one car with a 0.7 m gap, then sit behind a blinking car, then hit one square.
  const put = (ds, d, v, sig) => page.evaluate(([ds, d, v, sig]) => { const c = window.cutup, t = c.traffic; t.live.fill(0); t.density = 0.01; t.live[0] = 1; t.s[0] = t.ps[0] = c.car.pose.s + ds; t.d[0] = t.pd[0] = d; t.lane[0] = t.goal[0] = 3; t.speed[0] = t.cruise[0] = v; t.halfLen[0] = 2.3; t.halfWid[0] = 0.92; t.height[0] = 1.5; t.shade[0] = 0.4; t.yaw[0] = t.knocked[0] = 0; t.timer0(); if (sig) { t.signal[0] = sig; t.goal[0] = 2; } }, [ds, d, v, sig]);
  await key.press('KeyT'); await setSpeed(130, 1.1); await put(45, 3.7, 28, 0);
  const track = page.evaluate(async () => { const c = window.cutup; let side = 0, roll = 0; const end = performance.now() + 2500; while (performance.now() < end) { await new Promise(requestAnimationFrame); side = Math.max(side, Math.abs(c.rig.nudgeX.x)); roll = Math.max(roll, Math.abs(c.rig.nudgeR.x)); } return `camera moved ${(side * 100).toFixed(1)} cm, rolled ${(roll * 57.3).toFixed(2)} deg`; });
  console.log(await track, JSON.stringify(await state()));
  await setSpeed(60, 0); await put(13, 3.7, 26.8, -1); for (let i = 0; i < 4; i++) { await wait(120); await page.screenshot({ path: `shots/11-blinker-${i}.png`, clip: { x: 780, y: 340, width: 240, height: 140 } }); }
  await page.evaluate(() => { const c = window.cutup; window.horns = 0; const play = c.sound.play.bind(c.sound); c.sound.play = (t, ...x) => { if (t === 'horn') window.horns++; play(t, ...x); }; });
  await setSpeed(60, 0); await put(17, 3.7, 26.8, -1); await page.evaluate(() => { const t = window.cutup.traffic; t.kind[0] = 1; t.halfLen[0] = 4.6; t.halfWid[0] = 1.22; t.height[0] = 3.4; }); await wait(250); await shot('17-truck');
  for (let i = 0; i < 5; i++) { await setSpeed(110, 1.0); await put(38, 3.7, 28, 0); await page.evaluate(() => { const t = window.cutup.traffic; t.kind[0] = 2; t.signal[0] = 0; }); await wait(2600); }
  console.log('horns from 5 close passes on a speeder:', await page.evaluate(() => window.horns));
  await setSpeed(130, 3.2); await put(16, 3.7, 24, 0); await wait(900); await shot('12-crash');
}
if (mode === 'extras') {
  // tuning panel: live, saved, restored after reload, reset
  const mass = () => page.evaluate(() => window.cutup.car.tune.mass);
  await key.press('KeyP');
  await page.evaluate(() => { const i = [...document.querySelectorAll('#panel label')].find((l) => l.textContent.startsWith('Weight (kg)')).querySelector('input'); i.value = '1500'; i.dispatchEvent(new Event('input')); });
  const live = await mass();
  await page.reload(); await page.waitForFunction(() => window.cutup);
  const kept = await mass();
  await key.press('KeyP'); await page.click('text=Reset this car');
  console.log(`weight slider: live ${live}, after reload ${kept}, after reset ${await mass()}`);
  // pretend gamepad: half stick, right trigger
  await page.evaluate(() => {
    window.buzz = 0;
    const b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
    window.fake = { connected: true, axes: [0, 0, 0, 0], buttons: b, vibrationActuator: { playEffect: () => { window.buzz++; return Promise.resolve(); } } };
    navigator.getGamepads = () => [window.fake];
    dispatchEvent(new Event('gamepadconnected'));
    b[7].value = 0.6; b[7].pressed = true;
  });
  await setSpeed(60); await wait(500);
  await page.evaluate(() => { window.fake.axes[0] = 0.5; }); await wait(400);
  console.log('pretend gamepad:', await page.evaluate(() => { const c = window.cutup.car; return `throttle ${c.throttle.toFixed(2)}, steer ${c.steerInput.toFixed(2)}`; }));
  await page.evaluate(() => { window.fake.axes[0] = 1; window.fake.buttons[0].pressed = true; }); await wait(1500);
  console.log('rumble calls during slide:', await page.evaluate(() => window.buzz));
}
if (mode === 'alive') {
  // Dense traffic while weaving: pictures plus a count of what drivers did.
  await page.evaluate(() => {
    const c = window.cutup; c.traffic.density = c.settings.density = 0.8; c.act('KeyT');
    const n = window.seen = { horns: 0, blinks: new Set(), brakes: new Set(), kinds: {} };
    const play = c.sound.play.bind(c.sound); c.sound.play = (t, ...a) => { if (t === 'horn') n.horns++; play(t, ...a); };
    setInterval(() => { const t = c.traffic; for (let i = 0; i < c.traffic.live.length; i++) if (t.live[i] && Math.abs(t.s[i] - c.car.pose.s) < 200) { if (t.lamp(i)) n.blinks.add(i); if (t.braking[i]) n.brakes.add(i); } }, 50);
  });
  await setSpeed(95); await autopilot(true, 105); await wait(4000); await shot('13-alive'); await wait(9000); await shot('14-alive');
  await page.evaluate(() => { const c = window.cutup, t = c.traffic, me = c.car.pose; let b = -1; for (let i = 0; i < c.traffic.live.length; i++) { const ds = t.s[i] - me.s; if (t.live[i] && t.kind[i] !== 1 && ds > 70 && ds < 260 && (b < 0 || ds < t.s[b] - me.s)) b = i; } if (b >= 0) { t.knocked[b] = 2; t.wreck[b] = 1; t.yaw[b] = 0.8; } });
  await wait(1800); await shot('15-wreck'); await key.press('KeyH'); await wait(400); await shot('16-keys-hidden');
  console.log(await page.evaluate(() => { const n = window.seen; const k = [0, 0, 0, 0, 0]; const t = window.cutup.traffic; for (let i = 0; i < c.traffic.live.length; i++) if (t.live[i]) k[t.kind[i]]++; return `horns ${n.horns}, blinked ${n.blinks.size}, braked ${n.brakes.size}, commuter/truck/speeder/nervous/distracted ${k.join('/')}`; }));
}
if (mode === 'crash') {
  // Staged crashes, photographed just after the hit and once everything has stopped.
  const stage = async (name, mph, d, npc, angle = 0) => {
    await page.evaluate(([mph, d, npc, angle]) => {
      const c = window.cutup, t = c.traffic; c.act('KeyR');
      t.density = 0.01; for (let i = 0; i < t.live.length; i++) { t.live[i] = 0; c.crash.release(i + 1); }
      const v = mph / 2.237, car = c.car; car.place(c.road, 300, d, v); const yaw = car.pose.yaw + angle; car.pose.yaw = car.prev.yaw = yaw; car.vx = Math.sin(yaw) * v; car.vz = -Math.cos(yaw) * v; c.rig.snap();
      npc.forEach((n, i) => { const tr = n.kind === 1; t.live[i] = 1; t.born[i]++; t.hurt[i] = t.wreck[i] = 0; t.kind[i] = n.kind ?? 0; t.s[i] = t.ps[i] = 300 + n.ahead; t.d[i] = t.pd[i] = n.d; t.lane[i] = t.goal[i] = Math.round(n.d / 3.7) + 2; t.speed[i] = t.cruise[i] = n.v; t.halfLen[i] = tr ? 4.6 : 2.3; t.halfWid[i] = tr ? 1.22 : 0.93; t.height[i] = tr ? 3.4 : 1.52; t.shade[i] = 0.5; t.signal[i] = 0; t.yaw[i] = t.pyaw[i] = 0; });
    }, [mph, d, npc, angle]);
    await page.waitForFunction(() => window.cutup.crash.count > 0 || window.cutup.car.hurt > 0, null, { timeout: 4000 }).catch(() => console.log('no contact'));
    await wait(450); await shot(`${name}-a`); await wait(3200); await shot(`${name}-b`);
    console.log('   ', await page.evaluate(() => { const c = window.cutup; return `hurt ${c.car.hurt.toFixed(2)} dead ${c.car.dead}; npc ${[...c.traffic.live].map((l, i) => l ? `${c.traffic.hurt[i].toFixed(2)}/${c.traffic.wreck[i]}` : '').filter(Boolean).join(' ')}; glass ${c.model.damage.panes.map((p) => p.state).join('')} parts off ${c.model.damage.parts.filter((p) => p.gone).map((p) => p.object.name).join(',')}`; }));
  };
  if (!(await page.evaluate(() => window.cutup.traffic.enabled))) await key.press('KeyT');
  await key.press('KeyH');
  await stage('c1-rear', 120, 0.7, [{ d: 0, ahead: 40, v: 27 }, { d: 3.7, ahead: 52, v: 26 }, { d: -3.7, ahead: 30, v: 27 }]);
  await stage('c2-wall', 100, 4, [], 0.6);
  await stage('c3-truck', 120, 0.4, [{ d: 0, ahead: 40, v: 23, kind: 1 }]);
  await key.press('KeyR'); await wait(700); await shot('c4-repaired');
}
if (mode === 'profile') {
  // where main-thread time goes: quiet driving, then a run of crashes in heavy traffic
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  const top = async (name, ms) => {
    await cdp.send('Profiler.start'); await wait(ms);
    const { profile } = await cdp.send('Profiler.stop');
    const self = new Map(), dt = profile.timeDeltas; const by = new Map(profile.nodes.map((n) => [n.id, n]));
    profile.samples.forEach((id, i) => { const c = by.get(id).callFrame; const k = `${c.functionName || '?'}:${c.lineNumber}:${c.columnNumber}`; self.set(k, (self.get(k) ?? 0) + dt[i] / 1000); });
    console.log(name, [...self].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${k} ${v.toFixed(0)}ms`).join(' | '));
  };
  await setSpeed(120); await autopilot(true, 130); await wait(800); await top('quiet', 5000);
  await key.press('KeyT'); await autopilot(false); await setSpeed(140); await key.down('KeyW'); await top('crashing', 7000);
}
if (mode === 'hits') {
  // frame times while crashing again and again in heavy traffic at speed
  await page.evaluate(() => { const c = window.cutup; c.act('KeyT'); });
  await key.down('KeyW');
  await page.evaluate(() => { const c = window.cutup, p = c.probe; window.slowFrames = []; let seen = 0, hits = 0, was = 0; p.n = p.g = 0; p.on = true;
    setInterval(() => { if (c.car.dead || c.car.speed < 8) c.act('KeyR'); }, 1500);
    const w = () => { while (seen < p.n) { if (p.dt[seen] > 20 || p.cpu[seen] > 12) window.slowFrames.push(`#${seen} ${p.dt[seen].toFixed(0)}ms cpu ${p.cpu[seen].toFixed(0)} bodies ${c.crash.count} crashes ${c.traffic.crashes}`); seen++; } requestAnimationFrame(w); }; w(); });
  for (let i = 0; i < 10; i++) { await setSpeed(130, (i % 5) * 3.7 - 7.4); await wait(2500); }
  console.log(await page.evaluate(() => { const p = window.cutup.probe; const s = Array.from(p.cpu.subarray(0, p.n)).sort((a, b) => a - b); return JSON.stringify({ frames: p.n, late: Array.from(p.dt.subarray(0, p.n)).filter((d) => d > 25).length, cpuMedian: s[p.n >> 1].toFixed(1), cpu99: s[Math.floor(p.n * 0.99)].toFixed(1), slow: window.slowFrames.slice(0, 25) }); }), JSON.stringify(await state()));
}
console.log(log.length ? 'CONSOLE:\n' + [...new Set(log)].join('\n') : 'console clean');
await browser.close();
await server.close();
process.exit(0);

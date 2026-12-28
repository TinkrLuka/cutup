// Pictures of the player's car in a hidden Chrome window. node tools/car.mjs [looks|rear|wheels|glass|crash|drift|repair|webgl]   (build first)
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const mode = process.argv[2] ?? 'looks';
mkdirSync('shots', { recursive: true });
const port = 5500 + Math.floor(Math.random() * 90);
const server = await preview({ preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 1 });
const log = [];
page.on('console', (m) => { if (m.type() !== 'log' && m.type() !== 'info') log.push(m.text().slice(0, 400)); });
page.on('pageerror', (e) => log.push(String(e).slice(0, 400)));
const wait = (ms, v) => new Promise((r) => setTimeout(() => r(v), ms));
const shot = (n) => page.screenshot({ path: `shots/${n}.png` });
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${port}/?test${mode === 'webgl' ? '&webgl' : ''}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 25000 }).catch(async (e) => { console.log(String(e).slice(0, 80), log.join('\n'), await Promise.race([page.evaluate(() => document.body.innerText.slice(0, 300) + ' ' + performance.getEntriesByType('resource').map((r) => r.name.split('/').pop() + ':' + Math.round(r.duration)).join(' ')), wait(4000, 'page is stuck')])); await browser.close(); process.exit(1); });
console.log('ready in', Date.now() - t0, 'ms', await page.evaluate(() => window.cutup.backend));
await page.waitForTimeout(400);
/** Freeze the game and look at the car from anywhere: metres from the car, +x right, -z ahead. */
const from = async (name, eye, at, fov = 32) => {
  await page.evaluate(async ([eye, at, fov]) => {
    const { renderer, camera, scene, model } = window.cutup;
    window.loop ??= renderer.getAnimationLoop?.() ?? null;
    renderer.setAnimationLoop(null);
    const V = camera.position.constructor;
    const e = model.root.localToWorld(new V(...eye)), a = model.root.localToWorld(new V(...at));
    camera.up.set(0, 1, 0); camera.rotation.order = 'XYZ'; camera.position.copy(e); camera.lookAt(a); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.render(scene, camera);
    await new Promise(requestAnimationFrame);
  }, [eye, at, fov]);
  await shot(name);
};
const VIEWS = { front: [[-3.4, 1.35, -5.2], [0, 0.5, 0]], side: [[-7, 1.1, 0], [0, 0.55, 0]], rear: [[3.6, 1.5, 5.2], [0, 0.55, 0]], wheel: [[-2.6, 0.6, -2.2], [-0.85, 0.32, -1.2]] };
if (mode === 'looks' || mode === 'webgl') {
  await page.keyboard.press('KeyT');
  await shot('r-chase');
  await page.keyboard.down('KeyS'); await page.waitForTimeout(120); await page.keyboard.up('KeyS');
  await page.evaluate(() => { document.querySelectorAll('body > :not(canvas)').forEach((e) => { e.style.visibility = 'hidden'; }); });
  for (const [n, [e, a]] of Object.entries(VIEWS)) await from(`r-${n}`, e, a);
}
if (mode === 'crash') {
  const hit = (mph) => page.evaluate((mph) => {
    const { sim, car, traffic: t, crash, model, rig, road } = window.cutup;
    sim.reset(0); model.damage.repair();
    for (let i = 0; i < t.live.length; i++) { t.live[i] = 0; crash.release(i + 1); }
    t.density = 0.031;
    const s = car.pose.s; car.place(road, s, 0.5, mph / 2.237); rig.snap();
    t.live[0] = 1; t.kind[0] = 0; t.s[0] = t.ps[0] = s + 25; t.d[0] = t.pd[0] = 0; t.lane[0] = t.goal[0] = 2; t.speed[0] = t.cruise[0] = 24; t.halfLen[0] = 2.3; t.halfWid[0] = 0.92; t.height[0] = 1.5; t.hurt[0] = t.wreck[0] = 0; t.yaw[0] = 0; t.timer0();
  }, mph);
  const say = async (n) => console.log(n, await page.evaluate(() => { const { model, car } = window.cutup; const d = model.damage; return JSON.stringify({ hurt: +car.hurt.toFixed(2), bend: +d.deepest.toFixed(2), lost: d.parts.filter((p) => p.gone).map((p) => p.object.name), wheels: d.wheels.filter((w) => w.gone).length, glass: d.panes.map((p) => p.state).join(''), vertices: d.vertices }); }));
  await hit(95); await page.waitForTimeout(2300); await shot('x-light-chase'); await say('95 mph into 54');
  await hit(145); await page.waitForTimeout(350); await shot('x-hard-now'); await page.waitForTimeout(250); await shot('x-hard-then'); await page.waitForTimeout(2600); await shot('x-hard-chase'); await say('145 mph into 54');
  await page.keyboard.press('KeyR'); await page.waitForTimeout(500); await shot('x-repaired'); await say('after R');
  await hit(145); await page.waitForTimeout(3000);
  await from('x-hard-front', [-3.2, 1.6, -5], [0, 0.5, -0.4], 34); await from('x-hard-side', [-6.5, 1.3, 0], [0, 0.55, 0]);
}
if (mode === 'glass') {
  // each window up close: whole, lightly hit, hard hit. Hits are metres from the car, +x right, -z ahead.
  await page.evaluate(() => { const c = window.cutup; if (c.traffic.enabled) c.act('KeyT'); document.querySelectorAll('body > :not(canvas)').forEach((e) => { e.style.visibility = 'hidden'; }); });
  const only = process.argv[3];
  const SHOTS = {
    windshield: [[-0.9, 1.75, -2.6], [0, 0.95, -0.35], 34, [-0.25, 0.95, -0.4, 0, -0.3, 1]],
    side: [[-2.9, 1.25, -0.3], [-0.65, 0.95, 0.25], 26, [-0.75, 1, 0.2, 1, 0, 0]],
    rear: [[1, 1.75, 3.2], [0, 1, 1], 28, [0.3, 1.05, 1.1, 0, -0.3, -1]],
    'side-soft': [[-2.4, 1.15, 0], [-0.68, 0.98, 0.15], 26, [-0.75, 1, 0.2, 1, 0, 0]],
    'close-ws': [[-0.75, 1.55, -1.75], [-0.1, 0.98, -0.35], 34, [-0.25, 0.95, -0.4, 0, -0.3, 1]],
    lamp: [[-1.9, 0.95, -3.2], [-0.62, 0.6, -1.8], 22, [-0.65, 0.6, -1.95, 0, 0, 1]],
  };
  const step = (ms) => page.evaluate(async (ms) => { const { model, effects, camera } = window.cutup; for (let t = 0; t < ms; t += 16) { model.damage.update(50); model.glass?.update(0.016); effects.update(0.016, camera); } }, ms);
  for (const [n, [eye, at, fov, h]] of Object.entries(SHOTS)) {
    if (only && !n.startsWith(only)) continue;
    await page.evaluate(() => { window.cutup.model.damage.repair(); window.cutup.effects.clear(); });
    await from(`g-${n}-0`, eye, at, fov);
    for (const [k, strength, ms] of (n === 'side-soft' ? [['light', 8.4, 1500], ['hard', 3, 60], ['after', 0, 1500]] : n === 'lamp' ? [['light', 4, 900], ['hard', 5, 60], ['after', 0, 1500]] : [['light', 3.2, 900], ['hard', 14, 60], ['after', 0, 1500]])) {
      await page.evaluate(([h, strength]) => { if (strength) window.cutup.model.damage.hit(...h, strength, 0.2); }, [h, strength]);
      await step(ms); await from(`g-${n}-${k}`, eye, at, fov);
    }
  }
}
if (mode === 'repair') {
  console.log('slowest frame around hit and repair, 5 rounds:', await page.evaluate(async () => {
    const c = window.cutup, out = []; if (c.traffic.enabled) c.act('KeyT');
    for (let r = 0; r < 5; r++) {
      let last = 0, hit = 0, fix = 0;
      for (let i = 0; i < 100; i++) {
        const t = await new Promise(requestAnimationFrame);
        if (last) { if (i <= 50) hit = Math.max(hit, t - last); else fix = Math.max(fix, t - last); }
        last = t;
        if (i === 10) c.model.damage.hit(0.3, 0.6, -2.2, 0, 0, 1, 28, 3);
        if (i === 50) c.act('KeyR');
      }
      out.push(`${hit.toFixed(0)}/${fix.toFixed(0)} ms`);
    }
    return out.join(', ');
  }));
}
if (mode === 'rear') {
  // the back of the car, from the same spots as the photos and as you see it when driving
  await page.evaluate(() => { const c = window.cutup; if (c.traffic.enabled) c.act('KeyT'); document.querySelectorAll('body > :not(canvas)').forEach((e) => { e.style.visibility = 'hidden'; }); });
  await page.keyboard.down('KeyW'); await wait(2500); await shot('b-chase'); await page.keyboard.up('KeyW');
  await from('b-straight', [0, 1.45, 7.6], [0, 0.62, 0], 22);
  await from('b-angle', [2.9, 1.25, 5.4], [0.25, 0.6, 1.2], 26);
  await from('b-close', [1.5, 1, 4.1], [0.45, 0.6, 2], 30);
  await page.evaluate(() => { const c = window.cutup; c.model.brakeLamp.emissiveIntensity = c.model.brakeGlow[1]; });
  await from('b-brake', [0, 1.45, 7.6], [0, 0.62, 0], 22);
}
if (mode === 'drift') {
  await page.evaluate(() => { const c = window.cutup; if (c.traffic.enabled) c.act('KeyT'); c.act('KeyQ'); c.act('KeyH'); c.car.place(c.road, 300, -7, 70 / 2.237); c.rig.snap(); });
  const k = page.keyboard;
  await k.down('KeyW'); await k.down('KeyD'); await wait(120); await k.down('Space'); await wait(300); await k.up('Space');
  for (let i = 0; i < 4; i++) { await wait(160); await shot(`d-${i}`); console.log(i, await page.evaluate(() => { const c = window.cutup.car; return `${(c.speed * 2.237).toFixed(0)} mph, sliding ${(c.beta * 57.3).toFixed(0)} deg, d ${c.pose.d.toFixed(1)}, hurt ${c.hurt.toFixed(2)}`; })); }
}
if (mode === 'wheels') {
  // road wheels from the side and from behind: slow, fast, locked, full steer while leaning
  await page.evaluate(() => { const c = window.cutup; if (c.traffic.enabled) c.act('KeyT'); document.querySelectorAll('body > :not(canvas)').forEach((e) => { e.style.visibility = 'hidden'; }); });
  const go = async (name, mph, steer, brakes, ms, eye, at, fov) => {
    await page.reload(); await page.waitForFunction(() => window.cutup); await page.evaluate(() => { const c = window.cutup; if (c.traffic.enabled) c.act('KeyT'); c.act('KeyH'); });
    await page.evaluate((mph) => { const c = window.cutup; c.car.place(c.road, 300, 0, mph / 2.237); c.rig.snap(); }, mph);
    if (steer) await page.keyboard.down(steer); if (brakes) await page.keyboard.down('Space'); else await page.keyboard.down('KeyW');
    await wait(ms); if (!eye) await shot(`w-${name}`); else await from(`w-${name}`, eye, at, fov);
    console.log(name, await page.evaluate(() => { const c = window.cutup.car; return `${(c.speed * 2.237).toFixed(0)} mph, wheel surfaces ${[...c.wheelW].map((w) => (w * c.spec.wheelRadius * 2.237).toFixed(0)).join(' ')} mph, steer ${(c.pose.steer * 57.3).toFixed(0)}, lean ${(c.pose.roll * 57.3).toFixed(1)}, pitch ${(c.pose.pitch * 57.3).toFixed(1)}, heave ${c.pose.heave.toFixed(3)}`; }));
    for (const k of ['KeyA', 'KeyD', 'Space', 'KeyW']) await page.keyboard.up(k);
  };
  const side = [[-4.6, 0.75, 0.2], [0, 0.55, 0], 40];
  await go('slow', 8, '', 0, 200, ...side); await go('fast', 110, '', 0, 300, ...side); await go('locked', 70, '', 1, 350, ...side);
  await go('steer', 6, 'KeyD', 0, 700, [-2.8, 0.8, -3.6], [-0.3, 0.45, -1.1], 34);
  await go('lean', 75, 'KeyD', 0, 900, [-3.6, 0.7, 0.2], [0, 0.5, 0.1], 46); await go('lean-chase', 75, 'KeyD', 0, 900);
}
console.log(log.length ? log.join('\n') : 'console clean');
await browser.close(); await server.close(); process.exit(0);

// Film strips and close-ups of crashes on the Tokyo map, in a hidden Chrome. Needs `npx vite build` first.
// node tools/crash.mjs [out name] [scene ...]      OUT=dist-other picks another build
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [tag = 'now', ...only] = process.argv.slice(2);
mkdirSync('shots', { recursive: true });
const port = 5800 + Math.floor(Math.random() * 90);
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 710 }, deviceScaleFactor: 1 });
const log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 700)}`); });
page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 700)}`));
await page.goto(`http://127.0.0.1:${port}/?test&map=${process.env.MAP ?? 'tokyo'}&scale=1.5`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {});
if (log.length) console.log([...new Set(log)].slice(0, 5).join('\n'));
await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
await page.evaluate(() => {
  const c = window.cutup, { renderer, traffic: t, crash, car, road, sim } = c, loop = renderer.getAnimationLoop();
  renderer.setAnimationLoop(null);
  let now = performance.now() + 1000;
  /** run the game for some pictures of 1/60 s */
  c.gone = (off) => { for (const o of [c.model.body, ...c.model.wheels]) o.visible = !off; };
  c.run = async (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; loop(now); if (i % 6 === 5) await new Promise(requestAnimationFrame); } await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); };
  const SIZE = [[2.27, 0.88, 1.46], [2, 0.85, 1.53], [2.35, 0.87, 1.86], [3.2, 1.06, 2.9], [4.6, 1.23, 3.5], [2.3475, 0.8475, 1.525], [1.6975, 0.7375, 1.79], [2.18, 0.8475, 1.46]];
  /** my car at metre s, others as [ahead, across, mph, kind, yaw in degrees] */
  c.stage = (s, d, mph, others, yaw = 0) => {
    if (car.dead || car.hurt) c.act('KeyR');
    c.eye = null; c.gone(false); c.tokyo.shutter.value = 0.5; t.setEnabled(false, car); car.place(road, s, d, mph / 2.237); t.density = 0; t.setEnabled(true, car); t.live.fill(0);
    for (let i = 0; i < crash.slots; i++) crash.release(i);
    c.model.damage.repair(); c.effects.clear(); c.model.glass?.clear();
    if (yaw) { const p = car.pose, v = mph / 2.237; p.yaw += yaw / 57.3; car.prev.yaw = p.yaw; car.vx = Math.sin(p.yaw) * v; car.vz = -Math.cos(p.yaw) * v; car.refresh(); }
    others.forEach(([ahead, across, m, kind = 0, turn = 0], i) => {
      const [l, w, h] = SIZE[kind];
      t.live[i] = 1; t.model[i] = kind > 4 ? kind - 4 : 0; t.kind[i] = kind === 4 ? 1 : 0; t.s[i] = t.ps[i] = s + ahead + 2.32 + l; t.d[i] = t.pd[i] = across; t.speed[i] = m / 2.237; t.cruise[i] = m / 2.237 || 0.01;
      t.halfLen[i] = l; t.halfWid[i] = w; t.height[i] = h; t.hurt[i] = t.wreck[i] = 0; t.yaw[i] = t.pyaw[i] = turn / 57.3; t.born[i] = (window.births = (window.births ?? 0) + 7.3); t.lane[i] = t.goal[i] = 1; t.timer0();
      for (let k = 0; k < 200 && c.trafficMesh.colour(t, i, kind)[0] < 0.5; k++) t.born[i] += 0.37; // light paint shows the shape
    });
    c.rig.snap();
  };
  /** free camera: [along, across, up] from my car or from traffic car n, looking at it */
  c.look = (n, at, to, fov = 34) => {
    c.tokyo.shutter.value = at ? 0 : 0.5; c.gone(n >= 0);
    const s = n < 0 ? car.pose.s : t.s[n], d = n < 0 ? car.pose.d : t.d[n];
    c.eye = at ? { at: [s + at[0], Math.max(-5.6, Math.min(5.6, d + at[1])), at[2]], to: [s + to[0], d + to[1], to[2]], fov } : null;
  };
  /** after a crash: stand still under a street lamp, alone, to be looked at */
  c.park = (n, at = 2133) => {
    if (n < 0) { t.live.fill(0); for (let i = 0; i < crash.slots; i++) crash.release(i); car.place(road, at, 0, 0); car.dead = true; }
    else { crash.release(0); crash.release(n + 1); for (let i = 0; i < t.live.length; i++) if (i !== n) t.live[i] = 0; car.place(road, at - 14, 3.4, 0); t.s[n] = t.ps[n] = at; t.d[n] = t.pd[n] = 0; t.yaw[n] = t.pyaw[n] = 0; t.speed[n] = t.cruise[n] = 0; t.wreck[n] = 3; t.dive[n] = t.lean[n] = 0; }
  };
  c.say = () => { const p = c.model.damage; return `marks ${c.model.marks?.total ?? 0} me ${(car.speed * 2.237).toFixed(0)} mph hurt ${car.hurt.toFixed(2)} bend ${p.deepest.toFixed(2)} lost [${p.parts.filter((x) => x.gone).map((x) => x.object.name)}] | ` + c.trafficMesh.copies.filter((x) => x.owner >= 0).map((x) => `car ${x.owner}: ${(t.speed[x.owner] * 2.237).toFixed(0)} mph tint ${x.ride?.values[2].x.toFixed(2)}/${c.trafficMesh.colour(t, x.owner, x.kind)[0]} hurt ${t.hurt[x.owner].toFixed(2)} bend ${x.damage.deepest.toFixed(2)} lost [${x.damage.parts.filter((y) => y.gone).map((y) => y.object.name)}] glass ${x.damage.panes.map((y) => y.state).join('')}`).join(' | '); };
});
const tiles = [];
const snap = async () => { tiles.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')); };
const sheet = async (name, cols, wide = 640) => {
  const url = await page.evaluate(async ([list, cols, wide]) => {
    const g = document.createElement('canvas').getContext('2d'), pics = await Promise.all(list.map(async (b) => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b)).blob()))), h = Math.round((wide * pics[0].height) / pics[0].width);
    g.canvas.width = cols * wide; g.canvas.height = Math.ceil(pics.length / cols) * h; g.imageSmoothingQuality = 'high';
    pics.forEach((p, i) => g.drawImage(p, (i % cols) * wide, Math.floor(i / cols) * h, wide - 3, h - 3));
    return g.canvas.toDataURL('image/jpeg', 0.9);
  }, [tiles, cols, wide]);
  writeFileSync(`shots/${tag}-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64')); tiles.length = 0;
};
const stage = (...a) => page.evaluate((a) => window.cutup.stage(...a), a), run = (n) => page.evaluate((n) => window.cutup.run(n), n);
const look = async (...a) => { await page.evaluate((a) => window.cutup.look(...a), a); await run(1); await snap(); };
const say = async (n) => console.log(n, '|', await page.evaluate(() => window.cutup.say()));
const film = async (first, every, count) => { await run(first); for (let i = 0; i < count; i++) { await snap(); await run(every); } };
const S = 2125; // straight, going down 7 percent
const SCENES = {
  // every everyday car from behind, whole and with a bent rear corner
  async tails() {
    for (const k of process.env.KIND ? [Number(process.env.KIND)] : [0, 1, 2, 3, 4, 5, 6, 7]) for (const hit of [0, 1, 2]) {
      await stage(S, 3.4, 40, [[6, 0, 40, k]]); await run(4);
      const l = [2.27, 2, 2.35, 3.2, 4.6, 2.35, 1.7, 2.18][k], w = [0.88, 0.85, 0.87, 1.06, 1.23, 0.85, 0.74, 0.85][k];
      if (hit) await page.evaluate(([l, w, hit]) => { const c = window.cutup, t = c.traffic, r = c.road, p = r.at(t.s[0], { x: 0, z: 0, psi: 0, k: 0 }), f = [Math.sin(p.psi), -Math.cos(p.psi)], q = [Math.cos(p.psi), Math.sin(p.psi)], x = p.x + q[0] * t.d[0] - f[0] * l + q[0] * w * 0.8, z = p.z + q[1] * t.d[0] - f[1] * l + q[1] * w * 0.8;
        c.crash.begin(); c.crash.dent(1, p.x + q[0] * t.d[0], p.z + q[1] * t.d[0], p.psi, x, 0.7, z, f[0] * 0.9 - q[0] * 0.4, f[1] * 0.9 - q[1] * 0.4, hit * 5, 0.8, 0, 0, 0); }, [l, w, hit]);
      if (hit) await run(40);
      await page.evaluate(() => window.cutup.park(0)); await run(30);
      await look(0, [-l - 3.2, 2.6, 1.5], [-l + 0.5, 0.4, 1], 30);
    }
    await sheet('tails', 3, 800);
  },
  // standing still with an angry driver behind: the charge, looking back, then from behind
  async charge() {
    await stage(S, 0.4, 0, [[-75, 0, 0, 0]]); await page.evaluate(() => { const t = window.cutup.traffic; t.hot[0] = 1; t.enrage(0, 3); });
    await run(150); await page.keyboard.down('b');
    for (let i = 0; i < 6; i++) { await run(24); if (await page.evaluate(() => window.cutup.crash.active[0])) break; await snap(); }
    await page.keyboard.up('b'); for (let i = 0; i < 60 && !(await page.evaluate(() => window.cutup.crash.active[0])); i++) await run(3);
    for (let i = 0; i < 6; i++) { await run(12); await snap(); } await run(150); await snap(); console.log(await page.evaluate(() => JSON.stringify({ dead: window.cutup.car.dead, up: window.cutup.crash.upright[0], hurt: window.cutup.car.hurt })));
    await sheet('charge', 4, 640);
  },
  // the devil sign: calm and angry, close and from the driver's seat
  async sign() {
    const hot = (rage) => page.evaluate((rage) => { const t = window.cutup.traffic; t.hot[0] = 1; t.level[0] = 2; if (rage) t.enrage(0, 2); }, rage);
    for (const k of [0, 2]) for (const rage of [0, 1]) { await stage(S, 3.4, 40, [[6, 0, 40, k]]); await hot(rage); await run(8); await look(0, rage ? [-4.6, 1.5, 2] : [4.4, 1.6, 2], [0, 0, 1.3], 34); }
    await stage(S, 0.4, 45, [[9, 3.4, 45, 0], [22, 0, 45, 1], [40, 3.4, 45, 2]]); await hot(0); await run(12); await snap();
    await stage(S, 0.4, 45, [[-15, 0, 45, 0], [22, 0, 45, 1]]); await hot(1); await run(12); await page.keyboard.down('b'); await run(3); await snap(); await page.keyboard.up('b');
    await sheet('sign', 2, 960);
  },
  // the view while B is held, chase and hood
  async behind() {
    for (const mode of ['chase', 'hood']) for (const b of [false, true]) {
      await stage(S, 0.4, 60, [[-14, 0, 60, 0], [-22, -3.4, 60, 2], [12, 3.4, 60, 1]]); await page.evaluate((m) => { window.cutup.rig.mode = m; }, mode); await run(20);
      if (b) await page.keyboard.down('b'); await run(3); await snap(); if (b) await page.keyboard.up('b');
    }
    await page.evaluate(() => { window.cutup.rig.mode = 'chase'; }); await sheet('behind', 2, 900);
  },
  // point 3 and 4: the car in front after 5, 10, 20, 40 mph faster
  async others() {
    for (const [kind, k] of process.env.KIND ? [['kind' + process.env.KIND, Number(process.env.KIND)]] : [['sedan', 0], ['minivan', 2]]) {
      for (const dv of [5, 10, 20, 40]) {
        await stage(S, 0.2, 40 + dv, [[2.5, 0, 40, k]]); await run(Math.round(60 * Math.max(1.6, 3.2 / (dv / 2.237) + 0.8)));
        await page.evaluate(() => window.cutup.park(0)); await run(30);
        await look(0, [-6.2, 2.6, 1.9], [-0.6, 0, 0.7], 36); await look(0, [-6, 0, 1.2], [0, 0, 0.8], 30); await look(0, [-4.2, -4, 1.4], [-0.8, 0, 0.7], 34); await say(`${kind} +${dv}`);
      }
      await sheet(`others-${kind}`, 3);
    }
  },
  // point 1: my own car after a light bump, a side scrape, and a run of hits
  async mine() {
    const views = async (side = 1) => { await run(1); await page.evaluate(() => { window.cutup.look(-1, null); }); await run(1); await snap(); await page.evaluate(() => window.cutup.park(-1, 2149)); await run(30); await look(-1, [4.3, 2.4 * side, 1.3], [0.9, 0, 0.5], 32); await look(-1, [3.9, 0, 1.1], [1.6, 0, 0.5], 34); await look(-1, [-4.4, 3.2 * side, 1.4], [-0.4, 0, 0.5], 32); };
    await stage(S, 0.4, 52, [[2.5, 0, 40, 0]]); await run(100); await views(); await say('bump +12');
    await stage(S, 0.4, 70, [[2.5, 0, 40, 0]]); await run(110); await views(); await say('hit +30');
    await stage(S, 3.4, 75, [], 9); await run(80); await views(); await say('wall scrape');
    await stage(S, -1.6, 66, [[-3.4, 0.9, 56, 2]], 7); await run(80); await views(); await say('side swipe');
    await sheet('mine', 4, 900);
  },
  // a light side swipe, seen from the touched side
  async swipe() {
    await stage(S, -1.6, 66, [[-3.4, 0.9, 56, 2]], 7);
    await page.evaluate(() => { const c = window.cutup; window.st = []; const m = c.model.marks, a = m.add; m.add = function (...x) { if (window.st.length < 14) window.st.push([x[0], +x[1].toFixed(1), +x[2].toFixed(1), x[6], +x[5].toFixed(2), +x[4].toFixed(2)].join('/')); return a.apply(this, x); }; });
    await run(80); console.log(await page.evaluate(() => window.st.join('  '))); await say('swipe');
    await page.evaluate(() => window.cutup.park(-1, 2149)); await run(30); await look(-1, [2.4, 4, 1.1], [0, 0, 0.5], 46); await look(-1, [-3.6, 3, 1.3], [-0.6, 0, 0.5], 34); await sheet('swipe', 2, 960);
  },
  // turn signals and hazards on the everyday cars
  async signals() {
    for (const k of [0, 1, 2, 3, 4]) {
      await stage(S, 3.4, 40, [[6, 0, 40, k]]); await page.evaluate(() => { const t = window.cutup.traffic; t.signal[0] = -1; t.goal[0] = 0; t.timer[0] = 99; });
      for (let i = 0; i < 12; i++) { await run(4); if (await page.evaluate((k) => { const f = window.cutup.trafficMesh.fleet[k]; for (let n = 0; n < f.mesh.count; n++) if (f.ride.data[1].array[n * 4 + 3]) return true; return false; }, k)) break; }
      await look(0, [-5.5, -2, 1.5], [0, 0, 0.8], 36);
    }
    await stage(S, 0.2, 60, [[2.5, 0, 40, 0]]); await run(150); await page.evaluate(() => { window.cutup.traffic.wreck[0] = 1; }); for (let i = 0; i < 9; i++) { await run(5); if (await page.evaluate(() => window.cutup.trafficMesh.copies.some((c) => c.owner === 0 && c.ride.values[1].w))) break; } await look(0, [-5.5, -2, 1.5], [0, 0, 0.8], 36);
    await sheet('signals', 3, 760);
  },
  // point 2: what happens to a bumper
  async bumper() {
    await stage(S, 0.5, 92, [[6, 0, 40, 0]]); await film(8, 9, 12); await sheet('bumper-chase', 4, 560); await say('bumper');
    await stage(S, 0.5, 92, [[6, 0, 40, 0]]); await run(20);
    for (let i = 0; i < 12; i++) { // stand by the road where the loose part is
      const p = await page.evaluate(() => { const c = window.cutup, o = c.effects.loose?.() ?? c.effects.chunks.filter((x) => x.on).map((x) => x.object); let best = null; for (const x of o) { x.updateMatrixWorld(true); const b = new c.scene.children[0].constructor(); void b; const g = []; x.traverse((m) => { if (m.isMesh) g.push(m); }); if (!g.length) continue; const v = c.camera.position.clone().set(0, 0, 0); let n = 0; for (const m of g) { m.geometry.computeBoundingBox(); const a = m.geometry.boundingBox.getCenter(c.camera.position.clone()); m.localToWorld(a); v.add(a); n++; } v.multiplyScalar(1 / n); if (!best || g.length > best.n || /bumper/.test(x.name)) best = { n: g.length, name: x.name, x: v.x, y: v.y, z: v.z }; } if (!best) return null; const r = { s: 0, d: 0, k: 0, psi: 0 }, q = c.road.project(best.x, best.z, c.car.pose.s, r) ?? r; return { ...best, s: (q.s ?? r.s), d: (q.d ?? r.d), h: c.road.height(c.car.pose.s) }; });
      if (p) { await page.evaluate((p) => { const across = p.d > 0 ? -3.4 : 3.4; window.cutup.tokyo.shutter.value = 0; window.cutup.eye = { at: [p.s - 3.5, p.d + across, 1.5], to: [p.s, p.d, 0.4], fov: 46 }; }, p); if (i === 0 || i === 11) console.log('part', JSON.stringify(p)); }
      await run(1); await snap(); await run(i < 6 ? 7 : 20);
    }
    await sheet('bumper-side', 4, 560);
  },
  // a van shoved into the side wall in a bend, rear corner first
  async van() {
    const from = await page.evaluate(() => { const r = window.cutup.road, p = { x: 0, z: 0, psi: 0, k: 0 }; const [a, b] = r.parts?.highway ?? [600, 3000]; let best = 0, at = 0; for (let s = a + 60; s < b - 200; s += 5) { const k = Math.abs(r.at(s, p).k); if (k > best && r.edge(s, 1) > 5) { best = k; at = s; } } console.log('bend', at, best); return at; });
    for (const [side, dv, turn] of [[1, 35, -28], [1, 60, -28], [-1, 45, 35], [1, 45, -60]]) {
      await stage(from - 10, side * 2.6, 40 + dv, [[3, side * 3.9, 40, 2, side * turn * (side > 0 ? 1 : -1)]], side * 6);
      let most = -9; const worst = () => page.evaluate(() => { const c = window.cutup, m = c.trafficMesh, t = c.traffic, k = m.copies.find((x) => x.owner === 0); if (!k) return null; k.root.updateMatrixWorld(true); const v = c.camera.position.clone(), o = { s: 0, d: 0 }; let far = -9; for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0.3, 1]) { v.set(x * k.size.x / 2, y, z * k.size.z / 2); k.root.localToWorld(v); c.road.project(v.x + c.origin().ox, v.z + c.origin().oz, t.s[0], o); far = Math.max(far, Math.abs(o.d) - c.road.edge(o.s, Math.sign(o.d))); } return far; });
      for (let i = 0; i < 16; i++) { await run(5); most = Math.max(most, (await worst()) ?? -9); if (i === 3) await snap(); }
      await run(200); console.log(`van side ${side} +${dv}: on the way ${(most * 100).toFixed(0)} cm past the wall, at rest ${((await worst()) * 100).toFixed(0)} cm`);
      await look(0, [-6.5, -side * 5, 1.9], [-0.4, 0, 0.8], 36); await look(0, [-5.5, -side * 1, 1.6], [0, 0, 0.8], 34); await say('van');
    }
    await sheet('van', 3, 800);
  },
  // point 5: typical crashes from the driver's seat behind the car
  async films() {
    await stage(S, 0.3, 55, [[3, 0, 40, 1]]); await film(4, 7, 8); await say('rear small'); await sheet('film-rear-small', 4, 560);
    await stage(S, 0.6, 100, [[8, 0, 45, 0]]); await film(8, 7, 12); await say('rear big'); await sheet('film-rear-big', 4, 560);
    await stage(S, -1.6, 66, [[-3.4, 0.9, 56, 2]], 7); await film(6, 8, 8); await say('side swipe'); await sheet('film-side', 4, 560);
    await stage(S, 1, 75, [], 24); await film(6, 8, 12); await say('wall'); await sheet('film-wall', 4, 560);
    await stage(S, 0.5, 95, [[10, 0, 30, 0], [11, -3.4, 32, 2], [19, 0.6, 28, 3], [20, 3.2, 30, 1], [28, -1, 25, 1]]); await film(10, 9, 12); await say('pile'); await sheet('film-pile', 4, 560);
  },
};
if (process.env.SHEET) { await stage(S, 0.4, 70, [[2.5, 0, 40, 0]]); await run(110); const r = await page.evaluate(async () => { const c = window.cutup, t = c.model.sheet, w = t.width, h = t.height, d = await c.renderer.readRenderTargetPixelsAsync(t, 0, 0, w, h), g = document.createElement('canvas').getContext('2d'); g.canvas.width = w; g.canvas.height = h; const i = g.createImageData(w, h), row = d.length / h; for (let y = 0; y < h; y++) for (let x = 0; x < w * 4; x++) i.data[y * w * 4 + x] = x % 4 === 3 ? 255 : d[y * row + x] * 2; g.putImageData(i, 0, 0); return [c.model.marks.total, g.canvas.toDataURL('image/jpeg').split(',')[1]]; }); console.log('strokes', r[0]); writeFileSync('shots/sheet.jpg', Buffer.from(r[1], 'base64')); }
for (const [n, f] of Object.entries(SCENES)) if (!only.length || only.includes(n)) { const t = Date.now(); await f(); console.log(n, 'took', ((Date.now() - t) / 1000).toFixed(0), 's'); }
console.log(log.length ? [...new Set(log)].slice(0, 6).join('\n') : 'console clean');
await browser.close(); await server.close?.(); process.exit(0);

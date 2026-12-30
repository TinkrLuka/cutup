// The same car, spot, light and eye in both games, side by side.
//   node tools/cars/compare.mjs <views.json> <folder>      with tools/cars/browser.mjs hold running it takes seconds
// A view: { name, car: "rx7" | "cop", eye: [x,y,z], to: [x,y,z], fov, player: { place in the player numbers: value } }, eye and to in metres seen from the car.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { open, root } from './browser.mjs';
const [from, out, only] = process.argv.slice(2), views = JSON.parse(readFileSync(from)).filter((v) => !only || v.name.includes(only)); mkdirSync(out, { recursive: true }); const list = resolve(out, 'views.json'); writeFileSync(list, JSON.stringify(views));
const { page, close } = await open(), b64 = (f) => readFileSync(f).toString('base64');
const letters = Object.fromEntries([['banner', 'banner'], ['seat', 'seat'], ['spoke', 'spoke'], ['veil', 'bumper'], ['badge', 'badge'], ['nos', 'nos']].map(([k, f]) => [k, 'data:image/png;base64,' + b64(`${root}../game/carlook/pictures/mine-${f}.png`)]));
await page.evaluate(async (letters) => { // the car wears this game's own writing in both pictures
  if (window.lettered) return; window.lettered = true; const seen = new Set();
  const wait = []; window.cars.rx7.root.traverse((o) => { const m = o.material; if (!m) return; for (const v of [m.map, m.emissiveMap, ...Object.values(m)]) { const t = v?.isTexture ? v : v?.value?.isTexture ? v.value : null; if (!t || seen.has(t)) continue; seen.add(t); const k = /\/tex\/(\w+)\.webp/.exec(t.image?.src ?? '')?.[1]; if (!letters[k]) continue; const i = new Image(); i.src = letters[k]; wait.push(i.decode().then(() => { t.image = i; t.needsUpdate = true; })); } }); await Promise.all(wait); console.log(wait.length);
}, letters);
/** other cars at given places: { s, d, model, kind, high, long, wide, born, lamp, braking, hurt, wreck, flash, level, hot }, s counted from your car. Gives the rows the native game gets */
const crowd = (v) => page.evaluate((v) => {
  const { traffic, road, view, THREE, camera, flat, light, cars } = window, N = 130, A = () => new Float32Array(N), t = { enabled: true, streets: { clock: 0, bay: new Int16Array(N).fill(-1) }, rows: v.cars };
  for (const k of ['live', 's', 'ps', 'd', 'pd', 'yaw', 'pyaw', 'lean', 'dive', 'kind', 'halfLen', 'halfWid', 'height', 'model', 'born', 'braking', 'hurt', 'wreck', 'flash', 'level', 'rage', 'mode', 'hot', 'shade']) t[k] = A(); t.s = new Float64Array(N); t.ps = new Float64Array(N); t.lamp = (i) => v.cars[i]?.lamp ?? 0;
  const me = road.at(view.s, { x: 0, z: 0, psi: 0, k: 0 }), pose = { x: me.x, z: me.z }, rise = (s, d, x, z, out) => { const sn = Math.sin(me.psi), cs = Math.cos(me.psi), dx = x - pose.x, dz = z - pose.z, sl = road.slope(view.s), b = road.bank(view.s); out.up = road.height(s) + road.bank(s) * d - road.height(view.s) - sl * (dx * sn - dz * cs) - b * (dx * cs + dz * sn); out.steep = road.slope(s) - sl; };
  traffic.rise = rise; const rows = new Array(N * 24).fill(0), out = {}, p = { x: 0, z: 0, psi: 0, k: 0 };
  v.cars.forEach((c, i) => {
    t.live[i] = 1; t.s[i] = t.ps[i] = view.s + c.s; t.d[i] = t.pd[i] = c.d; t.model[i] = c.model ?? 0; t.kind[i] = c.kind ?? 0; t.height[i] = c.high; t.halfLen[i] = c.long / 2; t.halfWid[i] = c.wide / 2; t.born[i] = c.born ?? i; t.braking[i] = c.braking ?? 0; t.wreck[i] = c.wreck ?? 0; t.flash[i] = c.flash ?? 0; t.level[i] = c.level ?? 0; t.rage[i] = c.level ? 1 : 0; t.hot[i] = c.hot ?? 0; t.hurt[i] = c.hurt ?? 0;
    road.at(t.s[i], p); const x = p.x + Math.cos(p.psi) * c.d, z = p.z + Math.sin(p.psi) * c.d; rise(t.s[i], c.d, x, z, out); const X = new THREE.Vector3(Math.cos(p.psi), 0, Math.sin(p.psi)), Z = new THREE.Vector3(-Math.sin(p.psi), -out.steep, Math.cos(p.psi)).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z));
    rows.splice(i * 24, 24, 1, x, out.up, z, q.x, q.y, q.z, q.w, t.s[i], c.d, 0, c.long / 2, c.wide / 2, c.high, 0.5, t.model[i] + 16 * t.hot[i], t.kind[i], t.born[i], c.lamp ?? 0, t.braking[i], t.hurt[i], t.wreck[i], t.flash[i], t.level[i]);
  });
  // what the road tells the cars about each other
  const near = v.cars.map((c, i) => i).slice(0, 13), n = light.night; near.forEach((i, k) => { n.cars.array[k + 1].set(t.s[i], t.d[i], 0, t.braking[i] ? 1 : 0.12); n.sizes.array[k + 1].set(t.halfLen[i], t.halfWid[i], t.height[i], 0.85); }); n.count.value = near.length + 1; n.cars.array[0].set(view.s, 0, 0, 0.14); n.sizes.array[0].set(2.2, 0.92, 1.2, 1);
  const list = [n.count.value, ...n.cars.array.slice(0, 14).flatMap((a) => a.toArray()), ...n.sizes.array.slice(0, 14).flatMap((a) => a.toArray()), ...n.tones.array.flatMap((a) => a.toArray())];
  window.crowded = () => { traffic.group.visible = true; traffic.update(t, { active: new Uint8Array(200) }, road, 1, 0, 0, v.time ?? 0, flat.worldToLocal(camera.position.clone())); }; void cars;
  return { rows, light: list };
}, v);
for (const v of views) {
  if (v.cars) Object.assign(v, await crowd(v)); writeFileSync(list, JSON.stringify(views)); if (process.env.KEEP && existsSync(`${out}/${v.name}-browser.png`)) continue; // KEEP=1: the browser's pictures are still good
  await page.evaluate((v) => {
    const { cars, scene, camera, tokyo, renderer, THREE, traffic, effects, coat } = window, p = v.player ?? {}, id = v.car ?? 'rx7', c = cars[id]; tokyo.group.visible = false; scene.background = null; scene.backgroundNode = null; renderer.setClearColor(new THREE.Color().setRGB(0.02, 0.02, 0.02), 1); for (const o of scene.children) { let ours = false; o.traverse((x) => { if (x.isLight || x === cars.rx7.root) ours = true; }); if (!ours) o.visible = false; else if (o !== window.flat) o.traverse((x) => { if (x.isMesh || x.isSprite) { let q = x, in_ = false; for (; q; q = q.parent) if (q === window.flat) in_ = true; if (!in_) x.visible = false; } }); } traffic.group.visible = effects.group.visible = false;
    for (const [k, m] of Object.entries(cars)) m.root.visible = k === id;
    window.tails ??= {}; if (!window.tails[id]) { const b = new THREE.Box3(), one = new THREE.Box3(), inv = c.root.matrixWorld.clone().invert(); c.root.traverse((o) => { if (o.isMesh && o.material === c.brakeLamp) { one.setFromBufferAttribute(o.geometry.getAttribute('position')).applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (one.min.x > 0) b.union(one); } }); const at = b.getCenter(new THREE.Vector3()); at.z = b.max.z; window.tails[id] = { at, list: [-1, 1].map((k) => { const s = tokyo.flare([1, 0.06, 0.03]); s.position.set(k * at.x, at.y, at.z + 0.12); c.body.add(s); return s; }) }; }
    const t = window.tails[id], on = p[22] > 0; t.list.forEach((s) => s.scale.setScalar(on ? 1.85 : 0.75)); coat.street.tail.value.set(t.at.x, t.at.y, t.at.z, on ? 0.222 : 0.022); c.brakeLamp.emissiveIntensity = on ? 60 : 13;
    c.body.position.y = p[5] ?? 0; c.body.rotation.x = p[3] ?? 0; c.body.rotation.z = p[4] ?? 0;
    if (id === 'cop') { if (!window.bar) { window.bar = new window.Beacon(c.root, c.body, (x) => tokyo.flare(x)); } window.bar.on = !!v.siren; if (!v.siren) window.bar.update(0, 9); else for (let k = 30; k >= 0; k--) window.bar.update(v.time - k / 60, 1 / 60); }
    for (let i = 0; i < 4; i++) { c.turnWheel(i, (p[39 + i] ?? 0) / 60); c.wheels[i].rotation.y = i < 2 ? -(p[6] ?? 0) : 0; c.spinners[i].rotation.x = -(p[7 + i] ?? 0); }
    const m = c.root.matrixWorld; camera.position.fromArray(v.eye).applyMatrix4(m); camera.up.set(0, 1, 0); camera.lookAt(new THREE.Vector3().fromArray(v.to).applyMatrix4(m)); camera.fov = v.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); if (v.alone) c.root.visible = false; if (v.cars) window.crowded(); scene.updateMatrixWorld(true);
    renderer.setRenderTarget(null); renderer.render(scene, camera);
  }, v); await page.screenshot({ path: `${out}/${v.name}-browser.png` });
}
const g = spawnSync('python3', [root + '../tools/cars/unseen.py', '--size', '1280x720', '--limit', '100', 'res://carlook/test/look.tscn', '--', `--shots=${list}`, `--out=${resolve(out)}`], { encoding: 'utf8' }); console.log((g.stdout + g.stderr).split('\n').filter((l) => l && !/^(Godot|Metal|Vulkan)/.test(l)).slice(0, 40).join('\n'));
// both, and what is different, five times stronger
const maker = await page.context().newPage(); for (const v of views) {
  const r = await maker.evaluate(async ([a, b]) => { const load = async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); return i; }, [A, B] = [await load(a), await load(b)], c = document.createElement('canvas'), W = 1280, H = 720; c.width = W * 1.5; c.height = H / 2; const g = c.getContext('2d', { willReadFrequently: true }), read = (i) => { const k = new OffscreenCanvas(W, H), q = k.getContext('2d'); q.drawImage(i, 0, 0); return q.getImageData(0, 0, W, H); }, p = read(A), q = read(B); let sum = 0, lit = 0, off = 0, bias = 0;
    for (let i = 0; i < p.data.length; i += 4) { let d = 0, s = 0; for (let k = 0; k < 3; k++) { const e = q.data[i + k] - p.data[i + k]; d += Math.abs(e); s += e; } const on = [0, 1, 2].some((k) => Math.abs(p.data[i + k] - p.data[k]) > 1 || Math.abs(q.data[i + k] - q.data[k]) > 1); if (on) { lit++; sum += d / 3; bias += s / 3; if (d / 3 > 16) off++; } for (let k = 0; k < 3; k++) p.data[i + k] = Math.min(255, Math.abs(q.data[i + k] - p.data[i + k]) * 5); }
    const k = new OffscreenCanvas(W, H); k.getContext('2d').putImageData(p, 0, 0); g.drawImage(A, 0, 0, W / 2, H / 2); g.drawImage(B, W / 2, 0, W / 2, H / 2); g.drawImage(k, W, 0, W / 2, H / 2); return { jpg: c.toDataURL('image/jpeg', 0.85).split(',')[1], mean: sum / lit, bias: bias / lit, off: 100 * off / lit }; }, [b64(`${out}/${v.name}-browser.png`), b64(`${out}/${v.name}-native.png`)]);
  writeFileSync(`${out}/${v.name}.jpg`, Buffer.from(r.jpg, 'base64')); console.log(v.name.padEnd(16), `middle difference ${r.mean.toFixed(2)} of 255, brighter by ${r.bias.toFixed(2)}, ${r.off.toFixed(1)}% of the car's dots off by more than 16`);
}
await maker.close(); await close(); process.exit(0);

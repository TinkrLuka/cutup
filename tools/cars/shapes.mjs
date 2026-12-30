// Takes the finished shapes, damage data and pictures of all cars out of the browser game: node tools/cars/shapes.mjs <folder>
// Run right after shaders.mjs, in the same held browser: the names of the materials come from there.
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { open, root } from './browser.mjs';
const to = process.argv[2]; mkdirSync(`${to}/pictures`, { recursive: true });
const { page, close } = await open();
const bin = []; let at = 0;
/** long lists go into one file; what stays behind says where */
const store = (o) => { if (typeof o === 'string' && o.length > 64 && /^[A-Za-z0-9+/=]+$/.test(o)) { const b = Buffer.from(o, 'base64'), r = { at, bytes: b.length }; bin.push(b); at += b.length; return r; } if (Array.isArray(o)) return o.map(store); if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, store(v)])); return o; };
const png = (w, h, rgba) => { const c = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)) >>> 0, 8 + d.length); return b; }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6; const rows = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) rgba.copy(rows, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), c('IHDR', head), c('IDAT', deflateSync(rows, { level: 9 })), c('IEND', Buffer.alloc(0))]); };
const out = { cars: {}, kinds: [], bits: {}, files: {} };

for (const id of ['rx7', 'cop']) out.cars[id] = store(await page.evaluate((id) => {
  const { cars, names, bends, rolls, b64, raw, THREE } = window, c = cars[id]; c.damage.repair(); const place = c.root.matrixWorld.clone();
  const p = c.root.position.clone(), q = c.root.quaternion.clone(); c.root.parent.remove(c.root); c.root.position.set(0, 0, 0); c.root.quaternion.identity(); c.root.updateMatrixWorld(true);
  const d = bends(c.damage), of = new Map(c.damage.skins.map((s, i) => [s.mesh, i]));
  d.wheels.forEach((w, i) => { w.name = c.wheels[i].name; }); d.rolls = rolls(c);
  d.contact = { material: names.get(c.contact.material), order: c.contact.renderOrder, ...raw(c.contact.geometry.clone().applyMatrix4(c.contact.matrixWorld)) };
  d.brakeLamp = names.get(c.brakeLamp); d.brakeGlow = c.brakeGlow;
  { const b = new THREE.Box3(), one = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh && o.material === c.brakeLamp) { one.setFromObject(o); if (one.min.x > 0) b.union(one); } }); const m = b.getCenter(new THREE.Vector3()); d.tail = [m.x, m.y, b.max.z]; }
  d.glow = []; for (let i = 1; i <= 6; i++) { const o = c.root.getObjectByName(`lightbar_lamp_${i}`); if (!o) continue; let blue = false; o.traverse((m) => { if (m.isMesh && m.material.name === 'flash_blue') blue = true; }); const m = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); d.glow.push({ at: [m.x, m.y + 0.03, m.z], blue }); }
  const crumbs = c.root.children.find((o) => o.isInstancedMesh); d.panes.forEach((x, i) => {
    const l = c.damage.panes[i].look, s = l.spots; Object.assign(x, { kind: l.kind, u: l.f.u.toArray(), v: l.f.v.toArray(), n: l.f.n.toArray(), o: l.f.o.toArray(), up: l.up.value.toArray(), top: l.top, broken: names.get(l.broken), facing: l.facing.toArray(), glass: l.glass.map((g) => c.damage.skins.indexOf(g)),
      spots: b64(new Float32Array(s.flatMap((k) => [k.skin, k.a, k.b, k.c, k.wa, k.wb, k.x, k.y, k.edge]))) });
  });
  d.crumbs = { material: names.get(crumbs.material), max: crumbs.count, ...raw(crumbs.geometry) };
  c.root.position.copy(p); c.root.quaternion.copy(q); window.flat.add(c.root); c.root.updateMatrixWorld(true); void place; void of;
  return d;
}, id));

const crowd = await page.evaluate(() => {
  const { traffic, names, bends, raw, fleet, THREE } = window, kinds = [], seen = new Set();
  for (const c of traffic.copies) {
    if (seen.has(c.kind)) continue; seen.add(c.kind); const p = c.root.position.clone(); c.root.parent.remove(c.root); c.root.position.set(0, 0, 0); c.root.scale.setScalar(1); c.root.quaternion.identity(); c.root.visible = true; c.root.updateMatrixWorld(true); c.damage.repair();
    const n = c.kind, own = n - fleet.KINDS.length, d = bends(c.damage), f = traffic.fleet[n].mesh, k = own >= 0 ? traffic.models[own].kind : fleet.KINDS[n]; void THREE;
    // which of its places in space the three looks of a window have
    const body = c.damage.skins.find((s) => !s.lining && !s.glass).mesh.material; d.looks = { whole: names.get(body), cracked: names.get(c.damage.drawn[0]), open: names.get(c.damage.drawn[1]) };
    d.wheels = c.damage.wheels.map((w) => { const g = w.object.geometry; return { centre: w.centre.toArray(), material: names.get(w.object.material), ...raw(g) }; });
    Object.assign(d, { name: k.name, size: [k.wide, k.high, k.long], truck: c.truck, paints: k.paints, copies: traffic.copies.filter((x) => x.kind === n).length, crowd: { material: names.get(f.material), ...raw(f.geometry) } });
    if (own >= 0) { const m = traffic.models[own], a = traffic.away[own].mesh; d.away = { material: names.get(a.material), ...raw(a.geometry) }; d.dress = m.looks; d.plates = m.plates; }
    kinds[n] = d; c.root.position.copy(p); c.root.visible = false; traffic.group.add(c.root);
  }
  return kinds;
});
out.kinds = crowd.map(store);

out.bits = store(await page.evaluate(() => {
  const { traffic, effects, flame, cars, skids, names, raw } = window, one = (o) => ({ material: names.get(o.material), order: o.renderOrder, max: o.count ?? 0, ...raw(o.geometry) }), l = cars.rx7.glass.group.children;
  return { signLit: one(traffic.signs.lit), signFrame: one(traffic.signs.frame), beams: one(traffic.beams), flame: { ...one(flame.mesh), at: flame.mesh.position.toArray() }, smoke: one(effects.smoke.mesh), sparks: one(effects.sparks.mesh), shards: one(effects.shards), cubes: one(l[0]), clumps: one(l[1]), skids: { material: names.get(skids.mesh.material), order: skids.mesh.renderOrder } };
}));

// ---- pictures
const list = await page.evaluate(async () => {
  const { pictures, b64, traffic } = window, out = {};
  const file = new Map(); for (const [n, m] of traffic.models.entries()) for (const far of ['near', 'far']) for (const k of ['colour', 'mask', 'glow']) file.set(m[far].sheet[k], `cars/${['taxi', 'box', 'saloon'][n]}-${far}-${k}.webp`);
  for (const [t, id] of pictures) {
    const i = t.image ?? {}; if (file.has(t)) { out[id] = { file: file.get(t) }; continue; }
    if (i.src) { out[id] = { file: new URL(i.src).pathname.slice(1) }; continue; }
    if (t.isCubeTexture || t.isRenderTargetTexture) { out[id] = { kind: t.isCubeTexture ? 'cube' : 'target' }; continue; }
    if (i.data) { out[id] = { kind: 'data', wide: i.width, high: i.height, deep: i.depth ?? 1, type: t.type, format: t.format, raw: i.width === 640 || i.width === 1280 ? '' : b64(new Uint8Array(i.data.buffer, i.data.byteOffset, i.data.byteLength)) }; continue; }
    if (i.getContext) { out[id] = { kind: 'drawn', wide: i.width, high: i.height, flip: t.flipY, raw: b64(i.getContext('2d').getImageData(0, 0, i.width, i.height).data) }; continue; }
    out[id] = { kind: 'unknown', what: t.constructor.name };
  }
  return out;
});
for (const [id, p] of Object.entries(list)) {
  if (p.file) { const n = p.file.replace(/^(rx7|cop|cars|tokyo)\/(tex\/)?/, (_, a) => ({ rx7: 'mine-', cop: 'police-', cars: 'street-', tokyo: 'ground-' })[a]); copyFileSync(`${root}public/${p.file}`, `${to}/pictures/${n}`); out.files[id] = { file: n }; continue; }
  if (p.kind === 'data') { if (p.deep > 1 || p.type !== 1009) { out.files[id] = store(p); continue; } const d = Buffer.from(p.raw, 'base64'), q = Buffer.alloc(d.length * 4, 255); for (let i = 0; i < d.length; i++) q[i * 4] = q[i * 4 + 1] = q[i * 4 + 2] = d[i]; writeFileSync(`${to}/pictures/drawn-${id}.png`, png(p.wide, p.high, q)); out.files[id] = { file: `drawn-${id}.png` }; continue; }
  if (p.kind === 'drawn') { let d = Buffer.from(p.raw, 'base64'); if (p.flip) d = Buffer.concat(Array.from({ length: p.high }, (_, y) => d.subarray((p.high - 1 - y) * p.wide * 4, (p.high - y) * p.wide * 4))); writeFileSync(`${to}/pictures/drawn-${id}.png`, png(p.wide, p.high, d)); out.files[id] = { file: `drawn-${id}.png` }; continue; }
  out.files[id] = p; if (p.kind === 'unknown') console.log(id, p);
}
// what the paint mirrors: the real street around the car at this spot, and the still sky in the windows
for (const [name, size, levels] of [['street', 256, 9], ['sky', 0, 0]]) {
  const r = await page.evaluate(async ([name, size, levels]) => {
    const { tokyo, pictures, sides } = window, t = name === 'street' ? tokyo.cube.texture : [...pictures.keys()].find((x) => x.isCubeTexture && x.colorSpace === 'srgb-linear'), w = size || t.image?.[0]?.width || t.images?.[0]?.width || t.source?.data?.[0]?.width || 256;
    return { size: w, levels: levels || 1 + Math.log2(w), sides: await sides(t, w, levels || 1 + Math.log2(w)) };
  }, [name, size, levels]); console.log(name, r.size, r.levels); out[name] = store(r);
}
out.light = await page.evaluate(() => { const { coat, light, tokyo, view, cars } = window, n = {}; for (const [k, u] of Object.entries(light.night)) if ('value' in u && !u.array) n['n_' + k] = u.value?.toArray?.() ?? u.value; for (const [k, u] of Object.entries(coat.street)) n['s_' + k] = u.value.toArray?.() ?? u.value; n.s_streetSize = coat.streetSize.value.toArray(); n.s_glareMost = coat.glareMost.value; return { numbers: n, caught: coat.caught.array.map((v) => v.toArray()), caughtSoft: coat.caughtSoft.array.map((v) => v.toArray()), tones: light.night.tones.array.map((v) => v.toArray()), cars: light.night.cars.array.slice(0, 2).map((v) => v.toArray()), sizes: light.night.sizes.array.slice(0, 2).map((v) => v.toArray()), lamps: tokyo.lights.map((l) => ({ at: l.position.toArray(), light: l.color.clone().multiplyScalar(l.intensity).toArray() })), s: view.s, place: cars.rx7.root.matrixWorld.toArray() }; });
writeFileSync(`${to}/shapes.json`, JSON.stringify(out)); writeFileSync(`${to}/shapes.bin`, Buffer.concat(bin));
const sum = (d) => `${d.skins.length} pieces, ${d.skins.reduce((n, s) => n + s.count, 0)} corners, ${d.skins.reduce((n, s) => n + (s.index?.bytes ?? 0) / 12, 0)} faces, ${d.parts.length} parts, ${d.panes.length} panes`;
for (const [k, d] of Object.entries(out.cars)) console.log(k, sum(d)); out.kinds.forEach((d) => console.log(d.name, d.copies, sum(d))); console.log((at / 1e6).toFixed(1), 'MB', Object.keys(out.files).length, 'pictures');
await close(); process.exit(0);

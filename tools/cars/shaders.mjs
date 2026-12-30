// Prints the finished shader and all numbers of every car material of the browser game: node tools/cars/shaders.mjs <folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { open } from './browser.mjs';
const to = process.argv[2]; mkdirSync(to, { recursive: true });
const { page, close } = await open('', process.argv.includes('--fresh'));
const found = await page.evaluate(async () => {
  const { THREE, renderer, scene, camera, cars, traffic, effects, skids, flame, told, tokyo } = window, out = {}, seen = new Set();
  const take = async (name, o) => {
    const m = o.material; if (seen.has(m)) return; seen.add(m); let key = `${name}.${m.name || o.name || m.type}`, n = 2; while (out[key]) key = `${name}.${m.name || o.name || m.type}.${n++}`;
    const s = await renderer.debug.getShaderAsync(scene, camera, o); if (!window.states.get(m)) { out[key] = { error: 'no numbers' }; return; }
    window.names.set(m, key); out[key] = { vert: s.vertexShader, frag: s.fragmentShader, uniforms: told(m), attributes: Object.fromEntries(Object.entries(o.geometry.attributes).map(([k, a]) => [k, a.itemSize])), order: o.renderOrder, side: m.side, blending: m.blending, blend: [m.blendSrc, m.blendDst], transparent: m.transparent, depthWrite: m.depthWrite, opacity: m.opacity, alphaTest: m.alphaTest, offset: m.polygonOffset ? m.polygonOffsetFactor : 0, instanced: !!o.isInstancedMesh };
  };
  const all = async (name, top) => { const l = []; top.traverse((o) => { if (o.isMesh || o.isSprite) l.push(o); }); for (const o of l) await take(name, o); };
  tokyo.group.visible = false; scene.updateMatrixWorld(true);
  for (const id of ['rx7', 'cop']) {
    const c = cars[id]; await all(id, c.root); if (c.glass) await all(id + '-bits', c.glass.group);
    for (const p of c.damage.panes) { p.look?.hit(99, p.centre.x, p.centre.y, p.centre.z, 0, 0, 1); }
    await all(id + '-broken', c.root); c.damage.repair();
  }
  await all('crowd', traffic.group); for (const c of traffic.copies) { c.damage.preview(1); await all('cracked', c.root); c.damage.preview(2); await all('open', c.root); c.damage.preview(0); }
  await all('fx', effects.group); await take('fx', skids.mesh); await take('fx', flame.mesh); const f = tokyo.flare([1, 0.06, 0.03]); scene.add(f); await take('fx-flare', f); scene.remove(f);
  return out;
});
const kinds = new Map();
for (const [n, s] of Object.entries(found)) {
  if (s.error) { console.log(n, s.error); continue; }
  const id = createHash('sha1').update(s.vert + s.frag).digest('hex').slice(0, 6), k = kinds.get(id) ?? { names: [], s }; k.names.push(n); kinds.set(id, k); s.shader = id;
}
for (const [id, k] of kinds) { writeFileSync(`${to}/${id}.vert`, k.s.vert); writeFileSync(`${to}/${id}.frag`, k.s.frag); console.log(id, k.s.vert.length, k.s.frag.length, k.names.length, k.names.slice(0, 9).join(' ')); }
for (const s of Object.values(found)) { delete s.vert; delete s.frag; }
writeFileSync(`${to}/materials.json`, JSON.stringify(found, null, 1)); await close(); process.exit(0);

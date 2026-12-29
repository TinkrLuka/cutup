// Repairs the car model for the game: neat rings around the headlamp bulbs, tail lamps clear of their housing, ripples in the
// paint smoothed, no bolts and no plate at the front. MODULES=folder with @gltf-transform node tools/polish.mjs in.glb out.glb
import { createRequire } from 'node:module';
const [src, dst] = process.argv.slice(2), R = createRequire(process.env.MODULES + '/x.js');
const { NodeIO } = await import(R.resolve('@gltf-transform/core')), { ALL_EXTENSIONS } = await import(R.resolve('@gltf-transform/extensions')), { dequantize } = await import(R.resolve('@gltf-transform/functions'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(src); await doc.transform(dequantize());
const root = doc.getRoot(), buffer = root.listBuffers()[0], done = new Set();
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const open = (p) => { const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), n = P.getCount(); return { P, N, n, I: p.getIndices(), pos: Array.from({ length: n }, (_, i) => P.getElement(i, [])), nor: Array.from({ length: n }, (_, i) => N.getElement(i, [])) }; };
/** which connected piece each corner belongs to, corners in the same spot count as one */
const pieces = (g) => {
  const up = g.pos.map((_, i) => i), f = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = new Map(), I = g.I.getArray();
  g.pos.forEach((p, i) => { const k = p.map((v) => Math.round(v * 8000)).join(); if (at.has(k)) up[f(i)] = f(at.get(k)); else at.set(k, i); });
  for (let i = 0; i < I.length; i += 3) { up[f(I[i])] = f(I[i + 1]); up[f(I[i + 1])] = f(I[i + 2]); }
  const all = new Map(); g.pos.forEach((_, i) => { const r = f(i); if (!all.has(r)) all.set(r, []); all.get(r).push(i); }); return [...all.values()];
};
const size = (g, l) => Math.max(...[0, 1, 2].map((k) => { let lo = 9, hi = -9; for (const i of l) { lo = Math.min(lo, g.pos[i][k]); hi = Math.max(hi, g.pos[i][k]); } return hi - lo; }));
const without = (g, gone) => { const I = g.I.getArray(), out = []; for (let i = 0; i < I.length; i += 3) if (!gone.has(I[i])) out.push(I[i], I[i + 1], I[i + 2]); g.I.setArray(new Uint32Array(out)); };
const middle = (g, l) => { const m = [0, 0, 0]; for (const i of l) for (let k = 0; k < 3; k++) m[k] += g.pos[i][k] / l.length; return m; };

let bolts = 0, calm = 0;
for (const node of root.listNodes()) {
  const mesh = node.getMesh(); if (!mesh || done.has(mesh)) continue; done.add(mesh);
  const prim = (name) => mesh.listPrimitives().filter((p) => p.getMaterial().getName() === name), where = node.getName();
  if (/wheel|caliper|interior|steering|engine|under/.test(where)) continue;
  for (const p of mesh.listPrimitives()) {
    const name = p.getMaterial().getName();
    if (name === 'plate_front') { mesh.removePrimitive(p); console.log('front plate off', where); continue; }
    if (/^(black|hoodblack|gloss|frit|dark)$/.test(name) && !/tail|mirror/.test(where)) {
      const g = open(p), gone = new Set(); for (const l of pieces(g)) { const s = size(g, l); if (s < 0.019 && s > 0.011) { bolts++; for (const i of l) gone.add(i); } } if (gone.size) without(g, gone);
    }
    if (/^(orange|black|hoodblack)$/.test(name)) {
      // the light on a panel follows its normals: average them over a centimetre, more at the nose and the tail where they ripple, but never around an edge
      const g = open(p), z = node.getWorldTranslation()[2], wide = (i) => (name === 'orange' ? g.pos[i][2] + z > 1.75 : g.pos[i][2] + z < -1.55), cell = g.pos.some((_, i) => wide(i)) ? 0.026 : 0.009, grid = new Map(), key = (q) => q.map((v) => Math.floor(v / cell)).join(); g.pos.forEach((q, i) => { const k = key(q); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
      for (let round = 0; round < 3; round++) { const next = g.nor.map((n, i) => { const q = g.pos[i], reach = wide(i) ? 0.026 : 0.009, same = wide(i) ? 0.93 : 0.965, c = q.map((v) => Math.floor(v / cell)), s = [0, 0, 0]; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const j of grid.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) ?? []) { const m = g.nor[j], far = sub(g.pos[j], q), d = dot(far, far); if (d < reach * reach && dot(m, n) > same) { const w = 1 - d / (reach * reach); s[0] += m[0] * w; s[1] += m[1] * w; s[2] += m[2] * w; } } return unit(s); }); g.nor = next; }
      g.nor.forEach((n, i) => { if (dot(n, g.N.getElement(i, [])) < 0.9995) calm++; g.N.setElement(i, n); });
    }
  }
  if (/^light_head/.test(where)) {
    // the holes for the bulbs are cut like a saw: a smooth ring around each covers the teeth
    const lens = open(prim('lens')[0]), bowl = open(prim('lampbowl')[0]), pos = [], nor = [], index = [];
    for (const l of pieces(lens)) {
      const c = middle(lens, l), I = lens.I.getArray(), mine = new Set(l); let ax = [0, 0, 0]; for (let i = 0; i < I.length; i += 3) if (mine.has(I[i])) { const [a, b, d] = [I[i], I[i + 1], I[i + 2]].map((k) => lens.pos[k]); const n = cross(sub(b, a), sub(d, a)); ax = add(ax, dot(n, lens.nor[I[i]]) < 0 ? n.map((v) => -v) : n); }
      ax = unit(ax); if (ax[2] > 0) ax = ax.map((v) => -v);
      const hr = (q) => { const v = sub(q, c), h = dot(v, ax); return [h, Math.hypot(...add(v, ax, -h))]; }, all = l.map((i) => hr(lens.pos[i])), r = Math.max(...all.map((v) => v[1])); if (r < 0.027) continue;
      const front = Math.max(...all.filter((v) => v[1] > r * 0.93).map((v) => v[0])) + 0.0012;
      // teeth: open edges of the bowl close to the bulb
      const e = new Map(), B = bowl.I.getArray(), k3 = (i) => bowl.pos[i].map((v) => Math.round(v * 8000)).join(); for (let i = 0; i < B.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = [k3(B[i + a]), k3(B[i + b])].sort().join('|'); e.set(k, e.has(k) ? null : [B[i + a], B[i + b]]); }
      const teeth = [...e.values()].filter(Boolean).flat().map((i) => hr(bowl.pos[i])).filter((v) => v[1] < r * 1.45 && Math.abs(v[0]) < 0.05), out = Math.max(r * 1.1, ...teeth.map((v) => v[1])) + 0.0015, back = Math.min(...teeth.map((v) => v[0])) - 0.006, peak = Math.max(front, ...teeth.map((v) => v[0] + 0.001));
      console.log(where, 'bulb', c.map((v) => v.toFixed(3)).join(), 'axis', ax.map((v) => v.toFixed(2)).join(), 'radius', r.toFixed(4), 'ring to', out.toFixed(4), 'front', front.toFixed(4), 'peak', peak.toFixed(4), 'back', back.toFixed(4), 'teeth', teeth.length);
      const u = unit(cross(ax, [0, 1, 0])), v = cross(ax, u), S = 64, shape = [[front - 0.004, r * 0.97, -1, 0], [front, r * 0.985, 0, 1], [peak, out - 0.003, 0.1, 1], [peak - 0.0012, out - 0.0008, 0.7, 0.7], [peak - 0.004, out, 1, 0], [back, out, 1, 0]], from = pos.length;
      for (let i = 0; i <= S; i++) { const t = i / S * Math.PI * 2, dir = add(u.map((q) => q * Math.cos(t)), v, Math.sin(t)); for (const [h, rad, nr, nh] of shape) { pos.push(add(add(c, ax, h), dir, rad)); nor.push(unit(add(ax.map((q) => q * nh), dir, nr))); } }
      const w = shape.length; for (let i = 0; i < S; i++) for (let j = 0; j < w - 1; j++) { const a = from + i * w + j, b = a + w; index.push(...(dot(cross(sub(pos[b], pos[a]), sub(pos[a + 1], pos[a])), nor[a]) > 0 ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); }
    }
    const like = prim('frit')[0], q = doc.createPrimitive().setMaterial(like.getMaterial()).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(index)).setBuffer(buffer));
    for (const s of like.listSemantics()) { const a = like.getAttribute(s), n = a.getElementSize(), data = new Float32Array(pos.length * n); pos.forEach((_, i) => data.set(s === 'POSITION' ? pos[i] : s === 'NORMAL' ? nor[i] : n === 1 ? [0.9] : new Array(n).fill(0), i * n)); q.setAttribute(s, doc.createAccessor().setType(a.getType()).setArray(data).setBuffer(buffer)); }
    mesh.addPrimitive(q);
  }
  if (/^light_tail/.test(where)) {
    const red = open(prim('redlens')[0]), cover = open(prim('smoke')[0]);
    for (const l of pieces(red)) {
      // out along the way the disc looks: how far the housing stands in front of it, and how far the cover is
      const c = middle(red, l); let ax = [0, 0, 0]; for (const i of l) ax = add(ax, red.nor[i]); ax = unit(ax); if (ax[2] < 0) ax = ax.map((v) => -v);
      const ray = (g, o) => { const I = g.I.getArray(), hits = []; for (let i = 0; i < I.length; i += 3) { const a = g.pos[I[i]], e1 = sub(g.pos[I[i + 1]], a), e2 = sub(g.pos[I[i + 2]], a), h = cross(ax, e2), d = dot(e1, h); if (Math.abs(d) < 1e-12) continue; const s = sub(o, a), u = dot(s, h) / d; if (u < 0 || u > 1) continue; const q = cross(s, e1), v = dot(ax, q) / d; if (v < 0 || u + v > 1) continue; hits.push(dot(e2, q) / d); } return hits; };
      let room = 1; for (const i of l) if (dot(red.nor[i], ax) > 0.3) for (const t of ray(cover, red.pos[i])) if (t > 0) room = Math.min(room, t);
      // the opening in the housing is cut like a saw too, and bites into the disc seen from above: bring the disc forward, close to the cover
      const move = Math.min(0.02, room - 0.005); for (const i of l) red.P.setElement(i, add(red.pos[i], ax, move)); console.log(where, 'disc', (move * 1000).toFixed(0), 'mm forward');
    }
  }
}
console.log(bolts, 'bolts off,', calm, 'normals calmed'); await io.write(dst, doc);

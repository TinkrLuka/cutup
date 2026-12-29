// Do the ways out of a town keep clear of each other, of the houses of the town, and of its streets?   node tools/clear-town.mjs [town ...]
import { Country, TOWN } from '../src/sim/country.ts'; import { AREAS } from '../src/areas/index.ts'; import { depth } from '../src/sim/area.ts'; import { buildPart } from '../src/world/build.ts'; import { buildTown } from '../src/world/areaShape.ts'; import { paperSheet } from '../src/world/measures.ts';
const names = process.argv.slice(2), sheet = paperSheet(), key = (x, z) => (Math.floor(x) + 50000) * 100000 + Math.floor(z) + 50000; let total = 0;
for (const name of names.length ? names : Object.keys(AREAS)) for (const seed of [3, 14, 25]) {
  const c = new Country(seed, name), t = c.town, spots = new Map(), q = { x: 0, z: 0, psi: 0, k: 0 }, bad = new Map(), town = buildTown(t.map, t.field);
  for (const g of t.gates.keys()) { // stand near each gate in turn, as a driver would
    c.me.s = TOWN + t.gates[g].y - Math.cos(t.gates[g].out) * 60; c.me.d = t.gates[g].x - Math.sin(t.gates[g].out) * 60; c.ensure(c.me.s + 2400); c.ensure(c.me.s + 2400);
    const shown = c.exits.filter((e) => e.chain.length), label = (e) => t.gates[e.gate].name; if (!shown.some((e) => e.gate === g)) console.log(name, seed, 'NO WAY OUT at', t.gates[g].name);
    spots.clear(); for (const e of shown) for (const p of e.chain) { const co = Math.cos(p.psi), si = Math.sin(p.psi); for (let s = 1; s < p.part.length; s += 0.7) { p.part.at(s, q); const y = p.part.height(s), half = p.part.edge(s) - 1.9; for (let d = -half; d <= half; d += 0.7) { const x = q.x + Math.cos(q.psi) * d, z = q.z + Math.sin(q.psi) * d, k = key(p.x + x * co - z * si, p.z + x * si + z * co), l = spots.get(k); if (!l) spots.set(k, [y, e, s + p.s0]); else if (l.every((v, n) => n % 3 || Math.abs(v - y) > 1)) l.push(y, e, s + p.s0); } } }
    const note = (k, s) => { const o = bad.get(k) ?? { n: 0, from: 1e9, to: 0 }; o.n++; o.from = Math.round(Math.min(o.from, s)); o.to = Math.round(Math.max(o.to, s)); bad.set(k, o); };
    const walk = (r, ox, oz, psi, who, streets) => { if (r.many || !r.attrs.position || (who === 'the town' && r.stuff === 'area-home' && !process.env.HILLS) || /leaf|halo|paint|floor|screen|sign/.test(r.stuff)) return; const co = Math.cos(psi), si = Math.sin(psi), P = r.attrs.position.a, at = (k) => { const x = P[k * 3], z = P[k * 3 + 2]; return [ox + x * co - z * si, P[k * 3 + 1], oz + x * si + z * co]; };
      for (let i = 0; i < r.index.length; i += 3) { const A = at(r.index[i]), B = at(r.index[i + 1]), C = at(r.index[i + 2]), n = Math.min(24, Math.ceil(Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2]), Math.hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2])) / 2.5)); if (n < 2) continue;
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const f = u / n, g2 = v / n, x = A[0] + (B[0] - A[0]) * f + (C[0] - A[0]) * g2, y = A[1] + (B[1] - A[1]) * f + (C[1] - A[1]) * g2, z = A[2] + (B[2] - A[2]) * f + (C[2] - A[2]) * g2, l = spots.get(key(x, z));
          if (l) for (let m = 0; m < l.length; m += 3) if (y > l[m] + 0.7 && y < l[m] + 4) note(`${r.stuff} of ${who} on the way to ${label(l[m + 1])}`, l[m + 2]);
          if (streets && y > 0.7 && y < 4) { const w = c.toTown(x, z), on = depth(t.field, w.x, w.y), past = t.gates.some((g3) => c.past(g3, w.x, w.y) > -4); const b = t.map.box; if (on > 1.2 && !past && w.x > b[0] && w.x < b[2] && w.y > b[1] && w.y < b[3]) note(`${r.stuff} of ${who} on a street`, 0); } } } };
    for (const e of shown) for (const p of e.chain) for (const r of buildPart(p.part, sheet)) walk(r, p.x, p.z, p.psi, `${label(e)} ${p.part.plan.name}`, true);
    for (const r of town.meshes) if (r.many && r.attrs.spot && !/bush|shrub|reed/.test(r.stuff)) { const co = Math.cos(t.psi), si = Math.sin(t.psi), P = r.attrs.spot.a; // trunks and lowest branches
      for (let i = 0; i < P.length; i += 4) for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const X = P[i] + a, Z = P[i + 2] + b, x = t.x + X * co - Z * si, z = t.z + X * si + Z * co, l = spots.get(key(x, z)); if (l) for (let m = 0; m < l.length; m += 3) if (l[m] < P[i + 1] + 9) note(`${r.stuff} tree of the town on the way to ${label(l[m + 1])}`, l[m + 2]); } }
    for (const r of town.meshes) walk(r, t.x, t.z, t.psi, 'the town', false);
  }
  for (const [k, o] of bad) if (o.n > 2) { total++; console.log(name, seed, k, JSON.stringify(o)); }
}
console.log(total ? `${total} things in the way` : 'clear'); process.exit(total ? 1 : 0);

// Finds free plots between the houses along the narrow streets and makes coin car parks of them: a few bays, open to the street.
//   node tools/coinparks.mjs [town ...]     rewrites coins, lots and bays in src/areas/<town>.json
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const DIR = new URL('../src/areas/', import.meta.url), NONE = ['daikoku', 'shirakawa', 'ginzan', 'magome', 'gion'], MANY = { suburb: 9, retro: 9, castle: 14 }, r1 = (v) => Math.round(v * 10) / 10;
const names = process.argv.slice(2), all = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((n) => !NONE.includes(n) && (!names.length || names.includes(n)));
const line = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const path = (p, l, closed) => { let m = 1e9; for (let i = closed ? 0 : 1; i < l.length; i++) m = Math.min(m, line(p, l[(i + l.length - 1) % l.length], l[i])); return m; };
const within = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
const DEEP = 7.4, BAY = 2.65;
for (const name of all) {
  const file = new URL(`${name}.json`, DIR), m = JSON.parse(readFileSync(file)); delete m.coins; delete m.lots; delete m.bays;
  const [x0, y0, x1, y1] = m.box, lots = [], gates = m.gates.map((g) => m.nodes[g.node]), canals = m.water.map((w, i) => [w.p, (m.canal?.[i] ?? 0) / 2]).filter((c) => c[1]), solid = [...(m.ponds ?? []), ...(m.greens ?? []), ...(m.sea ? [m.sea] : [])], tracks = [...m.rails.map((r) => r.p), ...(m.trams ?? []), ...(m.track ? [m.track] : []), ...(m.beach ?? []), ...(m.ramps ?? []).map((r) => r.p)];
  const boxes = m.houses.map((h) => { const xs = h.p.map((q) => q[0]), ys = h.p.map((q) => q[1]); return { h, a: Math.min(...xs), b: Math.min(...ys), c: Math.max(...xs), d: Math.max(...ys) }; });
  const order = m.streets.map((s, i) => [s, (i * 0.6180339887) % 1]).filter(([s]) => s.w < 5.2 && !s.foot).sort((a, b) => a[1] - b[1]);
  const most = MANY[m.style] ?? 14; for (const [s] of order) { if (lots.length >= most) break; let done = false; for (let i = 1; i < s.p.length && !done; i++) { const a = s.p[i - 1], b = s.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 24) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    for (const n of [7, 6, 5, 4, 3]) { const W = n * BAY + 3; for (const k of [1, -1]) { for (let t = W / 2 + 9; t < l - W / 2 - 9 && !done; t += 2) {
      const P = (u, o) => [a[0] + ux * (t + u) + uy * o * k, a[1] + uy * (t + u) - ux * o * k], from = s.w + 0.6, to = s.w + DEEP + 0.7, c = P(0, s.w + DEEP / 2); if (c[0] < x0 + 25 || c[1] < y0 + 25 || c[0] > x1 - 25 || c[1] > y1 - 25) continue;
      if (gates.some((g) => Math.hypot(g[0] - c[0], g[1] - c[1]) < 70) || lots.some((q) => Math.hypot(q.c[0] - c[0], q.c[1] - c[1]) < 85) || (m.quarter && Math.hypot(m.quarter[0] - c[0], m.quarter[1] - c[1]) < m.quarter[2] + 15) || (m.scramble && Math.hypot(m.scramble[0] - c[0], m.scramble[1] - c[1]) < 150) || (m.marks ?? []).some((q) => Math.hypot(q[1] - c[0], q[2] - c[1]) < 60)) continue;
      if (m.crossings.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < W / 2 + 9) || m.walks.some((q) => Math.hypot(q[0][0] - c[0], q[0][1] - c[1]) < W / 2 + 11)) continue;
      const tests = []; for (let u = -W / 2 - 0.5; u <= W / 2 + 0.51; u += (W + 1) / 8) for (let o = from; o <= to + 0.01; o += (to - from) / 5) tests.push(P(u, o));
      const R = W / 2 + 9; let near = 0, ok = true; for (const q of boxes) { if (q.a > c[0] + R || q.c < c[0] - R || q.b > c[1] + R || q.d < c[1] - R) continue; if (tests.some((p) => within(p, q.h.p)) || q.h.p.some((p) => { const du = (p[0] - a[0]) * ux + (p[1] - a[1]) * uy - t, o = ((p[0] - a[0]) * uy - (p[1] - a[1]) * ux) * k; return Math.abs(du) < W / 2 + 0.5 && o > from - 2 && o < to; })) { ok = false; break; } if (path(c, q.h.p, true) < R - 1.5) near++; }
      if (!ok || near < 2) continue;
      if (m.streets.some((q) => (q !== s || q.p.length > 2) && tests.some((p) => path(p, q.p) < q.w + (q === s ? 0.2 : 4)))) continue;
      if (solid.some((q) => tests.some((p) => within(p, q)) || path(c, q, true) < R) || canals.some(([q, w]) => tests.some((p) => path(p, q) < w + 2.5)) || tracks.some((q) => tests.some((p) => path(p.slice(0, 2), q) < 7)) || (m.islands ?? []).some((q) => within(c, q))) continue;
      const out = Math.atan2(-uy * k, ux * k) * 180 / Math.PI; lots.push({ c, s: [...P(0, s.w + DEEP / 2), out, n, W].map(r1), p: [P(-W / 2, s.w - 1.2), P(W / 2, s.w - 1.2), P(W / 2, s.w + DEEP), P(-W / 2, s.w + DEEP)].map((q) => q.map(r1)), bays: Array.from({ length: n }, (_, j) => [...P((j - (n - 1) / 2) * BAY - 1.1 * k, s.w + DEEP - 3.1).map(r1), r1(out)]) }); done = true; } if (done) break; } if (done) break; } } }
  if (lots.length) { m.coins = lots.map((q) => q.s); m.lots = lots.map((q) => q.p); m.bays = lots.flatMap((q) => q.bays); } writeFileSync(file, JSON.stringify(m)); console.log(name, lots.length, 'car parks', lots.reduce((s, q) => s + q.bays.length, 0), 'bays');
}

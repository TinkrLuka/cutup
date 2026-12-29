// A street with a river down its middle that is too narrow for cars: the lanes on both banks and the houses behind them step back until everything fits.
// valley: { river: which water line, from, to: spots along it, lane: middle of the river to middle of a lane, wall: middle of the river to the house fronts }
const near = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]); };
const inside = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const fine = (P, closed) => { const o = []; for (let i = closed ? 0 : 1; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
const r1 = (p) => p.map((v) => Math.round(v * 10) / 10);

export function widen(map, v) {
  const line = fine(map.water[v.river].p), at = (q) => line.reduce((s, p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); return d < s[0] ? [d, i] : s; }, [1e9, 0])[1], lo = at(v.from), hi = at(v.to), R = line.slice(lo, hi + 1);
  // the direction of the river, evened out, so that bends do not fold the lanes
  const way = R.map((_, i) => { const a = R[Math.max(0, i - 7)], b = R[Math.min(R.length - 1, i + 7)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const foot = (p) => { let d = 1e9, i = 0; R.forEach((q, k) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; i = k; } }); const n = [-way[i][1], way[i][0]]; return { d, i, n, side: (p[0] - R[i][0]) * n[0] + (p[1] - R[i][1]) * n[1] < 0 ? -1 : 1 }; };
  const aside = (p) => { const f = foot(p); if (f.d >= v.lane || f.i < 3 || f.i > R.length - 4) return p; return r1([R[f.i][0] + f.n[0] * f.side * v.lane, R[f.i][1] + f.n[1] * f.side * v.lane]); };
  const old = map.nodes; map.nodes = old.map(aside);
  for (const s of map.streets) { const l = s.p.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - s.p[i][0], p[1] - s.p[i][1]), 0), bridge = l < 22 && foot(s.p[0]).side !== foot(s.p.at(-1)).side && foot(s.p[0]).d < 12; let p = s.p;
    if (!bridge && s.p.some((q) => foot(q).d < v.lane + 4)) { p = []; for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], n = foot(a).d < 14 || foot(b).d < 14 ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)) : 1; for (let k = 0; k < n; k++) p.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } p.push(s.p.at(-1)); }
    p = p.map(aside).filter((q, i, all) => !i || Math.hypot(q[0] - all[i - 1][0], q[1] - all[i - 1][1]) > 0.9 || i === all.length - 1); p[0] = map.nodes[s.a]; p[p.length - 1] = map.nodes[s.b]; s.p = p.map(r1); }
  // houses: straight back from the water, then further until they stand clear of each other
  const gap = (P) => { let best = { d: 1e9, i: 0, p: P[0] }; for (const p of fine(P, true)) { const f = foot(p); if (f.d < best.d) best = { ...f, p }; } return best; }, hits = (A, B) => { const a = A.map((p) => r1(p)), c = [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length], small = a.map((p) => [c[0] + (p[0] - c[0]) * 0.96, c[1] + (p[1] - c[1]) * 0.96]); return fine(small, true).some((p) => inside(p, B)) || fine(B, true).some((p) => inside(p, small)); };
  const done = []; let moved = 0, most = 0; for (const h of map.houses.map((h) => ({ h, g: gap(h.p) })).sort((a, b) => a.g.d - b.g.d)) { const { g } = h, P = h.h.p, by = (s) => P.map((p) => [p[0] + g.n[0] * g.side * s, p[1] + g.n[1] * g.side * s]); if (g.d > 45) { done.push(P); continue; }
    let s = 0; while (s < 14 && gap(by(s)).d < Math.min(v.wall, g.d + 9)) s += 0.25; const touching = done.filter((o) => hits(P, o)); while (s < 16 && done.some((o) => !touching.includes(o) && hits(by(s), o))) s += 0.5; if (s) { moved++; most = Math.max(most, s); } h.h.p = by(s).map(r1); done.push(h.h.p); }
  console.log('valley: houses moved', moved, 'by at most', most, 'm');
}

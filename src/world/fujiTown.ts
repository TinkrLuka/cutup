import type { AreaStreet, Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import { MOUNTAIN_PLATE, type Cell } from './shibuyaSheet.ts';
import { FUJI, placer, type Ground } from './homesShape.ts';

// The old shopping street at the foot of Mount Fuji: striped awnings on brown posts over both pavements, white globe lamps under them,
// a bronze gate across the road, and the mountain itself at the end of it.

type V = [number, number, number];
/** The mountain as it is seen from the town. high: metres above the ground at that distance */
export function mountFuji(g: Ground, x: number, y: number, high: number): void {
  // how far out from the middle each height lies, both in heights of the mountain
  const side: Spot[] = [[0, 0.985], [0.09, 0.988], [0.14, 1], [0.25, 0.89], [0.41, 0.755], [0.6, 0.62], [0.83, 0.49], [1.13, 0.36], [1.5, 0.215], [1.9, 0.085], [2.28, 0]], n = 200, { home } = g; home.at(x, y);
  const ids: number[][] = [], rough = (e: number, r: number): number => (Math.sin(e * 9 + 1) * 0.4 + Math.sin(e * 23 + r * 5) * 0.35 + Math.sin(e * 41 + 2 - r * 6) * 0.2);
  const at = (i: number, j: number): V => { const e = i / n * Math.PI * 2, [r, h] = side[Math.max(0, Math.min(side.length - 1, j))], rim = j === 2 ? 0.012 * Math.sin(e * 2 + 0.6) + 0.009 * Math.sin(e * 5) : 0, w = 1 + 0.035 * rough(e, r) * Math.min(1, r * 3); return [x + Math.sin(e) * r * w * high, y + Math.cos(e) * r * w * high, (h + rim) * high - 6]; };
  for (let j = 0; j < side.length; j++) { ids[j] = []; for (let i = 0; i <= n; i++) { const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), p: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q: V = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], N: V = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]], l = Math.hypot(...N) || 1, up = N[2] < 0 ? -1 : 1; ids[j][i] = home.corner(at(i, j), [N[0] / l * up, N[1] / l * up, N[2] / l * up], i / n, side[j][1], [FUJI, 0, 1, 1]); } }
  for (let j = 0; j + 1 < side.length; j++) for (let i = 0; i < n; i++) { home.tri(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]); home.tri(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]); }
}
/** Bronze gate over the whole road, a rope with tassels between its posts. */
export function bronzeGate(g: Ground, plate: (m: Spot, n: Spot, w: number, z: number, c: Cell, o: number, bright: number) => void, x: number, y: number, a: number, wide: number, high: number): void {
  const P = placer({ x, y, a }), { metal } = g, w = wide / 2, green = [0.12, 0.185, 0.165, -0.75], dark = [0.05, 0.06, 0.055, 0.5], lean = 0.35;
  for (const k of [-1, 1]) { const b = P(k * w, 0, 0), t = P(k * (w - lean), 0, 0); metal.pipe([b[0], b[1], 0], [b[0] + (t[0] - b[0]) * 0.3, b[1] + (t[1] - b[1]) * 0.3, high * 0.3], 0.52, 22, dark, 0.49); metal.pipe([b[0] + (t[0] - b[0]) * 0.3, b[1] + (t[1] - b[1]) * 0.3, high * 0.3], [t[0], t[1], high - 0.9], 0.48, 22, green, 0.4); metal.pipe([b[0], b[1], 0], [b[0], b[1], 0.4], 0.85, 22, [0.24, 0.235, 0.22, -0.4], 0.8); metal.pipe([b[0], b[1], 0.39], [b[0], b[1], 0.4], 0.8, 22, [0.24, 0.235, 0.22, -0.4], 0.4); }
  const beam = (z: number, half: number, deep: number, tall: number, bend: number): void => { const N = 14; for (let i = 0; i < N; i++) { const u0 = -half + 2 * half * i / N, u1 = u0 + 2 * half / N, f = (u: number): number => z + bend * Math.abs(u / half) ** 2.6; for (const s of [-1, 1]) { const q: V[] = [P(u0, s * deep, f(u0)), P(u1, s * deep, f(u1)), P(u1, s * deep, f(u1) + tall), P(u0, s * deep, f(u0) + tall)], o = P(0, s, 0); if (s > 0) q.reverse(); metal.at(x, y).quad(q[0], q[1], q[2], q[3], [o[0] - x, o[1] - y, 0], [0, 0, 1, 1], green); }
    metal.quad(P(u0, deep, f(u0)), P(u1, deep, f(u1)), P(u1, -deep, f(u1)), P(u0, -deep, f(u0)), [0, 0, -1], [0, 0, 1, 1], green); metal.quad(P(u0, -deep, f(u0) + tall), P(u1, -deep, f(u1) + tall), P(u1, deep, f(u1) + tall), P(u0, deep, f(u0) + tall), [0, 0, 1], [0, 0, 1, 1], green); }
    for (const s of [-1, 1]) { const u = s * half, z0 = z + bend, o = P(s, 0, 0), q: V[] = [P(u, -deep, z0), P(u, deep, z0), P(u, deep, z0 + tall), P(u, -deep, z0 + tall)]; if (s < 0) q.reverse(); metal.quad(q[0], q[1], q[2], q[3], [o[0] - x, o[1] - y, 0], [0, 0, 1, 1], green); } };
  beam(high - 0.95, w + 1.9, 0.42, 0.5, 0.5); beam(high - 0.45, w + 2.2, 0.52, 0.55, 0.6); beam(high - 2.7, w + 1.3, 0.24, 0.62, 0);
  for (const s of [-1, 1]) { const q = P(0, s * 0.6, 0), o = P(0, s, 0), r: Spot = [o[0] - x, o[1] - y]; metal.box(P(0, s * 0.46, 0)[0], P(0, s * 0.46, 0)[1], high - 2.55, a, 1.36, 0.2, 1.85, [0.05, 0.05, 0.042, 0.6], true); plate([q[0], q[1]], r, 1.12, high - 2.45, MOUNTAIN_PLATE, 0, 0.42); }
  const rope = (t: number): V => { const u = -w + 0.6 + t * (wide - 1.2); return P(u, -0.1, high - 3.1 - 1.5 * 4 * t * (1 - t)); }, straw = [0.42, 0.34, 0.2, -0.5]; for (let i = 0; i < 20; i++) metal.pipe(rope(i / 20), rope((i + 1) / 20), 0.1 + 0.07 * Math.sin(Math.PI * i / 20), 8, straw, 0.1 + 0.07 * Math.sin(Math.PI * (i + 1) / 20)); for (let i = 1; i < 7; i++) { const q = rope(i / 7); metal.pipe([q[0], q[1], q[2] - 0.08], [q[0], q[1], q[2] - 0.62], 0.05, 8, straw, 0.12); }
  for (const s of [-1, 1]) { const q = P(s * (w + 1), -2.5, 0); g.glow.box(q[0], q[1], 0.1, a, 0.4, 0.3, 0.25, [1, 0.86, 0.62, 5]); g.sources.push({ x: q[0], y: q[1], h: 5, c: [1, 0.84, 0.6], power: 0.7 }); }
}
/** Awnings over the pavements of the main street, from the kerb to the walls, a different cloth every few shops. */
export function arcades(g: Ground, streets: AreaStreet[], open: (x: number, y: number) => boolean): void {
  const { metal, glow, rnd } = g, POST = [0.085, 0.05, 0.035, -0.4], CLOTH: [number[], number[]][] = [[[0.5, 0.045, 0.03], [0.62, 0.55, 0.47]], [[0.52, 0.2, 0.16], [0.6, 0.53, 0.46]], [[0.04, 0.16, 0.2], [0.5, 0.5, 0.46]], [[0.3, 0.31, 0.3], [0.3, 0.31, 0.3]]];
  for (const s of streets) for (const k of [-1, 1]) for (let i = 1; i < s.p.length; i++) {
    const a = s.p[i - 1], b = s.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 4) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, A = Math.atan2(ux, uy), at = (t: number, o: number, z: number): V => [a[0] + ux * t + uy * k * (s.w + o), a[1] + uy * t - ux * k * (s.w + o), z], N = Math.floor(L / 3.6), step = L / Math.max(1, N); let cloth = CLOTH[Math.floor(rnd.next() * 4)], left = 0;
    for (let j = 0; j < N; j++) {
      const t = j * step, mid = at(t + step / 2, 1.4, 0), c0 = at(t + 0.3, 1.4, 0), c1 = at(t + step - 0.3, 1.4, 0); if (left-- <= 0) { cloth = CLOTH[Math.floor(rnd.next() * CLOTH.length)]; left = 2 + Math.floor(rnd.next() * 5); }
      if (![mid, c0, c1].every((q) => open(q[0], q[1]))) continue; const p = at(t + 0.1, 0.38, 0); metal.pipe([p[0], p[1], 0], [p[0], p[1], 3.75], 0.06, 8, POST); metal.pipe([p[0], p[1], 3.75], [p[0], p[1], 3.84], 0.075, 8, [0.45, 0.35, 0.05, 0.4]);
      const n = Math.max(4, Math.round(step / 0.3)); metal.at(mid[0], mid[1]); for (let q = 0; q < n; q++) { const t0 = t + step * q / n, t1 = t + step * (q + 1) / n, c = [...cloth[q % 2], -0.55], face = (v: V[], m: V): void => { if (k < 0) v.reverse(); metal.quad(v[0], v[1], v[2], v[3], m, [0, 0, 1, 1], c); };
        face([at(t1, 0.2, 2.72), at(t0, 0.2, 2.72), at(t0, 2.6, 3.4), at(t1, 2.6, 3.4)].reverse() as V[], [0, 0, 1]); face([at(t1, 0.2, 2.72), at(t0, 0.2, 2.72), at(t0, 2.6, 3.4), at(t1, 2.6, 3.4)], [0, 0, -1]); face([at(t1, 0.2, 2.42 + 0.05 * (q % 2)), at(t0, 0.2, 2.42 + 0.05 * (q % 2)), at(t0, 0.2, 2.74), at(t1, 0.2, 2.74)], [-uy * k, ux * k, 0]); }
      const r = at(t + step / 2, 0.22, 0); metal.box(r[0], r[1], 2.7, A, 0.05, step, 0.05, POST); if (j % 2 === 0) { const q = at(t + step / 2, 0.75, 0), z = 2.42; metal.pipe([q[0], q[1], z + 0.2], [q[0], q[1], 2.85], 0.015, 4, POST); for (let e = 0; e < 6; e++) { const R = (v: number): number => Math.max(0.02, 0.19 * Math.sin(Math.PI * v / 6)), Z = (v: number): number => z - 0.19 * Math.cos(Math.PI * v / 6); glow.pipe([q[0], q[1], Z(e)], [q[0], q[1], Z(e + 1)], R(e), 14, [1, 0.93, 0.8, 2.1], R(e + 1)); } g.sources.push({ x: q[0], y: q[1], h: 2.4, c: [1, 0.88, 0.7], power: 0.2 }); g.halo.push([q[0], q[1], z, 1, 0.88, 0.7, 1]); }
    }
  }
}
export type { Pile };

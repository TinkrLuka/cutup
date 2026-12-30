import type { Cell } from './shibuyaSheet.ts';
import type { Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import { KEEP, placer, type Ground } from './homesShape.ts';

// Famous things that stand in a town at their real spots: gates over a street, a clock tower, a great crab, a bridge. Places in metres, a: 0 north, right positive.

type V = [number, number, number];
type Sign = (m: Spot, n: Spot, w: number, y0: number, c: Cell, o: number, bright: number) => void;
const STEEL = [0.3, 0.31, 0.32, 0.5], PALE = [0.62, 0.57, 0.48, 0.2];
/** a smooth line through points given across and up */
const curve = (p: Spot[], n: number): Spot[] => { const out: Spot[] = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); out.push([f(0), f(1)]); } } return [...out, p[p.length - 1]]; };

/** The red gate: two bands full of bulbs that cross at the sides, a white name plate between them. */
export function redGate(g: Ground, sign: Sign, name: Cell, x: number, y: number, a: number, wide: number): void {
  const P = placer({ x, y, a }), c = Math.cos(a), s = Math.sin(a), k = wide / 9.6, W = 0.72, D = 0.2;
  const band = (line: Spot[], front: number): void => {
    const p = curve(line.map(([u, z]): Spot => [u * k, z]), 9); let gone = 0;
    const side = p.map((_, i): Spot => { const a1 = p[Math.max(0, i - 1)], b1 = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]); return [-(b1[1] - a1[1]) / l, (b1[0] - a1[0]) / l]; });
    for (let i = 0; i + 1 < p.length; i++) {
      const A = p[i], B = p[i + 1], m = side[i], n = side[i + 1], at = (q: Spot, r: Spot, o: number, v: number): V => P(q[0] + r[0] * o, front + v, q[1] + r[1] * o), red = [0.36, 0.012, 0.006, -0.8], rim = [0.05, 0.045, 0.045, 0.5];
      for (const f of [-1, 1]) { const q = [at(A, m, -W / 2, f * D), at(B, n, -W / 2, f * D), at(B, n, W / 2, f * D), at(A, m, W / 2, f * D)]; if (f > 0) q.reverse(); g.metal.at(x, y).quad(q[0], q[1], q[2], q[3], [s * f, c * f, 0], [0, 0, 1, 1], red); }
      for (const o of [-1, 1]) { const q = [at(A, m, o * W / 2, D), at(B, n, o * W / 2, D), at(B, n, o * W / 2, -D), at(A, m, o * W / 2, -D)]; if (o < 0) q.reverse(); g.metal.quad(q[3], q[2], q[1], q[0], [0, 0, o], [0, 0, 1, 1], rim); }
      // bulbs in groups of three across, a gap after every fourth row
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]); for (; gone < l; gone += 0.27) { const t = gone / l, q: Spot = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; for (const o of [-0.22, 0, 0.22]) for (const f of [-1, 1]) { const [X, Y, Z] = at(q, m, o, f * (D + 0.03)); g.glow.box(X, Y, Z - 0.045, a, 0.09, 0.06, 0.09, [1, 0.09, 0.02, 9]); } } gone -= l;
    }
  };
  band([[-4.75, 3.1], [-4.45, 5.2], [-3.3, 6.9], [-1.8, 7.55], [0, 7.7], [1.8, 7.55], [3.3, 6.9], [4.45, 5.2], [4.75, 3.1]], 0);
  band([[-4.7, 8.5], [-4.2, 7.1], [-3.1, 6.05], [-1.7, 5.6], [0, 5.5], [1.7, 5.6], [3.1, 6.05], [4.2, 7.1], [4.7, 8.5]], 0.46);
  for (const f of [-1, 1]) { const o = P(0, f * 0.75, 0); sign([o[0], o[1]], [s * f, c * f], 4.1 * k, 6.1, name, 0, 1); }
  for (const u of [-1, 1]) { const q = P(u * 4.75 * k, 0, 0); g.metal.box(q[0], q[1], 0, a, 0.5, 0.42, 3.3, [0.3, 0.3, 0.3, 0.5]); g.metal.box(q[0], q[1], 0, a, 0.66, 0.6, 0.35, [0.2, 0.2, 0.2, 0.4]); }
  for (const u of [-1.6, 0, 1.6]) { const q = P(u * k, 0.4, 0); g.metal.pipe([q[0], q[1], 5.05], [q[0], q[1], 5.2], 0.2, 10, [0.2, 0.2, 0.2, 0.5], 0.05); g.glow.box(q[0], q[1], 5.02, a, 0.24, 0.24, 0.04, [0.92, 1, 0.94, 10], true); }
  const q = P(0, -6, 0), r = P(0, 5, 0); g.sources.push({ x: q[0], y: q[1], h: 6, c: [1, 0.16, 0.08], power: 0.9 }, { x: r[0], y: r[1], h: 6, c: [1, 0.16, 0.08], power: 0.9 }, { x, y, h: 5, c: [0.95, 1, 0.95], power: 0.35 }); g.halo.push([x, y, 6.6, 1, 0.12, 0.05, 7]);
}

/** Two white posts and a straight light box across the street. */
export function mintGate(g: Ground, sign: Sign, name: Cell, x: number, y: number, a: number, wide: number): void {
  const P = placer({ x, y, a }), c = Math.cos(a), s = Math.sin(a), w = wide / 2;
  for (const u of [-1, 1]) { const q = P(u * w, 0, 0); g.metal.box(q[0], q[1], 0, a, 0.34, 0.34, 7.2, [0.75, 0.75, 0.74, 0.5]); const e = P(u * (w - 0.75), 0, 0); g.glow.box(e[0], e[1], 5.75, a, 1.1, 0.42, 1.15, [0.62, 0.32, 1, 2.4], true); }
  g.metal.box(x, y, 5.7, a, wide - 2.6, 0.36, 1.25, [0.6, 0.62, 0.62, 0.5], true); for (const f of [-1, 1]) sign([x, y], [s * f, c * f], Math.min(4.6, wide - 2.8), 5.75, name, 0.2, 1.2);
  g.sources.push({ x, y, h: 5.6, c: [0.7, 1, 0.9], power: 0.8 });
}

/** On the roof of the stone corner house: a square tower with four lit clocks and a small dome. */
export function clockTower(g: Ground, x: number, y: number, a: number, roof: number): void {
  const P = placer({ x, y, a }), c = Math.cos(a), s = Math.sin(a), { home, metal, glow } = g;
  const block = (z: number, w: number, h: number): void => home.box(x, y, z, a, w, w, h, [KEEP, 0.4, w, 3]), ledge = (z: number, w: number, h = 0.35): void => metal.box(x, y, z, a, w, w, h, [...PALE.slice(0, 3), -0.5], true);
  block(roof, 7.6, 2.2); ledge(roof + 2.1, 8.2); block(roof + 2.4, 6.2, 6.6); ledge(roof + 8.8, 7, 0.5); block(roof + 9.3, 5, 1.2); ledge(roof + 10.4, 5.4, 0.25); metal.pipe([x, y, roof + 10.6], [x, y, roof + 12.6], 2.3, 16, [0.16, 0.27, 0.22, -0.4], 0.5); metal.pipe([x, y, roof + 12.5], [x, y, roof + 16.5], 0.16, 6, STEEL, 0.03);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = P(i * 2.95, j * 2.95, 0); home.box(q[0], q[1], roof + 2.4, a, 0.9, 0.9, 6.5, [KEEP, 0.6, 0.9, 3]); }
  for (let k = 0; k < 4; k++) {
    const t = a + k * Math.PI / 2, n: V = [Math.sin(t), Math.cos(t), 0], r: V = [-n[1], n[0], 0], z = roof + 6, on = (u: number, v: number, o: number): V => [x + n[0] * (3.12 + o) + r[0] * u, y + n[1] * (3.12 + o) + r[1] * u, z + v], S = 28;
    glow.at(x, y); const mid = glow.corner(on(0, 0, 0.12), n, 0.5, 0.5, [1, 0.9, 0.72, 2.3]); let was = -1; for (let i = 0; i <= S; i++) { const e = i / S * Math.PI * 2, now = glow.corner(on(Math.cos(e) * 1.75, Math.sin(e) * 1.75, 0.12), n, 0, 0, [1, 0.9, 0.72, 2.3]); if (i) glow.tri(mid, was, now); was = now; }
    for (let i = 0; i < S; i++) { const e = i / S * Math.PI * 2, f = (i + 1) / S * Math.PI * 2; metal.pipe(on(Math.cos(e) * 1.85, Math.sin(e) * 1.85, 0.12), on(Math.cos(f) * 1.85, Math.sin(f) * 1.85, 0.12), 0.13, 5, [0.35, 0.3, 0.2, 0.7]); }
    for (let i = 0; i < 12; i++) { const e = i / 12 * Math.PI * 2; metal.pipe(on(Math.sin(e) * 1.3, Math.cos(e) * 1.3, 0.15), on(Math.sin(e) * 1.6, Math.cos(e) * 1.6, 0.15), i % 3 ? 0.04 : 0.075, 4, [0.02, 0.02, 0.02, 0.3]); }
    for (const [e, l, w] of [[(3 + 25 / 60) / 12 * Math.PI * 2, 0.95, 0.08], [25 / 60 * Math.PI * 2, 1.4, 0.055]]) metal.pipe(on(0, 0, 0.18), on(Math.sin(e) * l, Math.cos(e) * l, 0.18), w, 4, [0.02, 0.02, 0.02, 0.3], w * 0.6);
  }
  void c; void s;
}

/** A crab as wide as the house front, legs spread, lit from below. */
export function crab(g: Ground, sign: Sign, name: Cell, x: number, y: number, a: number): void {
  const t = a, n: V = [Math.sin(t), Math.cos(t), 0], r: V = [-n[1], n[0], 0], on = (u: number, v: number, o: number): V => [x + n[0] * o + r[0] * u, y + n[1] * o + r[1] * u, 9 + v], red = [0.4, 0.028, 0.008, -0.62], dark = [0.2, 0.012, 0.005, -0.5], cream = [0.62, 0.36, 0.2], tip = [0.12, 0.03, 0.02, 0.6], { metal } = g;
  /** darker on the back, pale underneath, mottled */
  const shell = (d: number[], low: number, spot: number): number[] => { const t = Math.max(0, Math.min(1, -low * 0.75 - 0.1)), m = 0.82 + 0.3 * (Math.sin(spot * 3.1) * Math.sin(spot * 1.7) * 0.5 + 0.5); return [0, 1, 2].map((i) => (d[i] + (cream[i] - d[i]) * t) * m).concat(d[3]); };
  const ball = (u: number, v: number, o: number, ru: number, rv: number, ro: number, data: number[], flat = 0): void => {
    metal.at(x, y); const A = 20, B = 12, ids: number[][] = []; for (let j = 0; j <= B; j++) { ids[j] = []; for (let i = 0; i <= A; i++) { const e = i / A * Math.PI * 2, f = j / B * Math.PI - Math.PI / 2, wob = 1 + flat * 0.05 * Math.cos(e * 7), U = Math.cos(e) * Math.cos(f) * wob, Vv = Math.sin(e) * Math.cos(f) * wob * (Math.sin(e) > 0 ? 1 : 0.8), O = Math.sin(f), N: V = [r[0] * U / ru + n[0] * O / ro, r[1] * U / ru + n[1] * O / ro, Vv / rv], l = Math.hypot(...N) || 1; ids[j][i] = metal.corner(on(u + U * ru, v + Vv * rv, o + O * ro), [N[0] / l, N[1] / l, N[2] / l], i / A, j / B, shell(data, Vv + O * 0.35, e * 3 + j * 1.7 + u * 5)); } }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { metal.tri(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]); metal.tri(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]); } };
  const limb = (p: V[], w: number[], c: number[]): void => { for (let i = 0; i + 1 < p.length; i++) { metal.pipe(on(p[i][0], p[i][1], p[i][2]), on(p[i + 1][0], p[i + 1][1], p[i + 1][2]), w[i], 8, i === p.length - 2 && p.length > 3 ? dark : c, w[i + 1]); if (i) ball(p[i][0], p[i][1], p[i][2], w[i] * 1.12, w[i] * 1.12, w[i] * 1.12, c); } };
  ball(0, 0, 0.75, 1.75, 1.25, 0.62, red, 1); for (const [u, v, o] of [[-0.7, 0.35, 1.28], [0.7, 0.35, 1.28], [0, -0.15, 1.38], [-0.45, -0.5, 1.25], [0.45, -0.5, 1.25]]) ball(u, v, o, 0.3, 0.24, 0.12, dark);
  for (const k of [-1, 1]) {
    metal.pipe(on(k * 0.35, -0.95, 0.95), on(k * 0.42, -1.3, 1.15), 0.06, 6, dark); ball(k * 0.42, -1.36, 1.17, 0.13, 0.13, 0.13, [0.01, 0.01, 0.01, 0.9]);
    for (const [i, lift] of [[0, 1.55], [1, 0.9], [2, 0.1], [3, -0.55]]) { const reach = 1 - Math.abs(i - 1) * 0.08; limb([[k * 1.35, 0.55 - i * 0.36, 0.7], [k * 2.35 * reach, 0.6 + lift * 0.85, 1.15], [k * 3.5 * reach, 0.1 + lift * 0.95, 0.95], [k * 4.35 * reach, -0.95 + lift * 0.9, 0.55]], [0.26, 0.24, 0.17, 0.04], red); }
    limb([[k * 1.2, -0.7, 0.85], [k * 2.05, -1.35, 1.25], [k * 1.75, -2.1, 1.45]], [0.3, 0.3, 0.3], red); ball(k * 1.55, -2.45, 1.45, 0.42, 0.62, 0.34, red); metal.pipe(on(k * 1.4, -2.9, 1.45), on(k * 1.0, -3.5, 1.45), 0.2, 7, red, 0.04); metal.pipe(on(k * 1.72, -2.85, 1.45), on(k * 1.42, -3.55, 1.45), 0.15, 7, tip, 0.03);
  }
  sign([x, y], [n[0], n[1]], 7.2, 11.6, name, 0.35, 1.05);
  for (const u of [-3, -1, 1, 3]) { const q = on(u, 0, 1.9); metal.pipe([q[0] - n[0] * 1.8, q[1] - n[1] * 1.8, 5.1], [q[0], q[1], 5.0], 0.04, 4, STEEL); g.glow.box(q[0], q[1], 4.95, t, 0.34, 0.2, 0.1, [1, 0.9, 0.7, 7]); }
  const q = on(0, 0, 4); g.sources.push({ x: q[0], y: q[1], h: 7, c: [1, 0.6, 0.35], power: 1 });
}

/** Ebisu bridge: a wide oval deck over the canal, green glass at its rim with steel fins above, a ring of light underneath. */
export function glassBridge(g: Ground, floor: Pile, sign: Sign, name: Cell, x: number, y: number, a: number, long: number, half: number): void {
  const P = placer({ x, y, a }), { metal, glow } = g, L = long / 2, S = 22, rim = (v: number): number => half + 4.6 * Math.cos(Math.min(1, Math.abs(v) / L) * Math.PI / 2) ** 0.8;
  for (const k of [-1, 1]) for (let i = 0; i < S; i++) {
    const v0 = -L + long * i / S, v1 = v0 + long / S, a0 = P(k * rim(v0), v0, 0), b0 = P(k * rim(v1), v1, 0), i0 = P(k * (half - 0.5), v0, 0), i1 = P(k * (half - 0.5), v1, 0), l = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), nx = (b0[1] - a0[1]) / l * k, ny = -(b0[0] - a0[0]) / l * k, up = (p: V, z: number, o = 0): V => [p[0] + nx * o, p[1] + ny * o, z];
    const deck = [i0, a0, b0, i1]; if (k < 0) deck.reverse(); floor.at(a0[0], a0[1]).quad(...(deck.map((p) => up(p, 0.012)) as [V, V, V, V]), [0, 0, 1], [a0[0], a0[1], b0[0], b0[1]], [4]);
    // lit glass outside, seen from the water; clear glass and fins above the deck
    const face1 = (o: number, z0: number, z1: number, f: number, data: number[], pile: Pile): void => { const q = [up(a0, z0, o), up(b0, z0, o), up(b0, z1, o), up(a0, z1, o)]; if (k * f < 0) q.reverse(); pile.at(a0[0], a0[1]).quad(q[0], q[1], q[2], q[3], [nx * f, ny * f, 0], [0, 0, 1, 1], data); };
    face1(0.12, -1.25, 0.12, 1, [0.32, 0.78, 0.74, 0.85], glow); face1(-0.02, 0, 0.85, -1, [0.14, 0.34, 0.33, 0.32], glow); face1(0.12, 0.12, 0.85, 1, [0.22, 0.52, 0.5, 0.5], glow);
    metal.pipe(up(a0, 1.15, 0.05), up(b0, 1.15, 0.05), 0.055, 6, [0.5, 0.52, 0.53, 0.9]); metal.pipe(up(a0, -1.3, 0.1), up(b0, -1.3, 0.1), 0.09, 6, STEEL); for (let j = 0; j < 4; j++) { const t = j / 4, q: V = [a0[0] + (b0[0] - a0[0]) * t, a0[1] + (b0[1] - a0[1]) * t, 0]; metal.box(q[0] + nx * 0.05, q[1] + ny * 0.05, j ? 0.85 : -1.25, Math.atan2(nx, ny), 0.035, 0.12, j ? 0.32 : 2.42, [0.45, 0.47, 0.48, 0.8]); }
  }
  // underside and its ring of light
  metal.box(x, y, -1.2, a, half * 2 + 4, long * 0.72, 0.1, [0.2, 0.2, 0.2, 0.3], true); const R = 5.2, n = 40; for (let i = 0; i < n; i++) { const e = i / n * Math.PI * 2, f = (i + 1) / n * Math.PI * 2; glow.pipe(P(Math.cos(e) * R * 1.25, Math.sin(e) * R, -1.45), P(Math.cos(f) * R * 1.25, Math.sin(f) * R, -1.45), 0.1, 5, [0.93, 0.98, 1, 7]); }
  for (const k of [-1, 1]) { const q = P(k * (rim(-L * 0.45) + 0.25), -L * 0.45, 0), d = P(k, 0, 0); sign([q[0], q[1]], [d[0] - x, d[1] - y], 3.4, -1.1, name, 0.2, 0.9); g.sources.push({ x: P(k * 7, 0, 0)[0], y: P(k * 7, 0, 0)[1], h: 4, c: [0.7, 1, 0.96], power: 0.5 }); }
}

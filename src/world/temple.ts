import type { Cell } from './shibuyaSheet.ts';
import type { AreaStreet, Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import { KAWARA, LACQUER, placer, RAFTERS, STONEWALL, type At, type Ground } from './homesShape.ts';

// The temple quarter of Asakusa at its real spots: the Thunder Gate with the giant paper lantern, the street of small shops,
// the two storey gate, the great hall and the five storey pagoda. Red lacquer, white plaster, green slats, all lit from below.

type V = [number, number, number];
export type Script = { lanterns: Cell[]; plaque: Cell; upright: Cell };
/** colours of the lacquer */
const RED = 0, WHITE = 1, GREEN = 2, GOLD = 3, STONE = 4;
const paint = (tone: number, flood: number): number[] => [LACQUER, 0.4, tone, flood];

/** a curved sheet of n by m pieces that faces towards `out` */
function sheet(s: Pile, at: (u: number, v: number) => V, n: number, m: number, out: V, uv: (u: number, v: number) => Spot, data: number[]): void {
  const p0 = at(0.5, 0.5); s.at(p0[0], p0[1]);
  const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], normal = (u: number, v: number): V => { const e = 0.01, a = at(Math.max(0, u - e), v), b = at(Math.min(1, u + e), v), c = at(u, Math.max(0, v - e)), d = at(u, Math.min(1, v + e)), p: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q: V = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], r: V = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...r) || 1; return [r[0] / l, r[1] / l, r[2] / l]; };
  const turn = dot(normal(0.5, 0.3), out) < 0, ids: number[][] = [];
  for (let j = 0; j <= m; j++) { ids[j] = []; for (let i = 0; i <= n; i++) { const k = normal(i / n, Math.min(0.98, j / m)), q = uv(i / n, j / m); ids[j][i] = s.corner(at(i / n, j / m), turn ? [-k[0], -k[1], -k[2]] : k, q[0], q[1], data); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = ids[j][i], b = ids[j][i + 1], c = ids[j + 1][i + 1], d = ids[j + 1][i]; if (turn) { s.tri(a, c, b); s.tri(a, d, c); } else { s.tri(a, b, c); s.tri(a, c, d); } }
}
interface Sweep { /** half the size at the eaves: across and along the ridge */ w: number; l: number; /** the same at the top */ tw: number; tl: number; z: number; rise: number; /** how far the corners bend up */ lift: number; /** half the size of the walls below */ bw: number; bl: number; flood: number; /** no eaves of its own: it goes on where another roof ends */ bare?: boolean }
/** A temple roof: tiles that hang in a curve, corners bent up, rows of red rafters with white ends under it. tl = l gives gables. */
function sweep(g: Ground, P: At, r: Sweep): void {
  const { home } = g, T = 0.55, bend = (u: number): number => r.lift * Math.abs(u * 2 - 1) ** 4, up = (t: number): number => t * (0.62 + 0.38 * t), run = Math.hypot(r.w - r.tw, r.rise), gabled = Math.abs(r.l - r.tl) < 0.01;
  for (let k = 0; k < 4; k++) {
    const across = k % 2 === 0, sign = k < 2 ? 1 : -1, o = P(across ? sign : 0, across ? 0 : sign, 0), m = P(0, 0, 0), side: V = [o[0] - m[0], o[1] - m[1], 0], wide = 2 * (across ? r.l : r.w);
    const on = (u: number, a: number, b: number, z: number): V => across ? P(sign * a, (u * 2 - 1) * b, z) : P((u * 2 - 1) * a, sign * b, z);
    const gable = gabled && !across, top = (u: number, t: number): V => on(u, r.w + (r.tw - r.w) * t, r.l + (r.tl - r.l) * t, r.z + r.rise * up(t) + bend(gable ? 0 : u) * (1 - t) ** 2 + (gable ? r.lift * (1 - t) ** 2 : 0));
    if (gable) { // white field with red beams, set back a little, and boards along the edge
      const inner = r.bw / r.w; sheet(home, (u, t) => { const p = top(0.5 + (u - 0.5) * inner, t), q = P(0, 0, 0); return [p[0] - side[0] * 0.7 + q[0] * 0, p[1] - side[1] * 0.7, p[2] - 0.25]; }, 6, 6, side, (u, t) => [u * wide, t * r.rise], paint(WHITE, r.flood * 0.5));
      for (const e of [0, 1]) for (let j = 0; j < 6; j++) { const a = top(e, j / 6), b = top(e, (j + 1) / 6); home.pipe([a[0], a[1], a[2] - 0.2], [b[0], b[1], b[2] - 0.2], 0.24, 4, paint(RED, r.flood * 0.6)); }
      for (const t of [0.12, 0.45]) { const a = top(0.5 - 0.5 * inner, t), b = top(0.5 + 0.5 * inner, t); home.pipe([a[0] - side[0] * 0.55, a[1] - side[1] * 0.55, a[2]], [b[0] - side[0] * 0.55, b[1] - side[1] * 0.55, b[2]], 0.2, 4, paint(RED, r.flood * 0.6)); } const a = top(0.5, 0.02), b = top(0.5, 0.95); home.pipe([a[0] - side[0] * 0.55, a[1] - side[1] * 0.55, a[2]], [b[0] - side[0] * 0.55, b[1] - side[1] * 0.55, b[2]], 0.2, 4, paint(RED, r.flood * 0.6));
    } else sheet(home, top, 10, 6, [side[0], side[1], 1.4], (u, t) => [u * wide, t * run], [KAWARA, 0.3, wide, run]);
    if (r.bare) continue;
    const low = (u: number, t: number): V => { const p = on(u, r.w + (r.bw - r.w) * t, r.l + (r.bl - r.l) * t, r.z - T + bend(u) * (1 - t) ** 2 + (gabled ? 0 : 0.35 * t)); return p; };
    if (gabled) { if (!gable) { sheet(home, (u, t) => { const p = top(u, t); return [p[0], p[1], p[2] - T]; }, 10, 6, [0, 0, -1], (u, t) => [u * wide, t * run], [RAFTERS, 0.4, 0, r.flood]); sheet(home, (u, t) => { const p = top(u, 0); return [p[0], p[1], p[2] - T * (1 - t)]; }, 10, 1, side, (u, t) => [u * wide, t * T], [RAFTERS, 0.4, 1, r.flood]); } }
    else { sheet(home, low, 10, 2, [0, 0, -1], (u, t) => [u * wide, t * (r.w - r.bw)], [RAFTERS, 0.4, 0, r.flood]); sheet(home, (u, t) => { const p = top(u, 0); return [p[0], p[1], p[2] - T * (1 - t)]; }, 10, 1, side, (u, t) => [u * wide, t * T], [RAFTERS, 0.4, 1, r.flood]); }
  }
  // tiles laid over the four edges
  if (!gabled) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let q = 0; q < 6; q++) { const e = (t: number): V => P(i * (r.w + (r.tw - r.w) * t), j * (r.l + (r.tl - r.l) * t), r.z + r.rise * up(t) + r.lift * (1 - t) ** 2 + 0.12); home.pipe(e(q / 6), e((q + 1) / 6), 0.24, 6, [KAWARA, 0.3, -1, 1]); }
}
/** the ridge with a tile at both ends */
function ridge(g: Ground, P: At, a: number, l: number, z: number, high: number): void { const m = P(0, 0, 0); g.home.box(m[0], m[1], z - 0.2, a, 0.7, 2 * l, high, [KAWARA, 0.3, -1, 1]); for (const k of [-1, 1]) { const q = P(0, k * l, 0); g.home.box(q[0], q[1], z - 0.5, a, 1.1, 0.5, high * 2, [KAWARA, 0.3, -1, 1]); } }

/** the giant paper lantern, letters to the front and to the back */
function paper(g: Ground, sign: Pile, P: At, c: Cell, v: number, u: number, z0: number, high: number, r: number): void {
  const { metal } = g, N = 28, M = 14, m = P(u, v, 0), form = (t: number): number => r * (1 - 0.42 * Math.abs(t * 2 - 1) ** 3.4);
  for (const back of [0, 1]) { sign.at(m[0], m[1]); const ids: number[][] = []; for (let j = 0; j <= M; j++) { ids[j] = []; for (let i = 0; i <= N; i++) { const e = (i / N - 0.5) * Math.PI + (back ? Math.PI : 0), t = j / M, R = form(t), p = P(u + Math.sin(e) * R, v - Math.cos(e) * R, z0 + t * high), glow = 0.95 - 0.35 * t; ids[j][i] = sign.corner(p, [p[0] - m[0], p[1] - m[1], 0], c.u + c.w * i / N, c.v + c.h * (1 - t), [glow, 0]); } } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { sign.tri(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1]); sign.tri(ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]); } }
  const gold = [0.62, 0.38, 0.1, 0.8], black = [0.02, 0.018, 0.016, 0.7]; metal.pipe([m[0], m[1], z0 - 0.38], [m[0], m[1], z0 + 0.02], r * 0.5, 24, gold, r * 0.6); metal.pipe([m[0], m[1], z0 - 0.38], [m[0], m[1], z0 - 0.37], 0.02, 24, gold, r * 0.5); metal.pipe([m[0], m[1], z0 + high - 0.02], [m[0], m[1], z0 + high + 0.3], r * 0.6, 24, black, r * 0.5); metal.pipe([m[0], m[1], z0 + high + 0.3], [m[0], m[1], z0 + high + 1.4], 0.06, 6, black);
}
/** a black and gold lantern of bronze */
function bronze(g: Ground, P: At, u: number, z: number, r: number): void { const m = P(u, 0, 0), black = [0.03, 0.026, 0.02, 0.8], gold = [0.7, 0.43, 0.1, 0.9]; for (const [a, b, r0, r1, c] of [[0, 0.3, 0.5, 0.95, black], [0.3, 0.75, 0.95, 1, gold], [0.75, 1.6, 1, 1, black], [1.6, 2.05, 1, 0.95, gold], [2.05, 2.4, 0.95, 0.4, black], [2.4, 3.6, 0.05, 0.05, black]] as [number, number, number, number, number[]][]) g.metal.pipe([m[0], m[1], z + a * r], [m[0], m[1], z + b * r], r0 * r, 14, c, r1 * r); }
/** a guardian in his niche: grey green, one arm raised, ribbons around him */
function guardian(g: Ground, P: At, u: number, v: number, front: number, k: number): void {
  const c = [0.06, 0.075, 0.055, 0.2], bone = (a: Spot3, b: Spot3, r: number, r1 = r): void => { const f = (q: Spot3): V => P(u + q[0] * k, v + front * q[1], q[2]); g.metal.pipe(f(a), f(b), r, 8, c, r1); };
  bone([0, 0, 1.55], [0, 0, 1.9], 0.8, 0.55); bone([-0.28, 0.1, 1.9], [-0.42, 0.25, 2.6], 0.17, 0.2); bone([-0.42, 0.25, 2.6], [-0.12, 0, 3.1], 0.21, 0.24); bone([0.3, 0.1, 1.9], [0.45, 0.2, 2.5], 0.17, 0.2); bone([0.45, 0.2, 2.5], [0.12, 0, 3.1], 0.21, 0.24);
  bone([0, 0, 2.95], [0.05, 0.05, 3.45], 0.33, 0.28); bone([0.05, 0.05, 3.45], [0, 0.05, 3.95], 0.28, 0.42); bone([0, 0.1, 3.98], [0, 0.15, 4.12], 0.15); bone([0, 0.18, 4.1], [0, 0.2, 4.36], 0.22, 0.2); bone([0, 0.18, 4.36], [0, 0.16, 4.58], 0.2, 0.05);
  bone([0.4, 0.05, 3.85], [0.85, 0.2, 4.15], 0.15, 0.13); bone([0.85, 0.2, 4.15], [0.7, 0.3, 4.65], 0.12, 0.08); bone([-0.4, 0.05, 3.85], [-0.8, 0.25, 3.45], 0.15, 0.13); bone([-0.8, 0.25, 3.45], [-0.45, 0.45, 3.2], 0.11, 0.08);
  for (let i = 0; i < 12; i++) { const f = (j: number): Spot3 => { const e = -0.5 + j / 12 * 4.2; return [Math.cos(e) * (1 + 0.12 * Math.sin(j * 2)), -0.25, 3.5 + Math.sin(e) * 1.15]; }; bone(f(i), f(i + 1), 0.05); }
}
type Spot3 = [number, number, number];
/** the parts all gates share: posts, beams, white fields with brackets */
class Frame {
  readonly g: Ground; readonly P: At; readonly a: number;
  constructor(g: Ground, P: At, a: number) { this.g = g; this.P = P; this.a = a; }
  block(u: number, v: number, z: number, w: number, l: number, h: number, tone: number, flood: number): void { const [x, y] = this.P(u, v, 0); this.g.home.box(x, y, z, this.a, w, l, h, paint(tone, flood), z > 1.5); }
  post(u: number, v: number, z: number, h: number, r: number, flood: number): void { const [x, y] = this.P(u, v, 0); this.g.home.pipe([x, y, z], [x, y, z + h], r, 16, paint(RED, flood)); if (z < 1) this.g.metal.pipe([x, y, z], [x, y, z + 0.55], r + 0.04, 16, [0.02, 0.018, 0.02, 0.5]); }
  slats(u0: number, u1: number, v: number, z: number, h: number, flood: number): void { const n = Math.round((u1 - u0) / 0.24); for (let i = 0; i < n; i++) this.block(u0 + (i + 0.5) * (u1 - u0) / n, v, z, 0.11, 0.09, h, GREEN, flood); }
  /** three stepped arms on the head of a post */
  arms(u: number, v: number, z: number, along: boolean, flood: number, k = 1): void { for (const [i, w] of [[0, 0.7], [1, 1.25], [2, 1.8]]) { this.block(u, v, z + i * 0.34 * k, along ? w * k : 0.34 * k, along ? 0.34 * k : w * k, 0.2 * k, RED, flood); for (const e of [-1, 1]) this.block(u + (along ? e * (w / 2 - 0.12) * k : 0), v + (along ? 0 : e * (w / 2 - 0.12) * k), z + (i * 0.34 + 0.2) * k, 0.26 * k, 0.26 * k, 0.14 * k, WHITE, flood * 0.8); } }
}

export function thunderGate(g: Ground, sign: Pile, script: Script, x: number, y: number, a: number): void {
  const P = placer({ x, y, a }), F = new Frame(g, P, a), Q = placer({ x, y, a: a + Math.PI / 2 }), U = [-7.5, -3.95, 3.95, 7.5], D = 2.75;
  for (const u of U) for (const v of [-D, 0, D]) if (v || Math.abs(u) > 3) F.post(u, v, 0, 6.9, 0.42, v ? 0.72 : 0.4);
  for (const k of [-1, 1]) {
    const lo = k < 0 ? U[0] : U[2], hi = k < 0 ? U[1] : U[3], mid = (lo + hi) / 2, w = hi - lo;
    F.block(mid, 0, 0, w, 0.2, 6.2, RED, 0.42); // the wall between front and back
    for (const u of [lo, hi]) F.block(u, 0, 0, 0.22, 2 * D, 6.2, RED, u === (k < 0 ? U[1] : U[2]) ? 0.5 : 0.34);
    for (const f of [-1, 1]) { const v = f * D; F.block(mid, v, 0, w, 0.3, 0.42, RED, 0.45); F.slats(lo + 0.4, hi - 0.4, v, 0.42, 1.5, 0.4); F.block(mid, v, 1.9, w, 0.34, 0.42, RED, 0.62); F.slats(lo + 0.4, hi - 0.4, v, 2.3, 0.55, 0.55); F.block(mid, v, 5.05, w, 0.34, 0.36, RED, 0.75); F.slats(lo + 0.4, hi - 0.4, v, 5.4, 0.7, 0.6); F.block(mid, f * 1.6, 1.2, w - 0.6, 1.4, 0.35, STONE, 0.3); guardian(g, P, mid, f * 1.45, f, k); const q = P(mid, f * 2.2, 0); g.sources.push({ x: P(mid, f * 5, 0)[0], y: P(mid, f * 5, 0)[1], h: 3.5, c: [1, 0.66, 0.4], power: 0.32 }); g.glow.box(q[0], q[1], 4.9, a, 0.5, 0.12, 0.08, [1, 0.8, 0.5, 4], true); }
  }
  for (const f of [-1, 1]) {
    const v = f * D; F.block(0, v, 6.1, 15.9, 0.46, 0.55, RED, 0.85); F.block(0, v, 7.55, 16.2, 0.5, 0.4, RED, 0.9); F.block(0, v, 6.62, 15.2, 0.16, 0.95, WHITE, 0.7); F.block(0, v, 7.9, 15.4, 0.14, 1.75, WHITE, 0.45); F.block(0, v, 8.7, 15.6, 0.24, 0.3, RED, 0.5);
    for (const u of [...U, -5.72, 5.72, -1.32, 1.32]) F.arms(u, v + f * 0.12, 6.6, false, 0.85, 0.95);
    // the green name plate
    const w = 2.5, q = P(0, v + f * 0.75, 0), n = P(0, v + f * 2, 0), r: Spot = [n[0] - P(0, v, 0)[0], n[1] - P(0, v, 0)[1]], l = Math.hypot(...r); F.block(0, v + f * 0.62, 6.52, w + 0.36, 0.16, 1.2, GOLD, 0.6); plate(sign, [q[0], q[1]], [r[0] / l, r[1] / l], w, 6.68, 0.88, script.plaque, 0.9);
  }
  F.block(0, 0, 6.75, 15.4, 2 * D, 0.2, RED, 0.62); for (let i = -4; i <= 4; i++) F.block(i * 0.86, 0, 6.6, 0.16, 2 * D, 0.18, RED, 0.8);
  sweep(g, Q, { w: 6.4, l: 10.2, tw: 0.05, tl: 10.2, z: 8.35, rise: 4.1, lift: 0.75, bw: D + 0.3, bl: 9, flood: 0.95 }); ridge(g, Q, a + Math.PI / 2, 10, 12.35, 0.75);
  paper(g, sign, P, script.lanterns[0], 0, 0, 2.95, 3.55, 1.72);
  g.sources.push({ x, y, h: 3, c: [1, 0.62, 0.36], power: 0.4 }); for (const f of [-1, 1]) { const q = P(0, f * 8, 0); g.sources.push({ x: q[0], y: q[1], h: 6, c: [1, 0.7, 0.45], power: 0.4 }); }
}
const plate = (s: Pile, m: Spot, n: Spot, w: number, z: number, h: number, c: Cell, bright: number): void => { const rx = -n[1], ry = n[0], L: V = [m[0] - rx * w / 2, m[1] - ry * w / 2, z], R: V = [m[0] + rx * w / 2, m[1] + ry * w / 2, z]; s.at(m[0], m[1]).quad(L, R, [R[0], R[1], z + h], [L[0], L[1], z + h], [n[0], n[1], 0], [c.u, c.v + c.h, c.u + c.w, c.v], [bright, 0]); };

/** The gate of two storeys before the great hall. */
export function treasureGate(g: Ground, sign: Pile, script: Script, x: number, y: number, a: number): void {
  const P = placer({ x, y, a }), F = new Frame(g, P, a), Q = placer({ x, y, a: a + Math.PI / 2 }), U = [-11.6, -7.6, -3.95, 3.95, 7.6, 11.6], D = 4.1;
  for (const u of U) for (const v of [-D, 0, D]) F.post(u, v, 0, 7.2, 0.46, v ? 0.62 : 0.5);
  for (const k of [-1, 1]) { const lo = k < 0 ? U[0] : U[4], hi = k < 0 ? U[1] : U[5], mid = (lo + hi) / 2; F.block(mid, 0, 0, hi - lo, 0.2, 6.4, RED, 0.4); for (const u of [lo, hi]) F.block(u, 0, 0, 0.2, 2 * D, 6.4, RED, 0.45); for (const f of [-1, 1]) { F.block(mid, f * D, 0, hi - lo, 0.3, 0.4, RED, 0.4); F.slats(lo + 0.45, hi - 0.45, f * D, 0.4, 1.5, 0.35); F.block(mid, f * D, 1.85, hi - lo, 0.34, 0.4, RED, 0.5); F.block(mid, f * D, 5.2, hi - lo, 0.34, 0.36, RED, 0.6); F.slats(lo + 0.45, hi - 0.45, f * D, 5.5, 0.8, 0.5); guardian(g, P, mid, f * 2.4, f, k); F.block(mid, f * 2.5, 1.2, 3, 1.8, 0.35, STONE, 0.3); } }
  for (const f of [-1, 1]) { F.block(0, f * D, 6.35, 24, 0.5, 0.55, RED, 0.75); F.block(0, f * D, 6.9, 23.4, 0.16, 1, WHITE, 0.6); F.block(0, f * D, 7.8, 24.4, 0.5, 0.4, RED, 0.8); for (const u of [...U, -9.6, -5.8, 0, 5.8, 9.6]) F.arms(u, f * (D + 0.12), 6.88, false, 0.8); }
  for (const k of [-1, 1]) { F.block(k * 11.7, 0, 6.9, 0.16, 2 * D, 1, WHITE, 0.6); F.block(k * 11.7, 0, 7.8, 0.5, 2 * D + 0.4, 0.4, RED, 0.8); F.block(k * 11.6, 0, 6.35, 0.5, 2 * D, 0.55, RED, 0.7); }
  F.block(0, 0, 7.05, 23, 2 * D, 0.2, RED, 0.5);
  sweep(g, Q, { w: 8.9, l: 16.2, tw: 4.5, tl: 11.8, z: 8.7, rise: 2, lift: 0.8, bw: D + 0.3, bl: 12, flood: 0.85 });
  // the walk around the upper floor and its walls
  F.block(0, 0, 10.6, 25.4, 11, 0.3, RED, 0.6); for (const f of [-1, 1]) for (const h of [10.95, 11.3, 11.65]) { F.block(0, f * 5.35, h, 25.2, 0.12, 0.12, RED, 0.75); F.block(f * 12.55, 0, h, 0.12, 10.8, 0.12, RED, 0.75); } for (const f of [-1, 1]) { for (let i = -8; i <= 8; i++) F.block(i * 1.55, f * 5.35, 10.9, 0.16, 0.16, 1, RED, 0.75); for (let i = -3; i <= 3; i++) F.block(f * 12.55, i * 1.6, 10.9, 0.16, 0.16, 1, RED, 0.75); }
  F.block(0, 0, 10.8, 22.4, 7.6, 3.6, WHITE, 0.62); for (const u of [-11.2, -7.4, -3.8, 0, 3.8, 7.4, 11.2]) for (const f of [-1, 1]) { F.post(u, f * 3.85, 10.8, 3.6, 0.3, 0.8); F.arms(u, f * 4, 13.5, false, 0.9, 1.1); } for (const f of [-1, 1]) { for (const z of [11.9, 13.35, 14.3]) { F.block(0, f * 3.9, z, 22.8, 0.3, 0.26, RED, 0.85); F.block(f * 11.25, 0, z, 0.3, 7.8, 0.26, RED, 0.85); } for (const v of [-3.8, 0, 3.8]) F.post(f * 11.25, v, 10.8, 3.6, 0.3, 0.8); }
  sweep(g, Q, { w: 9.2, l: 16.6, tw: 4.6, tl: 11.6, z: 15.2, rise: 2.9, lift: 1, bw: 4.1, bl: 11.4, flood: 1 }); sweep(g, Q, { w: 4.9, l: 12, tw: 0.05, tl: 12, z: 17.9, rise: 4, lift: 0, bw: 4.4, bl: 11, flood: 0.5, bare: true }); ridge(g, Q, a + Math.PI / 2, 11.9, 21.8, 0.9);
  paper(g, sign, P, script.lanterns[1], 0, 0, 3, 3.3, 1.45); for (const k of [-1, 1]) bronze(g, P, k * 5.8, 3, 0.95);
  for (const f of [-1, 1]) { const q = P(0, f * 6.6, 0), o = P(0, 0, 0), n: Spot = [(q[0] - o[0]) / 6.6 * f * f, (q[1] - o[1]) / 6.6], e = P(0, f * 5.6, 0); plate(sign, [e[0], e[1]], n, 1.3, 12, 2.4, script.upright, 0.9); }
  for (const f of [-1, 1]) for (const u of [-9, 0, 9]) { const q = P(u, f * 8, 0); g.sources.push({ x: q[0], y: q[1], h: 6, c: [1, 0.6, 0.36], power: 0.36 }); } g.sources.push({ x, y, h: 3, c: [1, 0.62, 0.36], power: 0.36 });
}

/** The great hall under its steep roof, on a stone base with a wide flight of steps. */
export function greatHall(g: Ground, sign: Pile, script: Script, x: number, y: number, a: number): void {
  const P = placer({ x, y, a }), F = new Frame(g, P, a), Q = placer({ x, y, a: a + Math.PI / 2 }), H = 2.3, B = 16, D = 15;
  for (let k = 0; k < 4; k++) { const [w, d] = k % 2 ? [39, 20.5] : [41, 19.5], R = placer({ x, y, a: a + k * Math.PI / 2 }), o = R(0, 1, 0); g.home.quad(R(w / 2, d, 0), R(-w / 2, d, 0), R(-w / 2, d, H), R(w / 2, d, H), [o[0] - x, o[1] - y, 0], [0, 0, w, H], [STONEWALL, 0.3, w, H]); } F.block(0, 0, H - 0.05, 41.4, 39.4, 0.22, STONE, 0.35); for (let i = 0; i < 9; i++) F.block(0, -19.5 - i * 0.42, 0, 19, 0.44, H - (i + 1) * 0.24, STONE, 0.3);
  F.block(0, 0, H, 2 * B, 2 * D, 8, RED, 0.36);
  for (const f of [-1, 1]) { for (const z of [H + 5.2, H + 7.4]) { F.block(0, f * D, z, 2 * B + 0.6, 0.6, 0.5, RED, 0.8); F.block(f * B, 0, z, 0.6, 2 * D + 0.6, 0.5, RED, 0.75); } F.block(0, f * (D + 0.05), H + 5.7, 2 * B, 0.2, 1.7, WHITE, 0.62); F.block(f * (B + 0.05), 0, H + 5.7, 0.2, 2 * D, 1.7, WHITE, 0.6); }
  for (let i = 0; i <= 8; i++) { const u = -B + i * B / 4; for (const f of [-1, 1]) { F.post(u, f * (D + 0.3), H, 7.6, 0.5, 0.62); F.arms(u, f * (D + 0.6), H + 6.2, false, 0.85, 1.4); F.post(f * (B + 0.3), -D + i * D / 4, H, 7.6, 0.5, 0.55); F.arms(f * (B + 0.6), -D + i * D / 4, H + 6.2, true, 0.8, 1.4); } }
  // doors of gold behind slats, wide open in the middle
  for (let i = 0; i < 8; i++) { const u = -B + (i + 0.5) * B / 4, mid = i === 3 || i === 4; F.block(u, -D - 0.12, H + 0.3, 3.1, 0.16, 4.7, mid ? GOLD : GREEN, mid ? 1.1 : 0.32); for (const v of [D + 0.12]) F.block(u, v, H + 0.3, 3.1, 0.16, 4.7, GREEN, 0.25); for (const f of [-1, 1]) F.block(f * (B + 0.12), -D + (i + 0.5) * D / 4, H + 0.3, 0.16, 2.9, 4.7, i % 3 ? WHITE : GREEN, 0.4); }
  sweep(g, Q, { w: 21.5, l: 22.5, tw: 12, tl: 15.6, z: H + 8.6, rise: 6, lift: 1.3, bw: D + 0.6, bl: B + 0.6, flood: 0.85 }); sweep(g, Q, { w: 12.6, l: 16.2, tw: 0.05, tl: 16.2, z: H + 14.4, rise: 11.4, lift: 0, bw: 11.6, bl: 15, flood: 0.4, bare: true }); ridge(g, Q, a + Math.PI / 2, 16, H + 25.6, 1.5);
  // the porch over the steps
  const R = placer({ x: P(0, -21, 0)[0], y: P(0, -21, 0)[1], a }); for (const u of [-8.5, -3, 3, 8.5]) { F.post(u, -23.2, 0, H + 6, 0.42, 0.75); } F.block(0, -23.2, H + 5.4, 18, 0.5, 0.6, RED, 0.85); sweep(g, R, { w: 10.5, l: 4.6, tw: 9.6, tl: 0.05, z: H + 6.8, rise: 2.6, lift: 0.6, bw: 8.8, bl: 2.4, flood: 0.95 });
  paper(g, sign, P, script.lanterns[1], -21.4, 0, H + 1.9, 3.4, 1.5); const e = P(0, -25.8, 0), n0 = P(0, -1, 0); plate(sign, [e[0], e[1]], [n0[0] - x, n0[1] - y], 2.4, H + 6.9, 0.01, script.plaque, 0);
  for (const u of [-14, -5, 5, 14]) { const q = P(u, -26, 0), r = P(u, 24, 0); g.sources.push({ x: q[0], y: q[1], h: 6, c: [1, 0.62, 0.36], power: 0.36 }, { x: r[0], y: r[1], h: 6, c: [1, 0.62, 0.36], power: 0.2 }); }
}

/** Five storeys on top of a white hall, a bronze spire with nine rings. */
export function pagoda(g: Ground, x: number, y: number, a: number): void {
  const P = placer({ x, y, a }), F = new Frame(g, P, a);
  F.block(0, 0, 0, 17, 17, 5.4, WHITE, 0.42); for (let i = 0; i <= 6; i++) for (const f of [-1, 1]) { F.post(-8.5 + i * 17 / 6, f * 8.55, 0, 5.4, 0.28, 0.45); F.post(f * 8.55, -8.5 + i * 17 / 6, 0, 5.4, 0.28, 0.45); } for (const z of [0.1, 2.6, 5]) for (const f of [-1, 1]) { F.block(0, f * 8.55, z, 17.4, 0.3, 0.34, RED, 0.5); F.block(f * 8.55, 0, z, 0.3, 17.4, 0.34, RED, 0.5); }
  sweep(g, P, { w: 11, l: 11, tw: 5.4, tl: 5.4, z: 6.1, rise: 2.4, lift: 0.6, bw: 8.6, bl: 8.6, flood: 0.7 });
  let z = 8.3; for (let i = 0; i < 5; i++) {
    const b = 4.5 - i * 0.3, e = 8.4 - i * 0.42, last = i === 4, h = 3.5 - i * 0.12;
    F.block(0, 0, z, b * 2 + 2, b * 2 + 2, 0.24, RED, 0.8); for (const f of [-1, 1]) for (const q of [0.55, 0.95]) { F.block(0, f * (b + 0.95), z + q, b * 2 + 2, 0.1, 0.1, RED, 0.9); F.block(f * (b + 0.95), 0, z + q, 0.1, b * 2 + 2, 0.1, RED, 0.9); }
    F.block(0, 0, z, b * 2, b * 2, h, WHITE, 0.85); for (let j = 0; j < 4; j++) { const u = -b + j * b * 2 / 3; for (const f of [-1, 1]) { F.post(u, f * b, z, h, 0.22, 0.95); F.post(f * b, u, z, h, 0.22, 0.95); F.arms(u, f * (b + 0.3), z + h - 1.1, false, 1.1, 1.15); F.arms(f * (b + 0.3), u, z + h - 1.1, true, 1.1, 1.15); } }
    for (const f of [-1, 1]) for (const q of [1.5, h - 1.25]) { F.block(0, f * b, z + q, b * 2 + 0.3, 0.24, 0.22, RED, 1); F.block(f * b, 0, z + q, 0.24, b * 2 + 0.3, 0.22, RED, 1); } for (const f of [-1, 1]) { F.block(0, f * (b + 0.02), z + 0.3, b * 0.6, 0.12, h - 1.6, GREEN, 0.7); F.block(f * (b + 0.02), 0, z + 0.3, 0.12, b * 0.6, h - 1.6, GREEN, 0.7); }
    sweep(g, P, { w: e, l: e, tw: last ? 0.3 : b - 0.1, tl: last ? 0.3 : b - 0.1, z: z + h + 0.75, rise: last ? 4.4 : 1.5, lift: 0.8, bw: b, bl: b, flood: 1.25 }); z += h + 2.05;
  }
  const top = z + 2.6, green = [0.12, 0.17, 0.13, 0.6]; g.metal.pipe([x, y, top - 1], [x, y, top + 13.5], 0.16, 8, green, 0.06); g.metal.box(x, y, top - 0.4, a, 1.5, 1.5, 0.8, green); for (let i = 0; i < 9; i++) { const r = 1.15 - i * 0.055, q = top + 1.6 + i * 0.95; g.metal.pipe([x, y, q], [x, y, q + 0.2], r, 18, green); g.metal.pipe([x, y, q + 0.2], [x, y, q + 0.6], r, 18, green, 0.2); g.metal.pipe([x, y, q - 0.3], [x, y, q], 0.2, 18, green, r); } g.metal.pipe([x, y, top + 13.3], [x, y, top + 14], 0.3, 10, [0.6, 0.45, 0.15, 0.9], 0.05);
  for (const [u, v] of [[-12, -12], [12, -12], [12, 12], [-12, 12]]) { const q = P(u, v, 0); g.glow.box(q[0], q[1], 0.2, a, 0.6, 0.4, 0.4, [1, 0.8, 0.5, 3]); g.sources.push({ x: q[0], y: q[1], h: 6, c: [1, 0.66, 0.36], power: 0.28 }); } g.halo.push([x, y, z - 4, 1, 0.5, 0.15, 24]);
}

/** The tall broadcasting tower across the river: a net of pale steel, three legs at the foot and round at the top, two decks, lit in cool blue. */
export function skyTower(g: Ground, x: number, y: number, a: number, high: number): void {
  const { metal, glow } = g, k = high / 634, n = 12, floors = 22, body = 497, wide = (h: number): number => (9.5 + 25 * (1 - h / body) ** 1.45) * k;
  const on = (i: number, h: number): V => { const e = a + i / n * Math.PI * 2, tri = Math.max(0, 1 - h / 300) * 0.2, r = wide(h) * (1 + tri * Math.cos(3 * (e - a))); return [x + Math.sin(e) * r, y + Math.cos(e) * r, h * k]; };
  for (let f = 0; f < floors; f++) { const h0 = body * f / floors, h1 = body * (f + 1) / floors, c = [0.36, 0.58, 1, 2.6 - 1.2 * f / floors], r = (1.5 - 0.8 * f / floors) * k; for (let i = 0; i < n; i++) { glow.pipe(on(i, h0), on(i, h1), r, 4, c); glow.pipe(on(i, h0), on(i + 1, h1), r * 0.55, 3, c); glow.pipe(on(i + 1, h0), on(i, h1), r * 0.55, 3, c); glow.pipe(on(i, h1), on(i + 1, h1), r * 0.5, 3, c); } }
  glow.pipe([x, y, 0], [x, y, 480 * k], 8 * k, 10, [0.1, 0.3, 0.85, 1.1], 5 * k);
  for (const [h, r, t] of [[340, 27, 20], [440, 20, 13]]) { metal.pipe([x, y, (h - 12) * k], [x, y, h * k], 14 * k, 24, [0.75, 0.86, 1, -9], r * k); metal.pipe([x, y, h * k], [x, y, (h + t) * k], r * k, 24, [0.75, 0.86, 1, -9], r * 0.96 * k); for (const z of [0.2, 0.6]) glow.pipe([x, y, (h + t * z) * k], [x, y, (h + t * (z + 0.17)) * k], (r + 0.25) * k, 28, [1, 0.93, 0.8, 8]); metal.pipe([x, y, (h + t) * k], [x, y, (h + t + 6) * k], r * 0.96 * k, 24, [0.6, 0.72, 0.85, -3], 9 * k); }
  glow.pipe([x, y, 497 * k], [x, y, 560 * k], 4.2 * k, 10, [0.5, 0.7, 1, 1.6], 3 * k); glow.pipe([x, y, 560 * k], [x, y, 634 * k], 3 * k, 10, [0.5, 0.7, 1, 1.6], 1.4 * k); for (const h of [500, 634]) glow.box(x, y, h * k, a, 2.4 * k, 2.4 * k, 2.4 * k, [1, 0.05, 0.02, 12]);
  g.halo.push([x, y, 350 * k, 0.35, 0.6, 1, 46], [x, y, 450 * k, 0.35, 0.6, 1, 34]);
}

/** a round red paper lantern on hoops, black rings above and below */
function small(g: Ground, x: number, y: number, z: number, r: number): void {
  const rows = 12, sides = 14, { glow, metal } = g; glow.at(x, y); let last: number[] = [];
  for (let j = 0; j <= rows; j++) { const t = j / rows * 2 - 1, hoop = j % 2 ? 1 : 0.965, w = r * Math.sqrt(1 - t * t * 0.8) * hoop, k = (0.5 + 0.55 * (1 - Math.abs(t + 0.15))) * (j % 2 ? 1.1 : 0.62), now: number[] = []; for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, n: V = [Math.cos(a), Math.sin(a), 0]; now.push(glow.corner([x + n[0] * w, y + n[1] * w, z + t * r * 1.12], n, i / sides, j / rows, [0.95, 0.045, 0.02, 0.85 * k])); } if (last.length) for (let i = 0; i < sides; i++) { glow.tri(last[i], last[i + 1], now[i + 1]); glow.tri(last[i], now[i + 1], now[i]); } last = now; }
  for (const f of [-1, 1]) metal.pipe([x, y, z + f * r * 1.1 - 0.03], [x, y, z + f * r * 1.1 + 0.03], r * 0.5, 12, [0.02, 0.018, 0.016, 0.5]); metal.pipe([x, y, z + r * 1.1], [x, y, z + r * 1.1 + 0.4], 0.012, 4, [0.03, 0.03, 0.03, 0.3]);
}

/** Red paper lanterns under the eaves of the small shops, and white globes on poles above them. */
export function shopLanterns(g: Ground, streets: AreaStreet[], free: (x: number, y: number) => boolean): void {
  for (const s of streets) { if (s.n !== 'Nakamise Street') continue; let gone = 2;
    for (let i = 1, n = 0; i < s.p.length; i++) { const a = s.p[i - 1], b = s.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      for (; gone < l; gone += 1.5, n++) for (const k of [-1, 1]) { const o = s.w + 0.75, x = a[0] + ux * gone + uy * k * o, y = a[1] + uy * gone - ux * k * o; if (!free(x + uy * k * 2.2, y - ux * k * 2.2)) continue;
        small(g, x, y, 2.95, 0.3); if (n % 6 === 0) { g.metal.pipe([x, y, 0], [x, y, 5.1], 0.05, 6, [0.4, 0.05, 0.03, 0.4]); for (let q = 0; q < 6; q++) { const e = (t: number): number => 0.23 * Math.sin(Math.PI * t / 6), z = (t: number): number => 5.3 - 0.23 * Math.cos(Math.PI * t / 6); g.glow.pipe([x, y, z(q)], [x, y, z(q + 1)], Math.max(0.02, e(q)), 18, [1, 0.94, 0.82, 2.6], Math.max(0.02, e(q + 1))); } g.sources.push({ x, y, h: 5, c: [1, 0.9, 0.76], power: 0.3 }); } } gone -= l; } }
}

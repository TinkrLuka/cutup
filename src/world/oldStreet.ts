import type { Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import { BANNERS, CURTAINS, LAMPSIGNS, type Cell } from './shibuyaSheet.ts';
import { BOARDS, KAWARA, placer, STONEWALL, type Ground } from './homesShape.ts';

// What makes an old street live, as in the post towns of the Kiso valley and the lanes of Gion: railed balconies on heavy beams, split curtains
// over the doors, benches, barrels, banners, lit shop signs under small roofs, a water wheel, the notice board of the town.

type V = [number, number, number];
const wood = (seed: number): number[] => [BOARDS, seed, 1, 1], DARK = [0.035, 0.024, 0.018, -0.5];
/** a picture on both sides of nothing: cloth or paper */
export function cloth(s: Pile, a: Spot, b: Spot, n: Spot, z0: number, z1: number, c: Cell, bright: number, wave = 0, both = false): void {
  const N = 8, P = (t: number, z: number, o: number): V => [a[0] + (b[0] - a[0]) * t + n[0] * o, a[1] + (b[1] - a[1]) * t + n[1] * o, z]; s.at(a[0], a[1]);
  for (const f of both ? [1, -1] : [1]) for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, o0 = Math.sin(i * 1.9) * wave, o1 = Math.sin((i + 1) * 1.9) * wave, k = bright * (1 + (o1 - o0) * 6), u0 = c.u + c.w * (f > 0 ? t0 : 1 - t0), u1 = c.u + c.w * (f > 0 ? t1 : 1 - t1); if (f > 0) s.quad(P(t0, z0, o0), P(t1, z0, o1), P(t1, z1, o1 * 0.2), P(t0, z1, o0 * 0.2), [n[0], n[1], 0], [u0, c.v + c.h, u1, c.v], [k, 0]); else s.quad(P(t1, z0, o1 - 0.004), P(t0, z0, o0 - 0.004), P(t0, z1, o0 * 0.2 - 0.004), P(t1, z1, o1 * 0.2 - 0.004), [-n[0], -n[1], 0], [u1, c.v + c.h, u0, c.v], [k, 0]); }
}

/** The front of one house. q to r along the street, n out of the wall. Says whether the house has a balcony in place of the little roof. */
export function dress(g: Ground, sign: Pile, q: Spot, r: Spot, n: Spot, l: number, eaves: number, seed: number, post: boolean): boolean {
  const { home, metal, glow, rnd } = g, ux = (r[0] - q[0]) / l, uy = (r[1] - q[1]) / l, A = Math.atan2(ux, uy), at = (t: number, o: number): Spot => [q[0] + ux * t + n[0] * o, q[1] + uy * t + n[1] * o];
  const balcony = post && eaves > 4.7 && l > 4.5 && seed * 23.3 % 1 < 0.55;
  // a low footing of field stones
  if (post) { const a = at(0, 0.09), b = at(l, 0.09); home.at(q[0], q[1]).quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], 0.3], [a[0], a[1], 0.3], [n[0], n[1], 0], [0, 0, l, 0.3], [STONEWALL, seed, l, 1]); }
  else for (let t = 0.3; t + 1.7 < l; t += 1.9) if (rnd.next() < 0.5) { // Kyoto: a curved skirt of split bamboo keeps the splashes off the wall
    const steps: Spot[] = [[0.42, 0.02], [0.36, 0.34], [0.22, 0.62], [0.05, 0.8]]; for (let i = 0; i < 21; i++) for (let k = 0; k < 3; k++) { const s = at(t + 0.05 + i * 0.085, steps[k][0]), e = at(t + 0.05 + i * 0.085, steps[k + 1][0]); metal.pipe([s[0], s[1], steps[k][1]], [e[0], e[1], steps[k + 1][1]], 0.026, 3, [0.12, 0.085, 0.042, -0.4]); } }
  if (balcony) {
    const deep = 0.62, B = (t: number, o: number, z: number, along: number, out: number, high: number): void => { const p = at(t, o); home.box(p[0], p[1], z, A, out, along, high, wood(seed), true); };
    B(l / 2, deep / 2, 2.92, l - 0.1, deep, 0.09); for (let t = 0.3; t < l; t += 0.95) B(t, deep / 2 + 0.05, 2.72, 0.14, deep + 0.22, 0.2);
    for (const z of [3.28, 3.52, 3.78]) B(l / 2, deep - 0.06, z, l - 0.1, z > 3.7 ? 0.09 : 0.05, z > 3.7 ? 0.08 : 0.05); for (let t = 0.12; t < l; t += (l - 0.24) / Math.max(1, Math.round(l / 0.95)) - 1e-4) B(t, deep - 0.06, 3, 0.08, 0.08, 0.86);
    if (l > 7) for (const t of [0.14, l - 0.14]) B(t, deep - 0.06, 0, 0.17, 0.17, eaves - 0.1);
  }
  const edge = balcony ? 0.5 : 0.8, top = balcony ? 2.68 : 2.6; let free = 0.4;
  // curtains over the door, wide or narrow
  if (l > 3 && rnd.next() < (post ? 0.55 : 0.4)) { const w = Math.min(l - 0.8, rnd.next() < 0.3 ? 3.4 : 1.75), t = rnd.range(0.3, Math.max(0.31, l - w - 0.3)), c = CURTAINS[Math.floor(rnd.next() * CURTAINS.length)], a = at(t, edge), b = at(t + w, edge), n1 = Math.max(1, Math.round(w / 1.7)); metal.pipe([a[0], a[1], top], [b[0], b[1], top], 0.022, 6, DARK); for (let i = 0; i < n1; i++) cloth(sign, at(t + w * i / n1, edge), at(t + w * (i + 1) / n1, edge), n, top - 0.86, top, c, 0.34, 0.035); }
  for (let t = rnd.range(0.4, 1.4); t < l - 1; t += rnd.range(1.6, 3.6)) {
    const k = rnd.next(), p = at(t, 0.42); free = t;
    if (k < 0.2) { home.box(p[0], p[1], 0.38, A, 0.36, 1.5, 0.06, wood(seed), true); for (const e of [-0.6, 0.6]) { const f = at(t + e, 0.42); home.box(f[0], f[1], 0, A, 0.3, 0.08, 0.38, wood(seed)); } }
    else if (k < 0.32 && post) for (const [e, z] of [[0, 0], [0.62, 0], [0.31, 0.6]] as Spot[]) { const f = at(t + e, 0.4); home.pipe([f[0], f[1], z], [f[0], f[1], z + 0.58], 0.29, 14, wood(seed + 0.2), 0.29); home.pipe([f[0], f[1], z + 0.57], [f[0], f[1], z + 0.58], 0.29, 14, wood(seed + 0.2), 0.01); for (const h of [0.12, 0.44]) metal.pipe([f[0], f[1], z + h], [f[0], f[1], z + h + 0.05], 0.3, 14, [0.24, 0.17, 0.08, -0.3]); }
    else if (k < 0.62) for (let i = 0; i < 1 + rnd.next() * 3; i++) { const f = at(t + i * 0.42, 0.36), h = rnd.range(0.2, 0.34); metal.pipe([f[0], f[1], 0], [f[0], f[1], h], 0.11, 12, [[0.2, 0.075, 0.035, -0.4], [0.035, 0.06, 0.11, 0.5], [0.13, 0.13, 0.125, -0.4]][Math.floor(rnd.next() * 3)], 0.15); g.pots?.push([f[0], f[1], rnd.range(0.045, 0.085), h]); }
    else if (k < 0.7 && post) { // a cloth banner on a pole
      const f = at(t, 0.75), c = BANNERS[Math.floor(rnd.next() * BANNERS.length)], e: Spot = [f[0] + n[0] * 0.48, f[1] + n[1] * 0.48], m: Spot = [ux, uy]; metal.pipe([f[0], f[1], 0], [f[0], f[1], 2.55], 0.018, 6, [0.4, 0.4, 0.38, 0.4]); metal.pipe([f[0], f[1], 2.5], [e[0], e[1], 2.5], 0.012, 5, [0.4, 0.4, 0.38, 0.4]); cloth(sign, e, f, [-m[0], -m[1]], 0.62, 2.48, c, 0.36, 0.03, true); }
    else if (k < 0.8) { // a red paper umbrella over a bench
      if (!post || l < 6) continue; const f = at(t, 0.95), z = 2.25, R = 1.15; metal.pipe([f[0], f[1], 0], [f[0], f[1], z + 0.42], 0.03, 6, [0.15, 0.1, 0.06, -0.3]); metal.pipe([f[0], f[1], z], [f[0], f[1], z + 0.4], R, 20, [0.33, 0.02, 0.014, -0.9], 0.03); metal.pipe([f[0], f[1], z + 0.39], [f[0], f[1], z - 0.01], 0.03, 20, [0.33, 0.03, 0.02, -0.5], R - 0.01); home.box(f[0], f[1], 0.36, A, 0.7, 1.7, 0.06, [BOARDS, seed, 1, 1], true); metal.box(f[0], f[1], 0.42, A, 0.72, 1.72, 0.025, [0.3, 0.012, 0.012, -0.6]); }
  }
  // a lit sign under its own small roof, read from both ways along the street
  if (rnd.next() < (post ? 0.42 : 0.5) && l > 3) { const t = rnd.range(0.5, l - 0.5), c = LAMPSIGNS[post ? Math.floor(rnd.next() * 3) : 1 + Math.floor(rnd.next() * 4)], z = balcony ? 1.75 : 1.72, o = edge + 0.28, f = at(t, o), h = 0.86; home.box(f[0], f[1], z - 0.05, A, 0.4, 0.26, 0.05, wood(seed), true); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = at(t + i * 0.11, o + j * 0.18); home.box(p[0], p[1], z, A, 0.035, 0.035, h, wood(seed)); }
    home.box(f[0], f[1], z + h, A, 0.56, 0.44, 0.05, [KAWARA, seed, -1, 1], true); for (const s of [-1, 1]) { const m: Spot = [ux * s, uy * s], a: Spot = [f[0] + m[0] * 0.1 - n[0] * 0.17 * s, f[1] + m[1] * 0.1 - n[1] * 0.17 * s], b: Spot = [f[0] + m[0] * 0.1 + n[0] * 0.17 * s, f[1] + m[1] * 0.1 + n[1] * 0.17 * s], left = s * (m[1] * n[0] - m[0] * n[1]) > 0; cloth(sign, left ? b : a, left ? a : b, m, z, z + h, c, 0.95); }
    glow.box(...at(t, o + 0.19), z, A, 0.01, 0.2, h, [1, 0.78, 0.5, 1.1]); g.sources.push({ x: at(t, o + 0.5)[0], y: at(t, o + 0.5)[1], h: 2, c: [1, 0.74, 0.44], power: 0.09 }); g.halo.push([f[0], f[1], z + 0.4, 1, 0.68, 0.36, 0.9]); }
  void free; return balcony;
}

/** a wheel of dark boards that turns no more, in its stone trough */
export function waterWheel(g: Ground, x: number, y: number, a: number): void {
  const P = placer({ x, y, a }), R = 1.75, hub = 1.85, w = 0.62, n = 20, { home, metal } = g, on = (e: number, r: number, u: number): V => P(u, Math.sin(e) * r, hub - Math.cos(e) * r), oak = [BOARDS, 0.3, 1, 1];
  for (const u of [-w / 2, w / 2]) { for (let i = 0; i < n; i++) { const e = i / n * Math.PI * 2, f = (i + 1) / n * Math.PI * 2; for (const r of [R, R - 0.36]) home.pipe(on(e, r, u), on(f, r, u), 0.055, 5, oak); } for (let i = 0; i < 6; i++) { const e = i / 6 * Math.PI * 2; home.pipe(on(e, 0, u), on(e, R - 0.3, u), 0.055, 5, oak); } }
  for (let i = 0; i < n; i++) { const e = i / n * Math.PI * 2, A = on(e, R, -w / 2), B = on(e, R, w / 2), C = on(e + 0.14, R - 0.38, w / 2), D = on(e + 0.14, R - 0.38, -w / 2), N: V = [0, 0, 1]; home.at(x, y).quad(A, B, C, D, N, [0, 0, w, 0.4], oak); home.quad(B, A, D, C, [0, 0, -1], [0, 0, w, 0.4], oak); }
  home.pipe(P(-1, 0, hub), P(1, 0, hub), 0.1, 10, oak); for (const u of [-0.75, 0.75]) { const q = P(u, 0, 0); home.box(q[0], q[1], 0, a, 0.2, 0.3, hub + 0.1, oak); }
  for (const u of [-1.05, 1.05]) { const q = P(u, 0, 0); home.box(q[0], q[1], 0, a, 0.32, 4.4, 0.42, [STONEWALL, 0.4, 4, 0.4]); } const q = P(0, -2.6, 0); metal.box(q[0], q[1], hub * 2 - 0.1, a, 0.4, 2.2, 0.12, DARK, true); g.sources.push({ x: P(1.6, 0, 0)[0], y: P(1.6, 0, 0)[1], h: 1, c: [1, 0.72, 0.42], power: 0.12 });
}
/** the board where the lords of the land hung their orders: planks under a roof behind a fence */
export function noticeBoard(g: Ground, x: number, y: number, a: number): void {
  const P = placer({ x, y, a }), { home } = g, oak = [BOARDS, 0.7, 1, 1], B = (u: number, v: number, z: number, w: number, l: number, h: number): void => { const q = P(u, v, 0); home.box(q[0], q[1], z, a, w, l, h, oak, true); };
  for (const k of [0, 1, 2, 3]) { const R = placer({ x, y, a: a + k * Math.PI / 2 }), d = k % 2 ? 2 : 1, w = k % 2 ? 2 : 4, m = [R(-w / 2, d, 0), R(w / 2, d, 0), R(w / 2, d, 0.55), R(-w / 2, d, 0.55)], o = R(0, 1, 0); home.at(x, y).quad(m[1], m[0], m[3], m[2], [o[0] - x, o[1] - y, 0], [0, 0, w, 0.55], [STONEWALL, 0.6, w, 0.55]); } B(0, 0, 0.5, 4, 2, 0.06);
  for (const u of [-1.6, 0, 1.6]) B(u, 0, 0.5, 0.15, 0.15, 2.9); for (const [u, z, w, h] of [[-0.8, 2.3, 1.3, 0.7], [0.8, 2.35, 1.35, 0.6], [-0.85, 1.4, 1.2, 0.75], [0.8, 1.45, 1.4, 0.7]]) { B(u, 0.12, z, w, 0.04, h); const q = P(u, 0.145, 0); g.metal.box(q[0], q[1], z + 0.06, a, w - 0.14, 0.012, h - 0.12, [0.32, 0.24, 0.15, -0.4]); for (let i = 0; i < Math.floor((w - 0.3) / 0.12); i++) { const e = P(u - w / 2 + 0.2 + i * 0.12, 0.155, 0); g.metal.box(e[0], e[1], z + 0.1 + (i % 3) * 0.04, a, 0.035, 0.006, h - 0.24 - (i % 3) * 0.05, [0.03, 0.025, 0.02, -0.4]); } }
  for (const k of [-1, 1]) { const A = P(-2.1, k * 0.85, 3.2), C = P(2.1, k * 0.85, 3.2), D = P(2.1, 0, 3.75), E = P(-2.1, 0, 3.75), o = P(0, k, 0), n: V = [(o[0] - x) * 0.55, (o[1] - y) * 0.55, 0.83]; if (k < 0) home.at(x, y).quad(A, C, D, E, n, [0, 0, 4.2, 1], [KAWARA, 0.4, 4.2, 1]); else home.at(x, y).quad(C, A, E, D, n, [0, 0, 4.2, 1], [KAWARA, 0.4, 4.2, 1]); if (k < 0) home.quad(E, D, C, A, [0, 0, -1], [0, 0, 4.2, 1], oak); else home.quad(D, E, A, C, [0, 0, -1], [0, 0, 4.2, 1], oak); }
  for (let i = 0; i < 12; i++) B(-1.9 + i * 0.345, 0.92, 0.55, 0.05, 0.05, 0.55); B(0, 0.92, 0.95, 4, 0.05, 0.05); const q = P(0, 2, 0); g.sources.push({ x: q[0], y: q[1], h: 3, c: [1, 0.76, 0.46], power: 0.3 });
}

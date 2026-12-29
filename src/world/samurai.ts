import { BOARDS, EARTH, KAWARA, STONEWALL, THATCH, type Ground } from './homesShape.ts';
import type { Spot } from '../sim/area.ts';

// The quarter of the warriors in Kanazawa: earth walls on field stones with a small tiled roof along every lane, straw mats hung on
// them against the winter, wooden gates with a roof of their own, dark lamp posts.

type V = [number, number, number];
/** One piece of wall beside the lane from a to b. (ox, oy) points away from the lane, run: metres along the lane at a. */
export function earthWall(g: Ground, a: Spot, b: Spot, ox: number, oy: number, l: number, run: number, own: number): void {
  const { home, metal } = g, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, P = (t: number, o: number, h: number): V => [a[0] + ux * t + ox * o, a[1] + uy * t + oy * o, h], e = l + 0.03, r = run - 0.03, front: V = [-ox, -oy, 0], back: V = [ox, oy, 0]; home.at(a[0], a[1]);
  const strip = (o0: number, h0: number, o1: number, h1: number, n: V, data: number[], v0: number, v1: number, flip = false): void => { if (flip) home.quad(P(-0.03, o0, h0), P(e, o0, h0), P(e, o1, h1), P(-0.03, o1, h1), n, [r, v0, run + e, v1], data); else home.quad(P(e, o0, h0), P(-0.03, o0, h0), P(-0.03, o1, h1), P(e, o1, h1), n, [run + e, v0, r, v1], data); };
  strip(0.74, 0, 0.8, 0.5, front, [STONEWALL, own, l, 0.5], 0, 0.5); strip(0.8, 0.5, 0.88, 0.5, [0, 0, 1], [STONEWALL, own, l, 0.5], 0.5, 0.58); strip(0.88, 0.5, 0.92, 1.78, front, [EARTH, own, l, 1.3], 0.5, 1.78); strip(1.5, 0, 1.46, 1.78, back, [EARTH, own, l, 1.3], 0, 1.78, true);
  // two rows of tiles on rafters
  const q = Math.hypot(0.62, 0.3); strip(0.56, 1.76, 1.18, 2.08, [-ox * 0.45, -oy * 0.45, 0.89], [KAWARA, own, l, q], 0, q); strip(1.8, 1.76, 1.18, 2.08, [ox * 0.45, oy * 0.45, 0.89], [KAWARA, own, l, q], 0, q, true); strip(0.56, 1.69, 0.56, 1.76, front, [BOARDS, own, 1, 1], 0, 0.07); strip(0.92, 1.69, 0.56, 1.69, [0, 0, -1], [BOARDS, own, 1, 1], 0, 0.36); strip(1.08, 2.06, 1.08, 2.17, front, [KAWARA, own, -1, 1], 0, 0.11); strip(1.28, 2.06, 1.28, 2.17, back, [KAWARA, own, -1, 1], 0, 0.11, true); strip(1.08, 2.17, 1.28, 2.17, [0, 0, 1], [KAWARA, own, -1, 1], 0, 0.2);
  metal.at(a[0], a[1]); const H = Math.atan2(ux, uy); for (let t = Math.ceil(run / 0.9) * 0.9 - run; t < l; t += 0.9) metal.box(a[0] + ux * t + ox * 0.74, a[1] + uy * t + oy * 0.74, 1.6, H, 0.36, 0.07, 0.09, [0.06, 0.04, 0.026, 0], true);
  // mats of rice straw between two bamboo poles
  if ((Math.floor(run / 17) * 0.618 + own) % 1 < 0.5) { strip(0.81, 0.62, 0.86, 1.5, front, [THATCH, own, 0, 1], 0, 0.88); for (const [o, h] of [[0.785, 0.72], [0.825, 1.42]]) metal.pipe(P(-0.03, o, h), P(e, o, h), 0.028, 5, [0.42, 0.33, 0.16, 0.3]); }
}
/** The fence of Kakunodate: black boards with a lath over every joint, on a foot of field stones, a slanting board on top. */
export function boardFence(g: Ground, a: Spot, b: Spot, ox: number, oy: number, l: number, run: number, own: number): void {
  const { home, metal } = g, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, P = (t: number, o: number, h: number): V => [a[0] + ux * t + ox * o, a[1] + uy * t + oy * o, h], e = l + 0.02, H = Math.atan2(ux, uy), BLACK = [0.03, 0.026, 0.023, -0.03], GREY = [0.085, 0.078, 0.07, -0.03]; home.at(a[0], a[1]); metal.at(a[0], a[1]);
  home.quad(P(e, 0.74, 0), P(0, 0.74, 0), P(0, 0.8, 0.36), P(e, 0.8, 0.36), [-ox, -oy, 0], [run + e, 0, run, 0.36], [STONEWALL, own, l, 0.5]); home.quad(P(e, 0.8, 0.36), P(0, 0.8, 0.36), P(0, 0.95, 0.36), P(e, 0.95, 0.36), [0, 0, 1], [run + e, 0, run, 0.15], [STONEWALL, own, l, 0.5]);
  const m = P(l / 2, 0.95, 0); metal.box(m[0], m[1], 0.36, H, 0.05, e, 1.42, BLACK); for (const [h, w] of [[0.36, 0.13], [1.0, 0.09], [1.68, 0.12]]) { const q = P(l / 2, 0.93, 0); metal.box(q[0], q[1], h, H, w, e, 0.1, BLACK, true); }
  metal.quad(P(e, 0.74, 1.8), P(0, 0.74, 1.8), P(0, 1.16, 1.9), P(e, 1.16, 1.9), [-ox * 0.23, -oy * 0.23, 0.97], [0, 0, 1, 1], GREY); metal.quad(P(e, 0.74, 1.76), P(0, 0.74, 1.76), P(0, 0.74, 1.8), P(e, 0.74, 1.8), [-ox, -oy, 0], [0, 0, 1, 1], GREY); metal.quad(P(0, 1.16, 1.78), P(e, 1.16, 1.78), P(e, 1.16, 1.9), P(0, 1.16, 1.9), [ox, oy, 0], [0, 0, 1, 1], GREY);
  for (let t = Math.ceil(run / 0.42) * 0.42 - run; t < l; t += 0.42) { const q = P(t, 0.915, 0); metal.box(q[0], q[1], 0.42, H, 0.03, 0.045, 1.3, BLACK); } for (let t = Math.ceil(run / 2.5) * 2.5 - run; t < l; t += 2.5) { const q = P(t, 0.95, 0); metal.box(q[0], q[1], 0, H, 0.16, 0.15, 1.8, BLACK); }
}
/** A gate in the wall: posts, two board doors, a tiled roof, a paper lamp. (x, y): on the edge of the lane */
export function gate(g: Ground, x: number, y: number, ox: number, oy: number, own: number, dark = false): void {
  const { home, metal, glow, sources, halo } = g, rx = oy, ry = -ox, a = Math.atan2(-ox, -oy), at = (u: number, o: number, z: number): V => [x + rx * u + ox * o, y + ry * u + oy * o, z], WOOD = dark ? [0.03, 0.025, 0.021, -0.03] : [0.075, 0.048, 0.03, 0], n: V = [-ox, -oy, 0], W = 1.5; metal.at(x, y); home.at(x, y);
  for (const u of [-W, W]) metal.box(...at(u, 0.72, 0), a, 0.24, 0.24, 2.75, WOOD); metal.box(...at(0, 0.72, 2.3), a, 2 * W + 0.7, 0.2, 0.26, WOOD, true); metal.box(...at(0, 0.72, 2.72), a, 2 * W + 1.1, 0.2, 0.16, WOOD, true);
  const L = at(W - 0.1, 0.7, 0), R = at(0.1 - W, 0.7, 0); home.quad(R, L, [L[0], L[1], 2.32], [R[0], R[1], 2.32], n, [0, 0, 2 * W - 0.2, 2.32], [BOARDS, own, 1, 1]); for (const u of [-1.05, -0.35, 0.35, 1.05]) metal.box(...at(u, 0.67, 0.1), a, 0.07, 0.05, 2.15, WOOD); for (const h of [0.35, 1.2, 2]) metal.box(...at(0, 0.66, h), a, 2 * W - 0.3, 0.05, 0.11, WOOD); metal.box(...at(0, 0.655, 0.1), a, 0.03, 0.05, 2.2, [0.01, 0.008, 0.006, 0]);
  const half = 2.35, q = Math.hypot(1.15, 0.55); for (const k of [-1, 1]) { const o0 = 0.95 + k * 1.15, s = [at(-half, o0, 2.78), at(half, o0, 2.78), at(half, 0.95, 3.33), at(-half, 0.95, 3.33)], N: V = [ox * k * 0.43, oy * k * 0.43, 0.9]; if (k < 0) home.quad(s[1], s[0], s[3], s[2], N, [0, 0, 2 * half, q], [KAWARA, own, 2 * half, q]); else home.quad(s[0], s[1], s[2], s[3], N, [0, 0, 2 * half, q], [KAWARA, own, 2 * half, q]);
    const d = [at(-half, o0, 2.7), at(half, o0, 2.7), at(half, 0.95, 3.25), at(-half, 0.95, 3.25)]; if (k < 0) home.quad(d[0], d[1], d[2], d[3], [-N[0], -N[1], -N[2]], [0, 0, 2 * half, q], [BOARDS, own, 1, 1]); else home.quad(d[1], d[0], d[3], d[2], [-N[0], -N[1], -N[2]], [0, 0, 2 * half, q], [BOARDS, own, 1, 1]); if (k < 0) home.quad(d[1], d[0], s[0], s[1], n, [0, 0, 2 * half, 0.08], [BOARDS, own, 1, 1]); }
  home.box(...at(0, 0.95, 3.27), a, 2 * half, 0.24, 0.22, [KAWARA, own, -1, 1]);
  const c = [1, 0.72, 0.4], l = at(own < 0.5 ? W + 0.02 : -W - 0.02, 0.5, 1.72); glow.box(...l, a, 0.2, 0.16, 0.34, [1, 0.78, 0.5, 2.6], true); halo.push([l[0], l[1], 1.9, 1, 0.66, 0.34, 0.9]); sources.push({ x: l[0] - ox * 0.9, y: l[1] - oy * 0.9, h: 2.3, c, power: 0.26 });
}

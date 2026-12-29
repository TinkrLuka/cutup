import { placer, type Ground } from './homesShape.ts';
import type { Pile } from './areaShape.ts';
import { COIN_BOARD, COIN_SIGN, type Cell } from './shibuyaSheet.ts';
import type { Spot } from '../sim/area.ts';

// Coin car parks, after photographs: bays drawn in white with an orange line around, a red plate that comes up behind the wheels, stops of
// concrete, a pay machine under a small roof, a yellow board with the prices, a lit sign on a post, a fence to the neighbours.

type V = [number, number, number];
type Board = (at: Spot, n: Spot, w: number, y0: number, h: number, c: Cell, o: number, bright: number) => void;
const STEEL = [0.42, 0.43, 0.44, 0.5], GREEN = [0.1, 0.24, 0.2, 0.4], RED = [0.42, 0.05, 0.05, 0.3];

/** One of them. (x, y): middle; deg: which way the noses point, out to the street; n bays, wide metres along the street. line: the paint for white */
export function coinPark(g: Ground, paint: Pile, concrete: Pile, board: Board, [x, y, deg, n, wide]: number[], deep: number, line: { white: number; orange: number }): void {
  const { metal, glow, sources, halo } = g, a = deg * Math.PI / 180, P = placer({ x, y, a }), back = -deep / 2, side = wide / 2, at = (u: number, v: number): Spot => { const p = P(u, v, 0); return [p[0], p[1]]; }, out: Spot = [Math.sin(a), Math.cos(a)], strip = (u0: number, v0: number, u1: number, v1: number, w: number, c: number, z = 0.0085): void => paint.strip(at(u0, v0), at(u1, v1), w, z, [c]);
  metal.at(x, y); // seen along the noses the first bay is on the left; the machine stands on the right
  const W = 2.65, v0 = back + 0.55, v1 = v0 + 5; const from = -side + 0.42;
  for (let i = 0; i <= n; i++) { const u = from + i * W; strip(u, v0, u, v1, 0.12, line.white); if (i < n) { const m = u + W / 2, r = P(m, v0 + 1.35, 0); strip(m - 0.5, v1 - 0.28, m + 0.5, v1 - 0.28, 0.1, line.orange);
      for (const k of [-0.55, 0.55]) { const s = P(m + k, v0 + 0.5, 0); concrete.box(s[0], s[1], 0, a, 0.62, 0.15, 0.12, []); }
      metal.box(r[0], r[1], 0.012, a, 1.25, 0.5, 0.05, RED, true); metal.box(r[0], r[1], 0.06, a, 0.5, 0.36, 0.03, [0.55, 0.42, 0.06, 0.4]); const b = P(m + 0.86, v0 + 1.35, 0); metal.box(b[0], b[1], 0.012, a, 0.34, 0.3, 0.1, RED); } }
  strip(from, v1 + 0.08, from + n * W, v1 + 0.08, 0.13, line.orange); strip(from, v0, from + n * W, v0, 0.1, line.white);
  // fence at the back and on both sides: posts, rails, thin wires
  const fence = (u0: number, w0: number, u1: number, w1: number): void => { const p = P(u0, w0, 0), q = P(u1, w1, 0), l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(l / 2)), t = (k: number, h: number): V => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, h]; for (let i = 0; i <= m; i++) metal.pipe(t(i / m, 0), t(i / m, 1.2), 0.03, 6, GREEN); for (const h of [0.12, 0.4, 0.68, 0.94, 1.17]) metal.pipe(t(0, h), t(1, h), h > 1 ? 0.024 : 0.009, 4, GREEN); };
  fence(-side + 0.12, back + 0.16, side - 0.12, back + 0.16); for (const k of [-1, 1]) fence(k * (side - 0.12), back + 0.16, k * (side - 0.12), back + 5.2);
  // the pay machine under its roof, and the board with the prices
  const u = side - 0.95, M = P(u, v1 - 1.2, 0), f = P(u, v1 - 0.86, 0); concrete.box(M[0], M[1], 0, a, 1.35, 1.1, 0.14, [], true); metal.box(M[0], M[1], 0.14, a, 0.62, 0.6, 1.5, [0.52, 0.53, 0.54, 0.4], true); metal.box(f[0], f[1], 0.3, a, 0.5, 0.03, 0.42, [0.05, 0.1, 0.32, 0.4]); glow.box(f[0], f[1], 1.12, a, 0.34, 0.035, 0.24, [0.4, 0.9, 0.75, 2.2]); glow.box(f[0], f[1], 0.86, a, 0.4, 0.035, 0.12, [1, 0.35, 0.12, 1.4]);
  for (const k of [-0.58, 0.58]) { const p = P(u + k, v1 - 1.6, 0); metal.pipe([p[0], p[1], 0], [p[0], p[1], 2.3], 0.035, 6, STEEL); } metal.box(M[0], M[1], 2.3, a, 1.4, 1.3, 0.07, [0.16, 0.2, 0.42, 0.5], true); const tube = P(u, v1 - 1.05, 0); glow.box(tube[0], tube[1], 2.255, a, 0.9, 0.07, 0.04, [0.95, 1, 0.97, 14], true); halo.push([tube[0], tube[1], 2.2, 0.9, 1, 0.96, 1]); sources.push({ x: f[0] + out[0] * 0.9, y: f[1] + out[1] * 0.9, h: 2.3, c: [0.92, 1, 0.97], power: 0.2 });
  const B = at(u, back + 0.75); for (const k of [-0.95, 0.95]) { const p = P(u + k * 0.9, back + 0.7, 0); metal.pipe([p[0], p[1], 0], [p[0], p[1], 2.75], 0.035, 6, STEEL); } board(B, out, 1.9, 1.85, 0.95, COIN_BOARD, 0.03, 0.9);
  // the sign on its post by the street, readable from both ways
  const S = at(side - 0.42, v1 + 0.95), r: Spot = [out[1], -out[0]]; metal.pipe([S[0], S[1], 0], [S[0], S[1], 4.7], 0.06, 8, STEEL); metal.box(S[0], S[1], 3.05, a, 0.24, 1.36, 1.56, STEEL, true); for (const k of [1, -1]) board(S, [r[0] * k, r[1] * k], 1.28, 3.09, 1.48, COIN_SIGN, 0.135, 1.05);
  const lamp = P(side - 0.42, v1 + 0.3, 4.62); metal.pipe([S[0], S[1], 4.6], lamp, 0.03, 5, STEEL); glow.box(lamp[0], lamp[1], 4.56, a, 0.3, 0.42, 0.05, [0.92, 1, 0.98, 40], true); halo.push([lamp[0], lamp[1], 4.55, 0.9, 1, 0.96, 2.2]); const mid = at(0, 0.4); sources.push({ x: mid[0], y: mid[1], h: 5, c: [0.92, 1, 0.97], power: 0.42 });
}

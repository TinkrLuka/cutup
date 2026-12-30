import type { AreaLine, Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import { cloth } from './oldStreet.ts';
import { PAVE, paperLantern, placer, type Ground } from './homesShape.ts';
import { BANNERS, CURTAINS, STALLS } from './shibuyaSheet.ts';

// The island of Nakasu in Fukuoka: food stalls on wheels along the Naka river, and the house front of coloured light by the bridge.

type V = [number, number, number];
const POLE = [0.07, 0.07, 0.075, 0.3], TARPS = [[0.02, 0.035, 0.075, -0.25], [0.02, 0.06, 0.04, -0.25], [0.09, 0.016, 0.014, -0.25], [0.05, 0.045, 0.04, -0.25]];

/** One stall. a: the way it looks. */
function stall(g: Ground, sign: Pile, x: number, y: number, a: number, i: number): void {
  const { metal, glow, sources, halo } = g, P = placer({ x, y, a }), luck = (k: number): number => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1, W = 2.7 + luck(1) * 0.7, D = 2.4, tarp = TARPS[(i * 7 + (i >> 1)) % 4], n: Spot = [Math.sin(a), Math.cos(a)], back: Spot = [-n[0], -n[1]], side: Spot = [Math.cos(a), -Math.sin(a)];
  const box = (u: number, v: number, z: number, w: number, l: number, h: number, c: number[], under = false): void => { const p = P(u, v, 0); metal.box(p[0], p[1], z, a, w, l, h, c, under); }, at = (u: number, v: number): Spot => { const p = P(u, v, 0); return [p[0], p[1]]; };
  for (const u of [-1, 1]) for (const v of [-1, 1]) box(u * W / 2, v * D / 2, 0, 0.06, 0.06, 2.4, POLE);
  // a tent roof that falls to the front and over the guests, its hem hanging down
  metal.at(x, y); const ridge = 2.62 + luck(2) * 0.24, low = 2.18 + luck(3) * 0.14, F = D / 2 + 0.85, B = D / 2 + 0.15, w = W / 2 + 0.25;
  for (const [v0, z0, v1, z1] of [[F, low, 0, ridge], [0, ridge, -B, low]]) { const s = v0 > 0 ? 1 : -1, nn: V = [n[0] * 0.3 * s, n[1] * 0.3 * s, 0.95]; metal.quad(P(w, v0, z0), P(w, v1, z1), P(-w, v1, z1), P(-w, v0, z0), nn, [0, 0, 1, 1], tarp); metal.quad(P(-w, v0, z0 - 0.03), P(-w, v1, z1 - 0.03), P(w, v1, z1 - 0.03), P(w, v0, z0 - 0.03), [0, 0, -1], [0, 0, 1, 1], [0.3, 0.22, 0.13, -1.6]); }
  box(0, F, low - 0.2, 2 * w, 0.03, 0.2, tarp, true); for (const u of [-1, 1]) box(u * w, (F - B) / 2, low - 0.16, 0.03, F + B, 0.2, tarp, true);
  // back wall with shelves, the counter, pots, bottles
  const t = 0.55 + luck(4) * 0.5, wood = (k: number): number[] => [0.34 * k * t, 0.2 * k * t, 0.1 * k * t, -1], inside = wood(1.1); g.home.box(...at(0, 1.6), 0, a, 5.2, 6.6, 0.03, [PAVE, 0.4, 6, 3]); box(0, -D / 2, 0.02, W, 0.05, 2.25, luck(5) < 0.4 ? [0.2, 0.19, 0.17, -0.9] : wood(0.6))
  for (let k = 0; k < 4; k++) box(-W / 2 + 0.45 + k * 0.6, -D / 2 + 0.04, 1.98, 0.42, 0.02, 0.2, [[0.62, 0.58, 0.46, -1.2], [0.55, 0.5, 0.2, -1.2]][(k + i) % 2]); for (const z of [1.35, 1.75]) { box(0, -D / 2 + 0.16, z, W - 0.3, 0.26, 0.03, inside, true); for (let k = 0; k < 11; k++) box(-W / 2 + 0.35 + k * 0.24, -D / 2 + 0.16, z + 0.03, 0.075, 0.075, 0.17 + 0.05 * ((k * 3 + i) % 4), [[0.05, 0.16, 0.06, -1.4], [0.4, 0.2, 0.05, -1.4], [0.5, 0.48, 0.42, -1.5], [0.35, 0.04, 0.03, -1.4]][(k + i) % 4]); }
  box(0, 0.62, 0, W - 0.1, 0.06, 0.92, luck(6) < 0.3 ? [0.22, 0.03, 0.025, -0.5] : wood(0.35)); box(0, 0.72, 0.92, W + 0.1, 0.62, 0.05, wood(1.5), true); for (const u of [-1, 1]) box(u * (W / 2 - 0.02), -0.3, 0, 0.05, 1.8, 0.95, wood(0.35));
  for (const [u, r, h] of [[-0.85, 0.24, 0.4], [-0.25, 0.2, 0.3]]) { const p = P(u, 0, 0); metal.pipe([p[0], p[1], 0.9], [p[0], p[1], 0.9 + h], r, 14, [0.55, 0.52, 0.47, -1.1]); metal.pipe([p[0], p[1], 0.9 + h - 0.02], [p[0], p[1], 0.9 + h], r, 14, [0.35, 0.3, 0.25, -1.2], 0.01); }
  for (let k = 0; k < 5; k++) box(-W / 2 + 0.45 + k * 0.55, 0.8, 0.97, 0.16, 0.16, 0.07, [[0.6, 0.57, 0.5, -1.4], [0.4, 0.05, 0.035, -1.4]][k % 2]);
  // stools for the guests
  const seat = [[0.3, 0.035, 0.025, -0.5], [0.05, 0.05, 0.055, -0.5], [0.22, 0.13, 0.07, -0.6]][Math.floor(luck(7) * 3)];
  for (let k = 0; k < 5; k++) { const p = P(-W / 2 + 0.4 + k * 0.58 + 0.06 * ((k * 5 + i) % 3 - 1), 1.42 + 0.08 * ((k * 3 + i) % 3), 0); metal.pipe([p[0], p[1], 0], [p[0], p[1], 0.46], 0.03, 5, POLE); metal.pipe([p[0], p[1], 0.44], [p[0], p[1], 0.5], 0.16, 12, seat); metal.pipe([p[0], p[1], 0.495], [p[0], p[1], 0.5], 0.16, 12, seat, 0.01); }
  if (luck(8) < 0.6) { const u = luck(9) * 1.6 - 0.8, p = P(u, 3.4, 0); metal.pipe([p[0], p[1], 0], [p[0], p[1], 0.68], 0.04, 6, POLE); metal.pipe([p[0], p[1], 0.67], [p[0], p[1], 0.71], 0.4, 16, [0.4, 0.4, 0.38, -0.5]); metal.pipe([p[0], p[1], 0.705], [p[0], p[1], 0.71], 0.4, 16, [0.4, 0.4, 0.38, -0.5], 0.01); for (const [q, e] of [[-0.62, 0], [0.62, 0.1], [0.05, -0.62]]) { const c = P(u + q, 3.4 + e, 0); metal.pipe([c[0], c[1], 0], [c[0], c[1], 0.44], 0.13, 10, seat, 0.16); metal.pipe([c[0], c[1], 0.435], [c[0], c[1], 0.44], 0.16, 10, seat, 0.01); } }
  // bare bulbs under the roof
  for (const u of [-1, 0, 1]) { const p = P(u, 0.45, 0); glow.pipe([p[0], p[1], 2.08], [p[0], p[1], 2.19], 0.045, 8, [1, 0.72, 0.36, 9], 0.02); metal.pipe([p[0], p[1], 2.19], [p[0], p[1], 2.5], 0.008, 4, POLE); halo.push([p[0], p[1], 2.1, 1, 0.66, 0.32, 0.9]); }
  // short curtains over the counter, a cloth at the corner, a lantern at the other
  const c = CURTAINS[(i * 3 + 1) % CURTAINS.length]; for (const k of [0, 1]) cloth(sign, at(W / 2 - k * W / 2, D / 2 + 0.05), at(k ? -W / 2 : 0, D / 2 + 0.05), n, 1.72, 2.2, c, 1.1, 0.02, true);
  if (i % 3) cloth(sign, at(-W / 2 - 0.03, D / 2 + 0.05), at(-W / 2 - 0.03, D / 2 - 0.6), [-side[0], -side[1]], 0.35, 2.15, BANNERS[i % BANNERS.length], 0.95, 0.02, true);
  { const p = at(W / 2 + 0.12, F - 0.05); paperLantern(g, p[0], p[1], 1.5, 0.21); }
  // the lit board on the roof, to be read from both sides
  const wide = 2.5, high = wide / STALLS[0].wide, z = ridge + 0.08; box(0, 0, z - 0.05, wide + 0.08, 0.3, high + 0.1, [0.5, 0.52, 0.52, -0.9]); for (const m of [n, back]) { const e = m === n ? 0.17 : -0.17, r = m === n ? 1 : -1; cloth(sign, at(r * wide / 2, e), at(-r * wide / 2, e), m, z, z + high, STALLS[i % STALLS.length], 1.25); }
  for (const u of [-1, 1]) box(u * 0.9, 0, ridge - 0.1, 0.05, 0.05, 0.2, POLE);
  const p = P(0, 1.9, 0); sources.push({ x: p[0], y: p[1], h: 2, c: [1, 0.7, 0.4], power: 0.42 });
}

/** Stalls in a row on the bank of a river: off metres from its middle, on its right side, looking at the water. */
export function riverStalls(g: Ground, sign: Pile, river: AreaLine, off: number, from: number, to: number, free: (x: number, y: number) => boolean): number {
  let left = 0, n = 0; for (let i = 1; i < river.p.length; i++) { const [a, b] = [river.p[i - 1], river.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    for (; left < l; ) { const x = a[0] + ux * left + uy * off, y = a[1] + uy * left - ux * off; if (y < from || y > to) { left += 2; continue; } if (!free(x, y) || !free(x + uy * 2, y - ux * 2) || !free(x - uy * 2, y + ux * 2)) { left += 2; continue; } stall(g, sign, x, y, Math.atan2(-uy, ux), n++); left += n % 5 ? 4.3 : 9; } left -= l; }
  return n;
}

/** A house front of square light panels, from A to B, colours flowing into each other. It stands still: no flicker. */
export function lightWall(g: Ground, A: Spot, B: Spot, z0: number, z1: number): void {
  const { metal, glow, sources } = g, l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l, n: Spot = [uy, -ux], N = Math.round(l / 1.55), M = Math.round((z1 - z0) / 1.55), at = (t: number, z: number, o: number): V => [A[0] + ux * t + n[0] * o, A[1] + uy * t + n[1] * o, z], w = l / N, h = (z1 - z0) / M;
  metal.at(A[0], A[1]).quad(at(0, z0 - 0.4, 0.3), at(l, z0 - 0.4, 0.3), at(l, z1 + 0.4, 0.3), at(0, z1 + 0.4, 0.3), [n[0], n[1], 0], [0, 0, 1, 1], [0.03, 0.03, 0.035, 0.4]); glow.at(A[0], A[1]);
  const tone = (s: number, t: number): number[] => { const p = 0.5 + 0.5 * Math.sin(s * 5.1 + Math.sin(t * 4.2 + 0.6) * 1.5), q = 0.5 + 0.5 * Math.sin(t * 5.7 - s * 3.3 + 1.1), a = [1, 0.26, 0.1], b = [0.95, 0.12, 0.42], c = [1, 0.66, 0.42]; return [0, 1, 2].map((k) => (a[k] * (1 - p) + b[k] * p) * (1 - q * 0.55) + c[k] * q * 0.55); };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const c = tone(i / N, j / M), s = 0.07; glow.quad(at(i * w + s, z0 + j * h + s, 0.36), at((i + 1) * w - s, z0 + j * h + s, 0.36), at((i + 1) * w - s, z0 + (j + 1) * h - s, 0.36), at(i * w + s, z0 + (j + 1) * h - s, 0.36), [n[0], n[1], 0], [0, 0, 1, 1], [...c, 0.95]); }
  for (let t = 5; t < l; t += 9) { const p = at(t, 0, 14); sources.push({ x: p[0], y: p[1], h: 13, c: [1, 0.42, 0.34], power: 1.1 }); }
}

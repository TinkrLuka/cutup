import { BOARDS, boxOf, canopy, CLAY, KAWARA, MACHIYA, placer, roof, turned, type Ground } from './homesShape.ts';
import type { Pile } from './areaShape.ts';
import type { AreaStreet, Spot } from '../sim/area.ts';
import { dress } from './oldStreet.ts';

// Kawagoe, "little Edo", after photographs: shops built like warehouses against the great fires. Walls of black clay a foot thick, windows
// with stepped shutters that stand open, bands under the eaves, a ridge as high as a man with black scrolls at its ends; and the bell tower.

type V = [number, number, number];
/** One shop. front: the wall at the street. Returns false for a plan it cannot build on. */
export function kura(g: Ground, sign: Pile | undefined, p: Spot[], front: { a: Spot; b: Spot; n: Spot; l: number }, high: number, seed: number): boolean {
  const { home, metal, glow, sources } = g; let b = boxOf(p); if (b.fill < 0.66 || b.w < 3) return false; const { a, b: c, n, l } = front, along = Math.atan2(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / l, uy = (c[1] - a[1]) / l, at = (t: number, o: number): Spot => [a[0] + ux * t + n[0] * o, a[1] + uy * t + n[1] * o];
  const gabled = seed * 5.7 % 1 < 0.18; if (Math.abs(Math.cos(along - b.a)) < 0.7 !== gabled) b = turned(b);
  const eaves = Math.min(6.9, Math.max(5.7, high * 0.8)), rise = Math.min(3.3, Math.max(1.7, b.w / 2 * 0.6)), tone = seed * 13.3 % 1 < 0.7 ? 0 : seed * 13.3 % 1 < 0.86 ? 1 : 2, DARK = tone === 1 ? [0.3, 0.3, 0.29, -0.12] : [0.04, 0.04, 0.043, -0.1], INNER = tone === 1 ? [0.42, 0.42, 0.4, -0.12] : [0.12, 0.12, 0.122, -0.1];
  p.forEach((q, i) => { const r = p[(i + 1) % p.length], L = Math.hypot(r[0] - q[0], r[1] - q[1]); if (L < 0.2) return; const N: Spot = [(r[1] - q[1]) / L, -(r[0] - q[0]) / L], face = q === a, low = face ? 3.02 : 0; home.at(q[0], q[1]); home.quad([q[0], q[1], low], [r[0], r[1], low], [r[0], r[1], eaves], [q[0], q[1], eaves], [N[0], N[1], 0], [0, low, L, eaves], [CLAY, seed, L, eaves]); if (face) home.quad([q[0], q[1], 0], [r[0], r[1], 0], [r[0], r[1], 3.02], [q[0], q[1], 3.02], [N[0], N[1], 0], [0, 0, L, 3.02], [MACHIYA, seed, L, 3.02]); else if (L > 3.5) { // a side wall: boards at the foot under a rail, one small window with its shutters
      const A = Math.atan2(r[0] - q[0], r[1] - q[1]), on = (t: number, o: number): Spot => [q[0] + (r[0] - q[0]) * t / L + N[0] * o, q[1] + (r[1] - q[1]) * t / L + N[1] * o], f = on(0, 0.05), e = on(L, 0.05), m = on(L / 2, 0.06); home.quad([f[0], f[1], 0], [e[0], e[1], 0], [e[0], e[1], 1.5], [f[0], f[1], 1.5], [N[0], N[1], 0], [0, 0, L, 1.5], [BOARDS, seed, L, 1.5]);
      const bar = (t: number, o: number, y: number, w: number, d: number, h: number, col: number[]): void => { const s = on(t, o); metal.box(s[0], s[1], y, A, d, w, h, col, true); }; metal.at(q[0], q[1]); metal.box(m[0], m[1], 1.5, A, 0.12, L, 0.08, [0.05, 0.035, 0.024, -0.1], true); bar(L / 2, 0.05, eaves - 0.42, L, 0.12, 0.2, DARK);
      if (L > 5) { const t = L * (0.32 + seed * 7.7 % 1 * 0.36), y = 3.7; bar(t, 0.02, y, 0.7, 0.05, 0.9, [0.012, 0.012, 0.014, 0.3]); for (const k of [-1, 1]) { bar(t + k * 0.43, 0.08, y - 0.1, 0.16, 0.18, 1.1, DARK); bar(t + k * 0.6, 0.3, y - 0.05, 0.1, 0.42, 1, INNER); } bar(t, 0.08, y - 0.16, 1.02, 0.18, 0.16, DARK); bar(t, 0.08, y + 0.9, 1.02, 0.18, 0.16, DARK); } } });
  if (sign && l > 2.6) dress(g, sign, a, c, n, l, 3.6, seed, true);
  canopy(home, a, c, n, 3.5, 1.25, seed, KAWARA); { const A = at(0, 1.2), B = at(l, 1.2); home.at(A[0], A[1]); home.pipe([A[0], A[1], 3.04], [B[0], B[1], 3.04], 0.1, 6, [KAWARA, seed, -1, 1]); for (let t = 0; t <= l + 0.01; t += l) { const o = at(t, 0.1), e = at(t, 1.24); home.pipe([o[0], o[1], 3.62], [e[0], e[1], 3.12], 0.13, 6, [KAWARA, seed, -1, 1]); metal.pipe([e[0], e[1], 3.05], [e[0], e[1], 3.36], 0.16, 8, DARK, 0.1); } }
  sources.push({ x: at(l / 2, 1.7)[0], y: at(l / 2, 1.7)[1], h: 2.2, c: [1, 0.7, 0.38], power: 0.13 * Math.min(1.6, l / 6) });
  // windows of the upper floor: a frame in three steps, thick shutters that stand out from the wall
  const m = Math.max(1, Math.floor((l - 0.5) / 2.5)), z = 4.25, H = Math.min(1.35, eaves - z - 0.75), box = (t: number, o: number, y: number, w: number, d: number, h: number, col: number[]): void => { const q = at(t, o); metal.box(q[0], q[1], y, along, d, w, h, col, true); };
  metal.at(a[0], a[1]); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m * l, lit = (seed * 91 + i * 0.37) % 1 < 0.3; for (const [e, o] of [[0.3, 0.05], [0.2, 0.1], [0.1, 0.15]]) { box(t, o, z - e, 0.86 + 2 * e, 0.12, e, DARK); box(t, o, z + H, 0.86 + 2 * e, 0.12, e, DARK); for (const k of [-1, 1]) box(t + k * (0.43 + e / 2), o, z, e, 0.12, H, DARK); }
    const q = at(t, 0.03); glow.box(q[0], q[1], z, along, 0.04, 0.86, H, lit ? [1, 0.7, 0.38, 0.85] : [0.012, 0.012, 0.014, 0.3]); for (let k = -3; k <= 3; k++) box(t + k * 0.12, 0.08, z, 0.03, 0.04, H, [0.03, 0.024, 0.02, -0.05]);
    for (const k of [-1, 1]) { box(t + k * 0.78, 0.42, z - 0.12, 0.13, 0.5, H + 0.24, DARK); box(t + k * 0.7, 0.4, z - 0.05, 0.07, 0.4, H + 0.1, INNER); box(t + k * 0.65, 0.38, z + 0.03, 0.05, 0.3, H - 0.06, DARK); } }
  // bands under the eaves, and pilasters at both ends
  for (const [k, o] of [[0, 0.34], [1, 0.22], [2, 0.11]]) box(l / 2, o / 2, eaves - 0.24 - k * 0.2, l + 0.1, o, 0.2, DARK); for (const t of [0.17, l - 0.17]) box(t, 0.06, 3.4, 0.34, 0.16, eaves - 3.9, DARK);
  roof(home, b, eaves, rise, 0.85, 0, seed, KAWARA, CLAY);
  // the ridge: courses of tiles between boards of clay, a scroll of black clay behind the tile at each end
  const P = placer(b), top = eaves + rise, tall = 0.55 + seed * 3.1 % 1 * 0.5, R = b.l / 2 + 0.45; home.box(b.x, b.y, top, b.a, 0.5, 2 * R, tall, [KAWARA, seed, -1, 1], true); home.box(b.x, b.y, top + tall, b.a, 0.66, 2 * R + 0.1, 0.1, [KAWARA, seed, -1, 1], true); home.pipe(P(0, -R, top + tall + 0.14), P(0, R, top + tall + 0.14), 0.13, 8, [KAWARA, seed, -1, 1]);
  const INK = [0.035, 0.035, 0.04, -0.12]; for (const k of [-1, 1]) { const lump = (u: number, y: number, r: number, d: number): void => { const A = P(u, k * (R - d), y), B = P(u, k * (R + 0.18), y); metal.pipe(A, B, r, 14, INK); const D = P(u, k * (R + 0.26), y); metal.pipe(B, D, r, 14, INK, r * 0.62); metal.pipe(D, P(u, k * (R + 0.2), y), r * 0.62, 14, INK, r * 0.4); metal.pipe(P(u, k * (R + 0.2), y), P(u, k * (R + 0.3), y), r * 0.4, 14, INK, 0.01); metal.pipe(A, P(u, k * (R - d - 0.05), y), r, 14, INK, 0.01); }; lump(0, top + tall + 0.18, 0.52, 0.5); lump(-0.5, top + tall * 0.55, 0.36, 0.4); lump(0.5, top + tall * 0.55, 0.36, 0.4); lump(-0.78, top + 0.02, 0.24, 0.3); lump(0.78, top + 0.02, 0.24, 0.3);
    for (const e of [-1, 1]) { const f = P(e * (b.w / 2 + 0.8), k * (b.l / 2 + 0.5), eaves - 0.5 * rise / (b.w / 2)), t = P(e * 0.3, k * (b.l / 2 + 0.5), top - 0.05); home.pipe(f, t, 0.15, 6, [KAWARA, seed, -1, 1]); } }
  return true;
}

/** The bell tower that has told Kawagoe the time for four hundred years: a gate below, a tapering shaft of weathered boards, the bell under the roof. */
export function bellTower(g: Ground, x: number, y: number, a: number): void {
  const { home, metal, glow, sources, halo } = g, P = placer({ x, y, a }), WOOD = [0.085, 0.056, 0.036, -0.5], EDGE = [0.055, 0.037, 0.025, -0.45], c0 = Math.cos(a), s0 = Math.sin(a), dir = (u: number, v: number): V => [u * c0 + v * s0, -u * s0 + v * c0, 0]; metal.at(x, y); home.at(x, y);
  /** half its width at a height */
  const half = (z: number): number => 2.75 - (z - 4.4) * 0.118, side = (k: number, t: number, z: number, o = 0): V => { const w = half(z), e = w + o; return k === 0 ? P(t * w, -e, z) : k === 1 ? P(e, t * w, z) : k === 2 ? P(-t * w, e, z) : P(-e, -t * w, z); }, N = [dir(0, -1), dir(1, 0), dir(0, 1), dir(-1, 0)];
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const q = P(u * 2.75, v * 2.75, 0); g.metal.box(q[0], q[1], 0, a, 0.62, 0.62, 0.35, [0.32, 0.31, 0.29, 0]); metal.pipe([q[0], q[1], 0.35], P(u * 2.7, v * 2.7, 4.5), 0.24, 8, WOOD, 0.22); }
  for (const [z, h] of [[3.3, 0.42], [4.1, 0.3]]) for (const k of [-1, 1]) { const q = P(0, k * 2.7, 0), r = P(k * 2.7, 0, 0); metal.box(q[0], q[1], z, a, 5.8, 0.24, h, WOOD, true); metal.box(r[0], r[1], z, a, 0.24, 5.8, h, WOOD, true); } metal.box(x, y, 4.36, a, 5.4, 5.4, 0.1, EDGE, true);
  /** a roof around the shaft: eaves at z, up to half its inner width in */
  const skirt = (z: number, out: number, inner: number, rise: number, lift: number): void => { for (let k = 0; k < 4; k++) { const run = Math.hypot(out - inner, rise), M = 8, at = (t: number, q: number): V => { const e = out + (inner - out) * q, h = z + rise * q + lift * Math.abs(t) ** 4 * (1 - q); return k === 0 ? P(t * e, -e, h) : k === 1 ? P(e, t * e, h) : k === 2 ? P(-t * e, e, h) : P(-e, -t * e, h); }, n = N[k], up: V = [n[0] * rise / run, n[1] * rise / run, (out - inner) / run];
    for (let i = 0; i < M; i++) { const t0 = i / M * 2 - 1, t1 = (i + 1) / M * 2 - 1, A = at(t0, 0), B = at(t1, 0), C = at(t1, 1), D = at(t0, 1), low = (q: V): V => [q[0], q[1], q[2] - 0.17]; home.quad(A, B, C, D, up, [t0 * out + out, 0, t1 * out + out, run], [KAWARA, 0.4, 2 * out, run]); home.quad(low(A), low(B), B, A, n, [t0 * out, 0, t1 * out, 0.17], [BOARDS, 0.4, 1, 1]); home.quad(low(B), low(A), low(D), low(C), [0, 0, -1], [0, 0, 1, run], [BOARDS, 0.4, 1, 1]); }
    const e0 = at(1, 0), e1 = at(1, 1); home.pipe([e0[0], e0[1], e0[2] + 0.05], [e1[0], e1[1], e1[2] + 0.05], 0.12, 6, [KAWARA, 0.4, -1, 1]); } };
  skirt(4.45, 4.1, 2.75, 0.75, 0.12);
  // the shaft: lapped boards, laths over them, posts at the corners with a peg at every board
  const rows = 17, z0 = 5.1, z1 = 11.1; for (let k = 0; k < 4; k++) { for (let i = 0; i < rows; i++) { const h0 = z0 + (z1 - z0) * i / rows, h1 = z0 + (z1 - z0) * (i + 1) / rows; home.quad(side(k, -1, h0, 0.05), side(k, 1, h0, 0.05), side(k, 1, h1, 0), side(k, -1, h1, 0), [N[k][0], N[k][1], 0.1], [0, h0, 5, h1], [BOARDS, 0.62, 5, 6]); const p = side(k, 0.93, h0 + 0.12, 0.1); metal.box(p[0], p[1], p[2], a, 0.44, 0.44, 0.07, EDGE); const q = side(k, -0.93, h0 + 0.12, 0.1); metal.box(q[0], q[1], q[2], a, 0.44, 0.44, 0.07, EDGE); }
    for (let i = 0; i <= 8; i++) { const t = i / 4 - 1; metal.pipe(side(k, t, z0, 0.07), side(k, t, z1, 0.05), i % 8 ? 0.04 : 0.15, i % 8 ? 4 : 6, WOOD); } }
  for (const [k, t, z] of [[0, 0.3, 9.4], [0, -0.3, 7.2], [1, 0.1, 8.6], [3, -0.2, 9.2]]) { const q = side(k, t, z, 0.06); glow.box(q[0], q[1], z, a, 0.34, 0.34, 0.24, [1, 0.72, 0.4, 0.9], true); }
  skirt(10.9, 3.55, 1.8, 0.95, 0.22);
  // the room of the bell: open on all sides, a rail, one lamp
  const F = 11.75; metal.box(x, y, F, a, 3.9, 3.9, 0.14, EDGE, true); for (const u of [-1, 1]) for (const v of [-1, 1]) { const q = P(u * 1.75, v * 1.75, 0); metal.box(q[0], q[1], F, a, 0.3, 0.3, 2.5, WOOD); } for (let k = 0; k < 4; k++) { const e = (t: number, h: number): V => { const w = 1.75; return k === 0 ? P(t * w, -w, h) : k === 1 ? P(w, t * w, h) : k === 2 ? P(-t * w, w, h) : P(-w, -t * w, h); }; for (const h of [0.3, 0.62, 0.95]) metal.pipe(e(-1, F + h), e(1, F + h), 0.045, 5, WOOD); for (let i = 1; i < 6; i++) metal.pipe(e(i / 3 - 1, F + 0.1), e(i / 3 - 1, F + 0.95), 0.03, 4, WOOD); metal.pipe(e(-1, F + 2.35), e(1, F + 2.35), 0.13, 6, WOOD); }
  const BRONZE = [0.11, 0.14, 0.11, 0.5]; metal.pipe([x, y, F + 0.95], [x, y, F + 1.75], 0.4, 16, BRONZE, 0.34); metal.pipe([x, y, F + 1.75], [x, y, F + 1.95], 0.34, 16, BRONZE, 0.1); metal.pipe([x, y, F + 1.95], [x, y, F + 2.4], 0.04, 5, EDGE); glow.box(x, y, F + 2.3, a, 0.5, 0.5, 0.06, [1, 0.74, 0.42, 9], true); halo.push([x, y, F + 1.9, 1, 0.68, 0.36, 2.6]);
  skirt(F + 2.35, 3.45, 0.12, 2.15, 0.35); metal.pipe([x, y, F + 4.4], [x, y, F + 4.95], 0.14, 8, [0.06, 0.06, 0.06, 0.5], 0.05);
  for (let k = 0; k < 4; k++) { const q = side(k, 0, 4.4, 2.2); sources.push({ x: q[0], y: q[1], h: 3, c: [1, 0.74, 0.44], power: 0.24 }); glow.box(q[0], q[1], 0.02, a, 0.24, 0.24, 0.03, [1, 0.8, 0.55, 8], true); }
}

/** Lamps of the main street: two thin black posts side by side, a tall box of white light on top, two small lights at the foot. */
export function kuraLamp(g: Ground, lamps: { x: number; y: number; h: number; c: number[]; power: number }[], x: number, y: number, a: number): void {
  const { metal, glow, halo } = g, BLACK = [0.02, 0.02, 0.022, 0.5], c = [1, 0.9, 0.74], P = placer({ x, y, a }); metal.at(x, y); metal.box(x, y, 0, a, 0.2, 0.3, 1.15, BLACK, true); for (const k of [-1, 1]) { const q = P(0, k * 0.1, 0), f = P(k * 0.105, 0, 0); metal.box(q[0], q[1], 1.15, a, 0.07, 0.07, 2.75, BLACK); glow.box(f[0], f[1], 0.34, a, 0.02, 0.16, 0.13, [...c, 3]); }
  metal.box(x, y, 3.85, a, 0.3, 0.34, 0.06, BLACK, true); glow.box(x, y, 3.91, a, 0.23, 0.27, 0.72, [...c, 3.4], true); metal.box(x, y, 4.63, a, 0.32, 0.36, 0.07, BLACK, true); lamps.push({ x, y, h: 4.2, c, power: 0.62 }); halo.push([x, y, 4.27, ...c, 2]);
}
/** is this street the one with the warehouses? */
export const kuraStreet = (s: AreaStreet): boolean => !!s.n?.includes('Ichibangai');

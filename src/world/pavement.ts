import type { Rng } from '../sim/rng.ts';
import type { Spot } from '../sim/area.ts';
import type { Pile } from './areaShape.ts';
import { BANNERS, CURTAINS, FLAGS, LAMPSIGNS, SMALL, TALL, type Cell } from './shibuyaSheet.ts';
import { cloth } from './oldStreet.ts';
import { paperLantern, type Ground } from './homesShape.ts';

// What stands on the pavement before the shops of a Japanese street: lit sign boxes, banners on poles, parked bicycles, plants, crates of fruit,
// rails of clothes, beer crates, umbrella stands, tables, cloth roofs over the window.

type V = [number, number, number];
/** a picture on a wall: middle of its foot, the way it looks, width, foot, height, picture, how far out, how bright */
type Put = (m: Spot, n: Spot, w: number, y0: number, h: number, c: Cell, o: number, bright: number) => void;
const pick = <T,>(rnd: Rng, a: T[]): T => a[Math.floor(rnd.next() * a.length)];
const STEEL = [0.36, 0.37, 0.38, 0.5], BLACK = [0.02, 0.02, 0.022, -0.35];
const PAINT = [[0.03, 0.05, 0.12], [0.28, 0.025, 0.02], [0.02, 0.02, 0.022], [0.38, 0.38, 0.37], [0.02, 0.11, 0.07], [0.12, 0.2, 0.26], [0.36, 0.24, 0.05], [0.07, 0.05, 0.035]];

/** A city bicycle on its stand, with a basket. a: where it points */
export function bicycle(s: Pile, x: number, y: number, a: number, rnd: Rng): void {
  const si = Math.sin(a), co = Math.cos(a), P = (u: number, z: number, o = 0): V => [x + si * u + co * o, y + co * u - si * o, z], c = [...pick(rnd, PAINT), 0.6], R = 0.32, N = 12, back = -0.52, front = 0.54;
  for (const w of [back, front]) for (let i = 0; i < N; i++) { const p = (k: number): V => P(w + Math.cos(k / N * Math.PI * 2) * R, R + 0.02 + Math.sin(k / N * Math.PI * 2) * R); s.pipe(p(i), p(i + 1), 0.018, 3, BLACK); if (i % 2 === 0) s.pipe(P(w, R + 0.02), p(i), 0.004, 3, STEEL); }
  const pedal = P(-0.05, 0.28), seat = P(-0.2, 0.74), neck = P(0.34, 0.74), hub = P(back, R + 0.02), fork = P(front, R + 0.02), rod = (p: V, q: V, r: number, d = c): void => s.pipe(p, q, r, 5, d);
  rod(pedal, seat, 0.017); rod(pedal, neck, 0.02); rod(P(-0.14, 0.52), P(0.37, 0.64), 0.016); rod(hub, pedal, 0.011); rod(hub, seat, 0.01); rod(neck, fork, 0.014, STEEL); rod(neck, P(0.3, 0.98), 0.013, STEEL); for (const k of [-1, 1]) rod(P(0.3, 0.98), P(0.14, 1.0, k * 0.27), 0.012, k < 0 ? STEEL : BLACK);
  s.box(...(P(-0.24, 0).slice(0, 2) as Spot), 0.8, a, 0.17, 0.25, 0.06, BLACK, true); const b = P(0.6, 0); s.box(b[0], b[1], 0.72, a, 0.34, 0.26, 0.23, [0.11, 0.11, 0.115, 0.4], true); s.box(...(P(back, 0).slice(0, 2) as Spot), 0.72, a, 0.12, 0.34, 0.02, STEEL, true);
  for (const k of [-1, 1]) rod(P(back, 0.34, k * 0.03), P(back - 0.05, 0.01, k * 0.14), 0.009, STEEL);
}
/** Everything before one shop. A to B along the front, n towards the street, deep: metres of pavement, room: which shop it is */
export function shopThings(g: Ground, s: Pile, put: Put, A: Spot, B: Spot, n: Spot, long: number, high: number, room: number, deep: number): void {
  const { rnd, glow } = g, sign = g.sign!, ux = (B[0] - A[0]) / long, uy = (B[1] - A[1]) / long, along = Math.atan2(ux, uy), out = Math.atan2(n[0], n[1]), at = (t: number, o: number): Spot => [A[0] + ux * t + n[0] * o, A[1] + uy * t + n[1] * o];
  if (long < 2.6 || deep < 1.5) return; const far = Math.min(0.72, deep - 0.8), eats = [3, 4, 5, 12, 14].includes(room), used: [number, number][] = [];
  /** a free stretch of the front, w metres wide, never before the door in the middle */
  const free = (w: number, side = rnd.next() < 0.5): number => { for (let k = 0; k < 7; k++) { const left = k < 4 ? side : !side, span = long / 2 - 0.85 - w; if (span < 0) return -1; const t = left ? 0.12 + rnd.next() * span : long - 0.12 - w - rnd.next() * span; if (used.every(([a, b]) => t > b + 0.12 || t + w < a - 0.12)) { used.push([t, t + w]); return t; } } return -1; };
  // a cloth roof over the window
  if ([5, 9, 12, 13, 6].includes(room) && rnd.next() < 0.5) {
    const own = room === 13 ? [[0.03, 0.17, 0.07], [0.5, 0.48, 0.42]] : pick(rnd, [[[0.2, 0.025, 0.025], [0.2, 0.025, 0.025]], [[0.03, 0.09, 0.075], [0.03, 0.09, 0.075]], [[0.42, 0.05, 0.035], [0.5, 0.46, 0.4]], [[0.03, 0.045, 0.1], [0.03, 0.045, 0.1]], [[0.33, 0.28, 0.2], [0.33, 0.28, 0.2]]]), d = Math.min(1.05, deep - 0.6), z1 = high - 0.02, z0 = high - 0.52, N = own[0] === own[1] ? 1 : Math.round((long - 0.2) / 0.3);
    for (let i = 0; i < N; i++) { const a = 0.1 + (long - 0.2) * i / N, b = 0.1 + (long - 0.2) * (i + 1) / N, c = [...own[i % 2], -0.3], P = (t: number, o: number, z: number): V => [...at(t, o), z] as V; s.at(A[0], A[1]); s.quad(P(a, d, z0), P(b, d, z0), P(b, 0.04, z1), P(a, 0.04, z1), [n[0] * 0.42, n[1] * 0.42, 0.9], [0, 0, 1, 1], c); s.quad(P(a, d, z0 - 0.2), P(b, d, z0 - 0.2), P(b, d, z0), P(a, d, z0), [n[0], n[1], 0], [0, 0, 1, 1], c); }
    for (const t of [0.12, long - 0.12]) { const p = at(t, d), q = at(t, 0.05); s.pipe([p[0], p[1], z0], [q[0], q[1], z0 - 0.05], 0.012, 4, STEEL); }
  }
  // split curtains over the door, red lanterns beside it
  if ([3, 4, 12].includes(room) && rnd.next() < 0.75) { const w = 1.7, t = long / 2 - w / 2; s.pipe([...at(t - 0.06, 0.1), 2.24] as V, [...at(t + w + 0.06, 0.1), 2.24] as V, 0.018, 5, BLACK); cloth(sign, at(t, 0.1), at(t + w, 0.1), n, 1.62, 2.22, CURTAINS[room === 3 ? 0 : room === 4 ? 3 : 1], 0.5, 0.03); }
  if ([3, 4].includes(room) && rnd.next() < 0.8) for (const t of rnd.next() < 0.5 ? [0.45, long - 0.45] : [0.4, 0.95, 1.5].filter((v) => v < long / 2 - 0.9)) { const p = at(t, 0.36); paperLantern(g, p[0], p[1], 2.12, 0.19, 8, 9); g.halo.push([p[0], p[1], 2.12, 1, 0.24, 0.1, 0.7]); }
  // a lit sign box, written on both sides, so drivers can read it
  if (rnd.next() < (eats ? 0.6 : 0.3)) { const t = free(0.3); if (t >= 0) { const p = at(t + 0.15, far), old = eats && rnd.next() < 0.4, c = old ? LAMPSIGNS[1 + Math.floor(rnd.next() * 2)] : rnd.next() < 0.5 ? pick(rnd, SMALL) : pick(rnd, TALL), w = c.wide > 0.6 ? 0.5 : old ? 0.42 : 0.3, h = w / c.wide; s.box(p[0], p[1], 0.05, along, w + 0.05, 0.2, h + 0.2, [0.5, 0.5, 0.5, -0.4], true); for (const k of [-1, 1]) put(p, [ux * k, uy * k], w, 0.16, h, c, 0.106, 0.8); for (const k of [-1, 1]) { const q = at(t + 0.15, far + k * w * 0.4); s.box(q[0], q[1], 0, along, 0.05, 0.3, 0.05, BLACK); } } }
  if ((eats || room === 13 || room === 2) && rnd.next() < 0.38) for (let i = 0; i < 1 + rnd.next() * 2; i++) { const t = free(0.55); if (t < 0) break; const c = room === 12 ? pick(rnd, BANNERS) : FLAGS[pick(rnd, { 3: [0, 0, 6], 4: [1, 1, 6], 14: [2, 2, 6], 5: [3, 3, 6], 13: [5, 5, 4], 2: [4, 7] }[room] ?? [6])], f = at(t, far), e = at(t, far - 0.48); s.pipe([f[0], f[1], 0], [f[0], f[1], 2.3], 0.014, 5, STEEL); s.pipe([f[0], f[1], 2.26], [e[0], e[1], 2.26], 0.01, 4, STEEL); s.box(f[0], f[1], 0, along, 0.36, 0.36, 0.07, [0.045, 0.05, 0.065, -0.3]); cloth(sign, e, f, [-ux, -uy], 0.5, 2.24, c, 0.5, 0.025, true); }
  if (room === 13) for (let k = 0; k < 2; k++) { const w = 1.35, t = free(w, k === 0); if (t < 0) continue; for (let r = 0; r < 2; r++) for (let j = 0; j < 3; j++) { // steps of crates full of fruit and greens
    const p = at(t + 0.22 + j * 0.45, 0.24 + r * 0.42), z = 0.62 - r * 0.3, c = pick(rnd, [[0.5, 0.045, 0.02], [0.52, 0.24, 0.02], [0.1, 0.24, 0.03], [0.5, 0.38, 0.05], [0.16, 0.03, 0.12], [0.3, 0.34, 0.08]]); s.box(p[0], p[1], 0, along, 0.4, 0.43, z, [0.24, 0.16, 0.085, -0.4]);
    for (let q = 0; q < 9; q++) { const f = at(t + 0.22 + j * 0.45 + (q % 3 - 1) * 0.125, 0.24 + r * 0.42 + (Math.floor(q / 3) - 1) * 0.115); s.pipe([f[0], f[1], z - 0.02], [f[0], f[1], z + 0.075], 0.062, 6, [...c, -0.7], 0.03); } } }
  if ([6, 7].includes(room) && rnd.next() < 0.7) { const w = 1.3, t = free(w); if (t >= 0) { const o = Math.min(0.5, far); for (const e of [0.05, w - 0.05]) { const p = at(t + e, o); s.pipe([p[0], p[1], 0], [p[0], p[1], 1.42], 0.014, 5, STEEL); } s.pipe([...at(t + 0.05, o), 1.4] as V, [...at(t + w - 0.05, o), 1.4] as V, 0.013, 5, STEEL); for (let i = 0; i < 13; i++) { const p = at(t + 0.14 + i * 0.085, o), l = 0.62 + rnd.next() * 0.3; s.box(p[0], p[1], 1.36 - l, along, 0.42, 0.045 + rnd.next() * 0.02, l, [...pick(rnd, [[0.4, 0.38, 0.34], [0.06, 0.08, 0.14], [0.2, 0.05, 0.045], [0.1, 0.13, 0.08], [0.03, 0.03, 0.035], [0.3, 0.22, 0.13], [0.24, 0.3, 0.36]]), -0.5]); } } }
  if ([3, 4].includes(room) && rnd.next() < 0.55) { const t = free(0.95); if (t >= 0) { const c = pick(rnd, [[0.4, 0.26, 0.02], [0.36, 0.03, 0.02], [0.03, 0.1, 0.28]]); for (let j = 0; j < 2; j++) for (let z = 0; z < 1 + Math.floor(rnd.next() * 3); z++) { const p = at(t + 0.23 + j * 0.47, 0.24); s.box(p[0], p[1], z * 0.32, along, 0.36, 0.44, 0.3, [...c, -0.35]); s.box(p[0], p[1], z * 0.32 + 0.3, along, 0.3, 0.38, 0.012, [0.03, 0.025, 0.02, -0.3]); } } }
  if (room === 5 && rnd.next() < 0.5 && far > 0.6) { const t = free(1.5); if (t >= 0) { const p = at(t + 0.75, far); s.pipe([p[0], p[1], 0], [p[0], p[1], 0.7], 0.03, 6, BLACK); s.pipe([p[0], p[1], 0], [p[0], p[1], 0.03], 0.2, 12, BLACK, 0.18); s.pipe([p[0], p[1], 0.7], [p[0], p[1], 0.73], 0.31, 16, [0.2, 0.12, 0.06, -0.4]); s.pipe([p[0], p[1], 0.728], [p[0], p[1], 0.73], 0.31, 16, [0.2, 0.12, 0.06, -0.4], 0.001); for (const k of [-1, 1]) { const q = at(t + 0.75 + k * 0.56, far), b = at(t + 0.75 + k * 0.74, far); s.box(q[0], q[1], 0.43, along, 0.38, 0.38, 0.03, BLACK, true); s.box(b[0], b[1], 0.46, along, 0.38, 0.025, 0.4, BLACK, true); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = at(t + 0.75 + k * 0.56 + i * 0.16, far + j * 0.16); s.pipe([e[0], e[1], 0], [e[0], e[1], 0.43], 0.012, 4, BLACK); } } } }
  if ([0, 1, 2, 10].includes(room) && rnd.next() < 0.6) { const t = free(1.25); if (t >= 0) for (const [i, c] of [[0.1, 0.12, 0.13], [0.03, 0.14, 0.2], [0.2, 0.07, 0.03]].entries()) { const p = at(t + 0.2 + i * 0.42, 0.25); s.box(p[0], p[1], 0, along, 0.38, 0.38, 0.86, [0.33, 0.34, 0.34, -0.3]); s.box(p[0], p[1], 0.86, along, 0.4, 0.4, 0.07, [...c, -0.4]); s.box(p[0] + n[0] * 0.192, p[1] + n[1] * 0.192, 0.66, out, 0.24, 0.01, 0.11, BLACK); } } // bins for paper, bottles, cans
  if (![13, 15].includes(room) && rnd.next() < 0.45) { const t = free(0.4 * 2); if (t >= 0) for (let i = 0; i < 2; i++) { const p = at(t + 0.2 + i * 0.4, 0.27), h = 0.24 + rnd.next() * 0.16; s.pipe([p[0], p[1], 0], [p[0], p[1], h], 0.12, 10, pick(rnd, [[0.22, 0.08, 0.04, -0.4], [0.3, 0.3, 0.29, -0.4], [0.05, 0.05, 0.055, -0.3]]), 0.16); g.pots?.push([p[0], p[1], 0.07 + rnd.next() * 0.06, h]); } }
  if (deep > 2.3 && rnd.next() < ([0, 1, 2, 9, 3, 13].includes(room) ? 0.3 : 0.12)) { const w = 0.62, k = 1 + Math.floor(rnd.next() * 3); for (let i = 0; i < k; i++) { const t = free(w); if (t < 0) break; const p = at(t + 0.3, 0.98); bicycle(s, p[0], p[1], out + Math.PI + 0.12 + rnd.next() * 0.16, rnd); } }
  void glow;
}

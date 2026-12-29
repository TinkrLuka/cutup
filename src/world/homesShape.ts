import type { Spot } from '../sim/area.ts';
import type { Rng } from '../sim/rng.ts';
import type { Pile, TownLamp } from './areaShape.ts';
import { dress } from './oldStreet.ts';

// Houses of old Japan and of the quiet quarters: wooden fronts, tiled roofs with deep eaves, garden walls. And the great landmarks:
// the white castle, the red steel tower, the big wheel. Shapes only; how they look is in homes.ts.

type V = [number, number, number];
/** what a face is made of, as the material reads it from data.x. data: kind, seed, width, height */
export const KAWARA = 0, MACHIYA = 1, BOARDS = 2, PLASTER = 3, STONEWALL = 4, TIN = 5, HOME = 6, BLOCKS = 7, KEEP = 8, HILL = 9, PAVE = 10, PALACE = 11, /** painted wood of a temple: colour 0 red, 1 white, 2 green, 3 gold, 4 stone; how brightly it is lit from below */ LACQUER = 12, /** rows of rafters under temple eaves: 0 from below, 1 their ends */ RAFTERS = 13, /** the great mountain far away */ FUJI = 14, /** straw, as thick as an arm is long: 0 its slope, 1 from below, 2 the cut edge at the gable */ THATCH = 15, /** a wall of rammed earth */ EARTH = 16, /** beach */ SAND = 17, /** the island in the bay: 0 its woods, 1 its tower, 2 bright, 3 lamps far away */ ISLE = 18;
/** the smallest box around a house. a: heading of its long side; w across it, l along it; fill: how much of the box the house takes */
export interface Box { x: number; y: number; a: number; w: number; l: number; fill: number }
export function boxOf(p: Spot[]): Box {
  let best: Box = { x: 0, y: 0, a: 0, w: 1, l: 1, fill: 0 }, small = 1e9, area = 0;
  p.forEach((q, i) => { const b = p[(i + 1) % p.length]; area += (q[0] * b[1] - b[0] * q[1]) / 2; });
  p.forEach((q, i) => {
    const b = p[(i + 1) % p.length], a = Math.atan2(b[0] - q[0], b[1] - q[1]), c = Math.cos(a), s = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, y] of p) { const u = x * c - y * s, v = x * s + y * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const w = u1 - u0, l = v1 - v0; if (w * l >= small) return; small = w * l; const u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    best = { x: u * c + v * s, y: -u * s + v * c, a, w, l, fill: area / (w * l || 1) };
  });
  return best.l >= best.w ? best : turned(best);
}
export const turned = (b: Box): Box => ({ ...b, a: b.a + Math.PI / 2, w: b.l, l: b.w });
export type At = (u: number, v: number, z: number) => V;
/** places in a box: across, along, up */
export const placer = (b: { x: number; y: number; a: number }): At => { const c = Math.cos(b.a), s = Math.sin(b.a); return (u, v, z) => [b.x + u * c + v * s, b.y - u * s + v * c, z]; };
/** which way a direction of the box points outside */
const way = (a: number, u: number, v: number, z: number): V => { const c = Math.cos(a), s = Math.sin(a), l = Math.hypot(u, v, z) || 1; return [(u * c + v * s) / l, (-u * s + v * c) / l, z / l]; };

/** A roof over a box: two slopes, or four if hip > 0 (metres the ridge is shorter at each end). out: how far the eaves stand out. */
export function roof(s: Pile, b: Box, eaves: number, rise: number, out: number, hip: number, seed: number, kind = KAWARA, gable = PLASTER, front1?: Pile, layer = 0): void {
  const P = placer(b), W = b.w / 2 + out, L = b.l / 2 + out * 0.7, pitch = rise / (b.w / 2), low = eaves - out * pitch, top = eaves + rise, R = Math.max(0, L - (hip > 0 ? Math.min(hip, L) : 0)), run = Math.hypot(W, top - low), T = 0.16; s.at(b.x, b.y);
  for (const k of [-1, 1]) {
    const n = way(b.a, k * (top - low), 0, W), A = P(k * W, -k * L, low), B = P(k * W, k * L, low), C = P(0, k * R, top), D = P(0, -k * R, top);
    const i = s.corner(A, n, 0, 0, [kind, seed, 2 * L, run]), j = s.corner(B, n, 2 * L, 0, [kind, seed, 2 * L, run]), m = s.corner(C, n, L + R, run, [kind, seed, 2 * L, run]), o = s.corner(D, n, L - R, run, [kind, seed, 2 * L, run]); s.tri(i, j, m); s.tri(i, m, o);
    // the edge of the eaves, and the wood under them
    const E = way(b.a, k, 0, 0); s.quad(P(k * W, -k * L, low - T), P(k * W, k * L, low - T), B, A, E, [0, 0, 2 * L, T], [BOARDS, seed, 1, 1]);
    const d: V = [-n[0], -n[1], -n[2]], back = P(k * b.w / 2, k * L, eaves - T), back2 = P(k * b.w / 2, -k * L, eaves - T); s.quad(P(k * W, k * L, low - T), P(k * W, -k * L, low - T), back2, back, d, [0, 0, 2 * L, out], [BOARDS, seed, 1, 1]);
    if (hip > 0) { const n2 = way(b.a, 0, k * (top - low), L - R), e = Math.hypot(L - R, top - low), q = s.corner(P(k * W, k * L, low), n2, 0, 0, [kind, seed, 2 * W, e]), r = s.corner(P(-k * W, k * L, low), n2, 2 * W, 0, [kind, seed, 2 * W, e]), t = s.corner(P(0, k * R, top), n2, W, e, [kind, seed, 2 * W, e]); s.tri(q, r, t); s.quad(P(k * W, k * L, low - T), P(-k * W, k * L, low - T), P(-k * W, k * L, low), P(k * W, k * L, low), way(b.a, 0, k, 0), [0, 0, 2 * W, T], [BOARDS, seed, 1, 1]); }
    else { // the gable, and the boards along its edge
      const n2 = way(b.a, 0, k, 0), v = k * b.l / 2; if (front1) gablePiece(front1, P(k * b.w / 2, v, eaves), P(-k * b.w / 2, v, eaves), P(0, v, top - 0.05), n2, seed, layer); else { const q = s.corner(P(k * b.w / 2, v, eaves), n2, 0, 0, [gable, seed, b.w, rise]), r = s.corner(P(-k * b.w / 2, v, eaves), n2, b.w, 0, [gable, seed, b.w, rise]), t = s.corner(P(0, v, top - 0.05), n2, b.w / 2, rise, [gable, seed, b.w, rise]); s.tri(q, r, t); }
      for (const e of [-1, 1]) { const a = P(e * W, k * L, low - T), c = P(0, k * L, top - T - 0.04), a1 = P(e * W, k * L, low), c1 = P(0, k * L, top); if (e * k > 0) s.quad(a, c, c1, a1, n2, [0, 0, run, 0.2], [BOARDS, seed, 1, 1]); else s.quad(c, a, a1, c1, n2, [0, 0, run, 0.2], [BOARDS, seed, 1, 1]); }
    }
  }
  if (R > 0.3) s.box(b.x, b.y, top - 0.12, b.a, 0.34, 2 * R, 0.36, [kind, seed, -1, 1]);
}
/** A roof for a house that is not a clean rectangle: it follows the walls all round and slopes from every wall up to a short ridge. */
export function hipRoof(s: Pile, p: Spot[], b: Box, eaves: number, rise: number, out: number, seed: number, kind = KAWARA): void {
  const P = placer(b), r = Math.max(0, (b.l - b.w) / 2) * 0.85, top = eaves + rise, low = eaves - out * rise / (b.w / 2), T = 0.16, n = p.length, side = (i: number): Spot => { const a = p[(i + n) % n], c = p[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; };
  const rim = p.map((q, i): Spot => { const u = side(i - 1), v = side(i), k = Math.max(0.45, 1 + u[0] * v[0] + u[1] * v[1]); return [q[0] + (u[0] + v[0]) / k * out, q[1] + (u[1] + v[1]) / k * out]; }), end = p.map((q) => (q[0] - b.x) * Math.sin(b.a) + (q[1] - b.y) * Math.cos(b.a) > 0 ? 1 : -1); s.at(b.x, b.y);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]); if (l < 0.05) continue; const o = side(i), A: V = [rim[i][0], rim[i][1], low], B: V = [rim[j][0], rim[j][1], low], C = P(0, r * end[j], top), D = P(0, r * end[i], top), ux = -o[1], uy = o[0];
    const along = (q: V): number => (q[0] - A[0]) * ux + (q[1] - A[1]) * uy, in1 = Math.max(0.4, -((C[0] + D[0]) / 2 - A[0]) * o[0] - ((C[1] + D[1]) / 2 - A[1]) * o[1]), run = Math.hypot(in1, top - low), N: V = [o[0] * (top - low) / run, o[1] * (top - low) / run, in1 / run], put = (q: V, v: number): number => s.corner(q, N, along(q), v, [kind, seed, l, run]), a = put(A, 0), c = put(B, 0), d = put(C, run); s.tri(a, c, d); if (r > 0.02 && end[i] !== end[j]) s.tri(a, d, put(D, run));
    s.quad([A[0], A[1], low - T], [B[0], B[1], low - T], B, A, [o[0], o[1], 0], [0, 0, l, T], [BOARDS, seed, 1, 1]); s.quad([B[0], B[1], low - T], [A[0], A[1], low - T], [p[i][0], p[i][1], eaves - T], [p[j][0], p[j][1], eaves - T], [0, 0, -1], [0, 0, l, out], [BOARDS, seed, 1, 1]); }
  if (r > 0.3) s.box(b.x, b.y, top - 0.12, b.a, 0.34, 2 * r, 0.32, [kind, seed, -1, 1]);
}
/** a lower roof along a wall, over the ground floor */
export function canopy(s: Pile, a: Spot, b: Spot, n: Spot, h: number, deep: number, seed: number, kind = KAWARA): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), drop = deep * 0.42, e = Math.hypot(deep, drop), P = (p: Spot, o: number, z: number): V => [p[0] + n[0] * o, p[1] + n[1] * o, z], N: V = [n[0] * drop / e, n[1] * drop / e, deep / e]; s.at(a[0], a[1]);
  s.quad(P(a, deep, h - drop), P(b, deep, h - drop), P(b, 0, h), P(a, 0, h), N, [0, 0, l, e], [kind, seed, l, e]); s.quad(P(a, deep, h - drop - 0.12), P(b, deep, h - drop - 0.12), P(b, deep, h - drop), P(a, deep, h - drop), [n[0], n[1], 0], [0, 0, l, 0.12], [BOARDS, seed, 1, 1]);
  s.quad(P(b, deep, h - drop - 0.12), P(a, deep, h - drop - 0.12), P(a, 0, h - 0.12), P(b, 0, h - 0.12), [0, 0, -1], [0, 0, l, e], [BOARDS, seed, 1, 1]);
}
/** a round red paper lantern on hoops, black rings above and below */
export function paperLantern(g: Ground, x: number, y: number, z: number, r: number, rows = 12, sides = 14): void {
  const { glow, metal } = g; glow.at(x, y); let last: number[] = [];
  for (let j = 0; j <= rows; j++) { const t = j / rows * 2 - 1, hoop = j % 2 ? 1 : 0.965, w = r * Math.sqrt(1 - t * t * 0.8) * hoop, k = (0.5 + 0.55 * (1 - Math.abs(t + 0.15))) * (j % 2 ? 1.1 : 0.62), now: number[] = []; for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, n: V = [Math.cos(a), Math.sin(a), 0]; now.push(glow.corner([x + n[0] * w, y + n[1] * w, z + t * r * 1.12], n, i / sides, j / rows, [0.95, 0.045, 0.02, 0.85 * k])); } if (last.length) for (let i = 0; i < sides; i++) { glow.tri(last[i], last[i + 1], now[i + 1]); glow.tri(last[i], now[i + 1], now[i]); } last = now; }
  for (const f of [-1, 1]) metal.pipe([x, y, z + f * r * 1.1 - 0.03], [x, y, z + f * r * 1.1 + 0.03], r * 0.5, 12, [0.02, 0.018, 0.016, 0.5]); metal.pipe([x, y, z + r * 1.1], [x, y, z + r * 1.1 + 0.4], 0.012, 4, [0.03, 0.03, 0.03, 0.3]);
}

/** A wall of a family house from the pictures 8 to 13 (see fronts.ts). Only the front has the door; the sides show the other bays. */
export function houseWall(front1: Pile, a: Spot, b: Spot, n: Spot, h0: number, h1: number, seed: number, layer: number, side: number, door: boolean): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), bays = Math.max(1, Math.round(l / 1.82)), v = h1 - h0 > 4.1 ? 2 : 1, white = layer === 12, P = (t: number, z: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z]; front1.at(a[0], a[1]);
  for (let i = 0, from = door ? 0 : white ? 2 : 1 + side % 2; i < bays; from = white ? 2 : 1) { const m = Math.min(bays - i, 4 - from), u = (side * 4 + i) * 4 + from; front1.quad(P(i / bays, h0), P((i + m) / bays, h0), P((i + m) / bays, h1), P(i / bays, h1), [n[0], n[1], 0], [u, 0, u + m, v], [seed, layer, 4, 2]); i += m; }
}
/** a gable of the same stuff, put together from the plain part of the picture. a, b: its lower corners; t: its top */
function gablePiece(front1: Pile, a: V, b: V, t: V, n: V, seed: number, layer: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), rise = t[2] - a[2], W = 1.5, H = 1.45, mid = l / 2; front1.at(a[0], a[1]);
  const cut = (p: Spot[], f: (q: Spot) => number): Spot[] => p.flatMap((q, i) => { const r = p[(i + 1) % p.length], d = f(q), e = f(r), out: Spot[] = d >= 0 ? [q] : []; if (d * e < 0) out.push([q[0] + (r[0] - q[0]) * d / (d - e), q[1] + (r[1] - q[1]) * d / (d - e)]); return out; });
  for (let x = 0; x < l; x += W) for (let y = 0; y < rise; y += H) { let p: Spot[] = [[0, 0], [l, 0], [mid, rise]]; p = cut(p, (q) => q[0] - x); p = cut(p, (q) => x + W - q[0]); p = cut(p, (q) => q[1] - y); p = cut(p, (q) => y + H - q[1]); if (p.length < 3) continue;
    const id = p.map(([u, v]) => front1.corner([a[0] + (b[0] - a[0]) * u / l, a[1] + (b[1] - a[1]) * u / l, a[2] + v], n, 3.09 + (u - x) / 1.82, 1.44 + (v - y) / 2.75, [seed, layer, 4, 2])); for (let i = 1; i + 1 < id.length; i++) front1.tri(id[0], id[i], id[i + 1]); }
}

export interface Ground { front1: Pile; home: Pile; metal: Pile; glow: Pile; sources: TownLamp[]; halo: number[][]; rnd: Rng; /** curtains, banners and written signs go here */ sign?: Pile; /** plants in pots: place, size, how high the pot is */ pots?: number[][] }
/** What stands out from the front of a family house: a little roof over the door, a lamp, a balcony with washing on it. */
function porch(g: Ground, a: Spot, b: Spot, n: Spot, l: number, eaves: number, seed: number, layer: number, near: (x: number, y: number) => boolean): void {
  const { metal, glow, home } = g, bay = l / Math.max(1, Math.round(l / 1.82)), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, A = Math.atan2(ux, uy), at = (t: number, o: number): [number, number] => [a[0] + ux * t + n[0] * o, a[1] + uy * t + n[1] * o], luck = seed * 31.7 % 1, white = layer === 12, door = (white ? 1.62 : 0.5) * bay, high = eaves > 4.1 ? eaves / 2 : eaves, frame = layer === 9 ? [0.05, 0.05, 0.055, 0.3] : layer === 8 || layer === 11 ? [0.1, 0.07, 0.05, 0.3] : [0.42, 0.42, 0.42, 0.4];
  // no wall of a neighbour, nor the street itself, may be in the way
  const free = (o: number): boolean => [0.1, 0.5, 0.9].every((t) => near(a[0] + ux * l * t + n[0] * (o - 0.2), a[1] + uy * l * t + n[1] * (o - 0.2))); if (!free(1.2)) return;
  metal.box(...at(door, 0.45), high * 0.86, A, 0.9, 1.6, 0.07, frame, true); if (luck < 0.7) { glow.box(...at(door + 0.62, 0.08), high * 0.66, A, 0.12, 0.14, 0.2, [1, 0.78, 0.5, 2.4], true); g.sources.push({ x: at(door, 0.9)[0], y: at(door, 0.9)[1], h: 2, c: [1, 0.76, 0.46], power: 0.07 }); }
  if (eaves < 4.6 || luck > 0.72) return; const from = bay * (white ? 0.02 : 1.02), to = bay * (white ? 2 : 2.02), mid = (from + to) / 2, wide = to - from + 0.3, D = 0.95, z = eaves / 2 + 0.12;
  home.box(...at(mid, D / 2), z, A, D, wide, 0.16, [HOME, seed, wide, 0.16], true); for (const [t, o, w, len] of [[mid, D, 0.05, wide], [from - 0.12, D / 2, D, 0.05], [to + 0.12, D / 2, D, 0.05]]) { metal.box(...at(t, o), z + 1.02, A, w + 0.03, len, 0.06, frame); if (luck < 0.3) metal.box(...at(t, o), z + 0.16, A, w * 0.6, len, 0.8, [0.3, 0.3, 0.29, -0.22], true); }
  if (luck >= 0.3) for (let t = from - 0.12; t <= to + 0.13; t += 0.13) metal.box(...at(t, D), z + 0.16, A, 0.02, 0.025, 0.86, frame);
  // washing on a pole
  if (luck > 0.2 && luck < 0.6) { const [x0, y0] = at(from, D * 0.62), [x1, y1] = at(to, D * 0.62); metal.pipe([x0, y0, z + 1.72], [x1, y1, z + 1.72], 0.016, 5, [0.6, 0.6, 0.6, 0.6]); let t = from + 0.2, i = 0; while (t < to - 0.4) { const w = 0.3 + (seed * 97 * (i + 3)) % 0.4, h = 0.45 + (seed * 53 * (i + 2)) % 0.45, c = [[0.62, 0.61, 0.58], [0.16, 0.22, 0.34], [0.5, 0.42, 0.36], [0.55, 0.57, 0.6], [0.35, 0.12, 0.11]][Math.floor(seed * 211 + i * 1.7) % 5]; glow.box(...at(t + w / 2, D * 0.62), z + 1.7 - h, A, 0.03, w, h, [...c, 0.2], true); t += w + 0.07; i++; } }
}
/** One wooden town house or one house of the quiet quarters. front: which wall looks at the street */
export function oldHouse(g: Ground, p: Spot[], high: number, seed: number, style: string, front: { a: Spot; b: Spot; n: Spot; l: number } | null, near: (x: number, y: number) => boolean): boolean {
  const { home, glow, rnd } = g; let b = boxOf(p); if (b.fill < (style === 'post' ? 0.4 : 0.66) || b.w < 2.4) return false;
  const wood = style === 'wood' || style === 'post', eaves = wood ? Math.min(5.6, Math.max(3.1, high * 0.66)) : Math.min(5.9, Math.max(3, high * 0.7)), pick = seed * 7.3 % 1;
  // old houses turn their long roof to the street
  if (front && wood) { const along = Math.atan2(front.b[0] - front.a[0], front.b[1] - front.a[1]); if (Math.abs(Math.cos(along - b.a)) < 0.7) b = turned(b); }
  const rise = Math.min(3.4, b.w / 2 * (style === 'post' ? 0.34 : 0.46)), tin = !wood && pick < 0.22 || style === 'post' && pick < 0.3, layer = pick > 0.85 ? 11 : pick < 0.1 ? 13 : [12, 8, 10, 9, 12, 8, 10][Math.floor(pick * 71) % 7];
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length], l = Math.hypot(r[0] - q[0], r[1] - q[1]); if (l < 0.2) return; const n: Spot = [(r[1] - q[1]) / l, -(r[0] - q[0]) / l], street = near((q[0] + r[0]) / 2 + n[0] * 1.5, (q[1] + r[1]) / 2 + n[1] * 1.5);
    const kind = wood && street && l > 2.2 ? MACHIYA : style === 'post' && pick > 0.45 ? PLASTER : BOARDS; if (!wood) { const face = !!front && front.a === q; houseWall(g.front1, q, r, n, 0, eaves, seed, layer, i, face && l > 2.6); if (face && l > 4.4) porch(g, q, r, n, l, eaves, seed, layer, near); return; } home.at(q[0], q[1]).quad([q[0], q[1], 0], [r[0], r[1], 0], [r[0], r[1], eaves], [q[0], q[1], eaves], [n[0], n[1], 0], [0, 0, l, eaves], [kind, seed, l, eaves]);
    if (wood && street && l > 2.2) {
      const balcony = !!g.sign && l > 2.6 && dress(g, g.sign, q, r, n, l, eaves, seed, style === 'post');
      if (eaves > 4.4 && !balcony) canopy(home, q, r, n, 3.05, 0.95, seed, tin ? TIN : KAWARA);
      g.sources.push({ x: (q[0] + r[0]) / 2 + n[0] * 1.7, y: (q[1] + r[1]) / 2 + n[1] * 1.7, h: 2.2, c: [1, 0.66, 0.34], power: 0.13 * Math.min(1.5, l / 6) });
      if (rnd.next() < (style === 'post' ? 0.12 : 0.62)) { const t = rnd.range(0.15, 0.85) * l, x = q[0] + (r[0] - q[0]) * t / l + n[0] * 0.62, y = q[1] + (r[1] - q[1]) * t / l + n[1] * 0.62; if (style === 'post') { glow.box(x - n[0] * 0.3, y - n[1] * 0.3, 2.35, Math.atan2(n[0], n[1]), 0.26, 0.26, 0.5, [1, 0.72, 0.4, 2.1], true); } else paperLantern(g, x, y, 2.12, 0.2); g.halo.push([x, y, 2.2, 1, style === 'post' ? 0.6 : 0.24, style === 'post' ? 0.3 : 0.1, 0.8]); g.sources.push({ x: x + n[0] * 0.5, y: y + n[1] * 0.5, h: 2, c: [1, 0.42, 0.2], power: 0.05 }); }
    }
  });
  if (b.fill < 0.9 && p.length < 14) hipRoof(home, p, b.w > b.l ? turned(b) : b, eaves, Math.min(rise, Math.min(b.w, b.l) * 0.23 + 0.3), wood ? 0.7 : 0.5, seed, tin ? TIN : KAWARA); else roof(home, b, eaves, rise, wood ? 0.75 : 0.55, !wood && seed * 13.7 % 1 < 0.4 ? b.w / 2 : 0, seed, tin ? TIN : KAWARA, PLASTER, wood ? undefined : g.front1, layer);
  return true;
}

/** The white castle on its hill: stone steps, long low walls, a keep of five roofs that get smaller, and a little one beside it. */
export function castle(g: Ground, x: number, y: number, a: number): void {
  const { home, sources, glow } = g;
  /** a block of stone with leaning sides */
  const base = (u: number, v: number, z: number, w: number, l: number, h: number, lean: number, kind = STONEWALL): void => { const P = placer({ x, y, a }); home.at(x, y); const q: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; q.forEach(([i, j], k) => { const [i2, j2] = q[(k + 1) % 4], A = P(u + i * w / 2, v + j * l / 2, z), B = P(u + i2 * w / 2, v + j2 * l / 2, z), C = P(u + i2 * (w / 2 - lean), v + j2 * (l / 2 - lean), z + h), D = P(u + i * (w / 2 - lean), v + j * (l / 2 - lean), z + h), m = k % 2 ? l : w; home.quad(A, B, C, D, way(a, k === 1 ? 1 : k === 3 ? -1 : 0, k === 0 ? -1 : k === 2 ? 1 : 0, lean / h), [0, z, m, z + h], [kind, 0.3, m, h]); }); home.quad(P(u - w / 2 + lean, v - l / 2 + lean, z + h), P(u + w / 2 - lean, v - l / 2 + lean, z + h), P(u + w / 2 - lean, v + l / 2 - lean, z + h), P(u - w / 2 + lean, v + l / 2 - lean, z + h), [0, 0, 1], [0, 0, w, l], [BLOCKS, 0.4, -1, 1]); };
  const at = (u: number, v: number): Box => { const [X, Y] = placer({ x, y, a })(u, v, 0); return { x: X, y: Y, a, w: 1, l: 1, fill: 1 }; };
  const tower = (u: number, v: number, z: number, w: number, l: number, floors: number, step: number): void => {
    let h = z, W = w, L = l; for (let i = 0; i < floors; i++) { const b = { ...at(u, v), w: W, l: L }, tall = i === floors - 1 ? 4.2 : 3.7; home.box(b.x, b.y, h, a, W, L, tall, [KEEP, 0.1 * i, W, tall]); const last = i === floors - 1; roof(home, last && W < L ? b : b, h + tall, last ? 4.6 : 2.5, 2.3, last ? 0 : Math.min(W, L) * 0.5 - 0.3, 0.2 + i * 0.1, KAWARA, KEEP);
      // gables that look out of the roofs
      if (!last) for (const k of [-1, 1]) { const [X, Y] = placer(b)(0, k * (L / 2 - 1.2), 0); roof(home, { x: X, y: Y, a, w: W * (i % 2 ? 0.34 : 0.5), l: 4.4, fill: 1 }, h + tall - 0.3, W * (i % 2 ? 0.13 : 0.19), 0.5, 0, 0.7, KAWARA, KEEP); }
      h += tall + (last ? 0 : 1.15); W -= step; L -= step; } };
  base(0, 0, 0, 230, 190, 9, 3); base(6, 8, 9, 170, 140, 12, 4); base(10, 14, 21, 112, 96, 13, 4); base(12, 18, 34, 34, 30, 14, 4.4); base(-22, 22, 34, 22, 20, 9, 3);
  tower(12, 18, 48, 25, 20, 5, 3.4); tower(-22, 22, 43, 14, 12, 3, 2.6);
  // corridors and long white walls with their own little roofs, one row on every step of the hill
  const wall = (u0: number, v0: number, u1: number, v1: number, z: number, h: number, w: number): void => { const P = placer({ x, y, a }), A = P(u0, v0, 0), B = P(u1, v1, 0), l = Math.hypot(B[0] - A[0], B[1] - A[1]), b: Box = { x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, a: Math.atan2(B[0] - A[0], B[1] - A[1]), w, l, fill: 1 }; home.box(b.x, b.y, z, b.a, w, l, h, [KEEP, 0.5, l, h]); roof(home, b, z + h, w * 0.32, 0.5, 0, 0.4, KAWARA, KEEP); };
  for (const [s, z, w, l, h] of [[0, 9, 112, 92, 2.4], [0, 21, 80, 65, 3], [0, 34, 51, 43, 4]]) { const c = s ? 0 : z > 20 ? 8 : 4; for (const k of [-1, 1]) { wall(c - w + 6, k * l * 0.94 + c, c + w - 6, k * l * 0.94 + c, z, h, z > 30 ? 5 : 1.4); wall(c + k * w * 0.94, c - l + 6, c + k * w * 0.94, c + l - 6, z, h, z > 30 ? 5 : 1.4); } for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (z > 15) tower(c + i * w * 0.94, c + j * l * 0.94, z, 10, 9, 2, 2.4); }
  for (const [u, v] of [[-70, -120], [0, -120], [70, -120], [-140, 0], [140, 0]]) { const [X, Y] = placer({ x, y, a })(u, v, 0); glow.box(X, Y, 0.3, a, 1.2, 0.6, 0.5, [1, 0.95, 0.85, 7]); sources.push({ x: X, y: Y, h: 6, c: [1, 0.95, 0.82], power: 0.5 }); }
}

/** A tower of steel beams on four legs, orange and white, lit from inside. */
export function steelTower(g: Ground, x: number, y: number, a: number, high: number, foot: number): void {
  const { metal, glow } = g, P = placer({ x, y, a }), half = (h: number): number => { const t = h / high; return foot / 2 * Math.max(0.018, 0.1 * (1 - t) + 0.9 * (1 - t) ** 3.1); }, lit = (h: number, pale: boolean): number[] => { const k = 2.6 + 9 * (h / high) ** 0.8; return pale ? [0.86, 0.66, 0.44, -k * 0.8] : [0.9, 0.22, 0.04, -k]; }, ORANGE = lit(high, false); // the lamps stand inside it, so the top shines like the foot
  const floors = 26, levels = Array.from({ length: floors + 1 }, (_, i) => high * 0.9 * (1 - (1 - i / floors) ** 1.25)), q: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  // the four legs up to where they meet: each a square cage of angle steel, corner posts with crosses between them on every side
  const join = levels[5], thick = (h: number): number => 8.6 - 5.2 * Math.min(1, h / join), panels = 15; for (const [u, v] of q) for (let i = 0; i < panels; i++) {
    const h0 = join * i / panels, h1 = join * (i + 1) / panels, pale = Math.floor((h0 + h1) / 2 / high * 11) % 2 === 1, c = lit(h0, pale), post = 0.4 - 0.12 * i / panels, on = (h: number, k: number): V => { const w = half(h), s = thick(h), [i, j] = [[0, 0], [1, 0], [1, 1], [0, 1]][k]; return P(u * (w - i * s), v * (w - j * s), h); };
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4, A = on(h0, k), B = on(h0, n), C = on(h1, n), D = on(h1, k), M: V = [(D[0] + C[0]) / 2, (D[1] + C[1]) / 2, h1]; metal.pipe(A, D, post, 6, c); metal.pipe(D, C, 0.15, 4, c); metal.pipe(A, C, 0.13, 4, c); metal.pipe(B, D, 0.13, 4, c); if (i < 6) { const E: V = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, h0], X: V = [(E[0] + M[0]) / 2, (E[1] + M[1]) / 2, (h0 + h1) / 2]; metal.pipe(E, X, 0.08, 4, c); } }
    if (!i) for (let k = 0; k < 4; k++) { const f = on(0, k); metal.box(f[0], f[1], 0, a, 2.2, 2.2, 0.9, [0.42, 0.41, 0.38, -0.8]); } }
  for (let i = 0; i < floors; i++) { const h0 = levels[i], h1 = levels[i + 1], w0 = half(h0), w1 = half(h1), c = lit(h0, Math.floor(h0 / high * 11) % 2 === 1), r = 0.18 + 1.05 * (1 - h0 / high) ** 2;
    q.forEach(([u, v], k) => { const [u2, v2] = q[(k + 1) % 4];
      if (i < 5) { if (i < 2) return; const s = i === 4 ? 3.4 : 2.6, N = Math.max(4, Math.round(w1 / 2)); for (const z of [0, -s]) metal.pipe(P(u * w1, v * w1, h1 + z), P(u2 * w1, v2 * w1, h1 + z), 0.26, 5, c); for (let j = 0; j < N * 2; j++) { const at = (t: number, z: number): V => P((u + (u2 - u) * t) * w1, (v + (v2 - v) * t) * w1, h1 + z), t0 = j / N / 2, t1 = (j + 1) / N / 2; metal.pipe(at(t0, j % 2 ? 0 : -s), at(t1, j % 2 ? -s : 0), 0.12, 4, c); } return; } // girders between the legs
      const pale = Math.floor(h0 / high * 11) % 2 === 1, g2 = pale ? [1, 0.6, 0.3, 0.62] : [1, 0.3, 0.05, 0.85], shine = glow; // far up the lamps inside are all you see
      shine.pipe(P(u * w0, v * w0, h0), P(u * w1, v * w1, h1), r * 0.62, 6, g2, r * 0.58); shine.pipe(P(u * w1, v * w1, h1), P(u2 * w1, v2 * w1, h1), r * 0.34, 4, g2);
      const m = 2; for (let j = 0; j < m; j++) { const a0 = j / m, a1 = (j + 1) / m, S = (t: number, w: number, h: number): V => P((u + (u2 - u) * t) * w, (v + (v2 - v) * t) * w, h); shine.pipe(S(a0, w0, h0), S(a1, w1, h1), r * 0.2, 4, g2); shine.pipe(S(a1, w0, h0), S(a0, w1, h1), r * 0.2, 4, g2); if (j) shine.pipe(S(a0, w0, h0), S(a0, w1, h1), r * 0.24, 4, g2); } });
  }
  for (const [h, w, t] of [[high * 0.45, 22, 9], [high * 0.75, 11, 6]]) { metal.box(x, y, h, a, w, w, t, [0.8, 0.78, 0.74, -3], true); for (const z of [0.25, 0.62]) glow.box(x, y, h + t * z, a, w + 0.15, w + 0.15, t * 0.16, [1, 0.86, 0.6, 3.2]); }
  metal.pipe([x, y, high * 0.9], [x, y, high], 0.9, 6, ORANGE, 0.3); glow.box(x, y, high, a, 1.2, 1.2, 1.2, [1, 0.05, 0.02, 14]);
  for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; g.sources.push({ x: x + Math.cos(t) * foot * 0.6, y: y + Math.sin(t) * foot * 0.6, h: 11, c: [1, 0.5, 0.2], power: 1.1 }); }
}

/** The big wheel at the harbour, its rim and spokes lit in slowly changing colours. */
export function wheel(g: Ground, x: number, y: number, a: number, r: number): void {
  const { metal, glow } = g, P = placer({ x, y, a }), hub = r + 9, on = (t: number, q: number, u: number): V => P(u, Math.sin(t) * q, hub - Math.cos(t) * q), n = 60;
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2, c = [[0.25, 0.75, 1], [0.35, 0.4, 1], [0.85, 0.3, 1], [1, 0.35, 0.6]][Math.floor(i / n * 12) % 4];
    for (const u of [-1.6, 1.6]) { metal.pipe(on(t, r, u), on(t1, r, u), 0.2, 4, [0.7, 0.7, 0.72, -1.2]); if (i % 2 === 0) glow.pipe(on(t, 3, u), on(t, r - 0.6, u), 0.09, 4, [...c, 4.2]); } glow.pipe(on(t, r * 0.93, 0), on(t1, r * 0.93, 0), 0.16, 4, [...c, 5]);
    metal.pipe(on(t, r, -1.6), on(t, r, 1.6), 0.09, 3, [0.7, 0.7, 0.72, -1.2]); const [X, Y, Z] = on(t, r + 1.9, 0); metal.box(X, Y, Z - 1.5, a, 2.1, 2, 2.4, [0.5, 0.53, 0.6, -1.4], true); glow.box(X, Y, Z - 0.6, a, 2.14, 1.5, 0.8, [1, 0.88, 0.66, 1.5]); }
  for (const u of [-1, 1]) for (const v of [-1, 1]) metal.pipe(P(u * 7, v * r * 0.44, 0), P(u * 2.2, 0, hub), 0.75, 8, [0.85, 0.85, 0.87, -1.6], 0.5); metal.pipe(P(-3, 0, hub), P(3, 0, hub), 1.6, 12, [0.85, 0.85, 0.87, -1.6]);
  for (const k of [-1, 1]) glow.box(...(P(k * 1.9, 0, 0).slice(0, 2) as [number, number]), hub - 3, a, 0.3, 13, 6, [0.08, 0.12, 0.5, 1.2]);
  g.halo.push([x, y, hub, 0.5, 0.5, 1, r * 1.5]); g.sources.push({ x, y, h: 11, c: [0.6, 0.6, 1], power: 1.6 });
}

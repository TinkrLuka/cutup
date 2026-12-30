import type { Part } from '../sim/endless.ts';
import type { OsakaPlan } from '../sim/osakaPlan.ts';
import { Rng } from '../sim/rng.ts';
import type { Lot } from './cityShape.ts';
import { BOARDS, GATE, SHOPS, SMALL, TALL, cut } from './osakaSheet.ts';
import { Shape } from './shape.ts';
import type { Sign } from './measures.ts';

// The shapes of one visit to the Osaka canal street, worked out from its plan. Only numbers in here: no materials, no page, so it can run
// in a background worker. Everything is given in road metres: along, across, up. All figures and names are made up.

type V = [number, number, number];
/** canal: middle of the road to middle of the water, and half its width. PAVE: outer edge of the pavement, NEAR: house fronts beside the road, WALK: path on the far bank */
const MID = 19.2, HALF = 9.4, PAVE = 9.2, NEAR = 10.4, WALK = 4;
/** the water lies this far below the street: high enough to be seen from the car. The look of the water uses these two as well */
export const DEEP = 1.45, CANAL_HALF = HALF;
const ease = (t: number): number => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

/** Where water and house fronts are at every metre. */
class Lay {
  readonly o: OsakaPlan;
  constructor(o: OsakaPlan) { this.o = o; }
  run(s: number): OsakaPlan['canals'][number] | undefined { return this.o.canals.find((c) => s > c.from - 1 && s < c.to + 1); }
  /** middle of the water; far away where there is none */
  canal(s: number): number { const c = this.run(s); if (!c) return 1e3; let x = MID * c.side; for (const [a, b] of c.cross) x *= 1 - 2 * ease((s - a) / (b - a)); return x; }
  front(s: number, k: number): number { if (!this.run(s)) return NEAR; const o = k * this.canal(s) + HALF; return o > 6 ? Math.max(NEAR, o + WALK) : NEAR; }
  /** the front of a house must clear the water along its whole length */
  clear(a: number, b: number, k: number): number { let f = this.front(b, k); for (let s = a; s < b; s += 2) f = Math.max(f, this.front(s, k)); return f; }
  covered(s: number, room = 0): boolean { return this.o.arcades.some(([a, b]) => s > a - room && s < b + room); }
  crossing(s: number, room = 0): boolean { return this.o.canals.some((c) => c.cross.some(([a, b]) => s > a - room && s < b + room)); }
}

/** A house. `first`: it stands in the front row and carries signs. */
export interface OsakaHouse extends Lot { first: boolean }
/** The houses of the street, in three rows on both sides. */
export function osakaHouses(part: Part): OsakaHouse[] {
  const o = part.plan.osaka!, lay = new Lay(o), r = new Rng(part.plan.seed), out: OsakaHouse[] = [], p = { x: 0, z: 0, psi: 0, k: 0 }, ends = o.arcades.flatMap(([a, b]) => [a - 1.2, b + 1.2]);
  const put = (s: number, d: number, w: number, l: number, h: number, kind: number, first: boolean): void => { part.at(s, p); out.push({ x: p.x + Math.cos(p.psi) * d, z: p.z + Math.sin(p.psi) * d, a: p.psi, w, l, h: part.height(s) + h, kind, seed: r.next(), s, d, first }); };
  for (const k of [-1, 1]) {
    for (let s = o.from + 2; s < o.to - 6;) {
      let l = Math.min(r.range(9, 17), o.to - s); for (const g of ends) if (s < g - 0.1 && s + l > g - 5) l = g - s; // houses end where an arcade begins
      const f = lay.clear(s, s + l, k), w = r.range(11, 15); if (l > 3) put(s + l / 2, k * (f + w / 2), w, l, r.next() < 0.25 ? r.range(27, 40) : r.range(14, 25), r.next() < 0.6 ? 1 : 2, true); s += l + 0.35;
    }
    for (const [ring, lo, hi] of [[19, 24, 46], [46, 30, 74]]) for (let s = o.from + 12; s < o.to - 22;) { const l = r.range(16, 24); put(s + l / 2, k * (lay.clear(s, s + l, k) + ring + 10), 20, l, r.range(lo, hi), 1, false); s += l + r.range(1, 6); }
  }
  return out;
}

/** Signs and figures on top of the plain shape. */
class Kit extends Shape {
  private d0 = 0; private way = 1;
  /** figures are written as standing on the left; this puts the next one down at d, mirrored on the right */
  stand(d: number, side: number): void { this.d0 = d; this.way = side > 0 ? -1 : 1; }
  private spot(p: V, n: V, u: number, v: number, data: number[]): number { return this.corner(p[0], this.d0 + this.way * p[1], p[2], [n[0], n[1] * this.way, n[2]], u, v, data); }
  /** a flat picture. at: middle of its lower edge, right: which way its right side points (along, across) */
  picture(at: V, right: [number, number], w: number, h: number, sign: Sign, data: number[]): void {
    const [u, v, a, b] = cut(sign), n: V = [-right[1], right[0], 0], x = right[0] * w / 2, y = right[1] * w / 2;
    this.face(this.corner(at[0] - x, at[1] - y, at[2], n, u, v + b, data), this.corner(at[0] + x, at[1] + y, at[2], n, u + a, v + b, data), this.corner(at[0] + x, at[1] + y, at[2] + h, n, u + a, v, data), this.corner(at[0] - x, at[1] - y, at[2] + h, n, u, v, data));
  }
  /** painted or glowing ball. shine: 0 painted .. 1 lit from inside; move: how far it sways; ribs: paper lantern */
  ball(c: V, r: V, ink: number[], shine = 0, move = 0, ribs = false, n = 10): void {
    const rows: number[][] = [], m = Math.max(3, Math.round(n * 0.7));
    for (let i = 0; i <= m; i++) {
      const a = (i / m) * Math.PI, row: number[] = [];
      for (let j = 0; j <= n; j++) { const b = (j / n) * Math.PI * 2, x = Math.sin(a) * Math.cos(b), y = Math.sin(a) * Math.sin(b), z = -Math.cos(a), l = Math.hypot(x / r[0], y / r[1], z / r[2]); row.push(this.spot([c[0] + x * r[0], c[1] + y * r[1], c[2] + z * r[2]], [x / r[0] / l, y / r[1] / l, z / r[2] / l], shine, ribs ? i / m : -1, [...ink, move])); }
      if (i) for (let j = 0; j < n; j++) this.face(rows[i - 1][j], rows[i - 1][j + 1], row[j + 1], row[j]);
      rows.push(row);
    }
  }
  /** a round limb through spots. All of it may change on the way from 0 to 1. */
  limb(p: V[], radius: (t: number) => number, ink: (t: number, i: number, up: number) => number[], move: (t: number) => number = () => 0, shine = 0, sides = 9): void {
    let e: V = [0, 0, 1], last: number[] = [];
    p.forEach((q, i) => {
      const a = p[Math.min(p.length - 1, i + 1)], b = p[Math.max(0, i - 1)], tan = unit([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
      if (!i && Math.abs(tan[2]) > 0.9) e = [1, 0, 0];
      const along = e[0] * tan[0] + e[1] * tan[1] + e[2] * tan[2]; e = unit([e[0] - tan[0] * along, e[1] - tan[1] * along, e[2] - tan[2] * along]);
      const f: V = [tan[1] * e[2] - tan[2] * e[1], tan[2] * e[0] - tan[0] * e[2], tan[0] * e[1] - tan[1] * e[0]], t = i / (p.length - 1), r = radius(t), row: number[] = [];
      for (let j = 0; j <= sides; j++) { const w = (j / sides) * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), n: V = [e[0] * c + f[0] * s, e[1] * c + f[1] * s, e[2] * c + f[2] * s]; row.push(this.spot([q[0] + n[0] * r, q[1] + n[1] * r, q[2] + n[2] * r], n, shine, -1, [...ink(t, i, n[2]), move(t)])); }
      if (i) for (let j = 0; j < sides; j++) this.face(last[j], last[j + 1], row[j + 1], row[j]);
      last = row;
    });
  }
  /** a tube of the turning wheel. right: direction of the wheel's own x axis. pin: its place on the wheel, or null if every end turns by itself */
  spoke(p: V, q: V, r: number, right: [number, number], hub: V, ink: number[], pin: [number, number] | null = null, sides = 5): void {
    const t = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), e = unit(Math.abs(t[2]) > 0.8 ? [t[1], -t[0], 0.001] : [t[1] * 1, -t[0], 0]), f: V = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], rows: number[][] = [];
    for (const o of [p, q]) { const row: number[] = []; for (let j = 0; j <= sides; j++) { const a = (j / sides) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r, x = pin ? pin[0] : (o[0] - hub[0]) * right[0] + (o[1] - hub[1]) * right[1], y = pin ? pin[1] : o[2] - hub[2]; row.push(this.corner(o[0] + e[0] * c + f[0] * s, o[1] + e[1] * c + f[1] * s, o[2] + e[2] * c + f[2] * s, [right[0], right[1], 0], x, y, ink)); } rows.push(row); }
    for (let j = 0; j < sides; j++) this.face(rows[0][j], rows[0][j + 1], rows[1][j + 1], rows[1][j]);
  }
}
const unit = (v: V): V => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** a smooth line through a few spots, n + 1 of them */
function through(p: V[], n: number): V[] {
  const out: V[] = [], end = (a: V, b: V): V => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]], q = [end(p[0], p[1]), ...p, end(p[p.length - 1], p[p.length - 2])];
  for (let i = 0; i <= n; i++) {
    const at = Math.min(p.length - 1.000001, (i / n) * (p.length - 1)), k = Math.floor(at), t = at - k, [a, b, c, d] = [q[k], q[k + 1], q[k + 2], q[k + 3]];
    out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as V);
  }
  return out;
}

// ---- the figures

const RED = [0.62, 0.014, 0.008], GOLD = [1, 0.56, 0.08], CREAM = [0.95, 0.8, 0.58], INK = [0.015, 0.012, 0.012], WHITE = [0.92, 0.9, 0.86];
const LANTERN = [1, 0.018, 0.008], AMBER = [1, 0.27, 0.035];
const look = (f: Kit, c: V, r: number, way: V, move: number): void => { f.ball(c, [r, r, r], WHITE, 0.35, move); const q: V = [c[0] + way[0] * r * 0.62, c[1] + way[1] * r * 0.62, c[2] + way[2] * r * 0.62]; f.ball(q, [r * 0.5, r * 0.5, r * 0.55], INK, 0, move); f.ball([q[0] + way[0] * r * 0.4, q[1] + way[1] * r * 0.4, q[2] + r * 0.22], [r * 0.12, r * 0.12, r * 0.12], WHITE, 1, move, false, 6); };

/** An octopus as big as a house front, with a cook's headband, holding a skewer of dough balls. */
function octopus(f: Kit, s: number, d: number, h: number, ink: number[]): void {
  f.ball([s, d, h + 1.2], [3, 2.8, 3.5], ink, 0, 0.1, false, 22); f.ball([s, d, h - 1.4], [2.3, 2.2, 1.6], ink, 0, 0.1, false, 18);
  f.limb(Array.from({ length: 25 }, (_, i): V => { const a = (i / 24) * Math.PI * 2; return [s + Math.cos(a) * 2.98, d + Math.sin(a) * 2.78, h + 2.1 + Math.sin(a * 2) * 0.12]; }), () => 0.34, () => WHITE, () => 0.1);
  f.ball([s - 2.9, d + 0.6, h + 2.2], [0.5, 0.5, 0.5], WHITE, 0, 0.1); for (const k of [-1, 1]) f.limb(through([[s - 2.9, d + 0.6, h + 2.2], [s - 3.7, d + 0.6 + k * 0.6, h + 2.5 + k * 0.4], [s - 4.2, d + 0.6 + k * 1.3, h + 2 + k * 0.7]], 8), (t) => 0.12 + t * 0.2, () => WHITE, () => 0.14);
  for (const [a, b] of [[-2.5, 0.55], [-1.2, 2.25]]) look(f, [s + a, d + b, h + 0.5], 0.72, [-0.8, 0.55, 0.05], 0.1);
  f.limb([[s - 1.9, d + 1.5, h - 0.9], [s - 2.6, d + 2.1, h - 1], [s - 3.1, d + 2.5, h - 0.9]], (t) => 0.42 + t * 0.14, () => [1, 0.22, 0.08], () => 0.1);
  for (let i = 0; i < 8; i++) {
    const u = i / 7 * 2 - 1, up = u > 0.4 && i % 2 ? 1 : u < 0 ? -0.55 : 0, reach = 5.2 + (i % 2) * 1.6, line = through([[s + u * 1.4, d + 0.3, h - 1.6], [s + u * 3.2, d + 1.6, h - 3.3 - (i % 2) * 0.8], [s + u * reach, d + 2 + (i % 2) * 0.5, h - 2.6 + up * 2], [s + u * (reach + 1.3), d + 1.6, h - 0.6 + up * 2.6], [s + u * (reach + 0.4), d + 1.3, h + 0.6 + up * 2.6], [s + u * (reach - 0.5), d + 1.4, h - 0.2 + up * 2.6]], 26);
    f.limb(line, (t) => 0.72 * (1 - t) ** 0.8 + 0.1, () => ink, (t) => 0.1 + t * 0.5);
    for (let j = 5; j < 25; j += 3) { const t = j / 26, r = 0.72 * (1 - t) ** 0.8 + 0.1; f.ball([line[j][0], line[j][1] + r * 0.72, line[j][2] - r * 0.4], [r * 0.42, r * 0.42, r * 0.42], [1, 0.5, 0.34], 0, 0.1 + t * 0.5, false, 6); }
  }
  const x = s - 1.8, y = d + 4.6; { const arm = through([[s - 0.4, d + 1.8, h - 1.4], [s - 0.8, d + 3.6, h - 2.4], [s - 1.4, d + 5.1, h - 1], [s - 2.3, d + 5, h + 0.1], [s - 2.3, d + 4.1, h + 0.5]], 18); f.limb(arm, (t) => 0.62 - t * 0.4, () => ink, (t) => 0.1 + t * 0.3); }
   f.limb([[x, y, h - 1.4], [x, y, h + 6]], () => 0.09, () => CREAM, () => 0.4);
  for (let i = 0; i < 3; i++) { f.ball([x, y, h + 1.6 + i * 1.75], [0.95, 0.95, 0.9], [0.78, 0.33, 0.07], 0, 0.4, false, 12); f.ball([x, y, h + 1.95 + i * 1.75], [0.85, 0.85, 0.66], [0.24, 0.05, 0.02], 0, 0.4, false, 12); }
}

/** A prawn curled over a roof edge, feelers waving over the water. */
function prawn(f: Kit, s: number, d: number, h: number, ink: number[]): void {
  const spine = through([[s + 5.5, d, h - 2.6], [s + 6.4, d, h + 1], [s + 4.2, d, h + 4], [s + 0.6, d, h + 4.8], [s - 2.6, d, h + 3.6], [s - 4.6, d, h + 1.4]], 30);
  f.limb(spine, (t) => 0.55 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * 1.25, (_, i) => i % 5 < 3 ? ink : [1, 0.62, 0.36], () => 0.12, 0, 14);
  f.limb([[s - 4.4, d, h + 1.7], [s - 6.2, d, h + 0.4], [s - 7.6, d, h + 0.3]], (t) => 1.45 - t * 1.3, () => ink, () => 0.14, 0, 12);
  for (const o of [-1, 0, 1]) f.limb([[s + 5.5, d, h - 2.4], [s + 4.6, d + o * 1.1, h - 4], [s + 3, d + o * 1.8, h - 4.9]], (t) => 0.5 * (1 - t) + 0.12, () => [1, 0.42, 0.08], () => 0.12);
  for (const o of [-1, 1]) {
    look(f, [s - 5.3, d + o * 1.05, h + 1.9], 0.5, [-0.7, o * 0.6, 0.2], 0.14);
    f.limb(through([[s - 7, d + o * 0.3, h + 0.6], [s - 9, d + 2 + o, h + 5], [s - 6, d + 4 + o * 1.6, h + 8.5], [s - 1, d + 5 + o * 2, h + 8.8]], 22), (t) => 0.13 - t * 0.05, () => [1, 0.3, 0.05], (t) => 0.14 + t * 0.7, 0, 6);
    for (let i = 0; i < 6; i++) { const q = spine[10 + i * 3]; f.limb([[q[0], q[1] + o * 0.6, q[2] - 0.7], [q[0] - 0.5, q[1] + o * 1.4, q[2] - 2.4], [q[0] - 1.3, q[1] + o * 0.9, q[2] - 3.3]], (t) => 0.2 - t * 0.12, () => [1, 0.36, 0.1], (t) => 0.12 + t * 0.2, 0, 6); }
  }
}

/** A blown-up puffer fish lit from inside, hung on ropes. */
function puffer(f: Kit, s: number, d: number, h: number, r: number, ink: number[]): void {
  const m = 0.12; f.ball([s, d, h], [r, r, r * 0.92], ink, 0.9, m, false, 24); f.ball([s - r * 0.05, d, h - r * 0.13], [r * 0.99, r * 0.97, r * 0.84], [0.85, 0.5, 0.2], 0.9, m, false, 24);
  for (let i = 0; i < 46; i++) { const z = 1 - (i + 0.5) / 23, a = i * 2.4, q = Math.sqrt(1 - z * z), n: V = [q * Math.cos(a), q * Math.sin(a), z]; if (n[0] < -0.72) continue; f.limb([[s + n[0] * r * 0.95, d + n[1] * r * 0.95, h + n[2] * r * 0.88], [s + n[0] * r * 1.24, d + n[1] * r * 1.24, h + n[2] * r * 1.16]], (t) => r * 0.06 * (1 - t) + 0.01, () => [1, 0.66, 0.24], () => m, 0.5, 5); }
  for (const k of [-1, 1]) { look(f, [s - r * 0.74, d + k * r * 0.5, h + r * 0.34], r * 0.22, [-0.85, k * 0.45, 0.1], m); f.ball([s + r * 0.1, d + k * r * 1.16, h - r * 0.05], [r * 0.34, r * 0.3, r * 0.2], [1, 0.3, 0.04], 0.6, 0.3); f.limb([[s, d + k * r * 0.4, h + r * 0.8], [s, d + k * 2.4, h + r + 1.4]], () => 0.035, () => INK, () => 0, 0, 5); }
  f.ball([s - r * 0.98, d, h - r * 0.08], [r * 0.14, r * 0.22, r * 0.13], [1, 0.26, 0.12], 0.3, m); f.ball([s + r * 1.2, d, h], [r * 0.34, r * 0.1, r * 0.36], [1, 0.3, 0.04], 0.6, 0.3);
}

/** A dragon wound around a bridge arch, its head out over the road. */
function dragon(f: Kit, arch: (u: number) => V, from: number, [dark, light]: number[][]): void {
  const coil: V[] = [[from - 4, -5.6, 8.4], [from - 1.6, -6.2, 9.2], [from + 2.4, -7.2, 9.8], [from + 6, -8.4, 9.6]], turns = 10;
  for (let i = 0; i <= 160; i++) { const u = 0.24 + (i / 160) * 0.69, c = arch(u), a = u * turns * Math.PI * 2; coil.push([c[0] + Math.sin(a) * 0.5, c[1] + Math.cos(a) * 1.05, c[2] + Math.sin(a) * 1.05]); }
  const line = through(coil, 380), thick = (t: number): number => 0.72 * (1 - t) ** 0.6 + 0.08;
  f.limb(line, thick, (_, i, up) => up < -0.35 ? (i % 2 ? [0.7, 0.36, 0.06] : [0.4, 0.17, 0.02]) : i % 3 === 0 ? light : i % 3 === 1 ? dark : dark.map((x) => x * 0.55), () => 0.08, 0, 10);
  for (let i = 8; i < 366; i += 5) { const t = i / 380, q = line[i], r = thick(t); f.limb([[q[0], q[1], q[2] + r * 0.8], [q[0] + 0.35, q[1], q[2] + r * 1.9]], (v) => r * 0.34 * (1 - v) + 0.01, () => GOLD, () => 0.08, 0.15, 5); }
  const [s, d, h] = coil[0];
  f.ball([s - 0.5, d, h], [1.25, 0.95, 0.9], dark, 0, 0.1, false, 16); f.ball([s - 1.8, d, h - 0.05], [1.25, 0.68, 0.45], dark, 0, 0.1, false, 14); f.ball([s - 1.6, d, h - 0.75], [1.15, 0.55, 0.22], [0.75, 0.05, 0.03], 0, 0.14, false, 12); f.ball([s - 2.8, d, h + 0.18], [0.35, 0.5, 0.32], GOLD, 0, 0.1);
  for (const k of [-1, 1]) {
    look(f, [s - 1, d + k * 0.62, h + 0.62], 0.34, [-0.8, k * 0.5, 0.1], 0.1);
    f.limb(through([[s, d + k * 0.5, h + 0.7], [s + 0.9, d + k * 0.9, h + 1.7], [s + 2, d + k * 0.8, h + 2.1]], 8), (t) => 0.2 * (1 - t) + 0.03, () => GOLD, () => 0.1);
    f.limb(through([[s - 2.8, d + k * 0.4, h], [s - 3.6, d + k * 1.4, h + 0.9], [s - 3, d + k * 2.3, h + 0.4], [s - 2, d + k * 2.8, h + 1.1]], 16), (t) => 0.09 * (1 - t) + 0.035, () => GOLD, (t) => 0.1 + t * 0.45, 0.2, 6);
    for (let i = 0; i < 3; i++) f.limb([[s + 0.3, d + k * 0.8, h - 0.4 + i * 0.4], [s + 1.7, d + k * 1.5, h - 0.7 + i * 0.7]], (t) => 0.22 * (1 - t) + 0.02, () => [0.85, 0.08, 0.03], (t) => 0.1 + t * 0.2);
    for (let i = 0; i < 4; i++) f.limb([[s - 1.2 - i * 0.45, d + k * 0.5, h - 0.3], [s - 1.25 - i * 0.45, d + k * 0.5, h - 0.62]], (t) => 0.09 * (1 - t) + 0.01, () => WHITE, () => 0.1, 0.2, 5);
  }
}

/** A hand reaching out of a house front with fried skewers. */
function hand(f: Kit, s: number, d: number, h: number, sleeve: number[]): void {
  const skin = [0.72, 0.29, 0.16], m = (): number => 0.14, at = (a: number, b: number, c: number): V => [s + a, d - b, h + c];
  f.limb(through([at(3, 6, 1.5), at(1.6, 2.6, 0.6), at(0.4, 0.4, 0.1)], 8), () => 1.05, (t) => t < 0.55 ? sleeve : skin, m, 0, 14); f.ball(at(0, 0, 0), [0.95, 1.25, 1.6], [0.6, 0.22, 0.12], 0, 0.14, false, 14);
  for (let i = 0; i < 4; i++) { const z = 1.35 - i * 0.92; f.limb(through([at(0.2, -0.5, z), at(-0.9, -1.7, z + 0.1), at(-2, -1.3, z), at(-1.9, -0.3, z - 0.1)], 12), (t) => 0.41 - t * 0.09, (t) => t > 0.86 ? [0.95, 0.62, 0.5] : skin, m, 0, 10); }
  f.limb(through([at(0, 0.6, 0.9), at(-1.2, 0.5, 1.5), at(-2, -0.4, 1.4)], 8), (t) => 0.48 - t * 0.1, () => skin, m, 0, 10);
  f.limb([at(-1.25, -0.8, -3), at(-1.25, -0.8, 8.4)], () => 0.13, () => CREAM, m);
  for (let i = 0; i < 3; i++) { f.ball(at(-1.25, -0.8, 3.1 + i * 2), [1.15, 1.05, 1.08], [0.6, 0.22, 0.03], 0, 0.14, false, 14); for (let j = 0; j < 16; j++) { const a = j * 2.4, z = 0.8 - j * 0.1, q = Math.sqrt(1 - z * z); f.ball(at(-1.25 + q * Math.cos(a) * 1.1, -0.8 + q * Math.sin(a), 3.1 + i * 2 + z), [0.17, 0.17, 0.17], [0.85, 0.42, 0.1], 0, 0.14, false, 5); } }
}

/** A lucky cat on the arcade gate, one paw going up and down. */
function cat(f: Kit, s: number, d: number, h: number): void {
  const fur = [0.95, 0.86, 0.72]; f.ball([s, d, h + 1.9], [1.7, 2.1, 2.2], fur, 0, 0, false, 18); f.ball([s - 0.2, d, h + 4.9], [1.6, 2, 1.7], fur, 0, 0, false, 18);
  for (const k of [-1, 1]) {
    f.limb([[s, d + k * 1.2, h + 6], [s, d + k * 1.6, h + 7.3]], (t) => 0.62 * (1 - t) + 0.05, () => fur); f.limb([[s - 0.3, d + k * 1.2, h + 6.1], [s - 0.3, d + k * 1.52, h + 7]], (t) => 0.4 * (1 - t) + 0.03, () => [1, 0.2, 0.12]);
    f.ball([s - 1.65, d + k * 0.72, h + 5.2], [0.2, 0.34, 0.44], INK, 0, 0, false, 10); f.ball([s - 1.82, d + k * 0.66, h + 5.36], [0.08, 0.1, 0.12], WHITE, 1, 0, false, 6); f.ball([s - 1.3, d + k * 1.3, h + 0.4], [0.9, 0.62, 0.45], fur, 0);
  }
  f.ball([s - 1.85, d, h + 4.75], [0.12, 0.18, 0.13], [1, 0.16, 0.1]); f.limb(Array.from({ length: 21 }, (_, i): V => { const a = (i / 20) * Math.PI * 2; return [s + Math.cos(a) * 1.5, d + Math.sin(a) * 1.8, h + 3.45]; }), () => 0.22, () => RED); f.ball([s - 1.65, d, h + 3.1], [0.4, 0.42, 0.42], GOLD, 0.35);
  f.limb(through([[s - 0.6, d + 1.7, h + 2.8], [s - 0.9, d + 2.5, h + 4.2], [s - 1, d + 2.4, h + 6.1]], 10), () => 0.55, () => fur, (t) => t * 0.55); f.ball([s - 1.1, d + 2.4, h + 6.5], [0.66, 0.7, 0.72], fur, 0, 0.55, false, 12);
  f.ball([s - 1.7, d - 1, h + 1.7], [0.28, 0.95, 1.3], GOLD, 0.3, 0, false, 14); f.ball([s - 1.4, d - 1.7, h + 2.4], [0.6, 0.6, 0.5], fur);
}

/** A koi made of paper and light, hung over the road. */
function koi(f: Kit, s: number, h: number, ink: number[]): void {
  const m = (t: number): number => 0.1 + t * 0.35, line = through([[s - 3.4, 0, h], [s - 1.4, 0.3, h + 0.15], [s + 1, -0.3, h], [s + 3.4, 0.25, h + 0.1]], 22);
  f.ball([s - 3.35, 0, h], [0.62, 0.84, 0.84], [0.95, 0.72, 0.45], 0.7, 0.1, false, 14); f.ball([s - 3.95, 0, h - 0.2], [0.16, 0.3, 0.22], [0.5, 0.06, 0.03], 0.3, 0.1);
  f.limb(line, (t) => 0.25 + 1.35 * Math.sin(Math.min(1, t * 1.05 + 0.1) * Math.PI) ** 0.75, (_, i, up) => up < -0.3 ? [0.9, 0.62, 0.36] : (i * 7) % 11 < 6 ? ink : [0.95, 0.72, 0.45], m, 0.7, 16);
  for (const k of [-1, 1]) {
    look(f, [s - 2.9, k * 0.98, h + 0.45], 0.3, [-0.6, k * 0.8, 0.1], 0.12); f.limb(through([[s - 3.3, k * 0.35, h - 0.2], [s - 4, k * 0.8, h - 0.7], [s - 3.8, k * 1.2, h - 1.2]], 7), (t) => 0.1 * (1 - t) + 0.025, () => ink, () => 0.2, 0.4, 5);
    f.ball([s - 0.9, k * 1.7, h - 0.5], [0.7, 0.75, 0.1], ink, 0.6, 0.3); f.ball([s + 4.2, 0.2, h + k * 0.8], [1.1, 0.1, 0.62], ink, 0.6, 0.45); f.limb([[s, k * 0.5, h + 1.3], [s, k * 2.2, h + 3.2]], () => 0.035, () => INK, () => 0, 0, 5);
  }
  f.ball([s + 0.4, 0, h + 1.55], [1.2, 0.09, 0.5], ink, 0.6, 0.2);
}

/** A round wishing doll as high as two floors. */
function daruma(f: Kit, s: number, h: number, ink: number[]): void {
  f.ball([s, 0, h], [3.3, 3, 3.5], ink, 0, 0.08, false, 24); f.ball([s - 1.5, 1.05, h + 0.7], [1.75, 1.75, 1.75], CREAM, 0, 0.08, false, 18);
  for (const [a, b] of [[-2.95, 0.75], [-1.75, 2.25]]) { look(f, [s + a, b, h + 1.15], 0.52, [-0.8, 0.6, 0], 0.08); f.limb(through([[s + a + 0.35, b - 0.55, h + 1.75], [s + a - 0.15, b + 0.1, h + 2.2], [s + a + 0.35, b + 0.6, h + 1.75]], 8), () => 0.17, () => INK, () => 0.08); }
  f.limb(through([[s - 3.2, 1, h - 0.1], [s - 2.9, 1.9, h - 0.35], [s - 2.2, 2.55, h - 0.1]], 8), () => 0.13, () => INK, () => 0.08);
  for (let i = 0; i < 4; i++) f.limb(through([[s - 2.9 + i * 0.35, 1.2 + i * 0.75 - 0.6, h - 1.4 - (i % 2) * 0.3], [s - 2.8 + i * 0.45, 1.3 + i * 0.7 - 0.5, h - 2.4]], 4), (t) => 0.16 - t * 0.06, () => GOLD, () => 0.08, 0.15);
}

/** A bowl of noodles, chopsticks lifting some out. */
function bowl(f: Kit, s: number, h: number, ink: number[]): void {
  const o = 0.8; f.limb(Array.from({ length: 12 }, (_, i): V => [s, o, h + i * 0.3]), (t) => 1.3 + 2 * Math.sin(t * Math.PI / 2) ** 0.8, (_, i) => i > 8 && i < 11 ? CREAM : ink, () => 0, 0, 26);
  f.ball([s, o, h + 3.05], [3.15, 3.15, 0.25], [0.55, 0.16, 0.02], 0.1, 0, false, 24);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, x = Math.cos(a) * (0.5 + i * 0.22), y = Math.sin(a) * (0.5 + i * 0.22); f.limb(through([[s + x - 0.8, o + y, h + 3.2], [s + x, o + y + 0.5, h + 3.45], [s + x + 0.8, o + y, h + 3.2]], 8), () => 0.13, () => [0.85, 0.5, 0.14], () => 0, 0, 6); }
  for (const [x, y] of [[-1.7, 1], [-1.4, -0.9]]) { f.ball([s + x, o + y, h + 3.4], [0.75, 0.6, 0.32], WHITE); f.ball([s + x, o + y, h + 3.62], [0.32, 0.3, 0.16], [1, 0.36, 0.02], 0.3); }
  for (let i = 0; i < 7; i++) f.limb(through([[s + 1 + (i % 3) * 0.16, o + 0.3 + i * 0.12, h + 3.1], [s + 0.9 + (i % 2) * 0.14, o + 0.35 + i * 0.1, h + 5], [s + 1, o + 0.4 + i * 0.08, h + 6.9]], 8), () => 0.09, () => [0.95, 0.6, 0.18], (t) => 0.1 + t * 0.4, 0, 5);
  for (const k of [-0.25, 0.25]) f.limb([[s - 0.6, o + 0.6 + k, h + 6.6], [s + 4.6, o + 0.9 + k * 3, h + 9.4]], (t) => 0.11 + t * 0.09, () => RED, () => 0.45);
}

/** colourings of the figures */
const INKS = {
  octopus: [RED, [0.4, 0.03, 0.2], [0.68, 0.12, 0.008]], prawn: [[1, 0.2, 0.03], [0.75, 0.03, 0.03], [0.06, 0.24, 0.5]], hand: [[0.08, 0.16, 0.5], [0.5, 0.02, 0.02], [0.03, 0.2, 0.12]], puffer: [[1, 0.24, 0.02], [1, 0.1, 0.03], [0.95, 0.4, 0.05]],
  koi: [[1, 0.13, 0.015], [0.9, 0.03, 0.02], [1, 0.32, 0.02]], daruma: [RED, [0.62, 0.3, 0.02], RED], bowl: [[0.5, 0.012, 0.01], [0.02, 0.08, 0.34], [0.03, 0.03, 0.035]],
}, SCALES = [[[0.003, 0.1, 0.05], [0.03, 0.34, 0.16]], [[0.01, 0.05, 0.26], [0.05, 0.26, 0.6]], [[0.28, 0.008, 0.006], [0.7, 0.07, 0.02]]];

/** what the shapes are made of; the first five are only used here and live in osaka.ts */
export type OsakaStuff = 'osaka-neon' | 'osaka-painted' | 'osaka-air' | 'osaka-wheel' | 'osaka-water';

/** Everything along the canal that only this place has. c concrete, m metal, l lamps: shared with the rest of the part. */
export function osakaShape(part: Part, houses: OsakaHouse[], c: Shape, m: Shape, l: Shape, keep: (shape: Shape, stuff: OsakaStuff, order: number) => void): void {
  const o = part.plan.osaka!, lay = new Lay(o), n = new Kit(part), f = new Kit(part), a = new Shape(part), r = new Rng(part.plan.seed + 27), pick = <T>(x: readonly T[]): T => x[Math.min(x.length - 1, Math.floor(r.next() * x.length))];
  const tubes = [[1, 0.08, 0.03], [1, 0.42, 0.06], [1, 0.74, 0.3], [1, 0.1, 0.28], [0.15, 0.75, 1]], dark = [0.05, 0.045, 0.045, 0.3], lacquer = [0.5, 0.03, 0.018, 0.6];
  let turnOf = 0; const nextBoard = (): Sign => BOARDS[(turnOf = (turnOf + 1 + Math.floor(r.next() * 3)) % 8)];
  /** signs stay out of the way of the big figures */
  const ROOM = { octopus: 10, prawn: 9, hand: 7, puffer: 0, koi: 0, daruma: 7, bowl: 7, wheel: 11 }, shown = (s: number, k: number): boolean => o.figures.some((q) => q.side === k && Math.abs(q.s - 3 - s) < ROOM[q.kind]);
  const lantern = (s: number, d: number, h: number, size = 0.4, ink = LANTERN, sides = 7): void => { f.ball([s, d, h], [size, size, size * 1.22], ink, 1, 0.05, true, sides); }, some = (): number[] => r.next() < o.red ? LANTERN : AMBER;
  /** a lit board in a dark case with a neon tube around it */
  const board = (at: V, right: [number, number], w: number, sign: Sign, bright: number, tube = pick(tubes)): void => {
    const h = w * sign.h / sign.w, out: [number, number] = [-right[1], right[0]], off = 0.09; n.picture(at, right, w, h, sign, [bright, r.next() < 0.25 ? 1 : 0, r.next()]);
    const e = (x: number, y: number): V => [at[0] + right[0] * x + out[0] * off, at[1] + right[1] * x + out[1] * off, at[2] + y], x = w / 2 + 0.1;
    for (const [p, q] of [[e(-x, -0.1), e(x, -0.1)], [e(x, -0.1), e(x, h + 0.1)], [e(x, h + 0.1), e(-x, h + 0.1)], [e(-x, h + 0.1), e(-x, -0.1)]]) l.pipe(p, q, 0.055, undefined, 5, [...tube, 3.2]);
  };
  const blade = (s: number, d: number, h: number, w: number, sign: Sign, bright: number): void => {
    const tall = w * sign.h / sign.w, data = [bright, r.next() < 0.2 ? 1 : 0, r.next()]; n.picture([s - 0.17, d, h], [0, 1], w, tall, sign, data); n.picture([s + 0.17, d, h], [0, -1], w, tall, sign, data); m.box(s, d, h - 0.06, 0.32, w + 0.12, tall + 0.12, dark);
  };

  // ---- ground: paving on both sides, open where the water is
  const strip = (k: number, from: number, to: number, x: (s: number) => [number, number]): void => c.sweep(from, to, 2, (s) => { const [p, q] = x(s), e: [number, number][] = [[k * p, 0.14], [k * q, 0.14]]; return k > 0 ? e : e.reverse(); });
  let dry = o.from; for (const run of [...o.canals, null]) { for (const k of [-1, 1]) strip(k, dry, run ? run.from : o.to, () => [PAVE, 62]); if (run) dry = run.to; }

  // ---- every stretch of water: quays, railings, bridges, dragon, boats
  let dragons = 0; const w = new Shape(part);
  for (const { from: c0, to: c1, cross } of o.canals) {
  const canal = (s: number): number => lay.canal(s);
  const bank = (s: number, side: number): number => canal(s) + side * HALF;
  for (const k of [-1, 1]) {
    strip(k, c0, c1, (s) => { const i = k * canal(s) - HALF; return [PAVE, Math.max(PAVE, Math.min(62, i))]; }); strip(k, c0, c1, (s) => { const e = k * canal(s) + HALF; return [Math.max(PAVE, e), 62]; });
  }
  for (const side of [-1, 1]) {
    const lid = (s: number): number => Math.abs(bank(s, side)) < PAVE + 0.5 ? -0.9 : 0;
    c.sweep(c0, c1, 1, (s) => { const b = bank(s, side), o: [number, number][] = [[b, 0.15 + lid(s)], [b, -DEEP - 0.3]]; return side < 0 ? o : o.reverse(); });
    c.sweep(c0, c1, 1, (s) => { const b = bank(s, side), y = lid(s); return [[b - 0.2, 0.15 + y], [b - 0.2, 0.3 + y], [b + 0.2, 0.3 + y], [b + 0.2, 0.15 + y]]; });
    // red railing and a line of light under the edge; both stop where the road crosses
    const open = (s: number): boolean => Math.abs(bank(s, side)) > PAVE + 0.4;
    for (let s = c0; s < c1 - 7.9; s += 4) {
      // posts on the far bank stand twice as far apart
      const step = Math.abs(bank(s, side)) > 20 && Math.abs(bank(s + 8, side)) > 20 ? 8 : 4;
      const p = bank(s, side), q = bank(s + step, side); if (!open(s) || !open(s + step)) continue;
      m.box(s, p, 0.3, 0.12, 0.12, 0.95, lacquer); f.ball([s, p, 1.34], [0.12, 0.12, 0.14], GOLD, 0.2, 0, false, 6); for (const h of [0.72, 1.18]) m.pipe([s, p, h], [s + step, q, h], 0.045, undefined, 5, lacquer);
      l.pipe([s, p - side * 0.06, -0.25], [s + step, q - side * 0.06, -0.25], 0.05, undefined, 4, [1, 0.36, 0.06, 3]); if (step > 4) s += 4;
    }
  }
  for (const s of [c0, c1]) c.box(s, canal(s), -DEEP - 0.3, 0.6, HALF * 2, DEEP + 0.5);
  // the road as a bridge over the water: edge beams, two high red arches with hangers and bulbs, a dragon on one of them
  for (const [x0, x1] of cross) {
  for (const k of [-1, 1]) { c.sweep(x0 - 8, x1 + 8, 2, () => k > 0 ? [[PAVE, 0.14], [PAVE + 0.35, 0.14], [PAVE + 0.35, -1.1], [0, -1.2]] : [[0, -1.2], [-PAVE - 0.35, -1.1], [-PAVE - 0.35, 0.14], [-PAVE, 0.14]]); }
  const arch = (k: number) => (u: number): V => [x0 - 2 + u * (x1 - x0 + 4), k * (PAVE + 0.1), 0.2 + 10.5 * Math.sin(Math.PI * u)];
  for (const k of [-1, 1]) {
    const line = arch(k), steps = 30; for (let i = 0; i < steps; i++) { const p = line(i / steps), q = line((i + 1) / steps); m.pipe(p, q, 0.42, undefined, 9, lacquer); l.pipe([p[0], p[1] - k * 0.4, p[2]], [q[0], q[1] - k * 0.4, q[2]], 0.06, undefined, 5, [1, 0.5, 0.12, 4]); if (i % 3 === 0 && i > 3 && i < steps - 3) { m.pipe([p[0], p[1], 0.1], p, 0.06, undefined, 6, lacquer); lantern(p[0], p[1] - k * 0.1, p[2] - 1.1, 0.42); } }
  }
    const one = o.dragons[dragons++]; f.stand(0, one.side); dragon(f, arch(-1), x0, SCALES[one.ink]); f.stand(0, -1);
  }
  const cols = 6, rows = Math.round((c1 - c0) / 3); let last: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const s = c0 + (c1 - c0) * j / rows, row: number[] = [], y = 0.05 - part.height(s); for (let i = 0; i <= cols; i++) { const x = (i / cols * 2 - 1) * HALF, d = canal(s) + x; row.push(w.corner(s, d, y - part.bank(s) * d, [0, 1, 0], x, 0, [lay.front(s, 1) - d, lay.front(s, -1) + d])); }
    if (last.length) for (let i = 0; i < cols; i++) w.face(last[i], last[i + 1], row[i + 1], row[i]); last = row;
  }
  for (let s = c0 + r.range(12, 40); s < c1 - 8; s += r.range(45, 100)) { const d = canal(s) + r.range(-3, 3); if (lay.crossing(s, 14)) continue; const y = -DEEP; c.box(s, d, y, 9, 2.6, 0.7); m.box(s, d, y + 0.7, 7.4, 2.3, 0.12, lacquer); m.box(s, d, y + 2.4, 7.8, 2.8, 0.14, dark); n.picture([s, d - 1.15 * Math.sign(d), y + 0.85], [d < 0 ? 1 : -1, 0], 7, 1.5, SHOPS[3], [1]); for (let x = -3; x <= 3; x += 1.5) for (const k of [-1, 1]) lantern(s + x, d + k * 1.45, y + 2.05, 0.24, AMBER, 6); for (const k of [-1, 1]) for (const x of [-3.6, 3.6]) m.box(s + x, d + k * 1.2, y + 0.7, 0.1, 0.1, 1.7, lacquer); }
  }

  // ---- house fronts
  const before: Record<number, number> = { [-1]: 0, 1: 0 };
  for (const b of houses) {
    const k = Math.sign(b.d), face = Math.abs(b.d) - b.w / 2, high = b.h - part.height(b.s);
    // a house that stands closer to the road than the one before it shows its end wall to the drivers
    if (b.first) {
      const bare = Math.min(b.w, (before[k] || face) - face), s = b.s - b.l / 2 - 0.2; before[k] = face;
      if (bare > 3) {
        const mid = k * (face + bare / 2), n1 = Math.max(1, Math.round(bare / 7.2)); for (let i = 0; i < n1; i++) n.picture([s, k * face + k * (i + 0.5) * bare / n1, 0.14], [0, 1], bare / n1 - 0.1, 3.9, pick(SHOPS), [1]);
        for (let y = 5; y < high - bare / 2; y += bare / 2 + 0.7) board([s, mid, y], [0, 1], bare - 0.7, nextBoard(), r.range(1, 1.4));
        for (let x = 1; x < bare; x += 2.4) lantern(s - 0.9, k * (face + x), 4.4, 0.42, some());
      }
    }
    if (!b.first || lay.covered(b.s, 1)) continue;
    const right: [number, number] = [k < 0 ? 1 : -1, 0], from = b.s - b.l / 2, tiles = Math.max(1, Math.round(b.l / 7.2)), long = b.l / tiles, near = face < 14, x = k * (face - 0.1);
    for (let i = 0; i < tiles; i++) n.picture([from + (i + 0.5) * long, x, 0.14], right, long - 0.1, 3.9, pick(SHOPS), [1.0]);
    { const p = k * (face - 0.1), q = k * (face - 3.6), hh = 0.165, o = [a.corner(from, p, hh, [0, 0, 1], 0, 0, [0.5, 0.24, 0.085, 0]), a.corner(from + b.l, p, hh, [0, 0, 1], 1, 0, [0.5, 0.24, 0.085, 0]), a.corner(from + b.l, q, hh, [0, 0, 1], 1, 1, [0.5, 0.24, 0.085, 0]), a.corner(from, q, hh, [0, 0, 1], 0, 1, [0.5, 0.24, 0.085, 0])]; a.face(o[0], o[1], o[2], o[3]); }
    m.box(b.s, k * (face - 0.6), 4.08, b.l - 0.2, 1.2, 0.16, pick([[0.42, 0.03, 0.02, 0.4], [0.4, 0.2, 0.03, 0.4], [0.08, 0.05, 0.04, 0.4]])); l.box(b.s, k * (face - 1.22), 4.1, b.l - 0.3, 0.05, 0.1, [...pick(tubes), 3]);
    for (let s = from + 1.3; s < from + b.l - 0.8; s += near ? 2.6 : 3.9) lantern(s, k * (face - 1), 3.5, 0.42, some(), near ? 7 : 6);
    // boards one above the other
    let y = 4.9; const top = Math.min(high - 0.6, near ? 21 : 27);
    while (y < top - 2) { const wide = Math.min(b.l - 1.2, (top - y) * 2, r.range(8, 13)); if (wide < 4) break; board([b.s, x - k * 0.12, y], right, wide, nextBoard(), r.range(0.95, 1.5)); y += wide / 2 + r.range(0.5, 1.4); if (r.next() < 0.16) y += 3; }
    // signs that stick out and face the cars
    for (let i = 0, s = from + 0.8; s < from + b.l; s += 4.6, i++) { const wide = near ? 1.5 : 2; for (let h = 5 + (i % 2) * 1.1; h + wide * 4 < Math.min(high + 2, 25); h += wide * 4 + 0.5) if (r.next() < 0.85 && !(shown(s, k) && h > 5.5)) blade(s, k * (face - 0.35 - wide / 2), h, wide, pick(TALL), r.range(1, 1.7)); }
    if (high < 27 && r.next() < 0.6) { const wide = Math.min(11, b.w); for (const o of [-0.35, 0.35]) m.pipe([from + 1.2, k * (face + 3 + o * wide), high], [from + 1.2, k * (face + 3 + o * wide), high + 3], 0.1, undefined, 6, dark); board([from + 1, k * (face + 3), high + 1], [0, 1], wide, nextBoard(), 1.35); }
    if (r.next() < 0.5) { const q = pick(SMALL); for (const o of [0, 1]) n.picture([from + b.l - 1.2 + o * 0.3, k * (face - 1.5), 4.6], [0, o ? -1 : 1], 1.7, 1.7, q, [1.3, 0]); }
  }

  // ---- strings of lanterns over the road, between the street lamps
  for (let s = Math.ceil((o.from + 8) / 17) * 17 + 8.5; s < o.to - 6; s += 17) {
    if (lay.covered(s, 5) || lay.crossing(s, 6) || o.bridges.some((x) => Math.abs(x - s) < 4) || o.figures.some((q) => !q.side && Math.abs(q.s - s) < 6)) continue;
    const y = (d: number): number => 6.7 + (d / 10) ** 2 * 1.5; for (let d = -10; d < 9.9; d += 2.5) { m.pipe([s, d, y(d) + 0.5], [s, d + 2.5, y(d + 2.5) + 0.5], 0.025, undefined, 5, dark); lantern(s, d + 1.25, y(d + 1.25) - 0.05, 0.42, some()); }
    for (const k of [-1, 1]) if (lay.front(s, k) > NEAR + 1) m.pipe([s, k * 10, 0.1], [s, k * 10, 8.9], 0.11, 0.08, 8, lacquer);
  }

  // ---- red arched footbridges over road and water
  for (const s of o.bridges) {
    const k = lay.canal(s) > 0 ? 1 : -1, d0 = -NEAR, d1 = lay.clear(s - 2, s + 2, k), up = (d: number): number => { const u = (d - d0) / (d1 - d0) * 2 - 1; return 5.4 + 2.6 * (1 - u * u); }, at = (d: number): number => k * d;
    for (let d = d0; d < d1 - 0.1; d += (d1 - d0) / 20) {
      const e = d + (d1 - d0) / 20, mid = (d + e) / 2, y = up(mid); m.box(s, at(mid), y - 0.45, 3.4, e - d + 0.08, 0.42, lacquer);
      for (const o of [-1.7, 1.7]) { for (const h of [0.55, 1.05]) m.pipe([s + o, at(d), up(d) + h], [s + o, at(e), up(e) + h], 0.055, undefined, 6, lacquer); m.box(s + o, at(d), up(d) - 0.1, 0.12, 0.12, 1.25, lacquer); l.pipe([s + o * 1.04, at(d), up(d) - 0.3], [s + o * 1.04, at(e), up(e) - 0.3], 0.06, undefined, 5, [1, 0.4, 0.07, 3.6]); }
    }
    for (let d = d0 + 1.5; d < d1 - 1; d += 2.4) lantern(s - 1.9, at(d), up(d) - 0.95, 0.36, some());
    for (const d of [d0 + 0.6, k * lay.canal(s) - HALF - 0.6, d1 - 0.6]) m.box(s, at(d), 0, 0.7, 0.5, up(d) - 0.4, lacquer);
  }

  // ---- the figures, each in front of the house behind it
  const t = new Kit(part);
  for (const { kind, s, side, ink } of o.figures) {
    const room = lay.clear(s - 7, s + 7, side || 1), face = side * room, tone = kind === 'wheel' ? RED : INKS[kind][ink];
    f.stand(face - side * 2.7, side);
    if (kind === 'octopus') octopus(f, s, 0, 13.2, tone);
    else if (kind === 'prawn') { f.stand(face - side * 1.6, side); prawn(f, s, 0, 14, tone); }
    else if (kind === 'hand') { f.stand(face - side * 1.8, side); hand(f, s, 0, 9.5, tone); }
    else if (kind === 'daruma') daruma(f, s, 11.6, tone);
    else if (kind === 'bowl') bowl(f, s, 8.6, tone);
    else if (kind === 'wheel') wheel(s, side, room);
    else { f.stand(0, -1); if (kind === 'koi') koi(f, s, 8.9, tone); else { puffer(f, s, 0, 9.2, 2.1, tone); if (lay.run(s)) { const d = lay.canal(s); puffer(f, s - 6, d * 0.9, 8, 1.3, tone); puffer(f, s + 11, d * 1.1, 7.2, 1.1, tone); } } }
  }
  f.stand(0, -1);

  // ---- food stalls with steam
  for (let s = o.from + r.range(14, 26), i = r.next() < 0.5 ? 1 : 0; s < o.to - 10; s += r.range(19, 27), i++) {
    const k = i % 2 ? 1 : -1, d = k * 9.1; if (lay.crossing(s, 12) || lay.covered(s, 10) || o.bridges.some((x) => Math.abs(x - s) < 5)) continue;
    m.box(s, d, 0.14, 3.3, 1.2, 0.95, [0.32, 0.12, 0.04, 0.3]); for (const x of [-1.6, 1.6]) for (const y of [-0.6, 0.6]) m.box(s + x, d + y, 0.14, 0.08, 0.08, 2.5, dark);
    for (const x of [-1.1, 0, 1.1]) m.box(s + x, d - k * 0.1, 2.6, 1.1, 2, 0.12, x ? [0.7, 0.03, 0.02, 0.2] : [0.75, 0.7, 0.6, 0.2]);
    n.picture([s, d + k * 0.62, 0.9], [k < 0 ? 1 : -1, 0], 3.2, 1.65, SHOPS[i % 2], [1.5]); n.picture([s - 1.68, d, 2], [0, 1], 1.25, 0.62, BOARDS[i % 2], [1.4]); l.box(s, d, 2.5, 2.8, 0.1, 0.06, [1, 0.72, 0.38, 7]);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) lantern(s + x, d - k * 1.15, 2.3, 0.2, LANTERN, 6);
    for (const [x, wide, tall] of [[-0.9, 2.2, 3.4], [0.6, 2.6, 4]]) { const q = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => a.corner(s + x, d + u * wide / 2, 1.2 + v * tall, [-1, 0, 0], (u + 1) / 2, v, [0.75, 0.58, 0.42, 1])); a.face(q[0], q[1], q[2], q[3]); }
  }

  // ---- the covered arcades
  for (const [g0, g1] of o.arcades) {
  const shift = Math.floor(r.next() * 8);
  n.sweep(g0, g1, 3.4, () => Array.from({ length: 13 }, (_, i): [number, number] => { const t = (i / 12) * Math.PI; return [Math.cos(t) * 9.9, 7 + Math.sin(t) * 3.6]; }), [1, 2, 0]);
  for (let s = g0; s <= g1 + 0.1; s += 6.5) for (let i = 0; i < 12; i++) { const p = (i / 12) * Math.PI, q = ((i + 1) / 12) * Math.PI; m.pipe([s, Math.cos(p) * 9.75, 7 + Math.sin(p) * 3.45], [s, Math.cos(q) * 9.75, 7 + Math.sin(q) * 3.45], 0.13, undefined, 6, [0.5, 0.36, 0.1, 0.7]); }
  for (const k of [-1, 1]) {
    for (let s = g0, i = 0; s < g1 - 0.1; s += 6.5, i++) {
      const mid = s + 3.25; n.picture([mid, k * 9.8, 0.14], [k < 0 ? 1 : -1, 0], 6.4, 3.4, SHOPS[(i * 3 + shift + (k > 0 ? 1 : 0)) % 8], [1.0]); board([mid, k * 9.75, 3.9], [k < 0 ? 1 : -1, 0], 5.6, BOARDS[(i * 5 + shift + (k > 0 ? 3 : 0)) % 8], 1.15);
      m.box(s, k * 9.7, 0.14, 0.35, 0.35, 6.9, lacquer); lantern(s, k * 9.05, 3.3, 0.45); lantern(mid, k * 9.05, 3.3, 0.45); if (i % 2) blade(s, k * 8.7, 3.9, 0.75, TALL[(i * 7 + (k > 0 ? 4 : 0)) % 32], 1.4);
      { const hh = 0.165, ink = [0.34, 0.17, 0.06, 0], o = [a.corner(s, k * 9.7, hh, [0, 0, 1], 0, 0, ink), a.corner(s + 6.5, k * 9.7, hh, [0, 0, 1], 1, 0, ink), a.corner(s + 6.5, k * 6.4, hh, [0, 0, 1], 1, 1, ink), a.corner(s, k * 6.4, hh, [0, 0, 1], 0, 1, ink)]; a.face(o[0], o[1], o[2], o[3]); }
    }
    // lines of light that run the whole way, so nothing blinks past
    for (const [d, h, power] of [[9.3, 7.4, 6], [4.4, 10.1, 5]]) l.sweep(g0, g1, 3.4, () => [[k * d - 0.09, h], [k * d + 0.09, h]], [1, 0.66, 0.32, power]);
  }
  for (let s = g0 + 13; s < g1 - 5; s += 19.5) for (const d of [-3.4, 0, 3.4]) blade(s, d, 6.3, 0.85, TALL[(Math.round(s) * 3 + Math.round(d + 4)) % 32], 1.3);
  for (const [s, way] of [[g0 - 0.5, 1], [g1 + 0.5, -1]] as [number, 1 | -1][]) {
    n.picture([s - way * 0.35, 0, 10.1], [0, way], 21.6, 2.7, GATE, [1.5]); m.box(s, 0, 10, 0.6, 21.8, 2.9, lacquer); m.box(s, 0, 12.9, 1.8, 23, 0.3, lacquer); m.box(s, 0, 9.5, 0.9, 22, 0.4, lacquer);
    for (const k of [-1, 1]) { m.pipe([s, k * 9.4, 0.1], [s, k * 9.4, 10], 0.45, undefined, 12, lacquer); for (const h of [4.4, 6.4, 8.4]) lantern(s - way * 0.5, k * 8.3, h, 0.75); }
    for (let d = -7; d <= 7; d += 2) lantern(s - way * 0.6, d, 8.95, 0.42, d % 4 ? AMBER : LANTERN); for (const h of [9.95, 12.85]) l.box(s - way * 0.42, 0, h, 0.08, 21.6, 0.09, [1, 0.5, 0.1, 5]);
  }
  cat(f, g0 + 0.6, 0, 13.2);
  }

  /** a big wheel of light on the far quay, turned toward the drivers */
  function wheel(s: number, side: number, room: number): void {
    const hub: V = [s, side * (room - 6.4), 15.5], R = 9.2, u: [number, number] = [0.78, -side * 0.626], on = (x: number, y: number, z = 0): V => [hub[0] + u[0] * x + side * u[1] * z, hub[1] + u[1] * x - side * u[0] * z, hub[2] + y];
    for (const z of [-0.6, 0.6]) for (const [q, ink] of [[R, [1, 0.5, 0.08, 4.5]], [R * 0.93, [1, 0.1, 0.03, 4]], [R * 0.45, [1, 0.74, 0.3, 3.5]]] as [number, number[]][]) for (let i = 0; i < 48; i++) { const p = (i / 48) * Math.PI * 2, e = ((i + 1) / 48) * Math.PI * 2; t.spoke(on(Math.cos(p) * q, Math.sin(p) * q, z), on(Math.cos(e) * q, Math.sin(e) * q, z), 0.09, u, hub, ink); }
    for (let i = 0; i < 12; i++) {
      const p = (i / 12) * Math.PI * 2, x = Math.cos(p) * R, y = Math.sin(p) * R; for (const z of [-0.6, 0.6]) t.spoke(on(0, 0, z), on(x, y, z), 0.07, u, hub, [...(i % 2 ? [1, 0.12, 0.04] : [1, 0.62, 0.16]), 3.4]);
      t.spoke(on(x, y - 1.75), on(x, y - 0.35), 0.8, u, hub, [...tubes[i % 3], 1.3], [x, y], 10); t.spoke(on(x, y - 0.35), on(x, y - 0.1), 0.95, u, hub, [1, 0.8, 0.5, 2.5], [x, y], 10);
    }
    for (const x of [-5, 5]) m.pipe(on(x, -hub[2] - DEEP, 1.6), on(0, 0, 1), 0.28, 0.2, 9, lacquer);
  }

  keep(n, 'osaka-neon', 0); keep(f, 'osaka-painted', 0); if (t.count) keep(t, 'osaka-wheel', 0); keep(a, 'osaka-air', 2); if (w.count) keep(w, 'osaka-water', -2);
}

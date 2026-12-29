import type { Corner, Part, StreetPlan } from '../sim/endless.ts';
import type { Road, RoadPoint } from '../sim/road.ts';
import { Rng } from '../sim/rng.ts';
import { Boxes, type Lot } from './cityShape.ts';
import { Shape } from './shape.ts';

// A street at ground level: the base every city place of the endless road stands on. The road comes down a ramp, runs between
// kerbs, pavements and houses, and climbs back up. What makes a street Shibuya or Osaka lives in the files of those places.

/** height of the pavement above the road */
export const KERB = 0.15;
const WALLS = 0.98, UNDER = 8; // height of the highway walls; how far the paving runs on below the houses
const STEEL = [0.3, 0.31, 0.31, 0.5], DARK = [0.05, 0.052, 0.056, 0.45], IVORY = [0.46, 0.45, 0.41, 0.5], YELLOW = [0.6, 0.4, 0.03, 0.4];

/** names of the materials; what they look like is in street.ts */
export type StreetStuff = 'street-floor' | 'street-shop' | 'street-wall';
/** takes a finished shape: which material, and when it is drawn (low first) */
export type Keep<T extends string> = (shape: Shape | Boxes, stuff: T, order: number) => void;
/** what a box or a house needs to know of a road */
export type Way = Pick<Road, 'at' | 'height' | 'bank' | 'edge'>;
const GAP = 34, REACH = 4.9, HIGH = 9.2; // the street lamps, as in night.ts

/** One house in the front row, in road metres. d is its front wall, side says which side of the road. */
export interface House { side: number; from: number; to: number; d: number; deep: number; high: number; kind: number; seed: number }

export const front = (part: Part, s: number): number => part.edge(s) + part.plan.street!.walk;

/** Branches count their metres from here, 100 lamp gaps below the part, so their lamps stand as if the road ran straight on (`aside` in night.ts). */
export const AWAY = -3400;
const HALF = 6.2, LONG = 104; // of the closed street: half its width, metres to its last house

/** metres from a corner to the house that closes the street straight ahead */
export const ENDS = LONG + 0.5;

/** The street straight ahead where the road turns off at a corner. It is closed, but it is there. */
export class Ahead {
  readonly corner: Corner; readonly plan: Part['plan'];
  /** first metre on the outside of the bend with a kerb again, and with a house again */
  readonly mouth: number; readonly tip: number;
  private o: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }; private part: Part; private y: number; private curves = new Map<number, [number, number][]>();
  constructor(part: Part, corner: Corner) {
    this.corner = corner; this.part = part; this.plan = part.plan; part.at(corner.from, this.o); this.y = part.height(corner.from);
    let s = corner.from; while (this.seen(s, HALF)[1] < HALF + 0.3) s += 0.5; this.mouth = s;
    while (this.room(s) < 4.5) s += 0.5; this.tip = s;
  }
  /** metre of this street that lies x metres past the corner */
  along(x: number): number { return this.corner.from + AWAY + x; }
  at(s: number, out: RoadPoint): RoadPoint { const x = s - this.along(0), { o } = this; out.psi = o.psi; out.k = 0; out.x = o.x + Math.sin(o.psi) * x; out.z = o.z - Math.cos(o.psi) * x; return out; }
  height(): number { return this.y; }
  bank(): number { return 0; }
  edge(): number { return HALF; }
  /** a place on the outside of the bend, `off` metres from its middle, seen from this street: metres ahead, metres toward the side the road turns to */
  seen(s: number, off: number): [number, number] {
    const k = this.corner.side, p = this.part.at(s, { x: 0, z: 0, psi: 0, k: 0 }), dx = p.x - Math.cos(p.psi) * k * off - this.o.x, dz = p.z - Math.sin(p.psi) * k * off - this.o.z, sn = Math.sin(this.o.psi), cs = Math.cos(this.o.psi);
    return [dx * sn - dz * cs, (dx * cs + dz * sn) * k];
  }
  /** cosine of how far the road has turned at s */
  private lean(s: number): number { return Math.max(0.02, Math.cos(this.part.at(s, { x: 0, z: 0, psi: 0, k: 0 }).psi - this.o.psi)); }
  /** how deep a house on the outside of the bend may be before it stands in this street */
  room(s: number): number { const off = HALF + this.plan.street!.walk; return (this.seen(s, off)[1] - off) / this.lean(s); }
  /** the same for the pavement, from the kerb */
  paving(s: number): number { return (this.seen(s, HALF)[1] - HALF) / this.lean(s); }
  /** how far to the side the line `off` metres outside the bend lies, x metres ahead; far away once the road has left */
  line(off: number, x: number): number {
    let c = this.curves.get(off); if (!c) { c = []; for (let s = this.corner.from - 1; s < this.corner.to + 60; s++) { const p = this.seen(s, off); if (c.length && p[0] <= c[c.length - 1][0] + 0.01) break; c.push(p); } this.curves.set(off, c); }
    if (x >= c[c.length - 1][0]) return 1e3; let i = 1; while (i < c.length - 1 && c[i][0] < x) i++; const [a, b] = [c[i - 1], c[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, (x - a[0]) / (b[0] - a[0]));
  }
}
const branches = new WeakMap<Part, Ahead[]>();
export function aheads(part: Part): Ahead[] { let l = branches.get(part); if (!l) branches.set(part, l = (part.plan.street!.corners ?? []).map((c) => new Ahead(part, c))); return l; }

/** Stretches of pavement on one side: the street without the openings of its side streets and of the closed streets at its corners. */
export function walks(part: Part, side: number): [number, number][] {
  const [a, b] = part.street!, gaps: [number, number][] = [], out: [number, number][] = [];
  for (const c of part.plan.street!.crossings) if (c.side) gaps.push([c.at - c.side, c.at + c.side]);
  for (const x of aheads(part)) if (x.corner.side === -side) gaps.push([x.corner.from, x.mouth]);
  let from = a; for (const [p, q] of gaps.sort((p, q) => p[0] - q[0])) { out.push([from, p]); from = q; }
  out.push([from, b]); return out;
}

/** Houses wall to wall along both sides, with a narrow gap now and then. A place may change the list before it is built. */
function houses(part: Part, high: [number, number]): House[] {
  const rng = new Rng(part.plan.seed), list: House[] = [], pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  for (const side of [-1, 1]) for (const [a0, b] of walks(part, side)) {
    const bent = aheads(part).find((x) => x.corner.side === -side && Math.abs(x.mouth - a0) < 0.01); let s = bent ? bent.tip : a0;
    while (s < b - 5) {
      let l = rng.range(9, 19), k = 0; for (let q = s; q < s + 14; q += 2) k = Math.max(k, Math.abs(part.at(q, pt).k));
      l = Math.min(l, Math.sqrt(0.96 / Math.max(k, 1e-3))); // a straight wall in a bend must stay close to its curve
      if (b - s - l < 6) l = b - s > 19 ? (b - s) / 2 : b - s;
      let d = 0; for (let q = s; q <= s + l + 0.1; q += l / 6) d = Math.max(d, front(part, q));
      const deep = bent ? Math.min(14, bent.room(s) - 0.3, bent.room(s + l) - 0.3) : 14, h = rng.range(high[0], high[1]);
      list.push({ side, from: s, to: s + l, d, deep, high: h, kind: rng.next() < 0.6 ? 1 : 2, seed: rng.next() });
      s += l + (rng.next() < 0.16 ? 2.6 : 0.12);
    }
  }
  return list;
}
/** Houses along a closed street. The side the road turns to starts behind the houses of the bend. */
function closed(x: Ahead, high: [number, number]): House[] {
  const rng = new Rng(Math.round(x.corner.from * 7) + x.plan.seed), d = HALF + x.plan.street!.walk, list: House[] = [];
  for (const side of [-x.corner.side, x.corner.side]) {
    let u = 0.12; if (side === x.corner.side) while (x.line(HALF + x.plan.street!.walk + 14, u) - d < 4.5) u += 0.5;
    while (u < LONG - 5) {
      let l = rng.range(8, 15); if (LONG - u - l < 6) l = LONG - u; const deep = side === x.corner.side ? Math.min(14, x.line(d + 14, u) - d - 0.3) : 14;
      list.push({ side, from: x.along(u), to: x.along(u + l), d, deep, high: rng.range(high[0], high[1]), kind: rng.next() < 0.6 ? 1 : 2, seed: rng.next() }); u += l + 0.12;
    }
  }
  return list;
}

/** A plain house away from the front rows. d0 < d1. windows: shop windows, from left to right as seen from outside, with the way they look. */
export interface Back { way: Way; s0: number; s1: number; d0: number; d1: number; high: number; kind: number; seed: number; windows: { a: [number, number]; b: [number, number]; looks: [number, number, number]; wide: number }[] }
/** Everything that is built along a street: front rows on the road and on its closed branches, houses of the side streets. */
export interface Town { rows: { way: Part | Ahead; houses: House[] }[]; backs: Back[] }
export function town(part: Part, high: [number, number] = [16, 38]): Town {
  const rows: Town['rows'] = [{ way: part, houses: houses(part, high) }], backs: Back[] = [], plan: StreetPlan = part.plan.street!;
  for (const c of plan.crossings) if (c.side) for (const k of [-1, 1]) {
    // along the side street, and one that closes its far end
    const near = part.edge(c.at) + plan.walk + 14.3, r = new Rng(Math.round(c.at) + k + part.plan.seed), end = part.edge(c.at) + 62;
    for (const q of [-1, 1]) for (let d = near; d < end - 4;) {
      const l = Math.min(r.range(9, 15), end - d), s0 = c.at + q * c.side, s1 = s0 + q * 13, lo = k > 0 ? d : -d - l, way = -q, s = s0 + way * 0.05;
      backs.push({ way: part, s0: Math.min(s0, s1), s1: Math.max(s0, s1), d0: lo, d1: lo + l - 0.15, high: r.range(12, 30), kind: r.next() < 0.6 ? 1 : 2, seed: r.next(), windows: [{ a: [s, way > 0 ? lo + l - 0.3 : lo + 0.1], b: [s, way > 0 ? lo + 0.1 : lo + l - 0.3], looks: [way, 0, 0], wide: l - 0.4 }] }); d += l;
    }
    const wide = c.side + 13, w = c.side / 2, d = k * (end + 0.95);
    backs.push({ way: part, s0: c.at - wide, s1: c.at + wide, d0: k > 0 ? end + 1 : -end - 17, d1: k > 0 ? end + 17 : -end - 1, high: 34, kind: 1, seed: r.next(), windows: [0, 1, 2, 3].map((i) => { const s = c.at - c.side + i * w; return { a: [k > 0 ? s + w : s, d], b: [k > 0 ? s : s + w, d], looks: [0, -k, 0], wide: w }; }) });
  }
  for (const x of aheads(part)) {
    rows.push({ way: x, houses: closed(x, high) }); const r = new Rng(Math.round(x.corner.from)), wide = HALF + plan.walk, w = wide / 2;
    backs.push({ way: x, s0: x.along(LONG + 0.5), s1: x.along(LONG + 16), d0: -wide - 12, d1: wide + 12, high: 38, kind: 1, seed: r.next(), windows: [0, 1, 2, 3].map((i) => ({ a: [x.along(LONG + 0.45), -wide + i * w] as [number, number], b: [x.along(LONG + 0.45), -wide + (i + 1) * w] as [number, number], looks: [-1, 0, 0] as [number, number, number], wide: w })) });
  }
  return { rows, backs };
}
/** The ground a town stands on, for the rows of city houses behind it. */
export function taken(part: Part, t: Town): Lot[] {
  const out: Lot[] = [], p: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  const lot = (way: Way, s0: number, s1: number, d0: number, d1: number): void => { const s = (s0 + s1) / 2, d = (d0 + d1) / 2; way.at(s, p); out.push({ x: p.x + Math.cos(p.psi) * d, z: p.z + Math.sin(p.psi) * d, a: p.psi, w: d1 - d0, l: s1 - s0, h: 99, kind: 1, seed: 0, s, d }); };
  for (const r of t.rows) for (const h of r.houses) lot(r.way, h.from, h.to, h.side > 0 ? h.d : -h.d - h.deep, h.side > 0 ? h.d + h.deep : -h.d);
  for (const b of t.backs) lot(b.way, b.s0, b.s1, b.d0, b.d1);
  for (const x of aheads(part)) lot(x, x.along(0), x.along(LONG), -10.4, 10.4);
  return out;
}

/** A box in road metres with the wall shader of the city: kinds as in city.ts, 8 for plain wall. d0 < d1. */
export function block(boxes: Boxes, part: Way, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, kind: number, seed: number, tint: number[]): void {
  const shape = new Shape(part as Road), pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }, psi = part.at((s0 + s1) / 2, pt).psi, sn = Math.sin(psi), cs = Math.cos(psi);
  const fh = kind === 0 ? 2.9 : kind === 1 ? 3.5 : kind === 3 ? 3.9 : 3.1, at = (s: number, d: number, y: number): number[] => { const p = shape.world(s, d, 0); return [p[0], y, p[2]]; };
  const ground = part.height((s0 + s1) / 2);
  const wall = (a: [number, number], b: [number, number], along: number, across: number, n: number): void => {
    const nor = [sn * along + cs * across, 0, -cs * along + sn * across]; let p = at(a[0], a[1], 0), q = at(b[0], b[1], 0);
    if ((q[0] - p[0]) * nor[2] - (q[2] - p[2]) * nor[0] < 0) { [p, q] = [q, p]; [a, b] = [b, a]; }
    const long = Math.hypot(q[0] - p[0], q[2] - p[2]), up = (o: number[], y: number): number[] => [o[0], y, o[2]];
    boxes.wall([up(p, y0), up(q, y0), up(q, y1), up(p, y1)], nor, [[0, y0], [long, y0], [long, y1], [0, y1]], [seed + n * 0.137, kind, fh, long], tint, [[...a, y0 - ground], [...b, y0 - ground], [...b, y1 - ground], [...a, y1 - ground]], psi);
  };
  wall([s0, d0], [s1, d0], 0, -1, 0); wall([s0, d1], [s1, d1], 0, 1, 1); wall([s0, d0], [s0, d1], -1, 0, 2); wall([s1, d0], [s1, d1], 1, 0, 3);
  for (const [y, k] of [[y1, 1], [y0, -1]]) {
    if (k < 0 && y0 < 0.5) continue;
    const p = [[s0, d0], [s0, d1], [s1, d1], [s1, d0]], o = k > 0 ? p : [...p].reverse();
    boxes.wall(o.map(([s, d]) => at(s, d, y)), [0, k, 0], o.map(([s, d]) => [s - s0, d - d0]), [seed, 9, fh, s1 - s0], tint, o.map(([s, d]) => [s, d, y - ground]), psi);
  }
}

/** The road and everything flat beside it, in one mesh. data.x says what it is, see floorLook in street.ts. */
export function streetFloor(part: Part, f: Shape): void {
  const [a, b] = part.street!, plan = part.plan.street!, { crossings, walk } = plan, w = (s: number): number => part.edge(s), wide = walk + (plan.under ?? UNDER), level = plan.level ?? 0;
  const roofs = plan.roof ?? [], lane = (from: number, to: number, data: number[] = [0]): void => {
    // plain road under a roof is marked in data.w: no rain falls on it
    if (data[0] === 0 && !data[3]) for (const [p, q] of roofs) if (p >= from && q <= to) { lane(from, p); lane(p, q, [0, 0, 0, 1]); lane(q, to); return; }
    if (to - from > 0.01) f.sweep(from, to, 1.5, (s) => [[-w(s), 0], [-w(s) / 3, 0], [w(s) / 3, 0], [w(s), 0]], data); };
  /** kerb and paving on side k: from the kerb at `off` outward, with the metres from the kerb in uv.y */
  const pave = (from: number, to: number, k: number, off: (s: number) => number, long: (s: number) => number, low = 0, high: (s: number) => number = () => KERB): void => {
    const n = Math.max(1, Math.round((to - from) / 1.5)); let was: number[] = [];
    for (let i = 0; i <= n; i++) {
      const s = from + ((to - from) * i) / n, o = off(s), l = long(s), h = high(s), side = (d: number, y: number, nor: [number, number, number], v: number): number => f.corner(s, k * d, y, nor, s, v, [4]);
      const now = [side(o, low ? h - low : 0, [0, -k, 0], 0), side(o + 0.02, h, [0, -k, 0], KERB), side(o + 0.02, h, [0, 0, 1], KERB), side(o + 0.02 + l, h, [0, 0, 1], KERB + l)];
      if (i) for (const j of [0, 2]) if (k > 0) f.face(was[j], was[j + 1], now[j + 1], now[j]); else f.face(was[j + 1], was[j], now[j], now[j + 1]);
      was = now;
    }
  };
  // along the road: stop line and writing before each crossing, then the crossing itself
  let at = 0;
  for (const c of crossings) {
    const big = c.kind === 'scramble', from = c.at - (big ? 20 : c.side + 5.5), to = c.at + (big ? 20 : c.side + 5.5), n = crossings.indexOf(c);
    lane(at, from - 24); lane(from - 24, from - 13, [2, from - 24, 1 + (n % 3)]); lane(from - 13, from, [2, from - 13, 0]);
    if (big) lane(from, to, [3, c.at, 20, w(c.at)]); else if (c.side) { lane(from, from + 4, [1, from + 2]); lane(from + 4, to - 4, [6]); lane(to - 4, to, [1, to - 2]); } else { lane(from, c.at - 2, [6]); lane(c.at - 2, c.at + 2, [1, c.at]); lane(c.at + 2, to, [6]); }
    at = to;
    // the street that crosses here
    if (c.side) for (const k of [-1, 1]) {
      const line = (s: number): [number, number][] => { const o: [number, number][] = [w(s), w(s) + 5, w(s) + 25, w(s) + 80].map((d) => [k * d, 0]); return k > 0 ? o : o.reverse(); };
      f.sweep(c.at - c.side, c.at + c.side, 2, line, [5, c.at, c.side, w(c.at)]);
    }
  }
  lane(at, part.length);
  for (const k of [-1, 1]) for (const [p, q] of walks(part, k)) {
    const x = aheads(part).find((o) => o.corner.side === -k && Math.abs(o.mouth - p) < 0.01), end = x ? Math.min(q, x.corner.to + 6) : p;
    if (x) pave(p, end, k, w, (s) => Math.max(0.05, Math.min(wide, x.paving(s))));
    pave(end, q, k, w, () => wide);
  }
  // paving beside the lower part of the ramps, so the houses there do not stand in the dark
  for (const [p, q] of [[a - 46, a], [b, b + 46]]) for (const k of [-1, 1]) pave(p, q, k, (s) => w(s) + 0.4, () => wide, 0.02, (s) => KERB + level - part.height(s));
  // the closed streets: road up to the edge of the bend, pavement on both sides
  for (const x of aheads(part)) {
    const { side } = x.corner, x0 = x.along(0), end = x.along(LONG + 1), from = x.along(0); f.use(x as unknown as Road);
    f.sweep(from + 0.3, end, 1.5, (s) => { const q = Math.min(HALF, x.line(HALF, s - x0)), o: [number, number][] = [[-side * HALF, 0], [side * (q - HALF) / 2, 0], [side * q, 0]]; return side > 0 ? o : o.reverse(); }, [0]);
    pave(from, end, -side, () => HALF, () => wide);
    let u = 0; while (x.line(HALF + wide, u) < HALF + 0.05) u += 0.5; pave(from + u, end, side, () => HALF, (s) => Math.min(wide, x.line(HALF + wide, s - x0) - HALF));
  }
  f.use(part);
}

const V3 = (s: number, d: number, h: number): [number, number, number] => [s, d, h];
/** a ball, for round lamps */
export function ball(l: Shape, s: number, d: number, h: number, r: number, data: number[], sides = 12): void {
  const rows = Math.max(4, sides >> 1), ring: number[][] = [];
  for (let i = 0; i <= rows; i++) { const a = (i / rows) * Math.PI, row: number[] = []; for (let j = 0; j <= sides; j++) { const b = (j / sides) * Math.PI * 2, n = V3(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); row.push(l.corner(s + n[0] * r, d + n[1] * r, h + n[2] * r, n, 0, 0, data)); } ring.push(row); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < sides; j++) l.face(ring[i][j], ring[i][j + 1], ring[i + 1][j + 1], ring[i + 1][j]);
}
/** a flat round face that looks back at the driver */
export function disc(l: Shape, s: number, d: number, h: number, r: number, data: number[], sides = 16): void {
  const c = l.corner(s, d, h, [-1, 0, 0], 0, 0, data), rim = Array.from({ length: sides + 1 }, (_, i) => l.corner(s, d + Math.cos(i / sides * Math.PI * 2) * r, h + Math.sin(i / sides * Math.PI * 2) * r, [-1, 0, 0], 0, 0, data));
  for (let i = 0; i < sides; i += 2) l.face(c, rim[i], rim[i + 1], rim[Math.min(sides, i + 2)]);
}

/** Traffic light on an arm over the lanes, green, seen by drivers coming up the road. */
function signal(part: Part, m: Shape, l: Shape, s: number): void {
  const d = -part.edge(s) - 0.7, h = 5.7, arm = -1.7;
  m.pipe([s, d, 0], [s, d, 6.3], 0.11, 0.085, 10, STEEL); m.box(s, d, 0, 0.36, 0.36, 0.3, STEEL); m.pipe([s, d, h + 0.3], [s, arm - 0.9, h + 0.42], 0.06, 0.045, 8, STEEL); m.pipe([s, d, h - 0.6], [s, d + 1.7, h + 0.33], 0.035, undefined, 6, STEEL);
  for (const at of [arm, 3.4]) {
    if (at > 0) { const q = part.edge(s) + 0.7; m.pipe([s, q, 0], [s, q, 6.3], 0.11, 0.085, 10, STEEL); m.pipe([s, q, h + 0.3], [s, at - 0.9, h + 0.42], 0.06, 0.045, 8, STEEL); }
    m.box(s - 0.05, at, h - 0.24, 0.2, 1.36, 0.48, [0.33, 0.34, 0.34, 0.3]);
    for (const [i, c] of [[-1, [0.05, 1, 0.62, 7]], [0, [0.035, 0.025, 0.004, 1]], [1, [0.035, 0.005, 0.004, 1]]] as [number, number[]][]) { disc(l, s - 0.17, at + i * 0.42, h, 0.155, c); m.pipe([s - 0.16, at + i * 0.42, h], [s - 0.42, at + i * 0.42, h - 0.02], 0.178, undefined, 14, DARK); }
  }
  // lights for people on foot, red while cars go
  for (const k of [-1, 1]) { const q = k * (part.edge(s) + 0.7); m.box(s - 0.12, q, 2.5, 0.2, 0.32, 0.66, DARK); l.box(s - 0.23, q, 2.87, 0.02, 0.2, 0.2, [1, 0.06, 0.03, 4]); l.box(s - 0.23, q, 2.59, 0.02, 0.2, 0.2, [0.01, 0.03, 0.02, 1]); }
}

/** Street lamps where the shaders expect their light: every 34 m on the left, over the lanes. Between them round lamps on both sides. */
function lamps(part: Part, m: Shape, l: Shape): void {
  const [a, b] = part.street!, tone = part.plan.lamp, roof = part.plan.street!.roof, covered = (s: number): boolean => !!roof?.some((r) => s > r[0] - 1 && s < r[1] + 1), green = [0.035, 0.06, 0.055, 0.6];
  for (let k = 0; (k + 0.5) * GAP < part.length; k++) {
    const s = (k + 0.5) * GAP; if (s < a - 14 || s > b + 14 || covered(s)) continue;
    const d = -part.edge(s) - 0.62, y = part.height(s) > 0.1 ? -part.height(s) : 0; let was = V3(s, d, 7.7);
    m.pipe([s, d, y], [s, d, 1.1], 0.15, 0.13, 12, green); m.pipe([s, d, 1.1], [s, d, 7.7], 0.1, 0.075, 10, green); for (const h of [1.1, 3.9, 7.5]) m.pipe([s, d, h], [s, d, h + 0.09], 0.16, undefined, 12, green);
    for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI / 2, next = V3(s, d + (-REACH - 0.3 - d) * (1 - Math.cos(t)), 7.7 + (HIGH + 0.1 - 7.7) * Math.sin(t)); m.pipe(was, next, 0.055, undefined, 8, green); was = next; }
    m.box(s, -REACH, HIGH + 0.03, 0.34, 0.86, 0.12, green); l.box(s, -REACH, HIGH, 0.25, 0.7, 0.03, [...tone, 60]);
  }
  for (let k = Math.ceil(a / GAP); k * GAP < b; k++) for (const side of [-1, 1]) {
    const s = k * GAP, d = side * (part.edge(s) + 0.62); if (covered(s) || !walks(part, side).some(([p, q]) => s > p + 1 && s < q - 1) || part.plan.street!.crossings.some((c) => Math.abs(c.at - s) < Math.max(c.side, 3) + 1)) continue;
    m.pipe([s, d, 0], [s, d, 0.9], 0.13, 0.1, 12, green); m.pipe([s, d, 0.9], [s, d, 4.7], 0.07, 0.055, 10, green);
    for (const q of [-1, 1]) { m.pipe([s, d, 4.1], [s, d + q * 0.62, 4.32], 0.03, undefined, 7, green); m.pipe([s, d + q * 0.62, 4.3], [s, d + q * 0.62, 4.42], 0.09, undefined, 10, green); ball(l, s, d + q * 0.62, 4.66, 0.25, [1, 0.88, 0.7, 5]); }
    ball(l, s, d, 5, 0.25, [1, 0.88, 0.7, 5]);
  }
}

/** Everything along the street that cars bounce off or pass close by, and the way the highway ends. c concrete, m metal, l lamps. */
function edges(part: Part, c: Shape, m: Shape, l: Shape): void {
  const [a, b] = part.street!, w = (s: number): number => part.edge(s), cross = part.plan.street!.crossings, open = (s: number): boolean => cross.some((q) => Math.abs(q.at - s) < (q.kind === 'scramble' ? 20 : q.side + 5));
  // the highway walls step down to the kerb and end behind a cushion and an arrow board
  for (const [end, way] of [[a - 10, 1], [b + 10, -1]]) for (const k of [-1, 1]) {
    const line = (o: [number, number][]): [number, number][] => k > 0 ? o : o.map(([d, h]) => [-d, h] as [number, number]).reverse(), p = Math.min(end, end + way * 10), q = Math.max(end, end + way * 10);
    c.sweep(p, q, 1, (s) => { const t = Math.abs(s - end) / 10, h = WALLS + (KERB + 0.02 - WALLS) * t * t * (3 - 2 * t), g = -part.height(s) - 0.2; return line([[w(s), 0], [w(s) + 0.05, h], [w(s) + 0.42, h], [w(s) + 0.42, g]]); });
    const s = end + way * 10.6, d = k * (w(s) + 0.5);
    for (let i = 0; i < 3; i++) { m.pipe([s + way * i * 0.62, d, 0], [s + way * i * 0.62, d, 0.95], 0.27, undefined, 14, YELLOW); for (const h of [0.3, 0.66]) m.pipe([s + way * i * 0.62, d, h], [s + way * i * 0.62, d, h + 0.16], 0.28, undefined, 14, DARK); m.box(s + way * i * 0.62, d, 0.94, 0.4, 0.4, 0.02, YELLOW); }
    const e = s - way * 1.1; m.box(e, d, 0.4, 0.07, 0.07, 1.5, STEEL); m.box(e, d, 1.25, 0.05, 0.86, 0.62, DARK); for (let i = 0; i < 3; i++) for (const [u, h] of [[0, 0.2], [0.1, 0]]) for (const v of [0, 1]) l.box(e - 0.035, d - k * (i * 0.27 - 0.27 + u - 0.05), 1.32 + (v ? 0.24 + h * 0.6 : 0.12 - h * 0.6 + 0.04), 0.02, 0.1, 0.12, [1, 0.62, 0.08, 1.5]);
    l.box(s, d, 0.98, 0.14, 0.14, 0.14, [1, 0.45, 0.05, 9]);
  }
  // solid sides below the lower part of each ramp, down to the ground
  for (const up of [true, false]) {
    let far = up ? a - 10 : b + 10; const near = far; while (part.height(far) < 7 && far > 0 && far < part.length) far += up ? -1 : 1;
    const p = Math.min(far, near), q = Math.max(far, near);
    c.sweep(p, q, 2, (s) => [[w(s) + 0.34, -0.9], [w(s) + 0.34, -part.height(s) - 0.3]]); c.sweep(p, q, 2, (s) => [[-w(s) - 0.34, -part.height(s) - 0.3], [-w(s) - 0.34, -0.9]]);
    c.box(far, 0, -part.height(far) - 0.3, 0.9, w(far) * 2 + 0.7, part.height(far) - 0.6);
  }
  // guard pipes: three rails, a post every 3.4 m
  for (const k of [-1, 1]) for (const [p, q] of walks(part, k)) {
    const n = Math.max(1, Math.round((q - p - 1) / 3.4)), gap = (q - p - 1) / n;
    for (let i = 0; i <= n; i++) {
      const s = p + 0.5 + i * gap, d = k * (w(s) + 0.2), e = s + gap, clear = !open(s) && s > a + 3 && s < b - 3;
      if (clear) m.pipe([s, d, KERB], [s, d, 0.98], 0.045, undefined, 8, IVORY);
      if (clear && i < n && !open(e) && e < b - 3) for (const h of [0.42, 0.68, 0.95]) m.pipe([s, d, h], [e, k * (w(e) + 0.2), h], h > 0.9 ? 0.04 : 0.028, undefined, 5, IVORY);
    }
  }
  for (const x of cross) for (const k of [-1, 1]) {
    // steel posts with a light band where the pavement meets a crossing, and closing off the side street
    const half = x.kind === 'scramble' ? 20 : x.side + 5, n = Math.max(2, Math.round(half * 2 / 1.9));
    for (let i = 0; i <= n; i++) {
      const s = x.at - half + (i * half * 2) / n, d = k * (w(s) + 0.2), base = Math.abs(s - x.at) > x.side ? KERB : 0;
      m.pipe([s, d, base], [s, d, 0.92], 0.065, undefined, 10, [0.34, 0.35, 0.35, 0.8]); l.pipe([s, d, 0.76], [s, d, 0.82], 0.069, undefined, 10, [1, 0.66, 0.22, 1.7]);
      if (i < n) { const e = s + half * 2 / n; m.pipe([s, d, 0.7], [e, k * (w(e) + 0.2), 0.7], 0.022, undefined, 5, STEEL); }
    }
    if (x.side) for (const q of [-1, 1]) c.box(x.at + q * (x.side + 0.08), k * (w(x.at) + 7), -0.05, 0.2, 13.4, KERB + 0.055);
  }
}

const PAINT = [[0.42, 0.4, 0.37], [0.3, 0.27, 0.24], [0.24, 0.2, 0.17], [0.36, 0.37, 0.39], [0.2, 0.21, 0.23]];
/** One shop window from its left to its right end, as seen from outside. */
export function shopWindow(shops: Shape, a: [number, number], b: [number, number], nor: [number, number, number], wide: number, r: Rng): void {
  const data = [r.next(), wide, SHOP, r.next()], q = ([[a, 0, 0], [b, wide, 0], [b, wide, SHOP], [a, 0, SHOP]] as [number[], number, number][]).map(([o, u, v]) => shops.corner(o[0], o[1], KERB + v, nor, u, v, data)); shops.face(q[0], q[1], q[2], q[3]);
}
/** height of the shop windows */
export const SHOP = 3.15;

/** Walls and shop windows of a whole town. */
export function buildTown(part: Part, t: Town, walls: Boxes, shops: Shape): void {
  for (const { way, houses } of t.rows) for (const h of houses) {
    const tint = PAINT[Math.floor(h.seed * 97) % PAINT.length], k = h.side, r = new Rng(Math.floor(h.seed * 1e6)), near = k * h.d, far = k * (h.d + h.deep), lo = Math.min(near, far), hi = Math.max(near, far); shops.use(way as unknown as Road);
    block(walls, way, h.from, h.to, lo, hi, 0, h.high, h.kind, h.seed, tint);
    // roof: rim, stair house, machines
    block(walls, way, h.from, h.to, k > 0 ? near - 0.12 : near - 0.1, k > 0 ? near + 0.1 : near + 0.12, h.high - 0.5, h.high + 1.1, 8, h.seed, tint);
    if (h.deep > 7) {
      const mid = (h.from + h.to) / 2; block(walls, way, mid - 2, mid + 2, (lo + hi) / 2 - 2, (lo + hi) / 2 + 2, h.high, h.high + 3, 8, r.next(), tint);
      for (let i = 0; i < 2; i++) { const s = r.range(h.from + 1, h.to - 2.5), d = r.range(lo + 1, hi - 3); block(walls, way, s, s + r.range(1, 2.2), d, d + r.range(1, 2.2), h.high, h.high + r.range(1.1, 2.2), 7, r.next(), [0.34, 0.35, 0.35]); }
    }
    // shop windows. Seen from the road, the left end is further up the road on the right side, and further back on the left side
    const n = Math.max(1, Math.round((h.to - h.from) / 8)), long = (h.to - h.from - 0.3) / n;
    for (let i = 0; i < n; i++) { const s = h.from + 0.15 + i * long, d = k * (h.d - 0.2); if (k > 0) shopWindow(shops, [s + long, d], [s, d], [0, -1, 0], long, r); else shopWindow(shops, [s, d], [s + long, d], [0, 1, 0], long, r); }
    // around the corner, where this end looks onto a side street
    if (way === part) for (const c of part.plan.street!.crossings) if (c.side) for (const to of [-1, 1]) {
      const s = to < 0 ? h.to : h.from; if (Math.abs(s - (c.at + to * c.side)) > 1.2) continue;
      const e = s - to * 0.05, a: [number, number] = [e, k * (h.d + 0.2)], b: [number, number] = [e, k * (h.d + h.deep - 0.4)]; if (to < 0 ? k < 0 : k > 0) shopWindow(shops, a, b, [-to, 0, 0], h.deep - 0.6, r); else shopWindow(shops, b, a, [-to, 0, 0], h.deep - 0.6, r);
    }
  }
  for (const b of t.backs) {
    const r = new Rng(Math.floor(b.seed * 1e6)); shops.use(b.way as unknown as Road); block(walls, b.way, b.s0, b.s1, b.d0, b.d1, 0, b.high, b.kind, b.seed, PAINT[Math.floor(b.seed * 97) % PAINT.length]);
    for (const w of b.windows) shopWindow(shops, w.a, w.b, w.looks, w.wide, r);
  }
  shops.use(part);
}

/** Where the closed street has room beside the bend: first metre with `wide` metres between its far kerb and the road, and the middle of that room. */
export function beside(x: Ahead, wide: number): [number, number] { let u = 2; while (x.line(HALF, u) - 0.9 + HALF < wide) u += 0.5; return [u, x.corner.side * (Math.min(HALF, x.line(HALF, u) - 0.9) - HALF) / 2]; }

/** What closes the street straight ahead of a corner: barriers and arrows along the bend, then no-entry signs, cones and a barrier truck. */
function closing(part: Part, x: Ahead, m: Shape, l: Shape): void {
  const { side, from } = x.corner, RED = [0.5, 0.03, 0.02, 0.5], WHITE = [0.6, 0.6, 0.57, 0.4], AMBER = [1, 0.5, 0.06];
  // barriers filled with water, end to end along the edge of the bend, a lamp on every second one
  const n = Math.round((x.mouth - from) / 2.1), step1 = (x.mouth - from) / n;
  for (let i = 0; i < n; i++) {
    const s = from + (i + 0.5) * step1, d = -side * (part.edge(s) + 0.28), col = i % 2 ? WHITE : RED;
    m.box(s, d, 0, step1 - 0.06, 0.5, 0.28, col); m.box(s, d, 0.28, step1 - 0.12, 0.24, 0.62, col); if (i % 2) { m.box(s, d, 0.9, 0.1, 0.1, 0.14, DARK); l.box(s, d, 1.04, 0.16, 0.16, 0.18, [...AMBER, 7]); }
  }
  // arrow boards above them, pointing the way the road goes
  for (let i = 0; i < 5; i++) {
    const s = from + (i + 0.6) * (x.mouth - from) / 5, d = -side * (part.edge(s) + 0.75), wide = 1.7; for (const o of [-0.6, 0.6]) m.box(s, d + o, 0, 0.08, 0.08, 2.1, STEEL); m.box(s, d, 1.25, 0.08, wide, 0.95, DARK);
    for (const o of [-0.45, 0.1]) for (const up of [-1, 1]) l.pipe([s - 0.06, d + side * o, 1.72 + up * 0.34], [s - 0.06, d + side * (o + 0.36), 1.72], 0.055, undefined, 6, [...AMBER, 3.2]);
  }
  // behind them, on the closed street itself
  for (const q of [m, l]) q.use(x as unknown as Road);
  const [u0, mid] = beside(x, 8), far = x.along(u0 + 5), [u1, mid1] = beside(x, 5.5), on = (u: number, d: number): boolean => side * d < x.line(HALF, u) - 0.9;
  for (let i = 0; i < 9; i++) { const u = u1 + 3 + (i % 3) * 0.8, s = x.along(u), d = -side * 5.4 + side * i * 1.25; if (!on(u - 1, d)) continue; m.box(s, d, 0, 0.4, 0.4, 0.04, DARK); m.pipe([s, d, 0.04], [s, d, 0.72], 0.15, 0.03, 10, [0.62, 0.1, 0.02, 0.4]); m.pipe([s, d, 0.36], [s, d, 0.5], 0.098, 0.07, 10, WHITE); }
  for (const k of [-1, 1]) { // no entry
    const s = x.along(u1 + 1), d = mid1 + k * 2.2; if (!on(u1, d + side * 0.4)) continue; m.pipe([s, d, 0], [s, d, 2.5], 0.045, undefined, 8, STEEL); m.box(s, d, 0, 0.6, 0.6, 0.12, DARK); disc(l, s - 0.06, d, 2.35, 0.42, [0.75, 0.02, 0.02, 1.1], 24); l.box(s - 0.075, d, 2.28, 0.01, 0.56, 0.14, [0.9, 0.9, 0.88, 1.1]);
  }
  // the truck: crash cushion, bed with a lit arrow board, cab, turning lamps
  const box = (u: number, d: number, h: number, a: number, b: number, c: number, col: number[]): void => m.box(far + u, mid + d, h, a, b, c, col), CAB = [0.62, 0.36, 0.02, 0.6];
  for (let i = 0; i < 5; i++) box(-2.2 + i * 0.4, 0, 0.35, 0.4, 2.2, 0.75, i % 2 ? DARK : YELLOW); box(2.6, 0, 0.55, 5.4, 2.2, 0.35, STEEL); box(2.4, 0, 0.9, 4.6, 2.24, 0.5, CAB); box(6.4, 0, 0.45, 1.9, 2.2, 2, CAB); box(6.9, 0, 1.5, 1.0, 2.05, 0.75, DARK);
  for (const u of [1.1, 6.2]) for (const k of [-1, 1]) m.pipe([far + u, mid + k * 0.75, 0.48], [far + u, mid + k * 1.12, 0.48], 0.48, undefined, 16, DARK);
  box(0.6, 0, 1.4, 0.16, 2.6, 2.1, DARK); for (const o of [-1, 0]) for (const up of [-1, 1]) l.pipe([far + 0.5, mid + side * (o * 0.85 + 0.1), 2.45 + up * 0.72], [far + 0.5, mid + side * (o * 0.85 + 0.85), 2.45], 0.085, undefined, 7, [...AMBER, 5]);
  for (const k of [-1, 1]) { l.box(far + 0.5, mid + k * 1.1, 3.5, 0.3, 0.36, 0.24, [...AMBER, 9]); l.box(far - 2.45, mid + k * 0.9, 0.7, 0.04, 0.24, 0.14, [1, 0.03, 0.02, 5]); }
  // its lamps go on down the street, unlit houses would look like the edge of the world
  for (const v of [34, 68]) { const u = v + 17 - ((((x.corner.from + v) % GAP) + GAP) % GAP), s = x.along(u), d = -HALF - 0.62; if (!on(u, d + side * 0.4) || !on(u, -REACH + side)) continue; m.pipe([s, d, 0], [s, d, 8.6], 0.12, 0.08, 10, [0.035, 0.06, 0.055, 0.6]); m.pipe([s, d, 8.6], [s, -REACH, HIGH + 0.1], 0.055, undefined, 7, [0.035, 0.06, 0.055, 0.6]); m.box(s, -REACH, HIGH + 0.03, 0.34, 0.86, 0.12, STEEL); l.box(s, -REACH, HIGH, 0.25, 0.7, 0.03, [...part.plan.lamp, 60]); }
  for (const q of [m, l]) q.use(part);
}

/** Kerb furniture, lamps, signals, corners and the ends of the highway: everything of a street but its houses. c concrete, m metal, l lamps. */
export function streetShape(part: Part, c: Shape, m: Shape, l: Shape): void {
  edges(part, c, m, l); lamps(part, m, l);
  for (const x of part.plan.street!.crossings) signal(part, m, l, x.at + (x.kind === 'scramble' ? 21 : x.side + 6));
  for (const x of aheads(part)) closing(part, x, m, l);
}
/** A street with plain houses. */
export function plainStreet(part: Part, t: Town, c: Shape, m: Shape, l: Shape, keep: Keep<StreetStuff>): void {
  streetShape(part, c, m, l); const walls = new Boxes(), shops = new Shape(part); buildTown(part, t, walls, shops); keep(shops, 'street-shop', -1); keep(walls, 'street-wall', -1);
}

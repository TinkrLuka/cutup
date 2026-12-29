import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, exp, float, floor, fract, fwidth, max, mix, positionLocal, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import type { Road, RoadPoint } from '../sim/road.ts';
import type { Route } from '../sim/route.ts';
import type { LoopPlan } from '../sim/winding.ts';
import { Rng } from '../sim/rng.ts';
import { planCity, type CityPlan, type Lot } from './city.ts';
import { DOT, LAMP, TUBE, carLight, cover, grime, hash1, hazed, lampLight, map4, night, roadNormal, roadPlace, type N } from './night.ts';
import { Shape, type Raw } from './shape.ts';
import type { SignSheet } from './signs.ts';
import { BOARD, cut, windingSigns } from './windingSigns.ts';

// The city loop: a night expressway of S-bends between the houses, with other roads over and under it.
// `buildLoop` takes the road and its plan and gives back plain numbers only, so it can run in a worker.

type V = [number, number, number];
/** which material a mesh wants; the first five are shared with the rest of the city */
export type Use = 'concrete' | 'metal' | 'glow' | 'panels' | 'tubes' | 'baked' | 'lit' | 'paint' | 'movers' | 'land' | 'tree' | 'blossom';
export interface Built { meshes: { use: Use; order: number; raw: Raw }[]; /** many copies of one shape: x y z size, turn and light for each */ crowds?: { use: Use; raw: Raw; spots: Float32Array; light: Float32Array }[]; /** soft glow around lamps */ halo: { at: number[]; tint: number[]; big: number[] }; city: CityPlan | null; ms: number }

const TOP = 0.98, STEEL = [0.3, 0.31, 0.31, 0.5], DARK = [0.06, 0.062, 0.065, 0.4], POLE = [0.23, 0.235, 0.23, 0.45];
/** kinds of baked surface */
export const CONC = [0], PAINTED = [1], BLACK = [2], DECK = [3], STONE = [4], LACQUER = [5];
/** kinds of lit surface: arrow board, line of light, picture from the sheet. Then colour, shift, strength */
const ARROW = 0, LINE = 1, PICTURE = 2;
const AMBER = 0, RED = 1, WHITE = 2, CYAN = 3, PINK = 4;

// ---- shapes --------------------------------------------------------------------------------------------------

/** Light that never changes, worked out once per corner: the glow of the streets, and fixed lamps nearby. */
export class Bake {
  private cells = new Map<string, number[][]>(); private size = 24;
  add(p: number[], tone: number[], power: number): void { const k = `${Math.floor(p[0] / this.size)},${Math.floor(p[2] / this.size)}`; const c = this.cells.get(k); const l = [...p, ...tone, power]; if (c) c.push(l); else this.cells.set(k, [l]); }
  /** warm glow from below, by height */
  ground = [0.2, 0.05, 0.02];
  /** moonlight: which way it comes from, and its colour */
  moon: { from: V; tone: V } | null = null;
  at(x: number, y: number, z: number, nx: number, ny: number, nz: number): V {
    const g = (this.ground[0] * Math.exp(-this.ground[1] * Math.max(0, y)) + this.ground[2]) * (0.75 - ny * 0.4), sum: V = [g + 0.007, g * 0.73 + 0.008, g * 0.48 + 0.013], cx = Math.floor(x / this.size), cz = Math.floor(z / this.size);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of this.cells.get(`${cx + i},${cz + j}`) ?? []) {
      const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, r2 = dx * dx + dy * dy + dz * dz; if (r2 > 576) continue;
      const r = Math.sqrt(r2) || 1, e = Math.max(0, (dx * nx + dy * ny + dz * nz) / r * 0.8 + 0.2) * l[6] / (r2 + 2) * (1 - r2 / 576);
      sum[0] += l[3] * e; sum[1] += l[4] * e; sum[2] += l[5] * e;
    }
    if (this.moon) { const { from, tone } = this.moon, e = Math.max(0, nx * from[0] + ny * from[1] + nz * from[2]) + 0.25 + ny * 0.1; for (let i = 0; i < 3; i++) sum[i] += tone[i] * e; }
    return sum;
  }
}

/** A mesh whose corners carry their own light. data[0] is the kind of surface. */
export class Lump extends Shape {
  private bake: Bake; private way: Road; private p: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  constructor(road: Road, bake: Bake) { super(road); this.way = road; this.bake = bake; }
  override use(road: Road): this { this.way = road; return super.use(road); }
  override corner(s: number, d: number, h: number, n: V, u: number, v: number, data: number[]): number {
    const w = this.world(s, d, h), psi = this.way.at(s, this.p).psi, sn = Math.sin(psi), cs = Math.cos(psi), l = this.bake.at(w[0], w[1], w[2], sn * n[0] + cs * n[1], n[2], -cs * n[0] + sn * n[1]);
    return super.corner(s, d, h, n, u, v, [l[0], l[1], l[2], data[0] ?? 0]);
  }
}

/** A road given by its points, `step` metres apart. */
export class Line {
  readonly pts: number[][]; readonly step: number; readonly half: number;
  constructor(pts: number[][], gap: number, half: number) { this.pts = pts; this.step = gap; this.half = half; }
  get length(): number { return (this.pts.length - 1) * this.step; }
  private mix(s: number, k: number): number { const f = Math.max(0, Math.min(this.pts.length - 1.0001, s / this.step)), i = Math.floor(f), a = this.pts[i][k], b = this.pts[i + 1][k]; return a + (b - a) * (f - i); }
  at(s: number, out: RoadPoint): RoadPoint { const over = s < 0 ? s : s > this.length ? s - this.length : 0; out.psi = this.mix(s, 3); out.k = 0; out.x = this.mix(s, 0) + Math.sin(out.psi) * over; out.z = this.mix(s, 2) - Math.cos(out.psi) * over; return out; }
  height(s: number): number { return this.mix(s, 1); }
  bank(): number { return 0; }
  edge(): number { return this.half; }
  get road(): Road { return this as unknown as Road; }
}
/** Goes round in a circle: anything swept along it becomes round. */
const ring = (x: number, z: number, r: number): Road => ({ at: (s: number, out: RoadPoint): RoadPoint => { const a = s / r; out.x = x + Math.cos(a) * r; out.z = z + Math.sin(a) * r; out.psi = a; out.k = 0; return out; }, height: () => 0, bank: () => 0 }) as unknown as Road;

/** a flat plate along the road. `face` 1 looks right, -1 left */
export function plate(m: Shape, s0: number, s1: number, d0: number, d1: number, h0: number, h1: number, face: number, data: number[], pic: number[] = [0, 0, 1, 1]): void {
  const [u, v, a, b] = pic, n: V = [0, face, 0];
  m.face(m.corner(s0, d0, h0, n, u, v + b, data), m.corner(s1, d1, h0, n, u + a, v + b, data), m.corner(s1, d1, h1, n, u + a, v, data), m.corner(s0, d0, h1, n, u, v, data));
}
/** a plate across the road, looking back at the driver */
export function board(m: Shape, s: number, d: number, h: number, wide: number, high: number, data: number[], pic: number[]): void {
  const [u, v, a, b] = pic, n: V = [-1, 0, 0];
  m.face(m.corner(s, d - wide / 2, h, n, u, v + b, data), m.corner(s, d + wide / 2, h, n, u + a, v + b, data), m.corner(s, d + wide / 2, h + high, n, u + a, v, data), m.corner(s, d - wide / 2, h + high, n, u, v, data));
}
const mirror = (k: number, pts: [number, number][]): [number, number][] => k > 0 ? pts : pts.map(([d, h]) => [-d, h] as [number, number]).reverse();

interface Deck { line: Line; over: [number, number] | null; towers: number[][] }

/** Everything of the loop highway except its asphalt. */
export function buildLoop(route: Route, plan: LoopPlan, sheet: Pick<SignSheet, 'wide' | 'tall'>): Built {
  const t0 = performance.now(), rng = new Rng(plan.seed), n = route.length, tone = plan.lamp, bake = new Bake(), pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  const w = (s: number): number => route.edge(s), holes = plan.holes ?? [], inHole = (s: number, m = 0): boolean => holes.some(([a, b]) => s > a - m && s < b + m);
  const path: { x: number; z: number; y: number; s: number; psi: number }[] = [];
  for (let s = 0; s <= n; s += 4) { route.at(s, pt); path.push({ x: pt.x, z: pt.z, y: route.height(s), s, psi: pt.psi }); }
  const tail = { ...route.at(n, pt) }, ts = Math.sin(tail.psi), tc = Math.cos(tail.psi);
  const within = (x: number, z: number, m: number): boolean => -z > m && (x - tail.x) * ts - (z - tail.z) * tc < -m;

  // ---- other roads over and under ours, each running from tower to tower
  const decks: Deck[] = [], spots: number[][] = []; // spots: things that stand there already, x z radius
  let heart: number[] | null = null;
  {
    const [a, b] = plan.spiral, some = path.filter((p) => p.s > a + 30 && p.s < b - 30); let x = 0, z = 0; for (const p of some) { x += p.x; z += p.z; }
    if (some.length) { // middle of the circle, from two chords
      const one = some[0], two = some[some.length >> 1]; x = (one.x + two.x) / 2; z = (one.z + two.z) / 2;
      const m = path.reduce((q, p) => p.s > a + 20 && p.s < b - 20 ? Math.min(q, Math.hypot(p.x - x, p.z - z)) : q, 1e9), r = Math.min(13, m - 26); if (r > 6) { heart = [x, z, r]; spots.push([x, z, r + 2]); }
    }
  }
  /** may a road of this half width pass here at this height? */
  const passes = (x: number, y: number, z: number, half: number): boolean => {
    if (!within(x, z, half + 3)) return false;
    for (const p of path) { const dx = p.x - x, dz = p.z - z, r = half + 7.8; if (dx * dx + dz * dz < r * r && (y > p.y ? y - p.y < 7.9 : p.y - y < 9.6)) return false; }
    for (const o of spots) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + half + 1) return false;
    for (const o of decks) for (const q of o.line.pts) { const dx = q[0] - x, dz = q[2] - z, r = half + o.line.half + 1; if (dx * dx + dz * dz < r * r && Math.abs(q[1] - y) < 7.2) return false; }
    return true;
  };
  const stands = (x: number, z: number, r: number): boolean => within(x, z, r + 1) && path.every((p) => Math.hypot(p.x - x, p.z - z) > r + 8) && spots.every((o) => Math.hypot(o[0] - x, o[1] - z) > r + o[2] + 1) && decks.every((o) => o.line.pts.every((q) => Math.hypot(q[0] - x, q[2] - z) > r + o.line.half + 1));
  /** straight on from a place until a tower can swallow the road */
  const runOut = (x: number, y: number, z: number, psi: number, half: number, rise: number, gap: number): { pts: number[][]; tower: number[] } | null => {
    const pts: number[][] = []; const sn = Math.sin(psi), cs = Math.cos(psi);
    for (let q = gap; q < 230; q += gap) {
      const px = x + sn * q, pz = z - cs * q, py = y + rise * q; if (!passes(px, py, pz, half)) return null;
      pts.push([px, py, pz, psi]);
      if (q > 34 && stands(px + sn * 13, pz - cs * 13, 18.5)) { pts.push([px + sn * gap, py, pz - cs * gap, psi]); return { pts, tower: [px + sn * 13.5, pz - cs * 13.5, psi, py] }; }
    }
    return null;
  };
  // the deck that rides on top of ours for a while
  const GAP = 3.4, [ca, cb] = plan.cover;
  find: for (let cutA = 0; cutA < 5; cutA++) for (let cutB = 0; cutB < 5; cutB++) for (const rise of [0, 0.03]) {
    const a = ca + cutA * 13.6, b = cb - cutB * 13.6; if (b - a < 60) continue;
    const up = 8.15, ends = [a, b].map((s, i) => { route.at(s, pt); return runOut(pt.x, route.height(s) + up, pt.z, pt.psi + (i ? 0 : Math.PI), 6.4, rise, GAP); }), [e0, e1] = ends; if (!e0 || !e1) continue;
    const c = Math.floor((b - a) / GAP), mid = Array.from({ length: c + 1 }, (_, i) => { const s = a + ((b - a) * i) / c; route.at(s, pt); return [pt.x, route.height(s) + up, pt.z, pt.psi]; });
    const front = e0.pts.map((p) => [p[0], p[1], p[2], p[3] - Math.PI]).reverse();
    if (Math.hypot(e0.tower[0] - e1.tower[0], e0.tower[1] - e1.tower[1]) < 40) continue;
    decks.push({ line: new Line([...front, ...mid, ...e1.pts], GAP, 6.4), over: [a, b], towers: [e0.tower, e1.tower] }); for (const t of [e0.tower, e1.tower]) spots.push([t[0], t[1], 18.5]);
    break find;
  }
  // roads that cross
  const most = 4 + Math.floor(rng.next() * 3);
  for (let go = 0; go < 260 && decks.length < most; go++) {
    const s = rng.range(90, n - 90), h = route.height(s), under = h > 18 && rng.next() < 0.6; if (inHole(s, 34) || decks.some((o) => o.over && s > o.over[0] - 30 && s < o.over[1] + 30)) continue;
    route.at(s, pt); const psi = pt.psi + rng.range(0.7, 2.4), y = under ? Math.max(6.5, h - rng.range(9.8, 12)) : h + rng.range(8.1, 10.5), rise = rng.range(-0.02, 0.02), { x, z } = pt; if (!passes(x, y, z, 4.6)) continue;
    const e1 = runOut(x, y, z, psi, 4.6, rise, GAP); if (!e1) continue; const e0 = runOut(x, y, z, psi + Math.PI, 4.6, -rise, GAP); if (!e0 || Math.min(...e0.pts.map((p) => p[1]), ...e1.pts.map((p) => p[1])) < 5.5) continue;
    decks.push({ line: new Line([...e0.pts.map((p) => [p[0], p[1], p[2], psi]).reverse(), [x, y, z, psi], ...e1.pts], GAP, 4.6), over: null, towers: [e0.tower, e1.tower] }); for (const t of [e0.tower, e1.tower]) spots.push([t[0], t[1], 18.5]);
  }

  /** free height above a place of our road, up to the next beam */
  const roof = (s: number, d: number): number => {
    route.at(s, pt); const x = pt.x + Math.cos(pt.psi) * d, z = pt.z + Math.sin(pt.psi) * d, y = route.height(s); let free = 99;
    for (const p of path) if (p.y > y + 4 && Math.hypot(p.x - x, p.z - z) < 8.6) free = Math.min(free, p.y - 2.9 - y);
    for (const o of decks) for (const q of o.line.pts) if (q[1] > y + 4 && Math.hypot(q[0] - x, q[2] - z) < o.line.half + 2.4) free = Math.min(free, q[1] - 1.75 - y);
    return free;
  };
  /** is the ground free for a leg that reaches up to height y? */
  const footing = (x: number, z: number, y: number, mine: Deck | null): boolean => path.every((p) => p.y > y - 2 || Math.hypot(p.x - x, p.z - z) > 8.9) && decks.every((o) => o === mine || o.line.pts.every((q) => q[1] > y - 2 || Math.hypot(q[0] - x, q[2] - z) > o.line.half + 2.4));

  // ---- lamps first: the baked light needs them
  const halo: Built['halo'] = { at: [], tint: [], big: [] }, glint = (p: V, c: number[], big: number): void => { halo.at.push(...p); halo.tint.push(c[0], c[1], c[2]); halo.big.push(big); };
  const c = new Shape(route), m = new Shape(route), l = new Shape(route), lit = new Shape(route), paint = new Shape(route), k = new Lump(route, bake);
  const hung: { road: Road; s: number; d: number; h: number }[] = [];
  for (let i = 0; (i + 1) * LAMP.gap < n + 0.5; i++) {
    const s = (i + 0.5) * LAMP.gap, d = -w(s) - 0.2; if (inHole(s, 7)) continue;
    const free = Math.min(roof(s, -LAMP.reach), roof(s, d));
    if (free < 10.4) { const h = Math.min(free - 0.45, 7.2); hung.push({ road: route, s, d: -LAMP.reach, h }); m.box(s, -LAMP.reach, h + 0.02, 1.5, 0.34, 0.12, POLE); m.pipe([s, -LAMP.reach, h + 0.1], [s, -LAMP.reach, free + 0.1], 0.03, undefined, 6, POLE); l.box(s, -LAMP.reach, h, 1.4, 0.26, 0.025, [...tone, 26]); glint(m.world(s, -LAMP.reach, h - 0.05), tone, 3.9); bake.add(route.at(s, pt) && k.use(route).world(s, -LAMP.reach, h), tone, 9); continue; }
    m.pipe([s, d, 0.4], [s, d, 7.6], 0.095, 0.07, 9, POLE); m.box(s, d, 0.35, 0.34, 0.34, 0.05, POLE); m.box(s, d + 0.1, 1.5, 0.16, 0.05, 0.42, POLE);
    let was: V = [s, d, 7.6];
    for (let j = 1; j <= 6; j++) { const t = j / 6, next: V = [s, d + (-LAMP.reach - 0.35 - d) * (1 - Math.cos(t * Math.PI / 2)), 7.6 + (LAMP.high + 0.08 - 7.6) * Math.sin(t * Math.PI / 2)]; m.pipe(was, next, 0.055, 0.05, 7, POLE); was = next; }
    m.box(s, -LAMP.reach, LAMP.high + 0.03, 0.3, 0.78, 0.1, [0.16, 0.165, 0.17, 0.4]); l.box(s, -LAMP.reach + 0.02, LAMP.high, 0.22, 0.62, 0.025, [...tone, 70]);
    glint(m.world(s, -LAMP.reach, LAMP.high - 0.03), tone, 5.5); bake.add(m.world(s, -LAMP.reach, LAMP.high), tone, 30);
  }
  const cool = [0.8, 0.95, 1], warm = [1, 0.76, 0.5];
  decks.forEach((o, i) => { // low lamps on the other roads, and lamps under them where they pass over something
    const road = o.line.road, c1 = i % 2 ? cool : warm; m.use(road); l.use(road);
    for (let s = 12, j = 0; s < o.line.length - 8; s += 25.5, j++) {
      const d = (j % 2 ? 1 : -1) * (o.line.half + 0.12), y = o.line.height(s), q = m.world(s, d, 0), free = path.every((p) => p.y < y || Math.hypot(p.x - q[0], p.z - q[2]) > 9);
      if (!free) continue; m.pipe([s, d, 0.5], [s, d, 5.6], 0.07, 0.05, 6, POLE); m.box(s, d - Math.sign(d) * 0.55, 5.6, 0.22, 1.3, 0.09, POLE); l.box(s, d - Math.sign(d) * 0.8, 5.57, 0.16, 0.6, 0.02, [...c1, 40]);
      const p = m.world(s, d - Math.sign(d) * 0.8, 5.5); glint(p, c1, 3.4); bake.add(p, c1, 16);
    }
    for (let s = 8; s < o.line.length; s += o.over ? 17 : 13) { const p = m.world(s, 0, -2.1); for (const e of o.over ? [-3.4, 3.4] : [0]) { const at = m.world(s, e, -2.2); if (!o.over && !path.some((q) => q.y < p[1] && Math.hypot(q.x - p[0], q.z - p[2]) < 11)) continue; if (o.over) bake.add([at[0], at[1] - 0.8, at[2]], tone, 5); else { l.box(s, e, -1.95, 0.9, 0.2, 0.05, [...c1, 9]); bake.add([at[0], at[1] - 0.6, at[2]], c1, 5); } } }
  });
  m.use(route); l.use(route);
  // the underside of the upper turn of the spiral is lit from the lower one
  for (let s = plan.spiral[0] - 40; s < plan.spiral[1] + 40; s += 13) { route.at(s, pt); const y = route.height(s); if (path.some((p) => p.y < y - 6 && Math.hypot(p.x - pt.x, p.z - pt.z) < 12)) { const p = l.world(s, 0, -3.1); l.box(s, 0, -2.98, 1.3, 0.24, 0.05, [...tone, 9]); bake.add([p[0], p[1] - 0.8, p[2]], tone, 7); } }

  // ---- bends: outer wall panels with running arrows, red road, zigzags before them
  interface Curve { a: number; b: number; out: number }
  const curves: Curve[] = [];
  { let now: Curve | null = null; for (let s = 8; s < n - 8; s += 2) { const q = route.at(s, pt).k, side = Math.abs(q) > 1 / 210 && !inHole(s, 3) ? -Math.sign(q) : 0; if (now && side !== now.out) { if (s - now.a > 24) curves.push(now); now = null; } if (side) { now ??= { a: s, b: s, out: side }; now.b = s; } } }
  const outer = (s: number, side: number): boolean => curves.some((q) => q.out === side && s >= q.a && s <= q.b);
  const LINES = [[RED, AMBER], [CYAN, WHITE], [PINK, CYAN]][plan.line];
  for (const q of curves) {
    const len = Math.floor((q.b - q.a) / 3.4) * 3.4, e = q.a + len, back = (s: number): number => q.out * (w(s) + 0.2);
    m.sweep(q.a, e, 3.4, (s) => mirror(q.out, [[w(s) + 0.17, TOP], [w(s) + 0.17, 2.72], [w(s) + 0.33, 2.76], [w(s) + 0.33, TOP]]), [0.085, 0.09, 0.1, 0.5]);
    for (let s = q.a; s <= e + 0.1; s += 10.2) m.box(s, back(s), TOP, 0.14, 0.2, 1.86, STEEL);
    lit.sweep(q.a, e, 1.7, (s) => { const d = q.out * (w(s) + 0.15); return q.out > 0 ? [[d, 2.45], [d, 2.75]] : [[d, 2.75], [d, 2.45]]; }, [LINE, LINES[0], 0, 2.6]);
    for (let s = q.a + 5.1; s < e - 2; s += 10.2) { const d = (x: number): number => q.out * (w(x) + 0.13); plate(lit, s - 1.5, s + 1.5, d(s - 1.5), d(s + 1.5), 1.12, 2.4, -q.out, [ARROW, plan.line === 2 ? PINK : AMBER, 0, 2.4]); }
    // paint: red lane on the outside of the bend, zigzags and words before it
    const lane = q.out * 3.4, R = 0, ZIG = 1, WORD = 2, lie = (a: number, b: number, d0: number, d1: number, data: number[], pic = [0, 0, 1, 1]): void => { const c1 = Math.max(1, Math.round((b - a) / 1.7)); for (let i = 0; i < c1; i++) { const s0 = a + ((b - a) * i) / c1, s1 = a + ((b - a) * (i + 1)) / c1, up: V = [0, 0, 1], v0 = pic[1] + pic[3] * (1 - i / c1), v1 = pic[1] + pic[3] * (1 - (i + 1) / c1); paint.face(paint.corner(s0, d0, 0.006, up, pic[0], v0, data), paint.corner(s0, d1, 0.006, up, pic[0] + pic[2], v0, data), paint.corner(s1, d1, 0.006, up, pic[0] + pic[2], v1, data), paint.corner(s1, d0, 0.006, up, pic[0], v1, data)); } };
    lie(q.a, e, lane - 1.55, lane + 1.55, [R, lane, q.a, e]);
    const from = Math.max(4, q.a - 40), prior = curves.some((o) => o !== q && o.b > from && o.a < from + 8);
    if (!prior && !inHole(from) && q.a - from > 20) { for (const d of [-3.4, 3.4]) lie(from, q.a, d - 1.6, d + 1.6, [ZIG, d, from, q.a]); lie(from + 12, from + 23, -1, 1, [WORD, 0, 0, 0], cut(BOARD.paint)); }
  }

  // ---- our own road: walls, rails, box girder, legs
  const open: [number, number][] = []; { let from = 0; for (const [a, b] of holes) { open.push([from, a]); from = b; } open.push([from, n]); }
  for (const [a, b] of open) for (const e of [-1, 1]) c.sweep(a, b, 1.7, (s) => mirror(e, [[w(s), 0], [w(s) + 0.015, 0.22], [w(s) + 0.09, TOP], [w(s) + 0.33, TOP]]));
  k.sweep(0, n, 3.4, (s) => [[w(s) + 0.33, TOP], [w(s) + 0.36, -1.1], [w(s) - 1.8, -1.35], [w(s) - 2.4, -2.9], [-w(s) + 2.4, -2.9], [-w(s) + 1.8, -1.35], [-w(s) - 0.36, -1.1], [-w(s) - 0.33, TOP]], CONC);
  for (let i = 0; i * 4 + 4 < n; i++) {
    const s = i * 4, e = s + 4; if (inHole(s, 1) || inHole(e, 1)) continue;
    for (const side of [-1, 1]) { if (outer(s, side) || outer(e, side)) continue; m.box(s, side * (w(s) + 0.21), TOP, 0.07, 0.09, 0.36, STEEL); for (const h of [0.17, 0.34]) m.pipe([s, side * (w(s) + 0.21), TOP + h], [e, side * (w(e) + 0.21), TOP + h], h > 0.3 ? 0.045 : 0.03, undefined, 6, STEEL); }
  }
  for (let i = 0; (i + 0.5) * DOT < n; i++) { const s = (i + 0.5) * DOT; if (inHole(s, 1)) continue; const g = (i % 8) * 0.618; l.box(s, w(s) + 0.075, TOP - 0.13, 0.2, 0.02, 0.06, [0.66, 0.84, 1, 11 * ((g - Math.floor(g)) * 0.4 + 0.75)]); m.box(s, w(s) + 0.085, TOP - 0.15, 0.2, 0.03, 0.075, DARK); }
  for (let s = 7; s < n; s += 20) for (const e of [-1, 1]) m.box(s, e * (w(s) - 0.26), 0.004, 0.6, 0.32, 0.006, [0.05, 0.05, 0.05, 0.6]);
  const leg = (x: Lump, s: number, d: number, top: number, y: number, ls: number, ld: number): void => { const h = y + top; x.box(s, d, -y - 0.3, ls, ld, h * 0.5, CONC); x.box(s, d, -y - 0.3 + h * 0.5, ls, ld, h * 0.5 + 0.3, CONC); };
  for (let s0 = 15; s0 < n; s0 += 41) for (const o of [0, 5, -5, 10, -10]) {
    const s = s0 + o, y = route.height(s); if (y < 5 || inHole(s, 4) || s < 2) break; route.at(s, pt);
    if (!footing(pt.x, pt.z, y, null)) continue; leg(k, s, 0, -3.7, y, 2.2, 3.4); k.box(s, 0, -4, 2.4, 9.4, 1.12, CONC); break;
  }
  // a line of light under both edges of the spiral, seen from the lower turn and from far away
  for (const e of [-1, 1]) lit.sweep(plan.spiral[0], plan.spiral[1], 3.4, (s) => { const d = e * (w(s) + 0.39); return e > 0 ? [[d, -0.72], [d, -1.02]] : [[d, -1.02], [d, -0.72]]; }, [LINE, LINES[0], 0, 2.2]);
  if (heart) { // the shaft in the middle of the spiral: concrete fins, rings of light
    const [x, z, r] = heart, high = Math.max(route.height(plan.spiral[0]), route.height(plan.spiral[1])) + 24, round = ring(x, z, r), all = Math.PI * 2 * r, part = all / 36;
    for (let h = 0; h < high; h += 4.5) k.use(round).sweep(0, all, part, () => [[0, Math.min(high, h + 4.5)], [0, h]], CONC);
    for (let i = 0; i < 18; i++) for (let h = 0; h < high - 0.1; h += high / 6) k.box(i * 2 * part, 0.45, h, 0.5, 0.95, high / 6, PAINTED);
    lit.use(round); for (let h = 8, i = 0; h < high; h += 5.2, i++) lit.sweep(0, all, part, () => [[0.96, h + 0.3], [0.96, h]], [LINE, LINES[i % 2], i * 0.13, 2.4]); lit.use(route);
    k.sweep(0, all, part, () => [[1.4, high - 1], [1.4, high + 0.6], [-r + 0.1, high + 0.6]], PAINTED); k.use(route); glint([x, high + 3, z], [1, 0.03, 0.02], 9);
  }

  // ---- underpass
  const panels = new Shape(route), tubes = new Shape(route), CEIL = 5.62, KERB = 0.62, tube = plan.tube ?? TUBE.color;
  for (const [a, b] of holes) {
    for (const e of [-1, 1]) {
      const free = plan.open === e;
      c.sweep(a, b, 1.7, (s) => mirror(e, [[w(s), 0], [w(s) + 0.02, 0.3], [w(s) + 0.06, KERB], [w(s) + 0.55, KERB]]));
      if (free) { // open side: a low wall and round columns, the city behind them
        c.sweep(a, b, 1.7, (s) => mirror(e, [[w(s) + 0.55, KERB], [w(s) + 0.55, 1.15], [w(s) + 0.85, 1.15]]));
        const c1 = Math.max(2, Math.round((b - a) / 10.2)); for (let i = 0; i <= c1; i++) { const s = a + 0.5 + ((b - a - 1) * i) / c1; c.pipe([s, e * (w(s) + 0.95), 0.6], [s, e * (w(s) + 0.95), CEIL], 0.42, undefined, 14); }
      } else { panels.sweep(a, b, 1.7, (s) => mirror(e, [[w(s) + 0.55, KERB], [w(s) + 0.55, 3.38]])); c.sweep(a, b, 1.7, (s) => mirror(e, [[w(s) + 0.55, 3.38], [w(s) + 0.62, 3.42], [w(s) + 0.62, CEIL]])); k.sweep(a, b, 3.4, (s) => mirror(e, [[w(s) + 1.4, 6.9], [w(s) + 1.4, 2], [w(s) + 1.4, -route.height(s) - 0.3]]), CONC); }
      tubes.sweep(a + TUBE.gap / 2, b - TUBE.gap / 2, TUBE.gap / 2, (s) => { const d = e * (w(s) - 0.17); return [[d - 0.13, TUBE.high - 0.02], [d - 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.02]]; }, [...tube, 15]);
      for (let s = a + TUBE.gap; s < b - 1; s += TUBE.gap) { const d = e * (w(s) - 0.12); m.box(s, d, TUBE.high - 0.01, TUBE.gap - 0.03, 0.42, 0.16, [0.26, 0.26, 0.25, 0.3]); m.pipe([s, d, TUBE.high + 0.16], [s, d, CEIL], 0.02, undefined, 5, POLE); }
      for (let s = a + 3.4; s < b - 3.4; s += 3.4) m.pipe([s, e * (w(s) - 0.9), CEIL - 0.2], [s + 3.4, e * (w(s + 3.4) - 0.9), CEIL - 0.2], 0.08, undefined, 7, e > 0 ? [0.42, 0.1, 0.07, 0.5] : POLE);
      if (!free) for (let s = a + 14; s < b - 6; s += 34) { m.box(s, e * (w(s) + 0.5), 1.1, 0.9, 0.16, 1.2, [0.36, 0.05, 0.03, 0.5]); l.box(s, e * (w(s) + 0.38), 2.45, 0.16, 0.12, 0.16, [1, 0.06, 0.03, 9]); l.box(s + 12, e * (w(s) + 0.5), 2.6, 1.2, 0.1, 0.4, [0.12, 1, 0.42, 3.4]); }
    }
    c.sweep(a, b, 1.7, (s) => [[w(s) + 1.4, CEIL], [0, CEIL], [-w(s) - 1.4, CEIL]]);
    for (let s = a + 5; s < b - 2; s += 10.2) c.box(s, 0, CEIL - 0.3, 0.6, w(s) * 2 + 0.6, 0.34);
    k.sweep(a, b, 3.4, (s) => [[w(s) + 1.4, CEIL], [w(s) + 1.4, 7.7], [w(s) + 1.1, 7.7], [w(s) + 1.1, 6.9], [-w(s) - 1.1, 6.9], [-w(s) - 1.1, 7.7], [-w(s) - 1.4, 7.7], [-w(s) - 1.4, CEIL]], CONC);
    for (let s = a + 8, i = 0; s < b - 6; s += 12, i++) k.box(s, i % 2 ? 2.4 : -2.6, 6.9, 3.4, 2.2, 1.6, PAINTED);
    for (const [s, way] of [[a, -1], [b, 1]]) { // the mouths: striped beam, a warning picture, lamps
      const e = w(s) + 1.4, low = -route.height(s) - 0.3; for (const q of [-1, 1]) k.box(s, q * (e - 0.4), low, 1.2, 0.85, CEIL - low, CONC);
      c.box(s, 0, CEIL, 1.3, e * 2 + 0.6, 2.3); if (way > 0) continue;
      for (let d = -e + 0.4, i = 0; d < e - 1; d += 1.24, i++) m.box(s - 0.67, d + 0.62, CEIL + 0.06, 0.05, 1.24, 0.42, i % 2 ? [0.5, 0.36, 0.03, 0.3] : DARK);
      for (const d of [-5, 0, 5]) l.box(s - 0.7, d, CEIL + 0.62, 0.05, 0.5, 0.3, [...tube, 7]);
      board(lit, s - 0.72, -2.5, CEIL + 0.95, 2.5, 1.25, [PICTURE, 0, 0, 0.9], cut(BOARD.warn)); board(lit, s - 0.72, 2.5, CEIL + 0.95, 1.25, 1.25, [PICTURE, 0, 0, 0.9], cut(BOARD.limit));
    }
  }

  // ---- the other roads
  const movers = new Shape(route), far: V[] = [], first: Lot[] = [], keep: { x: number; z: number; w: number; y: number }[] = [];
  decks.forEach((o, i) => {
    const { line } = o, road = line.road, h = line.half, len = line.length; k.use(road); m.use(road); l.use(road); lit.use(road);
    k.sweep(0, len, 3.4, () => [[-h, 0], [0, 0.03], [h, 0]], DECK);
    k.sweep(0, len, 3.4, () => [[h, 0], [h + 0.05, TOP], [h + 0.3, TOP], [h + 0.32, -0.45], [h - 0.6, -0.55]], CONC); k.sweep(0, len, 3.4, () => [[-h + 0.6, -0.55], [-h - 0.32, -0.45], [-h - 0.3, TOP], [-h - 0.05, TOP], [-h, 0]], CONC);
    k.sweep(0, len, 3.4, () => [[h - 0.6, -0.55], [-h + 0.6, -0.55]], PAINTED);
    // steel beams along, thinner ones across
    const beams = o.over ? [-4.6, -1.55, 1.55, 4.6] : [-2.9, 0, 2.9]; for (const d of beams) k.sweep(0, len, 3.4, () => [[d + 0.24, -0.55], [d + 0.24, -1.62], [d - 0.24, -1.62], [d - 0.24, -0.55]], PAINTED);
    for (let s = 3; s < len; s += 8.5) k.box(s, 0, -1.25, 0.24, h * 2 - 1.2, 0.6, PAINTED);
    if (o.over) { // light lines along the beams over our heads; portal legs left and right of us
      const from = o.line.pts.findIndex((p) => { route.at(o.over![0], pt); return Math.hypot(p[0] - pt.x, p[2] - pt.z) < 2.5; }) * GAP, to = from + o.over[1] - o.over[0];
      for (const d of [-3.1, 3.1]) lit.sweep(from, to, 3.4, () => [[d + 0.16, -1.1], [d - 0.16, -1.1]], [LINE, WHITE, 0, 1.9]);
      for (let s = from + 6; s <= to - 4; s += 34) { const y = line.height(s); for (const e of [-1, 1]) { const q = m.world(s, e * 8.35, 0); if (footing(q[0], q[2], y, o)) leg(k, s, e * 8.35, -1.6, y, 1.7, 1.7); } k.box(s, 0, -2.0, 1.7, 18.4, 0.5, CONC); k.box(s, 0, -1.7, 1.5, 18.4, 0.32, CONC); }
    }
    for (let s = 16; s < len - 8; s += 27) { const q = m.world(s, 0, 0), y = line.height(s); if (!footing(q[0], q[2], y, o) || path.some((p) => p.y < y && Math.hypot(p.x - q[0], p.z - q[2]) < 11)) continue; leg(k, s, 0, -2.6, y, 1.9, 2.4); k.box(s, 0, -2.75, 2, h * 1.7, 1.13, CONC); }
    // towers swallow both ends: a lit mouth in the wall
    o.towers.forEach(([x, z, psi, y], j) => {
      const s = j ? len - 1.2 : 1.2, way = j ? -1 : 1, tall = y + rng.range(16, 44);
      first.push({ x, z, a: psi, w: 26, l: 25, h: tall, kind: rng.next() < 0.3 ? 2 : 1, seed: rng.next(), s: -1e4, d: 0 });
      const at = s + way * 1.4; for (const e of [-1, 1]) k.box(at, e * (h + 0.9), -2.2, 2.6, 1.1, 9.2, CONC); k.box(at, 0, 6, 2.6, h * 2 + 2.9, 1.2, CONC);
      const face = (m1: Shape, ss: number, hh: number, high: number, data: number[]): void => { m1.box(ss, 0, hh, 0.06, h * 2, high, data); }; face(l, s, 0.1, 5.9, [0.5, 0.4, 0.28, 0.5]);
      for (const e of [-1, 0, 1]) l.box(at, e * h * 0.6, 5.85, 2, 0.24, 0.05, [...warm, 9]); glint(m.world(at, 0, 5), warm, 6);
    });
    for (const p of line.pts) keep.push({ x: p[0], z: p[2], w: h + 0.6, y: p[1] - 1.5 });
    // cars over there
    if (!o.over) {
      const a = line.pts[0], b = line.pts[line.pts.length - 1], D: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; movers.use(road);
      for (let j = 0; j < 9; j++) { const dir = j % 2 ? 1 : -1, d = dir * -2.2, s0 = dir > 0 ? 0 : len, tall = rng.next() < 0.25 ? 2.9 : 1.35, L = tall > 2 ? 7 : 4.3, ph = rng.next(), tag = (r: number, g: number, bl: number, p: number): number[] => [r, g, bl, p]; const put = (s: number, dd: number, y: number, ls: number, ld: number, lh: number, data: number[]): void => { movers.box(s0 + s * dir, d + dd, y, ls, ld, lh, data); for (let q = 0; q < 24; q++) far.push([D[0] * dir, D[1] * dir, D[2] * dir], [ph, (dir > 0 ? 15 : 17) / len, 0]); };
        put(0, 0, 0.35, L, 1.75, tall - 0.35, tag(0.03, 0.03, 0.034, 1)); for (const e of [-0.6, 0.6]) { put(L / 2, e, 0.55, 0.12, 0.34, 0.16, tag(1, 0.95, 0.86, 14)); put(-L / 2, e, 0.75, 0.1, 0.36, 0.14, tag(1, 0.05, 0.03, 7)); } }
    }
    void i;
  });
  k.use(route); m.use(route); l.use(route); lit.use(route);

  // ---- signs on frames across the road
  { const wanted: [number, number][] = []; for (const q of curves) if (q.a > 60) wanted.push([q.a - 34, wanted.length]); let last = -1e9, i = 0;
    for (const [s] of wanted) {
      if (s - last < 260 || inHole(s, 24) || roof(s, 0) < 11 || roof(s, -6) < 11 || roof(s, 6) < 11) continue; last = s;
      const e = w(s) + 0.75, grey = [0.3, 0.31, 0.3, 0.3];
      for (const q of [-1, 1]) m.pipe([s, q * e, -1], [s, q * e, 7.9], 0.17, 0.15, 12, grey);
      for (const h of [6.2, 7.7]) for (const o of [0, 0.7]) m.pipe([s + o, -e, h], [s + o, e, h], 0.07, undefined, 8, grey);
      for (let d = -w(s); d < w(s); d += 1.5) { m.pipe([s, d, 6.2], [s, d + 0.75, 7.7], 0.035, undefined, 6, grey); m.pipe([s, d + 0.75, 7.7], [s, d + 1.5, 6.2], 0.035, undefined, 6, grey); }
      if (i % 2 === 0) { m.box(s - 0.2, 0, 5.75, 0.3, 9, 1.72, [0.04, 0.04, 0.045, 0.3]); board(lit, s - 0.37, 0, 5.8, 8.6, 1.61, [PICTURE, 0, 0, 2.6], cut(BOARD.led[(i >> 1) % 2])); }
      else { m.box(s - 0.2, 1.6, 5.5, 0.08, 5.4, 2.7, [0.2, 0.2, 0.2, 0.2]); board(lit, s - 0.27, 1.6, 5.52, 5.3, 2.65, [PICTURE, 0, 0, 0.85], cut(BOARD.green[(i >> 1) % 2])); m.box(s - 0.2, -3.6, 5.9, 0.08, 3.7, 1.86, [0.2, 0.2, 0.2, 0.2]); board(lit, s - 0.27, -3.6, 5.92, 3.6, 1.8, [PICTURE, 0, 0, 0.9], cut(BOARD.warn)); }
      i++;
    } }

  // ---- houses, close enough to touch
  if (heart) for (let a = 0; a < 6.28; a += 0.5) keep.push({ x: heart[0] + Math.cos(a) * heart[2] * 0.7, z: heart[1] + Math.sin(a) * heart[2] * 0.7, w: heart[2] * 0.5, y: 0 });
  for (const [a, b] of holes) for (let s = a; s < b; s += 4) { route.at(s, pt); keep.push({ x: pt.x, z: pt.z, w: 8.2, y: 0 }); }
  const city = planCity(route, sheet, { seed: plan.seed, rows: [[0, n]], rings: 3, far: false, fenced: true, gap: [1.75, 3.7], neon: 0.8, keep, first });
  for (const b of city.lots) if (b.h > 62) glint([b.x, b.h + 6, b.z], [1, 0.03, 0.02], 9);
  const some = [[1, 0.8, 0.55], [1, 0.8, 0.55], [0.8, 0.95, 1], [0.8, 0.95, 1], [0.35, 1, 0.75], [1, 0.45, 0.16], [0.4, 0.6, 1], [1, 0.2, 0.3]];
  for (const b of city.lots) if (b.s > 0) for (let i = 0; i < 2; i++) { const a = b.a + Math.floor(rng.next() * 4) * Math.PI / 2, q = rng.range(-0.45, 0.45), long = Math.abs(Math.cos(a - b.a)) > 0.5 ? b.w : b.l, across = long === b.w ? b.l : b.w; glint([b.x + Math.cos(a) * (long / 2 + 0.7) - Math.sin(a) * across * q, rng.range(2, Math.max(3, Math.min(b.h, route.height(b.s) - 7))), b.z + Math.sin(a) * (long / 2 + 0.7) + Math.cos(a) * across * q], some[Math.floor(rng.next() * some.length)], rng.range(1.4, 3.4)); }

  const mo = movers.raw(); // where each car over there drives: its whole way, and when it sets off
  const way = new Float32Array(mo.at.lean[0].length), when = new Float32Array(mo.at.place[0].length); for (let i = 0; i < way.length / 3; i++) { way.set(far[Math.floor(i / 24) * 48], i * 3); when.set(far[Math.floor(i / 24) * 48 + 1], i * 3); }
  mo.at.lean = [way, 3]; mo.at.place = [when, 3];
  const meshes: Built['meshes'] = [{ use: 'concrete', order: -4, raw: c.raw() }, { use: 'metal', order: -5, raw: m.raw() }, { use: 'glow', order: -5, raw: l.raw() }, { use: 'baked', order: -4, raw: k.raw() }, { use: 'lit', order: -5, raw: lit.raw() }, { use: 'paint', order: 2, raw: paint.raw() }, { use: 'movers', order: -4, raw: mo }];
  if (panels.count) meshes.push({ use: 'panels', order: -4, raw: panels.raw() }); if (tubes.count) meshes.push({ use: 'tubes', order: -5, raw: tubes.raw() });
  return { meshes: meshes.filter((q) => q.raw.index.length), halo, city, ms: performance.now() - t0 };
}

// ---- materials, made once and shared -------------------------------------------------------------------------

/** Surfaces whose light was worked out beforehand. data: light r g b, kind (0 concrete, 1 painted steel, 2 black, 3 a road with lines, 4 a wall of rough stones, 5 red lacquer). */
export function baked(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = attribute('place', 'vec3'), n: N = roadNormal(), k: N = attribute('data', 'vec4'), kind: N = k.w, flat: N = smoothstep(0.6, 0.9, abs(n.z)), across: N = smoothstep(0.6, 0.9, abs(n.x));
    const p: N = mix(vec2(mix(at.x, at.y, across), at.z), at.xy, flat).toVar(), a: N = map4(grime.concrete, p.mul(vec2(1, -1)).div(5)).toVar(), b: N = map4(grime.wear, p.div(11)).toVar();
    const seam: N = cover(abs(fract(p.x.div(10)).sub(0.5)).mul(10), 0.014, max(fwidth(p.x), 0.001)).oneMinus().mul(0.3).add(0.7);
    const conc: N = mix(vec3(0.2, 0.193, 0.18), vec3(0.36, 0.35, 0.325), a.x.mul(0.7).add(b.y.mul(0.35))).mul(smoothstep(0.3, 1, a.y.mul(0.6).add(b.z.mul(0.5))).mul(-0.5).add(1)).mul(seam);
    const steel: N = vec3(0.16, 0.225, 0.235).mul(b.y.mul(0.5).add(0.7)).mul(smoothstep(0.75, 0.95, b.w.mul(0.5).add(b.z.mul(0.55))).mul(-0.5).add(1));
    const wide: N = max(fwidth(at.y), 0.001), dash: N = step(fract(at.x.div(15)), 0.4), lines: N = max(cover(abs(at.y), 0.08, wide), cover(abs(abs(at.y).sub(3.9)), 0.08, wide).mul(mix(dash, 1, 1)));
    const road: N = mix(vec3(0.07, 0.07, 0.072).mul(b.y.mul(0.6).add(0.6)), vec3(0.5, 0.49, 0.45), lines.mul(0.8));
    // rough stones in crooked rows, moss in the joints
    const row: N = floor(p.y.div(0.52)), sx: N = p.x.div(0.78).add(hash1(row.add(0.7)).mul(3)), cell: N = floor(sx), own: N = hash1(cell.add(row.mul(17.3))), bent: N = b.xy.sub(0.5).mul(0.16), fx: N = abs(fract(sx.add(bent.x)).sub(0.5)), fy: N = abs(fract(p.y.div(0.52).add(bent.y)).sub(0.5)), seen: N = smoothstep(0.35, 0.1, max(fwidth(p.x), fwidth(p.y)));
    const gap: N = max(smoothstep(0.42, 0.5, fx), smoothstep(0.39, 0.5, fy)).mul(seen), stone: N = mix(vec3(0.21, 0.205, 0.19).mul(mix(float(0.75), own.mul(0.8).add(0.4), seen)).mul(a.x.mul(0.6).add(0.6)), vec3(0.035, 0.045, 0.022), gap.mul(0.85).add(smoothstep(0.62, 0.9, b.y).mul(0.5)).min(1));
    const c0: N = mix(mix(mix(conc, steel, step(0.5, kind)), vec3(0.04, 0.042, 0.046), step(1.5, kind)), road, step(2.5, kind)), c: N = mix(mix(c0, stone, step(3.5, kind)), vec3(0.5, 0.05, 0.025).mul(b.y.mul(0.4).add(0.7)), step(4.5, kind));
    return hazed(c.mul(k.xyz));
  })() as N;
  return m;
}

/** Boards and lines that shine. data: kind, colour, shift, strength. */
export function lit(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), sheet = windingSigns();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), u: N = uv(), at: N = roadPlace(), tone: N = k.y, wx: N = max(fwidth(u.x), 0.0005), wy: N = max(fwidth(u.y), 0.0005);
    const col: N = mix(mix(mix(mix(vec3(1, 0.5, 0.06), vec3(1, 0.07, 0.03), step(0.5, tone)), vec3(1, 0.93, 0.82), step(1.5, tone)), vec3(0.1, 0.75, 1), step(2.5, tone)), vec3(1, 0.1, 0.55), step(3.5, tone));
    // two fat arrow heads on a black plate. Light runs along the bend, slowly
    const q: N = fract(u.x.mul(2)), slant: N = abs(u.y.sub(0.5)).mul(0.62), off: N = abs(q.add(slant).sub(0.62)), pix: N = wx.mul(2).add(wy.mul(0.62)), head: N = cover(off, 0.17, pix), inside: N = cover(abs(u.y.sub(0.5)), 0.42, wy);
    const run: N = sin(at.x.mul(0.09).sub(night.time.mul(3.4))).mul(0.3).add(0.75), rim: N = max(cover(abs(abs(u.y.sub(0.5)).sub(0.475)), 0.012, wy), cover(abs(abs(u.x.sub(0.5)).sub(0.488)), 0.006, wx)).mul(0.35);
    const arrow: N = col.mul(head.mul(inside).mul(run).add(rim)).add(vec3(0.006));
    // a tube of light in the middle of its strip, never thinner than a pixel, and paler instead
    const line: N = col.mul(cover(abs(u.y.sub(0.15)), 0.035, wy)).add(col.mul(exp(abs(u.y.sub(0.15)).mul(-26))).mul(0.12));
    const pic: N = (texture(sheet, u) as N).rgb, boost: N = night.mirrored.mul(3).add(1);
    return hazed(mix(mix(arrow, line, step(0.5, k.x)), pic, step(1.5, k.x)).mul(k.w).mul(mix(boost, float(1), step(1.5, k.x))));
  })() as N;
  return m;
}

/** Paint on top of the asphalt. data: kind, middle of its lane, first and last metre. 0 red surface, 1 zigzags at both sides of a lane, 2 words. */
export function paint(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), sheet = windingSigns();
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), own: N = attribute('place', 'vec3'), k: N = attribute('data', 'vec4'), d: N = at.y.sub(k.y), wd: N = max(fwidth(d), 0.001), ws: N = max(fwidth(at.x), 0.001);
    const w: N = map4(grime.wear, vec2(at.y, at.x).div(9)).toVar(), s1: N = map4(grime.asphalt, vec2(at.y, at.x).div(1.2)).toVar(), worn: N = smoothstep(0.35, 1, w.w.mul(0.55).add(w.y.mul(0.35)).add(float(1).sub(s1.z).mul(0.35)));
    const ends: N = smoothstep(0, 0.4, own.x.sub(k.z)).mul(smoothstep(0, 0.4, k.w.sub(own.x)));
    const red: N = smoothstep(0, wd.add(0.04), float(1.52).sub(abs(d))).mul(ends);
    const wave: N = abs(fract(at.x.div(8.5)).sub(0.5)).mul(4).sub(1), zig: N = cover(abs(d.sub(wave.mul(1.05))), 0.13, wd.add(ws.mul(0.5))).mul(ends);
    const word: N = (texture(sheet, uv()) as N).r;
    const isRed: N = step(k.x, 0.5), much: N = mix(mix(word, zig, step(k.x, 1.5)), red, isRed).mul(worn.mul(-0.75).add(1));
    const cars: N = carLight(at, vec3(0, 0, 1)).toVar(), light: N = lampLight(at, vec3(0, 0, 1)).add(cars.xyz).add(vec3(0.011, 0.011, 0.015)).mul(cars.w);
    const c: N = mix(vec3(0.46, 0.45, 0.42), vec3(0.24, 0.036, 0.022).mul(s1.w.mul(0.5).add(0.7)), isRed);
    return vec4(hazed(c.mul(light)), much.mul(mix(float(0.92), float(0.7), isRed)));
  })() as N;
  return m;
}

/** Cars on the other roads. lean: their whole way, place: when they set off and how fast. */
export function movers(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), t: N = attribute('place', 'vec3'), k: N = attribute('data', 'vec4');
  m.positionNode = positionLocal.add((attribute('lean', 'vec3') as N).mul(fract(t.x.add(night.time.mul(t.y)))));
  m.colorNode = Fn(() => hazed(k.xyz.mul(k.w).mul(night.mirrored.mul(3).add(1))))() as N;
  return m;
}
void floor; void vec4; void cameraPosition; void positionWorld;

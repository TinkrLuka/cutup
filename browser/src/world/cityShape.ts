import type { Route } from '../sim/route.ts';
import type { Mood, PartPlan } from '../sim/places.ts';
import type { RoadPoint } from '../sim/road.ts';
import { Rng } from '../sim/rng.ts';
import { spot, type Sheet, type Sign } from './measures.ts';
import { FRONTS } from './fronts.ts';
import { join, raw, type Raw } from './raw.ts';

// Buildings around the route, as plain boxes. What their walls show is in city.ts.
// Kinds: 0 flats with open corridors, 1 offices, 2 small tiled blocks, 3 far towers.

export interface Lot { x: number; z: number; a: number; w: number; l: number; h: number; /** 0 flats, 1 offices, 2 plain, 3 tower, 4 family house */ kind: number; seed: number; s: number; d: number }

export class Boxes {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; info: number[] = []; tint: number[] = []; place: number[] = []; lean: number[] = []; index: number[] = [];
  wall(p: number[][], n: number[], uv: number[][], info: number[], tint: number[], place: number[][], psi = 0): void {
    const o = this.pos.length / 3;
    for (let i = 0; i < 4; i++) { this.pos.push(...p[i]); this.nor.push(...n); this.uv.push(...uv[i]); this.info.push(...info); this.tint.push(...tint); this.place.push(...place[i]); this.lean.push(n[0] * Math.sin(psi) - n[2] * Math.cos(psi), n[0] * Math.cos(psi) + n[2] * Math.sin(psi), n[1]); }
    this.index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  raw(stuff: string, order = 0): Raw { return raw(stuff, order, this.index, { position: [this.pos, 3], normal: [this.nor, 3], uv: [this.uv, 2], info: [this.info, 4], tint: [this.tint, 3], place: [this.place, 3], lean: [this.lean, 3] }); }
}

export interface City { meshes: Raw[]; lots: Lot[] }

export interface Plot { seed: number; rows: [number, number][]; rings: number; far: boolean;
  /** keep every corner between the start and end line of the part, so neighbours never overlap */ fenced: boolean;
  /** what houses; and the sides of the road they stand on */ mood?: Mood; sides?: number[];
  /** metres between the road and the nearest houses, share of houses with lit boards */ gap?: [number, number]; neon?: number;
  /** other roads to keep free, and houses that stand there already */ keep?: { x: number; z: number; w: number; y: number }[]; first?: Lot[];
  /** ground that is taken: nothing is built there, and nothing is drawn for it */ taken?: Lot[];
  /** the town this road leads to or from: it has houses of its own */ town?: PartPlan['town'];
  /** a street at ground level: its own houses stand there, so the rows behind start further out and leave the side streets open */ street?: { from: number; to: number; sides: [number, number][] } }

export function buildCity(road: Route, sheet: Sheet, plot: Plot = { seed: 41, rows: [[road.parts.gate[0] + 70, road.parts.city[1]]], rings: 3, far: true, fenced: false }): City {
  const rng = new Rng(plot.seed), taken = plot.taken?.length ?? 0, lots: Lot[] = [...plot.taken ?? [], ...plot.first ?? []], pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  const path: { x: number; z: number; w: number; y: number; s: number }[] = [];
  for (let s = 0; s < road.length; s += 3) { road.at(s, pt); path.push({ x: pt.x, z: pt.z, w: road.edge(s), y: road.height(s), s }); }
  for (const k of plot.keep ?? []) path.push({ ...k, s: -1 });

  const inside = (b: Lot, x: number, z: number, grow: number): boolean => {
    const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a);
    return Math.abs(dx * c + dz * s) < b.w / 2 + grow && Math.abs(-dx * s + dz * c) < b.l / 2 + grow;
  };
  const tail: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }; road.at(road.length, tail);
  // a spot of this road, seen from the middle of the town: metres outside its edge
  const { town } = plot, turned = town ? (town.end ? town.out + Math.PI - tail.psi : town.out) : 0, tc = Math.cos(turned), ts = Math.sin(turned), t0 = town ? (town.end ? [town.x - tail.x * tc + tail.z * ts, -town.y - tail.x * ts - tail.z * tc] : [town.x, -town.y]) : [0, 0];
  const beyond = (x: number, z: number): number => { const X = t0[0] + x * tc - z * ts, Y = -(t0[1] + x * ts + z * tc), b = town!.box; return Math.max(b[0] - X, X - b[2], b[1] - Y, Y - b[3]); };
  const free = (b: Lot): boolean => {
    if (town && beyond(b.x, b.z) < 48 + Math.hypot(b.w, b.l) / 2) { // before the gate the town leaves a wedge open, see `gone` in areaShape.ts
      const X = t0[0] + b.x * tc - b.z * ts - town.x, Y = -(t0[1] + b.x * ts + b.z * tc) - town.y, on = X * Math.sin(town.out) + Y * Math.cos(town.out), r = Math.hypot(b.w, b.l) / 2; if (on < 14 + r || on > 128 || Math.abs(X * Math.cos(town.out) - Y * Math.sin(town.out)) > 14 + on * 0.4 - r * 0.8 || beyond(b.x, b.z) < r + 3) return false;
    }
    if (plot.fenced) for (const u of [-1, 1]) for (const v of [-1, 1]) {
      const c = Math.cos(b.a), n = Math.sin(b.a), x = b.x + u * b.w / 2 * c - v * b.l / 2 * n, z = b.z + u * b.w / 2 * n + v * b.l / 2 * c;
      if (-z < 0.6 || (x - tail.x) * Math.sin(tail.psi) - (z - tail.z) * Math.cos(tail.psi) > -0.6) return false;
    }
    const r = Math.hypot(b.w, b.l) / 2;
    for (const p of path) if (Math.hypot(p.x - b.x, p.z - b.z) < r + p.w + 3 && inside(b, p.x, p.z, p.w + 1.6) && b.h > p.y - 2.5) return false;
    for (const o of lots) {
      if (Math.hypot(o.x - b.x, o.z - b.z) > r + Math.hypot(o.w, o.l) / 2) continue;
      let apart = false;
      for (const [p, q] of [[b, o], [o, b]]) { // two boxes are apart if a side of either one separates them
        const c = Math.cos(p.a), n = Math.sin(p.a), qc = Math.cos(q.a), qs = Math.sin(q.a);
        for (const [ax, az, half] of [[c, n, p.w / 2], [-n, c, p.l / 2]]) {
          const reach = Math.abs(ax * qc + az * qs) * q.w / 2 + Math.abs(-ax * qs + az * qc) * q.l / 2;
          if (Math.abs((q.x - p.x) * ax + (q.z - p.z) * az) > half + reach + 0.2) apart = true;
        }
      }
      if (!apart) return false;
    }
    return true;
  };
  const add = (s: number, d: number, w: number, l: number, h: number, kind: number, twist = 0): boolean => {
    road.at(s, pt);
    const b: Lot = { x: pt.x + Math.cos(pt.psi) * d, z: pt.z + Math.sin(pt.psi) * d, a: pt.psi + twist, w, l, h, kind, seed: rng.next(), s, d };
    if (!free(b)) return false;
    lots.push(b);
    return true;
  };

  const { low, mid, top, flats, towers } = plot.mood ?? { low: 0.3, mid: 0.5, top: 44, flats: 0.45, towers: 0.25 }, sides = plot.sides ?? [-1, 1];
  const trees: number[][] = [];
  // countryside: family houses in loose rows, trees and dark gardens between them
  if (low === 1) for (const [from, to] of plot.rows) for (let ring = 0; ring < 6; ring++) for (const side of sides) for (let s = from; s < to; s += rng.range(10.5, 15) + ring * 2) {
    const w = rng.range(7.2, 9.4), l = rng.range(7.6, 10.4), d = side * (road.edge(s) + 5 + w / 2 + ring * 15 + rng.range(0, 4)); if (rng.next() < 0.78) add(s, d, w, l, rng.range(5, 5.9), 4, rng.range(-0.12, 0.12));
    for (let k = 0; k < 2; k++) { road.at(Math.min(road.length, s + rng.range(4, 9)), pt); const o = d + side * rng.range(-7, 7), x = pt.x + Math.cos(pt.psi) * o, z = pt.z + Math.sin(pt.psi) * o; if (Math.abs(o) > road.edge(s) + 3.2 && (!town || beyond(x, z) > 48) && !lots.some((b) => inside(b, x, z, 1.6)) && !path.some((p) => Math.hypot(p.x - x, p.z - z) < p.w + 3) && -z > 2) trees.push([x, 0, z, rng.range(0.7, 1.5), rng.next() * 6.28, rng.range(1, 1.35), rng.next()]); }
  }
  if (low === 1) { const city = dress(road, lots.slice(taken), sheet, 0); if (trees.length) { const f = (a: number[][], n: number): { a: Float32Array; n: number } => ({ a: new Float32Array(a.flat()), n }), xs = trees.map((q) => q[0]), zs = trees.map((q) => q[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    city.meshes.push({ stuff: 'leaf', order: -1, index: new Uint32Array(0), many: trees.length, attrs: { spot: f(trees.map((q) => q.slice(0, 4)), 4), turn: f(trees.map((q) => q.slice(4, 6)), 2), light: f(trees.map((q) => [0.085, 0.08, 0.075, q[6]]), 4) }, ball: [(x0 + x1) / 2, 6, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 12] }); } return city; }
  // first row along the raised road, close enough to touch from a balcony
  for (const [from, to] of plot.rows) for (const side of sides) {
    for (let s = from; s < to;) {
      const l = rng.range(9, 24), w = rng.range(11, 19), y = road.height(s), half = road.edge(s);
      const tall = rng.next(), h = Math.max(8, y + (tall < low ? rng.range(-7, 2) : tall < low + mid ? rng.range(5, 19) : rng.range(20, top)));
      if (plot.street && s + l > plot.street.from - 4 && s < plot.street.to + 4) { s += l; continue; }
      const gap = rng.range(...(plot.gap ?? [2.4, 6])) + (rng.next() < 0.14 ? 9 : 0);
      add(s + l / 2, side * (half + gap + w / 2), w, l, h, h > 46 ? 1 : rng.next() < flats ? 0 : rng.next() < 0.55 ? 2 : 1, rng.range(-0.05, 0.05));
      s += l + (rng.next() < 0.22 ? rng.range(4, 12) : rng.range(0.3, 1.4));
    }
  }
  // second and third rows
  for (const [from, to] of plot.rows) for (let ring = 0; ring < plot.rings; ring++) for (const side of sides) for (let s = from; s < to; s += rng.range(17, 30)) {
    const w = rng.range(14, 26), l = rng.range(14, 28), half = road.edge(s) + (plot.street && s > plot.street.from - 16 && s < plot.street.to + 16 ? 13 : 0);
    if (plot.street?.sides.some(([a, b]) => s + l * 0.65 > a && s - l * 0.65 < b)) continue;
    add(s, side * (half + 32 + ring * 34 + rng.range(-6, 9)), w, l, rng.next() < towers ? rng.range(38, Math.max(74, top)) : rng.range(12, 38), rng.next() < 0.5 ? 1 : 0, rng.range(-0.3, 0.3));
  }
  // the city further out, taller in two districts
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of path) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const S = 640;
  if (plot.far) for (let x = x0 - S; x < x1 + S; x += 46) for (let z = z0 - S; z < z1 + S; z += 46) {
    const px = x + rng.range(-9, 9), pz = z + rng.range(-9, 9);
    let near = 1e9; for (let i = 0; i < path.length; i += 6) near = Math.min(near, Math.hypot(path[i].x - px, path[i].z - pz));
    if (near < 120) continue;
    const c1 = Math.exp(-(((px - x1 - 160) / 260) ** 2 + ((pz - z0 + 260) / 240) ** 2)), c2 = Math.exp(-(((px - x0 - 300) / 240) ** 2 + ((pz - z0 + 420) / 200) ** 2));
    const high = c1 + c2, h = rng.next() < 0.06 + high * 0.5 ? rng.range(70, 90 + high * 130) : rng.range(12, 42);
    lots.push({ x: px, z: pz, a: Math.floor(px / 300) * 0.35 + 0.2, w: rng.range(20, 36), l: rng.range(20, 36), h, kind: h > 60 ? 3 : 1, seed: rng.next(), s: -1e4, d: 0 });
  }

  return dress(road, lots.slice(taken), sheet, plot.neon);
}

/** Towers all around, far enough away that they may travel with you. */
export function skyline(road: Route, sheet: Sheet): City {
  const rng = new Rng(23), lots: Lot[] = [];
  for (let i = 0; i < 330; i++) {
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.range(0.2, 1)) * 980, high = Math.max(0, Math.sin(a * 2 + 0.7)) ** 3, h = rng.next() < 0.08 + high * 0.5 ? rng.range(70, 100 + high * 120) : rng.range(18, 52);
    lots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, a: rng.range(-0.4, 0.4), w: rng.range(20, 38), l: rng.range(20, 38), h, kind: h > 60 ? 3 : 1, seed: rng.next(), s: -1e4, d: 0 });
  }
  return dress(road, lots, sheet);
}

/** The houses along the far quay, see shore.ts, around the viewer. Their corners carry the middle of the house in `lean`. */
export function waterfront(sheet: Sheet): Raw[] {
  const rng = new Rng(61), lots: Lot[] = [];
  for (let a = 0; a < Math.PI * 2 - 0.03;) {
    const l = rng.range(16, 38), w = rng.range(12, 17), t = l / 420, m = a + t / 2, r = 415 + w / 2 + rng.range(0, 3);
    lots.push({ x: Math.cos(m) * r, z: Math.sin(m) * r, a: m, w, l, h: rng.next() < 0.25 ? rng.range(24, 38) : rng.range(9, 23), kind: rng.next() < 0.4 ? 0 : 1, seed: rng.next(), s: -1e4, d: 0 });
    a += t + (rng.next() < 0.25 ? rng.range(0.02, 0.05) : 0.004);
  }
  const out: Raw[] = [];
  for (const b of lots) for (const r of dress({ length: 0 } as Route, [b], sheet).meshes) { for (let i = 0; i < r.attrs.lean.a.length; i += 3) { r.attrs.lean.a[i] = b.x; r.attrs.lean.a[i + 2] = b.z; } out.push(r); }
  return [join(out)];
}

function dress(road: Route, lots: Lot[], sheet: Sheet, neon = 0.3): City {
  const pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  const walls = new Boxes(), ads = new Boxes(), fronts = new Boxes(), roofs = new Boxes();
  const paint = [[0.42, 0.4, 0.37], [0.3, 0.27, 0.24], [0.5, 0.48, 0.45], [0.24, 0.2, 0.17], [0.36, 0.37, 0.39], [0.44, 0.37, 0.29], [0.2, 0.21, 0.23]];
  const at = (b: Lot, u: number, v: number, y: number): number[] => { const c = Math.cos(b.a), s = Math.sin(b.a); return [b.x + u * c - v * s, y, b.z + u * s + v * c]; };
  // place on the road, good enough for the lamps next to it
  const turn = (b: Lot): number => b.s < 0 ? 0 : road.at(b.s, pt).psi;
  const placed = (b: Lot, p: number[]): number[] => { if (b.s < 0 || Math.abs(b.d) > 26) return [-1e4, 0, 0]; const o = road.project(p[0], p[2], b.s, { s: b.s, d: b.d }); return Math.abs(o.s - b.s) < 60 ? [o.s, o.d, p[1] - road.height(o.s)] : [-1e4, 0, 0]; };
  const block = (b: Lot, cu: number, cv: number, w: number, l: number, y0: number, y1: number, kind: number, seed: number, tint: number[]): void => {
    const fh = kind === 0 ? 2.9 : kind === 1 ? 3.5 : kind === 3 ? 3.9 : 3.1;
    for (let f = 0; f < 4; f++) {
      const du = [0, 1, 0, -1][f], dv = [-1, 0, 1, 0][f], along = f % 2 ? l : w;
      const a = f === 0 ? [w / 2, -l / 2] : f === 1 ? [w / 2, l / 2] : f === 2 ? [-w / 2, l / 2] : [-w / 2, -l / 2];
      const e = f === 0 ? [-w / 2, -l / 2] : f === 1 ? [w / 2, -l / 2] : f === 2 ? [w / 2, l / 2] : [-w / 2, l / 2];
      const p = [at(b, cu + a[0], cv + a[1], y0), at(b, cu + e[0], cv + e[1], y0), at(b, cu + e[0], cv + e[1], y1), at(b, cu + a[0], cv + a[1], y1)];
      const n0 = at(b, du, dv, 0), n = [n0[0] - b.x, 0, n0[2] - b.z];
      walls.wall(p, n, [[0, y0], [along, y0], [along, y1], [0, y1]], [seed + f * 0.137, kind, fh, along], tint, p.map((q) => placed(b, q)), turn(b));
    }
    const top = [at(b, cu - w / 2, cv - l / 2, y1), at(b, cu - w / 2, cv + l / 2, y1), at(b, cu + w / 2, cv + l / 2, y1), at(b, cu + w / 2, cv - l / 2, y1)];
    walls.wall(top, [0, 1, 0], [[0, 0], [l, 0], [l, w], [0, w]], [seed, 9, fh, l], tint, top.map((q) => placed(b, q)), turn(b));
  };
  /** the four walls of a house from one of the pictures in fronts.ts */
  const pictured = (b: Lot, layer: number): void => {
    const [up, over, mw, mh] = FRONTS[layer], home = layer > 7, v = home ? 2 : Math.max(1, Math.round(b.h / (mh / up))); let from = 0;
    [[-b.w / 2, -b.l / 2], [b.w / 2, -b.l / 2], [b.w / 2, b.l / 2], [-b.w / 2, b.l / 2]].forEach((e, f, q) => {
      const a = q[(f + 1) % 4], du = [0, 1, 0, -1][f], dv = [-1, 0, 1, 0][f], along = f % 2 ? b.l : b.w, u = Math.max(1, Math.round(along / (mw / over))), n0 = at(b, du, dv, 0), p = [at(b, a[0], a[1], 0), at(b, e[0], e[1], 0), at(b, e[0], e[1], b.h), at(b, a[0], a[1], b.h)];
      const u0 = home ? f * 8 + 1 : from; from += u; fronts.wall(p, [n0[0] - b.x, 0, n0[2] - b.z], [[u0, 0], [u0 + u, 0], [u0 + u, v], [u0, v]], [b.seed, layer, over, up], [], p.map((c) => { const o = placed(b, c); return [o[0], o[1], Math.max(0, o[2])]; }), turn(b));
    });
  };
  /** a tiled roof with four slopes, the eaves standing out */
  const tiled = (b: Lot): void => {
    const long = b.l >= b.w, W = Math.min(b.w, b.l) / 2 + 0.55, L = Math.max(b.w, b.l) / 2 + 0.55, R = L - W, rise = W * 0.46, low = b.h - 0.15, P = (u: number, v: number, y: number): number[] => long ? at(b, u, v, y) : at(b, v, -u, y), run = Math.hypot(W, rise), data = (len: number): number[] => [0, b.seed, len, run], put = (p: number[][], n: number[], uv: number[][], len: number): void => { const o = P(n[0], n[2], 0), q = P(0, 0, 0); roofs.wall(p, [o[0] - q[0], n[1], o[2] - q[2]], uv, data(len), [], p.map((c) => placed(b, c)), turn(b)); }, nu = rise / run, ny = W / run;
    for (const k of [-1, 1]) {
      const a = P(k * W, k * L, low), c = P(k * W, -k * L, low), d = P(0, -k * R, low + rise), e = P(0, k * R, low + rise); put([a, c, d, e], [k * nu, ny, 0], [[0, 0], [2 * L, 0], [L + R, run], [L - R, run]], 2 * L);
      const g = P(-k * W, k * L, low), t = P(0, k * R, low + rise); put([g, a, t, t], [0, ny, k * nu], [[0, 0], [2 * W, 0], [W, run], [W, run]], 2 * W);
    }
    const u = [P(-W, -L, low), P(-W, L, low), P(W, L, low), P(W, -L, low)]; roofs.wall(u, [0, -1, 0], [[0, 0], [2 * L, 0], [2 * L, 2 * W], [0, 2 * W]], [2, b.seed, 1, 1], [], u.map((c) => placed(b, c)), turn(b));
  };
  const board = (b: Lot, p: number[][], n: number[], s: Sign, bright: number, seed: number): void => { const [u, v, w, h] = spot(s); ads.wall(p, n, [[u, v + h], [u + w, v + h], [u + w, v], [u, v]], [seed, bright, w, h], [1, 1, 1], p.map((q) => placed(b, q))); };

  if (road.length) lots.sort((p, q) => p.s - q.s); // along the road, so that a cut-off piece is one stretch of it
  for (const b of lots) {
    const tint = paint[Math.floor(b.seed * 97) % paint.length];
    if (b.kind === 4) { pictured(b, 8 + Math.floor(b.seed * 53) % 6); tiled(b); continue; }
    const photo = b.s >= 0 && b.kind < 3, luck = b.seed * 47 % 1;
    if (photo) { pictured(b, b.kind === 0 ? (luck < 0.5 ? 6 : 7) : b.h > 20 ? [1, 3, 4, 5, 6, 7, 2, 0][Math.floor(luck * 8)] : [6, 7, 2, 7, 6, 1, 3][Math.floor(luck * 7)]); block(b, 0, 0, b.w - 0.02, b.l - 0.02, b.h - 0.05, b.h, 8, b.seed, tint); } else block(b, 0, 0, b.w, b.l, 0, b.h, b.kind, b.seed, tint);
    if (b.kind === 3) { block(b, 0, 0, b.w * 0.6, b.l * 0.6, b.h, b.h + 5, 8, b.seed, tint); continue; }
    if (b.s < 0) { if (b.seed > 0.5) block(b, b.w * 0.2, b.l * 0.1, 5, 6, b.h, b.h + 3.2, 8, b.seed, tint); continue; }
    // parapet, stair house, tanks and coolers on the roof
    for (const [u, v, w, l] of [[0, -b.l / 2 + 0.1, b.w, 0.2], [0, b.l / 2 - 0.1, b.w, 0.2], [-b.w / 2 + 0.1, 0, 0.2, b.l], [b.w / 2 - 0.1, 0, 0.2, b.l]]) block(b, u, v, w, l, b.h, b.h + 1.1, 8, b.seed, tint);
    const r = new Rng(Math.floor(b.seed * 1e6));
    block(b, r.range(-0.2, 0.2) * b.w, r.range(-0.25, 0.25) * b.l, 3.4, 4.6, b.h, b.h + 3, 8, r.next(), tint);
    for (let i = 0; i < 5; i++) { const u = r.range(-0.38, 0.38) * b.w, v = r.range(-0.4, 0.4) * b.l, w = r.range(0.8, 2.2); block(b, u, v, w, r.range(0.8, 2.6), b.h + 0.3, b.h + r.range(1.1, 2.2), 7, r.next(), [0.34, 0.35, 0.35]); }
    // boards on the roof facing drivers, and signs down the front edge
    const deck = road.height(b.s), side = Math.sign(b.d), first = Math.abs(b.d) < road.edge(b.s) + 17;
    if (!first) continue;
    // things that stick out of the two walls a driver sees: balconies, ledges, coolers, pipes
    const lo = Math.max(3, deck - 9), hi = Math.min(b.h - 0.4, deck + 30), fh = b.kind === 0 ? b.h / Math.max(1, Math.round(b.h / 3.2)) : b.kind === 1 ? 3.5 : 3.1, grey = [0.3, 0.3, 0.29];
    for (const face of [0, 1]) {
      // face 0 looks at the road, face 1 back at the driver
      const long = face ? b.w : b.l, out = face ? b.l / 2 : -side * b.w / 2, way = face ? 1 : -side;
      const stick = (u: number, wide: number, deep: number, y0: number, y1: number, kind: number, t: number[], off = 0): void => { const v = out + way * (deep / 2 + off); if (face) block(b, u, v, wide, deep, y0, y1, kind, r.next(), t); else block(b, v, u, deep, wide, y0, y1, kind, r.next(), t); };
      if (!photo || b.kind === 0) for (let y = Math.ceil(lo / fh) * fh; y < hi - fh * 0.6; y += fh) {
        if (b.kind === 0 && !face) {
          stick(0, long, 1.15, y - 0.2, y, 8, tint); stick(0, long, 0.1, y, y + 1.12, 8, tint, 1.05); stick(0, long, 0.16, y + 1.12, y + 1.17, 8, grey, 1.02);
          const n = Math.max(1, Math.floor(long / 5.6)), w = long / n;
          for (let i = 0; i <= n; i++) stick(-long / 2 + i * w, 0.1, 1.1, y, y + fh - 0.2, 8, tint);
          for (let i = 0; i < n; i++) if (r.next() < 0.75) stick(-long / 2 + (i + r.range(0.62, 0.82)) * w, 0.8, 0.3, y + 0.08, y + 0.7, 7, grey, 0.25);
        } else if (b.kind === 1) { stick(0, long + 0.1, 0.14, y - 0.09, y + 0.09, 8, tint); if (b.seed > 0.4) stick(0, long, 0.09, y + 0.86, y + 0.95, 8, grey); }
        else if (b.kind === 2) {
          const n = Math.max(1, Math.floor(long / 3.2)), w = long / n;
          for (let i = 0; i < n; i++) { const u = -long / 2 + (i + 0.5) * w; stick(u, w - 1.55, 0.12, y + 0.86, y + 0.95, 8, grey); if (r.next() < 0.4) { stick(u + r.range(-0.3, 0.3), 0.8, 0.3, y + 0.16, y + 0.72, 7, grey, 0.08); stick(u + 0.55, 0.06, 0.06, y - fh * 0.5, y + 0.5, 8, grey, 0.02); } }
        }
      }
      for (let i = 0; i < 2 + (long > 14 ? 1 : 0); i++) stick(r.range(-0.47, 0.47) * long, 0.11, 0.11, lo - 3, hi, 8, r.next() < 0.5 ? grey : tint, 0.05);
      if (b.kind !== 0 && r.next() < 0.6) { const u = r.range(-0.3, 0.3) * long; stick(u, 0.55, 0.4, lo - 3, b.h + 0.9, 8, [0.36, 0.37, 0.37], 0.06); } // air duct
    }
    if (b.h > deck + 1 && b.h < deck + 17 && r.next() < neon) {
      const s = sheet.wide[Math.floor(r.next() * sheet.wide.length)], w = Math.min(b.w - 1, 11), h = w / 2, y = b.h + 1.6, v = b.l / 2 - 0.8;
      board(b, [at(b, -w / 2, v, y), at(b, w / 2, v, y), at(b, w / 2, v, y + h), at(b, -w / 2, v, y + h)], [-Math.sin(b.a), 0, Math.cos(b.a)], s, r.range(0.9, 1.7), r.next());
      block(b, 0, v - 0.35, w + 0.3, 0.5, y - 0.15, y + h + 0.15, 8, r.next(), [0.1, 0.1, 0.1]);
    }
    if (r.next() < neon * 1.14 && b.h > deck + 4 && Math.abs(b.d) - b.w / 2 - road.edge(b.s) > 1.95) {
      const s = sheet.tall[Math.floor(r.next() * sheet.tall.length)], h = 5.2, w = 1.25, y = Math.min(b.h - h - 0.4, deck + r.range(0.6, 5)), u0 = -side * (b.w / 2 + 0.15), u1 = u0 - side * w;
      const [a, c] = u0 < u1 ? [u0, u1] : [u1, u0], v = b.l / 2 - 0.5;
      board(b, [at(b, a, v, y), at(b, c, v, y), at(b, c, v, y + h), at(b, a, v, y + h)], [-Math.sin(b.a), 0, Math.cos(b.a)], s, r.range(1, 2), r.next());
      block(b, (a + c) / 2, v - 0.16, w + 0.08, 0.28, y - 0.06, y + h + 0.06, 8, r.next(), [0.12, 0.12, 0.12]);
    }
  }
  // near things first, so what they cover is never worked out
  const own = (b: Boxes, stuff: string): Raw[] => b.pos.length ? [b.raw(stuff, -1)].map((r) => { r.attrs.data = r.attrs.info; delete r.attrs.info; delete r.attrs.tint; return r; }) : [];
  return { meshes: [...(walls.pos.length ? [walls.raw('wall', -1)] : []), ...own(fronts, 'area-wall'), ...own(roofs, 'area-home'), ...(ads.pos.length ? [ads.raw('advert', -1)] : [])], lots };
}

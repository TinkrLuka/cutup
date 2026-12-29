import * as THREE from 'three/webgpu';
import { Fn, If, abs, attribute, cameraPosition, clamp, cos, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, mod, normalize, normalWorldGeometry, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } from 'three/tsl';
import type { Route } from '../sim/route.ts';
import type { RoadPoint } from '../sim/road.ts';
import { Rng } from '../sim/rng.ts';
import { cover, grime, hash, hash1, hazed, lampLight, map4, night, roadPlace, type N } from './night.ts';
import { spot, type Sign, type SignSheet } from './signs.ts';

// Buildings around the route. Walls are plain boxes; windows, the rooms behind them, balconies and stains are
// worked out per pixel. Kinds: 0 flats with open corridors, 1 offices, 2 small tiled blocks, 3 far towers.

export interface Lot { x: number; z: number; a: number; w: number; l: number; h: number; kind: number; seed: number; s: number; d: number }

export class Boxes {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; info: number[] = []; tint: number[] = []; place: number[] = []; lean: number[] = []; index: number[] = [];
  wall(p: number[][], n: number[], uv: number[][], info: number[], tint: number[], place: number[][], psi = 0): void {
    const o = this.pos.length / 3;
    for (let i = 0; i < 4; i++) { this.pos.push(...p[i]); this.nor.push(...n); this.uv.push(...uv[i]); this.info.push(...info); this.tint.push(...tint); this.place.push(...place[i]); this.lean.push(n[0] * Math.sin(psi) - n[2] * Math.cos(psi), n[0] * Math.cos(psi) + n[2] * Math.sin(psi), n[1]); }
    this.index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  mesh(m: THREE.Material): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    const put = (k: string, a: number[], n: number): void => { g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); };
    put('position', this.pos, 3); put('normal', this.nor, 3); put('uv', this.uv, 2); put('info', this.info, 4); put('tint', this.tint, 3); put('place', this.place, 3); put('lean', this.lean, 3);
    g.setIndex(this.index);
    const mesh = new THREE.Mesh(g, m); mesh.matrixAutoUpdate = false; return mesh;
  }
}

export interface City { group: THREE.Group; lots: Lot[] }

export interface Plot { seed: number; rows: [number, number][]; rings: number; far: boolean;
  /** keep every corner between the start and end line of the part, so neighbours never overlap */ fenced: boolean;
  /** houses already placed by the part itself */ own?: Lot[];
  /** ground that is taken: nothing is built there, and nothing is drawn for it */ taken?: Lot[];
  /** a street at ground level: its own houses stand there, so the rows behind start further out and leave the side streets open */ street?: { from: number; to: number; sides: [number, number][] } }

export function buildCity(road: Route, sheet: SignSheet, plot: Plot = { seed: 41, rows: [[road.parts.gate[0] + 70, road.parts.city[1]]], rings: 3, far: true, fenced: false }): City {
  const rng = new Rng(plot.seed), taken = plot.taken?.length ?? 0, lots: Lot[] = [...plot.taken ?? [], ...plot.own ?? []], pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  const path: { x: number; z: number; w: number; y: number; s: number }[] = [];
  for (let s = 0; s < road.length; s += 3) { road.at(s, pt); path.push({ x: pt.x, z: pt.z, w: road.edge(s), y: road.height(s), s }); }

  const inside = (b: Lot, x: number, z: number, grow: number): boolean => {
    const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a);
    return Math.abs(dx * c + dz * s) < b.w / 2 + grow && Math.abs(-dx * s + dz * c) < b.l / 2 + grow;
  };
  const tail: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }; road.at(road.length, tail);
  const free = (b: Lot): boolean => {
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

  // first row along the raised road, close enough to touch from a balcony
  for (const [from, to] of plot.rows) for (const side of [-1, 1]) {
    for (let s = from; s < to;) {
      const l = rng.range(9, 24), w = rng.range(11, 19), y = road.height(s), half = road.edge(s);
      const tall = rng.next(), h = Math.max(8, y + (tall < 0.3 ? rng.range(-7, 2) : tall < 0.8 ? rng.range(5, 19) : rng.range(20, 44)));
      if (plot.street && s + l > plot.street.from - 4 && s < plot.street.to + 4) { s += l; continue; }
      const gap = rng.range(2.4, 6) + (rng.next() < 0.14 ? 9 : 0);
      add(s + l / 2, side * (half + gap + w / 2), w, l, h, h > 46 ? 1 : rng.next() < 0.45 ? 0 : rng.next() < 0.55 ? 2 : 1, rng.range(-0.05, 0.05));
      s += l + (rng.next() < 0.22 ? rng.range(4, 12) : rng.range(0.3, 1.4));
    }
  }
  // second and third rows
  for (const [from, to] of plot.rows) for (let ring = 0; ring < plot.rings; ring++) for (const side of [-1, 1]) for (let s = from; s < to; s += rng.range(17, 30)) {
    const w = rng.range(14, 26), l = rng.range(14, 28), half = road.edge(s) + (plot.street && s > plot.street.from - 16 && s < plot.street.to + 16 ? 13 : 0);
    if (plot.street?.sides.some(([a, b]) => s + l * 0.65 > a && s - l * 0.65 < b)) continue;
    add(s, side * (half + 32 + ring * 34 + rng.range(-6, 9)), w, l, rng.next() < 0.25 ? rng.range(38, 74) : rng.range(12, 38), rng.next() < 0.5 ? 1 : 0, rng.range(-0.3, 0.3));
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

  return dress(road, lots.slice(taken), sheet);
}

/** Towers all around, far enough away that they may travel with you. */
export function skyline(road: Route, sheet: SignSheet): City {
  const rng = new Rng(23), lots: Lot[] = [];
  for (let i = 0; i < 330; i++) {
    const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.range(0.2, 1)) * 980, high = Math.max(0, Math.sin(a * 2 + 0.7)) ** 3, h = rng.next() < 0.08 + high * 0.5 ? rng.range(70, 100 + high * 120) : rng.range(18, 52);
    lots.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, a: rng.range(-0.4, 0.4), w: rng.range(20, 38), l: rng.range(20, 38), h, kind: h > 60 ? 3 : 1, seed: rng.next(), s: -1e4, d: 0 });
  }
  return dress(road, lots, sheet);
}

function dress(road: Route, lots: Lot[], sheet: SignSheet): City {
  const pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  const walls = new Boxes(), ads = new Boxes();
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
  const board = (b: Lot, p: number[][], n: number[], s: Sign, bright: number, seed: number): void => { const [u, v, w, h] = spot(s); ads.wall(p, n, [[u, v + h], [u + w, v + h], [u + w, v], [u, v]], [seed, bright, w, h], [1, 1, 1], p.map((q) => placed(b, q))); };

  for (const b of lots) {
    const tint = paint[Math.floor(b.seed * 97) % paint.length];
    block(b, 0, 0, b.w, b.l, 0, b.h, b.kind, b.seed, tint);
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
    const lo = Math.max(3, deck - 9), hi = Math.min(b.h - 0.4, deck + 30), fh = b.kind === 0 ? 2.9 : b.kind === 1 ? 3.5 : 3.1, grey = [0.3, 0.3, 0.29];
    for (const face of [0, 1]) {
      // face 0 looks at the road, face 1 back at the driver
      const long = face ? b.w : b.l, out = face ? b.l / 2 : -side * b.w / 2, way = face ? 1 : -side;
      const stick = (u: number, wide: number, deep: number, y0: number, y1: number, kind: number, t: number[], off = 0): void => { const v = out + way * (deep / 2 + off); if (face) block(b, u, v, wide, deep, y0, y1, kind, r.next(), t); else block(b, v, u, deep, wide, y0, y1, kind, r.next(), t); };
      for (let y = Math.ceil(lo / fh) * fh; y < hi - fh * 0.6; y += fh) {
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
    if (b.h > deck + 1 && b.h < deck + 17 && r.next() < 0.3) {
      const s = sheet.wide[Math.floor(r.next() * sheet.wide.length)], w = Math.min(b.w - 1, 11), h = w / 2, y = b.h + 1.6, v = b.l / 2 - 0.8;
      board(b, [at(b, -w / 2, v, y), at(b, w / 2, v, y), at(b, w / 2, v, y + h), at(b, -w / 2, v, y + h)], [-Math.sin(b.a), 0, Math.cos(b.a)], s, r.range(0.9, 1.7), r.next());
      block(b, 0, v - 0.35, w + 0.3, 0.5, y - 0.15, y + h + 0.15, 8, r.next(), [0.1, 0.1, 0.1]);
    }
    if (r.next() < 0.34 && b.h > deck + 4) {
      const s = sheet.tall[Math.floor(r.next() * sheet.tall.length)], h = 5.2, w = 1.25, y = Math.min(b.h - h - 0.4, deck + r.range(0.6, 5)), u0 = -side * (b.w / 2 + 0.15), u1 = u0 - side * w;
      const [a, c] = u0 < u1 ? [u0, u1] : [u1, u0], v = b.l / 2 - 0.5;
      board(b, [at(b, a, v, y), at(b, c, v, y), at(b, c, v, y + h), at(b, a, v, y + h)], [-Math.sin(b.a), 0, Math.cos(b.a)], s, r.range(1, 2), r.next());
      block(b, (a + c) / 2, v - 0.16, w + 0.08, 0.28, y - 0.06, y + h + 0.06, 8, r.next(), [0.12, 0.12, 0.12]);
    }
  }
  const group = new THREE.Group();
  looks ??= { wall: facade(), ad: advert(sheet.texture) };
  group.add(walls.mesh(looks.wall)); if (ads.pos.length) group.add(ads.mesh(looks.ad));
  return { group, lots };
}

/** the wall shader, for houses built elsewhere */
export const wallLook = (sheet: SignSheet): THREE.Material => (looks ??= { wall: facade(), ad: advert(sheet.texture) }).wall;
let looks: { wall: THREE.Material; ad: THREE.Material } | null = null;

function advert(t: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const i: N = attribute('info', 'vec4'), u: N = attribute('uv', 'vec2');
    const c: N = (texture(t, u) as N).rgb;
    // tubes behind the plastic: uneven, a little darker at the rim
    const tubes: N = sin(u.y.mul(1400)).mul(0.03).add(0.97), old: N = map4(grime.wear, u.mul(3)).w.mul(0.25).add(0.8);
    return hazed(c.mul(0.92).add(0.012).mul(i.y).mul(1.05).mul(tubes).mul(old));
  })() as N;
  return m;
}

function facade(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const info: N = attribute('info', 'vec4') as N, seed: N = floor(info.x.mul(4096).add(0.5)).div(4096), kind: N = info.y, fh: N = info.z, wide: N = info.w, uv: N = attribute('uv', 'vec2').toVar();
    const nor: N = normalWorldGeometry, own: N = attribute('place', 'vec3'), at: N = roadPlace(), tint: N = attribute('tint', 'vec3');
    const toEye: N = cameraPosition.sub(positionWorld), dist: N = toEye.length(), eye: N = toEye.div(dist);
    const roof: N = step(8.5, kind), plain: N = step(6.5, kind);
    const wu: N = max(fwidth(uv.x), 0.002), wv: N = max(fwidth(uv.y), 0.002);
    const a: N = map4(grime.concrete, vec2(uv.x, uv.y.negate()).div(6).add(seed)).toVar(), b: N = map4(grime.wear, uv.div(19).add(seed.mul(7))).toVar();

    // light on the wall: street glow from below, sky glow from above, and the lamps of the raised road
    const glowUp: N = exp(positionWorld.y.max(0).mul(-0.06)).mul(0.24).add(0.012);
    const side3: N = vec3(nor.x, nor.z, nor.y); void side3;
    const toRoad: N = vec3(0, at.y.greaterThan(0).select(float(-0.96), float(0.96)), 0.28);
    const lamps: N = vec3(0).toVar();
    If(own.x.greaterThan(-5000), () => { lamps.assign(lampLight(at, mix(attribute('lean', 'vec3') as N, normalize(toRoad), 0.12))); });
    const light: N = vec3(1, 0.72, 0.47).mul(glowUp).add(vec3(0.007, 0.008, 0.013)).add(lamps).toVar();

    const tiles: N = max(cover(abs(mod(uv.x, 0.24).sub(0.12)), 0.006, wu), cover(abs(mod(uv.y, 0.07).sub(0.035)), 0.004, wv)).mul(smoothstep(0.05, 0.01, wv));
    let wall: N = tint.mul(a.x.mul(0.35).add(b.y.mul(0.3)).add(0.55)).mul(float(1).sub(smoothstep(0.45, 1, a.y.mul(0.5).add(b.z.mul(0.6))).mul(fract(seed.mul(17)).mul(0.55))));
    wall = wall.mul(float(1).sub(tiles.mul(kind.greaterThan(1.5).select(float(0.35), float(0)))));

    // roof machines: grilles, seams and a round fan
    const box: N = step(6.5, kind).mul(step(kind, 7.5)), slat: N = smoothstep(0.3, 0.7, abs(fract(uv.y.mul(16)).sub(0.5)).mul(2));
    const slats: N = mix(slat, float(0.5), smoothstep(0.02, 0.06, wv));
    wall = mix(wall, vec3(0.2, 0.205, 0.2).mul(slats.mul(0.75).add(0.2)).mul(b.y.mul(0.6).add(0.4)), box);
    wall = wall.mul(mix(float(1), float(0.62), step(7.5, kind).mul(step(kind, 8.5))));

    // window grid
    const cw: N = kind.lessThan(0.5).select(float(5.6), kind.lessThan(1.5).select(float(1.5).add(fract(seed.mul(31)).mul(1.6)), kind.lessThan(2.5).select(float(3.2), float(1.7))));
    const cols: N = max(floor(wide.div(cw)), 1), step1: N = wide.div(cols), col: N = floor(uv.x.div(step1)), row: N = floor(uv.y.div(fh));
    const x: N = uv.x.sub(col.mul(step1)), y: N = uv.y.sub(row.mul(fh));
    const wx: N = kind.lessThan(0.5).select(float(0.3), kind.lessThan(1.5).select(float(0.07), kind.lessThan(2.5).select(float(0.85), float(0.1))));
    const y0: N = kind.lessThan(0.5).select(float(0.05), kind.greaterThan(2.5).select(float(0.5), float(0.95))), y1: N = fh.sub(kind.lessThan(0.5).select(float(0.75), float(0.55)));
    const ox: N = min(x.sub(wx), step1.sub(wx).sub(x)), oy: N = min(y.sub(y0), y1.sub(y));
    const hole: N = clamp(ox.div(wu).add(0.5), 0, 1).mul(clamp(oy.div(wv).add(0.5), 0, 1)).mul(float(1).sub(plain));
    const frame: N = float(1).sub(smoothstep(0.035, 0.05, min(min(ox, oy), abs(x.sub(step1.mul(0.5))).add(kind.lessThan(2.5).select(float(0), float(9))))));

    // who is home
    const id: N = hash(vec2(col.add(seed.mul(91)), row.add(seed.mul(53)))), id2: N = fract(id.mul(97.3)), id3: N = fract(id.mul(531.7));
    const floorOn: N = hash1(row.add(seed.mul(211)));
    const much: N = kind.lessThan(0.5).select(float(0.42), kind.lessThan(1.5).select(floorOn.greaterThan(0.72).select(float(0.8), float(0.1)), kind.lessThan(2.5).select(float(0.3), floorOn.greaterThan(0.6).select(float(0.7), float(0.12)))));
    const on: N = step(id, much);

    // the room behind the glass: follow the view ray to its back wall, side walls, floor or ceiling
    const across: N = normalize(cross(vec3(0, 1, 0), nor)), rx: N = dot(eye.negate(), across), ry: N = eye.y.negate(), rz: N = max(dot(eye, nor), 0.02);
    const deep: N = float(4.2);
    const q: N = vec2(x, y), dir: N = vec2(rx, ry).div(rz);
    const tx: N = dir.x.greaterThan(0).select(step1.sub(q.x), q.x).div(max(abs(dir.x), 1e-3)), ty: N = dir.y.greaterThan(0).select(fh.sub(0.3).sub(q.y), q.y).div(max(abs(dir.y), 1e-3));
    const t: N = min(min(tx, ty), deep), hit0: N = q.add(dir.mul(t)), hit: N = vec2(clamp(hit0.x, 0.03, step1.sub(0.03)), hit0.y);
    const ceil: N = step(ty, min(tx, deep)).mul(step(0, dir.y)), ground: N = step(ty, min(tx, deep)).mul(step(dir.y, 0));
    const strip: N = smoothstep(0.16, 0.1, abs(mod(t, 1.9).sub(0.95))).mul(ceil).mul(kind.lessThan(0.5).select(float(0), float(1)));
    const shelf: N = hash(vec2(floor(hit.x.mul(1.3)), 3).add(id.mul(77)));
    // furniture: darker lumps along the back wall, taller here and shorter there
    const tall: N = hash1(floor(hit.x.mul(1.3)).add(id.mul(77))).mul(1.5).add(0.5), lump: N = smoothstep(tall.add(0.05), tall.sub(0.05), hit.y).mul(float(1).sub(ceil));
    let room: N = mix(vec3(0.34, 0.32, 0.28), vec3(0.11, 0.09, 0.07).mul(shelf.mul(0.5).add(0.6)), lump);
    room = room.mul(float(1).sub(ground.mul(0.6))).mul(float(1).sub(t.div(deep).mul(0.35))).add(strip.mul(14));
    const warm: N = kind.lessThan(0.5).select(mix(vec3(1, 0.7, 0.4), vec3(1, 0.86, 0.68), id2), mix(vec3(0.86, 0.95, 1), vec3(1, 0.9, 0.74), step(0.62, id2)));
    // curtains and blinds
    // offices let blinds down to any height, flats draw their curtains or leave a gap
    const down: N = step(y1.sub(fract(id.mul(977)).mul(1.5).mul(step(0.35, id3)).mul(y1.sub(y0))), y), part: N = step(abs(x.sub(step1.mul(fract(id.mul(613))))), 0.35);
    const drawn: N = kind.greaterThan(0.5).and(kind.lessThan(1.5)).select(down, step(0.35, id3).mul(float(1).sub(part.mul(step(0.7, id2)))));
    const fold: N = sin(x.mul(id3.mul(30).add(24)).add(sin(x.mul(9).add(id.mul(20))).mul(1.6))).mul(0.07).add(0.8).mul(mix(float(0.55), float(1), smoothstep(0, 2.2, y)));
    const cloth: N = mix(vec3(0.5, 0.42, 0.33), vec3(0.42, 0.44, 0.4), id2).mul(fold);
    const far: N = smoothstep(0.35, 1.2, wu); // a window only a pixel or two wide: use its average
    const inner: N = mix(mix(room, cloth.mul(0.7), drawn), vec3(0.36, 0.34, 0.3), far).mul(warm).mul(fract(id.mul(389)).pow(2.4).mul(2.7).add(0.14)).mul(1.1);
    // dark glass mirrors the orange city glow
    const rr: N = vec3(eye.negate()).add(nor.mul(rz.mul(2))), az: N = rr.x.atan(rr.z).mul(70), el: N = rr.y.mul(95), cell2: N = hash(vec2(floor(az), floor(el)));
    const others: N = step(0.86, cell2).mul(smoothstep(0.5, 0.3, abs(fract(az).sub(0.5)))).mul(smoothstep(0.5, 0.25, abs(fract(el).sub(0.5)))).mul(smoothstep(0.42, 0.1, rr.y)).mul(smoothstep(0.4, 0.05, wu)).mul(vec3(1, 0.85, 0.62)).mul(cell2.sub(0.86).mul(0.9));
    const refl: N = mix(vec3(0.016, 0.018, 0.026), vec3(0.075, 0.053, 0.04), smoothstep(0.35, -0.2, rr.y)).add(others.mul(0)).mul(float(1).sub(rz).pow(3).mul(1.6).add(0.35)).mul(id2.mul(0.7).add(0.6));
    const pane: N = mix(refl, inner, on.mul(0.94)).add(refl.mul(0.4)).mul(float(1).sub(frame.mul(0.88)));

    // flats: an open corridor on every floor with a parapet, a lamp per door
    const flat: N = step(kind, 0.5);
    const rail: N = step(y, 1.15).mul(step(0.12, y)), slab: N = step(fh.sub(0.28), y);
    const tube: N = exp(x.sub(step1.mul(0.5)).pow(2).mul(-0.32)).mul(smoothstep(0.2, 2.5, y)).mul(step(0.12, id2)).mul(0.5).add(0.02);
    const corridorTone: N = fract(seed.mul(77)).greaterThan(0.5).select(vec3(0.86, 0.95, 0.9), vec3(1, 0.8, 0.55));
    const recess: N = mix(vec3(0.3, 0.29, 0.27).mul(tube).mul(corridorTone), pane.mul(0.8), hole.mul(0.55).mul(step(0.62, id3)));
    const door: N = cover(abs(x.sub(step1.mul(0.24))), 0.45, wu).mul(step(y, 2.1));
    const deepWall: N = mix(recess, vec3(0.1, 0.09, 0.09).mul(tube).mul(corridorTone), door);
    const bars: N = fract(seed.mul(41)).greaterThan(0.55).select(mix(cover(abs(mod(x, 0.13).sub(0.065)), 0.016, wu), float(0.3), smoothstep(0.04, 0.12, wu)), float(1));
    const flats: N = mix(deepWall, wall.mul(light).add(wall.mul(tube).mul(0.05)), max(rail.mul(bars), slab));

    const grid: N = mix(wall.mul(light), pane, hole);
    let col1: N = mix(mix(grid, flats, flat.mul(float(1).sub(plain))), wall.mul(light), plain);
    // roofs are dark, with the glow of the streets on their edges
    col1 = mix(col1, vec3(0.05, 0.05, 0.052).mul(light.add(0.012)).mul(b.y.add(0.4)), roof);
    // tall towers: red aircraft lamps are separate; here a soft dark top
    return hazed(col1);
  })() as N;
  void cos; void night;
  return m;
}

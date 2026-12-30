import type { Route } from '../sim/route.ts';
import { Rng } from '../sim/rng.ts';
import { MAST } from './measures.ts';
import { raw, type Raw } from './raw.ts';
import { Shape } from './shape.ts';

// The bay road: a container port at night. Every quay is straight and has its own axes: x along it, y up from its
// ground, z across, away from the road. Containers near the road, cranes at the far edge, a ship moored behind them.

type V = [number, number, number];
/** what a face shows, see harbour.ts */
const WALL = 0, DOOR = 1, STEEL = 2, GROUND = 3, CABIN = 4, HULL = 5, GLASS = 6;
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k], add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a: V, b: V): V => add(a, mul(b, -1));
const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], long = (a: V): number => Math.hypot(...a), unit = (a: V): V => mul(a, 1 / (long(a) || 1));

/** Collects faces in the axes of one quay after the other. Every corner keeps its place there, for the flood lights. */
class Yard {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private info: number[] = []; private tint: number[] = []; private spot: number[] = []; private axis: number[] = []; private index: number[] = [];
  private x = 0; private y = 0; private z = 0; private c = 1; private s = 0; private side = 1;
  /** start a new quay: its middle, its direction, height of its ground, and which side of the road it is on */
  stand(x: number, y: number, z: number, psi: number, side: number): void { this.x = x; this.y = y; this.z = z; this.s = Math.sin(psi); this.c = Math.cos(psi); this.side = side; }
  world(p: V): V { const a = p[2] * this.side; return [this.x + this.s * p[0] + this.c * a, this.y + p[1], this.z - this.c * p[0] + this.s * a]; }
  /** p in order around the face. wide, tall: its size, for the shader. Left of the road all is mirrored, so u is turned back there: names must read the right way */
  face(p: V[], uv: [number, number][], kind: number, seed: number, wide: number, tall: number, tint: number[], n: V = unit(cross(sub(p[1], p[0]), sub(p[3], p[0])))): void {
    const o = this.pos.length / 3, a = n[2] * this.side;
    p.forEach((q, i) => { this.pos.push(...this.world(q)); this.nor.push(this.s * n[0] + this.c * a, n[1], -this.c * n[0] + this.s * a); this.uv.push(this.side < 0 && kind < GLASS ? wide - uv[i][0] : uv[i][0], uv[i][1]); this.info.push(kind, seed, wide, tall); this.tint.push(tint[0], tint[1], tint[2]); this.spot.push(...q); this.axis.push(...n); });
    this.index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** upright box. at: middle of its bottom. kinds: long sides, ends, top */
  box(at: V, lx: number, ly: number, lz: number, kind: number, tint: number[], seed = 0, ends = kind, top = kind): void {
    const [x, y, z] = at, a = lx / 2, b = lz / 2, side = (p: V[], n: V, w: number, k: number): void => this.face(p, [[0, 0], [w, 0], [w, ly], [0, ly]], k, seed, w, ly, tint, n);
    side([[x + a, y, z - b], [x - a, y, z - b], [x - a, y + ly, z - b], [x + a, y + ly, z - b]], [0, 0, -1], lx, kind); side([[x - a, y, z + b], [x + a, y, z + b], [x + a, y + ly, z + b], [x - a, y + ly, z + b]], [0, 0, 1], lx, kind);
    side([[x - a, y, z - b], [x - a, y, z + b], [x - a, y + ly, z + b], [x - a, y + ly, z - b]], [-1, 0, 0], lz, ends); side([[x + a, y, z + b], [x + a, y, z - b], [x + a, y + ly, z - b], [x + a, y + ly, z + b]], [1, 0, 0], lz, kind === WALL ? WALL : ends);
    this.face([[x - a, y + ly, z - b], [x - a, y + ly, z + b], [x + a, y + ly, z + b], [x + a, y + ly, z - b]], [[0, 0], [0, lz], [lx, lz], [lx, 0]], top, seed, lx, lz, tint, [0, 1, 0]);
    if (y > 0.4) this.face([[x - a, y, z + b], [x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b]], [[0, 0], [0, lz], [lx, lz], [lx, 0]], kind === WALL ? STEEL : kind, seed, lx, lz, tint, [0, -1, 0]);
  }
  /** a hollow steel beam between two spots, w wide and h high */
  beam(a: V, b: V, w: number, h: number, tint: number[], seed = 0.5): void {
    const d = unit(sub(b, a)), r = unit(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), u = cross(d, r), l = long(sub(b, a));
    for (const [n, t, off, wide] of [[r, u, w / 2, h], [mul(r, -1), u, w / 2, h], [u, r, h / 2, w], [mul(u, -1), r, h / 2, w]] as [V, V, number, number][]) {
      const m = mul(n, off), e = mul(t, wide / 2); this.face([add(add(a, m), mul(e, -1)), add(add(b, m), mul(e, -1)), add(add(b, m), e), add(add(a, m), e)], [[0, 0], [l, 0], [l, wide], [0, wide]], STEEL, seed, l, wide, tint, n);
    }
    for (const [q, n] of [[a, mul(d, -1)], [b, d]] as [V, V][]) { const e = mul(r, w / 2), f = mul(u, h / 2); this.face([add(add(q, mul(e, -1)), mul(f, -1)), add(add(q, e), mul(f, -1)), add(add(q, e), f), add(add(q, mul(e, -1)), f)], [[0, 0], [w, 0], [w, h], [0, h]], STEEL, seed, w, h, tint, n); }
  }
  /** a round bar */
  bar(a: V, b: V, r: number, tint: number[], sides = 8, seed = 0.5): void {
    const d = unit(sub(b, a)), e = unit(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), f = cross(d, e), l = long(sub(b, a)), at = (i: number): V => { const t = i / sides * Math.PI * 2; return add(mul(e, Math.cos(t)), mul(f, Math.sin(t))); };
    for (let i = 0; i < sides; i++) { const m = at(i), n = at(i + 1); this.face([add(a, mul(m, r)), add(a, mul(n, r)), add(b, mul(n, r)), add(b, mul(m, r))], [[0, 0], [0, r], [l, r], [l, 0]], STEEL, seed, l, r, tint, at(i + 0.5)); }
  }
  raw(): Raw { return raw('yard', -1, this.index, { position: [this.pos, 3], normal: [this.nor, 3], uv: [this.uv, 2], info: [this.info, 4], tint: [this.tint, 3], spot: [this.spot, 3], axis: [this.axis, 3] }); }
}

const RED = [1, 0.03, 0.02], COLD = [0.86, 0.95, 1], WARM = [1, 0.84, 0.6];
/** container colours as they really are: faded reds, blues, greens, greys, a little orange */
const PAINT = [[0.25, 0.05, 0.035], [0.3, 0.075, 0.045], [0.035, 0.085, 0.2], [0.05, 0.13, 0.24], [0.04, 0.12, 0.09], [0.33, 0.33, 0.31], [0.42, 0.41, 0.37], [0.38, 0.14, 0.03], [0.12, 0.13, 0.14], [0.2, 0.04, 0.09]];
const YELLOW = [0.55, 0.33, 0.02], DARK = [0.035, 0.036, 0.04], GREY = [0.3, 0.31, 0.32];

export function harbour(route: Route, side: number, seed: number, c: Shape, l: Shape, keep: (s: Shape, stuff: string, order: number) => void, out: Raw[], far: number[][]): void {
  const a = 40, b = route.length - 40, water = new Shape(route), rng = new Rng(seed ^ 0x5eaf), yard = new Yard(), lamps = new Yard();
  const down = (s: number, d: number): number => -route.height(s) - route.bank(s) * d; // ground level, seen from the road
  const row = [16, 60, 140, 260, 420].map((d) => d * side).sort((p, q) => p - q);
  water.sweep(a, b, 12, (s) => row.map((d) => [d, down(s, d) + 0.05] as [number, number]));
  keep(water, 'water', -2);
  for (const s of [a, b]) c.box(s, side * 218, down(s, 0) - 0.5, 3, 404, 3.2);
  // the bank right below the road, with a row of lamps
  c.sweep(a, b, 6, (s) => side > 0 ? [[7.5, down(s, 7.5) + 2.4], [16, down(s, 16) + 2.4], [16.4, down(s, 16) - 0.4]] : [[-16.4, down(s, -16) - 0.4], [-16, down(s, -16) + 2.4], [-7.5, down(s, -7.5) + 2.4]]);
  for (let s = a + 12; s < b; s += 26) { const d = side * 14.6, h = down(s, d) + 2.4; c.box(s, d, h, 0.14, 0.14, 4.2); l.box(s, d, h + 4.2, 0.42, 0.42, 0.24, [...WARM, 12]); far.push([...l.world(s, d, h + 4.4), ...WARM, 2.6]); }
  const glow = (p: V, t: number[], size: number): void => { far.push([...yard.world(p), ...t, size]); };
  /** a lamp you can see: its face shines */
  const lit = (p: V, x: number, y: number, z: number, t: number[], strong: number): void => { lamps.box(p, x, y, z, GLASS, t, strong); };
  const some = <T>(list: T[]): T => list[Math.floor(rng.next() * list.length)];

  const container = (x: number, y: number, z: number, len: number, paint = some(PAINT)): void => {
    const f = rng.range(0.8, 1.15); yard.box([x, y, z], len, 2.59, 2.44, WALL, paint.map((v) => v * f), rng.next(), DOOR, STEEL);
  };
  /** a block of stacks: bays along x, rows along z. Neighbours are about as high as each other, as in a real yard. */
  const block = (x0: number, x1: number, z0: number, rows: number, high: number, y = 0): void => {
    for (let x = x0; x + 12.2 <= x1; x += 12.75) {
      const bay = rng.range(0.45, 1.05) * high, small = rng.next() < 0.22;
      for (let r = 0; r < rows; r++) {
        const n = Math.max(0, Math.min(high, Math.round(bay + rng.range(-1.1, 0.9)))), same = rng.next() < 0.35 ? some(PAINT) : undefined;
        for (let i = 0; i < n; i++) if (small) { container(x + 3.03, y + i * 2.6, z0 + r * 2.56, 6.06, same); container(x + 9.17, y + i * 2.6, z0 + r * 2.56, 6.06, same); } else container(x + 6.1 + rng.range(-0.05, 0.05), y + i * 2.6, z0 + r * 2.56 + rng.range(-0.03, 0.03), 12.19, same);
      }
    }
  };

  /** Ship to shore crane. x: along the quay, z: its rail on the land side. up: arm raised. */
  const crane = (x: number, z: number, paint: number[], band: number[], up: boolean): void => {
    const g = 9, deep = 22, high = 33, w = z + deep, top = high + 3.4, S = 0.5 + rng.next() * 0.4;
    for (const k of [-1, 1]) {
      const q = x + k * g;
      for (const r of [z, w]) {
        yard.beam([q, 3.4, r], [q, high, r], 1.35, 1.7, paint, S); yard.box([q, high - 0.4, r], 2, 0.8, 2.3, STEEL, paint, S);
        // the wheels it rolls on: two trucks of four under every leg
        for (const o of [-2.1, 2.1]) { yard.beam([q + o - 1.6, 1.35, r], [q + o + 1.6, 1.35, r], 0.7, 0.75, band, S); for (const i of [-1.1, -0.35, 0.4, 1.15]) yard.bar([q + o + i, 0.42, r - 0.3], [q + o + i, 0.42, r + 0.3], 0.4, DARK, 12); }
        yard.beam([q - 2.7, 2.1, r], [q + 2.7, 2.1, r], 0.9, 0.7, band, S); yard.box([q, 2.4, r], 1.7, 1.1, 1.9, STEEL, band, S);
        yard.box([q + k * 1.15, 1.2, r], 0.35, 1.3, 1.2, STEEL, YELLOW); // bumper
      }
      // side frame: tie beam, top beam, two long braces with plates at their ends
      yard.beam([q, 13.4, z], [q, 13.4, w], 1.15, 1.7, paint, S); yard.beam([q, high - 1, z], [q, high - 1, w], 1.2, 1.8, paint, S);
      yard.bar([q, 14, z + 0.6], [q, high - 1.8, w - 0.8], 0.36, paint, 12, S); for (const [y, r] of [[14.6, z + 1.2], [high - 2.6, w - 1.5]]) yard.beam([q, y - 1, r], [q, y + 1, r], 0.12, 2, paint, S);
      yard.beam([q, 14.25, z], [q, 14.25, w], 0.9, 0.06, GREY); for (const o of [-0.5, 0.5]) rail([q + o, 14.3, z], [q + o, 14.3, w], paint);
    }
    for (const r of [z, w]) { yard.beam([x - g, 13.4, r], [x + g, 13.4, r], 1.1, 1.6, paint, S); yard.beam([x - g, high - 1, r], [x + g, high - 1, r], 1.2, 1.9, paint, S); }
    // a nameplate on the beam that faces the road
    yard.box([x, 12.75, z - 0.72], 9, 1.35, 0.12, CABIN, [0.42, 0.42, 0.4], 0.77);
    // stairs that go back and forth up one leg, and the lift beside it
    for (let y = 0.2, i = 0; y < high - 3; y += 3.9, i++) { const p = i % 2 ? 1 : -1, r = z - 2; yard.beam([x - g - p * 2.1, y, r], [x - g + p * 2.1, y + 3.9, r], 0.85, 0.14, GREY); yard.box([x - g + p * 2.8, y + 3.82, r], 1.5, 0.08, 1.9, STEEL, GREY); rail([x - g - p * 2.1, y, r - 0.45], [x - g + p * 2.1, y + 3.9, r - 0.45], YELLOW); rail([x - g + p * 2.1, y + 3.9, r - 0.95], [x - g + p * 3.5, y + 3.9, r - 0.95], YELLOW); }
    yard.box([x + g, 3.4, z - 1.75], 1.7, high - 5, 1.5, STEEL, GREY, 0.3);
    // two girders over the quay, the arm over the ship
    const back = z - 17, hinge = w + 3.2, reach = 45, t = up ? 1.36 : 0, tip = (q: number, y: number, d: number): V => [q, top + y * Math.cos(t) + d * Math.sin(t), hinge + d * Math.cos(t) - y * Math.sin(t)];
    const apex: V = [x, top + 24, w - 2.5];
    for (const k of [-1, 1]) {
      const q = x + k * 3.1;
      yard.beam([q, top, back], [q, top, hinge - 0.4], 1.05, 2.1, paint, S);
      for (let i = 0; i < 6; i++) yard.beam(tip(q, 0, 0.2 + i * reach / 6), tip(q, 0, 0.2 + (i + 1) * reach / 6), 0.95, i > 3 ? 1.6 : 1.9, i === 5 ? band : paint, S);
      // walkway with a handrail outside each girder
      yard.beam([q + k * 1.05, top - 0.2, back], [q + k * 1.05, top - 0.2, hinge], 0.95, 0.07, GREY); rail([q + k * 1.5, top - 0.16, back], [q + k * 1.5, top - 0.16, hinge], YELLOW);
      yard.beam(tip(q + k * 0.95, -0.2, 0.4), tip(q + k * 0.95, -0.2, reach), 0.85, 0.07, GREY); rail(tip(q + k * 1.35, -0.16, 0.4), tip(q + k * 1.35, -0.16, reach), YELLOW, !up);
      // the frame on top and everything that hangs from it
      yard.beam([q + k * 2.2, high, w], [x + k * 1.5, apex[1], apex[2]], 0.75, 0.95, paint, S); yard.beam([q + k * 1.2, top + 1, z + 2], [x + k * 1.5, apex[1] - 0.4, apex[2] - 0.4], 0.5, 0.55, paint, S);
      yard.beam([x + k * 1.5, apex[1] - 0.2, apex[2]], [q, top + 1, back + 3], 0.16, 0.34, paint, S);
      for (const d of [19, 40]) { const e = tip(q, 1, d), m = up ? add(mul(add([x + k * 1.5, apex[1], apex[2]], e), 0.5), [0, 1.5, 6]) : e; if (up) { yard.beam([x + k * 1.5, apex[1], apex[2]], m, 0.13, 0.28, paint, S); yard.beam(m, e, 0.13, 0.28, paint, S); } else yard.beam([x + k * 1.5, apex[1], apex[2]], e, 0.13, 0.28, paint, S); }
    }
    for (let d = 3; d < reach; d += 7) yard.beam(tip(x - 3.1, 0.4, d), tip(x + 3.1, 0.4, d), 0.4, 0.5, paint, S); yard.beam(tip(x - 3.6, 0, reach), tip(x + 3.6, 0, reach), 0.7, 1.4, band, S);
    for (let r = back; r < hinge; r += 7.5) yard.beam([x - 3.1, top - 0.5, r], [x + 3.1, top - 0.5, r], 0.4, 0.5, paint, S);
    yard.beam([x - 2, apex[1], apex[2]], [x + 2, apex[1], apex[2]], 1, 1.2, paint, S); for (const o of [-0.8, 0.8]) yard.bar([x + o, apex[1] + 1, apex[2] - 0.2], [x + o, apex[1] + 1, apex[2] + 0.2], 0.75, DARK, 14);
    // engine house, electric room, and the ropes
    yard.box([x, top + 1.1, back + 7.5], 7.6, 4.6, 12.5, CABIN, [0.45, 0.46, 0.45], 0.77); yard.box([x, top + 5.7, back + 5], 2.2, 0.8, 2.6, STEEL, GREY); yard.box([x - 1.9, top + 5.7, back + 9.4], 1.4, 1.1, 1.4, STEEL, GREY);
    for (const o of [-0.7, 0.7]) yard.bar([x + o, top + 4.5, back + 14], [x + o, apex[1] + 1.6, apex[2]], 0.045, DARK, 5);
    // the trolley with the driver's glass cab, and the yellow frame that grips a container
    const at = up ? z + rng.range(3, 9) : hinge + rng.range(-14, 24), hang = up ? 9 : rng.range(6, 15), y = top - 1.3;
    yard.box([x, y - 0.2, at], 6.6, 0.75, 4.6, STEEL, band, S); yard.box([x + 1.9, y - 3, at + 3.4], 2.1, 2.5, 2.3, GLASS, WARM, 0.55); yard.box([x + 1.9, y - 3.15, at + 3.4], 2.3, 0.2, 2.5, STEEL, paint); yard.box([x + 1.9, y - 0.5, at + 3.4], 2.3, 0.2, 2.5, STEEL, paint);
    for (const o of [-2.2, 2.2]) for (const r of [-0.8, 0.8]) for (const e of [-0.08, 0.08]) yard.bar([x + o + e, y - 0.2, at + r], [x + o * 0.8 + e, y - hang, at + r * 0.8], 0.035, DARK, 5);
    yard.box([x, y - hang - 0.7, at], 4.6, 0.7, 1.9, STEEL, YELLOW); for (const r of [-1.05, 1.05]) yard.beam([x - 6, y - hang - 0.95, at + r], [x + 6, y - hang - 0.95, at + r], 0.28, 0.42, YELLOW); for (const o of [-6, 6]) yard.beam([x + o, y - hang - 0.95, at - 1.15], [x + o, y - hang - 0.95, at + 1.15], 0.3, 0.45, YELLOW);
    if (rng.next() < 0.6) container(x, y - hang - 3.85, at, 12.19);
    // lamps: flood lights under the girders and the arm, white ones on the ties, red on top
    for (const [p, big] of [[[x - 3.1, top - 1.35, z + 3], 7], [[x + 3.1, top - 1.35, w - 3], 7], [tip(x - 3.1, -1.2, 12), 6], [tip(x + 3.1, -1.2, 26), 6], [tip(x - 3.1, -1.1, 38), 6]] as [V, number][]) { lit(p, 0.8, 0.22, 0.6, COLD, 26); glow(p, COLD, big); }
    for (const k of [-1, 1]) for (const r of [z - 1, w + 1]) { const p: V = [x + k * g, 12.3, r]; lit(p, 0.5, 0.25, 0.3, COLD, 16); glow(p, COLD, 3.4); }
    for (const p of [[x, apex[1] + 2.1, apex[2]] as V, tip(x, 1.3, reach), [x, top + 6.7, back + 2] as V]) { lit(p, 0.35, 0.4, 0.35, RED, 14); glow(p, RED, 8); }
  };
  /** posts and two bars. fine: not needed where nobody looks */
  function rail(p: V, q: V, tint: number[], posts = true): void {
    const n = Math.max(1, Math.round(long(sub(q, p)) / 3)); for (const h of [0.55, 1.08]) yard.beam(add(p, [0, h, 0]), add(q, [0, h, 0]), 0.055, 0.055, tint);
    if (posts) for (let i = 0; i <= n; i++) { const m = add(p, mul(sub(q, p), i / n)); yard.beam(m, add(m, [0, 1.08, 0]), 0.06, 0.06, tint); }
  }

  /** A container ship along the quay. x: its middle, z: the side at the quay, len: 180 to 240 m. */
  const ship = (x: number, z: number, len: number): void => {
    const half = 15, mid = z + half, deck = 9.5, keel = -3.2, paint = some([[0.03, 0.06, 0.13], [0.16, 0.03, 0.03], [0.03, 0.09, 0.08], [0.05, 0.05, 0.06]]), way = rng.next() < 0.5 ? 1 : -1, bow = x + way * len / 2;
    // hull: ribs from stern to bow. At the bow it narrows to an edge that leans forward, wider at the deck than at the water
    const N = 30, line = (i: number): { x: number; w: number[]; h: number[] } => {
      const u = i / N, f = Math.max(0, (u - 0.76) / 0.24), r = Math.max(0, (0.06 - u) / 0.06), at = bow - way * len * (1 - u), lift = f * f * 3.4;
      const low = half * Math.sqrt(Math.max(0, 1 - f ** 1.7)) * (1 - r * 0.25), high = half * Math.sqrt(Math.max(0, 1 - f ** 3.2)) * (1 - r * 0.06);
      return { x: at + way * f * f * 6, w: [low, low + (high - low) * 0.35, high, high], h: [keel, 1.4, deck - 0.8 + lift, deck + 1.1 + lift] };
    };
    for (let i = 0; i < N; i++) for (const k of [-1, 1]) {
      const p = line(i), q = line(i + 1);
      for (let j = 0; j < 3; j++) {
        const A: V = [p.x, p.h[j], mid + k * p.w[j]], B: V = [q.x, q.h[j], mid + k * q.w[j]], C: V = [q.x, q.h[j + 1], mid + k * q.w[j + 1]], D: V = [p.x, p.h[j + 1], mid + k * p.w[j + 1]];
        const s = i * len / N, e = (i + 1) * len / N, uv: [number, number][] = [[s, A[1]], [e, B[1]], [e, C[1]], [s, D[1]]], n = unit(cross(sub(B, A), sub(D, A)));
        yard.face([A, B, C, D], uv, HULL, k * way > 0 ? 0.25 : 0.75, len, deck, paint, n[2] * k < 0 ? mul(n, -1) : n);
      }
      yard.face([[p.x, deck + (p.h[2] - deck + 0.8), mid], [q.x, deck + (q.h[2] - deck + 0.8), mid], [q.x, q.h[2] + 0.8, mid + k * q.w[2]], [p.x, p.h[2] + 0.8, mid + k * p.w[2]]], [[0, 0], [1, 0], [1, 1], [0, 1]], STEEL, 0.4, 9, 9, [0.12, 0.05, 0.035], [0, 1, 0]);
    }
    const s0 = line(0), e = s0.w[2]; yard.face([[s0.x, keel, mid - e], [s0.x, keel, mid + e], [s0.x, s0.h[3], mid + e], [s0.x, s0.h[3], mid - e]], [[0, keel], [2 * e, keel], [2 * e, s0.h[3]], [0, s0.h[3]]], HULL, 0.5, 2 * e, deck, paint, [-way, 0, 0]);
    // its cargo, in bays with a steel frame between them; the house stands two thirds back
    const from = -len * 0.44, to = len * 0.3, house = -len * 0.24, base = deck + 1.5;
    for (let u = from; u < to; u += 13.9) {
      if (Math.abs(u + 6 - house) < 16) continue;
      const cx = x + way * (u + 6.1), high = 2 + Math.floor(rng.range(0.6, 3.9)); for (let r = -5; r <= 5; r++) { const n = Math.max(1, high - (Math.abs(r) === 5 ? 1 : 0) - (rng.next() < 0.2 ? 1 : 0)); for (let i = 0; i < n; i++) container(cx, base + i * 2.6, mid + r * 2.56, 12.19); }
      for (const k of [-1, 1]) yard.beam([cx + 6.8, deck, mid + k * 13.6], [cx + 6.8, base + 6.4, mid + k * 13.6], 0.4, 0.5, GREY); for (const y of [3.4, 6.2]) yard.beam([cx + 6.8, base + y, mid - 13.9], [cx + 6.8, base + y, mid + 13.9], 0.6, 0.24, GREY);
    }
    const hx = x + way * house, W = [0.5, 0.5, 0.48];
    yard.box([hx, deck, mid], 13, 20.3, 24, CABIN, W, 0.2); yard.box([hx + way * 1, deck + 20.3, mid], 9.5, 3, 30, CABIN, W, 0.32); yard.box([hx + way, deck + 23.3, mid], 10.5, 0.35, 31, STEEL, W); // the bridge is wider than the house
    yard.box([hx - way * 11, deck, mid], 7, 21, 9, STEEL, paint.map((v) => v * 1.6)); yard.box([hx - way * 11, deck + 16.5, mid], 7.06, 2.6, 9.06, STEEL, [0.5, 0.5, 0.48]); for (const o of [-1.6, 0.4, 2]) yard.bar([hx - way * 11 + o, deck + 21, mid], [hx - way * 11 + o, deck + 23.4, mid], 0.5, DARK, 10);
    yard.bar([hx + way, deck + 23.6, mid], [hx + way, deck + 33, mid], 0.3, W, 8); yard.beam([hx + way, deck + 29, mid - 2.6], [hx + way, deck + 29, mid + 2.6], 0.25, 0.25, W); yard.box([hx + way, deck + 31, mid], 0.4, 0.35, 3.4, STEEL, W);
    for (const [p, t, big] of [[[hx + way, deck + 33, mid], RED, 7], [[hx + way * 6.6, deck + 19.6, mid - 9], WARM, 5], [[hx + way * 6.6, deck + 19.6, mid + 9], WARM, 5], [[bow - way * 9, deck + 9, mid], COLD, 5]] as [V, number[], number][]) { lit(p, 0.4, 0.3, 0.4, t, 14); glow(p, t, big); }
    yard.bar([bow - way * 9, deck + 2, mid], [bow - way * 9, deck + 9, mid], 0.2, W, 7);
    for (const o of [-1, 1]) for (const i of [0, 1]) yard.bar([x + o * len * 0.41, deck, z + 3], [x + o * (len * 0.41 + 12 + i * 4), 0.6, z - 2.4], 0.06, GREY, 5); // ropes
  };

  /** one straight quay */
  const quay = (s0: number, len: number, cranes: boolean): void => {
    const s = s0 + len / 2, p = route.at(s, { x: 0, z: 0, psi: 0, k: 0 }), near = 25, wide = 74, half = len / 2;
    const d = side * near; yard.stand(p.x + Math.cos(p.psi) * d, 2.8, p.z + Math.sin(p.psi) * d, p.psi, side); lamps.stand(p.x + Math.cos(p.psi) * d, 2.8, p.z + Math.sin(p.psi) * d, p.psi, side);
    yard.face([[-half, 0, 0], [-half, 0, wide], [half, 0, wide], [half, 0, 0]], [[0, 0], [0, wide], [len, wide], [len, 0]], GROUND, rng.next(), len, wide, [0.13, 0.13, 0.125], [0, 1, 0]);
    for (const [q, n] of [[0, -1], [wide, 1]]) yard.face([[-half * -n, -3.4, q], [half * -n, -3.4, q], [half * -n, 0, q], [-half * -n, 0, q]], [[0, 0], [len, 0], [len, 3.4], [0, 3.4]], GROUND, 2, len, 3.4, [0.12, 0.12, 0.115], [0, 0, n]);
    for (const k of [-1, 1]) yard.face([[k * half, -3.4, k > 0 ? wide : 0], [k * half, -3.4, k > 0 ? 0 : wide], [k * half, 0, k > 0 ? 0 : wide], [k * half, 0, k > 0 ? wide : 0]], [[0, 0], [wide, 0], [wide, 3.4], [0, 3.4]], GROUND, 2, wide, 3.4, [0.12, 0.12, 0.115], [k, 0, 0]);
    for (let x = -half + 3; x < half; x += 7) for (const q of [-0.22, wide + 0.22]) { yard.box([x, -2.6, q], 0.9, 2.3, 0.44, STEEL, DARK); if (q > 0) { yard.bar([x + 3, 0, q - 1.1], [x + 3, 0.6, q - 1.1], 0.24, YELLOW, 9); } }
    // flood light masts between road and stacks
    for (let x = -half + MAST.first; x < half - 4; x += MAST.gap) {
      yard.box([x, 0, 2.2], 1.5, 0.9, 1.5, GROUND, [0.2, 0.2, 0.19], 2); yard.bar([x, 0.9, 2.2], [x, 12, 2.2], 0.3, GREY, 10); yard.bar([x, 12, 2.2], [x, MAST.high, 2.2], 0.2, GREY, 10); yard.beam([x - 2, MAST.high, 2.2], [x + 2, MAST.high, 2.2], 0.3, 0.2, GREY); yard.beam([x - 2, MAST.high - 0.9, 2.2], [x + 2, MAST.high - 0.9, 2.2], 0.16, 0.16, GREY);
      for (const o of [-1.6, -0.55, 0.55, 1.6]) lit([x + o, MAST.high - 0.75, 2.55], 0.62, 0.42, 0.3, COLD, 30); glow([x, MAST.high - 0.5, 2.6], COLD, 13);
    }
    // two blocks of stacks with a lane between them
    for (let x = -half + 5; x < half - 45;) { const l = Math.min(half - 5 - x, 12.75 * Math.floor(rng.range(4, 7)) + 1); block(x, x + l, 6.4, 5, 4); block(x, x + l, 24.5, 6, 5); x += l + 11; }
    const paint = some([[0.42, 0.43, 0.42], [0.3, 0.035, 0.025], [0.05, 0.14, 0.3], [0.4, 0.4, 0.37]]), band = paint[0] > 0.35 ? some([[0.33, 0.035, 0.025], [0.04, 0.13, 0.3]]) : [0.42, 0.42, 0.4], many = cranes ? (len > 200 ? 3 : 2) : 0;
    for (let i = 0; i < many; i++) crane((i - (many - 1) / 2) * (len / many) + rng.range(-7, 7), 46, paint, band, rng.next() < 0.4);
    if (rng.next() < 0.8) ship(rng.range(-12, 12), wide + 2.2, Math.min(230, len * rng.range(0.85, 1)));
  };
  // cranes stand together on one quay in three; between the quays lies open water with the lights of the far shore
  for (let s = a + rng.range(50, 80), i = Math.floor(rng.range(0, 3)); s < b - 190; i++) { const len = Math.min(b - 25 - s, rng.range(170, 250)); quay(s, len, i % 3 === 0); s += len + rng.range(90, 260); }
  out.push(yard.raw(), { ...lamps.raw(), stuff: 'lampFace', order: -5 });
}

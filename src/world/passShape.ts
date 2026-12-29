import type { RoadPoint } from '../sim/road.ts';
import type { Route } from '../sim/route.ts';
import type { PassPlan } from '../sim/winding.ts';
import { Rng } from '../sim/rng.ts';
import { buildCity, type Lot } from './cityShape.ts';
import { BLACK, Bake, CONC, LACQUER, Lump, STONE, board, plate, type Built } from './loopShape.ts';
import { DOT, LAMP, TUBE, type Sheet } from './measures.ts';
import { raw, type Raw } from './raw.ts';
import { Shape } from './shape.ts';
import { BOARD, cut } from './windingBoards.ts';

// The mountain pass: a hill grown around the road, cedars, stone walls, an old tunnel, a gorge, lanterns under
// cherry trees. Shapes only, as plain numbers. Its materials are in pass.ts.

type V = [number, number, number];
const TOP = 0.98, POST = [0.27, 0.28, 0.27, 0.5], RAIL = [0.34, 0.35, 0.34, 0.7], POLE = [0.13, 0.1, 0.075, 0.3], DARK = [0.06, 0.062, 0.065, 0.4], IRON = [0.42, 0.055, 0.03, 0.6];
const ease = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** which way the moon stands */
export const MOON: V = [-0.42, 0.62, -0.66];

const over = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V, long = 1): V => { const l = long / (Math.hypot(...a) || 1); return [a[0] * l, a[1] * l, a[2] * l]; };

/** plain noise, the same everywhere */
const speck = (x: number, z: number): number => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x: number, z: number): number => { const i = Math.floor(x), j = Math.floor(z), u = ease(0, 1, x - i), v = ease(0, 1, z - j); return (speck(i, j) * (1 - u) + speck(i + 1, j) * u) * (1 - v) + (speck(i, j + 1) * (1 - u) + speck(i + 1, j + 1) * u) * v - 0.5; };

export function buildPass(route: Route, plan: PassPlan, sheet: Sheet): Built {
  const rng = new Rng(plan.seed), n = route.length, tone = plan.lamp, bake = new Bake(), pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }, { hill } = plan, [ha, hb] = plan.holes![0], shift = plan.seed % 977;
  bake.ground = [0.05, 0.03, 0.012]; bake.moon = { from: MOON, tone: [0.15, 0.2, 0.3] };
  const w = (s: number): number => route.edge(s), inHole = (s: number, m = 0): boolean => s > ha - m && s < hb + m, within = (s: number, [a, b]: [number, number], m = 0): boolean => s > a - m && s < b + m;
  /** height of the ground under the road: both ends and the gorge are bridges */
  const bed = (s: number): number => { const y = route.height(s), [a, b] = plan.gorge, dip = ease(a, a + 20, s) * ease(b, b - 20, s); return Math.max(-1, (y + 1) * ease(34, 124, s) * ease(n - 34, n - 124, s) - 1 - Math.min(26, y * 0.62) * dip); };
  const lifted = (s: number): boolean => route.height(s) - bed(s) > 0.6;

  // ---- the hill: heights of the road spread into the land around it, a slope up on one side and down on the other
  interface Spot { x: number; z: number; s: number; y: number; g: number; psi: number }
  const path: Spot[] = []; for (let s = 0; s <= n; s += 4) { route.at(s, pt); path.push({ x: pt.x, z: pt.z, s, y: route.height(s), g: bed(s), psi: pt.psi }); }
  const tail = { ...route.at(n, pt) }, ts = Math.sin(tail.psi), tc = Math.cos(tail.psi), len = Math.hypot(tail.x, tail.z), ax = tail.x / len, az = tail.z / len; // the way over the mountain
  const fence = (x: number, z: number): number => Math.min(-z, -((x - tail.x) * ts - (z - tail.z) * tc));
  const wideOff = Math.max(...path.map((p) => Math.abs(-p.x * az + p.z * ax)));
  const seat = { ...route.at((plan.lookout[0] + plan.lookout[1]) / 2, pt), y: route.height((plan.lookout[0] + plan.lookout[1]) / 2) }; // where one looks out over the city
  interface Land { y: number; far: number; near: Spot; d: number }
  const land = (x: number, z: number): Land => {
    let best = 1e12, near = path[0], sum = 0, all = 0, mid = 0; for (let i = 0; i < path.length; i++) { const p = path[i], dx = p.x - x, dz = p.z - z, r = dx * dx + dz * dz; if (r < best) { best = r; near = p; } if (i % 3 === 0) { const q = 1 / ((r + 60) * (r + 60)); sum += p.g * q; mid += (p.z * ax - p.x * az) * q; all += q; } }
    const dx = x - near.x, dz = z - near.z, cs = Math.cos(near.psi), sn = Math.sin(near.psi), along = dx * sn - dz * cs, d = dx * cs + dz * sn, far = Math.sqrt(best), s = Math.max(0, Math.min(n, near.s + Math.max(-3, Math.min(3, along)))), off = Math.max(Math.abs(d), far - 3);
    // against the roads around, not the nearest one alone: that would jump halfway between two of them
    const g = bed(s), up = (z * ax - x * az - mid / all) * hill; // metres toward the mountain side
    let y = sum / all; y += (up > 0 ? Math.min(up * 0.62, 46 + up * 0.12) : Math.max(up * 0.5, -60)) * (off / (off + 26));
    y += (noise(x / 47 + shift, z / 47) * 17 + noise(x / 17, z / 17 + shift) * 5.5 + noise(x / 6, z / 6) * 1.5) * ease(8, 46, off);
    { const vx = x - seat.x, vz = z - seat.z, out = (vx * Math.cos(seat.psi) + vz * Math.sin(seat.psi)) * -hill, along = Math.abs(vx * Math.sin(seat.psi) - vz * Math.cos(seat.psi)), open = ease(1.5, 1, along / (out + 45)) * ease(4, 22, out); y += Math.min(0, seat.y - 5 - out * 0.2 - y) * open; } // nothing in the way of the view
    const over = ease(ha - 34, ha + 3, s) * ease(hb + 34, hb - 3, s); y += over * 15 * ease(70, 10, off);
    y = g + (y - g) * ease(w(s) + 1, w(s) + 17, off);
    if (inHole(s, -0.5)) y = Math.max(y, route.height(s) + 10.6 + noise(x / 9, z / 9) * 2 + ease(0, 20, Math.min(s - ha, hb - s)) * 4);
    y = -1.4 + (y + 1.4) * ease(0, 86, fence(x, z)) * ease(wideOff + 250, wideOff + 120, Math.abs(-x * az + z * ax));
    return { y, far: off, near, d };
  };
  const spotAt = (s: number, d: number): [number, number] => { route.at(s, pt); return [pt.x + Math.cos(pt.psi) * d, pt.z + Math.sin(pt.psi) * d]; };

  // ---- lamps: wooden poles on the outside, lanterns under the cherry trees
  const halo: Built['halo'] = { at: [], tint: [], big: [] }, glint = (p: number[], c: number[], big: number): void => { halo.at.push(p[0], p[1], p[2]); halo.tint.push(c[0], c[1], c[2]); halo.big.push(big); };
  const c = new Shape(route), m = new Shape(route), l = new Shape(route), lit = new Shape(route), k = new Lump(route, bake), bright = Math.max(...tone), glass = tone.map((v) => v / bright);
  for (let i = 0; (i + 1) * LAMP.gap < n + 0.5; i++) {
    const s = (i + 0.5) * LAMP.gap, d = -w(s) - 0.75; if (inHole(s, 8)) continue;
    m.pipe([s, d, -1.6], [s, d, 9.9], 0.15, 0.11, 9, POLE); m.pipe([s, d, 9.1], [s, -LAMP.reach, LAMP.high + 0.22], 0.045, undefined, 7, DARK); m.pipe([s, d, 8.1], [s, -LAMP.reach - 0.8, LAMP.high + 0.12], 0.03, undefined, 6, DARK);
    m.pipe([s, -LAMP.reach, LAMP.high], [s, -LAMP.reach, LAMP.high + 0.26], 0.34, 0.1, 14, [0.1, 0.13, 0.12, 0.6]); l.pipe([s, -LAMP.reach, LAMP.high - 0.1], [s, -LAMP.reach, LAMP.high + 0.02], 0.09, 0.13, 10, [...glass, 62]);
    m.box(s, d, 9.45, 0.1, 1.5, 0.1, POLE);
    const p = m.world(s, -LAMP.reach, LAMP.high - 0.05); glint(p, glass, 4.6); bake.add(p, tone, 95);
    if (i && !inHole(s - LAMP.gap, 8)) for (const e of [-0.65, 0.65]) { const q0: V = [s - LAMP.gap, -w(s - LAMP.gap) - 0.75 + e, 9.6]; let was = q0; for (let j = 1; j <= 8; j++) { const t = j / 8, ss = s - LAMP.gap * (1 - t), next: V = [ss, -w(ss) - 0.75 + e, 9.6 - Math.sin(t * Math.PI) * 0.7]; m.pipe(was, next, 0.022, undefined, 4, DARK); was = next; } }
  }
  const PAPER = [[1, 0.42, 0.2], [1, 0.3, 0.32], [1, 0.74, 0.5]];
  { const [a, b] = plan.cherry, step1 = 5.1, c1 = Math.floor((b - a) / step1);
    for (const e of [-1, 1]) for (let i = 0; i <= c1; i++) { // strings of paper lanterns from pole to pole
      const s = a + i * step1; if (lifted(s) || inHole(s, 10)) continue; const q = i % 4, d = (x: number): number => e * (w(x) + 1.15), hang = (x: number): number => 3.95 - 0.55 * Math.sin((x % 4) / 4 * Math.PI);
      if (q === 0) m.pipe([s, d(s), -0.8], [s, d(s), 4.2], 0.06, undefined, 8, [0.3, 0.05, 0.03, 0.3]);
      else { const t = PAPER[(i + (e > 0 ? 1 : 0)) % 3], y = hang(q) - 0.62; const R = [0.13, 0.215, 0.24, 0.215, 0.13]; for (let j = 0; j < 4; j++) l.pipe([s, d(s), y + j * 0.12], [s, d(s), y + j * 0.12 + 0.12], R[j], R[j + 1], 14, [...t, j === 0 || j === 3 ? 0.75 : 1.15]); m.pipe([s, d(s), y + 0.48], [s, d(s), y + 0.51], 0.1, undefined, 8, DARK); m.pipe([s, d(s), y + 0.5], [s, d(s), hang(q)], 0.012, undefined, 4, DARK); m.pipe([s, d(s), y - 0.05], [s, d(s), y], 0.09, undefined, 8, DARK); const p = l.world(s, d(s), y + 0.2); glint(p, t, 1.7); bake.add(p, t, 2.6); }
      if (i < c1) m.pipe([s, d(s), hang(q)], [s + step1, d(s + step1), hang(q + 1)], 0.014, undefined, 4, DARK);
    } }

  // ---- roadside: what stands on each side, metre by metre
  const step2 = 5, count = Math.floor(n / step2) + 1, rise: Record<number, Float64Array> = { [-1]: new Float64Array(count), 1: new Float64Array(count) };
  for (const e of [-1, 1]) {
    const raw = Array.from({ length: count }, (_, i) => { const s = i * step2; if (lifted(s) || inHole(s, -3) || within(s, plan.lookout, 6)) return 0; const [x, z] = spotAt(s, e * (w(s) + 11)); return Math.max(0, Math.min(4.6, (land(x, z).y - route.height(s)) * 0.62 - 0.4)); });
    for (let i = 0; i < count; i++) { let sum = 0, all = 0; for (let j = -4; j <= 4; j++) if (raw[i + j] !== undefined) { sum += raw[i + j]; all++; } rise[e][i] = Math.min(sum / all, raw[i] === 0 ? 0.9 : 9); }
  }
  /** height of the wall that holds the hill back */
  const wall = (s: number, e: number): number => { const f = Math.max(0, Math.min(count - 1.001, s / step2)), i = Math.floor(f), v = rise[e][i] + (rise[e][i + 1] - rise[e][i]) * (f - i); return v < 0.75 ? 0 : v; };
  const flip = (e: number, pts: [number, number][]): [number, number][] => e > 0 ? pts : pts.map(([d, h]) => [-d, h] as [number, number]).reverse();
  /** calls back with each unbroken stretch where something is true */
  const runs = (a: number, b: number, gap: number, is: (s: number) => boolean, then: (a: number, b: number) => void): void => { let from = -1; for (let s = a; s <= b + 0.01; s += gap) { const yes = is(s) && s + gap <= b + 0.01; if (yes && from < 0) from = s; if (!yes && from >= 0) { if (s - from > gap * 0.5) then(from, s); from = -1; } } };
  const GAP = 3.4, end = Math.floor(n / GAP + 1e-6) * GAP, bridge = (s: number): boolean => lifted(s) && !inHole(s, 1), red = (s: number): boolean => within(s, plan.gorge, 4);
  runs(0, end, GAP, bridge, (a, b) => { // bridges: at both ends like the highway, over the gorge with red steel
    for (const e of [-1, 1]) {
      c.sweep(a, b, 1.7, (s) => flip(e, red(s) ? [[w(s), 0], [w(s) + 0.01, 0.34], [w(s) + 0.36, 0.34]] : [[w(s), 0], [w(s) + 0.015, 0.22], [w(s) + 0.09, TOP], [w(s) + 0.33, TOP]]));
      if (red(a + 5)) for (let s = a; s < b - 0.1; s += GAP) { m.box(s, e * (w(s) + 0.17), 0.34, 0.12, 0.14, 0.86, IRON); for (const h of [0.6, 0.88, 1.16]) m.pipe([s, e * (w(s) + 0.17), h], [s + GAP, e * (w(s + GAP) + 0.17), h], h > 1 ? 0.065 : 0.04, undefined, 7, IRON); }
      else for (let s = a; s < b - 0.1; s += GAP) { m.box(s, e * (w(s) + 0.21), TOP, 0.07, 0.09, 0.36, POST); for (const h of [0.17, 0.34]) m.pipe([s, e * (w(s) + 0.21), TOP + h], [s + GAP, e * (w(s + GAP) + 0.21), TOP + h], h > 0.3 ? 0.045 : 0.03, undefined, 6, POST); }
    }
    k.sweep(a, b, 3.4, (s) => [[w(s) + 0.33, red(s) ? 0.34 : TOP], [w(s) + 0.36, -1.1], [w(s) - 1.8, -1.35], [w(s) - 2.4, -2.9], [-w(s) + 2.4, -2.9], [-w(s) + 1.8, -1.35], [-w(s) - 0.36, -1.1], [-w(s) - 0.33, red(s) ? 0.34 : TOP]], red(a + 5) ? LACQUER : CONC);
    for (let s = Math.ceil(a / 27) * 27 + 6; s < b - 6; s += 27) { const y = route.height(s) - bed(s); if (y < 4) continue; k.box(s, 0, -y - 2, 2.2, 3.4, y - 1.7, CONC); k.box(s, 0, -4, 2.4, 9.4, 1.12, CONC); }
    for (const [s, t] of [[a, 1], [b, -1]]) if (s > 20 && s < n - 20) k.box(s - t * 0.8, 0, -5, 1.6, w(s) * 2 + 2.4, 4.98, STONE);
  });
  for (const e of [-1, 1]) {
    const ground = (s: number): boolean => !lifted(s) && !inHole(s, 0.5), high = (s: number): boolean => ground(s) && wall(s, e) > 0 && wall(s + GAP, e) > 0;
    runs(0, end, GAP, high, (a, b) => { // stone walls with a gutter, and a coping
      c.sweep(a, b, 1.7, (s) => flip(e, [[w(s), 0], [w(s), 0.16], [w(s) + 0.24, 0.16], [w(s) + 0.26, 0.02]]));
      k.sweep(a, b, 1.7, (s) => flip(e, [[w(s) + 0.26, 0.02], [w(s) + 0.62 + wall(s, e) * 0.06, wall(s, e)]]), STONE);
      k.sweep(a, b, 1.7, (s) => flip(e, [[w(s) + 0.56 + wall(s, e) * 0.06, wall(s, e)], [w(s) + 0.56 + wall(s, e) * 0.06, wall(s, e) + 0.14], [w(s) + 1.2, wall(s, e) + 0.14], [w(s) + 1.3, wall(s, e) - 0.5]]), CONC);
      for (const s of [a, b]) k.box(s, e * (w(s) + 0.75), -1, 0.7, 1, wall(s, e) + 1.4, STONE);
    });
    runs(0, end, GAP, (s) => ground(s) && !high(s), (a, b) => { // guard rail with reflectors
      c.sweep(a, b, 1.7, (s) => flip(e, [[w(s), 0], [w(s), 0.14], [w(s) + 0.2, 0.14], [w(s) + 0.22, -0.3]]));
      m.sweep(a, b, 1.7, (s) => flip(e, [[w(s) + 0.1, 0.44], [w(s) + 0.04, 0.5], [w(s) + 0.1, 0.59], [w(s) + 0.04, 0.68], [w(s) + 0.1, 0.75], [w(s) + 0.14, 0.77]]), RAIL);
      for (let s = a; s <= b + 0.01; s += GAP) m.pipe([s, e * (w(s) + 0.24), -0.6], [s, e * (w(s) + 0.24), 0.84], 0.057, undefined, 8, POST);
    });
  }
  // reflectors on both sides draw the road into the dark: orange on the left, white on the right where the little lamps are
  for (let i = 0; (i + 0.5) * DOT < n; i++) { const s = (i + 0.5) * DOT, g = (i % 8) * 0.618; if (inHole(s, 1)) continue; const h = lifted(s) && !red(s) ? TOP - 0.13 : 0.86; l.box(s, w(s) + 0.07, h, 0.2, 0.03, 0.08, [0.66, 0.84, 1, 9 * ((g - Math.floor(g)) * 0.4 + 0.75)]); m.box(s, w(s) + 0.09, h - 0.05, 0.2, 0.05, 0.16, DARK); if (i % 2 === 0) { l.box(s, -w(s) - 0.07, h, 0.14, 0.03, 0.1, [1, 0.42, 0.06, 5]); m.box(s, -w(s) - 0.09, h - 0.05, 0.16, 0.05, 0.18, DARK); } }

  // ---- arrows in the hairpins, warning signs before them
  { let from = 0, side = 0; const curves: { a: number; b: number; out: number; r: number }[] = [];
    for (let s = 60, tight = 0; s < n - 60; s += 2) { const q = route.at(s, pt).k, now = Math.abs(q) > 1 / 92 && !inHole(s, 4) ? -Math.sign(q) : 0; if (now !== side) { if (side && s - from > 18) curves.push({ a: from, b: s, out: side, r: 1 / tight }); from = s; side = now; tight = 0; } tight = Math.max(tight, Math.abs(q)); }
    for (const q of curves) {
      const hair = q.r < 42, d = (x: number): number => q.out * (w(x) + (wall(x, q.out) > 0 ? 0.2 : 0.42)), h = 1.15;
      for (let s = q.a + 4; s < q.b - 4; s += hair ? 6.8 : 10.2) { plate(lit, s - 1.15, s + 1.15, d(s - 1.15), d(s + 1.15), h, h + 1.05, -q.out, [0, hair ? 1 : 0, 0, hair ? 2.7 : 2.1]); if (!wall(s, q.out)) for (const o of [-0.8, 0.8]) m.box(s + o, d(s + o) + q.out * 0.06, -0.4, 0.07, 0.07, 1.6 + h, POST); }
      const s0 = q.a - 26; if (hair && s0 > 40 && !inHole(s0, 6)) { const e = -(w(s0) + 1.15); m.pipe([s0, e, -1], [s0, e, 4.4], 0.05, undefined, 8, POST); m.box(s0 + 0.05, e, 2.9, 0.05, 2.5, 1.27, POST); board(lit, s0, e, 2.92, 2.44, 1.22, [2, 0, 0, 0.8], cut(BOARD.warn)); }
    } }

  // ---- the old tunnel: horseshoe of mossy concrete, stone portals
  const tubes = new Shape(route), arch = (s: number): [number, number][] => { const e = w(s) + 0.62, pts: [number, number][] = [[e, 0], [e, 2.1], [e, 4.2]]; for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI; pts.push([Math.cos(a) * e, 4.2 + Math.sin(a) * 3.1]); } pts.push([-e, 4.2], [-e, 2.1], [-e, 0]); return pts; };
  c.sweep(ha, hb, 1.7, arch); for (const e of [-1, 1]) {
    c.sweep(ha, hb, 1.7, (s) => flip(e, [[w(s), 0], [w(s), 0.26], [w(s) + 0.63, 0.26]]));
    tubes.sweep(ha + TUBE.gap / 2, hb - TUBE.gap / 2, TUBE.gap / 2, (s) => { const d = e * (w(s) - 0.17); return [[d - 0.13, TUBE.high - 0.02], [d - 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.02]]; }, [...plan.tube!, 13]);
    for (let s = ha + TUBE.gap; s < hb - 1; s += TUBE.gap) m.box(s, e * (w(s) - 0.12), TUBE.high - 0.01, TUBE.gap - 0.03, 0.42, 0.14, [0.2, 0.17, 0.13, 0.3]);
    m.sweep(ha, hb, 3.4, (s) => flip(e, [[w(s) + 0.55, 3.2], [w(s) + 0.5, 3.2], [w(s) + 0.5, 3.34], [w(s) + 0.55, 3.34]]), DARK);
  }
  for (let s = ha + 6.8; s < hb - 4; s += 13.6) { const o = arch(s).slice(2, -2); for (let i = 0; i + 1 < o.length; i++) c.pipe([s, o[i][0] * 0.99, o[i][1] - 0.04], [s, o[i + 1][0] * 0.99, o[i + 1][1] - 0.04], 0.16, undefined, 6); }
  for (const [s, way] of [[ha, -1], [hb, 1]]) {
    const o = arch(s), high = 9.6, f = s + way * 0.5, face: V = [way, 0, 0];
    for (let i = 0; i + 1 < o.length; i++) { const [a, b] = [o[i], o[i + 1]]; if (Math.abs(a[0] - b[0]) < 0.01) continue; k.face(k.corner(f, a[0], a[1], face, 0, 0, STONE), k.corner(f, b[0], b[1], face, 0, 0, STONE), k.corner(f, b[0], high, face, 0, 0, STONE), k.corner(f, a[0], high, face, 0, 0, STONE)); }
    for (let i = 0; i + 1 < o.length; i++) { const [a, b] = [o[i], o[i + 1]]; k.pipe([f + way * 0.05, a[0] * 1.03, a[1] + 0.05], [f + way * 0.05, b[0] * 1.03, b[1] + 0.05], 0.3, undefined, 7, CONC); c.face(c.corner(s, a[0], a[1], [0, -1, 0], 0, 0, []), c.corner(f, a[0], a[1], [0, -1, 0], 0, 0, []), c.corner(f, b[0], b[1], [0, -1, 0], 0, 0, []), c.corner(s, b[0], b[1], [0, -1, 0], 0, 0, [])); }
    const e = w(s) + 0.62; for (const q of [-1, 1]) { k.box(s, q * (e + 9), -7, 1, 18, 7 + high, STONE); k.box(s + way * 0.3, q * (e + 0.9), -1, 1.3, 1.3, high + 1, STONE); }
    k.box(s, 0, high, 1.6, e * 2 + 36, 0.5, CONC); k.box(s + way * 0.6, 0, 7.95, 0.2, 4.6, 1.15, BLACK);
if (way < 0) board(lit, s - 0.72, 0, 8, 4.4, 1.05, [2, 0, 0, 0.75], cut(BOARD.plaque));
    for (const q of [-1, 1]) { const p: V = [s + way * 1.25, q * (e + 0.9), 3.5]; l.box(p[0], p[1], p[2], 0.3, 0.3, 0.5, [1, 0.6, 0.26, 7]); m.box(p[0] - way * 0.3, p[1], p[2] + 0.5, 0.7, 0.4, 0.08, DARK); const at = l.world(...p); glint(at, [1, 0.6, 0.26], 3); bake.add(at, [1, 0.6, 0.26], 9); }
  }

  // ---- beside the road: shrine with its red gates, machines at the lookout
  const keep: number[][] = []; // x z radius: no trees here
  { const s = plan.shrine, e = hill, d0 = w(s) + 5.4, gate = (d: number, y: number, wide: number): void => { // torii whose way leads away from the road
      const o = wide / 2, r = wide * 0.045; for (const q of [-1, 1]) { k.pipe([s + q * o, e * d, y - 2.5], [s + q * o * 0.94, e * d, y + wide * 0.96], r * 1.15, r, 12, LACQUER); k.pipe([s + q * o, e * d, y - 2.5], [s + q * o, e * d, y + 0.35], r * 1.5, undefined, 12, BLACK); }
      k.box(s, e * d, y + wide * 0.76, wide * 1.12, r * 1.3, r * 2, LACQUER); k.box(s, e * d, y + wide * 0.93, wide * 1.3, r * 2.1, r * 1.9, LACQUER); k.box(s, e * d, y + wide * 0.93 + r * 1.9, wide * 1.42, r * 2.7, r * 0.9, BLACK); k.box(s, e * d, y + wide * 0.78 + r * 2, wide * 0.09, r * 1.2, wide * 0.13, BLACK); };
    const y0 = wall(s, e) + 0.2, stair = 0.42; for (let i = 0; i < 26; i++) k.box(s, e * (w(s) + 0.9 + i * 0.62), y0 - 3 + i * stair * 0.72, 3.4, 0.64, 3, CONC);
    const at = (d: number): number => y0 + Math.max(0, (d - w(s) - 0.9) / 0.62) * stair * 0.72;
    const fire = [1, 0.5, 0.2]; for (const [d, i] of [[d0 - 1.2, 0], [d0 + 4, 1], [d0 + 9, 2]]) for (const q of [-1, 1]) { const x = s + q * (3.4 - i * 0.3), y = at(d) - 0.3; k.box(x, e * d, y - 2, 0.7, 0.7, 2.3, STONE); k.pipe([x, e * d, y + 0.3], [x, e * d, y + 1.3], 0.14, undefined, 8, CONC); l.box(x, e * d, y + 1.35, 0.36, 0.36, 0.36, [...fire, 4.5]); k.box(x, e * d, y + 1.3, 0.58, 0.58, 0.08, CONC); k.pipe([x, e * d, y + 1.7], [x, e * d, y + 2.08], 0.52, 0.08, 6, CONC); const p = l.world(x, e * d, y + 1.5); glint(p, fire, 2.4); bake.add(p, fire, 7); }
    for (const q of [-1, 1]) bake.add(k.world(s + q * 1.6, e * (d0 - 2.4), y0 + 1.2), [1, 0.62, 0.35], 16);
    gate(d0, at(d0), 5.6); for (let i = 1; i <= 6; i++) gate(d0 + 1.5 + i * 1.5, at(d0 + 1.5 + i * 1.5), 3.1);
    for (const q of [0, 5, 10, 16]) { const [x, z] = spotAt(s, e * (d0 + q)); keep.push([x, z, 6.5]); } }
  { const [a, b] = plan.lookout, e = -hill, s = (a + b) / 2, d = w(s) + 2.3; // drinks, a bench, a view
    const COOL = [0.75, 0.92, 1]; for (let i = 0; i < 3; i++) { const x = s - 12 + i * 1.25; m.box(x, hill * (w(x) + 1.35), 0.05, 1.12, 0.72, 1.86, i === 1 ? [0.5, 0.04, 0.04, 0.6] : [0.55, 0.57, 0.6, 0.6]); plate(lit, x - 0.5, x + 0.5, hill * (w(x) + 0.98), hill * (w(x) + 0.98), 0.62, 1.8, -hill, [2, 0, 0, 1.5], cut(BOARD.drinks[i % 2])); }
    const p = l.world(s - 10.7, hill * (w(s) + 0.6), 1.3); glint(p, COOL, 4); bake.add(p, COOL, 9);
    for (let x = s - 9; x < s + 18; x += 9) { k.box(x, e * d, 0.42, 1.8, 0.5, 0.09, CONC); for (const o of [-0.7, 0.7]) k.box(x + o, e * d, -0.6, 0.14, 0.4, 1.02, CONC); }
    m.pipe([s + 4, e * (d + 0.6), -0.5], [s + 4, e * (d + 0.6), 1.1], 0.05, undefined, 8, POST); m.pipe([s + 4, e * (d + 0.3), 1.2], [s + 4, e * (d + 0.95), 1.28], 0.12, 0.17, 10, POST);
    k.sweep(a + 8, b - 8, 1.7, (x) => flip(e, [[w(x) + 0.24, 0.02], [w(x) + 3.6, 0.02], [w(x) + 3.62, -2.5]]), CONC); }

  // ---- the ground itself: strips along the road, a wide grid beyond
  const RIB = [0, 2.2, 5, 8.6, 12.6];
  const dressed = (x: number, y: number, z: number, nx: number, ny: number, nz: number): V => bake.at(x, y, z, nx, ny, nz);
  for (const e of [-1, 1]) runs(0, end, GAP, (s) => !inHole(s, -0.2), (a, b) => {
    let last: number[] = [];
    for (let s = a; s <= b + 0.01; s += GAP) {
      const up = lifted(s) ? bed(s) - route.height(s) : wall(s, e), base = lifted(s) ? 0.2 : up > 0 ? 1.12 : 0.21, y0 = route.height(s), pts = RIB.map((r, i): V => { const d = e * (w(s) + base + r), [x, z] = spotAt(s, d), g = land(x, z).y; return [x, i === 0 ? y0 + up - (lifted(s) ? 0.3 : up > 0 ? 0.02 : 0.05) : Math.max(g, i === 1 && up > 0 ? y0 + up : -99) - (i === RIB.length - 1 ? 1.1 : 0), z]; }), row: number[] = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(pts.length - 1, i + 1)], run = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]) || 1, sl = (q1[1] - q0[1]) / run, l2 = Math.hypot(sl, 1), ox = (q1[0] - q0[0]) / run, oz = (q1[2] - q0[2]) / run, nn: V = [-ox * sl / l2, 1 / l2, -oz * sl / l2], cs = dressed(p[0], p[1], p[2], ...nn); row.push(raws.add(p, nn, cs, 0, ease(8, 30, y0 - p[1]) * ease(-1, 9, p[1]))); }
      if (last.length) for (let i = 0; i + 1 < row.length; i++) raws.quad(last[i], last[i + 1], row[i + 1], row[i]); last = row;
    }
  });
  const CELL = 7.5; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of path) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  x0 -= 235; x1 += 235; z0 -= 20; z1 += 20; const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), grid: Land[] = [], ys = new Float64Array((nx + 1) * (nz + 1)), kinds = new Uint8Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * CELL, z = z0 + j * CELL, g = land(x, z), at = j * (nx + 1) + i, s = g.near.s, edge = w(s) + 8.8; grid.push(g); let y = g.y;
    if (g.far < edge) { if (inHole(s, -1)) kinds[at] = 2; else { kinds[at] = 1; y = Math.min(y, bed(s)) - 3; } }
    ys[at] = y;
  }
  const ids = new Int32Array(ys.length).fill(-1), idOf = (i: number, j: number): number => {
    const at = j * (nx + 1) + i; if (ids[at] >= 0) return ids[at];
    const h = (a: number, b: number): number => ys[Math.max(0, Math.min(nz, b)) * (nx + 1) + Math.max(0, Math.min(nx, a))], gx = (h(i + 1, j) - h(i - 1, j)) / (2 * CELL), gz = (h(i, j + 1) - h(i, j - 1)) / (2 * CELL), l2 = Math.hypot(gx, gz, 1), nn: V = [-gx / l2, 1 / l2, -gz / l2], x = x0 + i * CELL, z = z0 + j * CELL;
    return ids[at] = raws.add([x, ys[at], z], nn, dressed(x, ys[at], z, ...nn), 0, ease(8, 34, grid[at].near.y - ys[at]) * ease(-1, 9, ys[at]));
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const q = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i]; if (q.every((a) => ys[a] < -0.9)) continue;
    const some = q.map((a) => kinds[a]); if (some.includes(1) && some.includes(2)) continue; // the mouths of the tunnel
    if (q.some((a) => fence(x0 + (a % (nx + 1)) * CELL, z0 + Math.floor(a / (nx + 1)) * CELL) < 0.5)) continue;
    raws.quad(idOf(i, j), idOf(i, j + 1), idOf(i + 1, j + 1), idOf(i + 1, j));
  }

  // ---- trees
  const away: number[] = [], along: number[] = [], cedars: number[][] = [], glows: number[][] = [], bushes: number[][] = [], bushLight: number[][] = [], blooms: number[][] = [], bloomLight: number[][] = [];
  /** light on a tree: colour near its foot, and how the lamp side leans */
  const plant = (list: number[][], lights: number[][], x: number, y: number, z: number, size: number, high: number): void => { list.push([x, y, z, size, rng.range(0, 6.28), high]); const q = bake.at(x, y + 3, z, 0, 0.2, 0); lights.push([q[0], q[1], q[2], speck(x, z)]); };
  { const [a, b] = plan.cherry; for (const e of [-1, 1]) for (let s = a + (e > 0 ? 3 : 8); s < b; s += rng.range(8.5, 11.5)) { if (lifted(s) || inHole(s, 12)) continue; const d = e * (w(s) + rng.range(2.9, 3.8)), [x, z] = spotAt(s, d); if (path.some((p) => Math.abs(p.s - s) > 40 && Math.hypot(p.x - x, p.z - z) < 11)) continue; const y = route.height(s) + wall(s, e) - 0.5; plant(blooms, bloomLight, x, y, z, rng.range(0.86, 1.15), 1); keep.push([x, z, 6.4]); } }
  // the verge: tall grass pushing through the rail, a thicket behind it, broad-leaved trees at the edge of the wood. All in stretches, as the trees are
  const reeds: number[][] = [], reedLight: number[][] = [], brush: number[][] = [], brushLight: number[][] = [], oaks: number[][] = [], oakLight: number[][] = [];
  { const own = new Rng(plan.seed * 7 + 5), put = (list: number[][], lights: number[][], x: number, y: number, z: number, size: number, high: number, up: number, kind: number): void => { list.push([x, y, z, size, own.range(0, 6.28), high]); const q = bake.at(x, y + up, z, 0, 0.3, 0); const k = list === reeds ? 1 : 2.4, a0 = list === reeds ? 1 : 3.6; lights.push([q[0] * 1.7 * k + 0.07 * a0, q[1] * 1.7 * k + 0.085 * a0, q[2] * 1.7 * k + 0.1 * a0, kind]); };
    const free2 = (s: number, x: number, z: number, room: number): boolean => !path.some((p) => Math.abs(p.s - s) > 30 && Math.hypot(p.x - x, p.z - z) < w(p.s) + room);
    for (const e of [-1, 1]) for (let s = 2; s < n - 2; s += own.range(0.8, 1.5)) {
      if (lifted(s) || inHole(s, 6)) continue; const high = wall(s, e), foot = w(s) + (high ? 1.5 : 0.62), view = within(s, plan.lookout, 4) && e * -hill > 0, blossoms = within(s, plan.cherry, 2), thick = 0.5 + 0.5 * Math.sin(s * 0.071 + e * 2) * Math.sin(s * 0.023 + 1.7);
      for (const out of [own.range(0, 0.7), own.range(0.9, 2.4), own.range(2.4, 5.5)]) { if (own.next() > (view ? 0.35 : 0.62 + thick * 0.38) * (plan.snow ? 0.3 : 1)) continue; const [x, z] = spotAt(s, e * (foot + out)); if (!free2(s, x, z, 1)) continue; const g = land(x, z).y; if (g < 0.4) continue; put(reeds, reedLight, x, g - 0.06, z, own.range(0.75, 1.3) * (0.7 + thick * 0.5), own.range(0.7, 1.25), 0.5, own.next()); }
      if (view) continue;
      if (own.next() < 0.18 + thick * 0.3) { const [x, z] = spotAt(s, e * (foot + own.range(2, 5.4))); if (free2(s, x, z, 2.2)) { const g = land(x, z).y; if (g > 0.4) put(brush, brushLight, x, g - 0.1, z, own.range(0.75, 1.7), own.range(0.75, 1.15), 0.8, own.next()); } }
      if (!blossoms && own.next() < 0.07 && !(e < 0 && Math.abs((s / LAMP.gap) % 1 - 0.5) * LAMP.gap < 7)) { const out = own.range(4.6, 8), [x, z] = spotAt(s, e * (foot + out)); if (free2(s, x, z, 6) && !oaks.some((q) => Math.hypot(q[0] - x, q[2] - z) < 6.5)) { const g = land(x, z).y; if (g > 0.4) { put(oaks, oakLight, x, g - 0.2, z, own.range(0.85, 1.35), own.range(0.95, 1.25), 3, own.next()); keep.push([x, z, 4.6]); } } }
    } }
  const TREE = 6.6; for (let z = z0; z < z1; z += TREE) for (let x = x0; x < x1; x += TREE) {
    const px = x + rng.range(-2.7, 2.7), pz = z + rng.range(-2.7, 2.7), pick = rng.next(), size = rng.next(); if (fence(px, pz) < 26) continue;
    const i = Math.round((px - x0) / CELL), j = Math.round((pz - z0) / CELL), rough = grid[Math.max(0, Math.min(nz, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))]; const up = ((px - rough.near.x) * -az + (pz - rough.near.z) * ax) * hill > 0; if (rough.far > (up ? 215 : 105) || pick > (rough.far < 30 ? 0.92 : rough.far < 62 ? 0.5 : rough.far < 120 ? 0.26 : 0.17)) continue;
    const g = land(px, pz), s = g.near.s, free = w(s) + 3.4 + wall(s, Math.sign(g.d)) * 0.25; if (g.d < 0 && g.far < w(s) + 8.5 && Math.abs((s / LAMP.gap) % 1 - 0.5) * LAMP.gap < 6) continue; // keep boughs off the lamps
    if (g.far < free || (g.near.y - g.near.g > 0.6 && g.far < w(s) + 5) || g.y < 0.4) continue;
    if (within(s, plan.lookout, 4) && g.d * -hill > 0 && g.far < 90) { if (g.far > 9 && pick < 0.2) plant(bushes, bushLight, px, g.y - 0.2, pz, 0.8 + size, 1); continue; }
    if (keep.some((q) => Math.hypot(q[0] - px, q[1] - pz) < q[2]) || (within(s, plan.cherry, 2) && g.far < 13)) continue;
    if (g.far < free + 2.2 && size < 0.4) { plant(bushes, bushLight, px, g.y - 0.15, pz, 0.6 + size * 1.6, 1); continue; }
    away.push(g.far); along.push(s); plant(cedars, glows, px, g.y - 0.6, pz, 0.72 + size * 0.62, 0.85 + size * 0.5);
  }
  /** many of one shape (MOLDS): where each stands, how it is turned, its light */
  const crowd = (stuff: string, list: number[][], lights: number[][]): Raw => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of list) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i]); hi[i] = Math.max(hi[i], q[i] + (i === 1 ? 26 : 0)); }
    const f = (a: number[][], n: number): { a: Float32Array; n: number } => ({ a: new Float32Array(a.flat()), n });
    return { stuff, order: -1, index: new Uint32Array(0), many: list.length, attrs: { spot: f(list.map((q) => q.slice(0, 4)), 4), turn: f(list.map((q) => q.slice(4, 6)), 2), light: f(lights, 4) }, ball: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 7] };
  };
  /** the same in lots of about ninety metres, so that what you cannot see costs nothing */
  const bunches = (stuff: string, list: number[][], lights: number[][]): Raw[] => { const lots = new Map<string, number[]>(); list.forEach((q, i) => { const k = `${Math.floor(q[0] / 90)},${Math.floor(q[2] / 90)}`; lots.set(k, [...(lots.get(k) ?? []), i]); }); return [...lots.values()].map((ids1) => crowd(stuff, ids1.map((i) => list[i]), ids1.map((i) => lights[i]))); };
  // the wood in stretches along the road, so what is behind you or far off to the side costs nothing
  const pickOf = (a: number[][], ids1: number[]): number[][] => ids1.map((i) => a[i]), BINS = 5, bins = Array.from({ length: BINS * 2 }, (): number[] => []);
  cedars.forEach((_, i) => { bins[Math.min(BINS - 1, Math.floor(along[i] / n * BINS)) + (away[i] < 26 ? 0 : BINS)].push(i); });
  const crowds = [...bins.map((ids1, i) => crowd(i < BINS ? 'tree' : 'grove', pickOf(cedars, ids1), pickOf(glows, ids1))), ...bunches('reed', reeds, reedLight), ...bunches('shrub', brush, brushLight), ...bunches('farleaf', oaks, oakLight), crowd('bush', bushes, bushLight), crowd(plan.snow ? 'leaf' : 'blossom', blooms, bloomLight)].filter((q) => q.many);

  // ---- the small town at the foot of the mountain, its lights seen from above
  const first: Lot[] = []; for (let i = 0; i < 1100 && first.length < 270; i++) {
    const p = path[Math.floor(rng.next() * path.length)], out = (rng.next() < 0.75 ? -hill : hill) * rng.range(wideOff + 262, wideOff + 640), along = p.x * ax + p.z * az, x = ax * along - az * out, z = az * along + ax * out; if (fence(x, z) < 26 || land(x, z).y > -0.5 || first.some((q) => Math.hypot(q.x - x, q.z - z) < 25)) continue;
    const h = rng.next() < 0.03 ? rng.range(24, 34) : rng.range(6, 13); first.push({ x, z, a: rng.range(-0.5, 0.5), w: rng.range(9, 17), l: rng.range(9, 18), h, kind: h > 20 ? 0 : 2, seed: rng.next(), s: -1e4, d: 0 });
  }
  const city = buildCity(route, sheet, { seed: plan.seed, rows: [], rings: 0, far: false, fenced: true, first }); for (const b of first) { if (b.h > 60) glint([b.x, b.h + 6, b.z], [1, 0.03, 0.02], 9); const some = [[1, 0.8, 0.55], [0.8, 0.95, 1], [1, 0.45, 0.16], [0.35, 1, 0.75]][Math.floor(rng.next() * 4)]; glint([b.x + b.w * 0.7, rng.range(3, 14), b.z], some, rng.range(4, 9)); }

  const meshes = [...city.meshes, raws.done('land', -2), c.raw('concrete', -4), m.raw('metal', -5), l.raw('glow', -5), k.raw('baked', -4), lit.raw('lit', -5), tubes.raw('tubes', -5)];
  return { meshes: [...meshes.filter((q) => q.index.length), ...crowds], halo };
}

/** Loose corners with their light. */
class Heap {
  private p: number[] = []; private n: number[] = []; private d: number[] = []; private u: number[] = []; private i: number[] = [];
  add(p: number[], n: number[], light: number[], a: number, b: number): number { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.d.push(light[0], light[1], light[2]); this.u.push(a, b); return this.p.length / 3 - 1; }
  quad(a: number, b: number, c: number, d: number): void { this.i.push(a, b, c, a, c, d); }
  tri(a: number, b: number, c: number): void { this.i.push(a, b, c); }
  done(stuff: string, order: number): Raw { const out = raw(stuff, order, this.i, { position: [this.p, 3], normal: [this.n, 3], glow: [this.d, 3], uv: [this.u, 2] }); this.p = []; this.n = []; this.d = []; this.u = []; this.i = []; return out; }
}
const raws = new Heap();

/** A cedar one unit wide and about 17 m tall: layers of hanging boughs with ragged rims. uv: 0 trunk or 1 needles, depth inside the crown. */
function cedar(layers: number, points: number): Raw {
  const h = new Heap(), R = new Rng(points), TALL = 17;
  const ring: number[] = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); ring.push(h.add([c * 0.3, -1.5, s * 0.3], [c, 0, s], [0, 0, 0], 0, 0), h.add([c * 0.17, 7, s * 0.17], [c, 0, s], [0, 0, 0], 0, 0)); if (i) h.quad(ring[i * 2 - 2], ring[i * 2 - 1], ring[i * 2 + 1], ring[i * 2]); }
  for (let j = 0; j < layers; j++) {
    const t = j / layers, y0 = 2.6 + t * (TALL - 4.2), wide = (3.05 * (1 - t) ** 0.8 + 0.42) * R.range(0.88, 1.1), high = (TALL - 2.6) / layers * 1.75, turn = R.range(0, 6), top = h.add([0, y0 + high, 0], [0, 1, 0], [0, 0, 0], 1, 0.15); let was = -1, start = -1;
    for (let i = 0; i <= points * 2; i++) {
      if (i === points * 2) { h.tri(top, start, was); break; }
      const a = turn + i / points * Math.PI, out = i % 2 ? 0.56 : R.range(0.86, 1.14), c = Math.cos(a), s = Math.sin(a), r = wide * out, v = h.add([c * r, y0 - (i % 2 ? -0.35 : R.range(0.25, 0.75)), s * r], [c * 0.8, 0.6, s * 0.8], [0, 0, 0], 1, i % 2 ? 0.45 : 1);
      if (was >= 0) h.tri(top, v, was); else start = v; was = v;
    }
  }
  return h.done('', 0);
}
/** low round growth at the edge of the wood */
function bush(): Raw {
  const h = new Heap(), R = new Rng(4);
  for (let q = 0; q < 26; q++) { const a = R.range(0, 6.28), up = R.range(0.1, 1.2), r = R.range(0.2, 0.95), c = Math.cos(a), s = Math.sin(a), x = c * r, z = s * r, l = R.range(0.5, 0.95), t = a + R.range(-0.7, 0.7), ct = Math.cos(t), st = Math.sin(t), n = [ct * 0.7, 0.7, st * 0.7]; h.tri(h.add([x - st * 0.32, up, z + ct * 0.32], n, [0, 0, 0], 1, 0.3), h.add([x + st * 0.32, up, z - ct * 0.32], n, [0, 0, 0], 1, 0.3), h.add([x + ct * l, up + R.range(-0.25, 0.5), z + st * l], n, [0, 0, 0], 1, 1)); }
  return h.done('', 0);
}
/** a round limb through spots, thinner towards its end. uv.y goes once around, for the bark */
function limbs(h: Heap, path: V[], radii: number[], sides: number): void {
  let e: V = [1, 0, 0], was: number[] = []; path.forEach((p, k) => {
    const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), f0 = unit(over(d, Math.abs(d[0]) > 0.9 ? [0, 0, 1] : e)); e = unit(over(f0, d)); const now: number[] = [];
    for (let i = 0; i <= sides; i++) { const t = i / sides * Math.PI * 2, n: V = [e[0] * Math.cos(t) + f0[0] * Math.sin(t), e[1] * Math.cos(t) + f0[1] * Math.sin(t), e[2] * Math.cos(t) + f0[2] * Math.sin(t)]; now.push(h.add([p[0] + n[0] * radii[k], p[1] + n[1] * radii[k], p[2] + n[2] * radii[k]], n, [0, 0, 0], 0, i / sides)); }
    if (was.length) for (let i = 0; i < sides; i++) h.quad(was[i], was[i + 1], now[i + 1], now[i]); was = now;
  });
}
/** A street tree, as a zelkova grows: a trunk that opens into limbs like a fan, branches, and twigs as pictures on small cards, thick in places, open in others. */
function broadleaf(light = false): Raw {
  const h = new Heap(), R = new Rng(23), fork: V = [0.1, 2.35, 0.04], tips: [V, number][] = [], mid: V = [0, 5.1, 0];
  limbs(h, [[0, -0.3, 0], [0.01, 0.08, 0], [0.03, 0.5, 0.01], [0.06, 1.4, 0.02], fork], [0.33, 0.25, 0.185, 0.155, 0.165], light ? 5 : 10);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.28 + R.range(-0.35, 0.35), r = R.range(1.25, 2.35), high = R.range(5, 6.7), at = (t: number, bend: number): V => [fork[0] + Math.cos(a + bend) * r * t ** 1.25, fork[1] + (high - fork[1]) * t, fork[2] + Math.sin(a + bend) * r * t ** 1.25], w = R.range(-0.25, 0.25);
    limbs(h, [[fork[0], fork[1] - 0.35, fork[2]], at(0.18, 0), at(0.45, w), at(0.75, w * 0.5), at(1, 0)], [0.1, 0.092, 0.066, 0.04, 0.012], light ? 3 : 7); tips.push([at(1, 0), 1], [at(0.72, w), 0.9]);
    for (const [t, side] of [[0.42, 1], [0.62, -1]]) { const b = at(t, w * t), q = a + side * R.range(0.6, 1.1), l = R.range(0.8, 1.35), e: V = [b[0] + Math.cos(q) * l, b[1] + R.range(0.35, 1), b[2] + Math.sin(q) * l]; if (!light) limbs(h, [b, [(b[0] + e[0]) / 2, (b[1] + e[1]) / 2 + 0.12, (b[2] + e[2]) / 2], e], [0.045, 0.03, 0.01], 5); tips.push([e, R.range(0.7, 1)]); }
  }
  tips.push([[0.15, 6.7, 0], 0.95]);
  for (const [t, big] of tips) for (let q = 0; q < (light ? 5 : 13) * big; q++) {
    const u = R.range(-1, 1), a = R.range(0, 6.28), f = Math.sqrt(1 - u * u), r = R.range(0.3, 1) ** 0.6 * big * 0.86, p: V = [t[0] + f * Math.cos(a) * r, t[1] + u * r * 0.62, t[2] + f * Math.sin(a) * r], n = unit([p[0] - mid[0] + (p[0] - t[0]) * 1.6, (p[1] - mid[1]) * 1.1 + (p[1] - t[1]) * 1.8 + 0.3, p[2] - mid[2] + (p[2] - t[2]) * 1.6]);
    // cards stand every way; the light sees the clump they belong to. Low twigs hang
    const w = unit([R.range(-1, 1), R.range(-0.8, 0.8), R.range(-1, 1)]), size = R.range(0.36, 0.56) * (light ? 1.5 : 1), e = unit(over(w, [R.range(-1, 1), 1, R.range(-1, 1)]), size), g = unit(over(w, e), size), out = Math.min(1, Math.hypot(p[0], (p[1] - 5.1) * 1.2, p[2]) / 2.7) * (0.62 + 0.38 * (u * 0.5 + 0.5)), pic = Math.floor(R.range(0, 4)), at = (x: number, y: number): number => h.add([p[0] + e[0] * x + g[0] * y, p[1] + e[1] * x + g[1] * y, p[2] + e[2] * x + g[2] * y], n, [pic & 1 ? -x : x, pic & 2 ? -y : y, 0], 1, out);
    h.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
  }
  return h.done('', 0);
}
/** A cherry tree in full bloom: a short dark trunk, long limbs that spread level, and twigs full of blossom as pictures on cards. */
function cherry(): Raw {
  const h = new Heap(), R = new Rng(11), fork: V = [0.2, 1.65, 0.08], tips: [V, number][] = [], mid: V = [0, 3.9, 0];
  limbs(h, [[0, -0.6, 0], [0, 0.05, 0], [0.04, 0.4, 0.01], [0.14, 1.05, 0.05], fork], [0.42, 0.33, 0.25, 0.22, 0.24], 9);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.28 + R.range(-0.3, 0.3), r = R.range(2.1, 3.3), high = R.range(3.7, 5.6), w = R.range(-0.4, 0.4), at = (t: number, bend: number): V => [fork[0] + Math.cos(a + bend) * r * t, fork[1] + (high - fork[1]) * t ** 0.8, fork[2] + Math.sin(a + bend) * r * t];
    limbs(h, [[fork[0], fork[1] - 0.4, fork[2]], at(0.16, 0), at(0.42, w), at(0.72, w * 0.4), at(1, 0)], [0.15, 0.13, 0.09, 0.05, 0.014], 6); tips.push([at(1, 0), 1], [at(0.68, w * 0.5), 0.95]);
    for (const [t, side] of [[0.4, 1], [0.64, -1], [0.84, 1]]) { const b = at(t, w * 0.6), q = a + side * R.range(0.6, 1.2), l = R.range(0.8, 1.5), e: V = [b[0] + Math.cos(q) * l, b[1] + R.range(-0.1, 0.7), b[2] + Math.sin(q) * l]; limbs(h, [b, [(b[0] + e[0]) / 2, (b[1] + e[1]) / 2 + 0.15, (b[2] + e[2]) / 2], e], [0.05, 0.032, 0.01], 4); tips.push([e, R.range(0.65, 0.95)]); }
  }
  tips.push([[0.2, 5.7, 0], 0.9]);
  for (const [t, big] of tips) for (let q = 0; q < 12 * big; q++) {
    const u = R.range(-1, 1), a = R.range(0, 6.28), f = Math.sqrt(1 - u * u), r = R.range(0.3, 1) ** 0.6 * big * 0.82, p: V = [t[0] + f * Math.cos(a) * r, t[1] + u * r * 0.55, t[2] + f * Math.sin(a) * r], n = unit([p[0] - mid[0] + (p[0] - t[0]) * 1.8, (p[1] - mid[1]) + (p[1] - t[1]) * 2 + 0.2, p[2] - mid[2] + (p[2] - t[2]) * 1.8]);
    const w = unit([R.range(-1, 1), R.range(-0.8, 0.8), R.range(-1, 1)]), size = R.range(0.34, 0.52), e = unit(over(w, [R.range(-1, 1), 1, R.range(-1, 1)]), size), g = unit(over(w, e), size), pic = Math.floor(R.range(0, 4)), out = 0.55 + 0.45 * (u * 0.5 + 0.5) * R.range(0.8, 1), at = (x: number, y: number): number => h.add([p[0] + e[0] * x + g[0] * y, p[1] + e[1] * x + g[1] * y, p[2] + e[2] * x + g[2] * y], n, [pic & 1 ? -x : x, pic & 2 ? -y : y, 0], 1, out);
    h.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
  }
  return h.done('', 0);
}
/** A weeping cherry, 8 m: an old leaning trunk, limbs that rise and bend over, and from them long strands of blossom that hang almost to the ground. */
function weeping(): Raw {
  const h = new Heap(), R = new Rng(23), fork: V = [0.35, 2.9, 0.1], mid: V = [0, 5, 0]; limbs(h, [[0, -0.6, 0], [0, 0.05, 0], [0.05, 0.6, 0], [0.22, 1.7, 0.08], fork], [0.6, 0.46, 0.36, 0.3, 0.32], 10);
  const card = (p: V, wide: number, long: number, out: number): void => { const a = R.range(0, 6.28), e: V = [Math.cos(a) * wide, R.range(-0.06, 0.06), Math.sin(a) * wide], g: V = [R.range(-0.08, 0.08), -long, R.range(-0.08, 0.08)], n = unit([p[0] - mid[0] - e[2] * 0.4, 0.5, p[2] - mid[2] + e[0] * 0.4]), pic = Math.floor(R.range(0, 4)), at = (x: number, y: number): number => h.add([p[0] + e[0] * x + g[0] * y, p[1] + e[1] * x + g[1] * y, p[2] + e[2] * x + g[2] * y], n, [pic & 1 ? -x : x, pic & 2 ? -y : y, 0], 1, out); h.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)); };
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.28 + R.range(-0.3, 0.3), r = R.range(2.6, 4.7), high = R.range(6, 8.3), w = R.range(-0.5, 0.5), at = (t: number): V => [fork[0] + Math.cos(a + w * t * (1 - t) * 2) * r * t, fork[1] + (high - fork[1]) * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) - Math.max(0, t - 0.72) * 3.4, fork[2] + Math.sin(a + w * t * (1 - t) * 2) * r * t];
    limbs(h, [[fork[0], fork[1] - 0.4, fork[2]], at(0.15), at(0.35), at(0.55), at(0.78), at(1)], [0.17, 0.15, 0.11, 0.075, 0.045, 0.012], 6);
    for (let q = 0; q < 18; q++) { const t = 0.28 + 0.72 * (q + R.next()) / 18, o = at(t), b = R.range(0, 6.28), s = R.range(0.1, 0.75), x = o[0] + Math.cos(b) * s, z = o[2] + Math.sin(b) * s, low = R.range(1.9, 3.9) + (1 - t) * 1.6; for (let y = o[1] + 0.15, k = 0; y > low; k++) { const size = Math.max(0.17, 0.4 - k * 0.035) * R.range(0.8, 1.15); card([x + Math.cos(b) * k * 0.05 + R.range(-0.06, 0.06), y - size, z + Math.sin(b) * k * 0.05 + R.range(-0.06, 0.06)], size * 0.6, size * 1.25, Math.min(1, R.range(0.35, 0.6) + 0.45 * Math.hypot(x, z) / 3.6)); y -= size * 1.3; } }
  }
  return h.done('', 0);
}
/** A Japanese cedar, 17 m: a straight bare trunk, and boughs that leave it level and hang at their ends, as pictures on cards. */
function sugi(rows: number, each: number): Raw {
  const h = new Heap(), R = new Rng(rows), TALL = 17; limbs(h, [[0, -1.5, 0], [0, 0.1, 0], [0, 1, 0], [0.04, 7, 0], [0, TALL - 0.8, 0]], [0.42, 0.34, 0.27, 0.19, 0.03], 8);
  for (let j = 0; j < rows; j++) for (let i = 0; i < each; i++) {
    const t = (j + R.range(0, 0.9)) / rows, y = 3.4 + t * (TALL - 4), l = (2.75 * (1 - t) ** 0.72 + 0.4) * R.range(0.78, 1.12), a = (i + (j % 2) / 2 + R.range(-0.18, 0.18)) / each * 6.283, c = Math.cos(a), s = Math.sin(a), wide = l * 0.5 + 0.22, tilt = R.range(-0.5, 0.5), drop = l * R.range(0.12, 0.34);
    // two bends: out from the trunk, then down
    const row = (u: number, d: number, v: number, out: number): [number, number] => { const x = c * u * l, z = s * u * l, w = wide * (0.55 + 0.45 * Math.sin(Math.min(1, u + 0.25) * Math.PI * 0.8)), at = (k: number): number => h.add([x - s * k * w * Math.cos(tilt), y - d + k * w * Math.sin(tilt) - Math.abs(k) * w * 0.3, z + c * k * w * Math.cos(tilt)], unit([c * 0.7 - s * k * 0.4, 0.62, s * 0.7 + c * k * 0.4]), [k, v, 0], 1, out); return [at(-1), at(1)]; };
    const p = row(0.04, -0.12, -0.96, 0.12), q = row(0.55, drop * 0.2, 0, 0.6), e = row(1.06, drop, 0.97, 1); h.quad(p[0], p[1], q[1], q[0]); h.quad(q[0], q[1], e[1], e[0]);
  }
  return h.done('', 0);
}
/** A garden bush: only twigs, no trunk. A metre in radius. */
/** A tuft of tall grass, one metre high: blades that rise together and bend over at their ends. uv: 1, height; glow x: tone of the blade. */
function reed(): Raw {
  const h = new Heap(), R = new Rng(9);
  for (let q = 0; q < 24; q++) {
    const a = R.range(0, 6.28), foot = R.range(0, 0.16), lean = R.range(0.12, 0.75), tall = R.range(0.55, 1.1), half = R.range(0.009, 0.02), c = Math.cos(a), s = Math.sin(a), tone = [R.next(), 0, 0]; let was: number[] | null = null;
    for (const t of [0, 0.4, 0.75, 1]) { const o = foot + lean * t * t, y = tall * (t - 0.3 * t * t * lean), k = half * (1 - t * t * 0.96), nn = unit([c * 0.5 - s * 0.2, 0.75, s * 0.5 + c * 0.2]), at = (e: number): number => h.add([c * o - s * k * e, y, s * o + c * k * e], nn, tone, 1, t); const now = [at(-1), at(1)]; if (was) h.quad(was[0], was[1], now[1], now[0]); was = now; }
  }
  return h.done('', 0);
}
function shrub(): Raw {
  const h = new Heap(), R = new Rng(31);
  for (let q = 0; q < 46; q++) {
    const a = R.range(0, 6.28), u = R.range(-0.25, 1), f = Math.sqrt(1 - Math.min(1, u * u)), r = R.range(0.45, 0.92), p: V = [f * Math.cos(a) * r, 0.42 + u * r * 0.95, f * Math.sin(a) * r], n = unit([p[0], p[1] - 0.1, p[2]]), w = unit([R.range(-1, 1) + n[0], R.range(-0.5, 0.9), R.range(-1, 1) + n[2]]), size = R.range(0.26, 0.4), e = unit(over(w, [R.range(-1, 1), 1, R.range(-1, 1)]), size), g = unit(over(w, e), size), pic = Math.floor(R.range(0, 4)), at = (x: number, y: number): number => h.add([p[0] + e[0] * x + g[0] * y, p[1] + e[1] * x + g[1] * y, p[2] + e[2] * x + g[2] * y], n, [pic & 1 ? -x : x, pic & 2 ? -y : y, 0], 1, Math.min(1, Math.hypot(p[0], p[1] - 0.2, p[2]) / 0.95));
    h.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
  }
  return h.done('', 0);
}

/** the shapes that stand there many times */
export const MOLDS: Record<string, (() => Raw) | undefined> = { tree: () => sugi(19, 6), grove: () => cedar(9, 9), bush, blossom: cherry, weeping, leaf: () => broadleaf(), /** the same tree from far away */ farleaf: () => broadleaf(true), shrub, reed };

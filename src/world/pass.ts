import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cos, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, modelWorldMatrix, normalize, normalWorldGeometry, positionLocal, positionWorld, sin, smoothstep, step, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import type { RoadPoint } from '../sim/road.ts';
import type { Route } from '../sim/route.ts';
import type { PassPlan } from '../sim/winding.ts';
import { Rng } from '../sim/rng.ts';
import { planCity, type Lot } from './city.ts';
import { DOT, LAMP, TUBE, cover, grime, hash1, hazed, map4, night, type N } from './night.ts';
import { Shape, type Raw } from './shape.ts';
import type { SignSheet } from './signs.ts';
import { BLACK, Bake, CONC, LACQUER, Lump, PAINTED, STONE, board, plate, type Built } from './loop.ts';
import { BOARD, cut } from './windingSigns.ts';

// The mountain pass: a hill grown around the road, cedars, stone walls, an old tunnel, a gorge, lanterns under
// cherry trees. Like the loop highway: road and plan in, plain numbers out, no page needed.

type V = [number, number, number];
const TOP = 0.98, POST = [0.27, 0.28, 0.27, 0.5], RAIL = [0.34, 0.35, 0.34, 0.7], POLE = [0.13, 0.1, 0.075, 0.3], DARK = [0.06, 0.062, 0.065, 0.4], IRON = [0.42, 0.055, 0.03, 0.6];
const ease = (a: number, b: number, v: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** which way the moon stands */
const MOON: V = [-0.42, 0.62, -0.66];

/** plain noise, the same everywhere */
const speck = (x: number, z: number): number => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x: number, z: number): number => { const i = Math.floor(x), j = Math.floor(z), u = ease(0, 1, x - i), v = ease(0, 1, z - j); return (speck(i, j) * (1 - u) + speck(i + 1, j) * u) * (1 - v) + (speck(i, j + 1) * (1 - u) + speck(i + 1, j + 1) * u) * v - 0.5; };

export function buildPass(route: Route, plan: PassPlan, sheet: Pick<SignSheet, 'wide' | 'tall'>): Built {
  const t0 = performance.now(), rng = new Rng(plan.seed), n = route.length, tone = plan.lamp, bake = new Bake(), pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }, { hill } = plan, [ha, hb] = plan.holes![0], shift = plan.seed % 977;
  bake.ground = [0.028, 0.03, 0.006]; bake.moon = { from: MOON, tone: [0.036, 0.05, 0.078] };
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
  interface Land { y: number; far: number; near: Spot; d: number }
  const land = (x: number, z: number): Land => {
    let best = 1e12, near = path[0], sum = 0, all = 0; for (let i = 0; i < path.length; i++) { const p = path[i], dx = p.x - x, dz = p.z - z, r = dx * dx + dz * dz; if (r < best) { best = r; near = p; } if (i % 3 === 0) { const q = 1 / ((r + 60) * (r + 60)); sum += p.g * q; all += q; } }
    const dx = x - near.x, dz = z - near.z, cs = Math.cos(near.psi), sn = Math.sin(near.psi), along = dx * sn - dz * cs, d = dx * cs + dz * sn, far = Math.sqrt(best), s = Math.max(0, Math.min(n, near.s + Math.max(-3, Math.min(3, along)))), off = Math.max(Math.abs(d), far - 3);
    const g = bed(s), up = ((x - near.x) * -az + (z - near.z) * ax) * hill; // metres toward the mountain side
    let y = sum / all; y += (up > 0 ? Math.min(up * 0.62, 46 + up * 0.12) : Math.max(up * 0.5, -60)) * (off / (off + 26));
    y += (noise(x / 47 + shift, z / 47) * 17 + noise(x / 17, z / 17 + shift) * 5.5 + noise(x / 6, z / 6) * 1.5) * ease(8, 46, off);
    if (within(s, plan.lookout, 14) && up < 0) y -= ease(6, 40, off) * 16; // nothing in the way of the view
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
    const p = m.world(s, -LAMP.reach, LAMP.high - 0.05); glint(p, glass, 4.6); bake.add(p, tone, 34);
    if (i && !inHole(s - LAMP.gap, 8)) for (const e of [-0.65, 0.65]) { const q0: V = [s - LAMP.gap, -w(s - LAMP.gap) - 0.75 + e, 9.6]; let was = q0; for (let j = 1; j <= 8; j++) { const t = j / 8, ss = s - LAMP.gap * (1 - t), next: V = [ss, -w(ss) - 0.75 + e, 9.6 - Math.sin(t * Math.PI) * 0.7]; m.pipe(was, next, 0.022, undefined, 4, DARK); was = next; } }
  }
  const PAPER = [[1, 0.42, 0.2], [1, 0.3, 0.32], [1, 0.74, 0.5]];
  { const [a, b] = plan.cherry, step1 = 5.1, c1 = Math.floor((b - a) / step1);
    for (const e of [-1, 1]) for (let i = 0; i <= c1; i++) { // strings of paper lanterns from pole to pole
      const s = a + i * step1; if (lifted(s) || inHole(s, 10)) continue; const q = i % 4, d = (x: number): number => e * (w(x) + 1.15), hang = (x: number): number => 3.95 - 0.55 * Math.sin((x % 4) / 4 * Math.PI);
      if (q === 0) m.pipe([s, d(s), -0.8], [s, d(s), 4.2], 0.06, undefined, 8, [0.3, 0.05, 0.03, 0.3]);
      else { const t = PAPER[(i + (e > 0 ? 1 : 0)) % 3], y = hang(q) - 0.62; l.pipe([s, d(s), y], [s, d(s), y + 0.21], 0.12, 0.23, 12, [...t, 2.6]); l.pipe([s, d(s), y + 0.21], [s, d(s), y + 0.42], 0.23, 0.12, 12, [...t, 2.6]); m.pipe([s, d(s), y + 0.42], [s, d(s), hang(q)], 0.012, undefined, 4, DARK); m.pipe([s, d(s), y - 0.05], [s, d(s), y], 0.09, undefined, 8, DARK); const p = l.world(s, d(s), y + 0.2); glint(p, t, 1.7); bake.add(p, t, 2.6); }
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
    for (const d of [-1.65, -0.55, 0.55, 1.65]) l.box(s + way * 0.72, d, 8.28, 0.03, 0.62, 0.5, [1, 0.78, 0.4, 1.1]);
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
  const strip = new Shape(route), RIB = [0, 2.2, 5, 8.6, 12.6]; // place.z of the ground is not needed: there we keep how deep it lies under the road
  const dressed = (x: number, y: number, z: number, nx: number, ny: number, nz: number): V => bake.at(x, y, z, nx, ny, nz);
  for (const e of [-1, 1]) runs(0, end, GAP, (s) => !inHole(s, -0.2) || inHole(s, 0) === false, (a, b) => {
    let last: number[] = [];
    for (let s = a; s <= b + 0.01; s += GAP) {
      const up = lifted(s) ? bed(s) - route.height(s) : wall(s, e), base = lifted(s) ? 0.2 : up > 0 ? 1.12 : 0.21, y0 = route.height(s), pts = RIB.map((r, i): V => { const d = e * (w(s) + base + r), [x, z] = spotAt(s, d), g = land(x, z).y; return [x, i === 0 ? y0 + up - (lifted(s) ? 0.3 : up > 0 ? 0.02 : 0.05) : Math.max(g, i === 1 && up > 0 ? y0 + up : -99) - (i === RIB.length - 1 ? 1.1 : 0), z]; }), row: number[] = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(pts.length - 1, i + 1)], run = Math.hypot(q1[0] - q0[0], q1[2] - q0[2]) || 1, sl = (q1[1] - q0[1]) / run, l2 = Math.hypot(sl, 1), ox = (q1[0] - q0[0]) / run, oz = (q1[2] - q0[2]) / run, nn: V = [-ox * sl / l2, 1 / l2, -oz * sl / l2], cs = dressed(p[0], p[1], p[2], ...nn); row.push(raws.add(p, nn, cs, 0, ease(8, 30, y0 - p[1]))); }
      if (last.length) for (let i = 0; i + 1 < row.length; i++) raws.quad(last[i], last[i + 1], row[i + 1], row[i]); last = row;
    }
  });
  void strip;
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
    return ids[at] = raws.add([x, ys[at], z], nn, dressed(x, ys[at], z, ...nn), 0, ease(8, 34, grid[at].near.y - ys[at]));
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const q = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i]; if (q.every((a) => ys[a] < -0.9)) continue;
    const some = q.map((a) => kinds[a]); if (some.includes(1) && some.includes(2)) continue; // the mouths of the tunnel
    if (q.some((a) => fence(x0 + (a % (nx + 1)) * CELL, z0 + Math.floor(a / (nx + 1)) * CELL) < 0.5)) continue;
    raws.quad(idOf(i, j), idOf(i, j + 1), idOf(i + 1, j + 1), idOf(i + 1, j));
  }

  // ---- trees
  const cedars: number[][] = [], glows: number[][] = [], bushes: number[][] = [], bushLight: number[][] = [], blooms: number[][] = [], bloomLight: number[][] = [];
  /** light on a tree: colour near its foot, and how the lamp side leans */
  const plant = (list: number[][], lights: number[][], x: number, y: number, z: number, size: number, high: number): void => { list.push([x, y, z, size, rng.range(0, 6.28), high]); const q = bake.at(x, y + 3, z, 0, 0.2, 0); lights.push([q[0], q[1], q[2], speck(x, z)]); };
  { const [a, b] = plan.cherry; for (const e of [-1, 1]) for (let s = a + (e > 0 ? 3 : 8); s < b; s += rng.range(8.5, 11.5)) { if (lifted(s) || inHole(s, 12)) continue; const d = e * (w(s) + rng.range(2.9, 3.8)), [x, z] = spotAt(s, d); if (path.some((p) => Math.abs(p.s - s) > 40 && Math.hypot(p.x - x, p.z - z) < 11)) continue; const y = route.height(s) + wall(s, e) - 0.5; plant(blooms, bloomLight, x, y, z, rng.range(0.86, 1.15), 1); keep.push([x, z, 6.4]); } }
  const TREE = 6.6; for (let z = z0; z < z1; z += TREE) for (let x = x0; x < x1; x += TREE) {
    const px = x + rng.range(-2.7, 2.7), pz = z + rng.range(-2.7, 2.7), pick = rng.next(), size = rng.next(); if (fence(px, pz) < 26) continue;
    const i = Math.round((px - x0) / CELL), j = Math.round((pz - z0) / CELL), rough = grid[Math.max(0, Math.min(nz, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))]; if (rough.far > 120 || pick > (rough.far < 30 ? 0.92 : rough.far < 62 ? 0.5 : 0.24)) continue;
    const g = land(px, pz), s = g.near.s, free = w(s) + 3.4 + wall(s, Math.sign(g.d)) * 0.25; if (g.far < free || (g.near.y - g.near.g > 0.6 && g.far < w(s) + 5) || g.y < 0.4) continue;
    if (within(s, plan.lookout, 4) && g.d * -hill > 0 && g.far < 90) { if (g.far > 9 && pick < 0.2) plant(bushes, bushLight, px, g.y - 0.2, pz, 0.8 + size, 1); continue; }
    if (keep.some((q) => Math.hypot(q[0] - px, q[1] - pz) < q[2]) || (within(s, plan.cherry, 2) && g.far < 13)) continue;
    if (g.far < free + 2.2 && size < 0.4) { plant(bushes, bushLight, px, g.y - 0.15, pz, 0.6 + size * 1.6, 1); continue; }
    plant(cedars, glows, px, g.y - 0.6, pz, 0.72 + size * 0.62, 0.85 + size * 0.5);
  }
  const crowd = (use: 'tree' | 'blossom', raw: Raw, list: number[][], lights: number[][]): NonNullable<Built['crowds']>[number] => ({ use, raw, spots: new Float32Array(list.flat()), light: new Float32Array(lights.flat()) });
  const near: number[] = [], far: number[] = []; cedars.forEach((p, i) => { const at = land(p[0], p[2]).far; (at < 26 ? near : far).push(i); });
  const pickOf = (a: number[][], ids1: number[]): number[][] => ids1.map((i) => a[i]);
  const crowds = [crowd('tree', cedar(9, 11), pickOf(cedars, near), pickOf(glows, near)), crowd('tree', cedar(5, 7), pickOf(cedars, far), pickOf(glows, far)), crowd('tree', bush(), bushes, bushLight), crowd('blossom', cherry(), blooms, bloomLight)].filter((q) => q.spots.length);

  // ---- the city at the foot of the mountain
  const first: Lot[] = []; for (let i = 0; i < 700 && first.length < 190; i++) {
    const p = path[Math.floor(rng.next() * path.length)], out = (rng.next() < 0.75 ? -hill : hill) * rng.range(wideOff + 262, wideOff + 640), along = p.x * ax + p.z * az, x = ax * along - az * out, z = az * along + ax * out; if (fence(x, z) < 26 || first.some((q) => Math.hypot(q.x - x, q.z - z) < 36)) continue;
    const h = rng.next() < 0.12 ? rng.range(60, 96) : rng.range(12, 40); first.push({ x, z, a: rng.range(-0.5, 0.5), w: rng.range(16, 30), l: rng.range(16, 30), h, kind: h > 60 ? 3 : 1, seed: rng.next(), s: -1e4, d: 0 });
  }
  const city = planCity(route, sheet, { seed: plan.seed, rows: [], rings: 0, far: false, fenced: true, first }); for (const b of first) { if (b.h > 60) glint([b.x, b.h + 6, b.z], [1, 0.03, 0.02], 9); const some = [[1, 0.8, 0.55], [0.8, 0.95, 1], [1, 0.45, 0.16], [0.35, 1, 0.75]][Math.floor(rng.next() * 4)]; glint([b.x + b.w * 0.7, rng.range(3, 14), b.z], some, rng.range(4, 9)); }

  const meshes: Built['meshes'] = [{ use: 'land', order: -2, raw: raws.done() }, { use: 'concrete', order: -4, raw: c.raw() }, { use: 'metal', order: -5, raw: m.raw() }, { use: 'glow', order: -5, raw: l.raw() }, { use: 'baked', order: -4, raw: k.raw() }, { use: 'lit', order: -5, raw: lit.raw() }, { use: 'tubes', order: -5, raw: tubes.raw() }];
  return { meshes: meshes.filter((q) => q.raw.index.length), crowds, halo, city, ms: performance.now() - t0 };
}

/** Loose corners with their light. */
class Heap {
  private p: number[] = []; private n: number[] = []; private d: number[] = []; private u: number[] = []; private i: number[] = [];
  add(p: number[], n: number[], light: number[], a: number, b: number): number { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.d.push(light[0], light[1], light[2]); this.u.push(a, b); return this.p.length / 3 - 1; }
  quad(a: number, b: number, c: number, d: number): void { this.i.push(a, b, c, a, c, d); }
  tri(a: number, b: number, c: number): void { this.i.push(a, b, c); }
  done(): Raw { const f = (a: number[], n: number): [Float32Array, number] => [new Float32Array(a), n], raw: Raw = { index: new Uint32Array(this.i), at: { position: f(this.p, 3), normal: f(this.n, 3), glow: f(this.d, 3), uv: f(this.u, 2) } }; this.p = []; this.n = []; this.d = []; this.u = []; this.i = []; return raw; }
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
  return h.done();
}
/** low round growth at the edge of the wood */
function bush(): Raw {
  const h = new Heap(), R = new Rng(4);
  for (let q = 0; q < 26; q++) { const a = R.range(0, 6.28), up = R.range(0.1, 1.2), r = R.range(0.2, 0.95), c = Math.cos(a), s = Math.sin(a), x = c * r, z = s * r, l = R.range(0.5, 0.95), t = a + R.range(-0.7, 0.7), ct = Math.cos(t), st = Math.sin(t), n = [ct * 0.7, 0.7, st * 0.7]; h.tri(h.add([x - st * 0.32, up, z + ct * 0.32], n, [0, 0, 0], 1, 0.3), h.add([x + st * 0.32, up, z - ct * 0.32], n, [0, 0, 0], 1, 0.3), h.add([x + ct * l, up + R.range(-0.25, 0.5), z + st * l], n, [0, 0, 0], 1, 1)); }
  return h.done();
}
/** A cherry tree in full bloom: crooked trunk, and clouds of blossom made of many small clusters. */
function cherry(): Raw {
  const h = new Heap(), R = new Rng(11), limb = (a: V, b: V, r0: number, r1: number): void => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = new THREE.Vector3(0.3, 0.1, 1).cross(d).normalize(), f = new THREE.Vector3().crossVectors(d, e); let was: number[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI * 2, n = [e.x * Math.cos(t) + f.x * Math.sin(t), e.y * Math.cos(t) + f.y * Math.sin(t), e.z * Math.cos(t) + f.z * Math.sin(t)], now = [h.add([a[0] + n[0] * r0, a[1] + n[1] * r0, a[2] + n[2] * r0], n, [0, 0, 0], 0, 0), h.add([b[0] + n[0] * r1, b[1] + n[1] * r1, b[2] + n[2] * r1], n, [0, 0, 0], 0, 0)]; if (i) h.quad(was[0], was[1], now[1], now[0]); was = now; } };
  limb([0, -0.6, 0], [0.25, 1.9, 0.1], 0.3, 0.22); const tips: V[] = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + R.range(-0.3, 0.3), r = R.range(1.9, 2.9), mid: V = [0.25 + Math.cos(a) * r * 0.5, 3.2 + R.range(-0.2, 0.5), 0.1 + Math.sin(a) * r * 0.5], tip: V = [Math.cos(a) * r, 4.6 + R.range(-0.4, 1.1), Math.sin(a) * r]; limb([0.25, 1.9, 0.1], mid, 0.15, 0.1); limb(mid, tip, 0.1, 0.04); tips.push(tip, [mid[0] * 1.2, mid[1] + 1.7, mid[2] * 1.2]); }
  tips.push([0, 6.1, 0]);
  for (const t of tips) for (let q = 0; q < 46; q++) {
    const u = R.range(-1, 1), a = R.range(0, 6.28), f = Math.sqrt(1 - u * u), n: V = [f * Math.cos(a), u, f * Math.sin(a)], r = R.range(0.82, 1.28), p: V = [t[0] + n[0] * r * 1.25, t[1] + n[1] * r * 0.85, t[2] + n[2] * r * 1.25], size = R.range(0.2, 0.36), tilt = R.range(0, 6.28);
    const e = new THREE.Vector3(...n).cross(new THREE.Vector3(Math.cos(tilt), 0.4, Math.sin(tilt))).normalize().multiplyScalar(size), g = new THREE.Vector3(...n).cross(e).normalize().multiplyScalar(size), deep = R.next(), at = (x: number, y: number): number => h.add([p[0] + e.x * x + g.x * y, p[1] + e.y * x + g.y * y, p[2] + e.z * x + g.z * y], n, [0, 0, 0], 1, deep);
    const mid = at(0, 0), rim: number[] = []; for (let i = 0; i < 6; i++) { const b = i / 6 * 6.28, l = i % 2 ? 0.72 : 1.12; rim.push(at(Math.cos(b) * l, Math.sin(b) * l)); } for (let i = 0; i < 6; i++) h.tri(mid, rim[i], rim[(i + 1) % 6]);
  }
  return h.done();
}

// ---- materials ------------------------------------------------------------------------------------------------

const MIST = [0.052, 0.062, 0.084];
/** pale mist that lies where the ground drops away from the road */
const misty = (c: N, deep: N): N => { const p: N = positionWorld.xz, w: N = map4(grime.wear, p.div(170).add(vec2(night.time.mul(0.0022), night.time.mul(0.0013)))).y; return mix(c, vec3(MIST[0], MIST[1], MIST[2]).mul(w.mul(0.7).add(0.65)), deep.mul(smoothstep(0.12, 0.72, w.add(deep.mul(0.35)))).mul(0.86)); };

/** Forest floor, rock where it is steep. glow: baked light, uv.y: how deep under the road. */
export function landMaterial(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const p: N = positionWorld, n: N = normalWorldGeometry.toVar(), steep: N = smoothstep(0.84, 0.66, abs(n.y)).toVar();
    const q: N = mix(p.xz, vec2(p.x.add(p.z), p.y.mul(1.3)), steep), a: N = map4(grime.wear, p.xz.div(13)).toVar(), b: N = map4(grime.concrete, q.div(5.5)).toVar(), d: N = map4(grime.asphalt, q.div(2.6)).toVar(), near: N = smoothstep(0.5, 0.06, fwidth(q.x).max(fwidth(q.y)));
    const litter: N = mix(vec3(0.075, 0.058, 0.036), vec3(0.055, 0.085, 0.035), smoothstep(0.38, 0.66, a.y)).mul(mix(float(0.8), d.w.mul(1.1).add(0.3), near)).mul(a.z.mul(0.6).add(0.6));
    const rock: N = mix(vec3(0.15, 0.145, 0.13), vec3(0.24, 0.23, 0.21), b.x).mul(b.y.mul(-0.55).add(1)).mul(mix(float(0.85), d.z.mul(0.7).add(0.5), near)), c: N = mix(litter, mix(rock, litter, smoothstep(0.6, 0.85, a.z).mul(0.6)), steep);
    return hazed(misty(c.mul((attribute('glow', 'vec3') as N)).mul(1.5), (attribute('uv', 'vec2') as N).y));
  })() as N;
  return m;
}

/** Shared by all trees. `spot` x y z size, `turn` angle, height; `glow` light and a number of its own. */
function grown(shade: (kind: N, deep: N, own: N, n: N, high: N) => N): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), spot: N = attribute('spot', 'vec4'), turn: N = attribute('turn', 'vec2'), k: N = attribute('uv', 'vec2'), g: N = attribute('light', 'vec4');
  const cs: N = cos(turn.x), sn: N = sin(turn.x), spin = (v: N): N => vec3(v.x.mul(cs).sub(v.z.mul(sn)), v.y, v.x.mul(sn).add(v.z.mul(cs)));
  const sway: N = sin(night.time.mul(0.9).add(spot.x.mul(0.3)).add(positionLocal.y.mul(0.2))).mul(positionLocal.y.max(0).pow(1.5)).mul(0.0022);
  m.positionNode = spin(positionLocal.mul(vec3(1, turn.y, 1))).mul(spot.w).add(spot.xyz).add(vec3(sway, 0, sway.mul(0.6)));
  const n: N = varying(normalize(modelWorldMatrix.mul(vec4(spin(attribute('normal', 'vec3')), 0)).xyz)), high: N = varying(positionLocal.y), light: N = varying(g), kind: N = varying(k.x), deep: N = varying(k.y);
  m.colorNode = Fn(() => hazed(shade(kind, deep, light, normalize(n), high)))() as N;
  return m;
}
export function treeMaterial(): THREE.MeshBasicNodeMaterial {
  return grown((kind, deep, light, n, high) => {
    const w: N = map4(grime.wear, vec2(positionWorld.x.add(positionWorld.z), positionWorld.y).div(3.1)).toVar(), frond: N = w.w.mul(0.9).add(0.45);
    const needles: N = mix(vec3(0.028, 0.045, 0.02), vec3(0.075, 0.125, 0.05), light.w.mul(0.5).add(deep.mul(0.5))).mul(frond), bark: N = vec3(0.115, 0.075, 0.05).mul(w.y.mul(0.8).add(0.5));
    const moon: N = dot(n, vec3(...MOON)).max(0).mul(0.85).add(0.16), up: N = exp(high.sub(7).max(0).mul(-0.22)); // lamps reach only the lower boughs
    return mix(bark, needles, kind).mul(light.xyz.mul(up).mul(2.1).add(vec3(0.1, 0.14, 0.2).mul(moon))).mul(mix(float(1), deep.mul(0.75).add(0.32), kind));
  });
}
export function blossomMaterial(): THREE.MeshBasicNodeMaterial {
  return grown((kind, deep, light, n, high) => {
    const petals: N = mix(vec3(0.62, 0.3, 0.38), vec3(0.98, 0.72, 0.78), deep), bark: N = vec3(0.09, 0.055, 0.045), under: N = n.y.mul(-0.35).add(0.75), glow: N = light.xyz.mul(1.6).add(vec3(0.05, 0.035, 0.03));
    return mix(bark, petals, kind).mul(glow.mul(under).add(vec3(0.09, 0.115, 0.17).mul(dot(n, vec3(...MOON)).max(0).mul(0.8).add(0.2)))).mul(mix(float(1), smoothstep(1, 5, high).mul(0.4).add(0.7), kind));
  });
}
/** 1 on the mountain: there the sky is dark enough for the moon */
export const moonlit = uniform(0);
/** the moon and a few stars, added to the night sky. `y` how high this spot of the sky is */
export const moon = (way: N, y: N): N => {
  const to: N = vec3(...MOON).normalize(), c: N = dot(way, to), side: N = cross(way, to).length(), disc: N = smoothstep(0.034, 0.0325, side).mul(step(0, c)), marks: N = map4(grime.wear, vec2(way.x, way.y).mul(9)).y.mul(0.5).add(0.62);
  const cell: N = floor(way.mul(95)), id: N = hash1(cell.x.add(cell.y.mul(7.3)).add(cell.z.mul(13.7))), star: N = step(0.985, id).mul(smoothstep(0.3, 0.1, fract(way.mul(95)).sub(0.5).length())).mul(id.sub(0.985).mul(24));
  return vec3(1, 0.95, 0.84).mul(disc.mul(marks).mul(1.5).add(exp(side.mul(-9)).mul(0.055).mul(step(0, c)))).add(vec3(0.8, 0.88, 1).mul(star).mul(smoothstep(0.12, 0.4, y))).mul(moonlit);
};
void cover; void max; void min; void PAINTED;

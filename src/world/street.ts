import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, cross, dot, float, floor, fract, fwidth, max, min, mix, mod, normalWorldGeometry, normalize, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3 } from 'three/tsl';
import type { Part } from '../sim/endless.ts';
import type { RoadPoint } from '../sim/road.ts';
import { LANE_WIDTH } from '../sim/road.ts';
import { Rng } from '../sim/rng.ts';
import { Boxes, wallLook } from './city.ts';
import type { Mirror } from './mirror.ts';
import { LAMP, cover, grime, hash, hash1, hazed, inStreet, map4, night, partStart, single, type N } from './night.ts';
import { Shape } from './shape.ts';
import type { SignSheet } from './signs.ts';
import { asphalt, type Ground } from './surface.ts';

// A street at ground level: the base every city place of the endless road stands on. The road comes down a ramp, runs between
// kerbs, pavements and houses, and climbs back up. What makes a street Shibuya or Osaka lives in the files of those places.

/** height of the pavement above the road */
export const KERB = 0.15;
const WALLS = 0.98, UNDER = 8; // height of the highway walls; how far the paving runs on below the houses
const STEEL = [0.3, 0.31, 0.31, 0.5], DARK = [0.05, 0.052, 0.056, 0.45], IVORY = [0.46, 0.45, 0.41, 0.5], YELLOW = [0.6, 0.4, 0.03, 0.4];

export interface StreetStuff { floor: THREE.Material; shop: THREE.Material; wall: THREE.Material }
export const streetMaterials = (mirror: Mirror, sheet: SignSheet): StreetStuff => ({ floor: floorLook(mirror), shop: shopLook(), wall: wallLook(sheet) });

/** One house in the front row, in road metres. d is its front wall, side says which side of the road. */
export interface House { side: number; from: number; to: number; d: number; deep: number; high: number; kind: number; seed: number }

/** kerb to house front at this metre */
export const front = (part: Part, s: number): number => part.edge(s) + part.plan.street!.walk;
/** stretches of pavement: the street without the openings of its side streets */
export function walks(part: Part): [number, number][] {
  const [a, b] = part.street!, out: [number, number][] = []; let from = a;
  for (const c of part.plan.street!.crossings) if (c.side) { out.push([from, c.at - c.side]); from = c.at + c.side; }
  out.push([from, b]); return out;
}

/** Houses wall to wall along both sides, with a narrow gap now and then. A place may change the list before it is built. */
export function houses(part: Part, high: [number, number] = [16, 38]): House[] {
  const rng = new Rng(part.plan.seed), list: House[] = [];
  for (const side of [-1, 1]) for (const [a, b] of walks(part)) for (let s = a; s < b - 5;) {
    let l = rng.range(9, 19); if (b - s - l < 8) l = b - s;
    if (l > 24) l /= 2;
    let d = 0; for (let q = s; q <= s + l + 0.1; q += l / 6) d = Math.max(d, front(part, q));
    const h = rng.range(high[0], high[1]);
    list.push({ side, from: s, to: s + l, d, deep: 14, high: h, kind: rng.next() < 0.6 ? 1 : 2, seed: rng.next() });
    s += l + (rng.next() < 0.16 ? 2.6 : 0.12);
  }
  return list;
}

/** A box in road metres with the wall shader of the city: kinds as in city.ts, 8 for plain wall. d0 < d1. */
export function block(boxes: Boxes, part: Part, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, kind: number, seed: number, tint: number[]): void {
  const shape = new Shape(part), pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }, psi = part.at((s0 + s1) / 2, pt).psi, sn = Math.sin(psi), cs = Math.cos(psi);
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

/** The road and everything flat beside it, in one mesh. data.x says what it is, see floorLook. */
export function streetFloor(part: Part, f: Shape): void {
  const [a, b] = part.street!, { crossings, walk } = part.plan.street!, w = (s: number): number => part.edge(s), wide = walk + UNDER;
  const lane = (from: number, to: number, data: number[] = [0]): void => { if (to - from > 0.01) f.sweep(from, to, 1.5, (s) => [[-w(s), 0], [-w(s) / 3, 0], [w(s) / 3, 0], [w(s), 0]], data); };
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
  for (const [p, q] of walks(part)) for (const k of [-1, 1]) f.sweep(p, q, 1.5, (s) => { const o: [number, number][] = [[k * w(s), 0], [k * (w(s) + 0.02), KERB], [k * (w(s) + wide), KERB]]; return k > 0 ? o : o.reverse(); }, [4, k, wide + Math.hypot(0.02, KERB)]);
  // paving beside the lower part of the ramps, so the houses there do not stand in the dark
  for (const [p, q] of [[a - 46, a], [b, b + 46]]) for (const k of [-1, 1]) f.sweep(p, q, 2, (s) => { const h = KERB - part.height(s), o: [number, number][] = [[k * (w(s) + 0.4), h - 0.02], [k * (w(s) + 0.42), h], [k * (w(s) + wide), h]]; return k > 0 ? o : o.reverse(); }, [4, k, wide]);
}

/** Arrows and words painted on the road, white on black. Rows: arrows, speed, destination, "slow". One cell per lane. */
function writing(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 768; c.height = 2048;
  const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 768, 2048); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif';
  const head = (x: number, y: number, turn: number, k = 1): void => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, k); g.beginPath(); g.moveTo(0, -80); g.lineTo(46, 20); g.lineTo(-46, 20); g.fill(); g.restore(); };
  const arrow = (col: number, ways: number[]): void => { const x = col * 256 + 128; g.fillRect(x - 13, 130, 26, 340); if (ways.includes(0)) head(x, 110, 0, 1.2); for (const s of ways) if (s) { g.fillRect(Math.min(x, x + s * 62), 236, 62, 40); head(x + s * 58, 256, s * Math.PI / 2, 1); } };
  arrow(0, [-1, 0]); arrow(1, [0]); arrow(2, [0, 1]);
  // tall letters, as they are painted for drivers who see them at a flat angle
  const word = (row: number, col: number, t: string, tall: number): void => { const n = [...t]; n.forEach((l, i) => { g.save(); g.translate(col * 256 + 128, row * 512 + 256 + (i - (n.length - 1) / 2) * tall); g.scale(1, tall / 214); g.font = `700 186px ${FONT}`; g.fillText(l, 0, 0); g.restore(); }); };
  for (let i = 0; i < 3; i++) { g.save(); g.translate(i * 256 + 128, 768); g.scale(1, 2.1); g.font = `700 190px ${FONT}`; g.fillText('40', 0, 0, 220); g.restore(); word(3, i, '徐行', 240); }
  word(2, 0, '駅前', 240); word(2, 1, '直進', 240); word(2, 2, '公園', 240);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

/** data.x: 0 road with lane lines, 1 zebra (y middle), 2 road with writing (y start, z row), 3 scramble (y middle, z half length, w half width), 4 pavement (y side, z width), 5 side street (y middle, z half width, w its start), 6 bare road */
function floorLook(mirror: Mirror): THREE.Material {
  const k: N = attribute('data', 'vec4'), is = (n: number): N => step(abs(k.x.sub(n)), 0.5), words = writing();
  return asphalt(mirror, {
    lines: () => max(is(0), is(2)),
    ground: ({ at, wide, far, base, paint, slab }: Ground) => {
      const s: N = at.x.sub(partStart).sub(k.y).toVar(), d: N = at.y, ws: N = max(fwidth(at.x), 0.0008), wd: N = max(fwidth(d), 0.0008);
      // bars that lie along the road, `gap` apart; `bar` is the middle of the bar this spot belongs to
      const bars = (v: N, gap: number, w: N): N => cover(abs(mod(v, gap).sub(gap / 2)), gap * 0.25, w), bar = (v: N, gap: number): N => floor(v.div(gap)).add(0.5).mul(gap);
      const D: N = d.add(40.5), mid: N = bar(D, 0.9).sub(40.5);
      const zebra: N = bars(D, 0.9, wd).mul(step(abs(mid), 5.6)).mul(is(1)).mul(cover(abs(s), 1.95, ws));
      // scramble: a band at each end, a band along each side street, and both diagonals, all of bars with square ends
      const L: N = k.z, W: N = k.w, D2: N = d.add(41.25), mid2: N = bar(D2, 1.1).sub(41.25), lean: N = L.sub(5).div(W.sub(1.5));
      const cross1: N = abs(s.sub(mid2.mul(lean))), cross2: N = abs(s.add(mid2.mul(lean))), along: N = bars(D2, 1.1, wd);
      const ends: N = cover(abs(abs(s).sub(L.sub(2.6))), 2.3, ws), cross0: N = max(cover(cross1, 3.4, ws), cover(cross2, 3.4, ws)).mul(cover(abs(s), L.sub(5.6), ws));
      const big: N = along.mul(max(ends, cross0)).mul(is(3));
      // the side street has its own bars, across the road: they pass quickly, so at speed they melt into an even grey
      const own: N = abs(d).sub(k.w), sideBars: N = mix(float(0.5), bars(at.x.sub(partStart).sub(k.y).add(40), 1.8, ws), single(1.8)).mul(cover(abs(own.sub(2.6)), 2, wd)).mul(is(5)).mul(step(abs(s), k.z.sub(0.5)));
      const sideLine: N = is(5).mul(cover(abs(s), 0.07, ws)).mul(step(7, own)).mul(step(0.5, fract(own.div(9)))).add(is(5).mul(cover(abs(own.sub(6.4)), 0.22, wd)).mul(step(0, s)));
      // writing and stop line
      const col: N = floor(d.div(LANE_WIDTH).add(1.5)).clamp(0, 2), inLane: N = d.div(LANE_WIDTH).add(1.5).sub(col).sub(0.5).mul(LANE_WIDTH / 2.7).add(0.5), v: N = float(1).sub(s.sub(1.2).div(8.2));
      const inside: N = step(abs(inLane.sub(0.5)), 0.49).mul(step(abs(v.sub(0.5)), 0.495)), mark: N = (texture(words, vec2(col.add(inLane.clamp(0.01, 0.99)).div(3), k.z.add(v.clamp(0.004, 0.996)).div(4))) as N).r.mul(inside).mul(is(2));
      const stop: N = is(2).mul(step(k.z, 0.5)).mul(cover(abs(s.sub(11.4)), 0.225, ws)).mul(step(abs(d), LANE_WIDTH * 1.5));
      const speed: N = is(2).mul(cover(abs(k.z.sub(1)), 0.5, float(0.01)));
      const wearOff: N = float(1).sub(smoothstep(0.45, 1, wide.w.mul(0.6).add(far.z.mul(0.35)).add(far.x.mul(0.15))).mul(0.7));
      const white: N = max(max(max(zebra, big), max(sideBars, sideLine.clamp(0, 1))), max(mark, stop)).mul(wearOff).toVar();
      base.assign(mix(base, mix(vec3(0.56, 0.55, 0.52), vec3(0.62, 0.36, 0.05), speed), white));
      // yellow line along the kerb: no stopping
      const curb: N = is(0).add(is(2)).mul(cover(abs(abs(d).sub(5.72)), 0.075, wd)).mul(wearOff).mul(smoothstep(0, 12, at.x.sub(night.street.x))).mul(smoothstep(0, 12, night.street.y.sub(at.x)));
      base.assign(mix(base, vec3(0.5, 0.31, 0.03), curb));
      // manhole covers: a ring, a cross pattern, a little sunken
      const cell: N = floor(at.x.div(19)), pick: N = hash1(cell.add(0.7)), hole: N = vec2(at.x.sub(cell.mul(19)).sub(pick.mul(12).add(3)), d.sub(floor(fract(pick.mul(7.7)).mul(3)).sub(1).mul(LANE_WIDTH)).sub(0.55)), r: N = hole.length(), wr: N = max(fwidth(r), 0.0008);
      const road: N = is(0).add(is(6)).add(is(2)), lid: N = cover(r, 0.33, wr).mul(road).mul(step(0.5, inStreet(at.x))), near: N = smoothstep(0.03, 0.006, wr);
      const iron: N = vec3(0.085, 0.08, 0.075).mul(mix(float(0.8), step(0.5, fract(hole.x.mul(11))).mul(step(0.5, fract(hole.y.mul(11)))).mul(0.8).add(0.55), near)).mul(mix(float(1), float(0.35), cover(abs(r.sub(0.29)), 0.012, wr)));
      base.assign(mix(base, iron, lid));
      paint.assign(max(paint, max(white.mul(speed.mul(-0.5).add(0.6)), curb.mul(0.3)))); // how much it throws your own headlamps back

      // pavement: kerb stone, slabs, yellow guiding strip
      const pave: N = is(4), run: N = uv().y, q: N = mix(k.z.sub(run), run, step(0, k.y)).sub(KERB).toVar(), wq: N = max(fwidth(q), 0.0008);
      const tile: N = vec2(0.6, 0.6), id: N = floor(vec2(at.x, q).div(tile)), slow: N = single(0.6), px: N = smoothstep(0.35, 0.1, max(ws, wq)), seam: N = max(cover(abs(mod(q, 0.6).sub(0.3)).sub(0.3).abs(), 0.006, wq), cover(abs(mod(at.x, 0.6).sub(0.3)).sub(0.3).abs(), 0.006, ws).mul(slow));
      const shade: N = mix(float(0.5), hash(id.add(0.5)), slow.mul(px)), band: N = step(0.82, fract(at.x.div(8.5))).mul(single(8.5));
      const slabs: N = mix(vec3(0.17, 0.162, 0.15), vec3(0.1, 0.095, 0.092), band.mul(0.7)).mul(shade.mul(0.35).add(0.82)).mul(wide.y.mul(0.5).add(0.7)).mul(float(1).sub(seam.mul(0.6)));
      const knob: N = mix(float(0.6), smoothstep(0.034, 0.024, vec2(mod(at.x, 0.075).sub(0.0375), mod(q, 0.075).sub(0.0375)).length()), smoothstep(0.02, 0.006, max(ws, wq)).mul(slow)), guide: N = cover(abs(q.sub(1.35)), 0.15, wq);
      const stone: N = vec3(0.21, 0.205, 0.195).mul(wide.z.mul(0.4).add(0.75)), rim: N = cover(q, 0.18, wq).mul(step(0, q)).add(step(q, 0)).clamp(0, 1);
      const walk: N = mix(mix(slabs, vec3(0.42, 0.28, 0.035).mul(knob.mul(0.5).add(0.6)), guide), stone, rim);
      base.assign(mix(base, walk, pave)); paint.assign(paint.mul(pave.oneMinus())); slab.assign(pave.mul(0.9));
    },
  });
}

/** Lit shops behind glass at ground level. uv in metres, data: seed, width, height, style (0..1 picks what kind of shop). */
function shopLook(): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), p: N = uv().toVar(), x: N = p.x, y: N = p.y, wide: N = k.y, high: N = k.z, seed: N = k.x, style: N = k.w;
    const eye: N = normalize(positionWorld.sub(cameraPosition)), nor: N = normalWorldGeometry, right: N = normalize(cross(vec3(0, 1, 0), nor)), wx: N = max(fwidth(x), 0.0015), wy: N = max(fwidth(y), 0.0015);
    const into: N = max(dot(eye, nor).negate(), 0.03), dir: N = vec2(dot(eye, right), eye.y).div(into), deep: N = hash1(seed.add(0.1)).mul(3).add(3.2);
    const tx: N = dir.x.greaterThan(0).select(wide.sub(x), x).div(max(abs(dir.x), 1e-3)), ty: N = dir.y.greaterThan(0).select(high.add(0.35).sub(y), y).div(max(abs(dir.y), 1e-3)), t: N = min(min(tx, ty), deep).toVar(), hit: N = p.add(dir.mul(t)).toVar();
    const flat: N = step(ty, min(tx, deep)), top: N = flat.mul(step(0, dir.y)), under: N = flat.mul(step(dir.y, 0)), sideWall: N = step(tx, min(ty, deep));
    // four kinds: shop full of goods, bar with warm wood, clean boutique, closed shutter
    const bar: N = step(0.45, style).mul(step(style, 0.72)), chic: N = step(0.72, style).mul(step(style, 0.93)), shut: N = step(0.93, style);
    const u: N = mix(hit.x, t.add(17), sideWall), sort: N = hash1(seed.mul(3.3).add(0.21)), rack: N = mix(vec2(0.21, 0.42), vec2(0.37, 0.62), step(0.45, sort)), item: N = floor(vec2(u, hit.y).div(rack)), id: N = hash(item.add(seed.mul(61))), id2: N = fract(id.mul(57.3)), fw: N = max(fwidth(p.x), fwidth(p.y)).mul(t.mul(into).mul(0.12).add(1)), calm: N = max(smoothstep(0.07, 0.25, fw), single(1.26).oneMinus()).toVar(); // too small or passing too fast to see one by one
    const hue: N = mix(vec3(0.9, 0.22, 0.16), vec3(0.95, 0.75, 0.15), step(0.3, id)), hue2: N = mix(hue, vec3(0.2, 0.55, 0.85), step(0.55, id)), hue3: N = mix(hue2, vec3(0.9, 0.9, 0.86), step(0.72, id));
    const board: N = step(0.86, fract(hit.y.div(rack.y))), gapped: N = step(0.1, fract(u.div(rack.x))).mul(step(fract(hit.y.div(rack.y)), id2.mul(0.35).add(0.5)));
    const block: N = hash(vec2(floor(u.div(1.26)), item.y).add(seed.mul(23))), family: N = mix(mix(vec3(0.62, 0.5, 0.36), vec3(0.34, 0.45, 0.56), step(0.35, block)), mix(vec3(0.6, 0.58, 0.53), vec3(0.58, 0.27, 0.2), step(0.82, block)), step(0.62, block));
    const under1: N = mix(float(1), float(0.5), smoothstep(0.4, 0.86, fract(hit.y.div(rack.y)))), thing: N = mix(family, hue3, 0.45).mul(id2.mul(0.6).add(0.4)), label: N = step(abs(fract(hit.y.div(rack.y)).sub(0.3)), 0.07).mul(step(0.4, id2));
    const goods: N = mix(mix(vec3(0.11, 0.1, 0.09), mix(thing, vec3(0.8, 0.78, 0.72), label), gapped).mul(under1), vec3(0.62, 0.61, 0.58), board), tidy: N = smoothstep(0.25, 0.07, fwidth(p.y).mul(t.mul(into).mul(0.12).add(1))), goodsFar: N = mix(mix(vec3(0.27, 0.24, 0.2), family.mul(0.5).add(0.05), single(2.6)).mul(mix(float(1), under1.mul(1.25), tidy)), vec3(0.62, 0.61, 0.58), board.mul(tidy));
    // a third of them are game halls: rows of lit machines in a dark blue room
    const cab: N = u.div(1.05), one: N = hash1(floor(cab).add(seed.mul(19))), cx: N = abs(fract(cab).sub(0.5)), body: N = step(cx, 0.44).mul(step(hit.y, 2.05)), glow1: N = step(cx, 0.36).mul(step(1.02, hit.y)).mul(step(hit.y, 1.78)), toys: N = hash(floor(vec2(u, hit.y).div(0.13)).add(seed)).mul(step(hit.y, 1.36)).mul(calm.oneMinus());
    const tint: N = mix(mix(vec3(1, 0.25, 0.55), vec3(0.2, 0.7, 1), step(0.35, one)), vec3(1, 0.8, 0.25), step(0.72, one)), hall: N = mix(mix(vec3(0.07, 0.05, 0.16), tint.mul(0.45), body), mix(vec3(0.95, 0.93, 1), tint, 0.45).mul(toys.mul(-0.55).add(1)), glow1);
    const wood: N = mix(vec3(0.36, 0.17, 0.065), vec3(0.5, 0.27, 0.1), hash1(floor(u.div(0.9)).add(seed))).mul(mix(float(1), float(0.45), step(0.92, fract(hit.y.div(0.8))))), bottles: N = mix(wood, hue3.mul(0.8), gapped.mul(step(1.1, hit.y)).mul(step(hit.y, 1.9)).mul(calm.oneMinus()).mul(0.7));
    const tone: N = fract(seed.mul(13.7)), paintWall: N = mix(vec3(0.8, 0.78, 0.74), mix(vec3(0.12, 0.3, 0.36), vec3(0.6, 0.2, 0.26), step(0.5, tone)), step(0.4, fract(seed.mul(29)))), picture: N = step(abs(hit.x.sub(wide.mul(0.5))), wide.mul(0.17)).mul(step(abs(hit.y.sub(1.75)), 0.55)), rail: N = step(0.7, hit.y).mul(step(hit.y, hash1(floor(u.div(0.12)).add(seed.mul(7))).mul(0.25).add(1.55))), cloth: N = mix(vec3(0.1, 0.1, 0.13), mix(vec3(0.55, 0.5, 0.42), vec3(0.32, 0.12, 0.13), step(0.7, hash1(floor(u.div(0.12)).add(seed)))), step(0.4, hash1(floor(u.div(0.12)).add(seed)))), clean: N = mix(mix(paintWall, vec3(0.95, 0.93, 0.88), picture.mul(0.8)), mix(cloth, vec3(0.3, 0.26, 0.23), calm), rail.mul(step(0.22, fract(u.div(3.1)))));
    let room: N = mix(mix(mix(mix(goods, goodsFar, calm), mix(vec3(0.3, 0.26, 0.4).mul(step(hit.y, 2.05).mul(0.8).add(0.2)), hall, single(1.7)), step(0.7, sort)), bottles, bar), clean, chic);
    const floorTone: N = mix(vec3(0.5, 0.49, 0.46), vec3(0.2, 0.11, 0.06), bar);
    room = mix(room, floorTone, under);
    const strip: N = smoothstep(0.17, 0.11, abs(mod(hit.x.add(seed.mul(3)), 1.9).sub(0.95))).mul(bar.oneMinus());
    room = mix(room, vec3(0.55).add(strip.mul(5)), top);
    const lightTone: N = mix(mix(vec3(0.92, 0.97, 1), vec3(1, 0.86, 0.66), step(0.55, tone)), vec3(1, 0.76, 0.5), bar);
    room = room.mul(lightTone).mul(float(1).sub(t.div(deep).mul(0.22))).mul(mix(float(1.25), float(0.85), bar));
    // glass: frames every bay, door handles, a sill, and a poster or two at eye level
    const bays: N = max(floor(wide.div(2.3)), 1), bay: N = wide.div(bays), inBay: N = mod(x, bay), frame: N = max(cover(min(inBay, bay.sub(inBay)), 0.045, wx).mul(single(2.3).mul(0.7).add(0.3)), max(cover(abs(y.sub(2.35)), 0.035, wy), step(y, 0.22))), rim: N = max(step(high.sub(0.08), y), cover(min(x, wide.sub(x)), 0.12, wx));
    const b: N = floor(x.div(bay)), has: N = step(0.62, hash1(b.add(seed.mul(41)))), poster: N = has.mul(step(abs(inBay.sub(bay.mul(0.5))), 0.42)).mul(step(abs(y.sub(1.35)), 0.55)), sheet: N = mix(vec3(0.85, 0.15, 0.12), mix(vec3(0.95, 0.8, 0.2), vec3(0.15, 0.4, 0.75), step(0.66, hash1(b.add(seed.mul(9))))), step(0.33, hash1(b.add(seed.mul(9)))));
    const shiny: N = float(1).sub(into).pow(4).mul(0.35), glass: N = mix(room, sheet.mul(0.6), poster).mul(shiny.oneMinus()).add(shiny.mul(vec3(0.16, 0.12, 0.17)));
    const metal: N = mix(vec3(0.03), mix(vec3(0.07, 0.035, 0.018), vec3(0.2), chic), max(bar, chic));
    const open: N = mix(glass, metal, max(frame, rim));
    // shutter: steel slats that melt when they are too thin to see
    const slat: N = mix(sin(y.mul(Math.PI * 2 / 0.11)).mul(0.3).add(0.7), float(0.7), smoothstep(0.02, 0.05, wy)), grey: N = vec3(0.22, 0.215, 0.21).mul(slat).mul(map4(grime.wear, p.div(5).add(seed)).y.mul(0.5).add(0.6)).mul(vec3(0.5, 0.42, 0.52));
    return hazed(mix(open, grey, shut));
  })() as N;
  return m;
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
  const [a, b] = part.street!, tone = part.plan.lamp, green = [0.035, 0.06, 0.055, 0.6];
  for (let k = 0; (k + 0.5) * LAMP.gap < part.length; k++) {
    const s = (k + 0.5) * LAMP.gap; if (s < a - 14 || s > b + 14) continue;
    const d = -part.edge(s) - 0.62, y = part.height(s) > 0.1 ? -part.height(s) : 0; let was = V3(s, d, 7.7);
    m.pipe([s, d, y], [s, d, 1.1], 0.15, 0.13, 12, green); m.pipe([s, d, 1.1], [s, d, 7.7], 0.1, 0.075, 10, green); for (const h of [1.1, 3.9, 7.5]) m.pipe([s, d, h], [s, d, h + 0.09], 0.16, undefined, 12, green);
    for (let i = 1; i <= 7; i++) { const t = i / 7 * Math.PI / 2, next = V3(s, d + (-LAMP.reach - 0.3 - d) * (1 - Math.cos(t)), 7.7 + (LAMP.high + 0.1 - 7.7) * Math.sin(t)); m.pipe(was, next, 0.055, undefined, 8, green); was = next; }
    m.box(s, -LAMP.reach, LAMP.high + 0.03, 0.34, 0.86, 0.12, green); l.box(s, -LAMP.reach, LAMP.high, 0.25, 0.7, 0.03, [...tone, 60]);
  }
  for (let k = Math.ceil(a / LAMP.gap); k * LAMP.gap < b; k++) for (const side of [-1, 1]) {
    const s = k * LAMP.gap, d = side * (part.edge(s) + 0.62); if (part.plan.street!.crossings.some((c) => Math.abs(c.at - s) < Math.max(c.side, 3) + 1)) continue;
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
  for (const [p, q] of walks(part)) for (const k of [-1, 1]) {
    const n = Math.max(1, Math.round((q - p - 1) / 3.4)), gap = (q - p - 1) / n;
    for (let i = 0; i <= n; i++) {
      const s = p + 0.5 + i * gap, d = k * (w(s) + 0.2), e = s + gap, clear = !open(s) && s > a + 3 && s < b - 3;
      if (clear) m.pipe([s, d, KERB], [s, d, 0.98], 0.045, undefined, 8, IVORY);
      if (clear && i < n && !open(e) && e < b - 3) for (const h of [0.42, 0.68, 0.95]) m.pipe([s, d, h], [e, k * (w(e) + 0.2), h], h > 0.9 ? 0.04 : 0.028, undefined, 7, IVORY);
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

/** Shop fronts, houses and side streets. Places that bring their own houses pass a changed list. */
export function row(part: Part, stuff: StreetStuff, list: House[] = houses(part)): { walls: Boxes; shops: Shape; meshes: () => THREE.Mesh[] } {
  const walls = new Boxes(), shops = new Shape(part), paint = [[0.42, 0.4, 0.37], [0.3, 0.27, 0.24], [0.24, 0.2, 0.17], [0.36, 0.37, 0.39], [0.2, 0.21, 0.23]];
  for (const h of list) {
    const tint = paint[Math.floor(h.seed * 97) % paint.length], k = h.side, r = new Rng(Math.floor(h.seed * 1e6)), near = k * h.d, far = k * (h.d + h.deep), lo = Math.min(near, far), hi = Math.max(near, far);
    block(walls, part, h.from, h.to, lo, hi, 0, h.high, h.kind, h.seed, tint);
    // roof: rim, stair house, machines
    block(walls, part, h.from, h.to, k > 0 ? near - 0.12 : near - 0.1, k > 0 ? near + 0.1 : near + 0.12, h.high - 0.5, h.high + 1.1, 8, h.seed, tint);
    const mid = (h.from + h.to) / 2; block(walls, part, mid - 2, mid + 2, (lo + hi) / 2 - 2, (lo + hi) / 2 + 2, h.high, h.high + 3, 8, r.next(), tint);
    for (let i = 0; i < 3; i++) { const s = r.range(h.from + 1, h.to - 2.5), d = r.range(lo + 1, hi - 3); block(walls, part, s, s + r.range(1, 2.2), d, d + r.range(1, 2.2), h.high, h.high + r.range(1.1, 2.2), 7, r.next(), [0.34, 0.35, 0.35]); }
    shopsOf(part, h, shops, r);
  }
  for (const c of part.plan.street!.crossings) if (c.side) for (const k of [-1, 1]) {
    // houses along the side street, and one that closes its far end
    const near = part.edge(c.at) + part.plan.street!.walk + 14.3, r = new Rng(Math.round(c.at) + k), end = part.edge(c.at) + 62;
    for (const q of [-1, 1]) for (let d = near; d < end - 4;) {
      const l = Math.min(r.range(9, 15), end - d), s0 = c.at + q * c.side, s1 = s0 + q * 13, lo = k > 0 ? d : -d - l, seed = r.next(), way = -q;
      block(walls, part, Math.min(s0, s1), Math.max(s0, s1), lo, lo + l - 0.15, 0, r.range(12, 30), r.next() < 0.6 ? 1 : 2, seed, paint[Math.floor(seed * 97) % paint.length]);
      window1(shops, [s0 + way * 0.05, way > 0 ? lo + l - 0.3 : lo + 0.1], [s0 + way * 0.05, way > 0 ? lo + 0.1 : lo + l - 0.3], [way, 0, 0], l - 0.4, r); d += l;
    }
    const wide = c.side + 16, seed = r.next(); block(walls, part, c.at - wide, c.at + wide, k > 0 ? end + 1 : -end - 17, k > 0 ? end + 17 : -end - 1, 0, 34, 1, seed, paint[1]);
    for (let i = 0; i < 4; i++) { const w = c.side / 2, s = c.at - c.side + i * w, d = k * (end + 0.95); window1(shops, [k > 0 ? s + w : s, d], [k > 0 ? s : s + w, d], [0, -k, 0], w, r); }
  }
  return { walls, shops, meshes: () => { const a = shops.mesh(stuff.shop), b = walls.mesh(stuff.wall); a.renderOrder = b.renderOrder = -1; return [a, b]; } };
}
/** One shop window from its left to its right end, as seen from outside. */
function window1(shops: Shape, a: [number, number], b: [number, number], nor: [number, number, number], wide: number, r: Rng): void {
  const data = [r.next(), wide, SHOP, r.next()], q = ([[a, 0, 0], [b, wide, 0], [b, wide, SHOP], [a, 0, SHOP]] as [number[], number, number][]).map(([o, u, v]) => shops.corner(o[0], o[1], KERB + v, nor, u, v, data)); shops.face(q[0], q[1], q[2], q[3]);
}
/** height of the shop windows */
export const SHOP = 3.15;
/** Shop windows along the front of a house, and around the corner where a side street or a gap shows its side. */
export function shopsOf(part: Part, h: House, shops: Shape, r: Rng): void {
  const k = h.side, n = Math.max(1, Math.round((h.to - h.from) / 8)), long = (h.to - h.from - 0.3) / n;
  const pane = (a: [number, number], b: [number, number], nor: [number, number, number], wide: number): void => window1(shops, a, b, nor, wide, r);
  // seen from the road, the left end is further up the road on the right side, and further back on the left side
  for (let i = 0; i < n; i++) { const s = h.from + 0.15 + i * long, d = k * (h.d - 0.2); if (k > 0) pane([s + long, d], [s, d], [0, -1, 0], long); else pane([s, d], [s + long, d], [0, 1, 0], long); }
  for (const c of part.plan.street!.crossings) if (c.side) for (const way of [-1, 1]) {
    const s = way < 0 ? h.to : h.from; if (Math.abs(s - (c.at + way * c.side)) > 1.2) continue;
    // this end looks onto the side street
    const e = s - way * 0.05, near = k * (h.d + 0.2), far = k * (h.d + h.deep - 0.4), wide = h.deep - 0.6, leftFirst = way < 0 ? k < 0 : k > 0;
    if (leftFirst) pane([e, near], [e, far], [-way, 0, 0], wide); else pane([e, far], [e, near], [-way, 0, 0], wide);
  }
}

/** `more` may add its own walls and shop windows before the meshes are made. */
/** The whole street: ends of the highway, kerb furniture, lamps, signals and a plain row of houses. Returns the meshes that need their own material. */
export function street(part: Part, stuff: StreetStuff, c: Shape, m: Shape, l: Shape, own?: House[], more?: (walls: Boxes, shops: Shape) => void): THREE.Mesh[] {
  edges(part, c, m, l); lamps(part, m, l);
  for (const x of part.plan.street!.crossings) signal(part, m, l, x.at + (x.kind === 'scramble' ? 21 : x.side + 6));
  const r = row(part, stuff, own); more?.(r.walls, r.shops);
  return r.meshes();
}

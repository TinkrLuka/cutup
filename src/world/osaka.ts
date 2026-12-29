import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, cos, dot, exp, float, floor, fract, fwidth, max, min, mix, modelWorldMatrix, normalWorldGeometry, normalize, positionLocal, positionWorld, sin, smoothstep, step, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';
import type { Route } from '../sim/route.ts';
import { Rng } from '../sim/rng.ts';
import type { Lot } from './city.ts';
import type { Mirror } from './mirror.ts';
import { grime, hash1, hazed, map4, night, roadNormal, roadPlace, type N } from './night.ts';
import { cut, osakaSigns, type OsakaSheet } from './osakaSigns.ts';
import { Shape } from './shape.ts';
import type { Sign } from './signs.ts';

// A canal street in Osaka at night. The road runs beside black water, crosses it once, and dives through a covered arcade.
// Everything is given in road metres: along, across, up. All figures and names are made up.

type V = [number, number, number];
/** metres of the part: the street, the water beside it, where the road changes banks, the arcade */
export const OSAKA = { from: 230, to: 853, canal: [238, 700], cross: [434, 498], arcade: [715, 845] } as const;
/** canal: middle of the road to middle of the water, and half its width. PAVE: outer edge of the pavement, NEAR: house fronts beside the road */
const MID = 19.2, HALF = 9.4, PAVE = 9.2, NEAR = 10.4, WALK = 4;
/** the water lies this far below the street: high enough to be seen from the car */
const DEEP = 1.45;
const ease = (t: number): number => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** middle of the canal: on the right, then on the left */
const canal = (s: number): number => MID * (1 - 2 * ease((s - OSAKA.cross[0]) / (OSAKA.cross[1] - OSAKA.cross[0])));
const watery = (s: number): boolean => s > OSAKA.canal[0] - 1 && s < OSAKA.canal[1] + 1;
/** house fronts on one side (-1 left, 1 right) */
const front = (s: number, k: number): number => { const o = k * canal(s) + HALF; return watery(s) && o > 6 ? Math.max(NEAR, o + WALK) : NEAR; };
/** the front of a house must clear the water along its whole length */
const clearFront = (a: number, b: number, k: number): number => { let f = 0; for (let s = a; s <= b; s += 2) f = Math.max(f, front(s, k)); return Math.max(f, front(b, k)); };

const firstRow = new Set<Lot>();
/** The houses of the street, in three rows on both sides. Heights are above the ground, not above the road. */
export function osakaLots(route: Route): Lot[] {
  const r = new Rng(615), out: Lot[] = [], p = { x: 0, z: 0, psi: 0, k: 0 };
  const put = (s: number, d: number, w: number, l: number, h: number, kind: number): Lot => { route.at(s, p); const b = { x: p.x + Math.cos(p.psi) * d, z: p.z + Math.sin(p.psi) * d, a: p.psi, w, l, h: route.height(s) + h, kind, seed: r.next(), s, d }; out.push(b); return b; };
  for (const k of [-1, 1]) {
    for (let s = OSAKA.from + 2; s < OSAKA.to - 6;) {
      let l = Math.min(r.range(9, 17), OSAKA.to - s); for (const g of [OSAKA.arcade[0] - 1.2, OSAKA.arcade[1] + 1.2]) if (s < g - 0.1 && s + l > g - 5) l = g - s; // houses end where the arcade begins
      const f = clearFront(s, s + l, k), w = r.range(11, 15);
      firstRow.add(put(s + l / 2, k * (f + w / 2), w, l, r.next() < 0.25 ? r.range(27, 40) : r.range(14, 25), r.next() < 0.6 ? 1 : 2)); s += l + 0.35;
    }
    for (const [ring, lo, hi] of [[19, 24, 46], [46, 30, 74]]) for (let s = OSAKA.from + 12; s < OSAKA.to - 10;) { const l = r.range(16, 24); put(s + l / 2, k * (clearFront(s, s + l, k) + ring + 10), 20, l, r.range(lo, hi), 1); s += l + r.range(1, 6); }
  }
  return out;
}

/** Signs and figures on top of the plain shape. */
class Kit extends Shape {
  /** a flat picture. at: middle of its lower edge, right: which way its right side points (along, across) */
  picture(at: V, right: [number, number], w: number, h: number, sign: Sign, data: number[]): void {
    const [u, v, a, b] = cut(sign), n: V = [-right[1], right[0], 0], x = right[0] * w / 2, y = right[1] * w / 2;
    this.face(this.corner(at[0] - x, at[1] - y, at[2], n, u, v + b, data), this.corner(at[0] + x, at[1] + y, at[2], n, u + a, v + b, data), this.corner(at[0] + x, at[1] + y, at[2] + h, n, u + a, v, data), this.corner(at[0] - x, at[1] - y, at[2] + h, n, u, v, data));
  }
  /** painted or glowing ball. shine: 0 painted .. 1 lit from inside; move: how far it sways; ribs: paper lantern */
  ball(c: V, r: V, ink: number[], shine = 0, move = 0, ribs = false, n = 10): void {
    const rows: number[][] = [], m = Math.max(5, Math.round(n * 0.7));
    for (let i = 0; i <= m; i++) {
      const a = (i / m) * Math.PI, row: number[] = [];
      for (let j = 0; j <= n; j++) { const b = (j / n) * Math.PI * 2, x = Math.sin(a) * Math.cos(b), y = Math.sin(a) * Math.sin(b), z = -Math.cos(a), l = Math.hypot(x / r[0], y / r[1], z / r[2]); row.push(this.corner(c[0] + x * r[0], c[1] + y * r[1], c[2] + z * r[2], [x / r[0] / l, y / r[1] / l, z / r[2] / l], shine, ribs ? i / m : -1, [...ink, move])); }
      if (i) for (let j = 0; j < n; j++) this.face(rows[i - 1][j], rows[i - 1][j + 1], row[j + 1], row[j]);
      rows.push(row);
    }
  }
  /** a round limb through spots. All of it may change on the way from 0 to 1. */
  limb(p: V[], radius: (t: number) => number, ink: (t: number, i: number, up: number) => number[], move: (t: number) => number = () => 0, shine = 0, sides = 9): void {
    const vec = p.map((q) => new THREE.Vector3(...q)), tan = new THREE.Vector3(), e = new THREE.Vector3(0, 0, 1), f = new THREE.Vector3(); let last: number[] = [];
    vec.forEach((q, i) => {
      tan.copy(vec[Math.min(vec.length - 1, i + 1)]).sub(vec[Math.max(0, i - 1)]).normalize();
      if (!i && Math.abs(tan.z) > 0.9) e.set(1, 0, 0);
      e.addScaledVector(tan, -e.dot(tan)).normalize(); f.crossVectors(tan, e);
      const t = i / (vec.length - 1), r = radius(t), row: number[] = [];
      for (let j = 0; j <= sides; j++) { const a = (j / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n: V = [e.x * c + f.x * s, e.y * c + f.y * s, e.z * c + f.z * s]; row.push(this.corner(q.x + n[0] * r, q.y + n[1] * r, q.z + n[2] * r, n, shine, -1, [...ink(t, i, n[2]), move(t)])); }
      if (i) for (let j = 0; j < sides; j++) this.face(last[j], last[j + 1], row[j + 1], row[j]);
      last = row;
    });
  }
}
/** a smooth line through a few spots */
const through = (p: V[], n: number): V[] => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))).getPoints(n).map((q) => [q.x, q.y, q.z]);

// ---- how things look

/** Boards lit from behind. data: strength, kind (0 steady, 1 breathing slowly, 2 glass roof of the arcade), shift. */
function neon(sheet: OsakaSheet): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), u: N = attribute('uv', 'vec2'), at: N = roadPlace(), roof: N = step(1.5, k.y), slow: N = step(0.5, k.y).mul(float(1).sub(roof));
    const worn: N = map4(grime.wear, vec2(at.x.add(at.y), at.z).div(11)).y.mul(0.45).add(map4(grime.concrete, vec2(at.x.add(at.y), at.z.negate()).div(5)).y.mul(-0.22)).add(0.78);
    const c: N = (texture(sheet.texture, u) as N).rgb.mul(worn), breath: N = mix(float(1), sin(night.time.mul(1.1).add(k.z.mul(6.28))).mul(0.16).add(0.95), slow);
    // coloured glass between ribs, one pane 6.8 m by about 2 m: long enough to glide past at speed
    const p: N = vec2(at.x.div(6.8), at.y.div(2.1).add(0.5)), id: N = floor(p), one: N = hash1(id.x.mul(3.7).add(id.y.mul(11.3))), w: N = fwidth(p).max(0.002), rim: N = min(fract(p), fract(p).oneMinus()), lead: N = smoothstep(float(0.02), float(0.02).add(w.x.max(0.01)), rim.x).mul(smoothstep(float(0.03), float(0.03).add(w.y.max(0.02)), rim.y));
    const glass: N = mix(mix(vec3(0.9, 0.07, 0.02), vec3(1, 0.36, 0.05), step(0.35, one)), vec3(1, 0.86, 0.6), step(0.68, one)).mul(one.mul(0.2).add(0.2)).mul(lead.mul(0.9).add(0.1));
    return hazed(mix(c.mul(breath).add(0.006), glass, roof).mul(k.x).mul(night.mirrored.mul(1.2).add(1)));
  })() as N;
  return m;
}

/** Glossy painted figures under spotlights, and paper lanterns. data: colour, sway. uv: how much it glows, place on a lantern. */
function painted(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), k: N = attribute('data', 'vec4'), q: N = attribute('place', 'vec3'), t: N = night.time;
  // a slow wave through the whole figure: neighbours move alike, so nothing tears
  m.positionNode = positionLocal.add(vec3(sin(t.mul(0.8).add(q.x.mul(0.6)).add(q.z.mul(0.5))).mul(0.55), sin(t.mul(1.05).add(q.x.mul(0.45)).add(q.y.mul(0.7))), cos(t.mul(0.7).add(q.y.mul(0.5)).add(q.z.mul(0.4))).mul(0.55)).mul(k.w));
  m.colorNode = Fn(() => {
    const at: N = roadPlace(), n: N = roadNormal(), g: N = attribute('uv', 'vec2'), eye: N = normalize(cameraPosition.sub(positionWorld)), wn0: N = normalize(normalWorldGeometry), wn: N = wn0.mul(dot(wn0, eye).greaterThanEqual(0).select(float(1), float(-1))), face: N = dot(wn, eye).clamp(0, 1);
    const inward: N = at.y.greaterThan(0).select(float(-1), float(1)), key: N = n.x.mul(-0.6).add(n.y.mul(inward).mul(0.5)).add(n.z.mul(-0.22)).add(0.42).max(0), top: N = n.z.max(0).mul(0.16);
    const bounce: N = eye.negate().add(wn.mul(face.mul(2))), gloss: N = max(dot(bounce, normalize(vec3(0.35, 0.75, 0.4))), 0).pow(28).add(max(dot(bounce, normalize(vec3(-0.6, 0.25, -0.5))), 0).pow(40)).mul(0.55), rim: N = float(1).sub(face).pow(3).mul(0.3);
    const paint: N = k.xyz.mul(vec3(1, 0.88, 0.72).mul(key.mul(0.85).add(0.06)).add(vec3(0.5, 0.6, 0.9).mul(top))).add(vec3(1, 0.82, 0.6).mul(gloss)).add(k.xyz.add(0.05).mul(vec3(1, 0.5, 0.25)).mul(rim));
    // lantern: hoops under paper, dark caps, brightest where you look straight at it
    const row: N = g.y.mul(9), hoop: N = mix(smoothstep(0.02, 0.2, min(fract(row), fract(row).oneMinus())).mul(0.4).add(0.6), float(0.9), smoothstep(0.15, 0.5, fwidth(row))), cap: N = smoothstep(0.1, 0.16, g.y).mul(smoothstep(0.9, 0.84, g.y)), paper: N = mix(float(1), hoop.mul(cap.mul(0.96).add(0.04)), step(0, g.y));
    const lit: N = k.xyz.add(vec3(0.05, 0.035, 0.008).mul(face.pow(4))).mul(face.mul(0.95).add(0.3)).mul(paper).mul(night.mirrored.mul(2.5).add(1));
    return hazed(mix(paint, lit, g.x));
  })() as N;
  return m;
}

/** Steam and warm light lying on the pavement, both added on top. data: colour, 1 for steam. */
function air(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), u: N = attribute('uv', 'vec2'), at: N = roadPlace(), t: N = night.time;
    const a: N = map4(grime.wear, vec2(u.x.mul(0.21).add(at.x.mul(0.137)), u.y.mul(-0.24).sub(t.mul(0.06)))).y, b: N = map4(grime.wear, vec2(u.x.mul(0.5).add(at.x.mul(0.31)), u.y.mul(-0.5).sub(t.mul(0.1)))).z;
    const wide: N = u.y.mul(0.3).add(0.17), puff: N = smoothstep(0.32, 0.85, a.mul(0.6).add(b.mul(0.5))).mul(smoothstep(wide, wide.mul(0.15), abs(u.x.sub(0.5)))).mul(smoothstep(0, 0.12, u.y)).mul(smoothstep(1, 0.35, u.y));
    const pool: N = smoothstep(1, 0, u.y).pow(2).mul(map4(grime.concrete, at.xy.div(4)).x.mul(0.5).add(0.6));
    return k.xyz.mul(mix(pool, puff, k.w)).mul(exp(positionWorld.sub(cameraPosition).length().mul(-0.005)));
  })() as N;
  return m;
}

/** Turning wheel of tubes and gondolas. Every corner knows the spot it hangs from. */
const hub = uniform(new THREE.Vector3()), axle = uniform(new THREE.Vector3(0, 0, 1));
function turning(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), pin: N = attribute('pin', 'vec3'), k: N = attribute('data', 'vec4'), h: N = hub, x: N = axle;
  const v: N = pin.sub(h), a: N = night.time.mul(0.16), c: N = cos(a), s: N = sin(a), round: N = v.mul(c).add(x.cross(v).mul(s)).add(x.mul(dot(x, v)).mul(float(1).sub(c)));
  m.positionNode = h.add(round).add(positionLocal.sub(pin));
  m.colorNode = hazed(k.xyz.mul(k.w).mul(night.mirrored.mul(4).add(1))) as N;
  return m;
}

/**
 * The canal. A mirrored look at the water is followed to the house fronts of either bank, and what is there is read from the picture
 * the wet road already has of everything above it. Ripples pull every light into a long trembling streak.
 * uv.x: metres from the middle. data: metres to the fronts on the right and on the left. The normal of the mesh points across.
 */
function black(mirror: Mirror): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const p: N = positionWorld.xz, t: N = night.time, away: N = positionWorld.sub(cameraPosition), far: N = away.length(), eye: N = away.div(far), k: N = attribute('data', 'vec4'), x: N = attribute('uv', 'vec2').x, right: N = normalize(normalWorldGeometry);
    const w1: N = map4(grime.wear, p.div(17).add(vec2(t.mul(0.011), t.mul(0.007)))).yz.sub(0.5), w2: N = map4(grime.wear, p.div(5.3).sub(vec2(t.mul(0.03), t.mul(-0.021)))).yz.sub(0.5), w3: N = map4(grime.wear, p.div(1.7).add(t.mul(0.04))).yz.sub(0.5).mul(smoothstep(60, 12, far));
    const bump: N = w1.mul(0.05).add(w2.mul(0.06)).add(w3.mul(0.05)), n: N = normalize(vec3(bump.x, 1, bump.y)), r: N = eye.sub(n.mul(n.dot(eye).mul(2))).toVar(); r.y.assign(r.y.max(0.02));
    const across: N = r.dot(right), side: N = across.greaterThan(0).select(float(1), float(-1)), speed: N = abs(across).max(0.02);
    const quay: N = float(HALF).sub(side.mul(x)).max(0.05).div(speed), over: N = quay.mul(r.y).sub(DEEP), reach: N = side.greaterThan(0).select(k.x, k.y).div(speed).min(150);
    let sum: N = vec3(0), all: N = float(0);
    for (let i = -3; i <= 3; i++) {
      const weight = Math.exp(-(i * i) / 5), spot: N = positionWorld.add(r.mul(reach)).add(vec3(0, reach.mul(0.028 * i), 0)), clip: N = mirror.view.mul(vec4(spot, 1)), at: N = clip.xy.div(clip.w.max(0.01)).mul(vec2(0.5, -0.5)).add(0.5);
      const seen: N = (texture(mirror.target.texture, at.clamp(0.002, 0.998)) as N).level(float(2)).rgb.min(7);
      const inside: N = smoothstep(0, 0.06, min(min(at.x, at.x.oneMinus()), min(at.y, at.y.oneMinus()))).mul(step(0.5, clip.w)).mul(smoothstep(0, 1.2, spot.y.sub(positionWorld.y).sub(DEEP + 0.1)));
      // beyond the edge of that picture: some shop light, by house
      const house: N = floor(spot.x.add(spot.z).div(6)), one: N = hash1(house), some: N = mix(vec3(1, 0.13, 0.04), vec3(1, 0.6, 0.2), step(0.45, one)).mul(one.mul(0.35).add(0.1)).mul(exp(spot.y.sub(positionWorld.y).max(0).mul(-0.07)));
      sum = sum.add(mix(some, seen, inside).mul(weight)); all = all.add(weight);
    }
    const fres: N = float(1).sub(n.dot(eye.negate()).clamp(0, 1)).pow(4).mul(0.9).add(0.1), wall: N = vec3(0.05, 0.025, 0.014).mul(smoothstep(-DEEP, 0, over).add(0.2));
    const glint: N = smoothstep(0.12, 0.5, w2.x.add(w3.x)).mul(0.5).add(0.85);
    return hazed(mix(wall, sum.div(all).mul(glint), smoothstep(-0.25, 0.25, over)).mul(fres).mul(1.25).add(vec3(0.003, 0.0035, 0.005)));
  })() as N;
  return m;
}

// ---- the figures

const RED = [0.62, 0.014, 0.008], GOLD = [1, 0.56, 0.08], CREAM = [0.95, 0.8, 0.58], INK = [0.015, 0.012, 0.012], WHITE = [0.92, 0.9, 0.86], JADE = [0.003, 0.1, 0.05];
const LANTERN = [1, 0.018, 0.008], AMBER = [1, 0.27, 0.035];
const look = (f: Kit, c: V, r: number, way: V, move: number): void => { f.ball(c, [r, r, r], WHITE, 0.35, move); const q: V = [c[0] + way[0] * r * 0.62, c[1] + way[1] * r * 0.62, c[2] + way[2] * r * 0.62]; f.ball(q, [r * 0.5, r * 0.5, r * 0.55], INK, 0, move); f.ball([q[0] + way[0] * r * 0.4, q[1] + way[1] * r * 0.4, q[2] + r * 0.22], [r * 0.12, r * 0.12, r * 0.12], WHITE, 1, move, false, 6); };

/** An octopus as big as a house front, with a cook's headband, holding a skewer of dough balls. */
function octopus(f: Kit, s: number, d: number, h: number): void {
  f.ball([s, d, h + 1.2], [3, 2.8, 3.5], RED, 0, 0.1, false, 22); f.ball([s, d, h - 1.4], [2.3, 2.2, 1.6], RED, 0, 0.1, false, 18);
  f.limb(Array.from({ length: 25 }, (_, i): V => { const a = (i / 24) * Math.PI * 2; return [s + Math.cos(a) * 2.98, d + Math.sin(a) * 2.78, h + 2.1 + Math.sin(a * 2) * 0.12]; }), () => 0.34, () => WHITE, () => 0.1);
  f.ball([s - 2.9, d + 0.6, h + 2.2], [0.5, 0.5, 0.5], WHITE, 0, 0.1); for (const k of [-1, 1]) f.limb(through([[s - 2.9, d + 0.6, h + 2.2], [s - 3.7, d + 0.6 + k * 0.6, h + 2.5 + k * 0.4], [s - 4.2, d + 0.6 + k * 1.3, h + 2 + k * 0.7]], 8), (t) => 0.12 + t * 0.2, () => WHITE, () => 0.14);
  for (const [a, b] of [[-2.5, 0.55], [-1.2, 2.25]]) look(f, [s + a, d + b, h + 0.5], 0.72, [-0.8, 0.55, 0.05], 0.1);
  f.limb([[s - 1.9, d + 1.5, h - 0.9], [s - 2.6, d + 2.1, h - 1], [s - 3.1, d + 2.5, h - 0.9]], (t) => 0.42 + t * 0.14, () => [1, 0.22, 0.08], () => 0.1);
  for (let i = 0; i < 8; i++) {
    const u = i / 7 * 2 - 1, up = u > 0.4 && i % 2 ? 1 : u < 0 ? -0.55 : 0, reach = 5.2 + (i % 2) * 1.6, line = through([[s + u * 1.4, d + 0.3, h - 1.6], [s + u * 3.2, d + 1.6, h - 3.3 - (i % 2) * 0.8], [s + u * reach, d + 2 + (i % 2) * 0.5, h - 2.6 + up * 2], [s + u * (reach + 1.3), d + 1.6, h - 0.6 + up * 2.6], [s + u * (reach + 0.4), d + 1.3, h + 0.6 + up * 2.6], [s + u * (reach - 0.5), d + 1.4, h - 0.2 + up * 2.6]], 26);
    f.limb(line, (t) => 0.72 * (1 - t) ** 0.8 + 0.1, () => RED, (t) => 0.1 + t * 0.5);
    for (let j = 5; j < 25; j += 3) { const t = j / 26, r = 0.72 * (1 - t) ** 0.8 + 0.1; f.ball([line[j][0], line[j][1] + r * 0.72, line[j][2] - r * 0.4], [r * 0.42, r * 0.42, r * 0.42], [1, 0.5, 0.34], 0, 0.1 + t * 0.5, false, 6); }
  }
  const x = s - 1.8, y = d + 4.6; { const arm = through([[s - 0.4, d + 1.8, h - 1.4], [s - 0.8, d + 3.6, h - 2.4], [s - 1.4, d + 5.1, h - 1], [s - 2.3, d + 5, h + 0.1], [s - 2.3, d + 4.1, h + 0.5]], 18); f.limb(arm, (t) => 0.62 - t * 0.4, () => RED, (t) => 0.1 + t * 0.3); }
   f.limb([[x, y, h - 1.4], [x, y, h + 6]], () => 0.09, () => CREAM, () => 0.4);
  for (let i = 0; i < 3; i++) { f.ball([x, y, h + 1.6 + i * 1.75], [0.95, 0.95, 0.9], [0.78, 0.33, 0.07], 0, 0.4, false, 12); f.ball([x, y, h + 1.95 + i * 1.75], [0.85, 0.85, 0.66], [0.24, 0.05, 0.02], 0, 0.4, false, 12); }
}

/** A prawn curled over a roof edge, feelers waving over the water. */
function prawn(f: Kit, s: number, d: number, h: number, k: number): void {
  const spine = through([[s + 5.5, d, h - 2.6], [s + 6.4, d, h + 1], [s + 4.2, d, h + 4], [s + 0.6, d, h + 4.8], [s - 2.6, d, h + 3.6], [s - 4.6, d, h + 1.4]], 30);
  f.limb(spine, (t) => 0.55 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.62) * 1.25, (_, i) => i % 5 < 3 ? [1, 0.2, 0.03] : [1, 0.62, 0.36], () => 0.12, 0, 14);
  f.limb([[s - 4.4, d, h + 1.7], [s - 6.2, d, h + 0.4], [s - 7.6, d, h + 0.3]], (t) => 1.45 - t * 1.3, () => [1, 0.2, 0.03], () => 0.14, 0, 12);
  for (const o of [-1, 0, 1]) f.limb([[s + 5.5, d, h - 2.4], [s + 4.6, d + o * 1.1, h - 4], [s + 3, d + o * 1.8, h - 4.9]], (t) => 0.5 * (1 - t) + 0.12, () => [1, 0.42, 0.08], () => 0.12);
  for (const o of [-1, 1]) {
    look(f, [s - 5.3, d + o * 1.05, h + 1.9], 0.5, [-0.7, o * 0.6, 0.2], 0.14);
    f.limb(through([[s - 7, d + o * 0.3, h + 0.6], [s - 9, d - k * 2 + o, h + 5], [s - 6, d - k * 4 + o * 1.6, h + 8.5], [s - 1, d - k * 5 + o * 2, h + 8.8]], 22), (t) => 0.13 - t * 0.05, () => [1, 0.3, 0.05], (t) => 0.14 + t * 0.7, 0, 6);
    for (let i = 0; i < 6; i++) { const q = spine[10 + i * 3]; f.limb([[q[0], q[1] + o * 0.6, q[2] - 0.7], [q[0] - 0.5, q[1] + o * 1.4, q[2] - 2.4], [q[0] - 1.3, q[1] + o * 0.9, q[2] - 3.3]], (t) => 0.2 - t * 0.12, () => [1, 0.36, 0.1], (t) => 0.12 + t * 0.2, 0, 6); }
  }
}

/** A blown-up puffer fish lit from inside, hung on ropes. */
function puffer(f: Kit, s: number, d: number, h: number, r: number): void {
  const m = 0.12; f.ball([s, d, h], [r, r, r * 0.92], [1, 0.24, 0.02], 0.9, m, false, 24); f.ball([s - r * 0.05, d, h - r * 0.13], [r * 0.99, r * 0.97, r * 0.84], [0.85, 0.5, 0.2], 0.9, m, false, 24);
  for (let i = 0; i < 46; i++) { const z = 1 - (i + 0.5) / 23, a = i * 2.4, q = Math.sqrt(1 - z * z), n: V = [q * Math.cos(a), q * Math.sin(a), z]; if (n[0] < -0.72) continue; f.limb([[s + n[0] * r * 0.95, d + n[1] * r * 0.95, h + n[2] * r * 0.88], [s + n[0] * r * 1.24, d + n[1] * r * 1.24, h + n[2] * r * 1.16]], (t) => r * 0.06 * (1 - t) + 0.01, () => [1, 0.66, 0.24], () => m, 0.5, 5); }
  for (const k of [-1, 1]) { look(f, [s - r * 0.74, d + k * r * 0.5, h + r * 0.34], r * 0.22, [-0.85, k * 0.45, 0.1], m); f.ball([s + r * 0.1, d + k * r * 1.16, h - r * 0.05], [r * 0.34, r * 0.3, r * 0.2], [1, 0.3, 0.04], 0.6, 0.3); f.limb([[s, d + k * r * 0.4, h + r * 0.8], [s, d + k * 2.4, h + r + 1.4]], () => 0.035, () => INK, () => 0, 0, 5); }
  f.ball([s - r * 0.98, d, h - r * 0.08], [r * 0.14, r * 0.22, r * 0.13], [1, 0.26, 0.12], 0.3, m); f.ball([s + r * 1.2, d, h], [r * 0.34, r * 0.1, r * 0.36], [1, 0.3, 0.04], 0.6, 0.3);
}

/** A dragon wound around a bridge arch, its head out over the road. */
function dragon(f: Kit, arch: (u: number) => V): void {
  const coil: V[] = [[OSAKA.cross[0] - 4, -5.6, 8.4], [OSAKA.cross[0] - 1.6, -6.2, 9.2], [OSAKA.cross[0] + 2.4, -7.2, 9.8], [OSAKA.cross[0] + 6, -8.4, 9.6]], turns = 10;
  for (let i = 0; i <= 160; i++) { const u = 0.24 + (i / 160) * 0.69, c = arch(u), a = u * turns * Math.PI * 2; coil.push([c[0] + Math.sin(a) * 0.5, c[1] + Math.cos(a) * 1.05, c[2] + Math.sin(a) * 1.05]); }
  const line = through(coil, 380), thick = (t: number): number => 0.72 * (1 - t) ** 0.6 + 0.08;
  f.limb(line, thick, (_, i, up) => up < -0.35 ? (i % 2 ? [0.7, 0.36, 0.06] : [0.4, 0.17, 0.02]) : i % 3 === 0 ? [0.03, 0.34, 0.16] : i % 3 === 1 ? JADE : [0.002, 0.05, 0.028], () => 0.08, 0, 14);
  for (let i = 8; i < 366; i += 5) { const t = i / 380, q = line[i], r = thick(t); f.limb([[q[0], q[1], q[2] + r * 0.8], [q[0] + 0.35, q[1], q[2] + r * 1.9]], (v) => r * 0.34 * (1 - v) + 0.01, () => GOLD, () => 0.08, 0.15, 5); }
  const [s, d, h] = coil[0];
  f.ball([s - 0.5, d, h], [1.25, 0.95, 0.9], JADE, 0, 0.1, false, 16); f.ball([s - 1.8, d, h - 0.05], [1.25, 0.68, 0.45], JADE, 0, 0.1, false, 14); f.ball([s - 1.6, d, h - 0.75], [1.15, 0.55, 0.22], [0.75, 0.05, 0.03], 0, 0.14, false, 12); f.ball([s - 2.8, d, h + 0.18], [0.35, 0.5, 0.32], GOLD, 0, 0.1);
  for (const k of [-1, 1]) {
    look(f, [s - 1, d + k * 0.62, h + 0.62], 0.34, [-0.8, k * 0.5, 0.1], 0.1);
    f.limb(through([[s, d + k * 0.5, h + 0.7], [s + 0.9, d + k * 0.9, h + 1.7], [s + 2, d + k * 0.8, h + 2.1]], 8), (t) => 0.2 * (1 - t) + 0.03, () => GOLD, () => 0.1);
    f.limb(through([[s - 2.8, d + k * 0.4, h], [s - 3.6, d + k * 1.4, h + 0.9], [s - 3, d + k * 2.3, h + 0.4], [s - 2, d + k * 2.8, h + 1.1]], 16), (t) => 0.09 * (1 - t) + 0.035, () => GOLD, (t) => 0.1 + t * 0.45, 0.2, 6);
    for (let i = 0; i < 3; i++) f.limb([[s + 0.3, d + k * 0.8, h - 0.4 + i * 0.4], [s + 1.7, d + k * 1.5, h - 0.7 + i * 0.7]], (t) => 0.22 * (1 - t) + 0.02, () => [0.85, 0.08, 0.03], (t) => 0.1 + t * 0.2);
    for (let i = 0; i < 4; i++) f.limb([[s - 1.2 - i * 0.45, d + k * 0.5, h - 0.3], [s - 1.25 - i * 0.45, d + k * 0.5, h - 0.62]], (t) => 0.09 * (1 - t) + 0.01, () => WHITE, () => 0.1, 0.2, 5);
  }
}

/** A hand reaching out of a house front with fried skewers. */
function hand(f: Kit, s: number, d: number, h: number, k: number): void {
  const skin = [0.72, 0.29, 0.16], m = (): number => 0.14, at = (a: number, b: number, c: number): V => [s + a, d + k * b, h + c];
  f.limb(through([at(3, 6, 1.5), at(1.6, 2.6, 0.6), at(0.4, 0.4, 0.1)], 8), () => 1.05, (t) => t < 0.55 ? [0.08, 0.16, 0.5] : skin, m, 0, 14); f.ball(at(0, 0, 0), [0.95, 1.25, 1.6], [0.6, 0.22, 0.12], 0, 0.14, false, 14);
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

export interface Osaka { meshes: THREE.Mesh[]; water: THREE.Mesh }
let looks: { neon: THREE.Material; painted: THREE.Material; air: THREE.Material; turning: THREE.Material; black: THREE.Material; sheet: OsakaSheet } | null = null;

/** Everything along the canal that only this place has. c concrete, m metal, l lamps: shared with the rest of the part. */
export function osaka(route: Route, lots: Lot[], mirror: Mirror, c: Shape, m: Shape, l: Shape): Osaka {
  if (!looks) { const sheet = osakaSigns(); looks = { sheet, neon: neon(sheet), painted: painted(), air: air(), turning: turning(), black: black(mirror) }; }
  const { sheet } = looks, n = new Kit(route), f = new Kit(route), a = new Shape(route), r = new Rng(88), pick = <T>(x: readonly T[]): T => x[Math.floor(r.next() * x.length)];
  const { canal: [c0, c1], arcade: [g0, g1] } = OSAKA, tubes = [[1, 0.08, 0.03], [1, 0.42, 0.06], [1, 0.74, 0.3], [1, 0.1, 0.28], [0.15, 0.75, 1]], dark = [0.05, 0.045, 0.045, 0.3], lacquer = [0.5, 0.03, 0.018, 0.6];
  let turnOf = 0; const nextBoard = (): Sign => sheet.boards[(turnOf = (turnOf + 1 + Math.floor(r.next() * 3)) % 8)];
  /** signs stay out of the way of the big figures */
  const shown = (s: number, k: number): boolean => ([[340, -1, 10], [372, 1, 9], [604, 1, 7], [540, -1, 10], [588, -1, 11], [680, 1, 8]] as const).some(([x, side, room]) => side === k && Math.abs(x - 3 - s) < room);
  const lantern = (s: number, d: number, h: number, size = 0.4, ink = LANTERN): void => { f.ball([s, d, h], [size, size, size * 1.22], ink, 1, 0.05, true, 9); };
  /** a lit board in a dark case with a neon tube around it */
  const board = (at: V, right: [number, number], w: number, sign: Sign, bright: number, tube = pick(tubes)): void => {
    const h = w * sign.h / sign.w, out: [number, number] = [-right[1], right[0]], o = 0.09; n.picture([at[0] + out[0] * 0, at[1] + out[1] * 0, at[2]], right, w, h, sign, [bright, r.next() < 0.25 ? 1 : 0, r.next()]);
    const e = (x: number, y: number): V => [at[0] + right[0] * x + out[0] * o, at[1] + right[1] * x + out[1] * o, at[2] + y], x = w / 2 + 0.1;
    for (const [p, q] of [[e(-x, -0.1), e(x, -0.1)], [e(x, -0.1), e(x, h + 0.1)], [e(x, h + 0.1), e(-x, h + 0.1)], [e(-x, h + 0.1), e(-x, -0.1)]]) l.pipe(p, q, 0.055, undefined, 5, [...tube, 3.2]);
  };
  const blade = (s: number, d: number, h: number, w: number, sign: Sign, bright: number): void => {
    const tall = w * sign.h / sign.w, data = [bright, r.next() < 0.2 ? 1 : 0, r.next()]; n.picture([s - 0.17, d, h], [0, 1], w, tall, sign, data); n.picture([s + 0.17, d, h], [0, -1], w, tall, sign, data); m.box(s, d, h - 0.06, 0.32, w + 0.12, tall + 0.12, dark);
  };

  // ---- ground, quays, water
  const bank = (s: number, side: number): number => canal(s) + side * HALF;
  for (const k of [-1, 1]) {
    const strip = (from: number, to: number, x: (s: number) => [number, number]): void => c.sweep(from, to, 2, (s) => { const [p, q] = x(s), o: [number, number][] = [[k * p, 0.14], [k * q, 0.14]]; return k > 0 ? o : o.reverse(); });
    strip(OSAKA.from, c0, () => [PAVE, 62]); strip(c1, OSAKA.to, () => [PAVE, 62]);
    strip(c0, c1, (s) => { const i = k * canal(s) - HALF; return [PAVE, Math.max(PAVE, Math.min(62, i))]; }); strip(c0, c1, (s) => { const o = k * canal(s) + HALF; return [Math.max(PAVE, o), 62]; });
  }
  for (const side of [-1, 1]) {
    const lid = (s: number): number => Math.abs(bank(s, side)) < PAVE + 0.5 ? -0.9 : 0;
    c.sweep(c0, c1, 0.5, (s) => { const b = bank(s, side), o: [number, number][] = [[b, 0.15 + lid(s)], [b, -DEEP - 0.3]]; return side < 0 ? o : o.reverse(); });
    c.sweep(c0, c1, 0.5, (s) => { const b = bank(s, side), y = lid(s); return [[b - 0.2, 0.15 + y], [b - 0.2, 0.3 + y], [b + 0.2, 0.3 + y], [b + 0.2, 0.15 + y]]; });
    // red railing and a line of light under the edge; both stop where the road crosses
    const open = (s: number): boolean => Math.abs(bank(s, side)) > PAVE + 0.4;
    for (let s = c0; s < c1 - 3.9; s += 4) {
      const p = bank(s, side), q = bank(s + 4, side); if (!open(s) || !open(s + 4)) continue;
      m.box(s, p, 0.3, 0.12, 0.12, 0.95, lacquer); f.ball([s, p, 1.34], [0.12, 0.12, 0.14], GOLD, 0.2, 0, false, 6); for (const h of [0.72, 1.18]) m.pipe([s, p, h], [s + 4, q, h], 0.045, undefined, 6, lacquer);
      l.pipe([s, p - side * 0.06, -0.25], [s + 4, q - side * 0.06, -0.25], 0.05, undefined, 5, [1, 0.36, 0.06, 3]);
    }
  }
  for (const s of [c0, c1]) c.box(s, canal(s), -DEEP - 0.3, 0.6, HALF * 2, DEEP + 0.5);
  // the road as a bridge over the water: edge beams, pillars
  for (const k of [-1, 1]) { c.sweep(OSAKA.cross[0] - 8, OSAKA.cross[1] + 8, 2, () => k > 0 ? [[PAVE, 0.14], [PAVE + 0.35, 0.14], [PAVE + 0.35, -1.1], [0, -1.2]] : [[0, -1.2], [-PAVE - 0.35, -1.1], [-PAVE - 0.35, 0.14], [-PAVE, 0.14]]); }
  const w = new Shape(route), cols = 6; let last: number[] = [];
  for (let s = c0; s <= c1 + 0.1; s += 3) {
    const row: number[] = [], y = 0.05 - route.height(s); for (let i = 0; i <= cols; i++) { const x = (i / cols * 2 - 1) * HALF, d = canal(s) + x; row.push(w.corner(s, d, y - route.bank(s) * d, [0, 1, 0], x, 0, [front(s, 1) - d, front(s, -1) + d])); }
    if (last.length) for (let i = 0; i < cols; i++) w.face(last[i], last[i + 1], row[i + 1], row[i]); last = row;
  }

  // ---- house fronts
  const before: Record<number, number> = { [-1]: 0, 1: 0 };
  for (const b of lots) {
    const k = Math.sign(b.d), face = Math.abs(b.d) - b.w / 2, high = b.h - route.height(b.s);
    // a house that stands closer to the road than the one before it shows its end wall to the drivers
    if (firstRow.has(b)) {
      const bare = Math.min(b.w, (before[k] || face) - face), s = b.s - b.l / 2 - 0.2; before[k] = face;
      if (bare > 3) {
        const mid = k * (face + bare / 2), n1 = Math.max(1, Math.round(bare / 7.2)); for (let i = 0; i < n1; i++) n.picture([s, k * face + k * (i + 0.5) * bare / n1, 0.14], [0, 1], bare / n1 - 0.1, 3.9, pick(sheet.shops), [1]);
        for (let y = 5; y < high - bare / 2; y += bare / 2 + 0.7) board([s, mid, y], [0, 1], bare - 0.7, nextBoard(), r.range(1, 1.4));
        for (let x = 1; x < bare; x += 2.4) lantern(s - 0.9, k * (face + x), 4.4, 0.42);
      }
    }
    if (!firstRow.has(b) || (b.s > g0 - 1 && b.s < g1 + 1)) continue;
    const right: [number, number] = [k < 0 ? 1 : -1, 0], from = b.s - b.l / 2, tiles = Math.max(1, Math.round(b.l / 7.2)), long = b.l / tiles, near = face < 14, x = k * (face - 0.1);
    for (let i = 0; i < tiles; i++) n.picture([from + (i + 0.5) * long, x, 0.14], right, long - 0.1, 3.9, pick(sheet.shops), [1.0]);
    { const p = k * (face - 0.1), q = k * (face - 3.6), hh = 0.165, o = [a.corner(from, p, hh, [0, 0, 1], 0, 0, [0.5, 0.24, 0.085, 0]), a.corner(from + b.l, p, hh, [0, 0, 1], 1, 0, [0.5, 0.24, 0.085, 0]), a.corner(from + b.l, q, hh, [0, 0, 1], 1, 1, [0.5, 0.24, 0.085, 0]), a.corner(from, q, hh, [0, 0, 1], 0, 1, [0.5, 0.24, 0.085, 0])]; a.face(o[0], o[1], o[2], o[3]); }
    m.box(b.s, k * (face - 0.6), 4.08, b.l - 0.2, 1.2, 0.16, pick([[0.42, 0.03, 0.02, 0.4], [0.4, 0.2, 0.03, 0.4], [0.08, 0.05, 0.04, 0.4]])); l.box(b.s, k * (face - 1.22), 4.1, b.l - 0.3, 0.05, 0.1, [...pick(tubes), 3]);
    for (let s = from + 1.3; s < from + b.l - 0.8; s += 2.6) lantern(s, k * (face - 1), 3.5, 0.42, r.next() < 0.8 ? LANTERN : AMBER);
    // boards one above the other
    let y = 4.9; const top = Math.min(high - 0.6, near ? 21 : 27);
    while (y < top - 2) { const wide = Math.min(b.l - 1.2, (top - y) * 2, r.range(8, 13)); if (wide < 4) break; board([b.s, x - k * 0.12, y], right, wide, nextBoard(), r.range(0.95, 1.5)); y += wide / 2 + r.range(0.5, 1.4); if (r.next() < 0.16) y += 3; }
    // signs that stick out and face the cars
    for (let i = 0, s = from + 0.8; s < from + b.l; s += 4.6, i++) { const wide = near ? 1.5 : 2; for (let h = 5 + (i % 2) * 1.1; h + wide * 4 < Math.min(high + 2, 25); h += wide * 4 + 0.5) if (r.next() < 0.85 && !(shown(s, k) && h > 5.5)) blade(s, k * (face - 0.35 - wide / 2), h, wide, pick(sheet.tall), r.range(1, 1.7)); }
    if (high < 27 && r.next() < 0.6) { const wide = Math.min(11, b.w), t = 0.5; for (const o of [-0.35, 0.35]) m.pipe([from + 1.2, k * (face + 3 + o * wide), high], [from + 1.2, k * (face + 3 + o * wide), high + 3], 0.1, undefined, 6, dark); board([from + 1 - t * 0, k * (face + 3), high + 1], [0, 1], wide, nextBoard(), 1.35); }
    if (r.next() < 0.5) { const q = pick(sheet.small); for (const o of [0, 1]) n.picture([from + b.l - 1.2 + o * 0.3, k * (face - 1.5), 4.6], [0, o ? -1 : 1], 1.7, 1.7, q, [1.3, 0]); }
  }

  // ---- strings of lanterns over the road, between the street lamps
  for (let s = OSAKA.from + 25.5; s < OSAKA.to; s += 17) {
    if ((s > g0 - 6 && s < g1 + 4) || (s > OSAKA.cross[0] - 6 && s < OSAKA.cross[1] + 4)) continue;
    const y = (d: number): number => 6.7 + (d / 10) ** 2 * 1.5; for (let d = -10; d < 9.9; d += 2.5) { m.pipe([s, d, y(d) + 0.5], [s, d + 2.5, y(d + 2.5) + 0.5], 0.025, undefined, 5, dark); lantern(s, d + 1.25, y(d + 1.25) - 0.05, 0.42, Math.round((d + 10) / 2.5) % 3 === 1 ? AMBER : LANTERN); }
    for (const k of [-1, 1]) if (front(s, k) > NEAR + 1) m.pipe([s, k * 10, 0.1], [s, k * 10, 8.9], 0.11, 0.08, 8, lacquer);
  }

  // ---- red arched footbridges over road and water
  for (const s of [306, 391, 561, 646]) {
    const k = canal(s) > 0 ? 1 : -1, d0 = -NEAR, d1 = front(s, k), up = (d: number): number => { const u = (d - d0) / (d1 - d0) * 2 - 1; return 5.4 + 2.6 * (1 - u * u); }, at = (d: number): number => k * d;
    for (let d = d0; d < d1 - 0.1; d += (d1 - d0) / 28) {
      const e = d + (d1 - d0) / 28, mid = (d + e) / 2, y = up(mid); m.box(s, at(mid), y - 0.45, 3.4, e - d + 0.08, 0.42, lacquer);
      for (const o of [-1.7, 1.7]) { for (const h of [0.55, 1.05]) m.pipe([s + o, at(d), up(d) + h], [s + o, at(e), up(e) + h], 0.055, undefined, 6, lacquer); m.box(s + o, at(d), up(d) - 0.1, 0.12, 0.12, 1.25, lacquer); l.pipe([s + o * 1.04, at(d), up(d) - 0.3], [s + o * 1.04, at(e), up(e) - 0.3], 0.06, undefined, 5, [1, 0.4, 0.07, 3.6]); }
    }
    for (let d = d0 + 1.5; d < d1 - 1; d += 2.4) lantern(s - 1.9, at(d), up(d) - 0.95, 0.36);
    for (const d of [d0 + 0.6, k * canal(s) - HALF - 0.6, d1 - 0.6]) m.box(s, at(d), 0, 0.7, 0.5, up(d) - 0.4, lacquer);
  }

  // ---- the crossing: two high red arches with hangers and bulbs, the dragon on the left one
  const arch = (k: number) => (u: number): V => [OSAKA.cross[0] - 2 + u * (OSAKA.cross[1] - OSAKA.cross[0] + 4), k * (PAVE + 0.1), 0.2 + 10.5 * Math.sin(Math.PI * u)];
  for (const k of [-1, 1]) {
    const line = arch(k), steps = 40; for (let i = 0; i < steps; i++) { const p = line(i / steps), q = line((i + 1) / steps); m.pipe(p, q, 0.42, undefined, 10, lacquer); l.pipe([p[0], p[1] - k * 0.4, p[2]], [q[0], q[1] - k * 0.4, q[2]], 0.06, undefined, 5, [1, 0.5, 0.12, 4]); if (i % 3 === 0 && i > 3 && i < steps - 3) { m.pipe([p[0], p[1], 0.1], p, 0.06, undefined, 6, lacquer); lantern(p[0], p[1] - k * 0.1, p[2] - 1.1, 0.42); } }
  }
  dragon(f, arch(-1));

  // ---- the other figures
  puffer(f, 272, 0, 9, 2.1); for (const [s, d, h, size] of [[266, 17, 8, 1.3], [283, 22, 7.2, 1.1], [330, 18, 7.6, 1.2], [604, -19, 7.8, 1.3], [668, -21, 7.4, 1.2]]) puffer(f, s, d, h, size);
  octopus(f, 340, -7.6, 12.6); prawn(f, 372, 31.5, 14, 1); hand(f, 604, 8.6, 9.5, 1); cat(f, g0 + 0.6, 0, 13.2); octopus(f, 540, -30.5, 14); prawn(f, 680, 11.8, 15, 1);

  // ---- boats with lanterns
  for (const s of [292, 402, 548, 632]) { const d = canal(s) + (s % 3 - 1) * 2, y = -DEEP; c.box(s, d, y, 9, 2.6, 0.7); m.box(s, d, y + 0.7, 7.4, 2.3, 0.12, lacquer); m.box(s, d, y + 2.4, 7.8, 2.8, 0.14, dark); n.picture([s, d - 1.15 * Math.sign(d), y + 0.85], [d < 0 ? 1 : -1, 0], 7, 1.5, sheet.shops[3], [1]); for (let x = -3; x <= 3; x += 1.5) for (const k of [-1, 1]) lantern(s + x, d + k * 1.45, y + 2.05, 0.24, AMBER); for (const k of [-1, 1]) for (const x of [-3.6, 3.6]) m.box(s + x, d + k * 1.2, y + 0.7, 0.1, 0.1, 1.7, lacquer); }

  // ---- food stalls with steam
  for (let s = OSAKA.from + 20, i = 0; s < g0 - 12; s += 23, i++) {
    const k = i % 2 ? 1 : -1, d = k * 9.1; if (s > OSAKA.cross[0] - 12 && s < OSAKA.cross[1] + 8) continue;
    m.box(s, d, 0.14, 3.3, 1.2, 0.95, [0.32, 0.12, 0.04, 0.3]); for (const x of [-1.6, 1.6]) for (const y of [-0.6, 0.6]) m.box(s + x, d + y, 0.14, 0.08, 0.08, 2.5, dark);
    for (const x of [-1.1, 0, 1.1]) m.box(s + x, d - k * 0.1, 2.6, 1.1, 2, 0.12, x ? [0.7, 0.03, 0.02, 0.2] : [0.75, 0.7, 0.6, 0.2]);
    n.picture([s, d + k * 0.62, 0.9], [k < 0 ? 1 : -1, 0], 3.2, 1.65, sheet.shops[i % 2], [1.5]); n.picture([s - 1.68, d, 2], [0, 1], 1.25, 0.62, sheet.boards[i % 2], [1.4]); l.box(s, d, 2.5, 2.8, 0.1, 0.06, [1, 0.72, 0.38, 7]);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) lantern(s + x, d - k * 1.15, 2.3, 0.2);
    for (const [x, wide, tall] of [[-0.9, 2.2, 3.4], [0.6, 2.6, 4]]) { const q = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => a.corner(s + x, d + u * wide / 2, 1.2 + v * tall, [-1, 0, 0], (u + 1) / 2, v, [0.75, 0.58, 0.42, 1])); a.face(q[0], q[1], q[2], q[3]); }
  }

  // ---- the covered arcade
  const roof = (from: number, to: number): void => n.sweep(from, to, 3.4, () => Array.from({ length: 13 }, (_, i): [number, number] => { const t = (i / 12) * Math.PI; return [Math.cos(t) * 9.9, 7 + Math.sin(t) * 3.6]; }), [1, 2, 0]);
  roof(g0, g1);
  for (let s = g0; s <= g1 + 0.1; s += 6.5) for (let i = 0; i < 12; i++) { const p = (i / 12) * Math.PI, q = ((i + 1) / 12) * Math.PI; m.pipe([s, Math.cos(p) * 9.75, 7 + Math.sin(p) * 3.45], [s, Math.cos(q) * 9.75, 7 + Math.sin(q) * 3.45], 0.13, undefined, 6, [0.5, 0.36, 0.1, 0.7]); }
  for (const k of [-1, 1]) {
    for (let s = g0, i = 0; s < g1 - 0.1; s += 6.5, i++) {
      const mid = s + 3.25; n.picture([mid, k * 9.8, 0.14], [k < 0 ? 1 : -1, 0], 6.4, 3.4, sheet.shops[(i * 3 + (k > 0 ? 1 : 0)) % 8], [1.0]); board([mid, k * 9.75, 3.9], [k < 0 ? 1 : -1, 0], 5.6, sheet.boards[(i * 5 + (k > 0 ? 3 : 0)) % 8], 1.15);
      m.box(s, k * 9.7, 0.14, 0.35, 0.35, 6.9, lacquer); lantern(s, k * 9.05, 3.3, 0.45); lantern(mid, k * 9.05, 3.3, 0.45); if (i % 2) blade(s, k * 8.7, 3.9, 0.75, sheet.tall[(i * 7 + (k > 0 ? 4 : 0)) % 32], 1.4);
      { const hh = 0.165, ink = [0.34, 0.17, 0.06, 0], o = [a.corner(s, k * 9.7, hh, [0, 0, 1], 0, 0, ink), a.corner(s + 6.5, k * 9.7, hh, [0, 0, 1], 1, 0, ink), a.corner(s + 6.5, k * 6.4, hh, [0, 0, 1], 1, 1, ink), a.corner(s, k * 6.4, hh, [0, 0, 1], 0, 1, ink)]; a.face(o[0], o[1], o[2], o[3]); }
    }
    // lines of light that run the whole way, so nothing blinks past
    for (const [d, h, power] of [[9.3, 7.4, 6], [4.4, 10.1, 5]]) l.sweep(g0, g1, 3.4, () => [[k * d - 0.09, h], [k * d + 0.09, h]], [1, 0.66, 0.32, power]);
  }
  for (let s = g0 + 13; s < g1 - 5; s += 19.5) for (const d of [-3.4, 0, 3.4]) blade(s, d, 6.3, 0.85, sheet.tall[(Math.round(s) * 3 + Math.round(d + 4)) % 32], 1.3);
  for (const [s, way] of [[g0 - 0.5, 1], [g1 + 0.5, -1]] as [number, 1 | -1][]) {
    n.picture([s - way * 0.35, 0, 10.1], [0, way], 21.6, 2.7, sheet.gate, [1.5]); m.box(s, 0, 10, 0.6, 21.8, 2.9, lacquer); m.box(s, 0, 12.9, 1.8, 23, 0.3, lacquer); m.box(s, 0, 9.5, 0.9, 22, 0.4, lacquer);
    for (const k of [-1, 1]) { m.pipe([s, k * 9.4, 0.1], [s, k * 9.4, 10], 0.45, undefined, 12, lacquer); for (const h of [4.4, 6.4, 8.4]) lantern(s - way * 0.5, k * 8.3, h, 0.75); }
    for (let d = -7; d <= 7; d += 2) lantern(s - way * 0.6, d, 8.95, 0.42, d % 4 ? AMBER : LANTERN); for (const h of [9.95, 12.85]) l.box(s - way * 0.42, 0, h, 0.08, 21.6, 0.09, [1, 0.5, 0.1, 5]);
  }

  // ---- the big wheel across the water, turned toward the road
  const t = new Kit(route), o: V = [588, -30.2, 15.5], R = 9.2, u = [0.78, 0.626], spin: number[] = [], on = (x: number, y: number, z = 0): V => [o[0] + u[0] * x - u[1] * z, o[1] + u[1] * x + u[0] * z, o[2] + y];
  const pinned = (pin: V | null, make: () => void): void => { const was = t.count; make(); const p = pin && t.world(...pin); for (let i = was; i < t.count; i++) spin.push(...(p ?? [NaN, 0, 0])); };
  for (const z of [-0.6, 0.6]) for (const [q, ink] of [[R, [1, 0.5, 0.08, 4.5]], [R * 0.93, [1, 0.1, 0.03, 4]], [R * 0.45, [1, 0.74, 0.3, 3.5]]] as [number, number[]][]) pinned(null, () => { for (let i = 0; i < 48; i++) { const p = (i / 48) * Math.PI * 2, e = ((i + 1) / 48) * Math.PI * 2; t.pipe(on(Math.cos(p) * q, Math.sin(p) * q, z), on(Math.cos(e) * q, Math.sin(e) * q, z), 0.09, undefined, 5, ink); } });
  for (let i = 0; i < 12; i++) {
    const p = (i / 12) * Math.PI * 2, x = Math.cos(p), y = Math.sin(p); pinned(null, () => { for (const z of [-0.6, 0.6]) t.pipe(on(0, 0, z), on(x * R, y * R, z), 0.07, undefined, 5, [...(i % 2 ? [1, 0.12, 0.04] : [1, 0.62, 0.16]), 3.4]); });
    const at = on(x * R, y * R), ink = [...tubes[i % 3], 1.5]; pinned(at, () => { t.ball([at[0], at[1], at[2] - 0.9], [0.8, 0.8, 0.8], ink.slice(0, 3), 0, 1.6, false, 10); t.box(at[0], at[1], at[2] - 1.15, 1.7, 1.7, 0.3, [1, 0.8, 0.5, 3]); });
  }
  const wheel = t.mesh(looks.turning), pos = wheel.geometry.getAttribute('position'); for (let i = 0; i < pos.count; i++) if (Number.isNaN(spin[i * 3])) { spin[i * 3] = pos.getX(i); spin[i * 3 + 1] = pos.getY(i); spin[i * 3 + 2] = pos.getZ(i); }
  wheel.geometry.setAttribute('pin', new THREE.Float32BufferAttribute(spin, 3)); wheel.geometry.computeBoundingSphere(); wheel.geometry.boundingSphere!.radius += 3;
  const middle = t.world(...o), ahead = t.world(...on(0, 0, 1)); hub.value.set(middle[0], middle[1], middle[2]); axle.value.set(ahead[0] - middle[0], ahead[1] - middle[1], ahead[2] - middle[2]).normalize();
  for (const x of [-5, 5]) m.pipe(on(x, -o[2], 1.6), on(0, 0, 1), 0.28, 0.2, 9, lacquer);

  const water = w.mesh(looks.black), steam = a.mesh(looks.air); water.renderOrder = -2; steam.renderOrder = 2;
  return { water, meshes: [n.mesh(looks.neon), f.mesh(looks.painted), wheel, steam, water] };
}
void modelWorldMatrix;

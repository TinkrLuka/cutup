import * as THREE from 'three/webgpu';
import { Fn, abs, cameraPosition, exp, float, floor, fract, max, mix, normalize, positionWorld, sin, smoothstep, step, vec2, vec3 } from 'three/tsl';
import type { Route } from '../sim/route.ts';
import type { Shape } from './shape.ts';
import { grime, hash1, hazed, map4, night, roadPlace, type N } from './night.ts';

// A white suspension bridge over the bay, its cables hung with lamps that run through all colours.

const HIGH = 46;
/** full colour wheel, n = 0..1 */
export const hue = (n: number): number[] => [0, 1 / 3, 2 / 3].map((o) => { const t = (n + o) % 1; return Math.max(0.02, Math.min(1, Math.abs(t * 6 - 3) - 1)) ** 1.4; });

/** Black water: ripples that stretch the lights of the far shore and of the bridge into long trembling streaks. */
export function water(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const p: N = positionWorld.xz, at: N = roadPlace(), t: N = night.time, away: N = positionWorld.sub(cameraPosition), far: N = away.length(), eye: N = away.div(far);
    const w1: N = map4(grime.wear, p.div(31).add(vec2(t.mul(0.009), t.mul(0.006)))).xy.sub(0.5), w2: N = map4(grime.wear, p.div(9.7).sub(vec2(t.mul(0.02), t.mul(-0.013)))).xy.sub(0.5), w3: N = map4(grime.wear, p.div(3.1).add(t.mul(0.03))).xy.sub(0.5);
    const calm: N = smoothstep(500, 40, far), bump: N = w1.mul(0.1).add(w2.mul(0.09)).add(w3.mul(0.07).mul(calm)), n: N = normalize(vec3(bump.x, 1, bump.y));
    const r: N = eye.sub(n.mul(n.dot(eye).mul(2))).toVar(), up: N = r.y.max(0.004), az: N = r.x.atan(r.z), edge: N = float(1).sub(n.dot(eye.negate()).clamp(0, 1)).pow(5).mul(0.95).add(0.03);
    // the far shore: columns of windows, some coloured signs, brighter close to the horizon
    const col: N = floor(az.mul(95)), id: N = hash1(col.add(0.5)), id2: N = hash1(col.mul(1.7).add(9)), tall: N = id.pow(3).mul(0.22).add(0.02);
    const shore: N = mix(vec3(1, 0.76, 0.5), vec3(0.72, 0.86, 1), step(0.55, id2)).mul(step(0.42, id2)).mul(smoothstep(tall, tall.mul(0.3), up)).mul(smoothstep(0.5, 0.2, abs(fract(az.mul(95)).sub(0.5)))).mul(0.55);
    let c: N = mix(vec3(0.05, 0.038, 0.037), vec3(0.007, 0.008, 0.014), smoothstep(0, 0.3, up)).add(shore).mul(edge).add(vec3(0.0025, 0.004, 0.0055));
    // the lit cables, smeared down toward you
    const turn: N = at.x.add(w2.x.mul(26)).div(204), wheel = (o: number): N => abs(fract(turn.add(o)).mul(6).sub(3)).sub(1).clamp(0.02, 1).pow(1.4);
    const near: N = exp(abs(at.y).sub(15).max(0).mul(-0.045)).mul(smoothstep(0.3, 0.85, map4(grime.wear, vec2(p.x.div(13), p.y.div(13)).add(t.mul(0.012))).y.add(w3.y.mul(0.25))));
    c = c.add(vec3(wheel(0), wheel(1 / 3), wheel(2 / 3)).mul(near).mul(0.2));
    return hazed(c);
  })() as N;
  return m;
}
void max; void sin;

/** Everything of the bridge between metres a and b. */
export function bridge(route: Route, a: number, b: number, c: Shape, m: Shape, l: Shape): void {
  const white = [0.62, 0.63, 0.64, 0.6], grey = [0.34, 0.35, 0.36, 0.5], w = (s: number): number => route.edge(s) + 1.15, t0 = a + 136, t1 = b - 136, base = (s: number): number => route.height(s);
  // cable height above the road
  const cable = (s: number): number => s < t0 ? 2 + (HIGH - 2) * Math.max(0, (s - a) / (t0 - a)) ** 1.55 : s > t1 ? 2 + (HIGH - 2) * Math.max(0, (b - s) / (b - t1)) ** 1.55 : 4 + (HIGH - 4) * ((s - (t0 + t1) / 2) / ((t1 - t0) / 2)) ** 2;
  for (const k of [-1, 1]) {
    for (let s = a; s < b - 3.3; s += 3.4) {
      const e = s + 3.4;
      m.pipe([s, k * w(s), cable(s)], [e, k * w(e), cable(e)], 0.26, undefined, 8, white);
      const n = Math.round((s - a) / 3.4);
      if (n % 3 === 0 && cable(s) > 2.5) m.pipe([s, k * w(s), -0.8], [s, k * w(s), cable(s)], 0.045, undefined, 5, grey);
      // lamps along the cable: one round of the colour wheel every 204 m
      const col = hue((s / 204) % 1); l.box(s, k * (w(s) - 0.3), cable(s) + 0.1, 0.34, 0.2, 0.3, [...col, 9]);
      // lit truss beside the deck
      m.pipe([s, k * w(s), -0.9], [e, k * w(e), -0.9], 0.16, undefined, 6, white); m.pipe([s, k * w(s), -4.4], [e, k * w(e), -4.4], 0.2, undefined, 6, white);
      m.pipe([s, k * w(s), n % 2 ? -0.9 : -4.4], [e, k * w(e), n % 2 ? -4.4 : -0.9], 0.11, undefined, 6, white);
      l.box(s + 1.7, k * (w(s) + 0.22), -1.05, 2.6, 0.06, 0.09, [...col, 3.2]);
    }
    // towers: two tapered legs from the water up
    for (const s of [t0, t1]) {
      const low = -base(s) - 0.4;
      for (const [y0, y1, r0, r1] of [[low, 0, 2.5, 2.2], [0, HIGH + 1.6, 2.1, 1.5]]) {
        const steps = Math.ceil((y1 - y0) / 6);
        for (let i = 0; i < steps; i++) { const u = i / steps, v = (i + 1) / steps, r = r0 + (r1 - r0) * u, h0 = y0 + (y1 - y0) * u, h1 = y0 + (y1 - y0) * v; m.box(s, k * (w(s) + 1.5), h0, r * 1.25, r, h1 - h0, white); m.box(s, k * (w(s) + 1.5), h1 - 0.12, r * 1.25 + 0.12, r + 0.12, 0.12, grey); }
      }
      const col = hue((s / 204) % 1); for (let y = 3; y < HIGH; y += 2.4) for (const o of [-1.45, 1.45]) l.box(s + o, k * (w(s) + 1.5), y, 0.05, 0.36, 1.5, [col[0] * 0.5 + 0.5, col[1] * 0.5 + 0.5, col[2] * 0.5 + 0.5, 2.2]);
      l.box(s, k * (w(s) + 1.5), HIGH + 1.7, 0.5, 0.5, 0.5, [1, 0.04, 0.03, 12]);
      c.box(s, k * (w(s) + 1.5), low, 9, 8, 2.6);
    }
  }
  for (const s of [t0, t1]) for (const [y, h] of [[8.2, 2.4], [25, 2], [HIGH - 2.4, 2.6], [-6.4, 2]]) { m.box(s, 0, y, 1.9, w(s) * 2 + 3, h, white); if (y > 0) l.box(s - 1, 0, y + 0.1, 0.05, w(s) * 2, 0.12, [...hue((s / 204 + 0.5) % 1), 5]); }
}

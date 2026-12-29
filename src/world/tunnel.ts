import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, dot, exp, float, floor, fract, max, min, mix, mod, positionWorld, normalWorldGeometry, smoothstep, step, vec2, vec3, fwidth, reflect } from 'three/tsl';
import type { Route } from '../sim/route.ts';
import type { Shape } from './shape.ts';
import { TUBE, carLight, cover, grime, hash1, hazed, inTunnel, lampLight, lampRow, map4, night, roadNormal, roadPlace, single, type N } from './night.ts';

// The yellow tunnel: a square concrete tube under the city, lit by two endless rows of sodium lamps.

const CEIL = 5.75, KERB = 0.62;

/** Enamelled wall panels: rows of plates with dirty joints, soot from the exhausts, and long smeared lamp reflections. */
export function panels(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n: N = roadNormal(), up: N = at.z, ws: N = max(fwidth(at.x), 0.001), wu: N = max(fwidth(up), 0.001);
    const plate: N = vec2(floor(at.x.div(1.7)), floor(up.div(0.92))), id: N = hash1(plate.x.mul(3.7).add(plate.y.mul(17.3)).add(at.y.sign().mul(5)));
    const plates: N = single(1.7).toVar(); // at speed two plates pass in four pictures: they melt, the lines along the road stay
    const seam: N = max(cover(abs(mod(at.x, 1.7).sub(0.85)).sub(0.85).abs(), 0.009, ws).mul(plates), cover(abs(mod(up, 0.92).sub(0.46)).sub(0.46).abs(), 0.008, wu));
    const w: N = map4(grime.wear, vec2(at.x.div(7), up.div(4))).toVar(), run: N = map4(grime.concrete, vec2(at.x.div(4), up.negate().div(5))).toVar();
    const calm: N = single(4).mul(0.8).add(0.2), stripe: N = mix(float(0.5), run.y, calm), cloud: N = w.y.sub(0.5).mul(single(7).mul(0.7).add(0.3)); // streaks of soot also melt at speed
    const soot: N = smoothstep(2.6, 0.5, up.add(cloud.mul(1.2))).mul(0.62).add(smoothstep(0.35, 0.9, stripe).mul(0.4)).clamp(0, 0.86);
    let c: N = vec3(0.6, 0.585, 0.53).mul(mix(float(0.92), id.mul(0.13).add(0.87).mul(step(id, 0.03).mul(-0.45).add(1)), plates));
    c = mix(c, vec3(0.05, 0.045, 0.038), soot).mul(float(1).sub(seam.mul(0.72)));
    const light: N = lampLight(at, n).add(carLight(at, n).xyz);
    // the lamp row mirrored in the plates, broken up by the soot
    const eye: N = positionWorld.sub(cameraPosition).normalize(), r: N = reflect(eye, normalWorldGeometry), high: N = float(TUBE.high).sub(up).div(r.y.max(0.02)), side: N = max(abs(r.x), abs(r.z)).mul(high);
    const row: N = exp(side.sub(9).abs().mul(-0.24)).mul(step(0, r.y)).mul(inTunnel(at.x)), edge: N = float(1).sub(abs(dot(eye, normalWorldGeometry))).pow(4).mul(0.8).add(0.05);
    return hazed(c.mul(light).add(vec3(1, 0.52, 0.14).mul(row).mul(edge).mul(1.1).mul(float(1).sub(soot))));
  })() as N;
  return m;
}
void min; void fract;

/** One long strip along both walls that shows the single sodium lamps. data: r g b, strength. */
export function tubes(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), k: N = attribute('data', 'vec4'), on: N = lampRow(at.x, TUBE.gap, TUBE.long, fwidth(at.x));
    return hazed(mix(vec3(0.05, 0.04, 0.025), k.xyz.mul(k.w).mul(night.mirrored.mul(9).add(1)), on));
  })() as N;
  return m;
}

/** Builds the tube between its mouths. c concrete, p panels, m metal, l lamps, t the lamp rows. */
export function tunnel(route: Route, mouth: [number, number], c: Shape, p: Shape, m: Shape, l: Shape, t: Shape): void {
  const [a, b] = mouth, w = (s: number): number => route.edge(s), grey = [0.26, 0.26, 0.25, 0.3], dark = [0.05, 0.05, 0.05, 0.2];
  // kerb, panels up to 3.4 m, bare concrete above, slanted corner, ceiling
  for (const k of [-1, 1]) {
    const line = (pts: [number, number][]): [number, number][] => k > 0 ? pts : pts.map(([d, h]) => [-d, h] as [number, number]).reverse();
    c.sweep(a, b, 1.7, (s) => line([[w(s), 0], [w(s) + 0.02, 0.3], [w(s) + 0.06, KERB], [w(s) + 0.55, KERB]]));
    p.sweep(a, b, 1.7, (s) => line([[w(s) + 0.55, KERB], [w(s) + 0.55, 3.38]]));
    c.sweep(a, b, 1.7, (s) => line([[w(s) + 0.55, 3.38], [w(s) + 0.62, 3.42], [w(s) + 0.62, 4.9], [w(s) - 0.35, CEIL]]));
  }
  c.sweep(a, b, 1.7, (s) => [[w(s) - 0.35, CEIL], [0, CEIL], [-w(s) + 0.35, CEIL]]);
  // lamps stand at whole steps of the gap, where the shaders expect them
  const first = Math.ceil(a / TUBE.gap + 0.5) * TUBE.gap, last = Math.floor(b / TUBE.gap - 0.5) * TUBE.gap;
  for (const k of [-1, 1]) t.sweep(first - TUBE.gap / 2, last + TUBE.gap / 2, TUBE.gap / 2, (s) => { const d = k * (w(s) - 0.17); return [[d - 0.13, TUBE.high - 0.02], [d - 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.07], [d + 0.13, TUBE.high - 0.02]]; }, [1, 0.5, 0.12, 15]);
  for (let s = first; s <= last + 0.1; s += TUBE.gap) for (const k of [-1, 1]) {
    const d = k * (w(s) - 0.12);
    m.box(s, d, TUBE.high - 0.01, TUBE.gap - 0.03, 0.42, 0.16, grey);
    m.pipe([s, d, TUBE.high + 0.16], [s, d, TUBE.high + 0.5], 0.02, undefined, 5, grey);
  }
  // ribs in the ceiling, cable trays, pipes, handrail on the service walk
  for (let s = a + 6; s < b; s += 10.2) c.box(s, 0, CEIL - 0.16, 0.5, w(s) * 2 - 0.8, 0.2);
  for (let s = a, i = 0; s < b - 3.4; s += 3.4, i++) {
    const e = s + 3.4;
    for (const [k, h, r] of [[-1, 4.35, 0.07], [-1, 4.15, 0.045], [-1, 4.02, 0.045], [1, 4.3, 0.1], [1, 3.72, 0.035]]) m.pipe([s, k * (w(s) + 0.5), h], [e, k * (w(e) + 0.5), h], r, undefined, 7, h === 4.3 ? [0.42, 0.1, 0.07, 0.5] : grey);
    if (i % 2 === 0) m.box(s, -w(s) - 0.52, 3.95, 0.06, 0.2, 0.55, dark);
    if (i % 2 === 0) m.box(s, w(s) + 0.12, KERB, 0.05, 0.05, 0.95, grey); for (const h of [0.5, 0.93]) m.pipe([s, w(s) + 0.12, KERB + h], [e, w(e) + 0.12, KERB + h], 0.022, undefined, 6, grey);
  }
  // jet fans in pairs
  for (let s = a + 60; s < b - 40; s += 102) for (const d of [-1.5, 1.5]) {
    m.pipe([s - 2.1, d, CEIL - 0.72], [s + 2.1, d, CEIL - 0.72], 0.48, undefined, 18, [0.4, 0.4, 0.37, 0.7]);
    for (const o of [-2.1, 2.1]) { m.pipe([s + o - 0.12, d, CEIL - 0.72], [s + o + 0.12, d, CEIL - 0.72], 0.55, undefined, 18, grey); m.pipe([s + o * 0.99, d, CEIL - 0.72], [s + o * 1.04, d, CEIL - 0.72], 0.4, 0.05, 14, dark); }
    for (const o of [-1.3, 1.3]) m.box(s + o, d, CEIL - 0.3, 0.12, 0.9, 0.3, dark);
  }
  // emergency phones, fire boxes with their red lamp, doors with the green running-man light
  for (let s = a + 25; s < b - 10; s += 51) {
    m.box(s, -w(s) - 0.5, 1.1, 0.9, 0.16, 1.2, [0.36, 0.05, 0.03, 0.5]); l.box(s, -w(s) - 0.38, 2.45, 0.16, 0.12, 0.16, [1, 0.06, 0.03, 9]);
    m.box(s + 20, w(s + 20) + 0.52, KERB, 1.25, 0.08, 2.1, [0.1, 0.22, 0.15, 0.4]); l.box(s + 20, w(s + 20) + 0.42, 2.95, 1.1, 0.1, 0.38, [0.12, 1, 0.42, 3.4]); l.box(s + 20, w(s + 20) + 0.36, 3.03, 0.3, 0.03, 0.24, [0.9, 1, 0.95, 4]);
  }
  // mouths: a tall concrete face with a painted beam and lamps, retaining walls that rise toward it
  for (const [s, way] of [[a, -1], [b, 1]]) {
    const e = w(s) + 0.62, deep = 1.6, mid = s - way * deep / 2, low = -route.height(s) - 0.5;
    for (const k of [-1, 1]) c.box(mid, k * (e + 17), low, deep, 34, 9.2 - low);
    c.box(mid, 0, CEIL, deep, e * 2, 9.2 - CEIL); c.box(s + way * 0.1, 0, 9.2, deep + 0.7, e * 2 + 69, 0.45);
    for (let d = -e; d < e; d += 1.24) m.box(s + way * 0.03, d + 0.62, CEIL + 0.05, 0.05, 1.24, 0.42, Math.round((d + e) / 1.24) % 2 ? [0.5, 0.36, 0.03, 0.3] : dark);
    for (const d of [-4.4, 0, 4.4]) l.box(s + way * 0.12, d, CEIL + 0.62, 0.05, 0.5, 0.34, [1, 0.62, 0.2, 7]);
    for (const k of [-1, 1]) {
      const from = way < 0 ? s - 58 : s, to = way < 0 ? s : s + 58, rise = (q: number): number => 0.98 + 7.6 * Math.max(0, 1 - Math.abs(q - s) / 58) ** 1.5;
      c.sweep(from, to, 2, (q) => { const o = w(q) + 0.42, h = rise(q), pts: [number, number][] = [[o, -1], [o + 0.05, h], [o + 0.5, h], [o + 0.6, -1]]; return k > 0 ? pts : pts.map(([d, y]) => [-d, y] as [number, number]).reverse(); });
    }
  }
}

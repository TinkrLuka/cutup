import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cos, cross, dot, exp, float, floor, fract, fwidth, mix, modelWorldMatrix, normalize, normalWorldGeometry, positionLocal, positionWorld, sin, smoothstep, step, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { grime, hash1, hazed, map4, night, type N } from './night.ts';
import { MOON } from './passShape.ts';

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

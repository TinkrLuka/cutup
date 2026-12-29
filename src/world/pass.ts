import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cos, cross, dot, exp, float, floor, fract, fwidth, mix, modelWorldMatrix, normalize, normalWorldGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { grime, hash1, hazed, map4, night, type N } from './night.ts';
import { leaves, surface, SURFACE } from './photos.ts';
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
    const litter: N = mix(surface(SURFACE.grass, p.xz, 3.1), surface(SURFACE.grass, p.xz.mul(0.71).add(3.7), 3.1), smoothstep(0.4, 0.6, a.w)).mul(mix(vec3(0.5, 0.4, 0.26), vec3(0.44, 0.5, 0.29), smoothstep(0.38, 0.66, a.y))).mul(a.z.mul(0.6).add(0.6));
    const rock: N = mix(surface(SURFACE.stone, q, 7).mul(0.75), mix(vec3(0.15, 0.145, 0.13), vec3(0.24, 0.23, 0.21), b.x), 0.4).mul(b.y.mul(-0.55).add(1)).mul(mix(float(0.85), d.z.mul(0.7).add(0.5), near)), c: N = mix(litter, mix(rock, litter, smoothstep(0.6, 0.85, a.z).mul(0.6)), steep);
    return hazed(misty(c.mul((attribute('glow', 'vec3') as N)).mul(1.5), (attribute('uv', 'vec2') as N).y));
  })() as N;
  return m;
}

/** Shared by all trees. `spot` x y z size, `turn` angle, height; `glow` light and a number of its own. */
function grown(shade: (kind: N, deep: N, own: N, n: N, high: N) => N, cutOut: ((kind: N, deep: N) => N) | null): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), spot: N = attribute('spot', 'vec4'), turn: N = attribute('turn', 'vec2'), k: N = attribute('uv', 'vec2'), g: N = attribute('light', 'vec4');
  const cs: N = cos(turn.x), sn: N = sin(turn.x), spin = (v: N): N => vec3(v.x.mul(cs).sub(v.z.mul(sn)), v.y, v.x.mul(sn).add(v.z.mul(cs)));
  const sway: N = sin(night.time.mul(0.9).add(spot.x.mul(0.3)).add(positionLocal.y.mul(0.2))).mul(positionLocal.y.max(0).pow(1.5)).mul(0.0022);
  m.positionNode = spin(positionLocal.mul(vec3(1, turn.y, 1))).mul(spot.w).add(spot.xyz).add(vec3(sway, 0, sway.mul(0.6)));
  const n: N = varying(normalize(modelWorldMatrix.mul(vec4(spin(attribute('normal', 'vec3')), 0)).xyz)), high: N = varying(positionLocal.y), light: N = varying(g), kind: N = varying(k.x), deep: N = varying(k.y);
  m.colorNode = Fn(() => hazed(shade(kind, deep, light, normalize(n), high)))() as N;
  if (cutOut) { m.opacityNode = cutOut(kind, deep); m.alphaToCoverage = true; m.alphaTest = 0.08; }
  return m;
}
/** bark: long ridges with dark cracks. around: once around the trunk */
const barkLook = (around: N, high: N, a: N, b: N): N => { const w: N = map4(grime.concrete, vec2(around.mul(2), high.mul(0.42))).toVar(), v: N = map4(grime.wear, vec2(around.mul(5), high.mul(0.23))).toVar(), crack: N = smoothstep(0.3, 0.7, w.x.mul(0.5).add(v.y.mul(0.55))); return mix(a.mul(0.55), mix(a, b, w.y), crack).mul(v.z.mul(0.5).add(0.7)); };
/** Cedars. `whole`: trees further off, closed shapes with the needles painted on */
export function treeMaterial(whole = false): THREE.MeshBasicNodeMaterial {
  const cell = (q: N): N => q.mul(0.485).add(0.5).clamp(0.008, 0.992).add(1).div(2), bough = (): N => texture(leaves, cell(varying(attribute('glow', 'vec3')).xy)) as N;
  const far = (): N => { const p: N = vec2(positionWorld.x.mul(0.8).add(positionWorld.z), positionWorld.y).div(1.9).toVar(), g: N = p, q: N = abs(fract(p.mul(0.5)).mul(2).sub(1)).mul(1.5).sub(0.75); return (texture(leaves, cell(q)) as N).grad(g.dFdx().mul(0.36), g.dFdy().mul(0.36)); };
  return grown((kind, deep, light, n, high) => {
    const pic: N = (whole ? far() : bough()).toVar(), needles: N = mix(pic.rgb, vec3(0.72, 1, 0.62).mul(dot(pic.rgb, vec3(0.3, 0.55, 0.15))), 0.5).mul(light.w.mul(0.35).add(0.62)), bark: N = barkLook(whole ? positionWorld.x.add(positionWorld.z) : deep, positionWorld.y, vec3(0.15, 0.088, 0.055), vec3(0.2, 0.15, 0.115));
    const moon: N = dot(n, vec3(...MOON)).max(0).mul(0.85).add(0.16), up: N = exp(high.sub(7).max(0).mul(-0.22)); // lamps reach only the lower boughs
    return mix(bark, needles, kind).mul(light.xyz.mul(up).mul(2.1).add(vec3(0.33, 0.42, 0.5).mul(moon))).mul(mix(float(1), deep.mul(whole ? 0.75 : 0.85).add(whole ? 0.32 : 0.2), kind));
  }, whole ? null : (kind) => mix(float(1), bough().a, kind));
}
/** Broad-leaved street trees, lit by the lamps among them. */
export function leafMaterial(): THREE.MeshBasicNodeMaterial {
  const twig = (light: N): N => { const k: N = varying(attribute('glow', 'vec3')), kind: N = varying(light), col: N = step(0.62, kind).sub(step(0.86, kind)), row: N = step(0.86, kind); return texture(leaves, k.xy.mul(0.49).add(0.5).clamp(0.008, 0.992).add(vec2(col, row)).div(2)) as N; };
  return grown((kind, deep, light, n, high) => {
    const pic: N = twig(light.w), leaf: N = mix(pic.rgb, vec3(0.9, 1, 0.76).mul(dot(pic.rgb, vec3(0.3, 0.55, 0.15))), 0.55).mul(0.95).mul(deep.mul(0.95).add(0.17)).mul(fract(light.w.mul(37)).mul(0.35).add(0.85)), bark: N = barkLook(deep, positionWorld.y, vec3(0.115, 0.1, 0.085), vec3(0.17, 0.155, 0.135)), up: N = exp(high.sub(4.2).abs().mul(-0.16));
    // lamps stand among the crowns: bright from the side and below, the top against the sky dark
    return mix(bark, leaf, kind).mul(light.xyz.mul(up).mul(n.y.mul(-0.22).add(0.95)).mul(2.5).add(vec3(0.05, 0.045, 0.045)));
  }, (kind) => mix(float(1), twig(attribute('light', 'vec4').w).a, kind));
}
export function blossomMaterial(): THREE.MeshBasicNodeMaterial {
  return grown((kind, deep, light, n, high) => {
    const petals: N = mix(vec3(0.62, 0.3, 0.38), vec3(0.98, 0.72, 0.78), deep), bark: N = vec3(0.09, 0.055, 0.045), under: N = n.y.mul(-0.35).add(0.75), glow: N = light.xyz.mul(1.6).add(vec3(0.05, 0.035, 0.03));
    return mix(bark, petals, kind).mul(glow.mul(under).add(vec3(0.2, 0.25, 0.36).mul(dot(n, vec3(...MOON)).max(0).mul(0.8).add(0.2)))).mul(mix(float(1), smoothstep(1, 5, high).mul(0.4).add(0.7), kind));
  }, (kind) => { // every card is a handful of five-petalled flowers
    const k: N = varying(attribute('glow', 'vec3')), q: N = k.xy.mul(1.75).add(k.z), cell: N = floor(q), own: N = hash1(cell.x.add(cell.y.mul(7.1))), v: N = fract(q).sub(0.5).sub(vec2(own.sub(0.5), fract(own.mul(17)).sub(0.5)).mul(0.24)), r: N = v.length(), wide: N = fwidth(q.x).max(fwidth(q.y));
    const petal: N = cos(v.y.atan(v.x).mul(5).add(own.mul(6))).mul(0.12).add(0.37), flower: N = smoothstep(wide, wide.negate(), r.sub(petal));
    return mix(mix(flower, float(0.72), smoothstep(0.35, 0.9, wide)), float(1), kind.oneMinus());
  });
}
/** 1 on the mountain: there the sky is dark enough for the moon */
export const moonlit = uniform(0);
/** the moon and a few stars, added to the night sky. `y` how high this spot of the sky is */
export const moon = (way: N, y: N): N => {
  const to: N = vec3(-0.34, 0.2, -0.92).normalize(), c: N = dot(way, to), side: N = cross(way, to).length(), disc: N = smoothstep(0.034, 0.0325, side).mul(step(0, c)), marks: N = map4(grime.wear, vec2(way.x, way.y).mul(9)).y.mul(0.5).add(0.62);
  const cell: N = floor(way.mul(95)), id: N = hash1(cell.x.add(cell.y.mul(7.3)).add(cell.z.mul(13.7))), star: N = step(0.985, id).mul(smoothstep(0.3, 0.1, fract(way.mul(95)).sub(0.5).length())).mul(id.sub(0.985).mul(24));
  return vec3(1, 0.95, 0.84).mul(disc.mul(marks).mul(1.5).add(exp(side.mul(-9)).mul(0.055).mul(step(0, c)))).add(vec3(0.8, 0.88, 1).mul(star).mul(smoothstep(0.12, 0.4, y))).mul(moonlit);
};

import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, exp, float, floor, fract, fwidth, mix, modelWorldMatrix, normalLocal, normalize, positionLocal, positionWorld, smoothstep, step, vec2, vec3, vec4 } from 'three/tsl';
import { carLight, grime, hash1, hazed, map4, night, roadNormal, roadPlace, type N } from './night.ts';
import { HIGH, LINE } from './measures.ts';

// A white suspension bridge over the bay, its cables hung with lamps that run through all colours.

/** metres for one round of the colour wheel, and how fast the colours wander along the bridge (rounds a second) */
const ROUND = 204, WANDER = 0.035;
/** full colour wheel, 0..1 */
const wheel = (n: N): N => { const one = (o: number): N => abs(fract(n.add(o)).mul(6).sub(3)).sub(1).clamp(0.015, 1).pow(1.4); return vec3(one(0), one(1 / 3), one(2 / 3)); };
const along = (s: N): N => s.div(ROUND).sub(night.time.mul(WANDER));


/** Black water: ripples that stretch the lights of the far shore and of the bridge into long trembling streaks. */
export function water(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const p: N = positionWorld.xz, at: N = roadPlace(), t: N = night.time, away: N = positionWorld.sub(cameraPosition), far: N = away.length(), eye: N = away.div(far);
    const w1: N = map4(grime.wear, p.div(31).add(vec2(t.mul(0.009), t.mul(0.006)))).xy.sub(0.5), w2: N = map4(grime.wear, p.div(9.7).sub(vec2(t.mul(0.02), t.mul(-0.013)))).xy.sub(0.5), w3: N = map4(grime.wear, p.div(3.1).add(t.mul(0.03))).xy.sub(0.5);
    const calm: N = smoothstep(500, 40, far), bump: N = w1.mul(0.1).add(w2.mul(0.09)).add(w3.mul(0.07).mul(calm)), n: N = normalize(vec3(bump.x, 1, bump.y));
    const r: N = eye.sub(n.mul(n.dot(eye).mul(2))).toVar(), up: N = r.y.max(0.004), az: N = r.x.atan(r.z), edge: N = float(1).sub(n.dot(eye.negate()).clamp(0, 1)).pow(5).mul(0.95).add(0.03);
    // the far shore: columns of windows, some coloured signs, brighter close to the horizon
    // too narrow for the picture: show the average instead of blinking
    const thin: N = smoothstep(0.2, 0.7, fwidth(az.mul(95)).min(4)), col: N = floor(az.mul(95)), id: N = hash1(col.add(0.5)), id2: N = hash1(col.mul(1.7).add(9)), tall: N = id.pow(3).mul(0.22).add(0.02);
    const shore: N = mix(vec3(1, 0.76, 0.5), vec3(0.72, 0.86, 1), step(0.55, id2)).mul(step(0.42, id2)).mul(smoothstep(tall, tall.mul(0.3), up)).mul(smoothstep(0.5, 0.2, abs(fract(az.mul(95)).sub(0.5)))).mul(0.55);
    const calmShore: N = vec3(0.86, 0.81, 0.76).mul(smoothstep(0.16, 0.01, up)).mul(0.11);
    let c: N = mix(vec3(0.05, 0.038, 0.037), vec3(0.007, 0.008, 0.014), smoothstep(0, 0.3, up)).add(mix(shore.mul(0.6), calmShore, thin)).mul(edge).add(vec3(0.0025, 0.004, 0.0055));
    // the lit cables, smeared down toward you
    const turn: N = along(at.x.add(w2.x.mul(26)));
    const near: N = exp(abs(at.y).sub(15).max(0).mul(-0.045)).mul(smoothstep(0.1, 0.95, map4(grime.wear, vec2(p.x.div(41), p.y.div(41)).add(t.mul(0.006))).y.mul(0.5).add(0.25).add(w3.y.mul(0.5)).add(w2.x.mul(0.35)))); // broken up by the ripples, no hard patches
    c = c.add(wheel(turn).mul(near).mul(0.13));
    return hazed(c);
  })() as N;
  return m;
}

/**
 * Everything on the bridge that is lit in colour. data: kind, strength, pipe radius, shift.
 * kind 0: steel in floodlight, red at the top down to violet at the water. 1: the same colours as lamps. 2: lamps whose colours run along the bridge. 3: steel in those colours.
 */
export function rainbow(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), k: N = attribute('data', 'vec4');
  // far away a rope is thinner than a pixel and would blink: never thinner than about one, and paler instead
  const seen: N = modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz.sub(cameraPosition).length().mul(0.0005), extra: N = seen.sub(k.z).max(0).mul(step(0.001, k.z));
  m.positionNode = positionLocal.add(normalLocal.mul(extra));
  const pale: N = mix(float(1), k.z.div(k.z.add(extra).max(0.001)), step(0.001, k.z)).toVarying();
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n: N = roadNormal(), kind: N = k.x, byHeight: N = step(kind, 0.5).add(step(0.5, kind).mul(step(kind, 1.5))), steel: N = step(kind, 0.5).add(step(2.5, kind));
    const col: N = wheel(mix(along(at.x).add(k.w), float(HIGH).sub(at.z).div(HIGH + 16).clamp(0, 1).mul(-0.8), byHeight));
    // plates with joints and streaks of rain; lamps at the deck, the beams and the foot shine upward, so each stretch fades toward its top
    const w: N = map4(grime.wear, vec2(at.x.add(at.y), at.z).div(5)), q: N = fract(at.z.div(3)), joint: N = smoothstep(0.012, 0.03, q).mul(smoothstep(1, 0.985, q)).mul(0.45).add(0.55);
    const rise: N = fract(at.z.add(34).div(17)), flood: N = exp(rise.mul(-1.5)).mul(0.85).add(0.3), facing: N = abs(n.x).mul(0.45).add(abs(n.y).mul(0.25)).add(n.z.negate().max(0).mul(0.5)).add(0.4);
    const paint: N = mix(col, vec3(dotLum(col)), 0.06).mul(w.z.mul(0.5).add(0.6)).mul(joint).mul(mix(float(1), flood.mul(facing), byHeight));
    // lamps far away melt into one steady line
    const far: N = positionWorld.sub(cameraPosition).length(), lamp: N = mix(k.y, k.y.min(1.6), smoothstep(90, 420, far)).mul(night.mirrored.mul(3).add(1));
    return hazed(mix(col.mul(lamp), paint.mul(k.y).mul(night.mirrored.mul(1.5).add(1)), steel).mul(pale));
  })() as N;
  return m;
}
const dotLum = (c: N): N => c.x.mul(0.3).add(c.y.mul(0.55)).add(c.z.mul(0.15));

/** The road itself: glass tiles lit from below, colours rolling toward you, and the same light washing up the walls. Added on top of the wet asphalt. data.x: 0 road, 1 wall. */
export function tiles(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), given: N = attribute('data', 'vec4'), wall: N = given.x, lit: N = given.y.toVar(), size = vec2(6.8, 12.4 / 6), p: N = vec2(at.x, at.y).div(size), wide: N = fwidth(p).max(0.001), thin: N = vec2(0.034).div(size);
    // bands in a V that points ahead; the line between tiles is drawn as wide as a pixel at least and paler, so it never blinks
    const run: N = at.x.sub(abs(at.y).mul(1.6)), col: N = wheel(run.div(62).sub(night.time.mul(0.22)));
    const away: N = abs(fract(p).sub(0.5)).oneMinus().sub(0.5), // lines across the road pass quickly: as long as the way they move in a picture, so they glide instead of strobing, and as much paler as they are wider: the same light in all, or the whole picture pumps
      half: N = wide.max(thin).max(vec2(night.travel.div(size.x).mul(0.4), 0)), edge2: N = smoothstep(half.mul(1.5), half.mul(0.5), away).mul(thin.div(wide.max(thin)).sqrt()).mul(wide.max(thin).div(half)), line: N = edge2.x.max(edge2.y);
    // now and then a tile is brighter; far away all tiles are the same
    const id: N = floor(p), near: N = smoothstep(0.5, 0.12, wide.x.max(wide.y)).mul(smoothstep(1.1, 0.25, night.travel).mul(0.8).add(0.2)), spark: N = mix(float(0.55), hash1(id.x.mul(7.31).add(id.y.mul(3.17))), near), beat: N = night.time.mul(0.7).add(spark.mul(6.28)).sin().mul(0.18).mul(near).add(1);
    const fill: N = spark.mul(spark).mul(0.13).add(0.055).mul(beat);
    // where the bridge begins the tiles wake up one after the other, first a few, then all
    const own: N = hash1(id.x.mul(3.71).add(id.y.mul(11.3)).add(0.3)), awake: N = mix(smoothstep(own.mul(0.9), own.mul(0.9).add(0.1), lit), lit, wall);
    const up: N = at.z.div(LINE[1]).clamp(0, 1), wash: N = up.pow(3).mul(0.32).add(up.oneMinus().pow(3).mul(0.17)).add(0.03);
    const far: N = exp(positionWorld.sub(cameraPosition).length().mul(-0.0017));
    // dark under every car, as on any road
    const open: N = carLight(at, vec3(0, 0, 1)).w.mul(0.85).add(0.15);
    return mix(col, vec3(dotLum(col)), 0.04).mul(mix(fill.mul(awake).add(line.mul(0.75).mul(lit.mul(lit))).mul(open), wash.mul(awake), wall)).mul(far);
  })() as N;
  return m;
}

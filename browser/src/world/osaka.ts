import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, cos, dot, exp, float, floor, fract, fwidth, max, min, mix, normalLocal, normalWorldGeometry, normalize, positionLocal, positionWorld, sin, smoothstep, step, texture, vec2, vec3, vec4 } from 'three/tsl';
import type { Mirror } from './mirror.ts';
import { grime, hash1, hazed, inFront, map4, night, roadNormal, roadPlace, type N } from './night.ts';
import { osakaSigns } from './osakaSigns.ts';
import { CANAL_HALF, DEEP, type OsakaStuff } from './osakaShape.ts';

// How the Osaka canal street looks: five materials, shared by all visits. Its shapes are in osakaShape.ts, its layouts in sim/osakaPlan.ts.

// ---- how things look

/** Boards lit from behind. data: strength, kind (0 steady, 1 breathing slowly, 2 glass roof of the arcade), shift. */
function neon(sheet: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), u: N = attribute('uv', 'vec2'), at: N = roadPlace(), roof: N = step(1.5, k.y), slow: N = step(0.5, k.y).mul(float(1).sub(roof));
    const worn: N = map4(grime.wear, vec2(at.x.add(at.y), at.z).div(11)).y.mul(0.45).add(map4(grime.concrete, vec2(at.x.add(at.y), at.z.negate()).div(5)).y.mul(-0.22)).add(0.78);
    const c: N = (texture(sheet, u) as N).rgb.mul(worn), breath: N = mix(float(1), sin(night.time.mul(1.1).add(k.z.mul(6.28))).mul(0.16).add(0.95), slow);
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

/** Turning wheel of tubes and gondolas. The normal is the wheel's own x axis, uv the place on the wheel this corner hangs from: it moves along as that place goes round. */
function turning(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), k: N = attribute('data', 'vec4'), pin: N = attribute('uv', 'vec2'), a: N = night.time.mul(0.16), c: N = cos(a), s: N = sin(a);
  const go: N = vec2(pin.x.mul(c).sub(pin.y.mul(s)), pin.x.mul(s).add(pin.y.mul(c))).sub(pin);
  m.positionNode = positionLocal.add(normalLocal.mul(go.x)).add(vec3(0, go.y, 0));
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
    const quay: N = float(CANAL_HALF).sub(side.mul(x)).max(0.05).div(speed), over: N = quay.mul(r.y).sub(DEEP), reach: N = side.greaterThan(0).select(k.x, k.y).div(speed).min(150);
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

/** Made once; the sign sheet is drawn once with them. */
export const osakaMaterials = (mirror: Mirror): Record<OsakaStuff, THREE.Material> => ({ 'osaka-neon': inFront(neon(osakaSigns())), 'osaka-painted': painted(), 'osaka-air': air(), 'osaka-wheel': turning(), 'osaka-water': black(mirror) });

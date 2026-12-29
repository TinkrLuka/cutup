import * as THREE from 'three/webgpu';
import { Fn, If, abs, attribute, cameraPosition, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, mod, normalWorldGeometry, normalize, positionWorld, smoothstep, step, uv, vec2, vec3 } from 'three/tsl';
import { GREEN, RED, ROUNDTRIP, YELLOW as AMBER } from '../sim/area.ts';
import type { Mirror } from './mirror.ts';
import { carLight, cover, grime, hash, hash1, hazed, inFront, lampLight, map4, night, roadNormal, roadPlace, townDeep, townLane, type N } from './night.ts';
import { surface, SURFACE } from './photos.ts';
import { asphalt, type Ground } from './surface.ts';

// How the ground of a town looks. Its shapes are in areaShape.ts. Where the road ends the material reads from the same field the walls come from.

export type AreaStuff = 'area-glass' | 'area-floor' | 'area-paint' | 'area-kerb' | 'area-signal';
export const areaMaterials = (mirror: Mirror): Record<AreaStuff, THREE.Material> => ({ 'area-glass': glassLook(), 'area-floor': floorLook(mirror), 'area-paint': inFront(paintLook(mirror), 0.0006), 'area-kerb': kerbLook(), 'area-signal': inFront(signalLook(), 0.0008) });

/** Asphalt up to the kerb, pavement behind it: slabs, the yellow strip for the blind, stains. */
function floorLook(mirror: Mirror): THREE.MeshBasicNodeMaterial {
  return asphalt(mirror, { free: true, lines: () => float(0) as N, ground: ({ at, near, wide, far, base, paint, slab }: Ground) => {
    const q: N = townDeep(at.yx).negate().toVar(), pave: N = step(0, q), w: N = max(fwidth(at.x), fwidth(at.y)).max(0.0008).toVar();
    const tile = 0.6, u: N = at.yx.div(tile), id: N = floor(u), e: N = abs(fract(u).sub(0.5)).mul(tile), seam: N = max(cover(float(tile / 2).sub(e.x), 0.005, w), cover(float(tile / 2).sub(e.y), 0.005, w)).mul(smoothstep(0.06, 0.015, w));
    const shade: N = mix(float(0.5), hash(id.add(0.5)), smoothstep(0.5, 0.12, w)), slabs: N = mix(vec3(0.17, 0.162, 0.15), vec3(0.115, 0.108, 0.1), smoothstep(0.35, 0.7, far.y)).mul(shade.mul(0.3).add(0.85)).mul(wide.y.mul(0.5).add(0.72)).mul(float(1).sub(seam.mul(0.6)));
    // the strip for the blind: only along some stretches, dull and trodden
    const some: N = smoothstep(0.5, 0.56, map4(grime.wear, at.yx.div(140)).y), knob: N = mix(float(0.62), smoothstep(0.034, 0.024, vec2(mod(at.x, 0.075).sub(0.0375), mod(at.y, 0.075).sub(0.0375)).length()), smoothstep(0.02, 0.006, w)), guide: N = cover(abs(q.sub(1.75)), 0.15, max(fwidth(q), 0.001)).mul(some).mul(0.8);
    const photo: N = mix(surface(SURFACE.pavers, at.yx, 2.2), surface(SURFACE.setts, at.yx, 2.6), step(0.5, map4(grime.wear, at.yx.div(330)).z)).mul(1.15), walk: N = mix(slabs, photo.mul(wide.y.mul(0.5).add(0.7)), 0.75);
    base.assign(mix(base, mix(walk, vec3(0.3, 0.215, 0.05).mul(knob.mul(0.5).add(0.6)), guide), pave));
    // lanes of old towns and quiet quarters: the paving runs from wall to wall
    const lane: N = smoothstep(0.35, 0.65, townLane(at.yx)).mul(step(0.5, night.paving)), kind: N = night.paving;
    If(lane.greaterThan(0.01), () => {
      const big: N = vec2(at.y.div(0.92), at.x.div(0.46)), odd: N = floor(big.y).mul(0.5), g: N = vec2(big.x.add(odd), big.y), gid: N = floor(g), e2: N = abs(fract(g).sub(0.5)).mul(vec2(0.92, 0.46)), gap: N = max(cover(float(0.46).sub(e2.x), 0.007, w), cover(float(0.23).sub(e2.y), 0.007, w)).mul(smoothstep(0.06, 0.015, w));
      const granite: N = mix(vec3(0.24, 0.235, 0.225), vec3(0.31, 0.3, 0.285), hash(gid.add(0.3))).mul(near.w.mul(0.3).add(0.8)).mul(wide.y.mul(0.4).add(0.75)).mul(gap.mul(-0.65).add(1)), rough: N = surface(SURFACE.stone, at.yx, 3.4).mul(0.8);
      const line: N = cover(abs(q.add(0.35)), 0.06, max(fwidth(q), 0.001)), tar: N = mix(base, surface(SURFACE.asphalt, at.yx, 3).mul(1.25).mul(wide.y.mul(0.5).add(0.7)), pave);
      const own: N = mix(mix(granite, mix(granite, rough, smoothstep(-1.55, -1.45, q)), step(1.5, kind)), mix(tar, vec3(0.42), line.mul(0.75)), step(2.5, kind));
      base.assign(mix(base, own, lane)); slab.assign(mix(slab, step(kind, 2.5).mul(0.8), lane)); paint.assign(paint.mul(lane.oneMinus())); slab.assign(slab.max(pave.mul(lane.oneMinus()).mul(0.9)));
    }).Else(() => { slab.assign(pave.mul(0.9)); });
    paint.assign(paint.mul(pave.oneMinus()));
  } });
}
/** White and yellow paint, worn by tires. data.x: 2 white, 3 yellow */
function paintLook(mirror: Mirror): THREE.MeshBasicNodeMaterial {
  return asphalt(mirror, { free: true, lines: () => float(0) as N, ground: ({ near, wide, far, base, paint }: Ground) => {
    const yellow: N = step(2.5, attribute('data', 'vec4').x), gone: N = smoothstep(0.42, 1, wide.w.mul(0.55).add(far.z.mul(0.3)).add(near.z.oneMinus().mul(0.4))).mul(0.8);
    const white: N = mix(vec3(0.36, 0.35, 0.32), vec3(0.62, 0.61, 0.57), wide.z.mul(0.6).add(near.w.mul(0.4)));
    base.assign(mix(mix(white, vec3(0.56, 0.35, 0.04), yellow), base, gone)); paint.assign(gone.oneMinus().mul(0.75));
  } });
}
/** Kerb stones: pale blocks a metre long, dark at the foot. */
function kerbLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n: N = roadNormal(), p: N = uv(), a: N = map4(grime.concrete, at.yx.div(3)).toVar(), w: N = fwidth(p.x).max(0.001);
    const joint: N = cover(p.x.min(0.5), 0.008, w).mul(0.5), c: N = mix(vec3(0.2, 0.195, 0.185), vec3(0.34, 0.33, 0.31), a.x).mul(a.y.mul(-0.45).add(1)).mul(smoothstep(-0.05, 0.12, at.z).mul(0.5).add(0.5)).mul(joint.oneMinus());
    const cars: N = carLight(at, n).toVar();
    return hazed(c.mul(lampLight(at, n).add(cars.xyz).add(vec3(0.011, 0.011, 0.015))));
  })() as N;
  return m;
}
/** The lamps of a traffic light. data: which lamp (0 red, 1 yellow, 2 green), how late the set runs, which direction it is for */
function signalLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), t: N = mod(night.signal.add(k.y).sub(k.z.mul(ROUNDTRIP / 2)).add(ROUNDTRIP * 4), ROUNDTRIP), go: N = step(t, GREEN), slow: N = step(t, GREEN + AMBER).sub(go), stop: N = float(1).sub(go).sub(slow), is = (n: number): N => step(abs(k.x.sub(n)), 0.5);
    const on: N = is(0).mul(stop).add(is(1).mul(slow)).add(is(2).mul(go)), c: N = vec3(1, 0.05, 0.03).mul(is(0)).add(vec3(1, 0.5, 0.03).mul(is(1))).add(vec3(0.03, 0.95, 0.62).mul(is(2)));
    const q: N = uv().sub(0.5).mul(2), r: N = q.length(), w: N = fwidth(r).max(0.01), disc: N = smoothstep(w, w.negate(), r.sub(0.88)), grid: N = mix(smoothstep(0.5, 0.25, vec2(fract(q.x.mul(7)).sub(0.5), fract(q.y.mul(7)).sub(0.5)).length()).mul(1.5), float(1), smoothstep(0.03, 0.1, w));
    return hazed(mix(vec3(0.012), c.mul(on.mul(7).mul(grid).add(0.02)), disc));
  })() as N;
  void RED; return m;
}

/** A curtain wall: glass from floor to floor with thin steel between, the floors behind it lit. uv: metres. data: seed, floors lit from the ground up, floor height, share of the others that are lit */
function glassLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), p: N = uv().toVar(), fh: N = k.z, eye: N = normalize(positionWorld.sub(cameraPosition)), nor: N = normalWorldGeometry, right: N = normalize(cross(vec3(0, 1, 0), nor)), into: N = max(dot(eye, nor).negate(), 0.04), dir: N = vec2(dot(eye, right), eye.y).div(into);
    const row: N = floor(p.y.div(fh)), y: N = p.y.sub(row.mul(fh)), wx: N = fwidth(p.x).max(0.002), wy: N = fwidth(p.y).max(0.002), low: N = step(row, k.y.sub(0.5)), one: N = hash1(row.mul(3.1).add(k.x.mul(91))), bay: N = floor(p.x.div(6)), two: N = hash(vec2(bay, row).add(k.x.mul(37)));
    const on: N = max(low, step(one.mul(0.55).add(two.mul(0.45)), k.w)), deep: N = float(7), ty: N = dir.y.greaterThan(0).select(fh.sub(0.45).sub(y), y).div(max(abs(dir.y), 1e-3)), t: N = min(ty, deep), hit: N = p.add(dir.mul(t)), top: N = step(ty, deep).mul(step(0, dir.y)), under: N = step(ty, deep).mul(step(dir.y, 0));
    // the room: a pale ceiling with rows of lamps, a busy back wall, a dark floor
    const calm: N = smoothstep(0.25, 1.1, wx), cell: N = floor(vec2(hit.x.div(0.8), hit.y.sub(row.mul(fh)).div(0.55))), stuff: N = hash(cell.add(row.mul(17)).add(k.x.mul(53))), wall: N = mix(vec3(0.3, 0.24, 0.17), vec3(0.62, 0.5, 0.36), stuff).mul(mix(float(1), float(0.45), step(0.72, fract(stuff.mul(37))))), lamps: N = smoothstep(0.32, 0.2, abs(mod(hit.x, 2.4).sub(1.2))).mul(smoothstep(0.5, 0.35, abs(mod(t, 1.8).sub(0.9)))).mul(calm.oneMinus()).mul(5).add(0.55);
    const tone: N = mix(vec3(1, 0.8, 0.56), vec3(0.9, 0.96, 1), step(0.6, two).mul(low.oneMinus())), room: N = mix(mix(mix(wall, vec3(0.46, 0.38, 0.28), calm), vec3(0.62).mul(lamps), top), vec3(0.16, 0.12, 0.09), under).mul(tone).mul(mix(float(0.42), float(0.95), low)).mul(two.mul(0.5).add(0.7));
    const dark: N = mix(vec3(0.012, 0.015, 0.022), vec3(0.05, 0.05, 0.06), smoothstep(0.5, -0.3, eye.y.negate())), sheen: N = float(1).sub(into).pow(3).mul(0.5).add(0.06), pane: N = mix(dark, room, on).add(vec3(0.16, 0.13, 0.17).mul(sheen));
    const post: N = cover(abs(mod(p.x, 1.5).sub(0.75)).sub(0.75).abs(), 0.035, wx), slab: N = max(cover(abs(y.sub(fh.sub(0.2))), 0.24, wy), cover(abs(y.sub(1.0)), 0.02, wy)), steel: N = vec3(0.17, 0.175, 0.185).mul(lampLight(roadPlace(), roadNormal()).add(vec3(0.05, 0.05, 0.065)).add(exp(positionWorld.y.max(0).mul(-0.05)).mul(0.2)));
    return hazed(mix(pane, steel, max(post, slab)));
  })() as N;
  return m;
}

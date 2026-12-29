import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, float, floor, fract, fwidth, max, mix, mod, smoothstep, step, uv, vec2, vec3 } from 'three/tsl';
import { GREEN, RED, ROUNDTRIP, YELLOW as AMBER } from '../sim/area.ts';
import type { Mirror } from './mirror.ts';
import { carLight, cover, grime, hash, hazed, inFront, lampLight, map4, night, roadNormal, roadPlace, townDeep, type N } from './night.ts';
import { asphalt, type Ground } from './surface.ts';

// How the ground of a town looks. Its shapes are in areaShape.ts. Where the road ends the material reads from the same field the walls come from.

export type AreaStuff = 'area-floor' | 'area-paint' | 'area-kerb' | 'area-signal';
export const areaMaterials = (mirror: Mirror): Record<AreaStuff, THREE.Material> => ({ 'area-floor': floorLook(mirror), 'area-paint': inFront(paintLook(mirror), 0.0006), 'area-kerb': kerbLook(), 'area-signal': inFront(signalLook(), 0.0008) });

/** Asphalt up to the kerb, pavement behind it: slabs, the yellow strip for the blind, stains. */
function floorLook(mirror: Mirror): THREE.MeshBasicNodeMaterial {
  return asphalt(mirror, { free: true, lines: () => float(0) as N, ground: ({ at, wide, far, base, paint, slab }: Ground) => {
    const q: N = townDeep(at.yx).negate().toVar(), pave: N = step(0, q), w: N = max(fwidth(at.x), fwidth(at.y)).max(0.0008).toVar();
    const tile = 0.6, u: N = at.yx.div(tile), id: N = floor(u), e: N = abs(fract(u).sub(0.5)).mul(tile), seam: N = max(cover(float(tile / 2).sub(e.x), 0.005, w), cover(float(tile / 2).sub(e.y), 0.005, w)).mul(smoothstep(0.06, 0.015, w));
    const shade: N = mix(float(0.5), hash(id.add(0.5)), smoothstep(0.5, 0.12, w)), slabs: N = mix(vec3(0.17, 0.162, 0.15), vec3(0.115, 0.108, 0.1), smoothstep(0.35, 0.7, far.y)).mul(shade.mul(0.3).add(0.85)).mul(wide.y.mul(0.5).add(0.72)).mul(float(1).sub(seam.mul(0.6)));
    const knob: N = mix(float(0.62), smoothstep(0.034, 0.024, vec2(mod(at.x, 0.075).sub(0.0375), mod(at.y, 0.075).sub(0.0375)).length()), smoothstep(0.02, 0.006, w)), guide: N = cover(abs(q.sub(1.75)), 0.15, max(fwidth(q), 0.001));
    base.assign(mix(base, mix(slabs, vec3(0.42, 0.28, 0.035).mul(knob.mul(0.5).add(0.6)), guide), pave)); paint.assign(paint.mul(pave.oneMinus())); slab.assign(pave.mul(0.9));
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

import * as THREE from 'three/webgpu';
import { Fn, If, abs, attribute, cameraPosition, clamp, dot, float, floor, fract, fwidth, max, min, mix, mod, normalize, normalWorldGeometry, positionWorld, sin, smoothstep, step, uniform, vec2, vec3, exp, renderGroup } from 'three/tsl';
import { LANES, LANE_WIDTH } from '../sim/road.ts';
import { carLight, carShadow, cover, dotLight, grime, hash, hash1, hazed, inStreet, inTunnel, lampLight, map4, night, roadNormal, roadPlace, snowed, townDeep, type N } from './night.ts';
import type { Mirror } from './mirror.ts';

/** 0 = dry, 1 = just rained */
export const wet = uniform(0.82).setGroup(renderGroup) as N;

/** What a street may change before the water and the light go on: colour, paint (0..1), stones (0 asphalt, 1 smooth slabs), the lines of the highway (0 to leave them out). */
export interface Ground { at: N; near: N; wide: N; far: N; base: N; paint: N; slab: N; dry: N; /** grass and gravel: they do not mirror */ matte: N }
/** Worn, patched, damp asphalt with painted lines. `street` paints crossings, arrows and pavements into it. */
export function asphalt(mirror: Mirror, street?: { /** a town: no lanes, joints or repairs in rows */ free?: boolean; lines: (at: N) => N; ground: (g: Ground) => void }): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), s: N = at.x, d: N = at.y;
    const wd: N = max(fwidth(d), 0.0008), ws: N = max(fwidth(s), 0.0008);
    const p: N = vec2(d, s);
    const near: N = map4(grime.asphalt, p.div(1.2)).toVar();
    const wide: N = map4(grime.wear, p.div(9)).toVar();
    const far: N = map4(grime.wear, vec2(p.y.mul(0.8).add(p.x.mul(0.3)), p.x.mul(-0.8)).div(vec2(61, 37))).toVar();
    const slow: N = map4(grime.wear, vec2(d.div(7), s.div(150)).add(0.37)).toVar(); // long stains that follow the traffic
    const edge: N = float(LANES * LANE_WIDTH / 2);

    // wheel tracks: two per lane, polished and a little sunken
    const inLane: N = mod(d.add(LANE_WIDTH * (20 + LANES / 2)), LANE_WIDTH).sub(LANE_WIDTH / 2);
    const track: N = smoothstep(0.5, 0.08, abs(abs(inLane).sub(0.8))).mul(street?.free ? 0 : step(abs(d), edge));

    // repairs: cut-out rectangles filled with newer or older asphalt, sealed along the edge
    const lane: N = floor(d.add(LANE_WIDTH * LANES / 2).div(LANE_WIDTH)), bay: N = floor(s.div(23)), id: N = hash(vec2(lane.add(3.1), bay));
    const begin: N = id.mul(9).add(2), long: N = fract(id.mul(57)).mul(9).add(2.4), inBay: N = mod(s, 23);
    const half: N = fract(id.mul(23)).greaterThan(0.45).select(float(LANE_WIDTH / 2 - 0.16), float(0.75)), mid: N = fract(id.mul(23)).greaterThan(0.45).select(float(0), fract(id.mul(91)).sub(0.5).mul(1.7));
    const wob: N = wide.w.sub(0.5).mul(0.05);
    const out: N = max(abs(inLane.sub(mid)).sub(half), max(begin.sub(inBay), inBay.sub(begin.add(long)))).add(wob);
    const has: N = street?.free ? float(0) : step(0.66, id);
    const patch: N = smoothstep(0.02, -0.02, out).mul(has), seam: N = smoothstep(0.045, 0.02, abs(out)).mul(has).mul(smoothstep(0.06, 0.02, wd));
    const newer: N = step(0.5, fract(id.mul(131)));

    const crack: N = wide.x.mul(smoothstep(0.62, 0.85, far.y)).mul(float(1).sub(patch)).mul(0.8);
    // steel finger joints between bridge spans, and thin cold joints between lanes
    const span: N = abs(mod(s.add(11), 41).sub(20.5)), teeth: N = abs(mod(d, 0.12).sub(0.06)).sub(0.03).mul(1.6);
    const deck: N = street?.free ? float(0) : street ? inStreet(s).oneMinus() : float(1); // no joints on the ground
    const steel: N = cover(span, 0.17, ws).mul(deck), gap: N = cover(abs(span.sub(teeth.mul(smoothstep(0.05, 0.02, wd)))), 0.018, ws).mul(deck);

    // stone and tar
    const stone: N = near.w, h: N = near.z;
    let tar: N = mix(vec3(0.055, 0.055, 0.057), vec3(0.19, 0.186, 0.178), stone.mul(smoothstep(0.25, 0.75, h)));
    tar = tar.mul(far.y.mul(0.5).add(slow.y.mul(0.45)).add(0.5)).mul(wide.z.mul(0.3).add(0.85));
    tar = tar.mul(mix(float(1), newer.greaterThan(0.5).select(float(0.62), float(1.28)), patch)).mul(float(1).sub(track.mul(0.17)));
    // dirt and grit that collects along the walls
    const gutter: N = street?.free ? smoothstep(0.75, 0.05, townDeep(at.yx)) : smoothstep(edge.add(0.1), edge.add(0.95), abs(d));
    tar = mix(tar, vec3(0.062, 0.055, 0.046).mul(wide.w.mul(0.7).add(0.6)), gutter.mul(0.75).mul(far.z.mul(0.6).add(0.4)));
    tar = tar.mul(float(1).sub(max(crack, seam.mul(0.9)).mul(0.86)));
    // oil down the middle of each lane
    tar = tar.mul(float(1).sub(smoothstep(0.55, 0, abs(inLane)).mul(street?.free ? 0 : step(abs(d), edge)).mul(slow.z).mul(0.3)));

    // paint: edge lines, lane dashes 6 m long every 15 m, a little crooked, worn away on top of the stones
    const bent: N = d.add(wide.y.sub(0.5).mul(0.035));
    const toLane: N = abs(mod(bent.add(LANE_WIDTH * (20 + (LANES % 2) / 2) + LANE_WIDTH / 2), LANE_WIDTH).sub(LANE_WIDTH / 2));
    const dash: N = cover(abs(mod(s, 15).sub(7.5)), 3, ws);
    const lines: N = street?.free ? float(0) : max(cover(toLane, 0.07, wd).mul(dash).mul(step(abs(d), edge.sub(0.6))), cover(abs(abs(bent).sub(edge)), 0.085, wd));
    const gone: N = smoothstep(0.3, 0.95, wide.w.mul(0.55).add(far.z.mul(0.3)).add(float(1).sub(h).mul(0.42)).add(patch.mul(0.5)).add(track.mul(0.1)));
    const worn: N = float(1).sub(gone.mul(0.92)), paint: N = (street ? lines.mul(street.lines(at)) : lines).mul(worn).mul(float(1).sub(steel)).toVar();
    const white: N = mix(vec3(0.34, 0.33, 0.3), vec3(0.62, 0.61, 0.57), wide.z.mul(0.6).add(stone.mul(0.4)));
    let base: N = mix(tar, white, paint);
    base = mix(base, vec3(0.1, 0.095, 0.09).mul(wide.w.mul(0.6).add(0.5)), steel).mul(float(1).sub(gap.mul(0.95)));
    const slab: N = float(0).toVar(), dry: N = float(0).toVar(), matte: N = float(0).toVar(), frost: N = float(0).toVar();
    if (street) { base = base.toVar(); street.ground({ at, near, wide, far, base, paint, slab, dry, matte }); }

    if (!street?.free) If(night.snow.greaterThan(0.5).and(inTunnel(s).lessThan(0.99)), () => { // winter: ploughed, slush between the wheel tracks and thick along the sides
      const lump: N = wide.y.mul(0.5).add(near.z.mul(0.2)).add(wide.w.mul(0.3)), side: N = smoothstep(edge.sub(1.6), edge.add(0.5), abs(d)), lies: N = smoothstep(0.52, 0.74, lump.add(side.mul(0.42)).sub(track.mul(0.12)).sub(0.04)).mul(inTunnel(s).oneMinus()).mul(0.85);
      frost.assign(lies); matte.assign(max(matte, lies)); dry.assign(max(dry, lies));
    });
    base = mix(base, mix(vec3(0.42, 0.44, 0.48), vec3(0.17, 0.17, 0.175), smoothstep(edge, edge.sub(2), abs(d)).mul(0.7)).mul(near.z.mul(0.3).add(0.8)), frost);
    const soak: N = mix(mix(wet, min(wet, 0.82), inTunnel(s)), float(0.35), dry); // rain does not reach into tunnels
    // water: everywhere a little, standing where the road sinks. Stones stick out of thin water.
    const low: N = far.z.mul(0.6).add(wide.y.mul(0.26)).add(track.mul(0.1)).add(gutter.mul(slab.oneMinus()).mul(0.2)).sub(slab.mul(0.05)).add(slow.z.mul(0.12)).add(patch.mul(newer).mul(-0.1));
    const pool: N = smoothstep(0.66, 0.88, low.add(soak.mul(0.2)).sub(0.12).add(float(0.5).sub(h).mul(slab.oneMinus()).mul(0.05))).mul(float(1).sub(steel)).mul(matte.oneMinus()).toVar();
    const damp: N = clamp(track.mul(0.18).add(smoothstep(0.2, 0.75, low.add(soak.sub(0.7))).mul(0.5).add(0.45)), 0, 1).mul(soak.mul(1.3).min(1)).toVar();
    base = base.mul(mix(float(1), float(0.56), max(damp, pool)));
    base = mix(base, base.mul(vec3(0.92, 0.97, 1.04)), damp);

    const far1: N = positionWorld.sub(cameraPosition), dist: N = far1.length(), view: N = far1.div(dist);
    const flatN: N = normalWorldGeometry, grain: N = near.xy.sub(0.5).mul(slab.mul(-1.5).add(2));
    const n: N = normalize(vec3(grain.y.mul(0.8), grain.x.mul(0.8), 1).mul(vec3(float(1).sub(pool), float(1).sub(pool), 1)));

    const cars: N = carLight(at, n).toVar();
    const light: N = lampLight(at, n, carShadow(at)).add(cars.xyz).add(dotLight(at, n)).add(vec3(0.011, 0.011, 0.015));
    const lit: N = base.mul(light).mul(cars.w).toVar();
    // reflecting beads in the paint send your own headlamps back
    lit.addAssign(white.mul(paint).mul(cars.y).mul(0.8));

    // the mirror picture: sharp in standing water, smeared on damp stone
    const face: N = clamp(dot(flatN, view.negate()), 0, 1);
    const fres: N = float(1).sub(face).pow(5).mul(0.98).add(0.02);
    const rough: N = mix(mix(float(0.22), float(0.115), damp), float(0.011), pool.pow(1.5));
    // rings of falling drops: one per small square, each at its own moment
    const rings: N = vec2(0, 0).toVar();
    If(night.rain.mul(float(1).sub(inTunnel(s))).mul(step(dry, 0.01)).mul(smoothstep(24, 14, dist)).greaterThan(0.02), () => {
      for (const [size, late] of [[0.34, 0], [0.21, 0.5]]) {
        const q: N = p.div(size).add(late * 7.3), cell: N = floor(q), own: N = hash(cell), beat: N = night.time.mul(1.9).add(own.mul(9)).add(late), age: N = fract(beat);
        const spot: N = vec2(hash(cell.add(floor(beat).mul(0.37))), hash(cell.sub(floor(beat).mul(0.73)))).mul(0.4).add(0.3), away: N = fract(q).sub(spot), r: N = away.length();
        const wave: N = sin(r.sub(age.mul(0.5)).mul(44)).mul(smoothstep(0.11, 0, abs(r.sub(age.mul(0.34))))).mul(float(1).sub(age));
        rings.addAssign(away.div(r.add(0.01)).mul(wave).mul(step(own, night.rain)));
      }
      rings.mulAssign(smoothstep(24, 6, dist).mul(pool.mul(0.028).add(damp.mul(0.006))));
    });
    const ripple: N = grain.mul(mix(float(0.012), float(0), pool)).mul(smoothstep(40, 2, dist)).add(vec2(wide.w.sub(0.5).mul(0.004), 0)).add(rings);
    const seen: N = mirror.seen(rough, ripple);
    const open: N = mix(cars.w, float(1), 0.35);
    const shine: N = mix(damp.mul(1.25).mul(mix(h, float(0.6), slab).mul(0.6).add(0.45)), float(1), pool).mul(mix(float(1), float(0.55), paint.mul(float(1).sub(pool)))).mul(matte.mul(-0.94).add(1));
    lit.addAssign(seen.mul(fres).mul(shine).mul(open));
    return hazed(lit);
  })() as N;
  return m;
}

/** Cast concrete with formwork joints, rain streaks, tire rubs, and light from the lamps. */
export function concrete(mirror?: Mirror): THREE.MeshBasicNodeMaterial {
  void mirror;
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n: N = roadNormal(), up: N = at.z;
    const top: N = smoothstep(0.6, 0.9, n.z);
    const flat: N = smoothstep(0.6, 0.9, abs(n.z)), run0: N = mix(at.x, at.y, step(abs(n.y), abs(n.x).sub(0.01))).toVar(); // along the wall, whichever way it faces
    const uv: N = mix(vec2(run0, up), vec2(at.x, at.y), flat);
    const a: N = map4(grime.concrete, uv.mul(vec2(1, -1)).div(4)).toVar(), b: N = map4(grime.concrete, uv.mul(vec2(1, -1)).div(vec2(23, 9)).add(0.4)).toVar(), w: N = map4(grime.wear, uv.div(5)).toVar();
    const panel: N = floor(run0.div(10)), joint: N = cover(abs(mod(run0, 10).sub(5)), 0.012, max(fwidth(run0), 0.0008));
    let c: N = mix(vec3(0.2, 0.193, 0.18), vec3(0.36, 0.35, 0.325), a.x.mul(0.6).add(b.x.mul(0.5))).mul(hash1(panel.add(0.3)).mul(0.22).add(0.88));
    // black streaks from the top, moss-dark foot, white salt
    const run: N = smoothstep(0.25, 0.9, a.y.mul(0.55).add(b.y.mul(0.65))).mul(float(1).sub(flat.mul(0.75))).mul(float(1).sub(top));
    c = c.mul(float(1).sub(run.mul(0.62)));
    c = mix(c, vec3(0.055, 0.052, 0.045), smoothstep(0.32, 0, up.add(w.y.sub(0.5).mul(0.3))).mul(0.8).mul(float(1).sub(top)));
    c = mix(c, c.mul(0.45), top.mul(w.z));
    // rubber and paint where cars scraped along
    const rub: N = a.w.mul(smoothstep(0.12, 0.3, up)).mul(smoothstep(0.86, 0.6, up)).mul(smoothstep(0.35, 0.65, b.x.add(w.x))).mul(float(1).sub(top));
    c = mix(c, hash1(panel.mul(3).add(floor(up.mul(9)))).greaterThan(0.8).select(vec3(0.4), vec3(0.028)), rub.mul(0.8));
    c = c.mul(float(1).sub(a.z.mul(0.4))).mul(float(1).sub(joint.mul(0.8)));
    c = c.mul(0.8); // damp
    c = snowed(c, n, at);
    const cars: N = carLight(at, n).toVar();
    const bounce: N = vec3(0.022, 0.022, 0.026).mul(smoothstep(3, 0, up).mul(0.8).add(0.35));
    const light: N = lampLight(at, n).add(cars.xyz).add(bounce).add(dotLight(at, n));
    return hazed(c.mul(light));
  })() as N;
  return m;
}

/** Painted or galvanised metal: rails, posts, poles, brackets. data: r g b, and gloss. */
export function metal(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n: N = roadNormal(), k: N = attribute('data', 'vec4');
    const w: N = map4(grime.wear, vec2(at.x.add(at.y), at.z).div(3)).toVar();
    const rust: N = smoothstep(0.72, 0.9, w.w.mul(0.5).add(w.y.mul(0.55)));
    const c: N = snowed(mix(k.xyz.mul(w.z.mul(k.w.lessThan(0).select(float(0.2), float(0.5))).add(0.65)), vec3(0.09, 0.045, 0.022), rust.mul(k.w.lessThan(0).select(float(0.18), float(0.7)))), n, at);
    const light: N = lampLight(at, n).add(carLight(at, n).xyz).add(vec3(0.03, 0.028, 0.03)).toVar();
    // things under flood light, far from the street lamps: data w below 0 says how bright
    const turnTo: N = normalWorldGeometry, flood: N = k.w.negate().max(0).mul(turnTo.y.mul(0.35).add(turnTo.x.mul(0.3)).add(turnTo.z.mul(0.18)).add(0.55)).mul(exp(at.z.max(0).mul(-0.016))).mul(0.5);
    light.addAssign(vec3(1, 0.93, 0.8).mul(flood));
    // long soft highlight along rails under each lamp
    const v: N = normalize(positionWorld.sub(cameraPosition)), edge: N = float(1).sub(abs(dot(v, normalWorldGeometry))).pow(4);
    return hazed(c.mul(light).add(light.mul(edge).mul(k.w.max(0)).mul(0.25)));
  })() as N;
  return m;
}

/** Things that shine by themselves. data: r g b, strength. */
export function glow(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => { const k: N = attribute('data', 'vec4'); return hazed(k.xyz.mul(k.w).mul(night.mirrored.mul(9).add(1))); })() as N;
  return m;
}
void min; void sin;

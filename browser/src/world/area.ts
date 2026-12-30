import * as THREE from 'three/webgpu';
import { Fn, If, abs, attribute, cameraPosition, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, mod, normalWorldGeometry, normalize, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3 } from 'three/tsl';
import { GREEN, RED, ROUNDTRIP, YELLOW as AMBER } from '../sim/area.ts';
import type { Mirror } from './mirror.ts';
import { carLight, cover, grime, hash, hash1, hazed, inFront, lampLight, map4, night, roadNormal, roadPlace, snowed, townDeep, townLane, type N } from './night.ts';
import { roadSignLook } from './roadSigns.ts';
import { moonAt, moonlit } from './pass.ts';
import { indoors, surface, SURFACE, turf as sward } from './photos.ts';
import { susukinoLook } from './susukino.ts';
import { asphalt, type Ground } from './surface.ts';

// How the ground of a town looks. Its shapes are in areaShape.ts. Where the road ends the material reads from the same field the walls come from.

export type AreaStuff = 'area-water' | 'area-glass' | 'area-floor' | 'area-paint' | 'area-kerb' | 'area-signal' | 'area-snow' | 'area-sea' | 'area-ads' | 'road-sign';
export const areaMaterials = (mirror: Mirror): Record<AreaStuff, THREE.Material> => ({ 'area-water': waterLook(mirror), 'area-glass': glassLook(), 'area-floor': floorLook(mirror), 'area-paint': inFront(paintLook(mirror), 0.0006), 'area-kerb': kerbLook(), 'area-signal': inFront(signalLook(), 0.0008), 'area-snow': snowLook(), 'area-sea': seaLook(), 'area-ads': susukinoLook(), 'road-sign': inFront(roadSignLook(), 0.0004) });

/** Asphalt up to the kerb, pavement behind it: slabs, the yellow strip for the blind, stains. */
function floorLook(mirror: Mirror): THREE.MeshBasicNodeMaterial {
  return asphalt(mirror, { free: true, lines: () => float(0) as N, ground: ({ at, near, wide, far, base, paint, slab, dry, matte }: Ground) => {
    const q: N = townDeep(at.yx).negate().toVar(), pave: N = step(0, q), w: N = max(fwidth(at.x), fwidth(at.y)).max(0.0008).toVar();
    const tile = 0.6, u: N = at.yx.div(tile), id: N = floor(u), e: N = abs(fract(u).sub(0.5)).mul(tile), seam: N = max(cover(float(tile / 2).sub(e.x), 0.005, w), cover(float(tile / 2).sub(e.y), 0.005, w)).mul(smoothstep(0.06, 0.015, w));
    const shade: N = mix(float(0.5), hash(id.add(0.5)), smoothstep(0.5, 0.12, w)), slabs: N = mix(vec3(0.17, 0.162, 0.15), vec3(0.115, 0.108, 0.1), smoothstep(0.35, 0.7, far.y)).mul(shade.mul(0.3).add(0.85)).mul(wide.y.mul(0.5).add(0.72)).mul(float(1).sub(seam.mul(0.6)));
    // the strip for the blind: only along some stretches, dull and trodden
    const some: N = smoothstep(0.5, 0.56, map4(grime.wear, at.yx.div(140)).y), knob: N = mix(float(0.62), smoothstep(0.034, 0.024, vec2(mod(at.x, 0.075).sub(0.0375), mod(at.y, 0.075).sub(0.0375)).length()), smoothstep(0.02, 0.006, w)), guide: N = cover(abs(q.sub(1.75)), 0.15, max(fwidth(q), 0.001)).mul(some).mul(0.8);
    const photo: N = mix(surface(SURFACE.pavers, at.yx, 2.2), surface(SURFACE.setts, at.yx, 2.6), step(0.5, map4(grime.wear, at.yx.div(330)).z)).mul(1.15), walk: N = mix(slabs, photo.mul(wide.y.mul(0.5).add(0.7)), 0.75);
    base.assign(mix(base, mix(walk, vec3(0.3, 0.215, 0.05).mul(knob.mul(0.5).add(0.6)), guide), pave));
    // lanes of old towns and quiet quarters: the paving runs from wall to wall
    const kind: N = night.paving, spot: N = townLane(at.yx).toVar(), temple: N = step(4.5, kind), lane: N = mix(smoothstep(0.35, 0.65, spot), smoothstep(0.2, 0.4, spot), temple).mul(step(0.5, kind)).toVar();
    If(lane.greaterThan(0.01), () => {
      const big: N = vec2(at.y.div(0.92), at.x.div(0.46)), odd: N = floor(big.y).mul(0.5), g: N = vec2(big.x.add(odd), big.y), gid: N = floor(g), e2: N = abs(fract(g).sub(0.5)).mul(vec2(0.92, 0.46)), gap: N = max(cover(float(0.46).sub(e2.x), 0.007, w), cover(float(0.23).sub(e2.y), 0.007, w)).mul(smoothstep(0.06, 0.015, w));
      const granite: N = mix(vec3(0.24, 0.235, 0.225), vec3(0.31, 0.3, 0.285), hash(gid.add(0.3))).mul(near.w.mul(0.3).add(0.8)).mul(wide.y.mul(0.4).add(0.75)).mul(gap.mul(-0.65).add(1)), moss: N = surface(SURFACE.grass, at.yx, 2.7).mul(vec3(0.5, 0.56, 0.32)), rough: N = mix(surface(SURFACE.stone, at.yx, 3.4).mul(0.8), moss, smoothstep(0.45, 0.68, wide.y.mul(0.62).add(near.w.mul(0.32)).add(q.mul(0.03))).mul(0.85));
      const line: N = cover(abs(q.add(0.35)), 0.06, max(fwidth(q), 0.001)), tar: N = mix(base, surface(SURFACE.asphalt, at.yx, 3).mul(1.25).mul(wide.y.mul(0.5).add(0.7)), pave);
      const own: N = mix(mix(granite, mix(granite, rough, smoothstep(-1.55, -1.45, q)), step(1.5, kind).mul(temple.oneMinus())), mix(tar, vec3(0.42), line.mul(0.75)), step(2.5, kind).mul(temple.oneMinus())).toVar();
      const lawn: N = mix(step(3.5, kind), smoothstep(0.65, 0.85, spot), temple).toVar(), turf: N = mix(sward(at.yx, 3.1), sward(at.yx.mul(0.73).add(7.3), 3.1), smoothstep(0.35, 0.65, wide.y)).mul(0.72).mul(wide.z.mul(0.7).add(0.5)); own.assign(mix(own, turf, lawn)); dry.assign(max(dry, lawn.mul(lane))); matte.assign(lawn.mul(lane));
      base.assign(mix(base, own, lane)); slab.assign(mix(slab, step(kind, 2.5).add(temple.mul(lawn.oneMinus())).mul(0.8), lane)); paint.assign(paint.mul(lane.oneMinus())); slab.assign(slab.max(pave.mul(lane.oneMinus()).mul(0.9)));
    }).Else(() => { slab.assign(pave.mul(0.9)); });
    If(abs(kind.sub(2)).lessThan(0.5).and(q.greaterThan(0.2)), () => { // meadows and the floor of the woods around a post town
      const wood: N = smoothstep(0.3, 0.7, lane.oneMinus()).mul(smoothstep(0.35, 0.6, q)), turf: N = sward(at.yx, 3.1, smoothstep(0.35, 0.7, far.z).mul(0.45).add(0.2)).mul(0.6).mul(wide.z.mul(0.6).add(0.55));
      base.assign(mix(base, turf, wood)); slab.assign(slab.mul(wood.oneMinus())); dry.assign(max(dry, wood)); matte.assign(wood);
    });
    // flat broken stones, fitted together, in the lanes of the warriors
    If(night.quarter.z.greaterThan(1).and(at.yx.add(vec2(0, 6000)).sub(night.quarter.xy).length().lessThan(night.quarter.z)).and(lane.greaterThan(0.01)).and(q.lessThan(-0.2)), () => {
      const g: N = at.yx.add(vec2(near.x, near.y).sub(0.5).mul(0.02)).div(vec2(0.44, 0.37)).toVar(), c0: N = floor(g), f0: N = fract(g), one: N = float(9).toVar(), two: N = float(9).toVar(), own: N = float(0).toVar();
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c: N = c0.add(vec2(i, j)), h: N = hash(c), p: N = vec2(i, j).add(vec2(h, fract(h.mul(57.31))).mul(0.8).add(0.1)).sub(f0), d: N = p.length(); two.assign(d.lessThan(one).select(one, min(two, d))); own.assign(d.lessThan(one).select(h, own)); one.assign(min(one, d)); }
      const joint: N = smoothstep(0.085, 0.03, two.sub(one)).mul(smoothstep(0.12, 0.03, w)), flag: N = mix(mix(vec3(0.17, 0.165, 0.17), vec3(0.25, 0.225, 0.2), fract(own.mul(7.7))), vec3(0.2, 0.19, 0.185), smoothstep(0.1, 0.3, w)).mul(near.w.mul(0.35).add(0.75)).mul(wide.y.mul(0.4).add(0.72)).mul(fract(own.mul(23.1)).mul(0.3).add(0.85)), rim: N = smoothstep(-0.2, -0.26, q);
      base.assign(mix(base, mix(flag, vec3(0.04, 0.038, 0.034), joint), rim)); slab.assign(mix(slab, float(0.7), rim)); paint.assign(paint.mul(rim.oneMinus()));
    });
    // gardens and yards of the quiet quarters: gravel, trodden earth, weeds
    If(abs(kind.sub(3)).lessThan(0.5).and(q.greaterThan(1.1)), () => {
      const yard: N = smoothstep(1.15, 1.35, q.sub(mix(float(2.5), float(0), lane))).mul(smoothstep(-0.6, -0.4, spot)).toVar(), grass1: N = sward(at.yx, 2.7).mul(0.55), pebble: N = hash(floor(at.yx.div(0.035))).mul(smoothstep(0.03, 0.008, w)).mul(0.5).add(0.7), gravel: N = vec3(0.155, 0.142, 0.122).mul(pebble).mul(near.w.mul(0.5).add(0.7));
      const weeds: N = smoothstep(0.42, 0.62, wide.y.mul(0.6).add(far.z.mul(0.45))); base.assign(mix(base, mix(gravel, grass1, weeds).mul(wide.z.mul(0.5).add(0.6)), yard)); slab.assign(slab.mul(yard.oneMinus())); dry.assign(max(dry, yard)); matte.assign(yard);
    });
    // deep winter: the road is ploughed and salted, black and wet, with slush along its edges; the pavements are white with a trodden path
    If(night.snow.greaterThan(0.5), () => {
      const still: N = step(night.paving, 3.5); const lump: N = wide.y.mul(0.5).add(near.z.mul(0.2)).add(wide.w.mul(0.3)), road: N = smoothstep(0.52, 0.72, lump.add(smoothstep(-1.7, -0.1, q).mul(0.42)).sub(0.02).add(still.mul(0.1))).mul(pave.oneMinus()).mul(0.8), trod: N = smoothstep(1.0, 0.35, abs(q.sub(2.6))).mul(still.oneMinus()), walked: N = still.oneMinus().mul(smoothstep(0.62, 0.5, lump.add(trod.mul(-0.2)).add(0.16))).mul(pave);
      const deep: N = max(road, pave.mul(walked.mul(0.85).oneMinus())).toVar(), prints: N = map4(grime.asphalt, at.yx.div(3.1)).z, white: N = mix(vec3(0.46, 0.48, 0.52), vec3(0.2, 0.2, 0.205), max(road.mul(0.75), pave.mul(trod).mul(0.35))).mul(prints.mul(0.35).add(0.78)).mul(far.z.mul(0.2).add(0.88));
      base.assign(mix(base, white, deep)); matte.assign(max(matte, deep)); dry.assign(max(dry, deep)); paint.assign(paint.mul(deep.oneMinus()));
    });
    paint.assign(paint.mul(pave.oneMinus()));
  } });
}
/** What is written on the road: stop, and how fast one may drive */
function words(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const put = (t: string, x: number, y: number, wide: number, high: number, font: string): void => { g.save(); g.font = `${font}`; const m = g.measureText(t), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; g.translate(x, y); g.scale(wide / w, high / h); g.fillText(t, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); g.restore(); };
  [...'止まれ'].forEach((t, i) => put(t, 128, 175 + i * 337, 226, 276, '700 200px "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif')); ['30', '40', '50'].forEach((t, i) => put(t, 384 + i * 256, 512, 220, 960, '700 200px "Helvetica Neue", Arial, sans-serif'));
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
/** What lies on the asphalt. data.x: 2 white, 3 yellow, 4 a manhole lid (uv -1 to 1), 5 a repair (y width, z length, w which), 6 writing (y which) */
function paintLook(mirror: Mirror): THREE.MeshBasicNodeMaterial {
  const text = words();
  return asphalt(mirror, { free: true, lines: () => float(0) as N, ground: ({ near, wide, far, base, paint, dry }: Ground) => {
    const k: N = attribute('data', 'vec4'), t: N = uv(), gone: N = smoothstep(0.42, 1, wide.w.mul(0.55).add(far.z.mul(0.3)).add(near.z.oneMinus().mul(0.4))).mul(0.8).toVar(), wx: N = max(fwidth(t.x), fwidth(t.y)).max(0.0008).toVar();
    const said: N = texture(text, vec2(k.y.add(t.x).div(4), t.y)).r, white: N = mix(vec3(0.36, 0.35, 0.32), vec3(0.62, 0.61, 0.57), wide.z.mul(0.6).add(near.w.mul(0.4))), amber: N = vec3(0.56, 0.35, 0.04);
    If(k.x.greaterThan(7.5), () => { // a railway: sleepers in a bed of broken stone, rust from the brakes between the rails
      const x: N = abs(t.x), g: N = t.div(0.07).add(near.xy.mul(0.7)), st: N = hash(floor(g)), e: N = abs(fract(g).sub(0.5)), pit: N = smoothstep(0.3, 0.5, max(e.x, e.y)).mul(smoothstep(0.05, 0.015, wx)), tone: N = mix(float(0.62), st, smoothstep(0.08, 0.03, wx)), stones: N = mix(vec3(0.1, 0.08, 0.062), vec3(0.24, 0.21, 0.175), tone).mul(pit.mul(-0.7).add(1)).mul(mix(vec3(1), vec3(1.05, 0.72, 0.5), smoothstep(1.1, 0.4, x)));
      const along: N = abs(fract(t.y.div(0.66)).sub(0.5)).mul(0.66), tie: N = cover(along, 0.115, wx).mul(step(x, 1.06)).mul(wide.y.mul(0.35).add(0.72)), beam: N = mix(vec3(0.15, 0.135, 0.12), vec3(0.24, 0.225, 0.2), near.w); base.assign(mix(stones, beam, tie)); paint.assign(0); dry.assign(1);
    }).ElseIf(k.x.greaterThan(6.5), () => { // a tramway: two rails in a bed of worn red paving. uv: metres across and along
      const x: N = abs(t.x), rail: N = cover(abs(x.sub(0.534)), 0.034, wx), groove: N = cover(abs(x.sub(0.482)), 0.02, wx), row: N = floor(t.y.div(0.11)), brick: N = vec2(t.x.div(0.22).add(mod(row, 2).mul(0.5)), t.y.div(0.11)), e: N = abs(fract(brick).sub(0.5)), seam: N = max(smoothstep(0.44, 0.48, e.x), smoothstep(0.4, 0.47, e.y)).mul(smoothstep(0.04, 0.012, wx)), tone: N = hash(floor(brick)).mul(0.35).add(0.75);
      const bed: N = mix(vec3(0.17, 0.078, 0.055), vec3(0.12, 0.085, 0.07), wide.y).mul(mix(float(0.92), tone, smoothstep(0.08, 0.02, wx))).mul(seam.mul(-0.45).add(1)).mul(near.w.mul(0.4).add(0.8)).mul(smoothstep(0.09, 0, abs(x.sub(0.53))).mul(-0.3).add(1));
      base.assign(mix(mix(bed, vec3(0.012), groove), vec3(0.34, 0.33, 0.32), rail)); paint.assign(rail.mul(0.25));
    }).ElseIf(k.x.greaterThan(5.5), () => { const on: N = smoothstep(0.35, 0.65, said).mul(gone.oneMinus()); base.assign(mix(base, mix(white, amber, step(0.5, k.y)), on)); paint.assign(on.mul(0.75)); })
      .ElseIf(k.x.greaterThan(4.5), () => { // cut out and filled again: newer and darker, or older and paler, sealed with tar along the edge
        const edge: N = min(min(t.x, k.y.sub(t.x)), min(t.y, k.z.sub(t.y))).add(wide.w.sub(0.5).mul(0.03)), inside: N = smoothstep(0, 0.02, edge), seam: N = smoothstep(0.045, 0.02, abs(edge.sub(0.02))).mul(smoothstep(0.06, 0.02, wx)); base.assign(base.mul(mix(float(1), mix(float(0.62), float(1.3), step(0.6, k.w)), inside)).mul(seam.mul(-0.75).add(1))); paint.assign(0);
      }).ElseIf(k.x.greaterThan(3.5), () => { // iron: a rim, a ring of long studs, a field of small ones, worn bright on top
        const r: N = t.length(), round: N = cover(r, 0.97, wx), turn: N = t.x.div(abs(t.y).add(0.0001)).atan().mul(step(0, t.y).mul(2).sub(1)), near1: N = smoothstep(0.12, 0.02, wx), g: N = fract(t.mul(6.5)).sub(0.5), stud: N = smoothstep(0.36, 0.28, max(abs(g.x), abs(g.y))), ray: N = smoothstep(0.3, 0.2, abs(fract(turn.mul(28 / (2 * Math.PI))).sub(0.5))).mul(cover(abs(r.sub(0.77)), 0.09, wx));
        const top: N = mix(float(0.45), mix(stud.mul(step(r, 0.6)), ray, step(0.64, r)), near1).toVar(), rim: N = cover(abs(r.sub(0.93)), 0.035, wx), gap: N = cover(abs(r.sub(0.885)), 0.012, wx).mul(near1), iron: N = mix(vec3(0.03, 0.029, 0.028), vec3(0.16, 0.155, 0.147), max(top, rim)).mul(near.w.mul(0.4).add(0.75)).mul(gap.mul(-0.8).add(1));
        base.assign(mix(base, iron, round)); paint.assign(0);
      }).Else(() => { base.assign(mix(mix(white, amber, step(2.5, k.x)), base, gone)); paint.assign(gone.oneMinus().mul(0.75)); });
    void dry;
  } });
}
/** Kerb stones: pale blocks sixty centimetres long, dark at the foot. */
function kerbLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n: N = roadNormal(), p: N = uv(), a: N = map4(grime.concrete, p.div(2.1)).toVar(), w: N = fwidth(p.x).max(0.001), piece: N = floor(p.x.div(0.6)), across: N = fract(p.x.div(0.6));
    const joint: N = cover(min(across, across.oneMinus()).mul(0.6), 0.006, w).mul(smoothstep(0.12, 0.03, w)).mul(0.6); let c: N = mix(vec3(0.2, 0.195, 0.185), vec3(0.34, 0.33, 0.31), a.x).mul(hash1(piece).mul(0.16).add(0.86)).mul(a.y.mul(-0.45).add(1)).mul(smoothstep(-0.05, 0.12, at.z).mul(0.5).add(0.5)).mul(joint.oneMinus());
    const cars: N = carLight(at, n).toVar(); c = snowed(c, n, at);
    return hazed(c.mul(lampLight(at, n).add(cars.xyz).add(vec3(0.011, 0.011, 0.015))));
  })() as N;
  return m;
}
/** Snow heaped up by the plough: white on top, grey where the cars splash it. uv: metres along, height */
function snowLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), n0: N = roadNormal(), steep: N = smoothstep(0.85, 0.5, n0.z), lying = (t: THREE.Texture, r: number): N => mix(map4(t, at.xy.div(r)), map4(t, vec2(at.x.add(at.y), at.z.mul(1.2)).div(r)), steep), a: N = lying(grime.wear, 2.3).toVar(), b: N = lying(grime.asphalt, 1.1).toVar(), warp: N = vec2(a.w, a.y).mul(0.06), clod: N = mix(map4(grime.wear, at.xy.add(warp).div(0.83)), map4(grime.wear, vec2(at.x.add(at.y), at.z.mul(1.2)).add(warp).div(0.83)), steep).toVar(), dist: N = positionWorld.sub(cameraPosition).length(), close: N = smoothstep(26, 5, dist);
    const n: N = normalize(n0.add(vec3(b.y.sub(0.5), b.x.sub(0.5), 0).mul(close.mul(1.1))).add(vec3(a.y.sub(0.5), a.w.sub(0.5), 0).mul(0.3)).add(vec3(clod.y.sub(0.5), clod.z.sub(0.5), 0).mul(close.mul(0.7))));
    const dirt: N = smoothstep(0.26, 0.01, at.z.add(a.z.sub(0.5).mul(0.25))).mul(0.55).add(smoothstep(0.5, 0.9, a.y.mul(0.4).add(b.z.mul(0.6))).mul(0.25)).min(0.9), c: N = mix(vec3(0.5, 0.525, 0.57), vec3(0.13, 0.123, 0.117), dirt).mul(b.z.mul(0.3).mul(close).add(0.82)).mul(smoothstep(0.62, 0.3, clod.y).mul(-0.16).mul(close).add(1));
    const cars: N = carLight(at, n).toVar(), around: N = lampLight(at, vec3(0, 0, 1)), light: N = lampLight(at, n).mul(0.75).add(around.mul(0.35)).add(cars.xyz.mul(0.7)).add(vec3(0.02, 0.022, 0.03)); // light wanders about inside snow: its shadows are soft
    return hazed(c.mul(light));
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
    const k: N = attribute('data', 'vec4'), p: N = uv().toVar(), fh: N = k.z, eye: N = normalize(positionWorld.sub(cameraPosition)), nor: N = normalWorldGeometry, right: N = normalize(cross(vec3(0, 1, 0), nor)), into: N = max(dot(eye, nor).negate(), 0.04), dir: N = vec2(dot(eye, right), eye.y).div(into).toVar(); { const mid: N = positionWorld.add(right.mul(float(3).sub(mod(p.x, 6)))).sub(cameraPosition), slant: N = dot(mid, right).div(dot(mid, nor).negate().max(0.05)); dir.x.divAssign(abs(slant).mul(0.42).add(1)); }
    const row: N = floor(p.y.div(fh)), y: N = p.y.sub(row.mul(fh)), wx: N = fwidth(p.x).max(0.002), wy: N = fwidth(p.y).max(0.002), low: N = step(row, k.y.sub(0.5)), one: N = hash1(row.mul(3.1).add(k.x.mul(91))), bay: N = floor(p.x.div(6)), two: N = hash(vec2(bay, row).add(k.x.mul(37)));
    const on: N = max(low, step(one.mul(0.55).add(two.mul(0.45)), k.w));
    // one room to every six metres
    const calm: N = smoothstep(0.5, 2, wx), inBay: N = p.x.sub(bay.mul(6)), high: N = fh.sub(0.45);
    const pic: N = indoors(vec2(inBay, y), high, dir, p, step(0.72, fract(two.mul(7.3))));
    const tone: N = mix(vec3(1, 0.84, 0.64), vec3(0.94, 0.97, 1), step(0.6, two).mul(low.oneMinus())), room: N = mix(pic, vec3(0.5, 0.47, 0.42), calm.mul(0.7)).mul(tone).mul(mix(float(0.42), float(0.9), low)).mul(two.mul(0.5).add(0.7));
    const dark: N = mix(vec3(0.012, 0.015, 0.022), vec3(0.05, 0.05, 0.06), smoothstep(0.5, -0.3, eye.y.negate())), sheen: N = float(1).sub(into).pow(3).mul(0.5).add(0.06), pane: N = mix(dark, room, on).add(vec3(0.16, 0.13, 0.17).mul(sheen));
    const post: N = cover(abs(mod(p.x, 1.5).sub(0.75)).sub(0.75).abs(), 0.035, wx), slab: N = max(cover(abs(y.sub(fh.sub(0.2))), 0.24, wy), cover(abs(y.sub(1.0)), 0.02, wy)), steel: N = vec3(0.17, 0.175, 0.185).mul(lampLight(roadPlace(), roadNormal()).add(vec3(0.05, 0.05, 0.065)).add(exp(positionWorld.y.max(0).mul(-0.05)).mul(0.2)));
    return hazed(mix(pane, steel, max(post, slab)));
  })() as N;
  return m;
}

/** Open sea at night: long swell with small waves on it, the moon broken up in it, and near the beach rows of foam. data.x: metres from where the water ends */
function seaLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), out: N = attribute('data', 'vec4').x, p: N = at.yx, t: N = night.time, way: N = positionWorld.sub(cameraPosition), dist: N = way.length().toVar(), eye: N = way.div(dist).toVar(), calm: N = exp(dist.mul(-0.004));
    const a: N = map4(grime.wear, p.div(23).add(vec2(t.mul(0.011), t.mul(0.021)))).toVar(), b: N = map4(grime.wear, vec2(p.x.div(9.7), p.y.div(6.1)).add(vec2(t.mul(-0.023), t.mul(0.043)))).toVar(), c: N = map4(grime.wear, p.div(2.9).add(vec2(t.mul(0.05), t.mul(0.07)))).toVar(), far: N = map4(grime.wear, p.div(151).add(vec2(t.mul(0.003), 0))).toVar();
    const n: N = normalize(vec3(a.y.sub(0.5).mul(0.55).add(b.y.sub(0.5).mul(0.5)).add(c.y.sub(0.5).mul(0.35).mul(calm)), 1, a.z.sub(0.5).mul(0.7).add(b.z.sub(0.5).mul(0.6)).add(c.z.sub(0.5).mul(0.4).mul(calm)))), look: N = eye.sub(n.mul(eye.dot(n).mul(2))).toVar(), up: N = abs(look.y), fres: N = float(1).sub(n.dot(eye).negate().max(0)).pow(4).mul(0.85).add(0.04);
    const sky: N = mix(vec3(0.052, 0.045, 0.05), vec3(0.008, 0.01, 0.019), smoothstep(0, 0.32, up)), glint: N = look.dot(moonAt).max(0), moonPath: N = glint.pow(26).mul(0.13).add(glint.pow(420).mul(2.6)).mul(moonlit), low: N = positionWorld.y.mul(0);
    const water1: N = vec3(0.0035, 0.0085, 0.0125).mul(far.y.mul(0.7).add(0.65)).add(sky.mul(fres)).add(vec3(1, 0.93, 0.8).mul(moonPath)).add(low).toVar();
    // waves come in, rise, break and run out over the sand
    const run: N = out.div(8.5).add(t.mul(0.115)).add(a.y.sub(0.5).mul(0.9)).add(far.z.sub(0.5).mul(3)), ph: N = fract(run), crest: N = smoothstep(0.72, 0.93, ph).mul(smoothstep(1, 0.96, ph)), wash: N = smoothstep(7, 0.5, out.add(sin(t.mul(0.7).add(far.y.mul(20))).mul(1.6))), lace: N = smoothstep(0.42, 0.62, b.y.mul(0.5).add(c.w.mul(0.32)).add(c.y.mul(0.25)));
    const foam: N = max(crest.mul(smoothstep(30, 9, out)), max(wash.mul(0.9), smoothstep(0.35, 0.8, ph).mul(0.35).mul(smoothstep(18, 4, out)))).mul(lace.mul(0.75).add(0.25)).mul(smoothstep(-1, 2.5, out)), light: N = lampLight(at, vec3(0, 0, 1)).add(vec3(0.045, 0.052, 0.07)).add(vec3(0.05, 0.055, 0.065).mul(moonlit));
    return hazed(mix(water1, vec3(0.62, 0.66, 0.68).mul(light), foam.clamp(0, 1)));
  })() as N;
  return m;
}

/** Black water between walls: a mirror that never lies quite still. */
function waterLook(mirror: Mirror): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const p: N = positionWorld.xz, t: N = night.time, far: N = positionWorld.sub(cameraPosition), dist: N = far.length(), into: N = far.y.abs().div(dist).clamp(0.02, 1), a: N = map4(grime.wear, p.div(5.3).add(vec2(t.mul(0.013), t.mul(0.009)))).toVar(), b: N = map4(grime.wear, p.div(1.7).sub(vec2(t.mul(0.021), t.mul(-0.017)))).toVar();
    const ripple: N = vec2(a.y.sub(0.5).mul(0.02).add(b.y.sub(0.5).mul(0.008)), a.z.sub(0.5).mul(0.05).add(b.z.sub(0.5).mul(0.02))).mul(smoothstep(160, 5, dist).mul(0.8).add(0.2)), fres: N = float(1).sub(into).pow(3).mul(0.8).add(0.16);
    return hazed(vec3(0.004, 0.0075, 0.0085).add(mirror.seen(float(0.05), ripple).mul(fres)));
  })() as N;
  return m;
}

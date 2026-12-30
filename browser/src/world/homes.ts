import * as THREE from 'three/webgpu';
import { Discard, Fn, If, abs, attribute, cameraPosition, cos, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, mod, normalWorldGeometry, normalize, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import { carLight, cover, grime, hash, hash1, hazed, lampLight, map4, night, roadNormal, roadPlace, snowed, type N } from './night.ts';
import { BLOCKS, BOARDS, CLAY, FUJI, HILL, HOME, KAWARA, KEEP, LACQUER, MACHIYA, PALACE, PAVE, PLASTER, RAFTERS, STONEWALL, LITSTONE, THATCH, EARTH, ISLE, SAND, TIN } from './homesShape.ts';
import { fronts, indoors, rooms, street, surface, SURFACE } from './photos.ts';

// How houses look: fronts of city blocks from photographs, wooden houses, tiled roofs, garden walls, the white castle.

export type HomeStuff = 'area-wall' | 'area-home' | 'area-shop';
export const homeMaterials = (): Record<HomeStuff, THREE.Material> => ({ 'area-wall': frontLook(), 'area-home': homeLook(), 'area-shop': shopLook() });
/** light on a wall or roof of a town: street lamps, cars, the glow of the streets from below, the night sky from above */
export const lightOn = (at: N, n: N): N => lampLight(at, n).add(carLight(at, n).xyz).add(vec3(1, 0.76, 0.54).mul(exp(at.z.max(0).mul(-0.07)).mul(0.1))).add(vec3(0.02, 0.023, 0.034).mul(n.z.max(0).mul(0.8).add(0.55)));

type V3 = [number, number, number];
/** Every family house gets a paint of its own: whatever has the colour of the bare wall in the picture (doors, frames and glass do not) is painted over. */
function paintHouse(pic: N, layer: N, p: N, seed: N): void {
  const t: N = fract(seed.mul(47.3)), one = (a: V3, b: V3, c: V3, d: V3): N => mix(mix(vec3(...a), vec3(...b), step(0.25, t)), mix(vec3(...c), vec3(...d), step(0.75, t)), step(0.5, t)), light = (c: N): N => dot(c, vec3(0.3, 0.6, 0.1)), foot: N = step(0.142, p.y);
  const coat = (id: number, bare: V3, edge: number, paints: [V3, V3, V3, V3]): void => { If(abs(layer.sub(id)).lessThan(0.5), () => {
    const c: N = pic.rgb, sum = bare[0] + bare[1] + bare[2], hue = bare.map((v) => v / sum - 1 / 3), deep = Math.hypot(...hue), dir: N = vec3(hue[0] / deep, hue[1] / deep, hue[2] / deep), off: N = c.div(c.r.add(c.g).add(c.b).max(0.001)).sub(vec3(bare[0] / sum, bare[1] / sum, bare[2] / sum)), far: N = off.sub(dir.mul(dot(off, dir).max(0))).length() /* stronger colour of the same kind is still the wall */, on: N = smoothstep(edge, edge * 0.62, far).mul(pic.a.oneMinus()).mul(foot);
    pic.assign(vec4(mix(c, one(...paints).mul(light(c).div(bare[0] * 0.3 + bare[1] * 0.6 + bare[2] * 0.1)).min(0.9), on), pic.a)); }); };
  coat(8, [0.39, 0.303, 0.2], 0.07, [[0.39, 0.303, 0.2], [0.62, 0.56, 0.45], [0.36, 0.35, 0.335], [0.26, 0.175, 0.125]]); coat(9, [0.078, 0.082, 0.09], 0.06, [[0.078, 0.082, 0.09], [0.165, 0.112, 0.082], [0.045, 0.062, 0.092], [0.13, 0.125, 0.115]]);
  coat(10, [0.285, 0.235, 0.158], 0.07, [[0.6, 0.53, 0.4], [0.64, 0.63, 0.59], [0.4, 0.385, 0.355], [0.5, 0.39, 0.3]]); coat(13, [0.183, 0.234, 0.21], 0.046, [[0.16, 0.236, 0.2], [0.15, 0.205, 0.265], [0.48, 0.44, 0.34], [0.2, 0.115, 0.075]]);
  If(abs(layer.sub(12)).lessThan(0.5), () => { pic.assign(vec4(pic.rgb.mul(mix(vec3(1), one([1, 1, 1], [1, 0.9, 0.73], [0.82, 0.87, 0.92], [0.84, 0.72, 0.59]), smoothstep(0.85, 0.7, light(pic.rgb)).mul(pic.a.oneMinus()).mul(foot))), pic.a)); });
}
/** City fronts. uv: windows across and floors up; data: seed, which picture, windows across and floors up in it */
function frontLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), p: N = uv().toVar(), at: N = roadPlace().toVar(), n: N = roadNormal(), seed: N = k.x, shift: N = vec2(floor(seed.mul(173)), floor(seed.mul(61))).mul(step(k.y, 7.5));
    const pic: N = (texture(fronts, vec2(p.x.add(shift.x).div(k.z), p.y.add(shift.y).div(k.w).negate())) as N).depth(k.y.add(0.5).floor().toInt()).toVar(), glass: N = pic.a;
    // behind the curtains of a family house one lamp hangs in the room
    const family: N = step(7.5, k.y), cell: N = floor(p), id: N = hash(cell.add(seed.mul(311))).toVar(), row: N = hash1(cell.y.add(seed.mul(97))), id2: N = fract(id.mul(57.31)), id3: N = fract(id.mul(913.7)), w: N = max(fwidth(p.x), fwidth(p.y));
    const office: N = step(k.y, 1.5).add(step(2.5, k.y).mul(step(k.y, 5.5))).clamp(0, 1), on: N = step(id, mix(float(0.34), mix(float(0.12), float(0.85), step(0.68, row)), office));
    const eye: N = normalize(positionWorld.sub(cameraPosition)), nor: N = normalWorldGeometry, into: N = dot(eye, nor).negate().max(0.03), up: N = eye.y.negate();
    paintHouse(pic, k.y, p, seed);
    // stains and unevenness, so no two houses look the same
    const old: N = map4(grime.concrete, vec2(at.x.add(at.y), at.z.negate()).div(9).add(seed)).toVar(), wide: N = map4(grime.wear, vec2(at.x.sub(at.y), at.z).div(23).add(seed.mul(3))).toVar();
    const tint: N = mix(vec3(1.05, 0.98, 0.88), vec3(0.88, 0.95, 1.04), fract(seed.mul(29))).mul(fract(seed.mul(83)).mul(0.45).add(0.62)), run: N = smoothstep(0.4, 0.95, old.y.mul(0.6).add(wide.z.mul(0.5)));
    const wall: N = pic.rgb.mul(tint).mul(mix(old.x.mul(0.4).add(0.75), old.x.mul(0.2).add(0.92), family)).mul(run.mul(mix(float(-0.42), fract(seed.mul(71)).pow(3).mul(-0.4), family)).add(1)).mul(lightOn(at, n));
    // a lit room: the curtain or blind of the photo glows, bare glass shows a ceiling lamp and a pale wall
    const q: N = fract(p), lum: N = dot(pic.rgb, vec3(0.3, 0.6, 0.1)), warm: N = mix(mix(vec3(1, 0.74, 0.46), vec3(1, 0.86, 0.68), id2), mix(vec3(0.86, 0.95, 1), vec3(1, 0.92, 0.78), step(0.6, id2)), office);
    const strip: N = smoothstep(0.035, 0.015, abs(q.y.sub(0.8).sub(up.mul(0.12)))).mul(office), right: N = normalize(cross(vec3(0, 1, 0), nor)), look: N = vec2(dot(eye, right), eye.y).div(into.max(0.06)), room: N = mix(indoors(vec2(q.x.mul(1.9).add(id3.mul(4.1)), q.y.mul(3)), float(3), look, p.mul(vec2(1.9, 3)), mix(step(0.55, id2).add(2), step(0.7, id2), office)), vec3(0.44, 0.41, 0.36).add(strip.mul(0.6)), smoothstep(0.25, 0.8, w));
    const lit: N = mix(room, pic.rgb.mul(1.5).add(0.06), smoothstep(0.16, 0.42, lum)).mul(warm).mul(id3.mul(0.9).add(0.35)).mul(mix(float(1), exp(vec2(q.x.sub(id2.mul(0.5).add(0.25)), q.y.sub(0.72).mul(1.3)).length().pow(2).mul(-4.5)).mul(1.05).add(0.16), family));
    const sky: N = mix(vec3(0.05, 0.042, 0.042), vec3(0.014, 0.017, 0.026), smoothstep(-0.25, 0.35, eye.y)), mirror: N = float(1).sub(into).pow(4).mul(0.85).add(0.07);
    const dark: N = pic.rgb.mul(mix(float(0.07), float(0.36), family)).mul(lightOn(at, n).add(0.1)).add(sky.mul(mirror).mul(id2.mul(0.5).add(0.75)).mul(1.5));
    return hazed(mix(wall, mix(dark, lit.add(sky.mul(mirror)), on), glass));
  })() as N;
  return m;
}

/** slow, soft unevenness of a wall */
const wide2 = (p: N, seed: N): N => map4(grime.wear, vec2(p.x.add(seed.mul(40)), p.y).div(11)).y;
/** Everything made of wood, tiles, plaster and stone. uv: metres. data: kind, seed, width, height */
function homeLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), kind: N = k.x, seed: N = k.y, p: N = uv().toVar(), at: N = roadPlace().toVar(), n: N = roadNormal().toVar(), wx: N = fwidth(p.x).max(0.001), wy: N = fwidth(p.y).max(0.001), is = (v: number): N => abs(kind.sub(v)).lessThan(0.5);
    const c: N = vec3(0.2).toVar(), shine: N = vec3(0).toVar(), gloss: N = float(0).toVar(), wear: N = map4(grime.wear, vec2(p.x, p.y.negate()).div(7).add(seed.mul(5))).toVar(), conc: N = map4(grime.concrete, vec2(p.x, p.y.negate()).div(5).add(seed)).toVar();
    const wood: N = surface(SURFACE.wood, p.add(seed.mul(7)), 2.4).toVar(), eye: N = normalize(positionWorld.sub(cameraPosition));
    If(is(KAWARA), () => {
      // rows of curved clay tiles: a round rib every 27 cm, a step every 24 cm down the slope
      const col: N = fract(p.x.div(0.27)), rib: N = abs(col.sub(0.5)).mul(2), step1: N = fract(p.y.div(0.24)), id: N = hash(floor(vec2(p.x.div(0.27), p.y.div(0.24))).add(seed.mul(9))), near: N = smoothstep(0.12, 0.03, max(wx, wy)), near2: N = smoothstep(0.4, 0.1, wx);
      const round: N = mix(float(0.62), smoothstep(0.15, 0.95, rib).mul(0.5).add(0.4), near2), lap: N = mix(float(1), smoothstep(0, 0.14, step1).mul(0.6).add(0.45), near), moss: N = smoothstep(0.55, 0.85, wear.y.mul(0.7).add(wear.w.mul(0.4)));
      c.assign(mix(mix(vec3(0.105, 0.108, 0.116), vec3(0.15, 0.13, 0.11), step(0.8, fract(seed.mul(3.1)))), vec3(0.075, 0.08, 0.05), moss.mul(0.45)).mul(round).mul(lap).mul(mix(float(0.85), id.mul(0.4).add(0.65), near)).mul(1.35)); gloss.assign(round.mul(lap).mul(0.9));
    }).ElseIf(is(MACHIYA), () => {
      // bays between posts: lattice with light behind it, sliding doors, clay walls
      const n1: N = floor(k.z.div(1.9)).max(1), bay: N = k.z.div(n1), b: N = floor(p.x.div(bay)), x: N = p.x.sub(b.mul(bay)), id: N = hash1(b.add(seed.mul(71))), id2: N = fract(id.mul(37.7)), upper: N = step(3.02, p.y), y: N = mix(p.y, p.y.sub(3.02), upper), high: N = mix(float(2.72), k.w.sub(3.02), upper);
      const post: N = cover(min(x, bay.sub(x)), 0.075, wx), beam: N = max(max(cover(abs(p.y.sub(2.86)), 0.15, wy), step(k.w.sub(0.16), p.y)), step(p.y, 0.16)), dark: N = wood.mul(1.5).add(vec3(0.03, 0.017, 0.01));
      const clay: N = mix(vec3(0.42, 0.335, 0.225), vec3(0.6, 0.56, 0.48), step(0.5, fract(seed.mul(17)))).mul(conc.x.mul(0.3).add(0.72)).mul(conc.y.mul(-0.1).add(1)).mul(wide2(p, seed).mul(0.3).add(0.84)).mul(smoothstep(0.9, 0, p.y).mul(-0.22).add(1));
      // slats: thin and close; from afar an even tone
      const slats = (gap: number, w: number, v: N, wv: N): N => mix(cover(abs(fract(v.div(gap)).sub(0.5)).mul(gap), w / 2, wv), float(w / gap), smoothstep(gap * 0.3, gap * 0.8, wv));
      const home: N = step(fract(id.mul(131.3)), mix(float(0.52), float(0.36), upper)), tall: N = high.sub(0.6), inY: N = y.sub(0.28).div(tall), which: N = floor(id2.mul(8));
      // paper windows with the lamp behind them, and now and then the shadow of what stands in the room
      const paper: N = (texture(street, vec2(mod(which, 4).add(x.div(bay).clamp(0.01, 0.99)).mul(0.125), floor(which.div(4)).add(inY.oneMinus().clamp(0.01, 0.99)).mul(0.25))) as N).grad(p.dFdx().div(vec2(bay.mul(8), tall.mul(4))), p.dFdy().div(vec2(bay.mul(8), tall.mul(4)))).rgb;
      const slatted: N = step(id, 0.34).mul(upper.oneMinus()), lattice: N = slats(0.085, 0.042, x, wx).mul(slatted), win: N = step(0.28, y).mul(step(y, high.sub(0.32)));
      // reed blinds, let down as far as each house likes
      const down: N = tall.mul(id2.mul(0.7).add(0.3)), hangs: N = high.sub(0.32).sub(y), blind: N = upper.mul(step(0.55, id)).mul(step(hangs, down)), cord: N = cover(abs(fract(x.div(bay).mul(3)).sub(0.5)).mul(bay.div(3)), 0.008, wx), hem: N = cover(abs(hangs.sub(down)), 0.025, wy), reed: N = slats(0.03, 0.02, y, wy).mul(0.45).add(0.55).mul(wear.x.mul(0.4).add(0.7)).mul(max(cord, hem).mul(-0.5).add(1));
      const isWall: N = step(0.84, id).mul(upper.oneMinus()).add(step(id, 0.24).mul(upper)).clamp(0, 1), lit: N = paper.mul(vec3(1, 0.8, 0.52)).mul(home.mul(0.62));
      c.assign(mix(mix(mix(paper.mul(0.3), vec3(0.2, 0.135, 0.07).mul(reed), blind), dark, lattice), dark, win.oneMinus())); shine.assign(lit.mul(win).mul(lattice.oneMinus()).mul(mix(float(1), reed.oneMinus().mul(0.35), blind)));
      c.assign(mix(c, clay.mul(vec3(0.62, 0.56, 0.5)), isWall)); shine.mulAssign(isWall.oneMinus());
      const frame: N = max(post, beam); c.assign(mix(c, dark, frame)); shine.mulAssign(frame.oneMinus());
    }).ElseIf(is(BOARDS), () => { c.assign(wood.mul(1.6).add(vec3(0.024, 0.014, 0.009)).mul(wear.x.mul(0.6).add(0.7))); })
    .ElseIf(is(CLAY), () => { // polished black clay gone cloudy and pale in the rain; white and grey lime
      const black: N = vec3(0.05, 0.05, 0.053).mul(conc.x.mul(0.9).add(0.55)).add(vec3(0.075, 0.075, 0.077).mul(smoothstep(0.4, 0.95, wide2(p, seed).mul(0.6).add(wear.y.mul(0.35)).add(conc.y.mul(0.12))).mul(0.7))), lime: N = mix(vec3(0.62, 0.61, 0.58), vec3(0.24, 0.24, 0.235), step(0.86, fract(seed.mul(13.3)))).mul(wide2(p, seed).mul(0.3).add(0.74)).mul(smoothstep(0.5, 0.95, conc.y.mul(0.3).add(wear.z.mul(0.65))).mul(-0.16).add(1).mul(smoothstep(1.4, 0, p.y).mul(-0.2).add(1)));
      const pale: N = step(0.7, fract(seed.mul(13.3))); c.assign(mix(black, lime, pale)); gloss.assign(pale.oneMinus().mul(0.35)); })
    .ElseIf(is(PLASTER), () => { // white lime between dark posts, a beam halfway up, stained at the foot
      const v: N = cover(abs(mod(p.x, 1.82).sub(0.91)).sub(0.91).abs(), 0.065, wx), beams: N = max(cover(abs(p.y.sub(0.08)), 0.1, wy), cover(abs(p.y.sub(2.75)), 0.075, wy)), lime: N = vec3(0.66, 0.645, 0.6).mul(wide2(p, seed).mul(0.22).add(0.78)).mul(smoothstep(0.9, 0.1, p.y).mul(-0.28).add(1));
      c.assign(mix(lime, wood.mul(0.9).add(0.008), max(v, beams))); })
    .ElseIf(is(STONEWALL), () => { const big: N = surface(SURFACE.stone, p, 5.2), one: N = surface(SURFACE.stone, p.add(3.3), 13); c.assign(big.mul(one.mul(0.8).add(0.55)).mul(0.95).mul(smoothstep(0.3, 0.8, wear.y).mul(-0.35).add(1))); })
    .ElseIf(is(LITSTONE), () => { const big: N = surface(SURFACE.stone, p, 5.2), one: N = surface(SURFACE.stone, p.add(3.3), 13); c.assign(big.mul(one.mul(0.8).add(0.55)).mul(1.1)); shine.assign(c.mul(vec3(1, 0.9, 0.7)).mul(n.x.mul(-0.3).add(n.y.mul(-0.2)).add(0.75)).mul(0.62)); })
    .ElseIf(is(PAVE), () => { c.assign(surface(SURFACE.pavers, p, 2.2).mul(1.2).mul(wear.y.mul(0.5).add(0.7))); gloss.assign(0.6); })
    .ElseIf(is(TIN), () => { c.assign(mix(surface(SURFACE.tin, p, 2.1), surface(SURFACE.rust, p, 2.4), step(0.6, fract(seed.mul(41)))).mul(wear.x.mul(0.5).add(0.6))); gloss.assign(0.3); })
    .ElseIf(is(HOME), () => {
      // two floors of a plain family house: panels, sliding windows with shutter boxes, pipes
      const tone: N = fract(seed.mul(19.7)), paint: N = mix(mix(vec3(0.62, 0.56, 0.45), vec3(0.68, 0.66, 0.6), step(0.3, tone)), mix(vec3(0.4, 0.34, 0.27), vec3(0.44, 0.46, 0.47), step(0.78, tone)), step(0.56, tone));
      const panel: N = mix(cover(abs(fract(p.y.div(0.45)).sub(0.5)).sub(0.5).abs().mul(0.45), 0.008, wy), float(0), smoothstep(0.02, 0.08, wy)), joint: N = cover(abs(mod(p.x, 3.03).sub(1.51)).sub(1.51).abs(), 0.01, wx);
      c.assign(paint.mul(conc.x.mul(0.3).add(0.75)).mul(smoothstep(0.35, 0.95, conc.y.mul(0.7).add(wear.z.mul(0.4))).mul(-0.45).add(1)).mul(max(panel, joint).mul(-0.45).add(1)).mul(0.85));
      const fh: N = float(2.75), row: N = floor(p.y.div(fh)), n1: N = floor(k.z.div(3.2)).max(1), bay: N = k.z.div(n1), b: N = floor(p.x.div(bay)), id: N = hash(vec2(b.add(seed.mul(53)), row.add(seed.mul(17)))), id2: N = fract(id.mul(91.7)), id3: N = fract(id.mul(517.3)), x: N = p.x.sub(b.add(0.5).mul(bay)), y: N = p.y.sub(row.mul(fh));
      const w2: N = mix(float(0.42), float(0.84), step(0.4, id2)), lowEdge: N = mix(float(1.05), float(0.3), step(0.72, id2).mul(step(0.5, row))), ox: N = w2.sub(abs(x)), oy: N = min(y.sub(lowEdge), float(2.08).sub(y)), hole: N = smoothstep(wx.negate(), wx, ox).mul(smoothstep(wy.negate(), wy, oy)).mul(step(0.16, id3)).mul(step(k.z, 1.6).oneMinus()), frame: N = float(1).sub(smoothstep(0.03, 0.05, min(min(ox, oy), abs(x)))).mul(hole);
      const on: N = step(id, 0.2), shut: N = step(0.62, id).mul(step(id, 0.86)), fold: N = sin(x.mul(id3.mul(20).add(34)).add(sin(x.mul(9)).mul(1.5))).mul(0.1).add(0.85), curtain: N = mix(vec3(1, 0.72, 0.42), vec3(1, 0.86, 0.66), id2).mul(fold).mul(smoothstep(0, 2.2, y).mul(0.4).add(0.5)), slat: N = mix(sin(y.mul(Math.PI * 2 / 0.09)).mul(0.25).add(0.75), float(0.75), smoothstep(0.02, 0.05, wy));
      const box1: N = cover(abs(y.sub(2.16)), 0.09, wy).mul(step(abs(x), w2.add(0.06))).mul(step(0.16, id3)).mul(step(k.z, 1.6).oneMinus());
      c.assign(mix(c, mix(mix(vec3(0.012, 0.014, 0.018), vec3(0.34, 0.33, 0.31).mul(slat), shut), vec3(0.3, 0.3, 0.31), frame), hole)); c.assign(mix(c, vec3(0.36, 0.35, 0.33), box1)); shine.assign(curtain.mul(on).mul(shut.oneMinus()).mul(hole).mul(frame.oneMinus()).mul(0.8)); gloss.assign(hole.mul(on.oneMinus()).mul(shut.oneMinus()).mul(0.8));
      const pipe: N = cover(abs(p.x.sub(0.22)), 0.04, wx); c.assign(mix(c, vec3(0.42, 0.41, 0.38), pipe));
    }).ElseIf(is(BLOCKS), () => { // garden walls of concrete blocks: metres along the wall from its place, so that long and short pieces match
      const run: N = mix(at.y.mul(n.x).sub(at.x.mul(n.y)), at.x.add(at.y), step(0.7, abs(n.z))).toVar(), h: N = at.z, w: N = fwidth(run).max(0.001).min(0.3).toVar(), wh: N = fwidth(h).max(0.001), row: N = floor(h.div(0.195)), u: N = run.div(0.395).add(row.mul(0.5));
      const g: N = map4(grime.concrete, vec2(run, h.negate()).div(2.3)).toVar(), g2: N = map4(grime.wear, vec2(run.div(9), h.div(5))).toVar(), low: N = smoothstep(0.05, 0.015, w).mul(step(abs(n.z), 0.7)), high1: N = fract(h.div(0.195)), wide1: N = fract(u);
      const j: N = max(cover(min(wide1, wide1.oneMinus()).mul(0.395), 0.005, w), cover(min(high1, high1.oneMinus()).mul(0.195), 0.005, wh)).mul(low), id: N = hash(vec2(floor(u), row)), run1: N = smoothstep(0.5, 0.85, map4(grime.wear, vec2(run.div(1.7), h.div(14))).y);
      const old: N = smoothstep(0.4, 0.75, g2.y.mul(0.6).add(g.y.mul(0.35)).add(smoothstep(0.7, 0, h).mul(0.22)));
      c.assign(mix(vec3(0.27, 0.262, 0.245), vec3(0.37, 0.36, 0.34), g.x).mul(mix(float(0.93), id.mul(0.2).add(0.83), low)).mul(j.mul(-0.5).add(1)).mul(run1.mul(-0.38).add(1)).mul(old.mul(-0.42).add(1)).mul(smoothstep(0.3, 0, h).mul(-0.35).add(1))); c.assign(mix(c, vec3(0.075, 0.085, 0.045), smoothstep(0.35, 0, h).mul(g.w).mul(0.7)));
    }).ElseIf(is(KEEP), () => { // white plaster under flood light, narrow barred windows
      const y: N = p.y.sub(floor(p.y.div(20)).mul(20)), g: N = float(3.1), x: N = mod(p.x, g).sub(g.mul(0.5)), tall: N = step(4, k.w), h: N = mix(float(0.55), float(1), step(3.5, k.w)), hole: N = cover(abs(x), 0.42, wx).mul(cover(abs(fract(p.y.div(4.4)).mul(4.4).sub(2.4)), 0.62, wy)).mul(step(3.9, k.w)).mul(step(1.4, p.x)).mul(step(p.x, k.z.sub(1.4))), bars: N = mix(cover(abs(mod(x, 0.17).sub(0.085)), 0.03, wx), float(0.35), smoothstep(0.03, 0.1, wx));
      c.assign(mix(vec3(0.82, 0.82, 0.78).mul(conc.x.mul(0.18).add(0.84)).mul(conc.y.mul(-0.22).add(1)), vec3(0.05, 0.04, 0.035).add(bars.mul(0.4)), hole)); const under: N = smoothstep(1.7, 0.1, k.w.sub(p.y)).mul(0.62).oneMinus(), side: N = n.x.mul(-0.32).add(n.y.mul(0.2)).add(0.72), spots: N = cos(p.x.mul(2.1)).mul(0.09).add(0.91); shine.assign(c.mul(vec3(1, 0.95, 0.82)).mul(0.88).mul(h).mul(under).mul(side).mul(spots).mul(smoothstep(0, 6, p.y).mul(-0.25).add(1.1))); void y; void tall;
    });
    // a pale stone front of the thirties: tall windows between flat pillars, lamps at the foot of every pillar
    If(is(PALACE), () => {
      const g: N = float(2.9), fh: N = k.w.div(6), x: N = mod(p.x, g).sub(g.mul(0.5)), row: N = floor(p.y.div(fh)), y: N = p.y.sub(row.mul(fh)), top: N = step(4.5, row), id: N = hash(vec2(floor(p.x.div(g)), row).add(3.7)), half: N = float(0.62), bow: N = top.mul(half.mul(half).sub(x.mul(x)).max(0).sqrt().sub(half)), up1: N = fh.mul(0.84).add(bow), deep: N = cover(abs(x), 0.84, wx);
      const hole: N = cover(abs(x), 0.62, wx).mul(smoothstep(wy.negate(), wy, y.sub(fh.mul(0.2)))).mul(smoothstep(wy.negate(), wy, up1.sub(y))), bar: N = max(cover(abs(x), 0.035, wx), cover(abs(y.sub(fh.mul(0.62))), 0.03, wy)), course: N = cover(abs(y.sub(0.12)), 0.1, wy), joint: N = cover(abs(fract(p.y.div(0.62)).sub(0.5)).sub(0.5).abs().mul(0.62), 0.008, wy).mul(smoothstep(0.03, 0.01, wy));
      const rock: N = vec3(0.56, 0.5, 0.41).mul(conc.x.mul(0.3).add(0.76)).mul(conc.y.mul(-0.35).add(1)).mul(deep.mul(-0.24).add(1)).mul(joint.mul(-0.3).add(1)).mul(course.mul(0.25).add(1)), sill: N = smoothstep(0.5, 0, y.sub(fh.mul(0.84))).mul(step(fh.mul(0.84), y)).mul(deep);
      const on: N = step(id, 0.42), glassy: N = mix(vec3(0.014, 0.016, 0.02), vec3(1, 0.76, 0.46).mul(id.mul(0.9).add(0.35)).mul(smoothstep(0.1, 0.9, y.div(fh)).mul(0.6).add(0.4)), on);
      const wash: N = exp(p.y.mul(-0.085)).mul(exp(abs(x).sub(1.15).abs().mul(-1.5)).mul(0.75).add(0.35)).add(exp(k.w.sub(p.y).mul(-0.3)).mul(0.22));
      c.assign(mix(rock, vec3(0.02), hole)); shine.assign(mix(rock.mul(vec3(1, 0.77, 0.48)).mul(wash).mul(sill.mul(-0.5).add(1)).mul(0.95), mix(glassy, vec3(0.05, 0.045, 0.04), bar), hole)); gloss.assign(hole);
    });
    // painted wood, with lamps on the ground that shine up at it
    If(is(LACQUER), () => {
      const tone = (v: number): N => step(abs(k.z.sub(v)), 0.5), old: N = map4(grime.concrete, vec2(at.x.add(at.y), at.z.negate()).div(4)).toVar();
      c.assign(vec3(0.44, 0.082, 0.032).mul(tone(0)).add(vec3(0.72, 0.68, 0.6).mul(tone(1))).add(vec3(0.05, 0.17, 0.12).mul(tone(2))).add(vec3(0.75, 0.46, 0.12).mul(tone(3))).add(vec3(0.32, 0.31, 0.29).mul(tone(4))).mul(old.x.mul(0.3).add(0.78)).mul(old.y.mul(-0.22).add(1)));
      shine.assign(c.mul(vec3(1, 0.74, 0.46)).mul(k.w.mul(0.5)).mul(n.z.mul(-0.4).add(0.85)).mul(wear.w.mul(0.3).add(0.8))); gloss.assign(0.25);
    });
    If(is(RAFTERS), () => {
      const gap = 0.42, x: N = abs(fract(p.x.div(gap)).sub(0.5)).mul(gap), bar: N = mix(cover(x, 0.1, wx), float(0.48), smoothstep(0.12, 0.3, wx)), row: N = step(1.15, p.y), tip: N = mix(cover(p.y, 0.1, wy).add(cover(abs(p.y.sub(1.2)), 0.07, wy)).clamp(0, 1), cover(abs(p.y.sub(0.17)), 0.1, wy), k.z);
      const red: N = vec3(0.44, 0.082, 0.032), gapTone: N = mix(vec3(0.5, 0.4, 0.27), vec3(0.09, 0.02, 0.012), k.z), flat: N = mix(mix(gapTone.mul(row.mul(-0.35).add(1)), red, bar), vec3(0.8, 0.74, 0.62), tip.mul(bar)), rim: N = step(0.34, p.y).mul(k.z);
      c.assign(mix(flat, vec3(0.3, 0.06, 0.025), rim)); shine.assign(c.mul(vec3(1, 0.72, 0.4)).mul(k.w.mul(0.5)).mul(mix(p.y.mul(0.16).add(0.62), float(0.7), k.z)));
    });
    If(is(THATCH), () => { // stalks that lie down the slope, darker where rain and moss worked on them; at the gable their cut layers
      const cut: N = step(1.5, k.z), a1: N = map4(grime.wear, vec2(p.x.mul(2.6), p.y.mul(0.23)).add(seed.mul(3))).toVar(), a2: N = map4(grime.asphalt, vec2(p.x.mul(1.9), p.y.mul(0.16))).toVar(), lay: N = map4(grime.wear, vec2(p.x.mul(0.35), p.y.mul(2.4))).toVar(), stalk: N = mix(a1.y.mul(0.6).add(a2.z.mul(0.5)), lay.y.mul(0.8).add(lay.w.mul(0.3)), cut), near: N = smoothstep(0.1, 0.01, max(wx, wy));
      const step1: N = fract(p.y.div(0.62)), rows: N = smoothstep(0, 0.12, step1).mul(0.3).add(0.72); c.assign(mix(vec3(0.075, 0.055, 0.036), vec3(0.3, 0.225, 0.135), stalk.mul(mix(float(0.7), a2.w.mul(0.8).add(0.6), near))).mul(mix(rows, float(0.95), cut)).mul(smoothstep(0.45, 0.8, wear.y).mul(-0.4).add(1)).mul(k.z.equal(1).select(float(0.6), float(1))));
    });
    If(is(EARTH), () => { // clay with chopped straw, washed out below the eaves, cracked and stained at the foot
      const a1: N = map4(grime.concrete, vec2(p.x, p.y.negate()).div(2.7)).toVar(), a2: N = map4(grime.wear, vec2(p.x.div(7), p.y.div(3)).add(seed)).toVar(), fleck: N = map4(grime.asphalt, vec2(p.x.mul(1.4), p.y.mul(0.8))).toVar();
      c.assign(mix(vec3(0.42, 0.3, 0.155), vec3(0.6, 0.45, 0.25), a2.y.mul(0.7).add(a1.x.mul(0.3))).mul(fleck.z.mul(0.22).add(0.88)).mul(a1.y.mul(-0.2).add(1)).mul(smoothstep(0.15, 0.75, p.y.sub(a2.w.mul(0.35))).mul(0.42).add(0.58)).mul(smoothstep(1.85, 1.5, p.y).mul(0.35).add(0.65)));
    });
    If(is(SAND), () => { // dark sand, darker still where the last wave ran over it, with ripples and what the tide left behind
      const s1: N = map4(grime.wear, p.div(7)).toVar(), s2: N = map4(grime.asphalt, p.div(0.9)).toVar(), s3: N = map4(grime.wear, p.div(2.3).add(s1.xy.mul(0.1))).toVar(), wetSand: N = smoothstep(0.62, 0.85, k.z.add(s1.y.sub(0.5).mul(0.16))), weed: N = smoothstep(0.05, 0, abs(k.z.sub(0.56).add(s1.y.sub(0.5).mul(0.2)))).mul(smoothstep(0.5, 0.6, s3.w));
      c.assign(mix(vec3(0.24, 0.2, 0.155), vec3(0.075, 0.066, 0.056), wetSand).mul(s2.z.mul(0.3).add(0.8)).mul(s3.y.mul(0.5).add(0.72)).mul(weed.mul(-0.6).add(1))); gloss.assign(wetSand.mul(0.8));
    });
    // a road may lead through the hills: they open up before you
    // hills are a backdrop for the town they stand around: never from behind, never close by
    If(is(HILL).and(positionWorld.sub(cameraPosition).length().lessThan(230).or(dot(eye, normalWorldGeometry).greaterThan(-0.02))), () => { Discard(); });
    If(is(HILL), () => { const t: N = map4(grime.wear, at.yx.div(210)).toVar(); c.assign(vec3(0)); shine.assign(mix(vec3(0.0075, 0.0105, 0.0125), vec3(0.016, 0.021, 0.028), p.y.mul(0.8).add(t.y.mul(0.4)))); const gully: N = map4(grime.wear, vec2(p.x.mul(0.9), p.y.mul(0.55)).add(k.y.mul(3))).toVar(), wood1: N = map4(grime.wear, vec2(p.x.mul(5.3), p.y.mul(2.1))).toVar(), trees1: N = smoothstep(0.42, 0.6, gully.y.mul(0.65).add(wood1.y.mul(0.4)).sub(p.y.mul(0.16))); // woods in the folds, white slopes above
      shine.assign(mix(shine, mix(vec3(0.15, 0.17, 0.215).mul(gully.z.mul(0.5).add(0.7)), vec3(0.028, 0.034, 0.044), trees1.mul(0.9)).mul(p.y.mul(0.5).add(0.6)).mul(mix(float(0.8), float(2), k.y)), night.snow)); });
    c.assign(snowed(c, n, at)); const light: N = lightOn(at, n).toVar(), flat: N = float(1).sub(abs(dot(eye, normalWorldGeometry))).pow(3);
    // wet tiles and glass take up the glow of the sky over the city
    // snow under a clear night sky; the forests below it lose themselves in the dark
    const far: N = vec3(0).toVar(); If(is(FUJI), () => {
      far.assign(fujiLook(p, n));
    });
    If(is(FUJI), () => { c.assign(vec3(0)); shine.assign(vec3(0)); gloss.assign(0); });
    If(is(ISLE), () => { // the haze over the bay would swallow it: it has its own
      const wood2: N = map4(grime.wear, vec2(p.x.mul(1.3), p.y.mul(0.5))).y, rock1: N = smoothstep(0.2, 0.06, p.y); far.assign(k.z.lessThan(0.5).select(mix(vec3(0.0085, 0.0115, 0.015).mul(wood2.add(0.5)), vec3(0.026, 0.026, 0.03), rock1), k.z.lessThan(1.5).select(vec3(0.09, 0.1, 0.13).mul(p.y.mul(0.6).add(0.7)), k.z.lessThan(2.5).select(vec3(1.5, 1.3, 0.95), vec3(0.95, 0.66, 0.34)))));
    });
    const other: N = step(0.5, abs(kind.sub(FUJI))).mul(step(0.5, abs(kind.sub(ISLE)))); return mix(far, vec3(0), other).add(hazed(c.mul(light).add(shine).add(vec3(0.05, 0.047, 0.055).mul(gloss).mul(flat.mul(0.9).add(0.12)))).mul(other));
  })() as N;
  return m;
}

/** Mount Fuji by moonlight. p.x: once around, p.y: 0 foot, 1 rim; n: the way the slope looks */
export const fujiLook = (p: N, n: N): N => {
  // gullies run down from the rim: broad ones, narrow ones, and a fine grain; the snow reaches further down inside them
  const broad: N = map4(grime.wear, vec2(p.x.mul(9), p.y.mul(0.9))).toVar(), fine: N = map4(grime.concrete, vec2(p.x.mul(17), p.y.mul(1.7))).toVar(), grain: N = map4(grime.concrete, vec2(p.x.mul(44), p.y.mul(5))).toVar();
  const edge: N = float(0.57).add(broad.y.sub(0.5).mul(0.2)).add(fine.x.sub(0.5).mul(0.26)).add(grain.y.sub(0.5).mul(0.16)), snow: N = smoothstep(edge.sub(0.1), edge.add(0.16), p.y).toVar();
  const moon: N = n.dot(normalize(vec3(-0.55, 0.62, 0.5))).mul(0.75).add(0.5).add(broad.x.sub(0.5).mul(0.3)).clamp(0.14, 1.2), rock: N = vec3(0.021, 0.022, 0.034).mul(broad.x.mul(0.5).add(fine.y.mul(0.4)).add(0.5)), low: N = smoothstep(0.04, 0.42, p.y).oneMinus();
  return mix(mix(rock, vec3(0.17, 0.195, 0.255).mul(grain.x.mul(0.25).add(0.85)), snow).mul(moon), vec3(0.007, 0.007, 0.011), low);
};
/** Shop windows. uv: metres. data: seed, width, height, which room (below 0: closed for the night) */
function shopLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), p: N = uv().toVar(), wide: N = k.y, high: N = k.z, seed: N = k.x, wx: N = fwidth(p.x).max(0.0015), wy: N = fwidth(p.y).max(0.0015), at: N = roadPlace().toVar(), n: N = roadNormal();
    const eye: N = normalize(positionWorld.sub(cameraPosition)), nor: N = normalWorldGeometry, right: N = normalize(cross(vec3(0, 1, 0), nor)), into: N = dot(eye, nor).negate().max(0.04), dir: N = vec2(dot(eye, right), eye.y).div(into).toVar(); { // seen along the street a room opens towards you, or there would be nothing but its side wall. The same amount for the whole window, or straight lines would bend
      const mid: N = positionWorld.add(right.mul(wide.mul(0.5).sub(p.x))).sub(cameraPosition), slant: N = dot(mid, right).div(dot(mid, nor).negate().max(0.05)); dir.x.divAssign(abs(slant).mul(0.42).add(1)); }
    // follow the look to the walls of the room, then find that spot in the picture
    const deep = 5, tx: N = dir.x.greaterThan(0).select(wide.sub(p.x), p.x).div(abs(dir.x).max(1e-3)), ty: N = dir.y.greaterThan(0).select(high.sub(p.y), p.y).div(abs(dir.y).max(1e-3)), t: N = min(min(tx, ty), deep), hit: N = p.add(dir.mul(t)), near: N = float(6).div(t.add(6));
    const q: N = vec2(hit.x.div(wide).sub(0.5).mul(near).add(0.5), hit.y.div(high).sub(0.5).mul(near).negate().add(0.5)).clamp(0.004, 0.996), room: N = k.w.max(0), cell: N = vec2(mod(room, 4), floor(room.div(4)));
    // the size of a dot in the picture comes from the glass, or it would jump at the corners of the room
    // whatever stands on the floor would lie flat on it: there the picture is taken softly, like a polished floor
    const ground: N = step(ty, min(tx, deep)).mul(step(dir.y, 0)).toVar(), soft: N = near.mul(ground.mul(15).add(1)), g: N = vec2(p.x.div(wide), p.y.div(high)), pic: N = (texture(rooms, cell.add(mix(q, q.clamp(vec2(0.1, 0.1), vec2(0.9, 0.94)), ground)).div(4)) as N).grad(g.dFdx().div(4).mul(soft).add(vec2(0.012, 0).mul(ground)), g.dFdy().div(4).mul(soft).add(vec2(0, 0.012).mul(ground))).rgb.mul(ground.mul(-0.25).add(1));
    const bays: N = floor(wide.div(2.3)).max(1), bay: N = wide.div(bays), inBay: N = mod(p.x, bay), rim: N = max(cover(min(inBay, bay.sub(inBay)), 0.03, wx), max(cover(abs(p.y.sub(2.4)), 0.025, wy), max(step(p.y, 0.14), step(high.sub(0.06), p.y)))), door: N = cover(abs(abs(inBay.sub(bay.mul(0.5))).sub(0.03)), 0.012, wx).mul(step(abs(floor(p.x.div(bay)).sub(floor(bays.mul(0.5)))), 0.5)).mul(step(p.y, 2.4));
    const steel: N = mix(vec3(0.24, 0.24, 0.245), vec3(0.05, 0.045, 0.04), step(0.5, fract(seed.mul(13.1)))).mul(lightOn(at, n).add(0.08)), sheen: N = float(1).sub(into).pow(4).mul(0.5).add(0.03);
    const open: N = mix(pic.mul(1.2).mul(sheen.oneMinus()).add(vec3(0.13, 0.11, 0.12).mul(sheen)), steel, max(rim, door));
    const old: N = map4(grime.wear, p.div(5).add(seed)).toVar(), slat: N = mix(sin(p.y.mul(Math.PI * 2 / 0.075)).mul(0.28).add(0.72), float(0.72), smoothstep(0.015, 0.04, wy)), grey: N = mix(vec3(0.34, 0.34, 0.33), vec3(0.3, 0.27, 0.21), step(0.5, fract(seed.mul(7.7)))).mul(slat).mul(old.y.mul(0.22).add(0.78)).mul(smoothstep(0, 0.7, p.y).mul(0.3).add(0.7)).mul(cover(min(inBay, bay.sub(inBay)), 0.05, wx).mul(0.35).add(1)).mul(cover(abs(p.y.sub(0.06)), 0.05, wy).mul(-0.6).add(1)).mul(step(cover(abs(p.y.sub(0.95)), 0.025, wy).mul(cover(abs(inBay.sub(bay.mul(0.5))), 0.09, wx)), 0.5).mul(0.7).add(0.3)).mul(lightOn(at, n));
    return hazed(mix(open, grey, step(k.w, -0.5)));
  })() as N;
  return m;
}

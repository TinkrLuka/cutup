import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, cross, dot, float, floor, fract, fwidth, max, min, mix, mod, normalWorldGeometry, normalize, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3 } from 'three/tsl';
import { LANE_WIDTH } from '../sim/road.ts';
import { wallLook } from './city.ts';
import type { Mirror } from './mirror.ts';
import { cover, grime, hash, hash1, hazed, inStreet, map4, night, partStart, single, type N } from './night.ts';
import type { SignSheet } from './signs.ts';
import { KERB, type StreetStuff } from './streetShape.ts';
import { asphalt, type Ground } from './surface.ts';

// How a street at ground level looks: road and pavement in one, shop windows, house walls. Its shapes are in streetShape.ts.

export const streetMaterials = (mirror: Mirror, sheet: SignSheet): Record<StreetStuff, THREE.Material> => ({ 'street-floor': floorLook(mirror), 'street-shop': shopLook(), 'street-wall': wallLook(sheet) });

/** Arrows and words painted on the road, white on black. Rows: arrows, speed, destination, "slow". One cell per lane. */
function writing(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 768; c.height = 2048;
  const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, 768, 2048); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif';
  const head = (x: number, y: number, turn: number, k = 1): void => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, k); g.beginPath(); g.moveTo(0, -80); g.lineTo(46, 20); g.lineTo(-46, 20); g.fill(); g.restore(); };
  const arrow = (col: number, ways: number[]): void => { const x = col * 256 + 128; g.fillRect(x - 13, 130, 26, 340); if (ways.includes(0)) head(x, 110, 0, 1.2); for (const s of ways) if (s) { g.fillRect(Math.min(x, x + s * 62), 236, 62, 40); head(x + s * 58, 256, s * Math.PI / 2, 1); } };
  arrow(0, [-1, 0]); arrow(1, [0]); arrow(2, [0, 1]);
  // tall letters, as they are painted for drivers who see them at a flat angle
  const word = (row: number, col: number, t: string, tall: number): void => { const n = [...t]; n.forEach((l, i) => { g.save(); g.translate(col * 256 + 128, row * 512 + 256 + (i - (n.length - 1) / 2) * tall); g.scale(1, tall / 214); g.font = `700 186px ${FONT}`; g.fillText(l, 0, 0); g.restore(); }); };
  for (let i = 0; i < 3; i++) { g.save(); g.translate(i * 256 + 128, 768); g.scale(1, 2.1); g.font = `700 190px ${FONT}`; g.fillText('40', 0, 0, 220); g.restore(); word(3, i, '徐行', 240); }
  word(2, 0, '駅前', 240); word(2, 1, '直進', 240); word(2, 2, '公園', 240);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

/** data.x: 0 road with lane lines, 1 zebra (y middle), 2 road with writing (y start, z row), 3 scramble (y middle, z half length, w half width), 4 pavement (uv.y: metres from the kerb), 5 side street (y middle, z half width, w its start), 6 bare road */
function floorLook(mirror: Mirror): THREE.Material {
  const k: N = attribute('data', 'vec4'), is = (n: number): N => step(abs(k.x.sub(n)), 0.5), words = writing();
  return asphalt(mirror, {
    lines: () => max(is(0), is(2)),
    ground: ({ at, wide, far, base, paint, slab, dry }: Ground) => {
      dry.assign(is(0).mul(k.w).mul(0.3));
      const s: N = at.x.sub(partStart).sub(k.y).toVar(), d: N = at.y, ws: N = max(fwidth(at.x), 0.0008), wd: N = max(fwidth(d), 0.0008);
      // bars that lie along the road, `gap` apart; `bar` is the middle of the bar this spot belongs to
      const bars = (v: N, gap: number, w: N): N => cover(abs(mod(v, gap).sub(gap / 2)), gap * 0.25, w), bar = (v: N, gap: number): N => floor(v.div(gap)).add(0.5).mul(gap);
      const D: N = d.add(40.5), mid: N = bar(D, 0.9).sub(40.5);
      const zebra: N = bars(D, 0.9, wd).mul(step(abs(mid), 5.6)).mul(is(1)).mul(cover(abs(s), 1.95, ws));
      // scramble: a band at each end, a band along each side street, and both diagonals, all of bars with square ends
      const L: N = k.z, W: N = k.w, D2: N = d.add(41.25), mid2: N = bar(D2, 1.1).sub(41.25), lean: N = L.sub(5).div(W.sub(1.5));
      const cross1: N = abs(s.sub(mid2.mul(lean))), cross2: N = abs(s.add(mid2.mul(lean))), along: N = bars(D2, 1.1, wd);
      const ends: N = cover(abs(abs(s).sub(L.sub(2.6))), 2.3, ws), cross0: N = max(cover(cross1, 3.4, ws), cover(cross2, 3.4, ws)).mul(cover(abs(s), L.sub(5.6), ws));
      const big: N = along.mul(max(ends, cross0)).mul(is(3));
      // the side street has its own bars, across the road: they pass quickly, so at speed they melt into an even grey
      const own: N = abs(d).sub(k.w), sideBars: N = mix(float(0.5), bars(at.x.sub(partStart).sub(k.y).add(40), 1.8, ws), single(1.8)).mul(cover(abs(own.sub(2.6)), 2, wd)).mul(is(5)).mul(step(abs(s), k.z.sub(0.5)));
      const sideLine: N = is(5).mul(cover(abs(s), 0.07, ws)).mul(step(7, own)).mul(step(0.5, fract(own.div(9)))).add(is(5).mul(cover(abs(own.sub(6.4)), 0.22, wd)).mul(step(0, s)));
      // writing and stop line
      const col: N = floor(d.div(LANE_WIDTH).add(1.5)).clamp(0, 2), inLane: N = d.div(LANE_WIDTH).add(1.5).sub(col).sub(0.5).mul(LANE_WIDTH / 2.7).add(0.5), v: N = float(1).sub(s.sub(1.2).div(8.2));
      const inside: N = step(abs(inLane.sub(0.5)), 0.49).mul(step(abs(v.sub(0.5)), 0.495)), mark: N = (texture(words, vec2(col.add(inLane.clamp(0.01, 0.99)).div(3), k.z.add(v.clamp(0.004, 0.996)).div(4))) as N).r.mul(inside).mul(is(2));
      const stop: N = is(2).mul(step(k.z, 0.5)).mul(cover(abs(s.sub(11.4)), 0.225, ws)).mul(step(abs(d), LANE_WIDTH * 1.5));
      const speed: N = is(2).mul(cover(abs(k.z.sub(1)), 0.5, float(0.01)));
      const wearOff: N = float(1).sub(smoothstep(0.45, 1, wide.w.mul(0.6).add(far.z.mul(0.35)).add(far.x.mul(0.15))).mul(0.7));
      const white: N = max(max(max(zebra, big), max(sideBars, sideLine.clamp(0, 1))), max(mark, stop)).mul(wearOff).toVar();
      base.assign(mix(base, mix(vec3(0.56, 0.55, 0.52), vec3(0.62, 0.36, 0.05), speed), white));
      // yellow line along the kerb: no stopping
      const curb: N = is(0).add(is(2)).mul(cover(abs(abs(d).sub(5.72)), 0.075, wd)).mul(wearOff).mul(smoothstep(0, 12, at.x.sub(night.street.x))).mul(smoothstep(0, 12, night.street.y.sub(at.x)));
      base.assign(mix(base, vec3(0.5, 0.31, 0.03), curb));
      // manhole covers: a ring, a cross pattern, a little sunken
      const cell: N = floor(at.x.div(19)), pick: N = hash1(cell.add(0.7)), hole: N = vec2(at.x.sub(cell.mul(19)).sub(pick.mul(12).add(3)), d.sub(floor(fract(pick.mul(7.7)).mul(3)).sub(1).mul(LANE_WIDTH)).sub(0.55)), r: N = hole.length(), wr: N = max(fwidth(r), 0.0008);
      const road: N = is(0).add(is(6)).add(is(2)), lid: N = cover(r, 0.33, wr).mul(road).mul(step(0.5, inStreet(at.x))), near: N = smoothstep(0.03, 0.006, wr);
      const iron: N = vec3(0.085, 0.08, 0.075).mul(mix(float(0.8), step(0.5, fract(hole.x.mul(11))).mul(step(0.5, fract(hole.y.mul(11)))).mul(0.8).add(0.55), near)).mul(mix(float(1), float(0.35), cover(abs(r.sub(0.29)), 0.012, wr)));
      base.assign(mix(base, iron, lid));
      paint.assign(max(paint, max(white.mul(speed.mul(-0.5).add(0.6)), curb.mul(0.3)))); // how much it throws your own headlamps back

      // pavement: kerb stone, slabs, yellow guiding strip
      const pave: N = is(4), run: N = uv().y, q: N = run.sub(KERB).toVar(), wq: N = max(fwidth(q), 0.0008);
      const tile: N = vec2(0.6, 0.6), id: N = floor(vec2(at.x, q).div(tile)), slow: N = single(0.6), px: N = smoothstep(0.35, 0.1, max(ws, wq)), seam: N = max(cover(abs(mod(q, 0.6).sub(0.3)).sub(0.3).abs(), 0.006, wq), cover(abs(mod(at.x, 0.6).sub(0.3)).sub(0.3).abs(), 0.006, ws).mul(slow));
      const shade: N = mix(float(0.5), hash(id.add(0.5)), slow.mul(px)), band: N = step(0.82, fract(at.x.div(8.5))).mul(single(8.5));
      const slabs: N = mix(vec3(0.17, 0.162, 0.15), vec3(0.1, 0.095, 0.092), band.mul(0.7)).mul(shade.mul(0.35).add(0.82)).mul(wide.y.mul(0.5).add(0.7)).mul(float(1).sub(seam.mul(0.6)));
      const knob: N = mix(float(0.6), smoothstep(0.034, 0.024, vec2(mod(at.x, 0.075).sub(0.0375), mod(q, 0.075).sub(0.0375)).length()), smoothstep(0.02, 0.006, max(ws, wq)).mul(slow)), guide: N = cover(abs(q.sub(1.35)), 0.15, wq);
      const stone: N = vec3(0.21, 0.205, 0.195).mul(wide.z.mul(0.4).add(0.75)), rim: N = cover(q, 0.18, wq).mul(step(0, q)).add(step(q, 0)).clamp(0, 1);
      const walk: N = mix(mix(slabs, vec3(0.42, 0.28, 0.035).mul(knob.mul(0.5).add(0.6)), guide), stone, rim);
      base.assign(mix(base, walk, pave)); paint.assign(paint.mul(pave.oneMinus())); slab.assign(pave.mul(0.9));
    },
  });
}

/** Lit shops behind glass at ground level. uv in metres, data: seed, width, height, style (0..1 picks what kind of shop). */
function shopLook(): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), p: N = uv().toVar(), x: N = p.x, y: N = p.y, wide: N = k.y, high: N = k.z, seed: N = k.x, style: N = k.w;
    const eye: N = normalize(positionWorld.sub(cameraPosition)), nor: N = normalWorldGeometry, right: N = normalize(cross(vec3(0, 1, 0), nor)), wx: N = max(fwidth(x), 0.0015), wy: N = max(fwidth(y), 0.0015);
    const into: N = max(dot(eye, nor).negate(), 0.03), dir: N = vec2(dot(eye, right), eye.y).div(into), deep: N = hash1(seed.add(0.1)).mul(3).add(3.2);
    const tx: N = dir.x.greaterThan(0).select(wide.sub(x), x).div(max(abs(dir.x), 1e-3)), ty: N = dir.y.greaterThan(0).select(high.add(0.35).sub(y), y).div(max(abs(dir.y), 1e-3)), t: N = min(min(tx, ty), deep).toVar(), hit: N = p.add(dir.mul(t)).toVar();
    const flat: N = step(ty, min(tx, deep)), top: N = flat.mul(step(0, dir.y)), under: N = flat.mul(step(dir.y, 0)), sideWall: N = step(tx, min(ty, deep));
    // four kinds: shop full of goods, bar with warm wood, clean boutique, closed shutter
    const bar: N = step(0.45, style).mul(step(style, 0.72)), chic: N = step(0.72, style).mul(step(style, 0.93)), shut: N = step(0.93, style);
    const u: N = mix(hit.x, t.add(17), sideWall), sort: N = hash1(seed.mul(3.3).add(0.21)), rack: N = mix(vec2(0.21, 0.42), vec2(0.37, 0.62), step(0.45, sort)), item: N = floor(vec2(u, hit.y).div(rack)), id: N = hash(item.add(seed.mul(61))), id2: N = fract(id.mul(57.3)), fw: N = max(fwidth(p.x), fwidth(p.y)).mul(t.mul(into).mul(0.12).add(1)), calm: N = max(smoothstep(0.07, 0.25, fw), single(1.26).oneMinus()).toVar(); // too small or passing too fast to see one by one
    const hue: N = mix(vec3(0.9, 0.22, 0.16), vec3(0.95, 0.75, 0.15), step(0.3, id)), hue2: N = mix(hue, vec3(0.2, 0.55, 0.85), step(0.55, id)), hue3: N = mix(hue2, vec3(0.9, 0.9, 0.86), step(0.72, id));
    const board: N = step(0.86, fract(hit.y.div(rack.y))), gapped: N = step(0.1, fract(u.div(rack.x))).mul(step(fract(hit.y.div(rack.y)), id2.mul(0.35).add(0.5)));
    const block: N = hash(vec2(floor(u.div(1.26)), item.y).add(seed.mul(23))), family: N = mix(mix(vec3(0.62, 0.5, 0.36), vec3(0.34, 0.45, 0.56), step(0.35, block)), mix(vec3(0.6, 0.58, 0.53), vec3(0.58, 0.27, 0.2), step(0.82, block)), step(0.62, block));
    const under1: N = mix(float(1), float(0.5), smoothstep(0.4, 0.86, fract(hit.y.div(rack.y)))), thing: N = mix(family, hue3, 0.45).mul(id2.mul(0.6).add(0.4)), label: N = step(abs(fract(hit.y.div(rack.y)).sub(0.3)), 0.07).mul(step(0.4, id2));
    const goods: N = mix(mix(vec3(0.11, 0.1, 0.09), mix(thing, vec3(0.8, 0.78, 0.72), label), gapped).mul(under1), vec3(0.62, 0.61, 0.58), board), tidy: N = smoothstep(0.25, 0.07, fwidth(p.y).mul(t.mul(into).mul(0.12).add(1))), goodsFar: N = mix(mix(vec3(0.27, 0.24, 0.2), family.mul(0.5).add(0.05), single(2.6)).mul(mix(float(1), under1.mul(1.25), tidy)), vec3(0.62, 0.61, 0.58), board.mul(tidy));
    // a third of them are game halls: rows of lit machines in a dark blue room
    const cab: N = u.div(1.05), one: N = hash1(floor(cab).add(seed.mul(19))), cx: N = abs(fract(cab).sub(0.5)), body: N = step(cx, 0.44).mul(step(hit.y, 2.05)), glow1: N = step(cx, 0.36).mul(step(1.02, hit.y)).mul(step(hit.y, 1.78)), toys: N = hash(floor(vec2(u, hit.y).div(0.13)).add(seed)).mul(step(hit.y, 1.36)).mul(calm.oneMinus());
    const tint: N = mix(mix(vec3(1, 0.25, 0.55), vec3(0.2, 0.7, 1), step(0.35, one)), vec3(1, 0.8, 0.25), step(0.72, one)), hall: N = mix(mix(vec3(0.07, 0.05, 0.16), tint.mul(0.45), body), mix(vec3(0.95, 0.93, 1), tint, 0.45).mul(toys.mul(-0.55).add(1)), glow1);
    const wood: N = mix(vec3(0.36, 0.17, 0.065), vec3(0.5, 0.27, 0.1), hash1(floor(u.div(0.9)).add(seed))).mul(mix(float(1), float(0.45), step(0.92, fract(hit.y.div(0.8))))), bottles: N = mix(wood, hue3.mul(0.8), gapped.mul(step(1.1, hit.y)).mul(step(hit.y, 1.9)).mul(calm.oneMinus()).mul(0.7));
    const tone: N = fract(seed.mul(13.7)), paintWall: N = mix(vec3(0.8, 0.78, 0.74), mix(vec3(0.12, 0.3, 0.36), vec3(0.6, 0.2, 0.26), step(0.5, tone)), step(0.4, fract(seed.mul(29)))), picture: N = step(abs(hit.x.sub(wide.mul(0.5))), wide.mul(0.17)).mul(step(abs(hit.y.sub(1.75)), 0.55)), rail: N = step(0.7, hit.y).mul(step(hit.y, hash1(floor(u.div(0.12)).add(seed.mul(7))).mul(0.25).add(1.55))), cloth: N = mix(vec3(0.1, 0.1, 0.13), mix(vec3(0.55, 0.5, 0.42), vec3(0.32, 0.12, 0.13), step(0.7, hash1(floor(u.div(0.12)).add(seed)))), step(0.4, hash1(floor(u.div(0.12)).add(seed)))), clean: N = mix(mix(paintWall, vec3(0.95, 0.93, 0.88), picture.mul(0.8)), mix(cloth, vec3(0.3, 0.26, 0.23), calm), rail.mul(step(0.22, fract(u.div(3.1)))));
    let room: N = mix(mix(mix(mix(goods, goodsFar, calm), mix(vec3(0.3, 0.26, 0.4).mul(step(hit.y, 2.05).mul(0.8).add(0.2)), hall, single(1.7)), step(0.7, sort)), bottles, bar), clean, chic);
    const floorTone: N = mix(vec3(0.5, 0.49, 0.46), vec3(0.2, 0.11, 0.06), bar);
    room = mix(room, floorTone, under);
    const strip: N = smoothstep(0.17, 0.11, abs(mod(hit.x.add(seed.mul(3)), 1.9).sub(0.95))).mul(bar.oneMinus());
    room = mix(room, vec3(0.55).add(strip.mul(5)), top);
    const lightTone: N = mix(mix(vec3(0.92, 0.97, 1), vec3(1, 0.86, 0.66), step(0.55, tone)), vec3(1, 0.76, 0.5), bar);
    room = room.mul(lightTone).mul(float(1).sub(t.div(deep).mul(0.22))).mul(mix(float(1.25), float(0.85), bar));
    // glass: frames every bay, door handles, a sill, and a poster or two at eye level
    const bays: N = max(floor(wide.div(2.3)), 1), bay: N = wide.div(bays), inBay: N = mod(x, bay), frame: N = max(cover(min(inBay, bay.sub(inBay)), 0.045, wx).mul(single(2.3).mul(0.7).add(0.3)), max(cover(abs(y.sub(2.35)), 0.035, wy), step(y, 0.22))), rim: N = max(step(high.sub(0.08), y), cover(min(x, wide.sub(x)), 0.12, wx));
    const b: N = floor(x.div(bay)), has: N = step(0.62, hash1(b.add(seed.mul(41)))), poster: N = has.mul(step(abs(inBay.sub(bay.mul(0.5))), 0.42)).mul(step(abs(y.sub(1.35)), 0.55)), sheet: N = mix(vec3(0.85, 0.15, 0.12), mix(vec3(0.95, 0.8, 0.2), vec3(0.15, 0.4, 0.75), step(0.66, hash1(b.add(seed.mul(9))))), step(0.33, hash1(b.add(seed.mul(9)))));
    const shiny: N = float(1).sub(into).pow(4).mul(0.35), glass: N = mix(room, sheet.mul(0.6), poster).mul(shiny.oneMinus()).add(shiny.mul(vec3(0.16, 0.12, 0.17)));
    const metal: N = mix(vec3(0.03), mix(vec3(0.07, 0.035, 0.018), vec3(0.2), chic), max(bar, chic));
    const open: N = mix(glass, metal, max(frame, rim));
    // shutter: steel slats that melt when they are too thin to see
    const slat: N = mix(sin(y.mul(Math.PI * 2 / 0.11)).mul(0.3).add(0.7), float(0.7), smoothstep(0.02, 0.05, wy)), grey: N = vec3(0.22, 0.215, 0.21).mul(slat).mul(map4(grime.wear, p.div(5).add(seed)).y.mul(0.5).add(0.6)).mul(vec3(0.5, 0.42, 0.52));
    return hazed(mix(open, grey, shut));
  })() as N;
  return m;
}


import * as THREE from 'three/webgpu';
import { Fn, If, abs, attribute, cameraPosition, clamp, cos, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, mod, normalize, normalWorldGeometry, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } from 'three/tsl';
import { indoors } from './photos.ts';
import { cover, grime, hash, hash1, hazed, lampLight, map4, night, roadPlace, type N } from './night.ts';

// Buildings around the route. Walls are plain boxes; windows, the rooms behind them, balconies and stains are
// worked out per pixel. Kinds: 0 flats with open corridors, 1 offices, 2 small tiled blocks, 3 far towers.

export function advert(t: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const i: N = attribute('info', 'vec4'), u: N = attribute('uv', 'vec2');
    const c: N = (texture(t, u) as N).rgb;
    // tubes behind the plastic: uneven, a little darker at the rim
    const tubes: N = sin(u.y.mul(1400)).mul(0.03).add(0.97), old: N = map4(grime.wear, u.mul(3)).w.mul(0.25).add(0.8);
    return hazed(c.mul(0.92).add(0.012).mul(i.y).mul(1.05).mul(tubes).mul(old));
  })() as N;
  return m;
}

export function facade(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => {
    const info: N = attribute('info', 'vec4') as N, seed: N = floor(info.x.mul(4096).add(0.5)).div(4096), kind: N = info.y, fh: N = info.z, wide: N = info.w, uv: N = attribute('uv', 'vec2').toVar();
    const nor: N = normalWorldGeometry, own: N = attribute('place', 'vec3'), at: N = roadPlace(), tint: N = attribute('tint', 'vec3');
    const toEye: N = cameraPosition.sub(positionWorld), dist: N = toEye.length(), eye: N = toEye.div(dist);
    const roof: N = step(8.5, kind), plain: N = step(6.5, kind);
    const wu: N = max(fwidth(uv.x), 0.002), wv: N = max(fwidth(uv.y), 0.002);
    const a: N = map4(grime.concrete, vec2(uv.x, uv.y.negate()).div(6).add(seed)).toVar(), b: N = map4(grime.wear, uv.div(19).add(seed.mul(7))).toVar();

    // light on the wall: street glow from below, sky glow from above, and the lamps of the raised road
    const glowUp: N = exp(positionWorld.y.max(0).mul(-0.06)).mul(0.24).add(0.012);
    const side3: N = vec3(nor.x, nor.z, nor.y); void side3;
    const toRoad: N = vec3(0, at.y.greaterThan(0).select(float(-0.96), float(0.96)), 0.28);
    const lamps: N = vec3(0).toVar();
    If(own.x.greaterThan(-5000), () => { lamps.assign(lampLight(at, mix(attribute('lean', 'vec3') as N, normalize(toRoad), 0.12))); });
    const light: N = vec3(1, 0.72, 0.47).mul(glowUp).add(vec3(0.016, 0.0155, 0.021)).add(lamps).toVar();

    const tiles: N = max(cover(abs(mod(uv.x, 0.24).sub(0.12)), 0.006, wu), cover(abs(mod(uv.y, 0.07).sub(0.035)), 0.004, wv)).mul(smoothstep(0.05, 0.01, wv));
    let wall: N = tint.mul(a.x.mul(0.35).add(b.y.mul(0.3)).add(0.55)).mul(float(1).sub(smoothstep(0.45, 1, a.y.mul(0.5).add(b.z.mul(0.6))).mul(fract(seed.mul(17)).mul(0.55))));
    wall = wall.mul(float(1).sub(tiles.mul(kind.greaterThan(1.5).select(float(0.35), float(0)))));

    // roof machines: grilles, seams and a round fan
    const box: N = step(6.5, kind).mul(step(kind, 7.5)), slat: N = smoothstep(0.3, 0.7, abs(fract(uv.y.mul(16)).sub(0.5)).mul(2));
    const slats: N = mix(slat, float(0.5), smoothstep(0.02, 0.06, wv));
    wall = mix(wall, vec3(0.2, 0.205, 0.2).mul(slats.mul(0.75).add(0.2)).mul(b.y.mul(0.6).add(0.4)), box);
    wall = wall.mul(mix(float(1), float(0.62), step(7.5, kind).mul(step(kind, 8.5))));
    // the underside of a building across the street: metal panels, dark joints, a round lamp in every sixth
    const soffit: N = step(7.5, kind).mul(step(kind, 8.5)).mul(step(nor.y, -0.5)), pan: N = vec2(1.8, 0.9), pc: N = floor(uv.div(pan)), pf: N = uv.sub(pc.mul(pan)), pj: N = max(cover(min(pf.x, pan.x.sub(pf.x)), 0.008, wu), cover(min(pf.y, pan.y.sub(pf.y)), 0.008, wv)), pw: N = max(wu, wv);
    const round: N = step(abs(mod(pc.x, 3).sub(1)), 0.5).mul(step(abs(mod(pc.y, 5).sub(2)), 0.5)), br: N = pf.sub(pan.mul(0.5)).length();
    wall = mix(wall, vec3(0.42, 0.41, 0.39).mul(hash1(pc.x.mul(7.1).add(pc.y.mul(3.7))).mul(0.12).add(0.88)).mul(b.y.mul(0.25).add(0.8)).mul(float(1).sub(pj.mul(0.7))), soffit);
    const downlight: N = vec3(1, 0.9, 0.75).mul(smoothstep(0.11, float(0.09).sub(pw), br).mul(5).add(exp(br.mul(-3.2)).mul(0.1))).mul(round).mul(soffit);
    wall = mix(wall, vec3(0.6, 0.63, 0.68), smoothstep(0.5, 0.9, nor.y).mul(night.snow));

    // window grid
    const cw: N = kind.lessThan(0.5).select(float(5.6), kind.lessThan(1.5).select(float(1.5).add(fract(seed.mul(31)).mul(1.6)), kind.lessThan(2.5).select(float(3.2), float(1.7))));
    const cols: N = max(floor(wide.div(cw)), 1), step1: N = wide.div(cols), col: N = floor(uv.x.div(step1)), row: N = floor(uv.y.div(fh));
    const x: N = uv.x.sub(col.mul(step1)), y: N = uv.y.sub(row.mul(fh));
    const wx: N = kind.lessThan(0.5).select(float(0.3), kind.lessThan(1.5).select(float(0.07), kind.lessThan(2.5).select(float(0.85), float(0.1))));
    const y0: N = kind.lessThan(0.5).select(float(0.05), kind.greaterThan(2.5).select(float(0.5), float(0.95))), y1: N = fh.sub(kind.lessThan(0.5).select(float(0.75), float(0.55)));
    const ox: N = min(x.sub(wx), step1.sub(wx).sub(x)), oy: N = min(y.sub(y0), y1.sub(y));
    const hole: N = clamp(ox.div(wu).add(0.5), 0, 1).mul(clamp(oy.div(wv).add(0.5), 0, 1)).mul(float(1).sub(plain));
    // the glass sits a hand deep in the wall: looked at from the side one sees the cut edge first
    const across: N = normalize(cross(vec3(0, 1, 0), nor)), rx: N = dot(eye.negate(), across), ry: N = eye.y.negate(), rz: N = max(dot(eye, nor), 0.02), dir: N = vec2(rx, ry).div(rz);
    const set: N = kind.lessThan(0.5).select(float(0), kind.lessThan(1.5).select(float(0.09), float(0.15))).mul(smoothstep(0.12, 0.05, wu)), xi: N = x.add(dir.x.mul(set)), yi: N = y.add(dir.y.mul(set)), ix: N = min(xi.sub(wx), step1.sub(wx).sub(xi)), iy: N = min(yi.sub(y0), y1.sub(yi));
    const glass: N = clamp(ix.div(wu).add(0.5), 0, 1).mul(clamp(iy.div(wv).add(0.5), 0, 1)), cutEdge: N = yi.lessThan(y0).select(float(1.15), yi.greaterThan(y1).select(float(0.3), float(0.6)));
    const frame: N = float(1).sub(smoothstep(0.035, 0.05, min(min(ix, iy), abs(xi.sub(step1.mul(0.5))).add(kind.lessThan(2.5).select(float(0), float(9))))));

    // who is home
    const id: N = hash(vec2(col.add(seed.mul(91)), row.add(seed.mul(53)))), id2: N = fract(id.mul(97.3)), id3: N = fract(id.mul(531.7));
    const floorOn: N = hash1(row.add(seed.mul(211)));
    const much: N = kind.lessThan(0.5).select(float(0.42), kind.lessThan(1.5).select(floorOn.greaterThan(0.72).select(float(0.8), float(0.1)), kind.lessThan(2.5).select(float(0.3), floorOn.greaterThan(0.6).select(float(0.7), float(0.12)))));
    const on: N = step(id, much);

    // the room behind the glass: follow the view ray to its back wall, side walls, floor or ceiling
    // rooms as wide as the office floor allows; in a block of flats every window has its own
    const q: N = vec2(xi, yi), shared: N = kind.greaterThan(0.5).and(kind.lessThan(1.5)).or(kind.greaterThan(2.5)), hall: N = floor(uv.x.div(6)), own1: N = shared.select(hash(vec2(hall.add(seed.mul(91)), row.add(seed.mul(53)))), id), work: N = kind.greaterThan(0.5).and(kind.lessThan(1.5)).or(kind.greaterThan(2.5).and(seed.lessThan(0.5)));
    const inRoom: N = shared.select(mod(uv.x.add(dir.x.mul(set)), 6), xi.add(id3.mul(float(6).sub(step1).max(0)))), which: N = work.select(step(0.7, own1), step(0.55, fract(own1.mul(13.7))).add(2));
    const room: N = indoors(vec2(inRoom, yi.sub(0.05).max(0.01)), fh.sub(0.15), dir, uv, which);
    const warm: N = kind.lessThan(0.5).select(mix(vec3(1, 0.7, 0.4), vec3(1, 0.86, 0.68), id2), mix(vec3(0.86, 0.95, 1), vec3(1, 0.9, 0.74), step(0.62, id2)));
    // curtains and blinds
    // offices let blinds down to any height, flats draw their curtains or leave a gap
    const down: N = step(y1.sub(fract(id.mul(977)).mul(1.5).mul(step(0.35, id3)).mul(y1.sub(y0))), y), part: N = step(abs(x.sub(step1.mul(fract(id.mul(613))))), 0.35);
    const drawn: N = kind.greaterThan(0.5).and(kind.lessThan(1.5)).select(down, step(0.35, id3).mul(float(1).sub(part.mul(step(0.7, id2)))));
    // cloth hangs in pleats and is lit from behind, brightest near the lamp; blinds are thin slats
    const office: N = step(0.5, kind).mul(step(kind, 1.5)), close: N = smoothstep(0.05, 0.015, wu), swing: N = xi.mul(id3.mul(16).add(26)).add(sin(xi.mul(5).add(id.mul(20))).mul(1.8)), pleat: N = mix(float(0.7), abs(sin(swing)).pow(0.7).mul(0.55).add(0.38).add(sin(swing.mul(2.7)).mul(0.06)), close);
    const slats1: N = mix(float(0.72), smoothstep(0.12, 0.4, fract(yi.mul(14))).mul(0.5).add(0.42), smoothstep(0.03, 0.01, wv)), fold: N = mix(pleat, slats1, office);
    const bulb: N = vec2(step1.mul(id3.mul(0.5).add(0.25)), fh.sub(0.7)), spot: N = exp(q.sub(bulb).length().pow(1.5).mul(-0.42)).mul(1.15).add(0.2);
    const dyed: N = mix(mix(vec3(0.56, 0.47, 0.35), vec3(0.4, 0.45, 0.4), step(0.45, id2)), mix(vec3(0.5, 0.33, 0.25), vec3(0.34, 0.4, 0.5), step(0.86, id2)), step(0.72, id2)), cloth: N = mix(dyed, vec3(0.55, 0.55, 0.52), office).mul(fold), lace: N = step(0.62, id3).mul(office.oneMinus());
    const far: N = smoothstep(0.35, 1.2, wu); // a window only a pixel or two wide: use its average
    const inner: N = mix(mix(room, mix(cloth.mul(spot).mul(1.05), mix(room.mul(0.8), vec3(0.5, 0.5, 0.47).mul(pleat).mul(spot), 0.62), lace).mul(warm), drawn), vec3(0.36, 0.34, 0.3).mul(warm), far).mul(fract(id.mul(389)).pow(2.4).mul(2.7).add(0.14)).mul(1.1);
    // dark glass mirrors the orange city glow
    const rr: N = vec3(eye.negate()).add(nor.mul(rz.mul(2))), az: N = rr.x.atan(rr.z).mul(70), el: N = rr.y.mul(95), cell2: N = hash(vec2(floor(az), floor(el)));
    const others: N = step(0.86, cell2).mul(smoothstep(0.5, 0.3, abs(fract(az).sub(0.5)))).mul(smoothstep(0.5, 0.25, abs(fract(el).sub(0.5)))).mul(smoothstep(0.42, 0.1, rr.y)).mul(smoothstep(0.4, 0.05, wu)).mul(vec3(1, 0.85, 0.62)).mul(cell2.sub(0.86).mul(0.9));
    const refl: N = mix(vec3(0.016, 0.018, 0.026), vec3(0.075, 0.053, 0.04), smoothstep(0.35, -0.2, rr.y)).add(others.mul(0)).mul(float(1).sub(rz).pow(3).mul(1.6).add(0.35)).mul(id2.mul(0.7).add(0.6));
    // nobody home or asleep: the street light still finds the curtains behind the glass
    const asleep: N = refl.add(cloth.mul(light).mul(drawn).mul(0.34)), bar: N = mix(vec3(0.3, 0.3, 0.29), vec3(0.09, 0.08, 0.07), step(0.5, fract(seed.mul(63)))).mul(light);
    const pane: N = mix(mix(asleep, inner, on.mul(0.94)).add(refl.mul(0.4)), bar.add(inner.mul(on).mul(0.06)), frame.mul(0.94));

    // flats: an open corridor on every floor with a parapet, a lamp per door
    const flat: N = step(kind, 0.5);
    const rail: N = step(y, 1.15).mul(step(0.12, y)), slab: N = step(fh.sub(0.28), y);
    const tube: N = exp(x.sub(step1.mul(0.5)).pow(2).mul(-0.32)).mul(smoothstep(0.2, 2.5, y)).mul(step(0.12, id2)).mul(0.5).add(0.02);
    const corridorTone: N = fract(seed.mul(77)).greaterThan(0.5).select(vec3(0.86, 0.95, 0.9), vec3(1, 0.8, 0.55));
    const recess: N = mix(vec3(0.3, 0.29, 0.27).mul(tube).mul(corridorTone), pane.mul(0.8), hole.mul(0.55).mul(step(0.62, id3)));
    const door: N = cover(abs(x.sub(step1.mul(0.24))), 0.45, wu).mul(step(y, 2.1));
    const deepWall: N = mix(recess, vec3(0.1, 0.09, 0.09).mul(tube).mul(corridorTone), door);
    const bars: N = fract(seed.mul(41)).greaterThan(0.55).select(mix(cover(abs(mod(x, 0.13).sub(0.065)), 0.016, wu), float(0.3), smoothstep(0.04, 0.12, wu)), float(1));
    const flats: N = mix(deepWall, wall.mul(light).add(wall.mul(tube).mul(0.05)), max(rail.mul(bars), slab));

    const sill: N = kind.greaterThan(1.5).select(float(1), float(0)).mul(step(kind, 2.5)).mul(cover(abs(y.sub(y0).add(0.035)), 0.035, wv)).mul(step(wx.sub(0.06), min(x, step1.sub(x)))).mul(smoothstep(0.1, 0.04, wv)), drip: N = kind.greaterThan(1.5).select(float(1), float(0)).mul(step(kind, 2.5)).mul(smoothstep(0.75, 0, y0.sub(0.07).sub(y))).mul(step(y, y0.sub(0.07))).mul(smoothstep(0.1, 0, abs(ox))).mul(b.x.mul(0.6).add(0.25));
    const grid: N = mix(wall.mul(light).mul(sill.mul(0.45).add(1)).mul(drip.mul(-0.55).add(1)), mix(wall.mul(light).mul(cutEdge), pane, glass), hole);
    let col1: N = mix(mix(grid, flats, flat.mul(float(1).sub(plain))), wall.mul(light).add(downlight), plain);
    // roofs are dark, with the glow of the streets on their edges
    col1 = mix(col1, mix(vec3(0.05, 0.05, 0.052), vec3(0.6, 0.63, 0.68), night.snow).mul(light.add(0.012)).mul(b.y.add(0.4)), roof);
    // tall towers: red aircraft lamps are separate; here a soft dark top
    return hazed(col1);
  })() as N;
  void cos; void night;
  return m;
}

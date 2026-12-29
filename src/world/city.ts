import * as THREE from 'three/webgpu';
import { Fn, If, abs, attribute, cameraPosition, clamp, cos, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, mod, normalize, normalWorldGeometry, positionWorld, sin, smoothstep, step, texture, vec2, vec3 } from 'three/tsl';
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
    const light: N = vec3(1, 0.72, 0.47).mul(glowUp).add(vec3(0.007, 0.008, 0.013)).add(lamps).toVar();

    const tiles: N = max(cover(abs(mod(uv.x, 0.24).sub(0.12)), 0.006, wu), cover(abs(mod(uv.y, 0.07).sub(0.035)), 0.004, wv)).mul(smoothstep(0.05, 0.01, wv));
    let wall: N = tint.mul(a.x.mul(0.35).add(b.y.mul(0.3)).add(0.55)).mul(float(1).sub(smoothstep(0.45, 1, a.y.mul(0.5).add(b.z.mul(0.6))).mul(fract(seed.mul(17)).mul(0.55))));
    wall = wall.mul(float(1).sub(tiles.mul(kind.greaterThan(1.5).select(float(0.35), float(0)))));

    // roof machines: grilles, seams and a round fan
    const box: N = step(6.5, kind).mul(step(kind, 7.5)), slat: N = smoothstep(0.3, 0.7, abs(fract(uv.y.mul(16)).sub(0.5)).mul(2));
    const slats: N = mix(slat, float(0.5), smoothstep(0.02, 0.06, wv));
    wall = mix(wall, vec3(0.2, 0.205, 0.2).mul(slats.mul(0.75).add(0.2)).mul(b.y.mul(0.6).add(0.4)), box);
    wall = wall.mul(mix(float(1), float(0.62), step(7.5, kind).mul(step(kind, 8.5))));
    wall = mix(wall, vec3(0.6, 0.63, 0.68), smoothstep(0.5, 0.9, nor.y).mul(night.snow));

    // window grid
    const cw: N = kind.lessThan(0.5).select(float(5.6), kind.lessThan(1.5).select(float(1.5).add(fract(seed.mul(31)).mul(1.6)), kind.lessThan(2.5).select(float(3.2), float(1.7))));
    const cols: N = max(floor(wide.div(cw)), 1), step1: N = wide.div(cols), col: N = floor(uv.x.div(step1)), row: N = floor(uv.y.div(fh));
    const x: N = uv.x.sub(col.mul(step1)), y: N = uv.y.sub(row.mul(fh));
    const wx: N = kind.lessThan(0.5).select(float(0.3), kind.lessThan(1.5).select(float(0.07), kind.lessThan(2.5).select(float(0.85), float(0.1))));
    const y0: N = kind.lessThan(0.5).select(float(0.05), kind.greaterThan(2.5).select(float(0.5), float(0.95))), y1: N = fh.sub(kind.lessThan(0.5).select(float(0.75), float(0.55)));
    const ox: N = min(x.sub(wx), step1.sub(wx).sub(x)), oy: N = min(y.sub(y0), y1.sub(y));
    const hole: N = clamp(ox.div(wu).add(0.5), 0, 1).mul(clamp(oy.div(wv).add(0.5), 0, 1)).mul(float(1).sub(plain));
    const frame: N = float(1).sub(smoothstep(0.035, 0.05, min(min(ox, oy), abs(x.sub(step1.mul(0.5))).add(kind.lessThan(2.5).select(float(0), float(9))))));

    // who is home
    const id: N = hash(vec2(col.add(seed.mul(91)), row.add(seed.mul(53)))), id2: N = fract(id.mul(97.3)), id3: N = fract(id.mul(531.7));
    const floorOn: N = hash1(row.add(seed.mul(211)));
    const much: N = kind.lessThan(0.5).select(float(0.42), kind.lessThan(1.5).select(floorOn.greaterThan(0.72).select(float(0.8), float(0.1)), kind.lessThan(2.5).select(float(0.3), floorOn.greaterThan(0.6).select(float(0.7), float(0.12)))));
    const on: N = step(id, much);

    // the room behind the glass: follow the view ray to its back wall, side walls, floor or ceiling
    const across: N = normalize(cross(vec3(0, 1, 0), nor)), rx: N = dot(eye.negate(), across), ry: N = eye.y.negate(), rz: N = max(dot(eye, nor), 0.02);
    const deep: N = float(4.2);
    const q: N = vec2(x, y), dir: N = vec2(rx, ry).div(rz);
    const tx: N = dir.x.greaterThan(0).select(step1.sub(q.x), q.x).div(max(abs(dir.x), 1e-3)), ty: N = dir.y.greaterThan(0).select(fh.sub(0.3).sub(q.y), q.y).div(max(abs(dir.y), 1e-3));
    const t: N = min(min(tx, ty), deep), hit0: N = q.add(dir.mul(t)), hit: N = vec2(clamp(hit0.x, 0.03, step1.sub(0.03)), hit0.y);
    const ceil: N = step(ty, min(tx, deep)).mul(step(0, dir.y)), ground: N = step(ty, min(tx, deep)).mul(step(dir.y, 0));
    const strip: N = smoothstep(0.16, 0.1, abs(mod(t, 1.9).sub(0.95))).mul(ceil).mul(kind.lessThan(0.5).select(float(0), float(1)));
    const shelf: N = hash(vec2(floor(hit.x.mul(1.3)), 3).add(id.mul(77)));
    // furniture: darker lumps along the back wall, taller here and shorter there
    const tall: N = hash1(floor(hit.x.mul(1.3)).add(id.mul(77))).mul(1.5).add(0.5), lump: N = smoothstep(tall.add(0.05), tall.sub(0.05), hit.y).mul(float(1).sub(ceil));
    let room: N = mix(vec3(0.34, 0.32, 0.28), vec3(0.11, 0.09, 0.07).mul(shelf.mul(0.5).add(0.6)), lump);
    room = room.mul(float(1).sub(ground.mul(0.6))).mul(float(1).sub(t.div(deep).mul(0.35))).add(strip.mul(14));
    const warm: N = kind.lessThan(0.5).select(mix(vec3(1, 0.7, 0.4), vec3(1, 0.86, 0.68), id2), mix(vec3(0.86, 0.95, 1), vec3(1, 0.9, 0.74), step(0.62, id2)));
    // curtains and blinds
    // offices let blinds down to any height, flats draw their curtains or leave a gap
    const down: N = step(y1.sub(fract(id.mul(977)).mul(1.5).mul(step(0.35, id3)).mul(y1.sub(y0))), y), part: N = step(abs(x.sub(step1.mul(fract(id.mul(613))))), 0.35);
    const drawn: N = kind.greaterThan(0.5).and(kind.lessThan(1.5)).select(down, step(0.35, id3).mul(float(1).sub(part.mul(step(0.7, id2)))));
    const fold: N = sin(x.mul(id3.mul(30).add(24)).add(sin(x.mul(9).add(id.mul(20))).mul(1.6))).mul(0.07).add(0.8).mul(mix(float(0.55), float(1), smoothstep(0, 2.2, y)));
    const cloth: N = mix(vec3(0.5, 0.42, 0.33), vec3(0.42, 0.44, 0.4), id2).mul(fold);
    const far: N = smoothstep(0.35, 1.2, wu); // a window only a pixel or two wide: use its average
    const inner: N = mix(mix(room, cloth.mul(0.7), drawn), vec3(0.36, 0.34, 0.3), far).mul(warm).mul(fract(id.mul(389)).pow(2.4).mul(2.7).add(0.14)).mul(1.1);
    // dark glass mirrors the orange city glow
    const rr: N = vec3(eye.negate()).add(nor.mul(rz.mul(2))), az: N = rr.x.atan(rr.z).mul(70), el: N = rr.y.mul(95), cell2: N = hash(vec2(floor(az), floor(el)));
    const others: N = step(0.86, cell2).mul(smoothstep(0.5, 0.3, abs(fract(az).sub(0.5)))).mul(smoothstep(0.5, 0.25, abs(fract(el).sub(0.5)))).mul(smoothstep(0.42, 0.1, rr.y)).mul(smoothstep(0.4, 0.05, wu)).mul(vec3(1, 0.85, 0.62)).mul(cell2.sub(0.86).mul(0.9));
    const refl: N = mix(vec3(0.016, 0.018, 0.026), vec3(0.075, 0.053, 0.04), smoothstep(0.35, -0.2, rr.y)).add(others.mul(0)).mul(float(1).sub(rz).pow(3).mul(1.6).add(0.35)).mul(id2.mul(0.7).add(0.6));
    const pane: N = mix(refl, inner, on.mul(0.94)).add(refl.mul(0.4)).mul(float(1).sub(frame.mul(0.88)));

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

    const grid: N = mix(wall.mul(light), pane, hole);
    let col1: N = mix(mix(grid, flats, flat.mul(float(1).sub(plain))), wall.mul(light), plain);
    // roofs are dark, with the glow of the streets on their edges
    col1 = mix(col1, mix(vec3(0.05, 0.05, 0.052), vec3(0.6, 0.63, 0.68), night.snow).mul(light.add(0.012)).mul(b.y.add(0.4)), roof);
    // tall towers: red aircraft lamps are separate; here a soft dark top
    return hazed(col1);
  })() as N;
  void cos; void night;
  return m;
}

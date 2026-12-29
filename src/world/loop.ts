import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, exp, float, floor, fract, fwidth, max, mix, positionLocal, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } from 'three/tsl';
import { carLight, cover, grime, hash1, hazed, lampLight, map4, night, roadNormal, roadPlace, type N } from './night.ts';
import { windingSigns } from './windingSigns.ts';

// What the winding places are made of. Their shapes are in loopShape.ts and passShape.ts.

// ---- materials, made once and shared -------------------------------------------------------------------------

/** Surfaces whose light was worked out beforehand. data: light r g b, kind (0 concrete, 1 painted steel, 2 black, 3 a road with lines, 4 a wall of rough stones, 5 red lacquer). */
export function baked(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const at: N = attribute('place', 'vec3'), n: N = roadNormal(), k: N = attribute('data', 'vec4'), kind: N = k.w, flat: N = smoothstep(0.6, 0.9, abs(n.z)), across: N = smoothstep(0.6, 0.9, abs(n.x));
    const p: N = mix(vec2(mix(at.x, at.y, across), at.z), at.xy, flat).toVar(), a: N = map4(grime.concrete, p.mul(vec2(1, -1)).div(5)).toVar(), b: N = map4(grime.wear, p.div(11)).toVar();
    const seam: N = cover(abs(fract(p.x.div(10)).sub(0.5)).mul(10), 0.014, max(fwidth(p.x), 0.001)).oneMinus().mul(0.3).add(0.7);
    const conc: N = mix(vec3(0.2, 0.193, 0.18), vec3(0.36, 0.35, 0.325), a.x.mul(0.7).add(b.y.mul(0.35))).mul(smoothstep(0.3, 1, a.y.mul(0.6).add(b.z.mul(0.5))).mul(-0.5).add(1)).mul(seam);
    const steel: N = vec3(0.16, 0.225, 0.235).mul(b.y.mul(0.5).add(0.7)).mul(smoothstep(0.75, 0.95, b.w.mul(0.5).add(b.z.mul(0.55))).mul(-0.5).add(1));
    const wide: N = max(fwidth(at.y), 0.001), dash: N = step(fract(at.x.div(15)), 0.4), lines: N = max(cover(abs(at.y), 0.08, wide), cover(abs(abs(at.y).sub(3.9)), 0.08, wide).mul(mix(dash, 1, 1)));
    const road: N = mix(vec3(0.07, 0.07, 0.072).mul(b.y.mul(0.6).add(0.6)), vec3(0.5, 0.49, 0.45), lines.mul(0.8));
    // rough stones in crooked rows, moss in the joints
    const row: N = floor(p.y.div(0.52)), sx: N = p.x.div(0.78).add(hash1(row.add(0.7)).mul(3)), cell: N = floor(sx), own: N = hash1(cell.add(row.mul(17.3))), bent: N = b.xy.sub(0.5).mul(0.16), fx: N = abs(fract(sx.add(bent.x)).sub(0.5)), fy: N = abs(fract(p.y.div(0.52).add(bent.y)).sub(0.5)), seen: N = smoothstep(0.35, 0.1, max(fwidth(p.x), fwidth(p.y)));
    const gap: N = max(smoothstep(0.42, 0.5, fx), smoothstep(0.39, 0.5, fy)).mul(seen), stone: N = mix(vec3(0.21, 0.205, 0.19).mul(mix(float(0.75), own.mul(0.8).add(0.4), seen)).mul(a.x.mul(0.6).add(0.6)), vec3(0.035, 0.045, 0.022), gap.mul(0.85).add(smoothstep(0.62, 0.9, b.y).mul(0.5)).min(1));
    const c0: N = mix(mix(mix(conc, steel, step(0.5, kind)), vec3(0.04, 0.042, 0.046), step(1.5, kind)), road, step(2.5, kind)), c: N = mix(mix(c0, stone, step(3.5, kind)), vec3(0.5, 0.05, 0.025).mul(b.y.mul(0.4).add(0.7)), step(4.5, kind));
    return hazed(c.mul(k.xyz));
  })() as N;
  return m;
}

/** Boards and lines that shine. data: kind, colour, shift, strength. */
export function lit(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), sheet = windingSigns();
  m.colorNode = Fn(() => {
    const k: N = attribute('data', 'vec4'), u: N = uv(), at: N = roadPlace(), tone: N = k.y, wx: N = max(fwidth(u.x), 0.0005), wy: N = max(fwidth(u.y), 0.0005);
    const col: N = mix(mix(mix(mix(vec3(1, 0.5, 0.06), vec3(1, 0.07, 0.03), step(0.5, tone)), vec3(1, 0.93, 0.82), step(1.5, tone)), vec3(0.1, 0.75, 1), step(2.5, tone)), vec3(1, 0.1, 0.55), step(3.5, tone));
    // two fat arrow heads on a black plate. Light runs along the bend, slowly
    const q: N = fract(u.x.mul(2)), slant: N = abs(u.y.sub(0.5)).mul(0.62), off: N = abs(q.add(slant).sub(0.62)), pix: N = wx.mul(2).add(wy.mul(0.62)), head: N = cover(off, 0.17, pix), inside: N = cover(abs(u.y.sub(0.5)), 0.42, wy);
    const run: N = sin(at.x.mul(0.09).sub(night.time.mul(3.4))).mul(0.3).add(0.75), rim: N = max(cover(abs(abs(u.y.sub(0.5)).sub(0.475)), 0.012, wy), cover(abs(abs(u.x.sub(0.5)).sub(0.488)), 0.006, wx)).mul(0.35);
    const arrow: N = col.mul(head.mul(inside).mul(run).add(rim)).add(vec3(0.006));
    // a tube of light in the middle of its strip, never thinner than a pixel, and paler instead
    const line: N = col.mul(cover(abs(u.y.sub(0.15)), 0.035, wy)).add(col.mul(exp(abs(u.y.sub(0.15)).mul(-26))).mul(0.12));
    const pic: N = (texture(sheet, u) as N).rgb, boost: N = night.mirrored.mul(3).add(1);
    return hazed(mix(mix(arrow, line, step(0.5, k.x)), pic, step(1.5, k.x)).mul(k.w).mul(mix(boost, float(1), step(1.5, k.x))));
  })() as N;
  return m;
}

/** Paint on top of the asphalt. data: kind, middle of its lane, first and last metre. 0 red surface, 1 zigzags at both sides of a lane, 2 words. */
export function paint(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), sheet = windingSigns();
  m.colorNode = Fn(() => {
    const at: N = roadPlace().toVar(), own: N = attribute('place', 'vec3'), k: N = attribute('data', 'vec4'), d: N = at.y.sub(k.y), wd: N = max(fwidth(d), 0.001), ws: N = max(fwidth(at.x), 0.001);
    const w: N = map4(grime.wear, vec2(at.y, at.x).div(9)).toVar(), s1: N = map4(grime.asphalt, vec2(at.y, at.x).div(1.2)).toVar(), worn: N = smoothstep(0.35, 1, w.w.mul(0.55).add(w.y.mul(0.35)).add(float(1).sub(s1.z).mul(0.35)));
    const ends: N = smoothstep(0, 0.4, own.x.sub(k.z)).mul(smoothstep(0, 0.4, k.w.sub(own.x)));
    const red: N = smoothstep(0, wd.add(0.04), float(1.52).sub(abs(d))).mul(ends);
    const wave: N = abs(fract(at.x.div(8.5)).sub(0.5)).mul(4).sub(1), zig: N = cover(abs(d.sub(wave.mul(1.05))), 0.13, wd.add(ws.mul(0.5))).mul(ends);
    const word: N = (texture(sheet, uv()) as N).r;
    const isRed: N = step(k.x, 0.5), much: N = mix(mix(word, zig, step(k.x, 1.5)), red, isRed).mul(worn.mul(-0.75).add(1));
    const cars: N = carLight(at, vec3(0, 0, 1)).toVar(), light: N = lampLight(at, vec3(0, 0, 1)).add(cars.xyz).add(vec3(0.011, 0.011, 0.015)).mul(cars.w);
    const c: N = mix(vec3(0.46, 0.45, 0.42), vec3(0.24, 0.036, 0.022).mul(s1.w.mul(0.5).add(0.7)), isRed);
    return vec4(hazed(c.mul(light)), much.mul(mix(float(0.92), float(0.7), isRed)));
  })() as N;
  return m;
}

/** Cars on the other roads. lean: their whole way, place: when they set off and how fast. */
export function movers(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), t: N = attribute('place', 'vec3'), k: N = attribute('data', 'vec4');
  m.positionNode = positionLocal.add((attribute('lean', 'vec3') as N).mul(fract(t.x.add(night.time.mul(t.y)))));
  m.colorNode = Fn(() => hazed(k.xyz.mul(k.w).mul(night.mirrored.mul(3).add(1))))() as N;
  return m;
}

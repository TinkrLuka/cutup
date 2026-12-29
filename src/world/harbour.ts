import * as THREE from 'three/webgpu';
import { Fn, If, abs, attribute, cameraPosition, clamp, cross, dot, exp, float, floor, fract, fwidth, max, min, mix, normalWorldGeometry, normalize, positionWorld, smoothstep, step, texture, varying, vec2, vec3 } from 'three/tsl';
import { cover, grime, hash, hash1, hazed, map4, type N } from './night.ts';
import { MAST } from './measures.ts';

// What the container port looks like: ribbed containers with doors and shipping names, painted steel, wet concrete,
// the ship's house and hull. All of it lit by the flood lights on their masts, worked out per dot. Names are made up.

function names(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
  // eight rows of 1024 x 128: 12 m of container side by 1.5 m
  const fit = (t: string, x: number, y: number, most: number, font: string): void => { g.font = font; const w = g.measureText(t).width; g.save(); g.translate(x, y); if (w > most) g.scale(most / w, 1); g.fillText(t, 0, 0); g.restore(); };
  const F = '"Helvetica Neue", Arial, sans-serif', J = '"Hiragino Sans", "Noto Sans CJK JP", sans-serif';
  const rows: ((y: number) => void)[] = [
    (y) => fit('AONAGI LINE', 512, y, 700, `800 118px ${F}`),
    (y) => { fit('KITAMARU', 560, y, 560, `italic 900 120px ${F}`); g.beginPath(); g.arc(200, y, 48, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(222, y - 8, 36, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; },
    (y) => fit('南洋海運', 512, y, 620, `800 112px ${J}`),
    (y) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(130 + i * 44, y + 44); g.lineTo(174 + i * 44, y - 44); g.lineTo(196 + i * 44, y - 44); g.lineTo(152 + i * 44, y + 44); g.fill(); } fit('TOBI', 600, y, 480, `900 126px ${F}`); },
    (y) => fit('HOSHIO', 512, y, 760, `300 124px ${F}`),
    (y) => { fit('SEVEN CAPES', 512, y - 18, 640, `800 80px ${F}`); fit('container line', 512, y + 42, 360, `400 34px ${F}`); },
    (y) => fit('白波', 512, y, 300, `900 118px ${J}`),
    (y) => fit('ORIENT KAIDO', 512, y, 860, `700 104px ${F}`),
  ];
  rows.forEach((f, i) => f(64 + i * 128));
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}

/** Light from the masts and the crane lamps on a spot of the quay: along, up, across; n in the world, own in the quay's axes. */
const flood = (at: N, own: N): N => {
  const sum: N = float(0.035).toVar(), k: N = floor(at.x.sub(MAST.first).div(MAST.gap)).toVar();
  for (const o of [0, 1]) for (const z of [2.5, 58]) { // the row of masts, and the lamps under the cranes
    const lamp: N = vec3(k.add(o).mul(MAST.gap).add(MAST.first).add(z > 10 ? 20 : 0), z > 10 ? 33 : MAST.high, z), to: N = lamp.sub(at), r: N = to.length(), ndl: N = dot(own, to.div(r));
    sum.addAssign(ndl.mul(0.9).add(0.1).max(0).mul(z > 10 ? 0.75 : 1).div(r.div(17).pow(2).add(0.55)));
  }
  return vec3(0.93, 0.97, 1).mul(sum.mul(0.95)).add(vec3(0.02, 0.018, 0.02));
};

export function yard(): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), sheet = names();
  m.colorNode = Fn(() => {
    const info: N = varying(attribute('info', 'vec4') as N), kind: N = info.x.add(0.5).floor(), seed: N = info.y, size: N = info.zw, uv: N = varying(attribute('uv', 'vec2') as N), tint: N = attribute('tint', 'vec3'), at: N = varying(attribute('spot', 'vec3') as N);
    const nor: N = normalize(normalWorldGeometry).toVar(), dist: N = positionWorld.sub(cameraPosition).length(), view: N = positionWorld.sub(cameraPosition).div(dist);
    const wu: N = max(fwidth(uv.x), 0.0015), wv: N = max(fwidth(uv.y), 0.0015), ends: N = min(uv, size.sub(uv)); // metres to the nearest edge
    const wear: N = map4(grime.wear, vec2(uv.x.add(seed.mul(37)), uv.y.negate().add(seed.mul(11))).div(5)).toVar(), run: N = map4(grime.concrete, vec2(uv.x.add(seed.mul(53)).div(3.2), uv.y.negate().div(11))).toVar();
    const own: N = (varying(attribute('axis', 'vec3') as N) as N).toVar();
    const c: N = tint.mul(wear.y.mul(0.35).add(0.82)).toVar(), shut: N = float(1).toVar(), glossy: N = float(0.25).toVar(), shine: N = vec3(0).toVar(), bend: N = float(0).toVar();
    const wide: N = normalize(cross(vec3(0, 1, 0), own).add(vec3(0.0001, 0, 0)));

    If(kind.lessThan(0.5), () => { // side of a container: a frame, and pressed ribs between
      const inside: N = smoothstep(0.1, 0.14, min(ends.x, ends.y)), fine: N = smoothstep(0.11, 0.03, wu), f: N = fract(uv.x.div(0.278));
      const ribs: N = smoothstep(0.04, 0.1, f).mul(smoothstep(0.3, 0.24, f)).sub(smoothstep(0.54, 0.6, f).mul(smoothstep(0.8, 0.74, f)));
      bend.assign(ribs.mul(0.75).mul(inside).mul(fine));
      const deep: N = smoothstep(0.24, 0.3, f).mul(smoothstep(0.6, 0.54, f));
      shut.mulAssign(mix(float(1), float(0.86), deep.mul(fine).mul(inside)).mul(mix(float(0.55), float(1), smoothstep(0, 0.05, min(ends.x, ends.y)))));
      // a name on about half of them
      const pickN: N = floor(hash1(seed.mul(3.1)).mul(8)), a: N = vec2(uv.x.div(size.x), uv.y.sub(0.62).div(1.35)), on: N = step(hash1(seed.mul(7.7)), 0.55).mul(step(0, a.y)).mul(step(a.y, 1)).mul(step(9, size.x));
      const ink: N = (texture(sheet, vec2(a.x, pickN.add(a.y.oneMinus().clamp(0.02, 0.98)).div(8))) as N).r.mul(on);
      const light: N = dot(tint, vec3(0.33)).greaterThan(0.26).select(vec3(0.05, 0.09, 0.2), vec3(0.6, 0.6, 0.57));
      c.assign(mix(c, light.mul(wear.y.mul(0.4).add(0.72)), ink.mul(wear.x.mul(0.5).add(0.6)).clamp(0, 0.95)));
      // little rows of numbers in the top corner
      const code: N = vec2(uv.x.sub(size.x).add(2.4).div(0.1), uv.y.sub(2.12).div(0.17)), some: N = step(0.35, hash(floor(code).add(seed.mul(91)))).mul(step(0, code.x)).mul(step(code.x, 19)).mul(step(0, code.y)).mul(step(code.y, 1)).mul(smoothstep(0.07, 0.03, wu));
      c.assign(mix(c, vec3(0.55), some.mul(0.7)));
    }).ElseIf(kind.lessThan(1.5), () => { // its doors: two leaves, four locking bars with handles
      const mid: N = uv.x.sub(size.x.mul(0.5)), q: N = abs(mid), edge: N = smoothstep(0.09, 0.12, min(ends.x, ends.y));
      shut.mulAssign(mix(float(0.62), float(1), edge)); shut.mulAssign(float(1).sub(cover(q, 0.014, wu).mul(0.8)));
      const bar: N = max(cover(abs(q.sub(0.3)), 0.022, wu), cover(abs(q.sub(0.82)), 0.022, wu)).mul(edge), hand: N = cover(abs(uv.y.sub(1.02)), 0.025, wv).mul(step(0.3, q)).mul(step(q, 0.78)).mul(edge);
      c.assign(mix(c, vec3(0.3, 0.3, 0.29), max(bar, hand).mul(0.9)));
      const ledge: N = max(cover(abs(uv.y.sub(0.55)), 0.03, wv), cover(abs(uv.y.sub(1.95)), 0.03, wv)); shut.mulAssign(float(1).sub(ledge.mul(0.25)));
      const plate: N = step(0.16, mid).mul(step(mid, 0.72)).mul(step(1.35, uv.y)).mul(step(uv.y, 1.8)), lines: N = step(0.4, fract(uv.y.div(0.09))).mul(step(0.3, hash(vec2(floor(mid.div(0.05)), floor(uv.y.div(0.09)).add(seed.mul(77))))));
      c.assign(mix(c, vec3(0.5), plate.mul(lines).mul(0.65).mul(smoothstep(0.05, 0.02, wu))));
    }).ElseIf(kind.lessThan(2.5), () => { // painted steel: welded plates, dirt that runs down from the seams
      const seam: N = max(cover(abs(fract(uv.x.div(3.1)).sub(0.5)).mul(3.1), 0.012, wu), cover(ends.y, 0.02, wv)).mul(step(0.3, size.y));
      shut.mulAssign(float(1).sub(seam.mul(0.4))); shut.mulAssign(mix(float(0.86), float(1), smoothstep(0, 0.12, ends.y)));
      const spots: N = smoothstep(0.66, 0.92, wear.w.mul(0.6).add(wear.x.mul(0.5))).mul(smoothstep(0.9, 0.1, fract(uv.x.div(3.1))));
      c.assign(mix(c, vec3(0.13, 0.05, 0.022), spots.mul(0.4))); glossy.assign(0.55);
    }).ElseIf(kind.lessThan(3.5), () => { // concrete of the quay: slabs, yellow lines, black tyre tracks, puddles
      const slab: N = max(cover(abs(fract(uv.x.div(6)).sub(0.5)).mul(6), 0.02, wu), cover(abs(fract(uv.y.div(6)).sub(0.5)).mul(6), 0.02, wv));
      c.assign(tint.mul(run.x.mul(0.6).add(wear.y.mul(0.5)).add(0.45)).mul(slab.mul(0.5).oneMinus()));
      const flat: N = step(20, size.y), line: N = max(cover(abs(uv.y.sub(20.6)), 0.09, wv), cover(abs(uv.y.sub(23.2)), 0.09, wv)).max(cover(abs(uv.y.sub(43)), 0.09, wv)).mul(flat);
      c.assign(mix(c, vec3(0.42, 0.27, 0.03), line.mul(wear.x.mul(0.6).add(0.4))));
      const track: N = max(exp(uv.y.sub(21.2).div(0.35).pow(2).negate()), exp(uv.y.sub(22.8).div(0.35).pow(2).negate())); c.mulAssign(float(1).sub(track.mul(flat).mul(0.5)));
      const rails: N = max(cover(abs(uv.y.sub(46)), 0.11, wv), cover(abs(uv.y.sub(68)), 0.11, wv)).mul(flat); c.assign(mix(c, vec3(0.05), rails)); glossy.assign(smoothstep(0.45, 0.8, wear.y).mul(flat).mul(0.3).add(0.12).add(rails.mul(0.8)));
    }).ElseIf(kind.lessThan(4.5), () => { // white steel houses: decks, rows of windows, some lit
      const ship: N = step(seed, 0.5), deck: N = uv.y.div(2.9), v: N = fract(deck).mul(2.9), row: N = floor(deck), pane: N = uv.x.div(1.55), id: N = hash(vec2(floor(pane).add(size.x.mul(3)), row.add(seed.mul(17))));
      const bridge: N = step(0.28, seed).mul(ship), hi: N = mix(float(1.75), float(2.35), bridge), wideP: N = mix(float(0.3), float(0.47), bridge);
      const glass: N = cover(abs(fract(pane).sub(0.5)).mul(1.55), wideP.mul(1.55), wu).mul(cover(abs(v.sub(hi.add(1.05).mul(0.5))), hi.sub(1.05).mul(0.5), wv)).mul(ship).mul(step(0.8, ends.x)).toVar();
      const door: N = ship.oneMinus().mul(step(3, size.x)), louvre: N = step(0.45, fract(uv.y.div(0.16))).mul(step(size.x.mul(0.62), uv.x)).mul(step(uv.x, size.x.mul(0.86))).mul(step(1, uv.y)).mul(step(uv.y, 3)).mul(door).mul(step(2.4, size.y)); shut.mulAssign(float(1).sub(louvre.mul(0.6)));
      shut.mulAssign(float(1).sub(cover(v, 0.05, wv).mul(0.5).mul(ship))); shut.mulAssign(mix(float(0.75), float(1), smoothstep(0, 0.5, float(2.9).sub(v)).max(ship.oneMinus())));
      const drip: N = smoothstep(0.55, 0.95, run.y.mul(0.6).add(wear.x.mul(0.5))); c.assign(mix(c, vec3(0.2, 0.12, 0.07), drip.mul(0.3)));
      const on: N = step(id, mix(float(0.42), float(0.2), bridge)); c.assign(mix(c, vec3(0.012, 0.015, 0.02), glass)); shine.assign(mix(vec3(1, 0.78, 0.5), vec3(0.85, 0.95, 1), step(0.12, id)).mul(glass).mul(on).mul(hash1(id.mul(31)).mul(0.6).add(0.35)));
      glossy.assign(glass.mul(1.2).add(0.2));
    }).ElseIf(kind.lessThan(5.5), () => { // hull: red below the water line, plates, rust below the openings, its name
      const red: N = step(uv.y, 1.3), white: N = cover(abs(uv.y.sub(1.38)), 0.09, wv); c.assign(mix(c, vec3(0.2, 0.035, 0.025).mul(wear.y.mul(0.5).add(0.7)), red)); c.assign(mix(c, vec3(0.42), white));
      const plate: N = max(cover(abs(fract(uv.x.div(8)).sub(0.5)).mul(8), 0.02, wu), cover(abs(fract(uv.y.div(2.4)).sub(0.5)).mul(2.4), 0.02, wv)); shut.mulAssign(float(1).sub(plate.mul(0.25)));
      const rust: N = smoothstep(0.62, 0.95, run.y.mul(0.65).add(wear.w.mul(0.45))).mul(smoothstep(9, 2, uv.y)); c.assign(mix(c, vec3(0.16, 0.06, 0.028), rust.mul(0.55)));
      const a: N = vec2(uv.x.sub(size.x.mul(0.3)).div(size.x.mul(0.42)), uv.y.sub(3.1).div(4.6)), flip: N = step(0.5, seed).mul(step(seed, 0.9)), x: N = mix(a.x, a.x.oneMinus(), flip), inkH: N = (texture(sheet, vec2(x, floor(hash1(size.x).mul(8)).add(a.y.oneMinus().clamp(0.02, 0.98)).div(8))) as N).r.mul(step(0, a.x)).mul(step(a.x, 1)).mul(step(0, a.y)).mul(step(a.y, 1)).mul(step(60, size.x));
      c.assign(mix(c, vec3(0.5).mul(wear.y.mul(0.4).add(0.7)), inkH.mul(0.9))); glossy.assign(0.5);
    }).Else(() => { // lamp glass: shines by itself
      shine.assign(tint.mul(seed)); c.assign(vec3(0));
    });
    // ribs turn the light a little to each side
    const o: N = normalize(own.add(wide.mul(bend)));
    const light: N = flood(at, o);
    // close to the ground and deep between the stacks little light arrives
    const dark: N = kind.greaterThan(2.5).and(kind.lessThan(3.5)).select(float(1), clamp(at.y.div(3.5).mul(0.35).add(0.65), 0.65, 1));
    const edge: N = float(1).sub(abs(dot(view, nor))).pow(5), sheen: N = light.mul(edge.mul(0.5).add(0.012)).mul(glossy);
    return hazed(c.mul(light).mul(shut).mul(dark).add(sheen).add(shine));
  })() as N;
  return m;
}

/** faces of lamps. info.y: how bright */
export function lampFace(): THREE.Material {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = Fn(() => hazed((attribute('tint', 'vec3') as N).mul((attribute('info', 'vec4') as N).y)))() as N;
  return m;
}

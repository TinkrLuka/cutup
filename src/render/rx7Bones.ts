import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * What a real car has behind its bumpers and under its hood: crash bars on their rails, radiators, coolers, hoses,
 * an engine. The model came with nothing there, so a lost bumper left a black hole. Model space: metres, -z ahead.
 * Everything stays inside the undamaged skin, uses materials the car already has, and bends like the rest.
 */
type V3 = [number, number, number];

export function bones(mats: Record<string, THREE.Material>): THREE.Group {
  const out = new THREE.Group(), lists = new Map<string, THREE.BufferGeometry[]>();
  out.name = 'frame';
  /** `ao`: how much light gets in there. Cut finely: these must bend exactly like the skin in front of them, or they would come through it */
  const FINE = 0.045, cut = (l: number): number => Math.max(1, Math.round(l / FINE));
  const put = (mat: string, g: THREE.BufferGeometry, ao: number): void => {
    g.setAttribute('_ao', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(ao), 1));
    const name = mats[mat] ? mat : 'silver', l = lists.get(name);
    if (l) l.push(g); else lists.set(name, [g]);
  };
  const block = (w: number, h: number, d: number): THREE.BoxGeometry => new THREE.BoxGeometry(w, h, d, cut(w), cut(h), cut(d));
  const box = (mat: string, at: V3, size: V3, ao = 0.6): void => put(mat, block(...size).translate(...at), ao);
  const both = (mat: string, at: V3, size: V3, ao = 0.6): void => { box(mat, at, size, ao); box(mat, [-at[0], at[1], at[2]], size, ao); };
  const pipe = (mat: string, points: V3[], r: number, ao = 0.55): void => { const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))); put(mat, new THREE.TubeGeometry(c, Math.max(8, cut(c.getLength())), r, 10), ao); };
  const drum = (mat: string, at: V3, r: number, long: number, way: 'x' | 'y' | 'z', ao = 0.6): void => { const g = new THREE.CylinderGeometry(r, r, long, 18, cut(long), false); if (way === 'x') g.rotateZ(Math.PI / 2); if (way === 'z') g.rotateX(Math.PI / 2); put(mat, g.translate(...at), ao); };
  /** a cooler: finned core in a thin frame, a rounded tank at each end */
  const cooler = (at: V3, wide: number, high: number, deep: number, ao = 0.6): void => {
    const g = block(wide, high, deep), p = g.getAttribute('position'), t = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) + p.getZ(i), p.getY(i)); // metres, so the fins keep their size
    put('core', g.translate(...at), ao);
    for (const s of [-1, 1]) {
      box('steel', [at[0], at[1] + (s * (high + 0.008)) / 2, at[2]], [wide + 0.02, 0.008, deep * 1.15], ao);
      drum('silver', [at[0] + (s * (wide + deep * 0.7)) / 2, at[1], at[2]], deep * 0.55, high * 1.02, 'y', ao);
    }
  };
  /** a pressed beam that bows forward (or back) in the middle, with a groove along its face */
  const bar = (mat: string, half: number, y: number, z: number, bow: number, high: number, deep: number, ao: number, face: number): void => {
    const g = new THREE.BoxGeometry(half * 2, high, deep, cut(half * 2), 8, 1), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const v = Math.abs(p.getY(i) / high) * 2, groove = p.getZ(i) * face > 0 ? (v < 0.3 ? -0.016 : v > 0.9 ? -0.01 : 0) * face : 0;
      p.setZ(i, p.getZ(i) + groove + bow * (p.getX(i) / half) ** 2);
    }
    g.translate(0, y, z); g.computeVertexNormals(); put(mat, g, ao);
  };
  /** a pressed panel: `shape` gives how far each spot stands out, m */
  const panel = (mat: string, half: number, y0: number, y1: number, z: number, ao: number, shape: (x: number, y: number) => number): void => {
    const g = new THREE.PlaneGeometry(half * 2, y1 - y0, cut(half * 4), cut((y1 - y0) * 2)).translate(0, (y0 + y1) / 2, z), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, z + shape(p.getX(i), p.getY(i)));
    g.computeVertexNormals(); put(mat, g, ao);
  };
  const step = (v: number, a: number, b: number): number => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // front: crash beam on two rails, coolers behind it, a lower bar that carries the floor
  bar('silver', 0.62, 0.45, -1.83, 0.13, 0.1, 0.05, 0.8, -1);
  both('underside', [0.4, 0.44, -1.5], [0.075, 0.1, 0.56], 0.7);
  bar('underside', 0.52, 0.165, -1.8, 0.05, 0.035, 0.035, 0.7, -1);
  both('underside', [0.37, 0.29, -1.765], [0.025, 0.22, 0.025], 0.7);
  cooler([0, 0.275, -1.755], 0.6, 0.18, 0.055, 0.75);
  cooler([0, 0.4, -1.61], 0.74, 0.33, 0.045, 0.5);
  for (const s of [-1, 1]) {
    cooler([s * 0.6, 0.27, -1.6], 0.19, 0.15, 0.03, 0.65);
    pipe('silver', [[s * 0.33, 0.27, -1.75], [s * 0.41, 0.26, -1.72], [s * 0.45, 0.28, -1.64], [s * 0.45, 0.33, -1.5]], 0.027, 0.55);
    pipe('rubber', [[s * 0.385, 0.262, -1.735], [s * 0.42, 0.262, -1.705], [s * 0.442, 0.272, -1.665]], 0.031, 0.6);
    drum('dark', [s * 0.27, 0.45, -1.775], 0.045, 0.05, 'z', 0.7); // horns
  }
  both('underside', [0.68, 0.33, -1.572], [0.24, 0.26, 0.01], 0.7);
  box('underside', [0, 0.57, -1.63], [0.94, 0.03, 0.05], 0.75);
  both('underside', [0.455, 0.44, -1.63], [0.03, 0.25, 0.04], 0.7);
  drum('burnt', [-0.24, 0.36, -1.84], 0.012, 0.07, 'z', 0.8);

  // under the hood: a closed bay with an engine in it
  box('underside', [0, 0.27, -1.07], [1.1, 0.01, 1], 0.5);
  box('orangeshade', [0, 0.52, -0.6], [1.12, 0.48, 0.01], 0.4);
  both('orangeshade', [0.555, 0.44, -1.06], [0.01, 0.36, 0.95], 0.45);
  box('dark', [0.02, 0.4, -0.98], [0.32, 0.23, 0.46], 0.7);
  for (let i = 0; i < 3; i++) box('steel', [0.02, 0.405, -1.15 + i * 0.17], [0.35, 0.24, 0.04], 0.5);
  box('silver', [0.05, 0.565, -0.98], [0.18, 0.06, 0.34], 0.5);
  for (let i = 0; i < 4; i++) drum('silver', [0.17, 0.545, -1.12 + i * 0.095], 0.022, 0.14, 'x', 0.5);
  drum('burnt', [-0.25, 0.46, -1.04], 0.085, 0.15, 'z', 0.5); drum('steel', [-0.25, 0.45, -0.84], 0.075, 0.14, 'z', 0.5);
  box('plastic', [0.4, 0.5, -1.33], [0.2, 0.16, 0.2], 0.7); box('plastic', [-0.41, 0.5, -1.36], [0.18, 0.15, 0.22], 0.7);
  drum('silver', [-0.4, 0.5, -0.72], 0.05, 0.13, 'y', 0.5); drum('plastic', [0.42, 0.52, -0.74], 0.05, 0.12, 'y', 0.6);
  both('orangeshade', [0.47, 0.5, -1.09], [0.15, 0.2, 0.2], 0.5);
  pipe('steel', [[-0.47, 0.615, -1.09], [0, 0.625, -1.09], [0.47, 0.615, -1.09]], 0.014, 0.6);
  pipe('rubber', [[0.25, 0.52, -1.57], [0.2, 0.57, -1.45], [0.1, 0.56, -1.32], [0.05, 0.5, -1.22]], 0.022, 0.6);
  pipe('silver', [[-0.3, 0.35, -1.56], [-0.34, 0.45, -1.45], [-0.3, 0.5, -1.28], [-0.25, 0.47, -1.12]], 0.03, 0.5);

  // rear: a pressed end panel that closes the car from side to side, crash beam in front of it, silencer below
  panel('orangeshade', 0.84, 0.31, 0.8, 1.87, 0.75, (x, y) => {
    const a = Math.abs(x), rib = step(y, 0.52, 0.54) - step(y, 0.62, 0.64);
    return -0.03 * step(a, 0.56, 0.6) * step(y, 0.58, 0.62) + 0.014 * rib * (1 - step(a, 0.5, 0.54)) - 0.02 * step(y, 0.74, 0.78);
  });
  box('underside', [0, 0.315, 1.72], [1.66, 0.01, 0.3], 0.6);
  bar('silver', 0.62, 0.45, 1.965, -0.045, 0.09, 0.035, 0.8, 1);
  both('steel', [0.42, 0.45, 1.905], [0.08, 0.1, 0.06], 0.6);
  { // oval silencer lying across under the floor
    const g = new THREE.CapsuleGeometry(0.1, 0.42, 8, 24, 12).rotateZ(Math.PI / 2).scale(1, 0.72, 1.05).translate(0.12, 0.225, 1.72); put('steel', g, 0.55);
  }
  pipe('burnt', [[0.38, 0.225, 1.74], [0.46, 0.23, 1.76], [0.535, 0.245, 1.84]], 0.036, 0.6);

  for (const [name, list] of lists) {
    const m = new THREE.Mesh(mergeGeometries(list)!, mats[name]);
    m.name = `frame ${name}`; m.receiveShadow = true; m.userData.solid = true;
    out.add(m);
  }
  return out;
}

/** Move the faces ahead of `z` from one piece of the model to another: the plate holder was modelled as part of the body, but it is screwed to the bumper. */
export function moveAhead(from: THREE.Mesh, z: number, to: THREE.Object3D): void {
  const g = from.geometry, index = g.index!, stay: number[] = [], go: number[] = [], p = g.getAttribute('position'), v = new THREE.Vector3();
  from.updateWorldMatrix(true, false); to.updateWorldMatrix(true, false);
  for (let i = 0; i < index.count; i += 3) { const l = v.fromBufferAttribute(p, index.getX(i)).applyMatrix4(from.matrixWorld).z < z ? go : stay; l.push(index.getX(i), index.getX(i + 1), index.getX(i + 2)); }
  if (!go.length) return;
  const part = new THREE.Mesh(g.clone(), from.material);
  part.geometry.setIndex(go); g.setIndex(stay);
  part.castShadow = from.castShadow; part.receiveShadow = from.receiveShadow; part.userData = { ...from.userData };
  part.applyMatrix4(from.matrixWorld.clone().premultiply(to.matrixWorld.clone().invert()));
  to.add(part);
}

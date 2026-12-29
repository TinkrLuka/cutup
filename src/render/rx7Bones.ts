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
  /** `ao`: how much light gets in there */
  const put = (mat: string, g: THREE.BufferGeometry, ao: number): void => {
    g.setAttribute('_ao', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(ao), 1));
    const l = lists.get(mat);
    if (l) l.push(g); else lists.set(mat, [g]);
  };
  const box = (mat: string, at: V3, size: V3, ao = 0.6, cuts = 1, tilt = 0): void => put(mat, new THREE.BoxGeometry(...size, cuts, 1, 1).rotateX(tilt).translate(...at), ao);
  const both = (mat: string, at: V3, size: V3, ao = 0.6, cuts = 1): void => { box(mat, at, size, ao, cuts); box(mat, [-at[0], at[1], at[2]], size, ao, cuts); };
  const pipe = (mat: string, points: V3[], r: number, ao = 0.55): void => put(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), points.length * 5, r, 8), ao);
  const drum = (mat: string, at: V3, r: number, long: number, way: 'x' | 'y' | 'z', ao = 0.6): void => { const g = new THREE.CylinderGeometry(r, r, long, 16); if (way === 'x') g.rotateZ(Math.PI / 2); if (way === 'z') g.rotateX(Math.PI / 2); put(mat, g.translate(...at), ao); };
  /** a cooler: dark core, thin bright fins, a tank at each end */
  const cooler = (at: V3, wide: number, high: number, deep: number, rows: number, ao = 0.6): void => {
    box('dark', at, [wide, high, deep * 0.6], ao, 6);
    for (let i = 0; i < rows; i++) box('silver', [at[0], at[1] + ((i + 0.5) / rows - 0.5) * high, at[2]], [wide, (high / rows) * 0.42, deep], ao * 0.75, 6);
    for (const s of [-1, 1]) box('silver', [at[0] + (s * (wide + 0.035)) / 2, at[1], at[2]], [0.035, high * 1.04, deep * 1.15], ao);
  };
  /** a bar that bows forward (or back) in the middle, like the bumper in front of it */
  const bar = (mat: string, half: number, y: number, z: number, bow: number, high: number, deep: number, ao: number): void => {
    const g = new THREE.BoxGeometry(half * 2, high, deep, 16, 1, 1), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bow * (p.getX(i) / half) ** 2);
    g.translate(0, y, z); g.computeVertexNormals(); put(mat, g, ao);
  };

  // front: crash bar, the rails it sits on, a lower bar that carries the floor, coolers in the ducts
  bar('silver', 0.6, 0.45, -1.83, 0.13, 0.1, 0.05, 0.8);
  bar('dark', 0.56, 0.45, -1.862, 0.12, 0.03, 0.014, 0.6);
  bar('steel', 0.5, 0.165, -1.8, 0.05, 0.035, 0.035, 0.6);
  both('steel', [0.4, 0.43, -1.48], [0.085, 0.12, 0.62], 0.5);
  both('steel', [0.37, 0.29, -1.775], [0.03, 0.24, 0.03], 0.6);
  cooler([0, 0.275, -1.76], 0.6, 0.18, 0.06, 11, 0.7);
  cooler([0, 0.4, -1.6], 0.72, 0.34, 0.045, 19, 0.45);
  for (const s of [-1, 1]) {
    cooler([s * 0.6, 0.27, -1.6], 0.2, 0.15, 0.03, 9, 0.6);
    pipe('rubber', [[s * 0.33, 0.26, -1.75], [s * 0.42, 0.25, -1.72], [s * 0.45, 0.28, -1.62], [s * 0.43, 0.34, -1.5]], 0.026, 0.5);
  }
  both('underside', [0.68, 0.33, -1.572], [0.24, 0.26, 0.012], 0.6, 4);
  box('plastic', [0, 0.555, -1.66], [0.86, 0.02, 0.2], 0.6, 8);
  drum('burnt', [-0.24, 0.36, -1.84], 0.012, 0.07, 'z', 0.8);

  // under the hood: a closed bay with an engine in it
  box('underside', [0, 0.27, -1.07], [1.1, 0.012, 1], 0.4, 6);
  box('underside', [0, 0.52, -0.6], [1.12, 0.48, 0.012], 0.4, 6);
  both('underside', [0.555, 0.44, -1.06], [0.012, 0.36, 0.95], 0.45);
  box('dark', [0.02, 0.4, -0.98], [0.34, 0.24, 0.5], 0.5, 3);
  for (let i = 0; i < 3; i++) box('silver', [0.02, 0.41, -1.16 + i * 0.17], [0.37, 0.25, 0.045], 0.5, 3);
  box('silver', [0.05, 0.565, -0.98], [0.2, 0.07, 0.36], 0.6, 3);
  for (let i = 0; i < 4; i++) drum('silver', [0.17, 0.545, -1.12 + i * 0.095], 0.024, 0.14, 'x', 0.55);
  drum('burnt', [-0.25, 0.46, -1.04], 0.085, 0.15, 'z', 0.5); drum('burnt', [-0.25, 0.45, -0.84], 0.075, 0.14, 'z', 0.5);
  box('plastic', [0.4, 0.5, -1.33], [0.2, 0.16, 0.2], 0.55); box('plastic', [-0.41, 0.5, -1.36], [0.18, 0.15, 0.22], 0.55);
  drum('silver', [-0.4, 0.5, -0.72], 0.05, 0.13, 'y', 0.55); drum('plastic', [0.42, 0.52, -0.74], 0.05, 0.12, 'y', 0.55);
  both('underside', [0.47, 0.5, -1.09], [0.15, 0.2, 0.2], 0.5);
  pipe('steel', [[-0.47, 0.615, -1.09], [0, 0.625, -1.09], [0.47, 0.615, -1.09]], 0.014, 0.6);
  pipe('rubber', [[0.25, 0.52, -1.57], [0.2, 0.57, -1.45], [0.1, 0.56, -1.32], [0.05, 0.5, -1.22]], 0.022, 0.5);
  pipe('silver', [[-0.3, 0.35, -1.56], [-0.34, 0.45, -1.45], [-0.3, 0.5, -1.28], [-0.25, 0.47, -1.12]], 0.03, 0.5);

  // rear: painted end panel, crash bar, silencer
  box('orangeshade', [0, 0.53, 1.885], [1.3, 0.42, 0.012], 0.6, 10);
  bar('silver', 0.6, 0.46, 1.945, -0.03, 0.1, 0.04, 0.75);
  both('steel', [0.42, 0.46, 1.905], [0.09, 0.11, 0.04], 0.6);
  drum('silver', [0.18, 0.28, 1.74], 0.085, 0.5, 'x', 0.55);
  pipe('burnt', [[0.42, 0.28, 1.74], [0.5, 0.26, 1.78], [0.535, 0.245, 1.86]], 0.035, 0.6);

  for (const [name, list] of lists) {
    const m = new THREE.Mesh(mergeGeometries(list)!, mats[name]);
    m.name = `frame ${name}`; m.receiveShadow = true; m.userData.solid = m.userData.stiff = true;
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

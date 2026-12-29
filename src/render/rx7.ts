import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PHONE } from '../device.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Marks } from '../damage/marks.ts';
import { MarkSheet } from './rx7Marks.ts';
import { DamageModel } from '../damage/damage.ts';
import type { CarModel } from './carMesh.ts';
import { texture, uv } from 'three/tsl';
import { bones, moveAhead } from './rx7Bones.ts';
import { street } from './rx7Coat.ts';
import { rx7Glass } from './rx7Glass.ts';
import { wheelBlur, type WheelLook } from './rx7Wheels.ts';
import { SKY, rx7Materials, type Other } from './rx7Materials.ts';

/**
 * The real car is 4.33 m long and 1.99 m wide; the driving model's box is 4.64 by 1.90.
 * Drawn 4 percent up and centred on that box, every side is within 7 cm of it.
 */
export const RX7_SCALE = 1.04;
const MIDDLE = 0.073; // how far the model's middle sits behind its origin
const WHEELS = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'];
/** painted surfaces that show scratches */
const WORN = /^(orange|white|black|hoodblack|gloss|carbon)$/;
/** wheel faces that show scrapes */
const RIM = /^(chrome|steelp|spoke_blur|wheel|wheellip)$/;
const CALIPERS = ['caliper_FL', 'caliper_FR', 'caliper_RL', 'caliper_RR'];
/** big outside surfaces only: the rest is inside their shadow anyway, and each caster is drawn twice */
const CASTS = /^(orange|white|black|hoodblack|rubber|frit|underside)$/;

/** What differs from the RX-7 when another car is built the same way. */
export interface Sort { base: string; bytes: number; look: Other; middle: number; /** lamp glass that lights up when braking */ lamp: string; /** nothing of these in the game */ drop: RegExp; /** small things that share a material: every material is one more thing to draw */ same: Record<string, string> }

/** A gzip file, half the size on the way here and exactly the same after. `sofar` hears how many unpacked bytes are in. */
async function unpacked(url: string, sofar: (bytes: number) => void): Promise<ArrayBuffer> {
  const answer = await fetch(url);
  if (!answer.ok || !answer.body) throw new Error(`${url}: ${answer.status}`);
  let n = 0;
  return new Response(answer.body.pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(part, out) { n += part.length; sofar(n); out.enqueue(part); } }))).arrayBuffer();
}

export async function loadRx7(sun: THREE.Light | THREE.Light[], progress: (part: number) => void = () => {}, sort: Sort | null = null): Promise<CarModel> {
  const base = `${import.meta.env.BASE_URL}rx7/`;
  const sheet = new MarkSheet();
  const [file, mats] = await Promise.all([unpacked(`${sort?.base ?? base}car.glb.packed`, (n) => progress(Math.min(1, n / (sort?.bytes ?? 5_229_012)))).then((b) => new GLTFLoader().parseAsync(b, '')), rx7Materials(base, sun, sheet.target.texture, sort?.look)]);
  const model = assembleRx7(file.scene, mats, sort);
  model.sheet = sheet.target;
  model.paintMarks = (renderer) => sheet.flush(renderer, model.marks!);
  // crack pictures, drawn by tools/glass-maps.mjs
  const [web, cells] = await Promise.all(['glass_web', 'glass_cells'].map((n) => new THREE.TextureLoader().loadAsync(`${base}tex/${n}${PHONE ? '_s' : ''}.webp`)));
  for (const t of [web, cells]) { t.anisotropy = 8; t.flipY = false; t.wrapS = t.wrapT = t === web ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping; }
  model.later = [web, cells];
  model.glass = rx7Glass(model.damage, web, cells, (mats.glass_front as THREE.MeshPhysicalNodeMaterial).envMap);
  // soft dark patch where the car meets the road, baked from the model
  const map = await new THREE.TextureLoader().loadAsync(`${sort?.base ?? base}tex/ground_ao.webp`);
  const shade = new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  shade.opacityNode = texture(map, uv()).r.oneMinus().mul(0.88);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 7.2), shade);
  contact.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  contact.scale.set(2 * RX7_SCALE, 0.5 * RX7_SCALE, 1);
  contact.position.set(0, 0.008, (0.0375 - (sort?.middle ?? MIDDLE)) * RX7_SCALE);
  contact.renderOrder = -1;
  if (sort) { contact.geometry = new THREE.PlaneGeometry(7.2, 4.4); contact.scale.set(RX7_SCALE, RX7_SCALE, 1); }
  model.root.add(contact);
  model.contact = contact;
  model.sky = (k) => { model.root.traverse((o) => { if (o instanceof THREE.Mesh && 'envMapIntensity' in o.material) { const m = o.material; m.userData.sky ??= m.envMapIntensity; m.envMapIntensity = m.userData.sky * k; } }); street.sky.value = SKY * k; };
  return model;
}

/** The file stores numbers in small whole-number formats. WebGPU cannot read all of them, so use plain floats. */
function unpack(g: THREE.BufferGeometry): void {
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    if (a.array instanceof Float32Array && !a.normalized && !('isInterleavedBufferAttribute' in a)) continue;
    const n = a.itemSize, out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) out[i * n + k] = a.getComponent(i, k);
    g.setAttribute(name, new THREE.BufferAttribute(out, n));
  }
}

/** Rolled lips and chamfers of a panel are a few millimetres wide: less than a pixel from behind the wheel, yet each one mirrors a lamp and
 *  the seam turns into a row of dots. They count as nearly closed gaps, so they stay calm dark lines. */
function lips(g: THREE.BufferGeometry): void {
  const p = g.getAttribute('position') as THREE.BufferAttribute, ao = g.getAttribute('_ao') as THREE.BufferAttribute | undefined, index = g.index;
  if (!ao || !index) return;
  const wide = new Float32Array(p.count), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const x = index.getX(i), y = index.getX(i + 1), z = index.getX(i + 2);
    a.fromBufferAttribute(p, x); b.fromBufferAttribute(p, y); c.fromBufferAttribute(p, z);
    const long = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), tall = b.sub(a).cross(c.sub(a)).length() / Math.max(long, 1e-9);
    for (const v of [x, y, z]) if (tall > wide[v]) wide[v] = tall;
  }
  for (let v = 0; v < p.count; v++) if (wide[v] < LIP) ao.setX(v, ao.getX(v) * 0.12);
}
const LIP = 0.007;

/** On a phone the inside of the undamaged car is one plain painted piece, seen through tinted glass. */
function simpleCabin(mats: Record<string, THREE.Material>): THREE.Material {
  const m = mats.plastic.clone() as THREE.MeshPhysicalNodeMaterial;
  m.name = 'cabin'; m.lightsNode = (mats.plastic as THREE.MeshPhysicalNodeMaterial).lightsNode;
  m.color.setRGB(1, 1, 1); m.vertexColors = true; m.normalMap = null; m.side = THREE.DoubleSide;
  return m;
}

/**
 * Draws the car as one mesh per material instead of about a hundred small ones: a third less work for the
 * processor in every frame. The small ones still exist, bend, and are copied in when their shape changes.
 * Only what breaks or falls off is drawn by itself.
 */
class Joined {
  private place = new Map<THREE.Mesh, { into: THREE.Mesh; at: number }>();
  private hidden: THREE.Mesh[] = [];
  private changed = new Set<THREE.Mesh>();
  private alone = new Set<THREE.Mesh>();
  private body: THREE.Object3D;
  private m = new THREE.Matrix4(); private n = new THREE.Matrix3(); private v = new THREE.Vector3();

  constructor(car: THREE.Object3D, body: THREE.Object3D, cabin: THREE.Material | null) {
    this.body = body;
    body.updateMatrixWorld(true);
    const sets = new Map<THREE.Material, { list: THREE.BufferGeometry[]; from: THREE.Mesh[] }>();
    car.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      this.hidden.push(o);
      let m = o.material as THREE.Material, inside = false;
      for (let p: THREE.Object3D | null = o; p && p !== car; p = p.parent) if (p.name === 'interior' || p.name === 'steering') inside = true;
      if (cabin && inside && m.transparent) return; // stitching and logos, too small to see on a phone
      const g = new THREE.BufferGeometry(), from = o.geometry as THREE.BufferGeometry;
      for (const k of ['position', 'normal', 'uv', '_ao', 'rest', 'hurt']) if (from.getAttribute(k)) g.setAttribute(k, from.getAttribute(k).clone());
      g.setIndex(from.index!.clone());
      if (cabin && inside) {
        const c = (m as THREE.MeshStandardMaterial).color, tone = new Float32Array(g.getAttribute('position').count * 3);
        for (let i = 0; i < tone.length; i += 3) tone.set([c.r, c.g, c.b], i);
        g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
        m = cabin;
      }
      const s = sets.get(m);
      if (s) { s.list.push(g); s.from.push(o); } else sets.set(m, { list: [g], from: [o] });
    });
    for (const [m, s] of sets) {
      const mesh = new THREE.Mesh(mergeGeometries(s.list)!, m), like = s.from[0];
      mesh.castShadow = like.castShadow; mesh.receiveShadow = like.receiveShadow; mesh.renderOrder = like.renderOrder;
      mesh.frustumCulled = false;
      body.add(mesh);
      let at = 0;
      s.from.forEach((o, i) => { this.place.set(o, { into: mesh, at }); at += s.list[i].getAttribute('position').count; });
      for (const o of s.from) this.shape(o);
    }
    this.apart(false);
  }

  /** Draw every small piece by itself. Used once while loading, so none is new to the graphics chip later. */
  apart(on: boolean): void { for (const o of this.hidden) o.layers.mask = on || this.alone.has(o) ? 1 : 0; }

  /** Copy one piece in as it is now. */
  shape(o: THREE.Mesh): void {
    const to = this.place.get(o);
    if (!to || this.alone.has(o)) return;
    o.updateWorldMatrix(true, false);
    this.m.copy(this.body.matrixWorld).invert().multiply(o.matrixWorld);
    this.n.getNormalMatrix(this.m);
    const p = o.geometry.getAttribute('position'), q = o.geometry.getAttribute('normal');
    const P = to.into.geometry.getAttribute('position') as THREE.BufferAttribute, Q = to.into.geometry.getAttribute('normal') as THREE.BufferAttribute;
    for (let i = 0, k = to.at * 3; i < p.count; i++, k += 3) {
      this.v.fromBufferAttribute(p, i).applyMatrix4(this.m).toArray(P.array, k);
      this.v.fromBufferAttribute(q, i).applyMatrix3(this.n).normalize().toArray(Q.array, k);
    }
    const h = o.geometry.getAttribute('hurt'), H = to.into.geometry.getAttribute('hurt') as THREE.BufferAttribute | undefined;
    if (h && H) { (H.array as Float32Array).set(h.array as Float32Array, to.at); H.addUpdateRange(to.at, p.count); H.needsUpdate = true; }
    this.send(P, to.at, p.count); this.send(Q, to.at, p.count);
  }
  private send(a: THREE.BufferAttribute, at: number, count: number): void { a.addUpdateRange(at * 3, count * 3); a.needsUpdate = true; }

  moved(object: THREE.Object3D, gone: boolean): void {
    object.traverse((x) => {
      const o = x as THREE.Mesh, to = this.place.get(o);
      if (!to || this.alone.has(o)) return;
      this.changed.add(o);
      if (!gone) { this.shape(o); return; }
      // take it out of the joined mesh: all its corners in one point draw nothing
      const P = to.into.geometry.getAttribute('position') as THREE.BufferAttribute, n = o.geometry.getAttribute('position').count;
      (P.array as Float32Array).fill(0, to.at * 3, (to.at + n) * 3);
      this.send(P, to.at, n);
      this.alone.add(o);
      o.layers.mask = 1;
    });
  }

  restore(): void {
    this.alone.clear();
    for (const o of this.changed) { o.layers.mask = 0; this.shape(o); }
    this.changed.clear();
  }
}

/** Sort the loaded model into the pieces the game moves: body, turning wheels, damage parts. */
export function assembleRx7(car: THREE.Object3D, mats: Record<string, THREE.Material>, sort: Sort | null = null): CarModel {
  const middle = sort?.middle ?? MIDDLE;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // the lamp under the smoked cover needs its own red, so braking does not light up the cabin switches
  const brakeLamp = (mats[sort?.lamp ?? 'redlens'] as THREE.MeshStandardMaterial).clone();
  brakeLamp.name = 'redlens';
  brakeLamp.emissive.set(0xff0200);
  brakeLamp.emissiveIntensity = 0;

  // seen from above, the inside of the rear lip would cover the number plate
  const lip = mats.black.clone();
  lip.side = THREE.FrontSide;

  if (sort) { const out: THREE.Object3D[] = []; car.traverse((o) => { if (o instanceof THREE.Mesh && sort.drop.test((o.material as THREE.Material).name)) out.push(o); }); for (const o of out) o.removeFromParent(); }
  const named = new Map<string, THREE.Object3D>(), done = new Set<THREE.BufferGeometry>();
  car.traverse((o) => {
    if (o.name) named.set(o.name, o);
    if (!(o instanceof THREE.Mesh)) return;
    const given = (o.material as THREE.Material).name, name = sort?.same[given] ?? given;
    unpack(o.geometry);
    if (!done.has(o.geometry) && /^(orange|white|orangeshade|black|hoodblack|gloss|frit|redlens|reverse|dark|plastic)$/.test((o.material as THREE.Material).name)) { done.add(o.geometry); lips(o.geometry); }
    let lamp = false, rear = false;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (p.name.startsWith('light_tail')) lamp = true; if (p.name === 'bumper_rear') rear = true; }
    const m = lamp && name === (sort?.lamp ?? 'redlens') ? brakeLamp : rear && name === 'black' ? lip : mats[name];
    if (!m) throw new Error(`RX-7: no material called ${name}`);
    o.material = m;
    o.castShadow = CASTS.test(name);
    o.receiveShadow = !/lamp|lens|reverse|amber|glass|smoke/.test(name);
    if (m.transparent) o.renderOrder = name.startsWith('decal') ? 3 : name === 'lens' ? 1 : 2;
    // stickers and painted edges leave with their window but do not crack like glass
    if (name === 'lampclear' || name === 'smoke' || name === 'ledlens') o.name = `${name} glass cover`; // lamp covers crack too
    else if (!/^glass/.test(name)) o.userData.solid = true;
  });
  const get = (name: string): THREE.Object3D => {
    const o = named.get(name);
    if (!o) throw new Error(`RX-7: no part called ${name}`);
    return o;
  };

  car.updateMatrixWorld(true);
  const holders: THREE.Mesh[] = [];
  get('body').traverse((o) => { if (o instanceof THREE.Mesh && (o.material as THREE.Material).name === 'plastic') holders.push(o); });
  for (const o of holders) moveAhead(o, -1.9, get('bumper_front'));
  car.add(bones(mats));

  const place = (o: THREE.Object3D): THREE.Vector3 => new THREE.Vector3(o.position.x, o.position.y, o.position.z - middle).multiplyScalar(RX7_SCALE);
  const wheels: THREE.Group[] = [], spinners: THREE.Group[] = [], struts: THREE.Group[] = [], looks: WheelLook[] = [];
  WHEELS.forEach((name, i) => {
    const hub = get(name), caliper = get(CALIPERS[i]);
    const wheel = new THREE.Group(), strut = new THREE.Group(), spinner = new THREE.Group();
    wheel.name = name;
    wheel.position.copy(place(hub));
    caliper.position.copy(place(caliper)).sub(wheel.position);
    caliper.scale.multiplyScalar(RX7_SCALE);
    hub.position.set(0, 0, 0);
    hub.scale.multiplyScalar(RX7_SCALE);
    hub.name = 'hub';
    spinner.add(hub);
    strut.add(spinner, caliper);
    wheel.add(strut);
    root.add(wheel);
    struts.push(strut);
    looks.push(wheelBlur(hub));
    wheels.push(wheel);
    spinners.push(spinner);
  });
  car.scale.setScalar(RX7_SCALE);
  car.position.z = -middle * RX7_SCALE;
  body.add(car);

  const damage = new DamageModel(root, { wheels, maxEdge: 0, carve: false, shrug: 1.2, soft: 1.27, dings: true, creases: true });
  // where every painted spot was on the undamaged car: scratches stay on their panel when it bends or flies off
  for (const s of damage.skins) if (WORN.test((s.mesh.material as THREE.Material).name)) { s.mesh.geometry.setAttribute('rest', new THREE.BufferAttribute(s.rest, 3)); s.mesh.geometry.setAttribute('hurt', new THREE.BufferAttribute(new Float32Array(s.count), 1)); }
  root.traverse((o) => { if (o instanceof THREE.Mesh && WORN.test((o.material as THREE.Material).name) && !o.geometry.getAttribute('rest')) { const n = o.geometry.getAttribute('position').count; o.geometry.setAttribute('rest', new THREE.BufferAttribute(new Float32Array(n * 3).fill(-9), 3)); o.geometry.setAttribute('hurt', new THREE.BufferAttribute(new Float32Array(n), 1)); } });
  root.traverse((o) => { if (o instanceof THREE.Mesh && RIM.test((o.material as THREE.Material).name)) o.geometry.setAttribute('hurt', new THREE.BufferAttribute(new Float32Array(o.geometry.getAttribute('position').count), 1)); });
  const marks = new Marks();
  const joined = new Joined(car, body, PHONE ? simpleCabin(mats) : null);
  damage.onShape = (mesh) => joined.shape(mesh);
  damage.onMoved = (object, gone) => joined.moved(object, gone);
  damage.onTouched = (hurt) => { if (!hurt) joined.restore(); };
  // rims that scraped along something: one number per wheel, kept on the wheel's own corners
  const rims = wheels.map((w) => { const list: { hurt: THREE.BufferAttribute }[] = []; w.traverse((o) => { if (o instanceof THREE.Mesh && RIM.test((o.material as THREE.Material).name)) list.push({ hurt: o.geometry.getAttribute('hurt') as THREE.BufferAttribute }); }); return { list, worn: 0, drawn: 0 }; });
  const rim = (i: number, worn: number): void => {
    const r = rims[i]; r.worn = Math.min(1, worn);
    const step = Math.ceil(r.worn * 5) / 5; // sent to the graphics chip only a few times
    if (step === r.drawn) return;
    r.drawn = step;
    for (const { hurt } of r.list) { (hurt.array as Float32Array).fill(step); hurt.needsUpdate = true; }
  };
  const scuff = (h: { x: number; z: number; dx: number; dz: number }, much: number): void => {
    if (Math.abs(h.dx) < 0.5) return;
    wheels.forEach((w, i) => { if (Math.sign(w.position.x) === Math.sign(h.x) && Math.abs(w.position.z - h.z) < 0.9) rim(i, rims[i].worn + much * 0.06); });
  };
  damage.onRepair = () => { marks.repair(); rims.forEach((_, i) => rim(i, 0)); };
  // hood camera: the driver's view starts at the windshield, so nothing behind it is drawn
  const inside = ['windshield', 'interior', 'steering'].map(get);
  let shown = true;
  const cabin = {
    get visible() { return shown; },
    set visible(on: boolean) { shown = on; for (const o of inside) o.visible = on; },
  };
  return { root, body, cabin, wheels, spinners, struts, apart: (on) => joined.apart(on), turnWheel: (i, perFrame) => looks[i].turn(perFrame), brakeLamp, brakeGlow: [0.9, 16], damage, marks, scuff };
}

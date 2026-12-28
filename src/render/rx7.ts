import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PHONE } from '../device.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DamageModel } from '../damage/damage.ts';
import type { CarModel } from './carMesh.ts';
import { texture, uv } from 'three/tsl';
import { street } from './rx7Coat.ts';
import { rx7Glass } from './rx7Glass.ts';
import { wheelBlur, type WheelLook } from './rx7Wheels.ts';
import { SKY, rx7Materials } from './rx7Materials.ts';

/**
 * The real car is 4.33 m long and 1.99 m wide; the driving model's box is 4.64 by 1.90.
 * Drawn 4 percent up and centred on that box, every side is within 7 cm of it.
 */
export const RX7_SCALE = 1.04;
const MIDDLE = 0.073; // how far the model's middle sits behind its origin
const WHEELS = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'];
const CALIPERS = ['caliper_FL', 'caliper_FR', 'caliper_RL', 'caliper_RR'];
/** big outside surfaces only: the rest is inside their shadow anyway, and each caster is drawn twice */
const CASTS = /^(orange|black|hoodblack|rubber|frit|underside)$/;

export async function loadRx7(sun: THREE.Light, progress: (part: number) => void = () => {}): Promise<CarModel> {
  const base = `${import.meta.env.BASE_URL}rx7/`;
  const [file, mats] = await Promise.all([new GLTFLoader().loadAsync(`${base}car.glb`, (e) => progress(Math.min(1, e.loaded / 5_229_012))), rx7Materials(base, sun)]);
  const model = assembleRx7(file.scene, mats);
  // crack pictures, drawn by tools/glass-maps.mjs
  const [web, cells] = await Promise.all(['glass_web', 'glass_cells'].map((n) => new THREE.TextureLoader().loadAsync(`${base}tex/${n}${PHONE ? '_s' : ''}.png`)));
  for (const t of [web, cells]) { t.anisotropy = 8; t.flipY = false; t.wrapS = t.wrapT = t === web ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping; }
  model.glass = rx7Glass(model.damage, web, cells, (mats.glass_front as THREE.MeshPhysicalNodeMaterial).envMap);
  // soft dark patch where the car meets the road, baked from the model
  const map = await new THREE.TextureLoader().loadAsync(`${base}tex/ground_ao.png`);
  const shade = new THREE.MeshBasicNodeMaterial({ color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  shade.opacityNode = texture(map, uv()).r.oneMinus().mul(0.88);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 7.2), shade);
  contact.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  contact.scale.set(2 * RX7_SCALE, 0.5 * RX7_SCALE, 1);
  contact.position.set(0, 0.008, (0.0375 - MIDDLE) * RX7_SCALE);
  contact.renderOrder = -1;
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

/** On a phone the inside of the undamaged car is one plain painted piece, seen through tinted glass. */
function simpleCabin(mats: Record<string, THREE.Material>): THREE.Material {
  const m = mats.plastic.clone() as THREE.MeshPhysicalNodeMaterial;
  m.name = 'cabin'; m.lightsNode = (mats.plastic as THREE.MeshPhysicalNodeMaterial).lightsNode;
  m.color.setRGB(1, 1, 1); m.vertexColors = true; m.normalMap = null; m.side = THREE.DoubleSide;
  return m;
}

/** The same car with everything of one material joined together. */
function whole(car: THREE.Object3D, into: THREE.Object3D, cabin: THREE.Material | null = null): THREE.Group {
  into.updateMatrixWorld(true);
  const back = into.matrixWorld.clone().invert(), sets = new Map<THREE.Material, { list: THREE.BufferGeometry[]; like: THREE.Mesh }>();
  car.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = new THREE.BufferGeometry(), from = o.geometry as THREE.BufferGeometry;
    for (const n of ['position', 'normal', 'uv', '_ao']) g.setAttribute(n, from.getAttribute(n).clone());
    g.setIndex(from.index!.clone());
    g.applyMatrix4(back.clone().multiply(o.matrixWorld));
    let m = o.material as THREE.Material;
    if (cabin) {
      let inside = false;
      for (let p: THREE.Object3D | null = o; p && p !== car; p = p.parent) if (p.name === 'interior' || p.name === 'steering') inside = true;
      const c = (m as THREE.MeshStandardMaterial).color;
      if (inside && m.transparent) return; // stitching and logos, too small to see on a phone
      if (inside) m = cabin;
      const n = g.getAttribute('position').count, tone = new Float32Array(n * 3);
      if (inside) { for (let i = 0; i < n; i++) tone.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); }
    }
    const s = sets.get(m);
    if (s) s.list.push(g); else sets.set(m, { list: [g], like: o });
  });
  const group = new THREE.Group();
  for (const [m, s] of sets) {
    const mesh = new THREE.Mesh(mergeGeometries(s.list)!, m);
    mesh.castShadow = s.like.castShadow; mesh.receiveShadow = s.like.receiveShadow; mesh.renderOrder = s.like.renderOrder;
    group.add(mesh);
  }
  return group;
}

/** Sort the loaded model into the pieces the game moves: body, turning wheels, damage parts. */
export function assembleRx7(car: THREE.Object3D, mats: Record<string, THREE.Material>): CarModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  // the lamp under the smoked cover needs its own red, so braking does not light up the cabin switches
  const brakeLamp = (mats.redlens as THREE.MeshStandardMaterial).clone();
  brakeLamp.name = 'redlens';
  brakeLamp.emissive.set(0xff0200);
  brakeLamp.emissiveIntensity = 0;

  // seen from above, the inside of the rear lip would cover the number plate
  const lip = mats.black.clone();
  lip.side = THREE.FrontSide;

  const named = new Map<string, THREE.Object3D>();
  car.traverse((o) => {
    if (o.name) named.set(o.name, o);
    if (!(o instanceof THREE.Mesh)) return;
    const name = (o.material as THREE.Material).name;
    unpack(o.geometry);
    let lamp = false, rear = false;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (p.name.startsWith('light_tail')) lamp = true; if (p.name === 'bumper_rear') rear = true; }
    const m = lamp && name === 'redlens' ? brakeLamp : rear && name === 'black' ? lip : mats[name];
    if (!m) throw new Error(`RX-7: no material called ${name}`);
    o.material = m;
    o.castShadow = CASTS.test(name);
    o.receiveShadow = !/lamp|lens|reverse|amber|glass|smoke/.test(name);
    if (m.transparent) o.renderOrder = name.startsWith('decal') ? 3 : name === 'lens' ? 1 : 2;
    // stickers and painted edges leave with their window but do not crack like glass
    if (name === 'lampclear' || name === 'smoke') o.name = `${name} glass cover`; // lamp covers crack too
    else if (!/^glass/.test(name)) o.userData.solid = true;
  });
  const get = (name: string): THREE.Object3D => {
    const o = named.get(name);
    if (!o) throw new Error(`RX-7: no part called ${name}`);
    return o;
  };

  const place = (o: THREE.Object3D): THREE.Vector3 => new THREE.Vector3(o.position.x, o.position.y, o.position.z - MIDDLE).multiplyScalar(RX7_SCALE);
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
  car.position.z = -MIDDLE * RX7_SCALE;
  body.add(car);

  const damage = new DamageModel(root, { wheels, maxEdge: 0, carve: false });
  // An undamaged car is drawn as one piece per material: a quarter of the work for the processor.
  // The first hit swaps in the separate parts, which can bend and fall off.
  const intact = whole(car, body, PHONE ? simpleCabin(mats) : null);
  body.add(intact);
  if (PHONE) {
    // the simple cabin stays when the car is hurt, so the many small interior pieces are never drawn
    const cabin = intact.children.find((o) => (o as THREE.Mesh).material && ((o as THREE.Mesh).material as THREE.Material).name === 'cabin');
    if (cabin) { body.add(cabin); get('interior').visible = get('steering').visible = false; }
  }
  car.visible = false;
  damage.onTouched = (hurt) => { car.visible = hurt; intact.visible = !hurt; };
  // hood camera: the driver's view starts at the windshield, so nothing behind it is drawn
  const inside = ['windshield', 'interior', 'steering'].map(get);
  let shown = true;
  const cabin = {
    get visible() { return shown; },
    set visible(on: boolean) { shown = on; for (const o of inside) o.visible = on; },
  };
  return { root, body, cabin, wheels, spinners, struts, turnWheel: (i, perFrame) => looks[i].turn(perFrame), brakeLamp, brakeGlow: [0.9, 16], damage };
}

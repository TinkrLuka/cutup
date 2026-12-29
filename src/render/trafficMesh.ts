import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUDGET } from '../device.ts';
import { DamageModel } from '../damage/damage.ts';
import { K } from '../sim/knobs.ts';
import type { CrashWorld } from '../sim/crash.ts';
import { MAX_TRAFFIC, TRUCK, type Traffic } from '../sim/traffic.ts';
import type { Road, RoadPoint } from '../sim/road.ts';
import { KINDS, SEAMS, core, coreLook, bodywork, drawSheet, instancedRide, pieces as skinOf, singleRide, whole, type Sheet, type Skin } from '../world/fleet.ts';

type Role = 'body' | 'glass' | 'roof' | 'dark' | 'wheel';
interface Piece { role: Role; geometry: THREE.BufferGeometry; shade: number; x: number; y: number; z: number }

const box = (role: Role, w: number, h: number, l: number, x: number, y: number, z: number, shade: number, taper = 0): Piece => {
  const g = new THREE.BoxGeometry(w, h, l);
  const p = g.getAttribute('position');
  if (taper) for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * (1 - taper), p.getY(i), p.getZ(i) * (1 - taper * 1.1));
  if (taper) g.computeVertexNormals();
  return { role, geometry: g, shade, x, y, z };
};
const wheel = (w: number, h: number, l: number, x: number, z: number): Piece =>
  ({ role: 'wheel', geometry: new THREE.CylinderGeometry(0.5, 0.5, 1, 14).rotateZ(Math.PI / 2).scale(w, h, l), shade: 0.06, x, y: h / 2, z });

/** Unit-size vehicles: 1 wide, 1 tall, 1 long. Used both for the crowd and for breakable copies. */
function carPieces(): Piece[] {
  const p = [box('body', 1, 0.44, 1, 0, 0.37, 0, 1), box('glass', 0.92, 0.4, 0.6, 0, 0.78, 0.07, 0.12, 0.17), box('roof', 0.74, 0.03, 0.46, 0, 0.99, 0.07, 1)];
  for (const z of [-0.3, 0.3]) for (const x of [-0.43, 0.43]) p.push(wheel(0.15, 0.42, 0.14, x, z));
  return p;
}
function truckPieces(): Piece[] {
  const p = [
    box('body', 1, 0.8, 0.72, 0, 0.6, 0.14, 1), box('roof', 0.9, 0.5, 0.22, 0, 0.4, -0.37, 0.75), box('glass', 0.82, 0.2, 0.18, 0, 0.66, -0.35, 0.1),
    box('dark', 0.8, 0.09, 0.92, 0, 0.15, 0, 0.08), box('dark', 0.96, 0.05, 0.02, 0, 0.17, 0.49, 0.2),
  ];
  for (const z of [-0.34, 0.22, 0.36]) for (const x of [-0.42, 0.42]) p.push(wheel(0.13, 0.27, 0.1, x, z));
  return p;
}
function merged(pieces: Piece[]): THREE.BufferGeometry {
  const g = mergeGeometries(pieces.map((p) => {
    const c = p.geometry.clone().translate(p.x, p.y, p.z);
    c.deleteAttribute('uv');
    c.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c.getAttribute('position').count * 3).fill(p.shade), 3));
    return c;
  }));
  if (!g) throw new Error('traffic shape failed');
  return g;
}
/** Red light on the road around a car: brightest at its edge, gone at 1. Lies flat, 2 by 2. */
function halo(): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], index: number[] = [], around = 28, rings = [0, 0.45, 0.6, 0.75, 0.88, 1];
  for (const r of rings) for (let i = 0; i < around; i++) {
    const a = (i / around) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), fit = 1 / (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** 0.25, v = Math.min(1, (1 - r) / 0.5) ** 1.8;
    pos.push(c * fit * r, 0, s * fit * r); col.push(v, v, v);
  }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < around; i++) { const a = k * around + i, b = k * around + ((i + 1) % around); index.push(a, b, a + around, b, b + around, a + around); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index);
  return g;
}
function lamps(boxes: number[][]): THREE.BufferGeometry {
  const g = mergeGeometries(boxes.map(([w, h, l, x, y, z]) => new THREE.BoxGeometry(w, h, l).translate(x, y, z)));
  if (!g) throw new Error('lamp shape failed');
  return g;
}

/** One full copy of a traffic car that can bend and lose parts. */
interface Breakable { root: THREE.Group; damage: DamageModel; paint: THREE.MeshStandardMaterial[]; shades: number[]; truck: boolean; owner: number; born: number; heat?: number; size: THREE.Vector3; kind?: number; ride?: ReturnType<typeof singleRide> }

/** A breakable copy of one of the everyday cars of the night map. */
function streetCopy(kind: number, skins: Skin[], sheet: Sheet, cube: THREE.CubeTexture): Breakable {
  const k = KINDS[kind], root = new THREE.Group(), size = new THREE.Vector3(k.wide, k.high, k.long), ride = Object.assign(singleRide(), { wide: k.wide, amber: kind > 2 }), m = bodywork(sheet, cube, ride, true), wheels: THREE.Object3D[] = [];
  for (const p of skins) { const mesh = new THREE.Mesh(p.geometry.clone().scale(size.x, size.y, size.z), m); mesh.name = p.name; if (p.role === 'wheel') { const c = new THREE.Vector3(); mesh.geometry.computeBoundingBox(); mesh.geometry.boundingBox!.getCenter(c); mesh.geometry.translate(-c.x, -c.y, -c.z); mesh.position.copy(c); wheels.push(mesh); } root.add(mesh); }
  const inside = new THREE.Mesh(core(k), coreLook()); inside.name = 'inside'; inside.userData.lining = true; root.add(inside);
  root.visible = false;
  const truck = kind > 2, damage = new DamageModel(root, { wheels, maxEdge: truck ? 0.34 : 0.2, shrug: 4, hold: 1.7, dings: true, seams: SEAMS[kind], panes: [bodywork(sheet, cube, ride, true, 'cracked'), bodywork(sheet, cube, ride, true, 'open')] });
  // how far each spot is pushed in: folded paint cracks off, lamps go out
  root.traverse((o) => { if (o instanceof THREE.Mesh && o.material === m) o.geometry.setAttribute('hurt', new THREE.BufferAttribute(new Float32Array(o.geometry.getAttribute('position').count), 1)); });
  return { root, damage, paint: [], shades: [], truck, owner: -1, born: 0, size, kind, ride };
}


function breakable(pieces: Piece[], truck: boolean): Breakable {
  const root = new THREE.Group();
  const size = truck ? new THREE.Vector3(2.44, 3.4, 9.1) : new THREE.Vector3(1.86, 1.52, 4.6);
  const paint: THREE.MeshStandardMaterial[] = [];
  const shades: number[] = [];
  const wheels: THREE.Object3D[] = [];
  for (const p of pieces) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.1, side: p.role === 'body' || p.role === 'roof' ? THREE.DoubleSide : THREE.FrontSide });
    paint.push(m);
    shades.push(p.shade);
    const g = p.geometry.clone().scale(size.x, size.y, size.z);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(p.role === 'wheel' ? g : g.toNonIndexed(), m);
    if (p.role !== 'wheel') mesh.geometry.computeVertexNormals();
    mesh.name = p.role;
    mesh.position.set(p.x * size.x, p.y * size.y, p.z * size.z);
    mesh.castShadow = mesh.receiveShadow = true;
    if (p.role === 'wheel') wheels.push(mesh);
    root.add(mesh);
  }
  const inside = new THREE.Mesh(new THREE.BoxGeometry(size.x * 0.72, size.y * 0.3, size.z * (truck ? 0.6 : 0.82)), new THREE.MeshStandardMaterial({ color: 0x101113, roughness: 0.9 }));
  inside.position.set(0, size.y * 0.42, 0);
  inside.name = 'inside';
  root.add(inside);
  root.visible = false;
  const damage = new DamageModel(root, { wheels, maxEdge: truck ? 0.34 : 0.17, shrug: 4, hold: 1.7 });
  return { root, damage, paint, shades, truck, owner: -1, born: 0, size };
}

export class TrafficMesh {
  readonly group = new THREE.Group();
  readonly copies: Breakable[] = [];
  private copyOf = new Int16Array(MAX_TRAFFIC).fill(-1);
  private cars: THREE.InstancedMesh;
  private trucks: THREE.InstancedMesh;
  private tails: THREE.InstancedMesh;
  private blinks: THREE.InstancedMesh;
  /** flashing high beams of angry drivers, two at most */
  private beams: THREE.InstancedMesh;
  /** red light under angry drivers */
  private halos: THREE.InstancedMesh; private glow = new Float64Array(12);
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  private q = new THREE.Quaternion();
  private turn = 0;
  /** where every car is drawn: x, z, forward x, forward z, height. And how far the camera is lifted over one */
  private where = new Float32Array(MAX_TRAFFIC * 5); private shape: Traffic | null = null; private lift = 0;

  private fleet: { mesh: THREE.InstancedMesh; ride: ReturnType<typeof instancedRide> }[] = [];

  /** which everyday car stands for traffic car i */
  private kindOf(tr: Traffic, i: number): number { return tr.kind[i] === TRUCK ? 4 : tr.halfLen[i] > 2.8 ? 3 : tr.height[i] < 1.47 ? 0 : tr.height[i] < 1.58 ? 1 : 2; }
  private colour(tr: Traffic, i: number, k: number): number[] { const p = KINDS[k].paints, v = Math.sin(i * 12.9 + tr.born[i] * 78.2) * 43758.5; return p[Math.floor((v - Math.floor(v)) * p.length)]; }

  /** its paint, linear */
  paintOf(i: number, tr: Traffic): readonly number[] { if (this.fleet.length) return this.colour(tr, i, this.kindOf(tr, i)); const v = tr.shade[i]; return [v, v, v]; }

  /** The camera never goes through a car: it rises over whatever is where it wants to be. */
  clear(cam: THREE.Camera, dt: number): void {
    const tr = this.shape; let want = 0, must = 0;
    if (tr?.enabled) for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (!tr.live[i]) continue;
      const o = i * 5, w = this.where, dx = cam.position.x - w[o], dz = cam.position.z - w[o + 1];
      if (dx * dx + dz * dz > 120) continue;
      const along = Math.abs(dx * w[o + 2] + dz * -w[o + 3]), across = Math.abs(dx * w[o + 3] + dz * w[o + 2]);
      const off = Math.hypot(Math.max(0, along - tr.halfLen[i]), Math.max(0, across - tr.halfWid[i])), need = w[o + 4] + 0.4 - cam.position.y;
      if (need <= 0 || off > 1.6) continue;
      want = Math.max(want, need * Math.min(1, (1.6 - off) / 1.1)); if (off < 0.35) must = Math.max(must, need);
    }
    this.lift = Math.max(must, this.lift + (want - this.lift) * (1 - Math.exp(-(want > this.lift ? 14 : 4) * dt)));
    if (this.lift < 0.002) return;
    cam.position.y += this.lift; cam.rotation.x -= Math.atan(this.lift / 7);
  }

  constructor(cube: THREE.CubeTexture | null = null) {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
    const car = carPieces(), truck = truckPieces();
    this.cars = new THREE.InstancedMesh(merged(car), paint, MAX_TRAFFIC);
    this.trucks = new THREE.InstancedMesh(merged(truck), paint, MAX_TRAFFIC);
    this.cars.castShadow = this.cars.receiveShadow = this.trucks.castShadow = this.trucks.receiveShadow = true;
    this.tails = new THREE.InstancedMesh(lamps([[0.24, 0.09, 0.02, -0.33, 0.5, 0.5], [0.24, 0.09, 0.02, 0.33, 0.5, 0.5]]), new THREE.MeshBasicMaterial(), MAX_TRAFFIC);
    // drawn for the right side, mirrored for the left
    this.blinks = new THREE.InstancedMesh(
      lamps([[0.13, 0.11, 0.03, 0.45, 0.4, 0.5], [0.13, 0.09, 0.03, 0.45, 0.42, -0.5], [0.03, 0.06, 0.05, 0.51, 0.52, -0.2]]),
      new THREE.MeshBasicMaterial({ color: 0xffa21a, side: THREE.DoubleSide }), MAX_TRAFFIC);
    const beam = new THREE.MeshBasicMaterial(); beam.color.setRGB(9, 8.6, 7.4);
    this.beams = new THREE.InstancedMesh(lamps([[0.26, 0.11, 0.02, -0.33, 0.46, -0.5], [0.26, 0.11, 0.02, 0.33, 0.46, -0.5]]), beam, 2);
    this.beams.count = 0; this.beams.frustumCulled = false; this.group.add(this.beams);
    this.halos = new THREE.InstancedMesh(halo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 2);
    this.halos.setColorAt(0, new THREE.Color(1, 0, 0)); this.halos.count = 0; this.halos.frustumCulled = false; this.group.add(this.halos);
    const colour = new THREE.Color().setScalar(0.4);
    for (const m of [this.cars, this.trucks, this.tails, this.blinks]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
    for (let i = 0; i < MAX_TRAFFIC; i++) for (const m of [this.cars, this.trucks, this.tails]) m.setColorAt(i, colour);
    if (cube) {
      const sheet = drawSheet();
      KINDS.forEach((k, row) => {
        const skins = skinOf(k, row), ride = Object.assign(instancedRide(MAX_TRAFFIC), { amber: row > 2 }), mesh = new THREE.InstancedMesh(whole(skins), bodywork(sheet, cube, ride), MAX_TRAFFIC);
        mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = -6; this.fleet.push({ mesh, ride }); this.group.add(mesh);
        for (let n = 0; n < [5, 4, 4, 3, 2][row]; n++) { const c = streetCopy(row, skins, sheet, cube); this.copies.push(c); this.group.add(c.root); }
      });
      this.cars.visible = this.trucks.visible = this.tails.visible = this.blinks.visible = false; // these cars signal with their own lamps
    } else for (let i = 0; i < BUDGET.copies; i++) { const big = i >= BUDGET.copies - BUDGET.trucks, c = breakable(big ? truck : car, big); this.copies.push(c); this.group.add(c.root); }
    // a copy that is not in use stands nowhere: no need to work out where its parts are
    for (const { root } of this.copies) { const place = root.updateMatrixWorld; root.updateMatrixWorld = function (force): void { if (this.visible) place.call(this, force); }; }
  }

  /** The breakable copy for a traffic car, swapped in the first time it is hit. */
  copy(i: number, tr: Traffic, playerS: number): Breakable | null {
    if (this.copyOf[i] >= 0) return this.copies[this.copyOf[i]];
    const truck = tr.kind[i] === TRUCK;
    let pick = -1, far = 60;
    for (let k = 0; k < this.copies.length; k++) {
      const c = this.copies[k];
      if (c.kind === undefined ? c.truck !== truck : c.kind !== this.kindOf(tr, i)) continue;
      if (c.owner < 0) { pick = k; break; }
      const d = Math.abs(tr.s[c.owner] - playerS);
      if (d > far) { far = d; pick = k; }
    }
    if (pick < 0) return null;
    this.free(pick);
    const c = this.copies[pick];
    c.owner = i;
    c.born = tr.born[i];
    c.root.visible = true;
    c.root.scale.set((tr.halfWid[i] * 2) / c.size.x, tr.height[i] / c.size.y, (tr.halfLen[i] * 2) / c.size.z);
    for (let k = 0; k < c.paint.length; k++) c.paint[k].color.setScalar(c.shades[k] * tr.shade[i]);
    if (c.ride) { const t = this.colour(tr, i, c.kind!); c.ride.values[2].set(t[0], t[1], t[2], this.heat(tr, i, 0)); }
    this.copyOf[i] = pick;
    return c;
  }

  private free(k: number): void {
    const c = this.copies[k];
    if (c.owner < 0) return;
    this.copyOf[c.owner] = -1;
    c.owner = -1;
    c.root.visible = false;
    c.damage.repair();
  }

  /** Put a copy exactly where the simulation has the car right now (no blending). */
  snap(c: Breakable, i: number, crash: CrashWorld, tr: Traffic, road: Road, ox: number, oz: number): void {
    const k = i + 1;
    if (crash.active[k]) {
      c.root.position.set(crash.x[k] - ox, crash.y[k], crash.z[k] - oz);
      c.root.quaternion.fromArray(crash.q, k * 4);
    } else {
      const p = road.at(tr.s[i], this.pt);
      c.root.position.set(p.x + Math.cos(p.psi) * tr.d[i] - ox, 0, p.z + Math.sin(p.psi) * tr.d[i] - oz);
      c.root.quaternion.set(0, Math.sin(-(p.psi + tr.yaw[i]) / 2), 0, Math.cos((p.psi + tr.yaw[i]) / 2));
    }
    c.root.updateMatrixWorld(true);
  }

  /** How red an angry driver glows. The closer to its end, the more it flickers. */
  private heat(tr: Traffic, i: number, time: number): number {
    if (tr.rage[i] <= 0 || tr.wreck[i]) return 0;
    const level = tr.level[i]; // annoyed: faint. Angry: steady. Psycho: bright and throbbing fast
    return K.rageGlow * [0, 0.45, 0.9, 1.35][level] * (0.85 + (level > 2 ? 0.3 : 0.12) * Math.sin(time * (level > 2 ? 15 : 5))) * (tr.hurt[i] > 0.5 && Math.sin(time * 31) + Math.sin(time * 47) > 1.9 - tr.hurt[i] * 1.6 ? 0.35 : 1);
  }

  /** Red light on the road under and around car i, tilted like the road there. */
  private shine(tr: Traffic, road: Road, i: number, m: Float64Array, heat: number, w: number, l: number): void {
    const g = this.glow, psi = road.at(tr.s[i], this.pt).psi, cs = Math.cos(psi), sn = Math.sin(psi), n = this.halos.count++;
    g.set(m); g[1] = 0; g[3] = g[5] = 0; g[4] = 1; g[10] = 0.05;
    if (this.rise) {
      this.rise(tr.s[i], tr.d[i] + 1, m[9] + cs, m[11] + sn, this.hill); const right = this.hill.up;
      this.rise(tr.s[i], tr.d[i] - 1, m[9] - cs, m[11] - sn, this.hill); g[1] = (right - this.hill.up) / 2; g[10] += (right + this.hill.up) / 2; g[7] = -this.hill.steep;
    } else g[7] = 0;
    this.put(this.halos.instanceMatrix.array as Float32Array, n, g, w / 2 + 1.3, 1, l / 2 + 1.5);
    const c = this.halos.instanceColor!.array as Float32Array; c[n * 3] = 1.5 * heat; c[n * 3 + 1] = 0.03 * heat; c[n * 3 + 2] = 0.015 * heat;
  }

  private hide(a: Float32Array, i: number): void { a.fill(0, i * 16, i * 16 + 16); }

  /** matrix from three axes scaled by width, height, length */
  private put(a: Float32Array, i: number, m: Float64Array, w: number, h: number, l: number): void {
    const o = i * 16;
    for (let k = 0; k < 3; k++) { a[o + k] = m[k] * w; a[o + 4 + k] = m[3 + k] * h; a[o + 8 + k] = m[6 + k] * l; a[o + 12 + k] = m[9 + k]; }
    a[o + 3] = a[o + 7] = a[o + 11] = 0;
    a[o + 15] = 1;
  }
  private m = new Float64Array(12);

  /** Do a little bending work, one car per frame. */
  work(budget: number): void {
    for (let n = 0; n < this.copies.length; n++) {
      this.turn = (this.turn + 1) % this.copies.length;
      const c = this.copies[this.turn];
      if (c.owner >= 0 && c.damage.busy) { c.damage.update(budget); return; }
    }
  }

  /** On a map with hills: how far a spot lies above the flat plane under the player, and how much steeper it is there. */
  rise: ((s: number, d: number, x: number, z: number, out: { up: number; steep: number }) => void) | null = null;
  private hill = { up: 0, steep: 0 };

  update(tr: Traffic, crash: CrashWorld, road: Road, alpha: number, ox: number, oz: number, time: number): void {
    this.group.visible = tr.enabled;
    if (!tr.enabled) { for (let k = 0; k < this.copies.length; k++) this.free(k); return; }
    const p = this.pt, m = this.m;
    const ca = this.cars.instanceMatrix.array as Float32Array;
    const ka = this.trucks.instanceMatrix.array as Float32Array;
    const ta = this.tails.instanceMatrix.array as Float32Array;
    const ba = this.blinks.instanceMatrix.array as Float32Array;
    const cc = this.cars.instanceColor!.array as Float32Array;
    const kc = this.trucks.instanceColor!.array as Float32Array;
    const tc = this.tails.instanceColor!.array as Float32Array;
    const lit = time % 0.72 < 0.4;
    this.beams.count = this.halos.count = 0;
    for (const f of this.fleet) f.mesh.count = 0;
    for (let k = 0; k < this.copies.length; k++) {
      const c = this.copies[k];
      if (c.owner >= 0 && (!tr.live[c.owner] || tr.born[c.owner] !== c.born)) this.free(k);
    }
    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (!tr.live[i]) { this.hide(ca, i); this.hide(ka, i); this.hide(ta, i); this.hide(ba, i); continue; }
      const truck = tr.kind[i] === TRUCK;
      const slot = i + 1;
      const w = tr.halfWid[i] * 2, l = tr.halfLen[i] * 2, h = tr.height[i];
      const q = this.q;
      const body = crash.active[slot] === 1;
      if (body) {
        const o = slot * 4;
        // shortest-way blend between two physics steps
        const dot = crash.q[o] * crash.pq[o] + crash.q[o + 1] * crash.pq[o + 1] + crash.q[o + 2] * crash.pq[o + 2] + crash.q[o + 3] * crash.pq[o + 3];
        const sg = dot < 0 ? -1 : 1, b = 1 - alpha;
        q.set(crash.pq[o] * b * sg + crash.q[o] * alpha, crash.pq[o + 1] * b * sg + crash.q[o + 1] * alpha, crash.pq[o + 2] * b * sg + crash.q[o + 2] * alpha, crash.pq[o + 3] * b * sg + crash.q[o + 3] * alpha).normalize();
        m[0] = 1 - 2 * (q.y * q.y + q.z * q.z); m[1] = 2 * (q.x * q.y + q.w * q.z); m[2] = 2 * (q.x * q.z - q.w * q.y);
        m[3] = 2 * (q.x * q.y - q.w * q.z); m[4] = 1 - 2 * (q.x * q.x + q.z * q.z); m[5] = 2 * (q.y * q.z + q.w * q.x);
        m[6] = 2 * (q.x * q.z + q.w * q.y); m[7] = 2 * (q.y * q.z - q.w * q.x); m[8] = 1 - 2 * (q.x * q.x + q.y * q.y);
        m[9] = crash.px[slot] * b + crash.x[slot] * alpha - ox; m[10] = crash.py[slot] * b + crash.y[slot] * alpha; m[11] = crash.pz[slot] * b + crash.z[slot] * alpha - oz;
      } else {
        const s = tr.ps[i] + (tr.s[i] - tr.ps[i]) * alpha;
        const d = tr.pd[i] + (tr.d[i] - tr.pd[i]) * alpha;
        const yaw = tr.pyaw[i] + (tr.yaw[i] - tr.pyaw[i]) * alpha;
        road.at(s, p);
        const sn = Math.sin(p.psi + yaw), cs = Math.cos(p.psi + yaw);
        q.set(0, Math.sin(-(p.psi + yaw) / 2), 0, Math.cos((p.psi + yaw) / 2));
        m[0] = cs; m[1] = tr.lean[i]; m[2] = sn; m[3] = 0; m[4] = 1; m[5] = 0; m[6] = -sn; m[7] = tr.dive[i]; m[8] = cs;
        m[9] = p.x + Math.cos(p.psi) * d - ox; m[10] = 0; m[11] = p.z + Math.sin(p.psi) * d - oz;
      }
      if (this.rise) { this.rise(tr.s[i], tr.d[i], m[9], m[11], this.hill); m[10] += this.hill.up; if (!body) m[7] -= this.hill.steep; }
      const o5 = i * 5; this.where[o5] = m[9]; this.where[o5 + 1] = m[11]; this.where[o5 + 2] = -m[6]; this.where[o5 + 3] = m[8]; this.where[o5 + 4] = m[10] + h; this.shape = tr;
      const copy = this.copyOf[i] >= 0 ? this.copies[this.copyOf[i]] : null;
      if (copy) {
        copy.root.position.set(m[9], m[10], m[11]);
        copy.root.quaternion.copy(q);
        this.hide(ca, i); this.hide(ka, i);
      } else { this.put(truck ? ka : ca, i, m, w, h, l); this.hide(truck ? ca : ka, i); }
      const heat = this.heat(tr, i, time);
      if (heat > 0 && this.halos.count < 2 && !(body && crash.y[slot] > 0.4)) this.shine(tr, road, i, m, heat, w, l);
      if (this.fleet.length) {
        const kind = this.kindOf(tr, i), f = this.fleet[kind], way = road.at(tr.s[i], p).psi + tr.yaw[i], up = this.rise ? road.height(tr.s[i]) + road.bank(tr.s[i]) * tr.d[i] : 0;
        // a crashed car shows its hazard lamps by its own, bent, lamps
        const warn = tr.wreck[i] > 0 || (body && tr.hurt[i] > 0.1), on = tr.wreck[i] === 3 ? -0.15 : warn ? 0 : tr.braking[i], turn = lit && tr.wreck[i] !== 3 ? (warn ? 2 : tr.lamp(i)) : 0, wx = m[9] + ox, wz = m[11] + oz;
        if (copy) { copy.ride!.values[0].set(tr.s[i], tr.d[i], way, on); copy.ride!.values[1].set(wx, up, wz, turn); copy.ride!.values[2].w = heat; }
        else {
          const n = f.mesh.count++, [a, b2, c2] = f.ride.data, t = this.colour(tr, i, kind);
          this.put(f.mesh.instanceMatrix.array as Float32Array, n, m, w, h, l);
          a.setXYZW(n, tr.s[i], tr.d[i], way, on); b2.setXYZW(n, wx, up, wz, turn); c2.setXYZW(n, t[0], t[1], t[2], heat);
        }
      } else if (copy && copy.heat !== heat) { copy.heat = heat; for (let k = 0; k < copy.paint.length; k++) if (copy.shades[k] > 0.5) copy.paint[k].emissive.setRGB(0.4 * heat, 0, 0); }
      const dead = tr.wreck[i] === 3;
      const lampH = truck ? 1.7 : h; // truck lamps sit low, like a car's
      if (dead || (copy && copy.damage.rear > 0.14)) this.hide(ta, i); else this.put(ta, i, m, w, lampH, l * 1.004);
      const sig = tr.lamp(i);
      const hazard = (body && tr.hurt[i] > 0.1) || (tr.wreck[i] > 0 && !dead);
      if (lit && (sig !== 0 || hazard) && !(copy && Math.max(copy.damage.rear, copy.damage.front) > 0.3)) this.put(ba, i, m, w * 1.01 * (sig || 1), lampH, l * 1.008); else this.hide(ba, i);
      if (tr.flash[i] && this.beams.count < 2) this.put(this.beams.instanceMatrix.array as Float32Array, this.beams.count++, m, w * 1.01, lampH, l * 1.012);
      const c = truck ? kc : cc;
      c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = tr.shade[i];
      if (heat > 0) { c[i * 3] += 0.9 * heat; c[i * 3 + 1] *= 0.06; c[i * 3 + 2] *= 0.05; }
      const b = tr.braking[i] ? 1 : 0.28;
      tc[i * 3] = b; tc[i * 3 + 1] = b * 0.06; tc[i * 3 + 2] = b * 0.04;
    }
    if (!this.fleet.length) for (const x of [this.cars, this.trucks, this.tails]) { x.instanceMatrix.needsUpdate = true; x.instanceColor!.needsUpdate = true; }
    this.halos.instanceColor!.needsUpdate = this.halos.instanceMatrix.needsUpdate = this.blinks.instanceMatrix.needsUpdate = this.beams.instanceMatrix.needsUpdate = true;
    for (const f of this.fleet) {
      const n = f.mesh.count; f.mesh.visible = n > 0; if (!n) continue;
      for (const a of [f.mesh.instanceMatrix, ...f.ride.data]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } // only the cars there are
    }
  }
}

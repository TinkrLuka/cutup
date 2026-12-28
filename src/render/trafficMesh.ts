import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAX_TRAFFIC, TRUCK, type Traffic } from '../sim/traffic.ts';
import type { Road, RoadPoint } from '../sim/road.ts';

/** Unit-size block car: 1 wide, 1 tall, 1 long, scaled per instance. */
function blockCar(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, l: number, x: number, y: number, z: number, c: number, taper = 0): void => {
    const g = new THREE.BoxGeometry(w, h, l);
    const p = g.getAttribute('position');
    if (taper) for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * (1 - taper), p.getY(i), p.getZ(i) * (1 - taper * 1.1));
    g.translate(x, y, z);
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    const n = g.getAttribute('position').count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(c), 3));
    parts.push(g);
  };
  box(1, 0.44, 1, 0, 0.37, 0, 1);
  box(0.92, 0.4, 0.6, 0, 0.78, 0.07, 0.12, 0.17);
  box(0.74, 0.03, 0.46, 0, 0.99, 0.07, 1);
  for (const x of [-0.42, 0.42]) for (const z of [-0.3, 0.3]) box(0.17, 0.42, 0.15, x, 0.2, z, 0.06);
  const g = mergeGeometries(parts);
  if (!g) throw new Error('traffic shape failed');
  return g;
}

/** Plain box truck in the same unit size. */
function blockTruck(): THREE.BufferGeometry {
  const box = (w: number, h: number, l: number, y: number, z: number, c: number, x = 0): THREE.BufferGeometry => {
    const g = new THREE.BoxGeometry(w, h, l).translate(x, y, z);
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(c), 3));
    return g;
  };
  const parts = [
    box(1, 0.8, 0.72, 0.6, 0.14, 1), box(0.9, 0.5, 0.22, 0.4, -0.37, 0.75), box(0.82, 0.2, 0.18, 0.66, -0.35, 0.1),
    box(0.8, 0.09, 0.92, 0.15, 0, 0.08), box(0.96, 0.05, 0.02, 0.17, 0.49, 0.2),
  ];
  for (const x of [-0.4, 0.4]) for (const z of [-0.34, 0.22, 0.36]) parts.push(box(0.16, 0.27, 0.1, 0.135, z, 0.05, x));
  const g = mergeGeometries(parts);
  if (!g) throw new Error('truck shape failed');
  return g;
}

function lamps(boxes: number[][]): THREE.BufferGeometry {
  const g = mergeGeometries(boxes.map(([w, h, l, x, y, z]) => new THREE.BoxGeometry(w, h, l).translate(x, y, z)));
  if (!g) throw new Error('lamp shape failed');
  return g;
}

export class TrafficMesh {
  readonly group = new THREE.Group();
  private cars: THREE.InstancedMesh;
  private trucks: THREE.InstancedMesh;
  private tails: THREE.InstancedMesh;
  private blinks: THREE.InstancedMesh;
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };

  constructor() {
    this.cars = new THREE.InstancedMesh(blockCar(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }), MAX_TRAFFIC);
    this.trucks = new THREE.InstancedMesh(blockTruck(), this.cars.material, MAX_TRAFFIC);
    this.cars.castShadow = this.cars.receiveShadow = this.trucks.castShadow = this.trucks.receiveShadow = true;
    this.tails = new THREE.InstancedMesh(lamps([[0.24, 0.09, 0.02, -0.33, 0.5, 0.5], [0.24, 0.09, 0.02, 0.33, 0.5, 0.5]]), new THREE.MeshBasicMaterial(), MAX_TRAFFIC);
    // drawn for the right side, mirrored for the left
    this.blinks = new THREE.InstancedMesh(
      lamps([[0.13, 0.11, 0.03, 0.45, 0.4, 0.5], [0.13, 0.09, 0.03, 0.45, 0.42, -0.5], [0.03, 0.06, 0.05, 0.51, 0.52, -0.2]]),
      new THREE.MeshBasicMaterial({ color: 0xffa21a, side: THREE.DoubleSide }), MAX_TRAFFIC);
    const colour = new THREE.Color();
    for (const m of [this.cars, this.trucks, this.tails, this.blinks]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      this.group.add(m);
    }
    for (let i = 0; i < MAX_TRAFFIC; i++) { this.cars.setColorAt(i, colour.setScalar(0.4)); this.trucks.setColorAt(i, colour); this.tails.setColorAt(i, colour); }
  }

  private place(a: Float32Array, i: number, x: number, z: number, sn: number, cs: number, w: number, h: number, l: number, dive = 0, lean = 0): void {
    const o = i * 16;
    a[o] = cs * w; a[o + 1] = lean * w; a[o + 2] = sn * w; a[o + 3] = 0;
    a[o + 4] = 0; a[o + 5] = h; a[o + 6] = 0; a[o + 7] = 0;
    a[o + 8] = -sn * l; a[o + 9] = dive * l; a[o + 10] = cs * l; a[o + 11] = 0;
    a[o + 12] = x; a[o + 13] = 0; a[o + 14] = z; a[o + 15] = 1;
  }

  update(tr: Traffic, road: Road, alpha: number, ox: number, oz: number, time: number): void {
    const p = this.pt;
    const ca = this.cars.instanceMatrix.array as Float32Array;
    const ta = this.tails.instanceMatrix.array as Float32Array;
    const ba = this.blinks.instanceMatrix.array as Float32Array;
    const ka = this.trucks.instanceMatrix.array as Float32Array;
    const kc = this.trucks.instanceColor!.array as Float32Array;
    const cc = this.cars.instanceColor!.array as Float32Array;
    const tc = this.tails.instanceColor!.array as Float32Array;
    const lit = time % 0.72 < 0.4;
    this.group.visible = tr.enabled;
    if (!tr.enabled) return;
    for (let i = 0; i < MAX_TRAFFIC; i++) {
      const truck = tr.kind[i] === TRUCK;
      this.place(truck ? ca : ka, i, 0, 0, 0, 1, 0, 0, 0);
      if (!tr.live[i]) {
        this.place(ka, i, 0, 0, 0, 1, 0, 0, 0);
        this.place(ca, i, 0, 0, 0, 1, 0, 0, 0);
        this.place(ta, i, 0, 0, 0, 1, 0, 0, 0);
        this.place(ba, i, 0, 0, 0, 1, 0, 0, 0);
        continue;
      }
      const s = tr.ps[i] + (tr.s[i] - tr.ps[i]) * alpha;
      const d = tr.pd[i] + (tr.d[i] - tr.pd[i]) * alpha;
      const yaw = tr.pyaw[i] + (tr.yaw[i] - tr.pyaw[i]) * alpha;
      road.at(s, p);
      const x = p.x + Math.cos(p.psi) * d - ox;
      const z = p.z + Math.sin(p.psi) * d - oz;
      const sn = Math.sin(p.psi + yaw), cs = Math.cos(p.psi + yaw);
      const w = tr.halfWid[i] * 2, l = tr.halfLen[i] * 2, h = tr.height[i];
      const dive = tr.dive[i], lean = tr.lean[i];
      this.place(truck ? ka : ca, i, x, z, sn, cs, w, h, l, dive, lean);
      const lampH = truck ? 1.7 : h; // truck lamps sit low, like a car's
      this.place(ta, i, x, z, sn, cs, w, lampH, l * 1.004, dive, lean);
      const wrecked = tr.knocked[i] > 0 || tr.wreck[i] > 0;
      const sig = tr.lamp(i);
      const on = lit && (sig !== 0 || wrecked);
      this.place(ba, i, x, z, sn, cs, on ? w * 1.01 * (sig || 1) : 0, on ? lampH : 0, on ? l * 1.008 : 0, dive, on ? lean * (sig || 1) : 0);
      kc[i * 3] = kc[i * 3 + 1] = kc[i * 3 + 2] = tr.shade[i];
      cc[i * 3] = cc[i * 3 + 1] = cc[i * 3 + 2] = tr.shade[i];
      const b = tr.braking[i] || wrecked ? 1 : 0.28;
      tc[i * 3] = b; tc[i * 3 + 1] = b * 0.06; tc[i * 3 + 2] = b * 0.04;
    }
    this.trucks.instanceMatrix.needsUpdate = this.trucks.instanceColor!.needsUpdate = true;
    this.cars.instanceMatrix.needsUpdate = this.tails.instanceMatrix.needsUpdate = this.blinks.instanceMatrix.needsUpdate = true;
    this.cars.instanceColor!.needsUpdate = this.tails.instanceColor!.needsUpdate = true;
  }
}

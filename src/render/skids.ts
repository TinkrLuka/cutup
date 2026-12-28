import * as THREE from 'three/webgpu';
import type { Car } from '../sim/car.ts';

const QUADS = 1400;
const HALF = 0.11;

/** Tire marks: one ring of quads, oldest overwritten first. */
export class Skids {
  readonly mesh: THREE.Mesh;
  private pos: Float32Array;
  private col: Float32Array;
  private next = 0;
  private lastX = new Float64Array(4);
  private lastZ = new Float64Array(4);
  private lastA = new Float32Array(4);
  private on = new Uint8Array(4);
  private dirty = false;

  constructor() {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(QUADS * 12);
    this.col = new Float32Array(QUADS * 16);
    const nor = new Float32Array(QUADS * 12);
    const idx = new Uint16Array(QUADS * 6);
    for (let q = 0; q < QUADS; q++) {
      idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 1, q * 4 + 3, q * 4 + 2], q * 6);
      for (let v = 0; v < 4; v++) nor[(q * 4 + v) * 3 + 1] = 1;
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  /** The render origin moved: slide old marks to match. */
  shift(dx: number, dz: number): void {
    for (let i = 0; i < this.pos.length; i += 3) { this.pos[i] -= dx; this.pos[i + 2] -= dz; }
    this.dirty = true;
  }

  /** Call once per physics step. */
  record(car: Car, ox: number, oz: number): void {
    for (let i = 0; i < 4; i++) {
      const a = car.speed > 3 ? Math.min(0.6, Math.max(0, (car.wheelSlip[i] - 1.05) * 0.4)) : 0;
      if (a <= 0.02) { this.on[i] = 0; continue; }
      const x = car.wheelX[i], z = car.wheelZ[i];
      if (!this.on[i]) { this.on[i] = 1; this.lastX[i] = x; this.lastZ[i] = z; this.lastA[i] = 0; continue; }
      const dx = x - this.lastX[i], dz = z - this.lastZ[i];
      const len = Math.hypot(dx, dz);
      if (len < 0.45) continue;
      if (len > 4) { this.lastX[i] = x; this.lastZ[i] = z; this.lastA[i] = 0; continue; } // car was moved by a reset
      const nx = (-dz / len) * HALF, nz = (dx / len) * HALF;
      const o = this.next * 12;
      const p = this.pos;
      const y = 0.006;
      const px = this.lastX[i] - ox, pz = this.lastZ[i] - oz, qx = x - ox, qz = z - oz;
      p[o] = px - nx; p[o + 1] = y; p[o + 2] = pz - nz;
      p[o + 3] = px + nx; p[o + 4] = y; p[o + 5] = pz + nz;
      p[o + 6] = qx - nx; p[o + 7] = y; p[o + 8] = qz - nz;
      p[o + 9] = qx + nx; p[o + 10] = y; p[o + 11] = qz + nz;
      const c = this.next * 16;
      for (let v = 0; v < 4; v++) {
        this.col[c + v * 4] = this.col[c + v * 4 + 1] = this.col[c + v * 4 + 2] = 0.012;
        this.col[c + v * 4 + 3] = v < 2 ? this.lastA[i] : a;
      }
      this.next = (this.next + 1) % QUADS;
      this.lastX[i] = x; this.lastZ[i] = z; this.lastA[i] = a;
      this.dirty = true;
    }
  }

  clear(): void { this.pos.fill(0); this.on.fill(0); this.dirty = true; }

  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.mesh.geometry.getAttribute('position').needsUpdate = true;
    this.mesh.geometry.getAttribute('color').needsUpdate = true;
  }
}

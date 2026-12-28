import * as THREE from 'three/webgpu';
import { BUDGET } from '../device.ts';
import { K } from '../sim/knobs.ts';
import { attribute, float, length, mx_noise_float, mx_worley_noise_vec2, positionLocal, smoothstep, uv, vec3, vec4 } from 'three/tsl';

const SMOKE = BUDGET.smoke, SPARK = BUDGET.sparks, SHARD = BUDGET.shards, CHUNK = 40;

/** Glass full of cracks, for any window of any car. */
export function crackedGlassMaterial(): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide });
  const cell = mx_worley_noise_vec2(positionLocal.mul(9));
  const fine = mx_worley_noise_vec2(positionLocal.mul(23));
  const line = float(1).sub(smoothstep(0.0, 0.07, cell.y.sub(cell.x))).max(float(0.55).mul(float(1).sub(smoothstep(0.0, 0.09, fine.y.sub(fine.x)))));
  const haze = mx_noise_float(positionLocal.mul(4)).mul(0.05).add(0.09);
  m.colorNode = vec3(line.mul(0.62).add(haze)) as unknown as THREE.Node<'color'>;
  return m;
}

/** A pool of flat pieces that always face the camera. */
class Puffs {
  readonly mesh: THREE.InstancedMesh;
  readonly life: Float32Array; readonly age: Float32Array;
  readonly p: Float32Array; readonly v: Float32Array;
  readonly size: Float32Array; readonly grow: Float32Array;
  readonly look: Float32Array;
  private next = 0;
  readonly n: number;
  constructor(n: number, material: THREE.Material) {
    this.n = n;
    const g = new THREE.PlaneGeometry(1, 1);
    this.look = new Float32Array(n * 4);
    g.setAttribute('aLook', new THREE.InstancedBufferAttribute(this.look, 4));
    this.mesh = new THREE.InstancedMesh(g, material, n);
    (this.mesh.instanceMatrix.array as Float32Array).fill(0);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.life = new Float32Array(n); this.age = new Float32Array(n).fill(1e9);
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3);
    this.size = new Float32Array(n); this.grow = new Float32Array(n);
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, grow: number, life: number): number {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.size[i] = size; this.grow[i] = grow; this.life[i] = life; this.age[i] = 0;
    return i;
  }
}

interface Chunk { object: THREE.Object3D; v: THREE.Vector3; spin: THREE.Vector3; rest: number; on: boolean }

/** Smoke, sparks, broken glass and loose parts. Fixed pools, nothing created while driving. */
export class Effects {
  readonly group = new THREE.Group();
  private smoke: Puffs;
  private sparks: Puffs;
  private shards: THREE.InstancedMesh;
  private sp = new Float32Array(SHARD * 3); private sv = new Float32Array(SHARD * 3);
  private sr = new Float32Array(SHARD * 4); private sAge = new Float32Array(SHARD).fill(1e9); private sSize = new Float32Array(SHARD);
  private sNext = 0;
  private chunks: Chunk[] = [];
  private live = false;

  constructor() {
    const smoke = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const look = attribute<'vec4'>('aLook', 'vec4');
    const r = length(uv().sub(0.5)).mul(2);
    const wisp = mx_noise_float(vec3(uv().mul(3.2), look.w.mul(7))).mul(0.35).add(0.8);
    smoke.outputNode = vec4(look.xyz, float(1).sub(smoothstep(0.15, 1, r)).mul(look.w).mul(wisp));
    this.smoke = new Puffs(SMOKE, smoke);
    const spark = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    spark.outputNode = vec4(look.xyz, float(1).sub(smoothstep(0.1, 1, r)).mul(look.w));
    this.sparks = new Puffs(SPARK, spark);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, -0.4, 0.5, 0, -0.3, 0.1, 0, 0.6]), 3));
    tri.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    this.shards = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ color: 0xa9c2c4, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide }), SHARD);
    (this.shards.instanceMatrix.array as Float32Array).fill(0);
    this.shards.frustumCulled = false;
    this.group.add(this.smoke.mesh, this.sparks.mesh, this.shards);
    for (let i = 0; i < CHUNK; i++) this.chunks.push({ object: this.group, v: new THREE.Vector3(), spin: new THREE.Vector3(), rest: 0, on: false });
  }

  puff(x: number, y: number, z: number, vx: number, vy: number, vz: number, dark: number, size: number, alpha: number, life: number): void {
    const i = this.smoke.add(x, y, z, vx, vy, vz, size, size * 1.5, life);
    const l = this.smoke.look;
    l[i * 4] = l[i * 4 + 1] = l[i * 4 + 2] = dark;
    this.smoke.v[i * 3 + 1] = vy;
    l[i * 4 + 3] = alpha;
    this.live = true;
  }

  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number): void {
    const i = this.sparks.add(x, y, z, vx, vy, vz, 0.03 + Math.random() * 0.03, 0, 0.25 + Math.random() * K.sparkLife);
    const l = this.sparks.look;
    l[i * 4] = 4; l[i * 4 + 1] = 1.9 + Math.random(); l[i * 4 + 2] = 0.5; l[i * 4 + 3] = 1;
    this.live = true;
  }

  glass(x: number, y: number, z: number, vx: number, vy: number, vz: number, area: number): void {
    const n = K.glassBits <= 0 ? 0 : Math.min(200, 18 + Math.round(area * K.glassBits));
    const w = Math.sqrt(area) * 0.5;
    for (let k = 0; k < n; k++) {
      const i = this.sNext;
      this.sNext = (this.sNext + 1) % SHARD;
      const o = i * 3;
      const r = (): number => Math.random() * 2 - 1;
      this.sp[o] = x + r() * w; this.sp[o + 1] = y + r() * 0.2; this.sp[o + 2] = z + r() * w;
      this.sv[o] = vx * 0.85 + r() * K.glassSpread; this.sv[o + 1] = vy + 1 + Math.random() * K.glassUp; this.sv[o + 2] = vz * 0.85 + r() * K.glassSpread;
      this.sr[i * 4] = Math.random() * 6; this.sr[i * 4 + 1] = Math.random() * 6; this.sr[i * 4 + 2] = r() * 16; this.sr[i * 4 + 3] = r() * 16;
      this.sAge[i] = 0;
      this.sSize[i] = 0.025 + Math.random() * 0.065;
    }
    this.live = true;
  }

  /** Let a part fly. It is moved into the scene where it is. */
  throwPart(object: THREE.Object3D, vx: number, vy: number, vz: number): void {
    let c = this.chunks[0];
    for (const k of this.chunks) { if (!k.on) { c = k; break; } if (k.rest > c.rest) c = k; }
    if (c.on && c.object.parent === this.group) c.object.visible = false;
    this.group.attach(object);
    c.object = object; c.on = true; c.rest = 0;
    const r = (): number => Math.random() * 2 - 1;
    c.v.set(vx * 0.9 + r() * K.partFling, vy + 1.5 + Math.random() * K.partUp, vz * 0.9 + r() * K.partFling);
    c.spin.set(r() * 8, r() * 6, r() * 8);
    this.live = true;
  }

  /** Forget parts that were put back on a car or left far behind. */
  release(object: THREE.Object3D): void { for (const c of this.chunks) if (c.object === object) c.on = false; }

  /** Remove all smoke, sparks and glass at once. */
  clear(): void {
    this.smoke.age.fill(1e9); this.sparks.age.fill(1e9); this.sAge.fill(1e9);
    for (const c of this.chunks) c.on = false;
    this.live = true;
  }

  shift(dx: number, dz: number): void {
    for (const a of [this.smoke.p, this.sparks.p, this.sp]) for (let i = 0; i < a.length; i += 3) { a[i] -= dx; a[i + 2] -= dz; }
    for (const c of this.chunks) if (c.on && c.object.parent === this.group) { c.object.position.x -= dx; c.object.position.z -= dz; }
  }

  private box = new THREE.Box3();
  update(dt: number, camera: THREE.Camera): void {
    this.smoke.mesh.visible = this.sparks.mesh.visible = this.shards.visible = this.live;
    if (!this.live || dt <= 0) return;
    let any = false;
    const e = camera.matrixWorld.elements;
    for (const s of [this.smoke, this.sparks]) {
      const m = s.mesh.instanceMatrix.array as Float32Array;
      const smoke = s === this.smoke;
      for (let i = 0; i < s.n; i++) {
        const o = i * 16;
        if (s.age[i] >= s.life[i]) { if (m[o + 15] !== 0) m.fill(0, o, o + 16); continue; }
        any = true;
        s.age[i] += dt;
        const t = Math.min(1, s.age[i] / s.life[i]);
        const k = i * 3;
        const drag = Math.exp(-(smoke ? K.smokeDrag : 0.6) * dt);
        s.v[k] *= drag; s.v[k + 2] *= drag;
        s.v[k + 1] = smoke ? s.v[k + 1] * drag + K.smokeRise * dt : s.v[k + 1] - K.gravity * dt;
        s.p[k] += s.v[k] * dt; s.p[k + 1] += s.v[k + 1] * dt; s.p[k + 2] += s.v[k + 2] * dt;
        if (!smoke && s.p[k + 1] < 0.02) { s.p[k + 1] = 0.02; s.v[k + 1] *= -K.sparkBounce; }
        if (t >= 1) { m.fill(0, o, o + 16); continue; }
        const size = s.size[i] + s.grow[i] * s.age[i];
        let ux = e[4], uy = e[5], uz = e[6], long = size;
        if (!smoke) {
          // stretch sparks along their flight
          const sp = Math.hypot(s.v[k], s.v[k + 1], s.v[k + 2]) || 1;
          ux = s.v[k] / sp; uy = s.v[k + 1] / sp; uz = s.v[k + 2] / sp;
          long = size + sp * 0.016;
        }
        m[o] = e[0] * size; m[o + 1] = e[1] * size; m[o + 2] = e[2] * size; m[o + 3] = 0;
        m[o + 4] = ux * long; m[o + 5] = uy * long; m[o + 6] = uz * long; m[o + 7] = 0;
        m[o + 8] = e[8]; m[o + 9] = e[9]; m[o + 10] = e[10]; m[o + 11] = 0;
        m[o + 12] = s.p[k]; m[o + 13] = s.p[k + 1]; m[o + 14] = s.p[k + 2]; m[o + 15] = 1;
        const a = i * 4 + 3;
        s.look[a] *= smoke ? Math.exp((-1.9 * dt) / s.life[i]) * (t > 0.7 ? 1 - dt * 3 : 1) : Math.exp(-2.5 * dt);
      }
      s.mesh.instanceMatrix.needsUpdate = true;
      s.mesh.geometry.getAttribute('aLook').needsUpdate = true;
    }
    const m = this.shards.instanceMatrix.array as Float32Array;
    let moved = false;
    for (let i = 0; i < SHARD; i++) {
      if (this.sAge[i] > 14) { if (m[i * 16 + 15] !== 0) { m.fill(0, i * 16, i * 16 + 16); moved = true; } continue; }
      any = true;
      this.sAge[i] += dt;
      const o = i * 3, r = i * 4;
      const still = this.sp[o + 1] <= 0.012 && Math.abs(this.sv[o]) + Math.abs(this.sv[o + 2]) < 0.05;
      if (still && this.sAge[i] < 14) continue;
      moved = true;
      this.sv[o + 1] -= K.gravity * dt;
      for (let k = 0; k < 3; k++) this.sp[o + k] += this.sv[o + k] * dt;
      if (this.sp[o + 1] < 0.012) {
        this.sp[o + 1] = 0.012;
        this.sv[o + 1] = Math.abs(this.sv[o + 1]) > 0.8 ? -this.sv[o + 1] * 0.25 : 0;
        const f = Math.exp(-5 * dt);
        this.sv[o] *= f; this.sv[o + 2] *= f;
        this.sr[r + 2] *= f; this.sr[r + 3] *= f;
        this.sr[r] *= f; // settle flat
      }
      this.sr[r] += this.sr[r + 2] * dt; this.sr[r + 1] += this.sr[r + 3] * dt;
      const s = this.sSize[i], ca = Math.cos(this.sr[r]), sa = Math.sin(this.sr[r]), cb = Math.cos(this.sr[r + 1]), sb = Math.sin(this.sr[r + 1]);
      const q = i * 16;
      m[q] = cb * s; m[q + 1] = 0; m[q + 2] = -sb * s; m[q + 3] = 0;
      m[q + 4] = sb * sa * s; m[q + 5] = ca * s; m[q + 6] = cb * sa * s; m[q + 7] = 0;
      m[q + 8] = sb * ca * s; m[q + 9] = -sa * s; m[q + 10] = cb * ca * s; m[q + 11] = 0;
      m[q + 12] = this.sp[o]; m[q + 13] = this.sp[o + 1]; m[q + 14] = this.sp[o + 2]; m[q + 15] = 1;
    }
    if (moved) this.shards.instanceMatrix.needsUpdate = true;
    for (const c of this.chunks) {
      if (!c.on) continue;
      if (c.object.parent !== this.group) { c.on = false; continue; } // was put back on its car
      any = true;
      c.rest += dt;
      const still = c.v.lengthSq() < 0.02 && c.spin.lengthSq() < 0.05;
      if (still) continue;
      c.v.y -= K.gravity * dt;
      c.object.position.addScaledVector(c.v, dt);
      c.object.rotation.x += c.spin.x * dt; c.object.rotation.y += c.spin.y * dt; c.object.rotation.z += c.spin.z * dt;
      c.object.updateMatrixWorld(true);
      const low = this.box.setFromObject(c.object).min.y;
      if (low < 0.01) {
        c.object.position.y += 0.01 - low;
        if (c.v.y < 0) c.v.y = c.v.y < -1.2 ? -c.v.y * K.partBounce : 0;
        const f = Math.exp(-K.partSlide * dt);
        c.v.x *= f; c.v.z *= f;
        c.spin.multiplyScalar(Math.exp(-3.4 * dt));
      }
    }
    this.live = any;
  }
}

import * as THREE from 'three/webgpu';
import { BUDGET } from '../device.ts';
import { K } from '../sim/knobs.ts';
import { Loose, type Block, type Spot } from '../damage/loose.ts';
import { hills, Lifts, type Lift } from './hills.ts';
import { daylight } from './rx7Coat.ts';
import { attribute, float, instanceIndex, length, mx_noise_float, mx_worley_noise_vec2, positionLocal, smoothstep, uv, vec3, vec4 } from 'three/tsl';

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

const send = (a: THREE.BufferAttribute, low: number, high: number): void => { a.addUpdateRange(low * a.itemSize, (high - low + 1) * a.itemSize); a.needsUpdate = true; };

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

/** Smoke, sparks, broken glass and loose parts. Fixed pools, nothing created while driving. */
export class Effects {
  readonly group = new THREE.Group();
  private smoke: Puffs;
  private sparks: Puffs;
  private shards: THREE.InstancedMesh;
  private sp = new Float32Array(SHARD * 3); private sv = new Float32Array(SHARD * 3);
  private sr = new Float32Array(SHARD * 4); private sAge = new Float32Array(SHARD).fill(1e9); private sSize = new Float32Array(SHARD);
  private sNext = 0;
  /** bumpers, hoods, mirrors: real little bodies, see damage/loose.ts */
  readonly chunks: Loose[] = [];
  private lifts = new Lifts(); private lift: Lift = { up: 0, gx: 0, gz: 0 }; private tilt = new THREE.Quaternion(); private lean = new THREE.Vector3(); private upright = new THREE.Vector3(0, 1, 0);
  /** what the road is like somewhere (world metres), and the cars that parts can run into. Set by the game */
  where: (x: number, z: number, body: Loose) => Spot = () => ({ d: 0, left: 1e9, right: 1e9, psi: 0, open: false });
  readonly blocks: Block[] = Array.from({ length: 12 }, () => ({ x: 0, z: 0, yaw: 0, halfWid: 0, halfLen: 0, high: 0, vx: 0, vz: 0, id: -1 })); blockCount = 0;
  onKnock: (x: number, z: number, power: number) => void = () => {};
  private live = false; private ox = 0; private oz = 0;

  constructor() {
    const smoke = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const look = attribute<'vec4'>('aLook', 'vec4');
    const r = length(uv().sub(0.5)).mul(2);
    // ragged clouds instead of round dots: the edge is eaten away by noise that is different for each puff
    const own = float(instanceIndex).mul(3.71), wisp = mx_noise_float(vec3(uv().mul(2.3).add(own), look.w.mul(2))).add(mx_noise_float(vec3(uv().mul(5.6).sub(own), look.w.mul(4))).mul(0.5));
    smoke.outputNode = vec4(look.xyz.mul(daylight), smoothstep(0.02, 0.75, float(1).sub(r).add(wisp.mul(0.42))).mul(smoothstep(1, 0.8, r)).mul(look.w));
    this.smoke = new Puffs(SMOKE, smoke);
    const spark = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    spark.outputNode = vec4(look.xyz, float(1).sub(smoothstep(0.1, 1, r)).mul(look.w));
    this.sparks = new Puffs(SPARK, spark);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, -0.4, 0.5, 0, -0.3, 0.1, 0, 0.6]), 3));
    tri.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    this.shards = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide }), SHARD);
    (this.shards.instanceMatrix.array as Float32Array).fill(0);
    this.shards.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SHARD * 3).fill(0.5), 3);
    this.shards.frustumCulled = false;
    this.group.add(this.smoke.mesh, this.sparks.mesh, this.shards);
    for (let i = 0; i < CHUNK; i++) this.chunks.push(new Loose());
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
    const i = this.sparks.add(x, y, z, vx, vy, vz, 0.011 + Math.random() * 0.012, 0, 0.25 + Math.random() * K.sparkLife);
    const l = this.sparks.look;
    l[i * 4] = 9; l[i * 4 + 1] = 3.4 + Math.random() * 2.6; l[i * 4 + 2] = 0.9; l[i * 4 + 3] = 1;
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
      this.shards.instanceColor!.setXYZ(i, 0.4, 0.54, 0.55);
    }
    this.shards.instanceColor!.needsUpdate = true;
    this.live = true;
  }

  /** Splinters of trim, lamps and paint from a blow. */
  bits(x: number, y: number, z: number, vx: number, vz: number, n: number, paint: readonly number[]): void {
    const r = (): number => Math.random() * 2 - 1;
    for (let k = 0; k < n; k++) {
      const i = this.sNext, o = i * 3, what = Math.random(), keep = 0.45 + Math.random() * 0.5;
      this.sNext = (this.sNext + 1) % SHARD;
      this.sp[o] = x + r() * 0.35; this.sp[o + 1] = Math.max(0.05, y + r() * 0.2); this.sp[o + 2] = z + r() * 0.35;
      this.sv[o] = vx * keep + r() * 3.5; this.sv[o + 1] = Math.random() * 3.2; this.sv[o + 2] = vz * keep + r() * 3.5;
      this.sr[i * 4] = Math.random() * 6; this.sr[i * 4 + 1] = Math.random() * 6; this.sr[i * 4 + 2] = r() * 22; this.sr[i * 4 + 3] = r() * 22;
      this.sAge[i] = 0; this.sSize[i] = 0.02 + Math.random() ** 3 * 0.16;
      if (what < 0.55) this.shards.instanceColor!.setXYZ(i, 0.02, 0.02, 0.022); else if (what < 0.8) this.shards.instanceColor!.setXYZ(i, paint[0], paint[1], paint[2]); else this.shards.instanceColor!.setXYZ(i, 0.6, 0.62, 0.64);
    }
    this.shards.instanceColor!.needsUpdate = true;
    this.live = true;
  }

  /** A part comes off. It keeps the car's speed and gets a push `out` (m/s); from there on it is a body of its own. ox, oz: drawing origin. */
  throwPart(object: THREE.Object3D, turn: THREE.Quaternion, ox: number, oz: number, from: number, guess: number, vx: number, vy: number, vz: number, out: THREE.Vector3): void {
    let c = this.chunks[0];
    for (const k of this.chunks) { if (!k.on) { c = k; break; } if (k.age > c.age) c = k; }
    if (c.on && c.object?.parent === this.group) c.object.visible = false;
    const r = (): number => Math.random() * 2 - 1;
    c.take(object, turn, ox, oz, vx + out.x + r() * K.partFling * 0.2, Math.max(-1, vy) + out.y, vz + out.z + r() * K.partFling * 0.2);
    c.from = from; c.guess = guess;
    // the ends do not let go at the same moment, so it always starts to turn a little
    const long = Math.max(c.size.x, c.size.z), s = (K.partFling * 0.7) / Math.max(0.35, long);
    c.w.x = r() * s; c.w.y = r() * s; c.w.z = r() * s;
    c.show(this.group, ox, oz, 0, null);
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
  }

  update(dt: number, camera: THREE.Camera, ox = 0, oz = 0): void {
    if (dt <= 0) return;
    if (!this.live) { this.smoke.mesh.visible = this.sparks.mesh.visible = this.shards.visible = false; return; }
    let any = false;
    const e = camera.matrixWorld.elements;
    for (const s of [this.smoke, this.sparks]) {
      const m = s.mesh.instanceMatrix.array as Float32Array;
      const smoke = s === this.smoke;
      let low = s.n, high = -1; // the pieces that changed: only those are sent to the graphics chip
      for (let i = 0; i < s.n; i++) {
        const o = i * 16;
        if (s.age[i] >= s.life[i]) { if (m[o + 15] !== 0) { m.fill(0, o, o + 16); low = Math.min(low, i); high = i; } continue; }
        any = true; low = Math.min(low, i); high = i;
        s.age[i] += dt;
        const t = Math.min(1, s.age[i] / s.life[i]);
        const k = i * 3;
        const drag = Math.exp(-(smoke ? K.smokeDrag : 0.6) * dt);
        s.v[k] *= drag; s.v[k + 2] *= drag;
        s.v[k + 1] = smoke ? s.v[k + 1] * drag + K.smokeRise * dt : s.v[k + 1] - K.gravity * dt;
        s.p[k] += s.v[k] * dt; s.p[k + 1] += s.v[k + 1] * dt; s.p[k + 2] += s.v[k + 2] * dt;
        if (!smoke && s.p[k + 1] < 0.02) { s.p[k + 1] = 0.02; s.v[k] *= 0.8; s.v[k + 2] *= 0.8; s.v[k + 1] *= -K.sparkBounce; }
        if (t >= 1) { m.fill(0, o, o + 16); continue; }
        const size = s.size[i] + s.grow[i] * s.age[i];
        let ux = e[4], uy = e[5], uz = e[6], long = size;
        if (!smoke) {
          // stretch sparks along their flight
          const sp = Math.hypot(s.v[k], s.v[k + 1], s.v[k + 2]) || 1;
          ux = s.v[k] / sp; uy = s.v[k + 1] / sp; uz = s.v[k + 2] / sp;
          long = size + sp * 0.02;
        }
        m[o] = e[0] * size; m[o + 1] = e[1] * size; m[o + 2] = e[2] * size; m[o + 3] = 0;
        m[o + 4] = ux * long; m[o + 5] = uy * long; m[o + 6] = uz * long; m[o + 7] = 0;
        m[o + 8] = e[8]; m[o + 9] = e[9]; m[o + 10] = e[10]; m[o + 11] = 0;
        m[o + 12] = s.p[k]; m[o + 13] = s.p[k + 1]; m[o + 14] = s.p[k + 2]; m[o + 15] = 1;
        const a = i * 4 + 3;
        s.look[a] *= smoke ? Math.exp((-1.9 * dt) / s.life[i]) * (t > 0.7 ? 1 - dt * 3 : 1) : Math.exp(-2.5 * dt);
      }
      s.mesh.visible = high >= 0; if (high < 0) continue;
      send(s.mesh.instanceMatrix, low, high); send(s.mesh.geometry.getAttribute('aLook') as THREE.BufferAttribute, low, high);
    }
    const m = this.shards.instanceMatrix.array as Float32Array;
    let moved = false, block = -1, glass = false;
    const hilly = this.lifts.on;
    for (let i = 0; i < SHARD; i++) {
      if (this.sAge[i] > 14) { if (m[i * 16 + 15] !== 0) { m.fill(0, i * 16, i * 16 + 16); moved = true; } continue; }
      any = glass = true;
      this.sAge[i] += dt;
      const o = i * 3, r = i * 4;
      const still = this.sp[o + 1] <= 0.012 && Math.abs(this.sv[o]) + Math.abs(this.sv[o + 2]) < 0.05;
      if (hilly && block !== i >> 4) { block = i >> 4; this.lifts.aim(this.sp[o], this.sp[o + 2]); }
      if (still && this.sAge[i] < 14) { if (hilly) { m[i * 16 + 13] = this.sp[o + 1] + this.lifts.at(this.sp[o], this.sp[o + 2]); moved = true; } continue; }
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
      m[q + 12] = this.sp[o]; m[q + 13] = this.sp[o + 1] + (hilly ? this.lifts.at(this.sp[o], this.sp[o + 2]) : 0); m[q + 14] = this.sp[o + 2]; m[q + 15] = 1;
    }
    this.shards.visible = glass || moved;
    if (moved) this.shards.instanceMatrix.needsUpdate = true;
    for (const c of this.chunks) {
      if (!c.on || !c.object) continue;
      if (c.object.parent !== this.group) { c.on = false; continue; } // was put back on its car
      any = true;
      const lay = c.asleep;
      c.update(dt, this.where, this.blocks, this.blockCount);
      if (c.knock > 2.2) this.onKnock(c.p.x, c.p.z, Math.min(1, (c.knock * Math.sqrt(c.mass)) / 40));
      if (c.slid > 5 && Math.random() < 0.55) this.spark(c.spark.x - ox, 0.03, c.spark.z - oz, c.v.x * 0.6 + Math.random() * 2 - 1, 0.6 + Math.random() * 2, c.v.z * 0.6 + Math.random() * 2 - 1);
      if (!c.on) continue;
      const x = c.p.x - ox, z = c.p.z - oz;
      if (hills.probe) {
        const l = this.lift; hills.probe(x, z, l);
        c.show(this.group, ox, oz, l.up, this.tilt.setFromUnitVectors(this.upright, this.lean.set(-l.gx, 1, -l.gz).normalize()));
      } else if (!lay || !c.asleep || this.ox !== ox || this.oz !== oz) c.show(this.group, ox, oz, 0, null);
    }
    this.ox = ox; this.oz = oz;
    this.live = any;
  }
}

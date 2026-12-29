import { live as night } from './rx7Coat.ts';
import * as THREE from 'three/webgpu';
import { attribute, cameraProjectionMatrix, cos, exp, float, length, max, mix, mx_noise_float, normalView, positionView, positionViewDirection, sin, smoothstep, step, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { BUDGET } from '../device.ts';
import { Lifts } from './hills.ts';
import { K } from '../sim/knobs.ts';
import { BEND, type DamageModel, type Pane, type PaneLook } from '../damage/damage.ts';

// How the RX-7's own windows break.
//   laminated: the windshield. Cracks in a web around the hit, goes white, sags, stays in its frame.
//   tempered:  side and rear windows. Bursts into small cubes that drop out and leave crumbs along the edge.
//   cover:     lamp covers. Crack like the windshield, then lose pieces near the hit.
// A pane keeps its exact clean material until it breaks. After that one material draws everything from
// a few numbers per pane, so breaking glass costs no new geometry and nothing is compiled mid-crash.
type Kind = 'laminated' | 'tempered' | 'cover';

const WEB = 2.4, CELLS = 1; // width of the two crack pictures in metres, see tools/glass-maps.mjs
const DEEP = 0.12; // the edge picture stores distances up to this
const GRID_W = 160, GRID_H = 80;
const CUBES = BUDGET.cubes;

// The node types in three/tsl do not describe mixed vector maths well; the shader below is checked by running it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Lays a pane flat: metres along its two long directions, seen from outside. */
function flatten(skins: Pane['skins']): { u: THREE.Vector3; v: THREE.Vector3; n: THREE.Vector3; o: THREE.Vector3 } {
  const o = new THREE.Vector3();
  let count = 0;
  for (const s of skins) for (let i = 0; i < s.rest.length; i += 3) { o.x += s.rest[i]; o.y += s.rest[i + 1]; o.z += s.rest[i + 2]; count++; }
  o.divideScalar(count);
  const c = [0, 0, 0, 0, 0, 0];
  for (const s of skins) for (let i = 0; i < s.rest.length; i += 3) {
    const x = s.rest[i] - o.x, y = s.rest[i + 1] - o.y, z = s.rest[i + 2] - o.z;
    c[0] += x * x; c[1] += x * y; c[2] += x * z; c[3] += y * y; c[4] += y * z; c[5] += z * z;
  }
  const times = (p: THREE.Vector3): THREE.Vector3 => p.set(c[0] * p.x + c[1] * p.y + c[2] * p.z, c[1] * p.x + c[3] * p.y + c[4] * p.z, c[2] * p.x + c[4] * p.y + c[5] * p.z);
  const u = new THREE.Vector3(0.9, 0.2, 0.7);
  for (let k = 0; k < 60; k++) times(u).normalize();
  const v = new THREE.Vector3(0.1, 1, 0.3);
  for (let k = 0; k < 60; k++) times(v).addScaledVector(u, -v.dot(u)).normalize();
  const n = new THREE.Vector3().crossVectors(u, v);
  if (n.dot(o.clone().setY(o.y - 0.5)) < 0) { n.negate(); v.negate(); }
  return { u, v, n, o };
}

/** One crumb of tempered glass: a box with its corners knocked about. */
function chunk(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = (k: number): number => { const v = Math.sin((x * 3 + y * 5 + z * 7) * 12.9 + k * 78.2) * 43758.5; return (v - Math.floor(v) - 0.5) * 0.42; };
    p.setXYZ(i, x + h(1), y + h(2) * 0.6, z + h(3));
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/** Pool of glass cubes. They keep the car's speed, fall, bounce once and lie on the road. */
export class Cubes {
  readonly mesh: THREE.InstancedMesh;
  private p = new Float32Array(CUBES * 3); private v = new Float32Array(CUBES * 3);
  private r = new Float32Array(CUBES * 4); private s = new Float32Array(CUBES * 2);
  private age = new Float32Array(CUBES).fill(1e9);
  private still = new Uint8Array(CUBES);
  private next = 0;
  private live = 0; private lifts = new Lifts();

  constructor(env: THREE.Texture | null) {
    const m = new THREE.MeshPhysicalNodeMaterial({ color: new THREE.Color(0.13, 0.25, 0.22), roughness: 0.09, metalness: 0, ior: 2.1, transparent: true, opacity: 0.42 });
    m.envMap = env;
    m.envMapIntensity = night.cube ? 0.05 : 0.8;
    this.mesh = new THREE.InstancedMesh(chunk(), m, CUBES);
    (this.mesh.instanceMatrix.array as Float32Array).fill(0);
    this.mesh.frustumCulled = false;
  }

  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, thick: number): void {
    const i = this.next, o = i * 3, r = i * 4;
    this.next = (i + 1) % CUBES;
    this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z;
    this.v[o] = vx; this.v[o + 1] = vy; this.v[o + 2] = vz;
    this.r[r] = Math.random() * 6; this.r[r + 1] = Math.random() * 6; this.r[r + 2] = (Math.random() - 0.5) * 34; this.r[r + 3] = (Math.random() - 0.5) * 34;
    this.s[i * 2] = size; this.s[i * 2 + 1] = thick;
    this.age[i] = 0; this.still[i] = 0;
    this.live = 14;
  }

  shift(dx: number, dz: number): void {
    const m = this.mesh.instanceMatrix.array as Float32Array;
    for (let i = 0; i < CUBES; i++) { this.p[i * 3] -= dx; this.p[i * 3 + 2] -= dz; m[i * 16 + 12] -= dx; m[i * 16 + 14] -= dz; }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear(): void {
    this.age.fill(1e9);
    (this.mesh.instanceMatrix.array as Float32Array).fill(0);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.live = 0;
  }

  update(dt: number): void {
    this.mesh.visible = this.live > 0; // nothing in the air or on the road: nothing to draw
    if (this.live <= 0 || dt <= 0) return;
    this.live -= dt;
    const m = this.mesh.instanceMatrix.array as Float32Array;
    const slide = Math.exp(-4.5 * dt), air = Math.exp(-0.5 * dt);
    let moved = false, block = -1;
    const hilly = this.lifts.on;
    for (let i = 0; i < CUBES; i++) {
      if (this.age[i] > 100) continue;
      if (hilly && block !== i >> 5) { block = i >> 5; this.lifts.aim(this.p[i * 3], this.p[i * 3 + 2]); }
      this.age[i] += dt;
      const a = i * 16;
      if (this.age[i] > 13) { this.age[i] = 1e9; m.fill(0, a, a + 16); moved = true; continue; }
      if (this.still[i]) { if (hilly) { m[a + 13] = this.p[i * 3 + 1] + this.lifts.at(this.p[i * 3], this.p[i * 3 + 2]); moved = true; } continue; }
      moved = true;
      const o = i * 3, r = i * 4, half = this.s[i * 2 + 1] * 0.5;
      this.v[o + 1] -= K.gravity * dt;
      this.v[o] *= air; this.v[o + 2] *= air;
      this.p[o] += this.v[o] * dt; this.p[o + 1] += this.v[o + 1] * dt; this.p[o + 2] += this.v[o + 2] * dt;
      if (this.p[o + 1] < half) {
        this.p[o + 1] = half;
        this.v[o + 1] = this.v[o + 1] < -1 ? this.v[o + 1] * -0.28 : 0;
        this.v[o] *= slide; this.v[o + 2] *= slide;
        this.r[r + 2] *= slide; this.r[r + 3] *= slide;
        if (this.v[o + 1] === 0 && Math.abs(this.v[o]) + Math.abs(this.v[o + 2]) < 0.15) { this.still[i] = 1; this.r[r] = 0; }
      }
      this.r[r] += this.r[r + 2] * dt; this.r[r + 1] += this.r[r + 3] * dt;
      const w = this.s[i * 2], h = this.s[i * 2 + 1];
      const cx = Math.cos(this.r[r]), sx = Math.sin(this.r[r]), cy = Math.cos(this.r[r + 1]), sy = Math.sin(this.r[r + 1]);
      m[a] = cy * w; m[a + 1] = 0; m[a + 2] = -sy * w;
      m[a + 4] = sy * sx * h; m[a + 5] = cx * h; m[a + 6] = cy * sx * h;
      m[a + 8] = sy * cx * w; m[a + 9] = -sx * w; m[a + 10] = cy * cx * w;
      m[a + 12] = this.p[o]; m[a + 13] = this.p[o + 1] + (hilly ? this.lifts.at(this.p[o], this.p[o + 2]) : 0); m[a + 14] = this.p[o + 2]; m[a + 15] = 1;
    }
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const CLUMPS = Math.max(12, Math.round(CUBES / 40));

/** Pieces of a burst window that still hang together. They tumble as one and fall apart when they land. */
class Clumps {
  readonly mesh: THREE.InstancedMesh;
  private o = Array.from({ length: CLUMPS }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), axis: new THREE.Vector3(), spin: 0, size: 0, age: 0 }));
  private next = 0;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3();
  private readonly cubes: Cubes;

  constructor(cubes: Cubes, cells: THREE.Texture, clean: THREE.MeshPhysicalNodeMaterial) {
    this.cubes = cubes;
    const g = new THREE.PlaneGeometry(1, 1);
    const seed = new Float32Array(CLUMPS * 2).map(() => Math.random() * 0.8);
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 2));
    const m = clean.clone() as THREE.MeshPhysicalNodeMaterial;
    m.name = 'glass_clump'; m.lightsNode = clean.lightsNode; m.side = THREE.DoubleSide;
    const at: N = attribute('position', 'vec3'), seedAt: N = attribute('aSeed', 'vec2');
    const c: N = texture(cells, seedAt.add(at.xy.mul(0.07)));
    const round = float(0.47).add(mx_noise_float(vec3(at.xy.mul(2.6), seedAt.x.mul(40))).mul(0.3)).sub(0.05).add(c.g.sub(0.5).mul(0.07)).sub(length(at.xy));
    m.maskNode = round.greaterThan(0);
    const rim = float(1).sub(smoothstep(0, 0.05, round)), face = step(0.7, c.g);
    const cover = c.r.mul(0.35).add(c.b.mul(0.25)).add(face.mul(0.25)).add(rim.mul(0.5)).add(0.12).clamp(0, 0.95);
    m.colorNode = mix(vec3(0.16, 0.3, 0.27), vec3(0.86, 0.97, 0.95), c.r.mul(0.45).add(face.mul(0.35)).add(rim.mul(0.5)).clamp(0, 1)).mul(cover) as N;
    m.opacityNode = cover as N;
    m.normalNode = (normalView as N).add(vec3(c.g.sub(0.5), c.b.sub(0.5), 0).mul(0.7)).normalize();
    this.mesh = new THREE.InstancedMesh(g, m, CLUMPS);
    (this.mesh.instanceMatrix.array as Float32Array).fill(0);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }

  add(at: THREE.Vector3, vx: number, vy: number, vz: number, facing: THREE.Quaternion, size: number): void {
    const c = this.o[(this.next = (this.next + 1) % CLUMPS)];
    c.on = true; c.age = 0; c.size = size; c.p.copy(at); c.v.set(vx, vy, vz); c.q.copy(facing);
    c.axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); c.spin = Math.random() * 9;
  }

  shift(dx: number, dz: number): void { for (const c of this.o) { c.p.x -= dx; c.p.z -= dz; } }
  clear(): void { for (const c of this.o) c.on = false; (this.mesh.instanceMatrix.array as Float32Array).fill(0); this.mesh.instanceMatrix.needsUpdate = true; }

  update(dt: number): void {
    let any = false;
    for (let i = 0; i < CLUMPS; i++) {
      const c = this.o[i];
      if (!c.on) continue;
      any = true;
      c.age += dt;
      c.v.y -= K.gravity * dt;
      c.p.addScaledVector(c.v, dt);
      c.q.premultiply(this.q.setFromAxisAngle(c.axis, c.spin * dt));
      if (c.p.y < 0.03 || c.age > 4) {
        c.on = false;
        const n = Math.round((3 + (c.size / 0.02) * 2) * (BUDGET.spots + 0.2));
        for (let k = 0; k < n; k++) this.cubes.add(c.p.x + (Math.random() - 0.5) * c.size, 0.03, c.p.z + (Math.random() - 0.5) * c.size, c.v.x * (0.6 + Math.random() * 0.5) + Math.random() - 0.5, 0.6 + Math.random() * 1.6, c.v.z * (0.6 + Math.random() * 0.5) + Math.random() - 0.5, crumbSize(), 0.005);
      }
      this.m.compose(c.p, c.q, this.s.setScalar(c.on ? c.size : 0));
      this.m.toArray(this.mesh.instanceMatrix.array as Float32Array, i * 16);
    }
    this.mesh.visible = any;
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
/** Mostly small, now and then a big one. */
const crumbSize = (): number => (0.0035 + Math.random() ** 2 * 0.006 + (Math.random() < 0.08 ? 0.008 : 0)) * K.glassCubeSize;

/** Glass that stays on the car: on the dashboard and seats, and in the hollows of the hood and body under the windows. */
class Crumbs {
  readonly mesh: THREE.InstancedMesh;
  private spots: { mesh: THREE.Mesh; a: number; b: number; c: number; wa: number; wb: number; want: number; size: number; turn: number; outside: boolean }[] = [];
  private readonly damage: DamageModel;
  private shown = 0; private out = 0; private stale = false;
  private p = new THREE.Vector3(); private v = new THREE.Vector3(); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private e = new THREE.Euler(); private back = new THREE.Matrix4();

  constructor(damage: DamageModel, material: THREE.Material) {
    this.damage = damage;
    const root = damage.root, toCar = new THREE.Matrix4(), list: { mesh: THREE.Mesh; a: number; b: number; c: number; outside: boolean; sum: number }[] = [];
    root.updateMatrixWorld(true);
    toCar.copy(root.matrixWorld).invert();
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), local = new THREE.Matrix4();
    let sum = 0;
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.index || (o.material as THREE.Material).transparent) return;
      let inside = false, hood = false, wheel = false;
      for (let k: THREE.Object3D | null = o; k && k !== root; k = k.parent) { if (k.name === 'interior') inside = true; if (/^(hood|body|door_|trunk)/.test(k.name)) hood = true; if (/wheel|caliper/.test(k.name)) wheel = true; }
      if (wheel || (!inside && !hood)) return;
      const p = o.geometry.getAttribute('position'), ix = o.geometry.index;
      local.multiplyMatrices(toCar, o.matrixWorld);
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2);
        A.fromBufferAttribute(p, a).applyMatrix4(local); B.fromBufferAttribute(p, b).applyMatrix4(local); C.fromBufferAttribute(p, c).applyMatrix4(local);
        n.crossVectors(B.sub(A), t.copy(C).sub(A));
        const area = n.length() / 2;
        if (area < 1e-8 || n.y / (area * 2) < 0.82) continue; // only where it can lie
        const y = A.y, z = A.z;
        // the back of the hood under the windshield, and the ledges under the side and rear glass
        if (!inside && !(z > -1.15 && z < -0.45 && y > 0.6 && y < 0.95) && !(z > 1.1 && z < 1.75 && y > 0.75 && y < 1)) continue;
        if (inside && y < 0.3) continue;
        sum += area * (inside ? 1 : 0.8);
        list.push({ mesh: o, a, b, c, outside: !inside, sum });
      }
    });
    const N = Math.round(520 * BUDGET.spots);
    for (let k = 0; k < N && list.length; k++) {
      const at = Math.random() * sum;
      let lo = 0, hi = list.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid].sum < at) lo = mid + 1; else hi = mid; }
      let wa = Math.random(), wb = Math.random();
      if (wa + wb > 1) { wa = 1 - wa; wb = 1 - wb; }
      const l = list[lo];
      this.spots.push({ mesh: l.mesh, a: l.a, b: l.b, c: l.c, wa, wb, want: Math.random(), size: 0.004 + Math.random() ** 3 * 0.009, turn: Math.random() * 6, outside: l.outside });
    }
    this.mesh = new THREE.InstancedMesh(chunk(), material, Math.max(1, N));
    (this.mesh.instanceMatrix.array as Float32Array).fill(0);
    this.mesh.frustumCulled = false;
    root.add(this.mesh);
  }

  /** how much glass lies inside and outside, 0..1 */
  set(inside: number, outside: number): void {
    if (Math.abs(inside - this.shown) + Math.abs(outside - this.out) < 0.04) return;
    this.shown = inside; this.out = outside; this.stale = true;
  }

  update(): void {
    this.mesh.visible = this.shown + this.out > 0;
    if (!this.stale || this.damage.busy) return; // wait until the metal has finished bending
    this.stale = false;
    const root = this.damage.root, out = this.mesh.instanceMatrix.array as Float32Array;
    root.updateMatrixWorld(true);
    this.back.copy(root.matrixWorld).invert();
    this.spots.forEach((s, i) => {
      let on = s.want < (s.outside ? this.out : this.shown), k: THREE.Object3D | null = s.mesh;
      while (k && k !== root) k = k.parent;
      if (!k) on = false; // that panel is gone
      if (on) {
        const a = s.mesh.geometry.getAttribute('position'), wc = 1 - s.wa - s.wb;
        this.p.fromBufferAttribute(a, s.a).multiplyScalar(s.wa).addScaledVector(this.v.fromBufferAttribute(a, s.b), s.wb).addScaledVector(this.v.fromBufferAttribute(a, s.c), wc);
        s.mesh.localToWorld(this.p).applyMatrix4(this.back);
        this.p.y += s.size * 0.4;
      }
      this.m.compose(this.p, this.q.setFromEuler(this.e.set(s.turn * 0.1, s.turn, 0)), this.s.setScalar(on ? s.size : 0));
      this.m.toArray(out, i * 16);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class BrokenPane implements PaneLook {
  private readonly pane: Pane;
  readonly kind: Kind;
  private readonly model: DamageModel;
  private readonly cubes: Cubes;
  private readonly clumps: Clumps;
  private readonly carry: THREE.Vector3;
  private readonly facing = new THREE.Quaternion();
  private readonly turn = new THREE.Quaternion();
  private readonly glass: Pane['skins'];
  private readonly broken: THREE.Material;
  private readonly f: ReturnType<typeof flatten>;
  /** two hits: place on the flat pane, turn of the picture, how far the cracks reach */
  private readonly hits = [uniform(new THREE.Vector4()), uniform(new THREE.Vector4())];
  /** how far from each hit the pieces have fallen out, metres */
  private readonly fallen = uniform(new THREE.Vector2());
  /** shock break: 1 when on, and the height of the top edge; which way is up on the flat pane */
  private readonly slump = uniform(new THREE.Vector2());
  private readonly up = uniform(new THREE.Vector2(0, 1));
  private readonly top: number;
  private want = [0, 0];
  private reach = [0, 0];
  private used = 0;
  // places cubes can start from: vertex numbers, spot on the flat pane, distance to the frame, already gone
  private readonly spots: { skin: number; a: number; b: number; c: number; wa: number; wb: number; x: number; y: number; edge: number; gone: boolean }[] = [];
  private readonly at = new THREE.Vector3();
  private busy = false;
  private wait = 0;
  readonly size: number;

  constructor(model: DamageModel, pane: Pane, kind: Kind, cubes: Cubes, clumps: Clumps, carry: THREE.Vector3, web: THREE.Texture, cells: THREE.Texture) {
    this.model = model; this.pane = pane; this.kind = kind; this.cubes = cubes; this.clumps = clumps; this.carry = carry;
    this.glass = pane.skins.filter((s) => s.glass);
    const f = this.f = flatten(this.glass);
    this.facing.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.n);
    const lo = new THREE.Vector2(9, 9), hi = new THREE.Vector2(-9, -9);
    const flats = this.glass.map((s) => {
      const q = new Float32Array(s.count * 2);
      for (let i = 0; i < s.count; i++) {
        const x = s.rest[i * 3] - f.o.x, y = s.rest[i * 3 + 1] - f.o.y, z = s.rest[i * 3 + 2] - f.o.z;
        q[i * 2] = x * f.u.x + y * f.u.y + z * f.u.z; q[i * 2 + 1] = x * f.v.x + y * f.v.y + z * f.v.z;
        lo.x = Math.min(lo.x, q[i * 2]); lo.y = Math.min(lo.y, q[i * 2 + 1]); hi.x = Math.max(hi.x, q[i * 2]); hi.y = Math.max(hi.y, q[i * 2 + 1]);
      }
      s.mesh.geometry.setAttribute('paneAt', new THREE.BufferAttribute(q, 2));
      return q;
    });
    const rise = new THREE.Vector2(f.u.y, f.v.y).normalize();
    this.up.value.copy(rise);
    this.top = Math.max(...[lo.x, hi.x].flatMap((x) => [lo.y, hi.y].map((y) => x * rise.x + y * rise.y))) - 0.06;
    lo.subScalar(0.02); hi.addScalar(0.02);
    this.size = Math.hypot(hi.x - lo.x, hi.y - lo.y);
    const { map, near } = this.edges(flats, lo, hi);
    this.pick(flats, near, lo, hi);
    this.broken = this.material(pane.skins.length ? (this.glass[0].mesh.material as THREE.MeshPhysicalNodeMaterial) : null!, map, lo, hi, web, cells);
  }

  /** Picture of how far every point is from the window frame. */
  private edges(flats: Float32Array[], lo: THREE.Vector2, hi: THREE.Vector2): { map: THREE.DataTexture; near: Float32Array } {
    const w = GRID_W, h = GRID_H, dx = (hi.x - lo.x) / w, dy = (hi.y - lo.y) / h;
    const near = new Float32Array(w * h);
    this.glass.forEach((s, k) => {
      const q = flats[k], n = s.index ? s.index.length : s.count;
      for (let i = 0; i < n; i += 3) {
        const [a, b, c] = [0, 1, 2].map((e) => (s.index ? s.index[i + e] : i + e) * 2);
        const ax = (q[a] - lo.x) / dx, ay = (q[a + 1] - lo.y) / dy, bx = (q[b] - lo.x) / dx, by = (q[b + 1] - lo.y) / dy, cx = (q[c] - lo.x) / dx, cy = (q[c + 1] - lo.y) / dy;
        const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (Math.abs(area) < 1e-9) continue;
        for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(h - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(w - 1, Math.max(ax, bx, cx)); x++) {
          const px = x + 0.5, py = y + 0.5;
          const u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area;
          if (u > -0.02 && v > -0.02 && u + v < 1.02) near[y * w + x] = 1;
        }
      }
    });
    // distance to the nearest point outside, in two sweeps
    const far = Math.hypot(dx, dy);
    for (let i = 0; i < w * h; i++) near[i] = near[i] ? 9 : 0;
    const look = (i: number, x: number, y: number, step: number): void => { near[i] = Math.min(near[i], (x < 0 || y < 0 || x >= w || y >= h ? 0 : near[y * w + x]) + step); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; look(i, x - 1, y, dx); look(i, x, y - 1, dy); look(i, x - 1, y - 1, far); look(i, x + 1, y - 1, far); }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; look(i, x + 1, y, dx); look(i, x, y + 1, dy); look(i, x + 1, y + 1, far); look(i, x - 1, y + 1, far); }
    const px = new Uint8Array(w * h);
    for (let i = 0; i < px.length; i++) px[i] = Math.min(255, (near[i] / DEEP) * 255);
    const map = new THREE.DataTexture(px, w, h, THREE.RedFormat, THREE.UnsignedByteType);
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return { map, near };
  }

  /** Random spots spread evenly over the outer face. */
  private pick(flats: Float32Array[], near: Float32Array, lo: THREE.Vector2, hi: THREE.Vector2): void {
    const list: [number, number, number, number, number][] = [];
    let total = 0;
    this.glass.forEach((s, k) => {
      const q = flats[k], n = s.index ? s.index.length : s.count;
      for (let i = 0; i < n; i += 3) {
        const a = s.index ? s.index[i] : i, b = s.index ? s.index[i + 1] : i + 1, c = s.index ? s.index[i + 2] : i + 2;
        const area = Math.abs((q[b * 2] - q[a * 2]) * (q[c * 2 + 1] - q[a * 2 + 1]) - (q[c * 2] - q[a * 2]) * (q[b * 2 + 1] - q[a * 2 + 1])) / 2;
        if (area > 1e-7) { total += area; list.push([k, a, b, c, total]); }
      }
    });
    const n = this.kind === 'tempered' ? Math.round(900 * BUDGET.spots) : this.kind === 'cover' ? 90 : 120;
    for (let i = 0, t = 0; i < n; i++) {
      while (t < list.length - 1 && list[t][4] < ((i + 0.5) / n) * total) t++;
      const [skin, a, b, c] = list[t], q = flats[skin];
      let wa = Math.random(), wb = Math.random();
      if (wa + wb > 1) { wa = 1 - wa; wb = 1 - wb; }
      const wc = 1 - wa - wb, x = q[a * 2] * wa + q[b * 2] * wb + q[c * 2] * wc, y = q[a * 2 + 1] * wa + q[b * 2 + 1] * wb + q[c * 2 + 1] * wc;
      const gx = Math.min(GRID_W - 1, Math.max(0, Math.floor(((x - lo.x) / (hi.x - lo.x)) * GRID_W))), gy = Math.min(GRID_H - 1, Math.max(0, Math.floor(((y - lo.y) / (hi.y - lo.y)) * GRID_H)));
      this.spots.push({ skin, a, b, c, wa, wb, x, y, edge: near[gy * GRID_W + gx], gone: false });
    }
  }

  private material(clean: THREE.MeshPhysicalNodeMaterial, edgeMap: THREE.Texture, lo: THREE.Vector2, hi: THREE.Vector2, web: THREE.Texture, cells: THREE.Texture): THREE.Material {
    const m = clean.clone() as THREE.MeshPhysicalNodeMaterial; // same tint, shine and reflections as the clean pane
    m.name = `${clean.name}_broken`;
    m.lightsNode = clean.lightsNode;
    const tint = clean.opacity;
    const q: N = attribute('paneAt', 'vec2');
    const edge: N = texture(edgeMap, q.sub(vec2(lo.x, lo.y)).div(vec2(hi.x - lo.x, hi.y - lo.y))).r.mul(DEEP);
    const turned = (h: N): N => { const p = q.sub(h.xy), c = cos(h.z), s = sin(h.z); return vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c))); };
    const [A, B] = this.hits as N[];
    const fall: N = this.fallen;
    const view: N = positionViewDirection;
    let cover: N, tilt: N;

    // colour of a crack face: some show the dark car, some the sky, and it changes as you move
    const dark = vec3(0.035, 0.06, 0.055), teal = vec3(0.36, 0.62, 0.56), sky = vec3(0.86, 0.97, 0.95);
    let shade: N;
    if (this.kind === 'tempered') {
      const pa = turned(A), pb = turned(B);
      const c: N = texture(cells, pa.div(CELLS).add(0.5));
      const rough: N = mx_noise_float(q.mul(8)), fine: N = mx_noise_float(q.mul(43).add(7));
      const jag = rough.mul(0.07).add(fine.mul(0.012)).add(c.g.sub(0.5).mul(0.01));
      // a direct blow opens a hole that grows; a pane broken by shock lets go along its top edge and slumps
      const down: N = (this.slump as N).y.sub(q.dot((this.up as N).xy)).add(rough.mul(0.16)).add(mx_noise_float(q.mul(3.5)).mul(0.14));
      const away = mix(length(pa), down, (this.slump as N).x);
      const left = away.add(jag).sub(fall.x).min(length(pb).add(jag).sub(fall.y)); // above zero: still in place
      const crumbs = rough.mul(0.019).add(fine.mul(0.012)).add(c.g.sub(0.5).mul(0.01)).add(0.012).sub(edge); // above zero: stuck to the frame
      const hold = max(left, crumbs);
      m.maskNode = hold.greaterThan(0);
      // the cut edge shows the thickness: a bright rim, then green where you look into the glass
      const rim = float(1).sub(smoothstep(0.0006, 0.0026, hold)), into = float(1).sub(smoothstep(0.002, 0.01, hold));
      const area = smoothstep(-0.35, 0.55, rough.add(mx_noise_float(q.mul(2.6).add(view.xy.mul(0.8))).mul(0.8))); // broad patches where the light sits right
      const facing = sin(c.g.mul(57).add(view.x.mul(29)).add(view.y.mul(37)).add(c.b.mul(23))).mul(0.5).add(0.5);
      const flash = smoothstep(0.93, 1.0, facing);
      const lit = step(0.62, facing).mul(area);
      const joint = c.r.mul(mix(float(0.35), float(1), area));
      shade = mix(mix(dark, teal, c.b.mul(0.55).add(0.12)), sky, lit.mul(0.3).add(joint.mul(0.42)).add(flash).clamp(0, 1));
      shade = mix(mix(shade, teal.mul(0.95), into.mul(0.55)), sky, rim.mul(0.85));
      cover = joint.mul(0.34).add(c.b.mul(c.b).mul(0.24)).add(lit.mul(0.2)).add(flash.mul(0.7)).add(rim.mul(0.8)).add(into.mul(0.3)).add(0.1).clamp(0, 0.97);
      tilt = vec3(c.g.sub(0.5), c.b.sub(0.5), 0).mul(0.8);
    } else {
      const zoom = this.kind === 'cover' ? 0.42 : 1;
      const one = (h: N): { line: N; crush: N; cell: N; show: N; piece: N; r: N } => {
        const p = turned(h), t: N = texture(web, p.div(WEB * zoom).add(0.5)), r = length(p);
        // each piece decides for itself whether the cracks around it got that far
        const far = t.g.mul(1.1).add(r.div(1.7 * zoom).mul(0.9)).mul(0.5 * 1.7 * zoom).mul(t.b.mul(0.5).add(0.75));
        const show = float(1).sub(smoothstep(h.w.mul(0.6), h.w.mul(1.1).add(1e-4), far)).mul(h.w.greaterThan(0.001).select(1, 0));
        const cell: N = texture(cells, p.div(CELLS * 0.8).add(0.5));
        // the crushed patch: an uneven oval of tiny chips, green toward its rim
        const wide = h.w.mul(0.075).add(0.012 * zoom);
        const oval = length(p.mul(vec2(0.82, 1.15))).add(mx_noise_float(p.mul(38 / zoom)).mul(wide.mul(0.35))).add(cell.g.sub(0.5).mul(wide.mul(0.3)));
        return { line: t.r.pow(0.62).mul(show), crush: float(1).sub(smoothstep(wide.mul(0.72), wide.mul(1.05), oval)).mul(h.w.greaterThan(0.001).select(1, 0)), cell, show, piece: t.b, r };
      };
      const a = one(A), b = one(B);
      const shown = a.show.max(b.show);
      const line = a.line.max(b.line);
      // light catches a crack only for part of its length; the rest is a thin dark or glassy line
      const along: N = mx_noise_float(vec3(q.mul(17), view.x.mul(3).add(view.y.mul(4)))), tiny: N = mx_noise_float(q.mul(120));
      const caught = smoothstep(-0.28, 0.42, along.add(tiny.mul(0.35)));
      const spark = smoothstep(0.42, 0.75, along.mul(0.7).add(tiny.mul(0.75))).mul(line);
      const chip = a.crush.greaterThan(b.crush).select(a.cell, b.cell), crush = a.crush.max(b.crush);
      const turn = sin(chip.g.mul(61).add(view.x.mul(27)).add(view.y.mul(33)).add(chip.b.mul(19))).mul(0.5).add(0.5);
      const strong = A.w.max(B.w);
      const milk = a.show.mul(exp(a.r.mul(-5))).max(b.show.mul(exp(b.r.mul(-5)))).mul(mx_noise_float(q.mul(9)).mul(0.5).add(0.6)).mul(strong.mul(0.2));
      const powder = crush.mul(chip.r.mul(0.35).add(turn.mul(0.45)).add(0.3)).mul(smoothstep(0.0, 0.012, a.r.min(b.r)).mul(-0.1).add(1.1));
      cover = line.mul(mix(float(0.42), float(0.95), caught)).add(spark.mul(0.5)).add(milk).max(powder).clamp(0, 0.96);
      const crushed = mix(mix(teal, sky, turn.mul(turn)), dark, step(0.86, chip.b).mul(0.7));
      shade = mix(mix(dark.mul(1.6), sky, caught.mul(0.62).add(0.2).add(spark)), crushed, crush.mul(0.9)).max(teal.mul(milk.div(cover.add(0.02))).mul(0.8));
      const id = a.piece.add(b.piece.mul(b.show)).fract();
      tilt = vec3(id.sub(0.5), id.mul(7.3).fract().sub(0.5), 0).mul(shown).mul(0.1).add(vec3(chip.g.sub(0.5), chip.b.sub(0.5), 0).mul(crush).mul(0.9));
      if (this.kind === 'cover') {
        const hold = a.r.add(a.piece.sub(0.5).mul(0.09)).add(mx_noise_float(q.mul(26)).mul(0.03)).sub(fall.x).max(float(0.004).sub(edge));
        m.maskNode = hold.greaterThan(0);
        const rim = float(1).sub(smoothstep(0, 0.0025, hold));
        cover = cover.add(rim.mul(0.6)).clamp(0, 0.95); shade = mix(shade, sky, rim);
      } else {
        // Bent metal and the dashboard may end up a little in front of a pushed-in windshield. Same picture, drawn
        // as if a few centimetres closer to the eye, so nothing shows through that should be behind it.
        const p: N = positionView;
        m.vertexNode = (cameraProjectionMatrix as N).mul(vec4(p.mul(float(1).sub(float(0.045).div(length(p)))), 1));
      }
    }
    m.colorNode = shade.mul(cover) as N;
    m.opacityNode = cover.add(cover.oneMinus().mul(tint)) as N;
    m.normalNode = (normalView as N).add(tilt).normalize();
    m.roughnessNode = float(Math.max(0.02, clean.roughness)).add(cover.mul(0.22)) as N;
    return m;
  }

  /** `total` is all the punishment so far. Returns 0 whole, 1 cracked, 2 burst. */
  hit(total: number, x: number, y: number, z: number, dx: number, dy: number, dz: number): 0 | 1 | 2 {
    const { kind, f, pane } = this;
    const limit = kind === 'tempered' ? BEND.glassBreak : BEND.glassCrack;
    if (total <= limit) return 0;
    const over = total - limit;
    // The spot on the glass nearest the blow, nudged in from the frame.
    let best = this.spots[0], close = 1e9;
    // broken by the shock running through the body, not by a direct blow: it can start anywhere
    const loose = pane.box.distanceToPoint(this.at.set(x, y, z)) > 0.45;
    for (const s of this.spots) {
      const k = this.glass[s.skin].rest, i = s.a * 3;
      const d = (loose ? Math.random() : Math.hypot(k[i] - x, k[i + 1] - y, k[i + 2] - z)) + Math.max(0, 0.09 * (kind === 'cover' ? 0.35 : 1) - s.edge) * 3;
      if (d < close) { close = d; best = s; }
    }
    // the first blow starts one web, a later one somewhere else starts the second
    const first = this.hits[0].value, second = this.hits[1].value;
    let n = 0;
    const fresh = this.used === 0;
    if (this.used === 0) { this.used = 1; first.set(best.x, best.y, Math.random() * 6.28, 0); }
    else if (Math.hypot(best.x - first.x, best.y - first.y) > (kind === 'cover' ? 0.09 : 0.22)) {
      n = 1;
      if (this.used === 1) { this.used = 2; second.set(best.x, best.y, Math.random() * 6.28, 0); }
    }
    if (kind === 'tempered') {
      this.want[n] = Math.max(this.want[n], over > 7 ? 3 : 0.05 + over * 0.045);
      if (this.slump.value.y === 0) this.slump.value.set(loose ? 1 : 0, this.top);
      if (fresh && loose) this.wait = 0.12 + Math.random() * 0.45; // it stands there crazed for a moment, then goes
    } else {
      const wide = kind === 'cover' ? 0.42 : 1;
      this.reach[n] = Math.min(1.75, Math.max(this.reach[n], 0.13 + over * 0.085));
      // a really hard blow never leaves just one neat web
      if (kind === 'laminated' && over > 9 && this.used === 1) {
        const far = this.spots[(this.spots.length * (0.2 + Math.random() * 0.6)) | 0];
        this.used = 2; second.set(far.x, far.y, Math.random() * 6.28, 0); this.reach[1] = 0.55;
      }
      first.w = this.reach[0] * wide; second.w = this.reach[1] * wide;
      if (kind === 'cover' && over > 5) this.want[0] = Math.min(0.3, 0.03 + (over - 5) * 0.012);
      if (kind === 'laminated' && over > 3) {
        const into = f.n.x * dx + f.n.y * dy + f.n.z * dz > 0.3 ? 1 : -1; // pushed out only when hit from inside
        // it bags out toward its middle, the frame holds the rim
        let deep = best, d1 = 1e9;
        for (const s of this.spots) { const d = Math.hypot(s.x - best.x, s.y - best.y) + Math.max(0, 0.24 - s.edge) * 4; if (d < d1) { d1 = d; deep = s; } }
        const c = this.glass[deep.skin].rest, i = deep.a * 3;
        this.model.dent(pane, c[i], c[i + 1], c[i + 2], f.n.x * into, f.n.y * into, f.n.z * into, Math.min(0.17, over * 0.014) * K.glassSag, 0.5);
      }
    }
    for (const s of this.glass) if (s.mesh.material !== this.broken) s.mesh.material = this.broken;
    this.busy = true;
    return kind === 'tempered' ? 2 : 1;
  }

  /** where the first blow landed on the flat pane, how far its cracks reach, how wide the hole is, share of pieces gone */
  get report(): { x: number; y: number; cracks: number; hole: number; gone: number } {
    const h = this.hits[0].value;
    return { x: h.x, y: h.y, cracks: h.w, hole: this.fallen.value.x, gone: this.spots.filter((s) => s.gone).length / this.spots.length };
  }

  /** 0 whole .. 1 all gone or, for the windshield, thoroughly smashed */
  get part(): number { return this.kind === 'laminated' ? Math.max(0, (this.hits[0].value.w - 0.35) / 1.1) : Math.min(1, this.fallen.value.x * 2); }

  repair(): void {
    for (const h of this.hits) h.value.set(0, 0, 0, 0);
    this.fallen.value.set(0, 0); this.slump.value.set(0, 0); this.wait = 0;
    this.want[0] = this.want[1] = this.reach[0] = this.reach[1] = this.used = 0;
    for (const s of this.spots) s.gone = false;
    this.busy = false;
  }

  /** The hole opens outward from the blow and the cubes leave as it passes them. */
  update(dt: number): void {
    if (!this.busy) return;
    if (this.wait > 0) { this.wait -= dt; return; }
    const drop = this.slump.value.x > 0, up = this.up.value;
    const f = this.fallen.value, w = this.want, h0 = this.hits[0].value, h1 = this.hits[1].value;
    // what still hangs there shakes loose bit by bit until only the corners are left
    if (this.kind === 'tempered') for (let n = 0; n < this.used; n++) if (w[n] > 0 && w[n] < 0.55) w[n] += dt * K.glassCrumble;
    f.x = Math.min(w[0], f.x + dt * (drop ? 0.5 + f.x * 5 : 3.2)); f.y = Math.min(w[1], f.y + dt * 3.2);
    this.busy = f.x < w[0] || f.y < w[1] || (this.kind === 'tempered' && ((w[0] > 0 && w[0] < 0.55) || (w[1] > 0 && w[1] < 0.55)));
    if (f.x <= 0 && f.y <= 0) return;
    const cover = this.kind === 'cover', rim = cover ? 0.004 : 0.02, c = this.carry, n = this.f.n;
    for (const s of this.spots) {
      if (s.gone || s.edge < rim) continue;
      if ((drop ? this.top - s.x * up.x - s.y * up.y : Math.hypot(s.x - h0.x, s.y - h0.y)) > f.x && (this.used < 2 || Math.hypot(s.x - h1.x, s.y - h1.y) > f.y)) continue;
      s.gone = true;
      if (Math.random() > K.glassCubes) continue;
      const g = this.glass[s.skin], p = g.mesh.geometry.getAttribute('position').array, wc = 1 - s.wa - s.wb;
      const at = this.at;
      for (let k = 0; k < 3; k++) at.setComponent(k, p[s.a * 3 + k] * s.wa + p[s.b * 3 + k] * s.wb + p[s.c * 3 + k] * wc);
      g.mesh.localToWorld(at);
      const r = (): number => (Math.random() - 0.5) * K.glassSpread * 0.55;
const vx = c.x * 0.92 + r() + n.x * 0.5, vy = c.y + r() * 0.6, vz = c.z * 0.92 + r() + n.z * 0.5;
      if (!cover && Math.random() < 0.1) this.clumps.add(at, vx, vy, vz, this.model.root.getWorldQuaternion(this.turn).multiply(this.facing), 0.03 + Math.random() ** 2 * 0.07);
      else { const size = cover ? (0.012 + Math.random() * 0.022) * K.glassCubeSize : crumbSize(); this.cubes.add(at.x, at.y, at.z, vx, vy, vz, size, cover ? 0.003 : size * (0.6 + Math.random() * 0.5)); }
    }
  }
}

export interface CarGlass { panes: BrokenPane[]; group: THREE.Group; carry: THREE.Vector3; update(dt: number): void; shift(dx: number, dz: number): void; clear(): void }

/** Give every window and lamp cover of the RX-7 its own way of breaking. */
export function rx7Glass(damage: DamageModel, web: THREE.Texture, cells: THREE.Texture, env: THREE.Texture | null): CarGlass {
  const cubes = new Cubes(env), carry = new THREE.Vector3(), group = new THREE.Group();
  const cleanOf = (p: Pane): THREE.MeshPhysicalNodeMaterial => p.skins.find((s) => s.glass)!.mesh.material as THREE.MeshPhysicalNodeMaterial;
  const clumps = new Clumps(cubes, cells, cleanOf(damage.panes.find((p) => cleanOf(p).name !== 'glass_front')!));
  const crumbs = new Crumbs(damage, cubes.mesh.material as THREE.Material);
  group.add(cubes.mesh, clumps.mesh);
  const panes = damage.panes.map((p) => {
    const m = cleanOf(p), look = new BrokenPane(damage, p, m.name === 'glass_front' ? 'laminated' : /^glass/.test(m.name) ? 'tempered' : 'cover', cubes, clumps, carry, web, cells);
    p.look = look;
    return look;
  });
  const windows = panes.filter((p) => p.kind === 'tempered').length;
  return {
    panes, group, carry,
    update(dt) {
      let inside = 0, front = 0;
      for (const p of panes) { p.update(dt); if (p.kind === 'tempered') inside += p.part / windows; else if (p.kind === 'laminated') front = p.part; }
      crumbs.set(Math.min(1, inside * 1.1 + front * 0.25), Math.min(1, front * 0.55 + inside * 0.35));
      crumbs.update(); clumps.update(dt); cubes.update(dt);
    },
    shift(dx, dz) { cubes.shift(dx, dz); clumps.shift(dx, dz); },
    clear() { cubes.clear(); clumps.clear(); },
  };
}

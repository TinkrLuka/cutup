import * as THREE from 'three/webgpu';
import { K } from '../sim/knobs.ts';

/**
 * Parts that came off a car. Each is a small rigid body: its real outline (up to 18 of its outermost corners)
 * touches the road, so a bumper lands on one end, tips over, slides with friction and lies down flat.
 *
 * Places are world metres, with y = height above the road surface at that spot. Hills are added when it is drawn.
 */
const DT = 1 / 240;
const CORNERS = 18;
const RHO = 0.6; // half the weight of a cubic metre of air

/** What is around a spot of the road: metres across, room to each side, which way the road runs, open air beyond the walls. */
export interface Spot { d: number; left: number; right: number; psi: number; open: boolean }
/** A car the parts can bump into. */
export interface Block { x: number; z: number; yaw: number; halfWid: number; halfLen: number; high: number; vx: number; vz: number; id: number }

const WAYS: number[][] = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) WAYS.push([x, y, z]);

export class Loose {
  object: THREE.Object3D | null = null;
  on = false;
  /** lies still */
  asleep = false;
  age = 0;
  /** the car it came off; it does not bump into that one at first */
  from = -1;
  /** metres along the road, for finding its place quickly */
  guess = 0;
  readonly p = { x: 0, y: 0, z: 0 };
  readonly v = { x: 0, y: 0, z: 0 };
  /** spin, world axes, rad/s */
  readonly w = { x: 0, y: 0, z: 0 };
  readonly q = new THREE.Quaternion();
  mass = 5;
  /** size along its own axes */
  readonly size = new THREE.Vector3();
  /** corners, relative to its middle, in its own axes */
  readonly corner = new Float32Array(CORNERS * 3);
  corners = 0;
  /** corners touching the road in the last step, and how fast the fastest slid: for sparks and sound */
  touching = 0; slid = 0; knock = 0;
  readonly spark = { x: 0, y: 0, z: 0 };
  private inertia = new THREE.Vector3(1, 1, 1);
  private calm = 0; private tips = 0;
  private wind = 0;
  /** where the drawn object sits seen from the body */
  private offset = new THREE.Matrix4();
  private arm = new Float32Array(CORNERS * 3);
  private a = new THREE.Vector3(); private m = new THREE.Matrix4(); private one = new THREE.Vector3(1, 1, 1); private iq = new THREE.Quaternion();

  /**
   * Take over an object where it is now. `turn`: how the car it came off is turned, so its own axes follow the car's.
   * ox, oz: world place of the drawing origin.
   */
  take(object: THREE.Object3D, turn: THREE.Quaternion, ox: number, oz: number, vx: number, vy: number, vz: number): void {
    object.updateMatrixWorld(true);
    this.object = object; this.on = true; this.asleep = false; this.age = this.calm = this.tips = 0; this.slid = this.touching = this.knock = 0;
    this.q.copy(turn).normalize(); this.iq.copy(this.q).invert();
    const meshes: THREE.Mesh[] = []; let count = 0;
    object.traverse((o) => { if (o instanceof THREE.Mesh && o.visible) { meshes.push(o); count += o.geometry.getAttribute('position').count; } });
    // a few hundred corners describe it well enough, and cost nothing
    const step = Math.max(1, Math.floor(count / 700)), a = this.a, pts: number[] = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const o of meshes) {
      const P = o.geometry.getAttribute('position');
      for (let i = 0; i < P.count; i += step) {
        a.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyQuaternion(this.iq);
        if (a.x === 0 && a.y === 0 && a.z === 0) continue;
        pts.push(a.x, a.y, a.z);
        lo[0] = Math.min(lo[0], a.x); lo[1] = Math.min(lo[1], a.y); lo[2] = Math.min(lo[2], a.z); hi[0] = Math.max(hi[0], a.x); hi[1] = Math.max(hi[1], a.y); hi[2] = Math.max(hi[2], a.z);
      }
    }
    const n = pts.length / 3 || 1, mid = [0, 0, 0], sq = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) mid[i % 3] += pts[i] / n;
    for (let i = 0; i < pts.length; i++) sq[i % 3] += (pts[i] - mid[i % 3]) ** 2 / n;
    this.size.set(Math.max(0.05, hi[0] - lo[0]), Math.max(0.05, hi[1] - lo[1]), Math.max(0.05, hi[2] - lo[2]));
    const s = this.size, area = s.x * s.y + s.y * s.z + s.x * s.z;
    this.mass = Math.min(30, 0.6 + area * 3.2);
    this.wind = (RHO * area * 0.36) / this.mass;
    const floor = 0.004;
    this.inertia.set(this.mass * (sq[1] + sq[2] + floor), this.mass * (sq[0] + sq[2] + floor), this.mass * (sq[0] + sq[1] + floor));
    // outermost corner in each of 26 directions, without repeats
    this.corners = 0;
    const had = new Set<number>();
    for (const w of WAYS) {
      let best = -1e9, at = -1;
      for (let i = 0; i < pts.length; i += 3) { const k = (pts[i] - mid[0]) * w[0] / s.x + (pts[i + 1] - mid[1]) * w[1] / s.y + (pts[i + 2] - mid[2]) * w[2] / s.z; if (k > best) { best = k; at = i; } }
      if (at < 0 || had.has(at) || this.corners >= CORNERS) continue;
      had.add(at);
      for (let k = 0; k < 3; k++) this.corner[this.corners * 3 + k] = pts[at + k] - mid[k];
      this.corners++;
    }
    a.set(mid[0], mid[1], mid[2]).applyQuaternion(this.q);
    this.p.x = a.x + ox; this.p.y = a.y; this.p.z = a.z + oz;
    this.m.compose(a, this.q, this.one).invert();
    this.offset.multiplyMatrices(this.m, object.matrixWorld);
    this.v.x = vx; this.v.y = vy; this.v.z = vz;
    this.w.x = this.w.y = this.w.z = 0;
  }

  /** Put the drawn object where the body is. up: height of the road there on screen; ax, az: how the road leans there. */
  show(parent: THREE.Object3D, ox: number, oz: number, up: number, tilt: THREE.Quaternion | null): void {
    const o = this.object!;
    this.a.set(0, this.p.y, 0);
    if (tilt) { this.a.applyQuaternion(tilt); this.iq.multiplyQuaternions(tilt, this.q); } else this.iq.copy(this.q);
    this.a.x += this.p.x - ox; this.a.y += up; this.a.z += this.p.z - oz;
    this.m.compose(this.a, this.iq, this.one).multiply(this.offset);
    if (o.parent !== parent) parent.add(o);
    this.m.decompose(o.position, o.quaternion, o.scale);
  }

  /** One push at an arm from the middle. */
  private push(rx: number, ry: number, rz: number, jx: number, jy: number, jz: number): void {
    const im = 1 / this.mass, v = this.v, w = this.w, a = this.a;
    v.x += jx * im; v.y += jy * im; v.z += jz * im;
    a.set(ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx).applyQuaternion(this.iq).divide(this.inertia).applyQuaternion(this.q);
    w.x += a.x; w.y += a.y; w.z += a.z;
  }
  /** How hard it is to push the spot at arm r along n. */
  private heavy(rx: number, ry: number, rz: number, nx: number, ny: number, nz: number): number {
    const a = this.a.set(ry * nz - rz * ny, rz * nx - rx * nz, rx * ny - ry * nx).applyQuaternion(this.iq), i = this.inertia;
    return 1 / this.mass + a.x * a.x / i.x + a.y * a.y / i.y + a.z * a.z / i.z;
  }
  /** Contact with something flat: stop going in, bounce a little, and rub. Returns sliding speed. */
  private touch(rx: number, ry: number, rz: number, nx: number, ny: number, nz: number, ux: number, uz: number, grip: number, bounce: number): number {
    const { v, w } = this;
    let cx = v.x + w.y * rz - w.z * ry - ux, cy = v.y + w.z * rx - w.x * rz, cz = v.z + w.x * ry - w.y * rx - uz;
    const into = cx * nx + cy * ny + cz * nz;
    if (into >= 0) return 0;
    const j = (-into * (1 + (into < -1.2 ? bounce : 0))) / this.heavy(rx, ry, rz, nx, ny, nz);
    this.knock = Math.max(this.knock, -into);
    this.push(rx, ry, rz, nx * j, ny * j, nz * j);
    cx = v.x + w.y * rz - w.z * ry - ux; cy = v.y + w.z * rx - w.x * rz; cz = v.z + w.x * ry - w.y * rx - uz;
    const now = cx * nx + cy * ny + cz * nz, tx = cx - nx * now, ty = cy - ny * now, tz = cz - nz * now, slide = Math.hypot(tx, ty, tz);
    if (slide > 1e-4) {
      const f = Math.min(grip * j, slide / this.heavy(rx, ry, rz, tx / slide, ty / slide, tz / slide)) / slide;
      this.push(rx, ry, rz, -tx * f, -ty * f, -tz * f);
    }
    return slide;
  }

  private step(spot: Spot, d0: number, cars: readonly Block[], count: number): void {
    const { p, v, w, q, arm } = this;
    v.y -= K.gravity * DT;
    const speed = Math.hypot(v.x, v.y, v.z), air = 1 / (1 + this.wind * speed * DT);
    v.x *= air; v.y *= air; v.z *= air;
    const turn = Math.hypot(w.x, w.y, w.z), calm = 1 / (1 + (0.25 + this.wind * turn * 1.5) * DT);
    w.x *= calm; w.y *= calm; w.z *= calm;
    if (turn > 26) { const k = 26 / turn; w.x *= k; w.y *= k; w.z *= k; }
    p.x += v.x * DT; p.y += v.y * DT; p.z += v.z * DT;
    this.iq.set(w.x, w.y, w.z, 0).multiply(q);
    q.set(q.x + this.iq.x * 0.5 * DT, q.y + this.iq.y * 0.5 * DT, q.z + this.iq.z * 0.5 * DT, q.w + this.iq.w * 0.5 * DT).normalize();
    this.iq.copy(q).invert();
    const cs = Math.cos(spot.psi), sn = Math.sin(spot.psi), a = this.a;
    let deep = 0, over = 0;
    this.touching = 0;
    for (let i = 0; i < this.corners; i++) { a.fromArray(this.corner, i * 3).applyQuaternion(q); a.toArray(arm, i * 3); }
    const d = d0;
    const gone = spot.open && (d > spot.right + 0.5 || d < -spot.left - 0.5);
    for (let round = 0; round < 3; round++) for (let i = 0; i < this.corners; i++) {
      const rx = arm[i * 3], ry = arm[i * 3 + 1], rz = arm[i * 3 + 2], y = p.y + ry;
      if (y < 0 && !gone) {
        const s = this.touch(rx, ry, rz, 0, 1, 0, 0, 0, K.partSlide * 0.2, K.partBounce);
        if (!round) { this.touching++; deep = Math.max(deep, -y); if (s > this.slid) { this.slid = s; this.spark.x = p.x + rx; this.spark.y = 0; this.spark.z = p.z + rz; } }
      }
      const c = d + rx * cs + rz * sn;
      if (y < 1.05 && !gone && (c > spot.right || c < -spot.left)) {
        const side = c > 0 ? 1 : -1;
        this.touch(rx, ry, rz, -cs * side, 0, -sn * side, 0, 0, 0.3, K.partBounce);
        if (!round) { const o = side > 0 ? c - spot.right : -spot.left - c; if (o > Math.abs(over)) over = o * side; }
      }
    }
    if (deep > 0.002) p.y += (deep - 0.002) * 0.35;
    if (over) { p.x -= cs * over * 0.3; p.z -= sn * over * 0.3; }
    // cars push parts aside, but drive right over what lies flat
    for (let n = 0; n < count; n++) {
      const b = cars[n];
      if (b.id === this.from && this.age < 1.2) continue;
      const dx = p.x - b.x, dz = p.z - b.z, reach = b.halfLen + 1.2;
      if (dx * dx + dz * dz > reach * reach || p.y > b.high || p.y < 0.24) continue;
      const by = Math.sin(b.yaw), bc = Math.cos(b.yaw), on = dx * by - dz * bc, side = dx * bc + dz * by, ox = b.halfLen - Math.abs(on), os = b.halfWid - Math.abs(side);
      if (ox <= 0 || os <= 0) continue;
      const s1 = Math.sign(on) || 1, s2 = Math.sign(side) || 1, nx = ox < os ? by * s1 : bc * s2, nz = ox < os ? -bc * s1 : by * s2, e = Math.min(ox, os);
      this.touch(-nx * 0.1, 0, -nz * 0.1, nx, 0.25, nz, b.vx, b.vz, 0.3, 0.2);
      p.x += nx * Math.min(e, 0.04); p.z += nz * Math.min(e, 0.04);
    }
    this.age += DT;
    if (this.touching && speed < 0.35 && turn < 0.7) { this.calm += DT; if (this.calm > 0.3 && this.touching > 2 || this.calm > 1.5) {
        // nothing long stays standing on its end: a breath of wind tips it over
        const flat = Math.min(this.size.x, this.size.y, this.size.z) * 0.5;
        if (p.y > flat * 1.5 + 0.1 && this.tips++ < 8) { const k = 1.2 + this.tips * 0.5, a0 = this.age * 37; w.x = Math.cos(a0) * k; w.z = Math.sin(a0) * k; this.calm = 0; return; }
        this.asleep = true; v.x = v.y = v.z = w.x = w.y = w.z = 0; } } else this.calm = 0;
    if (p.y < -40) { this.on = false; if (this.object) this.object.visible = false; }
  }

  private owed = 0;
  /** `where` tells what the road is like at the part's place. */
  update(dt: number, where: (x: number, z: number, body: Loose) => Spot, cars: readonly Block[], count: number): void {
    this.slid = this.knock = 0;
    if (!this.on) return;
    if (this.asleep) {
      // a car that drives into it kicks it off again
      for (let n = 0; n < count; n++) {
        const b = cars[n], v = Math.hypot(b.vx, b.vz), dx = this.p.x - b.x, dz = this.p.z - b.z, f = Math.sin(b.yaw), g = Math.cos(b.yaw);
        if (v < 3 || Math.abs(dx * f - dz * g) > b.halfLen || Math.abs(dx * g + dz * f) > b.halfWid) continue;
        this.asleep = false; this.calm = 0; this.from = b.id; this.age = 0;
        const k = Math.min(0.5, 3 / this.mass);
        this.v.x = b.vx * k; this.v.z = b.vz * k; this.v.y = Math.min(2.5, v * 0.07);
        this.w.x = f * 3 + g * v * 0.15; this.w.z = f * v * 0.15 - g * 3; this.w.y = ((dx * 7919) % 1) * 5;
        break;
      }
      if (this.asleep) return;
    }
    const spot = where(this.p.x, this.p.z, this), x = this.p.x, z = this.p.z, cs = Math.cos(spot.psi), sn = Math.sin(spot.psi);
    this.owed = Math.min(0.1, this.owed + dt);
    while (this.owed >= DT && this.on && !this.asleep) { this.owed -= DT; this.step(spot, spot.d + (this.p.x - x) * cs + (this.p.z - z) * sn, cars, count); }
  }

  /** height of its lowest corner over the road */
  get low(): number { let l = 1e9; for (let i = 0; i < this.corners; i++) l = Math.min(l, this.a.fromArray(this.corner, i * 3).applyQuaternion(this.q).y); return this.p.y + l; }
}

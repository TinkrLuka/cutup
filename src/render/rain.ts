import * as THREE from 'three/webgpu';
import { Fn, attribute, cross, float, mod, positionGeometry, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { hash } from '../world/night.ts';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const BOX = new THREE.Vector3(26, 13, 26), DROPS = 3600, FALL = 9;

const quads = (count: number, attributes: [string, Float32Array, number][]): THREE.InstancedBufferGeometry => {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
  for (const [name, a, n] of attributes) { const b = new THREE.InstancedBufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b); }
  return g;
};
const glassy = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });

/** Falling rain: one box of drops that travels with the camera. Drops leaving it on one side come back in on the other, so it never ends. All in one draw. */
export class Rain {
  readonly mesh: THREE.Mesh;
  readonly tone = uniform(new THREE.Color(0.5, 0.52, 0.56));
  private eye = uniform(new THREE.Vector3()); private amount = uniform(0); private slide = uniform(new THREE.Vector3()); private streak = uniform(new THREE.Vector3(0, -1, 0));
  private was = new THREE.Vector3(); private speed = new THREE.Vector3(); private fresh = true;
  constructor() {
    const at = new Float32Array(DROPS * 4); for (let i = 0; i < at.length; i++) at[i] = Math.random();
    const m = glassy(), seed: N = attribute('drop', 'vec4'), up: N = positionGeometry.y, side: N = positionGeometry.x;
    const near: N = mod(seed.xyz.mul(BOX).add(this.slide), vec3(BOX.x, BOX.y, BOX.z)).sub(vec3(BOX.x / 2, BOX.y / 2, BOX.z / 2)), dist: N = near.length().toVarying();
    m.positionNode = Fn(() => {
      const along: N = this.streak, wide: N = cross(along, near).normalize().mul(near.length().mul(0.0011).max(0.0022)); // never thinner than about a pixel
      return this.eye.add(near).add(along.mul(up.mul(seed.w.mul(0.5).add(0.75)))).add(wide.mul(side));
    })() as N;
    m.colorNode = vec4(this.tone, float(1).sub(up.mul(2).sub(1).abs()).mul(smoothstep(0.6, 1.8, dist)).mul(smoothstep(BOX.x / 2, 5, dist)).mul(smoothstep(seed.w, seed.w.add(0.05), this.amount)).mul(0.5));
    this.mesh = new THREE.Mesh(quads(DROPS, [['drop', at, 4]]), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false;
  }
  /** ox, oz: what is taken off all places to keep numbers small */
  update(amount: number, eye: THREE.Vector3, ox: number, oz: number, dt: number): void {
    const x = eye.x + ox, y = eye.y, z = eye.z + oz; this.eye.value.copy(eye);
    this.amount.value = amount * 1.05; this.mesh.visible = amount > 0.01;
    if (dt > 0 && !this.fresh) this.speed.set(x - this.was.x, y - this.was.y, z - this.was.z).divideScalar(dt).clampLength(0, 95);
    this.was.set(x, y, z); this.fresh = !this.mesh.visible;
    const s = this.slide.value, wrap = (v: number, n: number): number => v - Math.floor(v / n) * n;
    this.fallen = wrap(this.fallen + FALL * dt, BOX.y); s.set(wrap(-x, BOX.x), wrap(-y - this.fallen, BOX.y), wrap(-z, BOX.z));
    // what the eye sees smear in one picture: the fall and your own speed together
    this.streak.value.set(-this.speed.x, -FALL - this.speed.y, -this.speed.z).multiplyScalar(0.022).clampLength(0.16, 1.1);
  }
  private fallen = 0;
}

const MANY = 720;
/** Water thrown up by tyres. The processor only says where and how fast a blob starts; the graphics chip flies it. */
export class Splash {
  readonly mesh: THREE.Mesh;
  readonly tone = uniform(new THREE.Color(0.5, 0.52, 0.56));
  private from = new Float32Array(MANY * 4); private speed = new Float32Array(MANY * 4); private next = 0; private low = MANY; private high = -1; private last = -9; private time = 0;
  private eye = uniform(new THREE.Vector3()); private clock = uniform(0); private origin = uniform(new THREE.Vector2());
  constructor() {
    for (let i = 0; i < MANY; i++) this.from[i * 4 + 3] = -99;
    const m = glassy(), a: N = attribute('start', 'vec4'), v: N = attribute('speed', 'vec4'), age: N = this.clock.sub(a.w), life: N = v.w.abs().mul(0.5).add(0.32), u: N = age.div(life).clamp(0, 1), corner: N = positionGeometry.xy.sub(vec3(0, 0.5, 0).xy);
    const fly: N = float(1).sub(age.mul(-1.9).exp()).div(1.9); // air slows water quickly
    m.positionNode = Fn(() => {
      const spot: N = vec3(a.x.sub(this.origin.x), a.y, a.z.sub(this.origin.y)).add(v.xyz.mul(fly)).sub(vec3(0, age.mul(age).mul(4.2), 0)), way: N = v.xyz.sub(vec3(0, age.mul(8.4), 0)).add(vec3(0.001, 0, 0)).normalize();
      const eye: N = spot.sub(this.eye), wide: N = cross(way, eye).normalize(), size: N = v.w.abs().mul(u.mul(1.5).add(0.45)).mul(age.greaterThan(life).select(0, 1));
      return vec3(spot.x, spot.y.max(0.02), spot.z).add(wide.mul(corner.x.mul(size))).add(way.mul(corner.y.mul(size).mul(1.9)));
    })() as N;
    const p: N = positionGeometry.xy, r: N = vec3(p.x.mul(2), p.y.mul(2).sub(1), 0).length();
    // a burst of drops, long along the flight, that spreads and thins out, with fine mist between them
    let drops: N = float(0);
    for (const [nx, ny, big] of [[10, 3, 0.26], [19, 5, 0.3]]) {
      const q: N = vec2(p.x.add(0.5).mul(nx), p.y.mul(ny)).add(vec2(a.w.mul(7.3).fract(), v.w.mul(19.7).fract()).mul(9)), cell: N = q.floor(), own: N = hash(cell.add(a.w.mul(3.1).fract().mul(50).floor()));
      const off: N = q.fract().sub(vec2(own.mul(0.4).add(0.3), own.mul(7.7).fract().mul(0.4).add(0.3))), size: N = own.mul(3.3).fract().mul(0.7).add(0.3).mul(big);
      drops = drops.add(smoothstep(size, size.mul(0.2), off.length()).mul(smoothstep(u.mul(0.9), u.mul(0.9).add(0.1), own.mul(11.1).fract())));
    }
    const threads: N = hash(vec2(p.x.add(0.5).mul(34).floor(), a.w.mul(5.7).fract().mul(40).floor())).mul(0.7).add(0.3).mul(smoothstep(0, 0.5, p.y));
    const round: N = smoothstep(1, 0.3, r);
    m.colorNode = vec4(this.tone, round.mul(drops.mul(0.6).add(threads.mul(float(1).sub(u).pow(1.5)).mul(0.5))).mul(smoothstep(1, 0.6, u)).min(1));
    this.mesh = new THREE.Mesh(quads(MANY, [['start', this.from, 4], ['speed', this.speed, 4]]), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number): void {
    const i = this.next; this.next = (i + 1) % MANY; this.from.set([x, y, z, this.time], i * 4); this.speed.set([vx, vy, vz, size], i * 4);
    if (i < this.low) this.low = i; if (i > this.high) this.high = i; this.last = this.time;
  }
  update(dt: number, eye: THREE.Vector3, ox: number, oz: number): void {
    this.eye.value.copy(eye);     this.time += dt; this.clock.value = this.time; this.origin.value.set(ox, oz); this.mesh.visible = this.time - this.last < 1.6;
    if (this.high < 0) return;
    for (const n of ['start', 'speed']) { const b = (this.mesh.geometry as THREE.BufferGeometry).getAttribute(n) as THREE.BufferAttribute; b.clearUpdateRanges(); b.addUpdateRange(this.low * 4, (this.high - this.low + 1) * 4); b.needsUpdate = true; }
    this.low = MANY; this.high = -1;
  }
}

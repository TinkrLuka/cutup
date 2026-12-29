import * as THREE from 'three/webgpu';
import { Fn, attribute, float, mix, positionLocal, sin, uniform, uv, vec3 } from 'three/tsl';

type N = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Blue nitrous flame out of the tailpipe: a short white-hot core inside a longer blue tongue, waving in the wind. */
export class Flame {
  readonly mesh: THREE.Mesh;
  private on = uniform(0); private t = uniform(0);
  constructor(at: THREE.Vector3, back: number) {
    const g = new THREE.BufferGeometry(), pos: number[] = [], map: number[] = [], kind: number[] = [], index: number[] = [], RING = 14, STEPS = 9;
    for (const core of [0, 1]) for (let i = 0; i <= STEPS; i++) for (let j = 0; j <= RING; j++) {
      const u = i / STEPS, a = (j / RING) * Math.PI * 2, r = (core ? 0.034 : 0.058) * Math.sqrt(1 - u) * (1 + 1.1 * Math.sin(u * Math.PI) * (core ? 0.2 : 0.6));
      pos.push(Math.cos(a) * r, Math.sin(a) * r, back * u * (core ? 0.24 : 0.7)); map.push(j / RING, u); kind.push(core);
      if (i && j) { const q = pos.length / 3 - 1, o = q - RING - 1; index.push(o - 1, o, q, o - 1, q, q - 1); }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(map, 2)); g.setAttribute('core', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(index);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), u: N = uv().y, core: N = attribute('core', 'float');
    const beat: N = sin(this.t.mul(83)).mul(0.1).add(sin(this.t.mul(131)).mul(0.07)).add(1);
    m.positionNode = Fn(() => { const p: N = positionLocal, sway: N = u.mul(u).mul(0.035); return vec3(p.x.add(sin(this.t.mul(47).sub(u.mul(6))).mul(sway)), p.y.add(sin(this.t.mul(61).sub(u.mul(5))).mul(sway)), p.z.mul(beat).mul(this.on.mul(0.75).add(0.25))); })() as N;
    m.colorNode = Fn(() => mix(mix(vec3(0.05, 0.22, 1), vec3(0.3, 0.05, 0.8), u), vec3(0.45, 0.75, 1), core).mul(mix(float(0.75), float(2.2), core)).mul(float(1).sub(u).pow(1.2)).mul(this.on))() as N;
    this.mesh = new THREE.Mesh(g, m); this.mesh.position.copy(at); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  update(flow: number, dt: number): void { this.on.value = flow; this.t.value = (this.t.value + dt) % 1000; this.mesh.visible = flow > 0.02; }
}

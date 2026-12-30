import * as THREE from 'three/webgpu';
import { Fn, attribute, mix, positionLocal, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl';
import { mountFuji } from './fujiTown.ts';
import { fujiLook } from './homes.ts';
import { Pile } from './areaShape.ts';
import type { Ground } from './homesShape.ts';
import { grime, map4, night, type N } from './night.ts';

// What stands on the horizon of the open country: two ranges of wooded hills, and on some roads Mount Fuji. It goes with the camera, as things far away do.

const ridge = (t: number, k: number): number => 0.5 + 0.22 * Math.sin(t * 3 + k * 9) + 0.15 * Math.sin(t * 7 + k * 31) + 0.09 * Math.sin(t * 17 + k * 5) + 0.05 * Math.sin(t * 41 + k) + 0.022 * Math.sin(t * 97 + k * 3) + 0.012 * Math.sin(t * 233) + 0.008 * Math.sin(t * 517);
export class Horizon {
  readonly group = new THREE.Group();
  private readonly fuji: THREE.Mesh; private readonly hillsSeen: N = uniform(0); private readonly fujiSeen: N = uniform(0); private stands = 0;
  constructor() {
    for (const [k, [R, H, tone]] of ([[2250, 330, 1], [1650, 150, 0.6]] as const).entries()) {
      const n = 1440, p = new Float32Array((n + 1) * 6), q = new Float32Array((n + 1) * 4), lit = new Float32Array((n + 1) * 2), index: number[] = [];
      for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, x = Math.sin(t) * R, z = -Math.cos(t) * R; p.set([x, -30, z, x, Math.max(6, H * ridge(t, k + 1)), z], i * 6); q.set([i / 40, 0, i / 40, 1], i * 4); lit.fill(Math.max(0, Math.min(1, 0.5 + (ridge(t + 0.004, k + 1) - ridge(t - 0.004, k + 1)) * 14)), i * 2, i * 2 + 2); if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q, 2)); g.setAttribute('flank', new THREE.BufferAttribute(lit, 1)); g.setIndex(index);
      const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }); m.colorNode = Fn(() => { // gullies run down slantwise from the ridge; in winter they are white, the woods below stay dark
        const flank: N = attribute('flank', 'float'), p: N = vec2(uv().x.mul(R * Math.PI / 18), positionLocal.y), a: N = map4(grime.wear, vec2(p.x.add(p.y.mul(0.55)), p.y.mul(0.8)).div(410)).toVar(), b: N = map4(grime.wear, vec2(p.x.sub(p.y.mul(0.7)), p.y).div(170).add(0.3)).toVar(), high: N = smoothstep(20, H * 0.55, p.y.add(a.z.sub(0.5).mul(90)));
        const cut: N = smoothstep(0.38, 0.62, a.y.mul(0.55).add(b.y.mul(0.45)).add(flank.sub(0.5).mul(0.25))), white: N = mix(vec3(0.02, 0.024, 0.036), vec3(0.075, 0.085, 0.115), cut).mul(b.z.mul(0.35).add(0.8)), woods: N = vec3(0.0095, 0.0105, 0.0155).mul(tone).mul(cut.mul(0.5).add(0.75));
        return mix(vec3(0.034, 0.028, 0.03), mix(woods, white, night.snow.mul(high).mul(k ? 0.6 : 1)), smoothstep(0, 0.75, uv().y));
      })() as N; m.opacityNode = this.hillsSeen;
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -8 + k * 2; this.group.add(mesh);
    }
    const home = new Pile('area-home', 0); mountFuji({ home } as unknown as Ground, 0, 0, 430); const r = home.raws()[0], g = new THREE.BufferGeometry(); for (const k of ['position', 'uv', 'lean']) g.setAttribute(k, new THREE.BufferAttribute(r.attrs[k].a, r.attrs[k].n)); g.setIndex(new THREE.BufferAttribute(r.index, 1));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = Fn(() => fujiLook((uv() as N).toVar(), attribute('lean', 'vec3') as N))() as N; m.opacityNode = this.fujiSeen;
    this.fuji = new THREE.Mesh(g, m); this.fuji.frustumCulled = false; this.fuji.renderOrder = -7; this.group.add(this.fuji);
  }
  /** rural: how much of it is open country now. fuji: 1 ahead, -1 behind, 0 not on this road. heading: of the car */
  update(eye: THREE.Vector3, rural: number, fuji: number, heading: number): void {
    this.group.position.set(eye.x, 0, eye.z); const seen = this.fujiSeen as unknown as { value: number }; (this.hillsSeen as unknown as { value: number }).value = rural;
    if (seen.value < 0.01 && fuji) this.stands = fuji > 0 ? heading + 0.35 : heading + Math.PI - 0.5; // it picks its place once and stays there
    seen.value += ((fuji ? 1 : 0) - seen.value) * 0.02; if (!fuji && seen.value < 0.004) seen.value = 0;
    this.fuji.visible = seen.value > 0; this.fuji.position.set(Math.sin(this.stands) * 1900, 0, -Math.cos(this.stands) * 1900); this.group.visible = rural > 0.004 || seen.value > 0;
  }
}

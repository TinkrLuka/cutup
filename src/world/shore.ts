import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, exp, float, fract, fwidth, mix, positionLocal, smoothstep, uniform, uniformArray, vec2, vec3 } from 'three/tsl';
import type { Endless } from '../sim/endless.ts';
import { facade } from './city.ts';
import { waterfront } from './cityShape.ts';
import type { Sheet } from './measures.ts';
import { grime, hazed, map4, night, type N } from './night.ts';

// The far side of the bay. The distant towers travel with you, and the water runs on underneath them: so a quay goes
// along in front of them, with solid ground behind it, and rises only where there is water.

/** metres from you to the quay wall, its height, metres between its lamps */
export const QUAY = 405, TALL = 5, GAP = 15.9;

export class Shore {
  readonly group = new THREE.Group();
  private at = uniform(new THREE.Vector2()) as N;
  /** the water lies on the inner side of these lines: direction, distance */
  private lines = uniformArray([0, 1, 2].map(() => new THREE.Vector4(0, 0, -1e6, 0))) as N;
  private pt = { x: 0, z: 0, psi: 0, k: 0 };

  constructor(sheet: Sheet, ground: THREE.Mesh) {
    const own: N = positionLocal;
    const wet = (p: N): N => { const q: N = p.add(this.at); let k: N = float(1); for (let i = 0; i < 3; i++) { const l: N = this.lines.element(i); k = k.mul(smoothstep(0, 24, q.dot(l.xy).add(l.z))); } return k; };
    const rise = (m: THREE.MeshBasicNodeMaterial, middle: N = own.xz): THREE.MeshBasicNodeMaterial => { const k: N = wet(middle).toVar(); m.positionNode = vec3(own.x, own.y.mul(k).sub(k.oneMinus().mul(4)), own.z); return m; };
    const put = (g: THREE.BufferGeometry, m: THREE.MeshBasicNodeMaterial): void => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.group.add(o); };
    const count = Math.round(Math.PI * 2 * QUAY / GAP), each = Math.PI * 2 / count;

    // the wall, the walk on top of it with its railing, and the lamp posts. data: metres along, metres up, kind (0 stone, 1 metal)
    const pos: number[] = [], data: number[] = [], index: number[] = [], bulbs: number[] = [], bulbIndex: number[] = [];
    const quad = (p: number[][], d: number[][], to = pos, list = index): void => { const o = to.length / 3; for (const q of p) to.push(...q); if (to === pos) for (const q of d) data.push(...q); list.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const spot = (a: number, r: number, y: number): number[] => [Math.cos(a) * r, y, Math.sin(a) * r];
    const strip = (a: number, b: number, r0: number, y0: number, r1: number, y1: number, kind: number): void => { const u0 = a * QUAY, u1 = b * QUAY, v = y0 + r0 - QUAY, w = y1 + r1 - QUAY; quad([spot(a, r0, y0), spot(b, r0, y0), spot(b, r1, y1), spot(a, r1, y1)], [[u0, v, kind], [u1, v, kind], [u1, w, kind], [u0, w, kind]]); };
    for (let i = 0; i < count; i++) {
      const a = i * each, b = a + each;
      strip(a, b, QUAY - 0.5, -0.3, QUAY, TALL, 0); strip(a, b, QUAY, TALL, QUAY + 9, TALL, 0); strip(a, b, QUAY + 0.4, TALL + 0.86, QUAY + 0.4, TALL + 1.02, 1);
      const w = 0.09 / QUAY, m = a + each / 2; strip(m - w, m + w, QUAY + 1.2, TALL, QUAY + 1.2, TALL + 4.4, 1);
      const h = 0.5 / QUAY; for (const [p, q] of [[m - h, m + h]]) { quad([spot(p, QUAY + 1.1, TALL + 4.4), spot(q, QUAY + 1.1, TALL + 4.4), spot(q, QUAY + 1.1, TALL + 5.2), spot(p, QUAY + 1.1, TALL + 5.2)], [], bulbs, bulbIndex); }
    }
    const wall = new THREE.BufferGeometry(); wall.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wall.setAttribute('data', new THREE.Float32BufferAttribute(data, 3)); wall.setIndex(index);
    const stone = rise(new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }));
    stone.colorNode = Fn(() => {
      const d: N = attribute('data', 'vec3'), a: N = map4(grime.concrete, d.xy.div(7)), b: N = map4(grime.wear, d.xy.div(vec2(23, 9))), wide: N = fwidth(d.x).max(0.01);
      // light of the lamps in pools; far away the pools melt together
      const off: N = fract(d.x.div(GAP)).sub(0.5).mul(GAP), pool: N = mix(exp(off.mul(off).mul(-0.045)), float(0.52), smoothstep(3, 9, wide)), up: N = smoothstep(-0.5, TALL, d.y);
      const joint: N = mix(smoothstep(0.03, 0.07, abs(fract(d.x.div(5.3)).sub(0.5))).mul(0.4).add(0.6), float(0.95), smoothstep(0.2, 1, wide));
      const c: N = mix(vec3(0.3, 0.285, 0.26).mul(a.x.mul(0.5).add(0.5)).mul(b.y.mul(0.6).add(0.5)).mul(joint).mul(smoothstep(-0.1, 0.9, d.y).mul(0.7).add(0.3)), vec3(0.09), d.z);
      return hazed(c.mul(vec3(1, 0.76, 0.5)).mul(pool.mul(up.mul(0.75).add(0.25)).mul(2.6).add(0.1)));
    })() as N;
    put(wall, stone);
    const bulb = new THREE.BufferGeometry(); bulb.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3)); bulb.setIndex(bulbIndex);
    const shine = rise(new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })); shine.colorNode = hazed(vec3(1, 0.74, 0.46).mul(9).mul(night.mirrored.mul(2).add(1))) as N; put(bulb, shine);

    // streets behind the quay, over the water that runs on below
    const land = new THREE.RingGeometry(QUAY + 8.9, 2300, count, 7).rotateX(-Math.PI / 2).translate(0, TALL - 0.05, 0), earth = rise(new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }));
    earth.colorNode = (ground.material as THREE.MeshBasicNodeMaterial).colorNode; put(land, earth);

    // a row of houses along the quay. lean: the middle of the house, so that each one rises as a whole
    for (const r of waterfront(sheet)) {
      const g = new THREE.BufferGeometry(); for (const [name, { a: list, n: size }] of Object.entries(r.attrs)) g.setAttribute(name, new THREE.BufferAttribute(list, size));
      g.setIndex(new THREE.BufferAttribute(r.index, 1)); put(g, rise(facade(), (attribute('lean', 'vec3') as N).xz));
    }
    this.group.visible = false;
  }

  /** Go along with the viewer, and find the water nearest to them. */
  update(road: Endless, s: number, x: number, z: number): void {
    let near = 1200, best: [number, number, number] | null = null;
    for (const p of road.near()) {
      const { deck, shore } = p.part.plan; if (!deck && !shore) continue;
      const a = p.s0 + (deck ? deck[0] : 40), b = p.s0 + (deck ? deck[1] : p.part.length - 40), far = Math.max(a - s, s - b, 0); if (far < near) { near = far; best = [a, b, shore ?? 0]; }
    }
    this.group.visible = !!best; if (!best) return;
    this.group.position.set(x, 0, z); this.at.value.set(x, z);
    const [a, b, side] = best, l = this.lines.array as THREE.Vector4[], line = (i: number, m: number, dx: number, dz: number): void => { l[i].set(dx, dz, -(this.pt.x * dx + this.pt.z * dz) + m, 0); };
    road.at(a, this.pt); line(0, 0, Math.sin(this.pt.psi), -Math.cos(this.pt.psi));
    road.at(b, this.pt); line(1, 0, -Math.sin(this.pt.psi), Math.cos(this.pt.psi));
    if (side) { road.at(Math.min(b, Math.max(a, s)), this.pt); line(2, 0, Math.cos(this.pt.psi) * side, Math.sin(this.pt.psi) * side); } else l[2].set(0, 0, 1e6, 0);
  }
}

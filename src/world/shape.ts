import * as THREE from 'three/webgpu';
import type { Road, RoadPoint } from '../sim/road.ts';

type V = [number, number, number];

/** Collects many flat pieces into one mesh. Every corner knows its place on the road, for the lamp light. */
export class Shape {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private place: number[] = []; private lean: number[] = []; private data: number[] = []; private index: number[] = [];
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  private road: Road;
  constructor(road: Road) { this.road = road; }
  /** go on along another road, in the same mesh */
  use(road: Road): this { this.road = road; return this; }
  get count(): number { return this.pos.length / 3; }

  /** world position of a spot given along, across, up */
  world(s: number, d: number, h: number): V {
    const p = this.road.at(s, this.pt);
    return [p.x + Math.cos(p.psi) * d, this.road.height(s) + this.road.bank(s) * d + h, p.z + Math.sin(p.psi) * d];
  }

  corner(s: number, d: number, h: number, n: V, u: number, v: number, data: number[]): number {
    const p = this.world(s, d, h), psi = this.pt.psi, sn = Math.sin(psi), cs = Math.cos(psi);
    this.pos.push(...p);
    this.nor.push(sn * n[0] + cs * n[1], n[2], -cs * n[0] + sn * n[1]);
    this.uv.push(u, v); this.place.push(s, d, h); this.lean.push(...n); this.data.push(data[0] ?? 0, data[1] ?? 0, data[2] ?? 0, data[3] ?? 0);
    return this.pos.length / 3 - 1;
  }
  face(a: number, b: number, c: number, d: number): void { this.index.push(a, b, c, a, c, d); }

  /** A strip that follows the road. outline: across, up, in order; the visible side is on its left when looking along the road. */
  sweep(from: number, to: number, step: number, outline: (s: number) => [number, number][], data: number[] = []): void {
    const n = Math.max(1, Math.round((to - from) / step));
    let last: number[] = [];
    for (let i = 0; i <= n; i++) {
      const s = from + ((to - from) * i) / n, line = outline(s), row: number[] = [];
      let run = 0;
      for (let j = 0; j + 1 < line.length; j++) {
        const [d0, h0] = line[j], [d1, h1] = line[j + 1], l = Math.hypot(d1 - d0, h1 - h0) || 1;
        const nn: V = [0, -(h1 - h0) / l, (d1 - d0) / l];
        row.push(this.corner(s, d0, h0, nn, s, run, data), this.corner(s, d1, h1, nn, s, run + l, data));
        run += l;
      }
      if (i) for (let j = 0; j < row.length; j += 2) this.face(last[j], last[j + 1], row[j + 1], row[j]);
      last = row;
    }
  }

  /** A box standing in road coordinates. size: along, across, up; centre at its bottom. */
  box(s: number, d: number, h: number, ls: number, ld: number, lh: number, data: number[] = []): void {
    const [a, b, c] = [ls / 2, ld / 2, lh];
    const side = (n: V, p: V[]): void => { const q = p.map((o, i) => this.corner(s + o[0], d + o[1], h + o[2], n, i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, data)); this.face(q[0], q[1], q[2], q[3]); };
    side([0, 0, 1], [[-a, -b, c], [-a, b, c], [a, b, c], [a, -b, c]]);
    side([0, 0, -1], [[-a, b, 0], [-a, -b, 0], [a, -b, 0], [a, b, 0]]);
    side([-1, 0, 0], [[-a, -b, 0], [-a, b, 0], [-a, b, c], [-a, -b, c]]);
    side([1, 0, 0], [[a, b, 0], [a, -b, 0], [a, -b, c], [a, b, c]]);
    side([0, -1, 0], [[a, -b, 0], [-a, -b, 0], [-a, -b, c], [a, -b, c]]);
    side([0, 1, 0], [[-a, b, 0], [a, b, 0], [a, b, c], [-a, b, c]]);
  }

  /** A pipe between two spots in road coordinates. */
  pipe(a: V, b: V, r0: number, r1 = r0, sides = 8, data: number[] = []): void {
    const ax = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const e = Math.abs(ax.z) > 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), f = new THREE.Vector3().crossVectors(ax, e).normalize(), g = new THREE.Vector3().crossVectors(ax, f);
    const ring: [number, number][] = [];
    for (let i = 0; i <= sides; i++) {
      const t = (i / sides) * Math.PI * 2, n: V = [f.x * Math.cos(t) + g.x * Math.sin(t), f.y * Math.cos(t) + g.y * Math.sin(t), f.z * Math.cos(t) + g.z * Math.sin(t)];
      ring.push([this.corner(a[0] + n[0] * r0, a[1] + n[1] * r0, a[2] + n[2] * r0, n, i / sides, 0, data), this.corner(b[0] + n[0] * r1, b[1] + n[1] * r1, b[2] + n[2] * r1, n, i / sides, 1, data)]);
      if (i) this.face(ring[i - 1][0], ring[i - 1][1], ring[i][1], ring[i][0]);
    }
  }

  /** the finished numbers, ready to be handed over from a worker */
  raw(): Raw {
    const f = (a: number[], n: number): [Float32Array, number] => [new Float32Array(a), n];
    return { index: new Uint32Array(this.index), at: { position: f(this.pos, 3), normal: f(this.nor, 3), uv: f(this.uv, 2), place: f(this.place, 3), lean: f(this.lean, 3), data: f(this.data, 4) } };
  }

  mesh(material: THREE.Material): THREE.Mesh { return meshOf(this.raw(), material); }
}

export interface Raw { index: Uint32Array; at: Record<string, [Float32Array, number]> }
export function meshOf(raw: Raw, material: THREE.Material): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  for (const k in raw.at) g.setAttribute(k, new THREE.BufferAttribute(raw.at[k][0], raw.at[k][1]));
  g.setIndex(new THREE.BufferAttribute(raw.index, 1));
  const m = new THREE.Mesh(g, material);
  m.matrixAutoUpdate = false;
  return m;
}

import * as THREE from 'three/webgpu';
import { HALF_WIDTH, type Road, type RoadPoint } from '../sim/road.ts';
import { groundMaterial, roadMaterial } from './look.ts';

const LENGTH = 240; // a whole number of dashes and joints
const SEG = 4;
const ROWS = LENGTH / SEG + 1;
const COUNT = 9;
const ACROSS = [-HALF_WIDTH, -9.25, -5.5, -1.85, 1.85, 5.5, 9.25, HALF_WIDTH];
// barrier side view: distance outward from its face, height
const WALL: [number, number][] = [[0, 0], [0, 0.1], [0.16, 0.34], [0.24, 0.86], [0.44, 0.86], [0.7, -0.3]];
const POST_GAP = 24;
const POSTS = (LENGTH / POST_GAP) * 2;

interface Chunk {
  index: number;
  x: number; z: number;
  road: THREE.Mesh; wall: THREE.Mesh;
}

/** A fixed set of road pieces. Pieces left behind are refilled and moved to the front. */
export class RoadMesh {
  readonly group = new THREE.Group();
  private chunks: Chunk[] = [];
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  private source: Road;
  private ground: THREE.Mesh;

  constructor(road: Road) {
    this.source = road;
    const roadMat = roadMaterial();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x9a9da1, roughness: 0.85 });
    for (let i = 0; i < COUNT; i++) {
      const roadMesh = new THREE.Mesh(this.roadGeometry(), roadMat);
      roadMesh.receiveShadow = true;
      const wall = new THREE.Mesh(this.wallGeometry(), wallMat);
      wall.castShadow = wall.receiveShadow = true;
      this.group.add(roadMesh, wall);
      this.chunks.push({ index: -1, x: 0, z: 0, road: roadMesh, wall });
    }
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), groundMaterial());
    this.group.add(this.ground);
  }

  private roadGeometry(): THREE.BufferGeometry {
    const cols = ACROSS.length;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(ROWS * cols * 3);
    const nor = new Float32Array(ROWS * cols * 3);
    const uv = new Float32Array(ROWS * cols * 2);
    const idx: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        nor[i * 3 + 1] = 1;
        uv[i * 2] = ACROSS[c];
        uv[i * 2 + 1] = r * SEG;
        if (r && c) idx.push(i - cols - 1, i - cols, i, i - cols - 1, i, i - 1);
      }
    }
    this.attributes(g, pos, nor, idx);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }

  private wallGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const faces = WALL.length - 1;
    const verts = ROWS * 2 * faces * 2 + POSTS * 20;
    const idx: number[] = [];
    let v = 0;
    for (let side = 0; side < 2; side++) {
      for (let f = 0; f < faces; f++) {
        for (let r = 0; r < ROWS; r++) {
          if (r) {
            const a = v - 2, b = v - 1, c = v, d = v + 1;
            if (side) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
          }
          v += 2;
        }
      }
    }
    for (let p = 0; p < POSTS; p++) for (let q = 0; q < 5; q++) { idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; }
    this.attributes(g, new Float32Array(verts * 3), new Float32Array(verts * 3), idx);
    return g;
  }

  private attributes(g: THREE.BufferGeometry, pos: Float32Array, nor: Float32Array, idx: number[]): void {
    const p = new THREE.BufferAttribute(pos, 3);
    const n = new THREE.BufferAttribute(nor, 3);
    p.setUsage(THREE.DynamicDrawUsage);
    n.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', p);
    g.setAttribute('normal', n);
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), LENGTH * 0.62);
  }

  private fill(ch: Chunk, index: number): void {
    ch.index = index;
    const start = index * LENGTH;
    const p = this.pt;
    this.source.ensure(start + LENGTH + 8);
    this.source.at(start + LENGTH / 2, p);
    ch.x = p.x;
    ch.z = p.z;
    const rp = ch.road.geometry.getAttribute('position') as THREE.BufferAttribute;
    const wp = ch.wall.geometry.getAttribute('position') as THREE.BufferAttribute;
    const wn = ch.wall.geometry.getAttribute('normal') as THREE.BufferAttribute;
    const ra = rp.array as Float32Array;
    const wa = wp.array as Float32Array;
    const na = wn.array as Float32Array;
    const cols = ACROSS.length;
    const faces = WALL.length - 1;
    for (let r = 0; r < ROWS; r++) {
      this.source.at(start + r * SEG, p);
      const cx = Math.cos(p.psi), cz = Math.sin(p.psi);
      const ox = p.x - ch.x, oz = p.z - ch.z;
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        ra[i] = ox + cx * ACROSS[c];
        ra[i + 1] = 0;
        ra[i + 2] = oz + cz * ACROSS[c];
      }
      for (let side = 0; side < 2; side++) {
        const sg = side ? 1 : -1;
        for (let f = 0; f < faces; f++) {
          const [o0, y0] = WALL[f];
          const [o1, y1] = WALL[f + 1];
          const len = Math.hypot(o1 - o0, y1 - y0);
          const nOut = -(y1 - y0) / len, nUp = (o1 - o0) / len;
          for (let e = 0; e < 2; e++) {
            const i = ((side * faces + f) * ROWS * 2 + r * 2 + e) * 3;
            const lat = sg * (HALF_WIDTH + (e ? o1 : o0));
            wa[i] = ox + cx * lat;
            wa[i + 1] = e ? y1 : y0;
            wa[i + 2] = oz + cz * lat;
            na[i] = cx * sg * nOut;
            na[i + 1] = nUp;
            na[i + 2] = cz * sg * nOut;
          }
        }
      }
    }
    // slim posts on top of the barrier: something to read speed from
    let v = ROWS * 2 * faces * 2 * 3;
    for (let q = 0; q < POSTS; q++) {
      const sg = q & 1 ? 1 : -1;
      this.source.at(start + ((q >> 1) + 0.5) * POST_GAP, p);
      const cx = Math.cos(p.psi), cz = Math.sin(p.psi);
      const fx = Math.sin(p.psi), fz = -Math.cos(p.psi);
      const bx = p.x - ch.x + cx * sg * (HALF_WIDTH + 0.34), bz = p.z - ch.z + cz * sg * (HALF_WIDTH + 0.34);
      v = this.post(wa, na, v, bx, bz, cx, cz, fx, fz);
    }
    rp.needsUpdate = wp.needsUpdate = wn.needsUpdate = true;
  }

  private post(pos: Float32Array, nor: Float32Array, at: number, bx: number, bz: number, cx: number, cz: number, fx: number, fz: number): number {
    const h = 0.055, y0 = 0.84, y1 = 3.1;
    let v = at;
    for (let q = 0; q < 5; q++) {
      // four sides, then the top
      const nx = q === 0 ? cx : q === 1 ? fx : q === 2 ? -cx : q === 3 ? -fx : 0;
      const nz = q === 0 ? cz : q === 1 ? fz : q === 2 ? -cz : q === 3 ? -fz : 0;
      // tangent = up x normal, so corners run counter-clockwise seen from outside
      const tx = q === 4 ? cx : nz, tz = q === 4 ? cz : -nx;
      for (let c = 0; c < 4; c++) {
        const a = c === 0 || c === 3 ? -h : h;
        const b = c < 2 ? -1 : 1;
        if (q === 4) {
          pos[v] = bx + tx * a - fx * b * -h; pos[v + 1] = y1; pos[v + 2] = bz + tz * a - fz * b * -h;
        } else {
          pos[v] = bx + nx * h + tx * a; pos[v + 1] = b < 0 ? y0 : y1; pos[v + 2] = bz + nz * h + tz * a;
        }
        nor[v] = nx; nor[v + 1] = q === 4 ? 1 : 0; nor[v + 2] = nz;
        v += 3;
      }
    }
    return v;
  }

  /** Refill at most `budget` pieces, then place everything relative to the render origin. */
  update(s: number, ox: number, oz: number, budget = 1): void {
    const first = Math.max(0, Math.floor((s - 60) / LENGTH));
    for (let index = first; index < first + COUNT && budget > 0; index++) {
      let have = false;
      let spare: Chunk | null = null;
      for (let c = 0; c < COUNT; c++) {
        const ch = this.chunks[c];
        if (ch.index === index) { have = true; break; }
        if (ch.index < first || ch.index >= first + COUNT) spare = ch;
      }
      if (!have && spare) { this.fill(spare, index); budget--; }
    }
    for (let c = 0; c < COUNT; c++) {
      const ch = this.chunks[c];
      ch.road.position.set(ch.x - ox, 0, ch.z - oz);
      ch.wall.position.copy(ch.road.position);
    }
  }

  followGround(x: number, z: number): void { this.ground.position.set(x, -0.28, z); }
}

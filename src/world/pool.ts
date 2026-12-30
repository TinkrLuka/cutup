import * as THREE from 'three/webgpu';
import { knit, strands, type Raw } from './raw.ts';
import { need, pick, type Room } from './room.ts';
import { MOLDS } from './passShape.ts';

// Meshes that are used again and again. New road is poured into meshes that already exist, because making a new
// mesh costs the graphics chip a pause and pouring numbers into an old one does not.

export interface Slot {
  /** stands where the part stands; the meshes hang in it */
  root: THREE.Group; meshes: THREE.Object3D[]; geo: THREE.BufferGeometry; room: Room; busy: boolean;
  /** never drawn yet: its memory on the graphics chip is as big as the numbers it holds now */
  fresh: boolean;
}
/** a small square, for glows */
const SQUARE = { position: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], uv: [0, 0, 1, 0, 1, 1, 0, 1], index: [0, 1, 2, 0, 2, 3] };

/** trees: one shape, shared by every mesh that shows many of it */
const molds = new Map<string, { index: THREE.BufferAttribute; at: Record<string, THREE.BufferAttribute> }>();
function mold(stuff: string): { index: THREE.BufferAttribute; at: Record<string, THREE.BufferAttribute> } | undefined {
  if (!molds.has(stuff) && MOLDS[stuff]) { const r = MOLDS[stuff](); molds.set(stuff, { index: new THREE.BufferAttribute(r.index, 1), at: Object.fromEntries(Object.entries(r.attrs).map(([k, v]) => [k, new THREE.BufferAttribute(v.a, v.n)])) }); }
  return molds.get(stuff);
}

export class Pool {
  readonly slots: Slot[] = [];
  /** how often a mesh had to be made while driving */
  late = 0;
  private make: (stuff: string, geo: THREE.BufferGeometry) => THREE.Object3D[]; private into: THREE.Group;
  constructor(into: THREE.Group, make: (stuff: string, geo: THREE.BufferGeometry) => THREE.Object3D[]) { this.into = into; this.make = make; }

  /** An empty mesh with so much room. */
  add(room: Room): Slot {
    const geo = room.many ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
    if (!room.many) { // everything about a corner in one list
      const keys = strands(room.attrs), wide = keys.reduce((s, k) => s + room.attrs[k], 0), all = new THREE.InterleavedBuffer(new Float32Array(room.corners * wide), wide); let from = 0;
      for (const k of keys) { geo.setAttribute(k, new THREE.InterleavedBufferAttribute(all, room.attrs[k], from)); from += room.attrs[k]; }
    } else for (const k in room.attrs) {
      const n = room.attrs[k], still = (k === 'position' || k === 'uv');
      geo.setAttribute(k, still ? new THREE.BufferAttribute(new Float32Array(SQUARE[k as 'uv']), n) : new THREE.InstancedBufferAttribute(new Float32Array(room.corners * n), n));
    }
    const one = room.many ? mold(room.stuff) : undefined; if (one) for (const k in one.at) geo.setAttribute(k, one.at[k]);
    geo.setIndex(one ? one.index : new THREE.BufferAttribute(room.many ? new Uint32Array(SQUARE.index) : new Uint32Array(room.faces), 1));
    geo.boundingSphere = new THREE.Sphere();
    if (room.many) (geo as THREE.InstancedBufferGeometry).instanceCount = 1; else geo.setDrawRange(0, 3); // empty until something is poured in
    const root = new THREE.Group(); root.matrixAutoUpdate = false; root.visible = false;
    // it only ever moves when it is put down: nothing to work out for its meshes in all the other pictures
    root.updateMatrixWorld = function (force) { if (force || this.matrixWorldNeedsUpdate) THREE.Group.prototype.updateMatrixWorld.call(this, force); };
    const meshes = this.make(room.stuff, geo);
    for (const m of meshes) { m.userData.stamp = 0; m.renderOrder = room.order; m.matrixAutoUpdate = false; if (room.many && !one) m.frustumCulled = false; root.add(m); }
    this.into.add(root);
    const slot: Slot = { root, meshes, geo, room, busy: false, fresh: true };
    this.slots.push(slot); return slot;
  }

  /** Take the smallest free mesh this fits in and pour it in. */
  pour(r: Raw): Slot {
    const n = need(r); let slot = pick(this.slots, n);
    if (!slot) { slot = this.add({ ...n, corners: Math.ceil(n.corners * 1.2), faces: n.many ? n.faces : Math.ceil(n.faces * 1.2) }); this.late++; }
    const { geo } = slot, { fresh } = slot; slot.busy = true; for (const m of slot.meshes) m.userData.stamp++; // see still.ts
    const put = (at: THREE.BufferAttribute, a: Float32Array | Uint32Array): void => {
      if (fresh) (at.array as Float32Array).set(a); else { at.array = a; (at as { count: number }).count = a.length / at.itemSize; }
      at.needsUpdate = true;
    };
    if (!r.many) { const { data } = geo.getAttribute('position') as THREE.InterleavedBufferAttribute, a = knit(r); if (fresh) (data.array as Float32Array).set(a); else { data.array = a; (data as { count: number }).count = a.length / data.stride; } data.needsUpdate = true; }
    else for (const k in r.attrs) if (k !== 'position' && k !== 'uv') put(geo.getAttribute(k) as THREE.BufferAttribute, r.attrs[k].a);
    geo.boundingSphere!.set(new THREE.Vector3(r.ball[0], r.ball[1], r.ball[2]), r.ball[3]);
    if (r.many) (geo as THREE.InstancedBufferGeometry).instanceCount = r.many;
    else { put(geo.index!, r.index); geo.setDrawRange(0, r.index.length); }
    return slot;
  }
  free(s: Slot): void { s.busy = false; s.root.visible = false; }
  /** While loading everything is shown once. After that every mesh has its memory on the graphics chip. */
  warm(on: boolean): void {
    for (const s of this.slots) { if (!s.busy) s.root.visible = on; if (!on) s.fresh = false; }
  }
}

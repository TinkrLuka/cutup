import * as THREE from 'three/webgpu';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';

/**
 * Damage kit. Works on any car model:
 *
 *   const damage = new DamageModel(carObject);
 *   damage.hit(point, push, strength);   // car space: +x right, +y up, -z forward
 *   damage.update(2);                    // each frame, up to 2 ms of bending work
 *   damage.repair();
 *
 * It bends the real vertices of the model, so nothing has to be prepared by hand.
 * Parts are found by name when the model has them (bumper, hood or bonnet, trunk,
 * door, mirror, spoiler, fender, light, wheel, glass, window, windshield). A one-piece
 * body gets bumpers, a hood and separate windows cut out of it automatically.
 */
export interface DamageOptions {
  /** wheel objects, if they are not named "wheel" */
  wheels?: THREE.Object3D[];
  /** longest edge allowed, metres. Smaller bends finer and costs more. 0 = leave the mesh alone */
  maxEdge?: number;
  /** cut bumpers, hood and windows out of one-piece bodies */
  carve?: boolean;
  /** part of every blow, in m/s, that loosens no panel and breaks no window, so nudges do not add up. `hold`: how much longer panels last */
  shrug?: number; hold?: number;
  /** how much deeper this car dents than the plain numbers say, and whether hits also leave small sharp dents */
  soft?: number; dings?: boolean;
  /** `hurt` counts sharp folds only, not every place that moved */
  creases?: boolean;
  /** windows drawn on a painted band: how that band looks with cracked glass, and with the glass gone but the frame still there */
  panes?: [cracked: THREE.Material, open: THREE.Material];
  /** height of the line where the front and the rear bumper of a one-piece body end, metres */
  seams?: [front: number, rear: number];
  /** upper limit of vertices to add detail to; denser models are used as they are */
  maxVertices?: number;
}

export interface Skin {
  mesh: THREE.Mesh;
  count: number;
  /** resting positions in car space, and how far each has been pushed */
  rest: Float32Array;
  push: Float32Array;
  normal0: Float32Array;
  /** vertices that share one smooth normal */
  group: Uint32Array;
  groups: number;
  sum: Float32Array;
  index: Uint32Array | null;
  inverse: THREE.Matrix4;
  normalInverse: THREE.Matrix3;
  box: THREE.Box3;
  bent: boolean;
  glass: boolean;
  /** how sharply each spot was folded, 0..1. Only when paint should break along the folds */
  crease: Float32Array | null;
  /** the dark lining behind the panels: it gives way further than they do, so it never shows through */
  lining: boolean;
}

/** Draws a pane that breaks its own way. Without one a pane cracks and vanishes. */
export interface PaneLook {
  /** all the punishment so far, then where the blow landed and which way it went. Returns the new state. */
  hit(total: number, x: number, y: number, z: number, dx: number, dy: number, dz: number): 0 | 1 | 2;
  repair(): void;
}
export interface Pane { look?: PaneLook; skins: Skin[]; box: THREE.Box3; stress: number; state: 0 | 1 | 2; centre: THREE.Vector3; clear: (THREE.Material | THREE.Material[])[] }
interface Part { object: THREE.Object3D; stress: number; limit: number; centre: THREE.Vector3; gone: boolean; home: THREE.Object3D; pos: THREE.Vector3; quat: THREE.Quaternion; scale: THREE.Vector3; size: number;
  /** 0 = fixed, 1 = one side or its latch gave way and it hangs on the rest, 2 = off */
  state: 0 | 1 | 2; box: THREE.Box3; hinge: 'end' | 'back' | 'front' | null; side: number; /** all its lower clips gave way: it hangs from its top edge */ droops: boolean; angle: number; speed: number; most: number; left: number; base: THREE.Matrix4 }
interface Wheel { object: THREE.Object3D; stress: number; centre: THREE.Vector3; gone: boolean; pos: THREE.Vector3; quat: THREE.Quaternion; home: THREE.Object3D }
interface Job { x: number; y: number; z: number; dx: number; dy: number; dz: number; depth: number; radius: number; skin: number; at: number; phase: 0 | 1 | 2; only?: Pane }

const GLASS = /glass|window|windshield|windscreen/i;
const LOOSE: [RegExp, number][] = [[/bumper/i, 9], [/hood|bonnet/i, 15], [/trunk|boot|tailgate/i, 17], [/mirror/i, 5], [/spoiler|wing/i, 13], [/door/i, 24], [/fender/i, 20], [/light/i, 12]];

const smooth = (t: number): number => { const v = t < 0 ? 0 : t > 1 ? 1 : t; return v * v * (3 - 2 * v); };
/** How metal, glass and parts give way. Change these to make every car softer or tougher. */
export const BEND = {
  dent: 0.02, dentHard: 0.0007, dentMax: 0.62, size: 0.42, sizeHard: 0.022, sizeSpread: 0.35, sizeMax: 1.5, buckle: 0.42,
  hangAt: 0.55, popAt: 0.5, offAt: 1.75, glassCrack: 2, glassBreak: 6, glassFar: 9, partHold: 1, wheelBend: 0.02, wheelBendAt: 4, wheelBendMax: 0.32, wheelOff: 21,
};


let crackedGlass: THREE.Material | null = null;
/** shared look for cracked glass, set by the renderer */
export function setCrackedGlass(m: THREE.Material): void { crackedGlass = m; }

export class DamageModel {
  readonly root: THREE.Object3D;
  /** glass gave way: pane middle in car space, and its rough area in m² */
  onShatter: (centre: THREE.Vector3, area: number, pane: Pane) => void = () => {};
  /** a part or wheel came off. The object is still where it was; move it into the scene. */
  onDetach: (object: THREE.Object3D, push: THREE.Vector3) => void = () => {};
  /** the loose end of a hanging part scrapes over the road; its place in car space */
  onDrag: (at: THREE.Vector3) => void = () => {};
  /** first hit since new, or back to new */
  onTouched: (hurt: boolean) => void = () => {};
  /** back to new, dents or not */
  onRepair: () => void = () => {};
  /** this mesh has a new shape */
  onShape: (mesh: THREE.Mesh) => void = () => {};
  /** this object hangs crooked now, or (gone) is about to be drawn or to move on its own */
  onMoved: (object: THREE.Object3D, gone: boolean) => void = () => {};
  private touched = false;
  private shrug = 0; private soft = 1; private dings = false; private creases = false; private fold = 0.29; private count = 0; private drawn: DamageOptions['panes']; private seams: [number, number] = [0, 0];
  private hanging = 0; private clock = 0; private inv = new THREE.Matrix4(); private h1 = new THREE.Matrix4(); private h2 = new THREE.Matrix4(); private turnTo = new THREE.Euler();
  /** worst bend so far at each end, 0..1 */
  front = 0; rear = 0;
  vertices = 0;
  readonly panes: Pane[] = [];
  readonly parts: Part[] = [];
  readonly wheels: Wheel[] = [];
  readonly skins: Skin[] = [];
  private jobs: Job[] = [];
  private bounds = new THREE.Box3();
  private p = new THREE.Vector3();
  private q = new THREE.Vector3();

  constructor(root: THREE.Object3D, options: DamageOptions = {}) {
    this.root = root;
    const { maxEdge = 0.15, carve = true, maxVertices = 60000, shrug = 0, hold = 1, soft = 1, dings = false } = options;
    this.shrug = shrug; this.soft = soft; this.dings = dings; this.drawn = options.panes; this.creases = options.creases ?? false;
    this.fold = Math.max(0.29, maxEdge * 3.4); // metres from one fold to the next: a coarse mesh cannot show fine ones
    const wheelRoots = new Set<THREE.Object3D>(options.wheels ?? []);
    if (!options.wheels) root.traverse((o) => { if (/wheel/i.test(o.name) && ![...wheelRoots].some((w) => isInside(o, w))) wheelRoots.add(o); });

    root.updateMatrixWorld(true);
    const toCar = root.matrixWorld.clone().invert();
    let meshes: THREE.Mesh[] = [];
    root.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && ![...wheelRoots].some((w) => isInside(o, w))) meshes.push(o); });
    let total = 0;
    for (const m of meshes) total += m.geometry.getAttribute('position').count;
    for (const m of meshes) this.bounds.expandByObject(m);
    this.bounds.applyMatrix4(toCar);

    const low = this.bounds.min, high = this.bounds.max, long = high.z - low.z, line = low.y + (high.y - low.y) * 0.42;
    this.seams = options.seams ?? [line, line];
    if (carve) {
      const named = meshes.some((m) => LOOSE[0][0].test(m.name));
      const extra: THREE.Mesh[] = [];
      let biggest: THREE.Mesh | null = null;
      for (const m of meshes) if (!isGlass(m) && (!biggest || size(m) > size(biggest))) biggest = m;
      for (const m of meshes) {
        if (Array.isArray(m.material)) continue;
        if (maxEdge > 0 && total < maxVertices) refine(m, maxEdge);
        if (isGlass(m)) extra.push(...split(m, toCar, paneOf));
        else if (m === biggest && !named) {
          // cut along straight lines first, so no panel ends in saw teeth
          const wide = (high.x - low.x) * 0.41, cuts: [0 | 1 | 2, number][] = [[2, low.z + long * 0.05], [2, low.z + long * 0.075], [2, low.z + long * 0.29], [2, low.z + long * 0.93], [1, this.seams[0]], [0, -wide], [0, wide]];
          if (this.seams[1] !== this.seams[0]) cuts.push([1, this.seams[1]]);
          for (const [axis, at] of cuts) slice(m, toCar, axis, at);
          extra.push(...split(m, toCar, this.partOf));
        }
      }
      meshes = meshes.concat(extra).filter((m) => m.geometry.getAttribute('position').count > 0);
    }

    const skinOf = new Map<THREE.Mesh, Skin>();
    for (const m of meshes) {
      const skin = this.skin(m, toCar);
      this.skins.push(skin);
      this.vertices += skin.count;
      skinOf.set(m, skin);
    }
    // A window is one mesh, or every mesh of an object named like one (glass, its painted edge, stickers).
    const windows = new Map<THREE.Object3D, Skin[]>();
    for (const [m, skin] of skinOf) {
      let top: THREE.Object3D = m;
      for (let p: THREE.Object3D | null = m.parent; p && p !== root; p = p.parent) if (GLASS.test(p.name)) top = p;
      if (top === m && !skin.glass) continue;
      const l = windows.get(top);
      if (l) l.push(skin); else windows.set(top, [skin]);
    }
    for (const skins of windows.values()) {
      const box = new THREE.Box3();
      for (const s of skins) box.union(s.box);
      this.panes.push({ skins, box, stress: 0, state: 0, centre: box.getCenter(new THREE.Vector3()), clear: skins.map((s) => s.mesh.material) });
    }
    // A loose part is one mesh, or a whole named object with everything on it.
    root.traverse((o) => {
      const rule = LOOSE.find(([r]) => r.test(o.name));
      if (!rule || GLASS.test(o.name)) return;
      for (let p = o.parent; p && p !== root; p = p.parent) if (rule[0].test(p.name)) return; // only a piece of that part
      const box = new THREE.Box3();
      o.traverse((c) => { const s = skinOf.get(c as THREE.Mesh); if (s) box.union(s.box); });
      if (box.isEmpty() || skinOf.get(o as THREE.Mesh)?.glass) return;
      const hinge = /bumper/i.test(o.name) ? 'end' : /hood|bonnet/i.test(o.name) ? 'back' : /trunk|boot|tailgate/i.test(o.name) ? 'front' : null;
      this.parts.push({ state: 0, box, hinge, side: 1, droops: false, angle: 0, speed: 0, most: 0, left: 0, base: toCar.clone().multiply(o.matrixWorld), object: o, stress: 0, limit: rule[1] * hold, centre: box.getCenter(new THREE.Vector3()), gone: false, home: o.parent!, pos: o.position.clone(), quat: o.quaternion.clone(), scale: o.scale.clone(), size: box.getSize(new THREE.Vector3()).length() });
    });
    for (const w of wheelRoots) {
      this.wheels.push({ object: w, stress: 0, centre: w.getWorldPosition(new THREE.Vector3()).applyMatrix4(toCar), gone: false, pos: w.position.clone(), quat: w.quaternion.clone(), home: w.parent! });
    }
  }

  /** which panel of a one-piece body a small face belongs to */
  private partOf = (c: THREE.Vector3, n: THREE.Vector3): string => {
    const b = this.bounds;
    const f = (c.z - b.min.z) / (b.max.z - b.min.z);
    if (f < 0.075 && c.y < this.seams[0]) return 'bumper front';
    if (f > 0.93 && c.y < this.seams[1]) return 'bumper rear';
    if (f > 0.05 && f < 0.29 && n.y > 0.75 && Math.abs(c.x) < (b.max.x - b.min.x) * 0.41) return 'hood';
    return '';
  };

  private skin(mesh: THREE.Mesh, toCar: THREE.Matrix4): Skin {
    mesh.updateMatrixWorld(true);
    // own copy, so cars that share a model do not share dents
    const g = (mesh.geometry = mesh.geometry.clone());
    const pos = g.getAttribute('position');
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const nor = g.getAttribute('normal');
    const count = pos.count;
    const local = toCar.clone().multiply(mesh.matrixWorld);
    const nm = new THREE.Matrix3().getNormalMatrix(local);
    const rest = new Float32Array(count * 3), normal0 = new Float32Array(count * 3);
    const p = this.p;
    const keys = new Map<number | string, number>();
    const group = new Uint32Array(count);
    const box = new THREE.Box3();
    for (let i = 0; i < count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(local);
      box.expandByPoint(p);
      p.toArray(rest, i * 3);
      const x = Math.round(p.x * 2000) + 8000, y = Math.round(p.y * 2000) + 8000, z = Math.round(p.z * 2000) + 8000;
      p.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      p.toArray(normal0, i * 3);
      // one whole number for place and direction, as long as it fits: a text for each corner took half a second
      const lean = (Math.round(p.x * 6) + 6) * 169 + (Math.round(p.y * 6) + 6) * 13 + Math.round(p.z * 6) + 6, key = x >= 0 && y >= 0 && z >= 0 && x < 16000 && y < 16000 && z < 16000 && lean >= 0 ? ((x * 16000 + y) * 16000 + z) * 2197 + lean : `${x},${y},${z}|${lean}`;
      let id = keys.get(key);
      if (id === undefined) keys.set(key, (id = keys.size));
      group[i] = id;
    }
    // plain float buffers we can write to, whatever the file format used
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(flat(pos)), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(flat(nor)), 3));
    g.computeBoundingSphere();
    if (g.boundingSphere) g.boundingSphere.radius += 0.6;
    return {
      mesh, count, rest, push: new Float32Array(count * 3), normal0, group, groups: keys.size, sum: new Float32Array(keys.size * 3),
      index: g.index ? new Uint32Array(g.index.array) : null, inverse: local.clone().invert(), normalInverse: new THREE.Matrix3().getNormalMatrix(local.clone().invert()),
      box, bent: false, glass: isGlass(mesh), lining: !!mesh.userData.lining, crease: this.creases ? new Float32Array(count) : null,
    };
  }

  /**
   * Bend the car. `strength` is the change of speed in m/s: 3 is a parking knock, 12 a bad
   * crash, 25 a wreck. `spread` is how wide the contact was in metres.
   */
  hit(x: number, y: number, z: number, dx: number, dy: number, dz: number, strength: number, spread = 0.5): void {
    if (strength < 0.8) return;
    if (!this.touched) { this.touched = true; this.onTouched(true); }
    const b = this.bounds;
    // contacts are found on simple boxes; bring the point onto the real shape
    x = Math.max(b.min.x, Math.min(b.max.x, x));
    y = Math.max(b.min.y + 0.1, Math.min(b.max.y, y));
    z = Math.max(b.min.z, Math.min(b.max.z, z));
    const deep = strength * this.soft, depth = Math.min(BEND.dentMax, BEND.dent * deep + BEND.dentHard * deep * deep);
    const radius = Math.min(BEND.sizeMax, BEND.size + strength * BEND.sizeHard + spread * BEND.sizeSpread);
    if (this.jobs.length < 24) this.jobs.push({ x, y, z, dx, dy, dz, depth, radius, skin: 0, at: 0, phase: 0 });
    // sharp small dents around the big soft one: these are what the light catches
    if (this.dings && strength > 1.2) for (let k = Math.min(4, 1 + Math.floor(strength / 3)); k > 0 && this.jobs.length < 20; k--) {
      const r = (n: number): number => { const v = Math.sin(++this.count * 12.9898 + n) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, wide = 0.25 + Math.min(1.4, spread) * 0.45;
      this.jobs.push({ x: x + r(1) * wide * (1 - Math.abs(dx)), y: Math.max(b.min.y + 0.15, y + r(2) * 0.24 * (1 - Math.abs(dy))), z: z + r(3) * wide * (1 - Math.abs(dz)), dx, dy, dz, depth: Math.min(0.06, 0.012 + strength * 0.0045 * (1 + r(4) * 0.4)), radius: 0.17 + (r(5) + 1) * 0.08, skin: 0, at: 0, phase: 0 });
    }
    const mid = (b.min.z + b.max.z) / 2;
    if (z < mid) this.front = Math.min(1, this.front + depth); else this.rear = Math.min(1, this.rear + depth);

    const reach = (c: THREE.Vector3, size: number): number => {
      const d = Math.hypot(c.x - x, c.y - y, c.z - z);
      return Math.max(0, 1 - Math.max(0, d - size * 0.35) / (radius + 0.75));
    };
    const real = Math.max(0, strength - this.shrug);
    for (const g of this.panes) {
      if (g.state === 2 && !g.look) continue;
      // very hard hits break glass everywhere
      const more = (g.look ? strength : real) * Math.max(reach(g.centre, 0.8), Math.max(0, strength - BEND.glassFar) * 0.035);
      g.stress += more;
      if (g.look) {
        if (more < 0.3) continue;
        const was = g.state;
        g.state = g.look.hit(g.stress, x, y, z, dx, dy, dz);
        if (g.state > was) { for (const s of g.skins) if (s.glass) this.onMoved(s.mesh, true); this.onShatter(g.centre, 0, g); }
        continue;
      }
      if (g.stress > BEND.glassBreak) {
        g.state = 2;
        for (const s of g.skins) if (this.drawn) s.mesh.material = this.drawn[1]; else s.mesh.visible = false;
        const s = g.box.getSize(this.q);
        this.onShatter(g.centre, Math.min(2.5, Math.max(s.x * s.y, s.z * s.y, s.x * s.z) * 0.8), g);
      } else if (g.stress > BEND.glassCrack && g.state === 0) {
        g.state = 1;
        const look = this.drawn?.[0] ?? crackedGlass;
        if (look) for (const s of g.skins) if (s.glass) s.mesh.material = look;
      }
    }
    const push = this.q.set(dx, dy, dz);
    for (const part of this.parts) {
      if (part.gone) continue;
      part.stress += real * reach(part.centre, part.size);
      const sag = Math.min(1, part.stress / (part.limit * BEND.partHold));
      // clips tear one after the other: a bumper hangs first and only a wreck, or the next blows, take it right off
      if (sag >= 1 && part.hinge === 'end' && part.state === 0 && real < part.limit * BEND.partHold * BEND.offAt) { part.stress = part.limit * BEND.partHold * 0.86; this.loosen(part, 0.86, x); continue; }
      if (sag >= 1) { this.off(part, push); continue; }
      const from = part.hinge === 'end' ? BEND.hangAt : part.hinge ? BEND.popAt : 2;
      if (sag > from) this.loosen(part, sag, x);
    }
    for (const w of this.wheels) {
      if (w.gone) continue;
      const near = reach(w.centre, 0.7);
      if (near < 0.45) continue;
      // pushed toward the wheel, the bumper or fender ends up against it
      const far = Math.hypot(w.centre.x - x, w.centre.z - z) || 1, aim = Math.max(0, ((w.centre.x - x) * dx + (w.centre.z - z) * dz) / far);
      w.stress += real * near * (1 + 0.7 * aim);
      if (w.stress > BEND.wheelOff) { w.gone = true; this.onDetach(w.object, push); continue; }
      const bend = Math.min(BEND.wheelBendMax, Math.max(0, w.stress - BEND.wheelBendAt) * BEND.wheelBend);
      w.object.position.set(w.pos.x + dx * bend * 0.35, w.pos.y, w.pos.z + dz * bend * 0.5);
      // camber stays put while the wheel keeps steering and rolling
      w.object.rotation.z = Math.sign(w.centre.x) * bend;
    }
  }

  /** How broken wheel i looks: 0 straight, 1 bent as far as it goes, 2 torn off. */
  wheelBust(i: number): number { const w = this.wheels[i]; return w.gone ? 2 : Math.min(1, (Math.max(0, w.stress - BEND.wheelBendAt) * BEND.wheelBend) / BEND.wheelBendMax); }

  /** The rest of its clips give way: it is on its own now. */
  private off(part: Part, push: THREE.Vector3): void {
    if (part.state === 1) this.hanging--;
    part.state = 2; part.gone = true;
    this.onMoved(part.object, true); this.onDetach(part.object, push);
  }

  /** A bumper lets go on the side that was hit; a hood or trunk lid jumps out of its latch. */
  private loosen(part: Part, sag: number, x: number): void {
    const { box } = part, long = Math.max(0.3, box.max.x - box.min.x);
    if (part.state === 0) {
      part.state = 1; this.hanging++; part.angle = part.speed = 0;
      part.side = x >= part.centre.x ? 1 : -1;
      part.droops = part.hinge === 'end' && Math.abs(x - part.centre.x) < long * 0.2;
      part.left = 2 + ((Math.sin(++this.count * 7.3) + 1) / 2) * 5;
      this.onMoved(part.object, true);
    }
    if (part.droops) part.most = Math.min(0.5, Math.max(0.05, box.min.y - 0.012 + sag * 0.02) / Math.max(0.3, box.max.z - box.min.z)) * (0.55 + sag * 0.45);
    else part.most = part.hinge === 'end' ? Math.asin(Math.min(0.5, Math.max(0.02, box.min.y - 0.012 + sag * 0.02) / long)) + 0.004 : 0.04 + (sag - BEND.popAt) * 0.24;
  }

  /** Move what hangs. `speed` of the car in m/s, `up`: 1 when it stands on its wheels. Call every frame. */
  swing(dt: number, speed: number, up = 1): void {
    if (!this.hanging || dt <= 0) return;
    for (const p of this.parts) {
      if (p.state !== 1) continue;
      const at = (this.clock += dt), rough = (Math.sin(at * 21) * 0.6 + Math.sin(at * 34 + 1) * 0.4) * Math.min(1, speed / 25);
      if (p.hinge === 'end') {
        const long = p.box.max.x - p.box.min.x;
        p.speed += ((1.5 * 9.81) / long + rough * 9) * dt;
        p.speed *= Math.exp(-1.2 * dt);
        p.angle += p.speed * dt;
        let drags = false;
        if (p.angle > p.most) { drags = true; p.angle = p.most; p.speed = p.speed > 0.25 ? p.speed * -0.32 : 0; }
        if (p.angle < 0) { p.angle = 0; p.speed = Math.abs(p.speed) * 0.2; }
        if (drags && speed > 5) this.onDrag(this.q.set(p.side > 0 ? p.box.max.x : p.box.min.x, 0.02, p.centre.z));
        // dragging and shaking wears out what still holds it
        if (speed > 6) p.left -= dt * (0.5 + speed / 40);
        if (up < 0.6) p.left -= dt * 4;
        if (p.left <= 0) { this.off(p, this.q.set(p.side * 0.4, 0, p.centre.z < 0 ? 0.2 : 0.4)); continue; }
      } else {
        // the lid stands a little open and flutters in the wind
        p.speed += ((p.most * (1 + rough * 0.35) - p.angle) * 260 - p.speed * 11) * dt;
        p.angle = Math.max(0, p.angle + p.speed * dt);
      }
      this.placeHung(p);
    }
  }

  private placeHung(p: Part): void {
    const b = p.box, end = p.hinge === 'end', front = p.centre.z < 0;
    if (p.droops) {
      this.turnTo.set(front ? -p.angle : p.angle, 0, p.side * p.angle * 0.12);
      this.settle(p, p.centre.x, b.max.y, front ? b.max.z : b.min.z);
      return;
    }
    const px = end ? (p.side > 0 ? b.min.x : b.max.x) * 0.92 : 0, py = end ? p.centre.y : b.max.y - 0.03, pz = end ? p.centre.z : p.hinge === 'back' ? b.max.z : b.min.z;
    if (end) this.turnTo.set((front ? -0.5 : 0.7) * p.angle, p.side * p.angle * (front ? 0.35 : -1.1), -p.side * p.angle);
    else this.turnTo.set(p.hinge === 'back' ? p.angle : -p.angle, 0, 0);
    this.settle(p, px, py, pz);
  }
  private settle(p: Part, px: number, py: number, pz: number): void {
    // turned around its hinge in car space, then back into the space of whatever it hangs on
    this.h1.makeRotationFromEuler(this.turnTo).setPosition(px, py, pz).multiply(this.h2.makeTranslation(-px, -py, -pz)).multiply(p.base);
    this.inv.copy(p.base).multiply(this.inv2.compose(p.pos, p.quat, p.scale).invert()).invert(); // car space to parent space
    this.h1.premultiply(this.inv).decompose(p.object.position, p.object.quaternion, p.object.scale);
  }
  private inv2 = new THREE.Matrix4();

  /** something hangs from the car and wants `swing` */
  get hangs(): boolean { return this.hanging > 0; }
  get busy(): boolean { return this.jobs.length > 0; }

  /** Do pending bending work for about `budget` ms. Big models spread over several frames. */
  update(budget = 2): void {
    if (!this.jobs.length) return;
    const end = performance.now() + budget;
    while (this.jobs.length) {
      const job = this.jobs[0];
      if (job.phase === 0) {
        while (job.skin < this.skins.length) {
          const s = this.skins[job.skin];
          if (job.at === 0 && (!this.near(s, job) || (job.only && !job.only.skins.includes(s)))) { job.skin++; continue; }
          const to = Math.min(s.count, job.at + 4000);
          this.bend(s, job, job.at, to);
          job.at = to;
          if (to >= s.count) { job.skin++; job.at = 0; }
          if (performance.now() > end) return;
        }
        this.jobs.shift();
        // several hits often arrive together: rebuild shading once, after the last
        if (this.jobs.length) continue;
        this.jobs.push({ ...job, skin: 0, at: 0, phase: 1, only: undefined });
      } else {
        // a new hit arrived meanwhile: bend that first, then shade everything together
        if (this.jobs.length > 1) { this.jobs.shift(); continue; }
        while (job.skin < this.skins.length) {
          const s = this.skins[job.skin];
          if (!s.bent) { job.skin++; continue; }
          if (job.phase === 1) {
            const faces = s.index ? s.index.length : s.count;
            if (job.at === 0) s.sum.fill(0);
            const to = Math.min(faces, job.at + 12000);
            this.gather(s, job.at, to);
            job.at = to;
            if (to >= faces) { job.phase = 2; job.at = 0; }
          } else {
            const to = Math.min(s.count, job.at + 8000);
            this.write(s, job.at, to);
            job.at = to;
            if (to >= s.count) { this.upload(s); s.bent = false; job.skin++; job.at = 0; job.phase = 1; }
          }
          if (performance.now() > end) return;
        }
        this.jobs.shift();
      }
    }
  }

  /** Push in one window and what is stuck to it, nothing else. */
  dent(pane: Pane, x: number, y: number, z: number, dx: number, dy: number, dz: number, depth: number, radius: number): void {
    if (depth > 0 && this.jobs.length < 24) this.jobs.push({ x, y, z, dx, dy, dz, depth, radius, skin: 0, at: 0, phase: 0, only: pane });
  }

  private near(s: Skin, j: Job): boolean {
    return j.x > s.box.min.x - j.radius && j.x < s.box.max.x + j.radius && j.y > s.box.min.y - j.radius && j.y < s.box.max.y + j.radius && j.z > s.box.min.z - j.radius && j.z < s.box.max.z + j.radius;
  }

  /**
   * One smooth crush that every layer of the car goes through together. It squeezes the metal behind the blow but
   * never turns it inside out: neighbours stay neighbours, so no part can come out through another. On top of it
   * lie straight-sided folds with sharp creases, the way sheet metal buckles, gentle enough to keep that promise.
   */
  private bend(s: Skin, j: Job, from: number, to: number): void {
    const { rest, push, crease } = s;
    const b = this.bounds;
    const len = b.max.z - b.min.z, tall = b.max.y - b.min.y;
    const { x, y, z, dx, dy, dz, depth, radius } = j;
    const zoneZ = (b.min.z + b.max.z) / 2 + len * 0.03, deep = radius * 1.6, wave = 1 / this.fold, most = this.fold * 0.115 * (BEND.buckle / 0.42);
    // two directions across the blow: a sideways and an upright one
    let ax = -dz, az = dx; const al = Math.hypot(ax, az);
    if (al > 0.2) { ax /= al; az /= al; } else { ax = 1; az = 0; }
    const ux = -az * dy, uy = az * dx - ax * dz, uz = ax * dy, up = uy < 0 ? -1 : 1;
    for (let i = from; i < to; i++) {
      const k = i * 3;
      const ex = rest[k] + push[k] - x, ey = rest[k + 1] + push[k + 1] - y, ez = rest[k + 2] + push[k + 2] - z;
      const into = ex * dx + ey * dy + ez * dz; // how far behind the struck surface
      const lx = ex - dx * into, ly = ey - dy * into, lz = ez - dz * into;
      const side = Math.sqrt(lx * lx + ly * ly + lz * lz);
      if (side >= radius || into > deep) continue;
      const w = smooth((1 - side / radius) * 1.1) * smooth(1 - Math.max(0, into) / deep);
      // the passenger cell is much stiffer than the ends
      const cell = 1 - 0.62 * smooth(1.35 - Math.abs(rest[k + 2] - zoneZ) / (len * 0.2)) * (0.6 + 0.4 * smooth((rest[k + 1] - b.min.y) / (tall * 0.6)));
      const a = lx * ax + lz * az, c = (lx * ux + ly * uy + lz * uz) * up; // sideways and up from the middle of the blow
      // the more it is crushed already, the less there is left to crush
      const room = Math.max(0.001, 0.12 + 0.6 * cell - Math.sqrt(push[k] ** 2 + push[k + 1] ** 2 + push[k + 2] ** 2));
      const want = depth * w * cell * (1 + 0.1 * Math.sin(a * 3.1 + z * 5) + 0.08 * Math.sin(c * 4.3 + x * 7));
      if (want < 0.0008) continue;
      const move = room * (1 - Math.exp(-want / room));
      const t1 = into * wave + 0.45 * Math.sin(a * 2.3 + x * 3) + 0.2 * Math.sin(c * 3.7), t2 = a * wave * 0.8 + 0.4 * Math.sin(c * 2.9 + z) + 0.25 * Math.sin(into * 3.3);
      const f1 = 1 - 4 * Math.abs(t1 - Math.floor(t1) - 0.5), f2 = 1 - 4 * Math.abs(t2 - Math.floor(t2) - 0.5);
      const amp = Math.min(most, move * 0.2), lift = amp * (f1 * 0.8 + 0.35), dent = s.lining ? move * 1.15 + amp + Math.min(0.14, move) : move + amp * 0.75 * (f2 - 0.4);
      push[k] += dx * dent + ux * up * lift;
      push[k + 1] = Math.max(push[k + 1] + dy * dent + uy * up * lift, 0.06 - rest[k + 1]);
      push[k + 2] += dz * dent + uz * up * lift;
      if (crease) crease[i] = Math.min(1, crease[i] + (amp / most) * (Math.max(0, Math.abs(f1) - 0.62) * 1.6 + Math.max(0, Math.abs(f2) - 0.62) * 1.6));
      s.bent = true;
    }
  }

  /** Add up the new face directions for each shared normal. Faces from..to only. */
  private gather(s: Skin, from: number, to: number): void {
    const { rest, push, sum, group, index } = s;
    for (let f = from; f < to; f += 3) {
      const a = index ? index[f] : f, b = index ? index[f + 1] : f + 1, c = index ? index[f + 2] : f + 2;
      const A = a * 3, B = b * 3, C = c * 3;
      const ax = rest[A] + push[A], ay = rest[A + 1] + push[A + 1], az = rest[A + 2] + push[A + 2];
      const ux = rest[B] + push[B] - ax, uy = rest[B + 1] + push[B + 1] - ay, uz = rest[B + 2] + push[B + 2] - az;
      const vx = rest[C] + push[C] - ax, vy = rest[C + 1] + push[C + 1] - ay, vz = rest[C + 2] + push[C + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (let k = 0; k < 3; k++) {
        const o = group[k === 0 ? a : k === 1 ? b : c] * 3;
        sum[o] += nx; sum[o + 1] += ny; sum[o + 2] += nz;
      }
    }
  }

  /** Write bent positions and normals into the model for vertices from..to. */
  private write(s: Skin, from: number, to: number): void {
    const { rest, push, sum, group } = s;
    const P = s.mesh.geometry.getAttribute('position').array as Float32Array;
    const N = s.mesh.geometry.getAttribute('normal').array as Float32Array;
    const H = s.mesh.geometry.getAttribute('hurt')?.array as Float32Array | undefined;
    const m = s.inverse.elements, t = s.normalInverse.elements;
    for (let i = from; i < to; i++) {
      const k = i * 3, o = group[i] * 3;
      const x = rest[k] + push[k], y = rest[k + 1] + push[k + 1], z = rest[k + 2] + push[k + 2];
      P[k] = m[0] * x + m[4] * y + m[8] * z + m[12];
      P[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      P[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      let nx = s.normal0[k], ny = s.normal0[k + 1], nz = s.normal0[k + 2];
      const moved = Math.abs(push[k]) + Math.abs(push[k + 1]) + Math.abs(push[k + 2]);
      if (H) H[i] = s.crease ? s.crease[i] : Math.min(1, moved * 3);
      if (moved > 0.0015) {
        const l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]);
        if (l > 1e-12) {
          const e = Math.min(1, moved / 0.02) / l;
          const r = 1 - Math.min(1, moved / 0.02);
          nx = nx * r + sum[o] * e; ny = ny * r + sum[o + 1] * e; nz = nz * r + sum[o + 2] * e;
        }
      }
      const wx = t[0] * nx + t[3] * ny + t[6] * nz, wy = t[1] * nx + t[4] * ny + t[7] * nz, wz = t[2] * nx + t[5] * ny + t[8] * nz;
      const l = Math.hypot(wx, wy, wz) || 1;
      N[k] = wx / l; N[k + 1] = wy / l; N[k + 2] = wz / l;
    }
  }

  private upload(s: Skin): void {
    s.mesh.geometry.getAttribute('position').needsUpdate = true;
    s.mesh.geometry.getAttribute('normal').needsUpdate = true;
    const hurt = s.mesh.geometry.getAttribute('hurt'); if (hurt) hurt.needsUpdate = true;
    this.onShape(s.mesh);
  }

  /** Show every window in one state, whatever happened to it: used once while loading, so no look is new to the graphics chip later. */
  preview(state: 0 | 1 | 2): void { if (this.drawn) for (const p of this.panes) p.skins.forEach((s, i) => { s.mesh.material = state ? this.drawn![state - 1] : p.clear[i]; }); }

  /** Back to new. */
  repair(): void {
    this.jobs.length = 0;
    this.front = this.rear = this.hanging = 0;
    for (const s of this.skins) {
      if (!s.push.some((v) => v !== 0)) continue;
      s.push.fill(0); s.crease?.fill(0);
      this.write(s, 0, s.count); // nothing is pushed, so this restores the original shape
      this.upload(s);
      s.bent = false;
    }
    for (const p of this.panes) { p.stress = 0; p.state = 0; p.look?.repair(); p.skins.forEach((s, i) => { s.mesh.visible = true; s.mesh.material = p.clear[i]; }); }
    for (const p of this.parts) {
      p.stress = 0; p.gone = false; p.state = 0; p.angle = p.speed = 0;
      if (p.object.parent !== p.home) p.home.add(p.object);
      p.object.position.copy(p.pos); p.object.quaternion.copy(p.quat); p.object.scale.copy(p.scale);
      p.object.visible = true;
    }
    for (const w of this.wheels) {
      w.stress = 0; w.gone = false;
      if (w.object.parent !== w.home) w.home.add(w.object);
      w.object.position.copy(w.pos); w.object.quaternion.copy(w.quat);
      w.object.visible = true;
    }
    this.onRepair();
    if (this.touched) { this.touched = false; this.onTouched(false); }
  }

  /** How far the furthest vertex has moved, metres. */
  get deepest(): number {
    let d = 0;
    for (const s of this.skins) for (let i = 0; i < s.push.length; i += 3) d = Math.max(d, Math.hypot(s.push[i], s.push[i + 1], s.push[i + 2]));
    return d;
  }
}

function isInside(o: THREE.Object3D, parent: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === parent) return true;
  return false;
}
function isGlass(m: THREE.Mesh): boolean {
  if (m.userData.solid) return false; // the closed lid of a cabin block, not a window
  const mat = Array.isArray(m.material) ? m.material[0] : m.material;
  return GLASS.test(m.name) || GLASS.test(mat?.name ?? '');
}
function size(m: THREE.Mesh): number {
  m.geometry.computeBoundingBox();
  const b = m.geometry.boundingBox!;
  return (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z);
}
/** Add vertices to big flat areas so there is something to bend. */
function refine(m: THREE.Mesh, maxEdge: number): void {
  const s = m.getWorldScale(new THREE.Vector3());
  m.geometry = new TessellateModifier(maxEdge / Math.max(s.x, s.y, s.z), 6).modify(m.geometry);
}
/** windows of a one-piece cabin, by the way each face looks */
const paneOf = (c: THREE.Vector3, n: THREE.Vector3): string =>
  n.y > 0.9 || n.y < -0.5 ? 'cabin top' : Math.abs(n.x) > 0.75 ? (n.x > 0 ? 'glass right' : 'glass left') + (c.z < 0.2 ? ' a' : ' b') : n.z < 0 ? 'windshield' : 'glass rear';

/** The numbers of an attribute side by side, whatever way the file packed them. Reading them one at a time through three.js took a second of the start. */
function flat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): ArrayLike<number> {
  if (!(a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array) return a.array;
  const w = a.itemSize, out = new Float64Array(a.count * w); for (let i = 0; i < a.count; i++) for (let k = 0; k < w; k++) out[i * w + k] = a.getComponent(i, k); return out;
}

/** Cut every face that crosses a plane of car space in two, so a panel can end there in a straight line. */
function slice(mesh: THREE.Mesh, toCar: THREE.Matrix4, axis: 0 | 1 | 2, at: number): void {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, pos = g.getAttribute('position');
  mesh.updateMatrixWorld(true);
  const m = toCar.clone().multiply(mesh.matrixWorld), p = new THREE.Vector3(), side = new Float32Array(pos.count);
  // corners closer than a centimetre count as on the line: no needle-thin faces
  for (let i = 0; i < pos.count; i++) { const d = p.fromBufferAttribute(pos, i).applyMatrix4(m).getComponent(axis) - at; side[i] = Math.abs(d) < 0.01 ? 0 : d; }
  // a corner is an old one, or a mix of two old ones, always from the low side to the high side so neighbours agree
  const low: number[] = [], high: number[] = [], mix: number[] = [], ringL = [0, 0, 0, 0], ringH = [0, 0, 0, 0], ringT = [0, 0, 0, 0]; let cuts = 0;
  for (let i = 0; i < pos.count; i += 3) {
    const s0 = side[i], s1 = side[i + 1], s2 = side[i + 2];
    if (!(s0 < 0 || s1 < 0 || s2 < 0) || !(s0 > 0 || s1 > 0 || s2 > 0)) { low.push(i, i + 1, i + 2); high.push(i, i + 1, i + 2); mix.push(0, 0, 0); continue; }
    cuts++;
    for (const sign of [-1, 1]) {
      let n = 0; const add = (l: number, h: number, t: number): void => { ringL[n] = l; ringH[n] = h; ringT[n++] = t; };
      for (let k = 0; k < 3; k++) {
        const a = i + k, b = i + (k + 1) % 3;
        if (side[a] * sign >= 0) add(a, a, 0);
        if (side[a] * side[b] < 0) { const l = side[a] < 0 ? a : b, h = side[a] < 0 ? b : a; add(l, h, side[l] / (side[l] - side[h])); }
      }
      for (let k = 1; k + 1 < n; k++) for (const q of [0, k, k + 1]) { low.push(ringL[q]); high.push(ringH[q]); mix.push(ringT[q]); }
    }
  }
  if (!cuts) { mesh.geometry = g; return; }
  const made = new THREE.BufferGeometry();
  for (const key of Object.keys(g.attributes)) {
    const w = g.getAttribute(key).itemSize, src = flat(g.getAttribute(key)), arr = new Float32Array(low.length * w);
    for (let n = 0, o = 0; n < low.length; n++) { const l = low[n], h = high[n], t = mix[n]; if (t === 0) for (let k = 0; k < w; k++) arr[o++] = src[l * w + k]; else for (let k = 0; k < w; k++) { const v = src[l * w + k]; arr[o++] = v + (src[h * w + k] - v) * t; } }
    made.setAttribute(key, new THREE.BufferAttribute(arr, w));
  }
  mesh.geometry = made;
}

/** Move the faces of a mesh into new meshes by name. Faces named '' stay. Returns the new meshes. */
function split(mesh: THREE.Mesh, toCar: THREE.Matrix4, nameOf: (centre: THREE.Vector3, normal: THREE.Vector3) => string): THREE.Mesh[] {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  mesh.updateMatrixWorld(true);
  const m = toCar.clone().multiply(mesh.matrixWorld);
  const pos = g.getAttribute('position');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  const lists = new Map<string, number[]>();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i).applyMatrix4(m); b.fromBufferAttribute(pos, i + 1).applyMatrix4(m); c.fromBufferAttribute(pos, i + 2).applyMatrix4(m);
    n.subVectors(b, a).cross(e.subVectors(c, a)).normalize();
    const name = nameOf(a.add(b).add(c).divideScalar(3), n);
    let l = lists.get(name);
    if (!l) lists.set(name, (l = []));
    l.push(i);
  }
  const take = (list: number[]): THREE.BufferGeometry => {
    const out = new THREE.BufferGeometry();
    for (const key of Object.keys(g.attributes)) {
      const w = g.getAttribute(key).itemSize, src = flat(g.getAttribute(key));
      const arr = new Float32Array(list.length * 3 * w);
      let o = 0;
      for (const i of list) for (let v = i; v < i + 3; v++) for (let k = 0; k < w; k++) arr[o++] = src[v * w + k];
      out.setAttribute(key, new THREE.BufferAttribute(arr, w));
    }
    return out;
  };
  const made: THREE.Mesh[] = [];
  for (const [name, list] of lists) {
    if (name === '') continue;
    const part = new THREE.Mesh(take(list), mesh.material);
    part.name = name;
    if (name === 'cabin top') part.userData.solid = true;
    part.position.copy(mesh.position); part.quaternion.copy(mesh.quaternion); part.scale.copy(mesh.scale);
    part.castShadow = mesh.castShadow; part.receiveShadow = mesh.receiveShadow;
    mesh.parent!.add(part);
    made.push(part);
  }
  const rest = lists.get('');
  if (rest) mesh.geometry = take(rest);
  else { mesh.geometry = new THREE.BufferGeometry(); mesh.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)); mesh.visible = false; }
  return made;
}

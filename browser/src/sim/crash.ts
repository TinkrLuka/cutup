import { Country } from './country.ts';
import RAPIER from '@dimforge/rapier3d-compat';
import { K } from './knobs.ts';
import { type Road, type RoadPoint, type RoadPos } from './road.ts';

/**
 * Full 3D physics for cars that have crashed. Normal driving never comes here:
 * a car is handed over at the moment of a hard hit, tumbles as a real body, and
 * is handed back once it sits on its wheels again (or stays put when it is broken).
 *
 * Slot 0 is the player. Slot i + 1 is traffic car i.
 */
const DT = 1 / 120;
/** Walls around you: piece length, how many per side, metres of them behind you. Short pieces follow tight street corners. */
const HIGHWAY = { long: 10, many: 30, behind: 100 }, STREETS = { long: 2.5, many: 64, behind: 60 };
const WALLS = 64;
const REBASE = 400;
/**
 * Rigid boxes turn and roll far too easily when a corner touches first. Real noses crumple until
 * the whole front carries the load, which pulls the push in towards the car's centre. The bodies
 * get that by being harder to twist: K.twist and K.roll are the share of a rigid box's twist that is left.
 * Tires are then given the rest back, so they can turn the car as well as they really do.
 */

/** One dent-worthy contact, in the car's own space: +x right, +y up, -z forward, y = 0 at the road. */
export interface Impact {
  slot: number;
  x: number; y: number; z: number;
  /** direction the metal is pushed */
  dx: number; dy: number; dz: number;
  /** change of speed it caused, m/s */
  strength: number;
  /** share of it that breaks things: small knocks to your own car do less than they would in real life */
  counts: number;
  /** how wide the contact was, m */
  spread: number;
  /** what it hit: a slot, or WALL_HIT or ROAD_HIT, and how fast that slid over this car, in the car's own axes, m/s */
  by: number; sx: number; sy: number; sz: number;
}
export const WALL_HIT = -1, ROAD_HIT = -2;
/** Something slides along a car without a real blow. Same axes as Impact. */
export interface Rub { slot: number; by: number; x: number; y: number; z: number; dx: number; dy: number; dz: number; sx: number; sy: number; sz: number }
/** Metal sliding on road, wall or another car, in world metres. */
export interface Scrape { x: number; y: number; z: number; vx: number; vy: number; vz: number; power: number }

export interface Shape { halfWid: number; halfLen: number; height: number; mass: number; truck: boolean }

const GROUND = 1, WALL = 2, CAR = 8, PLAYER = 16;
const groups = (member: number, filter: number): number => ((member << 16) | filter) >>> 0;

type V = { x: number; y: number; z: number };
const vec = (): V => ({ x: 0, y: 0, z: 0 });

export class CrashWorld {
  readonly slots: number;
  readonly active: Uint8Array;
  // pose of each body; x and z are full world metres, y is height of the car's road plane
  readonly x: Float64Array; readonly y: Float64Array; readonly z: Float64Array;
  readonly px: Float64Array; readonly py: Float64Array; readonly pz: Float64Array;
  /** quaternions, 4 per slot, now and one step ago */
  readonly q: Float64Array; readonly pq: Float64Array;
  readonly vx: Float64Array; readonly vy: Float64Array; readonly vz: Float64Array;
  /** spin speed around up, positive = right; and total spin */
  readonly yawRate: Float64Array; readonly tumble: Float64Array;
  readonly age: Float64Array;
  /** seconds since the last real hit */
  readonly calm: Float64Array;
  /** how upright, 1 = on its wheels */
  readonly upright: Float64Array;
  readonly brake: Float64Array;

  readonly impacts: Impact[] = [];
  impactCount = 0;
  readonly scrapes: Scrape[] = [];
  scrapeCount = 0;
  readonly rubs: Rub[] = [];
  rubCount = 0;
  count = 0;
  /** 0 = raw physics, 1 = cars are helped to stay straight and on their wheels, yours most */
  forgive = 0;

  private world: RAPIER.World;
  private bodies: RAPIER.RigidBody[] = [];
  private low: RAPIER.Collider[] = [];
  private top: RAPIER.Collider[] = [];
  private owner = new Map<number, number>();
  private shapes: Shape[] = [];
  private cog: Float64Array;
  private bx: Float64Array; private by: Float64Array; private bz: Float64Array; // speed just before a step
  private bw: Float64Array; // and spin
  private walls: RAPIER.Collider[] = [];
  /** road metre each body was last seen at */
  readonly along: Float64Array; private spot: RoadPos = { s: 0, d: 0 };
  private kind: typeof HIGHWAY | null = null;
  private wallAt = new Int32Array(WALLS).fill(-1e9);
  private ground: RAPIER.Collider;
  private ox = 0; private oz = 0;
  private a = vec(); private b = vec(); private n = vec(); private t = vec(); private f = vec();
  private rot = { x: 0, y: 0, z: 0, w: 1 };
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  // contact totals for the slot being read
  private hx = 0; private hy = 0; private hz = 0; private hw = 0;
  private lx0 = 0; private lx1 = 0; private lz0 = 0; private lz1 = 0; private ly0 = 0; private ly1 = 0;
  private nx = 0; private ny = 0; private nz = 0;
  private reading = 0;
  private lean = 0;
  private met = WALL_HIT; private metPush = 0;
  private onWall = false;
  private onGround = false; // touching nothing but the road
  /** the player's car may still be put back on its wheels */
  canRight = true;
  /** this car goes over in its next hit, rolling left (-1) or right (1) */
  readonly eager = new Int8Array(64);
  /** seconds in which nothing holds the car level, so it can roll */
  readonly loose: Float64Array;
  /** how far it has rolled since it crashed, in full turns */
  readonly rolled: Float64Array;
  private stuck: Float64Array;
  /** sliding speed of each wheel, 4 per slot, for marks and smoke; 0 when off the road */
  readonly slide: Float64Array;
  private other!: RAPIER.Collider;
  private self!: RAPIER.Collider;

  static async create(cars: number): Promise<CrashWorld> {
    await RAPIER.init();
    return new CrashWorld(cars + 1);
  }

  private constructor(slots: number) {
    this.slots = slots;
    const f = (k = 1): Float64Array => new Float64Array(slots * k);
    this.active = new Uint8Array(slots);
    this.x = f(); this.y = f(); this.z = f(); this.px = f(); this.py = f(); this.pz = f();
    this.q = f(4); this.pq = f(4);
    this.vx = f(); this.vy = f(); this.vz = f(); this.yawRate = f(); this.tumble = f();
    this.age = f(); this.calm = f(); this.upright = f(); this.brake = f(); this.cog = f(); this.bx = f(); this.by = f(); this.bz = f(); this.bw = f(); this.loose = f(); this.rolled = f(); this.stuck = f(); this.along = f(); this.slide = f(4);
    for (let i = 0; i < 48; i++) this.impacts.push({ slot: 0, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, strength: 0, counts: 1, spread: 0, by: WALL_HIT, sx: 0, sy: 0, sz: 0 });
    for (let i = 0; i < 16; i++) this.rubs.push({ slot: 0, by: WALL_HIT, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, sx: 0, sy: 0, sz: 0 });
    for (let i = 0; i < 24; i++) this.scrapes.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, power: 0 });

    const w = (this.world = new RAPIER.World({ x: 0, y: -K.gravity, z: 0 }));
    w.timestep = DT;
    this.ground = w.createCollider(RAPIER.ColliderDesc.cuboid(900, 1, 900).setTranslation(0, -1, 0).setFriction(0.62).setRestitution(0.12)
      .setCollisionGroups(groups(GROUND, CAR | PLAYER)));
    for (let i = 0; i < WALLS * 2; i++) {
      // taller than it looks: nobody ends up on or behind a wall
      this.walls.push(w.createCollider(RAPIER.ColliderDesc.cuboid(0.4, 4, 5).setTranslation(0, -50, 0).setFriction(0.3).setRestitution(0.04).setCollisionGroups(groups(WALL, CAR | PLAYER))));
    }
    for (let i = 0; i < slots; i++) {
      const body = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(i * 8, -100, 0).setCcdEnabled(true).setLinearDamping(0.02).setAngularDamping(0.12).setEnabled(false));
      const g = groups(i ? CAR : PLAYER, GROUND | WALL | CAR | PLAYER);
      const make = (): RAPIER.Collider => w.createCollider(RAPIER.ColliderDesc.roundCuboid(0.8, 0.2, 2, 0.07).setDensity(0).setFriction(0.3).setRestitution(0.04).setCollisionGroups(g), body);
      this.bodies.push(body);
      this.low.push(make());
      this.top.push(make());
      this.owner.set(this.low[i].handle, i);
      this.owner.set(this.top[i].handle, i);
      this.shapes.push({ halfWid: 0.95, halfLen: 2.3, height: 1.4, mass: 1500, truck: false });
    }
  }

  /** Hand a car over. Position is on the road plane, velocity in world m/s, `s` is its metre of the road. */
  activate(slot: number, shape: Shape, x: number, z: number, yaw: number, vx: number, vz: number, yawRate: number, s = NaN): void {
    if (this.active[slot]) return;
    this.along[slot] = s;
    if (this.count === 0) { this.ox = x; this.oz = z; this.wallsX = 1e9; this.wallAt.fill(-1e9); this.placeGround(); }
    Object.assign(this.shapes[slot], shape);
    const { halfWid: w, halfLen: l, height: h, truck } = shape;
    const c = (this.cog[slot] = truck ? h * K.middleTruck : h * K.middle);
    const r = 0.07;
    const set = (col: RAPIER.Collider, hw: number, y0: number, y1: number, hl: number, back: number): void => {
      col.setHalfExtents({ x: hw - r, y: (y1 - y0) / 2 - r, z: hl - r });
      col.setTranslationWrtParent({ x: 0, y: (y0 + y1) / 2 - c, z: back });
    };
    if (truck) { set(this.low[slot], w * 0.9, 0.35, h * 0.35, l, 0); set(this.top[slot], w, h * 0.33, h, l * 0.74, l * 0.24); }
    else { set(this.low[slot], w, 0.22, h * 0.66, l, 0); set(this.top[slot], w * 0.8, h * 0.6, h, l * 0.5, l * 0.16); }
    const m = shape.mass;
    const body = this.bodies[slot];
    body.setEnabled(true);
    body.setAdditionalMassProperties(m, vec(), { x: (m * (l * l * 4 + h * h)) / 13 / K.roll, y: (m * (l * l * 4 + w * w * 4)) / 12 / K.twist, z: (m * (w * w * 4 + h * h)) / 11 / K.roll }, { x: 0, y: 0, z: 0, w: 1 }, true);
    body.recomputeMassPropertiesFromColliders(); // else a push in this very step still counts with the weight of whoever used this body last
    body.setTranslation({ x: x - this.ox, y: c, z: z - this.oz }, true);
    body.setRotation({ x: 0, y: Math.sin(-yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true);
    body.setLinvel({ x: vx, y: 0, z: vz }, true);
    body.setAngvel({ x: 0, y: -yawRate, z: 0 }, true);
    this.active[slot] = 1;
    this.count++;
    this.age[slot] = this.loose[slot] = this.rolled[slot] = this.stuck[slot] = 0;
    this.calm[slot] = 0;
    this.brake[slot] = K.startBrake;
    this.read(slot);
    this.remember(slot);
  }

  /** A driver lost it: brakes locked, tail coming round. */
  spin(slot: number, yawRate: number): void {
    const w = this.bodies[slot].angvel(this.b) as V;
    w.y = -yawRate;
    this.bodies[slot].setAngvel(w, true);
    this.yawRate[slot] = yawRate;
    this.brake[slot] = 1;
  }

  release(slot: number): void {
    this.eager[slot] = 0;
    if (!this.active[slot]) return;
    this.active[slot] = 0;
    this.count--;
    this.bodies[slot].setEnabled(false);
  }

  /** Push a body at a world point. Used when the player, still driving, bumps a wreck. */
  push(slot: number, x: number, y: number, z: number, jx: number, jz: number): void {
    this.f.x = jx; this.f.y = 0; this.f.z = jz;
    this.a.x = x - this.ox; this.a.y = y; this.a.z = z - this.oz;
    this.bodies[slot].applyImpulseAtPoint(this.f, this.a, true);
    this.read(slot);
  }

  yaw(slot: number): number {
    // forward is -z turned by the quaternion
    const i = slot * 4, q = this.q;
    const fx = -2 * (q[i] * q[i + 2] + q[i + 3] * q[i + 1]);
    const fz = -(1 - 2 * (q[i] * q[i] + q[i + 1] * q[i + 1]));
    return Math.atan2(fx, -fz);
  }

  /** Report a dent that came from normal driving physics (world point and push direction). */
  dent(slot: number, x: number, z: number, yaw: number, wx: number, wy: number, wz: number, dirX: number, dirZ: number, strength: number, spread: number, by = WALL_HIT, slipX = 0, slipZ = 0): void {
    if (this.impactCount >= this.impacts.length) return;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const h = this.impacts[this.impactCount++];
    const rx = wx - x, rz = wz - z;
    h.slot = slot;
    h.x = rx * c + rz * s; h.y = wy; h.z = -(rx * s - rz * c);
    h.dx = dirX * c + dirZ * s; h.dy = 0; h.dz = -(dirX * s - dirZ * c);
    h.strength = strength; h.counts = 1; h.spread = spread;
    h.by = by; h.sx = slipX * c + slipZ * s; h.sy = 0; h.sz = -(slipX * s - slipZ * c);
  }

  /** Report that something slides along a car in normal driving. World point, direction it presses, and its speed over the car. */
  rub(slot: number, by: number, x: number, z: number, yaw: number, wx: number, wy: number, wz: number, dirX: number, dirZ: number, slipX: number, slipZ: number): void {
    if (this.rubCount >= this.rubs.length) return;
    const s = Math.sin(yaw), c = Math.cos(yaw), h = this.rubs[this.rubCount++], rx = wx - x, rz = wz - z;
    h.slot = slot; h.by = by;
    h.x = rx * c + rz * s; h.y = wy; h.z = -(rx * s - rz * c);
    h.dx = dirX * c + dirZ * s; h.dy = 0; h.dz = -(dirX * s - dirZ * c);
    h.sx = slipX * c + slipZ * s; h.sy = 0; h.sz = -(slipX * s - slipZ * c);
  }

  /** Call at the start of each game step, before anything can report a hit. */
  begin(): void { this.impactCount = 0; this.scrapeCount = 0; this.rubCount = 0; }

  step(road: Road, focus: number): void {
    if (this.count === 0) return;
    let fx = 0, fz = 0, n = 0;
    for (let i = 0; i < this.slots; i++) if (this.active[i]) { fx += this.x[i]; fz += this.z[i]; n++; }
    if (Math.abs(fx / n - this.ox) > REBASE || Math.abs(fz / n - this.oz) > REBASE) this.rebase(fx / n, fz / n);
    this.moveWalls(road, focus);
    for (let i = 0; i < this.slots; i++) {
      if (!this.active[i]) continue;
      this.remember(i);
      this.wheels(i);
      this.age[i] += DT;
      this.calm[i] += DT;
    }
    for (let i = 0; i < this.slots; i++) if (this.active[i]) { this.bx[i] = this.vx[i]; this.by[i] = this.vy[i]; this.bz[i] = this.vz[i]; this.bw[i] = this.yawRate[i]; }
    this.world.step();
    for (let i = 0; i < this.slots; i++) {
      if (!this.active[i]) continue;
      this.read(i);
      if (!Number.isFinite(this.x[i] + this.y[i] + this.z[i])) throw new Error('crash physics lost a body');
      if (!this.bodies[i].isSleeping()) { this.contacts(i); this.after(i); } else if (i === 0) this.after(i);
      if (!this.bodies[i].isSleeping()) this.keepIn(i, road, focus);
    }
  }

  private remember(i: number): void {
    this.px[i] = this.x[i]; this.py[i] = this.y[i]; this.pz[i] = this.z[i];
    for (let k = i * 4; k < i * 4 + 4; k++) this.pq[k] = this.q[k];
  }

  private after(i: number): void {
    const w = this.bodies[i].angvel(this.b) as V;
    const q = i * 4, x = this.q[q], y = this.q[q + 1], z = this.q[q + 2], w0 = this.q[q + 3];
    const bx = 2 * (x * z + w0 * y), by = 2 * (y * z - w0 * x), bz = 1 - 2 * (x * x + y * y);
    const roll = w.x * bx + w.y * by + w.z * bz;
    this.rolled[i] += Math.abs(roll) * DT * 0.15915;
    if (this.upright[i] < 0.3) for (let n = 0; n < 4; n++) this.slide[q + n] = 0;
    // round corners and momentum carry a rolling car further than two plain boxes would
    if (this.loose[i] > 0 && Math.abs(roll) > 2 && this.upright[i] < 0.8) {
      const add = Math.min(K.rollKeep * 1.5, Math.hypot(this.vx[i], this.vz[i]) * 0.1) * Math.sign(roll) * DT;
      w.x += bx * add; w.y += by * add; w.z += bz * add;
      this.bodies[i].setAngvel(w, true);
    }
    if (i === 0 && K.selfRight >= 0.5 && this.canRight && this.upright[0] < 0.5 && this.tumble[0] < 1) {
      this.stuck[0] += DT;
      if (this.stuck[0] > K.selfRightWait) this.right(0);
    } else this.stuck[i] = 0;
  }

  /** Copy slider values into the physics engine. Call after they change. */
  retune(): void {
    const w = this.world;
    w.gravity.y = -K.gravity;
    w.integrationParameters.contact_natural_frequency = K.stiff;
    this.ground.setFriction(K.roofGrip); this.ground.setRestitution(K.groundBounce);
    for (let i = 0; i < this.walls.length; i++) { this.walls[i].setFriction(K.wallGrip); this.walls[i].setRestitution(K.wallBounce); }
    for (let i = 0; i < this.slots; i++) {
      for (const c of [this.low[i], this.top[i]]) { c.setFriction(K.carGrip); c.setRestitution(K.carBounce); }
      this.bodies[i].setLinearDamping(K.crashDrag); this.bodies[i].setAngularDamping(K.spinDrag);
    }
  }

  /** Which way its roof points, sideways part only. */
  roofward(i: number): [number, number] { const { q } = this, k = i * 4, x = q[k], y = q[k + 1], z = q[k + 2], w = q[k + 3]; return [2 * (x * y - w * z), 2 * (y * z + w * x)]; }

  private read(i: number): void {
    const b = this.bodies[i];
    const p = b.translation(this.a) as V;
    const r = b.rotation(this.rot);
    const q = i * 4;
    this.q[q] = r.x; this.q[q + 1] = r.y; this.q[q + 2] = r.z; this.q[q + 3] = r.w;
    // from centre of mass down to the car's own road plane
    const c = this.cog[i];
    const ux = 2 * (r.x * r.y - r.w * r.z), uy = 1 - 2 * (r.x * r.x + r.z * r.z), uz = 2 * (r.y * r.z + r.w * r.x);
    this.x[i] = p.x - ux * c + this.ox;
    this.y[i] = p.y - uy * c;
    this.z[i] = p.z - uz * c + this.oz;
    this.upright[i] = uy;
    const v = b.linvel(this.b) as V;
    this.vx[i] = v.x; this.vy[i] = v.y; this.vz[i] = v.z;
    const w = b.angvel(this.b) as V;
    this.yawRate[i] = -w.y;
    this.tumble[i] = Math.hypot(w.x, w.y, w.z);
  }

  /** Four sprung wheels with tire friction, for as long as the car is the right way up. */
  private wheels(i: number): void {
    const body = this.bodies[i];
    if (body.isSleeping()) return;
    body.resetForces(false);
    body.resetTorques(false);
    if (this.loose[i] > 0) this.loose[i] -= DT;
    if (this.upright[i] < 0.3) return;
    const s = this.shapes[i];
    const q = i * 4, qx = this.q[q], qy = this.q[q + 1], qz = this.q[q + 2], qw = this.q[q + 3];
    const c = this.cog[i];
    const p = body.translation(this.a) as V;
    const w = body.angvel(this.b) as V;
    const quarter = s.mass / 4;
    const weight = quarter * K.gravity;
    const travel = K.crashTravel;
    const k = weight / travel;
    const damp = K.crashDamp * Math.sqrt(k * quarter) * 2 * 0.5;
    // car axes in the world
    const rx = 1 - 2 * (qy * qy + qz * qz), ry = 2 * (qx * qy + qw * qz), rz = 2 * (qx * qz - qw * qy);
    const ux = 2 * (qx * qy - qw * qz), uy = 1 - 2 * (qx * qx + qz * qz), uz = 2 * (qy * qz + qw * qx);
    const bx = 2 * (qx * qz + qw * qy), by = 2 * (qy * qz - qw * qx), bz = 1 - 2 * (qx * qx + qy * qy);
    // Sliding sideways fast enough, rims and flat tires dig in and trip the car over its own wheels.
    const across = Math.abs(this.vx[i] * rx + this.vz[i] * rz);
    const trip = this.loose[i] > 0 ? Math.max(0, Math.min(1, (across - K.tripFrom) / 6)) : 0;
    const grip = K.crashTire * (1 + trip * K.tripGrip);
    let twist = 0, tip = 0;
    this.lean = Math.asin(Math.max(-1, Math.min(1, ry)));
    for (let n = 0; n < 4; n++) {
      const lx = (n & 1 ? 1 : -1) * s.halfWid * 0.84;
      const lz = (n < 2 ? -0.61 : 0.61) * s.halfLen;
      const ox = rx * lx - ux * c + bx * lz, oy = ry * lx - uy * c + by * lz, oz = rz * lx - uz * c + bz * lz;
      const y = p.y + oy;
      this.slide[i * 4 + n] = 0;
      if (y > travel) continue;
      const vx = this.vx[i] + w.y * oz - w.z * oy;
      const vy = this.vy[i] + w.z * ox - w.x * oz;
      const vz = this.vz[i] + w.x * oy - w.y * ox;
      const N = Math.min(weight * K.springMax, Math.max(0, weight - y * k - vy * damp));
      if (N <= 0) continue;
      // flat road: slide speed split along and across the wheel
      let sx = rx, sz = rz, lx1 = bx, lz1 = bz;
      if (n < 2) {
        // Front wheels swing to point where the car is going, like a shopping cart's: real steering
        // does this by itself (caster), and it is what pulls a sliding car straight again.
        const out = vx * rx + vz * rz, on = -(vx * bx + vz * bz);
        if (on > 1) {
          const turn = Math.max(-K.caster, Math.min(K.caster, Math.atan2(out, on)));
          const cs = Math.cos(turn), sn = Math.sin(turn);
          sx = rx * cs + bx * sn; sz = rz * cs + bz * sn;
          lx1 = bx * cs - rx * sn; lz1 = bz * cs - rz * sn;
        }
      }
      const side = vx * sx + vz * sz;
      const along = vx * lx1 + vz * lz1;
      this.slide[i * 4 + n] = Math.hypot(side, along * this.brake[i]);
      let fs = -side * quarter * 28;
      let fa = -along * quarter * 28;
      // Front wheels brake or jam; rear wheels keep rolling, which is what holds a car's tail behind it.
      const roll = N * (n < 2 ? K.freeRoll + K.jamFront * this.brake[i] : K.freeRoll + K.jamRear * this.brake[i]);
      fa = Math.max(-roll, Math.min(roll, fa));
      const max = Math.sqrt(Math.max(0, (N * grip * (n < 2 ? 1 : K.crashRear)) ** 2 - fa * fa));
      fs = Math.max(-max, Math.min(max, fs));
      this.f.x = sx * fs + lx1 * fa; this.f.y = N; this.f.z = sz * fs + lz1 * fa;
      this.t.x = p.x + ox; this.t.y = y; this.t.z = p.z + oz;
      body.addForceAtPoint(this.f, this.t, false);
      twist += oz * this.f.x - ox * this.f.z;
      if (trip > 0) tip += bx * (oy * this.f.z - oz * this.f.y) + by * (oz * this.f.x - ox * this.f.z) + bz * (ox * this.f.y - oy * this.f.x);
    }
    this.f.x = this.f.z = 0; this.f.y = twist * (1 / K.twist - 1);
    if (trip > 0) { const more = tip * (K.tripRoll - 1); this.f.x += bx * more; this.f.y += by * more; this.f.z += bz * more; }
    if (this.forgive > 0) this.help(i, this.forgive * (i ? K.othersHelp : 1), s, bx, by, bz, w);
    body.addTorque(this.f, false);
  }

  /**
   * The very worst hits throw a car: the nose climbs or a corner digs in and it goes over.
   * The energy for it is taken out of the car's own speed, so a crash still never makes energy.
   */
  private flip(i: number, strength: number): void {
    if (this.onGround) return;
    const big = this.shapes[i].truck || this.shapes[i].height > 2.3, from = (i ? K.flipAtNpc : K.flipAt) * (big ? 1.5 : 1); // nobody tosses a truck
    const sure = this.eager[i]; if (sure && strength > 3) this.eager[i] = 0;
    if ((sure ? strength < 3 : strength < from) || this.upright[i] < 0.5 || this.loose[i] > K.flipLoose - 0.4) return;
    this.loose[i] = K.flipLoose;
    const s = this.shapes[i], body = this.bodies[i];
    const yaw = this.yaw(i), fx = Math.sin(yaw), fz = -Math.cos(yaw);
    const side = Math.max(-1, Math.min(1, ((this.hx / this.hw - this.x[i]) * -fz + (this.hz / this.hw - this.z[i]) * fx) / s.halfWid));
    // where the push went, seen from the car: a shove from the left rolls it to the right
    const pr = ((this.vx[i] - this.bx[i]) * -fz + (this.vz[i] - this.bz[i]) * fx) / strength;
    const off = sure || (Math.abs(pr) > 0.35 ? pr : -side);
    const how = Math.max(0, (Math.abs(off) - K.flipSide) / (1 - Math.min(0.95, K.flipSide)));
    const power = Math.max(sure ? 9 : 0, strength - from + 3) * (big ? K.flipTruck : 1);
    let rate = Math.min(K.flipRollMax, power * K.flipRoll) * how * Math.sign(off);
    let up = Math.min(K.flipLiftMax, power * K.flipLift) * (0.35 + 0.65 * how);
    let nose = -Math.min(3, power * K.flipNose * Math.max(0, 1 - how * 2)); // square hits only lift the tail
    // pay for it with forward speed
    const roll2 = (s.halfWid ** 2 * 4 + s.height ** 2) / 11 / K.roll, pitch2 = (s.halfLen ** 2 * 4 + s.height ** 2) / 13 / K.roll;
    const v2 = this.vx[i] ** 2 + this.vz[i] ** 2;
    let cost = up * up + rate * rate * roll2 + nose * nose * pitch2;
    if (cost > v2 * 0.4) { const k = Math.sqrt((v2 * 0.4) / cost); rate *= k; up *= k; nose *= k; cost = v2 * 0.4; }
    if (cost < 0.5) return;
    const keep = Math.sqrt(1 - cost / v2);
    this.vx[i] *= keep; this.vz[i] *= keep; this.vy[i] += up;
    this.a.x = this.vx[i]; this.a.y = this.vy[i]; this.a.z = this.vz[i];
    body.setLinvel(this.a, true);
    const w = body.angvel(this.b) as V;
    w.x += fx * rate - fz * nose; w.z += fz * rate + fx * nose;
    body.setAngvel(w, true);
  }

  /** Stuck on its roof or side but still in one piece: hop and turn back onto the wheels. */
  private right(i: number): void {
    const body = this.bodies[i];
    const yaw = this.q, q = i * 4;
    const x = yaw[q], y = yaw[q + 1], z = yaw[q + 2], w0 = yaw[q + 3];
    // car's long axis and its right side, in the world
    const bx = 2 * (x * z + w0 * y), by = 2 * (y * z - w0 * x), bz = 1 - 2 * (x * x + y * y);
    const ry = 2 * (x * y + w0 * z);
    const angle = Math.atan2(ry, this.upright[i]);
    const rate = -angle / Math.max(0.2, (2 * K.selfRightHop) / K.gravity);
    const v = body.linvel(this.a) as V;
    v.y = K.selfRightHop;
    body.setLinvel(v, true);
    const w = body.angvel(this.b) as V;
    w.x = bx * rate; w.y = by * rate; w.z = bz * rate;
    body.setAngvel(w, true);
    this.stuck[i] = 0; this.loose[i] = 1.2;
  }

  /** Lying or sliding on its roof, not just spinning through the air. */
  roofed(i: number): boolean { return this.active[i] === 1 && this.upright[i] < -0.5 && this.y[i] < this.shapes[i].height + 0.25; }

  /** Playable crashes: turn a car towards where it is going, and lean it back onto its wheels. */
  private help(i: number, much: number, s: Shape, bx: number, by: number, bz: number, w: V): void {
    const speed = Math.hypot(this.vx[i], this.vz[i]);
    const spin = (s.mass * (s.halfLen ** 2 * 4 + s.halfWid ** 2 * 4)) / 12 / K.twist;
    const on = Math.min(1, speed / 8);
    // angle from nose to travel; past sideways, going backwards is just as straight
    const out = Math.atan2(this.vx[i] * bz - this.vz[i] * bx, -(this.vx[i] * bx + this.vz[i] * bz));
    const slip = Math.abs(out) < 1.9 ? out : 0;
    const want = Math.max(-K.crashHelpMax, Math.min(K.crashHelpMax, slip * K.crashAlign + w.y * K.crashCalm)) * on * much;
    this.f.y -= spin * want;
    // roll only: the spin around the car's own length
    const roll = w.x * bx + w.y * by + w.z * bz;
    const tilt = this.lean;
    const lift = Math.max(-K.levelMax, Math.min(K.levelMax, -tilt * K.level - roll * K.levelCalm)) * much * ((s.mass * (s.halfWid ** 2 * 4 + s.height ** 2)) / 11 / K.roll);
    if (this.loose[i] > 0 || this.upright[i] < 0.3) return; // over is over: nothing pulls it back up from its side or roof
    this.f.x += bx * lift; this.f.y += by * lift; this.f.z += bz * lift;
  }

  private onManifold = (m: RAPIER.TempContactManifold, flipped: boolean): void => {
    const count = m.numSolverContacts();
    if (!count) return;
    let sum = 0;
    for (let k = 0; k < m.numContacts(); k++) sum += m.contactImpulse(k);
    const other = this.owner.get(this.other.handle);
    if (sum > this.metPush) { this.metPush = sum; this.met = other ?? (this.other === this.ground ? ROAD_HIT : WALL_HIT); }
    const n = m.normal(this.n) as V;
    // rapier's normal leaves the first collider; the push on this car is the other way
    const sg = flipped ? 1 : -1;
    const i = this.reading;
    for (let k = 0; k < count; k++) {
      const p = m.solverContactPoint(k, this.t) as V | null;
      if (!p) continue;
      const share = sum / count + 1e-6;
      const wx = p.x + this.ox, wz = p.z + this.oz;
      this.hx += wx * share; this.hy += p.y * share; this.hz += wz * share; this.hw += share;
      this.lx0 = Math.min(this.lx0, wx); this.lx1 = Math.max(this.lx1, wx);
      this.lz0 = Math.min(this.lz0, wz); this.lz1 = Math.max(this.lz1, wz);
      this.ly0 = Math.min(this.ly0, p.y); this.ly1 = Math.max(this.ly1, p.y);
      if (k === 0 && this.scrapeCount < this.scrapes.length) {
        const ov = other === undefined ? 0 : 1;
        const vx = this.vx[i] - (ov ? this.vx[other!] : 0), vy = this.vy[i], vz = this.vz[i] - (ov ? this.vz[other!] : 0);
        const slide = Math.hypot(vx, vz);
        if (slide > 5 && sum > 20) {
          const c = this.scrapes[this.scrapeCount++];
          c.x = wx; c.y = p.y; c.z = wz; c.vx = vx; c.vy = vy; c.vz = vz; c.power = Math.min(1, slide / 30);
        }
      }
    }
    this.nx += n.x * sg * sum; this.ny += n.y * sg * sum; this.nz += n.z * sg * sum;
  };

  private onPair = (other: RAPIER.Collider): void => {
    this.other = other;
    if (other !== this.ground && !this.owner.has(other.handle)) this.onWall = true;
    const had = this.hw;
    this.world.contactPair(this.self, other, this.onManifold);
    if (this.hw > had && other !== this.ground) this.onGround = false;
  };

  private contacts(i: number): void {
    this.reading = i;
    this.onWall = false; this.met = WALL_HIT; this.metPush = 0;
    this.onGround = true;
    this.hx = this.hy = this.hz = this.hw = this.nx = this.ny = this.nz = 0;
    this.lx0 = this.ly0 = this.lz0 = 1e12;
    this.lx1 = this.ly1 = this.lz1 = -1e12;
    this.self = this.low[i];
    this.world.contactPairsWith(this.self, this.onPair);
    this.self = this.top[i];
    this.world.contactPairsWith(this.self, this.onPair);
    if (this.hw <= 0) return;
    const J = Math.hypot(this.nx, this.ny, this.nz);
    // what the car really felt: its change of speed, not every shove the solver made on the way
    const strength = Math.min(J / this.shapes[i].mass, Math.hypot(this.vx[i] - this.bx[i], this.vy[i] - this.by[i], this.vz[i] - this.bz[i]) + 0.1);
    if (strength < 0.7) { if (i === 0) this.slideOver(J); return; }
    // A box solver picks one corner to carry the whole hit, so even a dead square hit would turn the car.
    // Metal crumples and shares the load: put the push at the middle of the contact patch instead.
    // Both cars use the same point and opposite pushes, so the total spin is still conserved.
    if (strength > 1 && this.upright[i] > 0.5) {
      const s = this.shapes[i];
      const px = this.vx[i] - this.bx[i], pz = this.vz[i] - this.bz[i];
      let ax = this.hx / this.hw - this.x[i], az = this.hz / this.hw - this.z[i];
      if (this.onWall) {
        // Nose or tail into a wall: the corner that lands first folds until the whole width is pushing.
        const yaw = this.yaw(i), fx = Math.sin(yaw), fz = -Math.cos(yaw);
        const square = Math.min(1, Math.abs(px * fx + pz * fz) / (Math.hypot(px, pz) + 1e-6));
        const out = ax * -fz + az * fx; // how far to the right of the middle
        const fold = out * (1 - 1 / (1 + (strength / K.foldAt) * square ** K.foldSharp));
        ax -= -fz * fold; az -= fx * fold;
      }
      let twist = ((ax * pz - az * px) * 12 * K.twist) / (s.halfLen ** 2 * 4 + s.halfWid ** 2 * 4);
      if (this.onWall) twist /= 1 + Math.abs(twist) / K.wallTwistMax; // the harder the hit, the more of it goes into folding metal
      this.yawRate[i] = this.bw[i] + twist;
      const w = this.bodies[i].angvel(this.b) as V;
      w.y = -this.yawRate[i];
      this.bodies[i].setAngvel(w, true);
    }
    this.flip(i, strength);
    if (strength > 1.5) { this.calm[i] = 0; this.brake[i] = Math.min(1, this.brake[i] + strength * K.hitBrake); }
    if (this.impactCount >= this.impacts.length) return;
    const h = this.impacts[this.impactCount++];
    h.slot = i; h.strength = strength;
    h.spread = Math.hypot(this.lx1 - this.lx0, this.ly1 - this.ly0, this.lz1 - this.lz0);
    this.tell(h, i, J);
  }
  /** Rubbing in a crash: marks on the paint, no blow. */
  private slideOver(J: number): void {
    if (this.rubCount >= this.rubs.length || J < 40) return;
    const h = this.rubs[this.rubCount];
    this.tell(h, 0, J);
    if (Math.hypot(h.sx, h.sy, h.sz) > 2) { h.slot = 0; this.rubCount++; }
  }
  /** Fill in where the contact just read was, which way it pushed and how the other thing slid over it, in the car's own space. */
  private tell(h: Impact | Rub, i: number, J: number): void {
    const q = i * 4, qx = -this.q[q], qy = -this.q[q + 1], qz = -this.q[q + 2], qw = this.q[q + 3];
    const turn = (x: number, y: number, z: number, out: V): void => {
      const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      out.x = x + qw * tx + qy * tz - qz * ty; out.y = y + qw * ty + qz * tx - qx * tz; out.z = z + qw * tz + qx * ty - qy * tx;
    };
    turn(this.hx / this.hw - this.x[i], this.hy / this.hw - this.y[i], this.hz / this.hw - this.z[i], this.a);
    turn(this.nx / J, this.ny / J, this.nz / J, this.b);
    const o = this.met, rx = this.hx / this.hw - this.x[i], rz = this.hz / this.hw - this.z[i];
    // speed of the other surface over this one, from the speeds just before the step
    let vx = -(this.bx[i] - this.bw[i] * rz), vy = -this.by[i], vz = -(this.bz[i] + this.bw[i] * rx);
    if (o >= 0) { vx += this.bx[o]; vy += this.by[o]; vz += this.bz[o]; }
    turn(vx, vy, vz, this.t);
    h.by = o; h.sx = this.t.x; h.sy = this.t.y; h.sz = this.t.z;
    h.x = this.a.x; h.y = this.a.y; h.z = this.a.z;
    h.dx = this.b.x; h.dy = this.b.y; h.dz = this.b.z;
  }

  private placeGround(): void { this.ground.setTranslation({ x: 0, y: -1, z: 0 }); }

  /** Keep numbers small on long runs: move the whole crash world back to its centre. */
  private rebase(x: number, z: number): void {
    const dx = x - this.ox, dz = z - this.oz;
    this.ox = x; this.oz = z; this.wallsX = 1e9;
    for (let i = 0; i < this.slots; i++) {
      if (!this.active[i]) continue;
      const p = this.bodies[i].translation(this.a) as V;
      p.x -= dx; p.z -= dz;
      this.bodies[i].setTranslation(p, false);
    }
    this.wallAt.fill(-1e9);
  }

  private wallsX = 1e9; private wallsZ = 1e9; private face = { nx: 0, nz: 0 };
  /** The walls of the streets around the bodies. */
  private townWalls(road: Country, x: number, z: number): void {
    if (this.kind !== null || Math.hypot(x - this.wallsX, z - this.wallsZ) > 14) {
      this.kind = null; this.wallAt.fill(-1e9); this.wallsX = x; this.wallsZ = z; const l = road.walls(x, z, 75, this.walls.length);
      this.walls.forEach((c, i) => {
        const w = l[i]; c.setEnabled(!!w); if (!w) return;
        const dx = w[2] - w[0], dz = w[3] - w[1], long = Math.hypot(dx, dz) || 1e-3, yaw = Math.atan2(dx, -dz); // the road lies on the left, the wall reaches out to the right
        this.t.x = 0.4; this.t.y = 4; this.t.z = long / 2 + 0.03; c.setHalfExtents(this.t);
        this.t.x = w[0] + dx / 2 + Math.cos(yaw) * 0.4 - this.ox; this.t.y = 0; this.t.z = w[1] + dz / 2 + Math.sin(yaw) * 0.4 - this.oz; c.setTranslation(this.t);
        this.rot.x = this.rot.z = 0; this.rot.y = Math.sin(-yaw / 2); this.rot.w = Math.cos(yaw / 2); c.setRotation(this.rot);
      });
    }
  }

  private moveWalls(road: Road, focus: number): void {
    if (road instanceof Country && road.inTown) { let n = 0, x = 0, z = 0; for (let i = 0; i < this.slots; i++) if (this.active[i]) { n++; x += this.x[i]; z += this.z[i]; } if (this.active[0]) { x = this.x[0]; z = this.z[0]; n = 1; } this.townWalls(road, x / n, z / n); return; }
    this.wallsX = 1e9;
    const kind = road.finish < Infinity ? STREETS : HIGHWAY;
    if (kind !== this.kind) { this.kind = kind; this.wallAt.fill(-1e9); this.walls.forEach((c, i) => c.setEnabled(i < kind.many * 2)); }
    const { long: piece, many } = kind, first = Math.floor((focus - kind.behind) / piece);
    for (let k = first; k < first + many; k++) {
      const slot = ((k % many) + many) % many;
      if (this.wallAt[slot] === k) continue;
      this.wallAt[slot] = k;
      const s0 = k * piece, s1 = s0 + piece;
      for (let side = -1; side <= 1; side += 2) {
        // from one point of the barrier's face to the next, so there is no gap or step in a bend
        const p = road.at(s0, this.pt), d0 = side * road.edge(s0, side), x0 = p.x + Math.cos(p.psi) * d0, z0 = p.z + Math.sin(p.psi) * d0;
        road.at(s1, p);
        const d1 = side * road.edge(s1, side), dx = p.x + Math.cos(p.psi) * d1 - x0, dz = p.z + Math.sin(p.psi) * d1 - z0, long = Math.hypot(dx, dz) || 1e-3, yaw = Math.atan2(dx, -dz);
        const c = this.walls[slot * 2 + (side + 1) / 2];
        this.t.x = 0.4; this.t.y = 4; this.t.z = long / 2 + 0.03;
        c.setHalfExtents(this.t);
        this.t.x = x0 + dx / 2 - (dz / long) * side * 0.4 - this.ox; this.t.z = z0 + dz / 2 + (dx / long) * side * 0.4 - this.oz;
        c.setTranslation(this.t);
        this.rot.x = this.rot.z = 0; this.rot.y = Math.sin(-yaw / 2); this.rot.w = Math.cos(yaw / 2);
        c.setRotation(this.rot);
      }
    }
  }

  /**
   * The last word on walls. Solid walls stand only around you, and a hard squeeze can still press a corner
   * into them: whatever part of a car is past the barrier is moved back out, and stops going that way.
   */
  private keepIn(i: number, road: Road, focus: number): void {
    const o = this.spot, h = this.shapes[i];
    road.project(this.x[i], this.z[i], Number.isFinite(this.along[i]) ? this.along[i] : focus, o);
    const s = (this.along[i] = o.s), town = road instanceof Country && road.inTown ? road : null, lean = this.face;
    if (town && town.wall(o.s, o.d, lean) > Math.hypot(h.halfWid, h.halfLen, h.height)) return;
    if (Math.abs(o.d) + Math.hypot(h.halfWid, h.halfLen, h.height) < road.edge(s, Math.sign(o.d))) return;
    const q = i * 4, x = this.q[q], y = this.q[q + 1], z = this.q[q + 2], w = this.q[q + 3];
    let most = 0.02, nx = 0, nz = 0, px = 0, pz = 0;
    for (let n = 0; n < 8; n++) {
      const a = (n & 1 ? 1 : -1) * h.halfWid, b = n & 2 ? h.height : 0.22, c = (n & 4 ? 1 : -1) * h.halfLen;
      const wx = this.x[i] + (1 - 2 * (y * y + z * z)) * a + 2 * (x * y - w * z) * b + 2 * (x * z + w * y) * c, wz = this.z[i] + 2 * (x * z - w * y) * a + 2 * (y * z + w * x) * b + (1 - 2 * (x * x + y * y)) * c;
      road.project(wx, wz, s, o);
      if (town) { const deep = -town.wall(o.s, o.d, lean); if (deep > most) { most = deep; px = wx; pz = wz; nx = lean.nx; nz = lean.nz; } continue; }
      const side = Math.sign(o.d), over = Math.abs(o.d) - road.edge(o.s, side);
      if (over <= most) continue;
      most = over; px = wx; pz = wz;
      const psi = road.at(o.s, this.pt).psi;
      nx = Math.cos(psi) * side; nz = Math.sin(psi) * side;
    }
    if (most <= 0.02) return;
    const body = this.bodies[i], v = body.linvel(this.b) as V, out = v.x * nx + v.z * nz;
    if (out > 1.5 && most < 0.35) return; // a blow the wall is still answering
    if (out > 0) {
      v.x -= nx * out; v.z -= nz * out; body.setLinvel(v, true);
      if (out > 1.5) { this.calm[i] = 0; this.dent(i, this.x[i], this.z[i], this.yaw(i), px, 0.55, pz, -nx, -nz, out, 1, WALL_HIT, -this.vx[i], -this.vz[i]); }
    }
    const p = body.translation(this.a) as V, back = most - 0.01;
    p.x -= nx * back; p.z -= nz * back;
    body.setTranslation(p, true);
    this.read(i);
  }

  /** Road coordinates of a body. */
  onRoad(slot: number, road: Road, guess: number, out: RoadPos): RoadPos { return road.project(this.x[slot], this.z[slot], guess, out); }
}

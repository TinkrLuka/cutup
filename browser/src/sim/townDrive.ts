import { STEP, HALF_LENGTH, type Car } from './car.ts';
import { TOWN, type Country, type Town } from './country.ts';
import { lightAt, onLane, type Lane, type LaneSpot } from './area.ts';
import type { RoadPoint, RoadPos } from './road.ts';
import type { Rng } from './rng.ts';
import type { Traffic } from './traffic.ts';

// How the others drive in a town: along lanes that lead to more lanes, holding at lights, waiting their turn at corners, going around
// what stands in the way. Everything is worked out in the metres of the town (x east, y north) and handed on in road metres.

const REACH = 270, NEAREST = 95; // new ones appear between these distances, out of sight
const clamp = (v: number, a: number, b: number): number => v < a ? a : v > b ? b : v;

export class TownDrive {
  /** lane each one is on, metres along it, metres beside its middle, the lane it takes next */
  readonly lane: Int32Array; readonly u: Float64Array; readonly off: Float64Array; private next: Int32Array; private then: Int32Array;
  private push: Float64Array; private stuck: Float64Array; private aim: Float64Array; private tempo: Float64Array; private sulk: Float64Array; private asleep: Float64Array;
  private t: Traffic; private many: number; private on: number[][] = []; private town: Town | null = null; /** clock of the traffic lights */ clock = 0; private tick = 0;
  /** the bay it stands in, engine off; -1: it is on its way */ readonly bay: Int32Array; private bays: number[][] = []; private taken = new Set<number>(); /** share of the bays with a car tonight */ private filled = 0.6;
  private spot: LaneSpot = { x: 0, y: 0, psi: 0 }; private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }; private pos: RoadPos = { s: 0, d: 0 };
  /** things in the way that do not follow lanes: you, and broken cars */
  private blocks: { x: number; y: number; r: number; v: number; h: number; who: number }[] = []; private me = { x: 0, y: 0 };
  private space = 0;
  /** metres of lane around you */
  room(): number { if (this.tick % 60 === 1 || !this.space) { this.space = 0; for (const l of this.lanes()) if (!l.turn) { const p = onLane(l, l.long / 2, this.spot); if (Math.hypot(p.x - this.me.x, p.y - this.me.y) < REACH) this.space += l.long; } } return this.space; }

  constructor(t: Traffic, many: number) {
    this.t = t; this.many = many; const f = (): Float64Array => new Float64Array(many);
    this.lane = new Int32Array(many); this.next = new Int32Array(many); this.then = new Int32Array(many); this.bay = new Int32Array(many).fill(-1);
    this.u = f(); this.off = f(); this.push = f(); this.stuck = f(); this.aim = f(); this.tempo = f(); this.sulk = f(); this.asleep = f();
  }

  /** Who is where, before anyone decides. */
  begin(road: Country, car: Car): void {
    this.clock += STEP; this.tick++;
    if (road.town !== this.town) { this.town = road.town; this.on = road.town ? road.town.net.lanes.map(() => []) : []; this.bays = road.town?.map.bays ?? []; this.bay.fill(-1); }
    if (!road.town) return;
    for (const l of this.on) l.length = 0; this.blocks.length = 0; this.taken.clear();
    const m = road.toTown(car.pose.x, car.pose.z); this.me.x = m.x; this.me.y = m.y; this.blocks.push({ x: m.x, y: m.y, r: HALF_LENGTH, v: car.speed, h: Math.atan2(car.vx, -car.vz) - road.town.psi, who: -1 });
    const t = this.t;
    for (let i = 0; i < this.many; i++) {
      if (!t.live[i]) { this.bay[i] = -1; continue; }
      if (this.bay[i] >= 0) { if (t.wreck[i] || t.crash.active[i + 1] || !t.town[i]) this.bay[i] = -1; else { this.taken.add(this.bay[i]); continue; } }
      if (t.town[i] && !t.wreck[i] && !t.crash.active[i + 1]) this.on[this.lane[i]].push(i);
      else { const p = road.at(t.s[i], this.pt), w = road.toTown(p.x + Math.cos(p.psi) * t.d[i], p.z + Math.sin(p.psi) * t.d[i]); if (Math.hypot(w.x - m.x, w.y - m.y) < 200) this.blocks.push({ x: w.x, y: w.y, r: t.halfLen[i], v: t.speed[i], h: p.psi + t.yaw[i] - road.town.psi, who: i }); }
    }
  }

  private lanes(): Lane[] { return this.town!.net.lanes; }
  private choose(id: number, rng: Rng): number {
    const l = this.lanes()[id]; if (!l.next.length) return -1; if (l.next.length === 1) return l.next[0];
    // straight on more often than not
    let sum = 0; const w = l.next.map((n) => { const q = this.lanes()[n], v = q.way ? 0.55 : 1.5; sum += v; return v; }); let r = rng.next() * sum; for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return l.next[i]; return l.next[0];
  }

  /** cars that belong in the bays around you */
  parked(): number { let n = 0; for (const b of this.bays) if (Math.hypot(b[0] - this.me.x, b[1] - this.me.y) < REACH) n++; return Math.min(78, Math.round(n * this.filled)); }
  /** Leave one in a free bay. They stand still, so all of them are there before you can see them. */
  private park(i: number, rng: Rng): boolean {
    for (let go = 0; go < 30; go++) {
      const k = Math.floor(rng.next() * this.bays.length), b = this.bays[k]; if (this.taken.has(k)) continue; const far = Math.hypot(b[0] - this.me.x, b[1] - this.me.y); if (far > REACH || far < 7) continue;
      this.t.left(i, !!b[3]); this.t.town[i] = 1; this.bay[i] = k; this.taken.add(k); this.t.speed[i] = 0; this.off[i] = 0; return true;
    }
    return false;
  }
  /** how many stand in bays now */
  get standing(): number { return this.taken.size; }

  /** Put a new one on a lane somewhere out of sight, or anywhere while `all`. */
  spawn(i: number, rng: Rng, all = false): boolean {
    const t = this.t, lanes = this.lanes(); if (!lanes.length) return false;
    if (this.bays.length && this.taken.size < this.parked() && this.park(i, rng)) return true;
    for (let go = 0; go < 14; go++) {
      const id = Math.floor(rng.next() * lanes.length), l = lanes[id]; if (l.turn || (!l.next.length && l.leaves < 0) || l.long < 14 || (!l.big && rng.next() < 0.35)) continue;
      const u = rng.range(5, l.long - 3), p = onLane(l, u, this.spot), far = Math.hypot(p.x - this.me.x, p.y - this.me.y);
      if (far > REACH || far < (all ? 16 : NEAREST)) continue;
      if (this.on[id].some((j) => Math.abs(this.u[j] - u) < 11)) continue;
      t.fresh(i, l.fast < 8); this.enter(i, id, u, rng); t.speed[i] = all ? l.fast * rng.range(0.3, 0.9) : l.fast * 0.7; return true;
    }
    return false;
  }
  private enter(i: number, id: number, u: number, rng: Rng): void {
    this.t.town[i] = 1; this.bay[i] = -1; this.lane[i] = id; this.u[i] = u; this.off[i] = 0; this.push[i] = 0; this.stuck[i] = 0; this.sulk[i] = 0; this.asleep[i] = 0; this.tempo[i] = rng.range(0.78, 1.22); this.next[i] = this.choose(id, rng); this.then[i] = this.next[i] >= 0 ? this.choose(this.next[i], rng) : -1; this.on[id].push(i);
  }
  /** A car that drives in from the highway, or gets going again after a knock, takes the lane it is closest to. */
  adopt(i: number, road: Country, rng: Rng): boolean {
    if (!this.town) return false;
    const t = this.t, p = road.at(t.s[i], this.pt), w = road.toTown(p.x + Math.cos(p.psi) * t.d[i], p.z + Math.sin(p.psi) * t.d[i]), h = p.psi + t.yaw[i] - this.town.psi; let best = -1, most = 7, at = 0, side = 0;
    for (const [id, l] of this.lanes().entries()) {
      if (l.turn || (!l.next.length && l.leaves < 0)) continue;
      for (let k = 1; k < l.x.length; k++) {
        const dx = l.x[k] - l.x[k - 1], dy = l.y[k] - l.y[k - 1], L = Math.hypot(dx, dy) || 1, q = ((w.x - l.x[k - 1]) * dx + (w.y - l.y[k - 1]) * dy) / L; if (q < -9 || q > L + 3) continue;
        const e = ((w.x - l.x[k - 1]) * dy - (w.y - l.y[k - 1]) * dx) / L, turn = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dy) - h), Math.cos(Math.atan2(dx, dy) - h))); if (turn > 0.8) continue;
        if (Math.abs(e) + turn * 2 < most) { most = Math.abs(e) + turn * 2; best = id; at = l.at[k - 1] + q; side = e; }
      }
    }
    if (best < 0) return false;
    this.enter(i, best, at, rng); this.off[i] = side; return true;
  }

  /** Free room ahead on the way it goes, and how fast what is there moves. */
  private look(i: number, l: Lane, v: number): [number, number] {
    const t = this.t, own = t.halfLen[i]; let room = 1e3, speed = 0;
    const seen = (gap: number, w: number): void => { if (gap < room) { room = gap; speed = w; } };
    for (const j of this.on[this.lane[i]]) if (j !== i && this.u[j] > this.u[i] && Math.abs(this.off[j] - this.off[i]) < 1.7) seen(this.u[j] - this.u[i] - own - t.halfLen[j], t.speed[j]);
    let left = l.long - this.u[i];
    if (left < 60) for (const id of [this.next[i], this.then[i]]) {
      if (id < 0) break; const q = this.lanes()[id];
      for (const j of this.on[id]) seen(left + this.u[j] - own - t.halfLen[j], t.speed[j]);
      left += q.long; if (left > 70) break;
    }
    // others who left the same lane for another corner are still beside it for a few metres
    if (l.turn && this.u[i] < 9) for (const a of this.lanes()[this.lane[i]].meets) void a;
    // you and the wrecks: whatever stands on the next metres of its own way
    const p = onLane(l, this.u[i], this.spot), x = p.x, y = p.y;
    for (const b of this.blocks) {
      const far = Math.hypot(b.x - x, b.y - y); if (far > 34 + v || b.who === i) continue;
      let id = this.lane[i], u = this.u[i], q = l;
      for (let ahead = own; ahead < Math.min(12 + v * 2.4, 42); ahead += 2) {
        u += ahead === own ? own : 2; while (u > q.long) { u -= q.long; id = id === this.lane[i] ? this.next[i] : id === this.next[i] ? this.then[i] : -1; if (id < 0) break; q = this.lanes()[id]; } if (id < 0) break;
        const e = onLane(q, u, this.spot), dx = b.x - e.x - Math.cos(e.psi) * this.off[i], dy = b.y - e.y + Math.sin(e.psi) * this.off[i], sn = Math.sin(b.h - e.psi), cs = Math.cos(b.h - e.psi), alongIt = Math.abs(dx * Math.sin(e.psi) + dy * Math.cos(e.psi)), beside = Math.abs(dx * Math.cos(e.psi) - dy * Math.sin(e.psi));
        if (alongIt < Math.abs(cs) * b.r + Math.abs(sn) * 0.95 + 0.3 && beside < Math.abs(sn) * b.r + Math.abs(cs) * 0.95 + t.halfWid[i] + 0.15) { seen(ahead - own - 0.4, Math.max(0, b.v * cs)); if (b.who < 0 && ahead - own < 7 && b.v < 2) this.sulk[i] += STEP * 4; break; }
      }
    }
    return [room, speed];
  }

  /** May it drive into the junction ahead? */
  private clear(i: number, l: Lane, left: number): boolean {
    const n = this.next[i]; if (n < 0) return true; const q = this.lanes()[n]; if (!q.turn) return true;
    if (l.light >= 0) { const c = lightAt(this.town!.net.lights[l.light], l.phase, this.clock); if (c === 0 || (c === 1 && left > this.t.speed[i] * this.t.speed[i] / 7)) return false; }
    if (this.stuck[i] > 12) return true; // somebody has to go first
    for (const m of q.meets) {
      if (this.on[m].length) return false;
      if (this.stuck[i] > 5) continue;
      // no lights: the bigger road goes first; with lights: turning right waits for who comes towards you
      if (l.light >= 0 ? q.way > 0 && this.lanes()[m].way <= 0 : !l.big || q.way) for (const [k, other] of this.lanes().entries()) if (!other.turn && other.node === q.node && other.next.includes(m) && k !== this.lane[i] && (l.light >= 0 ? other.phase === l.phase : other.big || other.fast > l.fast)) for (const j of this.on[k]) if (this.next[j] === m && other.long - this.u[j] < 6 + this.t.speed[j] * 2.2 && this.t.speed[j] > 1) return false;
    }
    // never stop in the middle of a junction
    const out = this.then[i]; if (out >= 0) for (const j of this.on[out]) if (this.u[j] < this.t.halfLen[j] + this.t.halfLen[i] * 2 + 2 && this.t.speed[j] < 2) return false;
    return true;
  }

  drive(i: number, dt: number, road: Country, car: Car, rng: Rng): void {
    if (this.bay[i] >= 0) { this.stand(i, road); return; }
    const t = this.t, lanes = this.lanes(); let l = lanes[this.lane[i]]; const v = t.speed[i];
    if ((this.tick + i) % 5 === 0) {
      const left = l.long - this.u[i], line = l.stop - this.u[i]; let [room, w] = this.look(i, l, v);
      if (!l.turn && l.leaves < 0 && left < 45 && line > t.halfLen[i] - 2.6 && !this.clear(i, l, line)) { const g = line - t.halfLen[i] - 0.3; if (g < room) { room = g; w = 0; } }
      let want = l.fast * this.tempo[i]; const n = this.next[i]; if (n >= 0 && lanes[n].way) want = Math.min(want, Math.sqrt(lanes[n].fast ** 2 + 2 * 1.8 * Math.max(0, left)));
      // sharp bends of the lane itself
      const a = onLane(l, this.u[i], this.spot).psi, b = onLane(l, Math.min(l.long, this.u[i] + 4 + v * 0.9), this.spot).psi, turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (turn > 0.12) want = Math.min(want, Math.max(3.2, Math.sqrt(3 * (4 + v * 0.9) / turn)));
      let shift = 0;
      if (t.siren) { const dx = this.me.x - this.spot.x, dy = this.me.y - this.spot.y; if (Math.hypot(dx, dy) < 75 && dx * Math.sin(a) + dy * Math.cos(a) < 6) { shift = -0.75; want = Math.min(want, 2.4); } }
      this.push[i] = shift;
      const gap = Math.max(0.3, room), near = 1.6 + Math.max(0, v * 1.05 + v * (v - w) / 6.3); this.aim[i] = clamp(1.9 * (1 - (v / Math.max(0.5, want)) ** 4 - (near / gap) ** 2), -8.5, 2.2);
      const held = v < 0.4 && room < 6; this.stuck[i] = held ? this.stuck[i] + dt * 5 : Math.max(0, this.stuck[i] - dt * 9);
      // something that does not move is in the way: around it, on the next lane
      if (this.stuck[i] > 3.5 && w < 0.3 && !l.turn && left > 16) for (const o of [l.right, l.left]) if (o >= 0 && lanes[o].next.length && !this.on[o].some((j) => Math.abs(this.u[j] - this.u[i]) < 10)) { const p = onLane(l, this.u[i], this.spot), x = p.x + Math.cos(p.psi) * this.off[i], y = p.y - Math.sin(p.psi) * this.off[i], h = p.psi, u = clamp(this.u[i], 0, lanes[o].long - 1), q = onLane(lanes[o], u, this.spot); this.lane[i] = o; this.u[i] = u; this.off[i] = (x - q.x) * Math.cos(h) - (y - q.y) * Math.sin(h); this.next[i] = this.choose(o, rng); this.then[i] = this.next[i] >= 0 ? this.choose(this.next[i], rng) : -1; this.stuck[i] = 0; l = lanes[o]; break; }
      if (this.sulk[i] > 2.6) { this.sulk[i] = -4; t.beep(i, car, 0.6); }
      t.braking[i] = this.aim[i] < -0.7 || (v < 0.5 && room < 9) ? 1 : 0;
      const nl = n >= 0 ? lanes[n] : null; t.signal[i] = (l.turn ? l.way : nl && left < 38 ? nl.way : shift) as number;
      if (l.leaves < 0 && this.stuck[i] > 45 && Math.hypot(this.spot.x - this.me.x, this.spot.y - this.me.y) > 70) { t.drop(i); return; }
    }
    t.speed[i] = Math.max(0, v + this.aim[i] * dt); if (t.speed[i] < 0.05 && this.aim[i] <= 0) t.speed[i] = 0;
    this.u[i] += t.speed[i] * dt;
    while (this.u[i] > l.long) {
      if (this.next[i] < 0) { if (this.u[i] > l.long + 62) { t.drop(i); return; } break; } // out through a gate, straight on until out of sight
      this.u[i] -= l.long; this.lane[i] = this.next[i]; this.next[i] = this.then[i] >= 0 ? this.then[i] : this.choose(this.lane[i], rng); this.then[i] = this.next[i] >= 0 ? this.choose(this.next[i], rng) : -1; l = lanes[this.lane[i]];
    }
    const to = this.push[i], slide = clamp(to - this.off[i], -1, 1) * Math.min(1, t.speed[i] * 0.25) * 1.5 * dt; this.off[i] += slide;
    this.place(i, l, road, slide / dt);
  }

  /** Hand its place on in the metres the road uses now. */
  private place(i: number, l: Lane, road: Country, across: number): void {
    const t = this.t, p = onLane(l, this.u[i], this.spot), x = p.x + Math.cos(p.psi) * this.off[i], y = p.y - Math.sin(p.psi) * this.off[i], v = Math.max(3, t.speed[i]), h = p.psi + Math.atan2(across, v);
    let yaw = h; if (road.inTown) { t.s[i] = TOWN + y; t.d[i] = x; } else { const w = road.toWorld(x, y); road.project(w.x, w.z, t.s[i], this.pos); t.s[i] = this.pos.s; t.d[i] = this.pos.d; yaw = h + road.town!.psi - road.at(this.pos.s, this.pt).psi; }
    const was = t.yaw[i], turn = Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)); t.yaw[i] = was + turn; // no jump from half a turn to minus half a turn
  }
  private stand(i: number, road: Country): void {
    const t = this.t, b = this.bays[this.bay[i]], h = b[2] * Math.PI / 180; t.speed[i] = 0; t.braking[i] = 0; t.signal[i] = 0;
    if (road.inTown) { t.s[i] = TOWN + b[1]; t.d[i] = b[0]; t.yaw[i] = h; } else { const w = road.toWorld(b[0], b[1]); road.project(w.x, w.z, t.s[i], this.pos); t.s[i] = this.pos.s; t.d[i] = this.pos.d; t.yaw[i] = h + road.town!.psi - road.at(this.pos.s, this.pt).psi; }
  }
  /** just set down: no way from before */
  land(i: number, road: Country): void { const t = this.t; if (this.bay[i] >= 0) this.stand(i, road); else this.place(i, this.lanes()[this.lane[i]], road, 0); t.yaw[i] = Math.atan2(Math.sin(t.yaw[i]), Math.cos(t.yaw[i])); t.ps[i] = t.s[i]; t.pd[i] = t.d[i]; t.pyaw[i] = t.yaw[i]; }
  /** metres to you */
  away(i: number, road: Country): number { const t = this.t, p = road.at(t.s[i], this.pt), w = road.toTown(p.x + Math.cos(p.psi) * t.d[i], p.z + Math.sin(p.psi) * t.d[i]); return Math.hypot(w.x - this.me.x, w.y - this.me.y); }
}

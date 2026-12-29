import { AREAS } from '../areas/index.ts';
import { BEYOND, depth, fieldOf, gatesOf, netOf, onLane, rimOf, type LaneSpot, type Spot, type AreaMap, type Field, type Gate, type Net } from './area.ts';
import { Endless, Part, type Placed } from './endless.ts';
import { GROUND, LINKS, PLACES, START, WILD, type Link } from './japan.ts';
import { COUNTRYSIDE, rampDown, moodBy, rampUp, themeOf, type PartPlan } from './places.ts';
import { Rng } from './rng.ts';
import type { RoadPoint, RoadPos } from './road.ts';

// The whole country as a network. Towns are places you can drive around in, on streets that go every way (area.ts); between
// them run highways made of parts, as before. Which way you leave a town decides which road comes, and where it leads.
//
// Driving is worked out in road metres: s along, d across. On a highway they follow the bends. In a town they are plain:
// s is metres north, d is metres east. Going through a gate changes from one to the other, for everything that drives.

/** a town's metres lie far below 0, so the light knows from the number alone which kind of place it is on */
export const TOWN = -6000;

export interface Town {
  name: string; map: AreaMap; field: Field; net: Net; gates: Gate[]; /** edge of the road */ rim: Spot[][];
  /** where its middle is in the world, and how it is turned */
  x: number; z: number; psi: number;
}
/** A way out of the town, ready to be driven: the ramp and, when you come near, the first part after it. */
export interface Exit { gate: number; chain: Placed[]; trip: Trip }
/** Where a road is going and what still comes before it gets there. */
export interface Trip { to: string; gate: number; /** the way it is driven */ link: Link; back: boolean; /** next stop on the way */ i: number; joiner: boolean }

/** metres that two roads need between their middles, with a row of houses along each */
const CLEAR = 96;
/** The least distance between the middles of two roads, both going out from a town. */
export function apart(a: Placed[], b: Placed[]): number {
  const spots = (l: Placed[]): [number, number][] => l.flatMap((p) => { const q: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }, c = Math.cos(p.psi), n = Math.sin(p.psi), out: [number, number][] = []; for (let s = 0; s <= p.part.length; s += 24) { p.part.at(s, q); out.push([p.x + q.x * c - q.z * n, p.z + q.x * n + q.z * c]); } return out; });
  let least = 1e9; const v = spots(b); for (const [x, z] of spots(a)) for (const [u, w] of v) least = Math.min(least, (x - u) ** 2 + (z - w) ** 2); return Math.sqrt(least);
}

/** worked out in the background, or here if nobody did */
const nets = new Map<string, Net>(), rims = new Map<string, Spot[][]>();
const fields = new Map<string, Field>();
export const giveField = (name: string, f: Field, net?: Net, rim?: Spot[][]): void => { fields.set(name, f); if (net) nets.set(name, net); if (rim) rims.set(name, rim); };
const fieldFor = (name: string): Field => { let f = fields.get(name); if (!f) fields.set(name, f = fieldOf(AREAS[name])); return f; };

export class Country extends Endless {
  town: Town | null = null;
  /** you are on the streets of the town, not on a highway */
  inTown = false;
  exits: Exit[] = [];
  /** the road you came on, until it is out of sight */
  arrival: Placed[] = [];
  trip: Trip | null = null;
  private luck: Rng;
  /** How full the streets or the road are tonight: by place, and by luck. Now and then a jam, now and then nobody. */
  full = 1;
  private fate(range: [number, number]): number { const r = this.luck.next(), v = range[0] + (range[1] - range[0]) * this.luck.next(); return r < 0.12 ? v * 0.45 : r > 0.88 ? v * 1.3 : v; }
  /** a town is needed soon: work out its meshes; and it is set down now */
  onSoon: (name: string) => void = () => {};
  onTown: (t: Town) => void = () => {};
  /** everything that knows its place in road metres has to learn new ones */
  onSwap: () => void = () => {};
  /** changes with every swap */
  frame = 0;

  constructor(seed = 3, first = START) {
    super(seed, undefined, false);
    this.luck = new Rng(seed + 31);
    this.settle(AREAS[first] ? first : START, 0, 0, 0); this.inTown = true; const at = PLACES[this.town!.name].spot; this.me.s = TOWN + at[1]; this.me.d = at[0]; this.showWays(); this.full = this.fate(PLACES[this.town!.name].busy);
  }

  /** Put a town into the world. */
  private settle(name: string, x: number, z: number, psi: number): Town {
    const map = AREAS[name], net = nets.get(name) ?? netOf(map); nets.set(name, net); const field = fieldFor(name), rim = rims.get(name) ?? rimOf(field); rims.set(name, rim);
    this.town = { name, map, field, net, rim, gates: gatesOf(map), x, z, psi };
    // ways out come when you are on the streets: before that they could stand across the road you arrive on
    this.exits = []; this.looked = { s: 1e9, d: 1e9 }; this.onTown(this.town);
    return this.town;
  }
  private wayOut(gate: number): Exit {
    const t = this.town!, g = t.gates[gate], trip = this.tripFrom(t.name, gate), w = this.toWorld(g.x, g.y); let best: Exit | null = null, room = -1e9;
    for (let k = 0; k < 6 && room < CLEAR; k++) { const e = { gate, trip, chain: [{ part: new Part({ ...rampUp(this.luck), ...moodBy(t.map.style), ...this.winter(trip, -1), town: { x: g.x, y: g.y, out: g.out, box: t.map.box, end: false } }), s0: 0, x: w.x, z: w.z, psi: t.psi + g.out }] }, r = Math.min(this.outside(e.chain[0]) * 2, ...this.others(gate).map((o) => apart(e.chain, o))); if (r > room) { room = r; best = e; } }
    return best!;
  }
  /** least metres between a ramp, after its first bend, and the edge of the town */
  private outside(p: Placed): number { const b = this.town!.map.box, q: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }, c = Math.cos(p.psi), n = Math.sin(p.psi); let least = 1e9; for (let s = 130; s <= p.part.length; s += 24) { p.part.at(s, q); const w = this.toTown(p.x + q.x * c - q.z * n, p.z + q.x * n + q.z * c); least = Math.min(least, Math.max(w.x - b[2], b[0] - w.x, w.y - b[3], b[1] - w.y)); } return least; }
  /** the other roads that stand at this town now */
  private others(gate: number): Placed[][] { return [...this.exits.filter((e) => e.gate !== gate).map((e) => e.chain), ...(this.arrival.length ? [this.arrival] : [])]; }
  /** Show the ways out that have room beside each other, the closest first. One that has none waits until you turn towards it. */
  private showWays(): void {
    const t = this.town!, x = this.me.d, y = this.me.s - TOWN, far = (g: number): number => Math.hypot(t.gates[g].x - x, t.gates[g].y - y);
    const order = t.gates.map((_, g) => g).filter((g) => !(this.arrival.length && g === this.cameBy)).sort((a, b) => far(a) - (this.exits.some((e) => e.gate === a) ? 40 : 0) - far(b) + (this.exits.some((e) => e.gate === b) ? 40 : 0)), kept: Placed[][] = this.arrival.length ? [this.arrival] : [], keep: Exit[] = [];
    for (const g of order) {
      let e = this.exits.find((q) => q.gate === g); if (e && kept.some((o) => apart(e!.chain, o) < CLEAR)) { this.exits = this.exits.filter((q) => q !== e); e = undefined; }
      if (!e) { const rest = this.exits; this.exits = keep; const n = this.wayOut(g); this.exits = rest; if (kept.some((o) => apart(n.chain, o) < CLEAR)) continue; this.exits.push(n); e = n; this.onPlan(n.chain[0].part); this.onPlace(n.chain[0]); }
      keep.push(e); kept.push(e.chain);
    }
    this.exits = keep;
  }
  /** Is it deep winter here? The weather changes in the middle of a tunnel. */
  snowAt(s: number): number { if (this.inTown) return this.town?.map.snow ? 1 : 0; const p = this.on(s), { snow, tunnel } = p.part.plan; return snow ? snow[tunnel && s - p.s0 > (tunnel[0] + tunnel[1]) / 2 ? 1 : 0] : 0; }
  /** The weather on the way: deep winter before the tunnel, behind it, or on both sides. at: number of the stop; between: on the road that leads to it */
  private winter(t: Trip, at: number, between = false): Partial<PartPlan> {
    const via = t.back ? [...t.link.via].reverse() : t.link.via, here = AREAS[t.back ? t.link.b : t.link.a].snow ? 1 : 0, there = AREAS[t.to].snow ? 1 : 0; if (!here && !there) return { to: t.to };
    const turn = via.findIndex((q) => q.theme.includes('tunnel')); return { to: t.to, snow: [at <= turn ? here : there, at < turn || (between && at === turn) ? here : there] };
  }
  /** Where the way out of a town leads. */
  private tripFrom(town: string, gate: number): Trip {
    const name = gatesOf(AREAS[town])[gate].name, own = LINKS.filter((l) => (l.a === town && l.ga === name) || (l.b === town && l.gb === name)), link = own[Math.floor(this.luck.next() * own.length)] ?? LINKS[0], back = !(link.a === town && link.ga === name);
    const to = back ? link.a : link.b, by = back ? link.ga : link.gb;
    return { to, gate: Math.max(0, AREAS[to].gates.findIndex((g) => g.name === by)), link, back, i: 0, joiner: false };
  }

  /** The next part of a trip, or null when only the town is left. */
  private onward(t: Trip): Part | null {
    const stops = t.back ? [...t.link.via].reverse() : t.link.via;
    if (t.joiner && t.i < stops.length) { t.joiner = false; const stop = stops[t.i++]; return this.fresh(themeOf(stop.theme), stop.name === 'Rainbow Bridge' ? undefined : { white: true, ...this.fujiFrom(t), ...this.winter(t, t.i - 1) }); }
    if (t.i < stops.length) { // between the mountains and on the lonely roads there are no towers
      t.joiner = true; const from = AREAS[t.back ? t.link.b : t.link.a], wild = t.link.busy[1] <= WILD[1], hills = stops[t.i].theme === 'pass' || stops[t.i - 1]?.theme === 'pass';
      return this.fresh(themeOf('highway'), { ...(t.i ? wild || hills ? COUNTRYSIDE : {} : moodBy(from.style)), ...(t.i ? this.fujiFrom(t) : {}), ...this.winter(t, t.i, true) }); }
    if (t.i === stops.length) { t.i++; const to = AREAS[t.to], g = gatesOf(to)[t.gate]; return new Part({ ...rampDown(this.luck), ...moodBy(to.style), ...this.winter(t, stops.length), town: { x: g.x, y: g.y, out: g.out, box: to.box, end: true } }); }
    return null;
  }
  /** on the roads around the mountain it is there to be seen */
  private fujiFrom(t: Trip): Partial<PartPlan> { const { a, b, via } = t.link; if (a !== 'fujiyoshida' && b !== 'fujiyoshida' && !via.some((v) => v.name === 'Hakone')) return {}; return { fuji: t.to === 'fujiyoshida' || t.to === 'minatomirai' || t.to === 'gion' ? 1 : -1 }; }
  private fresh(theme: { make(r: Rng, lean: number): PartPlan }, more?: Partial<PartPlan>): Part { return new Part({ ...theme.make(this.luck, 0), ...more }); }

  protected override next(): Part { return this.onward(this.trip!) as Part; }

  // ---- as you drive
  override ensure(s: number): void {
    if (!this.town && !this.trip) return; // the base class builds first
    if (this.inTown) { this.around(s - 2400); return; }
    this.focus = s - 2400;
    const { chain } = this;
    // the town you left goes when it is well behind
    if (this.town && !this.arriving && this.focus > 420) this.leave();
    while (chain.length > 2 && chain[1].s0 < this.focus - 260) chain.shift();
    for (;;) {
      const last = chain[chain.length - 1], to = last.s0 + last.part.length;
      if (to > this.focus + 800 || !this.coming) break;
      super.at(to, this.end); this.put(this.coming, to, this.end.x, this.end.z, this.end.psi);
      if (!this.coming) this.arrive();
    }
  }
  /** the town at the end of this road stands already */
  private arriving = false;
  private arrive(): void {
    if (this.town) this.leave();
    const t = this.trip!, g = gatesOf(AREAS[t.to])[t.gate], last = this.chain[this.chain.length - 1]; super.at(last.s0 + last.part.length, this.end);
    // its gate lies at the end of the road, facing it
    const psi = this.end.psi - (g.out + Math.PI), c = Math.cos(psi), n = Math.sin(psi);
    this.arriving = true; const x = this.end.x - (g.x * c + g.y * n), z = this.end.z - (g.x * n - g.y * c);
    const town = this.settle(t.to, x, z, psi); this.exits = this.exits.filter((e) => e.gate !== t.gate); void town;
  }
  private leave(): void { this.town = null; this.exits = []; this.onGone(); }
  /** the town and its ways out are gone */
  onGone: () => void = () => {};

  /** On the streets: the ways out near you get their next part, the way you came disappears behind you. */
  private around(s: number): void {
    const t = this.town!, y = s - TOWN, x = this.me.d;
    if (this.arrival.length) {
      const g = t.gates[this.cameBy]; if (Math.hypot(g.x - x, g.y - y) > 330) this.arrival = [];
    }
    if (Math.hypot(this.looked.d - x, this.looked.s - s) < 12) return; // now and then is enough
    this.looked = { s, d: x }; this.showWays();
    for (const e of this.exits) {
      const g = t.gates[e.gate]; if (e.chain.length > 1 || Math.hypot(g.x - x, g.y - y) > 300) continue;
      const first = e.chain[0], part = this.onward(e.trip)!; first.part.at(first.part.length, this.end);
      const c = Math.cos(first.psi), n = Math.sin(first.psi), p = { part, s0: first.part.length, x: first.x + this.end.x * c - this.end.z * n, z: first.z + this.end.x * n + this.end.z * c, psi: first.psi + this.end.psi }; if (this.others(e.gate).some((o) => apart([p], o) < CLEAR)) { e.trip.i = 0; e.trip.joiner = false; continue; } e.chain.push(p); this.onPlan(part); this.onPlace(p);
    }
  }
  private cameBy = 0;
  /** where you were when the ways out were chosen */
  private looked: RoadPos = { s: 1e9, d: 1e9 };
  /** where you are, kept for choosing the ways out */
  readonly me: RoadPos = { s: 0, d: 0 };

  /** The parts of the road that count now: the one you drive on, or in a town the closest way in or out. */
  near(): Placed[] {
    if (!this.inTown) return this.chain;
    const t = this.town!, y = this.me.s - TOWN, x = this.me.d; let best = this.arrival, far = this.arrival.length ? Math.hypot(t.gates[this.cameBy].x - x, t.gates[this.cameBy].y - y) : 1e9;
    for (const e of this.exits) { const g = t.gates[e.gate], q = Math.hypot(g.x - x, g.y - y); if (q < far) { far = q; best = e.chain; } }
    return best;
  }
  /** Is this part still part of the picture? */
  override holds(part: Part): boolean { return this.chain.some((p) => p.part === part) || this.arrival.some((p) => p.part === part) || this.exits.some((e) => e.chain.some((p) => p.part === part)); }

  /** Change from road to street or back if you have just gone through a gate. `each` hands over everything that drives, and takes it back with new numbers. */
  swap(me: RoadPos, each: (turn: (p: { s: number; d: number; yaw: number }) => void) => void): boolean {
    this.me.s = me.s; this.me.d = me.d;
    const t = this.town; if (!t) return false;
    if (!this.inTown) {
      if (!this.arriving) { if (me.s > 10 || this.leftBy < 0) return false; }
      else { const last = this.chain[this.chain.length - 1]; if (me.s < last.s0 + last.part.length - 14) return false; }
    } else if (!t.gates.some((g) => this.past(g, me.d, me.s - TOWN) > 26)) return false;
    const old: RoadPoint[] = [], spots: { s: number; d: number; yaw: number }[] = [], p: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
    each((q) => { this.at(q.s, p); old.push({ x: p.x + Math.cos(p.psi) * q.d, z: p.z + Math.sin(p.psi) * q.d, psi: p.psi + q.yaw, k: 0 }); spots.push(q); });
    if (!this.inTown) { // onto the streets
      if (this.arriving) { this.arrival = this.chain.splice(0); this.cameBy = this.trip!.gate; } else { const e = { gate: this.leftBy, chain: this.chain.splice(0), trip: this.trip! }; this.exits = [...this.exits.filter((q) => q.gate !== e.gate), e]; }
      this.inTown = true; this.arriving = false; this.trip = null; this.full = this.fate(PLACES[t.name].busy);
    } else {
      const gate = t.gates.findIndex((g) => this.past(g, me.d, me.s - TOWN) > 26);
      let e = this.exits.find((q) => q.gate === gate);
      if (!e) { this.arrival = []; e = this.wayOut(gate); this.onPlan(e.chain[0].part); this.onPlace(e.chain[0]); } // back the way you came
      this.exits = this.exits.filter((q) => q !== e && apart(q.chain, e!.chain) >= CLEAR); this.looked = { s: 1e9, d: 1e9 }; this.chain.splice(0, this.chain.length, ...e.chain); this.trip = e.trip; this.leftBy = gate; this.arrival = [];
      this.inTown = false; this.arriving = false; this.full = this.fate(e.trip.link.busy); this.coming = this.onward(this.trip) as Part; if (this.coming) this.onPlan(this.coming); this.onSoon(this.trip.to);
    }
    const o: RoadPos = { s: 0, d: 0 };
    old.forEach((w, i) => { this.project(w.x, w.z, this.inTown ? TOWN : 0, o); this.at(o.s, p); const q = spots[i]; q.s = o.s; q.d = o.d; q.yaw = Math.atan2(Math.sin(w.psi - p.psi), Math.cos(w.psi - p.psi)); });
    this.me.s = old.length ? spots[0].s : 0; this.me.d = spots[0]?.d ?? 0; this.frame++; this.onSwap(); return true;
  }
  private leftBy = -1;
  /** metres past a gate, if you are on its road */
  private past(g: Gate, x: number, y: number): number { const dx = x - g.x, dy = y - g.y, sn = Math.sin(g.out), cs = Math.cos(g.out); return Math.abs(dx * cs - dy * sn) < 14 ? dx * sn + dy * cs : -1e9; }

  // ---- the town's own metres
  toWorld(x: number, y: number): { x: number; z: number } { const t = this.town!, c = Math.cos(t.psi), n = Math.sin(t.psi); return { x: t.x + x * c + y * n, z: t.z + x * n - y * c }; }
  toTown(x: number, z: number): { x: number; y: number } { const t = this.town!, c = Math.cos(t.psi), n = Math.sin(t.psi), dx = x - t.x, dz = z - t.z; return { x: dx * c + dz * n, y: dx * n - dz * c }; }

  /** How far a spot of the street is from the nearest wall, and which way the wall lies. Only in a town. */
  wall(s: number, d: number, out: { nx: number; nz: number }): number {
    const t = this.town!, y = s - TOWN, v = depth(t.field, d, y), e = 0.6, gx = depth(t.field, d + e, y) - depth(t.field, d - e, y), gy = depth(t.field, d, y + e) - depth(t.field, d, y - e), l = Math.hypot(gx, gy) || 1, c = Math.cos(t.psi), n = Math.sin(t.psi), ux = -gx / l, uy = -gy / l;
    out.nx = ux * c + uy * n; out.nz = ux * n - uy * c; return v;
  }

  /** The lane closest to a place on the streets, preferring one that goes the same way. `yaw`: heading in the world; the answer's is against the town. */
  lane(s: number, d: number, yaw: number): { s: number; d: number; yaw: number } {
    const t = this.town!, y = s - TOWN, h = yaw - t.psi, p: LaneSpot = { x: 0, y: 0, psi: 0 }, best = { s, d, yaw: h }; let far = 1e9;
    for (const l of t.net.lanes) if (!l.turn && l.long > 8) for (let u = 4; u < l.long - 3; u += 4) { onLane(l, u, p); const q = Math.hypot(p.x - d, p.y - y) + 6 * (1 - Math.cos(p.psi - h)); if (q < far) { far = q; best.s = TOWN + p.y; best.d = p.x; best.yaw = p.psi; } }
    return best;
  }
  /** Metres left to the end of this road, where the town begins. Far away while no town stands there. */
  toEnd(s: number): number { if (this.inTown || !this.arriving) return 1e9; const l = this.chain[this.chain.length - 1]; return l.s0 + l.part.length - s; }
  /** Pieces of wall around a place in the world, as x0 z0 x1 z1, the road on their left. */
  walls(x: number, z: number, reach: number, most: number): number[][] {
    const m = this.toTown(x, z), out: { d: number; w: number[] }[] = [];
    for (const l of this.town!.rim) for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], [bx, by] = l[i], dx = bx - ax, dy = by - ay, q = Math.max(0, Math.min(1, ((m.x - ax) * dx + (m.y - ay) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(m.x - ax - dx * q, m.y - ay - dy * q); if (d > reach) continue;
      const a = this.toWorld(ax, ay), b = this.toWorld(bx, by); out.push({ d, w: [a.x, a.z, b.x, b.z] });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, most).map((o) => o.w);
  }

  /** A place in the world in the metres that do not count now: of the road while you are in town, of the town while you are on the road. x: along, z: across, psi: heading of the road there. */
  elsewhere(x: number, z: number, out: RoadPoint): void {
    if (!this.inTown) { const m = this.toTown(x, z); out.x = TOWN + m.y; out.z = m.x; out.psi = this.town!.psi; return; }
    const c = this.near(); if (!c.length) { out.x = -1e4; out.z = 0; out.psi = 0; return; }
    const o: RoadPos = { s: 0, d: 0 }, p: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }, start = c === this.arrival; let s = start ? c[c.length - 1].s0 + c[c.length - 1].part.length : c[0].s0;
    for (let n = 0; n < 3; n++) { this.on2(c, s, p); const dx = x - p.x, dz = z - p.z, sn = Math.sin(p.psi), cs = Math.cos(p.psi); o.d = dx * cs + dz * sn; s += (dx * sn - dz * cs) / Math.max(0.3, 1 - p.k * o.d); }
    out.x = s; out.z = o.d; out.psi = p.psi;
  }
  private on2(c: Placed[], s: number, out: RoadPoint): void { let i = c.length - 1; while (i > 0 && c[i].s0 > s) i--; const p = c[i]; p.part.at(s - p.s0, out); const k = Math.cos(p.psi), n = Math.sin(p.psi), x = out.x, z = out.z; out.x = p.x + x * k - z * n; out.z = p.z + x * n + z * k; out.psi += p.psi; }

  override get minS(): number { return -1e9; }
  override at(s: number, out: RoadPoint): RoadPoint {
    if (!this.inTown) return super.at(s, out);
    const t = this.town!, y = s - TOWN; out.x = t.x + y * Math.sin(t.psi); out.z = t.z - y * Math.cos(t.psi); out.psi = t.psi; out.k = 0; return out;
  }
  override on(s: number): Placed { const c = this.inTown ? this.near() : this.chain; let i = c.length - 1; while (i > 0 && c[i].s0 > s) i--; return c[i]; }
  override edge(s: number): number { return this.inTown ? 1e3 : super.edge(s); }
  override height(s: number): number { return this.inTown ? GROUND : super.height(s); }
  override slope(s: number): number { return this.inTown ? 0 : super.slope(s); }
  override bank(s: number): number { return this.inTown ? 0 : super.bank(s); }
  override brisk(s: number): number { return this.inTown ? 1 : super.brisk(s); }
  override pace(s: number): number { return this.inTown ? 1e9 : super.pace(s); }
  /** metres of straight level road every way out begins with */
  static readonly run = BEYOND;
}

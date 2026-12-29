import { Road, type RoadPoint } from './road.ts';
import { Rng } from './rng.ts';
import { Route, bend, piece, type Piece } from './route.ts';

// The endless Tokyo road: finished parts that snap together. Every part starts and ends the same way (straight,
// level, 12 m up, same width), so any part fits any other. A part is only moved, never rebuilt, while you drive.

export const DECK = 12;
/** part lengths are whole numbers of lamp gaps, so the row of lamps runs through every joint */
const GAP = 34, H = DECK;
export type Look = 'highway' | 'tunnel' | 'bridge' | 'street';
/** A street at ground level between two ramps. `at` counts from the start of the part; put crossings at whole lamp gaps (34 m), halfway between two lamps. */
export interface StreetPlan {
  /** light of the shop signs on road and walls: colour, already multiplied by its strength */
  glow: number[];
  /** width of the pavements, kerb to house fronts */
  walk: number;
  /** zebra: stripes across the road. scramble: a whole crossroads painted over, in all directions. side: half the width of the street that opens on both sides, 0 for none */
  crossings: { at: number; kind: 'zebra' | 'scramble'; side: number }[];
  /** height of the street above the ground, for water beside it (0) */
  level?: number;
  /** how far the paving runs on past the pavement (8 m) */
  under?: number;
  /** covered stretch: light, but no lamp posts */
  roof?: [number, number];
}
export interface PartPlan {
  name: string; look: Look; /** plain road that only leads from one place to the next */ joiner?: boolean; pieces: Piece[];
  /** colour of the street lamps */
  lamp: number[];
  /** metres with buildings beside them; inside a tunnel there are none */
  city?: [number, number][];
  /** where the tunnel mouth and its end are */
  tunnel?: [number, number];
  /** look 'street': which street it is, and how it is laid out */
  place?: string; street?: StreetPlan;
  /** road signs across the road, and the share of sound walls */
  signs?: number[]; screens?: number; seed: number;
}
const go = (len: number, to = H): Piece => piece('highway', len, 0, to, 6.2);
const turn = (radius: number, angle: number, to = H): Piece => piece('highway', bend(radius, angle), angle, to, 6.2);
/** pieces from the start of a part up to this metre: fills up with straight road, so crossings land where the plan says */
const upTo = (metre: number, pieces: Piece[]): Piece[] => { const left = metre - pieces.reduce((a, q) => a + q.len, 0); if (left < 0) throw new Error(`pieces too long for metre ${metre}`); return [...pieces, go(left, pieces[pieces.length - 1].to)]; };
/** a wide open crossroads, 48 m long, middle 24 m after its start */
const plaza = (half: number, to = 0): Piece => piece('highway', 48, 0, to, half);
const WARM = [1, 0.8, 0.58], SODIUM = [1, 0.53, 0.19], COOL = [0.84, 1, 0.94];

export const PLANS: PartPlan[] = [
  // the places worth driving through
  { name: 'yellow tunnel', look: 'tunnel', pieces: [go(60), go(130, 4), turn(300, -34, 3), go(90, 3), turn(260, 44, 3), go(120, 3), turn(380, -36, 3), turn(280, 30, 3), go(130, H), go(60)], lamp: SODIUM, tunnel: [118, 0], seed: 5 },
  { name: 'rainbow bridge', look: 'bridge', pieces: [go(60), go(260, 17), turn(1500, 9, 19), go(260, 19), turn(1700, -7, 17), go(260, H), go(60)], lamp: COOL, seed: 9 },
  // down a ramp, through the city at street level, and up again
  { name: 'shibuya', look: 'street', place: 'shibuya', lamp: [1, 0.9, 0.76], seed: 58,
    street: { glow: [0.3, 0.25, 0.36], walk: 4.2, crossings: [{ at: 272, kind: 'zebra', side: 5 }, { at: 510, kind: 'scramble', side: 11 }, { at: 646, kind: 'zebra', side: 0 }, { at: 782, kind: 'zebra', side: 6 }] },
    pieces: [...upTo(486, [go(60), go(150, 0), go(90, 0), turn(340, 18, 0)]), plaza(13), go(38, 0), turn(300, -26, 0), go(150, 0), turn(420, 10, 0), go(50, 0), go(150, H), go(60)] },
  { name: 'osaka canal', look: 'street', place: 'osaka', lamp: [1, 0.72, 0.46], seed: 61,
    street: { glow: [0.5, 0.22, 0.1], walk: 3, crossings: [{ at: 408, kind: 'zebra', side: 0 }, { at: 680, kind: 'zebra', side: 0 }], level: 1.5, under: 0, roof: [715, 845] },
    pieces: [go(60), go(170, 1.5), go(60, 1.5), turn(420, 14, 1.5), go(75, 1.5), turn(340, -26, 1.5), go(150, 1.5), go(170, H), go(60)] },
  // short pieces of city highway that lead from one to the next
  { name: 'long bends', joiner: true, look: 'highway', pieces: [go(34), turn(230, 24), turn(190, -32), go(34)], lamp: WARM, screens: 0.5, seed: 41 },
  { name: 'old town', joiner: true, look: 'highway', pieces: [go(34), turn(170, -40), turn(210, 26), go(40)], lamp: SODIUM, screens: 0.15, seed: 77 },
  { name: 'office canyon', joiner: true, look: 'highway', pieces: [go(60), turn(260, 34), turn(300, -22), go(34)], lamp: COOL, signs: [90], screens: 0.3, seed: 112 },
];

/** One part, laid out from its own start. */
export class Part extends Route {
  readonly plan: PartPlan;
  readonly mouth: [number, number] | null;
  /** first and last metre at street level */
  readonly street: [number, number] | null = null;
  constructor(plan: PartPlan) {
    const sum = plan.pieces.reduce((a, q) => a + q.len, 0), whole = Math.ceil(sum / GAP) * GAP;
    super([...plan.pieces, go(whole - sum)], true);
    this.plan = plan;
    this.mouth = plan.tunnel ? [plan.tunnel[0], this.length - 118] : null;
    if (plan.look === 'street') { let a = 0, b = this.length; const y = (plan.street?.level ?? 0) + 0.01; while (this.height(a) > y) a++; while (this.height(b) > y) b--; this.street = [a + 2, b - 2]; }
  }
}

export interface Placed { part: Part; s0: number; x: number; z: number; psi: number }

export class Endless extends Road {
  readonly lib: Part[];
  readonly chain: Placed[] = [];
  /** a part was set down here: move its meshes */
  onPlace: (p: Placed) => void = () => {};
  private rnd: Rng;
  private end: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };

  constructor(seed = 3, first?: string) {
    super(1, true);
    this.rnd = new Rng(seed);
    this.lib = PLANS.map((p) => new Part(p));
    this.put(this.lib.find((p) => p.plan.name === first) ?? this.lib[0], 0, 0, 0, 0);
    this.ensure(0);
  }

  private put(part: Part, s0: number, x: number, z: number, psi: number): void { const p = { part, s0, x, z, psi }; this.chain.push(p); this.onPlace(p); }

  /** Keep at least 800 m of road ahead, and what you can still see behind. */
  override ensure(s: number): void {
    if (!this.lib) return; // the base class builds first
    // the game asks for road up to 2400 m past the car: only the car's own place counts here
    this.focus = Math.max(this.focus, s - 2400);
    for (;;) {
      while (this.chain.length > 2 && this.chain[1].s0 < this.focus - 260) this.chain.shift();
      const last = this.chain[this.chain.length - 1], to = last.s0 + last.part.length;
      if (to > this.focus + 800) return;
      this.at(to, this.end);
      const used = this.chain.map((p) => p.part), open = this.lib.filter((p) => !used.includes(p)), other = open.filter((p) => !p.plan.joiner === !!last.part.plan.joiner), free = other.length ? other : open;
      // a place, a short joiner, the next place. And stay roughly on one course, so the road never comes back to where it has been
      const psi = (p: Part): number => Math.abs(this.end.psi + p.turned);
      const fits = free.filter((p) => psi(p) < 0.75), from = fits.length ? fits : [free.reduce((a, b) => (psi(a) < psi(b) ? a : b))];
      this.put(from[Math.floor(this.rnd.next() * from.length)], to, this.end.x, this.end.z, this.end.psi);
    }
  }
  private focus = 0;

  /** The part under a place. */
  on(s: number): Placed { const c = this.chain; let i = c.length - 1; while (i > 0 && c[i].s0 > s) i--; return c[i]; }
  override get minS(): number { return this.chain?.length ? this.chain[0].s0 : 0; }
  override edge(s: number): number { const p = this.on(s); return p.part.edge(s - p.s0); }
  override height(s: number): number { const p = this.on(s); return p.part.height(s - p.s0); }
  override slope(s: number): number { const p = this.on(s); return p.part.slope(s - p.s0); }
  override bank(s: number): number { const p = this.on(s); return p.part.bank(s - p.s0); }
  /** metres of the tunnel closest to a place, or nowhere */
  tunnel(s: number): [number, number] { return this.nearest(s, 'mouth'); }
  /** the same for streets at ground level */
  street(s: number): [number, number] { return this.nearest(s, 'street'); }
  private nearest(s: number, what: 'mouth' | 'street'): [number, number] {
    let best: [number, number] = [-1e6, -1e6], near = 1e9;
    for (const p of this.chain) { const m = p.part[what]; if (!m) continue; const a = p.s0 + m[0], b = p.s0 + m[1], far = Math.max(a - s, s - b, 0); if (far < near) { near = far; best = [a, b]; } }
    return best;
  }

  override at(s: number, out: RoadPoint): RoadPoint {
    if (!this.chain?.length) return super.at(s, out);
    const p = this.on(s); p.part.at(s - p.s0, out);
    const c = Math.cos(p.psi), n = Math.sin(p.psi), x = out.x, z = out.z;
    out.x = p.x + x * c - z * n; out.z = p.z + x * n + z * c; out.psi += p.psi;
    return out;
  }
}

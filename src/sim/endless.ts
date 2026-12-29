import { Road, type RoadPoint } from './road.ts';
import { Rng } from './rng.ts';
import { Route, piece } from './route.ts';
import { DECK, THEMES, type PartPlan, type Theme } from './places.ts';
export { DECK, THEMES, type Corner, type StreetPlan, type Look, type Mood, type PartPlan, type Theme } from './places.ts';

// The endless Tokyo road: parts that snap together, made new as you come to them (places.ts has the recipes).
// Every part starts and ends the same way (straight, level, 12 m up, same width), so any part fits any other.

/** part lengths are whole numbers of lamp gaps, so the row of lamps runs through every joint */
const GAP = 34;

/** One part, laid out from its own start. */
export class Part extends Route {
  readonly plan: PartPlan;
  readonly mouth: [number, number] | null;
  /** every stretch with a roof and its own lamps */
  readonly holes: [number, number][];
  /** the stretch at street level, if it has one */
  readonly street: [number, number] | null = null;
  constructor(plan: PartPlan) {
    const sum = plan.pieces.reduce((a, q) => a + q.len, 0), whole = Math.ceil(sum / GAP) * GAP;
    super([...plan.pieces, piece('highway', whole - sum, 0, DECK, 6.2)], true);
    this.plan = plan;
    this.mouth = plan.tunnel ?? null;
    this.holes = this.mouth ? [this.mouth] : plan.holes ?? [];
    this.brisk = () => plan.brisk ?? 1; this.pace = () => plan.pace ?? 1e9;
    if (plan.street) { let a = 0, b = this.length; const y = (plan.street.level ?? 0) + 0.01; while (this.height(a) > y) a++; while (this.height(b) > y) b--; this.street = [a + 2, b - 2]; }
  }
}

export interface Placed { part: Part; s0: number; x: number; z: number; psi: number }

export class Endless extends Road {
  readonly chain: Placed[] = [];
  /** the part that comes after the last one, chosen early so that it can be worked out in the background */
  coming!: Part;
  /** a part was set down here: put its meshes up */
  onPlace: (p: Placed) => void = () => {};
  /** the next part is known: work out its meshes */
  onPlan: (part: Part) => void = () => {};
  private rnd: Rng;
  private end: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  /** places in the order they came up */
  private been: string[] = [];

  /** `first`: name of the place to begin with */
  constructor(seed = 3, first?: string) {
    super(1, true);
    this.rnd = new Rng(seed);
    const places = THEMES.filter((t) => !t.joiner), start = THEMES.find((t) => t.name === first) ?? places[Math.floor(this.rnd.next() * places.length)];
    this.put(this.from(start, 0), 0, 0, 0, 0);
    this.ensure(0);
  }

  private put(part: Part, s0: number, x: number, z: number, psi: number): void {
    const p = { part, s0, x, z, psi }; this.chain.push(p); this.onPlace(p);
    const lean = psi + part.turned; // a spiral is a full circle more
    this.coming = this.next(Math.atan2(Math.sin(lean), Math.cos(lean)), !!part.plan.joiner); this.onPlan(this.coming);
  }
  private from(t: Theme, lean: number): Part { if (!t.joiner) this.been.push(t.name); return new Part(t.make(this.rnd, lean)); }

  /** A place, a short joiner, the next place. A kind of place only comes back when most others have been. */
  private next(lean: number, place: boolean): Part {
    const all = THEMES.filter((t) => !t.joiner === place), rest = place ? Math.max(1, Math.ceil(all.length * 0.6)) : 0, late = rest ? this.been.slice(-rest) : [];
    const open = all.filter((t) => !late.includes(t.name)), from = open.length ? open : all;
    const draw = (): Theme => from[Math.floor(this.rnd.next() * from.length)], a = draw(), b = draw(); // of two, the one not seen for longer
    return this.from(this.been.lastIndexOf(b.name) < this.been.lastIndexOf(a.name) ? b : a, lean);
  }

  /** Keep at least 800 m of road ahead, and what you can still see behind. */
  override ensure(s: number): void {
    if (!this.chain) return; // the base class builds first
    // the game asks for road up to 2400 m past the car: only the car's own place counts here
    this.focus = Math.max(this.focus, s - 2400);
    for (;;) {
      while (this.chain.length > 2 && this.chain[1].s0 < this.focus - 260) this.chain.shift();
      const last = this.chain[this.chain.length - 1], to = last.s0 + last.part.length;
      if (to > this.focus + 800) return;
      this.at(to, this.end); this.put(this.coming, to, this.end.x, this.end.z, this.end.psi);
    }
  }
  private focus = 0;

  /** The part under a place. */
  on(s: number): Placed { const c = this.chain; let i = c.length - 1; while (i > 0 && c[i].s0 > s) i--; return c[i]; }
  override get minS(): number { return this.chain?.length ? this.chain[0].s0 : 0; }
  override edge(s: number): number { const p = this.on(s); return p.part.edge(s - p.s0); }
  override height(s: number): number { const p = this.on(s); return p.part.height(s - p.s0); }
  override slope(s: number): number { const p = this.on(s); return p.part.slope(s - p.s0); }
  override brisk(s: number): number { return this.on(s).part.plan.brisk ?? 1; }
  override bank(s: number): number { const p = this.on(s); return p.part.bank(s - p.s0); }
  override pace(s: number): number { return this.on(s).part.plan.pace ?? 1e9; }
  /** metres of the street at ground level closest to a place, or nowhere */
  street(s: number): [number, number] {
    let best: [number, number] = [-1e6, -1e6], near = 1e9;
    for (const p of this.chain) if (p.part.street) { const a = p.s0 + p.part.street[0], b = p.s0 + p.part.street[1], far = Math.max(a - s, s - b, 0); if (far < near) { near = far; best = [a, b]; } }
    return best;
  }
  /** metres of the tunnel closest to a place, or nowhere */
  tunnel(s: number): [number, number] {
    let best: [number, number] = [-1e6, -1e6], near = 1e9;
    for (const p of this.chain) for (const h of p.part.holes) { const a = p.s0 + h[0], b = p.s0 + h[1], far = Math.max(a - s, s - b, 0); if (far < near) { near = far; best = [a, b]; } }
    return best;
  }

  /** colour of the lamps in the tunnel closest to a place */
  tubeNear(s: number): number[] | undefined {
    const [a] = this.tunnel(s); return this.chain.find((p) => p.part.holes.some((h) => p.s0 + h[0] === a))?.part.plan.tube;
  }

  override at(s: number, out: RoadPoint): RoadPoint {
    if (!this.chain?.length) return super.at(s, out);
    const p = this.on(s); p.part.at(s - p.s0, out);
    const c = Math.cos(p.psi), n = Math.sin(p.psi), x = out.x, z = out.z;
    out.x = p.x + x * c - z * n; out.z = p.z + x * n + z * c; out.psi += p.psi;
    return out;
  }
}

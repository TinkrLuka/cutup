/**
 * What crashes leave on the paint: scratches along the way things slid, a scuff in the other's colour, chips and dirt.
 * This file only decides where they go; src/render/rx7Marks.ts paints them into one picture that is wrapped around
 * the car from five sides. Car space: +x right, +y up, -z forward, metres, of the undamaged car.
 */
export const LEFT = 0, RIGHT = 1, TOP = 2, FRONT = 3, REAR = 4;
export const SCRATCH = 0, SCUFF = 1, CHIPS = 2, DIRT = 3;
/** The picture in metres, and the corner where each side starts: along the picture, up the picture. */
export const SHEET = { wide: 5, high: 6.302, side: [[2.5, 0, 0, 5, 0, 1.35], [2.5, 1.35, 0, 5, 1.35, 2.7], [2.5, 3.8, 0, 5, 2.7, 4.9], [1.1, 4.9, 0, 2.2, 4.9, 6.3], [3.4, 4.9, 2.3, 4.5, 4.9, 6.3]] };

export interface Stroke {
  /** middle of the stroke on its side: along (z, or x at the ends) and up (y, or x on top) */
  side: number; a: number; b: number;
  angle: number; long: number; wide: number;
  kind: number; alpha: number; seed: number; r: number; g: number; b2: number;
}
interface Touch { x: number; y: number; z: number; dx: number; dy: number; dz: number; sx: number; sy: number; sz: number }

export const CONCRETE: readonly number[] = [0.4, 0.39, 0.37];
const PRIMER = [0.36, 0.37, 0.38], METAL = [0.62, 0.62, 0.64], SOOT = [0.02, 0.018, 0.016];
const QUEUE = 160;

export class Marks {
  /** waiting to be painted */
  readonly strokes: Stroke[] = [];
  /** everything asked for since the last repair */
  total = 0;
  /** the painted picture must be emptied first */
  wipe = false;
  private wait = 0; private n = 0;
  readonly half: [number, number, number];
  constructor(halfWid = 0.98, high = 1.2, halfLen = 2.27) { this.half = [halfWid, high, halfLen]; }

  /** repeatable random number, 0..1 */
  private r(): number { const v = Math.sin(++this.n * 78.233) * 43758.5453; return v - Math.floor(v); }

  /** Which side of the car a push lands on. */
  static sideOf(dx: number, dy: number, dz: number): number {
    const x = Math.abs(dx), y = Math.abs(dy), z = Math.abs(dz);
    return y > x && y > z ? TOP : x > z ? (dx > 0 ? LEFT : RIGHT) : dz > 0 ? FRONT : REAR;
  }

  private add(side: number, a: number, b: number, angle: number, long: number, wide: number, kind: number, alpha: number, c: readonly number[]): void {
    if (this.strokes.length >= QUEUE) return;
    const [hx, hy, hz] = this.half, ma = side < 3 ? hz : hx, lo = side === TOP ? -hx : 0.1, hi = side === TOP ? hx : hy;
    this.strokes.push({ side, a: Math.max(-ma, Math.min(ma, a)), b: Math.max(lo, Math.min(hi, b)), angle, long, wide, kind, alpha: Math.min(1, alpha), seed: this.r() * 50, r: c[0], g: c[1], b2: c[2] });
    this.total++;
  }

  private spot(h: Touch): { side: number; a: number; b: number; sa: number; sb: number } {
    const side = Marks.sideOf(h.dx, h.dy, h.dz);
    // contacts are found at the corners of a box, but the real nose and tail are rounded: the paint touches further in
    const in1 = side < TOP ? this.half[2] - 0.6 : this.half[0] - 0.2, a = side < 3 ? h.z : h.x;
    return { side, a: Math.max(-in1, Math.min(in1, a)), b: side === TOP ? h.x : h.y, sa: side < 3 ? h.sz : h.sx, sb: side === TOP ? h.sx : h.sy };
  }

  /** A blow. `strength` in m/s, `colour` of whatever hit. */
  hit(h: Touch, strength: number, spread: number, colour: readonly number[]): void {
    if (strength < 0.5) return;
    const { side, a, b, sa, sb } = this.spot(h), power = Math.min(1, strength / 11), slide = Math.hypot(sa, sb), slides = slide > 1.5;
    const wide = 0.2 + Math.min(1.3, spread) * 0.5 + power * 0.25, end = side >= FRONT;
    const long = slides ? 0.3 + Math.min(1.1, slide * 0.05) : 0.14 + power * 0.22, lines = 4 + Math.round(power * 7);
    // a square blow drags the noses up and down over each other, a glancing one runs along
    const way = (): number => slides ? Math.atan2(sb, sa) + (this.r() - 0.5) * 0.16 : (end ? Math.PI / 2 : 0) + (this.r() - 0.5) * 1.1;
    this.add(side, a, b, 0, wide * 2, 0.5 + power * 0.4, DIRT, 0.25 + power * 0.5, SOOT);
    for (let k = 0; k < 1 + Math.round(power * 2); k++) this.add(side, a + (this.r() - 0.5) * wide, b + (this.r() - 0.5) * 0.26, slides ? way() : 0, slides ? long : wide * (0.5 + this.r() * 0.6), 0.09 + this.r() * 0.14, SCUFF, 0.45 + power * 0.4, colour);
    for (let k = 0; k < lines; k++) this.add(side, a + (this.r() - 0.5) * wide * 1.5, b + (this.r() - 0.5) * 0.42, this.r() < 0.35 && end ? (this.r() - 0.5) * 0.7 : way(), long * (0.6 + this.r() * 1.1), 0.05 + this.r() * 0.12, SCRATCH, 0.65 + power * 0.35, this.r() < 0.35 ? METAL : PRIMER);
    for (let k = 0; k < 2 + Math.round(power * 6); k++) { const s = 0.05 + this.r() ** 2 * 0.14; this.add(side, a + (this.r() - 0.5) * wide * 1.7, b + (this.r() - 0.5) * 0.5, this.r() * 6, s, s, CHIPS, 0.5 + power * 0.5, PRIMER); }
  }

  /** Something slides along the car; called for every step it does. */
  rub(h: Touch, dt: number, colour: readonly number[], tall = 0.5, reach = 0.25): void {
    const { sa, sb } = this.spot(h), slide = Math.hypot(sa, sb);
    this.wait -= dt;
    if (slide < 0.6 || this.wait > 0) return;
    const n = this.wait < -0.3 ? 5 : 2; // the first touch leaves the most
    this.wait = 0.045;
    for (let k = 0; k < n; k++) this.streak(h, reach, tall, colour);
  }
  private streak(h: Touch, reach: number, tall: number, colour: readonly number[]): void {
    const { side, a, b, sa, sb } = this.spot(h), slide = Math.hypot(sa, sb);
    const angle = Math.atan2(sb, sa) + (this.r() - 0.5) * 0.05, long = 0.22 + Math.min(1.4, slide * 0.055) * (0.4 + this.r() * 0.6), at = (reach > 1 ? a * 0.45 : a) + (this.r() - 0.5) * 2 * reach;
    const y = (): number => b + (this.r() - 0.5) * tall;
    this.add(side, at, y(), angle, long, 0.03 + this.r() * 0.07, SCRATCH, 0.6 + this.r() * 0.4, this.r() < 0.4 ? METAL : PRIMER);
    if (this.r() < 0.45) this.add(side, at, y(), angle, long * 1.2, 0.07 + this.r() * 0.12, SCUFF, 0.45, colour);
    // the corners of the bumpers stick out: they get it as well, and those are what you see from behind
    if (side < TOP && this.r() < 0.55 && Math.abs(at) > this.half[2] - 0.75) {
      const out = side === LEFT ? -1 : 1;
      this.add(at > 0 ? REAR : FRONT, out * (this.half[0] - this.r() * 0.16), y(), (this.r() - 0.5) * 0.5, 0.2 + this.r() * 0.25, 0.05 + this.r() * 0.1, this.r() < 0.5 ? SCRATCH : SCUFF, 0.75, this.r() < 0.5 ? PRIMER : colour);
    }
  }

  repair(): void { this.strokes.length = 0; this.wait = 0; if (this.total) this.wipe = true; this.total = 0; }
}

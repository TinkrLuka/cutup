import { Road, type RoadPoint } from './road.ts';

// A fixed map: about 2 km of a made-up Tokyo night drive. Back streets, toll gate and ramp, a spiral of two
// turns, a raised highway with long bends, a 180 degree turn down, and city streets.

/** A piece of road: length, how far it turns (degrees, right is positive), and the height at its end. */
export interface Piece { part: Part; len: number; turn: number; to: number; half: number }
export type Part = 'back' | 'gate' | 'spiral' | 'highway' | 'turn' | 'city';

export const bend = (radius: number, turn: number, ease = 0.24): number => (Math.abs(turn) * Math.PI / 180 * radius) / (1 - ease);
const EASE = 0.24;
const WIDE = 6.2, STREET = 3;
export const piece = (part: Part, len: number, turn: number, to: number, half: number): Piece => ({ part, len, turn, to, half });

const p = piece;
const PIECES: Piece[] = [
  p('back', 85, 0, 0, STREET), p('back', bend(10, 90), 90, 0, STREET), p('back', 48, 0, 0, STREET), p('back', bend(10, 90), 90, 0, STREET),
  p('back', 78, 0, 0, STREET), p('back', bend(11, 90), -90, 0, STREET), p('back', 40, 0, 0, STREET),
  p('gate', 60, 0, 0, WIDE), p('gate', bend(140, 28), -28, 4, WIDE), p('gate', 60, 0, 6.5, WIDE),
  p('spiral', bend(52, 720, 0.05), -720, 24, WIDE),
  p('highway', 50, 0, 24, WIDE), p('highway', bend(210, 62), 62, 23, WIDE), p('highway', 45, 0, 22.5, WIDE),
  p('highway', bend(170, 74), -74, 21, WIDE), p('highway', 80, 0, 20, WIDE),
  p('turn', bend(34, 180), 180, 14, WIDE), p('turn', 200, 0, 0, WIDE), p('turn', 20, 0, 0, WIDE),
  p('city', bend(13, 90), -90, 0, WIDE), p('city', 110, 0, 0, WIDE), p('city', bend(13, 90), -90, 0, WIDE), p('city', 120, 0, 0, WIDE),
  p('city', bend(13, 90), 90, 0, WIDE), p('city', 90, 0, 0, WIDE),
];

const DS = 0.5;

export class Route extends Road {
  readonly length: number;
  override readonly finish: number;
  override readonly busy: [number, number];
  /** where each part starts and ends */
  readonly parts = {} as Record<Part, [number, number]>;
  private n: number;
  private rx: Float64Array; private rz: Float64Array; private rp: Float64Array; private rk: Float64Array;
  private ry: Float64Array; private rs: Float64Array; private rb: Float64Array; private rw: Float64Array;

  /** heading at the end against the start */
  readonly turned: number;

  /** `raised`: the whole piece stands on legs, as the parts of the endless road do */
  constructor(pieces: Piece[] = PIECES, raised = false) {
    super(1, true);
    this.length = pieces.reduce((a, q) => a + q.len, 0);
    const n = (this.n = Math.floor(this.length / DS) + 1);
    const make = (): Float64Array => new Float64Array(n);
    this.rx = make(); this.rz = make(); this.rp = make(); this.rk = make(); this.ry = make(); this.rs = make(); this.rb = make(); this.rw = make();
    let at = 0, from = raised ? pieces[0].to : 0, i = 0;
    const raw = make();
    for (const q of pieces) {
      const e = q.part === 'spiral' ? 0.05 : EASE, k = (q.turn * Math.PI / 180) / (q.len * (1 - e));
      const span = this.parts[q.part] ?? (this.parts[q.part] = [at, at]);
      span[1] = at + q.len;
      for (; i < n && i * DS <= at + q.len + 1e-6; i++) {
        const t = (i * DS - at) / q.len;
        const w = Math.min(1, Math.max(0, t < e ? t / e : t > 1 - e ? (1 - t) / e : 1));
        this.rk[i] = q.turn ? k * w * w * (3 - 2 * w) : 0;
        raw[i] = from + (q.to - from) * t;
        this.rw[i] = q.half;
      }
      at += q.len; from = q.to;
    }
    for (i = 1; i < n; i++) {
      this.rp[i] = this.rp[i - 1] + 0.5 * (this.rk[i] + this.rk[i - 1]) * DS;
      const m = 0.5 * (this.rp[i] + this.rp[i - 1]);
      this.rx[i] = this.rx[i - 1] + Math.sin(m) * DS;
      this.rz[i] = this.rz[i - 1] - Math.cos(m) * DS;
    }
    const smooth = (a: Float64Array, r: number): Float64Array => {
      const sum = new Float64Array(n + 1), out = make();
      for (let j = 0; j < n; j++) sum[j + 1] = sum[j] + a[j];
      for (let j = 0; j < n; j++) { const h = Math.min(r, j, n - 1 - j); out[j] = (sum[j + h + 1] - sum[j - h]) / (2 * h + 1); }
      return out;
    };
    this.ry = smooth(smooth(raw, 24), 24);
    this.rw = smooth(this.rw, 24);
    for (i = 0; i < n; i++) {
      this.rs[i] = (this.ry[Math.min(n - 1, i + 1)] - this.ry[Math.max(0, i - 1)]) / (2 * DS);
      const s = i * DS, up = raised ? this.ry[i] > 0.5 : (s > this.parts.gate[0] + 60 && s < this.parts.city[0] - 30);
      this.rb[i] = up ? -Math.max(-0.055, Math.min(0.055, this.rk[i] * 7)) : 0;
    }
    this.rb = smooth(this.rb, 30);
    this.finish = this.length - 30;
    this.turned = this.rp[n - 1];
    this.busy = [raised ? 0 : this.parts.gate[0] + 90, this.length - 4];
  }

  /** Which part a place belongs to. */
  part(s: number): Part {
    for (const k in this.parts) if (s < this.parts[k as Part][1]) return k as Part;
    return 'city';
  }

  override get minS(): number { return 0; }
  override ensure(): void { /* all there from the start */ }

  private read(a: Float64Array, s: number): number {
    const f = Math.max(0, Math.min(this.n - 1.001, s / DS)), i = Math.floor(f);
    return a[i] + (a[i + 1] - a[i]) * (f - i);
  }
  override edge(s: number): number { return this.read(this.rw, s); }
  override height(s: number): number { return this.read(this.ry, s); }
  override slope(s: number): number { return this.read(this.rs, s); }
  override bank(s: number): number { return this.read(this.rb, s); }

  override at(s: number, out: RoadPoint): RoadPoint {
    if (!this.rx) return super.at(s, out); // the base class builds first
    const top = (this.n - 1.001) * DS;
    const over = s < 0 ? s : s > top ? s - top : 0; // past either end: straight on
    out.psi = this.read(this.rp, s); out.k = over ? 0 : this.read(this.rk, s);
    out.x = this.read(this.rx, s) + Math.sin(out.psi) * over;
    out.z = this.read(this.rz, s) - Math.cos(out.psi) * over;
    return out;
  }
}

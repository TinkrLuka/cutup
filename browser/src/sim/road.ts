import { K } from './knobs.ts';
import { Rng } from './rng.ts';

// Live values: the map chosen at the start sets them once, before anything is built.
export let LANES = 5;
export let LANE_WIDTH = 4.4;
export let SHOULDER = 2.6;
/** centreline to barrier face */
export let HALF_WIDTH = (LANES * LANE_WIDTH) / 2 + SHOULDER;
export function useLanes(lanes: number, width: number, shoulder: number): void {
  LANES = lanes; LANE_WIDTH = width; SHOULDER = shoulder;
  HALF_WIDTH = (LANES * LANE_WIDTH) / 2 + SHOULDER;
}
export const laneCentre = (lane: number): number => (lane - (LANES - 1) / 2) * LANE_WIDTH;

const DS = 2;
const N = 4096; // ring of samples: 8 km
const MASK = N - 1;

export interface RoadPoint { x: number; z: number; psi: number; k: number }
export interface RoadPos { s: number; d: number }

/**
 * Endless one-way road stored as a ring of centreline samples, in 64-bit numbers.
 * Heading stays within about 65 degrees of straight ahead, so it can never cross itself.
 */
export class Road {
  private x = new Float64Array(N);
  private z = new Float64Array(N);
  private psi = new Float64Array(N);
  private k = new Float64Array(N);
  private head = 0; // index of newest sample
  private rng: Rng;
  private segStart = 0;
  private segLen = 700;
  private segK = 0;
  private ease = 0.3;
  private sinceTight = 0;
  private lastCurve = false;
  private pt: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 };
  readonly straightOnly: boolean;
  /** where a fixed map ends */
  readonly finish: number = Infinity;
  /** first and last metre with traffic on it */
  readonly busy: [number, number] = [-Infinity, Infinity];

  /** Centreline to the wall. side: -1 left, 1 right. */
  edge(_s: number, _side: number): number { return HALF_WIDTH; }
  /** Road surface height, slope along the road and tilt across it. Driving is worked out flat, drawing adds these. */
  height(_s: number): number { return 0; }
  slope(_s: number): number { return 0; }
  bank(_s: number): number { return 0; }
  /** how much harder than usual the others corner here */
  brisk(_s: number): number { return 1; }
  /** nobody else goes faster than this here, in m/s */
  pace(_s: number): number { return 1e9; }

  constructor(seed = 7, straightOnly = false) {
    this.rng = new Rng(seed);
    this.straightOnly = straightOnly;
    this.ensure(3000);
  }

  get minS(): number { return Math.max(0, (this.head - N + 2) * DS); }

  /** Generate samples until the road reaches at least s. */
  ensure(s: number): void {
    while (this.head * DS < s + DS) this.push();
  }

  private nextSegment(s: number): void {
    this.segStart = s;
    if (this.straightOnly) { this.segLen = 1e9; this.segK = 0; return; }
    const r = this.rng;
    const psi = this.psi[this.head & MASK];
    // after a curve: often a straight, sometimes straight into the next bend
    if (this.lastCurve && r.next() < 0.62) {
      this.lastCurve = false;
      this.segLen = r.range(250, 950);
      this.segK = 0;
      return;
    }
    this.lastCurve = true;
    this.sinceTight++;
    const tight = this.sinceTight >= 3 && r.next() < 0.5;
    if (tight) this.sinceTight = 0;
    const radius = tight ? r.range(190, 300) : r.range(520, 1500);
    let angle = tight ? r.range(0.5, 0.95) : r.range(0.22, 0.6);
    let side = r.next() < 0.5 ? -1 : 1;
    if (Math.abs(psi + side * angle) > 1.1) side = -side;
    if (Math.abs(psi + side * angle) > 1.1) angle = 0.3;
    this.ease = tight ? 0.32 : 0.28;
    this.segK = (side / radius) * K.curves;
    this.segLen = (angle * radius) / Math.max(1, K.curves) / (1 - this.ease);
  }

  private curvatureAt(s: number): number {
    if (this.segK === 0) return 0;
    const t = (s - this.segStart) / this.segLen;
    const e = this.ease;
    let w = t < e ? t / e : t > 1 - e ? (1 - t) / e : 1;
    w = w < 0 ? 0 : w > 1 ? 1 : w;
    return this.segK * w * w * (3 - 2 * w);
  }

  private push(): void {
    const i = this.head & MASK;
    const s = this.head * DS;
    if (s >= this.segStart + this.segLen) this.nextSegment(s);
    const k1 = this.curvatureAt(s + DS);
    const p0 = this.psi[i];
    const p1 = p0 + 0.5 * (this.k[i] + k1) * DS;
    const pm = 0.5 * (p0 + p1);
    this.head++;
    const j = this.head & MASK;
    this.k[j] = k1;
    this.psi[j] = p1;
    this.x[j] = this.x[i] + Math.sin(pm) * DS;
    this.z[j] = this.z[i] - Math.cos(pm) * DS;
  }

  at(s: number, out: RoadPoint): RoadPoint {
    const lo = this.minS;
    const back = s < lo ? s - lo : 0; // behind the stored road: extend straight back
    const f = (s < lo ? lo : s) / DS;
    let i = Math.floor(f);
    if (i > this.head - 1) i = this.head - 1;
    const t = f - i;
    const a = i & MASK;
    const b = (i + 1) & MASK;
    out.psi = this.psi[a] + (this.psi[b] - this.psi[a]) * t;
    out.k = this.k[a] + (this.k[b] - this.k[a]) * t;
    out.x = this.x[a] + (this.x[b] - this.x[a]) * t + Math.sin(out.psi) * back;
    out.z = this.z[a] + (this.z[b] - this.z[a]) * t - Math.cos(out.psi) * back;
    return out;
  }

  /** Nearest road coordinate to a world point, starting from a close guess. */
  project(x: number, z: number, guess: number, out: RoadPos): RoadPos {
    const p = this.pt;
    let s = guess;
    let d = 0;
    for (let n = 0; n < 3; n++) {
      this.at(s, p);
      const dx = x - p.x;
      const dz = z - p.z;
      const sn = Math.sin(p.psi);
      const cs = Math.cos(p.psi);
      const along = dx * sn - dz * cs;
      d = dx * cs + dz * sn;
      const scale = 1 - p.k * d;
      s += along / (scale > 0.3 ? scale : 0.3);
    }
    out.s = s;
    out.d = d;
    return out;
  }
}

import type { PartPlan, StreetPlan } from './endless.ts';
import type { Rng } from './rng.ts';
import { bend, piece, type Piece } from './route.ts';

// Lays out one visit to Shibuya: another order of corners, crossings, railway and shopping street every time. Numbers only.

export interface ShibuyaPlan {
  /** middle of the great scramble crossing, or of the railway over a side street */
  scrambles: number[]; rails: number[];
  /** shopping streets under strings of lamps, from gate to gate */
  lanes: [number, number][];
}

const HIGH = 12, HALF = 6.2, GAP = 34, PLAZA = 13;
/** R railway, X scramble, L shopping street, T corner of 90 degrees (always two, one to each side), B gentle bend, Z zebra with a side street */
const ORDERS = ['RTXTL', 'TXTBL', 'LTXTR', 'TZTXL', 'RXTLT', 'XTRTL', 'TLTX', 'BXTZT', 'LTZTX', 'TRTXB'];
const LAMPS = [[1, 0.9, 0.76], [1, 0.84, 0.64], [0.88, 0.97, 1], [1, 0.94, 0.86]], GLOWS = [[0.3, 0.25, 0.36], [0.24, 0.29, 0.4], [0.38, 0.24, 0.32], [0.28, 0.3, 0.34]];

export const SHIBUYA = {
  name: 'shibuya', look: 'street' as const,
  /** lean: heading at the start against the course of the whole road, in radians */
  make(rng: Rng, lean: number): PartPlan {
    const pick = <T>(l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(rng.next() * l.length))], pieces: Piece[] = [];
    let at = 0, course = lean, side = rng.next() < 0.5 ? -1 : 1; const go = (len: number, to = 0, half = HALF): void => { pieces.push(piece('highway', len, 0, to, half)); at += len; };
    const turn = (radius: number, degrees: number): void => { const len = bend(radius, degrees); pieces.push(piece('highway', len, degrees, 0, HALF)); at += len; };
    /** gentle bends lead back to the course */
    const drift = (radius: number, degrees: number): void => { const a = degrees * (Math.abs(course) > 0.25 ? -Math.sign(course) : rng.next() < 0.5 ? -1 : 1); course += a * Math.PI / 180; turn(radius, a); };
    /** straight on until a crossing `ahead` metres from here lies halfway between two lamps */
    const line = (ahead: number): void => { const over = (at + ahead) % GAP; if (over > 0.001) go(GAP - over); };
    const plan: ShibuyaPlan = { scrambles: [], rails: [], lanes: [] }, crossings: StreetPlan['crossings'] = [], corners: NonNullable<StreetPlan['corners']> = [];
    const cross = (half: number): number => { line(30); go(30); const c = at; crossings.push({ at: c, kind: 'zebra', side: half }); go(32); return c; };

    go(60, HIGH); go(150); go(26);
    for (const kind of pick(ORDERS)) {
      if (kind === 'R') plan.rails.push(cross(5));
      else if (kind === 'Z') cross(rng.range(5, 6.5));
      else if (kind === 'B') { drift(rng.range(300, 420), rng.range(12, 22)); go(rng.range(8, 30)); }
      else if (kind === 'X') { line(50); go(26); plan.scrambles.push(at + 24); crossings.push({ at: at + 24, kind: 'scramble', side: rng.range(9.5, 11) }); go(48, 0, PLAZA); go(28); }
      else if (kind === 'T') {
        line(20); go(20); crossings.push({ at, kind: 'zebra', side: 0 }); go(10); const from = at; turn(rng.range(67, 79), 90 * side); corners.push({ from, to: at, side }); side = -side; go(rng.range(14, 30));
      } else { const from = at + 4; go(rng.range(20, 50)); if (rng.next() < 0.7) drift(rng.range(420, 520), rng.range(7, 13)); cross(rng.range(5, 6.5)); go(rng.range(30, 80)); plan.lanes.push([from, at - 4]); }
    }
    go(24); go(150, HIGH); go(60, HIGH);
    return {
      name: SHIBUYA.name, look: 'street', place: 'shibuya', lamp: pick(LAMPS), seed: 1 + Math.floor(rng.next() * 1e6), pieces, shibuya: plan, brisk: 1.8, pace: 22,
      street: { glow: pick(GLOWS), walk: 4.2, crossings, corners },
    };
  },
};

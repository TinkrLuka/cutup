import type { PartPlan } from './endless.ts';
import type { Rng } from './rng.ts';
import { bend, piece, type Piece } from './route.ts';

// Lays out one visit to the Osaka canal street: other bends, another order of things, other figures every time. Numbers only.

export type FigureKind = 'octopus' | 'prawn' | 'hand' | 'puffer' | 'koi' | 'daruma' | 'bowl' | 'wheel';
export interface Figure { kind: FigureKind; /** metre of the part */ s: number; /** -1 left, 1 right, 0 hung over the road */ side: number; /** which of its colourings */ ink: number }
export interface OsakaPlan {
  /** first and last metre with houses of this place */
  from: number; to: number;
  /** stretches of water: first metre, last metre, side it starts on, and where the road crosses over to the other bank */
  canals: { from: number; to: number; side: number; cross: [number, number][] }[];
  arcades: [number, number][];
  /** footbridges over road and water */
  bridges: number[];
  figures: Figure[];
  /** one dragon for every crossing: the arch it is wound around, and its colouring */
  dragons: { side: number; ink: number }[];
  /** share of red among the lanterns */
  red: number;
}

const LEVEL = 1.5, HIGH = 12, LAMP_GAP = 34, HALF = 6.2;
const ORDERS = ['CXCA', 'ACXC', 'CAC', 'CXCXC', 'CXCAC', 'CACXC'];
const LAMPS = [[1, 0.72, 0.46], [1, 0.8, 0.6], [1, 0.62, 0.32], [0.95, 0.9, 0.78]], GLOWS = [[0.5, 0.22, 0.1], [0.46, 0.17, 0.13], [0.48, 0.28, 0.1]];

export const OSAKA = {
  name: 'osaka canal', look: 'street' as const,
  /** lean: heading at the start against the course of the whole road, in radians */
  make(rng: Rng, lean: number): PartPlan {
    const pick = <T>(l: readonly T[]): T => l[Math.min(l.length - 1, Math.floor(rng.next() * l.length))], pieces: Piece[] = [];
    let at = 0, course = lean; const go = (len: number, to = LEVEL): void => { pieces.push(piece('highway', len, 0, to, HALF)); at += len; };
    const turn = (radius: number, degrees: number): void => {
      let a = degrees * (rng.next() < 0.5 ? -1 : 1); if (Math.abs(course + a * Math.PI / 180) > 0.6) a = -Math.sign(course) * degrees;
      course += a * Math.PI / 180; const len = bend(radius, a); pieces.push(piece('highway', len, a, LEVEL, HALF)); at += len;
    };
    go(60, HIGH); go(150); go(28);
    const plan: OsakaPlan = { from: 230, to: 0, canals: [], arcades: [], bridges: [], figures: [], dragons: [], red: rng.range(0.55, 0.95) }, open: [number, number][] = [];
    let run: OsakaPlan['canals'][number] | null = null;
    for (const kind of pick(ORDERS)) {
      if (kind === 'C') {
        run ??= { from: at, to: 0, side: rng.next() < 0.5 ? -1 : 1, cross: [] }; const start = at;
        if (rng.next() < 0.6) go(rng.range(20, 55)); turn(rng.range(310, 450), rng.range(10, 24)); if (rng.next() < 0.5) go(rng.range(20, 60)); if (at - start < 120) go(120 - (at - start));
        open.push([start, at]);
      } else if (kind === 'X') { run!.cross.push([at + 5, at + 70]); plan.dragons.push({ side: rng.next() < 0.5 ? -1 : 1, ink: Math.floor(rng.next() * 3) }); go(75); }
      else { if (run) { run.to = at; plan.canals.push(run); run = null; } go(15); const long = 6.5 * Math.round(rng.range(13, 21)); plan.arcades.push([at, at + long]); go(long); go(16); }
    }
    if (run) { run.to = at; plan.canals.push(run); }
    plan.to = at + 9; go(33); go(150, HIGH); go(60, HIGH);

    // footbridges and crossings for people sit between two lamp posts
    const slots = (a: number, b: number): number[] => { const l: number[] = []; for (let k = Math.ceil(a / LAMP_GAP); k * LAMP_GAP <= b; k++) l.push(k * LAMP_GAP); return l; }, zebras: number[] = [];
    for (const [a, b] of open) {
      const free = slots(a + 16, b - 16), n = free.length > 2 && rng.next() < 0.6 ? 2 : 1; for (let i = 0; i < n && free.length; i++) plan.bridges.push(free.splice(Math.floor(rng.next() * free.length), 1)[0] + rng.range(-7, 7));
      if (free.length && zebras.length < 2 && rng.next() < 0.6) zebras.push(pick(free));
    }
    // figures: everything comes up once before anything comes up again
    const kinds: FigureKind[] = ['octopus', 'prawn', 'hand', 'puffer', 'koi', 'daruma', 'bowl', 'wheel']; let bag: FigureKind[] = [], wheels = 0, last = rng.next() < 0.5 ? -1 : 1;
    const near = (s: number, l: number[], room: number): boolean => l.some((x) => Math.abs(x - s) < room);
    for (const [a, b] of open) for (let s = a + rng.range(16, 24); s < b - 14; s += rng.range(24, 33)) {
      if (!bag.length) { bag = kinds.filter((k) => k !== 'wheel' || !wheels); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      const c = plan.canals.find((q) => s > q.from && s < q.to)!, water = c.side * (c.cross.filter((x) => x[1] <= s).length % 2 ? -1 : 1), fits = (k: FigureKind): boolean => {
        const hung = k === 'puffer' || k === 'koi'; if (near(s, plan.bridges, hung ? 10 : 9) || (hung && near(s, zebras, 14))) return false;
        return k !== 'wheel' || (s > a + 24 && s < b - 24 && !near(s, plan.bridges, 15));
      };
      const i = bag.findIndex(fits); if (i < 0) continue; const kind = bag.splice(i, 1)[0]; if (kind === 'wheel') wheels++;
      last = -last; const side = kind === 'puffer' || kind === 'koi' ? 0 : kind === 'wheel' ? water : kind === 'hand' ? -water : last; // the wheel needs the far bank, the hand reaches out right beside the road
      plan.figures.push({ kind, s, side, ink: Math.floor(rng.next() * 3) });
    }
    return {
      name: OSAKA.name, look: 'street', place: 'osaka', lamp: pick(LAMPS), seed: 1 + Math.floor(rng.next() * 1e6), pieces, osaka: plan,
      street: { glow: pick(GLOWS), walk: 3, crossings: zebras.sort((p, q) => p - q).map((z) => ({ at: z, kind: 'zebra' as const, side: 0 })), level: LEVEL, under: 0, roof: plan.arcades },
    };
  },
};

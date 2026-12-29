import { Rng } from './rng.ts';
import { bend, piece, type Piece } from './route.ts';
import { LOOP, PASS } from './winding.ts';
import { SHIBUYA, type ShibuyaPlan } from './shibuyaPlan.ts';
import { OSAKA, type OsakaPlan } from './osakaPlan.ts';

// Every kind of place the endless road can lead through. Each is a recipe, not a finished road: asked twice it
// gives two different ones, with other bends, other lengths, other buildings and other lamps.

export const DECK = 12;
export type Look = 'highway' | 'tunnel' | 'bridge' | 'loop' | 'pass' | 'street';
/** first and last metre of a bend of about 90 degrees, and the way it turns: 1 right */
export interface Corner { from: number; to: number; side: number }
/** how a street at ground level is laid out */
export interface StreetPlan {
  /** light of the shop signs, on the road and the houses */
  glow: number[];
  /** width of the pavement */
  walk: number;
  /** zebra: stripes across the road. scramble: a whole crossroads painted over, in all directions. side: half the width of the street that opens on both sides, 0 for none */
  crossings: { at: number; kind: 'zebra' | 'scramble'; side: number }[];
  /** the street straight ahead of a corner is closed off */
  corners?: Corner[];
  /** height of the street above the ground, for water beside it (0) */
  level?: number;
  /** how far the paving runs on past the pavement (8 m) */
  under?: number;
  /** covered stretches: light, but no lamp posts and no rain */
  roof?: [number, number][];
}
/** what kind of houses stand along the road */
export interface Mood { /** share of houses that stay below the road, share that end just above it; the rest are high */ low: number; mid: number; /** how high the high ones go */ top: number; /** share of blocks of flats */ flats: number; /** share of towers in the rows behind */ towers: number }
export interface PartPlan {
  name: string; look: Look; /** plain road that only leads from one place to the next */ joiner?: boolean; pieces: Piece[];
  /** colour of the street lamps */
  lamp: number[];
  /** bridges: where it leaves the land and where it is back */
  deck?: [number, number];
  /** where the tunnel mouth and its end are, and the colour of the lamps inside */
  tunnel?: [number, number]; tube?: number[];
  /** short underpasses instead, first to last metre */
  holes?: [number, number][];
  /** how much harder than usual the others take the bends */
  brisk?: number;
  /** the others go no faster than this, in m/s */
  pace?: number;
  /** look 'street': how it is laid out, and what makes it Shibuya or Osaka */
  street?: StreetPlan; shibuya?: ShibuyaPlan; osaka?: OsakaPlan;
  /** a bridge whose towers stand in white light instead of the colours of a feast night */
  white?: boolean;
  /** open water along one side: -1 left, 1 right */
  shore?: number;
  /** road signs across the road, and the share of sound walls */
  signs?: number[]; screens?: number; mood?: Mood; seed: number;
  /** deep winter before and after its middle, 1 or 0. It changes only inside a tunnel, where nobody sees the sky */
  snow?: [number, number];
  /** the town this road leads to, for its signs */
  to?: string;
  /** Mount Fuji stands on the horizon: 1 ahead, -1 behind */
  fuji?: number;
  /** metres without houses at its beginning and at its end */
  bare?: [number, number];
  /** the town at its beginning, or at its end: the gate, which way it looks out, and how far the town reaches. No house of the road stands in there */
  town?: { x: number; y: number; out: number; box: [number, number, number, number]; end: boolean };
}
export interface Theme { name: string; joiner?: boolean; /** lean: heading so far, right is positive (radians) */ make(rng: Rng, lean: number): PartPlan }

/** as far as the road may turn away from its course, so that it never meets itself */
const FAR = 36;
const go = (len: number, to = DECK): Piece => piece('highway', len, 0, to, 6.2);
const turn = (radius: number, angle: number, to = DECK): Piece => piece('highway', bend(radius, angle), angle, to, 6.2);
const metres = (l: Piece[]): number => l.reduce((a, q) => a + q.len, 0);
const WARM = [1, 0.8, 0.58], SODIUM = [1, 0.53, 0.19], COOL = [0.84, 1, 0.94], WHITE = [1, 0.92, 0.8];
const one = <T>(rng: Rng, l: T[]): T => l[Math.min(l.length - 1, Math.floor(rng.next() * l.length))];

interface Swing { radius: [number, number]; angle: [number, number]; straight: [number, number]; high: [number, number] }
/** A road that swings left and right for about so many metres, climbs and falls, and keeps to its course. */
export function wind(rng: Rng, lean: number, long: number, o: Swing, from = DECK, end = DECK): Piece[] {
  const out: Piece[] = []; let at = lean * 180 / Math.PI, way = rng.next() < 0.5 ? -1 : 1, high = from;
  const climb = (len: number): number => { const most = len * 0.028; high = Math.max(high - most, Math.min(high + most, rng.range(o.high[0], o.high[1]))); return high; };
  while (metres(out) < long) {
    let a = way * rng.range(o.angle[0], o.angle[1]);
    if (Math.abs(at + a) > FAR) a = -Math.sign(at) * Math.min(o.angle[1], Math.max(o.angle[0], Math.abs(at)));
    const radius = rng.range(o.radius[0], o.radius[1]);
    out.push(turn(radius, a, climb(bend(radius, a)))); at += a; way = rng.next() < 0.8 ? -Math.sign(a) : Math.sign(a);
    if (rng.next() < 0.7) { const l = rng.range(o.straight[0], o.straight[1]); out.push(go(l, climb(l))); }
  }
  if (Math.abs(high - end) > 0.1) out.push(go(Math.max(40, Math.abs(high - end) / 0.03), end));
  return out;
}
const seed = (rng: Rng): number => 1 + Math.floor(rng.next() * 4e9);
const signsAlong = (rng: Rng, long: number, gap: number): number[] => { const l: number[] = []; for (let s = rng.range(60, gap); s < long - 60; s += rng.range(gap * 0.7, gap * 1.4)) l.push(s); return l; };

const tunnel = (name: string, tubes: number[][], lamps: number[][]): Theme => ({ name, make(rng, lean) {
  const inside = wind(rng, lean, rng.range(650, 1250), { radius: [250, 420], angle: [18, 46], straight: [60, 170], high: [2, 5] }, 4, 3);
  const pieces = [go(60), go(130, 4), ...inside, go(130), go(60)];
  return { name, look: 'tunnel', pieces, lamp: one(rng, lamps), tunnel: [118, metres(pieces) - 118], tube: one(rng, tubes), seed: seed(rng) };
} });

export const THEMES: Theme[] = [
  tunnel('yellow tunnel', [[1, 0.5, 0.12]], [SODIUM, WARM]),
  { name: 'rainbow bridge', make(rng, lean) {
    // down to the bay in a curve, so the bridge shows itself from the side before you are on it, and away from it the same way
    const side = Math.abs(lean) > 0.3 ? -Math.sign(lean) : rng.next() < 0.5 ? -1 : 1, first = rng.range(18, 32), back = rng.range(12, 24), r = (): number => rng.range(240, 330);
    const top = rng.range(17, 20), slow = rng.range(5, 10) * (rng.next() < 0.5 ? -1 : 1), extra = rng.next() < 0.35 ? [turn(rng.range(1500, 1900), slow * 0.8, top), go(rng.range(120, 220), top)] : [];
    const down = [go(60), turn(r(), side * first, 14), turn(r(), -side * back, 15.5), go(rng.range(70, 130), 17)];
    const over = [go(rng.range(180, 270), 18), turn(rng.range(1500, 1900), slow, top), go(rng.range(160, 280), top), ...extra, turn(rng.range(1500, 1900), -slow, 18), go(rng.range(180, 260), 17)];
    const away = [go(rng.range(70, 120), 15.5), turn(r(), side * back * 0.7, 14), turn(r(), -side * first * 0.7), go(60)];
    return { name: 'rainbow bridge', look: 'bridge', pieces: [...down, ...over, ...away], deck: [metres(down), metres(down) + metres(over)], lamp: COOL, signs: [70], seed: seed(rng) };
  } },
  { name: 'office canyon', make(rng, lean) {
    const pieces = [go(50), ...wind(rng, lean, rng.range(900, 1500), { radius: [220, 380], angle: [16, 44], straight: [40, 160], high: [11, 19] }), go(50)];
    return { name: 'office canyon', look: 'highway', pieces, lamp: one(rng, [COOL, WHITE]), signs: signsAlong(rng, metres(pieces), 330), screens: 0.12, mood: { low: 0.04, mid: 0.26, top: 86, flats: 0.1, towers: 0.62 }, seed: seed(rng) };
  } },
  tunnel('white tunnel', [[0.56, 0.65, 0.585], [0.45, 0.57, 0.65], [0.62, 0.6, 0.5]], [COOL, WHITE]),
  { name: 'bay road', make(rng, lean) {
    const pieces = [go(70), ...wind(rng, lean, rng.range(1100, 1700), { radius: [560, 900], angle: [12, 30], straight: [60, 200], high: [10, 15] }), go(70)];
    return { name: 'bay road', look: 'highway', pieces, lamp: one(rng, [SODIUM, WARM, COOL]), signs: signsAlong(rng, metres(pieces), 520), screens: 0, shore: rng.next() < 0.5 ? -1 : 1, mood: { low: 0.7, mid: 0.25, top: 30, flats: 0.15, towers: 0.1 }, seed: seed(rng) };
  } },
  { name: 'old town', make(rng, lean) {
    const pieces = [go(40), ...wind(rng, lean, rng.range(700, 1200), { radius: [165, 260], angle: [24, 58], straight: [30, 90], high: [10, 14] }), go(40)];
    return { name: 'old town', look: 'highway', pieces, lamp: SODIUM, screens: 0.1, mood: { low: 0.66, mid: 0.3, top: 24, flats: 0.75, towers: 0.05 }, seed: seed(rng) };
  } },
  LOOP, PASS, SHIBUYA, OSAKA,
  // short pieces of city highway that lead from one to the next
  { name: 'highway', joiner: true, make(rng, lean) {
    const pieces = [go(rng.range(30, 60)), ...wind(rng, lean, rng.range(170, 300), { radius: [180, 340], angle: [16, 38], straight: [30, 70], high: [11, 14] }), go(rng.range(30, 60))];
    const low = rng.range(0.15, 0.5);
    return { name: 'highway', joiner: true, look: 'highway', pieces, lamp: one(rng, [WARM, SODIUM, COOL, WHITE]), signs: rng.next() < 0.4 ? [90] : [], screens: rng.range(0.1, 0.6), mood: { low, mid: rng.range(0.3, 0.5), top: rng.range(28, 60), flats: rng.range(0.2, 0.6), towers: rng.range(0.1, 0.4) }, seed: seed(rng) };
  } },
];

export const themeOf = (name: string): Theme => THEMES.find((t) => t.name === name) ?? THEMES[THEMES.length - 1];
const RAMP: Mood = { low: 0.5, mid: 0.4, top: 30, flats: 0.5, towers: 0.15 }, VILLAGE: Mood = { low: 1, mid: 0, top: 9, flats: 0.1, towers: 0 };
/** the open country: family houses, gardens, trees */
export const COUNTRYSIDE: Partial<PartPlan> = { mood: VILLAGE, signs: [], screens: 0 };
/** what stands beside the way out of a town of this kind: no towers around a village */
export const moodBy = (style?: string): Partial<PartPlan> => ['post', 'suburb', 'wood', 'castle', 'retro'].includes(style ?? '') ? COUNTRYSIDE : {};
/** From the street of a town up to the highway. The first 70 m run straight and level. */
export function rampUp(rng: Rng): PartPlan {
  const side = rng.next() < 0.5 ? -1 : 1, pieces = [go(74, 0), turn(150, side * 34, 0.5), go(20, 1.2), turn(210, -side * 20, 5), go(120, 9), turn(260, side * 14, DECK), go(50)];
  return { name: 'ramp up', joiner: true, look: 'highway', pieces, lamp: one(rng, [WARM, COOL, WHITE]), signs: [metres(pieces) - 60], screens: 0.3, mood: RAMP, bare: [26, 0], seed: seed(rng) };
}
/** And down again: the last 90 m run straight and level into the town. */
export function rampDown(rng: Rng): PartPlan {
  const side = rng.next() < 0.5 ? -1 : 1, pieces = [go(50), turn(260, side * 14, 9.5), go(120, 5.5), turn(210, -side * 20, 1.4), go(20, 0.5), turn(150, side * 34, 0), go(92, 0)];
  return { name: 'ramp down', joiner: true, look: 'highway', pieces, lamp: one(rng, [WARM, COOL, WHITE]), signs: [40], screens: 0.3, mood: RAMP, bare: [0, 26], seed: seed(rng) };
}

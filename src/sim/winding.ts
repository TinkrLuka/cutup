import { Rng } from './rng.ts';
import { Route, bend, piece, type Piece } from './route.ts';
import type { PartPlan } from './endless.ts';

// Places full of bends, worked out from a seed: the same seed always gives the same road, another seed another one.
// Only numbers in here, so it can run anywhere.

const DECK = 12, HALF = 6.2;
type Span = [number, number];

export interface LoopPlan extends PartPlan {
  look: 'loop';
  /** metres of the spiral ramp, and of the stretch with another road right on top of yours */
  spiral: Span; cover: Span;
  /** underpass with an open side: -1 left, 1 right, 0 closed */
  open: number;
  /** colours of the light lines */
  line: number;
}

/** lowest free height a road needs above another one: beams, cars and lamps */
const CLEAR = 12;

/** Does the road keep between its own start line and end line, and well above or below itself? */
export function sound(road: Route, clear = CLEAR, apart = 19): boolean {
  const p = { x: 0, z: 0, psi: 0, k: 0 }, end = road.at(road.length, { ...p }), sn = Math.sin(end.psi), cs = Math.cos(end.psi), at: number[][] = [];
  for (let s = 0; s <= road.length; s += 4) {
    road.at(s, p); at.push([p.x, p.z, road.height(s)]);
    if (s > 30 && -p.z < 24) return false;
    if (s < road.length - 30 && (p.x - end.x) * sn - (p.z - end.z) * cs > -24) return false;
  }
  for (let i = 0; i < at.length; i++) for (let j = i + 15; j < at.length; j++) {
    const a = at[i], b = at[j], dx = a[0] - b[0], dz = a[1] - b[1];
    if (dx * dx + dz * dz < apart * apart && Math.abs(a[2] - b[2]) < clear) return false;
  }
  return true;
}

/** heading at the end, in degrees: about the way it came in, back toward the main course if the road has strayed (`lean`, radians) */
const away = (r: Rng, lean: number): number => Math.max(-34, Math.min(34, r.range(-16, 16) - lean * 32));

/** A night expressway through the middle of the city: S-bends, a spiral, a dip under the houses, a second deck on top. */
export function loopPlan(seed: number, lean = 0, most = 400): LoopPlan {
  for (let go = 0; ; go++) {
    const plan = tryLoop(new Rng(seed * 7919 + go * 104729 + 17), lean);
    const long = plan.pieces.reduce((a, q) => a + q.len, 0);
    if (go >= most || (long < 2750 && sound(new Route(plan.pieces, true)))) return plan;
  }
}

function tryLoop(r: Rng, lean: number): LoopPlan {
  const pieces: Piece[] = []; let at = 0, h = DECK, psi = 0, side = r.next() < 0.5 ? -1 : 1;
  const add = (q: Piece): Span => { pieces.push(q); at += q.len; h = q.to; psi += q.turn % 360; return [at - q.len, at]; };
  const go = (len: number, to = h): Span => add(piece('highway', len, 0, to, HALF));
  /** toward a height, never steeper than a real ramp */
  const near = (to: number, len: number, steep = 0.068): number => h + Math.max(-len * steep, Math.min(len * steep, to - h));
  /** the next bend of an S: swings over to the other side of the way we are going */
  const swing = (radius: number, most: number, to: number): Span => {
    side = -side; const turn = side * r.range(most * 0.62, most) - psi, len = bend(radius, turn);
    return add(piece('highway', len, turn, near(Math.max(3.4, to), len), HALF));
  };
  const snake = (n: number, to: number): void => { for (let i = 0; i < n; i++) { swing(r.range(90, 124), 50, i === n - 1 ? to : to + r.range(-4, 4)); if (r.next() < 0.3) go(r.range(12, 30)); } };
  /** bends until the height is reached */
  const reach = (to: number): void => { for (let i = 0; i < 4 && Math.abs(h - to) > 0.3; i++) swing(r.range(92, 130), 48, to); };

  let spiral: Span = [0, 0], cover: Span = [0, 0], hole: Span = [0, 0];
  const up = r.next() < 0.6, turnUp = up ? r.range(11.5, 13) : r.range(27.5, 29);
  const parts: Record<string, () => void> = {
    spiral: () => {
      reach(turnUp); go(14);
      const way = psi > 0 ? -1 : 1, radius = r.range(60, 70), len = bend(radius, 360, 0.05);
      spiral = add(piece('spiral', len, way * 360, h + (up ? 1 : -1) * r.range(15.6, 16.6), HALF)); go(14); side = -way;
    },
    under: () => {
      reach(3.4); go(26);
      const long = r.range(84, 128), [a, b] = swing(r.range(120, 160), 36, 3.4), spare = Math.max(0, (b - a - long) / 2);
      hole = [a + spare, Math.max(b - spare, a + long)]; go(Math.max(26, hole[1] - b + 20));
    },
    cover: () => {
      if (h > 22 || h < 9) reach(r.range(12, 18)); go(10);
      const long = r.range(130, 190), [a, b] = swing(r.range(130, 170), 40, h), spare = Math.max(0, (b - a - long) / 2); cover = [a + spare, b - spare];
    },
  };
  go(40);
  const order = Object.keys(parts); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  snake(1, DECK + r.range(-2, 5));
  order.forEach((k, i) => { parts[k](); if (i < 2 && r.next() < 0.5) snake(1, h + r.range(-3, 3)); });
  reach(DECK);
  // the last bend brings it back to about the way it came in
  const turn = away(r, lean) - psi, len = Math.max(bend(r.range(100, 130), turn), 40); add(piece('highway', len, turn, DECK, HALF)); go(40);
  // tunnels stand on whole steps of their lamps
  const step = 3.4, on = (v: number): number => Math.round(v / step) * step;
  return {
    name: 'loop', look: 'loop', brisk: 1.6, pieces, seed: Math.floor(r.next() * 1e6) + 1, lamp: [[1, 0.8, 0.58], [1, 0.53, 0.19], [0.84, 1, 0.94]][Math.floor(r.next() * 3)],
    holes: [[on(hole[0]), on(hole[1])]], tube: [[0.8, 1, 0.92], [1, 0.62, 0.26], [1, 0.86, 0.66]][Math.floor(r.next() * 3)],
    spiral, cover, open: [-1, 0, 1][Math.floor(r.next() * 3)], line: Math.floor(r.next() * 3),
  };
}

export interface PassPlan extends PartPlan {
  look: 'pass';
  /** which side the mountain rises on: -1 left, 1 right */
  hill: number;
  /** metres of the open stretch over the city, of the cherry trees, of the bridge over the gorge */
  lookout: Span; cherry: Span; gorge: Span; shrine: number;
}

/** A mountain road: up from the highway through the forest, hairpins, an old tunnel, a view of the city, and down again. */
export function passPlan(seed: number, lean = 0, most = 600): PassPlan {
  for (let go = 0; ; go++) {
    const plan = tryPass(new Rng(seed * 6007 + go * 91283 + 5), lean), long = plan.pieces.reduce((a, q) => a + q.len, 0);
    if (go >= most || (long < 3150 && sound(new Route(plan.pieces, true), 99, 44) && roomy(plan.pieces, long))) return plan;
  }
}
/** the mountain needs room to come down to the city before the next part begins */
function roomy(pieces: Piece[], long: number): boolean {
  const road = new Route(pieces, true), p = { x: 0, z: 0, psi: 0, k: 0 }, end = { ...road.at(long, p) }, sn = Math.sin(end.psi), cs = Math.cos(end.psi);
  if (Math.abs(road.height(long) - DECK) > 0.05) return false;
  for (let s = 150; s < long - 150; s += 10) { road.at(s, p); if (-p.z < 95 || (p.x - end.x) * sn - (p.z - end.z) * cs > -95) return false; }
  return true;
}

function tryPass(r: Rng, lean: number): PassPlan {
  const pieces: Piece[] = [], STEEP = 0.078; let at = 0, h = DECK, psi = 0, side = r.next() < 0.5 ? -1 : 1;
  const add = (len: number, turn: number, to: number): Span => { const now = h + Math.max(-len * STEEP, Math.min(len * STEEP, to - h)); pieces.push(piece('highway', len, turn, now, HALF)); at += len; h = now; psi += turn; return [at - len, at]; };
  const go = (len: number, to = h): Span => add(len, 0, to);
  const aim = (radius: number, way: number, to: number): Span => add(Math.max(40, bend(radius, way - psi)), way - psi, to); // a small turn on a short piece would be a jerk
  const swing = (radius: number, angle: number, to: number): Span => { side = -side; return aim(radius, side * r.range(angle * 0.6, angle), to); };
  const top = r.range(58, 72), hill = r.next() < 0.5 ? -1 : 1, first = r.next() < 0.5;
  let lookout: Span = [0, 0], cherry: Span = [0, 0], gorge: Span = [0, 0], hole: Span = [0, 0], shrine = 0;
  const hairpins = (to: number): void => {
    side = -side; aim(r.range(48, 60), side * r.range(80, 88), to);
    const n = 3 + Math.floor(r.next() * 1.5);
    for (let i = 0; i < n; i++) { go(r.range(26, 64), to); side = -side; aim(r.range(29, 34), side * r.range(82, 89), to); }
    go(r.range(20, 40), to); aim(r.range(46, 58), side * -r.range(4, 24), to);
  };
  const sweeps = (n: number, to: number, some: string[]): void => {
    for (let i = 0; i < n; i++) {
      const [a, b] = swing(r.range(74, 125), 50, to), what = some[i];
      if (what === 'gorge') { const m = go(r.range(56, 74), to); gorge = [m[0] - 12, m[1] + 12]; }
      if (what === 'cherry') { const m = go(r.range(20, 50), to); cherry = [Math.max(a + 10, m[1] - 210), m[1]]; }
      if (what === 'shrine') shrine = (a + b) / 2;
    }
  };
  const mix = (a: string[]): string[] => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const crest = (): void => {
    const tunnel = (): void => { go(24, top); const m = aim(r.range(150, 220), side * r.range(8, 26) * -1, h), more = go(Math.max(20, 96 - (m[1] - m[0])), h); side = -side; hole = [m[0] + 4, Math.min(more[1] - 4, m[0] + 132)]; go(24, h); };
    const view = (): void => { const m = aim(r.range(200, 300), psi * 0.3 + hill * r.range(4, 12), h), more = go(r.range(30, 60), h); lookout = [m[0], Math.max(more[1], m[0] + 110)]; if (lookout[1] > at) go(lookout[1] - at, h); };
    if (r.next() < 0.5) { tunnel(); view(); } else { view(); tunnel(); }
  };
  go(44);
  if (first) { sweeps(2, top, mix(['shrine', ''])); hairpins(top); crest(); sweeps(3, DECK, mix(['gorge', 'cherry', ''])); }
  else { sweeps(3, top, mix(['shrine', 'cherry', ''])); for (let i = 0; i < 4 && h < top - 14; i++) swing(r.range(80, 120), 46, top); crest(); sweeps(1, h - 6, ['gorge']); hairpins(DECK); }
  for (let i = 0; i < 6 && Math.abs(h - DECK) > 0.2; i++) swing(r.range(80, 120), 46, DECK);
  aim(r.range(100, 140), away(r, lean), DECK); go(50);
  shrine = Math.max(shrine, 176); cherry[0] = Math.max(cherry[0], 158, gorge[1] < cherry[1] ? gorge[1] + 6 : 0); cherry[1] = Math.max(cherry[1], cherry[0] + 96);
  const on = (v: number): number => Math.round(v / 3.4) * 3.4;
  return { name: 'pass', look: 'pass', brisk: 1.45, pieces, seed: Math.floor(r.next() * 1e6) + 1, lamp: [[0.62, 0.36, 0.15], [0.6, 0.45, 0.28], [0.42, 0.5, 0.52]][Math.floor(r.next() * 3)], holes: [[on(hole[0]), on(hole[1])]], tube: [1, 0.55, 0.18], hill, lookout, cherry, gorge, shrine };
}

/** Both places as the endless road asks for them: a new layout from every throw of the dice. */
export const LOOP = { name: 'loop', look: 'loop' as const, make: (r: Rng, lean: number): PartPlan => loopPlan(Math.floor(r.next() * 1e9) + 1, lean) };
export const PASS = { name: 'pass', look: 'pass' as const, make: (r: Rng, lean: number): PartPlan => passPlan(Math.floor(r.next() * 1e9) + 1, lean) };

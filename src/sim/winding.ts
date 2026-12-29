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

/** A night expressway through the middle of the city: S-bends, a spiral, a dip under the houses, a second deck on top. */
export function loopPlan(seed: number, most = 400): LoopPlan {
  for (let go = 0; ; go++) {
    const plan = tryLoop(new Rng(seed * 7919 + go * 104729 + 17));
    const long = plan.pieces.reduce((a, q) => a + q.len, 0);
    if (go >= most || (long < 2750 && sound(new Route(plan.pieces, true)))) return plan;
  }
}

function tryLoop(r: Rng): LoopPlan {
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
  const turn = r.range(-16, 16) - psi, len = Math.max(bend(r.range(100, 130), turn), 40); add(piece('highway', len, turn, DECK, HALF)); go(40);
  // tunnels stand on whole steps of their lamps
  const step = 3.4, on = (v: number): number => Math.round(v / step) * step;
  return {
    name: 'loop', look: 'loop', brisk: 1.6, pieces, seed: Math.floor(r.next() * 1e6) + 1, lamp: [[1, 0.8, 0.58], [1, 0.53, 0.19], [0.84, 1, 0.94]][Math.floor(r.next() * 3)],
    holes: [[on(hole[0]), on(hole[1])]], tube: [[0.8, 1, 0.92], [1, 0.62, 0.26], [1, 0.86, 0.66]][Math.floor(r.next() * 3)],
    spiral, cover, open: [-1, 0, 1][Math.floor(r.next() * 3)], line: Math.floor(r.next() * 3),
  };
}

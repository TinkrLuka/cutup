// Everything that drives is worked out on a flat road, and the whole flat world is tilted to match the road under
// the player. What was left behind lies on road that leans differently, so it needs this correction when drawn.

/** Height of the road over that flat plane at a spot, and how it leans there along x and z. */
export interface Lift { up: number; gx: number; gz: number }
export const hills: { probe: ((x: number, z: number, out: Lift) => void) | null } = { probe: null };

/** Lift for pools whose neighbours were thrown out together: worked out once per block of them. */
export class Lifts {
  private out: Lift = { up: 0, gx: 0, gz: 0 };
  private x = 0; private z = 0;
  get on(): boolean { return hills.probe !== null; }
  aim(x: number, z: number): void { this.x = x; this.z = z; if (hills.probe) hills.probe(x, z, this.out); }
  at(x: number, z: number): number { const o = this.out; return o.up + o.gx * (x - this.x) + o.gz * (z - this.z); }
}

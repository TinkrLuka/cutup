import type { Raw } from './raw.ts';

/** How much room a mesh has: so many corners (glows: so many glows) and so many numbers in its list of triangles. */
export interface Room { stuff: string; order: number; corners: number; faces: number; many?: boolean; attrs: Record<string, number> }

export const need = (r: Raw): Room => ({ stuff: r.stuff, order: r.order, corners: r.many ?? (r.one ? r.one.length / Object.values(r.attrs).reduce((s, v) => s + v.n, 0) : r.attrs.position.a.length / 3), faces: r.index.length, ...(r.many !== undefined ? { many: true } : {}), attrs: Object.fromEntries(Object.entries(r.attrs).map(([k, v]) => [k, v.n])) });

/** The smallest free one this fits in. */
export function pick<T extends { room: Room; busy: boolean }>(all: T[], n: Room): T | null {
  let best: T | null = null;
  for (const s of all) { const r = s.room; if (!s.busy && r.stuff === n.stuff && r.order === n.order && r.corners >= n.corners && r.faces >= n.faces && (!best || r.corners < best.room.corners)) best = s; }
  return best;
}

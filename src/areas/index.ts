import type { AreaMap } from '../sim/area.ts';
import shibuya from './shibuya.json' with { type: 'json' };

// Every place with a street map of its own. Street plans and house outlines: (c) OpenStreetMap contributors, ODbL.
export const AREAS: Record<string, AreaMap> = Object.fromEntries([shibuya].map((m) => [m.name, m as unknown as AreaMap]));

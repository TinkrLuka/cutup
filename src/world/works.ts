import { Part, type PartPlan } from '../sim/endless.ts';
import { AREAS } from '../areas/index.ts';
import { fieldOf, netOf, rimOf } from '../sim/area.ts';
import { buildTown } from './areaShape.ts';
import { buildPart } from './build.ts';
import { knitted, type Raw } from './raw.ts';
import type { Sheet } from './measures.ts';

// Web worker: works out the meshes of road that comes up later, so the picture never waits for it.

const here = self as unknown as { onmessage: (e: MessageEvent<{ id: number; plan: PartPlan; sheet: Sheet; town?: string }>) => void; postMessage: (m: unknown, give: ArrayBuffer[]) => void };
const lists = (all: Raw[]): ArrayBuffer[] => all.flatMap((r) => [r.index.buffer as ArrayBuffer, ...(r.one ? [r.one.buffer as ArrayBuffer] : []), ...Object.values(r.attrs).map((q) => q.a.buffer as ArrayBuffer)]);
here.onmessage = ({ data: { id, plan, sheet, town } }) => {
  if (town) { const field = fieldOf(AREAS[town]), net = netOf(AREAS[town]), rim = rimOf(field), made = buildTown(AREAS[town], field); made.meshes = made.meshes.map(knitted); here.postMessage({ id, town, field, net, rim, made }, [field.v.buffer as ArrayBuffer, made.light.buffer as ArrayBuffer, made.deep.buffer as ArrayBuffer, ...lists(made.meshes)]); return; }
  const made = buildPart(new Part(plan), sheet).map(knitted);
  here.postMessage({ id, made }, lists(made));
};

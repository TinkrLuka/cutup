import { Part, type PartPlan } from '../sim/endless.ts';
import { AREAS } from '../areas/index.ts';
import { fieldOf } from '../sim/area.ts';
import { buildTown } from './areaShape.ts';
import { buildPart } from './build.ts';
import type { Sheet } from './measures.ts';

// Web worker: works out the meshes of road that comes up later, so the picture never waits for it.

const here = self as unknown as { onmessage: (e: MessageEvent<{ id: number; plan: PartPlan; sheet: Sheet; town?: string }>) => void; postMessage: (m: unknown, give: ArrayBuffer[]) => void };
here.onmessage = ({ data: { id, plan, sheet, town } }) => {
  if (town) { const field = fieldOf(AREAS[town]), made = buildTown(AREAS[town], field); here.postMessage({ id, town, field, made }, [field.v.buffer as ArrayBuffer, made.light.buffer as ArrayBuffer, ...made.meshes.flatMap((r) => [r.index.buffer as ArrayBuffer, ...Object.values(r.attrs).map((q) => q.a.buffer as ArrayBuffer)])]); return; }
  const made = buildPart(new Part(plan), sheet), give = made.flatMap((r) => [r.index.buffer as ArrayBuffer, ...Object.values(r.attrs).map((q) => q.a.buffer as ArrayBuffer)]);
  here.postMessage({ id, made }, give);
};

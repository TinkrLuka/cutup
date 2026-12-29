import { Part, type PartPlan } from '../sim/endless.ts';
import { buildPart } from './build.ts';
import type { Sheet } from './measures.ts';

// Web worker: works out the meshes of road that comes up later, so the picture never waits for it.

const here = self as unknown as { onmessage: (e: MessageEvent<{ id: number; plan: PartPlan; sheet: Sheet }>) => void; postMessage: (m: unknown, give: ArrayBuffer[]) => void };
here.onmessage = ({ data: { id, plan, sheet } }) => {
  const made = buildPart(new Part(plan), sheet), give = made.flatMap((r) => [r.index.buffer as ArrayBuffer, ...Object.values(r.attrs).map((q) => q.a.buffer as ArrayBuffer)]);
  here.postMessage({ id, made }, give);
};

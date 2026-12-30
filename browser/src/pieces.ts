// The finished pieces of road the native game uses, always the same ones (tools/parts.mjs writes them, twin.ts shows them).
import { Part, THEMES } from './sim/endless.ts';
import { Rng } from './sim/rng.ts';
export function pieces(): { name: string; joiner: boolean; part: Part }[] {
  const rnd = new Rng(20), out: { name: string; joiner: boolean; part: Part }[] = [];
  for (const [name, many] of [['yellow tunnel', 2], ['rainbow bridge', 2], ['highway', 4]] as [string, number][]) {
    const theme = THEMES.find((t) => t.name === name)!, tries = Array.from({ length: 60 }, () => new Part(theme.make(rnd, 0)));
    // some that end turned to the left, some to the right, so that the road can always come back to its course
    tries.sort((a, b) => a.turned - b.turned);
    for (const part of many === 2 ? [tries[14], tries[45]] : [tries[4], tries[20], tries[40], tries[55]]) out.push({ name, joiner: !!theme.joiner, part });
  }
  return out;
}

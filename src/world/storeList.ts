/** The modelled shops: names of their files, width of the front and height of the whole house in metres, free pavement they need, and the light they throw on the street. */
export const MODELS: { parts: string[]; wide: number; high: number; deep: number; tint: number[]; light: { c: number[]; power: number }; /** for the gap between two houses */ small?: true }[] = [
  { parts: ['hotaru', 'hotaru_up'], wide: 6.72, high: 12.1, deep: 1.75, tint: [0.15, 0.085, 0.06], light: { c: [1, 0.52, 0.26], power: 0.34 } },
  { parts: ['hinata', 'hinata_up'], wide: 10, high: 19.37, deep: 1.75, tint: [0.42, 0.37, 0.28], light: { c: [1, 0.97, 0.92], power: 0.46 } },
  { parts: ['sumi', 'sumi_up'], wide: 10.6, high: 11, deep: 1.75, tint: [0.3, 0.24, 0.3], light: { c: [1, 0.97, 0.98], power: 0.46 } },
  { parts: ['pico', 'pico_up'], wide: 11, high: 21.5, deep: 1.75, tint: [0.5, 0.16, 0.2], light: { c: [1, 0.8, 0.84], power: 0.5 } },
  { parts: ['dodo', 'dodo_up'], wide: 12.4, high: 21.7, deep: 1.75, tint: [0.4, 0.34, 0.2], light: { c: [1, 0.93, 0.78], power: 0.5 } },
  { parts: ['yama', 'yama_up'], wide: 9, high: 4.7, deep: 1.75, tint: [0.4, 0.26, 0.12], light: { c: [1, 0.86, 0.6], power: 0.48 } },
  { parts: ['sora', 'sora_up'], wide: 8.8, high: 20.9, deep: 1.75, tint: [0.6, 0.6, 0.62], light: { c: [1, 0.97, 0.95], power: 0.48 } },
  { parts: ['mogu', 'mogu_up'], wide: 7.4, high: 7.2, deep: 1.75, tint: [0.5, 0.45, 0.34], light: { c: [1, 0.84, 0.6], power: 0.36 } },
  { parts: ['kashi', 'kashi_up'], wide: 8.2, high: 7.1, deep: 1.75, tint: [0.3, 0.2, 0.12], light: { c: [1, 0.8, 0.52], power: 0.34 } },
  { parts: ['chin', 'chin_up'], wide: 9.4, high: 12.3, deep: 1.75, tint: [0.32, 0.22, 0.17], light: { c: [1, 0.88, 0.66], power: 0.38 } },
  { parts: ['yata', 'yata_up'], wide: 7.8, high: 4.4, deep: 1.75, tint: [0.3, 0.24, 0.18], light: { c: [1, 0.86, 0.62], power: 0.38 } },
  { parts: ['kaza', 'kaza_up'], wide: 6.6, high: 11.2, deep: 1.75, tint: [0.3, 0.42, 0.5], light: { c: [1, 0.86, 0.66], power: 0.36 } },
  { parts: ['chi', 'chi_up'], wide: 9.2, high: 13.2, deep: 1.75, tint: [0.3, 0.16, 0.06], light: { c: [1, 0.66, 0.32], power: 0.46 } },
  { parts: ['sushi'], wide: 3, high: 6.3, deep: 1.2, tint: [0.36, 0.28, 0.18], light: { c: [1, 0.84, 0.58], power: 0.26 }, small: true },
  { parts: ['yoru'], wide: 3, high: 7.9, deep: 1.2, tint: [0.14, 0.1, 0.2], light: { c: [1, 0.6, 0.72], power: 0.24 }, small: true },
];

/** What suits an old town, a wooden one, an elegant street; everywhere else anything goes */
const FIT: Record<string, string[]> = { wood: ['kashi', 'hotaru'], retro: ['kashi', 'hotaru', 'chi', 'chin', 'yata', 'kaza'], castle: ['kashi', 'hotaru', 'chi', 'chin', 'yata', 'kaza', 'hinata', 'mogu'], fine: ['sora', 'sumi', 'hinata', 'mogu', 'kaza', 'chi', 'hotaru', 'kashi', 'chin'] };

/** Which of them a town has: as many as there is room for on the graphics chip (32 parts), not the same ones everywhere. */
export function modelsOf(town: string, style = ''): number[] {
  let r = 7; for (const c of town) r = (r * 31 + c.charCodeAt(0)) >>> 0; const fit = FIT[style], all = MODELS.map((_, i) => i).filter((i) => !MODELS[i].small).filter((i) => !fit || fit.includes(MODELS[i].parts[0])), out: number[] = []; let room = 30; // two for the tiny ones
  while (all.length) { r = (Math.imul(r, 1103515245) + 12345) >>> 0; const k = all.splice((r >>> 16) % all.length, 1)[0]; if (MODELS[k].parts.length <= room) { out.push(k); room -= MODELS[k].parts.length; } }
  return out;
}

/** The tiny ones for gaps between houses; every town with shops has them. */
export const smallOf = (style = ''): number[] => MODELS.map((_, i) => i).filter((i) => MODELS[i].small && (style !== 'wood' || MODELS[i].parts[0] === 'sushi'));

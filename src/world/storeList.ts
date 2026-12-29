/** The modelled shops: names of their files, width of the front and height of the whole house in metres, free pavement they need, and the light they throw on the street. */
export const MODELS: { parts: string[]; wide: number; high: number; deep: number; tint: number[]; light: { c: number[]; power: number } }[] = [
  { parts: ['hotaru', 'hotaru_up'], wide: 6.72, high: 12.1, deep: 1.75, tint: [0.15, 0.085, 0.06], light: { c: [1, 0.52, 0.26], power: 0.34 } },
  { parts: ['hinata', 'hinata_up'], wide: 10, high: 19.37, deep: 1.75, tint: [0.42, 0.37, 0.28], light: { c: [1, 0.97, 0.92], power: 0.46 } },
];

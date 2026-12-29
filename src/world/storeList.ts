/** The modelled shops: names of their files, width of the front and height of the whole house in metres, free pavement they need, and the light they throw on the street. */
export const MODELS: { parts: string[]; wide: number; high: number; deep: number; tint: number[]; light: { c: number[]; power: number } }[] = [
  { parts: ['hotaru', 'hotaru_up'], wide: 6.72, high: 12.1, deep: 1.75, tint: [0.12, 0.075, 0.035], light: { c: [1, 0.52, 0.26], power: 0.34 } },
];

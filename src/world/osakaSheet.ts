import type { Sign } from './measures.ts';

// Where every sign sits on the Osaka picture sheet. Drawn once in osakaSigns.ts, shared by all visits. Numbers only.

export const SHEET = { w: 2048, h: 4096 };
const grid = (n: number, across: number, y: number, w: number, h: number): Sign[] => Array.from({ length: n }, (_, i) => ({ x: (i % across) * w, y: y + Math.floor(i / across) * h, w, h }));
export const BOARDS = grid(8, 2, 0, 1024, 512), TALL = grid(32, 16, 2048, 128, 512), SHOPS = grid(8, 4, 3072, 512, 256), SMALL = grid(8, 8, 3584, 256, 256), GATE: Sign = { x: 0, y: 3840, w: 2048, h: 256 };
/** corners of a sign in the sheet, half a dot in from its rim */
export const cut = (s: Sign): [number, number, number, number] => [(s.x + 1) / SHEET.w, (s.y + 1) / SHEET.h, (s.w - 2) / SHEET.w, (s.h - 2) / SHEET.h];

import type { Sign } from './measures.ts';

// Where each picture sits in the sign sheet of the winding places. Numbers only, for the worker.

export const W = 2048, H = 1024;
/** where each picture sits in the sheet: known without drawing anything */
export const BOARD = {
  green: [{ x: 0, y: 0, w: 512, h: 256 }, { x: 512, y: 0, w: 512, h: 256 }] as Sign[],
  warn: { x: 1024, y: 0, w: 512, h: 256 } as Sign,
  limit: { x: 1536, y: 0, w: 256, h: 256 } as Sign,
  led: [{ x: 0, y: 256, w: 1024, h: 192 }, { x: 1024, y: 256, w: 1024, h: 192 }] as Sign[],
  /** fronts of the drinks machines */
  drinks: [{ x: 160, y: 448, w: 256, h: 304 }, { x: 416, y: 448, w: 256, h: 304 }] as Sign[],
  /** name over the old tunnel */
  plaque: { x: 688, y: 464, w: 512, h: 122 } as Sign,
  /** painted on the road, white on black */
  paint: { x: 0, y: 448, w: 160, h: 576 } as Sign,
};
export const cut = (s: Sign): [number, number, number, number] => [(s.x + 1) / W, (s.y + 1) / H, (s.w - 2) / W, (s.h - 2) / H];

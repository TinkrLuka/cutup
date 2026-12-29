import type { Pile, TownLamp } from './areaShape.ts';
import type { Ground } from './homesShape.ts';

// The big crossing of Susukino: the corner houses covered with lit adverts, and the white clock tower between the lanes.

type V = [number, number, number];
/** the sheet with the pictures, drawn in susukino.ts: x, y, width, height */
export const WIDE = 2048, HIGH = 2304;
export const PICTURE = { crane: [0, 0, 1024, 1365], can: [1024, 0, 1024, 1024], beer: [1024, 1024, 1024, 341], north: [0, 1365, 683, 683], north2: [683, 1365, 683, 683], hotel: [1366, 1365, 682, 341], glass: [1366, 1706, 682, 342], clock: [0, 2048, 256, 256] } as const;
export type Picture = keyof typeof PICTURE;
/** what hangs where: picture, middle of its wall, way it looks in degrees, lower edge, width */
const BOARDS: [Picture, number, number, number, number, number][] = [
  ['crane', 9.3, -11.4, -58, 12.2, 10], ['glass', 9.3, -11.4, -58, 6.7, 10],
  ['can', -39.7, 39.6, 125, 14.4, 8.2], ['beer', -39.7, 39.6, 125, 11.4, 8.2], ['can', -48, 35, 170, 14.4, 11], ['beer', -48, 35, 170, 10.5, 11], ['glass', -38.9, 52, 80, 9, 15],
  ['north', -46.5, 38.6, 170, 33.4, 10.5], ['north2', -41, 45, 80, 33.4, 10.5], ['hotel', 10.9, -46.6, -101, 35, 17], ['hotel', 17.1, -35.6, -11, 35, 15]];

export function susukino(g: Ground, ads: Pile, tower: [number, number]): void {
  const { metal, glow } = g, sources = g.sources as TownLamp[], DARK = [0.05, 0.052, 0.056, 0.45], TUBE = [1, 0.86, 0.6, 5];
  for (const [kind, x, y, deg, z, wide] of BOARDS) {
    const [px, py, pw, ph] = PICTURE[kind], a = deg * Math.PI / 180, n = [Math.sin(a), Math.cos(a)], r = [-n[1], n[0]], high = wide * ph / pw, at = (u: number, o: number, h: number): V => [x + r[0] * u + n[0] * o, y + r[1] * u + n[1] * o, z + h];
    metal.box(...at(0, 0.2, -0.15), a, wide + 0.3, 0.4, high + 0.3, DARK, true);
    ads.at(x, y).quad(at(-wide / 2, 0.42, 0), at(wide / 2, 0.42, 0), at(wide / 2, 0.42, high), at(-wide / 2, 0.42, high), [n[0], n[1], 0], [px / WIDE, (py + ph) / HIGH, (px + pw) / WIDE, py / HIGH], [kind === 'crane' ? 0.8 : 1, 0]);
    // floodlights on arms above the painted ones, a glowing tube around the others
    if (kind === 'crane') for (const u of [-3.6, -1.2, 1.2, 3.6]) { metal.pipe(at(u, 0.3, high + 0.3), at(u, 1.8, high + 0.75), 0.035, 5, DARK); glow.box(...at(u, 1.8, high + 0.62), a, 0.5, 0.22, 0.08, [1, 0.95, 0.86, 14], true); }
    else if (kind === 'can' || kind === 'beer') { for (const h of [-0.02, high]) glow.box(...at(0, 0.46, h), a, wide, 0.05, 0.06, TUBE); for (const u of [-wide / 2, wide / 2]) glow.box(...at(u, 0.46, 0), a, 0.06, 0.05, high, TUBE); }
    if (z > 30) for (const u of [-0.4, 0, 0.4]) { metal.pipe(at(u * wide, 0.1, -0.1), [x + r[0] * u * wide, y + r[1] * u * wide, z - 1.8], 0.09, 6, DARK); metal.pipe(at(u * wide, 0, high * 0.7), [x + r[0] * u * wide - n[0] * 3, y + r[1] * u * wide - n[1] * 3, z - 1.6], 0.06, 6, DARK); }
    if (z < 30) sources.push({ x: x + n[0] * 9, y: y + n[1] * 9, h: 9, c: kind === 'glass' ? [0.55, 0.7, 1] : [1, 0.84, 0.6], power: 0.32 });
  }
  // the clock tower: white tubes that open upwards like a tree of ice, a clock to every side
  const [X, Y] = tower, WHITE = [0.72, 0.73, 0.74, -0.75], ring = (t: number, rad: number, z: number): V => [X + Math.sin(t) * rad, Y + Math.cos(t) * rad, z]; metal.at(X, Y); metal.pipe([X, Y, 0], [X, Y, 0.7], 1.15, 20, [0.4, 0.4, 0.39, 0]);
  const line: [number, number][] = [[0.42, 0.5], [0.42, 5.2], [0.62, 6.6], [1.15, 8.3], [1.5, 9.6], [1.5, 12.6]];
  for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2; for (let k = 1; k < line.length; k++) if (i % 2 === 0 || k < 3 || k > 4) metal.pipe(ring(t, line[k - 1][0], line[k - 1][1]), ring(t, line[k][0], line[k][1]), 0.055, 6, WHITE); }
  for (const [rad, z] of [[0.45, 1.6], [0.45, 3.4], [0.45, 5.2], [1.5, 9.7], [1.5, 10], [1.5, 12.5]]) for (let i = 0; i < 16; i++) metal.pipe(ring(i / 16 * Math.PI * 2, rad, z), ring((i + 1) / 16 * Math.PI * 2, rad, z), 0.05, 6, WHITE);
  const [cx, cy, cw, ch] = PICTURE.clock; for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + 0.35, n = [Math.sin(a), Math.cos(a)], r = [-n[1], n[0]], R = 0.88, mid = 11.35, at = (t: number, o: number, s = R): V => [X + n[0] * o + r[0] * Math.cos(t) * s, Y + n[1] * o + r[1] * Math.cos(t) * s, mid + Math.sin(t) * s]; metal.pipe([X + n[0] * 1.42, Y + n[1] * 1.42, mid], [X + n[0] * 1.68, Y + n[1] * 1.68, mid], R + 0.07, 28, WHITE); ads.at(X, Y);
    const c = ads.corner([X + n[0] * 1.67, Y + n[1] * 1.67, mid], [n[0], n[1], 0], (cx + cw / 2) / WIDE, (cy + ch / 2) / HIGH, [1.15, 0]), rim = Array.from({ length: 28 }, (_, i) => { const t = i / 28 * Math.PI * 2; return ads.corner(at(t, 1.67), [n[0], n[1], 0], (cx + cw / 2 + Math.cos(t) * cw * 0.49) / WIDE, (cy + ch / 2 - Math.sin(t) * ch * 0.49) / HIGH, [1.15, 0]); });
    rim.forEach((q, i) => ads.tri(c, q, rim[(i + 1) % 28]));
  }
  sources.push({ x: X, y: Y, h: 9, c: [0.9, 0.95, 1], power: 0.4 });
}

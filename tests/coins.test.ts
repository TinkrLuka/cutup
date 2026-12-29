import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AREAS } from '../src/areas/index.ts';

const near = (x: number, y: number, a: [number, number], b: [number, number]): number => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const inside = (x: number, y: number, p: [number, number][]): boolean => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

test('cars in coin car parks stand beside the streets, not on them, and not in a house', () => {
  let bays = 0;
  for (const m of Object.values(AREAS)) if (m.coins) for (const [x, y, deg] of m.bays!) {
    bays++; const a = deg * Math.PI / 180;
    for (const v of [-2.2, 0, 2.2]) for (const u of [-0.9, 0.9]) {
      const X = x + Math.sin(a) * v + Math.cos(a) * u, Y = y + Math.cos(a) * v - Math.sin(a) * u;
      for (const s of m.streets) for (let i = 1; i < s.p.length; i++) assert.ok(near(X, Y, s.p[i - 1], s.p[i]) > s.w - 0.1, `${m.name}: a bay at ${x}, ${y} reaches into a street`);
      assert.ok(!m.houses.some((h) => !h.over && inside(X, Y, h.p)), `${m.name}: a bay at ${x}, ${y} lies in a house`);
    }
  }
  assert.ok(bays > 500, `only ${bays} bays`);
});

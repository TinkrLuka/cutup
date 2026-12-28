import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flip } from '../tools/fliplab.ts';
import { K, K_START } from '../src/sim/knobs.ts';

test('cars flip in the worst crashes, sometimes more than once, and not in small ones', async (t) => {
  let small = 0, big = 0, others = 0, more = 0, n = 0;
  for (const offset of [-1.4, -0.8, 0.8, 1.4]) for (const angle of [-8, 0, 8]) {
    const a = await flip({ mph: 80, offset, angle, npc: { mph: 55 }, seconds: 3 });
    small += (a.mine > 0.4 ? 1 : 0) + (a.other > 0.4 ? 1 : 0);
    const b = await flip({ mph: 165, offset, angle, npc: { mph: 55 }, seconds: 6 });
    n++; if (b.mine > 0.7) big++; if (b.other > 0.7) others++; if (Math.max(b.other, b.mine) > 1.6) more++;
  }
  t.diagnostic(`${n} hits at 165: you flip in ${big}, the other car in ${others}, more than one turn in ${more}; at 80: ${small}`);
  assert.equal(small, 0);
  assert.ok(others >= 4 && more >= 2 && big >= 1 && big < n);
});

test('a car that can still drive comes back onto its wheels', async (t) => {
  // easy flips, unbreakable car: every one of these goes over
  Object.assign(K, { flipAt: 6, flipRoll: 2.5, flipSide: 0, lifeYou: 1e6 });
  let over = 0, back = 0;
  for (const offset of [-1.3, -0.7, 0.7, 1.3]) for (const mph of [110, 140]) {
    const r = await flip({ mph, offset, npc: { mph: 55 }, seconds: 12 });
    if (r.mine > 0.3) { over++; if (!r.tumbling && !r.dead) back++; }
  }
  Object.assign(K, K_START);
  t.diagnostic(`${over} went over, ${back} got control back`);
  assert.ok(over >= 5 && back === over);
});

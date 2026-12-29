import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pace } from '../src/render/pace.ts';
import { Quality } from '../src/render/quality.ts';

/** A made-up computer: script and chip time depend on what was given up. Pictures come on whole turns of the screen. */
const drive = (p: Pace, secs: number, script: (p: Pace) => number, chip: (p: Pace) => number): { changes: number; late: number } => {
  let changes = 0, late = 0;
  for (let t = 0; t < secs;) {
    const a = script(p), b = chip(p), need = Math.max(a + 3, b), turns = Math.max(p.half ? 2 : 1, Math.ceil(need / 16.7 - 1e-6)), dt = turns / 60;
    if (turns > (p.half ? 2 : 1)) late++;
    if (p.frame(dt, 1 / 60, a, 17 * Math.max(1, b / 15))) changes++;
    t += dt;
  }
  return { changes, late };
};

test('a calm computer gives nothing up, not even in a crash that takes long now and then', () => {
  const p = new Pace(); let n = 0;
  const r = drive(p, 60, () => ++n % 200 === 0 ? 25 : 5, () => 10);
  assert.equal(p.given.length, 0); assert.equal(r.changes, 0);
});

test('a slow processor: things are left out, sharpness stays', () => {
  const p = new Pace();
  drive(p, 10, (q) => 17 - q.count('spare') * 1.8, () => 8);
  assert.equal(p.count('sharp'), 0); assert.ok(p.count('spare') >= 2); assert.equal(p.half, false);
});

test('a slow graphics chip: sharpness goes down within four seconds, most cars stay', () => {
  const p = new Pace();
  drive(p, 3.1, () => 5, () => 10); // it is left alone right after loading
  drive(p, 4, () => 5, (q) => 30 * 0.72 ** q.count('sharp') - q.count('spare') * 2);
  assert.ok(p.count('sharp') >= 2 && p.count('spare') === 2); assert.equal(p.half, false);
  assert.equal(drive(p, 5, () => 5, (q) => 30 * 0.72 ** q.count('sharp') - q.count('spare') * 2).late, 0);
});

test('hopelessly slow: an even 30, and it does not go back and forth', () => {
  const p = new Pace(), slow = (q: Pace): number => 24 - q.count('spare');
  drive(p, 10, slow, () => 10); assert.equal(p.half, true);
  const r = drive(p, 120, slow, () => 10); assert.equal(r.changes, 0); assert.equal(r.late, 0);
});

test('when the computer is free again everything comes back, one at a time', () => {
  const p = new Pace(); drive(p, 10, () => 24, () => 40); const n = p.given.length; assert.ok(n > 3);
  const r = drive(p, 200, () => 5, () => 10); assert.equal(p.given.length, 0); assert.equal(r.changes, n);
});

test('just too slow for the last step: it tries less and less often', () => {
  const p = new Pace(), r = drive(p, 600, () => 5, (q) => q.count('sharp') ? 12 : 20);
  assert.ok(r.changes < 20, `${r.changes} changes in ten minutes`);
});

test('a slow processor that also makes the chip answer late is not taken for a slow chip', () => {
  const p = new Pace(); for (let i = 0; i < 1200; i++) p.frame(i % 5 ? 1 / 60 : 1 / 30, 1 / 60, 15, 32);
  assert.equal(p.count('sharp'), 0);
});

test('a screen with fine dots is never drawn below 1.25, however slow the chip: then it is 30', () => {
  const was = globalThis.devicePixelRatio;
  try {
    for (const cap of [2, 1.75]) {
      Object.defineProperty(globalThis, 'devicePixelRatio', { value: 2, configurable: true });
      let least = 9; const q = new Quality({ backend: {}, setPixelRatio: (n: number) => { least = Math.min(least, n); } } as never); q.capAt(cap);
      q.pace.chip = 90; for (let i = 0; i < 3000; i++) { q.pace.chip = 90; q.begin(1 / 20); }
      assert.equal(least, 1.25); assert.equal(q.half, true); assert.equal(q.saving, 3);
    }
  } finally { Object.defineProperty(globalThis, 'devicePixelRatio', { value: was, configurable: true }); }
});

test('a chip that answers late lowers nothing while pictures are on time', () => {
  const p = new Pace(); for (let i = 0; i < 6000; i++) assert.equal(p.frame(1 / 60, 1 / 60, 5, 45), false);
});

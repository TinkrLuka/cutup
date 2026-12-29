import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from '../src/sim/knobs.ts';
import { counted } from '../src/sim/sim.ts';

test('small knocks to your car do little, very hard ones everything', () => {
  const at = (mph: number): number => counted(mph / 2.237);
  assert.ok(at(10) < 0.45 && at(25) < 0.6 && at(65) === 1);
  for (let v = 0; v < 60; v++) assert.ok((v + 1) * counted(v + 1) > v * counted(v), 'harder is always worse');
  const was = K.softHits; K.softHits = 0; assert.equal(at(5), 1, 'slider at 0: as in real life'); K.softHits = was;
});

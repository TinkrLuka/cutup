import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers.ts';
import { HALF_BODY, HALF_LENGTH, STEP, type Car } from '../src/sim/car.ts';
import { CrashWorld } from '../src/sim/crash.ts';
import { K, K_START } from '../src/sim/knobs.ts';
import { DRIFT, MAX_TRAFFIC, STOMP, Traffic, WAVER } from '../src/sim/traffic.ts';
import { LANES, Road, laneCentre, useLanes } from '../src/sim/road.ts';
import { Sim } from '../src/sim/sim.ts';
import { Route } from '../src/sim/route.ts';

const crash = await CrashWorld.create(MAX_TRAFFIC);
type Map = 'highway' | 'tokyo';
const MAPS: Map[] = ['highway', 'tokyo'];
const inside = (t: Traffic): Record<string, Float64Array> => t as unknown as Record<string, Float64Array>;

/** A road, a player car moved by hand, and traffic. */
function scene(map: Map, seed: number, knobs: Partial<typeof K>): { road: Road; car: Car; t: Traffic } {
  Object.assign(K, K_START, knobs);
  if (map === 'tokyo') useLanes(3, 3.4, 1.1); else useLanes(5, 4.4, 2.6);
  for (let i = 0; i <= MAX_TRAFFIC; i++) crash.release(i);
  const road = map === 'tokyo' ? new Route() : new Road(seed, true);
  const car = setup('grip', 90, road, 1);
  car.pose.s = road instanceof Route ? road.parts.highway[0] : 1500;
  return { road, car, t: new Traffic(crash, seed) };
}
function tick(t: Traffic, road: Road, car: Car): void { crash.begin(); t.step(road, car); crash.step(road, car.pose.s); t.spread(road); }
/** move the player by hand */
function move(road: Road, car: Car, v: number, d: number): void {
  const p = car.pose;
  car.u = car.speed = v; p.s += v * STEP; p.d = d;
  road.ensure(p.s + 1500);
  const at = road.at(p.s, { x: 0, z: 0, psi: 0, k: 0 });
  p.x = at.x + Math.cos(at.psi) * d; p.z = at.z + Math.sin(at.psi) * d; p.yaw = at.psi;
  car.vx = Math.sin(at.psi) * v; car.vz = -Math.cos(at.psi) * v;
}
function alone(t: Traffic, car: Car, ahead: number, lane: number, speed: number): void {
  t.density = 0; t.setEnabled(true, car); t.live.fill(0);
  t.live[0] = 1; t.kind[0] = 0; t.lane[0] = t.goal[0] = lane; t.s[0] = t.ps[0] = car.pose.s + ahead; t.d[0] = t.pd[0] = laneCentre(lane);
  t.speed[0] = t.cruise[0] = speed; t.halfLen[0] = 2.3; t.halfWid[0] = 0.92; t.height[0] = 1.5; t.rage[0] = t.act[0] = t.dumb[0] = 0; t.timer0();
}

for (const map of MAPS) test(`${map}: dumb drivers warn long enough, and a simple reaction is always enough`, (o) => {
  let acts = 0, blocked = 0, least = 99, cross = 99, sum = 0, unsaved = 0; const saves = [0, 0, 0];
  for (let seed = 1; seed <= 60; seed++) for (const closing of map === 'tokyo' ? [6, 12, 20] : [8, 15, 22, 30]) for (const ahead of [1.2, 2.2, 4]) {
    const gap = closing * ahead + 5, base = map === 'tokyo' ? 20 : 26;
    if (seed % 3 === 1 && ahead < 2) continue; // already about to run into them: not a careful player
    let ok = false, counted = false, note = '';
    for (const way of [0, 1, 2]) { // brake, move one lane away, keep going
      const { road, car, t } = scene(map, seed, { dumbness: 1, dumbMany: 0.1, rageMany: 0 });
      const lane = LANES === 3 ? 1 : 2, mine = lane + (seed % 3 - 1), from = laneCentre(mine);
      alone(t, car, gap, lane, base);
      t.dumb[0] = 1; inside(t).urge[0] = 0;
      let was = 0, hint = -1, block = -1, hit = false, v = base + closing, d = from, side = 0;
      for (let n = 0; n < 120 * 9 && !hit; n++) {
        const time = n * STEP;
        if (hint < 0 && t.act[0]) hint = time;
        if (hint >= 0 && time > hint + 0.7) { // a careful player needs about 0.7 s to react
          if (way === 0) v = Math.max(base - 6, v - 7.5 * STEP);
          if (way === 1) {
            if (!side) side = mine === lane ? (mine > 0 ? -1 : 1) : mine - lane > 0 ? (mine < LANES - 1 ? 1 : -1) : mine > 0 ? -1 : 1;
            d += Math.max(-3 * STEP, Math.min(3 * STEP, laneCentre(mine + side) - d));
          }
        }
        move(road, car, v, d);
        t.step(road, car);
        for (let i = 1; i < MAX_TRAFFIC; i++) t.live[i] = 0;
        const ds = t.s[0] - car.pose.s, over = Math.abs(t.d[0] - from) < t.halfWid[0] + HALF_BODY;
        if (block < 0 && hint >= 0 && ds > 0 && over && (mine !== lane || (t.act[0] === STOMP && inside(t).actT[0] > 0.9))) block = time;
        if (Math.abs(ds) < t.halfLen[0] + HALF_LENGTH && Math.abs(t.d[0] - d) < t.halfWid[0] + HALF_BODY) hit = true;
        if (hit) note += ` ${way}: closing ${closing} gap ${gap.toFixed(0)} lanes ${mine}/${lane} act ${was} hint ${hint.toFixed(2)} block ${block.toFixed(2)} hit ${time.toFixed(2)} d ${d.toFixed(1)} ds ${ds.toFixed(1)}`; else if (t.act[0]) was = t.act[0];
        crash.release(1); crash.release(0); car.wantsCrash = false;
      }
      if (hint >= 0) { if (!hit) { ok = true; saves[way]++; } if (!counted) { counted = true; acts++; } } else ok = true;
      if (way === 2 && block >= 0) { blocked++; if (mine === lane) least = Math.min(least, block - hint); else cross = Math.min(cross, block - hint); sum += block - hint; }
    }
    if (!ok) { unsaved++; if (process.env.WHY) console.log(note); }
  }
  o.diagnostic(`${acts} dumb moves, ${blocked} blocked your lane: from first hint to blocked at least ${cross.toFixed(2)} s when they come across, ${least.toFixed(2)} s from brake lights to real braking, ${(sum / blocked).toFixed(2)} s on average. Enough: braking ${saves[0]}, changing lane ${saves[1]}, doing nothing ${saves[2]}. No way out: ${unsaved}`);
  assert.ok(acts > 200 && blocked > 60);
  assert.ok(least > 0.85 && cross > 1.7);
  assert.equal(unsaved, 0);
});

for (const map of MAPS) for (const seed of [3, 8]) test(`${map}, seed ${seed}: very dumb traffic never piles up or closes the road`, (o) => {
  const { road, car, t } = scene(map, seed, { dumbness: 1, dumbMany: 0.5, rageMany: 0 });
  t.density = 1; t.setEnabled(true, car);
  let overlaps = 0, narrow = 99, silent = 0, wall = 99, dumb = 0, all = 0, looks = 0, shut = 0;
  const acts = new Float64Array(6), was = new Uint8Array(MAX_TRAFFIC), lane = new Int8Array(MAX_TRAFFIC), blink = new Float64Array(MAX_TRAFFIC), born = new Uint32Array(MAX_TRAFFIC);
  for (let n = 0; n < 120 * 150; n++) {
    if (map === 'tokyo' && car.pose.s > road.finish - 700) { car.pose.s = 300; t.setEnabled(true, car); was.fill(0); born.fill(0); }
    car.u = car.speed = 38; car.pose.s += 38 * STEP; car.pose.d = 40; road.ensure(car.pose.s + 1500);
    tick(t, road, car);
    for (let i = 0; i < MAX_TRAFFIC; i++) if (t.live[i]) {
      if (t.act[i] && !was[i]) acts[t.act[i]]++;
      if (t.born[i] === born[i] && t.lane[i] !== lane[i] && blink[i] < 0.6) silent++;
      blink[i] = t.signal[i] ? blink[i] + STEP : 0;
      was[i] = t.act[i]; lane[i] = t.lane[i]; born[i] = t.born[i];
    }
    if (n % 30) continue;
    looks++;
    for (let i = 0; i < MAX_TRAFFIC; i++) {
      if (!t.live[i]) continue;
      all++; if (t.dumb[i]) dumb++;
      wall = Math.min(wall, road.edge(t.s[i], t.d[i] < 0 ? -1 : 1) - Math.abs(t.d[i]) - t.halfWid[i]);
      const row: [number, number][] = [];
      for (let j = 0; j < MAX_TRAFFIC; j++) {
        if (!t.live[j]) continue;
        const ds = Math.abs(t.s[i] - t.s[j]);
        if (j < i && ds < t.halfLen[i] + t.halfLen[j] && Math.abs(t.d[i] - t.d[j]) < t.halfWid[i] + t.halfWid[j]) overlaps++;
        if (ds < 7 + t.halfLen[j]) row.push([t.d[j] - t.halfWid[j], t.d[j] + t.halfWid[j]]);
      }
      row.sort((a, b) => a[0] - b[0]);
      let edge = -road.edge(t.s[i], -1), best = 0;
      for (const [l, r] of row) { best = Math.max(best, l - edge); edge = Math.max(edge, r); }
      best = Math.max(best, road.edge(t.s[i], 1) - edge); narrow = Math.min(narrow, best); if (best < HALF_BODY * 2 + 0.4) shut++;
    }
  }
  o.diagnostic(`${(all / looks).toFixed(0)} cars, ${((dumb / all) * 100).toFixed(0)}% dumb, acts (blind, wrong blinker, drift, change of mind, brake) ${[...acts].slice(1).join(' ')}, ${overlaps} overlaps, narrowest best gap ${narrow.toFixed(2)} m, too tight ${((shut / all) * 100).toFixed(2)}% of looks, nearest to a wall ${wall.toFixed(2)} m, ${t.crashes} crashes`);
  assert.equal(overlaps, 0);
  assert.equal(silent, 0);
  // three narrow lanes bunch up for a moment where everybody brakes for a tight bend, with or without dumb drivers
  assert.ok(map === 'tokyo' ? shut / all < 0.015 : shut === 0);
  assert.ok(wall > 0);
  assert.ok(acts[1] + acts[2] > 0 && acts[DRIFT] + acts[WAVER] > 0);
});

test('sliders at 0 mean none at all', () => {
  const { road, car, t } = scene('highway', 5, { dumbness: 0, rageAnger: 0, rageMany: 1, dumbMany: 1 });
  t.density = 1; t.setEnabled(true, car);
  for (let n = 0; n < 120 * 40; n++) {
    move(road, car, 40, laneCentre(1)); tick(t, road, car);
    for (let i = 0; i < MAX_TRAFFIC; i++) assert.ok(!t.act[i] && !t.dumb[i] && !(t.live[i] && t.rage[i] > 0));
  }
});

/** One angry driver on an empty road against a player who drives like `drive` says. */
function duel(map: Map, seed: number, anger: number, seconds: number, drive: (time: number, t: Traffic, car: Car) => number, top = 60, level = 2): { t: Traffic; car: Car; modes: Float64Array; ended: number; wall: number; push: number; side: number; warned: number; touched: number; fastest: number; hits: number } {
  const { road, car, t } = scene(map, seed, { rageMany: 0.3, rageAnger: anger, dumbMany: 0, rageTop: top });
  alone(t, car, -25, 1, map === 'tokyo' ? 22 : 34);
  const out = { t, car, modes: new Float64Array(9), ended: -1, wall: 99, push: 0, side: 0, warned: -1, touched: 0, fastest: 0, hits: 0 }; let since = 0;
  (t as unknown as { enrage(i: number, level: number): boolean }).enrage(0, level);
  let v = map === 'tokyo' ? 24 : 36, lastV = t.speed[0], lastD = t.d[0], lastSide = 0;
  for (let n = 0; n < 120 * seconds; n++) {
    v += Math.max(-8 * STEP, Math.min(5 * STEP, drive(n * STEP, t, car) - v));
    move(road, car, v, laneCentre(1)); t.step(road, car);
    for (let i = 1; i < MAX_TRAFFIC; i++) t.live[i] = 0;
    if (!t.live[0] || t.rage[0] <= 0) { out.ended = n * STEP; break; }
    out.modes[t.mode[0]] += STEP;
    if (out.warned < 0 && (t.flash[0] || t.honkCount)) out.warned = n * STEP;
    if (car.scrape >= 0.5) out.touched++;
    car.scrape = 0;
    out.fastest = Math.max(out.fastest, t.speed[0]);
    if (inside(t).recoil[0] < (level > 2 ? 0.8 : 1.2) - STEP / 2) out.push = Math.max(out.push, Math.abs(t.speed[0] - lastV) / STEP); // a bump itself is not braking
    const now = (t.d[0] - lastD) / STEP;
    if (n > 0 && !out.touched) out.side = Math.max(out.side, Math.abs(now - lastSide) / STEP);
    lastV = t.speed[0]; lastD = t.d[0]; lastSide = now;
    if (inside(t).recoil[0] > since + 0.3) out.hits++; since = inside(t).recoil[0];
    out.wall = Math.min(out.wall, t.road!.edge(t.s[0], t.d[0] < 0 ? -1 : 1) - Math.abs(t.d[0]) - t.halfWid[0]);
  }
  return out;
}

test('road rage: warns first, does all its tricks, drives like a real car, gives up in the end', (o) => {
  const total = new Float64Array(9); let push = 0, side = 0, wall = 99, warned = 0, longest = 0;
  for (const map of MAPS) for (let seed = 1; seed <= 25; seed++) {
    const r = duel(map, seed, 0.5, 200, () => (map === 'tokyo' ? 24 : 36));
    r.modes.forEach((x, k) => { total[k] += x; });
    push = Math.max(push, r.push); side = Math.max(side, r.side); wall = Math.min(wall, r.wall); warned = Math.max(warned, r.warned); longest = Math.max(longest, r.ended);
    assert.ok(r.ended > 0, 'it gives up');
    assert.ok(r.warned >= 0 && r.warned < 3);
  }
  o.diagnostic(`seconds chasing, tailgating, pulling up, squeezing, passing, cutting in, brake-checking: ${[...total].slice(1).map((x) => x.toFixed(0)).join(' ')}; hardest speed change ${push.toFixed(1)}, sideways ${side.toFixed(1)} m/s2, nearest wall ${wall.toFixed(2)} m, first warning after ${warned.toFixed(1)} s at most, gone after ${longest.toFixed(0)} s at most`);
  for (let k = 1; k <= 7; k++) assert.ok(total[k] > 1, `trick ${k} happens`);
  assert.ok(push < K.hardestBrake + 0.1 && side < 6.5 && wall > 0);
});

test('road rage: braking gets you out of a squeeze, speed shakes it off', (o) => {
  let squeezes = 0, slow = 0, lost = 0, slowest = 0;
  for (const map of MAPS) for (let seed = 1; seed <= 20; seed++) {
    let from = -1, free = -1;
    const r = duel(map, seed, 0.5, 60, (time, t, car) => {
      if (from < 0 && t.mode[0] === 4) from = time;
      if (from >= 0 && free < 0 && t.s[0] - car.pose.s > t.halfLen[0] + HALF_LENGTH) free = time;
      return from >= 0 && time > from + 0.5 && free < 0 ? 8 : map === 'tokyo' ? 24 : 36;
    });
    if (from >= 0) { squeezes++; if (free > 0) { slowest = Math.max(slowest, free - from); if (free - from > 3) slow++; } else if (r.ended < 0) slow++; }
    const run = duel('highway', seed, 1, 60, () => 85, 70);
    if (run.ended > 0 && run.ended < 30) lost++; else console.log(run.ended);
  }
  o.diagnostic(`${squeezes} squeezes, clear at most ${slowest.toFixed(1)} s after they begin when you brake; outrun in ${lost} of 40`);
  assert.ok(squeezes > 5 && slow === 0);
  assert.equal(lost, 40);
});

for (const map of MAPS) test(`${map}: an angry driver in full traffic, starting settings`, (o) => {
  let episodes = 0, angry = 0, most = 0, time = 0, wrecks = 0, bodies = 0, wall = 99, angryCars = 0, dumbCars = 0, cars = 0;
  for (let seed = 1; seed <= 3; seed++) {
    const { road, car, t } = scene(map, seed, {});
    t.density = 0.9; t.setEnabled(true, car);
    const pace = map === 'tokyo' ? 20 : 38;
    for (let n = 0; n < 120 * 150; n++) {
      if (map === 'tokyo' && car.pose.s > road.finish - 100) { car.pose.s = 300; t.setEnabled(true, car); }
      // the player glides through on a lane, seen by everybody but never touching anyone
      car.u = car.speed = pace; car.pose.s += pace * STEP; car.pose.d = laneCentre(1) + Math.sin(n / 900) * 2; road.ensure(car.pose.s + 1500);
      const were = crash.count; if (process.env.ANGRY) t.density = Number(process.env.ANGRY);
      tick(t, road, car);
      time += STEP; if (t.raged) episodes++; if (t.angry) angry += STEP;
      most = Math.max(most, t.angry); bodies = Math.max(bodies, crash.count);
      if (!were && crash.count) wrecks++;
      if (n % 60) continue;
      for (let i = 0; i < MAX_TRAFFIC; i++) {
        if (!t.live[i]) continue;
        cars++; if (t.dumb[i]) dumbCars++; if (t.rage[i] > 0) angryCars++;
        if (!crash.active[i + 1] && !t.wreck[i]) wall = Math.min(wall, road.edge(t.s[i], t.d[i] < 0 ? -1 : 1) - Math.abs(t.d[i]) - t.halfWid[i]);
      }
    }
  }
  o.diagnostic(`${(time / 60).toFixed(1)} min: ${episodes} rages, somebody angry ${((angry / time) * 100).toFixed(0)}% of the time, at most ${most} at once; ${((angryCars / cars) * 100).toFixed(2)}% of cars angry, ${((dumbCars / cars) * 100).toFixed(1)}% dumb; ${wrecks} crashes, at most ${bodies} cars in one; nearest wall ${wall.toFixed(2)} m`);
  assert.ok(episodes >= 2 && most <= 2 && angry / time < 0.8);
  assert.ok(wall > 0 && bodies <= 5);
});

/** A fight on an empty road. `push`: the player swerves into the angry car whenever it is alongside. */
function fight(map: Map, seed: number, push: boolean, knobs: Partial<typeof K> = {}, damage = 1, level = 2): { mine: number; died: number; shoves: number; hurt: number; seconds: number; after: number; back: number } {
  const { road, car } = scene(map, seed, { rageMany: 0.3, dumbMany: 0, ...knobs });
  const sim = new (Sim as unknown as new (r: Road, c: Car, w: CrashWorld, seed: number) => Sim)(road, car, crash, seed), t = sim.traffic;
  sim.damage = damage; car.forgive = crash.forgive = 1;
  alone(t, car, -25, 1, map === 'tokyo' ? 22 : 34);
  (t as unknown as { enrage(i: number, level: number): boolean }).enrage(0, level);
  const at = { x: 0, z: 0, psi: 0, k: 0 }, out = { mine: 0, died: -1, shoves: 0, hurt: 0, seconds: 0, after: -1, back: 0 }, born = t.born[0], v = map === 'tokyo' ? 24 : 36;
  let was = 0, lay = false;
  car.place(road, car.pose.s, laneCentre(1), v);
  const keys = { steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: true };
  for (let n = 0; n < 120 * 100; n++) {
    // the real car, steered at the angry one whenever that is alongside, else back to its lane
    const me = car.pose, ds = t.s[0] - me.s, dd = t.d[0] - me.d, near = push && t.rage[0] > 0 && !crash.active[1] && Math.abs(ds) < 3.5 && Math.abs(dd) < 4.5;
    const aim = near ? Math.sign(dd) * 2.5 : Math.max(-1.5, Math.min(1.5, laneCentre(1) - me.d)), across = (car.vx * Math.cos(road.at(me.s, at).psi) + car.vz * Math.sin(at.psi));
    keys.steer = Math.max(-1, Math.min(1, (aim - across) * 0.25 + at.k * 40)); keys.throttle = car.u < v ? 0.6 : 0; keys.brake = car.u > v + 3 ? 0.3 : 0;
    if (!push && ds > 0 && Math.abs(dd) < 2.2 && ds - 4.6 < 4 + Math.max(0, car.u - t.speed[0]) * 1.5) { keys.throttle = 0; keys.brake = 1; } // brakes for whoever cuts in, as anybody would
    road.ensure(me.s + 1500); sim.step(keys); if (push) { car.hurt = 0; car.dead = false; } else out.mine = car.hurt;
    for (let i = 1; i < MAX_TRAFFIC; i++) t.live[i] = 0;
    if (inside(t).struck[0] > was) out.shoves++; was = inside(t).struck[0];
    if (crash.active[1]) lay = true; else if (lay && t.rage[0] > 0) { lay = false; out.back++; }
    out.seconds = n * STEP; out.hurt = t.hurt[0];
    if (t.downed) { out.died = n * STEP; assert.equal(t.rage[0], 0); assert.equal(t.angry, 1); }
    if (out.died >= 0) { if (t.wreck[0] === 3 && out.after < 0) out.after = n * STEP - out.died; if (n * STEP > out.died + 4 || t.born[0] !== born) break; } else if (!t.live[0] || t.rage[0] <= 0) break;
  }
  return out;
}

test('road rage: shoving an angry driver hurts it and finishes it off, its own nudges do not', (o) => {
  let died = 0, shoves = 0, time = 0, wreck = 0, least = 99, most = 0, self = 0, worst = 0, back = 0;
  for (const map of MAPS) for (let seed = 1; seed <= 12; seed++) {
    const r = fight(map, seed, true);
    if (process.env.WHY) console.log(map, seed, JSON.stringify(r));
    if (r.died >= 0) { died++; shoves += r.shoves; time += r.died; least = Math.min(least, r.shoves); most = Math.max(most, r.shoves); if (r.after >= 0) wreck++; } else assert.ok(r.shoves < 5, 'nobody takes five shoves'); back += r.back;
    const calm = fight(map, seed, false);
    if (calm.died >= 0) self++; worst = Math.max(worst, calm.hurt);
    const safe = fight(map, seed, true, {}, 0); assert.equal(safe.hurt, 0, 'damage 0 means nobody breaks');
  }
  o.diagnostic(`finished off in ${died} of 24 fights (the others gave up or the road ended first), after ${(shoves / died).toFixed(1)} shoves (${least} to ${most}) and ${(time / died).toFixed(0)} s on average, ${wreck} stayed as wrecks, ${back} times it got knocked loose and came back; left alone it broke ${self} times, worst own damage ${worst.toFixed(2)}`);
  assert.ok(died >= 15 && wreck === died && shoves / died >= 3 && self === 0);
});

for (const map of MAPS) test(`${map}: a knock or your own crash does not shake an angry driver off`, (o) => {
  let kept = 0, chase = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const { road, car, t } = scene(map, seed, { rageMany: 0.3, dumbMany: 0 });
    alone(t, car, -25, 1, 24); (t as unknown as { enrage(i: number, level: number): boolean }).enrage(0, 2);
    let knocked = false, stopped = 0, v = 24;
    for (let n = 0; n < 120 * 40; n++) {
      const time = n * STEP; // it gets knocked loose at 8 s; the player stands still from 18 to 24 s
      v = Math.max(0, Math.min(24, v + (time > 18 && time < 24 ? -9 : 5) * STEP));
      move(road, car, v, laneCentre(1)); crash.begin();
      if (!knocked && time > 8) { knocked = true; t.wake(0, road); }
      t.step(road, car); crash.step(road, car.pose.s);
      for (let i = 1; i < MAX_TRAFFIC; i++) t.live[i] = 0;
      if (v < 1) { stopped++; assert.ok(!(Math.abs(t.s[0] - car.pose.s) < t.halfLen[0] + HALF_LENGTH && Math.abs(t.d[0] - car.pose.d) < t.halfWid[0] + HALF_BODY), 'never runs you over while you stand'); }
      car.wantsCrash = false;
    }
    assert.ok(stopped > 200);
    if (t.live[0] && t.rage[0] > 0) kept++;
    if (Math.abs(t.s[0] - car.pose.s) < 40) chase++;
  }
  o.diagnostic(`still angry in ${kept} of 8, back within 40 m in ${chase} of 8`);
  assert.ok(kept === 8 && chase === 8);
});

test('road rage has levels: annoyed never touches you, a psycho rams you again and again, and you can still get away', (o) => {
  const hits = [0, 0, 0, 0], secs = [0, 0, 0, 0], ram = [0, 0, 0, 0]; let push = 0, squeezes = 0, slow = 0, lost = 0, broke = 0, died = 0, shoves = 0, yourHurt = 0;
  for (const map of MAPS) for (let seed = 1; seed <= 10; seed++) {
    const pace = map === 'tokyo' ? 24 : 36;
    for (const level of [1, 2, 3]) {
      const r = duel(map, seed, 0.5, 60, () => pace, 70, level); // drives on and does nothing
      hits[level] += r.hits; ram[level] += r.modes[8]; secs[level] += r.ended > 0 ? r.ended : 60; push = Math.max(push, r.push);
    }
    let from = -1, free = -1; // braking while it sits beside you still gets you out
    duel(map, seed, 0.5, 60, (time, t, car) => {
      if (from < 0 && t.mode[0] === 4) from = time;
      if (from >= 0 && free < 0 && t.s[0] - car.pose.s > t.halfLen[0] + HALF_LENGTH) free = time;
      return from >= 0 && time > from + 0.5 && free < 0 ? 8 : pace;
    }, 70, 3);
    if (from >= 0) { squeezes++; if (free < 0 || free - from > 3) slow++; }
    const run = duel('highway', seed, 0.5, 60, () => 85, 70, 3); if (run.ended > 0 && run.ended < 35) lost++;
    const calm = fight(map, seed, false, {}, 1, 3); if (calm.died >= 0) broke++; yourHurt = Math.max(yourHurt, calm.mine);
    const f = fight(map, seed, true, {}, 1, 3); if (f.died >= 0) { died++; shoves += f.shoves; }
  }
  o.diagnostic(`bumps per minute: annoyed ${(hits[1] / secs[1] * 60).toFixed(1)}, angry ${(hits[2] / secs[2] * 60).toFixed(1)}, psycho ${(hits[3] / secs[3] * 60).toFixed(1)}; hardest speed change ${push.toFixed(1)} m/s2; psycho: ${squeezes} side attacks, ${slow} you could not brake out of, outrun ${lost} of 20, wrecked itself in ${broke} of 20 fights, you took at most ${(yourHurt * 100).toFixed(0)}% damage from one, shoved to death ${died} of 20 after ${(shoves / died).toFixed(1)} shoves`);
  assert.equal(hits[1], 0); assert.equal(ram[1] + ram[2], 0);
  assert.ok(hits[3] / secs[3] * 60 > 6 && hits[3] > hits[2] * 1.5);
  assert.ok(push < K.hardestBrake + 0.1 && slow === 0 && lost === 20 && yourHurt < 0.6 && broke <= 3 && died >= 10);
});

test('road rage: only a car with the sign gets angry, and it always does when you bump it', () => {
  let wild = 0;
  for (let seed = 1; seed <= 12; seed++) for (const sign of [0, 1]) {
    const { road, car } = scene('highway', seed, { dumbMany: 0 });
    const sim = new (Sim as unknown as new (r: Road, c: Car, w: CrashWorld, seed: number) => Sim)(road, car, crash, seed), t = sim.traffic; car.forgive = crash.forgive = 1;
    alone(t, car, 6.5, 1, 30); (t.hot as Uint8Array)[0] = sign; car.place(road, car.pose.s, laneCentre(1), 33); let mad = false;
    for (let n = 0; n < 120 * 4; n++) { road.ensure(car.pose.s + 1500); sim.step({ steer: 0, throttle: 0.2, brake: 0, handbrake: 0, analog: true }); for (let i = 1; i < MAX_TRAFFIC; i++) t.live[i] = 0; if (t.raged) mad = true; }
    assert.equal(mad, sign === 1, `sign ${sign}, seed ${seed}`); if (mad) wild++;
  }
  assert.equal(wild, 12);
});

for (const map of MAPS) test(`${map}: stop, and an angry driver takes a run-up and rams you flat out; drive off in time and it misses`, (o) => {
  let slow = 99, late = 0, me = 0, it = 0, n0 = 0, missed = 0;
  for (const start of [-12, 15, -80]) for (let seed = 1; seed <= 5; seed++) for (const flee of [false, true]) {
    const { road, car } = scene(map, seed, { dumbMany: 0 });
    const sim = new (Sim as unknown as new (r: Road, c: Car, w: CrashWorld, seed: number) => Sim)(road, car, crash, seed), t = sim.traffic; car.forgive = crash.forgive = 1;
    alone(t, car, start, 1, 0); car.place(road, car.pose.s + 150, laneCentre(1), 0); t.s[0] = t.ps[0] = car.pose.s + start; (t as unknown as { enrage(i: number, level: number): boolean }).enrage(0, 2);
    const keys = { steer: 0, throttle: 0, brake: 0, handbrake: 0, analog: true }; let hit = 0, v = 0, a = 1, b = 1;
    for (let n = 0; n < 120 * 26 && !(hit && n * STEP > hit + 4); n++) {
      if (flee && t.mode[0] === 10 && t.s[0] - car.pose.s > -60) { keys.throttle = 1; keys.steer = car.pose.d < laneCentre(1) + 2.2 && car.u > 3 ? 0.35 : -car.pose.yaw * 0; }
      road.ensure(car.pose.s + 1500); sim.step(keys); for (let i = 1; i < MAX_TRAFFIC; i++) t.live[i] = 0;
      if (t.boom && !hit) hit = n * STEP; if (!hit) v = t.speed[0];
      if (crash.active[0]) a = Math.min(a, crash.upright[0]); if (crash.active[1]) b = Math.min(b, crash.upright[1]);
    }
    if (flee) { if (!hit) missed++; continue; }
    n0++; assert.ok(hit > 0, `start ${start}, seed ${seed}: never came`); slow = Math.min(slow, v); late = Math.max(late, hit); if (a < 0) me++; if (b < 0) it++;
  }
  o.diagnostic(`${n0} charges, all landed: slowest ${(slow * 2.237).toFixed(0)} mph, at most ${late.toFixed(1)} s after you stop; you went over ${me} times, it ${it} times; driving off beat ${missed} of 15`);
  assert.ok(slow > 30 && late < 18 && me >= 2 && me < n0 * 0.8 && it >= 4 && missed >= 3);
});

test('a finished car does not ride along on your nose', () => {
  for (const dv of [5, 11, 22]) for (const off of [-0.8, 0, 0.8]) {
    const { road, car } = scene('highway', 3, { dumbMany: 0 });
    const sim = new (Sim as unknown as new (r: Road, c: Car, w: CrashWorld, seed: number) => Sim)(road, car, crash, 3), t = sim.traffic; car.forgive = crash.forgive = 1;
    alone(t, car, 12, 1, 28); t.d[0] = t.pd[0] = laneCentre(1) + off; car.place(road, car.pose.s, laneCentre(1), 28 + dv); t.hurt[0] = 0.95; let ride = 0;
    for (let n = 0; n < 120 * 8; n++) { road.ensure(car.pose.s + 1500); sim.step({ steer: 0, throttle: 0.3, brake: 0, handbrake: 0, analog: true }); for (let i = 1; i < MAX_TRAFFIC; i++) t.live[i] = 0; const ds = t.s[0] - car.pose.s; if (crash.active[1] && ds > 0 && ds < 5.2 && Math.abs(t.d[0] - car.pose.d) < 1.5) ride += STEP; }
    assert.ok(ride < 2.2, `+${dv} m/s, ${off} m off: ${ride.toFixed(1)} s on the nose`);
  }
});

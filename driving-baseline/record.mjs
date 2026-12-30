// Records how today's browser game drives, straight from its own car code, which is only read, never changed.
//   git archive ef5d8429613a99c83a5fdad1ae4d0170b7b2425c src | tar -x -C /some/empty/folder      (in the game's repo)
//   node driving-baseline/record.mjs /some/empty/folder <output folder>
// Same keys at the same moments, 120 steps a second, no clock and no chance involved: every run gives the same files.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
const [from, to] = process.argv.slice(2).map((p) => resolve(p));
const { Car, STEP } = await import(`${from}/src/sim/car.ts`);
const { SPECS } = await import(`${from}/src/sim/params.ts`);
const { STOCK } = await import(`${from}/src/garage/stock.ts`);
const { Road } = await import(`${from}/src/sim/road.ts`);
const MPH = 2.236936;
const on = (t, a, b) => (t >= a && t < b ? 1 : 0);
// name, seconds, start speed in mph, keys at time t, where: a straight road or an endless open plane
const TESTS = [
  ['full-throttle', 90, 0, () => ({ throttle: 1 }), 'road'],                       // 0 to 60, 0 to 100, top speed
  ['nitro-from-standstill', 30, 0, () => ({ throttle: 1, nitro: 1 }), 'road'],
  ['nitro-from-60', 15, 60, (t) => ({ throttle: 1, nitro: on(t, 1, 15) }), 'road'],
  ['brake-100-to-0', 8, 100, (t) => ({ brake: on(t, 0.5, 8) }), 'road'],
  ...[30, 70, 100, 130].map((v) => [`steer-${v}`, 5, v, (t) => ({ throttle: 0.4, steer: on(t, 1, 3) }), 'open']),
  ['lane-change-100', 6, 100, (t) => ({ throttle: 0.5, steer: on(t, 1, 1.5) - on(t, 1.5, 2) }), 'road'],
  ['handbrake-turn', 8, 55, (t) => ({ steer: on(t, 0.5, 3), handbrake: on(t, 1, 1.8), throttle: on(t, 2, 8) }), 'open'],
  ['held-drift', 12, 70, (t) => ({ throttle: 1, steer: on(t, 0.5, 9), drift: on(t, 1, 9) }), 'open'],
];
const COLUMNS = 'time_s,x_m,z_m,heading_rad,travel_direction_rad,speed_mps,speed_mph,turning_rate_radps,gear,engine_rpm,slide_angle_rad,along_m,across_m,steer_key,throttle_key,brake_key,handbrake_key,drift_key,nitro_key';
mkdirSync(to, { recursive: true });
const sums = [], table = [];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
for (const id of ['grip', 'drift', 'cop', 'copdrift']) {
  const row = { id };
  for (const [name, seconds, mph, drive, where] of TESTS) {
    const road = where === 'road' ? new Road(1, true) : null, car = new Car(SPECS[id], { ...STOCK[id] });
    car.canCrash = false; car.forgive = 1;
    car.place(road, 100, 0, mph / MPH);
    const lines = [COLUMNS], n = Math.round(seconds / STEP), p = car.pose, start = { x: p.x, z: p.z, yaw: p.yaw };
    let direction = p.yaw, first = {}, top = 0, slideMost = 0, turnMost = 0, stop = null, brakeFrom = null, sideMost = 0, drifting = 0;
    const put = (i, c) => lines.push([i * STEP, p.x, p.z, p.yaw, direction, car.speed, car.speed * MPH, car.yawRate, car.gear, car.rpm, car.beta, p.s, p.d, c.steer, c.throttle, c.brake, c.handbrake, c.drift, c.nitro].join(','));
    const none = { steer: 0, throttle: 0, brake: 0, handbrake: 0, drift: 0, nitro: 0, analog: false };
    put(0, none);
    for (let i = 0; i < n; i++) {
      const t = i * STEP, c = { ...none, ...drive(t) }, x = p.x, z = p.z;
      road?.ensure(p.s + 1500);
      if (c.brake && !brakeFrom) brakeFrom = { x, z, t };
      car.step(c, road);
      if (Math.hypot(p.x - x, p.z - z) > 1e-6) direction = Math.atan2(p.x - x, -(p.z - z));
      put(i + 1, c);
      const v = car.speed * MPH, at = (i + 1) * STEP;
      for (const goal of [60, 100]) if (mph < goal && v >= goal && !first[goal]) first[goal] = at;
      top = Math.max(top, v); slideMost = Math.max(slideMost, Math.abs(car.beta)); turnMost = Math.max(turnMost, Math.abs(car.yawRate));
      if (Math.abs(car.beta) > 0.2) drifting += STEP;
      const side = (p.x - start.x) * Math.cos(start.yaw) + (p.z - start.z) * Math.sin(start.yaw); sideMost = Math.abs(side) > Math.abs(sideMost) ? side : sideMost;
      if (brakeFrom && !stop && car.speed < 0.1) stop = { t: at - brakeFrom.t, m: Math.hypot(p.x - brakeFrom.x, p.z - brakeFrom.z) };
    }
    const text = lines.join('\n') + '\n', file = `${id}-${name}.csv`;
    if (/NaN|Infinity|undefined/.test(text)) throw new Error(`${file}: a number is missing`);
    writeFileSync(`${to}/${file}.gz`, gzipSync(text, { level: 9 }));
    sums.push(`${createHash('sha256').update(text).digest('hex')}  ${file}`);
    const deg = (a) => (a * 180 / Math.PI).toFixed(1);
    if (name === 'full-throttle') { row['0-60 s'] = first[60]?.toFixed(2); row['0-100 s'] = first[100]?.toFixed(2); row['top mph'] = top.toFixed(1); row['mph gained in last 10 s'] = (car.speed * MPH - +lines[lines.length - 1 - 1200].split(',')[6]).toFixed(2); }
    if (name === 'nitro-from-standstill') { row['nitro 0-60 s'] = first[60]?.toFixed(2); row['nitro 0-100 s'] = first[100]?.toFixed(2); }
    if (name === 'nitro-from-60') row['nitro 60-100 s'] = first[100] ? (first[100] - 1).toFixed(2) : '-';
    if (name === 'brake-100-to-0') { row['100-0 s'] = stop?.t.toFixed(2); row['100-0 m'] = stop?.m.toFixed(1); }
    if (name.startsWith('steer-')) row[`${name} most deg/s`] = deg(turnMost);
    if (name === 'lane-change-100') { row['lane change m'] = sideMost.toFixed(2); row['lane change left over deg'] = deg(wrap(p.yaw - start.yaw)); }
    if (name === 'handbrake-turn') row['handbrake slide deg'] = deg(slideMost);
    if (name === 'held-drift') { row['drift slide deg'] = deg(slideMost); row['seconds sliding'] = drifting.toFixed(1); }
  }
  table.push(row);
}
writeFileSync(`${to}/SHA256.txt`, sums.join('\n') + '\n');
const keys = Object.keys(table[0]).slice(1);
const md = ['| | ' + table.map((r) => r.id).join(' | ') + ' |', '|---|' + table.map(() => '---|').join(''), ...keys.map((k) => `| ${k} | ` + table.map((r) => r[k] ?? '-').join(' | ') + ' |')].join('\n');
writeFileSync(`${to}/summary.md`, md + '\n');
console.log(md, `\n${sums.length} files, ${Math.round(1 / STEP)} steps a second`);

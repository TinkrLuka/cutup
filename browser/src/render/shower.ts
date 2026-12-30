import * as THREE from 'three/webgpu';
import { Weather, type Mode } from '../sim/weather.ts';
import { Puddles } from '../world/puddles.ts';
import { grime, night } from '../world/night.ts';
import { wet } from '../world/surface.ts';
import type { Road, RoadPoint } from '../sim/road.ts';
import type { Endless } from '../sim/endless.ts';
import type { Car } from '../sim/car.ts';
import type { Traffic } from '../sim/traffic.ts';
import { Rain, Splash } from './rain.ts';

const NEXT: Record<Mode, Mode> = { auto: 'on', on: 'off', off: 'auto' };
export const RAIN_WORDS: Record<Mode, string> = { auto: 'Now and then', on: 'On', off: 'Off' };
/** tyres of others that may throw water in one picture */
const OTHERS = 6;

/** Rain on the night map: the drops, the water on the road, and what tyres throw up from it. */
export class Shower {
  /** a slow computer: fewer other cars throw water */
  few = false;
  readonly weather = new Weather((Math.random() * 1e9) | 0);
  readonly rain = new Rain(); readonly splash = new Splash();
  private puddles = new Puddles(grime.wear);
  private spot: RoadPoint = { x: 0, z: 0, psi: 0, k: 0 }; private was = new Float32Array(4); private owed = new Float32Array(4); private turn = 0;
  private road: Road; private endless: Endless | null;
  constructor(road: Road) {
    this.road = road; this.endless = 'chain' in road ? road as unknown as Endless : null;
    const query = new URLSearchParams(location.search), ask = query.get('rain') ?? (query.has('test') ? '0' : null); // tests: dry unless asked
    if (ask !== null) { this.weather.mode = ask === '0' ? 'off' : 'on'; if (ask !== '0') for (let i = 0; i < 600; i++) this.weather.step(0.1); }
  }
  next(): Mode { return this.weather.mode = NEXT[this.weather.mode]; }

  /** 1 where the sky is open, 0 inside a tunnel */
  private open(s: number): number {
    const hole = this.endless?.tunnel(s); if (!hole) return 1;
    return 1 - Math.max(0, Math.min(1, (s - hole[0] + 4) / 8)) * Math.max(0, Math.min(1, (hole[1] - s + 4) / 8));
  }
  /** a covered stretch of street keeps the drops off, but its road stays as wet as it is drawn */
  private roofed(s: number): boolean { const p = this.endless?.on(s), roof = p?.part.plan.street?.roof; return !!roof?.some((r) => s > p!.s0 + r[0] && s < p!.s0 + r[1]); }
  private depth(s: number, d: number): number { const open = this.open(s); return this.puddles.depth(s, d, open < 1 ? Math.min(this.weather.wet, 0.82) * (1 - open) + this.weather.wet * open : this.weather.wet); }

  /** camera: still in the flat world the cars live in. ox, oz: what is taken off all places there */
  update(dt: number, camera: THREE.Camera, car: Car, traffic: Traffic, at: number, ox: number, oz: number, tumbling: boolean): void {
    this.weather.step(dt); wet.value = this.weather.wet; const snow = night.snow.value; night.rain.value = snow ? 0 : this.weather.rain; this.rain.snow.value = snow; car.slick = snow ? 0.86 : 1;
    const c = camera.position, lamp = this.endless?.on(at).part.plan.lamp;
    if (lamp) { // the lamps' own colour, a little toward white
      this.rain.tone.value.setRGB(0.2 + lamp[0] * 0.22, 0.21 + lamp[1] * 0.22, 0.24 + lamp[2] * 0.22); this.splash.tone.value.setRGB(0.1 + lamp[0] * 0.34, 0.1 + lamp[1] * 0.34, 0.12 + lamp[2] * 0.34); }
    this.rain.update(this.roofed(at - 6) ? 0 : (snow ? 0.85 : this.weather.rain) * this.open(at - 6), c, ox, oz, dt);
    if (dt > 0) { if (!tumbling) this.mine(dt, car); this.others(dt, traffic, at); }
    this.splash.update(dt, c, ox, oz);
  }

  private mine(dt: number, car: Car): void {
    const p = this.road.at(car.pose.s, this.spot), sn = Math.sin(p.psi), cs = Math.cos(p.psi), v = car.speed;
    for (let i = 0; i < 4; i++) {
      const dx = car.wheelX[i] - car.pose.x, dz = car.wheelZ[i] - car.pose.z, deep = this.depth(car.pose.s + dx * sn - dz * cs, car.pose.d + dx * cs + dz * sn);
      const hit = deep - this.was[i]; this.was[i] += (deep - this.was[i]) * Math.min(1, dt * 14);
      if (v < 4 || deep < 0.12) { this.owed[i] = 0; continue; }
      this.owed[i] = Math.min(9, this.owed[i] + dt * deep * Math.min(110, v * 3) * (i < 2 ? 1 : 0.65) + (hit > 0.25 ? hit * 5 * dt * 60 : 0));
      for (; this.owed[i] >= 1; this.owed[i]--) this.throw(car.wheelX[i], car.wheelZ[i], car.vx, car.vz, cs, sn, i % 2 ? 1 : -1, v, deep, this.gap(car.pose.s, car.pose.d + dx * cs + dz * sn, i % 2 ? 1 : -1));
    }
  }
  private others(dt: number, t: Traffic, at: number): void {
    let left = this.few ? OTHERS >> 1 : OTHERS; const n = t.live.length;
    for (let k = 0; k < n && left > 0; k++) {
      const i = (k + this.turn) % n, ds = t.s[i] - at; if (!t.live[i] || ds < -9 || ds > 55 || t.speed[i] < 8) continue;
      const side = Math.random() < 0.5 ? -1 : 1, s = t.s[i] + (Math.random() < 0.5 ? 0.6 : -0.6) * t.halfLen[i], d = t.d[i] + side * (t.halfWid[i] - 0.12), deep = this.depth(s, d);
      if (deep < 0.2 || Math.random() > deep * dt * 75) continue;
      left--; const p = this.road.at(s, this.spot), cs = Math.cos(p.psi), sn = Math.sin(p.psi), off = d;
      this.throw(p.x + cs * off, p.z + sn * off, sn * t.speed[i], -cs * t.speed[i], cs, sn, side, t.speed[i], deep, this.gap(s, d, side));
    }
    this.turn = (this.turn + 7) % n;
  }
  /** metres to the wall on that side: water does not fly through it */
  private gap(s: number, d: number, side: number): number { return Math.max(0.1, this.road.edge(s, side) - d * side - 0.45); }
  /** one blob of water off a tyre: outward and up, carried along by the car */
  private throw(x: number, z: number, vx: number, vz: number, cs: number, sn: number, side: number, v: number, deep: number, gap: number): void {
    const r = Math.random(), out = side * Math.min((1.2 + r * Math.min(8, v * 0.2)) * (0.6 + deep * 0.6), gap * 1.9), up = 1 + (1 - r * 0.4) * Math.random() * Math.min(5.6, v * 0.14) * (0.5 + deep * 0.6), drag = 0.5 + Math.random() * 0.3;
    this.splash.add(x + cs * side * 0.12, 0.05, z + sn * side * 0.12, vx * drag + cs * out, up, vz * drag + sn * out, 0.34 + Math.random() * 0.5 * (0.6 + deep * 0.5));
  }
}

import * as THREE from 'three/webgpu';
import { caught, caughtSoft, streetSize } from '../render/rx7Coat.ts';
import { Fn, abs, renderOutput, float, screenCoordinate, step, uniform, instancedBufferAttribute, length, mix, normalWorldGeometry, pass, positionWorld, cameraPosition, exp, screenUV, sin, smoothstep, texture, time, uv, vec2, vec3, vec4, fract, dot, attribute } from 'three/tsl';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import type { Traffic } from '../sim/traffic.ts';
import type { Route } from '../sim/route.ts';
import type { Pose } from '../sim/car.ts';
import { buildCity, type City } from './city.ts';
import { HAZE, LAMP, MAX_CARS, grime, hazed, loadMaps, map4, mapsReady, night, type N } from './night.ts';
import { Mirror } from './mirror.ts';
import { Shape } from './shape.ts';
import { asphalt, concrete, glow, metal } from './surface.ts';
import { Rng } from '../sim/rng.ts';
import { signs, spot, type SignSheet } from './signs.ts';

const SMOOTH = Number(new URLSearchParams(location.search).get('aa') ?? 0);
const TOP = 0.98; // concrete part of the side wall
const STEEL = [0.3, 0.31, 0.31, 0.5], DARK = [0.06, 0.062, 0.065, 0.4];
const lampOf = (k: number): number[] => { const v = Math.floor(k / 5) * 0.618 + 0.31, g = v - Math.floor(v); return g > 0.74 ? [0.84, 1, 0.94] : g < 0.34 ? [1, 0.53, 0.19] : [1, 0.8, 0.58]; };
const dotOf = (i: number): number => { const g = i * 0.618 - Math.floor(i * 0.618); return g < 0.11 ? 0 : g * 0.9 + 0.35; };

/** The Tokyo night map: everything you see except the cars. */
export class Tokyo {
  readonly group = new THREE.Group();
  readonly mirror = new Mirror();
  /** what the paint of the player's car reflects, redrawn a side or two every frame */
  readonly cube = new THREE.CubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  readonly city: City;
  /** the four nearest street lamps, standing where the real ones stand, and the headlamps of the car behind */
  readonly lights: THREE.PointLight[];
  private tail = { who: -1, power: 0 };
  private route: Route; private shape: Shape;
  private sheet: SignSheet = signs();
  private wetRoad!: THREE.Mesh; private plainRoad!: THREE.Mesh;
  private faces = new THREE.CubeCamera(0.3, 900, this.cube);
  private way = new THREE.Vector3(); private seenFrom = new THREE.Vector3(); private face = 0; private turn = false; private filled = false;
  private on = new THREE.Vector3(); private up = new THREE.Vector3();
  private post: THREE.RenderPipeline | null = null;
  private halos!: THREE.Sprite;
  mirrorScale = 0.55;
  /** left out of the picture in the wet road */
  readonly mirrorLess: THREE.Object3D[] = [];
  /** share of a frame the shutter is open; 0 switches the speed blur off */
  readonly shutter = uniform(0.5);
  private before = uniform(new THREE.Matrix4()); private toCar = uniform(new THREE.Matrix4());
  private wasView = new THREE.Matrix4(); private nowView = new THREE.Matrix4(); private fresh = true;
  cubeFaces = 1;
  /** tests: skip blur, glow and film response */
  plain = false;

  constructor(route: Route, scene: THREE.Scene) {
    this.route = route; this.shape = new Shape(route);
    loadMaps();
    this.lights = [0, 1, 2, 3, 4].map(() => { const l = new THREE.PointLight(0xffffff, 0, 0, 2); scene.add(l); return l; });
    this.city = buildCity(route, this.sheet);
    // near things first, so what they cover is never worked out
    this.city.group.children.forEach((o) => { o.renderOrder = -1; });
    this.group.add(this.city.group);
    this.roads(); this.walls(); this.lamps(); this.gantries();
    this.group.matrixAutoUpdate = false;
    scene.add(this.group);
    // low cloud lit from below by the city: brown at the horizon, almost black above
    const y: N = normalWorldGeometry.y, x: N = normalWorldGeometry.x, z: N = normalWorldGeometry.z;
    const patchy: N = sin(x.mul(5).add(z.mul(3))).mul(sin(z.mul(7).sub(x.mul(2)).add(y.mul(9)))).mul(0.12).add(1);
    const roof: N = vec2(x, z).div(y.max(0.05).add(0.12)), cloud: N = map4(grime.wear, roof.mul(0.11)).y.mul(0.65).add(map4(grime.wear, roof.mul(0.31).add(0.4)).z.mul(0.35));
    scene.backgroundNode = mix(vec3(0.05, 0.037, 0.036), vec3(0.0065, 0.0075, 0.0135), smoothstep(-0.02, 0.36, y)).mul(patchy).add(mix(vec3(0.036, 0.024, 0.019), vec3(0.012, 0.01, 0.011), smoothstep(0, 0.7, y)).mul(smoothstep(0.38, 0.8, cloud)).mul(smoothstep(-0.02, 0.1, y)));
  }
  /** world position of a place on the road */
  spot(p: number[]): number[] { return this.shape.world(p[0], p[1], p[2]); }
  ready(): Promise<unknown> { return mapsReady(); }

  private keep(m: THREE.Mesh, order = 0): THREE.Mesh { m.renderOrder = order; this.group.add(m); return m; }

  private roads(): void {
    const { route } = this, s = new Shape(route), end = route.length;
    s.sweep(0, end, 1.5, (at) => { const w = route.edge(at); return [[-w, 0], [-w / 3, 0], [w / 3, 0], [w, 0]]; });
    this.wetRoad = this.keep(s.mesh(asphalt(this.mirror)), -3); this.mirrorLess.push(this.wetRoad);
    const plain = new THREE.MeshBasicNodeMaterial();
    plain.colorNode = hazed(vec3(0.035, 0.033, 0.03)) as N;
    this.plainRoad = this.keep(new THREE.Mesh(this.wetRoad.geometry, plain));
    this.plainRoad.matrixAutoUpdate = false; this.plainRoad.visible = false;
    // the ground far below
    const g = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial());
    (g.material as THREE.MeshBasicNodeMaterial).colorNode = Fn(() => {
      const p: N = positionWorld.xz, q: N = vec2(p.x.mul(0.94).add(p.y.mul(0.34)), p.y.mul(0.94).sub(p.x.mul(0.34)));
      const line = (v: N, gap: number, w: number): N => smoothstep(w, w * 0.35, v.div(gap).fract().sub(0.5).abs().mul(gap));
      const road: N = line(q.x, 46, 7).max(line(q.y, 46, 7)), wide: N = line(q.x, 230, 13);
      const pools: N = sin(q.x.mul(0.21)).mul(sin(q.y.mul(0.21))).mul(0.5).add(0.6);
      return hazed(vec3(0.012, 0.0105, 0.01).add(vec3(0.115, 0.078, 0.046).mul(road).mul(pools)).add(vec3(0.16, 0.13, 0.1).mul(wide)));
    })() as N;
    g.position.y = -0.12;
    this.group.add(g);
  }

  private walls(): void {
    const { route } = this, c = new Shape(route), m = new Shape(route), l = new Shape(route), from = route.parts.gate[0] + 40, to = route.parts.city[0] - 20;
    const w = (s: number): number => route.edge(s);
    c.sweep(from, to, 1.5, (s) => [[w(s), 0], [w(s) + 0.015, 0.22], [w(s) + 0.09, TOP], [w(s) + 0.33, TOP], [w(s) + 0.36, -1.1]]);
    c.sweep(from, to, 1.5, (s) => [[-w(s) - 0.36, -1.1], [-w(s) - 0.33, TOP], [-w(s) - 0.09, TOP], [-w(s) - 0.015, 0.22], [-w(s), 0]]);
    c.sweep(from, to, 3, (s) => [[w(s) + 0.36, -1.1], [w(s) - 1.8, -1.35], [w(s) - 2.4, -2.9], [-w(s) + 2.4, -2.9], [-w(s) + 1.8, -1.35], [-w(s) - 0.36, -1.1]]);
    // low walls along the streets, for now
    for (const [a, b] of [[0, from], [to, route.length]]) for (const k of [-1, 1]) c.sweep(a, b, 1.5, (s) => k > 0 ? [[w(s), 0], [w(s), 0.5], [w(s) + 0.2, 0.5]] : [[-w(s) - 0.2, 0.5], [-w(s), 0.5], [-w(s), 0]]);
    // steel handrail on top of the right wall: posts and two pipes
    for (let s = from; s < to; s += 2) {
      m.box(s, w(s) + 0.21, TOP, 0.07, 0.09, 0.36, STEEL);
      m.box(s, w(s) + 0.21, TOP, 0.2, 0.2, 0.015, STEEL);
      const e = Math.min(to, s + 2);
      for (const h of [0.17, 0.34]) m.pipe([s, w(s) + 0.21, TOP + h], [e, w(e) + 0.21, TOP + h], h > 0.3 ? 0.045 : 0.03, undefined, 7, STEEL);
      // little lamps that draw the bend, as in the photo
      l.box(s + 1, w(s + 1) + 0.075, TOP - 0.13, 0.17, 0.02, 0.06, [0.66, 0.84, 1, 13 * dotOf(Math.round((s - from) / 2))]);
      m.box(s + 1, w(s + 1) + 0.085, TOP - 0.15, 0.17, 0.03, 0.075, DARK);
    }
    // sound wall on the left: grey steel sheets with ribs between posts, in long pieces
    for (let s = route.parts.highway[0]; s < to; s += 4) {
      const piece = Math.floor(s / 68) % 3;
      const base = -w(s) - 0.21;
      if (piece !== 0) {
        m.box(s, base, TOP, 0.12, 0.16, 2.05, STEEL);
        for (let h = 0; h < 4; h++) m.sweep(s + 0.06, s + 3.94, 1.94, (at) => { const d = -w(at) - 0.21, y = TOP + 0.03 + h * 0.5; return [[d - 0.04, y + 0.5], [d + 0.045, y + 0.47], [d + 0.045, y + 0.36], [d + 0.02, y + 0.33], [d + 0.045, y + 0.3], [d + 0.045, y + 0.19], [d + 0.02, y + 0.16], [d + 0.045, y + 0.13], [d + 0.045, y + 0.02], [d, y]]; }, [0.27, 0.28, 0.285, 0.12]);
      } else {
        m.box(s, base, TOP, 0.07, 0.09, 0.36, STEEL); m.box(s + 2, base, TOP, 0.07, 0.09, 0.36, STEEL);
        for (const h of [0.17, 0.34]) m.pipe([s, base, TOP + h], [s + 4, -w(s + 4) - 0.21, TOP + h], h > 0.3 ? 0.045 : 0.03, undefined, 7, STEEL);
      }
    }
    // drains in the gutter, cable pipes and boxes on the wall, legs under the deck
    for (let s = from + 7; s < to; s += 20) for (const k of [-1, 1]) m.box(s, k * (w(s) - 0.26), 0.004, 0.6, 0.32, 0.006, [0.05, 0.05, 0.05, 0.6]);
    for (let s = from; s < to; s += 6) m.pipe([s, w(s) + 0.05, 0.6], [s + 6, w(s + 6) + 0.05, 0.6], 0.028, undefined, 6, [0.2, 0.2, 0.19, 0.2]);
    for (let s = from + 15; s < to; s += 41) {
      m.box(s, w(s) - 0.02, 0.42, 0.45, 0.16, 0.42, [0.33, 0.34, 0.33, 0.2]);
      const h = route.height(s); if (h > 5) { c.box(s, 0, -h, 2.2, 3.4, h - 3.6); c.box(s, 0, -3.9, 2.4, 9.5, 1.1); }
    }
    this.keep(c.mesh(concrete()), -4); this.keep(m.mesh(metal()), -5); this.keep(l.mesh(glow()), -5);
  }

  private lamps(): void {
    const { route } = this, m = new Shape(route), l = new Shape(route), at: number[] = [], tint: number[] = [];
    for (let k = 0; (k + 1) * LAMP.gap < route.length; k++) {
      const s = (k + 0.5) * LAMP.gap, w = route.edge(s), c = lampOf(k), d = -w - 0.2;
      const pole = [0.23, 0.235, 0.23, 0.45];
      m.pipe([s, d, 0.4], [s, d, 7.6], 0.095, 0.07, 9, pole);
      m.box(s, d, 0.35, 0.34, 0.34, 0.05, pole); m.box(s, d + 0.1, 1.5, 0.16, 0.05, 0.42, pole);
      let was: [number, number, number] = [s, d, 7.6];
      for (let i = 1; i <= 6; i++) { const t = i / 6, next: [number, number, number] = [s, d + (-LAMP.reach - 0.35 - d) * (1 - Math.cos(t * Math.PI / 2)), 7.6 + (LAMP.high + 0.08 - 7.6) * Math.sin(t * Math.PI / 2)]; m.pipe(was, next, 0.055, 0.05, 7, pole); was = next; }
      m.box(s, -LAMP.reach, LAMP.high + 0.03, 0.3, 0.78, 0.1, [0.16, 0.165, 0.17, 0.4]);
      l.box(s, -LAMP.reach + 0.02, LAMP.high, 0.22, 0.62, 0.025, [...c, 70]);
      at.push(...m.world(s, -LAMP.reach, LAMP.high - 0.03)); tint.push(...c);
    }
    this.keep(m.mesh(metal())); this.keep(l.mesh(glow()));
    const red: number[][] = this.city.lots.filter((b) => b.h > 62).map((b) => [b.x, b.h + 6, b.z]);
    for (const p of red) { at.push(...p); tint.push(1, 0.03, 0.02); }
    const lampsN = at.length / 3 - red.length, big: number[] = Array.from({ length: at.length / 3 }, (_, i) => i < lampsN ? 5.5 : 9);
    // all the small lights of a city at night: doorways, vending machines, car parks, signs around the corner
    const rnd = new Rng(8), some = [[1, 0.8, 0.55], [1, 0.8, 0.55], [0.8, 0.95, 1], [0.8, 0.95, 1], [0.35, 1, 0.75], [1, 0.45, 0.16], [0.4, 0.6, 1], [1, 0.2, 0.3]];
    for (const b of this.city.lots) for (let i = 0; i < (b.s > 0 ? 2 : 1); i++) {
      const a = b.a + Math.floor(rnd.next() * 4) * Math.PI / 2, c = some[Math.floor(rnd.next() * some.length)], q = rnd.range(-0.45, 0.45), long = Math.abs(Math.cos(a - b.a)) > 0.5 ? b.w : b.l, across = long === b.w ? b.l : b.w;
      at.push(b.x + Math.cos(a) * (long / 2 + 0.7) - Math.sin(a) * across * q, b.s > 0 ? rnd.range(2, Math.max(3, Math.min(b.h, route.height(b.s) - 7))) : rnd.next() < 0.6 ? rnd.range(2, 6) : rnd.range(6, Math.min(b.h, 34)), b.z + Math.sin(a) * (long / 2 + 0.7) + Math.cos(a) * across * q);
      tint.push(...c); big.push(rnd.range(1.4, 3.4));
    }
    const n = at.length / 3;
    // glow in the damp air around every lamp
    const mat = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const put = (a: number[], size: number): N => instancedBufferAttribute(new THREE.InstancedBufferAttribute(new Float32Array(a), size));
    mat.positionNode = put(at, 3); mat.scaleNode = put(big, 1);
    const r: N = length(uv().sub(0.5)).mul(2), colour: N = put(tint, 3);
    const isRed: N = smoothstep(0.1, 0.05, colour.y), wide: N = put(big, 1), small: N = smoothstep(4, 3.9, wide), core: N = exp(r.mul(r).mul(-260)).mul(3).mul(isRed).add(exp(r.mul(r).mul(-420)).mul(9).mul(small));
    const pulse: N = mix(float(1), sin(time.mul(2.6)).mul(0.5).add(0.6), isRed);
    mat.colorNode = vec4(colour.mul(exp(r.mul(-5.5)).mul(0.19).add(core)).mul(smoothstep(1, 0.7, r)).mul(pulse), 1) as N;
    this.halos = new THREE.Sprite(mat as unknown as THREE.SpriteMaterial);
    (this.halos as unknown as { count: number }).count = n;
    this.halos.frustumCulled = false; this.halos.renderOrder = 3;
    this.group.add(this.halos);
  }

  /** soft glow around one lamp of the player's car */
  flare(c: number[]): THREE.Sprite {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), r: N = length(uv().sub(0.5)).mul(2);
    m.colorNode = vec4(vec3(c[0], c[1], c[2]).mul(exp(r.mul(-6)).mul(0.3)).mul(smoothstep(1, 0.6, r)), 1) as N;
    const s = new THREE.Sprite(m as unknown as THREE.SpriteMaterial); s.renderOrder = 4; return s;
  }

  /** Green signs on a steel frame across the road. */
  private gantries(): void {
    const { route } = this, m = new Shape(route), g: number[][] = [];
    const pos: number[] = [], tex: number[] = [], idx: number[] = [];
    [route.parts.highway[0] + 132, route.parts.highway[0] + 470].forEach((s, i) => {
      const w = route.edge(s), grey = [0.3, 0.31, 0.3, 0.3];
      for (const k of [-1, 1]) m.pipe([s, k * (w + 0.75), -1], [s, k * (w + 0.75), 7.9], 0.17, 0.15, 12, grey);
      for (const h of [6.2, 7.7]) for (const o of [0, 0.7]) m.pipe([s + o, -w - 0.9, h], [s + o, w + 0.9, h], 0.07, undefined, 8, grey);
      for (let d = -w; d < w; d += 1.5) { m.pipe([s, d, 6.2], [s, d + 0.75, 7.7], 0.035, undefined, 6, grey); m.pipe([s, d + 0.75, 7.7], [s, d + 1.5, 6.2], 0.035, undefined, 6, grey); m.pipe([s, d, 6.2], [s + 0.7, d, 6.2], 0.03, undefined, 6, grey); }
      const [u, v, a, b] = spot(this.sheet.green[i]), wide = 5.6, high = 2.8, d0 = i ? -3 : 1.4, h0 = 5.55;
      const q = [[-wide / 2, 0], [wide / 2, 0], [wide / 2, high], [-wide / 2, high]].map(([x, y]) => m.world(s - 0.28, d0 + x, h0 + y));
      const o = pos.length / 3; q.forEach((p) => pos.push(...p)); tex.push(u, v + b, u + a, v + b, u + a, v, u, v); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      m.box(s - 0.21, d0, h0 - 0.03, 0.08, wide + 0.06, high + 0.06, [0.2, 0.2, 0.2, 0.2]);
      for (let k = 0; k < 4; k++) { const d = d0 - wide / 2 + (k + 0.5) * wide / 4; m.pipe([s - 0.2, d, h0 - 0.1], [s - 1.1, d, h0 - 0.16], 0.025, undefined, 6, grey); m.box(s - 1.15, d, h0 - 0.2, 0.16, 0.5, 0.1, grey); }
      g.push(q[0]);
    });
    this.keep(m.mesh(metal()));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    const c: N = (texture(this.sheet.texture, uv()) as N).rgb, low: N = attribute('uv', 'vec2');
    mat.colorNode = hazed(c.mul(sin(low.x.mul(100)).mul(0.08).add(0.85))) as N;
    const mesh = new THREE.Mesh(geo, mat); mesh.matrixAutoUpdate = false;
    this.keep(mesh);
  }

  /** Height, slope and tilt of the road under the car, as one placement for everything that drives. */
  frame(flat: THREE.Group, view: Pose, x: number, z: number): void {
    const { route } = this, p = route.at(view.s, { x: 0, z: 0, psi: 0, k: 0 }), sl = route.slope(view.s), b = route.bank(view.s);
    const sn = Math.sin(p.psi), cs = Math.cos(p.psi), y = route.height(view.s) + b * view.d;
    const up = this.up.set(-(sn * sl + cs * b), 1, cs * sl - sn * b).normalize();
    flat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    flat.position.set(-x, 0, -z).applyQuaternion(flat.quaternion).add(this.on.set(x, y, z));
    flat.updateMatrixWorld(true);
  }

  /** Lamps near the car light its body; cars near you light the road. */
  update(view: Pose, traffic: Traffic, brake: boolean, clock: number): void {
    const { route } = this, me = route.at(view.s, { x: 0, z: 0, psi: 0, k: 0 }), cars = night.cars.array as THREE.Vector4[], sizes = night.sizes.array as THREE.Vector4[];
    night.time.value = clock; night.half.value = route.edge(view.s); night.first.value = route.parts.gate[0] + 40;
    cars[0].set(view.s, view.d, view.yaw - me.psi, brake ? 1 : 0.14); sizes[0].set(2.2, 0.92, 1.2, 1);
    let n = 1;
    for (let far = 0; far < 3 && n < MAX_CARS; far++) for (let i = 0; i < traffic.live.length && n < MAX_CARS; i++) {
      const ds = traffic.s[i] - view.s;
      if (!traffic.live[i] || ds < [-12, 45, -60][far] || ds >= [45, 130, -12][far]) continue;
      cars[n].set(traffic.s[i], traffic.d[i], traffic.yaw[i], traffic.braking[i] ? 1 : 0.12);
      sizes[n++].set(traffic.halfLen[i], traffic.halfWid[i], traffic.height[i], 0.85);
    }
    night.count.value = n;
    streetSize.value.set(route.edge(view.s), LAMP.high);
    // seen from the car, in its own flat road axes: along, across, up. World place from the same lamp numbers the road uses
    const base = Math.floor(view.s / LAMP.gap - 0.5), shape = this.shape;
    for (let j = -1; j < 3; j++) {
      const k = base + j, l = this.lights[((k % 4) + 4) % 4], s = (k + 0.5) * LAMP.gap, ds = s - view.s, dd = -LAMP.reach - view.d, h = LAMP.high - 0.8, r = Math.hypot(ds, dd, h), up = h / r;
      if (s < 0 || s > route.length) { l.intensity = 0; continue; }
      const t = Math.min(1, Math.max(0, (up - 0.16) / 0.58)), beam = t * t * (3 - 2 * t) * (1.75 - up * 0.95), c = lampOf(k);
      l.color.setRGB(c[0], c[1], c[2]); l.intensity = 2.3 * LAMP.high ** 2 * beam;
      l.position.fromArray(shape.world(s, -LAMP.reach, LAMP.high)); l.updateMatrixWorld();
    }
    // headlamps of whoever is closest behind light your tail
    let who = -1, near = 26;
    for (let i = 0; i < traffic.live.length; i++) { const gap = view.s - traffic.s[i] - traffic.halfLen[i]; if (traffic.live[i] && gap > 1.5 && gap < near && Math.abs(traffic.d[i] - view.d) < 4.5) { near = gap; who = i; } }
    const f = this.tail, same = who === f.who;
    f.power += ((same && who >= 0 ? 1 : 0) - f.power) * 0.08; if (!same && f.power < 0.03) f.who = who;
    const l = this.lights[4];
    if (f.who >= 0 && traffic.live[f.who]) { l.position.fromArray(shape.world(traffic.s[f.who] + traffic.halfLen[f.who], traffic.d[f.who], 0.7)); l.color.setRGB(1, 0.93, 0.82); l.intensity = 26 * f.power; l.updateMatrixWorld(); } else l.intensity = 0;
  }

  /** Mirror picture, paint reflections, then the frame itself with glow and film response. */
  render(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, hide: THREE.Object3D[]): void {
    // everything is in place by now: work out positions once, not again for each picture
    scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false;
    night.mirrored.value = 1;
    this.mirror.draw(renderer, scene, camera, this.on, this.up, this.mirrorLess, this.mirrorScale);
    const { faces } = this;
    if (faces.coordinateSystem !== renderer.coordinateSystem) { faces.coordinateSystem = renderer.coordinateSystem; faces.updateCoordinateSystem(); }
    hide[0].getWorldPosition(faces.position); faces.position.y += 0.9; faces.updateMatrixWorld(true);
    const shown = hide.map((o) => o.visible); for (const o of hide) o.visible = false;
    this.wetRoad.visible = false; this.plainRoad.visible = true;
    const was = renderer.getRenderTarget();
    this.turn = !this.turn; // one side every other picture: twelve pictures for a full round
    const jumped = !this.filled || faces.position.distanceTo(this.seenFrom) > 12; this.seenFrom.copy(faces.position); // put somewhere else: all sides at once
    if (this.turn || jumped) for (let i = 0; i < (jumped ? 6 : this.cubeFaces); i++) {
      if (this.face === 5) this.filled = true;
      this.face = (this.face + 1) % 6;
      const look = faces.children[this.face].getWorldDirection(this.way), ax = Math.abs(look.x), ay = Math.abs(look.y), az = Math.abs(look.z);
      (caught.array as THREE.Vector3[])[ax > ay && ax > az ? (look.x > 0 ? 0 : 1) : ay > az ? (look.y > 0 ? 2 : 3) : look.z > 0 ? 4 : 5].copy(faces.position);
      const soften = this.face % 3 === 2; this.cube.texture.mipmapsAutoUpdate = soften; // the soft copies twice per round
      if (soften) (caughtSoft.array as THREE.Vector3[]).forEach((v, i) => v.copy((caught.array as THREE.Vector3[])[i]));
      renderer.setRenderTarget(this.cube, this.face);
      renderer.render(scene, faces.children[this.face] as THREE.PerspectiveCamera);
    }
    renderer.setRenderTarget(was);
    night.mirrored.value = 0;
    hide.forEach((o, i) => { o.visible = shown[i]; });
    this.wetRoad.visible = true; this.plainRoad.visible = false;
    // speed blur: where was each spot of the road on the last picture?
    this.nowView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (this.fresh || this.leap(camera)) this.wasView.copy(this.nowView);
    this.fresh = false;
    const back = this.nowView.clone().invert();
    this.before.value.multiplyMatrices(this.wasView, back); this.toCar.value.copy(hide[0].matrixWorld).invert().multiply(back);
    if (this.plain) renderer.render(scene, camera); else this.pipeline(renderer, scene, camera).render();
    this.wasView.copy(this.nowView);
    scene.matrixWorldAutoUpdate = true;
  }

  private last = new THREE.Vector3(); private here = new THREE.Vector3();
  /** the camera was put somewhere else, by a reset for example */
  private leap(camera: THREE.Camera): boolean { this.here.setFromMatrixPosition(camera.matrixWorld); const far = this.here.distanceTo(this.last); this.last.copy(this.here); return far > 6; }

  private pipeline(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): THREE.RenderPipeline {
    if (this.post) return this.post;
    const post = new THREE.RenderPipeline(renderer), view: N = pass(scene, camera, { samples: SMOOTH }), picture: N = view.getTextureNode(), depth: N = view.getTextureNode('depth');
    const halo: N = bloom(picture.min(vec4(30)), 0.3, 0.7, 1.2);
    const film: N = Fn(() => {
      const at: N = screenUV, z: N = depth.sample(at).r, clip: N = vec4(at.x.mul(2).sub(1), float(1).sub(at.y).mul(2).sub(1), z, 1);
      const carAt = (cl: N): N => { const v: N = this.toCar.mul(cl); return v.xyz.div(v.w); }, car: N = carAt(clip).toVar();
      // the car moves along with the camera and stays sharp
      const mine: N = step(abs(car.x), 1.15).mul(step(abs(car.z), 2.45)).mul(step(0.05, car.y)).mul(step(car.y, 1.7));
      const p1: N = this.before.mul(clip), old: N = vec2(p1.x.div(p1.w).mul(0.5).add(0.5), float(0.5).sub(p1.y.div(p1.w).mul(0.5)));
      const move: N = at.sub(old).mul(this.shutter).mul(float(1).sub(mine)).clamp(-0.035, 0.035).toVar();
      const jitter: N = fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
      let sum: N = picture.sample(at).rgb, all: N = float(1);
      for (const i of [-3, -2, -1, 1, 2, 3]) {
        const q: N = at.add(move.mul(float(i).add(jitter).div(6))), cc: N = carAt(vec4(q.x.mul(2).sub(1), float(1).sub(q.y).mul(2).sub(1), depth.sample(q).r, 1)).toVar();
        const ok: N = float(1).sub(step(abs(cc.x), 1.15).mul(step(abs(cc.z), 2.45)).mul(step(0.05, cc.y)).mul(step(cc.y, 1.7))); // do not smear the car onto the road
        sum = sum.add(picture.sample(q).rgb.min(40).mul(ok)); all = all.add(ok);
      }
      const c: N = sum.div(all).add(halo.rgb).toVar();
      const from: N = screenUV.sub(0.5);
      c.mulAssign(float(1).sub(dot(from, from).mul(0.6)));
      const lum: N = dot(c, vec3(0.3, 0.55, 0.15));
      c.assign(mix(vec3(lum), c, 1.13).max(0)); // a little richer
      c.mulAssign(mix(vec3(0.6, 0.78, 0.98), vec3(1.06, 1.0, 0.95), smoothstep(0.004, 0.16, lum))); // shadows cool and deep, lights warm
      const g: N = fract(sin(dot(screenUV.mul(vec2(917.3, 613.7)).add(fract(time.mul(7.13))), vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
      return vec4(c.add(g.mul(c.add(0.004)).mul(0.1)).max(0), 1); // a little sensor noise
    })() as N;
    // edges: smoothed on the finished picture, a fifth of the cost of drawing every edge four times
    post.outputColorTransform = SMOOTH > 0;
    post.outputNode = SMOOTH > 0 ? film : fxaa(renderOutput(film));
    this.post = post;
    return post;
  }
}
void Fn; void positionWorld; void cameraPosition; void HAZE;

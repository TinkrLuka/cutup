import * as THREE from 'three/webgpu';
import { caught, caughtSoft, streetSize } from '../render/rx7Coat.ts';
import { Fn, If, abs, fwidth, max, renderOutput, float, screenCoordinate, screenSize, step, uniform, instancedBufferAttribute, length, mix, normalWorldGeometry, pass, positionWorld, cameraPosition, exp, screenUV, sin, smoothstep, texture, time, uv, vec2, vec3, vec4, fract, dot, attribute } from 'three/tsl';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import type { Traffic } from '../sim/traffic.ts';
import type { Road } from '../sim/road.ts';
import { Route } from '../sim/route.ts';
import { Endless, type Part, type Placed } from '../sim/endless.ts';
import { panels, tubes, tunnel } from './tunnel.ts';
import { bridge, rainbow, tiles, water } from './bridge.ts';
import type { Pose } from '../sim/car.ts';
import { buildCity, cityOf, skyline, type City } from './city.ts';
import { baked, lit, movers, paint } from './loop.ts';
import { buildLoop, type Built } from './loopShape.ts';
import { blossomMaterial, landMaterial, moon, moonlit, treeMaterial } from './pass.ts';
import { buildPass } from './passShape.ts';
import type { LoopPlan, PassPlan } from '../sim/winding.ts';
import { DOT, HAZE, LAMP, TUBE, MAX_CARS, grime, hazed, loadMaps, map4, mapsReady, night, type N } from './night.ts';
import { Mirror } from './mirror.ts';
import { Shape, meshOf } from './shape.ts';
import { asphalt, concrete, glow, metal } from './surface.ts';
import { Rng } from '../sim/rng.ts';
import { signs, spot, type SignSheet } from './signs.ts';

const ask = (k: string, d: number): number => Number(new URLSearchParams(location.search).get(k) ?? d);
/** samples for every edge, and the speed blur (off: a crisp picture) */
const SMOOTH = ask('aa', 4), BLUR = ask('blur', 0);
const TOP = 0.98; // concrete part of the side wall
const STEEL = [0.3, 0.31, 0.31, 0.5], DARK = [0.06, 0.062, 0.065, 0.4];
const lampOf = (k: number): number[] => { const v = Math.floor(k / 5) * 0.618 + 0.31, g = v - Math.floor(v); return g > 0.74 ? [0.84, 1, 0.94] : g < 0.34 ? [1, 0.53, 0.19] : [1, 0.8, 0.58]; };
/** for shapes the graphics chip moves to their places itself: never left out as out of view */
const everywhere = (): THREE.Sphere => new THREE.Sphere(new THREE.Vector3(), 1e5);
const dotOf = (n: number): number => { const g = (n % 8) * 0.618; return (g - Math.floor(g)) * 0.4 + 0.75; };

/** The Tokyo night map: everything you see except the cars. */
export class Tokyo {
  readonly group = new THREE.Group();
  readonly mirror = new Mirror();
  /** what the paint of the player's car reflects, redrawn a side or two every frame */
  readonly cube = new THREE.CubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  city!: City;
  /** the four nearest street lamps, standing where the real ones stand, and the headlamps of the car behind */
  readonly lights: THREE.PointLight[];
  private tail = { who: -1, power: 0 };
  /** the road you drive on, and while building: the piece being built and the group it goes into */
  private road: Road; private shape: Shape;
  private route!: Route; private into: THREE.Group; private span = { from: 0, to: 0, screens: 0, share: 0.67, streets: false, signs: [] as number[], tone: null as number[] | null, mouth: null as [number, number] | null, water: false };
  private stuff!: { asphalt: THREE.Material; plain: THREE.Material; concrete: THREE.Material; metal: THREE.Material; glow: THREE.Material; panels: THREE.Material; tubes: THREE.Material; water: THREE.Material; rainbow: THREE.Material; tiles: THREE.Material; baked: THREE.Material; lit: THREE.Material; paint: THREE.Material; movers: THREE.Material; land: THREE.Material; tree: THREE.Material; grove: THREE.Material; blossom: THREE.Material };
  private groups = new Map<Part, THREE.Group>(); private sky: THREE.Group | null = null; private ground!: THREE.Mesh;
  private sheet: SignSheet = signs();
  private wetRoad: THREE.Mesh[] = []; private plainRoad: THREE.Mesh[] = [];
  private faces = new THREE.CubeCamera(0.3, 900, this.cube);
  private way = new THREE.Vector3(); private seenFrom = new THREE.Vector3(); private face = 0; private turn = false; private filled = false;
  private on = new THREE.Vector3(); private up = new THREE.Vector3();
  private post: THREE.RenderPipeline | null = null;
  private halos!: THREE.Sprite;
  mirrorScale = 0.55;
  /** left out of the picture in the wet road */
  readonly mirrorLess: THREE.Object3D[] = [];
  /** share of a frame the shutter is open; 0 switches the speed blur off */
  readonly shutter = uniform(BLUR);
  private before = uniform(new THREE.Matrix4()); private toCar = uniform(new THREE.Matrix4());
  private wasView = new THREE.Matrix4(); private nowView = new THREE.Matrix4(); private fresh = true;
  cubeFaces = 1;
  /** tests: skip blur, glow and film response */
  plain = false;

  constructor(route: Route | Endless, scene: THREE.Scene) {
    this.road = route; this.shape = new Shape(route); this.into = this.group;
    loadMaps();
    this.lights = [0, 1, 2, 3, 4].map(() => { const l = new THREE.PointLight(0xffffff, 0, 0, 2); scene.add(l); return l; });
    this.stuff = { asphalt: asphalt(this.mirror), plain: new THREE.MeshBasicNodeMaterial(), concrete: concrete(), metal: metal(), glow: glow(), panels: panels(), tubes: tubes(), water: water(), rainbow: rainbow(), tiles: tiles(), baked: baked(), lit: lit(), paint: paint(), movers: movers(), land: landMaterial(), tree: treeMaterial(), grove: treeMaterial(true), blossom: blossomMaterial() };
    (this.stuff.plain as THREE.MeshBasicNodeMaterial).colorNode = hazed(vec3(0.035, 0.033, 0.03)) as N;
    this.below();
    if (route instanceof Endless) this.parts(route); else {
      this.route = route; this.span = { from: route.parts.gate[0] + 40, to: route.parts.city[0] - 20, screens: route.parts.highway[0], share: 0.67, streets: true, signs: [route.parts.highway[0] + 132, route.parts.highway[0] + 470], tone: null, mouth: null, water: false };
      this.city = buildCity(route, this.sheet); this.fill();
    }
    this.group.matrixAutoUpdate = false;
    scene.add(this.group);
    // low cloud lit from below by the city: brown at the horizon, almost black above
    const y: N = normalWorldGeometry.y, x: N = normalWorldGeometry.x, z: N = normalWorldGeometry.z;
    const patchy: N = sin(x.mul(5).add(z.mul(3))).mul(sin(z.mul(7).sub(x.mul(2)).add(y.mul(9)))).mul(0.12).add(1);
    const roof: N = vec2(x, z).div(y.max(0.05).add(0.12)), cloud: N = map4(grime.wear, roof.mul(0.11)).y.mul(0.65).add(map4(grime.wear, roof.mul(0.31).add(0.4)).z.mul(0.35));
    scene.backgroundNode = mix(vec3(0.05, 0.037, 0.036), vec3(0.0065, 0.0075, 0.0135), smoothstep(-0.02, 0.36, y)).mul(patchy).add(mix(vec3(0.036, 0.024, 0.019), vec3(0.012, 0.01, 0.011), smoothstep(0, 0.7, y)).mul(smoothstep(0.38, 0.8, cloud)).mul(smoothstep(-0.02, 0.1, y))).add(moon(normalWorldGeometry, y));
  }
  /** everything of one piece of road */
  private fill(): void {
    // near things first, so what they cover is never worked out
    this.city.group.children.forEach((o) => { o.renderOrder = -1; });
    this.into.add(this.city.group);
    this.roads(); this.walls(); this.lamps(); this.gantries();
  }

  /** a place that comes ready made from its own file */
  private set(built: Built): void {
    if (built.city) this.city = cityOf(built.city, this.sheet); this.city.group.children.forEach((o) => { o.renderOrder = -1; }); this.into.add(this.city.group);
    this.roads();
    for (const { use, order, raw } of built.meshes) { const m = this.keep(meshOf(raw, this.stuff[use]), order); m.name = use; if (use === 'movers') m.geometry.boundingSphere = everywhere(); }
    for (const { use, raw, spots, light, round } of built.crowds ?? []) {
      const one = meshOf(raw, this.stuff[use]), g = new THREE.InstancedBufferGeometry().copy(one.geometry as THREE.InstancedBufferGeometry), n = spots.length / 6, at = new THREE.InstancedInterleavedBuffer(spots, 6);
      g.setAttribute('spot', new THREE.InterleavedBufferAttribute(at, 4, 0)); g.setAttribute('turn', new THREE.InterleavedBufferAttribute(at, 2, 4)); g.setAttribute('light', new THREE.InstancedBufferAttribute(light, 4)); g.instanceCount = n;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(round[0], round[1], round[2]), round[3]); one.geometry = g; one.name = use; this.keep(one, -1); if (use === 'grove') this.mirrorLess.push(one);
    }
    this.glowAt(built.halo.at, built.halo.tint, built.halo.big);
  }

  /** The endless road: build every part once, then only move them. */
  private parts(road: Endless): void {
    night.byPart.value = 1;
    for (const part of road.lib) {
      const g = new THREE.Group(), { plan, mouth, length: n } = part; g.name = plan.name; g.matrixAutoUpdate = false; g.visible = false; this.groups.set(part, g); this.group.add(g);
      this.route = part; this.into = g;
      this.span = { from: 0, to: n, screens: 0, share: plan.screens ?? 0, streets: false, signs: plan.signs ?? [], tone: plan.lamp, mouth, water: plan.look === 'bridge' };
      if (plan.look === 'loop') { this.set(buildLoop(part, plan as LoopPlan, this.sheet)); continue; }
      if (plan.look === 'pass') { this.set(buildPass(part, plan as PassPlan, this.sheet)); continue; }
      this.city = buildCity(part, this.sheet, { seed: plan.seed, rows: plan.look === 'bridge' ? [[0, 26], [n - 26, n]] : mouth ? [[0, mouth[0] - 6], [mouth[1] + 6, n]] : [[0, n]], rings: 3, far: false, fenced: true });
      this.fill();
    }
    this.into = this.group;
    this.sky = skyline(road.lib[0], this.sheet).group; this.group.add(this.sky);
    const set = (p: Placed): void => {
      for (const [part, g] of this.groups) if (!road.chain.some((q) => q.part === part)) g.visible = false;
      const g = this.groups.get(p.part)!; g.matrix.makeRotationY(-p.psi).setPosition(p.x, 0, p.z); g.matrixWorldNeedsUpdate = true; g.visible = true;
      g.traverse((o) => { o.userData.s0 = p.s0; });
    };
    road.chain.forEach(set); road.onPlace = set;
  }

  /** While loading, every part is drawn once, so none is new to the graphics chip when it comes up later. */
  warm(on: boolean): void {
    for (const [part, g] of this.groups) { g.visible = on || (this.road as Endless).chain.some((p) => p.part === part); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.frustumCulled = !on; }); }
  }

  /** world position of a place on the road */
  spot(p: number[]): number[] { return this.shape.world(p[0], p[1], p[2]); }
  ready(): Promise<unknown> { return mapsReady(); }

  private keep(m: THREE.Mesh, order = 0): THREE.Mesh { m.renderOrder = order; this.into.add(m); return m; }

  private roads(): void {
    const { route } = this, s = new Shape(route), end = route.length;
    s.sweep(0, end, 1.5, (at) => { const w = route.edge(at); return [[-w, 0], [-w / 3, 0], [w / 3, 0], [w, 0]]; });
    const wetOne = this.keep(s.mesh(this.stuff.asphalt), -3); this.wetRoad.push(wetOne); this.mirrorLess.push(wetOne);
    const plain = this.keep(new THREE.Mesh(wetOne.geometry, this.stuff.plain)); plain.matrixAutoUpdate = false; plain.visible = false; this.plainRoad.push(plain);
  }

  private below(): void {
    // the ground far below
    const g = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial());
    // streets seen from above: asphalt with lines, pavements, pools of lamp light, dark yards between
    (g.material as THREE.MeshBasicNodeMaterial).colorNode = Fn(() => {
      const p: N = positionWorld.xz, q: N = vec2(p.x.mul(0.94).add(p.y.mul(0.34)), p.y.mul(0.94).sub(p.x.mul(0.34))).toVar();
      const near = (v: N, gap: number): N => v.div(gap).fract().sub(0.5).mul(gap), a: N = near(q.x, 52), b: N = near(q.y, 68), da: N = abs(a), db: N = abs(b), w: N = fwidth(q.x).max(fwidth(q.y)).max(0.01);
      const band = (d: N, r: number): N => smoothstep(w, w.negate(), d.sub(r)), street: N = max(band(da, 4), band(db, 4)), walk: N = max(band(da, 6.4), band(db, 6.4)).mul(float(1).sub(street));
      const both: N = band(da, 5.2).mul(band(db, 5.2)), far: N = smoothstep(0.5, 0.12, w), dash = (d: N, t: N): N => band(d, 0.09).mul(step(0.5, t.div(9).fract()));
      const zebra: N = band(abs(da.sub(6.2)), 1.3).mul(band(db, 3.4)).mul(step(0.5, b.div(0.9).fract())).add(band(abs(db.sub(6.2)), 1.3).mul(band(da, 3.4)).mul(step(0.5, a.div(0.9).fract())));
      const lines: N = dash(da, q.y).mul(step(7, db)).add(dash(db, q.x).mul(step(7, da))).add(band(abs(da.sub(3.6)), 0.06).mul(step(7, db))).add(band(abs(db.sub(3.6)), 0.06).mul(step(7, da))).mul(float(1).sub(both)).add(zebra).clamp(0, 1).mul(far);
      const g1: N = map4(grime.wear, q.div(13)).toVar(), g2: N = map4(grime.concrete, q.div(5)).toVar();
      let c: N = vec3(0.022, 0.021, 0.02).mul(g1.y.add(0.5)); // yards and roofs of sheds
      c = mix(c, vec3(0.115, 0.108, 0.1).mul(g2.x.mul(0.5).add(0.6)), walk); c = mix(c, vec3(0.05, 0.049, 0.05).mul(g1.z.mul(0.7).add(0.6)), street); c = mix(c, vec3(0.42, 0.41, 0.38).mul(g2.y.mul(0.4).add(0.6)), lines);
      const pool = (d: N, t: N): N => exp(d.sub(4.8).pow(2).mul(-0.028)).mul(exp(t.div(26).fract().sub(0.5).mul(26).pow(2).mul(-0.022))), lamp: N = pool(da, q.y).add(pool(db, q.x.add(9)));
      return hazed(c.mul(vec3(1, 0.79, 0.56).mul(lamp.mul(1.15).add(0.1))));
    })() as N;
    g.position.y = -0.12; g.frustumCulled = false; this.ground = g;
    this.group.add(g);
  }

  private walls(): void {
    const { route } = this, c = new Shape(route), m = new Shape(route), l = new Shape(route), { from, to, screens, share, streets, mouth } = this.span, open: [number, number][] = mouth ? [[from, mouth[0]], [mouth[1], to]] : [[from, to]];
    const clear = (s: number): boolean => !mouth || s < mouth[0] - 1 || s > mouth[1] + 1;
    const w = (s: number): number => route.edge(s);
    for (const [from, to] of open) {
    c.sweep(from, to, 1.5, (s) => [[w(s), 0], [w(s) + 0.015, 0.22], [w(s) + 0.09, TOP], [w(s) + 0.33, TOP], [w(s) + 0.36, -1.1]]);
    c.sweep(from, to, 1.5, (s) => [[-w(s) - 0.36, -1.1], [-w(s) - 0.33, TOP], [-w(s) - 0.09, TOP], [-w(s) - 0.015, 0.22], [-w(s), 0]]);
    c.sweep(from, to, 3, (s) => [[w(s) + 0.36, -1.1], [w(s) - 1.8, -1.35], [w(s) - 2.4, -2.9], [-w(s) + 2.4, -2.9], [-w(s) + 1.8, -1.35], [-w(s) - 0.36, -1.1]]);
    }
    // low walls along the streets, for now
    if (streets) for (const [a, b] of [[0, from], [to, route.length]]) for (const k of [-1, 1]) c.sweep(a, b, 1.5, (s) => k > 0 ? [[w(s), 0], [w(s), 0.5], [w(s) + 0.2, 0.5]] : [[-w(s) - 0.2, 0.5], [-w(s), 0.5], [-w(s), 0]]);
    // steel handrail on top of the right wall: posts and two pipes
    for (let s = from; s < to; s += 2) {
      if (!clear(s) || !clear(s + 2)) continue;
      if (Math.round((s - from) / 2) % 2 === 0) { m.box(s, w(s) + 0.21, TOP, 0.07, 0.09, 0.36, STEEL); m.box(s, w(s) + 0.21, TOP, 0.2, 0.2, 0.015, STEEL); } // every 4 m: at 2 m they strobed
      const e = Math.min(to, s + 2);
      for (const h of [0.17, 0.34]) m.pipe([s, w(s) + 0.21, TOP + h], [e, w(e) + 0.21, TOP + h], h > 0.3 ? 0.045 : 0.03, undefined, 7, STEEL);
      // little lamps that draw the bend, as in the photo
    }
    for (let n = 0; from + (n + 0.5) * DOT < to; n++) {
      const s = from + (n + 0.5) * DOT; if (!clear(s)) continue; // none inside the tunnel
      l.box(s, w(s) + 0.075, TOP - 0.13, 0.2, 0.02, 0.06, [0.66, 0.84, 1, 11 * dotOf(n)]); m.box(s, w(s) + 0.085, TOP - 0.15, 0.2, 0.03, 0.075, DARK);
    }
    // sound wall on the left: grey steel sheets with ribs between posts, in long pieces
    for (let s = screens; s < to; s += 4) {
      if (!clear(s) || !clear(s + 4)) continue;
      const run = Math.floor(s / 68), piece = streets ? run % 3 : (run * 0.618 + share * 3.1) % 1 < share ? 1 : 0;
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
    for (let s = from; s < to - 3; s += 6) if (clear(s) && clear(s + 6)) m.pipe([s, w(s) + 0.05, 0.6], [s + 6, w(s + 6) + 0.05, 0.6], 0.028, undefined, 6, [0.2, 0.2, 0.19, 0.2]);
    for (let s = from + 15; s < to; s += 41) {
      m.box(s, w(s) - 0.02, 0.42, 0.45, 0.16, 0.42, [0.33, 0.34, 0.33, 0.2]);
      const h = route.height(s); if (h > 5 && !this.span.water && clear(s) && !this.crossing(s, h)) { c.box(s, 0, -h, 2.2, 3.4, h - 3.6); c.box(s, 0, -3.9, 2.4, 9.5, 1.1); }
    }
    if (mouth) { const t = new Shape(route), rows = new Shape(route); tunnel(route, mouth, c, t, m, l, rows); this.keep(t.mesh(this.stuff.panels), -4); this.keep(rows.mesh(this.stuff.tubes), -5); }
    if (this.span.water) {
      const a = 34, b = to - 34, sea = new Shape(route), lit = new Shape(route), road = new Shape(route); bridge(route, a, b, c, l, lit, road); this.keep(road.mesh(this.stuff.tiles), 2); this.keep(lit.mesh(this.stuff.rainbow), -5);
      // level water, wide, in strips across the road; quays at both ends
      sea.sweep(a, b, 17, (s) => { const h = 0.05 - route.height(s); return [-420, -120, -30, 0, 30, 120, 420].map((d) => [d, h - route.bank(s) * d] as [number, number]); });
      this.keep(sea.mesh(this.stuff.water), -2);
      for (const s of [a, b]) c.box(s, 0, -route.height(s) - 0.5, 3, 840, 3.2);
    }
    this.keep(c.mesh(this.stuff.concrete), -4); this.keep(m.mesh(this.stuff.metal), -5); this.keep(l.mesh(this.stuff.glow), -5);
  }

  /** Would a leg here come down on a lower turn of the same road? */
  private crossing(s: number, h: number): boolean {
    const { route } = this, a = route.at(s, { x: 0, z: 0, psi: 0, k: 0 }), b = { ...a };
    for (let q = 0; q < route.length; q += 3) if (Math.abs(q - s) > 25 && route.height(q) < h - 3) { route.at(q, b); if (Math.hypot(a.x - b.x, a.z - b.z) < route.edge(q) + 3) return true; }
    return false;
  }

  private lamps(): void {
    const { route } = this, m = new Shape(route), l = new Shape(route), at: number[] = [], tint: number[] = [];
    for (let k = 0; (k + 1) * LAMP.gap < route.length + 0.5; k++) {
      const s = (k + 0.5) * LAMP.gap, w = route.edge(s), c = this.span.tone ?? lampOf(k), d = -w - 0.2, { mouth } = this.span;
      if (mouth && s > mouth[0] - 8 && s < mouth[1] + 8) continue;
      const pole = [0.23, 0.235, 0.23, 0.45];
      m.pipe([s, d, 0.4], [s, d, 7.6], 0.095, 0.07, 9, pole);
      m.box(s, d, 0.35, 0.34, 0.34, 0.05, pole); m.box(s, d + 0.1, 1.5, 0.16, 0.05, 0.42, pole);
      let was: [number, number, number] = [s, d, 7.6];
      for (let i = 1; i <= 6; i++) { const t = i / 6, next: [number, number, number] = [s, d + (-LAMP.reach - 0.35 - d) * (1 - Math.cos(t * Math.PI / 2)), 7.6 + (LAMP.high + 0.08 - 7.6) * Math.sin(t * Math.PI / 2)]; m.pipe(was, next, 0.055, 0.05, 7, pole); was = next; }
      m.box(s, -LAMP.reach, LAMP.high + 0.03, 0.3, 0.78, 0.1, [0.16, 0.165, 0.17, 0.4]);
      l.box(s, -LAMP.reach + 0.02, LAMP.high, 0.22, 0.62, 0.025, [...c, 70]);
      at.push(...m.world(s, -LAMP.reach, LAMP.high - 0.03)); tint.push(...c);
    }
    this.keep(m.mesh(this.stuff.metal)); this.keep(l.mesh(this.stuff.glow));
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
    this.glowAt(at, tint, big);
  }
  private glowAt(at: number[], tint: number[], big: number[]): void {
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
    this.into.add(this.halos);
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
    if (!this.span.signs.length) return;
    this.span.signs.forEach((s, n) => {
      const i = n % 2;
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
    this.keep(m.mesh(this.stuff.metal));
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
    const route = this.road, p = route.at(view.s, { x: 0, z: 0, psi: 0, k: 0 }), sl = route.slope(view.s), b = route.bank(view.s);
    const sn = Math.sin(p.psi), cs = Math.cos(p.psi), y = route.height(view.s) + b * view.d;
    const up = this.up.set(-(sn * sl + cs * b), 1, cs * sl - sn * b).normalize();
    flat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    flat.position.set(-x, 0, -z).applyQuaternion(flat.quaternion).add(this.on.set(x, y, z));
    flat.updateMatrixWorld(true);
  }

  /** Lamps near the car light its body; cars near you light the road. */
  update(view: Pose, traffic: Traffic, brake: boolean, clock: number): void {
    const route = this.road, endless = route instanceof Endless ? route : null, me = route.at(view.s, { x: 0, z: 0, psi: 0, k: 0 }), cars = night.cars.array as THREE.Vector4[], sizes = night.sizes.array as THREE.Vector4[];
    night.time.value = clock; night.half.value = route.edge(view.s, 1); night.first.value = route instanceof Route ? route.parts.gate[0] + 40 : 0;
    const hole = endless?.tunnel(view.s), inside = !!hole && view.s > hole[0] && view.s < hole[1];
    if (endless) {
      night.tunnel.value.set(hole![0], hole![1]); night.tube.value.fromArray(endless.tube); moonlit.value += ((endless.on(view.s).part.plan.look === 'pass' ? 1 : 0) - moonlit.value) * 0.02;
      (night.tones.array as THREE.Vector4[]).forEach((t, i) => { const p = endless.chain[i]; if (p) t.set(p.part.plan.lamp[0], p.part.plan.lamp[1], p.part.plan.lamp[2], p.s0); else t.w = 1e9; });
    }
    cars[0].set(view.s, view.d, view.yaw - me.psi, brake ? 1 : 0.14); sizes[0].set(2.2, 0.92, 1.2, 1);
    let n = 1;
    for (let far = 0; far < 3 && n < MAX_CARS; far++) for (let i = 0; i < traffic.live.length && n < MAX_CARS; i++) {
      const ds = traffic.s[i] - view.s;
      if (!traffic.live[i] || ds < [-12, 45, -60][far] || ds >= [45, 130, -12][far]) continue;
      cars[n].set(traffic.s[i], traffic.d[i], traffic.yaw[i], traffic.braking[i] ? 1 : 0.12);
      sizes[n++].set(traffic.halfLen[i], traffic.halfWid[i], traffic.height[i], 0.85);
    }
    night.count.value = n;
    streetSize.value.set(route.edge(view.s, 1), inside ? TUBE.high : LAMP.high);
    // seen from the car, in its own flat road axes: along, across, up. World place from the same lamp numbers the road uses
    const base = Math.floor(view.s / LAMP.gap - 0.5), shape = this.shape;
    if (inside) for (let i = 0; i < 4; i++) { // two lamps of each row stand for the many
      const step = TUBE.gap * 3, k = Math.floor(view.s / step) + (i >> 1), side = i % 2 ? 1 : -1, l = this.lights[((k % 2) + 2) % 2 * 2 + (i % 2)], ds = k * step - view.s;
      l.color.setRGB(endless!.tube[0], endless!.tube[1], endless!.tube[2]); l.intensity = 21 * Math.max(0, 1 - Math.abs(ds) / step);
      l.position.fromArray(shape.world(k * step, side * TUBE.out, TUBE.high)); l.updateMatrixWorld();
    } else for (let j = -1; j < 3; j++) {
      const k = base + j, l = this.lights[((k % 4) + 4) % 4], s = (k + 0.5) * LAMP.gap, ds = s - view.s, dd = -LAMP.reach - view.d, h = LAMP.high - 0.8, r = Math.hypot(ds, dd, h), up = h / r;
      if (route instanceof Route && (s < 0 || s > route.length)) { l.intensity = 0; continue; }
      const t = Math.min(1, Math.max(0, (up - 0.16) / 0.58)), beam = t * t * (3 - 2 * t) * (1.75 - up * 0.95), c = endless ? endless.on(s).part.plan.lamp : lampOf(k);
      l.color.setRGB(c[0], c[1], c[2]); l.intensity = 2.3 * LAMP.high ** 2 * beam;
      l.position.fromArray(shape.world(s, -LAMP.reach, LAMP.high)); l.updateMatrixWorld();
    }
    // headlamps of whoever is closest behind light your tail
    let who = -1, near = 26;
    for (let i = 0; i < traffic.live.length; i++) { const gap = view.s - traffic.s[i] - traffic.halfLen[i]; if (traffic.live[i] && gap > 1.5 && gap < near && Math.abs(traffic.d[i] - view.d) < 4.5) { near = gap; who = i; } }
    const f = this.tail, same = who === f.who;
    f.power += ((same && who >= 0 ? 1 : 0) - f.power) * 0.08; if (!same && f.power < 0.03) f.who = who;
    const l = this.lights[4];
    if (f.who >= 0 && traffic.live[f.who]) { l.position.fromArray(shape.world(traffic.s[f.who] + traffic.halfLen[f.who], traffic.d[f.who], 0.7)); l.color.setRGB(1, 0.93, 0.82); l.intensity = 26 * f.power * (traffic.flash[f.who] ? 5 : 1); l.updateMatrixWorld(); } else l.intensity = 0;
  }

  /** Mirror picture, paint reflections, then the frame itself with glow and film response. */
  render(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, hide: THREE.Object3D[]): void {
    if (this.sky) { this.sky.position.set(camera.position.x, 0, camera.position.z); this.ground.position.x = camera.position.x; this.ground.position.z = camera.position.z; }
    // everything is in place by now: work out positions once, not again for each picture
    scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false;
    night.mirrored.value = 1;
    this.mirror.draw(renderer, scene, camera, this.on, this.up, this.mirrorLess, this.mirrorScale);
    const { faces } = this;
    if (faces.coordinateSystem !== renderer.coordinateSystem) { faces.coordinateSystem = renderer.coordinateSystem; faces.updateCoordinateSystem(); }
    hide[0].getWorldPosition(faces.position); faces.position.y += 0.9; faces.updateMatrixWorld(true);
    const shown = hide.map((o) => o.visible); for (const o of hide) o.visible = false;
    for (const o of this.wetRoad) o.visible = false; for (const o of this.plainRoad) o.visible = true;
    const was = renderer.getRenderTarget();
    this.turn = !this.turn; // one side every other picture: twelve pictures for a full round
    const jumped = !this.filled || faces.position.distanceTo(this.seenFrom) > 12; this.seenFrom.copy(faces.position); // put somewhere else: all sides at once
    if (this.turn || jumped) for (let i = 0; i < (jumped ? 6 : this.cubeFaces); i++) {
      if (this.face === 5) this.filled = true;
      this.face = (this.face + 1) % 6;
      const look = faces.children[this.face].getWorldDirection(this.way), ax = Math.abs(look.x), ay = Math.abs(look.y), az = Math.abs(look.z);
      (caught.array as THREE.Vector3[])[ax > ay && ax > az ? (look.x > 0 ? 0 : 1) : ay > az ? (look.y > 0 ? 2 : 3) : look.z > 0 ? 4 : 5].copy(faces.position);
      const soften = this.face === 5; this.cube.texture.mipmapsAutoUpdate = soften; // the soft copies once per round
      if (soften) (caughtSoft.array as THREE.Vector3[]).forEach((v, i) => v.copy((caught.array as THREE.Vector3[])[i]));
      renderer.setRenderTarget(this.cube, this.face);
      renderer.render(scene, faces.children[this.face] as THREE.PerspectiveCamera);
    }
    renderer.setRenderTarget(was);
    night.mirrored.value = 0;
    hide.forEach((o, i) => { o.visible = shown[i]; });
    for (const o of this.wetRoad) o.visible = true; for (const o of this.plainRoad) o.visible = false;
    // speed blur: where was each spot of the road on the last picture?
    this.nowView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const leapt = this.leap(camera); if (this.fresh || leapt) this.wasView.copy(this.nowView);
    this.fresh = false;
    const back = this.nowView.clone().invert();
    this.before.value.multiplyMatrices(this.wasView, back); this.toCar.value.copy(hide[0].matrixWorld).invert().multiply(back);
    if (this.plain) renderer.render(scene, camera); else this.pipeline(renderer, scene, camera).render();
    this.wasView.copy(this.nowView);
    scene.matrixWorldAutoUpdate = true;
  }

  private last = new THREE.Vector3(); private here = new THREE.Vector3();
  /** the camera was put somewhere else, by a reset for example */
  private leap(camera: THREE.Camera): boolean { this.here.setFromMatrixPosition(camera.matrixWorld); const far = this.here.distanceTo(this.last); this.last.copy(this.here); if (far < 6) night.travel.value += (far - night.travel.value) * 0.15; return far > 6; }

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
      const own: N = picture.sample(at).rgb.toVar();
      // Seams and screws of the car are thinner than a pixel and each mirrors a lamp now and then: rows of dots. Of the eight spots around a pixel,
      // a hairline crosses two and a real highlight covers three or more, so the third brightest says how bright this spot may be.
      If(mine.greaterThan(0.5), () => {
        const lumOf = (v: N): N => dot(v, vec3(0.3, 0.55, 0.15)), m1: N = float(0).toVar(), m2: N = float(0).toVar(), m3: N = float(0).toVar(), px: N = float(1.9).div(screenSize);
        for (let i = 0; i < 8; i++) {
          const v: N = lumOf(picture.sample(at.add(vec2(Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)).mul(px))).rgb).toVar();
          m3.assign(max(m3, v.min(m2))); m2.assign(max(m2, v.min(m1))); m1.assign(max(m1, v));
        }
        const l: N = lumOf(own); own.mulAssign(m3.mul(1.15).add(0.002).div(l.max(0.0001)).min(1));
      });
      let sum: N = own, all: N = float(1);
      if (BLUR > 0) for (const i of [-3, -2, -1, 1, 2, 3]) {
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

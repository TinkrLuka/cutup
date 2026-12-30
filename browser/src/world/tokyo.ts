import * as THREE from 'three/webgpu';
import { caught, caughtSoft, glareMost, streetSize } from '../render/rx7Coat.ts';
import { Fn, If, abs, fwidth, max, renderOutput, float, screenCoordinate, screenSize, step, uniform, length, mix, normalWorldGeometry, pass, positionWorld, cameraPosition, exp, screenUV, sin, smoothstep, texture, time, uv, vec2, vec3, vec4, fract, dot, attribute, varying } from 'three/tsl';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import type { Traffic } from '../sim/traffic.ts';
import type { Road } from '../sim/road.ts';
import { Route } from '../sim/route.ts';
import { Endless, type Part, type Placed } from '../sim/endless.ts';
import { panels, tubes } from './tunnel.ts';
import { rainbow, tiles, water } from './bridge.ts';
import type { Pose } from '../sim/car.ts';
import { advert, facade } from './city.ts';
import { baked, lit, movers, paint } from './loop.ts';
import { blossomMaterial, leafMaterial, landMaterial, moon, moonAt, moonlit, reedMaterial, treeMaterial } from './pass.ts';
import { lampFace, yard } from './harbour.ts';
import { streetMaterials } from './street.ts';
import { Stores } from './stores.ts';
import { shibuyaMaterials } from './shibuya.ts';
import { osakaMaterials } from './osaka.ts';
import { Shore } from './shore.ts';
import { Horizon } from './horizon.ts';
import { skyline } from './cityShape.ts';
import { build, buildPart, lampOf } from './build.ts';
import { Pool, type Slot } from './pool.ts';
import type { Raw } from './raw.ts';
import { AREAS } from '../areas/index.ts';
import { Country, TOWN, giveField, type Town } from '../sim/country.ts';
import { fieldOf, type Field, type Net, type Spot } from '../sim/area.ts';
import { areaMaterials } from './area.ts';
import { homeMaterials } from './homes.ts';
import { loadPhotos, surface, SURFACE } from './photos.ts';
import { COUNTRYSIDE } from '../sim/places.ts';
import { buildTown, type TownMade } from './areaShape.ts';
import type { Room } from './room.ts';
import rooms from './rooms.json' with { type: 'json' };
import { HAZE, LAMP, TUBE, MAX_CARS, grime, hazed, here, inFront, loadMaps, map4, mapsReady, night, townField, townLight, LIGHT_SIZE, TOWN_SIZE, type N } from './night.ts';
import { Mirror } from './mirror.ts';
import { Shape } from './shape.ts';
import { asphalt, concrete, glow, metal } from './surface.ts';
import { signs, type SignSheet } from './signs.ts';

const ask = (k: string, d: number): number => Number(new URLSearchParams(location.search).get(k) ?? d);
/** samples for every edge, and the speed blur (off: a crisp picture) */
const SMOOTH = ask('aa', 4), BLUR = ask('blur', 0);

/** The Tokyo night map: everything you see except the cars. */
/** what the picture of the streets holds where there is no town, as half a float */
const FAR_OFF = THREE.DataUtils.toHalfFloat(-14);
export class Tokyo {
  readonly group = new THREE.Group();
  readonly mirror = new Mirror();
  /** what the paint of the player's car reflects, redrawn a side or two every frame */
  readonly cube = new THREE.CubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  /** the four nearest street lamps, standing where the real ones stand, and the headlamps of the car behind */
  readonly lights: THREE.PointLight[];
  private tail = { who: -1, power: 0 };
  private road: Road; private shape: Shape;
  private stuff: Record<string, THREE.Material>;
  /** the parts that stand on the road now, and meshes of those still to be shown */
  private standing = new Map<Part, { at: Placed; slots: Slot[] | null }>(); private toShow: Slot[] = []; private shown: Slot | null = null;
  /** parts worked out ahead of time */
  private made = new Map<Part, Raw[]>(); private asked = new Map<number, Part>(); private helper: Worker | null = null; private asks = 0;
  readonly pool: Pool; private sky: THREE.Object3D | null = null; private ground!: THREE.Mesh;
  private sheet: SignSheet = signs();
  private wetRoad: THREE.Mesh[] = []; private plainRoad: THREE.Mesh[] = [];
  private faces = new THREE.CubeCamera(0.3, 900, this.cube);
  private way = new THREE.Vector3(); private seenFrom = new THREE.Vector3(); private face = 0; private turn = false; private filled = false;
  private on = new THREE.Vector3(); private up = new THREE.Vector3();
  private post: THREE.RenderPipeline | null = null;
  mirrorScale = 0.55;
  /** left out of the picture in the wet road */
  readonly mirrorLess: THREE.Object3D[] = [];
  /** share of a frame the shutter is open; 0 switches the speed blur off */
  readonly shutter = uniform(BLUR);
  private before = uniform(new THREE.Matrix4()); private toCar = uniform(new THREE.Matrix4());
  private wasView = new THREE.Matrix4(); private nowView = new THREE.Matrix4(); private fresh = true;
  cubeFaces = 1;
  /** what the camera sees is first drawn in here */
  main: THREE.RenderTarget | null = null;
  private seen: { compileAsync(r: THREE.WebGPURenderer): Promise<void> } | null = null;
  /** a slow computer: the road mirror and the paint take turns, instead of a new mirror picture every time */
  thrifty = false; private beat = 0;
  /** tests: skip blur, glow and film response */
  plain = false;

  constructor(route: Route | Endless, scene: THREE.Scene) {
    this.road = route; this.shape = new Shape(route); this.pool = new Pool(this.group, (stuff, geo) => this.dress(stuff, geo)); this.townPool = new Pool(this.group, (stuff, geo) => this.dress(stuff, geo));
    loadMaps();
    this.lights = [0, 1, 2, 3, 4].map(() => { const l = new THREE.PointLight(0xffffff, 0, 0, 2); scene.add(l); return l; });
    this.stuff = { asphalt: asphalt(this.mirror), plain: new THREE.MeshBasicNodeMaterial(), concrete: concrete(), metal: metal(), glow: glow(), panels: panels(), tubes: tubes(), water: water(), rainbow: rainbow(), tiles: tiles(),
      wall: facade(), advert: inFront(advert(this.sheet.texture)), board: inFront(board(this.sheet.texture)), halo: halo(), yard: yard(), lampFace: lampFace(),
      baked: baked(), lit: lit(), paint: paint(), movers: movers(), land: landMaterial(), tree: treeMaterial(), grove: treeMaterial(true), blossom: blossomMaterial(), leaf: leafMaterial(), reed: reedMaterial(), ...streetMaterials(this.mirror), ...shibuyaMaterials(), ...osakaMaterials(this.mirror), ...areaMaterials(this.mirror), ...homeMaterials() };
    this.stuff.bush = this.stuff.tree; this.stuff.shrub = this.stuff.farleaf = this.stuff.leaf; this.stuff.weeping = this.stuff.blossom; this.stuff['area-quay'] = this.stuff['area-home']; this.stuff.trifle = this.stuff.metal;
    (this.stuff.plain as THREE.MeshBasicNodeMaterial).colorNode = hazed(vec3(0.035, 0.033, 0.03)) as N;
    this.below();
    if (route instanceof Endless) this.parts(route); else {
      const all = build(route, this.sheet, { from: route.parts.gate[0] + 40, to: route.parts.city[0] - 20, screens: route.parts.highway[0], share: 0.67, streets: true, signs: [route.parts.highway[0] + 132, route.parts.highway[0] + 470], tone: null, mouth: null, water: null });
      for (const r of all) this.pool.pour(r).root.visible = true;
    }
    this.group.matrixAutoUpdate = false; this.group.add(this.stores.group);
    scene.add(this.group);
    // low cloud lit from below by the city: brown at the horizon, almost black above
    const y: N = normalWorldGeometry.y, x: N = normalWorldGeometry.x, z: N = normalWorldGeometry.z;
    const patchy: N = sin(x.mul(5).add(z.mul(3))).mul(sin(z.mul(7).sub(x.mul(2)).add(y.mul(9)))).mul(0.12).add(1);
    const roof: N = vec2(x, z).div(y.max(0.05).add(0.12)), cloud: N = map4(grime.wear, roof.mul(0.11)).y.mul(0.65).add(map4(grime.wear, roof.mul(0.31).add(0.4)).z.mul(0.35));
    scene.backgroundNode = mix(vec3(0.05, 0.037, 0.036), vec3(0.0065, 0.0075, 0.0135), smoothstep(-0.02, 0.36, y)).mul(patchy).add(mix(vec3(0.036, 0.024, 0.019), vec3(0.012, 0.01, 0.011), smoothstep(0, 0.7, y)).mul(smoothstep(0.38, 0.8, cloud)).mul(smoothstep(-0.02, 0.1, y))).add(moon(normalWorldGeometry, y));
  }
  private shore: Shore | null = null; private horizon: Horizon | null = null; private along = 0;
  /** the mesh or meshes for one material */
  private dress(stuff: string, geo: THREE.BufferGeometry): THREE.Object3D[] {
    if (stuff === 'halo') { const s = new THREE.Sprite(this.stuff.halo as unknown as THREE.SpriteMaterial); s.geometry = geo; return [s]; }
    const m = new THREE.Mesh(geo, this.stuff[stuff]); if (stuff === 'trifle' || stuff === 'grove' || stuff === 'shrub' || stuff === 'reed' || stuff === 'leaf' || stuff === 'farleaf' || stuff === 'osaka-water' || stuff === 'area-water' || stuff === 'area-sea' || stuff === 'area-quay') this.mirrorLess.push(m); if (stuff === 'area-paint') { this.wetRoad.push(m); this.mirrorLess.push(m); return [m]; } if (stuff !== 'asphalt' && stuff !== 'street-floor' && stuff !== 'area-floor') return [m];
    const plain = new THREE.Mesh(geo, this.stuff.plain); plain.visible = false; this.wetRoad.push(m); this.mirrorLess.push(m); this.plainRoad.push(plain);
    return [m, plain];
  }

  /** The endless road. What you see at the start is worked out here and now, everything after it by the helper while you drive. */
  private parts(road: Endless): void {
    night.byPart.value = 1; this.horizon = new Horizon(); this.group.add(this.horizon.group);
    const land = road instanceof Country ? road : null, begin = land ? land.exits.flatMap((e) => e.chain) : road.chain;
    for (const p of begin) this.made.set(p.part, buildPart(p.part, this.sheet));
    // meshes for everything that can be on the road at once (tools/room.mjs counts them), so none is made while you drive
    for (const r of rooms as unknown as Room[]) this.pool.add(r);
    for (const p of begin) { this.stand(p); for (const s of this.standing.get(p.part)!.slots!) s.root.visible = true; }
    this.toShow.length = 0; this.pool.late = 0;
    this.sky = new THREE.Group(); for (const r of skyline(begin[0].part, this.sheet).meshes) { const s = new Pool(this.sky as THREE.Group, (stuff, geo) => this.dress(stuff, geo)).pour(r); s.root.visible = true; } this.group.add(this.sky); this.shore = new Shore(this.sheet, this.ground); this.group.add(this.shore.group);
    road.onPlace = (p) => this.stand(p); road.onPlan = (part) => this.ask(part);
    if (road.coming) this.ask(road.coming);
    if (land) {
      const t = land.town!; this.found(t); this.first = new Promise((ok) => { this.arrived = ok; }).then(() => { this.pourTown(1e9); for (const s of this.townSlots) s.root.visible = true; this.toRaise.length = 0; this.townPool.late = 0; }); // the helper works it out while the car loads
      land.onSoon = (name) => this.askTown(name); land.onTown = (q) => this.found(q); land.onGone = () => this.clearTown(); land.onSwap = () => this.places();
      this.places();
    }
  }

  // ---- the town
  private towns = new Map<string, TownMade>(); private townSlots: Slot[] = []; private toRaise: Slot[] = []; private raised: Slot | null = null; private lampsOfTown: Float32Array = new Float32Array(0); private waits: Town | null = null; private askedTown = '';
  /** towers on the horizon: only around the big cities */
  private cityAround = true;
  private readonly stores = new Stores(); private wetFrom = new THREE.Vector3(); private near = new THREE.Vector3(); private readonly unseen: THREE.Object3D[] = []; private townPool!: Pool; private lit4 = [-1, -1, -1, -1];
  /** Have a town worked out in the background. */
  private askTown(name: string): void {
    if (this.towns.has(name) || this.askedTown === name) return; this.help(); this.askedTown = name; const { wide, tall, green } = this.sheet; this.helper!.postMessage({ id: ++this.asks, town: name, sheet: { wide, tall, green } });
  }
  /** A town is set down in the world. */
  private found(t: Town): void {
    if (this.townSlots.length || this.toPour.length) this.clearTown();
    const made = this.towns.get(t.name); if (!made) { this.waits = t; this.askTown(t.name); return; }
    this.waits = null; this.towns.delete(t.name); // its numbers now belong to the graphics chip; another visit works them out again
    const f = t.field, put = townField.image.data as unknown as Uint16Array, light = townLight.image.data as unknown as Uint16Array; put.fill(FAR_OFF); light.fill(0);
    for (let j = 0; j < f.ny; j++) put.set(made.deep.subarray(j * f.nx, (j + 1) * f.nx), j * TOWN_SIZE);
    for (let j = 0; j < made.high; j++) light.set(made.light.subarray(j * made.wide * 4, (j + 1) * made.wide * 4), j * LIGHT_SIZE * 4);
    townField.needsUpdate = townLight.needsUpdate = true; night.townAt.value.set(f.x0, f.y0); this.cityAround = !['wood', 'post', 'castle', 'suburb', 'retro'].includes(t.map.style ?? '') && !t.map.marks?.some((m) => m[0] === 'skytower'); night.paving.value = ({ wood: 1, post: 2, suburb: 3, retro: 3 } as Record<string, number>)[t.map.style ?? ''] ?? (t.map.marks?.some((m) => m[0] === 'thunder') ? 5 : 4); this.lampsOfTown = made.lamps; this.stores.place(made.stores, t.x, t.z, t.psi); night.quarter.value.set(...(t.map.name === 'kakunodate' ? [0, 0, 0] : t.map.quarter ?? [0, 0, 0]) as [number, number, number]); // its flat stones lie in Kanazawa only
    this.toPour = made.meshes.map((raw) => ({ raw, t })); this.arrived?.(0); this.arrived = null;
  }
  /** the town you start in, once it stands */
  private first: Promise<unknown> | null = null; private arrived: ((v: unknown) => void) | null = null;
  private toPour: { raw: Raw; t: Town }[] = [];
  /** Give the next meshes of a town their numbers. All at once would hold up the picture. */
  private pourTown(most: number): void {
    for (const { raw, t } of this.toPour.splice(0, most)) { const q = this.townPool.pour(raw); q.root.matrix.makeRotationY(-t.psi).setPosition(t.x, 0, t.z); q.root.matrixWorldNeedsUpdate = true; for (const m of q.meshes) { m.userData.s0 = TOWN; m.userData.town = true; } this.townSlots.push(q); this.toRaise.push(q); }
  }
  private clearTown(): void { this.toPour.length = 0; for (const s of this.townSlots) this.townPool.free(s); this.townSlots.length = this.toRaise.length = 0; this.raised = null; }
  /** Which metres count now: those of the town or those of the road. */
  private places(): void { here.town = (this.road as Country).inTown; }
  /** The four lamps of the town closest to you light the body of the car. */
  private townLamps(land: Country, view: Pose): void {
    const l = this.lampsOfTown, x = view.d, y = view.s - TOWN, near: { k: number; d: number }[] = []; for (let k = 0; k < l.length / 7; k++) { const d = Math.hypot(l[k * 7] - x, l[k * 7 + 1] - y); if (d < 34) near.push({ k, d }); }
    near.sort((a, b) => a.d - b.d); near.length = Math.min(4, near.length); const keep = this.lit4.map((k) => near.some((n) => n.k === k) ? k : -1); for (const n of near) if (!keep.includes(n.k)) keep[keep.indexOf(-1)] = n.k; this.lit4 = keep;
    keep.forEach((k, i) => { const q = this.lights[i]; if (k < 0) { q.intensity = 0; return; } const d = near.find((n) => n.k === k)!.d, w = land.toWorld(l[k * 7], l[k * 7 + 1]); q.position.set(w.x, l[k * 7 + 2], w.z); q.color.setRGB(l[k * 7 + 3], l[k * 7 + 4], l[k * 7 + 5]); q.intensity = 150 * l[k * 7 + 6] * Math.min(1, Math.max(0, (34 - d) / 12)); q.updateMatrixWorld(); });
  }

  /** Have a part worked out in the background. */
  private help(): void {
    if (!this.helper) {
      this.helper = new Worker(new URL('./works.ts', import.meta.url), { type: 'module' });
      this.helper.onmessage = ({ data }: MessageEvent<{ id: number; made: Raw[]; town?: string; field?: Field; net?: Net; rim?: Spot[][] }>) => { if (data.town) { giveField(data.town, data.field!, data.net, data.rim); this.towns.set(data.town, data.made as unknown as TownMade); this.askedTown = ''; if (this.waits?.name === data.town) this.found(this.waits); return; } const p = this.asked.get(data.id); this.asked.delete(data.id); if (p) { this.made.set(p, data.made); this.fill(p); } };
      // no helper to be had: do it here, better a short stop than no road
      this.helper.onerror = () => { for (const p of this.asked.values()) { this.made.set(p, buildPart(p, this.sheet)); this.fill(p); } this.asked.clear(); if (this.askedTown) { const n = this.askedTown, f = fieldOf(AREAS[n]); this.askedTown = ''; giveField(n, f); this.towns.set(n, buildTown(AREAS[n], f)); if (this.waits) this.found(this.waits); } };
    }
  }
  private ask(part: Part): void {
    this.help();
    const id = ++this.asks, { wide, tall, green } = this.sheet; this.asked.set(id, part);
    this.helper!.postMessage({ id, plan: part.plan, sheet: { wide, tall, green } });
  }

  /** A part is set down on the road: old ones make room, its meshes go up as soon as they are worked out. */
  private stand(at: Placed): void {
    const road = this.road as Endless;
    for (const [part, s] of this.standing) if (!road.holds(part)) { for (const q of s.slots ?? []) this.pool.free(q); this.standing.delete(part); this.toShow = this.toShow.filter((q) => q.busy); }
    this.standing.set(at.part, { at, slots: null }); this.fill(at.part);
  }
  private fill(part: Part): void {
    const s = this.standing.get(part), made = this.made.get(part); if (!s || !made || s.slots) return;
    this.made.delete(part);
    s.slots = made.map((r) => this.pool.pour(r));
    for (const q of s.slots) {
      q.root.matrix.makeRotationY(-s.at.psi).setPosition(s.at.x, 0, s.at.z); q.root.matrixWorldNeedsUpdate = true;
      for (const m of q.meshes) { m.userData.s0 = s.at.s0; m.userData.town = false; }
      this.toShow.push(q);
    }
  }
  /** One new mesh a picture, still far ahead: each brings a few megabytes to the graphics chip. */
  private show(s: number): void {
    if (this.shown) { for (const m of this.shown.meshes) m.frustumCulled = !(m as THREE.Sprite).isSprite; this.shown.fresh = false; this.shown = null; }
    if (this.raised) { for (const m of this.raised.meshes) m.frustumCulled = !(m as THREE.Sprite).isSprite; this.raised.fresh = false; this.raised = null; }
    if (this.toPour.length) this.pourTown((this.road as Country).inTown || (this.road as Country).toEnd?.(s) < 150 ? 1e9 : 2);
    for (let i = 0; i < 2 && this.toRaise.length; i++) { const q = this.toRaise.shift()!; q.root.visible = true; if (i === 0 && q.fresh) { this.raised = q; for (const m of q.meshes) m.frustumCulled = false; } }
    const next = this.toShow[0]; if (!next) return;
    let near = false; for (const p of this.standing.values()) if (p.slots?.includes(next) && p.at.s0 < s + 350) near = true;
    if (near) { for (const q of this.toShow) { q.root.visible = true; } this.toShow.length = 0; return; } // put here from somewhere else: all at once
    this.toShow.shift(); this.shown = next; next.root.visible = true; for (const m of next.meshes) m.frustumCulled = false;
  }

  /** While loading, every mesh is drawn once, so none is new to the graphics chip when it comes up later. */
  /** as soon as the graphics chip can be spoken to */
  begin(renderer: THREE.WebGPURenderer): void { if (this.road instanceof Country) this.stores.start(renderer); }
  warm(on: boolean): void { this.pool.warm(on); this.stores.warm(on); if (!on) for (const s of this.townSlots) s.fresh = false; this.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.frustumCulled = !on; }); }

  /** world position of a place on the road */
  spot(p: number[]): number[] { return this.shape.world(p[0], p[1], p[2]); }
  ready(): Promise<unknown> { return Promise.all([mapsReady(), loadPhotos(), this.first, this.road instanceof Country ? this.first?.then(() => this.stores.all()) : null]); }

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
      let c: N = mix(vec3(0.022, 0.021, 0.02).mul(g1.y.add(0.5)), surface(SURFACE.setts, q, 2.6).mul(g2.x.mul(0.5).add(0.5)).mul(g1.y.mul(0.7).add(0.45)), smoothstep(2.4, 0.5, w)); // yards, up close with their stones
      c = mix(c, vec3(0.115, 0.108, 0.1).mul(g2.x.mul(0.5).add(0.6)), walk); c = mix(c, vec3(0.05, 0.049, 0.05).mul(g1.z.mul(0.7).add(0.6)), street); c = mix(c, vec3(0.42, 0.41, 0.38).mul(g2.y.mul(0.4).add(0.6)), lines);
      const d1 = (u: N, v: N): N => u.min(v);
      const pool = (d: N, t: N): N => exp(d.sub(4.8).pow(2).mul(-0.028)).mul(exp(t.div(26).fract().sub(0.5).mul(26).pow(2).mul(-0.022))), lamp: N = pool(da, q.y).add(pool(db, q.x.add(9)));
      const town: N = c.mul(vec3(1, 0.79, 0.56).mul(lamp.mul(1.15).add(0.1).add(exp(da.min(db).mul(-0.03)).mul(0.5).mul(smoothstep(2.4, 0.5, w))))).toVar();
      If(night.rural.greaterThan(0.01), () => { // the country: gardens, meadows and gravel yards, narrow lanes with a lamp here and there
        const lane: N = max(band(da, 2.3), band(db, 2.3)), g3: N = map4(grime.wear, q.div(47)).toVar(), grass: N = surface(SURFACE.grass, q, 3.1).mul(mix(vec3(0.5, 0.56, 0.34), vec3(0.46, 0.4, 0.27), smoothstep(0.35, 0.7, g3.y))), gravel: N = vec3(0.15, 0.138, 0.12).mul(g2.x.mul(0.6).add(0.6));
        const field: N = mix(mix(grass, gravel, smoothstep(0.52, 0.66, g1.w.mul(0.6).add(g3.z.mul(0.45)))).mul(night.snow.oneMinus()).add(vec3(0.36, 0.38, 0.425).mul(g1.z.mul(0.35).add(0.7)).mul(night.snow)), vec3(0.075, 0.074, 0.075).mul(g1.z.mul(0.7).add(0.6)), lane), spill: N = exp(d1(da, db).mul(-0.09));
        town.assign(mix(town, field.mul(vec3(1, 0.86, 0.68).mul(mix(lamp, float(0.13), smoothstep(0.25, 1.1, w)).mul(0.9).add(spill.mul(0.1)).add(0.17))), night.rural));
      });
      return hazed(town);
    })() as N;
    g.position.y = -0.12; g.frustumCulled = false; this.ground = g;
    this.group.add(g);
  }

  /** soft glow around one lamp of the player's car */
  flare(c: number[]): THREE.Sprite {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), r: N = length(uv().sub(0.5)).mul(2);
    m.colorNode = vec4(vec3(c[0], c[1], c[2]).mul(exp(r.mul(-6)).mul(0.3)).mul(smoothstep(1, 0.6, r)), 1) as N;
    const s = new THREE.Sprite(m as unknown as THREE.SpriteMaterial); s.renderOrder = 4; return s;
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
    this.show(view.s); this.along = view.s;
    const route = this.road, endless = route instanceof Endless ? route : null, me = route.at(view.s, { x: 0, z: 0, psi: 0, k: 0 }), cars = night.cars.array as THREE.Vector4[], sizes = night.sizes.array as THREE.Vector4[];
    if (route instanceof Country) night.snow.value = route.snowAt(view.s);
    night.time.value = clock; night.half.value = route.edge(view.s, 1); night.first.value = route instanceof Route ? route.parts.gate[0] + 40 : 0;
    const hole = endless?.tunnel(view.s), inside = !!hole && view.s > hole[0] && view.s < hole[1];
    if (endless) {
      night.tunnel.value.set(hole![0], hole![1]); const t = endless.tubeNear(view.s); if (t) night.tube.value.set(t[0], t[1], t[2]);
      const low = endless.street(view.s), glow = low[1] > -1e5 && endless.on((low[0] + low[1]) / 2).part.plan.street?.glow; night.street.value.set(low[0], low[1]); if (glow) night.neon.value.fromArray(glow);
      const bay = route instanceof Country && route.inTown && route.town?.map.sea ? route.town : null; moonlit.value += ((bay || (!here.town && endless.on(view.s).part.plan.look === 'pass') ? 1 : 0) - moonlit.value) * 0.02;
      if (moonlit.value < 0.03) { if (bay) { const a = Math.PI + 0.55 + bay.psi; moonAt.value.set(Math.sin(a), 0.24, -Math.cos(a)).normalize(); } else moonAt.value.set(-0.34, 0.2, -0.92).normalize(); }
      (night.tones.array as THREE.Vector4[]).forEach((t, i) => { const p = endless.near()[i]; if (p) t.set(p.part.plan.lamp[0], p.part.plan.lamp[1], p.part.plan.lamp[2], p.s0); else t.w = 1e9; });
    }
    const turnNow = view.yaw - me.psi, hx = Math.cos(turnNow), hy = Math.sin(turnNow), land = route instanceof Country ? route : null; night.signal.value = traffic.streets.clock;
    cars[0].set(view.s, view.d, turnNow, brake ? 1 : 0.14); sizes[0].set(2.2, 0.92, 1.2, 1);
    let n = 1;
    for (let far = 0; far < 3 && n < MAX_CARS; far++) for (let i = 0; i < traffic.live.length && n < MAX_CARS; i++) {
      const along = traffic.s[i] - view.s, beside = traffic.d[i] - view.d, ds = traffic.town[i] ? along * hx + beside * hy : along;
      if (!traffic.live[i] || (traffic.town[i] && Math.abs(beside * hx - along * hy) > 45) || ds < [-12, 45, -60][far] || ds >= [45, 130, -12][far]) continue;
      cars[n].set(traffic.s[i], traffic.d[i], traffic.yaw[i], traffic.streets.bay[i] >= 0 ? 0 : traffic.braking[i] ? 1 : 0.12);
      sizes[n++].set(traffic.halfLen[i], traffic.halfWid[i], traffic.height[i], traffic.streets.bay[i] >= 0 ? 0 : 0.85);
    }
    night.count.value = n;
    if (land?.town) for (let i = 0; i < n; i++) { // the same cars in the metres of the other place
      const c = cars[i]; land.at(c.x, me); const x = me.x + Math.cos(me.psi) * c.y, z = me.z + Math.sin(me.psi) * c.y, w = me.psi + c.z; land.elsewhere(x, z, me); cars[MAX_CARS + i].set(me.x, me.z, w - me.psi, c.w); if (i === 0) land.at(view.s, me);
    }
    streetSize.value.set(route.edge(view.s, 1), inside ? TUBE.high : LAMP.high); glareMost.value += ((inside ? 4 : 16) - glareMost.value) * 0.05;
    // seen from the car, in its own flat road axes: along, across, up. World place from the same lamp numbers the road uses
    const base = Math.floor(view.s / LAMP.gap - 0.5), shape = this.shape;
    if (land?.inTown) this.townLamps(land, view); else if (inside) for (let i = 0; i < 4; i++) { // two lamps of each row stand for the many
      const step = TUBE.gap * 3, k = Math.floor(view.s / step) + (i >> 1), side = i % 2 ? 1 : -1, l = this.lights[((k % 2) + 2) % 2 * 2 + (i % 2)], ds = k * step - view.s;
      l.color.setRGB(night.tube.value.x, night.tube.value.y, night.tube.value.z); l.intensity = 21 * Math.max(0, 1 - Math.abs(ds) / step);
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
    { const r = this.road, wild = (at: number): boolean => r instanceof Endless && (r.on(at).part.plan.mood === COUNTRYSIDE.mood || r.on(at).part.plan.look === 'pass'), want = r instanceof Endless && !here.town && (wild(this.along) || (wild(this.along + 220) && this.along > 0)) || (here.town && night.paving.value > 0 && night.paving.value < 3.5) ? 1 : 0; night.rural.value += (want - night.rural.value) * 0.03;
      if (r instanceof Endless) { const p = r.on(this.along), hills = here.town ? 0 : Math.max(night.rural.value, 0), way = camera.getWorldDirection(this.near); this.horizon!.update(camera.position, hills, here.town ? 0 : p.part.plan.fuji ?? 0, Math.atan2(way.x, -way.z)); if (this.sky) this.sky.scale.y = here.town && (this.road as Country).town?.map.style === 'port' ? 0.42 : Math.max(0.001, 1 - hills); } }
    // small things on the pavements are only there while they are near
    this.unseen.length = 0; if (here.town) for (const q of this.townSlots) { const { stuff } = q.room, small = stuff === 'trifle', near = stuff === 'leaf', low = stuff === 'shrub'; if (!small && !near && !low && stuff !== 'metal' && stuff !== 'farleaf') continue;
      const b = q.geo.boundingSphere!, far = this.near.copy(b.center).applyMatrix4(q.root.matrix).distanceTo(camera.position) - b.radius; for (const m of q.meshes) { if (small) m.visible = far < 130; else if (low) m.visible = far < 300; else if (stuff !== 'metal') m.visible = near === far < 60; if (m.visible && stuff !== 'farleaf' && !near && (small || far > (low ? 20 : 45))) this.unseen.push(m); } }
    if (this.sky) { this.sky.visible = this.cityAround; this.sky.position.set(camera.position.x, 0, camera.position.z); this.ground.position.y = here.town && ((this.road as Country).town?.map.canal || (this.road as Country).town?.map.sea || (this.road as Country).town?.map.ponds?.length) ? -9 : -0.12; this.ground.position.x = camera.position.x; this.ground.position.z = camera.position.z; this.shore?.update(this.road as Endless, this.along, camera.position.x, camera.position.z); }
    this.stores.group.visible = here.town; if (here.town) this.stores.update(camera);
    // everything is in place by now: work out positions once, not again for each picture
    scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false;
    night.mirrored.value = 1;
    const beat = this.beat = (this.beat + 1) % 4, rest = (here.town || this.thrifty) && beat % 2 === 1 && camera.position.distanceTo(this.wetFrom) < 6; // the wet road remembers from where its picture was taken, so an older one still lies right
    for (const m of this.unseen) m.visible = false; // too thin to be found in the wet road or in the paint of the car
    if (!rest) this.wetFrom.copy(camera.position), this.mirror.draw(renderer, scene, camera, this.on, this.up, this.mirrorLess, this.mirrorScale);
    const { faces } = this;
    if (faces.coordinateSystem !== renderer.coordinateSystem) { faces.coordinateSystem = renderer.coordinateSystem; faces.updateCoordinateSystem(); }
    hide[0].getWorldPosition(faces.position); faces.position.y += 0.9; faces.updateMatrixWorld(true);
    const shown = hide.map((o) => o.visible); for (const o of hide) o.visible = false;
    for (const o of this.wetRoad) o.visible = false; for (const o of this.plainRoad) o.visible = true;
    const was = renderer.getRenderTarget();
    this.turn = this.thrifty ? beat === 1 : here.town ? rest : !this.turn; // one side every other picture, in a town never together with the wet road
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
    for (const m of this.unseen) m.visible = true;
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

  /** While loading: have the shaders of everything visible now made side by side, for each of the three pictures. Drawing would make them one by one. */
  prepare(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, hide: THREE.Object3D[]): Promise<unknown> {
    scene.updateMatrixWorld();
    const jobs: Promise<unknown>[] = [], was = renderer.getRenderTarget();
    const into = (target: THREE.RenderTarget, hidden: THREE.Object3D[]): void => {
      const seen = hidden.map((o) => o.visible); for (const o of hidden) o.visible = false;
      renderer.setRenderTarget(target, 0); jobs.push(renderer.compileAsync(scene, camera)); // what to make is listed at once, the making goes on later
      hidden.forEach((o, i) => { o.visible = seen[i]; });
    };
    into(this.mirror.target, this.mirrorLess);
    const flat = this.plainRoad.map((o) => o.visible); for (const o of this.plainRoad) o.visible = true;
    into(this.cube, [...hide, ...this.wetRoad]);
    this.plainRoad.forEach((o, i) => { o.visible = flat[i]; });
    renderer.setRenderTarget(was);
    this.pipeline(renderer, scene, camera); jobs.push(this.seen!.compileAsync(renderer));
    return Promise.all(jobs);
  }

  private last = new THREE.Vector3(); private here = new THREE.Vector3();
  /** the camera was put somewhere else, by a reset for example */
  private leap(camera: THREE.Camera): boolean { this.here.setFromMatrixPosition(camera.matrixWorld); const far = this.here.distanceTo(this.last); this.last.copy(this.here); if (far < 6) night.travel.value += (far - night.travel.value) * 0.15; return far > 6; }

  private pipeline(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): THREE.RenderPipeline {
    if (this.post) return this.post;
    const post = new THREE.RenderPipeline(renderer), view: N = pass(scene, camera, { samples: SMOOTH }), picture: N = view.getTextureNode(), depth: N = view.getTextureNode('depth');
    this.seen = view; this.main = view.renderTarget; this.main!.storeMultisampledColorBuffer = false; // only the merged picture is read, so the four samples of each dot never leave the chip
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

/** Signs over the road. */
function board(sheet: THREE.Texture): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), c: N = (texture(sheet, uv()) as N).rgb, low: N = attribute('uv', 'vec2');
  m.colorNode = hazed(c.mul(sin(low.x.mul(100)).mul(0.08).add(0.85))) as N;
  return m;
}
/** Glow in the damp air around lamps. */
function halo(): THREE.Material {
  const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  m.positionNode = attribute('spot', 'vec3') as N; m.scaleNode = attribute('wide', 'float') as N;
  const r: N = length(uv().sub(0.5)).mul(2), colour: N = varying(attribute('glow', 'vec3') as N), wide: N = varying(attribute('wide', 'float') as N);
  const isRed: N = smoothstep(0.1, 0.05, colour.y), small: N = smoothstep(4, 3.9, wide), core: N = exp(r.mul(r).mul(-260)).mul(3).mul(isRed).add(exp(r.mul(r).mul(-420)).mul(9).mul(small));
  const pulse: N = mix(float(1), sin(time.mul(2.6)).mul(0.5).add(0.6), isRed);
  m.colorNode = vec4(colour.mul(exp(r.mul(-5.5)).mul(0.19).add(core)).mul(smoothstep(1, 0.7, r)).mul(pulse), 1) as N;
  return m;
}
void Fn; void positionWorld; void cameraPosition; void HAZE;

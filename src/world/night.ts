import * as THREE from 'three/webgpu';
import { Fn, If, Loop, abs, attribute, cameraPosition, clamp, cos, dot, exp, float, floor, fract, int, length, max, min, mix, mod, positionWorld, renderGroup, sin, smoothstep, step, texture, uniform, uniformArray, vec2, vec3, vec4, modelWorldMatrixInverse, positionLocal } from 'three/tsl';
import { DOT, LAMP, TUBE } from './measures.ts';
export { DOT, LAMP, TUBE };

// Night light for the Tokyo map. Nothing here uses the renderer's own lamps: every surface works out the light
// of the four nearest street lamps itself, in road coordinates (metres along, across, up), so a hundred lamps
// cost the same as four and there is no seam where one ends.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type N = any;

export const MAX_CARS = 14;
/** Most a town may measure: metres of its field, and squares of its light (two metres each). */
export const TOWN_SIZE = 1280, LIGHT_SIZE = TOWN_SIZE / 2;
const empty = (n: number, format: THREE.PixelFormat, many: number): THREE.DataTexture => { const t = new THREE.DataTexture(new Uint16Array(n * n * many), n, n, format, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
/** light on the ground of the town, and metres to the edge of its roads */
export const townLight = empty(LIGHT_SIZE, THREE.RGBAFormat, 4), townField = empty(TOWN_SIZE, THREE.RedFormat, 1);

export const night = {
  /** metres along and across, heading against the road, brake lamps on. 0 is the player. The second half: the same cars in the metres of the other place, town or highway */
  cars: uniformArray(Array.from({ length: MAX_CARS * 2 }, () => new THREE.Vector4(-1e4, 0, 0, 0))).setGroup(renderGroup) as N,
  /** half length, half width, height, headlamp strength */
  sizes: uniformArray(Array.from({ length: MAX_CARS * 2 }, () => new THREE.Vector4(2.2, 0.9, 1.3, 1))).setGroup(renderGroup) as N,
  count: uniform(1, 'int').setGroup(renderGroup) as N,
  time: uniform(0).setGroup(renderGroup) as N,
  /** roof lamps of the police car you drive: red, blue, angle of the turning beam */
  beacon: uniform(new THREE.Vector4()).setGroup(renderGroup) as N,
  /** how hard it rains, 0..1 */
  rain: uniform(0).setGroup(renderGroup) as N,
  /** metres the road moves in one picture */
  travel: uniform(0).setGroup(renderGroup) as N,
  /** 1 while drawing what mirrors see: there lamps have their true strength, far beyond what a screen can show */
  mirrored: uniform(0).setGroup(renderGroup) as N,
  lamps: uniform(1).setGroup(renderGroup) as N,
  /** centre to wall where the car is, and where the row of wall lamps starts */
  half: uniform(6.2).setGroup(renderGroup) as N, first: uniform(0).setGroup(renderGroup) as N, dots: uniform(1).setGroup(renderGroup) as N,
  heads: uniform(1).setGroup(renderGroup) as N,
  /** which way the lamps lean: -1 they stand on the left */
  side: uniform(-1).setGroup(renderGroup) as N,
  /** endless road: metres of the nearest tunnel, and the lamp colour from each joint on (w = metre) */
  tunnel: uniform(new THREE.Vector2(-1e6, -1e6)).setGroup(renderGroup) as N,
  /** the same for the nearest street at ground level */
  street: uniform(new THREE.Vector2(-1e6, -1e6)).setGroup(renderGroup) as N,
  /** light of the shop signs along that street */
  neon: uniform(new THREE.Vector3(0.3, 0.25, 0.36)).setGroup(renderGroup) as N,
  tones: uniformArray(Array.from({ length: 5 }, () => new THREE.Vector4(1, 0.8, 0.58, 1e9))).setGroup(renderGroup) as N,
  /** clock of the traffic lights; where the field of the town begins, metres east and north */
  signal: uniform(0).setGroup(renderGroup) as N,
  townAt: uniform(new THREE.Vector2()).setGroup(renderGroup) as N,
  /** what the narrow lanes of the town are paved with: 0 asphalt and pavement, 1 granite slabs, 2 slabs between field stones, 3 asphalt from wall to wall, 4 none: there the same picture marks lawns */
  paving: uniform(0).setGroup(renderGroup) as N,
  /** a quarter whose lanes are laid with flat broken stones: middle in the metres of the town, reach */
  quarter: uniform(new THREE.Vector3()).setGroup(renderGroup) as N,
  /** 1 in deep winter: whatever faces the sky is white */
  snow: uniform(0).setGroup(renderGroup) as N,
  /** 1 where the road runs through open country */
  rural: uniform(0).setGroup(renderGroup) as N,
  byPart: uniform(0).setGroup(renderGroup) as N,
  /** colour of the lamps in the nearest tunnel */
  tube: uniform(new THREE.Vector3(...(TUBE.color as [number, number, number]))).setGroup(renderGroup) as N,
};

export const loadMap = (name: string): THREE.Texture => {
  const t = new THREE.Texture();
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.flipY = false;
  maps.push(new THREE.TextureLoader().loadAsync(`${import.meta.env.BASE_URL}tokyo/${name}.webp`).then((l) => { t.image = l.image; t.needsUpdate = true; }));
  return t;
};
const maps: Promise<unknown>[] = [];
export const mapsReady = (): Promise<unknown> => Promise.all(maps);

export const hash = (p: N): N => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
export const hash1 = (p: N): N => fract(sin(p.mul(91.17)).mul(43758.5453));
export const cover = (dist: N, half: N | number, w: N): N => clamp(float(half).sub(dist).div(w).add(0.5), 0, 1).mul(min(float(half).mul(2).div(w), 1));

/** Colour of lamp number k. They change every five lamps: warm white, old sodium orange, new cold white. */
export const lampColor = (k: N): N => {
  const s: N = k.add(0.5).mul(LAMP.gap); let tone: N = night.tones.element(0).xyz;
  for (let i = 1; i < 5; i++) { const t: N = night.tones.element(i); tone = s.add(aside(s).mul(3400)).greaterThan(t.w).select(t.xyz, tone); }
  return mix(oldLamp(k), tone, night.byPart);
};
/** 1 inside the tunnel, soft at its mouths */
export const inTunnel = (s: N): N => smoothstep(-5, 5, s.sub(night.tunnel.x)).mul(smoothstep(-5, 5, night.tunnel.y.sub(s)));
/** 1 on a street at ground level, soft at its ramps */
export const inStreet = (s: N): N => max(smoothstep(-12, 12, s.sub(night.street.x)).mul(smoothstep(-12, 12, night.street.y.sub(s))), aside(s));
/** Streets that branch off count their metres from far below the start of their part (AWAY in streetShape.ts), a whole number of lamp gaps off: no car light falls on them, but lamps and signs do. */
export const aside = (s: N): N => step(s, partStart.sub(1000));
/** Shop signs on both sides of a street, as two long soft lights that slowly change colour along the way. */
const neonLight = (at: N, n: N): N => {
  let sum: N = vec3(0);
  for (const k of [-1, 1]) {
    const v: N = vec2(float(k * 10.5).sub(at.y), float(5).sub(at.z)), r2: N = dot(v, v), e: N = clamp(dot(n.yz, v.div(r2.sqrt().max(0.3))).mul(0.6).add(0.4), 0, 1).div(r2.mul(0.02).add(1));
    const turn: N = at.x.div(k < 0 ? 83 : 61).add(k), hue: N = cos(vec3(turn, turn.add(2.1), turn.add(4.2))).mul(0.55).add(1);
    sum = sum.add(hue.mul(e));
  }
  return sum.mul(night.neon);
};
/** the eye adds up about three pictures: things in a row that pass faster than that melt together instead of hopping */
const HELD = 3;
/** 1 while a row with this spacing passes slowly enough to see its single pieces, 0 when they melt */
export const single = (gap: number): N => smoothstep(0.75, 0.2, night.travel.mul(HELD / 2 / gap));
/** Row of lamps, each `long` of every `gap` metres, middle of one at 0: how lit the row is at s, averaged over the way it moves and over the pixel. */
export const lampRow = (s: N, gap: number, long: number, pixel: N): N => {
  const x: N = s.div(gap).add(long / gap / 2), half: N = max(night.travel.mul(HELD), pixel).div(gap).max(0.004).div(2), sum = (v: N): N => floor(v).mul(long / gap).add(min(fract(v), long / gap));
  return mix(float(long / gap), sum(x.add(half)).sub(sum(x.sub(half))).div(half.mul(2)), smoothstep(1, 0.6, half.mul(2))); // more than a whole step: one even line
};
/** Two rows of sodium lamps so close together that they light like two long lines, with a ripple right beside them. */
const tubeLight = (at: N, n: N): N => {
  let sum: N = float(0.16);
  for (const k of [-1, 1]) {
    const v: N = vec2(float(k * TUBE.out).sub(at.y), float(TUBE.high).sub(at.z)), r: N = length(v).max(0.18), e: N = clamp(dot(n.yz, v.div(r)).mul(0.86).add(0.14), 0, 1).div(r);
    sum = sum.add(e.mul(cos(at.x.mul(Math.PI * 2 / TUBE.gap)).mul(0.45).mul(single(TUBE.gap)).mul(exp(r.mul(-1.1))).add(1)).mul(1.5));
  }
  return night.tube.mul(sum);
};
const oldLamp = (k: N): N => {
  const g: N = fract(floor(k.div(5)).mul(0.618).add(0.31)), warm: N = vec3(1, 0.8, 0.58), sodium: N = vec3(1, 0.53, 0.19), cool: N = vec3(0.84, 1, 0.94);
  return mix(mix(warm, sodium, step(g, 0.34)), cool, step(0.74, g));
};

/** A town has its own metres, far below 0 (sim/country.ts). There the light lies ready in a picture of the ground. */
export const inTown = (s: N): N => step(s, -3000);
const TOWN = -6000;
/** metres to the edge of the road, above 0 on it. p: metres east and north, north counted as on the road */
export const townDeep = (p: N): N => (texture(townField, p.sub(vec2(0, TOWN)).sub(night.townAt).add(0.5).div(TOWN_SIZE)) as N).level(0).r;
/** 1 in the narrow lanes of old towns and quiet quarters */
export const townLane = (p: N): N => (texture(townLight, p.sub(vec2(0, TOWN)).sub(night.townAt).div(2).add(0.5).div(LIGHT_SIZE)) as N).level(0).a;
const lightOfTown = (at: N, n: N): N => {
  const p: N = at.yx.sub(vec2(0, TOWN)).add(n.yx.mul(1.6)), e: N = (texture(townLight, p.sub(night.townAt).div(2).add(0.5).div(LIGHT_SIZE)) as N).level(0).rgb;
  // from above on the ground, from the side on walls, and little of it higher up than the lamps
  return e.mul(n.z.max(0).mul(0.6).add(0.4)).mul(exp(at.z.sub(5).max(0).mul(-0.11)));
};
/** Light arriving at a place. `at` = (along, across, up), `n` its direction in the same axes. */
export const lampLight = (at: N, n: N, shadow?: (toLamp: N) => N): N => Fn(() => {
  const all: N = vec3(0).toVar();
  If(at.x.lessThan(-3000), () => { all.assign(lightOfTown(at, n)); }).Else(() => {
  const sum: N = vec3(0).toVar();
  const base: N = floor(at.x.div(LAMP.gap).sub(0.5)).toVar();
  for (const j of [-1, 0, 1, 2]) {
    const k: N = base.add(j);
    const v: N = vec3(k.add(0.5).mul(LAMP.gap), night.side.mul(LAMP.reach), LAMP.high).sub(at).toVar();
    const r: N = length(v), w: N = v.div(r);
    // street lamps throw their light along the road, little straight down and none above
    const beam: N = smoothstep(0.16, 0.74, w.z).mul(float(1.75).sub(w.z.mul(0.95)));
    const e: N = clamp(dot(n, w), 0, 1).mul(beam).mul(LAMP.high * LAMP.high).div(r.mul(r));
    sum.addAssign(lampColor(k).mul(shadow ? e.mul(shadow(v)) : e));
  }
  const t: N = inTunnel(at.x);
  all.assign(mix(sum.mul(night.lamps).mul(1.9), tubeLight(at, n), t).add(neonLight(at, n).mul(inStreet(at.x))));
  });
  return all;
})();

/** The road and the streets of a town count their metres differently: a mesh that belongs to the other one looks up the second half of the cars. */
const otherPlace = uniform(0, 'int').onObjectUpdate(({ object }) => (object?.userData.town === undefined || object.userData.town === here.town ? 0 : MAX_CARS)) as N;
export const here = { town: false };
const inCar = (at: N, c: N): N => { // place seen from the car: across, ahead
  const ds: N = at.x.sub(c.x), dd: N = at.y.sub(c.y), cs: N = cos(c.z), sn: N = sin(c.z);
  return vec2(dd.mul(cs).sub(ds.mul(sn)), ds.mul(cs).add(dd.mul(sn)));
};
const box = (p: N, half: N): N => { const q: N = abs(p).sub(half); return length(max(q, 0)).add(min(max(q.x, q.y), 0)); };

/** Shadow of the player's car away from one lamp. */
export const carShadow = (at: N) => (v: N): N => {
  const c: N = night.cars.element(otherPlace), z: N = night.sizes.element(0);
  const hit = (h: number): N => { const t: N = float(h).sub(at.z).div(max(v.z, 0.1)); return box(inCar(at.add(v.mul(t)), c), z.yx.sub(vec2(0.12, 0.2))); };
  return smoothstep(-0.22, 0.3, min(hit(0.45), hit(0.95).add(0.12))).mul(0.94).add(0.06);
};

/** Headlamps, tail lamps and the dark under every car nearby. Returns light, and in w how open the spot is. */
export const carLight = (at: N, n: N): N => Fn(() => {
  const sum: N = vec3(0).toVar(), open: N = float(1).toVar();
  Loop({ start: int(0), end: night.count, type: 'int' }, ({ i }: N) => {
    const c: N = night.cars.element(i.add(otherPlace)).toVar(), p: N = inCar(at, c).toVar();
    // only cars whose lamps can reach this spot
    If(p.y.greaterThan(-14).and(p.y.lessThan(75)).and(abs(p.x).lessThan(24)), () => {
    const z: N = night.sizes.element(i), ahead: N = n.x.mul(cos(c.z)).add(n.y.mul(sin(c.z))), beside: N = n.y.mul(cos(c.z)).sub(n.x.mul(sin(c.z)));
    const under: N = box(p, z.yx.sub(0.1));
    open.mulAssign(mix(float(1), smoothstep(-0.5, 0.75, under), smoothstep(1.2, 0, at.z)));
    // low beam: flat cut at lamp height, wide and short on one side, longer on the other
    const f: N = p.y.sub(z.x).toVar();
    const wide: N = f.mul(0.24).add(0.9);
    const spread: N = exp(p.x.div(wide).pow(2).negate()).mul(0.75).add(exp(p.x.sub(f.mul(0.05)).div(f.mul(0.07).add(0.7)).pow(2).negate()).mul(0.65));
    const cut: N = smoothstep(0.1, -0.12, at.z.sub(0.62).add(f.mul(0.011)));
    const facing: N = clamp(n.z.mul(0.62).div(max(f, 1).mul(0.1).add(1)).add(ahead.negate().max(0)).add(abs(beside).mul(0.12)), 0, 1);
    sum.addAssign(vec3(1, 0.95, 0.86).mul(spread.mul(cut).mul(facing).mul(smoothstep(0.2, 4.5, f)).mul(float(17).div(f.max(0).mul(0.09).add(1).pow(2))).mul(z.w).mul(night.heads)));
    // red spill behind
    const b: N = p.y.negate().sub(z.x);
    const red: N = float(1).div(b.max(0).pow(2).add(p.x.pow(2).mul(0.8)).mul(0.55).add(0.9)).mul(smoothstep(-0.3, 0.7, b)).mul(c.w.mul(1.1).add(0.3));
    sum.addAssign(vec3(1, 0.035, 0.015).mul(red).mul(smoothstep(2.2, 0.5, at.z)));
    });
  });
  // flashing roof lamps: a wash all around, with a beam that turns
  const flash: N = night.beacon;
  If(flash.x.add(flash.y).greaterThan(0.01), () => {
    const p: N = inCar(at, night.cars.element(otherPlace)).toVar(), far: N = p.length(), way: N = p.div(far.max(0.01)), turn: N = vec2(sin(flash.z), cos(flash.z)), lobe: N = dot(way, turn).max(0).pow(5);
    const reach: N = smoothstep(1.2, 3.6, far).div(far.mul(far).mul(0.016).add(1));
    sum.addAssign(vec3(1, 0.03, 0.015).mul(flash.x.mul(lobe.mul(1.6).add(0.5)).mul(reach))); sum.addAssign(vec3(0.03, 0.1, 1).mul(flash.y.mul(dot(way, turn).negate().max(0).pow(5).mul(1.6).add(0.4)).mul(reach)));
  });
  return vec4(sum, open);
})();

/** Damp air between you and things: far lights glow into it. */
/** old and new lamps, some dead */
/** gap between the small wall lamps, eight to a street lamp. Wide enough that they pass as lamps at full speed; at 2 m they flickered. */
export const dotPower = (i: N): N => fract(i.mul(0.618)).mul(0.4).add(0.75);
/** The row of small cold lamps on the right wall lights the wall below them and the edge of the road. */
export const dotLight = (at: N, n: N): N => {
  const w: N = at.y.sub(night.half), along: N = fract(at.x.sub(night.first).div(DOT)).sub(0.5).mul(DOT), up: N = at.z.sub(0.85);
  const v: N = vec3(along, w.negate().add(0.1), up.negate()), r2: N = dot(v, v).add(0.012);
  const near: N = clamp(dot(n, v).div(r2.sqrt()).mul(0.7).add(0.3), 0, 1).div(r2).mul(0.05).mul(smoothstep(0.05, -0.12, up));
  return vec3(0.6, 0.8, 1).mul(near).mul(dotPower(mod(floor(at.x.sub(night.first).div(DOT)), 8))).mul(night.dots).mul(float(1).sub(inTunnel(at.x))).mul(float(1).sub(inStreet(at.x)));
};
/** Snow lying on what faces the sky, thin and broken at its rim. */
export const snowed = (c: N, n: N, at: N): N => mix(c, vec3(0.62, 0.65, 0.7), smoothstep(0.45, 0.8, n.z.add(map4(grime.wear, at.xy.div(1.7)).y.sub(0.5).mul(0.3))).mul(night.snow));
export const HAZE = vec3(0.021, 0.0195, 0.025) as N;
export const hazed = (col: N): N => {
  const far: N = length(positionWorld.sub(cameraPosition));
  const low: N = smoothstep(90, 0, positionWorld.y);
  return mix(HAZE.mul(low.mul(1.5).add(0.6)), col, exp(far.mul(-0.0017)));
};

/** A face lying a few centimetres on another one: hundreds of metres away the depth of the picture is too coarse to tell which is in front, and they
 *  swap with every picture. Drawn a little closer along the line to the eye it stays where it is on the screen, and always in front. */
export const inFront = <M extends THREE.NodeMaterial>(m: M, share = 0.002): M => { const p: N = positionLocal; m.positionNode = p.add((modelWorldMatrixInverse as N).mul(vec4(cameraPosition, 1)).xyz.sub(p).mul(share)); return m; };

/** Place on the road of each corner: along, across, height above the road surface. */
export const roadPlace = (): N => (attribute('place', 'vec3') as N).add(vec3(partStart, 0, 0));
/** Parts of the endless road only know their own metres; this is where the part starts. */
export const partStart = uniform(0).onObjectUpdate(({ object }) => (object?.userData.s0 as number | undefined) ?? 0) as N;
export const roadNormal = (): N => attribute('lean', 'vec3');

export const grime = { asphalt: null as unknown as THREE.Texture, wear: null as unknown as THREE.Texture, concrete: null as unknown as THREE.Texture };
export function loadMaps(): void { grime.asphalt = loadMap('asphalt'); grime.wear = loadMap('wear'); grime.concrete = loadMap('concrete'); }
/** channel 4 is stored lifted, see tools/tokyo/maps.py */
export const map4 = (t: THREE.Texture, uv: N): N => { const c: N = (texture(t, uv) as N).toVar(); return vec4(c.xyz, c.w.sub(0.25).div(0.75).max(0)); };

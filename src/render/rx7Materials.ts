import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, cubeTexture, float, lights, materialColor, materialEmissive, materialMetalness, materialRoughness, mix, mx_noise_float, normalWorld, output, positionWorld, reflect, smoothstep, vec3 } from 'three/tsl';
import { marksHere } from './rx7Marks.ts';
import { mirrored, coat, live, sharpBend, smoothNormal, street } from './rx7Coat.ts';
import { paint } from './rx7Paint.ts';

// The look of the RX-7. Same surfaces and numbers as the model's own viewer
// (~/Games/rx7-model/viewer/src/materials.ts), rebuilt for the game's WebGPU renderer.

type P = THREE.MeshPhysicalMaterialParameters;
/** strength of the reflected sky at the game's normal sky brightness */
export const SKY = 0.8;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;
export type Paint = THREE.MeshPhysicalNodeMaterial;

/**
 * The orange, matched to spots measured on photos of the back of the real car: about 214,64,3 on the sunlit panel,
 * 195,54,2 lower down and 122,18,5 in shade. Red falls slowest, so shade turns deep and brown-red instead of neon.
 */
const paintAtNight = (worn: Node, night: Node = paint.night): Node => {
  const c = output.rgb, ao = attribute<'float'>('_ao', 'float');
  const grey = c.dot(vec3(0.5, 0.4, 0.1));
  // under warm lamps the orange goes brownish and dull; the shine comes from the clear coat above it
  const p = attribute<'vec3'>('position', 'vec3') as Node, t = street.tail as Node, away = vec3(p.x.abs().sub(t.x), p.y.sub(t.y), p.z.sub(t.z)), glow = vec3(1, 0.06, 0.02).mul(t.w).div(away.dot(away).mul(26).add(0.35)).mul(smoothstep(-0.9, -0.1, away.z));
  return mix(c, vec3(grey), worn.mul(0.6).add(0.1)).mul(mix(night, vec3(0.95), worn)).mul(mix(float(0.06), float(1), smoothstep(0.1, 0.72, ao))).mul(mix(float(0.45), float(1), smoothstep(0.1, 0.9, positionWorld.y.sub(street.floor)))).add(glow.mul(ao).mul(smoothstep(5, 3.4, positionWorld.xz.sub(street.car).length())));
};
const paintLook = (worn: Node): Node => {
  if (live.cube) return paintAtNight(worn);
  const c = output.rgb, ao = attribute<'float'>('_ao', 'float');
  const lit = smoothstep(0.03, 0.62, c.r.max(c.g).max(c.b));
  const hue = mix(paint.shade, paint.sun, lit);
  const hollow = mix(float(0.1), float(1), smoothstep(0.1, 0.72, ao)); // scoops and gaps go dark, sun or not
  const low = mix(float(0.74), float(1), smoothstep(0.1, 0.85, positionWorld.y)); // less light reaches the panels near the road
  return c.mul(mix(hue, vec3(0.9), worn)).mul(hollow).mul(low);
};
/** black and other shiny parts: the coat does the work, hollows go fully dark */
const plainLook = (): Node => output.rgb.mul(mix(float(0.15), float(1), smoothstep(0.1, 0.7, attribute<'float'>('_ao', 'float'))));

/** A sky to reflect: broken cloud over haze, dark road below. Paint needs dark beside bright to look wet. */
function reflections(): THREE.DataTexture {
  const W = 512, H = 256;
  const data = new Uint16Array(W * H * 4);
  const half = THREE.DataUtils.toHalfFloat;
  const hash = (x: number, y: number): number => { const q = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return q - Math.floor(q); };
  const noise = (x: number, y: number): number => {
    const i = Math.floor(x), j = Math.floor(y);
    let u = x - i, v = y - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const up = Math.PI / 2 - ((y + 0.5) / H) * Math.PI, az = (x / W) * Math.PI * 2; // row 0 is straight up
    let r: number, g: number, b: number;
    if (up >= 0) {
      const far = Math.cos(up) / (Math.sin(up) + 0.22);
      // the noise runs around the sky in a circle, so there is no seam behind the car
      let px = Math.cos(az) * far * 1.5 + 7, py = Math.sin(az) * far * 3.1 + 3, a = 0.5, f = 0;
      for (let k = 0; k < 5; k++) { f += a * noise(px, py); px = px * 2.03 + 1.7; py = py * 2.03 + 9.2; a *= 0.5; }
      let c = Math.min(1, Math.max(0, (f - 0.38) / 0.24));
      c = c * c * (3 - 2 * c);
      const haze = Math.exp(-up * 7);
      const l = (0.27 + 1.25 * c) * (1 - haze) + 0.92 * haze;
      r = l * (0.88 + 0.12 * c); g = l * (0.96 + 0.04 * c); b = l * (1.1 - 0.08 * c);
    } else {
      const l = 0.16 + 0.34 * Math.exp(up * 9);
      r = l; g = l * 0.99; b = l * 0.97;
    }
    const o = ((H - 1 - y) * W + x) * 4; // image rows run from the bottom up
    data[o] = half(r); data[o + 1] = half(g); data[o + 2] = half(b); data[o + 3] = half(1);
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/** Night: every part mirrors, and is softly lit by, what really stands around the car right now. */
const nightAround = (dull: number, tone: Node = materialColor): Node => {
  const eye = positionWorld.sub(cameraPosition).normalize() as Node, n = normalWorld as Node, r = reflect(eye, n), cube = (d: Node, l: Node): Node => (cubeTexture(live.cube!, d) as Node).level(l).rgb;
  const metal = materialMetalness as Node, f0 = mix(vec3(0.04 * dull), tone, metal) as Node, edge = float(1).sub((smoothNormal as Node).dot(eye.negate()).abs().clamp(0, 1)).pow(5) as Node, rough = materialRoughness as Node;
  const open = attribute<'float'>('_ao', 'float').clamp(0, 1) as Node, shiny = f0.add(vec3(1).sub(f0).mul(edge).mul(float(1).sub(rough)).mul(mix(float(dull), float(1), metal))), mirror = mirrored(r, rough.sqrt().mul(6).max((sharpBend as Node).mul(4))).min(mix(mix(float(9), float(0.35), rough.sqrt()), float(0.35), sharpBend as Node));
  // the street lamps themselves already light the car as lamps, so only the rest of the street counts here
  return mirror.mul(shiny).min(vec3(1)).add(cube(n, float(6)).min(0.12).mul(tone).mul(float(1).sub(metal)).mul(0.9)).mul(open);
};

export interface Tools { solid(p: P): Paint; pane(tint: number, roughness: number, ior?: number): Paint; decal(name: string, p?: P): Paint; tex(name: string, srgb?: boolean, repeat?: number): THREE.Texture; v(a: number): THREE.Vector2 }
/** Another car on the same surfaces: which pictures are its own, which it does not need, and its own materials. */
export interface Other { base: string; own: RegExp; without: RegExp; make(t: Tools): Record<string, Paint> }

/** `sun`: the car is lit by the sun and by the sky it reflects. The game's flat sky light would light it twice. */
export async function rx7Materials(base: string, sun: THREE.Light | THREE.Light[], marks: THREE.Texture | null = null, other: Other | null = null): Promise<Record<string, Paint>> {
  const loader = new THREE.TextureLoader();
  const waiting: Promise<unknown>[] = [];
  const env = reflections();
  const lit = lights(Array.isArray(sun) ? sun : [sun]);
  const v = (a: number): THREE.Vector2 => new THREE.Vector2(a, a);
  const tex = (name: string, srgb = false, repeat = 1): THREE.Texture => {
    const t = new THREE.Texture();
    if (!other?.without.test(name)) waiting.push(loader.loadAsync(`${other?.own.test(name) ? other.base : base}tex/${name}.webp`).then((l) => { t.image = l.image; t.needsUpdate = true; }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = 8;
    t.flipY = false;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const solid = (p: P): Paint => {
    const m = new THREE.MeshPhysicalNodeMaterial(p);
    if (live.cube) m.emissiveNode = (materialEmissive as Node).add(nightAround(p.specularIntensity ?? 1)); else { m.envMap = env; m.envMapIntensity = SKY; }
    m.lightsNode = lit;
    m.aoNode = attribute<'float'>('_ao', 'float').clamp(0, 1); // baked shading, stored in the model
    return m;
  };
  /** see-through pane: reflections stay at full strength, the tint only darkens what is behind */
  const pane = (tint: number, roughness: number, ior = 1.52): Paint => {
    const m = new THREE.MeshPhysicalNodeMaterial({ color: 0x000000, roughness, metalness: 0, ior, transparent: true, opacity: tint, depthWrite: false });
    m.envMap = env;
    m.envMapIntensity = live.cube ? 0.03 : SKY;
    m.lightsNode = lit;
    m.blending = THREE.CustomBlending;
    m.blendSrc = m.blendSrcAlpha = THREE.OneFactor;
    m.blendDst = m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
    return m;
  };
  const decal = (name: string, p: P = {}): Paint => {
    const map = tex(name, true);
    if (!name.startsWith('tire')) map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    return solid({ map, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, ...p });
  };
  const holes = (): THREE.Texture => { const t = tex('hexmesh'); t.repeat.set(1 / 7, 1 / 12.1); return t; };
  const flake = tex('flake'), grain = tex('grain'), grain3 = tex('grain', false, 3), weave = tex('carbon', true, 4), weaveN = tex('carbon_n', false, 4);
  const two = THREE.DoubleSide;
  const all: Record<string, Paint> = {
    orange: solid({ color: new THREE.Color(0.95, 0.098, 0), metalness: 0, roughness: 0.6, specularIntensity: 0.25, normalMap: flake, normalScale: v(0.55), clearcoat: 0.78, clearcoatRoughness: 0.025 }),
    orangeshade: solid({ color: new THREE.Color(0.17, 0.022, 0), roughness: 0.6 }),
    black: solid({ color: 0x020203, roughness: 0.5, specularIntensity: 0, clearcoat: 0.72, clearcoatRoughness: 0.02 }),
    hoodblack: solid({ color: 0x030304, roughness: 0.5, specularIntensity: 0, clearcoat: 0.72, clearcoatRoughness: 0.04 }),
    gloss: solid({ color: 0x030304, roughness: 0.5, specularIntensity: 0, clearcoat: 1, clearcoatRoughness: 0.03 }),
    frit: solid({ color: 0x050506, roughness: 0.09 }),
    // radiator: thin bright fins between flat tubes, uv in metres
    core: solid({ color: 0x8d9094, metalness: 0.75, roughness: 0.42 }),
    dark: solid({ color: 0x020202, roughness: 1, specularIntensity: 0.2 }),
    plastic: solid({ color: 0x0c0c0d, roughness: 0.62, normalMap: grain3, normalScale: v(0.5) }),
    rubber: solid({ color: 0x212123, roughness: 0.84, normalMap: grain, normalScale: v(0.5) }),
    caliper: solid({ color: 0xc9c8c4, roughness: 0.48 }),
    dashblack: solid({ color: 0x1f2023, roughness: 0.56, normalMap: grain3, normalScale: v(0.5) }),
    dashcarbon: solid({ color: 0x4c4e54, map: weave, normalMap: weaveN, normalScale: v(0.3), roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.06, side: two }),
    carbon: solid({ color: 0x4e4e52, map: weave, normalMap: weaveN, normalScale: v(0.35), roughness: 0.5, metalness: 0.1, specularIntensity: 0.15, clearcoat: 0.3, clearcoatRoughness: 0.04, side: two }),
    burnt: solid({ color: 0x4a443e, metalness: 0.9, roughness: 0.36 }),
    reverse: solid({ color: 0xdcdfdd, normalMap: grain3, normalScale: v(1.2), roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02 }),
    lampbowl: solid({ emissive: 0x30343d, color: 0xdfe1ea, map: tex('lampweave', true, 10), roughness: 0.5, metalness: 0.1, clearcoat: 0.3, clearcoatRoughness: 0.05, side: two }),
    lampchrome: solid({ emissive: 0x1c1e22, color: 0xffffff, metalness: 1, roughness: 0.2 }),
    chrome: solid({ color: 0xe9ebee, metalness: 1, roughness: 0.045 }),
    steelp: solid({ color: 0xd6d9dd, metalness: 1, roughness: 0.13 }),
    steel: solid({ color: 0x77787b, metalness: 1, roughness: 0.4 }),
    silver: solid({ color: 0xa3a5a9, metalness: 0.9, roughness: 0.33 }),
    mirror: solid({ color: 0xf2f4f6, metalness: 1, roughness: 0.01 }),
    underside: solid({ color: 0x060606, roughness: 0.95, side: two }),
    meshlight: solid({ color: 0xa9adb0, metalness: 0.85, roughness: 0.38, alphaMap: holes(), alphaTest: 0.5, side: two }),
    mesh: solid({ color: 0x0b0b0c, metalness: 0.6, roughness: 0.4, alphaMap: holes(), alphaTest: 0.5, side: two }),
    fabric: solid({ color: 0x0c0c0e, roughness: 1, normalMap: grain3, normalScale: v(0.9), side: two }),
    fabric2: solid({ color: 0x161618, roughness: 1, normalMap: grain3, normalScale: v(0.9), side: two }),
    carpet: solid({ color: 0x0b0a09, roughness: 1, normalMap: grain3, normalScale: v(1.2), side: two }),
    blue: solid({ color: 0x0b3fae, metalness: 0.8, roughness: 0.25 }),
    steelblue: solid({ color: 0x0b1118, metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    amber: solid({ color: 0xf08a18, roughness: 0.25, clearcoat: 1 }),
    screen: solid({ color: 0x030405, roughness: 0.1 }),
    redlens: solid({ color: 0xa00c0a, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.02 }),
    glass_front: pane(0.64, 0), glass_side: pane(0.24, 0), glass_rear: pane(0.14, 0.01),
    lampclear: pane(0.06, 0.01, 1.58), lens: pane(0.05, 0.01), smoke: pane(0.955, 0.02),
    lens_fog: solid({ map: tex('lens_fog', true), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02 }),
    lens_marker: solid({ map: tex('lens_marker', true), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02 }),
    plate_front: solid({ map: tex('plate_front', true), roughness: 0.35 }),
    plate_rear: solid({ map: tex('plate_rear', true), roughness: 0.4, color: 0xc4c4c4 }),
    badge: solid({ map: tex('badge', true), roughness: 0.25, metalness: 0.4, clearcoat: 1 }),
    nos: solid({ map: tex('nos', true), roughness: 0.35 }),
    gauge_tach: solid({ map: tex('gauge_tach', true), roughness: 0.3 }),
    gauge_speed: solid({ map: tex('gauge_speed', true), roughness: 0.3 }),
    gauge_small: solid({ map: tex('gauge_small', true), roughness: 0.3 }),
    decal_veil: decal('veil', { roughness: 0.7, color: 0xc4c4c8 }),
    decal_banner: decal('banner'), decal_seat: decal('seat', { roughness: 0.9 }), decal_spoke: decal('spoke', { side: two, opacity: 0.5 }),
    decal_tire_f: decal('tire_f', { roughness: 0.8 }), decal_tire_r: decal('tire_r', { roughness: 0.8 }),
  };
  if (other) Object.assign(all, other.make({ solid, pane, decal, tex, v }));
  // scratches and scuffs on everything that is painted
  const worn: Record<string, Node> = {};
  if (marks) for (const name of ['orange', 'white', 'black', 'hoodblack', 'gloss', 'carbon']) {
    if (!all[name]) continue;
    const m = all[name], w = marksHere(marks) as Node, tone = (materialColor as Node).mul(float(1).sub(w.w)).add(w.xyz);
    worn[name] = w.w; m.colorNode = tone; m.roughnessNode = mix(materialRoughness as Node, float(0.5), w.w) as Node;
    if (live.cube) m.emissiveNode = (materialEmissive as Node).add(nightAround(m.specularIntensity, tone));
  }
  {
    const m = all.core, at = attribute<'vec2'>('uv', 'vec2') as Node, line = (v: Node, n: number): Node => { const u = v.mul(n) as Node, w = u.fwidth().max(0.02) as Node, d = u.fract().sub(0.5).abs() as Node; return mix(smoothstep(float(0.3).sub(w), float(0.3).add(w), d), float(0.45), smoothstep(0.35, 0.9, w)) as Node; };
    const tube = line(at.y, 95), fin = line(at.x, 330).mul(0.45).add(0.3) as Node, tone = (materialColor as Node).mul(mix(fin.mul(0.5), float(1), tube)) as Node;
    m.colorNode = tone;
    if (live.cube) m.emissiveNode = (materialEmissive as Node).add(nightAround(m.specularIntensity, tone));
  }
  // rims: dull grey scratches running round where they rubbed
  if (marks) for (const name of ['chrome', 'steelp', 'wheel', 'wheellip']) {
    if (!all[name]) continue;
    const m = all[name], p = attribute<'vec3'>('position', 'vec3') as Node, h = attribute<'float'>('hurt', 'float') as Node, away = p.yz.length() as Node;
    const round = p.yz.div(away.max(0.001)) as Node, lines = mx_noise_float(vec3(away.mul(420), round.mul(1.6))).mul(0.75).add(mx_noise_float(vec3(away.mul(30), round.mul(2.5))).mul(0.55)) as Node;
    const s = smoothstep(0, 0.3, lines.add(h.mul(0.45)).add(smoothstep(0.12, 0.24, away).mul(0.3)).sub(0.5)).mul(smoothstep(0, 0.1, h)).mul(0.75) as Node, tone = mix(materialColor as Node, vec3(0.2, 0.195, 0.19), s) as Node;
    m.colorNode = tone; m.roughnessNode = mix(materialRoughness as Node, float(0.6), s) as Node;
    if (live.cube) m.emissiveNode = (materialEmissive as Node).add(nightAround(m.specularIntensity, tone));
  }
  // the glossy parts share one clear coat that mirrors the road, see rx7Coat.ts
  for (const [name, strength] of Object.entries({ orange: 1, white: 1, black: 1.25, hoodblack: 1.1, gloss: 1.3, frit: 1.2, smoke: 1.3 })) {
    if (!all[name]) continue;
    const m = all[name], tint = name === 'smoke' ? all.smoke.opacity : 1;
    m.clearcoat = 0;
    if (name !== 'orange') m.envMapIntensity = (live.cube ? 0 : SKY * 0.35);
    if (name === 'smoke') m.specularIntensity = 0;
    m.outputNode = coat(env, name === 'orange' ? paintLook(worn[name] ?? float(0)) : name === 'smoke' ? output.rgb : name === 'white' && live.cube ? paintAtNight(worn[name] ?? float(0), vec3(0.62, 0.65, 0.7)) : plainLook(), name === 'orange' ? paint.gloss : strength, float(tint), name === 'orange', worn[name]);
  }
  // bent and torn-off panels show their inside
  for (const name of ['orange', 'white', 'black', 'hoodblack', 'gloss']) if (all[name]) { all[name].side = two; all[name].shadowSide = THREE.BackSide; }
  if (live.cube) { const p = all.plate ?? all.plate_rear; p.emissive.set(0xfff0dc); p.emissiveMap = p.map; p.emissiveIntensity = 0.16; }
  for (const [name, m] of Object.entries(all)) m.name = name;
  await Promise.all(waiting);
  return all;
}

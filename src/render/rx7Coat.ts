import { PHONE } from '../device.ts';
import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, cubeTexture, dot, equirectUV, float, int, min, mix, mod, mx_noise_float, normalWorldGeometry, positionWorld, reflect, renderGroup, sin, smoothstep, texture, uniform, uniformArray, vec2, vec3, vec4 } from 'three/tsl';
import { paint } from './rx7Paint.ts';
import { HALF_WIDTH, LANE_WIDTH } from '../sim/road.ts';

// The clear coat of the RX-7. A still picture of a sky cannot show that the car moves, so each glossy pixel
// follows its mirrored ray by hand: into the clouds, the far hills, the barrier with its posts, or the road
// with its lane lines, all at the place where the car really is. This replaces the standard clear coat, so
// it costs about the same.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Where the car is on the road, set every frame. */
export const street = {
  car: uniform(new THREE.Vector2()).setGroup(renderGroup),
  /** which way the road runs here */
  ahead: uniform(new THREE.Vector2(0, -1)).setGroup(renderGroup),
  /** metres from the middle of the road, metres along it */
  at: uniform(new THREE.Vector2()).setGroup(renderGroup),
  sky: uniform(1).setGroup(renderGroup),
  /** height of the road under the car */
  floor: uniform(0).setGroup(renderGroup),
  /** tail lamps, right one, in the car's own metres; w = strength */
  tail: uniform(new THREE.Vector4(0.6, 0.8, 2.1, 0)).setGroup(renderGroup),
  sun: uniform(new THREE.Vector3(0.45, 0.82, 0.34).normalize()).setGroup(renderGroup),
};
/** On the night map the paint mirrors a small live picture of everything around the car instead. */
export const live: { cube: THREE.CubeTexture | null } = { cube: null };
/** where the car was when each side of that picture was drawn, and the street around it: half width, lamp height */
export const caught = uniformArray(Array.from({ length: 6 }, () => new THREE.Vector3())).setGroup(renderGroup) as N;
export const streetSize = uniform(new THREE.Vector2(6.2, 9.2)).setGroup(renderGroup) as N;

/** the same for the softer copies, which are only made once per round: they are older than the sharp picture */
export const caughtSoft = uniformArray(Array.from({ length: 6 }, () => new THREE.Vector3())).setGroup(renderGroup) as N;

/** The spot ray `r` hits, seen from where that side of the picture was drawn. The picture is a few frames old, so the ray
 *  is followed to the wall, road or lamp row: lights slide past instead of turning with the car. */
const hitBy = (r: N): N => {
  const across: N = vec2(street.ahead.y.negate(), street.ahead.x), side: N = r.x.mul(across.x).add(r.z.mul(across.y)), d: N = street.at.x.add(dot(positionWorld.xz.sub(street.car), across)), h: N = positionWorld.y.sub(street.floor);
  const toWall: N = streetSize.x.sub(d.mul(side.sign())).max(0.3).div(side.abs().max(0.002)), toTop: N = r.y.greaterThan(0).select(streetSize.y.sub(h), h.max(0.1)).div(r.y.abs().max(0.002));
  return positionWorld.add(r.mul(min(min(toWall, toTop), 140)));
};
/** guess the side from the ray, then once more from where that side was drawn */
const from = (hit: N, r: N, spots: N): N => {
  const at = (v: N): N => { const a: N = v.abs(); return spots.element(int(a.x.greaterThan(a.y).and(a.x.greaterThan(a.z)).select(v.x.greaterThan(0).select(0, 1), a.y.greaterThan(a.z).select(v.y.greaterThan(0).select(2, 3), v.z.greaterThan(0).select(4, 5))))); };
  return hit.sub(at(hit.sub(at(r))));
};
/** Light coming back along ray `r`: `level` 0 is sharp, each step twice as soft. */
export const mirrored = (r: N, level: N | number): N => Fn(() => {
  const hit: N = hitBy(r).toVar(), l: N = float(level).toVar();
  const sharp: N = (cubeTexture(live.cube!, from(hit, r, caught)) as N).level(float(0)).rgb, soft: N = (cubeTexture(live.cube!, from(hit, r, caughtSoft)) as N).level(l.max(1)).rgb;
  return mix(sharp, soft, l.clamp(0, 1));
})();
/** how bright things that are only painted bright are: smoke, broken glass. 1 by day */
export const daylight = uniform(1);
const POSTS = 24, WALL = 0.86;


const seenAtNight = (): N => Fn(() => {
  const nor: N = normalWorldGeometry, eye: N = positionWorld.sub(cameraPosition).normalize();
  // rain drops: small bumps that each catch their own bit of light
  const p: N = attribute('position', 'vec3').mul(38), id: N = p.floor(), jit: N = (k: number) => sin(dot(id, vec3(12.99 + k, 78.23 - k, 37.72 + k * 2))).mul(43758.5).fract();
  const q: N = p.fract().sub(0.5).sub(vec3(jit(0), jit(1), jit(2)).sub(0.5).mul(0.5)), big: N = jit(3).mul(0.2).add(0.06);
  const drop: N = smoothstep(big, big.mul(0.6), q.length()).mul(smoothstep(0.42, 0.5, jit(4))).mul(smoothstep(16, 6, positionWorld.sub(cameraPosition).length()));
  const n0: N = dot(nor, eye).greaterThan(0).select(nor.negate(), nor), n: N = n0.add(q.mul(drop).mul(3.4)).normalize(), r: N = reflect(eye, n).toVar();
  const sharp: N = mirrored(r, 0.4).min(40), wide: N = mirrored(r, 3.6).min(12);
  const c: N = sharp.mul(0.8).add(wide.mul(0.45));
  return vec4(c, float(1).sub(dot(n, eye.negate()).clamp(0, 1)).pow(5));
})();

/** What a mirror at this spot would show. */
const seen = (env: THREE.Texture): N => Fn(() => {
  const nor: N = normalWorldGeometry;
  const eye: N = positionWorld.sub(cameraPosition).normalize();
  const n: N = dot(nor, eye).greaterThan(0).select(nor.negate(), nor);
  const r: N = reflect(eye, n).toVar();
  const p: N = positionWorld;
  const side: N = vec2((street.ahead as N).y.negate(), (street.ahead as N).x);
  const off: N = p.xz.sub(street.car);
  const x: N = dot(off, side).add((street.at as N).x), z: N = dot(off, street.ahead).add((street.at as N).y);
  const rx: N = dot(r.xz, side), rz: N = dot(r.xz, street.ahead), up: N = r.y;

  // lower sky a little bluer and darker than the light it gives, as in the photos
  const clouds: N = (texture(env, equirectUV(r)) as N).level(float(0)).rgb.mul(vec3(0.62, 0.7, 0.8)).mul(smoothstep(-0.1, 0.75, up).mul(0.35).add(0.72));
  // uneven far hills and trees along the horizon
  const hill: N = PHONE
    ? sin(rx.mul(7).add(rz.mul(4))).mul(sin(rz.mul(9).sub(rx.mul(5)))).mul(0.018).add(0.05)
    : mx_noise_float((vec2(rx, rz) as N).normalize().mul(9)).mul(0.022).add(0.05);
  const col: N = mix(vec3(0.17, 0.185, 0.19), clouds, smoothstep(hill.sub(0.012), hill.add(0.012), up)).toVar();

  // road
  const down: N = p.y.max(0.02).div(up.negate().max(0.002));
  const gx: N = x.add(rx.mul(down)), gz: N = z.add(rz.mul(down));
  const lane: N = abs(mod(gx.add(LANE_WIDTH * 40), LANE_WIDTH).sub(LANE_WIDTH / 2));
  const dash: N = float(1).sub(smoothstep(0.1, 0.2, lane)).mul(float(1).sub(smoothstep(1.7, 2, abs(mod(gz, 12).sub(6)))));
  const soft: N = float(1).sub(smoothstep(14, 60, down));
  const tar: N = vec3(0.105, 0.105, 0.11).add(dash.mul(soft).mul(0.55));
  const floor: N = mix(vec3(0.3, 0.31, 0.32), tar, float(1).sub(smoothstep(HALF_WIDTH - 0.2, HALF_WIDTH, abs(gx))));
  col.assign(mix(col, mix(floor, vec3(0.36, 0.38, 0.4), smoothstep(40, 260, down)), smoothstep(0.004, -0.004, up)));

  // barrier and its posts, on whichever side the ray leaves
  const s: N = rx.greaterThan(0).select(float(1), float(-1));
  const t: N = s.mul(HALF_WIDTH).sub(x).div(s.mul(abs(rx).max(0.02)));
  const h: N = p.y.add(up.mul(t)), wz: N = z.add(rz.mul(t));
  const near: N = float(1).sub(smoothstep(60, 170, t));
  const wall: N = smoothstep(-0.02, 0.02, h).mul(float(1).sub(smoothstep(WALL - 0.03, WALL + 0.03, h)));
  const joint: N = smoothstep(0.02, 0.09, abs(mod(wz, 6).sub(3))).mul(0.25).add(0.75);
  col.assign(mix(col, vec3(0.3, 0.31, 0.33).mul(joint).mul(smoothstep(0, WALL, h).mul(0.6).add(0.55)), wall.mul(near)));
  const post: N = float(1).sub(smoothstep(0.08, 0.16, abs(mod(wz, POSTS).sub(POSTS / 2)))).mul(smoothstep(WALL, WALL + 0.05, h)).mul(float(1).sub(smoothstep(4.4, 4.5, h)));
  col.assign(mix(col, vec3(0.13), post.mul(near)));

  const glare: N = smoothstep(0.9985, 0.9996, dot(r, street.sun as N)).mul(26).add(smoothstep(0.96, 1, dot(r, street.sun as N)).mul(0.5));
  const edge: N = float(1).sub(dot(n, eye.negate()).clamp(0, 1));
  return vec4(col.mul(street.sky).add(vec3(1, 0.95, 0.86).mul(glare)), edge.pow(5));
})();

/** Puts a clear coat over a finished colour. `strength` 1 is fresh lacquer. */
export function coat(env: THREE.Texture, under: N, strength: N, alpha: N, warm = false, worn: N = float(0)): N {
  const s: N = live.cube ? seenAtNight() : seen(env), hollow: N = smoothstep(0.02, 0.38, attribute('_ao', 'float'));
  const f: N = s.w.mul(0.96).add(live.cube ? 0.1 : 0.043).mul(strength).mul(hollow).mul(float(1).sub(worn.mul(0.8)));
  return vec4(under.mul(float(1).sub(f)).add(s.xyz.mul(warm ? paint.mirror : vec3(1)).mul(f)), alpha);
}

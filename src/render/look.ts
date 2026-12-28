import * as THREE from 'three/webgpu';
import { abs, clamp, color, fog, float, fwidth, max, min, mix, mod, normalWorldGeometry, positionWorld, rangeFogFactor, smoothstep, texture, uv, vec2 } from 'three/tsl';
import { BUDGET } from '../device.ts';
import { LANES, LANE_WIDTH } from '../sim/road.ts';
import { Rng } from '../sim/rng.ts';

export const HAZE = 0xb9bec4;

/** Soft neutral sky, haze and one sun. */
export function lightScene(scene: THREE.Scene): THREE.DirectionalLight {
  const up = normalWorldGeometry.y;
  scene.backgroundNode = mix(color(HAZE), color(0x7f8b99), smoothstep(0.02, 0.6, up));
  scene.fogNode = fog(color(HAZE), rangeFogFactor(90, 1250));
  scene.add(new THREE.HemisphereLight(0xdfe6ee, 0x6d6a66, 1.5));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(BUDGET.shadow, BUDGET.shadow);
  const c = sun.shadow.camera;
  c.left = c.bottom = -BUDGET.shadowSize / 2; c.right = c.top = BUDGET.shadowSize / 2; c.near = 1; c.far = 160;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  return sun;
}

function grainTexture(): THREE.DataTexture {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  const r = new Rng(99);
  for (let i = 0; i < n * n; i++) {
    const v = 128 + (r.next() + r.next() + r.next() - 1.5) * 74;
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/**
 * Asphalt with painted lines. Lines are drawn by coverage per pixel, so they
 * fade with distance instead of flickering. uv.x = metres from the centreline,
 * uv.y = metres along the current road piece.
 */
export function roadMaterial(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.93, metalness: 0 });
  const d = uv().x;
  const s = uv().y;
  const wd = max(fwidth(d), 0.0005);
  const ws = max(fwidth(s), 0.0005);
  const cover = (dist: ReturnType<typeof float>, half: number, w: ReturnType<typeof float>) =>
    clamp(float(half).sub(dist).div(w).add(0.5), 0, 1).mul(min(float(half * 2).div(w), 1));

  const edge = (LANES * LANE_WIDTH) / 2;
  const toLane = abs(mod(d.add(LANE_WIDTH * 40), LANE_WIDTH).sub(LANE_WIDTH / 2)) as unknown as ReturnType<typeof float>;
  const inside = float(1).sub(smoothstep(edge - 1, edge - 0.9, abs(d)));
  const period = 12;
  const dashOn = cover(abs(mod(s, period).sub(period / 2)) as unknown as ReturnType<typeof float>, 1.8, ws as unknown as ReturnType<typeof float>);
  const dash = mix(dashOn, float(0.3), smoothstep(3, 9, ws));
  const inner = cover(toLane, 0.075, wd as unknown as ReturnType<typeof float>).mul(inside).mul(dash);
  const solid = cover(abs(abs(d).sub(edge)) as unknown as ReturnType<typeof float>, 0.09, wd as unknown as ReturnType<typeof float>);
  const paint = clamp(inner.add(solid), 0, 1);

  const grain = grainTexture();
  const fine = texture(grain, vec2(d, s).div(6)).r.sub(0.5);
  const broad = texture(grain, vec2(d.mul(3), s.mul(0.5)).div(120)).r.sub(0.5);
  // slightly darker where wheels run, and faint slab joints for a sense of speed
  const inLane = abs(mod(d.add(LANE_WIDTH * 40.5), LANE_WIDTH).sub(LANE_WIDTH / 2)) as unknown as ReturnType<typeof float>;
  const wear = smoothstep(0.55, 0.0, abs(inLane.sub(0.82))).mul(inside).mul(0.018);
  const joint = cover(abs(mod(s, 24).sub(12)) as unknown as ReturnType<typeof float>, 0.05, ws as unknown as ReturnType<typeof float>).mul(0.05);
  const base = float(0.115).add(fine.mul(0.075)).add(broad.mul(0.05)).sub(wear).sub(joint);
  const shade = mix(base, float(0.72).add(fine.mul(0.25)), paint.mul(0.92));
  m.colorNode = mix(color(0x000000), color(0xffffff), shade) as unknown as THREE.Node<'color'>;
  return m;
}

export function groundMaterial(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 });
  const g = positionWorld.x.mul(0); // flat tone on purpose
  m.colorNode = color(0x7d8084).add(g) as unknown as THREE.Node<'color'>;
  return m;
}

import * as THREE from 'three/webgpu';
import { attribute, float, uniform } from 'three/tsl';

// Above about 25 mph a five-spoke wheel turns so far between two frames that it seems to stand still or
// run backwards. Real eyes and cameras see a silver blur, so the spokes fade into one: a disc with the
// shape and the see-through gaps of the real spokes. A locked wheel shows its spokes at any speed.

export interface WheelLook {
  /** how far the wheel turns in one 60th of a second, radians */
  turn(perFrame: number): void;
}

const RINGS = 30, AROUND = 360;

/** Splits a wheel into what looks the same all the way round (rim, tire) and what does not (spokes, bolts). */
export function wheelBlur(hub: THREE.Object3D): WheelLook {
  const fade = uniform(0);
  const spokes: THREE.Mesh[] = [];
  let chrome: THREE.MeshPhysicalNodeMaterial | null = null, reach = 0;
  const cover = new Float32Array(RINGS * AROUND).fill(-1e9);
  const meshes: THREE.Mesh[] = [];
  hub.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  const metal = meshes.filter((m) => /^(chrome|steel|steelp|decal_spoke|wheel|wheellip|wheelcap)$/.test((m.material as THREE.Material).name));
  for (const m of metal) { const p = m.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) reach = Math.max(reach, Math.hypot(p.getY(i), p.getZ(i))); }
  const out = Math.sign(hub.parent ? hub.getWorldPosition(new THREE.Vector3()).x : hub.position.x) || 1;

  for (const m of metal) {
    const g = m.geometry, p = g.getAttribute('position'), index = g.index!;
    const faces = index.count / 3, bin = new Int32Array(faces), around = new Map<number, Set<number>>();
    for (let f = 0; f < faces; f++) {
      let x = 0, y = 0, z = 0;
      for (let e = 0; e < 3; e++) { const i = index.getX(f * 3 + e); x += p.getX(i) / 3; y += p.getY(i) / 3; z += p.getZ(i) / 3; }
      bin[f] = Math.round(Math.hypot(y, z) / 0.005) * 1000 + Math.round((x + 1) / 0.005);
      let s = around.get(bin[f]);
      if (!s) around.set(bin[f], (s = new Set()));
      s.add(Math.floor(((Math.atan2(z, y) / Math.PI + 1) / 2) * 36) % 36);
    }
    const round: number[] = [], other: number[] = [];
    for (let f = 0; f < faces; f++) (around.get(bin[f])!.size >= 30 ? round : other).push(index.getX(f * 3), index.getX(f * 3 + 1), index.getX(f * 3 + 2));
    if (!other.length) continue;
    // where the turning parts are, seen from the side: outermost surface per ring and angle
    for (let t = 0; t < other.length; t += 3) {
      const [a, b, c] = [other[t], other[t + 1], other[t + 2]];
      for (let u = 0; u <= 6; u++) for (let v = 0; u + v <= 6; v++) {
        const wa = u / 6, wb = v / 6, wc = 1 - wa - wb;
        const x = (p.getX(a) * wa + p.getX(b) * wb + p.getX(c) * wc) * out, y = p.getY(a) * wa + p.getY(b) * wb + p.getY(c) * wc, z = p.getZ(a) * wa + p.getZ(b) * wb + p.getZ(c) * wc;
        const k = Math.min(RINGS - 1, Math.floor((Math.hypot(y, z) / reach) * RINGS)) * AROUND + (Math.floor(((Math.atan2(z, y) / Math.PI + 1) / 2) * AROUND) % AROUND);
        if (x > cover[k]) cover[k] = x;
      }
    }
    const clean = m.material as THREE.MeshPhysicalNodeMaterial;
    if (clean.name === 'chrome') chrome = clean;
    const turning = new THREE.Mesh(g.clone(), clean.clone());
    turning.geometry.setIndex(other);
    const tm = turning.material as THREE.MeshPhysicalNodeMaterial;
    tm.name = clean.name; tm.lightsNode = clean.lightsNode; tm.transparent = true;
    if (!clean.transparent) tm.opacityNode = float(1).sub(fade);
    turning.renderOrder = m.renderOrder;
    turning.receiveShadow = m.receiveShadow;
    m.add(turning);
    spokes.push(turning);
    g.setIndex(round);
    if (!round.length) (m as unknown as { layers: THREE.Layers }).layers.disableAll();
  }

  // writing on the tire smears too, but never quite disappears
  for (const m of meshes) {
    const clean = m.material as THREE.MeshPhysicalNodeMaterial;
    if (!clean.name.startsWith('decal_tire')) continue;
    const t = clean.clone();
    t.name = clean.name; t.lightsNode = clean.lightsNode; t.opacity = 1;
    m.material = t;
    spokes.push(m);
  }

  const at: number[] = [], alpha: number[] = [], ao: number[] = [], idx: number[] = [];
  const SEG = 64;
  // average profile, then smoothed: a real blur has soft bands, not grooves
  let depth: number[] = [], seen: number[] = [], last = 0;
  for (let r = 0; r < RINGS; r++) {
    let n = 0, x = 0;
    for (let a = 0; a < AROUND; a++) { const v = cover[r * AROUND + a]; if (v > -1e8) { n++; x += v; } }
    if (n) last = x / n;
    depth.push(last); seen.push(n / AROUND);
  }
  const soft = (l: number[]): number[] => l.map((v, i) => (l[Math.max(0, i - 1)] + v * 2 + l[Math.min(l.length - 1, i + 1)]) / 4);
  for (let k = 0; k < 6; k++) depth = soft(depth);
  for (let k = 0; k < 2; k++) seen = soft(seen);
  for (let r = 0; r < RINGS; r++) {
    for (let s = 0; s <= SEG; s++) {
      const w = (s / SEG) * Math.PI * 2, q = ((r + 0.5) / RINGS) * reach;
      at.push(depth[r] * out, Math.cos(w) * q, Math.sin(w) * q); alpha.push(seen[r]); ao.push(0.85);
      if (r && s < SEG) { const i = r * (SEG + 1) + s, j = i - SEG - 1; if (out > 0) idx.push(j, i, i + 1, j, i + 1, j + 1); else idx.push(j, i + 1, i, j, j + 1, i + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aCover', new THREE.Float32BufferAttribute(alpha, 1));
  g.setAttribute('_ao', new THREE.Float32BufferAttribute(ao, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const smear = (chrome ?? ((metal.find((m) => (m.material as THREE.Material).name === 'wheel') ?? metal[0]).material as THREE.MeshPhysicalNodeMaterial)).clone() as THREE.MeshPhysicalNodeMaterial;
  smear.name = 'spoke_blur';
  smear.lightsNode = (chrome ?? ((metal.find((m) => (m.material as THREE.Material).name === 'wheel') ?? metal[0]).material as THREE.MeshPhysicalNodeMaterial)).lightsNode;
  smear.roughness = 0.62;
  if (chrome) smear.color.setRGB(0.72, 0.73, 0.75);
  smear.transparent = true; smear.depthWrite = false; smear.side = THREE.DoubleSide;
  smear.opacityNode = attribute<'float'>('aCover', 'float').mul(fade).mul(0.74);
  const disc = new THREE.Mesh(g, smear);
  disc.name = 'spoke blur';
  disc.renderOrder = 1;
  hub.add(disc);

  let was = -1;
  return {
    turn(perFrame) {
      // five spokes: 36 degrees a frame is where they start to run backwards
      const t = Math.min(1, Math.max(0, (Math.abs(perFrame) - 0.26) / 0.3)), f = Math.round(t * t * (3 - 2 * t) * 100) / 100;
      if (f === was) return;
      was = f;
      fade.value = f;
      disc.visible = f > 0;
      for (const s of spokes) {
        const m = s.material as THREE.MeshPhysicalNodeMaterial;
        if (m.name.startsWith('decal')) m.opacity = m.name === 'decal_spoke' ? 1 - f : 1 - 0.8 * f;
        else s.visible = f < 1;
      }
    },
  };
}

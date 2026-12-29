import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { lookById, type Wearing } from '../garage/looks.ts';

// Colours of the RX-7. The orange was matched to photos with fixed corrections; other colours need neutral ones.
// Everything here only changes numbers the graphics chip already reads, so a new colour never rebuilds a material.
const ORANGE = { night: [0.62, 0.86, 0.5], shade: [0.86, 0.72, 0.5], sun: [0.94, 0.94, 0.15], mirror: [1.05, 0.9, 0.7] } as const;
const OTHER = { night: [0.68, 0.7, 0.72], shade: [0.74, 0.76, 0.8], sun: [0.94, 0.94, 0.94], mirror: [1, 0.98, 0.96] } as const;
const v = (c: readonly number[]): THREE.Vector3 => new THREE.Vector3(c[0], c[1], c[2]);

export const paint = {
  night: uniform(v(ORANGE.night)), shade: uniform(v(ORANGE.shade)), sun: uniform(v(ORANGE.sun)), mirror: uniform(v(ORANGE.mirror)),
  /** strength of the clear coat: 1 gloss, near 0 matte */
  gloss: uniform(1),
  /** the paint as chips on the road, linear */
  chip: [0.75, 0.16, 0.01] as [number, number, number],
};

const GLOSS: Record<string, number> = { gloss: 1, satin: 0.34, matte: 0.07, wet: 1.45 };
/** how dark the side and rear glass is; the factory values are in rx7Materials.ts */
const TINT: Record<string, [side: number, rear: number]> = { clear: [0.24, 0.14], light: [0.48, 0.42], dark: [0.72, 0.7], limo: [0.93, 0.93] };
/** rims: metal look and roughness */
const RIM: Record<string, [metal: number, rough: number]> = { chrome: [1, 0.045], wbronze: [0.85, 0.3], wgold: [0.9, 0.22], wgrey: [0.75, 0.32] };
type Mat = THREE.MeshPhysicalNodeMaterial;

/** Finds the paintable pieces once. The returned function dresses the car. */
export function wardrobe(root: THREE.Object3D, wheels: THREE.Object3D[]): (w: Readonly<Wearing>) => void {
  const named = new Map<string, Set<Mat>>(), own = new Map<Mat, Mat>();
  const add = (key: string, m: Mat): void => { let s = named.get(key); if (!s) named.set(key, (s = new Set())); s.add(m); };
  // rims and rear calipers share their metal with other parts of the car: give them their own
  const apart = (m: Mat): Mat => { let c = own.get(m); if (!c) { c = m.clone() as Mat; c.name = m.name; c.lightsNode = m.lightsNode; own.set(m, c); } return c; };
  for (const w of wheels) w.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const m = o.material as Mat;
    let onCaliper = false;
    for (let p: THREE.Object3D | null = o; p && p !== w; p = p.parent) if (p.name.startsWith('caliper')) onCaliper = true;
    if (onCaliper && /^(caliper|silver)$/.test(m.name)) { o.material = apart(m); add('caliper', o.material as Mat); }
    else if (m.name === 'spoke_blur') add('blur', m);
    else if (m.name === 'chrome') { if (!m.transparent) o.material = apart(m); add('rim', o.material as Mat); }
  });
  root.traverse((o) => { if (o instanceof THREE.Mesh) { const m = o.material as Mat; if (/^(orange|orangeshade|glass_side|glass_rear)$/.test(m.name)) add(m.name, m); } });
  const each = (key: string, f: (m: Mat) => void): void => { for (const m of named.get(key) ?? []) f(m); };
  const color = (id: string): THREE.Color => new THREE.Color(lookById.get(id)?.color ?? '#888');
  const factory = new Map<Mat, THREE.Color>();
  each('caliper', (m) => factory.set(m, m.color.clone()));

  return (w) => {
    const orange = w.paint === 'orange', set = orange ? ORANGE : OTHER, c = color(w.paint);
    for (const k of ['night', 'shade', 'sun', 'mirror'] as const) paint[k].value.set(...(set[k] as unknown as [number, number, number]));
    paint.gloss.value = GLOSS[w.finish] ?? 1;
    if (orange) { c.setRGB(0.95, 0.098, 0); paint.chip = [0.75, 0.16, 0.01]; } else paint.chip = [c.r, c.g, c.b];
    each('orange', (m) => m.color.copy(c));
    each('orangeshade', (m) => { if (orange) m.color.setRGB(0.17, 0.022, 0); else m.color.copy(c).multiplyScalar(0.18); });
    const rim = color(w.wheels), [metal, rough] = RIM[w.wheels] ?? [0.15, 0.3];
    each('rim', (m) => { m.color.copy(rim); m.metalness = metal; m.roughness = rough; });
    each('blur', (m) => { if (w.wheels === 'chrome') { m.color.setRGB(0.72, 0.73, 0.75); m.metalness = 1; } else { m.color.copy(rim).multiplyScalar(0.8); m.metalness = metal; } });
    const cal = color(w.calipers);
    each('caliper', (m) => m.color.copy(w.calipers === 'cstock' ? factory.get(m)! : cal));
    const [side, rear] = TINT[w.tint] ?? TINT.clear;
    each('glass_side', (m) => { m.opacity = side; }); each('glass_rear', (m) => { m.opacity = rear; });
  };
}

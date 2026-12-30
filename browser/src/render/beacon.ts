import * as THREE from 'three/webgpu';
import { night } from '../world/night.ts';

const RED = [1, 0.05, 0.02], BLUE = [0.08, 0.2, 1], BEAT = 0.085;
/** which lamps fire in which of the eight beats: the left three twice, then the right three twice */
const fires = (lamp: number, beat: number): boolean => (lamp < 3 ? beat === 0 || beat === 2 : beat === 4 || beat === 6);

/** The lamps on the roof. Each has its own glow; together they colour the road and the walls around the car. */
export class Beacon {
  on = false;
  private lamps: { mats: THREE.MeshPhysicalNodeMaterial[]; glow: THREE.Sprite | null; level: number }[] = [];
  private bar: THREE.Object3D | undefined;
  constructor(root: THREE.Object3D, body: THREE.Object3D, flare: ((c: number[]) => THREE.Sprite) | null) {
    root.updateMatrixWorld(true);
    this.bar = root.getObjectByName('lightbar');
    for (let i = 1; i <= 6; i++) {
      const o = root.getObjectByName(`lightbar_lamp_${i}`); if (!o) continue;
      const mats: THREE.MeshPhysicalNodeMaterial[] = []; let blue = false;
      o.traverse((m) => { if (!(m instanceof THREE.Mesh)) return; const was = m.material as THREE.MeshPhysicalNodeMaterial; if (!was.name.startsWith('flash')) return; blue = was.name === 'flash_blue'; const own = was.clone(); own.name = was.name; own.lightsNode = was.lightsNode; m.material = own; mats.push(own); });
      let glow: THREE.Sprite | null = null;
      if (flare) { glow = flare(blue ? BLUE : RED); const b = new THREE.Box3().setFromObject(o); body.worldToLocal(b.getCenter(glow.position)); glow.position.y += 0.03; glow.scale.setScalar(1.3); glow.visible = false; body.add(glow); }
      this.lamps.push({ mats, glow, level: 0 });
    }
  }
  update(clock: number, dt: number): void {
    const beat = Math.floor(clock / BEAT) % 8; let red = 0, blue = 0;
    this.lamps.forEach((l, i) => {
      const want = this.on && fires(i, beat) ? 1 : 0;
      l.level = want > l.level ? 1 : l.level * Math.exp(-dt * 22); if (l.level < 0.01) l.level = 0; // a strobe is instant on and fades like a coil
      for (const m of l.mats) m.emissiveIntensity = l.level * 26;
      if (l.glow) { l.glow.visible = l.level > 0.04 && !!this.bar?.visible; l.glow.scale.setScalar(0.7 + l.level * 0.9); }
      if (i === 4) blue += l.level; else red += l.level;
    });
    night.beacon.value.set(red * 0.5, blue * 1.6, clock * 7.5, 0);
  }
  /** every lamp lit once, while loading */
  preview(on: boolean): void { for (const l of this.lamps) if (l.glow) l.glow.visible = on; }
}

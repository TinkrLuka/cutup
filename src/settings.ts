import { CAMERA_SLIDERS, DEFAULT_CAMERA, DEFAULT_TUNE, TUNE_SLIDERS, type CameraTune, type PresetId, type SliderDef, type Tune } from './sim/params.ts';

const KEY = 'cutup.settings.v1';

export class Settings {
  readonly tunes: Record<PresetId, Tune> = { grip: { ...DEFAULT_TUNE.grip }, drift: { ...DEFAULT_TUNE.drift } };
  readonly camera: CameraTune = { ...DEFAULT_CAMERA };
  density = 0.9;
  /** how easily cars break, 0 = never for good */
  damage = 1;
  /** 0 = raw crash physics, 1 = you can hit cars and usually keep going */
  forgive = 1;

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (!saved) return;
      this.merge(this.tunes.grip, saved.grip, TUNE_SLIDERS);
      this.merge(this.tunes.drift, saved.drift, TUNE_SLIDERS);
      this.merge(this.camera, saved.camera, CAMERA_SLIDERS);
      if (Number.isFinite(saved.damage)) this.damage = Math.min(2, Math.max(0, saved.damage));
      if (Number.isFinite(saved.forgive)) this.forgive = Math.min(1, Math.max(0, saved.forgive));
      if (saved.version !== 2) {
        // saved before the higher camera and heavier traffic: take the new view, keep the rest
        this.camera.distance = DEFAULT_CAMERA.distance;
        this.camera.height = DEFAULT_CAMERA.height;
        return;
      }
      if (Number.isFinite(saved.density)) this.density = Math.min(1, Math.max(0.1, saved.density));
    } catch { /* unreadable settings: keep the defaults */ }
  }

  private merge<T>(into: T, from: Record<string, unknown> | undefined, defs: SliderDef<T>[]): void {
    for (const d of defs) {
      const v = from?.[d.key];
      if (typeof v === 'number' && Number.isFinite(v)) (into as Record<string, number>)[d.key] = Math.min(d.max, Math.max(d.min, v));
    }
  }

  save(): void {
    try { localStorage.setItem(KEY, this.text()); } catch { /* private window */ }
  }

  text(): string {
    return JSON.stringify({ grip: this.tunes.grip, drift: this.tunes.drift, camera: this.camera, density: this.density, damage: this.damage, forgive: this.forgive, version: 2 }, null, 2);
  }

  reset(id: PresetId): void {
    Object.assign(this.tunes[id], DEFAULT_TUNE[id]);
    Object.assign(this.camera, DEFAULT_CAMERA);
    this.density = 0.9;
    this.damage = 1;
    this.forgive = 1;
    this.save();
  }
}

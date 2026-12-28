import { DEFAULT_CAMERA, DEFAULT_TUNE, type CameraTune, type PresetId, type Tune } from './sim/params.ts';
import { allSliders, type Slider } from './tuning.ts';

const KEY = 'cutup.settings.v2';
const OLD = 'cutup.settings.v1';
const CARS: PresetId[] = ['grip', 'drift'];

export class Settings {
  readonly tunes: Record<PresetId, Tune> = { grip: { ...DEFAULT_TUNE.grip }, drift: { ...DEFAULT_TUNE.drift } };
  readonly camera: CameraTune = { ...DEFAULT_CAMERA };
  density = 0.9;
  /** how easily cars break, 0 = never for good */
  damage = 1;
  /** 0 = raw crash physics, 1 = you can hit cars and usually keep going */
  forgive = 1;
  /** which body is drawn; both drive the same */
  body: 'rx7' | 'plain' = 'rx7';
  readonly sliders: Slider[] = allSliders(this.tunes, this.camera, this);

  constructor() {
    try { if (localStorage.getItem('cutup.body') === 'plain') this.body = 'plain'; } catch { /* private window */ }
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) this.load(JSON.parse(saved));
      else this.loadOld(JSON.parse(localStorage.getItem(OLD) ?? 'null'));
    } catch { /* unreadable settings: keep the defaults */ }
  }

  /** Only sliders that were moved are stored, by name. */
  changes(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const s of this.sliders) {
      if (s.car) { for (const p of CARS) if (s.get(p) !== s.start(p) && s.get(p) === s.get(p)) out[`${p}/${s.id}`] = s.get(p); }
      else if (s.get('grip') !== s.start('grip')) out[s.id] = s.get('grip');
    }
    return out;
  }

  load(from: Record<string, unknown>): void {
    for (const s of this.sliders) {
      for (const p of CARS) {
        const v = from[s.car ? `${p}/${s.id}` : s.id];
        if (typeof v === 'number' && Number.isFinite(v)) s.set(p, Math.min(s.max, Math.max(s.min, v)));
      }
    }
  }

  /** Settings saved before every number had a slider. */
  private loadOld(old: Record<string, unknown> | null): void {
    if (!old) return;
    const flat: Record<string, unknown> = { density: old.density, damage: old.damage, forgive: old.forgive };
    for (const p of CARS) for (const [k, v] of Object.entries((old[p] ?? {}) as object)) flat[`${p}/tune.${k}`] = v;
    for (const [k, v] of Object.entries((old.camera ?? {}) as object)) flat[`camera.${k}`] = v;
    if (old.version !== 2) { delete flat['camera.distance']; delete flat['camera.height']; delete flat.density; }
    this.load(flat);
  }

  save(): void {
    try { localStorage.setItem(KEY, JSON.stringify(this.changes())); } catch { /* private window */ }
  }

  saveBody(): void {
    try { localStorage.setItem('cutup.body', this.body); } catch { /* private window */ }
  }

  text(): string { return JSON.stringify(this.changes(), null, 2); }

  /** Back to the start: one car's sliders, or everything. */
  reset(id: PresetId | 'all'): void {
    for (const s of this.sliders) for (const p of CARS) if (id === 'all' || (s.car && p === id)) { if (Number.isFinite(s.start(p))) s.set(p, s.start(p)); }
    this.save();
  }
}

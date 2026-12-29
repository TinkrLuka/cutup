import { DEFAULT_CAMERA, PRESETS, type CameraTune, type PresetId, type Tune } from './sim/params.ts';
import { STOCK } from './garage/stock.ts';
import { allSliders, type Slider } from './tuning.ts';

/** what a player can change while playing: how busy the road is, the camera, the volume */
const KEY = 'cutup.player.v1';
/** every slider, only read and written with ?tune in the address */
const DEV = 'cutup.tune.v1';
/** sliders from before the garage. They changed the car itself, so they are kept here but not used. */
const OLD = ['cutup.settings.v2', 'cutup.settings.v1'];
export const BACKUP = 'cutup.settings.backup';
const CARS = PRESETS;
const players = (id: string): boolean => id === 'density' || id.startsWith('camera.');

export class Settings {
  readonly tunes: Record<PresetId, Tune> = { grip: { ...STOCK.grip }, drift: { ...STOCK.drift }, cop: { ...STOCK.cop }, copdrift: { ...STOCK.copdrift } };
  readonly camera: CameraTune = { ...DEFAULT_CAMERA };
  density = 0.9;
  /** how easily cars break, 0 = never for good */
  damage = 1;
  /** 0 = raw crash physics, 1 = you can hit cars and usually keep going */
  forgive = 1;
  readonly sliders: Slider[] = allSliders(this.tunes, this.camera, this);
  readonly dev: boolean;

  constructor(dev = false) {
    this.dev = dev;
    try {
      this.retire();
      this.load(this.only(JSON.parse(localStorage.getItem(KEY) ?? '{}')));
      if (dev) this.load(JSON.parse(localStorage.getItem(DEV) ?? '{}'));
    } catch { /* unreadable settings or no storage: keep the defaults */ }
  }

  private only(from: Record<string, unknown>): Record<string, unknown> { return Object.fromEntries(Object.entries(from).filter(([id]) => players(id))); }

  /** Once: put the old slider changes away, take over only the road and camera choices. */
  private retire(): void {
    const old = OLD.map((k) => localStorage.getItem(k));
    if (old.every((x) => x === null)) return;
    const kept = JSON.stringify(Object.fromEntries(OLD.map((k, i) => [k, old[i]])));
    if (localStorage.getItem(BACKUP) === null) localStorage.setItem(BACKUP, kept);
    if (old[0] && localStorage.getItem(KEY) === null) { try { localStorage.setItem(KEY, JSON.stringify(this.only(JSON.parse(old[0])))); } catch { /* unreadable, but still in the backup */ } }
    for (const k of OLD) localStorage.removeItem(k);
  }

  /** ?tune only: the sliders from before the garage, on top of what is set now. */
  loadBackup(): boolean {
    try {
      const old = JSON.parse(localStorage.getItem(BACKUP) ?? 'null')?.[OLD[0]];
      if (!old) return false;
      this.load(JSON.parse(old)); this.save();
      return true;
    } catch { return false; }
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

  save(): void {
    const all = this.changes();
    try { localStorage.setItem(KEY, JSON.stringify(this.only(all))); if (this.dev) localStorage.setItem(DEV, JSON.stringify(all)); } catch { /* private window */ }
  }

  text(): string { return JSON.stringify(this.changes(), null, 2); }

  /** Back to the start: one car's sliders, or everything. */
  reset(id: PresetId | 'all'): void {
    for (const s of this.sliders) for (const p of CARS) if (id === 'all' || (s.car && p === id)) { if (Number.isFinite(s.start(p))) s.set(p, s.start(p)); }
    this.save();
  }
}

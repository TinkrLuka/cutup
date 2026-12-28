import { CAMERA_SLIDERS, SPECS, TUNE_SLIDERS, type PresetId } from './sim/params.ts';
import type { Settings } from './settings.ts';

interface Row { input: HTMLInputElement; out: HTMLOutputElement; read: () => number }

export class Panel {
  private root = document.getElementById('panel') as HTMLDivElement;
  private title = document.createElement('h2');
  private rows: Row[] = [];
  private settings: Settings;
  private changed: () => void;
  private preset: PresetId;

  constructor(settings: Settings, preset: PresetId, changed: () => void) {
    this.settings = settings;
    this.changed = changed;
    this.preset = preset;
    this.root.append(this.title);
    let group = '';
    const heading = (g: string): void => {
      if (g === group) return;
      group = g;
      const h = document.createElement('h3');
      h.textContent = g;
      this.root.append(h);
    };
    for (const d of TUNE_SLIDERS) {
      heading(d.group);
      this.row(d.label, d.min, d.max, d.step, () => this.settings.tunes[this.preset][d.key], (v) => { this.settings.tunes[this.preset][d.key] = v; });
    }
    for (const d of CAMERA_SLIDERS) {
      heading(d.group);
      this.row(d.label, d.min, d.max, d.step, () => this.settings.camera[d.key], (v) => { this.settings.camera[d.key] = v; });
    }
    heading('Traffic and crashes');
    this.row('Density', 0.1, 1, 0.05, () => this.settings.density, (v) => { this.settings.density = v; });
    this.row('Crash damage', 0, 2, 0.05, () => this.settings.damage, (v) => { this.settings.damage = v; });
    this.row('Forgiving crashes', 0, 1, 0.05, () => this.settings.forgive, (v) => { this.settings.forgive = v; });

    const buttons = document.createElement('div');
    buttons.className = 'row';
    const reset = document.createElement('button');
    reset.textContent = 'Reset this car';
    reset.onclick = () => { this.settings.reset(this.preset); this.refresh(); this.changed(); reset.blur(); };
    const copy = document.createElement('button');
    copy.textContent = 'Copy settings';
    copy.onclick = async () => {
      let ok = true;
      try { await navigator.clipboard.writeText(this.settings.text()); } catch { ok = false; }
      copy.textContent = ok ? 'Copied' : 'Copy blocked';
      setTimeout(() => { copy.textContent = 'Copy settings'; }, 1400);
      copy.blur();
    };
    buttons.append(reset, copy);
    this.title.after(buttons);
    this.show(preset);
  }

  private row(label: string, min: number, max: number, step: number, read: () => number, write: (v: number) => void): void {
    const el = document.createElement('label');
    const name = document.createElement('span');
    name.textContent = label;
    const out = document.createElement('output');
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min); input.max = String(max); input.step = String(step);
    input.oninput = () => { write(Number(input.value)); out.textContent = this.format(read()); this.settings.save(); this.changed(); };
    input.onchange = () => input.blur(); // hand the arrow keys back to the car
    el.append(name, out, input);
    this.root.append(el);
    this.rows.push({ input, out, read });
  }

  private format(v: number): string { return Math.abs(v) >= 20 ? v.toFixed(0) : v.toFixed(2); }

  refresh(): void {
    for (const r of this.rows) { r.input.value = String(r.read()); r.out.textContent = this.format(r.read()); }
  }

  show(preset: PresetId): void {
    this.preset = preset;
    this.title.textContent = `Tuning: ${SPECS[preset].name} car`;
    this.refresh();
  }

  toggle(): boolean {
    this.root.hidden = !this.root.hidden;
    return !this.root.hidden;
  }
}

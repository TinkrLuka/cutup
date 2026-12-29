import { SPECS, type PresetId } from './sim/params.ts';
import type { Settings } from './settings.ts';
import type { Slider } from './tuning.ts';

interface Row { s: Slider; el: HTMLElement; input: HTMLInputElement; out: HTMLButtonElement; words: string }
interface Section { el: HTMLDetailsElement; rows: Row[]; count: HTMLElement; open: boolean }

/** For testing only, with ?tune in the address. Every number in the game as a slider, in sections that open on click, with search. */
export class Panel {
  private root = document.getElementById('panel') as HTMLDivElement;
  private title = document.createElement('h2');
  private search = document.createElement('input');
  private only = document.createElement('input');
  private none = document.createElement('p');
  private rows: Row[] = [];
  private sections: Section[] = [];
  private settings: Settings;
  private changed: () => void;
  private preset: PresetId;
  private saving = 0;

  constructor(settings: Settings, preset: PresetId, changed: () => void) {
    this.settings = settings;
    this.changed = changed;
    this.preset = preset;

    const head = document.createElement('header');
    this.search.type = 'search';
    this.search.placeholder = `Search ${settings.sliders.length} sliders`;
    this.search.setAttribute('aria-label', 'Search sliders');
    this.search.oninput = () => this.filter();
    this.search.onkeydown = (e) => { if (e.key === 'Enter') this.search.blur(); if (e.key === 'Escape') { this.search.value = ''; this.filter(); this.search.blur(); } };
    const moved = document.createElement('label');
    moved.className = 'check';
    this.only.type = 'checkbox';
    this.only.onchange = () => { this.filter(); this.only.blur(); };
    moved.append(this.only, 'Only ones I changed');
    const buttons = document.createElement('div');
    buttons.className = 'row';
    const copy = this.button('Copy changes', async () => {
      let ok = true;
      try { await navigator.clipboard.writeText(this.settings.text()); } catch { ok = false; }
      copy.textContent = ok ? 'Copied' : 'Copy blocked';
      setTimeout(() => { copy.textContent = 'Copy changes'; }, 1400);
    });
    buttons.append(this.button('Reset this car', () => this.reset(this.preset)), this.button('Reset all', () => this.reset('all')), copy);
    const old = this.button('Load old sliders', () => { old.textContent = this.settings.loadBackup() ? 'Loaded' : 'None saved'; this.refresh(); this.filter(); this.changed(); });
    buttons.append(old);
    head.append(this.title, this.search, moved, buttons);
    this.none.textContent = 'No slider matches.';
    this.none.hidden = true;
    this.root.append(head, this.none);

    const byName = new Map<string, Section>();
    for (const s of settings.sliders) {
      let sec = byName.get(s.group);
      if (!sec) {
        const el = document.createElement('details');
        const sum = document.createElement('summary');
        const count = document.createElement('span');
        sum.append(s.group, count);
        sum.onclick = () => { const was = sec!; setTimeout(() => { if (!this.filtering) was.open = el.open; sum.blur(); }); };
        el.append(sum);
        sec = { el, rows: [], count, open: byName.size === 0 };
        el.open = sec.open;
        byName.set(s.group, sec);
        this.sections.push(sec);
        this.root.append(el);
      }
      const row = this.row(s);
      sec.rows.push(row);
      sec.el.append(row.el);
      this.rows.push(row);
    }
    this.show(preset);
  }

  private get filtering(): boolean { return this.search.value.trim() !== '' || this.only.checked; }

  private button(text: string, act: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = () => { act(); b.blur(); };
    return b;
  }

  private reset(what: PresetId | 'all'): void { this.settings.reset(what); this.refresh(); this.filter(); this.changed(); }

  private row(s: Slider): Row {
    const el = document.createElement('div');
    el.className = 'slider';
    const name = document.createElement('label');
    const input = document.createElement('input');
    const out = document.createElement('button');
    name.textContent = s.label;
    name.htmlFor = input.id = `s-${s.id}`;
    input.type = 'range';
    input.min = String(s.min); input.max = String(s.max); input.step = 'any';
    const row: Row = { s, el, input, out, words: `${s.group} ${s.label}`.toLowerCase() };
    out.title = 'Click to put back';
    out.setAttribute('aria-label', `Put back ${s.label}`);
    const done = (): void => {
      this.paint(row);
      this.count();
      this.changed();
      clearTimeout(this.saving);
      this.saving = window.setTimeout(() => this.settings.save(), 250);
    };
    input.oninput = () => { s.set(this.preset, Number(Number(input.value).toPrecision(3))); done(); };
    input.onchange = () => input.blur(); // hand the arrow keys back to the car
    out.onclick = () => { s.set(this.preset, s.start(this.preset)); input.value = String(s.get(this.preset)); done(); out.blur(); };
    el.append(name, out, input);
    return row;
  }

  private paint(r: Row): void {
    const v = r.s.get(this.preset);
    r.out.textContent = Math.abs(v) >= 100 ? v.toFixed(0) : String(Number(v.toPrecision(3)));
    r.el.classList.toggle('moved', v !== r.s.start(this.preset) && Number.isFinite(v));
  }

  private count(): void {
    for (const s of this.sections) {
      let n = 0;
      for (const r of s.rows) if (r.el.classList.contains('moved')) n++;
      s.count.textContent = n ? `${n} changed` : String(s.rows.length);
    }
  }

  private filter(): void {
    const words = this.search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const on = this.filtering;
    let any = false;
    for (const s of this.sections) {
      let left = 0;
      for (const r of s.rows) {
        const show = Number.isFinite(r.s.get(this.preset)) && (!this.only.checked || r.el.classList.contains('moved')) && words.every((w) => r.words.includes(w));
        r.el.hidden = !show;
        if (show) left++;
      }
      s.el.hidden = left === 0;
      s.el.open = on ? left > 0 : s.open;
      if (left) any = true;
    }
    this.none.hidden = any;
  }

  refresh(): void {
    for (const r of this.rows) { r.input.value = String(r.s.get(this.preset)); this.paint(r); }
    this.count();
  }

  show(preset: PresetId): void {
    this.preset = preset;
    this.title.textContent = `Tuning: ${SPECS[preset].name} car`;
    this.refresh();
    this.filter();
  }

  toggle(): boolean {
    this.root.hidden = !this.root.hidden;
    if (this.root.hidden && this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    return !this.root.hidden;
  }
}

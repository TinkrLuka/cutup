const el = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
// Text made ahead of time, so driving creates no strings.
const NUM = Array.from({ length: 500 }, (_, i) => String(i));
const TENTHS = Array.from({ length: 2000 }, (_, i) => (i / 10).toFixed(1));

const HELP: [string, string, string][] = [
  ['W / Up', 'Gas', ''], ['S / Down', 'Brake, reverse', ''], ['A D / Left Right', 'Steer', ''], ['Space', 'Handbrake', ''], ['Shift', 'Drift (hold while steering)', ''], ['E', 'Nitro (hold with gas)', ''], ['Two fingers', 'Look around', ''],
  ['Q', 'Car', 'car'], ['T', 'Traffic', 'traffic'], ['[ ]', 'Less, more traffic', ''],
  ['R', 'Reset and fix car', ''], ['P', 'Tuning sliders', ''], ['M', 'Sound', 'sound'], ['N', 'Map', 'map'], ['H', 'Hide this list', ''],
];
const HIDE_KEY = 'cutup.keys.hidden';

export class Hud {
  private mph = el('mph').appendChild(document.createTextNode(''));
  private gear = el('gear').appendChild(document.createTextNode(''));
  private fps = el('fps').appendChild(document.createTextNode(''));
  private worst = el('worst').appendChild(document.createTextNode(''));
  private rev = el('rev');
  private revs = el('revs');
  private toastEl = el('toast');
  private help = el('help');
  private toastFor = 0;
  private live: Record<string, HTMLElement> = {};
  private last = { mph: -1, gear: -9, hurt: 0, rev: -1, hot: false, fps: -1, worst: -1, bottle: -1, flowing: false };
  private revText = Array.from({ length: 101 }, (_, i) => `scaleX(${i / 100})`);

  constructor() {
    for (const id of ['mph', 'gear', 'fps', 'worst']) el(id).firstChild?.remove();
    el('mph').append(this.mph); el('gear').append(this.gear); el('fps').append(this.fps); el('worst').append(this.worst);
    for (const [k, v, id] of HELP) {
      const b = document.createElement('b');
      const s = document.createElement('span');
      b.textContent = k; s.textContent = v;
      if (id) { const i = document.createElement('i'); s.append(' ', i); this.live[id] = i; }
      this.help.append(b, s);
    }
    let hidden = false;
    try { hidden = localStorage.getItem(HIDE_KEY) === '1'; } catch { /* private window */ }
    this.help.classList.toggle('on', !hidden);
  }

  /** Current choice next to its key, e.g. which car is active. */
  setLive(id: 'car' | 'traffic' | 'sound' | 'map', text: string): void { this.live[id].textContent = text; }

  /** Message that stays until cleared with ''. */
  hold(text: string): void {
    this.toastFor = 0;
    if (text) this.toastEl.textContent = text;
    this.toastEl.classList.toggle('on', text !== '');
  }

  toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('on');
    this.toastFor = 1.5;
  }

  toggleHelp(): void {
    const on = this.help.classList.toggle('on');
    try { localStorage.setItem(HIDE_KEY, on ? '0' : '1'); } catch { /* private window */ }
    if (!on) this.toast('Press H to bring the keys back');
  }

  update(mph: number, gear: number, rev: number, hot: boolean, hurt: number, dt: number, bottle = 1, flowing = false): void {
    const b = Math.round(bottle * 200);
    if (b !== this.last.bottle) { this.last.bottle = b; el('nos-left').style.transform = `scaleX(${b / 200})`; }
    if (flowing !== this.last.flowing) { this.last.flowing = flowing; el('nos').classList.toggle('on', flowing); }
    const h = Math.min(100, Math.round(hurt * 100));
    if (h !== this.last.hurt) { this.last.hurt = h; el('hurt').textContent = h > 0 ? `Damage ${h}%` : ''; }
    const l = this.last;
    const m = Math.min(499, Math.round(mph));
    if (m !== l.mph) { l.mph = m; this.mph.data = NUM[m]; }
    if (gear !== l.gear) { l.gear = gear; this.gear.data = gear < 0 ? 'R' : NUM[gear]; }
    const r = Math.max(0, Math.min(100, Math.round(rev * 100)));
    if (r !== l.rev) { l.rev = r; this.rev.style.transform = this.revText[r]; }
    if (hot !== l.hot) { l.hot = hot; this.revs.classList.toggle('hot', hot); }
    if (this.toastFor > 0 && (this.toastFor -= dt) <= 0) this.toastEl.classList.remove('on');
  }

  /** Phone only: a line to read out, tap to shrink it. */
  private more: Text | null = null;
  addCounter(): void {
    const box = el('perf');
    this.more = box.appendChild(document.createTextNode(''));
    try { box.classList.toggle('small', localStorage.getItem('cutup.fps') === '0'); } catch { /* private window */ }
    box.addEventListener('click', () => { const small = box.classList.toggle('small'); try { localStorage.setItem('cutup.fps', small ? '0' : '1'); } catch { /* private window */ } });
  }
  detail(text: string): void { if (this.more && this.more.data !== text) this.more.data = text; }

  performance(fps: number, worstMs: number): void {
    const l = this.last;
    const f = Math.min(499, Math.round(fps));
    const w = Math.min(1999, Math.round(worstMs * 10));
    if (f !== l.fps) { l.fps = f; this.fps.data = NUM[f]; }
    if (w !== l.worst) { l.worst = w; this.worst.data = TENTHS[w]; }
  }
}

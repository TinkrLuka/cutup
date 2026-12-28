const el = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
// Text made ahead of time, so driving creates no strings.
const NUM = Array.from({ length: 500 }, (_, i) => String(i));
const TENTHS = Array.from({ length: 2000 }, (_, i) => (i / 10).toFixed(1));

const HELP: [string, string][] = [
  ['W A S D or arrows', 'Drive'], ['Space', 'Handbrake'], ['C', 'Camera'], ['Q', 'Switch car: Grip or Drift'],
  ['T', 'Traffic on or off'], ['[ and ]', 'Less or more traffic'], ['R', 'Reset'], ['P', 'Tuning panel'], ['M', 'Sound'], ['H', 'Show these keys'],
];

export class Hud {
  private mph = el('mph').appendChild(document.createTextNode(''));
  private gear = el('gear').appendChild(document.createTextNode(''));
  private fps = el('fps').appendChild(document.createTextNode(''));
  private worst = el('worst').appendChild(document.createTextNode(''));
  private rev = el('rev');
  private revs = el('revs');
  private toastEl = el('toast');
  private help = el('help');
  private title = document.createElement('p');
  private toastFor = 0;
  private helpFor = 9;
  private last = { mph: -1, gear: -9, rev: -1, hot: false, fps: -1, worst: -1 };
  private revText = Array.from({ length: 101 }, (_, i) => `scaleX(${i / 100})`);

  constructor() {
    for (const id of ['mph', 'gear', 'fps', 'worst']) el(id).firstChild?.remove();
    el('mph').append(this.mph); el('gear').append(this.gear); el('fps').append(this.fps); el('worst').append(this.worst);
    const p = this.title;
    p.textContent = 'Press any key to drive';
    this.help.append(p);
    for (const [k, v] of HELP) {
      const b = document.createElement('b');
      const s = document.createElement('span');
      b.textContent = k; s.textContent = v;
      this.help.append(b, s);
    }
    this.help.classList.add('on');
  }

  start(): void { this.title.textContent = 'Keys'; }

  toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('on');
    this.toastFor = 1.5;
  }

  showHelp(): void {
    this.helpFor = this.helpFor > 0 ? 0.001 : 9;
    if (this.helpFor > 1) this.help.classList.add('on');
  }

  update(mph: number, gear: number, rev: number, hot: boolean, driving: boolean, dt: number): void {
    const l = this.last;
    const m = Math.min(499, Math.round(mph));
    if (m !== l.mph) { l.mph = m; this.mph.data = NUM[m]; }
    if (gear !== l.gear) { l.gear = gear; this.gear.data = gear < 0 ? 'R' : NUM[gear]; }
    const r = Math.max(0, Math.min(100, Math.round(rev * 100)));
    if (r !== l.rev) { l.rev = r; this.rev.style.transform = this.revText[r]; }
    if (hot !== l.hot) { l.hot = hot; this.revs.classList.toggle('hot', hot); }
    if (this.toastFor > 0 && (this.toastFor -= dt) <= 0) this.toastEl.classList.remove('on');
    if (driving && this.helpFor > 0 && (this.helpFor -= dt) <= 0) this.help.classList.remove('on');
  }

  performance(fps: number, worstMs: number): void {
    const l = this.last;
    const f = Math.min(499, Math.round(fps));
    const w = Math.min(1999, Math.round(worstMs * 10));
    if (f !== l.fps) { l.fps = f; this.fps.data = NUM[f]; }
    if (w !== l.worst) { l.worst = w; this.worst.data = TENTHS[w]; }
  }
}

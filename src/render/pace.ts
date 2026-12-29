/** What was given up, in order. The last one comes back first. */
export type Step = 'spare' | 'sharp' | 'half';

/**
 * Decides on a computer what to give up when pictures come late, and when to take it back.
 *
 * Fewer dots only help the graphics chip, fewer things only help the processor, so it first asks which one is slow.
 * The first step is one nobody sees. When nothing else is left, a steady 30 pictures a second beats a jumping 45.
 */
export class Pace {
  readonly given: Step[] = [];
  /** how many of each may be given up */
  spares = 3; sharps = 4;
  /** ms our own script takes, and ms the chip needs after that; about 17 when it keeps up */
  script = 5; chip = 17;
  private late = 0; private gap = 1 / 60; private wait = 1.5; private calm = 0; private patience = 10; private since = 99;

  /** The chip's answer has to wait for our own script, so a slow processor makes the chip look slow too: that part is taken off. */
  private get own(): number { return this.chip - Math.max(0, this.script - 5) * 1.5; }

  count(k: Step): number { let n = 0; for (const s of this.given) if (s === k) n++; return n; }
  get half(): boolean { return this.given.includes('half'); }

  /** dt: seconds since the last picture. refresh: seconds between two pictures of the screen. True when something changed. */
  frame(dt: number, refresh: number, script: number, chip: number): boolean {
    if (dt > 0.25) return false; // the window was covered, or something else held everything up
    const aim = this.half ? Math.max(1 / 30, refresh) : refresh, spike = script > 11 && script > this.script * 1.6;
    this.script += (Math.min(script, 60) - this.script) * 0.06; if (chip > 0) this.chip += (Math.min(chip, 120) - this.chip) * 0.06;
    this.gap += (Math.min(dt, 0.1) - this.gap) * 0.06; this.since += dt;
    if (this.wait > 0) { this.wait -= dt; return false; }
    // one long piece of work, as in a hard crash, says little about the next picture
    this.late = Math.max(0, this.late - dt * 0.8) + (dt > aim * 1.5 ? (spike ? 0.5 : 1) : 0);
    const bad = this.gap > aim * 1.25;
    if (this.late > (this.since < 4 ? 0.9 : 2) || (bad && this.late > 1.5)) { // just taken back: the first late picture is answer enough
      if (this.since < 6) this.patience = Math.min(120, this.patience * 2); // taking the last one back was a mistake
      const steps = bad && this.since > 4 ? 2 : 1; let did = false;
      for (let i = 0; i < steps; i++) { const k = this.next(aim); if (k) { this.given.push(k); did = true; } }
      this.late = this.calm = 0; this.gap = this.half ? 1 / 30 : refresh; this.wait = 0.7; this.since = 99;
      return did;
    }
    this.calm = this.late < 0.2 && this.easy(refresh) ? this.calm + dt : 0;
    if (this.calm > this.patience && this.given.length) { this.given.pop(); this.calm = this.late = 0; this.wait = 0.7; this.since = 0; this.gap = this.half ? 1 / 30 : refresh; return true; }
    return false;
  }

  private next(aim: number): Step | null {
    const ms = Math.min(aim, 1 / 60) * 1000, processor = this.script / (ms * 0.55), graphics = this.own / (ms * 1.55);
    const spare = this.count('spare') < this.spares, sharp = this.count('sharp') < this.sharps;
    if (!this.count('spare')) return 'spare';
    if (graphics > 0.75 && graphics > processor && sharp && this.count('spare') > 1) return 'sharp'; // a smaller mirror or shadow picture first
    if (spare) return 'spare';
    // both slow
    if (graphics > 0.75 && sharp) return 'sharp';
    return this.half ? null : 'half';
  }

  /** is there room for what would come back next? */
  private easy(refresh: number): boolean {
    const ms = Math.min(refresh, 1 / 60) * 1000, last = this.given.at(-1);
    return last === 'half' ? this.script < ms * 0.5 && this.own < ms * 1.3 : last === 'sharp' ? this.own < ms * 1.35 : this.script < ms * 0.55 && this.own < ms * 1.5;
  }
}

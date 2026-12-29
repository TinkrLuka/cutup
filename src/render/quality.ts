import type { WebGPURenderer } from 'three/webgpu';
import { BUDGET, PHONE } from '../device.ts';
import { standStill } from './still.ts';
import { Pace } from './pace.ts';

const STEPS = [2, 1.75, 1.5, 1.25, 1, 0.8, 0.65];

interface GpuQueue { onSubmittedWorkDone(): Promise<void> }

/**
 * Watches how long frames really take (CPU plus GPU) and lowers the drawing
 * resolution before the 16.7 ms limit is reached. Goes back up slowly.
 */
export class Quality {
  /** ms from frame start until the GPU finished, smoothed. 0 when the browser cannot tell. */
  busy = 0;
  scale: number;
  auto = true;
  changes = 0;
  /** ms a frame may take from start to finished picture before sharpness drops */
  most = 11;
  onSample: ((ms: number) => void) | null = null;
  readonly still: ReturnType<typeof standStill>;
  private renderer: WebGPURenderer;
  private queue: GpuQueue | null;
  private level: number;
  private top: number;
  private pending = false;
  private started = 0;
  private skip = 0;
  private over = 0;
  private calm = 0;
  private missed = 0;
  private wait = 3;
  private patience = PHONE ? 15 : 8;
  private triedUp = 99;
  private refresh = 1 / 60;
  /** ms our own script took for the last picture */
  private script = 0;
  /** ms from handing a picture over until it was finished; about 17 when the chip keeps up */
  private chip = 0; private handed = 0;
  private steady = 0; private mean = 1 / 60; private drops = 0;
  /** the device itself only allows 30 pictures a second, as an iPhone does in Low Power Mode */
  capped = false;
  /** sharpness is already at its lowest and it is still too slow: draw fewer things */
  onRelief: (step: number) => void = () => {};
  private relief = 0;
  /** computers: what was given up to keep pictures on time */
  readonly pace = new Pace();
  /** a screen with fine dots: below 1.25 edges and seams turn into steps and single bright dots, so never go there */
  private fine = false;
  /** how many steps of things to leave out, 0 to 3, and whether only 30 pictures a second are drawn */
  get saving(): number { return this.pace.count('spare'); }
  get half(): boolean { return this.pace.half; }
  onSaving: (step: number) => void = () => {};
  private sent = 0;
  /** true: leave this turn of the screen out, so that pictures come evenly at 30 a second */
  skipTurn(now: number, last: number): boolean { return this.auto && this.half && last > 0 && now - last < 1000 / 30 - 5; }

  constructor(renderer: WebGPURenderer) {
    this.renderer = renderer;
    const backend = renderer.backend as unknown as { isWebGPUBackend?: boolean; device?: { queue: GpuQueue } };
    this.still = standStill(renderer);
    this.queue = backend.isWebGPUBackend && backend.device ? backend.device.queue : null;
    const native = Math.min(devicePixelRatio || 1, BUDGET.topScale);
    this.top = STEPS.findIndex((s) => s <= native + 0.01);
    if (this.top < 0) this.top = 4;
    this.level = Math.max(this.top, STEPS.findIndex((s) => s <= BUDGET.startScale));
    this.scale = Math.min(native, STEPS[this.level]); this.fine = native >= 2;
    renderer.setPixelRatio(this.scale);
  }

  /** never draw finer than this, for scenes where more cannot be seen on the panel */
  capAt(scale: number): void { this.top = Math.max(this.top, STEPS.findIndex((s) => s <= scale)); if (this.level < this.top) this.set(this.top); this.changes = 0; }

  private done = (): void => {
    this.pending = false;
    const ms = performance.now() - this.started, chip = performance.now() - this.handed;
    this.chip = this.chip ? this.chip + (chip - this.chip) * 0.3 : chip;
    this.onSample?.(ms);
    // One late reply from the browser is not a slow frame: limit how far a sample can pull.
    this.busy = this.busy ? this.busy + (Math.min(ms, this.busy + 5) - this.busy) * 0.1 : Math.min(ms, 9);
  };

  private set(level: number): void {
    this.level = level;
    this.scale = STEPS[level];
    this.changes++;
    this.over = this.calm = this.missed = 0;
    this.wait = 1.2;
    this.busy = 0;
    this.renderer.setPixelRatio(this.scale);
  }

  /** Before drawing: change resolution here so the new size is drawn in the same frame. */
  begin(dt: number): void {
    if (!this.auto) return;
    if (!PHONE) {
      if (!this.half) this.refresh = Math.min(1 / 60, Math.max(1 / 144, this.refresh + (Math.min(dt, 0.02) - this.refresh) * 0.02));
      this.pace.sharps = Math.max(0, STEPS.indexOf(this.fine ? 1.25 : 0.8) - this.top);
      if (!this.pace.frame(dt, this.refresh, this.script, this.chip)) return;
      const level = this.top + this.pace.count('sharp'), saving = this.saving;
      if (level !== this.level) this.set(level);
      if (saving !== this.sent) this.onSaving(this.sent = saving);
      return;
    }
    this.refresh = Math.min(1 / 60, Math.max(1 / 144, this.refresh + (Math.min(dt, 0.02) - this.refresh) * 0.02));
    this.mean += (Math.min(dt, 0.1) - this.mean) * 0.03;
    this.steady = Math.abs(dt - 1 / 30) < 0.003 ? this.steady + dt : 0;
    if (this.capped) { if (this.mean < 0.022) this.capped = false; else return; }
    // Even 33 ms again and again although the picture got much lighter: that is a limit, not a slow phone.
    if (PHONE && this.drops >= 2 && this.steady > 2) { this.capped = true; this.drops = 0; this.set(Math.max(this.top, STEPS.indexOf(1.25))); return; }
    if (this.wait > 0) { this.wait -= dt; return; }
    this.triedUp += dt;
    const limit = this.most > 11 ? this.most : Math.min(11, this.refresh * 1000 * 0.8);
    // a picture that was late only because the script took long would be just as late with fewer pixels
    this.missed = Math.max(0, this.missed - dt * 0.8) + (dt > this.refresh * 1.6 && dt < 0.1 && (this.script < 11 || !this.queue || this.chip > 20) ? 1 : 0);
    this.over = this.busy > limit ? this.over + dt : Math.max(0, this.over - dt * 2);
    // some browsers never say how busy the graphics chip is: then a long run of on-time frames counts as calm
    this.calm = (this.queue ? this.busy > 0 && this.busy < limit * (this.most > 11 ? 0.9 : 0.55) : true) && this.missed < 0.5 ? this.calm + dt : 0;
    const slow = this.over > 0.5 || this.missed > (PHONE ? 2.5 : 4);
    if (PHONE && slow && this.level === STEPS.length - 1 && this.relief < 2) { this.onRelief(++this.relief); this.over = this.missed = 0; this.wait = 2; }
    if (slow && this.level < STEPS.length - 1) {
      this.drops++;
      if (this.triedUp < 6) this.patience = Math.min(120, this.patience * 2); // going up was a mistake
      // very late frames: go down two steps at once instead of stuttering through them
      this.set(Math.min(STEPS.length - 1, this.level + (PHONE && this.mean > 0.024 ? 2 : 1)));
    } else if (this.calm > this.patience && this.level > this.top) {
      this.triedUp = 0;
      this.set(this.level - 1);
    }
  }

  /** After drawing. */
  end(frameStart: number): void {
    this.script = performance.now() - frameStart;
    if (!this.queue || this.pending || ++this.skip % 3) return;
    this.pending = true;
    this.started = frameStart; this.handed = performance.now();
    this.queue.onSubmittedWorkDone().then(this.done, this.done);
  }
}

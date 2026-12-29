import type { Controls } from './sim/car.ts';
import type { Touch } from './touch.ts';

const WATCHED = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyB'];

/** Keyboard and gamepad. Read once per frame, right before physics runs. */
export class Input {
  readonly controls: Controls = { steer: 0, throttle: 0, brake: 0, handbrake: 0, drift: 0, nitro: 0, analog: false };
  /** one-shot actions such as camera or reset */
  onAction: (code: string) => void = () => {};
  /** first key press or click: the browser allows sound from here on */
  onFirst: () => void = () => {};

  /** held to look behind */
  behind = false;

  touch: Touch | null = null;

  private down = new Map<string, boolean>();
  // a tap shorter than one frame still counts for that frame
  private tapped = new Map<string, boolean>();
  private pads = 0;
  private padButtons = new Uint8Array(20);
  private pad: Gamepad | null = null;
  private started = false;
  private padActive = false;
  private rumbleAt = 0;
  private rumble: GamepadEffectParameters = { duration: 90, startDelay: 0, weakMagnitude: 0, strongMagnitude: 0 };

  constructor() {
    for (const c of WATCHED) { this.down.set(c, false); this.tapped.set(c, false); }
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      this.first();
      if (e.target instanceof HTMLInputElement && e.target.type === 'search') return; // typing in the panel is not driving
      if (this.down.has(e.code)) {
        e.preventDefault();
        if (!e.repeat) { this.down.set(e.code, true); this.tapped.set(e.code, true); }
        this.padActive = false;
      } else if (!e.repeat) this.onAction(e.code);
    });
    addEventListener('keyup', (e) => { if (this.down.has(e.code)) this.down.set(e.code, false); });
    // phones only allow sound once a finger has lifted
    for (const n of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(n, (e) => { if (n !== 'pointerdown' || (e as PointerEvent).pointerType === 'mouse') this.first(); });
    addEventListener('blur', () => this.clear());
    addEventListener('gamepadconnected', () => { this.pads++; });
    addEventListener('gamepaddisconnected', () => { this.pads = Math.max(0, this.pads - 1); this.pad = null; });
  }

  private first(): void {
    if (this.started) return;
    this.started = true;
    this.onFirst();
  }

  clear(): void {
    this.touch?.clear();
    for (const c of WATCHED) { this.down.set(c, false); this.tapped.set(c, false); }
  }

  /** Forget short taps once physics has had a chance to use them. */
  consumed(): void {
    for (let i = 0; i < WATCHED.length; i++) this.tapped.set(WATCHED[i], false);
  }

  private key(a: string, b: string): number {
    return this.down.get(a) || this.down.get(b) || this.tapped.get(a) || this.tapped.get(b) ? 1 : 0;
  }

  poll(): void {
    const c = this.controls;
    c.steer = this.key('KeyD', 'ArrowRight') - this.key('KeyA', 'ArrowLeft');
    c.throttle = this.key('KeyW', 'ArrowUp');
    c.brake = this.key('KeyS', 'ArrowDown');
    c.handbrake = this.key('Space', 'Space');
    c.drift = this.key('ShiftLeft', 'ShiftRight');
    c.nitro = this.key('KeyE', 'KeyE');
    c.analog = false;
    this.behind = this.key('KeyB', 'KeyB') === 1;
    this.touch?.read(c);
    if (this.pads > 0) this.readPad(c);
  }

  private readPad(c: Controls): void {
    const all = navigator.getGamepads();
    let pad: Gamepad | null = null;
    for (let i = 0; i < all.length; i++) if (all[i]?.connected) { pad = all[i]; break; }
    this.pad = pad;
    if (!pad) return;
    const x = pad.axes[0] ?? 0;
    const mag = Math.max(0, (Math.abs(x) - 0.09) / 0.91);
    const right = pad.buttons[7]?.value ?? 0;
    const left = pad.buttons[6]?.value ?? 0;
    const hand = pad.buttons[0]?.pressed || pad.buttons[5]?.pressed ? 1 : 0;
    if (pad.buttons[11]?.pressed) this.behind = true; // right stick pushed in
    if (mag > 0.05 || right > 0.05 || left > 0.05 || hand) this.padActive = true;
    if (this.padActive) {
      c.steer = Math.sign(x) * Math.pow(Math.min(1, mag), 1.15);
      c.throttle = right;
      c.brake = left;
      c.handbrake = hand;
      c.analog = true;
    }
    this.padButton(pad, 1, 'KeyR');
    this.padButton(pad, 2, 'KeyQ');
    this.padButton(pad, 12, 'KeyT');
    this.padButton(pad, 9, 'KeyP');
  }

  private padButton(pad: Gamepad, index: number, code: string): void {
    const on = pad.buttons[index]?.pressed ? 1 : 0;
    if (on && !this.padButtons[index]) { this.first(); this.onAction(code); }
    this.padButtons[index] = on;
  }

  /** weak = high buzz, strong = low thump, both 0..1 */
  feel(weak: number, strong: number, now: number, force = false): void {
    if (!this.padActive || !this.pad?.vibrationActuator) return;
    if (weak < 0.04 && strong < 0.04) return;
    if (!force && now - this.rumbleAt < 80) return;
    this.rumbleAt = now;
    this.rumble.weakMagnitude = Math.min(1, weak);
    this.rumble.strongMagnitude = Math.min(1, strong);
    this.pad.vibrationActuator.playEffect('dual-rumble', this.rumble).catch(() => {});
  }
}

import type { Controls } from './sim/car.ts';

const REACH = 62; // finger travel for full steering, in screen points
const SLOP = 16; // a thumb between two pedals presses both

/** Thumb controls. Left half of the screen steers by dragging, pedals sit on the right. */
export class Touch {
  onAction: (code: string) => void = () => {};
  private root: HTMLElement;
  private knob: HTMLElement;
  private base: HTMLElement;
  private steerId = -1;
  private from = 0;
  private at = 0;
  private pedals: { el: HTMLElement; box: DOMRect; on: boolean }[];
  private fingers = new Map<number, { x: number; y: number }>();

  constructor() {
    const root = (this.root = document.createElement('div'));
    root.id = 'touch';
    root.innerHTML = `<div id="t-steer"><p>Drag to steer</p></div><div id="t-base"><i id="t-knob"></i></div>
      <div id="t-pedals"><div id="t-hand">Handbrake</div><div id="t-brake">Brake</div><div id="t-gas">Gas</div></div>
      <div id="t-top"><button data-act="KeyR">Reset</button><button data-act="KeyQ" id="t-car">Grip</button><button data-act="KeyM" id="t-sound">Sound on</button></div>`;
    document.body.append(root);
    const get = (id: string): HTMLElement => root.querySelector(`#${id}`) as HTMLElement;
    this.base = get('t-base'); this.knob = get('t-knob');
    this.pedals = ['t-gas', 't-brake', 't-hand'].map((id) => ({ el: get(id), box: new DOMRect(), on: false }));
    const measure = (): void => { for (const p of this.pedals) p.box = p.el.getBoundingClientRect(); };
    addEventListener('resize', () => { this.clear(); measure(); });
    addEventListener('orientationchange', () => setTimeout(measure, 300));
    new ResizeObserver(measure).observe(root);

    const steer = get('t-steer');
    steer.addEventListener('pointerdown', (e) => {
      if (this.steerId >= 0) return;
      this.steerId = e.pointerId; this.from = this.at = e.clientX;
      steer.setPointerCapture(e.pointerId);
      steer.classList.add('used');
      this.base.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      this.base.classList.add('on');
      this.show();
    });
    steer.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.steerId) return;
      this.at = e.clientX;
      // past full lock the middle follows the thumb, so turning back answers at once
      if (this.at - this.from > REACH) this.from = this.at - REACH;
      if (this.from - this.at > REACH) this.from = this.at + REACH;
      this.show();
    });
    const let_go = (e: PointerEvent): void => { if (e.pointerId === this.steerId) { this.steerId = -1; this.at = this.from; this.base.classList.remove('on'); this.show(); } };
    steer.addEventListener('pointerup', let_go); steer.addEventListener('pointercancel', let_go);

    const pads = get('t-pedals');
    const press = (e: PointerEvent): void => { this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.feel(); };
    pads.addEventListener('pointerdown', (e) => { measure(); pads.setPointerCapture(e.pointerId); press(e); });
    pads.addEventListener('pointermove', (e) => { if (this.fingers.has(e.pointerId)) press(e); });
    const up = (e: PointerEvent): void => { this.fingers.delete(e.pointerId); this.feel(); };
    pads.addEventListener('pointerup', up); pads.addEventListener('pointercancel', up);
    get('t-top').addEventListener('click', (e) => { const a = (e.target as HTMLElement).dataset.act; if (a) this.onAction(a); });

    // no scrolling, zooming, selecting or long-press menus while driving
    for (const n of ['touchmove', 'gesturestart', 'gesturechange', 'contextmenu', 'selectstart', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchstart', (e) => { if (!(e.target as HTMLElement).closest?.('button, #perf')) e.preventDefault(); }, { passive: false });
    measure();
  }

  private feel(): void {
    for (const p of this.pedals) {
      let on = false;
      for (const f of this.fingers.values()) if (f.x > p.box.left - SLOP && f.x < p.box.right + SLOP && f.y > p.box.top - SLOP && f.y < p.box.bottom + SLOP) on = true;
      if (on !== p.on) { p.on = on; p.el.classList.toggle('on', on); }
    }
  }

  private show(): void { this.knob.style.transform = `translateX(${this.at - this.from}px)`; }

  clear(): void {
    this.steerId = -1; this.at = this.from; this.base.classList.remove('on');
    this.fingers.clear(); this.feel();
  }

  label(id: 'car' | 'sound', text: string): void { (this.root.querySelector(`#t-${id}`) as HTMLElement).textContent = text; }

  /** Adds what the thumbs are doing to the controls. */
  read(c: Controls): void {
    const x = Math.max(-1, Math.min(1, (this.at - this.from) / REACH)), m = Math.max(0, (Math.abs(x) - 0.05) / 0.95);
    if (this.steerId >= 0) c.steer = Math.sign(x) * Math.pow(m, 1.35);
    if (this.pedals[0].on) c.throttle = 1;
    if (this.pedals[1].on) c.brake = 1;
    if (this.pedals[2].on) c.handbrake = 1;
    c.analog = true;
  }
}

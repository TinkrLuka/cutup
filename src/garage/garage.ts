import type * as THREE from 'three/webgpu';
import type { CarSpec, PresetId, Tune } from '../sim/params.ts';
import type { Chart } from '../map/chart.ts';
import type { Bank } from './bank.ts';
import { buildCar, measure, type Build, type Stats } from './build.ts';
import { LOOK_KINDS, LOOKS, type LookKind, type Wearing } from './looks.ts';
import { partById, partsIn, SLOTS, type Slot } from './parts.ts';

/** What the screens need from the game. */
export interface Game {
  bank: Bank;
  /** the car without parts */
  base(): { spec: CarSpec; tune: Tune; preset: PresetId };
  /** parts changed: give the car its new numbers */
  retune(): void;
  /** put this on the model, bought or only looked at */
  dress(w: Readonly<Wearing>): void;
  /** car into the garage, and back onto the road */
  enter(): void; leave(): void;
  /** any screen opened or closed */
  hush(on: boolean): void;
  key(code: string): void;
  /** the map of the country, if there is one */
  chart?: Chart;
  words(): { map: string; sound: string; fix: string };
}

type Tab = { id: Slot | LookKind; name: string; group: string; look: boolean };
const TABS: Tab[] = [...SLOTS.map((s) => ({ ...s, look: false })), ...LOOK_KINDS.map((l) => ({ ...l, group: 'Looks', look: true }))];
const usd = (n: number): string => '$' + Math.floor(n).toLocaleString('en-US');
const at = (v: number, lo: number, hi: number): number => Math.max(0.02, Math.min(1, (v - lo) / (hi - lo)));

/** [name, value as text, length of the bar, true when a longer bar is worse] */
const BARS: [string, (s: Stats) => string, (s: Stats) => number, boolean][] = [
  ['Power', (s) => `${Math.round(s.power)} hp`, (s) => at(s.power, 0, 620), false],
  ['Top speed', (s) => `${Math.round(s.top)} mph`, (s) => at(s.top, 100, 225), false],
  ['Grip', (s) => `${s.grip.toFixed(2)} g`, (s) => at(s.grip, 0.6, 1.6), false],
  ['Brakes, 100 to 0', (s) => `${Math.round(s.stop * 3.28)} ft`, (s) => at(1 / s.stop, 1 / 190, 1 / 76), false],
  ['Weight', (s) => `${Math.round(s.weight)} kg`, (s) => at(s.weight, 900, 1340), true],
  ['Drift', (s) => s.drift.toFixed(1), (s) => at(s.drift, 0, 10), false],
];

/** where to stand for each tab: turned from the nose, height angle, distance */
const VIEWS: Partial<Record<Slot | LookKind, [number, number, number]>> = {
  exhaust: [2.55, 0.12, 6.6], aero: [2.4, 0.2, 7.4], body: [2.3, 0.2, 7.6], drift: [2.2, 0.16, 7.2], diff: [2.75, 0.1, 6.8],
  brakes: [0.95, 0.05, 6.9], tires: [0.9, 0.05, 6.9], wheels: [1.15, 0.06, 7.3], suspension: [1.2, 0.05, 7.6], calipers: [0.95, 0.05, 6.8], tint: [1.95, 0.18, 7.4],
};
const FRONT: [number, number, number] = [0.72, 0.15, 7.4];

/** The pause menu and the garage. Built once, asleep while you drive. */
export class Garage {
  open: 'pause' | 'garage' | 'map' | null = null;
  private game: Game;
  private root = document.createElement('div');
  private tab = 0;
  private pick = 0;
  private side: 'tabs' | 'items' = 'tabs';
  private line = 0;
  private note = '';
  private awake = 0;
  private turn: [number, number, number] = [...FRONT];
  private want: [number, number, number] = [...FRONT];

  constructor(game: Game) {
    this.game = game;
    this.root.id = 'menu'; this.root.hidden = true;
    document.body.append(this.root);
    // before the driving keys hear it, so nothing in a menu steers the car
    addEventListener('keydown', (e) => {
      if (!this.open || e.metaKey || e.ctrlKey || e.altKey) return;
      e.stopImmediatePropagation(); e.preventDefault();
      this.key(e.code, e.repeat);
    }, { capture: true });
    this.root.addEventListener('click', (e) => this.click(e.target as HTMLElement));
    this.root.addEventListener('wheel', (e) => {
      if ((e.target as HTMLElement).closest('nav, section')) return;
      e.preventDefault(); this.orbit(e.deltaX, -e.deltaY);
    }, { passive: false });
    let held = false;
    this.root.addEventListener('pointerdown', (e) => { held = !(e.target as HTMLElement).closest('button, nav, section'); if (held) this.root.setPointerCapture(e.pointerId); });
    this.root.addEventListener('pointermove', (e) => { if (held) this.orbit(e.movementX * 2, e.movementY * 2); });
    for (const n of ['pointerup', 'pointercancel'] as const) this.root.addEventListener(n, () => { held = false; });
    addEventListener('resize', () => this.wake());
  }

  build(): Build { const b = this.game.base(); return buildCar(b.spec, b.tune, this.game.bank.fitted); }

  private wake(): void { this.awake = 1.6; }
  private orbit(dx: number, dy: number): void {
    if (this.open !== 'garage') return;
    this.want[0] -= dx * 0.004; this.want[1] = Math.max(0.02, Math.min(0.9, this.want[1] + dy * 0.003)); this.wake();
  }

  /** True when this frame needs no drawing: the picture on screen is still right. Saves the fan-less Mac from drawing a still car. */
  still(dt: number): boolean { if (!this.open) return false; this.awake -= dt; return this.awake <= 0; }

  /** Garage camera: circles the car, comes closer where a wall is in the way. */
  view(cam: THREE.PerspectiveCamera, x: number, z: number, psi: number, room: number, dt: number): void {
    const t = this.turn, w = this.want, k = 1 - Math.exp(-7 * dt);
    for (let i = 0; i < 3; i++) t[i] += (w[i] - t[i]) * k;
    const far = Math.min(t[2], (room - 0.6) / Math.max(0.05, Math.abs(Math.sin(t[0])) * Math.cos(t[1]))), a = psi + t[0];
    cam.position.set(x + Math.sin(a) * Math.cos(t[1]) * far, 0.62 + Math.sin(t[1]) * far, z - Math.cos(a) * Math.cos(t[1]) * far);
    // the lists on the right are wider: look a little past the car, so it stands in the middle of what is left
    cam.up.set(0, 1, 0); cam.lookAt(x - Math.cos(a) * 0.26, 0.42, z - Math.sin(a) * 0.26);
    cam.fov = (Math.atan((Math.tan(0.36) * t[2]) / far) * 360) / Math.PI;
    if (cam.aspect < 1.5) cam.fov = Math.min(80, (cam.fov * 1.5) / cam.aspect);
    cam.updateProjectionMatrix();
  }

  show(what: 'pause' | 'garage' | 'map'): void {
    if (what === 'map') this.game.chart?.open();
    if (this.open === what) return;
    const from = this.open;
    this.open = what; this.note = ''; this.side = 'tabs'; this.line = 0;
    if (!from) this.game.hush(true);
    if (what === 'garage') { this.game.enter(); this.aim(); }
    this.root.hidden = false; document.body.classList.add('in-menu'); this.root.className = what;
    this.wake(); this.draw();
  }

  close(): void {
    if (!this.open) return;
    const was = this.open;
    this.open = null; this.root.hidden = true; document.body.classList.remove('in-menu');
    (document.activeElement as HTMLElement | null)?.blur();
    if (was === 'garage') { this.game.dress(this.game.bank.wearing); this.game.leave(); }
    this.game.bank.save(); this.game.hush(false);
  }

  // ---- lists
  private get now(): Tab { return TABS[this.tab]; }
  private items(): { id: string; price: number }[] { const t = this.now; return t.look ? LOOKS.filter((l) => l.kind === t.id) : partsIn(t.id as Slot); }
  private on(id: string): boolean { const b = this.game.bank, t = this.now; return t.look ? b.wearing[t.id as LookKind] === id : b.fitted[t.id as Slot] === id; }
  private mine(id: string): boolean { return this.now.look ? this.game.bank.hasLook(id) : this.game.bank.owned.has(id); }

  private aim(): void {
    const v = VIEWS[this.now.id] ?? FRONT;
    // the short way round, on the side you are looking from
    const near = Math.round((this.want[0] - v[0]) / (Math.PI * 2)) * Math.PI * 2;
    this.want = [v[0] + near, v[1], v[2]];
    this.pick = Math.max(0, this.items().findIndex((i) => this.on(i.id)));
  }
  private goTab(i: number): void { this.tab = (i + TABS.length) % TABS.length; this.note = ''; this.aim(); this.preview(); }
  private goItem(i: number): void { const n = this.items().length; this.pick = (i + n) % n; this.note = ''; this.preview(); }
  private preview(): void {
    const w = { ...this.game.bank.wearing }, t = this.now;
    if (t.look && this.side === 'items') w[t.id as LookKind] = this.items()[this.pick].id;
    this.game.dress(w); this.wake(); this.draw();
  }

  /** Buy, put on or take off what is selected. */
  private act(): void {
    const { bank } = this.game, t = this.now, item = this.items()[this.pick];
    if (t.look) { if (bank.wear(item.id) === 'money') this.note = `You need ${usd(Math.ceil(item.price - bank.money))} more`; }
    else if (this.on(item.id)) bank.remove(t.id as Slot);
    else if (bank.owned.has(item.id)) bank.fit(item.id);
    else if (bank.buy(item.id) === 'money') this.note = `You need ${usd(Math.ceil(item.price - bank.money))} more`;
    this.game.retune(); this.preview();
  }

  private pause(i: number): void {
    const id = PAUSE[i][0];
    if (id === 'resume') this.close();
    else if (id === 'garage') this.show('garage');
    else if (id === 'fix') { this.close(); this.game.key('KeyR'); }
    else if (id === 'map' && this.game.chart) this.show('map');
    else { this.game.key(id === 'map' ? 'KeyN' : 'KeyM'); this.line = i; this.draw(); }
  }

  key(code: string, repeat = false): void {
    const up = code === 'ArrowUp' || code === 'KeyW', down = code === 'ArrowDown' || code === 'KeyS', go = code === 'Enter' || code === 'NumpadEnter' || code === 'Space';
    if (repeat && !up && !down) return;
    if (code === 'Escape' || code === 'KeyP') { this.close(); return; }
    if (this.open === 'map') {
      const c = this.game.chart!; if (code === 'KeyN') { this.close(); return; } if (go) { c.start(); return; }
      const x = code === 'ArrowRight' || code === 'KeyD' ? 1 : code === 'ArrowLeft' || code === 'KeyA' ? -1 : 0, y = down ? 1 : up ? -1 : 0; if (x || y) { c.move(x, y); this.draw(); } return;
    }
    if (this.open === 'pause') {
      if (up || down) { this.line = (this.line + (up ? PAUSE.length - 1 : 1)) % PAUSE.length; this.draw(); }
      else if (go) this.pause(this.line);
      else if (code === 'KeyG') this.show('garage');
      return;
    }
    if (code === 'KeyG') { this.close(); return; }
    if (up || down) { if (this.side === 'tabs') this.goTab(this.tab + (up ? -1 : 1)); else this.goItem(this.pick + (up ? -1 : 1)); }
    else if (code === 'ArrowRight' || code === 'KeyD') { if (this.side === 'tabs') { this.side = 'items'; this.preview(); } }
    else if (code === 'ArrowLeft' || code === 'KeyA' || code === 'Backspace') { this.side = 'tabs'; this.preview(); }
    else if (go) { if (this.side === 'tabs') { this.side = 'items'; this.preview(); } else this.act(); }
    else if (code === 'KeyQ') this.orbit(-90, 0); else if (code === 'KeyE') this.orbit(90, 0);
  }

  private click(t: HTMLElement): void {
    const place = t.closest<SVGElement>('[data-place]'); if (place) { this.game.chart!.pick = place.dataset.place!; this.draw(); return; }
    const b = t.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.pause) this.pause(Number(d.pause));
    else if (d.tab) { this.side = 'items'; this.goTab(Number(d.tab)); }
    else if (d.item) { this.side = 'items'; this.goItem(Number(d.item)); }
    else if (d.act) this.act();
    else if (d.start) this.game.chart!.start();
    else if (d.close) this.close();
  }

  // ---- the page. Every word in it is the game's own.
  private draw(): void {
    const keep = [...this.root.querySelectorAll('nav, section')].map((e) => e.scrollTop);
    this.root.innerHTML = this.open === 'map' ? this.game.chart!.page() : this.open === 'pause' ? this.pausePage() : this.garagePage();
    this.root.querySelectorAll('nav, section').forEach((e, i) => { e.scrollTop = keep[i] ?? 0; });
    const f = this.root.querySelector<HTMLElement>('[data-on]');
    f?.focus({ preventScroll: true }); f?.scrollIntoView({ block: 'nearest' });
  }

  private pausePage(): string {
    const { bank } = this.game, w = this.game.words(), more: Record<string, string> = { garage: usd(bank.money), fix: w.fix, map: w.map, sound: w.sound };
    return `<nav aria-label="Pause"><h1>Paused</h1>${PAUSE.map(([id, name], i) => `<button data-pause="${i}" ${i === this.line ? 'data-on' : ''}><b>${name}</b><i>${more[id] ?? ''}</i></button>`).join('')}<p>${usd(bank.earned)} earned so far</p></nav>`;
  }

  private garagePage(): string {
    const { bank } = this.game, t = this.now, items = this.items(), sel = items[this.pick];
    let group = '';
    const tabs = TABS.map((x, i) => {
      const head = x.group === group ? '' : `<h2>${(group = x.group)}</h2>`, on = x.look ? LOOKS.find((l) => l.id === bank.wearing[x.id as LookKind])!.name : partById.get(bank.fitted[x.id as Slot] ?? '')?.name;
      return `${head}<button data-tab="${i}" class="${i === this.tab ? 'now' : ''}" ${i === this.tab && this.side === 'tabs' ? 'data-on' : ''}><b>${x.name}</b><i>${on ?? (x.id === 'body' ? '' : 'Stock')}</i></button>`;
    }).join('');
    const list = items.map((it, i) => {
      const p = partById.get(it.id), l = t.look ? LOOKS.find((q) => q.id === it.id)! : null, on = this.on(it.id), mine = this.mine(it.id), poor = !mine && bank.money < it.price, here = i === this.pick;
      const state = p?.later ? 'Coming later' : on ? 'On the car' : mine ? 'Yours' : usd(it.price);
      const kg = p ? (p.kg === 0 ? 'No extra weight' : `${p.kg > 0 ? '+' : '\u2212'}${Math.abs(p.kg)} kg`) : '';
      const action = p?.later ? `<small>Needs new 3D parts: ${p.later.toLowerCase()}.</small>` : this.note ? `<em>${this.note}</em>` : on && t.look ? '' : `<button class="act" data-act="1">${on ? 'Take off' : mine ? 'Put on' : poor ? `Need ${usd(Math.ceil(it.price - bank.money))} more` : `Buy for ${usd(it.price)}`}</button>`;
      return `<div class="item ${here ? 'now' : ''} ${on ? 'on' : ''} ${poor || p?.later ? 'poor' : ''}"><button data-item="${i}" ${here && this.side === 'items' ? 'data-on' : ''}>${l?.color ? `<s style="background:${l.color}"></s>` : ''}<b>${(p ?? l)!.name}</b><i>${state}</i></button>${here && (p || action) ? `<div>${p ? `<p>${p.text}</p><p class="kg">${kg}</p>` : ''}${action}</div>` : ''}</div>`;
    }).join('');
    const b = this.game.base(), now = measure(this.build());
    const next = !t.look && this.side === 'items' && sel ? measure(buildCar(b.spec, b.tune, { ...bank.fitted, [t.id]: sel.id }, true)) : now;
    const bars = BARS.map(([name, text, len, less]) => {
      const a = len(now), c = len(next), from = text(now), to = text(next), good = less ? c < a : c > a;
      return `<div><span>${name}</span><b>${from}${to !== from ? ` <u class="${good ? 'good' : 'bad'}">${to}</u>` : ''}</b><div class="bar"><i style="width:${Math.min(a, c) * 100}%"></i>${to !== from ? `<i class="${good ? 'good' : 'bad'}" style="width:${Math.abs(c - a) * 100}%"></i>` : ''}</div></div>`;
    }).join('');
    return `<header><h1>Garage</h1><strong>${usd(bank.money)}</strong><button data-close="1">Back to the road <kbd>Esc</kbd></button></header>
<nav aria-label="Categories">${tabs}</nav>
<section aria-label="${t.name}"><h2>${t.name}</h2>${t.look && b.preset.startsWith('cop') ? '<p class="lead">The police car keeps its own look. This goes on your RX-7.</p>' : t.id === 'body' ? '<p class="lead">Your car already wears a wide body. Other bodies come later.</p>' : ''}${list}</section>
<footer>${bars}</footer>`;
  }
}

const PAUSE: [string, string][] = [['resume', 'Resume'], ['garage', 'Garage'], ['fix', 'Reset and fix car'], ['map', 'Map'], ['sound', 'Sound']];

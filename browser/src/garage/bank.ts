import type { Fitted } from './build.ts';
import { FACTORY, LOOK_KINDS, lookById, type Wearing } from './looks.ts';
import { partById, SLOTS, type Slot } from './parts.ts';

const KEY = 'cutup.garage.v1';
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export type Deal = 'ok' | 'money' | 'no';

/** Money, what you own, what is on the car. Saved in the browser. */
export class Bank {
  money = 0;
  /** everything ever earned, for the pause screen */
  earned = 0;
  readonly owned = new Set<string>();
  fitted: Fitted = {};
  wearing: Wearing = { ...FACTORY };
  private store: Store | null;
  private dirty = false;

  constructor(store: Store | null) {
    this.store = store;
    try { this.load(JSON.parse(store?.getItem(KEY) ?? 'null')); } catch { /* unreadable: start fresh */ }
  }

  private load(from: unknown): void {
    if (!from || typeof from !== 'object') return;
    const f = from as Record<string, unknown>;
    const cash = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0);
    this.money = cash(f.money); this.earned = cash(f.earned);
    if (Array.isArray(f.owned)) for (const id of f.owned) if (partById.has(id) && !partById.get(id)!.later || lookById.has(id)) this.owned.add(id);
    // only parts that exist, sit in their own slot and are paid for
    const fitted = (f.fitted ?? {}) as Record<string, string>, wearing = (f.wearing ?? {}) as Record<string, string>;
    for (const s of SLOTS) { const id = fitted[s.id]; if (this.owned.has(id) && partById.get(id)?.slot === s.id) this.fitted[s.id] = id; }
    for (const k of LOOK_KINDS) { const id = wearing[k.id]; if (this.hasLook(id) && lookById.get(id)?.kind === k.id) this.wearing[k.id] = id; }
  }

  earn(amount: number): void { this.money += amount; this.earned += amount; this.dirty = true; }
  /** Never goes below zero. Returns what was really paid. */
  charge(amount: number): number { const paid = Math.min(Math.floor(this.money), Math.max(0, Math.round(amount))); this.money -= paid; if (paid) this.dirty = true; return paid; }

  buy(id: string): Deal {
    const p = partById.get(id);
    if (!p || p.later || this.owned.has(id)) return 'no';
    if (this.money < p.price) return 'money';
    this.money -= p.price; this.owned.add(id); this.fitted[p.slot] = id; this.change();
    return 'ok';
  }
  fit(id: string): Deal {
    const p = partById.get(id);
    if (!p || !this.owned.has(id)) return 'no';
    this.fitted[p.slot] = id; this.change();
    return 'ok';
  }
  remove(slot: Slot): void { if (this.fitted[slot]) { delete this.fitted[slot]; this.change(); } }

  hasLook(id: string): boolean { const l = lookById.get(id); return !!l && (l.price === 0 || this.owned.has(id)); }
  /** Buys the look if it is not yours yet, then puts it on. */
  wear(id: string): Deal {
    const l = lookById.get(id);
    if (!l) return 'no';
    if (!this.hasLook(id)) { if (this.money < l.price) return 'money'; this.money -= l.price; this.owned.add(id); }
    this.wearing[l.kind] = id; this.change();
    return 'ok';
  }

  private change(): void { this.dirty = true; this.save(); }
  /** Writes only when something changed. Not called while a crash or a frame is busy. */
  save(): void {
    if (!this.dirty) return;
    this.dirty = false;
    try { this.store?.setItem(KEY, JSON.stringify({ money: Math.round(this.money * 100) / 100, earned: Math.round(this.earned), owned: [...this.owned], fitted: this.fitted, wearing: this.wearing })); } catch { /* private window */ }
  }
}

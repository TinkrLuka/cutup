import type { Car } from '../sim/car.ts';
import type { Traffic } from '../sim/traffic.ts';
import type { Bank } from './bank.ts';

/** All the pay rates, in dollars. */
export const PAY = {
  /** per metre, from `slow` m/s up, full at `slow` + `span` */
  metre: 0.022, slow: 20, span: 35,
  near: 8, overtake: 3,
  /** per second of a full drift at 25 m/s */
  drift: 9, driftAngle: 0.2, driftFrom: 10, driftMin: 0.8,
  /** each near miss or drift in a row adds this much to the multiplier */
  step: 0.25, most: 4, wait: 5,
  /** a full wreck costs this much, never more than `share` of what you have */
  repair: 60, share: 0.08,
};

export type Event = 'near' | 'overtake' | 'drift' | 'lost';

/** Watches the driving, 120 times a second, and pays for it. Makes no objects while driving. */
export class Earner {
  /** near misses and drifts in a row */
  chain = 0;
  /** seconds left to add to the chain */
  left = 0;
  best = 0;
  /** what the drift going on now is worth so far */
  drift = 0;
  /** amount: dollars; for 'lost' the length of the chain that broke, 0 when it was only a drift */
  onEvent: (kind: Event, amount: number) => void = () => {};
  private bank: Bank;
  private slid = 0;
  private calm = 0;
  private bad = 0;
  private at = NaN;

  constructor(bank: Bank) { this.bank = bank; }

  get multiplier(): number { return Math.min(PAY.most, 1 + this.chain * PAY.step); }

  private pay(kind: Event, amount: number, links: boolean): void {
    const money = Math.max(1, Math.round(amount * this.multiplier));
    this.bank.earn(money);
    if (links) { this.chain++; this.best = Math.max(this.best, this.chain); this.left = PAY.wait; } else if (this.chain) this.left = Math.max(this.left, 2.5);
    this.onEvent(kind, money);
  }

  private lose(): void {
    if (this.chain || this.drift > 1) this.onEvent('lost', this.chain);
    this.chain = this.left = this.drift = this.slid = this.calm = 0;
    this.bad = 1.5;
  }

  /** `shock`: speed change of the biggest hit in this step, m/s. */
  step(car: Car, traffic: Traffic, tumbling: boolean, shock: number, dt: number): void {
    const went = car.pose.s - this.at;
    this.at = car.pose.s;
    if (tumbling || shock > 3 || car.hit > 4) { if (this.bad <= 0) this.lose(); this.bad = 1.5; return; }
    if (this.bad > 0) { this.bad -= dt; return; }
    if (this.left > 0 && this.drift === 0 && (this.left -= dt) <= 0) this.chain = 0;
    if (car.dead || !(went > 0 && went < 2)) return; // standing, going backwards, or just put somewhere else

    const v = car.speed;
    if (v > PAY.slow) this.bank.earn(went * PAY.metre * Math.min(1.5, (v - PAY.slow) / PAY.span) * this.multiplier);

    for (let i = 0; i < traffic.passCount; i++) {
      const p = traffic.passes[i];
      if (p.near) this.pay('near', PAY.near * (1.9 - Math.min(0.9, p.gap * 0.8)) * Math.min(1.7, 0.5 + v / 60), true);
      else if (v > 24) this.pay('overtake', PAY.overtake, false);
    }

    const angle = Math.abs(car.beta);
    if (angle > PAY.driftAngle && car.u > PAY.driftFrom && car.steady <= 0 && car.loose <= 0) {
      this.slid += dt; this.calm = 0;
      this.drift += PAY.drift * dt * Math.min(1, angle / 0.5) * Math.min(1.6, v / 25);
    } else if (this.slid > 0 && (this.calm += dt) > 0.35) {
      if (this.slid >= PAY.driftMin) this.pay('drift', this.drift, true);
      this.drift = this.slid = this.calm = 0;
    }
  }

  /** Putting the car somewhere else ends what was going on, without a fine. */
  reset(): void { this.chain = this.left = this.drift = this.slid = this.calm = this.bad = 0; this.at = NaN; }

  /** What fixing this much damage (0..1) costs right now. */
  repair(hurt: number): number { return hurt < 0.03 ? 0 : Math.round(Math.min(PAY.repair * Math.min(1, hurt), this.bank.money * PAY.share)); }
}

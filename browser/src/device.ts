// One game, two sizes. A phone gets a smaller picture, fewer cars and less debris; the rules of driving are the same.
const query = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
const touch = typeof matchMedia !== 'undefined' && navigator.maxTouchPoints > 0 && matchMedia('(hover: none) and (pointer: coarse)').matches;

export const PHONE: boolean = query.has('phone') || (touch && !query.has('desktop'));

export const BUDGET = PHONE
  ? { startScale: 1.25, topScale: 2, shadow: 1024, shadowSize: 44, traffic: 46, trafficReach: 0.5, copies: 9, trucks: 2, smoke: 110, sparks: 110, shards: 160, cubes: 800, spots: 0.4, bend: 1.5, work: 1 }
  : { startScale: 2, topScale: 2, shadow: 2048, shadowSize: 68, traffic: 130, trafficReach: 1, copies: 17, trucks: 4, smoke: 280, sparks: 220, shards: 420, cubes: 2400, spots: 1, bend: 2, work: 1.5 };

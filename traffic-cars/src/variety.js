// One seed -> one car's look, always the same for that seed. No three.js here, so the game can use it as is.
export function dice(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
/** V: the car's variety file. Returns colours A (body) B, C, layer numbers, wear 0..1, wheel and sign kind */
export function pickLook(V, seed, kind) {
  const r = dice(seed + 1), any = a => a[Math.min(a.length - 1, r() * a.length | 0)], group = kind ?? (r() < V.taxiShare ? 'taxi' : 'plain'), S = V[group]
  let t = r() * S.sets.reduce((n, s) => n + (s.share ?? 1), 0), set = S.sets[0]; for (const s of S.sets) { t -= s.share ?? 1; if (t <= 0) { set = s; break } }
  const [A, B, C] = any(set.colours), pattern = V.patterns.indexOf(any(set.patterns)), sticker = V.stickers.indexOf(any(set.stickers ?? S.stickers))
  // working cars: most are visibly old; the file sets the range
  const wear = Math.min(1, Math.max(.03, S.wear[0] + (S.wear[1] - S.wear[0]) * r() ** .9))
  return { group, A, B: B ?? A, C: C ?? A, pattern, sticker, wear, seed: r(), hub: r() < (set.hubcaps ?? S.hubcaps) ? 1 : 0, sign: group === 'taxi' ? (set.sign ?? any([0, 1, 2])) : -1 }
}

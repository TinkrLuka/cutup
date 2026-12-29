// Tall boxy cars (N-Box, Spacia, Wagon R). The side runs from sill to roof in one piece, the nose is short, the tail is upright.
// Every panel shares its edge points with its neighbour, so no gap can show. Same part names as src/car.js. lod 0 = near, 1 = far.
import { Mesh, line, tri, split, cutout, rounded, bar, lathe, lump, sheet, plan, steps, smooth, mix, clamp, normalAt } from './kit.js'
import { archLiner, wheelParts, quad } from './car.js'

const ROLL = .84
/** S.plan: outline seen from above at its widest. S.nose(y), S.tail(y), S.flank(y, z): how far each face sits inside that outline. S.top(z): bonnet edge at the front, window line behind the windscreen post */
export function surfaces(S) {
  const pl = plan(S.plan), C = S.cabin, sA = pl.sAt(C.postBase), side = d => smooth(.35, .95, Math.abs(d[0]))
  /** lower body at place s round the car and height y */
  const F = (s, y) => {
    const c = pl.at(s), d = pl.dir(s), k = side(d), top = S.top(c[1]), e = S.edge(c[1]), t = clamp((y - top + e.h) / e.h), round = e.in * (1 - Math.sqrt(1 - Math.min(1, t * t)))
    const o = (1 - k) * (c[1] < S.long / 2 ? S.nose(y, c[0]) : S.tail(y, c[0])) + k * S.flank(y, c[1]) + round; return [Math.max(0, c[0] - d[0] * o), y, c[1] - d[1] * o]
  }
  const topY = s => S.top(pl.at(s)[1]), A = F(sA, topY(sA))
  const nF = (s, y) => { const e = 2e-3, a = F(clamp(s + e), y), b = F(clamp(s - e), y), c = F(s, y + e), d = F(s, y - e), u = a.map((q, i) => q - b[i]), v = c.map((q, i) => q - d[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, o = pl.dir(s), g = n[0] * o[0] + n[2] * o[1] < 0 ? -1 : 1; return n.map(q => q * g / l) }
  /** windscreen foot and head: rounded curves from the middle of the car to the post. a: 0 middle, 1 post */
  const bow = (a, x, z0, z1, n) => { const t = a * Math.PI / 2; return [x * Math.sin(t) ** (2 / n), z1 - (z1 - z0) * Math.cos(t) ** (2 / n)] }
  // roof outline: its own curve, matched to the body outline at the post, along the side, at the corner and in the middle of the tail
  const pr = plan(C.outline), corner = p => { let a = .3, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, d = p.dir(m); Math.abs(d[0]) > Math.abs(d[1]) ? a = m : b = m } return a }, zC = pl.at(corner(pl))[1], zR = pr.at(corner(pr))[1]
  const match = line([[sA, 0], [pl.sAt(1.6), pr.sAt(1.68)], [pl.sAt(2.4), pr.sAt(2.42)], [pl.sAt(zC - .24), pr.sAt(zR - .20)], [corner(pl), corner(pr)], [1, 1]]), roofIn = s => pr.at(match(s)), H = roofIn(sA)
  // u: 0..0.5 middle of the windscreen to the post, 0.5..1 post to the middle of the tail
  const sOf = u => sA + (u - .5) * 2 * (1 - sA)
  const low = u => { if (u >= .5) { const s = sOf(u); return F(s, topY(s)) } const [x, z] = bow(u * 2, A[0], C.foot, A[2], C.footN); return [x, C.footY + (A[1] - C.footY) * (x / A[0]) ** 2, z] }
  const high = u => u >= .5 ? roofIn(sOf(u)) : bow(u * 2, H[0], C.head, H[1], C.headN)
  const cab = (u, v) => {
    const b = low(u), T = high(u), k = u >= .5 ? side(pl.dir(sOf(u))) : 0, X = T[0] * (1 - C.round / C.half), Z = C.mid + (T[1] - C.mid) * (1 - (T[1] < C.mid ? C.roundF ?? C.round : C.roundR ?? C.round) / Math.abs((T[1] < C.mid ? C.head : C.outline.at(-1)[1]) - C.mid)), h = 1e-3, Y = S.roof(X, Z), gx = (S.roof(X + h, Z) - Y) / h, gz = (S.roof(X, Z + h) - Y) / h, c = [T[0], Y + gx * (T[0] - X) + gz * (T[1] - Z), T[1]], f = (S.cabin.roll(u, T[1]) - b[1]) / (c[1] - b[1]), P0 = b.map((q, i) => mix(q, c[i], f))
    if (v >= ROLL) { const t = (v - ROLL) / (1 - ROLL), m = 1 - t; return [X, Y, Z].map((q, i) => m * m * P0[i] + 2 * m * t * c[i] + t * t * q) }
    const t = v / ROLL, w = 4 * t * (1 - t) * C.bulge(u, k); return [mix(b[0], P0[0], t) + w * k, mix(b[1], P0[1], t), mix(b[2], P0[2], t) + (u < .5 ? -1 : 1) * w * (1 - k)]
  }
  const uOf = s => .5 + (s - sA) / (1 - sA) / 2
  return { pl, F, nF, cab, low, high, sA, topY, uOf, sOf }
}
const outward = p => [p[0], .1, p[2] < 1.3 ? (p[2] - 1.3) * .5 : p[2] > 2.6 ? (p[2] - 2.6) * .8 : 0]

export function build(S, lod = 0) {
  const far = lod > 0, G = surfaces(S), { pl, F, nF, cab, sA, topY, uOf } = G, parts = {}, L = S.lines, at = z => pl.sAt(z)
  const nrm = (u, v) => normalAt(cab, u, v, outward(cab(u, v)))
  /** rows x columns of [point, normal] */
  const grid = (cols, rows, f) => { const m = new Mesh(), w = cols.length; for (const r of rows) for (const c of cols) { const [p, n] = f(c, r); m.v(p, n) } for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; tri(m, a, a + 1, a + w + 1); tri(m, a, a + w + 1, a + w) } return m }
  const uniq = a => [...a].sort((p, q) => p - q).filter((u, i, b) => !i || u - b[i - 1] > 1e-5)
  // columns, cut into nose, side and tail at the lamp edges
  const sN = at(S.lampEdge[0]), sT = at(S.lampEdge[1]), arch = S.axles.flatMap(z => (far ? [-1, -.8, -.4, 0, .4, .8, 1] : [-1, -.985, -.93, -.84, -.70, -.50, -.26, 0, .26, .50, .70, .84, .93, .985, 1]).map(k => at(z + k * S.arch.a)))
  const noseS = uniq([...steps(0, sN, far ? 4 : 10), sN]), tailS = uniq([...steps(sT, 1, far ? 5 : 12), sT]), sideS = uniq([sN, ...arch.filter(s => s > sN + 1e-4 && s < sT - 1e-4), sA, ...(far ? L.farColumns : L.columns).map(at), sT])
  /** heights: fixed ones low down, then shared out up to the top edge */
  const fixed = far ? L.farLevels : L.levels, up = far ? L.farUp : L.up, last = fixed[fixed.length - 1], rows = [...fixed.map(y => s => Math.max(y, S.bottom(pl.at(s)[1]))), ...up.map(t => s => mix(last, topY(s), t))]
  const lower = cols => grid(cols, rows, (s, r) => { const y = r(s); return [F(s, y), nF(s, Math.min(y, topY(s) - 1e-3))] })
  const W = lower(sideS)
  const open = m => { for (const z of S.axles) m = split(m, p => p[0] < .4 ? 1 : Math.hypot((p[2] - z) / S.arch.a, (p[1] - S.wheel.r) / S.arch.b) - 1)[1]; return m }
  parts.nose = open(lower(noseS)); parts.side = open(W); parts.tail = open(lower(tailS))
  // bonnet: from the nose edge back to the windscreen foot, same columns as both
  const hoodS = [...noseS, ...sideS.filter(s => s > sN + 1e-5 && s <= sA + 1e-9)], fu = hoodS.map(s => .5 * (s / sA) ** (S.cabin.spread ?? 1))
  { const E = hoodS.map(s => F(s, topY(s))), B = fu.map(u => G.low(u)), D = S.deck, P = (i, t) => { const e = E[i], b = B[i], x = mix(e[0], b[0], t), z = mix(e[2], b[2], t); return [x, D(x, z) + (1 - t) * (e[1] - D(e[0], e[2])) + t * (b[1] - D(b[0], b[2])), z] }
    parts.hood = grid(hoodS.map((_, i) => i), steps(0, 1, far ? 2 : 5), (i, t) => { const p = P(i, t), h = 2e-3, gx = (D(p[0] + h, p[2]) - D(Math.abs(p[0] - h), p[2])) / 2 / h, gz = (D(p[0], p[2] + h) - D(p[0], p[2] - h)) / 2 / h, l = Math.hypot(gx, 1, gz); return [p, [-gx / l, 1 / l, -gz / l]] }) }
  // cabin in three pieces that share their edge columns
  const sideU = sideS.filter(s => s >= sA - 1e-9).map(uOf), tailU = tailS.map(uOf); sideU[0] = .5; const pF = fu.reduce((a, b) => Math.abs(b - S.cabin.postU) < Math.abs(a - S.cabin.postU) ? b : a), frontU = uniq([...fu.filter(u => u < pF - 1e-4), pF]), postU = uniq([pF, ...fu.filter(u => u > pF + 1e-4), .5]), vs = far ? S.cabin.farRows : [...steps(0, ROLL, S.lines.wall ?? 4), .88, .92, .96, 1]
  const cabin = cols => { const m = grid(cols, vs, (u, v) => [cab(u, v), nrm(u, v)]), w = cols.length; for (const [i, k, c] of [[0, 1, 0], [w - 1, w - 2, 1]]) if (cols[i] === c) for (let j = 0; j < vs.length; j++) { const n = [...m.n[j * w + k]]; n[0] = 0; const l = Math.hypot(...n) || 1; m.n[j * w + i] = n.map(q => q / l) } return m }
  const shell = { F: cabin(frontU), S: cabin([...postU, ...sideU.slice(1)]), B: cabin(tailU) }, glass = new Mesh(), flat = { S: p => [p[2], p[1]], F: p => [p[0], p[1]], B: p => [p[0], p[1]] }
  for (const w of S.windows) {
    if (far && w.far === false) continue // painted on the body instead
    const pts = far ? w.far ?? w.pts.map(p => p.slice(0, 2)) : rounded(w.pts, .02, 3), [a, b] = cutout(shell[w.on], pts, flat[w.on], w.only); shell[w.on] = b
    if (w.low) { const [g, rest] = split(a, p => w.low(p[0]) - p[1]); shell[w.on].add(rest); a.p = g.p; a.n = g.n; a.i = g.i }
    if (!far) a.push(-.004); glass.add(a)
  }
  Object.assign(parts, { cabF: shell.F, cabS: shell.S, cabB: shell.B }); if (!far) { const c = build(S, 1); parts.lining = c.shell.add(c.roof).push(-.02).flip() } // inside of the pillars and roof: the simple far shape is enough
  const cols = [...frontU, ...postU.slice(1), ...sideU.slice(1), ...tailU.slice(1)], RF = new Mesh(), rs = steps(0, 1, far ? 1 : 3)
  for (const t of rs) for (const u of cols) { const q = cab(u, 1), x = q[0] * (1 - t), z = q[2], h = 1e-3, gx = x < 1e-6 ? 0 : (S.roof(x + h, z) - S.roof(x - h, z)) / 2 / h, gz = (S.roof(x, z + h) - S.roof(x, z - h)) / 2 / h, l = Math.hypot(gx, 1, gz); RF.v([x, t ? S.roof(x, z) : q[1], z], [-gx / l, 1 / l, -gz / l]) }
  for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < cols.length - 1; i++) { const a = j * cols.length + i, w = cols.length; tri(RF, a, a + 1, a + w + 1); tri(RF, a, a + w + 1, a + w) }
  parts.roof = RF
  /** points on the finished shape, for lamps, handles, badges and mirrors */
  const find = (f, want, a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; f(m) < want ? a = m : b = m } return (a + b) / 2 }
  const onSide = (z, y) => { const s = find(s => F(s, y)[2], z, .02, .98); return { p: F(s, y), n: nF(s, y) } }, onNose = (x, y) => { const s = find(s => F(s, y)[0], Math.abs(x), 0, sN * 1.2); return sided(x, F(s, y), nF(s, y)) }, onTail = (x, y) => { const s = find(s => -F(s, y)[0], -Math.abs(x), sT - .03, 1); return sided(x, F(s, y), nF(s, y)) }
  const onCab = (x, y, rear) => { let u = rear ? .98 : .05, v = .3; for (let i = 0; i < 12; i++) { u = rear ? find(q => -cab(q, v)[0], -Math.abs(x), .8, 1) : find(q => cab(q, v)[0], Math.abs(x), 0, .5); v = find(q => cab(u, q)[1], y, 0, 1) } return sided(x, cab(u, v), nrm(u, v)) }
  const sided = (x, p, n) => { const g = x < 0 ? -1 : 1; return { p: [p[0] * g, p[1], p[2]], n: [n[0] * g, n[1], n[2]] } }
  const dark = new Mesh(); for (const z of S.axles) dark.add(archLiner(S, z, far, (Z, Y) => onSide(Z, Math.max(Y, S.bottom(Z) + .005)).p[0]))
  const e = S.wide / 2 - .1, y = S.floor; dark.add(sheet([[0, y, .12], [e, y, .12], [e, y, S.long - .30], [0, y, S.long - .30]], [0, -1, 0])); const w = S.wide / 2 - .27, zb = S.long - .1; dark.add(sheet([[w, y, .1], [w, y + .5, .1], [w, y + .5, zb], [w, S.bottom(zb), zb]], [1, 0, 0]))
  for (const k of ['nose', 'side', 'tail', 'hood', 'cabF', 'cabS', 'cabB', 'roof']) parts[k] = parts[k].both()
  // the names the size check reads
  parts.body = new Mesh().add(parts.nose).add(parts.side).add(parts.tail); parts.lids = new Mesh().add(parts.hood).add(parts.roof); parts.shell = new Mesh().add(parts.cabF).add(parts.cabS).add(parts.cabB); parts.bumpers = new Mesh()
  parts.glass = glass.both(); parts.dark = dark.both()
  Object.assign(parts, S.extras({ onCab, onSide, onNose, onTail, lump, bar, sheet, lathe, Mesh, cab, F, steps, rounded, far, quad, mix })); wheelParts(S, far, parts); return parts
}

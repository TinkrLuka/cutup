// Assembles a car from its data file. lod 0 = near, 1 = far. Returns meshes by part name, before textures.
import { Mesh, skin, split, cutout, poly, rounded, solve, bar, lathe, lump, sheet, plan, steps, smooth, mix, clamp, geometry } from './kit.js'

const ROLL = .84
export function surfaces(S) {
  const pl = plan(S.plan), side = d => smooth(.35, .95, Math.abs(d[0]))
  /** lower body: s runs nose to tail round the car, v from the bottom edge to the shoulder */
  const wrap = (s, v) => {
    const c = pl.at(s), d = pl.dir(s), k = side(d), front = c[1] < S.long / 2, e = front ? S.edgeFront : S.edgeRear, ins = mix(e.in, S.shoulder.in, k), hs = mix(e.h, S.shoulder.h, k)
    const lean = y => (1 - k) * (front ? S.lean.front * (y - S.lean.y0) : S.lean.rear * (y - S.lean.y1)), E0 = [c[0] - d[0] * ins, c[1] - d[1] * ins], yt = S.deck(E0[0], E0[1]), yb = S.bottom(c[1]), y = mix(yb, yt, v)
    const t = clamp((y - (yt - hs)) / hs), q = S.shoulder.p ?? 2.2, round = ins * (1 - (1 - t ** q) ** (1 / q)), low = k * S.tuck * clamp((.56 - y) / .36) ** 2, press = k * (S.press ?? 0) * (1 - smooth(S.pressY - .012, S.pressY + .012, y)), o = round + low + press + lean(Math.min(y, yt))
    return [Math.max(0, c[0] - d[0] * o), y, c[1] - d[1] * o]
  }
  // cabin: straight glass band up to v = ROLL, then a soft curve that runs into the roof
  const top = u => { const q = S.cabin.high.map(f => f(u)), e = 2e-3, p = S.cabin.high.map(f => f(clamp(u - e))), r = S.cabin.high.map(f => f(clamp(u + e))); let nx = r[2] - p[2], nz = p[0] - r[0]; if (q[0] < .001) nx = 0; const l = Math.hypot(nx, nz) || 1; return { x: q[0], z: q[2], nx: nx / l, nz: nz / l } }
  const cab = (u, v) => {
    const b = S.cabin.low.map(f => f(u)), T = top(u), R = S.cabin.round, X = T.x * (1 - R / .637), Z = S.cabin.mid + (T.z - S.cabin.mid) * (1 - R / .93), h = 1e-3, Y = S.roof(X, Z), gx = (S.roof(X + h, Z) - Y) / h, gz = (S.roof(X, Z + h) - Y) / h, c = [T.x, Y + gx * (T.x - X) + gz * (T.z - Z), T.z], f = (S.cabin.roll(u) - b[1]) / (c[1] - b[1]), P0 = b.map((q, i) => mix(q, c[i], f))
    if (v >= ROLL) { const t = (v - ROLL) / (1 - ROLL), k = 1 - t; return [X, Y, Z].map((q, i) => k * k * P0[i] + 2 * k * t * c[i] + t * t * q) }
    const t = v / ROLL, w = 4 * t * (1 - t), bulge = S.cabin.bulge(u) * w, sideish = smooth(.19, .26, u) * (1 - smooth(.8, .87, u)); return [mix(b[0], P0[0], t) + bulge * sideish, mix(b[1], P0[1], t), mix(b[2], P0[2], t) + (u < .5 ? -1 : 1) * bulge * (1 - sideish)]
  }
  return { pl, wrap, cab }
}
const outward = p => [p[0], .15, p[2] < 2 ? -(2 - p[2]) * .5 : (p[2] - 2.7) * .3]

export function build(S, lod = 0) {
  const { pl, wrap, cab } = surfaces(S), far = lod > 0, body = new Mesh(), glass = new Mesh(), lining = new Mesh(), parts = {}
  const side = p => [p[2], p[1]], front = p => [p[0], p[1]]
  const onSide = (z, y) => { const uv = solve(wrap, side, [z, y], pl.sAt(z), .5); return { p: wrap(...uv), n: nrm(wrap, ...uv) } }
  const onFront = (x, y, rear) => { const uv = solve(wrap, front, [Math.max(x, .001), y], rear ? 1 - x * .13 : x * .13, .6); return { p: wrap(...uv), n: nrm(wrap, ...uv) } }
  // lower body
  const at = z => pl.sAt(z), arch = S.axles.flatMap(z => (far ? [-1, -.8, -.4, 0, .4, .8, 1] : [-1.12, -1, -.97, -.88, -.7, -.45, -.15, .15, .45, .7, .88, .97, 1, 1.12]).map(k => at(z + k * S.arch.a)))
  const us = [...new Set([...steps(0, at(.42), far ? 5 : 12), ...arch, ...(far ? [2.2] : [1.4, 1.7, 2, 2.3, 2.6, 2.9]).map(at), ...S.lampEdge.map(at), ...steps(at(S.long - .55), 1, far ? 6 : 13)])].sort((a, b) => a - b).filter((u, i, a) => !i || u - a[i - 1] > 1e-6)
  let W = skin(wrap, us, far ? [0, .35, .72, .9, 1] : [0, .18, .36, .43, .46, .6, .72, .8, .86, .91, .95, .98, 1], outward)
  for (const z of S.axles) W = split(W, p => p[0] < .4 ? 1 : Math.hypot((p[2] - z) / S.arch.a, (p[1] - S.wheel.r) / S.arch.b) - 1)[1]
  body.add(W)
  // hood and boot, cut by the shoulder line
  const lid = (z0, z1, n, m) => { const P = (u, v) => { const x = u * .86, z = mix(z0, z1, v); return [x, S.deck(x, z), z] }; let M = skin(P, steps(0, 1, m), steps(0, 1, n), () => [0, 1, 0]); const edge = []; for (const u of us) { const q = wrap(u, 1); edge.push([q[0], q[2]]) } const f = poly(edge); return weld(split(M, p => p[0] < .002 && p[2] > .3 && p[2] < 4.5 ? -1 : f(Math.max(p[0], .002), p[2]))[0], us.map(u => wrap(u, 1))) }
  const E = S.cabin.low[2]; const lids = new Mesh(); lids.add(lid(0, S.cabin.hood, far ? 4 : 16, far ? 3 : 10)); lids.add(lid(S.cabin.boot, S.long, far ? 4 : 12, far ? 3 : 10))
  // cabin, windows, roof
  const cu = far ? [0, .1, .2, .24, .28, .5, .72, .8, .84, .9, 1] : [0, .05, .1, .15, .19, .215, .23, .24, .25, .265, .28, .34, .42, .5, .58, .65, .72, .76, .8, .815, .83, .845, .86, .9, .95, 1]
  let C = skin(cab, cu, far ? [0, .42, ROLL, .92, 1] : [...steps(0, ROLL, 7), .87, .90, .93, .965, 1], outward), win = S.windows
  { const w = cu.length; for (let j = 0; j < C.p.length / w; j++) for (const [i, k] of [[0, 1], [w - 1, w - 2]]) { const n = [...C.n[j * w + k]]; n[0] = 0; const l = Math.hypot(...n) || 1; C.n[j * w + i] = n.map(c => c / l) } }
  parts.rims = {}
  for (const w of win) {
    const at = w.view === 'side' ? side : front, pts = far ? w.pts.filter((p, i) => w.view === 'side' || i < 2 || i % 2 === 0).map(p => p.slice(0, 2)) : rounded(w.pts, .02, 2); let from = C, rim = null
    if (w.rim && !far) { [from, C] = cutout(C, w.rim, at, w.only) }
    const [a, b] = cutout(from, pts, at, w.only); rim = b; if (w.low) { const [g, rest] = split(a, p => w.low(p[0]) - p[1]); rim.add(rest); a.p = g.p; a.n = g.n; a.i = g.i }
    if (w.rim && !far) { parts.rims[w.draw] = rim; if (!far) lining.add(rim) } else C = rim
    if (!far) a.push(-.005); glass.add(a)
  }
  parts.shell = C.both(); if (!far) { const L = new Mesh().add(C).add(lining); parts.lining = L.push(-.022).flip().both() }
  // the roof starts from the cabin's own top edge, so the two share every point and no gap can show
  const RF = skin((u, v) => { const q = cab(u, 1), x = q[0] * (1 - v); return [x, v ? S.roof(x, q[2]) : q[1], q[2]] }, cu, steps(0, 1, far ? 1 : 4), () => [0, 1, 0])
  // normals straight from the roof formula: the strips shrink to nothing at the middle, where sampled normals go wrong
  RF.n = RF.p.map(([x, , z]) => { const h = 1e-3, gx = x < 1e-6 ? 0 : (S.roof(x + h, z) - S.roof(x - h, z)) / 2 / h, gz = (S.roof(x, z + h) - S.roof(x, z - h)) / 2 / h, l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l] }); lids.add(RF)
  if (!far) { const m = new Mesh(); for (const u of us) { const a = wrap(u, 1), d = pl.dir(u); m.v([a[0], a[1] - .0008, a[2]], [0, 1, 0]); const x = Math.max(0, a[0] - d[0] * .06), z = a[2] - d[1] * .06; m.v([x, Math.min(S.deck(x, z), a[1] + .02) - .0025, z], [0, 1, 0]) } for (let i = 0; i < us.length - 1; i++) quad(m, i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); lids.add(m) }
  // bumpers
  const bumpers = new Mesh()
  for (const B of [S.bumpers.front, S.bumpers.rear]) {
    const q = plan(B.plan), P = (u, v) => { const k = v * (B.prof.length - 1), i = Math.min(B.prof.length - 2, k | 0), t = k - i, y = mix(B.prof[i][0], B.prof[i + 1][0], t), o = mix(B.prof[i][1], B.prof[i + 1][1], t), c = q.at(u), d = q.dir(u); return [Math.max(0, c[0] + d[0] * o), y, c[1] + d[1] * o] }
    const n = B.prof.length - 1, vs = far ? B.far.map(i => i / n) : steps(0, 1, n)
    bumpers.add(skin(P, steps(0, 1, far ? 10 : 15), vs, p => [p[0], 0, p[2] < 2 ? -.5 : .5]))
  }
  for (const z of S.axles) { const q = split(bumpers, p => p[0] < .4 ? 1 : Math.hypot((p[2] - z) / S.arch.a, (p[1] - S.wheel.r) / S.arch.b) - .995)[1]; bumpers.p = q.p; bumpers.n = q.n; bumpers.i = q.i }
  parts.body = body.both(); parts.lids = lids.both(); parts.bumpers = bumpers.both(); parts.glass = glass.both()
  // arches, underside, cabin floor: plain dark
  const dark = new Mesh()
  for (const z of S.axles) {
    dark.add(archLiner(S, z, far, (Z, Y) => onSide(Z, Math.max(Y, S.bottom(Z) + .005)).p[0]))
  }
  dark.add(sheet([[0, S.floor + .05, .25], [.74, S.floor + .05, .25], [.74, S.floor, 3.3], [0, S.floor, 3.3]], [0, -1, 0])); dark.add(sheet([[0, .36, 3.2], [.74, .36, 3.2], [.74, .36, S.long - .1], [0, .36, S.long - .1]], [0, -1, 0])); dark.add(sheet([[.43, .30, .2], [.43, .75, .2], [.43, .75, S.long - .2], [.43, .30, S.long - .2]], [1, 0, 0]))
  parts.dark = dark.both()
  const onCab = (x, y, rear) => { const uv = solve(cab, front, [Math.max(x, .001), y], rear ? .95 : .05, .2); return { p: cab(...uv), n: nrm(cab, ...uv) } }
  const extra = S.extras({ onCab, lump, bar, sheet, lathe, Mesh, onSide, onFront, wrap, cab, steps, rounded, split, poly, far, solve })
  for (const k in extra) parts[k] = extra[k]
  // one wheel, outer face toward +x, axle at the origin
  wheelParts(S, far, parts)
  return parts
}
/** dark inside of one wheel arch; xAt(z, y): where the body side is */
export function archLiner(S, z, far, xAt) {
    const N = far ? 5 : 14, A = steps(-.12, Math.PI + .12, N).map(t => [z - Math.cos(t) * S.arch.a, S.wheel.r + Math.sin(t) * S.arch.b]); const m = new Mesh()
    for (const [Z, Y] of A) { const x = xAt(Z, Y), n = [0, S.wheel.r - Y, z - Z], l = Math.hypot(...n), k = n.map(c => c / l); m.v([x, Y, Z], k); m.v([x - .035, Y + .01, Z], k); m.v([.42, Y + .01, Z], k) }
    for (let i = 0; i < N; i++) for (const j of [0, 1]) { const a = i * 3 + j; quad(m, a, a + 1, a + 4, a + 3) }
    return m
}
/** tyre and rim, outer face toward +x */
export function wheelParts(S, far, parts) {
  const R = S.wheel.r, w = S.wheel.wide / 2, q = S.wheel.rim, seg = far ? 10 : 20
  parts.tyre = lathe(far ? S.wheel.farTyre ?? [[q, w * .9], [R * .97, w], [R, w * .6], [R, -w * .8]] : [[q, w * .86], [q + .012, w * .98], [R - .045, w], [R - .014, w * .93], [R, w * .72], [R, w * .72], [R, -w * .72], [R, -w * .72], [R - .02, -w * .95], [q, -w * .8], [q, -w * .8], [.04, -w * .5]], seg)
  parts.rim = lathe(far ? [[0, w * .7], [q * .8, w * .55], [q, w * .88]] : [...S.wheel.face].reverse(), seg)
}
/** put the rim of a lid exactly on the line it was cut along */
export function weld(m, rim) {
  for (const p of m.p) for (let i = 1; i < rim.length; i++) { const [a, b] = [rim[i - 1], rim[i]], ex = b[0] - a[0], ez = b[2] - a[2], L = ex * ex + ez * ez; if (L < 1e-12) continue; const t = clamp(((p[0] - a[0]) * ex + (p[2] - a[2]) * ez) / L); if (Math.hypot(p[0] - a[0] - ex * t, p[2] - a[2] - ez * t) < 2e-4) { p[1] = mix(a[1], b[1], t); break } } return m
}
export function quad(m, a, b, c, d) { for (const t of [[a, b, c], [a, c, d]]) { const [A, B, C] = t.map(i => m.p[i]), e = B.map((v, i) => v - A[i]), f = C.map((v, i) => v - A[i]), n = m.n[a], q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; (q[0] * n[0] + q[1] * n[1] + q[2] * n[2]) < 0 ? m.i.push(t[0], t[2], t[1]) : m.i.push(...t) } }
import { normalAt } from './kit.js'
const nrm = (P, u, v) => normalAt(P, u, v, outward(P(u, v)))

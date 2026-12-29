// Shared traffic-car kit. Metres; x right, y up, z back from the nose. Panels are smooth formulas, cut by outlines.
import * as THREE from 'three'
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** smooth line through [x, y] keys, no overshoot */
export function line(k) {
  const n = k.length, d = [], m = []
  for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]))
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]))
  return x => {
    if (x <= k[0][0]) return k[0][1]; if (x >= k[n - 1][0]) return k[n - 1][1]
    let i = 0; while (x > k[i + 1][0]) i++
    const h = k[i + 1][0] - k[i][0], t = (x - k[i][0]) / h, a = t * t * (3 - 2 * t)
    return k[i][1] * (1 - a) + k[i + 1][1] * a + h * (m[i] * t * (1 - t) ** 2 - m[i + 1] * t * t * (1 - t))
  }
}
/** half outline seen from above: [x, z] from nose middle to tail middle. at(s) gives point and outward direction */
export function plan(pts) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), N = 600, P = c.getSpacedPoints(N)
  for (const i of [0, N]) if (P[i].x < .01) P[i].x = 0
  const at = s => { const f = clamp(s) * N, i = Math.min(N - 1, f | 0), t = f - i; return [mix(P[i].x, P[i + 1].x, t), mix(P[i].z, P[i + 1].z, t)] }
  const dir = s => { const a = at(clamp(s - .004)), b = at(clamp(s + .004)); let nx = b[1] - a[1], nz = a[0] - b[0]; if ((s < .002 || s > .998) && at(s)[0] < .001) nx = 0; const l = Math.hypot(nx, nz); return [nx / l, nz / l] }
  /** s where the side passes z */
  const sAt = z => { let a = .0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; at(m)[1] < z ? a = m : b = m } return (a + b) / 2 }
  return { at, dir, sAt }
}
/** triangles with position, normal and view tag; built on the right side and mirrored */
export class Mesh {
  constructor() { this.p = []; this.n = []; this.i = [] }
  v(p, n) { this.p.push(p); this.n.push(n); return this.p.length - 1 }
  add(m) { const o = this.p.length; this.p.push(...m.p); this.n.push(...m.n); for (const k of m.i) this.i.push(k + o); return this }
  get tris() { return this.i.length / 3 }
  mirror() { const m = new Mesh(); m.p = this.p.map(p => [-p[0], p[1], p[2]]); m.n = this.n.map(p => [-p[0], p[1], p[2]]); for (let i = 0; i < this.i.length; i += 3) m.i.push(this.i[i], this.i[i + 2], this.i[i + 1]); return m }
  both() { return new Mesh().add(this).add(this.mirror()) }
  push(d) { this.p = this.p.map((p, i) => p.map((c, k) => c + this.n[i][k] * d)); return this }
  move(x, y, z) { this.p = this.p.map(p => [p[0] + x, p[1] + y, p[2] + z]); return this }
  flip() { for (let i = 0; i < this.i.length; i += 3) [this.i[i + 1], this.i[i + 2]] = [this.i[i + 2], this.i[i + 1]]; this.n = this.n.map(n => n.map(c => -c)); return this }
}
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l) }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const normalAt = (P, u, v, out) => {
  const e = 2e-3, a = P(clamp(u + e), v), b = P(clamp(u - e), v), c = P(u, clamp(v + e)), d = P(u, clamp(v - e)); let n = norm(cross(sub(a, b), sub(c, d)))
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(q => -q); return n
}
/** grid over a surface P(u, v); us and vs are the lines to use; out(p) roughly points outward */
export function skin(P, us, vs, out) {
  const m = new Mesh()
  for (const v of vs) for (const u of us) { const p = P(u, v); m.v(p, normalAt(P, u, v, out(p))) }
  const w = us.length
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; tri(m, a, a + 1, a + w + 1); tri(m, a, a + w + 1, a + w) }
  return m
}
export function tri(m, a, b, c) {
  const A = m.p[a], B = m.p[b], C = m.p[c], f = cross(sub(B, A), sub(C, A)); if (Math.hypot(...f) < 1e-9) return
  const n = m.n[a], k = m.n[b], q = m.n[c]; (f[0] * (n[0] + k[0] + q[0]) + f[1] * (n[1] + k[1] + q[1]) + f[2] * (n[2] + k[2] + q[2])) < 0 ? m.i.push(a, c, b) : m.i.push(a, b, c)
}
/** cut along f(p) = 0: [inside (f < 0), outside] */
export function split(m, f) {
  const A = new Mesh(), B = new Mesh(), d = m.p.map(f).map(x => Math.abs(x) < 1e-5 ? 1e-5 : x), ia = new Map(), ib = new Map(), cut = new Map()
  const keep = (M, map, k) => { if (!map.has(k)) map.set(k, M.v(m.p[k], m.n[k])); return map.get(k) }
  const edge = (a, b) => {
    const k = a < b ? a + '_' + b : b + '_' + a; if (cut.has(k)) return cut.get(k)
    let lo = 0, hi = 1; const at = t => m.p[a].map((c, i) => mix(c, m.p[b][i], t)), s = d[a] < 0
    for (let i = 0; i < 18; i++) { const h = (lo + hi) / 2; (f(at(h)) < 0) === s ? lo = h : hi = h }
    const t = (lo + hi) / 2, p = at(t), n = norm(m.n[a].map((c, i) => mix(c, m.n[b][i], t))), r = [A.v(p, n), B.v(p, n)]; cut.set(k, r); return r
  }
  for (let t = 0; t < m.i.length; t += 3) {
    const v = [m.i[t], m.i[t + 1], m.i[t + 2]], neg = v.filter(k => d[k] < 0).length
    if (neg === 3) { A.i.push(...v.map(k => keep(A, ia, k))); continue } if (!neg) { B.i.push(...v.map(k => keep(B, ib, k))); continue }
    const lone = neg === 1 ? v.findIndex(k => d[k] < 0) : v.findIndex(k => d[k] >= 0), a = v[lone], b = v[(lone + 1) % 3], c = v[(lone + 2) % 3], e = edge(a, b), g = edge(a, c)
    const [S, sm, si, T, tm, ti] = neg === 1 ? [A, ia, 0, B, ib, 1] : [B, ib, 1, A, ia, 0]
    S.i.push(keep(S, sm, a), e[si], g[si]); T.i.push(e[ti], keep(T, tm, b), keep(T, tm, c), e[ti], keep(T, tm, c), g[ti])
  }
  return [A, B]
}
/** cut out a convex outline exactly, one edge at a time: [inside, outside]. at(p) gives the flat x, y; keep(p) limits it to one part */
export function cutout(m, pts, at, only) {
  let area = 0; pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % pts.length]; area += x * b - a * y }); if (area < 0) pts = [...pts].reverse()
  // triangles wholly beyond one edge are left alone, so cutting stays local
  const E = []; pts.forEach(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length], l = Math.hypot(bx - ax, by - ay); if (l > 1e-6) E.push(p => { const [x, y] = at(p); return ((y - ay) * (bx - ax) - (x - ax) * (by - ay)) / -l }) })
  let M = new Mesh(); const out = new Mesh(), tests = [only, ...E], D = tests.map(f => m.p.map(f)), take = (T, map, k) => { if (!map.has(k)) map.set(k, T.v(m.p[k], m.n[k])); return map.get(k) }, a = new Map(), b = new Map()
  for (let t = 0; t < m.i.length; t += 3) { const v = [m.i[t], m.i[t + 1], m.i[t + 2]], away = D.some(d => v.every(k => d[k] > -1e-6)); (away ? out : M).i.push(...v.map(k => away ? take(out, a, k) : take(M, b, k))) }
  for (const f of tests) { const [q, r] = split(M, f); out.add(r); M = q }
  return [M, out]
}
/** distance to a closed outline (negative inside); r rounds the corners */
export function poly(pts, r = 0) {
  if (r) pts = rounded(pts, r)
  return (x, y) => {
    let d = 1e9, s = 1
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)); d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t))
      if ((ay > y) !== (by > y) && x < ex * (y - ay) / ey + ax) s = -s
    }
    return d * s
  }
}
/** corners replaced by arcs; a corner may carry its own radius as third number */
export function rounded(pts, r, seg = 5) {
  const o = [], n = pts.length
  for (let i = 0; i < n; i++) {
    const A = pts[(i + n - 1) % n], B = pts[i], C = pts[(i + 1) % n], a = [A[0] - B[0], A[1] - B[1]], c = [C[0] - B[0], C[1] - B[1]], la = Math.hypot(...a), lc = Math.hypot(...c), R = B[2] ?? r
    const ang = Math.acos(clamp((a[0] * c[0] + a[1] * c[1]) / la / lc, -1, 1)), k = Math.min(R / Math.tan(ang / 2), la * .48, lc * .48); if (k < 1e-4 || !R) { o.push([B[0], B[1]]); continue }
    const p = [B[0] + a[0] / la * k, B[1] + a[1] / la * k], q = [B[0] + c[0] / lc * k, B[1] + c[1] / lc * k]
    for (let j = 0; j <= seg; j++) { const t = j / seg, u = 1 - t; o.push([u * u * p[0] + 2 * u * t * B[0] + t * t * q[0], u * u * p[1] + 2 * u * t * B[1] + t * t * q[1]]) }
  }
  return o
}
/** find (u, v) so that view(P(u, v)) = target, view gives two numbers */
export function solve(P, view, target, u, v) {
  for (let k = 0; k < 40; k++) {
    const e = 1e-4, a = view(P(u, v)), du = view(P(clamp(u + e, -1, 2), v)), dv = view(P(u, v + e)), r = [target[0] - a[0], target[1] - a[1]]
    if (Math.hypot(...r) < 1e-6) break
    const A = (du[0] - a[0]) / e, B = (dv[0] - a[0]) / e, C = (du[1] - a[1]) / e, D = (dv[1] - a[1]) / e, det = A * D - B * C || 1e-9
    u = clamp(u + clamp((r[0] * D - B * r[1]) / det, -.1, .1)); v = clamp(v + clamp((A * r[1] - C * r[0]) / det, -.2, .2))
  }
  return [u, v]
}
/** raised bar along points on a surface: pts [{p, n}], wide, high above it */
export function bar(pts, wide, high, closed = false, sink = .004) {
  const m = new Mesh(), N = pts.length
  for (let i = 0; i < N; i++) {
    const a = pts[closed ? (i + N - 1) % N : Math.max(0, i - 1)].p, b = pts[closed ? (i + 1) % N : Math.min(N - 1, i + 1)].p, { p, n } = pts[i], t = norm(sub(b, a)), s = norm(cross(t, n))
    const at = (q, h, k) => m.v(p.map((c, j) => c + s[j] * q * wide / 2 + n[j] * h), norm(s.map((c, j) => c * k + n[j])))
    at(-1, -sink, -2); at(-.75, high, -.7); at(.75, high, .7); at(1, -sink, 2)
  }
  for (let i = 0; i < (closed ? N : N - 1); i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = ((i + 1) % N) * 4 + k; tri(m, a, a + 1, b + 1); tri(m, a, b + 1, b) }
  return m
}
/** turned shape round the x axis: prof [radius, x], smooth unless a point repeats */
export function lathe(prof, seg) {
  const m = new Mesh(), w = prof.length
  for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    prof.forEach(([r, x], i) => { let A = prof[Math.max(0, i - 1)], B = prof[Math.min(w - 1, i + 1)]; if (i && A[0] === r && A[1] === x) A = prof[i]; if (i < w - 1 && B[0] === r && B[1] === x) B = prof[i]
      const dr = B[0] - A[0], dx = B[1] - A[1], l = Math.hypot(dr, dx) || 1, nr = dx / l, nx = -dr / l; m.v([x, r * c, r * s], [-nx, -nr * c, -nr * s].map(q => q)) }) }
  for (let j = 0; j < seg; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + w; tri(m, a, a + 1, b + 1); tri(m, a, b + 1, b) }
  return m
}
/** box with soft edges; size, middle, k = how round (0..1), taper narrows the top */
export function lump(sx, sy, sz, x, y, z, { r = .25, seg = 2, top = 1, lean = 0 } = {}) {
  const g = new THREE.BoxGeometry(2, 2, 2, seg + 1, seg + 1, seg + 1), a = g.attributes.position, m = new Mesh(), P = (X, Y, Z) => { const l = Math.max(Math.abs(X), Math.abs(Y), Math.abs(Z)), e = Math.hypot(X, Y, Z) || 1, q = l / e, k = mix(1, q * 1.18, r); const t = mix(1, top, (Y + 1) / 2); return [X * k * sx / 2 * t, Y * k * sy / 2, Z * k * sz / 2 * t + Y * lean] }
  for (let i = 0; i < a.count; i++) { const X = a.getX(i), Y = a.getY(i), Z = a.getZ(i), p = P(X, Y, Z), q = [Math.abs(X) > .99 ? X : X * r, Math.abs(Y) > .99 ? Y : Y * r, Math.abs(Z) > .99 ? Z : Z * r]; m.v([p[0] + x, p[1] + y, p[2] + z], seg === 0 && r < .2 ? ['X', 'Y', 'Z'].map(c => g.attributes.normal['get' + c](i)) : norm([q[0] / sx, q[1] / sy, q[2] / sz].map((c, i) => c * [sx, sy, sz][i]))) }
  const I = g.index.array; for (let i = 0; i < I.length; i += 3) tri(m, I[i], I[i + 1], I[i + 2]); return m
}
/** flat sheet from corner points (4), facing n */
export function sheet(pts, n) { const m = new Mesh(); for (const p of pts) m.v(p, norm(n)); tri(m, 0, 1, 2); tri(m, 0, 2, 3); return m }

/** Atlas: side views left and right, front, rear, top. Colour picture and mask picture (R paint, G shine, B metal), plus a glow picture for lamps */
export class Atlas {
  constructor(size, L, Wd, Hg) {
    this.N = size; const k = size / 2048; this.k = k; const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c.getContext('2d') }
    this.c = mk(); this.m = mk(); this.g = mk(); this.g.fillStyle = '#000'; this.g.fillRect(0, 0, size, size); const sc = 2030 * k / L, H = 600 * k, up = Math.min(430, 660 / Hg) * k; this.H = H
    // x0, y0: pixel of the view's origin; sx, sy: pixels per metre with sign
    this.V = {
      R: { o: [2039 * k, H - 8 * k], s: [-sc, -sc * Math.min(1, 584 * k / (Hg * sc))], r: [0, 0, size, H] }, L: { o: [9 * k, 2 * H - 8 * k], s: [sc, -sc * Math.min(1, 584 * k / (Hg * sc))], r: [0, H, size, H] },
      F: { o: [400 * k, 2 * H + 640 * k], s: [-780 * k / Wd, -up], r: [0, 2 * H, 800 * k, 660 * k] }, B: { o: [1200 * k, 2 * H + 640 * k], s: [780 * k / Wd, -up], r: [800 * k, 2 * H, 800 * k, 660 * k] },
      T: { o: [1824 * k, 2 * H + 8 * k], s: [436 * k / Wd, 830 * k / L], r: [1600 * k, 2 * H, 448 * k, 848 * k] }, X: { o: [16 * k, 2 * H + 680 * k], s: [1600 * k, 1600 * k], r: [0, 2 * H + 664 * k, 1600 * k, 184 * k] }
    }
  }
  uv(view, p) { const V = this.V[view], a = view === 'R' || view === 'L' ? p[2] : p[0], b = view === 'T' ? p[2] : p[1]; return [(V.o[0] + a * V.s[0]) / this.N, 1 - (V.o[1] + b * V.s[1]) / this.N] }
  /** draw in one view, in metres. what: paint, shiny, dull, glow */
  on(view, fn) { const V = this.V[view]; for (const g of [this.c, this.m, this.g]) { g.save(); g.beginPath(); g.rect(...V.r); g.clip(); g.translate(...V.o); g.scale(...V.s) } fn(this); this.c.restore(); this.m.restore(); this.g.restore() }
  path(g, p) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)) }
  mask(what) { return { paint: '#ff8000', shiny: '#00ff00', dull: '#002000', satin: '#007000', chrome: '#00f0ff', steel: '#0090b0' }[what] ?? what }
  fill(p, colour, what = 'shiny', glow) { if (glow) { this.path(this.g, p); this.g.closePath(); this.g.fillStyle = glow; this.g.fill() } this.path(this.c, p); this.c.closePath(); this.c.fillStyle = colour; this.c.fill(); if (what) { this.path(this.m, p); this.m.closePath(); this.m.fillStyle = this.mask(what); this.m.fill() } }
  /** soft round shading inside an outline; colour picture only */
  shade(p, x, y, r, stops) { const g = this.c, G = g.createRadialGradient(x, y, 0, x, y, r); for (const [t, c] of stops) G.addColorStop(t, c); this.path(g, p); g.closePath(); g.fillStyle = G; g.fill() }
  box(x, y, w, h, colour, what, glow) { this.fill([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], colour, what, glow) }
  line(p, w, colour, what = 'dull') { for (const [g, c] of [[this.c, colour], [this.m, what && this.mask(what)]]) if (c) { this.path(g, p); g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.stroke() } }
  /** h: letter height in metres */
  text(t, x, y, h, colour, { font = '700', family = '"Helvetica Neue", "Hiragino Sans", sans-serif', what = 'shiny', wide = 1, align = 'center' } = {}) {
    for (const [g, c] of [[this.c, colour], [this.m, what && this.mask(what)]]) if (c) { g.save(); g.translate(x, y); const T = g.getTransform(); g.scale(h / 100 * wide * Math.sign(T.a), h / 100 * Math.sign(T.d)); g.font = `${font} 138px ${family}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, 0, 6); g.restore() }
  }
}
/** pick the view a triangle is drawn from, by where it faces */
export function facing(n, tail) { const [x, y, z] = n.map(Math.abs); if (y > x * 1.0 && y > z * 1.0) return 'T'; return x > z * .75 ? (n[0] > 0 ? 'R' : 'L') : n[2] > 0 ? 'B' : 'F' }
export function geometry(m, atlas, view) {
  const g = new THREE.BufferGeometry(), P = [], N = [], U = [], U2 = [], I = [], map = new Map()
  for (let t = 0; t < m.i.length; t += 3) {
    const k = [m.i[t], m.i[t + 1], m.i[t + 2]]; let w = view
    if (!w || typeof w === 'function') { const n = [0, 1, 2].map(j => m.n[k[0]][j] + m.n[k[1]][j] + m.n[k[2]][j]); w = (view && view(k.map(i => m.p[i]), n)) || facing(n) }
    for (const i of k) { const q = i + w; if (!map.has(q)) { map.set(q, P.length / 3); P.push(...m.p[i]); N.push(...m.n[i]); U.push(...(Array.isArray(w) ? w : atlas.uv(w, m.p[i]))); U2.push(...atlas.second(w, m.p[i])) } I.push(map.get(q)) }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(U2, 2)); g.setAttribute('variant', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3).fill(-1), 1)); g.setIndex(I); return g
}
export const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))

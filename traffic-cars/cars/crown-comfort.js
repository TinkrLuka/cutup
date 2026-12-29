// Toyota Crown Comfort (TSS10, 2008 on). Numbers from cars/crown-comfort.solved.json unless marked guess.
import { line, smooth, mix, clamp } from '../src/kit.js'
const edge = line([[0, .776], [.13, .786], [.5, .838], [.9, .878], [1.2, .900], [1.41, .917], [2.4, .943], [3.45, .967], [3.85, .995], [4.2, 1.0], [4.55, .985], [4.7, .965]])
const crown = line([[0, .03], [.13, .035], [.6, .06], [1.2, .075], [1.6, .075], [3.5, .05], [3.9, .055], [4.7, .035]])
const roofC = line([[1.75, 1.462], [1.82, 1.474], [2.1, 1.501], [2.6, 1.519], [3.1, 1.513], [3.45, 1.490], [3.68, 1.458]]), roofE = line([[1.75, 1.385], [2.0, 1.4], [2.5, 1.415], [3.1, 1.41], [3.5, 1.4], [3.7, 1.385]])
const U = [0, .10, .20, .24, .28, .5, .72, .80, .84, .90, 1], K = a => line(U.map((u, i) => [u, a[i]]))
const DOORWIN = { front: [[1.475, .945, .02], [2.045, 1.392, .06], [2.475, 1.4, .02], [2.395, .962, .02]], rear: [[2.51, .965, .02], [2.585, 1.4, .02], [3.21, 1.388, .10], [3.42, .985, .03]] }
// window with a gently curved bottom and top: half widths and heights at corner and middle
const glass = (w0, y0, m0, w1, y1, m1) => { const X = [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1], low = x => m0 + (y0 - m0) * (x / w0) ** 2, up = X.map(t => [-t * w1, m1 + (y1 - m1) * t * t, Math.abs(t) === 1 ? .05 : 0]); return { low, hull: [[-w0, y0, 0], [w0, y0, 0], ...up], ring: [...X.map(t => [t * w0, low(t * w0), Math.abs(t) === 1 ? .04 : 0]), ...up] } }
const G1 = glass(.70, .955, .985, .555, 1.395, 1.446), G2 = glass(.675, 1.045, 1.072, .55, 1.385, 1.424), SCREEN = G1.ring, BACK = G2.ring
export default {
  name: 'crown-comfort', title: 'Toyota Crown Comfort', long: 4.695, wide: 1.695, high: 1.525, wheelbase: 2785, axles: [.79, 3.575],
  plan: [[0, .075], [.2, .079], [.4, .092], [.6, .118], [.69, .145], [.745, .19], [.778, .26], [.80, .35], [.825, .55], [.838, .85], [.8455, 1.4], [.8475, 2.3], [.8465, 3.2], [.841, 3.9], [.828, 4.35], [.812, 4.53], [.785, 4.60], [.72, 4.638], [.6, 4.658], [.3, 4.672], [0, 4.676]],
  bottom: z => mix(mix(.50, .20 + .14 * smooth(3.9, 4.45, z), smooth(.62, .7, z)), .50, smooth(4.49, 4.56, z)), deck: (x, z) => edge(z) + crown(z) * (1 - (x / .77) ** 2),
  edgeFront: { in: .026, h: .018 }, edgeRear: { in: .03, h: .04 }, shoulder: { in: .074, h: .15, p: 2.0 }, lean: { front: .17, rear: .09, y0: .57, y1: .64 }, tuck: .035, press: 0, pressY: .545,
  roof: (x, z) => { const c = roofC(z); return c - (c - roofE(z)) * Math.abs(x / .63) ** 2.5 },
  cabin: {
    low: [K([0, .35, .66, .735, .765, .771, .765, .746, .695, .49, 0]), K([.965, .950, .922, .912, .913, .938, .960, .965, .985, 1.02, 1.04]), K([1.22, 1.255, 1.37, 1.43, 1.52, 2.45, 3.45, 3.77, 3.895, 3.98, 4.01])],
    high: [K([0, .3, .53, .58, .610, .637, .625, .598, .548, .39, 0]), K([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), K([1.80, 1.815, 1.875, 1.925, 2.02, 2.52, 3.2, 3.475, 3.58, 3.648, 3.668])], bulge: line([[0, .03], [.2, .012], [.3, .016], [.7, .016], [.8, .012], [1, .03]]), round: .13, mid: 2.73, roll: line([[0, 1.456], [.12, 1.442], [.24, 1.408], [.5, 1.411], [.72, 1.406], [.8, 1.398], [.84, 1.398], [.92, 1.42], [1, 1.436]]), hood: 1.5, boot: 3.75
  },
  windows: [{ pts: DOORWIN.front, view: 'side', only: p => .5 - p[0] }, { pts: DOORWIN.rear, view: 'side', only: p => .5 - p[0] }, { pts: G1.hull, low: G1.low, rim: glass(.723, .942, .971, .582, 1.415, 1.464).hull, draw: 'F', view: 'front', only: p => p[2] - 2.02 }, { pts: G2.hull, low: G2.low, rim: glass(.703, 1.015, 1.042, .573, 1.405, 1.443).hull, draw: 'B', view: 'front', only: p => 3.45 - p[2] }],
  arch: { a: .36, b: .385 }, floor: .19,
  wheel: { r: .317, rim: .198, wide: .195, x: .725, face: [[.198, .084], [.190, .088], [.183, .078], [.178, .05], [.165, .03], [.13, .038], [.105, .058], [.085, .062], [.066, .045], [.056, .045], [.056, .045], [.05, .072], [.03, .078], [0, .078]] },
  bumpers: {
    front: { plan: [[0, .012], [.25, .014], [.5, .035], [.65, .075], [.745, .15], [.795, .26], [.822, .38], [.832, .5], [.836, .56]], far: [0, 2, 7, 9], prof: [[.586, -.06], [.583, -.014], [.571, 0], [.478, .004], [.470, -.008], [.458, -.008], [.445, -.001], [.32, -.012], [.262, -.032], [.235, -.07]] },
    rear: { plan: [[.838, 4.442], [.83, 4.52], [.79, 4.61], [.70, 4.665], [.5, 4.688], [0, 4.691]], far: [0, 2, 7, 9], prof: [[.618, -.06], [.615, -.014], [.602, 0], [.482, .003], [.474, -.008], [.462, -.008], [.45, -.001], [.36, -.014], [.31, -.04], [.295, -.08]] }
  },
  extras: k => {
    const o = {}, { lump, bar, sheet, Mesh, far } = k, both = m => m.both()
    const T = a => { const m = new Mesh(); a.forEach(q => m.add(q)); return m }
    // grille: stands a little proud of the front
    const GR = k.rounded([[-.352, .572, .02], [.352, .572, .02], [.392, .80, .03], [-.392, .80, .03]], .02, 3), pt = (x, y) => { const q = k.onFront(Math.abs(x), Math.min(y, .775)); return { p: [x, y, q.p[2] - .012], n: [0, .17, -1] } }
    const G = new Mesh(); GR.forEach(([x, y]) => { const q = pt(x, y); G.v(q.p, q.n) }); { const q = pt(0, .69); G.v(q.p, q.n); const c = GR.length; for (let i = 0; i < c; i++) G.i.push(c, i, (i + 1) % c) } if (G.n.length) fix(G); o.grille = G
    if (!far) { o.chrome = bar(GR.map(([x, y]) => pt(x, y)), .02, .012, true, .03); o.chrome.add(bar([-.385, -.25, 0, .25, .385].map(x => pt(x, .792)), .034, .02, false, .03)) }
    // fender mirrors
    const mir = lump(.17, .115, .08, .825, .995, .655, { r: .6, seg: far ? 0 : 3 }); if (!far) mir.add(bar([[.742, .85, .775], [.752, .885, .74], [.785, .945, .675]].map(p => ({ p, n: [.6, .3, -.7] })), .044, .022, false, .014)); o.black = both(mir); if (!far) o.mirrorGlass = both(sheet([[.764, .956, .704], [.886, .956, .704], [.886, 1.034, .704], [.764, 1.034, .704]], [0, 0, 1]))
    if (!far) {
      const cab = (x, y) => { const q = k.onCab(Math.abs(x), y), s = Math.sign(x) || 1; return { p: [q.p[0] * s, q.p[1], q.p[2]], n: [q.n[0] * s, q.n[1], q.n[2]] } }
      for (const w of [[[.60, .985], [.45, 1.0], [.25, 1.012], [.04, 1.02]], [[-.10, 1.0], [-.25, 1.005], [-.45, 1.0], [-.62, .985]]]) o.black.add(bar(w.map(q => cab(...q)), .014, .018))
      o.exhaust = k.lathe([[.018, 0], [.026, 0], [.026, -.16]], 10); o.exhaust.p = o.exhaust.p.map(p => [p[2] - .47, p[1] + .25, p[0] + 4.60]); o.exhaust.n = o.exhaust.n.map(p => [p[2], p[1], p[0]]); o.exhaust.flip(); o.exhaust.n = o.exhaust.n.map(n => n.map(c => -c))
    }
    // taxi things
    o.amber = both(lump(.085, .09, .15, .53, 1.482, 2.50, { r: .6, seg: far ? 0 : 1, top: .75 }))
o.signs = [
      { part: lump(.32, .125, .115, 0, 1.592, 2.40, { r: .06, seg: 0, top: .82 }), cell: 'sign', w: .35, y: [1.53, 1.655] }, { part: lump(.21, .21, .21, 0, 1.64, 2.40, { r: 1, seg: far ? 0 : 3 }), cell: 'ball', w: .20, y: [1.54, 1.74] }, { part: lump(.72, .11, .15, 0, 1.585, 2.40, { r: .1, seg: 0, top: .9 }), cell: 'sign', w: .30, y: [1.53, 1.64] }]; o.signBase = lump(.36, .03, .16, 0, 1.522, 2.40, { r: .1, seg: 0 })
    if (!far) {
      const seat = (x, z, w) => T([lump(w, .16, .5, x, .56, z, { seg: 1, r: .2 }), lump(w, .56, .14, x, .80, z + .29, { seg: 1, r: .2, lean: .06, top: .92 })])
      o.seats = T([seat(.36, 1.98, .5), seat(-.36, 1.98, .5), seat(0, 2.95, 1.3)]); o.covers = T([lump(.26, .16, .09, .36, 1.17, 2.36, { seg: 1, r: .3 }), lump(.26, .16, .09, -.36, 1.17, 2.36, { seg: 1, r: .3 }), lump(.50, .24, .155, .36, .98, 2.29, { seg: 1, r: .2, lean: .03 }), lump(.50, .24, .155, -.36, .98, 2.29, { seg: 1, r: .2, lean: .03 }), lump(1.28, .26, .16, 0, .97, 3.27, { seg: 1, r: .2, lean: .03 })])
      o.cabin = T([lump(1.28, .2, .42, 0, .88, 1.66, { seg: 1, r: .15 }), sheet([[-.74, .5, 1.4], [.74, .5, 1.4], [.74, .5, 3.5], [-.74, .5, 3.5]], [0, 1, 0]), sheet([[-.7, .985, 3.4], [.7, .985, 3.4], [.7, 1.0, 4.0], [-.7, 1.0, 4.0]], [0, 1, 0])]); for (const s of [-1, 1]) o.cabin.add(sheet([[s * .755, .4, 1.58], [s * .750, .92, 1.58], [s * .745, .955, 3.6], [s * .755, .4, 3.6]], [-s, 0, 0]))
      const ring = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; ring.push({ p: [.36 + Math.cos(a) * .185, 1.0 + Math.sin(a) * .165, 1.83 + Math.sin(a) * -.08], n: [0, .4, .9] }) } o.cabin.add(bar(ring, .03, .02, true, .01))
    }
    // badges: own part, can be left off
    if (!far) { const q = pt(0, .70); o.badges = T([sheet([[-.032, .655, q.p[2] - .012], [.032, .655, q.p[2] - .012], [.032, .737, q.p[2] - .004], [-.032, .737, q.p[2] - .004]], [0, .1, -1])]) 
      const tail = (x, y) => { const q = k.onFront(Math.abs(x), y, true), s = x < 0 ? -1 : 1; return { p: [q.p[0] * s, q.p[1], q.p[2] + .003], n: [q.n[0] * s, q.n[1], q.n[2]] } }
      o.badgeOval = T([[.05, .033, 0], [.015, .031, 0], [.032, .012, .017]].map(([rx, ry, dy]) => bar(k.steps(0, 1, 11).slice(0, 11).map(t => tail(Math.cos(t * 6.2832) * rx, .952 + dy + Math.sin(t * 6.2832) * ry)), .008, .003, true, .003)))
      const t = new Mesh(); for (const y of [.905, .94]) for (const x of [.31, .455, .60]) { const q = tail(x, y); t.v(q.p, q.n) } t.i.push(0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4); o.badgeText = t }
    return o
    function fix(m) { for (let i = 0; i < m.i.length; i += 3) { const [a, b, c] = [0, 1, 2].map(j => m.p[m.i[i + j]]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [m.i[i + 1], m.i[i + 2]] = [m.i[i + 2], m.i[i + 1]] } }
  },
  /* where water collects: window corners, handles, side lamp, fuel flap */ drips: [[1.50, .925], [2.43, .945], [3.40, .965], [2.24, .797], [3.38, .797], [1.17, .782], [3.80, .80]], lampEdge: [.272, 4.535], plates: { front: [.311, -.012, .004], rear: [.71, 4.681, -.010] }, badge: { oval: [.915, .985], text: [.905, .94] }, DOORWIN, SCREEN, BACK
}

// Honda N-Box, plain version, front drive (DBA-JF3, 2017 to 2020). Numbers from cars/n-box.solved.json and tools/ray.py unless marked guess.
import { line, smooth, mix } from '../src/kit.js'
const AXLES = [.42, 2.94], roofC = line([[.78, 1.672], [.95, 1.712], [1.2, 1.748], [1.6, 1.778], [2.0, 1.789], [2.5, 1.784], [2.9, 1.765], [3.1, 1.742], [3.25, 1.715]])
const top = line([[0, 1.0], [.12, 1.012], [.3, 1.045], [.5, 1.072], [.7, 1.088], [.857, 1.096], [1.806, 1.129], [2.677, 1.158], [3.0, 1.156], [3.25, 1.136], [3.395, 1.130]])
const nose = line([[.15, .075], [.19, .04], [.23, .014], [.30, .002], [.36, 0], [.5, 0], [.585, .005], [.66, .015], [.74, .029], [.85, .044], [.93, .055], [1.02, .07]])
const step = line([[.2, .035], [.262, .014], [.30, .003], [.33, 0], [.385, .002], [.404, .010], [.412, .036], [.43, .042], [.6, .042], [.74, .046], [.9, .052], [1.0, .057], [1.03, .058], [1.045, .064], [1.14, .071]]), corner = line([[.2, .035], [.262, .014], [.30, .003], [.33, 0], [.5, .005], [.60, .014], [.68, .030], [.76, .041], [.9, .048], [1.0, .055], [1.14, .068]])
const flank = line([[.17, .060], [.20, .040], [.235, .034], [.255, .030], [.35, .020], [.48, .013], [.60, .012], [.72, .017], [.85, .022], [.95, .025], [1.15, .032]])
// the bumper corners stay full and square low down, where the outline seen from above is already turning in
const full = (y, a, b) => smooth(.12, .21, y) * (1 - smooth(a, b, y)), square = (y, z) => .040 * full(y, .50, .74) * smooth(.60, .25, z) * smooth(-.05, .10, z) + .034 * full(y, .46, .76) * smooth(2.95, 3.18, z)
const edgeX = line([[.125, .692], [.195, .713], [.30, .726], [.45, .734], [.8, .7375], [2.6, .7375], [2.95, .735], [3.12, .728], [3.235, .712], [3.312, .682]])
/** windows in side view: z, y, corner radius */
const WIN = {
  quarter: [[.758, 1.122, .02], [.880, 1.130, .06], [1.045, 1.566, .03], [.880, 1.566, .02]], front: [[1.141, 1.132, .02], [1.183, 1.500, .05], [1.235, 1.562, .07], [1.722, 1.562, .02], [1.690, 1.140, .02]],
  rear: [[1.936, 1.148, .02], [1.945, 1.562, .02], [2.512, 1.562, .02], [2.496, 1.163, .02]], back: [[2.655, 1.166, .012], [2.660, 1.630, .012], [2.829, 1.618, .05], [3.004, 1.545, .05], [3.010, 1.166, .13]]
}
const SCREEN = [[-.638, 1.128, .03], [-.572, 1.598, .03], [-.30, 1.612], [0, 1.616], [.30, 1.612], [.572, 1.598, .03], [.638, 1.128, .03]], BACK = [[-.592, 1.142, .015], [-.562, 1.632, .02], [0, 1.640], [.562, 1.632, .02], [.592, 1.142, .015]]
const inSide = p => .45 - p[0]
const S_ROOF = (x, z) => roofC(z) - (.030 + .025 * smooth(1.6, .9, z)) * Math.abs(x / .6) ** 2.6
export default {
  name: 'n-box', title: 'Honda N-Box', shape: 'tall', plateKind: 'kei', long: 3.395, wide: 1.475, high: 1.79, tall: 1.86, mid: .87, wheelbase: 2520, axles: AXLES, doors: [.868, 1.80],
  plan: [[0, 0], [.2, .002], [.4, .009], [.52, .021], [.6, .042], [.655, .074], [.692, .125], [.713, .195], [.726, .30], [.734, .45], [.7375, .8], [.7375, 1.7], [.7375, 2.6], [.735, 2.95], [.728, 3.12], [.712, 3.235], [.682, 3.312], [.63, 3.356], [.55, 3.376], [.4, 3.388], [.2, 3.394], [0, 3.395]],
  top, edge: z => ({ in: mix(.062, .016, smooth(.42, .70, z)) * (1 - smooth(2.9, 3.05, z)), h: mix(.075, .022, smooth(.42, .70, z)) }), nose: (y, x) => nose(y) - .040 * full(y, .50, .74) * smooth(.52, .68, x), tail: (y, x) => mix(step(y), corner(y), smooth(.50, .60, x)) - .034 * full(y, .46, .76) * smooth(.50, .69, x),
  flank: (y, z) => Math.max(edgeX(z) - .7370, flank(y) - AXLES.reduce((s, a) => s + .013 * Math.exp(-(((z - a) / .42) ** 4)), 0) * (1 - smooth(.60, .76, y)) * smooth(.16, .3, y) - square(y, z)),
  bottom: line([[0, .19], [.15, .19], [.6, .182], [2.7, .182], [3.0, .22], [3.2, .262], [3.395, .266]]),
  deck: (x, z) => line([[0, 1.0], [.12, 1.022], [.25, 1.055], [.4, 1.082], [.5, 1.095], [.8, 1.105]])(z) - .010 * (x / .7) ** 2,
  roof: S_ROOF,
  cabin: {
    postBase: .75, postU: .425, foot: .50, footY: 1.098, footN: 2.2, head: .795, headN: 2.2, spread: 2.2, round: .10, roundF: .10, roundR: .06, half: .6, mid: 1.9,
    outline: [[.602, .99], [.609, 1.3], [.611, 1.9], [.608, 2.6], [.602, 2.90], [.588, 3.06], [.555, 3.150], [.48, 3.192], [.35, 3.208], [.18, 3.215], [0, 3.217]],
    roll: (u, z) => u < .5 ? 1.642 + .02 * smooth(.3, .5, u) : mix(1.662, 1.668, smooth(3.0, 3.15, z)), bulge: (u, k) => u < .5 ? .012 : mix(.016, .010, k), farRows: [0, .84, .93, 1]
  },
  lines: { levels: [.18, .205, .25, .30, .37, .404, .412, .43, .50, .58, .65, .70, .78, .88], up: [.45, .72, .87, .95, 1], columns: [1.05, 1.4, 1.8, 2.2, 2.7, 2.95, 3.06, 3.14, 3.2, 3.24], farLevels: [.18, .30, .55], farUp: [.62, .86, 1], farColumns: [1.4, 2.0, 3.1, 3.2] },
  windows: [{ pts: SCREEN, far: SCREEN.map(p => p.slice(0, 2)), on: 'F', only: p => p[2] - 1.4 }, ...Object.values(WIN).map(pts => ({ pts, far: false, on: 'S', only: inSide })), { pts: BACK, on: 'B', only: p => 3 - p[2] }],
  arch: { a: .325, b: .338 }, floor: .19,
  wheel: { r: .279, rim: .194, wide: .155, x: .652, farTyre: [[.194, .070], [.279, .068], [.279, -.062], [.08, -.062]], face: [[.194, .070], [.187, .076], [.178, .074], [.160, .062], [.128, .064], [.085, .073], [.040, .079], [0, .080]] },
  /* which picture each panel is drawn from */
  views: ({ parts, atlas, geometry }) => { const sides = p => p[0][0] + p[1][0] + p[2][0] > 0 ? 'R' : 'L', on = (k, v) => geometry(parts[k], atlas, v); return [on('nose', () => 'F'), on('side', sides), on('tail', () => 'B'), /* narrow strip beside the pillar foot goes with the side */ on('hood', p => p.every(q => Math.abs(q[0]) > .664 && q[2] > .64) ? sides(p) : 'T'), on('cabF', () => 'F'), on('cabS', sides), on('cabB', () => 'B'), on('roof', () => 'T')] },
  extras: k => {
    const o = {}, { lump, bar, sheet, lathe, Mesh, far, steps } = k, all = a => { const m = new Mesh(); a.forEach(q => m.add(q)); return m }, pair = m => m.both(), turn = (m, f) => { m.p = m.p.map(f); return m }
    // door mirrors: body colour shell, black foot and glass
    const sweep = m => turn(m, ([x, y, z]) => [x, y, z + (x - .80) * .30]); o.mirrors = pair(sweep(lump(.186, .150, .085, .800, 1.202, 1.055, { r: .60, seg: far ? 0 : 3, top: .93, lean: .010 }))); o.black = pair(all([lump(.15, .040, .10, .715, 1.106, 1.02, { r: .3, seg: far ? 0 : 1 }), ...(far ? [] : [sweep(lump(.168, .050, .080, .800, 1.132, 1.062, { r: .45, seg: 1 })), sweep(lump(.166, .132, .026, .800, 1.196, 1.099, { r: .4, seg: 1 }))])]))
    if (!far) {
      o.mirrorGlass = pair(sheet([[.730, 1.142, 1.094], [.868, 1.142, 1.136], [.864, 1.248, 1.136], [.734, 1.248, 1.096]], [0, 0, 1]))
      const nose = (x, y) => k.onNose(x, y), tail = (x, y) => k.onTail(x, y), row = (f, pts) => pts.map(p => f(...p))
      // bright frame round the grille and the bright bar over the plate
      const U = [[-.448, .735], [-.395, .665], [-.352, .605], [-.325, .590], [-.17, .586], [0, .585], [.17, .586], [.325, .590], [.352, .605], [.395, .665], [.448, .735]]
      o.chrome = all([bar(row(nose, U), .032, .010, false, .003), bar(row(nose, [-.45, -.3, -.15, 0, .15, .3, .45].map(x => [x, .905 + .010 * (1 - (x / .45) ** 2)])), .040, .012, false, .003), bar(row(tail, [-.41, -.375, -.25, 0, .25, .375, .41].map(x => [x, .992])).map((q, i) => i % 6 ? q : { p: q.p.map((c, j) => c - q.n[j] * .030), n: q.n }), .060, .030, false, .004)])
      // door handles
      const H = z => { const y = z < 1.75 ? .987 : 1.0; return lump(.026, .036, .180, k.onSide(z, y).p[0] + .014, y, z, { r: .3, seg: 1 }) }; o.shell2 = pair(all([H(1.588), H(1.950)]))
      // wipers
      const scr = (x, y, rear) => k.onCab(x, y, rear); for (const w of [[[.56, 1.118], [.35, 1.136], [.10, 1.140]], [[-.02, 1.118], [-.22, 1.136], [-.46, 1.138]]]) o.black.add(bar(w.map(q => scr(...q)), .016, .016)); o.black.add(bar([[.03, 1.150], [-.02, 1.182], [-.2, 1.180], [-.435, 1.174]].map(q => scr(...q, true)), .018, .022))
      // seats, dashboard, steering wheel on the right
      const seat = (x, z, w, b) => all([lump(w, .16, .48, x, .62, z, { seg: 1, r: .2 }), lump(w, .56, .13, x, .90, z + .28, { seg: 1, r: .2, lean: .05, top: .9 }), lump(.25, .15, .09, x, 1.27, z + .33, { seg: 1, r: .3 })]); o.seats = all([seat(.33, 1.42, .50), seat(-.33, 1.42, .50), seat(.32, 2.30, .55), seat(-.32, 2.30, .55)])
      o.cabin = all([lump(1.24, .16, .40, 0, 1.015, .88, { seg: 1, r: .15 }), sheet([[-.62, .45, .8], [.62, .45, .8], [.62, .45, 3.1], [-.62, .45, 3.1]], [0, 1, 0])]); for (const s of [-1, 1]) o.cabin.add(sheet([[s * .655, .45, .85], [s * .655, 1.10, .85], [s * .655, 1.14, 3.1], [s * .655, .45, 3.1]], [-s, 0, 0])); o.cabin.add(sheet([[-.62, .45, 3.24], [.62, .45, 3.24], [.58, 1.12, 3.2], [-.58, 1.12, 3.2]], [0, 0, -1]))
      const ring = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; ring.push({ p: [.33 + Math.cos(a) * .17, 1.06 + Math.sin(a) * .15, 1.11 - Math.sin(a) * .07], n: [0, .4, .9] }) } o.cabin.add(bar(ring, .028, .018, true, .01))
      // badges: H front, H and N BOX rear
      const patch = (f, x0, x1, y0, y1, d, nx = 3) => { const m = new Mesh(); for (const y of [y0, y1]) for (let i = 0; i <= nx; i++) { const q = f(mix(x0, x1, i / nx), y); m.v(q.p.map((c, j) => c + q.n[j] * d), q.n) } for (let i = 0; i < nx; i++) k.quad(m, i, i + 1, i + nx + 2, i + nx + 1); return m }
      o.emblems = [{ part: patch(nose, -.061, .061, .745, .850, .020), cell: 'hfront', x: [.061, -.061], y: [.745, .850] }, { part: patch(tail, -.043, .043, 1.046, 1.114, .006), cell: 'hrear', x: [-.043, .043], y: [1.046, 1.114] }, { part: patch(tail, -.562, -.488, .820, .918, .004), cell: 'nbox', x: [-.562, -.488], y: [.820, .918] }]
    }
    // roof extras part: the short aerial at the back of the roof, right side
    { const y = S_ROOF(.36, 3.06) - .004, rod = lathe([[.0045, 0], [.0035, .19]], far ? 4 : 6), base = lump(.034, .030, .075, 0, y + .012, 3.06, { r: .4, seg: far ? 0 : 1, top: .55 }); rod.p = rod.p.map(([a, b, c]) => [b, y + .02 + a * .86, 3.065 + c + a * .5]); rod.n = rod.n.map(([a, b, c]) => [b, a, c]); rod.flip(); rod.n = rod.n.map(n => n.map(c => -c)); o.roofBits = all([base, rod]); o.roofBits.move(.36, 0, 0) }
    return o
  },
  /* where water collects: mirror foot, handles, side windows, rail, lamp */ drips: [[.96, 1.09], [1.70, .97], [1.86, .985], [2.72, 1.15], [2.95, 1.15], [2.80, .69], [3.17, .80]],
  /* where to stand for the close-up pictures: camera, target */
  close: { frontL: [[-2.0, 1.25, -1.7], [-.62, .75, .2]], frontR: [[1.9, .9, -1.7], [.62, .55, .2]], rearL: [[-2.0, 1.35, 5.0], [-.68, .95, 3.2]], rearR: [[2.0, 1.0, 5.0], [.68, .55, 3.2]], glassF: [[-2.3, 1.9, -1.0], [-.62, 1.35, .9]], glassR: [[2.3, 1.9, 4.7], [.62, 1.4, 2.9]], top: [[-.8, 3.0, -1.6], [0, 1.1, .7]], door: [[-3.0, 1.2, 1.9], [-.7, .95, 1.9]], archF: [[-2.3, .7, .1], [-.7, .42, .45]], archR: [[2.3, .7, 3.3], [.7, .42, 2.94]], mirror: [[2.0, 1.5, -.2], [.75, 1.2, 1.05]], back: [[.5, 1.3, 6.0], [0, .95, 3.35]] },
  lampEdge: [.15, 3.27], plates: { front: [.285, -.006, .002, .185], rear: [.775, 3.358, -.006] }, glowAt: { head: [.545, .845, 0], tail: [.66, .95, 3.40] }, WIN, SCREEN, BACK
}

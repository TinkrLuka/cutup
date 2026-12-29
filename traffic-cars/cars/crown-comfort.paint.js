// Everything drawn on the car: lamps, grille bars, seams, plates, taxi colours. Letters and stripes are drawn here, no photos used.
import { rounded } from '../src/kit.js'
import * as THREE from 'three'
import S from './crown-comfort.js'
const curve = p => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q, 0)), false, 'centripetal').getSpacedPoints(40).map(q => [q.x, q.y])
const SEAM = '#15161a'
const screen = (a, p) => { const r = rounded(p, .02, 8); a.line([...r, r[0], r[1]], .030, '#0f1012', 'satin') }
export function draw(a) {
  a.c.fillStyle = '#fff'; a.c.fillRect(0, 0, a.N, a.N); a.m.fillStyle = a.mask('paint'); a.m.fillRect(0, 0, a.N, a.N)
  const W = S.DOORWIN, seam = p => { a.line(p, .012, 'rgba(0,0,0,.25)', null); a.line(p, .006, SEAM, 'dull') }
  for (const v of ['R', 'L']) a.on(v, () => {
    // black round the glass, bright strip round both windows and along the sill
    const ring = rounded([[1.462, .936, .02], [2.03, 1.411, .09], [2.5, 1.420, .3], [3.24, 1.406, .13], [3.468, .979, .03]], .02, 6); a.line([...ring, ring[0], ring[1]], .015, '#c9ccce', 'chrome')
    for (const w of [W.front, W.rear]) { const r = rounded(w, .02, 6); a.line([...r, r[0], r[1]], .017, '#101113', 'satin') }
    a.line([[3.185, .97], [3.13, 1.4]], .02, '#0c0d0f', 'satin')
    seam([[1.418, .918], [1.408, .75], [1.403, .29]]); seam([[2.452, .955], [2.44, .75], [2.436, .29]]); seam([[1.403, .285], [2.436, .285], [3.13, .285]]); seam([[2.452, .955], [2.53, 1.41]])
    seam(curve([[3.462, .962], [3.505, .90], [3.522, .83], [3.50, .765], [3.42, .70], [3.33, .635], [3.25, .54], [3.19, .43], [3.155, .34], [3.13, .285]]))
    a.line([[.45, .545], [.55, .545]], .005, 'rgba(0,0,0,.25)', null); a.line([[3.99, .545], [4.44, .545]], .006, 'rgba(0,0,0,.22)', null); a.line([[1.16, .545], [3.2, .545]], .006, 'rgba(0,0,0,.28)', null); a.line([[1.16, .552], [3.2, .552]], .005, 'rgba(255,255,255,.35)', null)
    a.box(.2, .18, 4.3, .03, '#1a1b1d', 'dull')
    for (const z of [2.29, 3.345]) { a.fill(rounded([[z - .08, .797], [z + .08, .797], [z + .08, .855], [z - .08, .855]], .012), '#0b0c0d', 'satin'); a.fill(rounded([[z - .06, .81], [z + .066, .81], [z + .066, .838], [z - .06, .838]], .008), '#2a2c2f', 'satin') }
    a.fill(rounded([[1.135, .782], [1.2, .782], [1.2, .812], [1.135, .812]], .008), '#e7dcc0', 'shiny'); if (v === 'L') seam(rounded([[3.69, .80], [3.86, .80], [3.86, .965], [3.69, .965]], .03).concat([[3.69, .83]]))
    // corner lamps where they turn onto the side
    a.box(-.1, .19, .72, .405, '#424246', '#003c00'); a.box(4.44, .19, .4, .434, '#424246', '#003c00'); a.box(-.1, .458, .72, .012, '#0b0c0d', 'dull'); a.box(4.44, .462, .4, .012, '#0b0c0d', 'dull')
    a.box(0, .592, .272, .168, '#c9cdcc', 'shiny'); a.box(.268, .585, .006, .187, SEAM); a.fill([[4.535, .632], [4.7, .632], [4.7, .765], [4.54, .765]], '#8e0a10', 'shiny', '#5a0000'); a.fill([[4.54, .765], [4.7, .765], [4.7, .845], [4.545, .845]], '#a99c98', 'shiny'); a.fill([[4.545, .845], [4.7, .845], [4.7, .95], [4.565, .95]], '#d8520c', 'shiny'); a.line([[4.531, .625], [4.531, .962], [4.60, .962]], .009, SEAM)
  })
  a.on('F', () => {
    a.box(-.9, .19, 1.8, .404, '#424246', '#003c00'); a.box(-.9, .456, 1.8, .014, '#0b0c0d', 'dull'); a.fill([[-.70, .88], [.70, .88], [.70, .955], [.35, .978], [0, .985], [-.35, .978], [-.70, .955]], '#0f1012', 'satin'); screen(a, S.SCREEN)
    for (const [x0, x1] of [[-.33, .33], [.36, .50], [-.50, -.36], [.52, .68], [-.68, -.52]]) a.fill(rounded([[x0, .345], [x1, .345], [x1, .438], [x0, .438]], .012), '#0b0c0d', 'dull'); for (const y of [.375, .405]) a.line([[-.5, y], [.5, y]], .008, '#1c1e20', 'dull')
    a.fill([[-.372, .5885], [.372, .5885], [.408, .80], [-.408, .80]], '#141618', 'satin'); a.line([[-.41, .80], [-.3725, .5955], [.3725, .5955], [.41, .80]], .014, '#c9ccce', 'chrome')
    for (const s of [-1, 1]) {
      const X = (p) => p.map(([x, y]) => [x * s, y]); a.fill(X([[.390, .5885], [.80, .5885], [.80, .772], [.402, .774]]), '#1a1c1e', 'satin'); a.line(X([[.40, .775], [.80, .7735]]), .008, SEAM)
      a.fill(X([[.398, .588], [.660, .588], [.664, .768], [.408, .772]]), '#c3c9cb', 'shiny', '#fff3dc')
      a.shade(X([[.402, .592], [.656, .592], [.660, .764], [.412, .768]]), s * .50, .685, .17, [[0, '#fbfcfc'], [.3, '#dfe4e5'], [.65, '#c0c7c9'], [1, '#9aa3a7']])
      a.shade(X([[.47, .65], [.53, .65], [.53, .71], [.47, .71]]), s * .50, .682, .03, [[0, '#fffdf4'], [.35, '#f4f2e8'], [.5, '#a9b1b4'], [1, 'rgba(200,206,208,0)']])
      for (let x = .575; x < .655; x += .013) { a.line(X([[x, .592], [x, .764]]), .004, 'rgba(110,120,125,.55)', null); a.line(X([[x + .005, .592], [x + .005, .764]]), .003, 'rgba(255,255,255,.7)', null) } a.box(s > 0 ? .402 : -.66, .592, .258, .016, 'rgba(60,66,70,.35)', null); a.box(s > 0 ? .404 : -.66, .752, .256, .014, 'rgba(60,66,70,.30)', null)
      a.fill(X([[.672, .588], [.79, .588], [.79, .770], [.674, .768]]), '#c6cac9', 'shiny', '#3a2208'); a.shade(X([[.674, .592], [.79, .592], [.79, .768], [.676, .766]]), s * .715, .675, .08, [[0, '#f08a34'], [.3, '#e8a066'], [.55, '#d5cfc8'], [1, '#aab0b2']]); for (let y = .60; y < .765; y += .012) a.line(X([[.674, y], [.79, y]]), .0025, 'rgba(110,118,120,.55)', null)
    }
  })
  a.on('B', () => {
    a.box(-.9, .19, 1.8, .434, '#424246', '#003c00'); a.box(-.9, .46, 1.8, .014, '#0b0c0d', 'dull'); screen(a, S.BACK)
    for (const s of [-1, 1]) {
      const X = p => p.map(([x, y]) => [x * s, y]), e = y => .600 + (y - .632) * .19 + Math.max(0, y - .93) * .8
      a.fill(X([[e(.625), .625], [.9, .625], [.9, .96], [e(.96), .96]]), '#17181a', 'satin'); const z = (y0, y1, c, g) => a.fill(X([[e(y0) + .01, y0], [.9, y0], [.9, y1], [e(y1) + .01, y1]]), c, 'shiny', g)
      z(.636, .765, '#a30b12', '#c00a08'); z(.768, .842, '#a99c98'); z(.845, .948, '#e0590d', '#000'); for (let y = .65; y < .94; y += .016) a.line(X([[e(y) + .012, y], [.9, y]]), .003, 'rgba(0,0,0,.16)', null); for (const x of [.68, .74]) a.line(X([[x, .64], [x, .94]]), .003, 'rgba(255,255,255,.14)', null)
      a.line(X([[e(.625) - .008, .625], [e(.94) - .008, .94], [e(.96) - .006, .975]]), .007, SEAM)
    }
    a.line([[-.6, .629], [.6, .629]], .008, SEAM); a.fill(rounded([[-.255, .655], [.255, .655], [.265, .89], [-.265, .89]], .02), 'rgba(0,0,0,.10)', null); a.fill(rounded([[-.285, .885], [.285, .885], [.285, .93], [-.285, .93]], .01), '#b9bcbe', 'paint'); a.line([[-.28, .884], [.28, .884]], .006, 'rgba(0,0,0,.5)', null); a.fill(rounded([[-.012, .9], [.012, .9], [.012, .92], [-.012, .92]], .009), '#777', 'chrome')
  })
  a.on('T', () => {
    a.fill([[-.745, 1.415], [-.70, 1.365], [-.62, 1.315], [-.4, 1.232], [-.2, 1.197], [0, 1.185], [.2, 1.197], [.4, 1.232], [.62, 1.315], [.70, 1.365], [.745, 1.415], [.745, 1.6], [-.745, 1.6]], '#0d0e10', 'dull'); for (const s of [-1, 1]) seam([[s * .70, .16], [s * .70, .8], [s * .728, 1.39]]); 
    seam([[-.655, 4.68], [-.665, 4.2], [-.705, 3.90]]); seam([[.655, 4.68], [.665, 4.2], [.705, 3.90]]);
  })
  // small sheets: grille, plate, sign, wheel, badges, plain colours
  const X = a.c, M = a.m, G = a.g, k = a.k, y0 = 2 * a.H + 664 * k, put = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * k, y0 + y * k, w * k, h * k) }
  const cell = (x, y, w, h, c, m = 'satin', g = '#000') => { put(X, x, y, w, h, c); put(M, x, y, w, h, a.mask(m)); put(G, x, y, w, h, g) }
  cell(0, 0, 1600, 184, '#0a0b0c', 'dull'); const T = (t, x, y, px, c, o = {}) => { for (const [g, col] of [[X, c], ...(o.m ? [[M, a.mask(o.m)]] : []), ...(o.g ? [[G, o.g]] : [])]) { g.save(); g.fillStyle = col; g.font = `${o.w ?? 700} ${px * k}px ${o.f ?? '"Helvetica Neue","Hiragino Sans",sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(x * k, y0 + y * k); g.scale(o.s ?? 1, 1); g.fillText(t, 0, 0); g.restore() } }
  // grille 0..480
  for (let i = 0; i < 11; i++) { cell(4, 8 + i * 16, 472, 6, '#8f9498', 'chrome'); cell(4, 13 + i * 16, 472, 3, '#2c2f31', 'satin') } for (let i = 1; i < 12; i++) cell(i * 40, 4, 2, 176, '#26292b', 'satin')
  // steel wheel 990..1174
  const cx = 1082, cy = 92, disc = (r, c, m, x = cx, y = cy) => { for (const [g, col] of [[X, c], [M, a.mask(m)]]) { g.fillStyle = col; g.beginPath(); g.arc(x * k, y0 + y * k, r * k, 0, 7); g.fill() } }, px = 91 / .2
  cell(990, 0, 184, 184, '#9da1a3', 'steel'); disc(.199 * px, '#b4b8ba', 'steel'); disc(.183 * px, '#7e8385', 'steel'); disc(.172 * px, '#a6aaac', 'steel')
  for (let i = 0; i < 12; i++) { const t = (i + .5) / 12 * 6.2832; disc(.0165 * px, '#0b0c0d', 'dull', cx + Math.cos(t) * .147 * px, cy + Math.sin(t) * .147 * px) } disc(.108 * px, '#8b9092', 'steel'); disc(.100 * px, '#a9adaf', 'steel'); for (let i = 0; i < 5; i++) { const t = i / 5 * 6.2832; disc(.011 * px, '#3b3e40', 'steel', cx + Math.cos(t) * .078 * px, cy + Math.sin(t) * .078 * px) } disc(.056 * px, '#202224', 'satin'); disc(.035 * px, '#34373a', 'satin')
  // plastic wheel cover 490..674
  { const x = 582, y = 92; cell(490, 0, 184, 184, '#8b8f91', 'steel'); disc(.199 * px, '#c3c7c9', 'steel', x, y); disc(.184 * px, '#cfd2d4', 'steel', x, y); for (const g of [X, M]) { g.save(); g.translate(x * k, y0 + y * k); g.fillStyle = g === X ? '#2b2d2f' : a.mask('dull'); for (let i = 0; i < 20; i++) { g.rotate(Math.PI / 10); g.beginPath(); g.moveTo(-.0075 * px * k, .125 * px * k); g.lineTo(.0075 * px * k, .125 * px * k); g.lineTo(.011 * px * k, .172 * px * k); g.lineTo(-.011 * px * k, .172 * px * k); g.fill() } g.restore() } disc(.082 * px, '#aeb2b4', 'steel', x, y); disc(.075 * px, '#c9cccd', 'steel', x, y); disc(.034 * px, '#b3b7b9', 'steel', x, y) }
  // badges 1180..1420
  cell(1180, 2, 60, 80, '#15171a', 'satin'); for (const g of [X, M]) { g.strokeStyle = g === X ? '#d8dbdd' : a.mask('chrome'); g.lineWidth = 5 * k; for (const x of [-20, -10, 0, 10, 20]) { g.beginPath(); g.moveTo((1210 + x * .7) * k, y0 + 74 * k); g.lineTo((1210 + x) * k, y0 + (x ? 28 : 16) * k); g.stroke() } g.beginPath(); g.moveTo(1190 * k, y0 + 74 * k); g.lineTo(1230 * k, y0 + 74 * k); g.stroke() }
  for (const g of [X, M]) { put(g, 1250, 2, 100, 70, g === X ? '#fff' : a.mask('paint')); g.strokeStyle = g === X ? '#8d9194' : a.mask('chrome'); g.lineWidth = 6 * k; for (const [rx, ry, dy] of [[44, 29, 0], [13, 27, 0], [28, 10, -14]]) { g.beginPath(); g.ellipse(1300 * k, y0 + (37 + dy) * k, rx * k, ry * k, 0, 0, 7); g.stroke() } }
  for (const g of [X, M]) put(g, 1180, 90, 240, 30, g === X ? '#fff' : a.mask('paint')); T('CROWN', 1222, 107, 18, '#7b8083', { m: 'chrome', s: 1.1 }); T('COMFORT', 1338, 106, 26, '#7b8083', { m: 'chrome', s: 1.15, w: 600 })
  // plain colours, 24 px squares from 1430
  SW.forEach(([, c, m, g], i) => cell(1430 + (i % 6) * 26, 2 + (i / 6 | 0) * 26, 26, 26, c, m, g))
}
const SW = [['black', '#17181a', 'satin'], ['chrome', '#d4d7d9', 'chrome'], ['amber', '#e8630a', 'shiny', '#000'], ['dark', '#060607', 'dull'], ['seat', '#4a4d52', 'dull'], ['cloth', '#9da19f', 'dull'], ['bumper', '#26282b', 'satin'], ['tyre', '#232324', 'dull'], ['cabin', '#1d1f22', 'dull'], ['slot', '#050506', 'dull'], ['white', '#ffffff', 'paint'], ['lit', '#ffffff', 'paint', '#e8e2d0']]
/** pixel boxes on the small sheet, for the parts that use them */
export const CELL = { grille: [0, 0, 480, 184], cover: [490, 0, 184, 184], wheel: [990, 0, 184, 184], crown: [1180, 2, 60, 80], oval: [1250, 2, 100, 70], script: [1180, 90, 240, 30], ...Object.fromEntries(SW.map(([n], i) => [n, [1430 + (i % 6) * 26 + 12, 14 + (i / 6 | 0) * 26, 2, 2]])) }

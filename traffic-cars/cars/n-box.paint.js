// Everything drawn on the N-Box: lamps, grille, black pillars, seams, wheels, badges. Measured from photos by eye, all drawn here, no photo pixels used.
import { rounded } from '../src/kit.js'
import * as THREE from 'three'
import S from './n-box.js'
const curve = p => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q, 0)), false, 'centripetal').getSpacedPoints(40).map(q => [q.x, q.y])
const SEAM = '#17181b', BLACK = '#121315', ring = r => [...r, r[0], r[1]], circle = (x, y, r, n = 40) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r])
/** black parts get a thin dark edge in the paint around them, so no pale line shows there on dark cars */
function darkEdges(a) {
  const fill = a.fill, line = a.line, black = (c, w) => (w === 'satin' || w === 'dull') && /^#[0-3]/.test(c)
  a.fill = function (p, c, w = 'shiny', g) { if (black(c, w)) line.call(this, [...p, p[0], p[1]], .012, '#101113', null); fill.call(this, p, c, w, g) }
  a.line = function (p, t, c, w = 'dull') { if (black(c, w)) line.call(this, p, t + .010, '#101113', null); line.call(this, p, t, c, w) }
  a.bare = (edge, p, c, w) => { line.call(a, edge, .012, '#101113', null); fill.call(a, p, c, w) } // edge only where given: at the pillar foot two views meet and must agree
  return () => { delete a.bare; delete a.fill; delete a.line }
}
export function draw(a) {
  const plain = darkEdges(a); body(a); plain()
}
function body(a) {
  a.c.fillStyle = '#fff'; a.c.fillRect(0, 0, a.N, a.N); a.m.fillStyle = a.mask('paint'); a.m.fillRect(0, 0, a.N, a.N)
  const seam = p => { a.line(p, .013, 'rgba(0,0,0,.20)', null); a.line(p, .0065, SEAM, null) }, trim = (w, t = .02) => a.line(ring(rounded(w, .02, 6)), t, BLACK, 'satin'), lampRed = '#b30d18'
  for (const v of ['R', 'L']) a.on(v, () => {
    // black pillars and door frames, from the windscreen to the rear side glass
    a.bare([[.80, 1.0975], [.857, 1.0985], [1.806, 1.133], [2.666, 1.162], [2.666, 1.604], [1.05, 1.604], [.98, 1.625], [.90, 1.630], [.80, 1.630]], [[.655, 1.0965], [.75, 1.0965], [.857, 1.0985], [1.806, 1.133], [2.666, 1.162], [2.666, 1.604], [1.05, 1.604], [.98, 1.625], [.90, 1.630], [.655, 1.630]], BLACK, 'satin'); for (const w of Object.values(S.WIN)) { a.fill(rounded(w, .02, 6), '#0b0f11', 'shiny'); trim(w, .024) }
    for (const z of [1.806, 2.660]) a.line([[z, 1.14], [z, 1.60]], .010, '#030304', 'dull')
    // doors
    seam([[.930, 1.60], [.880, 1.30], [.857, 1.096], [.862, .70], [.870, .30], [.900, .262], [1.80, .262]]); seam([[.930, 1.60], [.945, 1.640], [.985, 1.662], [1.10, 1.672], [1.808, 1.684], [2.62, 1.676], [2.668, 1.62]]); seam([[1.809, 1.68], [1.806, 1.129], [1.797, .70], [1.791, .262], [2.46, .262]])
    seam([[2.670, 1.16], [2.670, .74], ...curve([[2.670, .72], [2.655, .62], [2.605, .50], [2.55, .40], [2.52, .31], [2.505, .275], [2.46, .262]])])
    // panel behind the door: split line, slot for the sliding door, fuel lid on the left
    seam([[2.675, .872], [3.215, .868]]); a.line([[2.680, .705], [3.262, .708]], .021, '#060607', 'dull'); a.line([[2.680, .719], [3.262, .722]], .005, 'rgba(255,255,255,.35)', null); if (v === 'L') { const c = circle(3.028, .989, .09); a.line(ring(c), .010, 'rgba(0,0,0,.14)', null); a.line(ring(c), .0045, '#3a3b3e', null) }
    // soft crease under the windows, and the one low on the doors
    a.line([[.30, .955], [.68, .966], [1.16, .989], [2.25, 1.026], [3.10, 1.044]], .010, 'rgba(255,255,255,.35)', null); a.line([[.30, .943], [.68, .954], [1.16, .977], [2.25, 1.014], [3.10, 1.032]], .010, 'rgba(0,0,0,.10)', null); a.line([[.80, .243], [2.60, .243]], .012, 'rgba(0,0,0,.18)', null)
    for (const [z, y] of [[1.588, .987], [1.950, 1.0]]) { const p = circle(z + .008, y - .004, .058).map(([q, r]) => [z + .008 + (q - z - .008) * 1.05, y - .004 + (r - y + .004) * .78]); a.shade(p, z, y + .02, .07, [[0, 'rgba(0,0,0,.34)'], [.7, 'rgba(0,0,0,.20)'], [1, 'rgba(0,0,0,.05)']]) }
    // bonnet edge, bumper ends
    seam([[.546, 1.079], [.540, 1.02], [.530, .985], [.505, .966], [.462, .955], [.262, .951]]); seam([[.188, .748], [.225, .68], [.272, .604], [.30, .58]]); seam([[3.5, .655], [3.262, .648], [3.240, .632], [3.187, .540], [3.165, .515]])
    a.box(-.1, .10, 3.7, .098, '#141517', 'dull')
    // head lamp and tail lamp where they turn onto the side
    a.fill([[-.1, .745], [.15, .753], [.221, .766], [.240, .83], [.258, .930], [.250, .944], [-.1, .942]], '#c8cfd2', 'shiny', '#8a8170'); a.fill([[.195, .775], [.217, .775], [.248, .932], [.205, .932]], '#d98a4a', 'shiny'); for (let z = .10; z < .2; z += .012) a.line([[z, .77], [z + .012, .938]], .003, 'rgba(120,130,135,.5)', null); a.line([[-.1, .744], [.15, .752], [.222, .765], [.241, .83], [.260, .930], [.250, .946], [-.1, .944]], .008, SEAM)
    const T = [[3.5, 1.302], [3.277, 1.300], [3.225, 1.268], [3.160, 1.205], [3.137, 1.165], [3.146, .960], [3.176, .905], [3.180, .815], [3.213, .782], [3.27, .752], [3.5, .700]]; a.fill(T, lampRed, 'shiny', '#8c0404'); a.fill([[3.5, .915], [3.19, .915], [3.195, .820], [3.225, .795], [3.5, .725]], '#6d070d', 'shiny', '#e01208'); a.fill([[3.5, 1.27], [3.285, 1.27], [3.225, 1.21], [3.21, 1.16], [3.216, 1.02], [3.245, .955], [3.5, .955]], '#7f0a10', 'shiny', '#5a0202'); a.line(T, .008, SEAM)
  })
  a.on('F', () => {
    a.fill([[-.9, 1.066], [.9, 1.066], [.9, 1.630], [.60, 1.630], [.3, 1.642], [0, 1.646], [-.3, 1.642], [-.60, 1.630], [-.9, 1.630]], BLACK, 'satin'); a.box(-.9, .1, 1.8, .098, '#141517', 'dull')
    // lower opening: slats in the middle, plain wings with short louvres
    const low = rounded([[-.485, .284], [.485, .284], [.525, .330], [.572, .452], [.560, .464], [-.560, .464], [-.572, .452], [-.525, .330]], .012, 5); a.line(ring(low), .012, 'rgba(0,0,0,.35)', null); a.fill(low, '#1b1d1f', 'satin'); a.box(-.355, .296, .71, .158, '#08090a', 'dull'); for (let y = .316; y < .45; y += .021) a.line([[-.355, y], [.355, y]], .006, '#292c2f', 'satin'); for (const x of [-.355, -.18, 0, .18, .355]) a.line([[x, .296], [x, .454]], .009, '#232629', 'satin'); a.line([[-.54, .385], [.54, .385]], .010, '#303336', 'satin'); for (const s of [-1, 1]) for (const y of [.315, .335, .355]) a.line([[s * .43, y], [s * .50, y]], .009, '#050506', 'dull')
    // upper opening, bright frame, body-coloured panel with two slots
    a.fill([[-.455, .745], [-.40, .665], [-.352, .600], [-.325, .586], [.325, .586], [.352, .600], [.40, .665], [.455, .745], [.455, .93], [-.455, .93]], '#0a0b0c', 'dull'); for (let y = .600; y < .68; y += .013) a.line([[-.38, y], [.38, y]], .004, '#26292b', 'satin'); a.box(-.02, .59, .014, .09, '#1f2224', 'satin')
    a.fill(rounded([[-.388, .684], [.388, .684], [.438, .748], [.458, .880], [-.458, .880], [-.438, .748]], .014), '#fff', 'paint'); a.shade([[-.388, .682], [.388, .682], [.42, .725], [-.42, .725]], 0, .672, .40, [[0, 'rgba(0,0,0,.16)'], [1, 'rgba(0,0,0,.10)']]); for (const s of [-1, 1]) { a.fill(rounded([[s * .092, .762], [s * .342, .764], [s * .342, .780], [s * .092, .780]], .006), '#0a0b0c', 'dull'); a.line([[s * .092, .785], [s * .342, .785]], .004, 'rgba(0,0,0,.2)', null) }
    const U = curve([[-.448, .735], [-.395, .665], [-.352, .605], [-.325, .590], [0, .585], [.325, .590], [.352, .605], [.395, .665], [.448, .735]]); a.line(U, .036, '#0d0e0f', 'satin'); a.line(U, .026, '#cfd3d5', 'chrome'); a.box(-.46, .879, .92, .046, '#16181a', 'satin'); a.box(-.455, .885, .91, .036, '#cfd3d5', 'chrome')
    seam([[-.9, .947], [.9, .947]]); const hook = circle(-.40, .535, .027); a.line(ring(hook), .004, '#55565a', null)
    for (const s of [-1, 1]) {
      const X = p => p.map(([x, y]) => [x * s, y]), L = X([[.462, .934], [.446, .86], [.424, .775], [.412, .742], [.425, .735], [.560, .742], [.9, .766], [.9, .944], [.480, .938]]), cx = .546, cy = .845
      a.fill(L, '#bcc4c7', 'shiny', '#8a8170'); a.shade(L, s * cx, cy, .20, [[0, '#eef2f3'], [.45, '#dbe1e4'], [.62, '#b7c0c4'], [.70, '#c8cfd2'], [1, '#c8cfd2']]); for (let x = .632; x < .68; x += .010) a.line(X([[x, .757], [x + .010, .935]]), .003, 'rgba(95,105,112,.35)', null); a.line(X([[.45, .765], [.64, .772]]), .006, 'rgba(60,68,74,.25)', null); a.line(X([[.47, .922], [.64, .927]]), .006, 'rgba(255,255,255,.6)', null)
      for (const [r, c] of [[.086, '#949da1'], [.081, '#f2f5f6'], [.067, '#a9b2b6'], [.063, '#e3e8ea'], [.046, '#6a7378'], [.041, '#a9b4b9']]) a.fill(circle(s * cx, cy, r), c, 'shiny', r < .062 ? '#fff6e4' : r > .078 ? '#d8d0bc' : null); a.shade(circle(s * cx, cy, .039), s * (cx - .008), cy + .010, .046, [[0, '#ffffff'], [.4, '#dfe7eb'], [.8, '#8b969c'], [1, '#4d565b']]); a.line([...L, L[0]], .008, SEAM)
    }
  })
  a.on('B', () => {
    trim(S.BACK, .034); a.box(-.9, .1, 1.8, .16, '#141517', 'dull')
    a.fill(rounded([[-.135, 1.655], [.135, 1.655], [.128, 1.697], [-.128, 1.697]], .008), '#7d0a10', 'shiny', '#d01008'); a.line(ring(rounded([[-.137, 1.653], [.137, 1.653], [.130, 1.699], [-.130, 1.699]], .008)), .005, SEAM)
    for (const s of [-1, 1]) seam([[s * .9, .650], [s * .70, .652], [s * .580, .662]])
    // tailgate edge, plate recess, crease, bumper step and reflectors
    const gate = curve([[.598, 1.14], [.596, 1.04], [.592, .88], [.580, .68], [.565, .56], [.545, .48], [.515, .435], [.47, .418], [.30, .411], [0, .407]]); seam(gate); seam(gate.map(([x, y]) => [-x, y])); a.line([[-.46, .398], [0, .388], [.46, .398]], .016, 'rgba(0,0,0,.16)', null)
    const rec = rounded([[-.225, .752], [.225, .752], [.285, .965], [-.285, .965]], .03, 6); a.shade(rec, 0, .98, .30, [[0, 'rgba(0,0,0,.34)'], [.5, 'rgba(0,0,0,.18)'], [1, 'rgba(0,0,0,.08)']]); a.line(ring(rec), .006, 'rgba(0,0,0,.16)', null); a.line([[-.225, .748], [.225, .748]], .008, 'rgba(255,255,255,.5)', null)
    a.fill([[-.400, 1.014], [-.400, .970], [.400, .970], [.400, 1.014]], '#c4c9cc', 'chrome'); a.line([[-.39, .955], [.39, .955]], .010, 'rgba(0,0,0,.35)', null); a.line([[-.59, 1.046], [.59, 1.046]], .010, 'rgba(255,255,255,.4)', null); a.line([[-.59, 1.033], [.59, 1.033]], .010, 'rgba(0,0,0,.10)', null)
    for (const s of [-1, 1]) {
      const X = p => p.map(([x, y]) => [x * s, y]); a.fill(X(rounded([[.538, .318], [.665, .326], [.665, .352], [.540, .344]], .004)), '#8c1016', 'shiny', '#2a0000')
      const L = X([[.632, 1.300], [.612, 1.285], [.606, 1.24], [.604, 1.10], [.602, .90], [.600, .736], [.70, .752], [.9, .790], [.9, 1.0], [.659, 1.262], [.645, 1.292]]); a.fill(L, lampRed, 'shiny', '#8c0404'); a.fill(X([[.612, .752], [.70, .766], [.9, .80], [.9, .915], [.612, .915]]), '#6d070d', 'shiny', '#e01208'); a.line(X([[.628, .78], [.628, .90], [.9, .90]]), .008, '#c4202a', null); a.fill(X(rounded([[.614, 1.215], [.628, 1.245], [.652, 1.245], [.9, 1.10], [.9, .955], [.655, .955], [.616, 1.02]], .02)), '#7f0a10', 'shiny', '#5a0202')
      const C = X(rounded([[.619, 1.190], [.630, 1.224], [.648, 1.224], [.663, 1.17], [.667, 1.06], [.658, .995], [.645, .985], [.622, 1.05]], .012)); a.fill(C, '#c9c4c2', 'shiny', '#1a0a06'); a.shade(C, s * .643, 1.11, .13, [[0, '#f3f1ef'], [.6, '#b9b3b1'], [1, '#8f8583']]); for (let y = 1.0; y < 1.22; y += .014) a.line(X([[.622, y + .004], [.664, y]]), .003, 'rgba(90,80,80,.4)', null); a.line([L[4], L[5], L[6]], .008, SEAM); a.line([L[9], L[10], L[0], L[1], L[2]], .008, SEAM); a.line([L[2], L[3], L[4], L[5]], .008, SEAM)
    }
  })
  a.on('T', () => {
    const bow = (d, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const x = (i / n * 2 - 1) * .74, t = Math.min(1, Math.abs(x) / .712); return [x, .75 - .25 * (1 - t ** 2.2) ** (1 / 2.2) + d] }); a.bare(bow(-.040, 60).filter(q => Math.abs(q[0]) < .62), [[-.679, .80], [-.679, .745], [-.675, .702], [-.6695, .679], [-.6585, .652], ...bow(-.040, 60).filter(q => Math.abs(q[0]) < .650), [.6585, .652], [.6695, .679], [.675, .702], [.679, .745], [.679, .80]], BLACK, 'satin')
    for (const s of [-1, 1]) seam([[s * .74, .546], [s * .66, .548], [s * .645, .572]]); seam([[-.57, 3.125], [0, 3.130], [.57, 3.125]])
  })
  // small sheets: badges, wheels, plain colours
  const X = a.c, M = a.m, G = a.g, k = a.k, y0 = 2 * a.H + 664 * k, put = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * k, y0 + y * k, w * k, h * k) }, cell = (x, y, w, h, c, m = 'satin', g = '#000') => { put(X, x, y, w, h, c); put(M, x, y, w, h, a.mask(m)); put(G, x, y, w, h, g) }
  cell(0, 0, 1600, 184, '#0a0b0c', 'dull'); const shape = (p, c, m) => { for (const [g, q] of [[X, c], [M, a.mask(m)]]) { g.fillStyle = q; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * k, y0 + y * k)); g.closePath(); g.fill() } }, stroke = (p, w, c, m) => { for (const [g, q] of [[X, c], [M, a.mask(m)]]) { g.strokeStyle = q; g.lineWidth = w * k; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * k, y0 + y * k)); g.closePath(); g.stroke() } }
  const honda = (x, y, w, h, back, m) => { const P = (u, v) => [x + u * w, y + v * h]; cell(x, y, w, h, '#ffffff', 'paint'); const o = rounded([[.03, .10], [.10, .03], [.90, .03], [.97, .10], [.88, .90], [.80, .97], [.20, .97], [.12, .90]].map(q => P(...q)), 6, 4); if (back) shape(o, back, m); const H = [[.19, .13], [.36, .13], [.375, .44], [.625, .44], [.64, .13], [.81, .13], [.745, .87], [.60, .87], [.585, .62], [.415, .62], [.40, .87], [.255, .87]].map(q => P(...q)); if (!back) { stroke(rounded([[.09, .10], [.91, .10], [.82, .90], [.18, .90]].map(q => P(...q)), w * .12, 5), w * .13, '#565a5d', 'satin'); stroke(H, w * .07, '#565a5d', 'satin') } stroke(rounded([[.07, .08], [.93, .08], [.84, .92], [.16, .92]].map(q => P(...q)), w * .12, 5), w * .055, '#dfe3e5', 'chrome')
    shape(H, '#e4e8ea', 'chrome') }; honda(4, 4, 122, 106, '#15171a', 'satin'); honda(134, 4, 100, 80, null)
  { const [x, y, w, h] = [244, 4, 96, 126], P = (u, v) => [x + u * w, y + v * h]; cell(x, y, w, h, '#ffffff', 'paint'); shape([[.06, .04], [.26, .04], [.74, .42], [.74, .04], [.94, .04], [.94, .62], [.76, .62], [.26, .24], [.26, .62], [.06, .62]].map(q => P(...q)), '#8d9296', 'chrome'); for (const [g, q] of [[X, '#8d9296'], [M, a.mask('chrome')]]) { g.save(); g.fillStyle = q; g.font = `800 ${34 * k}px "Helvetica Neue","Liberation Sans",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate((x + w / 2) * k, y0 + (y + h * .84) * k); g.scale(1.12, 1); g.fillText('BOX', 0, 0); g.restore() } }
  const px = 91 / .196, disc = (x, y, r, c, m) => { for (const [g, q] of [[X, c], [M, a.mask(m)]]) { g.fillStyle = q; g.beginPath(); g.arc(x * k, y0 + y * k, r * px * k, 0, 7); g.fill() } }, polar = (x, y, L) => L.map(([r, t]) => [x + Math.sin(t) * r * px, y - Math.cos(t) * r * px])
  // white steel wheel with a round dark cap (the two-colour cars)
  { const x = 1082, y = 92; cell(990, 0, 184, 184, '#c9cac6', 'shiny'); disc(x, y, .1949, '#e4e4df', 'shiny'); disc(x, y, .1756, '#b9bab6', 'shiny'); disc(x, y, .1680, '#dcdcd7', 'shiny'); disc(x, y, .1314, '#c3c4bf', 'shiny'); disc(x, y, .1271, '#e2e2dd', 'shiny'); for (let i = 0; i < 20; i++) { const [q] = polar(x, y, [[0.1465, (i + .5) / 20 * 6.2832]]); disc(...q, .0092, '#141516', 'dull') } disc(x, y, .0754, '#c9cccd', 'chrome'); disc(x, y, .0700, '#2b2320', 'shiny') }
  // silver cover: five pairs of broad spokes, dark gaps between
  { const x = 582, y = 92, A = Math.PI / 5; cell(490, 0, 184, 184, '#8f9496', 'steel'); disc(x, y, .1949, '#a3a8aa', 'steel'); disc(x, y, .1896, '#cdd1d3', 'steel'); for (let i = 0; i < 5; i++) { const t = i * 2 * A, u = t + A
      shape(polar(x, y, [[0.0862, t - .20], [0.1572, t - .30], [0.1615, t - .10], [0.1615, t + .10], [0.1572, t + .30], [0.0862, t + .20]]), '#17191b', 'satin'); shape(polar(x, y, [[0.0775, u - .03], [0.1422, u - .21], [0.1529, u - .10], [0.1529, u + .10], [0.1422, u + .21], [0.0775, u + .03]]), '#17191b', 'satin'); for (const q of [t - .1, t + .12]) { const [c] = polar(x, y, [[0.1239, q]]); disc(...c, .0108, '#3a3e41', 'steel') } shape(polar(x, y, [[0.0431, t + .22], [0.1615, t + .36], [0.1637, t + .40], [0.0431, t + .34]]), '#e6e9ea', 'steel'); shape(polar(x, y, [[0.0431, t - .30], [0.1615, t - .33], [0.1637, t - .37], [0.0431, t - .40]]), '#9da3a6', 'steel') }
    disc(x, y, .0431, '#a4a9ab', 'steel'); disc(x, y, .0388, '#d6dadb', 'steel'); stroke([[-.7, -.6], [.7, -.6], [.55, .6], [-.55, .6]].map(([u, v]) => [x + u * 13, y + v * 13]), 2, '#8d9294', 'steel') }
  SW.forEach(([, c, m, g], i) => cell(1430 + (i % 6) * 26, 2 + (i / 6 | 0) * 26, 26, 26, c, m, g))
}
const SW = [['black', '#17181a', 'satin'], ['chrome', '#d4d7d9', 'chrome'], ['mirror', '#ffffff', 'paint'], ['dark', '#060607', 'dull'], ['seat', '#857b6b', 'dull'], ['cabin', '#3b3733', 'dull'], ['tyre', '#2a2a2b', 'dull'], ['white', '#ffffff', 'paint']]
/** pixel boxes on the small sheet, for the parts that use them */
export const CELL = { cover: [490, 0, 184, 184], wheel: [990, 0, 184, 184], hfront: [4, 4, 122, 106], hrear: [134, 4, 100, 80], nbox: [244, 4, 96, 126], ...Object.fromEntries(SW.map(([n], i) => [n, [1430 + (i % 6) * 26 + 12, 14 + (i / 6 | 0) * 26, 2, 2]])) }

// Shared layers: patterns (two mask channels), stickers (full colour), wear noise. All drawn by code.
import * as THREE from 'three'
import { Atlas, clamp } from './kit.js'
const pack = (list, w, h, ch, srgb) => {
  const d = new Uint8Array(w * h * ch * list.length); list.forEach((c, l) => { const p = c.getImageData(0, 0, w, h).data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * 4, o = (l * w * h + y * w + x) * ch; for (let k = 0; k < ch; k++) d[o + k] = p[s + k] } })
  const t = new THREE.DataArrayTexture(d, w, h, list.length); t.format = ch === 2 ? THREE.RGFormat : THREE.RGBAFormat; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t
}
export const SW = 1536, SH = 768, PX = SW / 4.74, ZONE = 330
/** where a point falls on the sticker sheet; long: car length */
export const stickerUV = (view, p) => {
  const y = clamp(p[1], .23, 1.225); if (view === 'L') return [(p[2] + .02) * PX / SW, 1 - (ZONE - (y - .22) * PX) / SH]; if (view === 'R') return [1 - (p[2] + .02) * PX / SW, 1 - (2 * ZONE - (y - .22) * PX) / SH]
  if (view === 'B') return [(1000 + clamp(p[0], -.7, .7) * 700) / SW, 1 - (766 - clamp(p[1] - .69, .003, .305) * 330) / SH]; return BLANK
}
export const BLANK = [1530 / SW, 1 - 764 / SH]
export const SCELL = { plate: [2, 664, 180, 90], sign: [186, 664, 180, 90], ball: [370, 664, 100, 100] }
class Sheet extends Atlas {
  constructor() { super(8, 1, 1, 1); const c = document.createElement('canvas'); c.width = SW; c.height = SH; this.c = c.getContext('2d', { willReadFrequently: true }); this.V = { L: { o: [.02 * PX, ZONE + .22 * PX], s: [PX, -PX], r: [0, 0, SW, ZONE] }, R: { o: [SW - .02 * PX, 2 * ZONE + .22 * PX], s: [-PX, -PX], r: [0, ZONE, SW, ZONE] }, B: { o: [1000, 766 + .69 * 330], s: [700, -330], r: [510, 662, 980, 106] } } }
  word(t, x, y, px, c, w = 700, s = 1) { const g = this.c; g.save(); g.translate(x, y); g.scale(s, 1); g.font = `${w} ${px}px "Helvetica Neue", "Hiragino Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, 0, 0); g.restore() }
  plate(area, no, kana, num, bg, ink) { const [x, y, w, h] = SCELL.plate; this.c.fillStyle = '#cfd3cf'; this.c.fillRect(x - 2, y - 2, w + 4, h + 4); this.c.fillStyle = bg; this.c.fillRect(x + 2, y + 2, w - 4, h - 4); this.word(area + ' ' + no, x + 90, y + 20, 23, ink, 500); this.word(kana, x + 18, y + 60, 20, ink, 500); this.word(num, x + 102, y + 61, 55, ink, 600, .92) }
  sign(t, no, bg, ink, mark) { const [x, y, w, h] = SCELL.sign, b = SCELL.ball; this.c.fillStyle = bg; this.c.fillRect(x - 2, y - 2, w + 4, h + 4); this.c.fillRect(b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4); this.word(t, x + 90, y + 36, Math.min(56, (/[^\x00-\xff]/.test(t) ? 160 : 185) / t.length), ink, 800); this.word(no, x + 90, y + 73, 22, ink, 700); this.word(mark, b[0] + 50, b[1] + 50, 58, ink, 800) }
}
export function layers(S, V) {
  const pats = V.patterns.map(n => { const a = new Atlas(1024, S.long, S.wide, S.tall ?? 1.53); a.c.fillStyle = '#000'; a.c.fillRect(0, 0, 1024, 1024); V.drawPattern[n](a); return a.c }), sheets = V.stickers.map(n => { const s = new Sheet(); V.drawSticker(s, n); return s.c })
  return { pattern: pack(pats, 1024, 1024, 2), sticker: pack(sheets, SW, SH, 4, true), canvases: { pattern: pats, sticker: sheets } }
}
/** number plates: PC x PR cells, the first PG green (taxis), the rest white */
export const PC = 6, PR = 12, PN = PC * PR, PG = 56
/** kei: every cell is a private kei car plate, black on yellow */
export function plates(kei = false) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), w = 1024 / PC, h = 1024 / PR; let q = 4711; const rnd = n => (q = (q * 16807) % 2147483647) % n, any = a => a[rnd(a.length)]
  const word = (t, x, y, px, wt, most) => { g.font = `${wt} ${px}px "Helvetica Neue", "Hiragino Sans", sans-serif`; most ? g.fillText(t, x, y, most) : g.fillText(t, x, y) }; g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let i = 0; i < PN; i++) { const x = i % PC * w, y = Math.floor(i / PC) * h, green = !kei && i < PG, num = 1000 + rnd(9000); g.fillStyle = '#cfd3cf'; g.fillRect(x, y, w, h); g.fillStyle = kei ? '#f0c31c' : green ? '#14532f' : '#eceee9'; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = kei ? '#16150f' : green ? '#eef2ec' : '#1c5a3a'
    word(any(['品川', '練馬', '足立', '世田谷', '多摩', '杉並', '板橋']) + ' ' + (kei ? any(['580', '581', '582', '583']) : green ? any(['500', '501', '502', '300']) : any(['300', '301', '500', '530'])), x + w / 2, y + h * .24, h * .25, 500); word(any(green ? ['あ', 'い', 'う', 'え', 'か'] : ['さ', 'す', 'つ', 'に', 'の', 'ほ']), x + w * .11, y + h * .67, h * .21, 500); word(String(num).slice(0, 2) + '-' + String(num).slice(2), x + w * .57, y + h * .67, h * .58, 600, w * .77) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
/** tiling noise: R soft clouds, G specks, B long thin scratches, A streaks */
export function wearNoise(N = 512) {
  let q = 77; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, grid = n => { const g = Array.from({ length: n * n }, rnd); return (x, y) => { const fx = x * n, fy = y * n, i = Math.floor(fx), j = Math.floor(fy), s = t => t * t * (3 - 2 * t), u = s(fx - i), v = s(fy - j), at = (a, b) => g[(b % n) * n + a % n]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v } }
  const o = [4, 8, 16, 32].map(grid), fine = [64, 128].map(grid), st = [[48, 3], [96, 5]].map(([a]) => grid(a)), d = new Uint8Array(N * N * 4), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.strokeStyle = '#fff'
  for (let i = 0; i < 70; i++) { const x = rnd() * N, y = rnd() * N, l = 20 + rnd() * 150, a = (rnd() - .5) * .35 + (rnd() < .12 ? 1.2 : 0); g.globalAlpha = .3 + rnd() * .7; g.lineWidth = .7 + rnd(); for (const ox of [0, N, -N]) for (const oy of [0, N, -N]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + l / 2, y + oy + a * l / 2 + rnd(), x + ox + l * Math.cos(a), y + oy + l * Math.sin(a)); g.stroke() } }
  const s = g.getImageData(0, 0, N, N).data
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N, Y = y / N, i = (y * N + x) * 4; d[i] = 255 * (o[0](X, Y) * .4 + o[1](X, Y) * .3 + o[2](X, Y) * .2 + o[3](X, Y) * .1); d[i + 1] = 255 * (fine[0](X, Y) * .6 + fine[1](X, Y) * .4); d[i + 2] = s[i + 3]; d[i + 3] = 255 * st[0](X, (Y * .125) % 1) }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}

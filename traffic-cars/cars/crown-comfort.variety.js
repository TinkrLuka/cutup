// Taxi liveries in the style of Japanese ones. Every company name, crest and advert is made up.
import { rounded } from '../src/kit.js'
import S from './crown-comfort.js'
const R = '#ff0000', G = '#ffff00', Z0 = -.2, ZL = 5.2
export const patterns = ['none', 'belt', 'checker', 'bars', 'spine', 'triple', 'lower', 'roof', 'hood', 'line']
/** red = second colour, yellow = third colour, black = body colour. Same layout as the car picture */
export const drawPattern = {
  none() {}, belt: a => side(a, () => { a.box(Z0, .775, ZL, .095, G); a.box(Z0, .760, ZL, .015, R); a.box(Z0, .87, ZL, .015, R) }),
  checker: a => { side(a, () => { const h = .03; for (let r = 0; r < 3; r++) for (let z = -.21, i = 0; z < 4.8; z += h, i++) a.box(z, .765 + r * h, h, h, (i + r) % 2 ? R : G) }); hood(a) },
  bars: a => side(a, () => { for (const z of [1.62, 2.12, 2.62, 3.12]) a.fill([[z, .28], [z + .27, .28], [z + .52, .76], [z + .25, .76]], G); a.box(Z0, .872, ZL, .022, R) }),
  spine: a => { a.on('T', () => a.box(-.2, -.1, .4, 5.2, R)); a.on('F', () => a.box(-.2, .768, .4, .8, R)); a.on('B', () => a.box(-.2, .95, .4, .6, R)) }, triple: a => side(a, () => { a.box(Z0, .848, ZL, .024, R); a.box(Z0, .796, ZL, .024, G) }),
  lower: a => { side(a, () => { a.box(Z0, 0, ZL, .80, R); a.box(Z0, .80, ZL, .018, G) }); for (const v of ['F', 'B']) a.on(v, () => a.box(-1, 0, 2, .80, R)) },
  roof: a => { side(a, () => a.box(Z0, .925, ZL, 1, R)); a.on('F', () => a.box(-1, .925, 2, 1, R)); a.on('B', () => a.box(-1, .985, 2, 1, R)); a.on('T', () => a.fill([[-.74, 1.45], [.74, 1.45], [.7, 3.72], [-.7, 3.72]], R)) },
  hood: a => { hood(a); side(a, () => a.box(Z0, .82, ZL, .03, G)) }, line: a => side(a, () => { a.box(Z0, .735, ZL, .012, G); a.box(Z0, .87, ZL, .012, G) })
}
export const side = (a, f) => { a.on('L', f); a.on('R', f) }, hood = a => { a.on('T', () => a.fill([[-.70, -.1], [.70, -.1], [.70, .8], [.728, 1.39], [.735, 1.45], [-.735, 1.45], [-.728, 1.39], [-.70, .8]], R)); a.on('F', () => { a.box(-.655, .768, 1.31, .1, R) }) }
export const J = { family: '"Hiragino Sans", "Helvetica Neue", sans-serif' }, round = (x, y, r) => Array.from({ length: 36 }, (_, i) => [x + Math.cos(i / 18 * Math.PI) * r, y + Math.sin(i / 18 * Math.PI) * r])
export const rainbow = s => ['#7a2fa0', '#2746b8', '#19a0d8', '#2fa84a', '#f2c81e', '#ee7a1a', '#d8261c'].forEach((c, i) => { const p = []; for (let t = 0; t <= 24; t++) { const z = 1.28 + t / 24 * 1.95; p.push([z, .30 + Math.sin(Math.min(1, t / 24 * .92 + .08) * Math.PI) * (.36 + i * .02) + i * .016]) } s.line(p, .019, c, null) })
/** made-up adverts for the rear door */
export function advert(s, kind, d = 1) {
  if (kind === 'mobi') { s.fill([[2.50, .30], [3.03, .30], [3.12, .56], [3.12, .745], [2.50, .745]], '#141518'); s.text('noru.', 2.79, .60, .115, '#fff', { font: '800' }); s.fill(round(2.79 + .21 * d, .56, .018), '#ffd21a'); s.text('タクシーアプリ', 2.77, .69, .036, '#fff', J); s.fill(rounded([[2.70, .33], [2.85, .33], [2.85, .50], [2.70, .50]], .015), '#f1f1ee'); s.fill(rounded([[2.715, .35], [2.835, .35], [2.835, .485], [2.715, .485]], .006), '#35b6c9') }
  if (kind === 'pay') { s.fill([[2.50, .32], [3.03, .32], [3.12, .56], [3.12, .74], [2.50, .74]], '#f5f5f2'); s.text('ピコペイ', 2.79, .63, .085, '#d2322a', J); s.text('スマホで払える', 2.79, .52, .036, '#333', J); s.fill(rounded([[2.62, .37], [2.94, .37], [2.94, .45], [2.62, .45]], .03), '#d2322a'); s.text('PICO', 2.78, .41, .05, '#fff', { font: '800' }) }
}
const crest = (s, z, y, r, sign, c, bg) => { s.fill(round(z, y, r), c); s.fill(round(z, y, r * .84), bg); s.text(sign, z, y, r * 1.15, c, J) }
const firm = (jp, en, mark, no, o = {}) => ({ jp, en, mark, no, ink: '#1c2f6b', bg: '#f2f2ee', plate: ['品川', '500', 'あ', '48-27'], ...o })
const F = {
  hoshizora: firm('ほしぞら交通', 'HOSHIZORA', '星', '4827', { ink: '#ffd91f', bg: '#c3200f', door: '#a81c0e' }), kazemaru: firm('かぜまる', 'KAZEMARU', '風', '642', { ink: '#f4f1e4', bg: '#c22a12', clear: '#f2c21a', plate: ['練馬', '500', 'う', '73-10'], advert: 'mobi' }),
  minamo: firm('みなもタクシー', 'MINAMO', '波', '1203', { ink: '#f0ead0', bg: '#0b5a2a', plate: ['足立', '500', 'い', '12-03'] }), hidamari: firm('ひだまり交通', 'HIDAMARI', '陽', '2939', { ink: '#46285a', bg: '#fff3d8', plate: ['練馬', '500', 'え', '29-39'], advert: 'pay' }),
  tsukikage: firm('月かげハイヤー', 'TSUKIKAGE', '月', '88', { ink: '#c9a04a', bg: '#0c0d10', plate: ['品川', '300', 'あ', '88-08'] }), nagisa: firm('なぎさ無線', 'NAGISA', '渚', '906', { ink: '#24397f', bg: '#f4f5f3', clear: '#24397f', plate: ['多摩', '500', 'あ', '90-61'], advert: 'mobi' }),
  komorebi: firm('こもれび観光', 'KOMOREBI', '葉', '315', { ink: '#1f5b35', bg: '#f4f5f3', plate: ['世田谷', '500', 'い', '31-52'], rainbow: true }), tomoshibi: firm('ともしびタクシー', 'TOMOSHIBI', '灯', '77', { ink: '#f0f0ee', bg: '#1b1d22', plate: ['足立', '500', 'か', '77-04'], advert: 'pay' })
}
export const stickers = [...Object.keys(F), 'white1', 'white2']
/** full-colour lettering and stickers: both sides, tail, plate, roof sign */
export function drawSticker(s, name) {
  const f = F[name]
  if (!f) { s.plate(...(name === 'white1' ? ['品川', '300', 'さ', '41-72'] : ['世田谷', '501', 'つ', '・6 38']), '#eceee9', '#1c5a3a'); if (name === 'white2') s.on('B', () => { s.fill(round(-.5, .90, .035), '#e9b81a'); s.text('子', -.5, .90, .035, '#7a2010', J) }); return }
  const many = name.charCodeAt(0) + name.length
  for (const v of ['L', 'R']) s.on(v, () => {
    const ink = f.door ?? f.ink
    if (f.clear) { s.text('無' + f.no + '線', 4.12, .912, .046, f.clear, J); s.text('TAXI', 2.18, .40, .05, ink, { font: 'italic 700' }) } else { s.text('TAXI', .95, .822, .06, f.ink, { wide: 1.25 }); s.text('無線 ' + f.no, 2.9, .822, .05, f.ink, J); s.text('(' + ['北', '南', '東', '西'][many % 4] + ')', .60, .80, .04, f.ink, J) }
    s.text(f.jp, 1.92, .70, .056, ink, J)
    crest(s, 1.92, .565, .082, f.mark, f.crest ?? f.ink, f.bg); s.text(f.en, f.clear ? 1.72 : 1.92, .40, .05, ink, { font: '600', wide: 1.15 })
    // door notices
    s.fill(rounded([[2.55, .90], [2.80, .90], [2.80, .945], [2.55, .945]], .008), '#f3f3ef'); s.text('カード OK', 2.675, .922, .027, '#1b4fa0', J); if (!f.advert) { s.fill(round(3.12, .68, .038), '#f4f4f0'); s.fill(round(3.12, .68, .036), '#c9211b'); s.fill(round(3.12, .68, .028), '#f4f4f0'); s.line([[3.10, .70], [3.14, .66]], .007, '#c9211b', null) }
    s.fill(rounded([[3.51, 1.04], [3.63, 1.04], [3.63, 1.10], [3.51, 1.10]], .008), many % 2 ? '#f2cf26' : '#e8f0f4'); s.text('安全', 3.57, 1.07, .036, '#222', J)
    if (f.rainbow) rainbow(s)
    advert(s, f.advert, v === 'L' ? 1 : -1)
  })
  s.on('B', () => { s.text(f.jp, -.40, .955, .045, f.ink, J); s.text(f.no, .30, .775, 0.001, f.ink); s.fill(rounded([[-.57, .70], [-.40, .70], [-.40, .74], [-.57, .74]], .006), '#f2cf26'); s.text('空車', -.485, .72, .026, '#222', J) })
  s.plate(...f.plate, '#14532f', '#eef2ec'); s.sign(f.en.length > 8 ? 'TAXI' : f.en, f.no, f.bg === '#f2f2ee' ? '#fff' : name === 'tsukikage' ? '#ffd21f' : '#fbfbf7', name === 'tsukikage' ? '#1c1c1c' : f.ink === '#f0f0ee' || f.ink === '#f4f1e4' || f.ink === '#ffd91f' || f.ink === '#f0ead0' ? f.bg : f.ink, f.mark)
}
const k = Object.keys(F)
export const taxiShare = 1
export const taxi = { wear: [.48, 1], hubcaps: .4, stickers: k, sets: [
  { share: 3, colours: [['#c9a406', '#e9d44a', '#c3200f']], patterns: ['belt'], stickers: ['hoshizora'] }, { share: 3, colours: [['#dc1c04', '#e6ddc0', '#8f9390'], ['#c21408', '#e8e8e2', '#77797b']], patterns: ['checker'], stickers: ['kazemaru'] },
  { share: 3, colours: [['#0b5a2a', '#e8e4d0', '#e8920c']], patterns: ['bars'], stickers: ['minamo'] }, { share: 2, colours: [['#ffa60a', '#d8420d']], patterns: ['spine'], stickers: ['hidamari'] },
  { share: 4, colours: [['#08090b', '#c9a04a', '#c9a04a'], ['#0a0d18', '#aaaaaa', '#aaaaaa']], patterns: ['none', 'line'], stickers: ['tsukikage', 'tomoshibi'] }, { share: 3, colours: [['#e9eae8', '#2436a0', '#1fa04c'], ['#e9eae8', '#0f6a3a', '#c5281c']], patterns: ['triple', 'line'], stickers: ['nagisa', 'komorebi'] },
  { share: 2, colours: [['#dfe2e0', '#2c8cc4', '#184a86'], ['#dfe2e0', '#0f6a3a', '#0b4727'], ['#ece4c8', '#a02418', '#641810']], patterns: ['lower', 'roof'], stickers: ['nagisa', 'komorebi'] }, { share: 1, colours: [['#a9adb0', '#a9adb0', '#a9adb0']], patterns: ['none'], stickers: ['komorebi'] }, { share: 1, colours: [['#b7a566', '#8a1c14', '#1f5b35']], patterns: ['line'], stickers: ['hidamari', 'komorebi'] } ] }
export const plain = { wear: [.2, .95], hubcaps: .8, stickers: ['white1', 'white2'], sets: [{ colours: [['#e9eae8'], ['#a9adb0'], ['#08090b'], ['#131d38'], ['#6d7a80'], ['#4d0d17']], patterns: ['none'] }] }

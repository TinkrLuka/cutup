// The same taxi in real company colours. Everything is redrawn by eye from photos; crests are simplified. Adverts stay made up.
// Same shape as crown-comfort.variety.js, so either file can be used. ?names=made-up in the viewer, or import the other file.
import { rounded } from '../src/kit.js'
import * as M from './crown-comfort.variety.js'
const { J, round, side, rainbow, advert } = M, R = '#ff0000', G = '#ffff00', Z0 = -.2, ZL = 5.2, WHITE = '#f3f3ef'
export const patterns = ['none', 'belt', 'checker', 'musen', 'seibu', 'hood']
export const drawPattern = {
  none() {}, belt: M.drawPattern.belt, checker: M.drawPattern.checker, hood: M.hood,
  musen: a => side(a, () => { a.box(Z0, .795, ZL, .082, R); for (const z of [1.47, 2.20]) a.fill([[z, .30], [z + .42, .30], [z + .72, .775], [z + .30, .775]], G); a.box(1.41, .28, 1.75, .075, G); a.box(3.98, .28, .56, .15, G) }),
  seibu: a => side(a, () => { a.box(Z0, .858, ZL, .024, R); a.box(Z0, .810, ZL, .024, G) })
}
const box = (s, x, y, w, h, c = WHITE) => s.fill(rounded([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], .006), c)
const note = (s, x, y, t, w, c = '#1b4fa0') => { box(s, x, y, w, .042); s.text(t, x, y, .026, c, J) }
const disc = (s, x, y, r, c) => s.fill(round(x, y, r), c), noSmoke = (s, x, y) => { disc(s, x, y, .034, WHITE); disc(s, x, y, .032, '#c9211b'); disc(s, x, y, .024, WHITE); s.line([[x - .018, y + .018], [x + .018, y - .018]], .007, '#c9211b', null) }
const wheel = (s, x, y, r) => { disc(s, x, y, r, '#c8201a'); disc(s, x, y, r * .74, WHITE); for (let i = 0; i < 8; i++) disc(s, x + Math.cos(i / 4 * Math.PI) * r * .45, y + Math.sin(i / 4 * Math.PI) * r * .45, r * .17, '#c8201a'); disc(s, x, y, r * .47, '#c8201a'); s.text('N', x, y, r * .72, '#fff', { font: '800' }) }
const wings = (s, x, y) => { for (const d of [-1, 1]) s.fill([[x, y - .05], [x + d * .03, y - .02], [x + d * .10, y - .075], [x + d * .115, y + .02], [x + d * .08, y + .085], [x + d * .03, y + .03], [x, y + .05]], '#c8302a'); s.fill([[x - .018, y - .07], [x + .018, y - .07], [x + .022, y + .05], [x, y + .085], [x - .022, y + .05]], '#7c1d18') }
const Y = '#ffd91f', belt = (group, no, area) => s => { s.text(`(${area})`, .56, .822, .042, '#fff', J); s.text('TAXI', .94, .822, .058, Y, { wide: 1.25 }); s.text(group, 1.80, .822, .043, Y, { font: '700' }); s.text('無線 ' + no, 2.80, .822, .052, Y, J) }
/** sides, tail, then roof sign: words, number, background, ink, sign on the ball */
const F = {
  nihon: { door(s) { belt('NIHON KOTSU GROUP', '4827', '北')(s); wheel(s, 1.84, .61, .088); s.text('RIKUO KOTSU', 1.84, .42, .046, '#f0d43a', { font: '600' }); noSmoke(s, 2.86, .66) }, tail: ['日本交通', '#a81c0e'], sign: ['日本交通', '4827', '#fbfbf7', '#1d4fae', 'N'] },
  teito: { door(s) { belt('TEITO GROUP', '2667', '大塚')(s); disc(s, 1.84, .63, .060, '#d3301a'); disc(s, 1.84, .63, .051, '#e2c21e'); s.text('帝', 1.84, .63, .074, '#d3301a', J); s.text('TAIYO TAXI', 1.84, .44, .046, '#d3501a', { font: '600' }); box(s, 2.86, .68, .09, .09, '#5d9fd6'); noSmoke(s, 2.86, .68) }, tail: ['帝都', '#a81c0e'], sign: ['帝都', '2667', '#fbfbf7', '#1d2f7f', '帝'] },
  fuji: { door(s, d) { s.text('無642線', 4.12, .912, .046, '#f2c21a', J); s.text('富士', 1.92 - .16 * d, .62, .066, '#f4f1e4', J); s.text('交通', 1.92 + .16 * d, .62, .066, '#f4f1e4', J); disc(s, 1.92, .62, .062, '#f4f1e4'); disc(s, 1.92, .62, .053, '#c22a12'); s.fill([[1.88, .59], [1.96, .59], [1.935, .645], [1.905, .645]], '#f4f1e4'); s.text('TAXI', 1.92, .42, .056, '#f4f1e4', { font: 'italic 700' }); note(s, 2.80, .885, '富士交通 642', .26); advert(s, 'mobi', d) }, tail: ['富士交通', '#f4f1e4'], sign: ['東京無線', '642', '#fbfbf7', '#15803f', '無'] },
  musen: { door(s, d) { s.text('東京無線', .74, .830, .042, '#a3241c', J); s.text('(中野)', 1.02, .836, .038, '#a3241c', J); s.text('日本', 1.82 - .15 * d, .836, .060, '#1d3f8f', J); s.text('自交', 1.82 + .15 * d, .836, .060, '#1d3f8f', J); disc(s, 1.82, .836, .032, '#c8302a'); disc(s, 1.82, .836, .026, WHITE); s.text('N', 1.82, .836, .032, '#c8302a', { font: '700' }); s.text('無線9220', 2.74, .836, .044, '#a3241c', J); noSmoke(s, 3.04, .836); s.text('TAXI', 1.74, .41, .054, '#1c2a1c', { font: '700' }) }, tail: ['日本自交', '#f3f3ef'], sign: ['東京無線', '9220', '#fbfbf7', '#15803f', '無'] },
  daiei: { door(s) { const o = { family: 'Optima, "Hiragino Sans", serif', font: '700' }, c = '#6b3a12'; s.text('TAXI', .70, .815, .056, c, o); s.text('板橋', 1.02, .850, .046, c, J); s.text('HINOMARU', 1.82, .842, .060, c, o); box(s, 1.86, .655, .115, .150); s.text('HINOMARU', 1.86, .718, .016, '#333', o); disc(s, 1.86, .645, .036, '#cf2a1c'); s.text('DAIEI KOTSU', 1.86, .455, .060, c, o); const y = .835; s.line([[2.62, y - .036], [3.02, y - .036], [3.02, y + .036], [2.62, y + .036], [2.62, y - .036]], .005, c, null); s.text('無線 2939', 2.82, y, .044, c, J) }, tail: ['日の丸', '#6b3a12'], sign: ['HINOMARU', '2939', '#fbfbf7', '#c42a1c', '日'] },
  condor: { door(s) { rainbow(s); wings(s, 1.86, .66); s.text('コンドルタクシー', 1.95, .36, .044, '#2743a0', J); note(s, 2.62, .90, 'カード OK', .22); note(s, 2.98, .74, '無線 208', .19, '#2743a0'); noSmoke(s, 3.17, .74) }, tail: ['コンドル 208', '#2743a0'], sign: ['コンドル', '208', '#fbfbf7', '#15803f', 'コ'] },
  hinode: { door(s) { disc(s, 1.90, .725, .026, '#f4f1e4'); s.text('日', 1.90, .725, .034, '#c22a12', J); s.text('ヒノデ第一交通', 1.90, .61, .062, '#f4f1e4', J); s.text('TAXI', 1.90, .45, .054, '#f4f1e4', { font: '700' }); note(s, .98, .80, '江東', .12, '#333'); note(s, 2.90, .76, 'ヒノデ 1202', .24, '#333') }, tail: ['ヒノデ第一', '#f4f1e4'], sign: ['ヒノデ', '1202', '#1f3f9c', '#f3f3ef', '日'] },
  seibu: { door(s, d) { s.fill([[-.02, .834], [4.72, .834], [4.72, .858], [-.02, .858]], '#c8281c'); const c = '#33457a'; disc(s, 1.88 - .29 * d, .60, .044, c); disc(s, 1.88 - .29 * d, .60, .035, WHITE); disc(s, 1.88 - .29 * d, .60, .024, c); disc(s, 1.88 - .29 * d, .60, .014, WHITE); s.text('西武TAXI', 1.88 + .04 * d, .60, .082, c, J); s.text('(入間)', .50, .765, .034, c, J) }, tail: ['西武 906', '#33457a'], sign: ['西武', '906', '#fbfbf7', '#1d3f8f', '◎'] },
  maihama: { door(s, d) { const o = { family: '"Gill Sans", "Helvetica Neue", sans-serif', font: '600' }; s.text('MAIHAMA', 1.88 - .10 * d, .73, .044, '#f0f0ee', o); s.text('RESORT CAB', 1.88, .655, .076, '#f0f0ee', o); s.text('(浦安)', .62, .76, .038, '#f0f0ee', J); s.text('TAXI', 3.95, .84, .044, '#f0f0ee', o); s.text('587', 3.95, .78, .050, '#f0f0ee', o) }, tail: ['TAXI 587', '#f0f0ee'], sign: ['RESORT', '587', '#1f4fa8', '#f3f3ef', 'M'] }
}
export const stickers = [...Object.keys(F), 'white1']
export function drawSticker(s, name) {
  const f = F[name]; if (!f) return M.drawSticker(s, name)
  for (const [v, d] of [['L', 1], ['R', -1]]) s.on(v, () => f.door(s, d)) // d: reading direction along the car
  s.on('B', () => { s.text(f.tail[0], -.40, .955, .045, f.tail[1], J); s.fill(rounded([[-.57, .70], [-.40, .70], [-.40, .74], [-.57, .74]], .006), '#f2cf26'); s.text('空車', -.485, .72, .026, '#222', J) })
  s.plate('品川', '500', 'あ', '48-27', '#14532f', '#eef2ec'); s.sign(...f.sign)
}
export const taxiShare = 1
export const taxi = { wear: M.taxi.wear, hubcaps: .4, stickers: Object.keys(F), sets: [
  { share: 4, colours: [['#c9a406', '#e9d44a', '#c3200f']], patterns: ['belt'], stickers: ['nihon', 'teito'] }, { share: 3, colours: [['#dc1c04', '#e6ddc0', '#8f9390']], patterns: ['checker'], stickers: ['fuji'] },
  { share: 3, colours: [['#0b5a2a', '#e8e8e0', '#e8920c']], patterns: ['musen'], stickers: ['musen'] }, { share: 2, colours: [['#f5a507', '#f5a507', '#f5a507']], patterns: ['none'], stickers: ['daiei'] },
  { share: 3, colours: [['#08090b', '#08090b', '#08090b']], patterns: ['none'], stickers: ['maihama'] }, { share: 2, colours: [['#e9eae8', '#2436a0', '#1fa04c']], patterns: ['seibu'], stickers: ['seibu'] },
  { share: 2, colours: [['#a3a2a4', '#a3a2a4', '#a3a2a4']], patterns: ['none'], stickers: ['condor'] }, { share: 2, colours: [['#d3200c', '#e6ddc0', '#e6ddc0']], patterns: ['hood'], stickers: ['hinode'] } ] }
export const plain = { ...M.plain, stickers: ['white1'] }

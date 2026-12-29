// Honda N-Box looks: factory colours of the 2017 to 2020 car, ordinary small stickers, light to moderate wear. No taxi or company paint.
// Colour names: Honda, https://www.honda.co.jp/customer/auto-archive/n-box/2017/faq/qa011/ and ja.wikipedia.org. The shades and how common each one is are judged by eye.
import { rounded } from '../src/kit.js'
export const patterns = ['none', 'roof']
/** red = second colour. roof: roof, tops of the rear pillars and door mirrors in the second colour */
export const drawPattern = {
  none() {},
  roof(a) { for (const v of ['L', 'R', 'F', 'B']) a.on(v, () => a.box(-1, 1.555, 6, 1, '#ff0000')); a.on('T', () => a.box(-1, .80, 2, 4, '#ff0000')); a.c.fillStyle = '#ff0000'; a.c.fillRect(1482 * a.k, 2 * a.H + 666 * a.k, 26 * a.k, 26 * a.k) }
}
export const stickers = ['clean', 'learner', 'child', 'paw']
/** small things people stick on a tailgate */
export function drawSticker(s, name) {
  const J = { family: '"Hiragino Sans", "Noto Sans CJK JP", sans-serif' }, round = (x, y, r, q = 1) => Array.from({ length: 28 }, (_, i) => [x + Math.cos(i / 14 * Math.PI) * r, y + Math.sin(i / 14 * Math.PI) * r * q])
  if (name === 'learner') s.on('B', () => { const x = .43, y = .80; s.fill([[x, y - .075], [x - .052, y - .025], [x - .052, y + .055], [x, y + .015], [x + .052, y + .055], [x + .052, y - .025]], '#f4f4ee'); s.fill([[x - .003, y - .062], [x - .045, y - .020], [x - .045, y + .042], [x - .003, y + .008]], '#f0cf1c'); s.fill([[x + .003, y - .062], [x + .045, y - .020], [x + .045, y + .042], [x + .003, y + .008]], '#1c9a50') })
  if (name === 'child') s.on('B', () => { s.fill(rounded([[.36, .755], [.52, .755], [.52, .855], [.36, .855]], .015), '#f3cf2a'); s.text('こども', .44, .823, .034, '#3a2a18', J); s.text('乗ってます', .44, .782, .024, '#3a2a18', J) })
  if (name === 'paw') s.on('B', () => { const x = .47, y = .80; s.fill(round(x, y - .012, .024, .85), '#f1f1ee'); for (const [u, v] of [[-.028, .016], [-.010, .031], [.010, .031], [.028, .016]]) s.fill(round(x + u, y + v, .0095, 1.25), '#f1f1ee') })
}
export const taxiShare = 0
const one = (share, ...c) => ({ share, colours: c.map(q => [q]), patterns: ['none'] }), two = (share, ...colours) => ({ share, colours, patterns: ['roof'], hubcaps: 0 })
const WHITE = '#e9e9e4', SILVER = '#a4a8ab', BLACK = '#0b0b0e', PINK = '#dfa69b', IVORY = '#ddd6c2', GREEN = '#16302a', AGATE = '#3a2822', YELLOW = '#d79a0c', BLUE = '#12389a', MIST = '#7fa3b8', BROWN = '#5d4436'
export const plain = { wear: [.04, .50], hubcaps: 1, stickers: ['clean', 'clean', 'clean', 'clean', 'learner', 'child', 'paw'], sets: [one(7, WHITE), one(4, BLACK), one(3, SILVER), one(2, IVORY), one(2, PINK), one(2, MIST), one(1.5, AGATE), one(1.2, BLUE), one(1.2, GREEN), one(1.2, YELLOW), two(.8, [IVORY, BROWN]), two(1.4, [PINK, WHITE], [YELLOW, WHITE], [AGATE, WHITE])] }

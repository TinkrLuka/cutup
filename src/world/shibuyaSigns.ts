import * as THREE from 'three/webgpu';
import { PHONE } from '../device.ts';
import { BANNERS, BOARDS, CLOSED, CURTAINS, FISH, FLAGS, GATE, LAMPSIGNS, LANTERNS, MORE, MOUNTAIN_PLATE, NAMES, NEW, NEWS, PLACES, PLAQUE, SCREENS, SIGNS, SMALL, STATION, TALL, UPRIGHT, type Cell } from './shibuyaSheet.ts';

// Everything written or painted in Shibuya: hanging signs, boards, shop names, floor guides and the pictures of the big screens.
// All shops and brands are made up.


const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif', MINCHO = '"Hiragino Mincho ProN", "Yu Mincho", serif', ROUND = '"Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';
type G = CanvasRenderingContext2D;

/** a canvas cut into cells; on a phone it is drawn at half size */
class Sheet {
  readonly g: G; readonly c = document.createElement('canvas'); 
  constructor(w: number, h: number) { const k = PHONE ? 0.5 : 1; this.c.width = w * k; this.c.height = h * k; this.g = this.c.getContext('2d')!; this.g.scale(k, k); this.g.textAlign = 'center'; this.g.textBaseline = 'middle'; }
  cell(c: Cell, draw: (g: G, w: number, h: number) => void): void { const { g } = this, [x, y, w, h] = c.at; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); }
  texture(): THREE.Texture { const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
}
const line = (g: G, t: string, x: number, y: number, most: number, size: number, face = FONT, weight = 800): void => { g.font = `${weight} ${size}px ${face}`; const w = g.measureText(t).width; if (w > most) g.font = `${weight} ${size * most / w}px ${face}`; g.fillText(t, x, y); };
const down = (g: G, t: string, x: number, y: number, h: number, size: number, face = FONT): void => { const n = [...t], each = Math.min(size * 1.06, h / n.length); g.font = `800 ${each / 1.06}px ${face}`; n.forEach((l, i) => { g.save(); g.translate(x, y + (i - (n.length - 1) / 2) * each); if (l === 'ー') { g.rotate(Math.PI / 2); g.scale(1, -1); } g.fillText(l, 0, 0); g.restore(); }); };
const fill = (g: G, w: number, h: number, a: string, b = a): void => { const f = g.createLinearGradient(0, 0, w * 0.3, h); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, 0, w, h); };
const dot = (g: G, x: number, y: number, r: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
/** small drawings, all around 0,0 and about 200 wide */
const icon: Record<string, (g: G) => void> = {
  bowl: (g) => { g.strokeStyle = '#ffffff'; g.lineWidth = 9; for (const x of [-34, 0, 34]) { g.beginPath(); g.moveTo(x, -52); g.bezierCurveTo(x - 20, -72, x + 20, -84, x, -106); g.stroke(); } g.fillStyle = '#f6e2b0'; g.beginPath(); g.ellipse(0, -22, 92, 24, 0, 0, 7); g.fill(); dot(g, 34, -28, 17, '#fff'); dot(g, 34, -28, 8, '#f39a1c'); g.fillStyle = '#1b5e2f'; g.fillRect(-62, -56, 34, 34); g.fillStyle = '#c8201c'; g.beginPath(); g.moveTo(-100, -18); g.quadraticCurveTo(-78, 82, -36, 88); g.lineTo(36, 88); g.quadraticCurveTo(78, 82, 100, -18); g.closePath(); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 8; g.beginPath(); g.moveTo(-86, 14); g.lineTo(86, 14); g.stroke(); },
  cat: (g) => { g.fillStyle = '#fff'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 86, -20); g.lineTo(k * 78, -104); g.lineTo(k * 22, -66); g.fill(); } g.beginPath(); g.ellipse(0, 6, 92, 80, 0, 0, 7); g.fill(); for (const k of [-1, 1]) { dot(g, k * 36, -4, 15, '#191919'); dot(g, k * 36 + 5, -10, 5, '#fff'); dot(g, k * 60, 26, 13, '#ff9db0'); g.strokeStyle = '#191919'; g.lineWidth = 4; for (const y of [18, 32]) { g.beginPath(); g.moveTo(k * 66, y); g.lineTo(k * 112, y + (y - 25)); g.stroke(); } } g.strokeStyle = '#191919'; g.lineWidth = 6; g.beginPath(); g.moveTo(-18, 28); g.quadraticCurveTo(-8, 42, 0, 28); g.quadraticCurveTo(8, 42, 18, 28); g.stroke(); dot(g, 0, 22, 7, '#ff6f8a'); },
  moon: (g) => { dot(g, 0, 0, 88, '#ffe06a'); g.globalCompositeOperation = 'source-over'; dot(g, 38, -24, 76, '#0c1030'); for (const [x, y, r] of [[52, 34, 7], [78, -10, 5], [30, -40, 5]]) dot(g, x, y, r, '#fff'); },
  note: (g) => { dot(g, -44, 58, 30, '#fff'); dot(g, 56, 40, 30, '#fff'); g.fillStyle = '#fff'; g.fillRect(-26, -76, 13, 134); g.fillRect(74, -94, 13, 134); g.beginPath(); g.moveTo(-26, -76); g.lineTo(87, -96); g.lineTo(87, -60); g.lineTo(-26, -40); g.fill(); },
  cup: (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-66, -36); g.lineTo(56, -36); g.lineTo(38, 78); g.lineTo(-48, 78); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 15; g.beginPath(); g.arc(56, 10, 30, -1.4, 1.5); g.stroke(); g.lineWidth = 8; for (const x of [-34, -4, 26]) { g.beginPath(); g.moveTo(x, -54); g.bezierCurveTo(x - 16, -70, x + 16, -84, x, -102); g.stroke(); } },
  shoe: (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-98, -44); g.lineTo(-28, -44); g.quadraticCurveTo(10, 6, 86, 14); g.quadraticCurveTo(106, 22, 102, 46); g.lineTo(-98, 46); g.fill(); g.fillStyle = '#111'; g.fillRect(-98, 46, 200, 15); g.strokeStyle = '#ff3a6a'; g.lineWidth = 9; for (const x of [-22, 0, 22]) { g.beginPath(); g.moveTo(x - 12, -22 + x * 0.6); g.lineTo(x + 14, -36 + x * 0.6); g.stroke(); } },
  star: (g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 42 : 98, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fillStyle = '#ffe14a'; g.fill(); },
  fish: (g) => { g.fillStyle = '#ff5a22'; g.beginPath(); g.ellipse(18, 0, 66, 38, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(-100, -70, -108, -34); g.quadraticCurveTo(-84, 0, -108, 34); g.quadraticCurveTo(-100, 70, -40, 0); g.fill(); dot(g, 58, -8, 9, '#fff'); dot(g, 60, -8, 5, '#111'); },
};
const put = (g: G, name: string, x: number, y: number, k: number): void => { g.save(); g.translate(x, y); g.scale(k, k); icon[name](g); g.restore(); };

/** Drawn once, shared by all visits. */
export function shibuyaSigns(): { signs: THREE.Texture; screens: THREE.Texture } {
  const a = new Sheet(SIGNS[0], SIGNS[1]);
  // hanging signs, 160 x 768: shop, ground, letters, second ground, face
  const hang: [string, string, string, string?, string?][] = [
    ['ラーメン月見屋', '#d3141a', '#fff36b'], ['居酒屋とんぼ', '#fff4da', '#b01212'], ['カラオケほしぞら', '#ff1f77', '#ffffff', '#ff7a1f', ROUND], ['ゲーム銀河', '#1018a8', '#6ffbff', '#7a14c8'], ['焼鳥とり助', '#161210', '#ff9a2a', '#161210', MINCHO],
    ['古着ねこや', '#19a06a', '#ffffff', '#19a06a', ROUND], ['寿司さざなみ', '#ffffff', '#12306e', '#dfeaff', MINCHO], ['薬あおぞら', '#ffffff', '#e01a1a'], ['喫茶ゆうべ', '#3b1b0d', '#ffd694', '#3b1b0d', MINCHO], ['レコード夜風', '#0a0a14', '#ff4fd0'],
    ['たこ焼き一番星', '#ffd21a', '#c01414'], ['靴のカモメ堂', '#0f7fd6', '#ffffff'], ['占い三日月', '#3a1072', '#ffd0ff', '#7a1f9a', MINCHO], ['眼鏡のひかり', '#f4f6f8', '#0c5fb0'], ['写真館あさひ', '#e85a12', '#ffffff', '#e8a012'],
    ['牛丼まんぷく', '#f08a00', '#30120a'], ['美容室つばき', '#ffe3ea', '#c0104a', '#ffe3ea', MINCHO], ['英会話スカイ', '#00a6d8', '#ffffff'], ['漫画の小箱', '#ffef3a', '#101010', '#ffef3a', ROUND], ['銭湯ゆらら', '#0c4c9a', '#ffffff', '#1a8ac8'],
    ['餃子の竜', '#0c0c0c', '#46ff8c'], ['古本よみびと', '#efe3c4', '#3a2410', '#efe3c4', MINCHO], ['でんきの流星', '#e8101c', '#ffffff'], ['花屋すみれ', '#6a2fc0', '#ffffff', '#c04fc8', ROUND], ['二十四時間', '#ffffff', '#0a8a3a']];
  hang.forEach(([t, back, ink, to, face], i) => a.cell(TALL[i], (g, w, h) => {
    fill(g, w, h, back, to ?? back); g.strokeStyle = ink; g.globalAlpha = 0.65; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); g.globalAlpha = 1; g.fillStyle = ink; down(g, t, w / 2, h / 2 - (i % 3 === 0 ? 34 : 0), h - (i % 3 === 0 ? 150 : 70), 128, face);
    if (i % 3 === 0) { g.beginPath(); g.roundRect(20, h - 96, w - 40, 72, 12); g.fill(); g.fillStyle = back; line(g, `${2 + (i % 7)}F`, w / 2, h - 58, 100, 62); }
  }));
  // boards, 512 x 256
  const B: [string, string, string, string, string, string, string?][] = [
    ['月見屋', '元祖しょうゆラーメン', '#c8141a', '#8a0c10', '#fff04f', 'bowl'], ['ねこのひげ', '保護ねこカフェ 4F', '#ff7fa8', '#ff4f7f', '#ffffff', 'cat', ROUND], ['夜間飛行', '新曲 本日発売', '#0c1030', '#301a78', '#ffffff', 'moon', MINCHO], ['ほしぞら', 'カラオケ 朝まで', '#6a14c8', '#e01a8a', '#fff25a', 'note', ROUND],
    ['珈琲ゆうべ', '深煎り 炭火焙煎', '#4a2412', '#24100a', '#ffdca0', 'cup', MINCHO], ['カモメ堂', '走る人の靴', '#0a7ad8', '#0a3ca8', '#ffffff', 'shoe'], ['一番星', 'たこ焼き 八個入り', '#e85a00', '#c01c00', '#fff04f', 'star'], ['金魚すくい', '屋上で毎晩', '#0a9ac0', '#0a4a90', '#ffffff', 'fish', ROUND]];
  B.forEach(([t, sub, c0, c1, ink, pic, face], i) => a.cell(BOARDS[i], (g, w, h) => { fill(g, w, h, c0, c1); g.save(); g.globalAlpha = 0.16; g.fillStyle = '#fff'; for (let k = 0; k < 12; k++) { g.save(); g.translate(108, 128); g.rotate(k * Math.PI / 6); g.fillRect(0, -9, 500, 18); g.restore(); } g.restore(); put(g, pic, 108, 130, 0.92); g.fillStyle = ink; line(g, t, 354, 104, 290, 104, face); g.fillStyle = '#fff'; line(g, sub, 354, 198, 286, 38, FONT, 700); }));
  const plain: ((g: G, w: number, h: number) => void)[] = [
    (g, w, h) => { fill(g, w, h, '#ffffff', '#e4ecf4'); g.fillStyle = '#e01818'; g.fillRect(0, h * 0.72, w, h * 0.28); line(g, 'でんきの流星', w / 2, h * 0.36, w * 0.9, 92); g.fillStyle = '#fff'; line(g, '本館 1F〜8F', w / 2, h * 0.86, w * 0.7, 44); },
    (g, w, h) => { fill(g, w, h, '#ffe92a', '#ffc400'); g.fillStyle = '#d0101c'; line(g, '激安', w * 0.25, h * 0.5, 210, 130); g.fillStyle = '#111'; line(g, '何でも市場', w * 0.7, h * 0.36, 280, 74); line(g, '深夜一時まで', w * 0.7, h * 0.7, 270, 48); },
    (g, w, h) => { fill(g, w, h, '#050508', '#140a24'); for (const [c, o] of [['#ff2fa8', 7], ['#38f0ff', -7]] as [string, number][]) { g.fillStyle = c; line(g, 'ネオン横丁', w / 2 + o, h * 0.44, w * 0.84, 104, ROUND); } g.fillStyle = '#fff'; line(g, 'ネオン横丁', w / 2, h * 0.44, w * 0.84, 104, ROUND); g.fillStyle = '#ffe04a'; line(g, '地下一階 十二軒', w / 2, h * 0.82, w * 0.6, 40); },
    (g, w, h) => { fill(g, w, h, '#f2f5f0', '#cfe8d8'); g.fillStyle = '#0c7a48'; line(g, 'みどり眼科', w * 0.5, h * 0.38, w * 0.8, 96); g.fillStyle = '#333'; line(g, '予約なしで診察 6F', w / 2, h * 0.78, w * 0.8, 44); },
    (g, w, h) => { fill(g, w, h, '#ff3a5a', '#ff8a2a'); g.fillStyle = '#fff'; line(g, '夏物 半額', w / 2, h * 0.42, w * 0.86, 120); line(g, '古着ねこや 三階', w / 2, h * 0.82, w * 0.7, 42); },
    (g, w, h) => { fill(g, w, h, '#0a0f2a', '#0a2a5a'); g.strokeStyle = '#8fe8ff'; g.lineWidth = 7; g.beginPath(); g.arc(110, 128, 82, 0, 7); g.stroke(); g.beginPath(); g.moveTo(110, 76); g.lineTo(110, 128); g.lineTo(146, 150); g.stroke(); g.fillStyle = '#fff'; line(g, '夜光時計', 348, 108, 290, 80, MINCHO, 600); line(g, 'YAKOH', 348, 186, 180, 42, MINCHO, 400); },
    (g, w, h) => { fill(g, w, h, '#10c8a0', '#0a8ad0'); g.fillStyle = '#fff'; line(g, 'みずいろソーダ', w / 2, h * 0.42, w * 0.9, 84, ROUND); line(g, 'しゅわっと、夜。', w / 2, h * 0.8, w * 0.7, 46, ROUND); },
    (g, w, h) => { fill(g, w, h, '#1c1c20', '#0c0c10'); g.fillStyle = '#ff7a1a'; line(g, '屋台通り', w / 2, h * 0.42, w * 0.8, 112, MINCHO); g.fillStyle = '#ffe8c0'; line(g, '炭火 おでん 地酒', w / 2, h * 0.82, w * 0.76, 42, MINCHO); }];
  plain.forEach((f, i) => a.cell(BOARDS[8 + i], f));
  // names above the shop windows, 1024 x 128
  const N: [string, string, string, string, string?][] = [['月見屋ラーメン', '#c4141a', '#ffffff', '深夜三時まで'], ['ドラッグあおぞら', '#0a63c8', '#ffffff', '薬・化粧品'], ['喫茶ゆうべ', '#2e160c', '#ffd694', 'SINCE 1968', MINCHO], ['コンビニ よりみち', '#ffffff', '#e8500a', '24時間営業'], ['古着ねこや', '#12905c', '#ffffff', 'USED & VINTAGE', ROUND], ['ゲーム銀河', '#1a10a0', '#6ffbff', 'クレーンゲーム'], ['焼鳥とり助', '#120e0c', '#ff9a2a', '炭火', MINCHO], ['カモメ堂', '#f0f4f8', '#0a50b0', '靴とかばん'], ['ほしぞらカラオケ', '#e8187a', '#ffffff', '学生割引', ROUND], ['でんきの流星', '#e0101a', '#ffffff', '免税'], ['果物すみれ', '#f2e6ff', '#6a2fc0', '旬の味', ROUND], ['牛丼まんぷく', '#f08a00', '#2a1008', '並盛 四百円']];
  N.forEach(([t, back, ink, sub, face], i) => a.cell(NAMES[i], (g, w, h) => { fill(g, w, h, back); g.fillStyle = ink; line(g, t, w * 0.4, h * 0.53, w * 0.66, 92, face); line(g, sub, w * 0.86, h * 0.54, w * 0.22, 40, FONT, 700); g.globalAlpha = 0.7; g.fillRect(0, h - 7, w, 7); g.globalAlpha = 1; }));
  const M: [string, string, string, string, string?][] = [['コンビニ まるはち', '#0a7a3c', '#ffffff', '24時間営業'], ['古本よみびと', '#efe3c4', '#3a2410', '本・漫画', MINCHO], ['仕立屋いとまき', '#15161a', '#f0e6d2', 'WEAR', MINCHO], ['和菓子こはる', '#5a1a30', '#ffe9d0', 'おみやげ', MINCHO], ['定食かまど', '#1a1410', '#ffce7a', '昼も夜も', MINCHO], ['青果やおはち', '#1e6b2c', '#fff7c8', '産地直送'], ['珈琲と本 灯台', '#f2ede2', '#24364a', 'COFFEE'], ['うどん三番町', '#0d2a52', '#ffffff', '手打ち', MINCHO]];
  M.forEach(([t, back, ink, sub, face], i) => a.cell(MORE[i], (g, w, h) => { fill(g, w, h, back); g.fillStyle = ink; line(g, t, w * 0.4, h * 0.53, w * 0.66, 92, face); line(g, sub, w * 0.86, h * 0.54, w * 0.22, 40, FONT, 700); }));
  const O: [string, string, string, string, string?][] = [['らーめん虎の巻', '#ffd21a', '#b01010', '濃厚 味噌'], ['くすりのひなた', '#ffffff', '#d8202a', '処方せん', ROUND], ['立呑みくじら', '#123a5c', '#ffffff', '一杯 三百円', MINCHO], ['カフェそらまめ', '#e9efe0', '#2f5a32', 'KISSA', ROUND], ['洋服コットン', '#e8e2d6', '#2a2a2a', 'WEAR'], ['古着八号車', '#1c1a18', '#e9b44a', 'SINCE 1986'], ['くつ屋ひとあし', '#7a1f1a', '#fff1d8', '修理もします', MINCHO], ['本のはらっぱ', '#1f7a6a', '#ffffff', '新刊・雑誌', ROUND], ['電化みなと', '#ffe100', '#d01018', '安い!'], ['ゲーセンまんまる', '#ff5a1e', '#ffffff', '百円', ROUND], ['甘味ゆきうさぎ', '#f7e9ec', '#a02a50', 'だんご', MINCHO], ['八百屋だいこん', '#f6f2de', '#1a6a2a', '毎日特売'], ['とんかつ五郎八', '#20130c', '#f6d9a0', '揚げたて', MINCHO], ['コンビニあけぼの', '#e83a6a', '#ffffff', '24時間営業', ROUND], ['スーパーみどりや', '#2aa045', '#fff36a', '深夜一時まで'], ['居酒屋ちょうちん', '#a01410', '#fff0c8', '飲み放題', MINCHO]];
  O.forEach(([t, back, ink, sub, face], i) => a.cell(NEW[i], (g, w, h) => { fill(g, w, h, back); g.fillStyle = ink; line(g, t, w * 0.4, h * 0.53, w * 0.66, 92, face); line(g, sub, w * 0.86, h * 0.54, w * 0.22, 40, FONT, 700); if (i % 3 === 0) { g.lineWidth = 6; g.strokeStyle = ink; g.strokeRect(9, 9, w - 18, h - 18); } }));
  // small square signs, 256 x 256
  const Q: [string, string, string, string?][] = [['2F 焼肉', '#b01016', '#ffe25a'], ['3F 酒場', '#14100c', '#ffb040'], ['4F 歯科', '#ffffff', '#0a78b8'], ['5F 麻雀', '#0c6a38', '#ffffff'], ['6F 占い', '#4a1488', '#ffd0ff'], ['空室有', '#ffd000', '#101010'], ['両替', '#0a7a40', '#ffffff'], ['駐車場', '#0a58c8', '#ffffff'], ['酒', '#ffffff', '#c01018'], ['茶', '#0c5a30', '#f4f0d0'], ['湯', '#c01830', '#ffffff'], ['宿', '#101838', '#ffd890'], ['本', '#f4e8c8', '#40240c'], ['質', '#ffe000', '#d01010']];
  Q.forEach(([t, back, ink], i) => a.cell(SMALL[i], (g, w, h) => { fill(g, w, h, back); g.strokeStyle = g.fillStyle = ink; g.lineWidth = 7; g.strokeRect(12, 12, w - 24, h - 24); const [p, q] = t.split(' '); if (q) { line(g, p, w / 2, h * 0.3, w * 0.7, 76); line(g, q, w / 2, h * 0.68, w * 0.78, 104); } else line(g, t, w / 2, h * 0.53, w * 0.76, 170); }));
  const G: [string, string, string, string][] = [['歌舞伎町一番街', '#f4f4ee', '#c8180c', FONT], ['さくら通り', '#a9f0d2', '#6a2a9a', FONT], ['えびす橋', '#8fd9d2', '#16343a', MINCHO], ['かに ゆであがり', '#fff6e0', '#c01408', MINCHO], ['道頓堀', '#12100e', '#ffd27a', MINCHO], ['大黒パーキングエリア', '#0b4aa8', '#ffffff', FONT]];
  G.forEach(([t, back, ink, face], i) => a.cell(PLACES[i], (g, w, h) => { fill(g, w, h, back); g.fillStyle = ink; line(g, t, w / 2, h * 0.54, w * 0.92, 92, face); }));
  a.cell(STATION, (g, w, h) => { fill(g, w, h, '#0c5a48'); g.strokeStyle = '#f4f4ee'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#ffffff'; line(g, '鎌倉高校前駅', w / 2, h * 0.42, w * 0.86, 74); line(g, 'KAMAKURAKOKOMAE STA.', w / 2, h * 0.83, w * 0.62, 24, FONT, 700); });
  a.cell(CLOSED, (g, w, h) => { fill(g, w, h, '#ffd21a'); g.fillStyle = '#101010'; line(g, '夜間工事 通行止め', w / 2, h * 0.54, w * 0.92, 60); });
  a.cell(GATE, (g, w, h) => { fill(g, w, h, '#0a1050', '#5a10a0'); g.fillStyle = '#fff'; line(g, '渋谷ひかり坂商店街', w / 2, h * 0.54, w * 0.74, 104); for (const x of [80, w - 80]) put(g, 'star', x, h / 2, 0.5); });

  // red paper on hoops, thick black letters with a white rim
  [['雷', '門'], ['小', '舟', '町']].forEach((t, i) => a.cell(LANTERNS[i], (g, w, h) => {
    const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, '#8c0f10'); r.addColorStop(0.3, '#d6201c'); r.addColorStop(0.7, '#d6201c'); r.addColorStop(1, '#8c0f10'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    const each = h / t.length * 0.98; t.forEach((l, j) => { g.save(); g.translate(w / 2, h * 0.5 + (j - (t.length - 1) / 2) * each * 0.97 + each * 0.03); g.scale(t.length > 2 ? 1.75 : 1.5, 1); g.font = `900 ${each * 0.98}px ${MINCHO}`; g.lineJoin = 'round'; g.strokeStyle = '#f2e6d4'; g.lineWidth = each * 0.13; g.strokeText(l, 0, 0); g.strokeStyle = g.fillStyle = '#0d0a0a'; g.lineWidth = each * 0.085; g.strokeText(l, 0, 0); g.fillText(l, 0, 0); g.restore(); });
    for (let y = 0; y < h; y += h / 34) { const f = g.createLinearGradient(0, y, 0, y + h / 34); f.addColorStop(0, 'rgba(0,0,0,.42)'); f.addColorStop(0.16, 'rgba(0,0,0,.05)'); f.addColorStop(0.55, 'rgba(255,190,140,.13)'); f.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = f; g.fillRect(0, y, w, h / 34 + 1); }
  }));
  a.cell(PLAQUE, (g, w, h) => { fill(g, w, h, '#0f4a34', '#1a6044'); g.strokeStyle = '#c8973a'; g.lineWidth = 14; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#e8bd55'; line(g, '山龍金', w / 2, h * 0.53, w * 0.86, 190, MINCHO, 900); });
  a.cell(MOUNTAIN_PLATE, (g, w, h) => { fill(g, w, h, '#11140f', '#1d2119'); g.strokeStyle = '#7a6230'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#d9b358'; down(g, '富士山', w / 2, h * 0.51, h * 0.88, 76, MINCHO); });
  a.cell(UPRIGHT, (g, w, h) => { fill(g, w, h, '#0f4a34', '#1a6044'); g.strokeStyle = '#c8973a'; g.lineWidth = 16; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#e8bd55'; down(g, '浅草寺', w / 2, h * 0.51, h * 0.86, 150, MINCHO); });

  // split curtains: dyed cloth, letters left white, a slit between the strips
  ([['そば', '#1d3557', '#e9e4d6'], ['茶屋', '#5a4a34', '#efe6d0'], ['お宿', '#2f5d62', '#ece8da'], ['酒', '#e6dfcd', '#22252e']] as const).forEach(([t, back, ink], i) => a.cell(CURTAINS[i], (g, w, h) => {
    fill(g, w, h, back); g.fillStyle = ink; const n = [...t]; n.forEach((l, j) => { g.font = `800 150px ${MINCHO}`; g.fillText(l, w * (n.length > 1 ? 0.25 + j * 0.5 : 0.5), h * 0.56); });
    for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(${x % 8 ? '0,0,0' : '255,255,255'},.05)`; g.fillRect(x, 0, 2, h); } for (let k = 0; k < 4; k++) { const f = g.createLinearGradient(w * k / 4, 0, w * (k + 1) / 4, 0); f.addColorStop(0, 'rgba(0,0,0,.4)'); f.addColorStop(0.3, 'rgba(255,255,255,.1)'); f.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = f; g.fillRect(w * k / 4, 0, w / 4, h); if (k) { g.fillStyle = '#080706'; g.fillRect(w * k / 4 - 2, h * 0.16, 5, h); } } }));
  ([['ラーメン', '#c3201b', '#fff3d6', '#f2c230'], ['生ビール', '#f4b41a', '#7a1410', '#ffffff'], ['日替定食', '#f3ead6', '#a01c14', '#a01c14'], ['自家焙煎', '#3a2417', '#ecdcc0', '#b98a4e'], ['特売日', '#f7df1e', '#c5140f', '#c5140f'], ['新鮮野菜', '#1f7a35', '#ffffff', '#f3d43a'], ['営業中', '#1f3f86', '#ffffff', '#ffffff'], ['大売出し', '#d3211c', '#ffe94d', '#ffffff']] as const).forEach(([t, back, ink, edge], i) => a.cell(FLAGS[i], (g, w, h) => { fill(g, w, h, back); g.fillStyle = edge; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); g.fillStyle = ink; down(g, t, w / 2, h * 0.5, h * 0.88, 56); for (let k = 1; k < 5; k++) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, h * k / 5, w, 4); } }));
  ([['五平餅', '#8c1c16', '#f6ead2'], ['手焼せんべい', '#f0e6cf', '#8c1c16'], ['栗きんとん', '#23406e', '#f4efe0']] as const).forEach(([t, back, ink], i) => a.cell(BANNERS[i], (g, w, h) => { fill(g, w, h, back); g.fillStyle = ink; down(g, t, w / 2, h * 0.5, h * 0.88, 96, MINCHO); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(0, h * k / 6 + 14, w, 9); } }));
  ['民宿', '御食事', '御休処', '祇園', '甘味処'].forEach((t, i) => a.cell(LAMPSIGNS[i], (g, w, h) => { const f = g.createRadialGradient(w / 2, h * 0.52, 10, w / 2, h / 2, h * 0.6); f.addColorStop(0, '#ffe9bd'); f.addColorStop(1, '#d79a55'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = '#16100c'; down(g, t, w / 2, h * 0.5, h * 0.86, w * 0.69, MINCHO); g.strokeStyle = '#2a1a10'; g.lineWidth = 9; g.strokeRect(0, 0, w, h); }));

  // what runs over the big screens between the adverts
  const s = new Sheet(SCREENS[0], SCREENS[1]);
  s.cell(NEWS, (g, w, h) => { fill(g, w, h, '#000'); g.fillStyle = '#ffb020'; line(g, '渋谷の夜 晴れのち雨 気温十八度 ★ 終電まであと少し ★ 屋上の金魚すくい 今夜も開催', w / 2, h * 0.54, w * 0.985, 72); });
  s.g.clearRect(0, 120, 512, 248);
  s.cell(FISH, (g) => { g.translate(256, 124); g.scale(2, 1.7); // a goldfish with veil fins, looking right
    const body = g.createLinearGradient(0, -50, 0, 50); body.addColorStop(0, '#ff3a10'); body.addColorStop(0.6, '#ff7a1a'); body.addColorStop(1, '#fff0d8');
    const fin = g.createLinearGradient(-120, 0, -20, 0); fin.addColorStop(0, '#ffd8b0'); fin.addColorStop(1, '#ff4a14'); g.fillStyle = fin;
    g.beginPath(); g.moveTo(-26, 0); g.bezierCurveTo(-70, -66, -110, -66, -120, -46); g.bezierCurveTo(-92, -28, -92, -8, -112, 4); g.bezierCurveTo(-92, 14, -96, 36, -118, 56); g.bezierCurveTo(-80, 66, -56, 40, -26, 0); g.fill();
    g.beginPath(); g.moveTo(-14, -30); g.bezierCurveTo(-20, -66, 20, -70, 34, -58); g.lineTo(44, -30); g.fill(); g.beginPath(); g.moveTo(10, 30); g.bezierCurveTo(-6, 56, -22, 62, -34, 58); g.lineTo(-10, 24); g.fill();
    g.fillStyle = body; g.beginPath(); g.ellipse(26, 0, 66, 40, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,220,150,.55)'; g.lineWidth = 2; for (let x = -16; x < 52; x += 13) for (let y = -22; y < 28; y += 13) { g.beginPath(); g.arc(x, y, 8, -1.2, 1.2); g.stroke(); } dot(g, 72, -10, 9, '#fff'); dot(g, 74, -10, 5.5, '#101010'); });
  return { signs: a.texture(), screens: s.texture() };
}

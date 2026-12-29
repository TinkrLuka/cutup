import * as THREE from 'three/webgpu';
import type { Sign } from './signs.ts';

// One picture sheet for the Osaka canal street: boards, hanging signs, shop fronts, small signs. Every shop, brand and figure is made up.

const W = 2048, H = 4096;
const SANS = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif', MINCHO = '"Hiragino Mincho ProN", "Yu Mincho", serif', ROUND = '"Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif';

export interface OsakaSheet { texture: THREE.Texture; boards: Sign[]; tall: Sign[]; shops: Sign[]; small: Sign[]; gate: Sign }
/** corners of a sign in the sheet, half a dot in from its rim */
export const cut = (s: Sign): [number, number, number, number] => [(s.x + 1) / W, (s.y + 1) / H, (s.w - 2) / W, (s.h - 2) / H];

export function osakaSigns(): OsakaSheet {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const TAU = Math.PI * 2;
  /** text no wider than `most`, with an outline if asked */
  const say = (t: string, x: number, y: number, most: number, size: number, ink: string, face = SANS, weight = 800, rim = '', thick = 0): void => {
    g.font = `${weight} ${size}px ${face}`; const w = g.measureText(t).width; if (w > most) g.font = `${weight} ${size * most / w}px ${face}`;
    if (rim) { g.strokeStyle = rim; g.lineWidth = thick; g.strokeText(t, x, y); } g.fillStyle = ink; g.fillText(t, x, y);
  };
  const down = (t: string, x: number, y0: number, y1: number, size: number, ink: string, face = SANS): void => {
    const each = Math.min(size * 1.1, (y1 - y0) / t.length); g.font = `800 ${each / 1.1}px ${face}`; g.fillStyle = ink;
    [...t].forEach((l, i) => { g.save(); g.translate(x, (y0 + y1) / 2 + (i - (t.length - 1) / 2) * each); if (l === 'ー') { g.rotate(Math.PI / 2); g.scale(1, -1); } g.fillText(l, 0, 0); g.restore(); });
  };
  const fill = (w: number, h: number, ...colors: string[]): void => { const f = g.createLinearGradient(0, 0, 0, h); colors.forEach((k, i) => f.addColorStop(colors.length > 1 ? i / (colors.length - 1) : 0, k)); g.fillStyle = f; g.fillRect(0, 0, w, h); };
  const disc = (x: number, y: number, r: number, ink: string, ry = r): void => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); };
  const rays = (x: number, y: number, r: number, n: number, ink: string): void => { g.fillStyle = ink; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, (i / n) * TAU, ((i + 0.5) / n) * TAU); g.fill(); } };
  const bulbs = (w: number, h: number, gap: number, ink: string): void => { const m = 16; for (let x = m; x <= w - m; x += (w - 2 * m) / Math.round((w - 2 * m) / gap)) for (const y of [m, h - m]) disc(x, y, 7, ink); for (let y = m; y <= h - m; y += (h - 2 * m) / Math.round((h - 2 * m) / gap)) for (const x of [m, w - m]) disc(x, y, 7, ink); };
  // things to eat
  const ball = (x: number, y: number, r: number): void => { disc(x, y, r, '#8a3f0c'); disc(x - r * 0.08, y - r * 0.1, r * 0.88, '#d9812a'); g.fillStyle = '#4a1405'; g.beginPath(); g.arc(x, y - r * 0.12, r * 0.8, Math.PI, 0); g.quadraticCurveTo(x + r * 0.4, y + r * 0.5, x, y + r * 0.12); g.quadraticCurveTo(x - r * 0.5, y + r * 0.5, x - r * 0.8, y - r * 0.12); g.fill(); g.strokeStyle = '#fff3c4'; g.lineWidth = r * 0.1; g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(x + (i % 2 ? 0.45 : -0.45) * r, y - r * 0.65 + i * r * 0.16); g.stroke(); for (let i = 0; i < 6; i++) disc(x + Math.sin(i * 9) * r * 0.5, y - r * 0.35 + Math.cos(i * 5) * r * 0.25, r * 0.06, '#38b04a'); };
  const bowl = (x: number, y: number, r: number): void => { disc(x, y, r, '#fff', r * 0.4); disc(x, y, r * 0.9, '#c9641a', r * 0.33); g.strokeStyle = '#ffdf8a'; g.lineWidth = r * 0.05; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(x + (i - 3) * r * 0.13, y, r * 0.3, r * 0.14, i, 0, TAU); g.stroke(); } disc(x + r * 0.4, y - r * 0.05, r * 0.2, '#fff', r * 0.14); disc(x + r * 0.4, y - r * 0.05, r * 0.1, '#ff9d1e', r * 0.08); g.fillStyle = '#b3121b'; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x - r * 0.8, y + r, x - r * 0.35, y + r); g.lineTo(x + r * 0.35, y + r); g.quadraticCurveTo(x + r * 0.8, y + r, x + r, y); g.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI); g.fill(); };
  const stick = (x: number, y: number, r: number): void => { g.save(); g.translate(x, y); g.rotate(-0.6); g.fillStyle = '#f0d9a0'; g.fillRect(-r * 0.05, -r * 1.1, r * 0.1, r * 2.4); for (const [k, ink] of [[-0.7, '#c47a1e'], [0, '#a85a12'], [0.7, '#d08a2a']] as [number, string][]) { g.fillStyle = ink; g.beginPath(); g.roundRect(-r * 0.32, k * r - r * 0.3, r * 0.64, r * 0.6, r * 0.2); g.fill(); g.fillStyle = 'rgba(255,230,160,.5)'; for (let i = 0; i < 9; i++) g.fillRect(-r * 0.25 + ((i * 37) % 10) / 20 * r, k * r - r * 0.22 + ((i * 53) % 9) / 20 * r, r * 0.05, r * 0.05); } g.restore(); };
  const eyes = (x: number, y: number, r: number): void => { for (const k of [-1, 1]) { disc(x + k * r, y, r * 0.75, '#fff'); disc(x + k * r * 0.85, y + r * 0.1, r * 0.4, '#111'); disc(x + k * r * 0.75, y - r * 0.1, r * 0.13, '#fff'); } };
  const clip = (s: Sign, f: () => void): void => { g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip(); g.translate(s.x, s.y); f(); g.restore(); };

  // big boards, 1024 x 512
  const big: ((w: number, h: number) => void)[] = [
    (w, h) => { fill(w, h, '#e01212', '#8f0505'); rays(w * 0.2, h * 0.55, 900, 24, 'rgba(255,190,40,.28)'); for (const [x, y, r] of [[150, 300, 105], [290, 350, 95], [215, 180, 88]]) ball(x, y, r); say('月蛸屋', w * 0.66, h * 0.4, w * 0.6, 235, '#fff35c', SANS, 900, '#3a0000', 26); say('外カリッ 中とろり 八個入', w * 0.66, h * 0.82, w * 0.58, 62, '#fff'); bulbs(w, h, 60, '#ffe9a8'); },
    (w, h) => { fill(w, h, '#ffb400', '#ff5a00'); rays(w * 0.8, h * 0.5, 900, 28, 'rgba(255,255,255,.2)'); stick(w * 0.83, h * 0.52, 150); say('宵闇', w * 0.35, h * 0.3, w * 0.5, 190, '#b00010', MINCHO, 800, '#fff', 22); say('串かつ', w * 0.35, h * 0.71, w * 0.62, 210, '#fff', SANS, 900, '#8a0010', 26); },
    (w, h) => { fill(w, h, '#12060a', '#40060e'); g.strokeStyle = '#ff3a1e'; g.lineWidth = 9; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w / 2, h * 1.35, 420 + i * 60, Math.PI, 0); g.stroke(); } say('紅鈴飯店', w / 2, h * 0.42, w * 0.86, 230, '#ffcf3a', MINCHO, 800, '#c00', 14); say('点心 と 夜の茶', w / 2, h * 0.8, w * 0.7, 70, '#ff8a5a', MINCHO); },
    (w, h) => { fill(w, h, '#fff7de', '#ffe3a0'); bowl(w * 0.22, h * 0.45, 165); say('ひと晩煮込み', w * 0.68, h * 0.22, w * 0.55, 80, '#222'); say('雲丸らーめん', w * 0.68, h * 0.55, w * 0.58, 180, '#d40f14', SANS, 900); say('朝五時まで 二階も席あり', w * 0.68, h * 0.84, w * 0.55, 54, '#222'); },
    (w, h) => { fill(w, h, '#2a0050', '#ff1f6a', '#ffb23a'); for (let i = 0; i < 40; i++) disc((i * 347) % w, (i * 193) % (h * 0.6), 2 + (i % 4), '#fff'); disc(w * 0.82, h * 0.42, 120, '#ffe45a'); disc(w * 0.78, h * 0.36, 110, '#a8145e'); say('星屑ボウル', w * 0.42, h * 0.42, w * 0.74, 190, '#fff', ROUND, 800, '#ff2f8a', 18); say('24レーン 深夜営業', w * 0.42, h * 0.8, w * 0.6, 66, '#fff'); },
    (w, h) => { fill(w, h, '#003a78', '#00a0c8'); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 10; for (let y = 60; y < h; y += 70) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / 60 + y) * 14); g.stroke(); } disc(w * 0.2, h * 0.52, 150, '#ffd76a', 135); disc(w * 0.2, h * 0.66, 120, '#fff6dc', 80); eyes(w * 0.2, h * 0.42, 46); disc(w * 0.2, h * 0.58, 20, '#d85a3a'); say('ふぐ処', w * 0.66, h * 0.3, w * 0.5, 130, '#fff', MINCHO); say('まんまる亭', w * 0.66, h * 0.66, w * 0.6, 180, '#ffef6a', SANS, 900, '#00264f', 20); },
    (w, h) => { fill(w, h, '#0c0c10', '#1c1406'); g.strokeStyle = '#ffc24a'; g.lineWidth = 8; g.strokeRect(34, 34, w - 68, h - 68); say('黄金湯', w / 2, h * 0.4, w * 0.8, 240, '#ffd873', MINCHO, 800); say('川風サウナ 露天 朝風呂', w / 2, h * 0.79, w * 0.72, 68, '#ff9a4a'); },
    (w, h) => { fill(w, h, '#ff4a1a', '#c4000a'); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#ffd23a' : '#ff8a1a'; g.beginPath(); const x = 60 + i * 115; g.moveTo(x - 80, h); g.quadraticCurveTo(x - 60, h * 0.7, x, h * 0.5 - (i % 3) * 30); g.quadraticCurveTo(x + 70, h * 0.75, x + 80, h); g.fill(); } say('火の輪焼肉', w / 2, h * 0.36, w * 0.88, 210, '#fff', SANS, 900, '#5a0000', 26); say('食べ放題 二時間 飲み物つき', w / 2, h * 0.82, w * 0.8, 72, '#3a0000', SANS, 900, '#ffe9a0', 12); },
  ];
  const boards = big.map((f, i) => { const s = { x: (i % 2) * 1024, y: (i >> 1) * 512, w: 1024, h: 512 }; clip(s, () => f(1024, 512)); return s; });

  // hanging signs, 128 x 512
  const hang: [string, string, string, string?][] = [['たこ焼き月蛸', '#e81414', '#fff36a'], ['串かつ宵闇', '#ffc400', '#a00010'], ['お好み焼き', '#fff4d8', '#d01010'], ['居酒屋みずかげ', '#140a06', '#ffae3a', MINCHO], ['ふぐ料理', '#0a4aa0', '#ffffff', MINCHO], ['黄金湯', '#1a1206', '#ffd873', MINCHO], ['ラーメン雲丸', '#ffffff', '#d40f14'], ['火の輪焼肉', '#c4000a', '#ffffff'], ['回転寿司', '#ffffff', '#0a3a8a', MINCHO], ['カラオケ夜光', '#ff2a7a', '#ffffff', ROUND], ['喫茶こもれび', '#4a1c0c', '#ffe0a8', MINCHO], ['占いの館', '#4a1080', '#ffd0ff', MINCHO], ['金魚酒場', '#ff5a1a', '#ffffff', ROUND], ['うどんこより', '#fdf6e0', '#222222', MINCHO], ['焼き鳥とり灯', '#7a0a06', '#ffd76a'], ['お好み焼雲丸', '#f07800', '#ffffff'], ['二階へどうぞ', '#ffe14a', '#1a1a1a'], ['餃子ほし屋', '#0c7a3c', '#fff36a'], ['酒と肴', '#0c0c0e', '#ff4a3a', MINCHO], ['くすり川辺', '#ffffff', '#e0101a'], ['大衆演芸場', '#ffd34a', '#c00012', MINCHO], ['古着ねこみち', '#18a0b8', '#ffffff', ROUND], ['立ち飲み', '#b80a10', '#fff1c4'], ['うなぎ川灯', '#2a1206', '#ffc04a', MINCHO], ['千灯横丁', '#d8000c', '#ffffff', MINCHO], ['明石焼', '#ffa81a', '#5a1404'], ['ホテル水鏡', '#241048', '#ffd6f4'], ['射的と輪投げ', '#ff7a00', '#ffffff', ROUND], ['かき氷', '#dff6ff', '#0a5ac0', ROUND], ['質屋えびす坂', '#ffd400', '#101010'], ['天ぷら', '#fff8e8', '#b86a00', MINCHO], ['営業中', '#e00010', '#ffffff']];
  const tall = hang.map(([t, back, ink, face], i) => { const s = { x: (i % 16) * 128, y: 2048 + (i >> 4) * 512, w: 128, h: 512 }; clip(s, () => { fill(128, 512, back); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(8, 8, 112, 496); down(t, 64, 26, 486, 96, ink, face ?? SANS); }); return s; });

  // ground floors, 512 x 256 (7.2 m x 3.6 m): name board, lit room behind glass or a counter, cloth over the door, menus
  const front: [string, string, string, number][] = [['月蛸屋', '#d80f10', '#fff36a', 0], ['宵闇串かつ', '#ff9d00', '#8a0008', 1], ['雲丸らーめん', '#fff1cf', '#c80c12', 2], ['居酒屋みずかげ', '#2a1408', '#ffc060', 3], ['おみやげ千灯', '#e8231a', '#ffffff', 4], ['お好み焼き雲丸', '#b80c0c', '#ffffff', 0], ['金魚酒場', '#ff6a1a', '#ffffff', 3], ['くすり川辺', '#ffffff', '#e0101a', 4]];
  const shops = front.map(([name, back, ink, kind], i) => {
    const s = { x: (i % 4) * 512, y: 3072 + (i >> 2) * 256, w: 512, h: 256 };
    clip(s, () => {
      fill(512, 256, '#2a1408', '#1a0d06');
      const f = g.createLinearGradient(0, 70, 0, 256); f.addColorStop(0, '#ffe2a6'); f.addColorStop(0.6, '#e89a4a'); f.addColorStop(1, '#7a3a14'); g.fillStyle = f; g.fillRect(10, 70, 492, 176);
      if (kind === 4) for (let y = 0; y < 4; y++) for (let x = 0; x < 30; x++) { const q = Math.floor(x / 3) * 5 + y * 3 + i, tall = 20 + (q * 7) % 9; g.fillStyle = `hsl(${[8, 28, 42, 12, 200, 48, 350, 110][q % 8]} ${35 + (q * 11) % 40}% ${32 + (x * 7 + y * 13) % 22}%)`; g.fillRect(16 + x * 16, 112 - tall + y * 38, 13, tall); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(18 + x * 16, 116 - tall + y * 38, 9, 5); if (!x) { g.fillStyle = '#4a240c'; g.fillRect(12, 112 + y * 38, 490, 6); g.fillStyle = '#ffe9b0'; for (let z = 0; z < 10; z++) g.fillRect(26 + z * 48, 113 + y * 38, 18, 5); } }
      else { for (let x = 0; x < 9; x++) { g.fillStyle = x % 2 ? '#5a2208' : '#3a1606'; g.fillRect(24 + x * 54, 96 + (x * 17) % 14, 32, 46); } for (let x = 0; x < 11; x++) { g.fillStyle = x % 3 ? '#fff4d0' : '#c81a10'; g.fillRect(22 + x * 44, 76, 30, 42); g.fillStyle = '#3a1206'; for (let k = 0; k < 4; k++) g.fillRect(34 + x * 44, 82 + k * 9, 6, 6); } }
      if (kind === 0 || kind === 1) { g.fillStyle = '#c81410'; g.fillRect(10, 176, 492, 70); for (let x = 0; x < 8; x++) (kind ? stick : ball)(46 + x * 60, 160, kind ? 18 : 20); say(kind ? '揚げたて 一本百二十円' : '焼きたて 八個 六百円', 256, 212, 440, 40, '#fff'); }
      if (kind === 2) for (let x = 0; x < 5; x++) bowl(60 + x * 98, 196, 34);
      if (kind === 3) { g.fillStyle = back === '#2a1408' ? '#1c3a7a' : '#d83a10'; for (let x = 0; x < 5; x++) g.fillRect(160 + x * 40, 70, 37, 86); [...'酒処'].forEach((l, k) => say(l, 218 + k * 80, 114, 60, 54, '#fff', MINCHO)); }
      // lamps under the ceiling, dark corners and floor: a room, not a poster
      for (let x = 0; x < 4; x++) { const q = g.createRadialGradient(70 + x * 124, 74, 4, 70 + x * 124, 84, 74); q.addColorStop(0, 'rgba(255,244,214,.95)'); q.addColorStop(0.25, 'rgba(255,214,140,.35)'); q.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = q; g.fillRect(0, 66, 512, 120); }
      const dim = g.createLinearGradient(0, 66, 0, 256); dim.addColorStop(0, 'rgba(20,6,0,0)'); dim.addColorStop(0.45, 'rgba(20,6,0,.18)'); dim.addColorStop(1, 'rgba(14,4,0,.72)'); g.fillStyle = dim; g.fillRect(0, 66, 512, 190);
      for (const x of [0, 252]) { const e = g.createLinearGradient(x, 0, x + 256, 0); e.addColorStop(0, 'rgba(14,4,0,.6)'); e.addColorStop(0.22, 'rgba(14,4,0,0)'); e.addColorStop(0.78, 'rgba(14,4,0,0)'); e.addColorStop(1, 'rgba(14,4,0,.6)'); g.fillStyle = e; g.fillRect(x, 66, 256, 190); }
      g.fillStyle = '#2a1206'; for (const x of [4, 252, 502]) g.fillRect(x, 66, 7, 190);
      g.fillStyle = back; g.fillRect(0, 0, 512, 66); say(name, 256, 35, 420, 54, ink, kind === 3 ? MINCHO : SANS, 900);
    }); return s;
  });

  // small square signs, 256 x 256
  const little: (() => void)[] = [
    () => { fill(256, 256, '#ffd400'); disc(128, 128, 104, '#d80f10'); ball(128, 128, 74); },
    () => { fill(256, 256, '#c00a10'); say('福', 128, 134, 220, 190, '#ffd76a', MINCHO); },
    () => { fill(256, 256, '#fff8e4'); bowl(128, 104, 92); say('雲丸', 128, 226, 160, 42, '#c80c12'); },
    () => { fill(256, 256, '#12060a'); g.strokeStyle = '#ff4a2a'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.stroke(); say('酒', 128, 134, 180, 140, '#ffb03a', MINCHO); },
    () => { fill(256, 256, '#0a56b8', '#0a2a6a'); disc(128, 140, 88, '#ffd76a', 80); disc(128, 172, 70, '#fff6dc', 44); eyes(128, 112, 30); },
    () => { fill(256, 256, '#ff7a00'); stick(128, 128, 84); },
    () => { fill(256, 256, '#e01212'); say('大入', 128, 134, 220, 116, '#fff', MINCHO); },
    () => { fill(256, 256, '#ff2a7a', '#7a10a0'); say('夜光', 128, 104, 210, 100, '#fff', ROUND); say('カラオケ', 128, 196, 200, 50, '#ffef6a', ROUND); },
  ];
  const small = little.map((f, i) => { const s = { x: i * 256, y: 3584, w: 256, h: 256 }; clip(s, f); return s; });
  // over both ends of the arcade, 2048 x 256
  const gate = { x: 0, y: 3840, w: 2048, h: 256 };
  clip(gate, () => { fill(2048, 256, '#d4000c', '#8a0006'); g.strokeStyle = '#ffcf4a'; g.lineWidth = 12; g.strokeRect(18, 18, 2012, 220); say('千灯筋商店街', 1024, 136, 1300, 190, '#fff', MINCHO, 800, '#5a0000', 18); for (const x of [190, 1858]) { rays(x, 128, 86, 12, '#ffcf4a'); disc(x, 128, 50, '#fff'); say('灯', x, 132, 80, 66, '#d4000c', MINCHO); } });

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 8; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter;
  return { texture, boards, tall, shops, small, gate };
}

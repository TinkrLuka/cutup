import * as THREE from 'three/webgpu';
import type { Sign } from './signs.ts';

// The sign sheet of the winding places. All place names are made up.

const W = 2048, H = 1024;
const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif';
/** where each picture sits in the sheet: known without drawing anything */
export const BOARD = {
  green: [{ x: 0, y: 0, w: 512, h: 256 }, { x: 512, y: 0, w: 512, h: 256 }] as Sign[],
  warn: { x: 1024, y: 0, w: 512, h: 256 } as Sign,
  limit: { x: 1536, y: 0, w: 256, h: 256 } as Sign,
  led: [{ x: 0, y: 256, w: 1024, h: 192 }, { x: 1024, y: 256, w: 1024, h: 192 }] as Sign[],
  /** fronts of the drinks machines */
  drinks: [{ x: 160, y: 448, w: 256, h: 304 }, { x: 416, y: 448, w: 256, h: 304 }] as Sign[],
  /** painted on the road, white on black */
  paint: { x: 0, y: 448, w: 160, h: 576 } as Sign,
};
export const cut = (s: Sign): [number, number, number, number] => [(s.x + 1) / W, (s.y + 1) / H, (s.w - 2) / W, (s.h - 2) / H];

let sheet: THREE.Texture | null = null;
export function windingSigns(): THREE.Texture {
  if (sheet) return sheet;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (t: string, x: number, y: number, most: number, size: number, weight = 700): void => { g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(t).width; if (w > most) g.font = `${weight} ${size * most / w}px ${FONT}`; g.fillText(t, x, y); };
  const on = (s: Sign, f: (w: number, h: number) => void): void => { g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip(); g.translate(s.x, s.y); f(s.w, s.h); g.restore(); };
  const arrow = (x: number, y: number, turn: number): void => { g.save(); g.translate(x, y); g.rotate(turn); g.beginPath(); g.moveTo(-7, 26); g.lineTo(7, 26); g.lineTo(7, -4); g.lineTo(22, -4); g.lineTo(0, -28); g.lineTo(-22, -4); g.lineTo(-7, -4); g.fill(); g.restore(); };
  const names: [string, string, string, string][] = [['月見坂', 'Tsukimizaka', '灯町', 'Akarimachi'], ['夜凪橋', 'Yonagibashi', '環状線', 'Loop Line']];
  BOARD.green.forEach((s, i) => on(s, (w, h) => {
    const [a, b, c1, d] = names[i]; g.fillStyle = '#0a6b45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.roundRect(9, 9, w - 18, h - 18, 18); g.stroke(); g.fillStyle = '#fff';
    fit(a, w * 0.3, h * 0.33, w * 0.46, 84); fit(b, w * 0.3, h * 0.6, w * 0.44, 30, 500); fit(c1, w * 0.77, h * 0.33, w * 0.36, 64); fit(d, w * 0.77, h * 0.6, w * 0.34, 26, 500); arrow(w * 0.3, h * 0.83, i ? 0.7 : -0.7); arrow(w * 0.77, h * 0.83, i ? -0.7 : 0.7);
  }));
  on(BOARD.warn, (w, h) => {
    g.fillStyle = '#ffc400'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 16); g.stroke(); g.fillStyle = '#111';
    g.lineWidth = 20; g.lineJoin = 'round'; g.beginPath(); g.moveTo(74, 214); g.lineTo(74, 160); g.lineTo(140, 128); g.lineTo(140, 84); g.stroke(); g.beginPath(); g.moveTo(108, 92); g.lineTo(172, 92); g.lineTo(140, 40); g.fill();
    fit('急カーブ', w * 0.66, h * 0.38, w * 0.56, 90, 800); fit('連続 注意', w * 0.66, h * 0.73, w * 0.5, 58, 800);
  });
  on(BOARD.limit, (w, h) => { g.fillStyle = '#c01818'; g.beginPath(); g.arc(w / 2, h / 2, 124, 0, 7); g.fill(); g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(w / 2, h / 2, 94, 0, 7); g.fill(); g.fillStyle = '#12307e'; fit('60', w / 2, h * 0.53, 150, 130, 800); });
  [['この先 急カーブ', '#ffa526'], ['速度落とせ', '#ff5a30']].forEach(([t, ink], i) => on(BOARD.led[i], (w, h) => {
    g.fillStyle = '#060504'; g.fillRect(0, 0, w, h); g.fillStyle = ink; fit(t, w / 2, h * 0.52, w * 0.9, 132, 700);
    g.fillStyle = 'rgba(6,5,4,.55)'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); // rows of single lamps
  }));
  BOARD.drinks.forEach((s, i) => on(s, (w, h) => {
    g.fillStyle = i ? '#f6e9d0' : '#e4f1f6'; g.fillRect(0, 0, w, h); g.fillStyle = i ? '#b3181e' : '#0b5f9e'; g.fillRect(0, 0, w, 46); g.fillStyle = '#fff'; fit(i ? 'あったか茶屋' : 'みずいろ飲料', w / 2, 25, w * 0.86, 30, 800);
    const cans = ['#c8202a', '#1c7a3d', '#e8b21a', '#2a3f9a', '#5a2f1a', '#f2f2f2', '#de6a1f', '#4aa5c4'];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 7; q++) { const x = 14 + q * 33, y = 58 + r * 66; g.fillStyle = cans[(q * 3 + r * 5 + i) % 8]; g.beginPath(); g.roundRect(x, y, 24, 44, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 3, y + 14, 18, 9); g.fillStyle = r === 2 ? '#d8262c' : '#1d6fc0'; g.fillRect(x + 2, y + 49, 20, 7); }
    g.fillStyle = '#20242a'; g.fillRect(14, 260, w - 28, 34);
  }));
  on(BOARD.paint, (w, h) => { g.fillStyle = '#fff'; [...'急カーブ'].forEach((l, i) => { g.save(); g.translate(w / 2, (i + 0.5) * h / 4); if (l === 'ー') g.rotate(Math.PI / 2); g.font = `800 132px ${FONT}`; g.fillText(l, 0, 6); g.restore(); }); });
  sheet = new THREE.CanvasTexture(c); sheet.colorSpace = THREE.SRGBColorSpace; sheet.flipY = false; sheet.anisotropy = 8; sheet.generateMipmaps = true; sheet.minFilter = THREE.LinearMipmapLinearFilter;
  return sheet;
}

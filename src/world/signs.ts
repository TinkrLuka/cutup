import * as THREE from 'three/webgpu';

// Every sign and advert in the Tokyo map. All shop names are made up.

export interface Sign { x: number; y: number; w: number; h: number }
const SIZE = 2048;
const FONT = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", sans-serif';
const MINCHO = '"Hiragino Mincho ProN", "Yu Mincho", serif';

export interface SignSheet { texture: THREE.Texture; wide: Sign[]; tall: Sign[]; green: Sign[] }

export function signs(): SignSheet {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, SIZE, SIZE);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (t: string, x: number, y: number, most: number, size: number, weight = 800, face = FONT): void => { g.font = `${weight} ${size}px ${face}`; const w = g.measureText(t).width; if (w > most) g.font = `${weight} ${size * most / w}px ${face}`; g.fillText(t, x, y); };
  const down = (t: string, x: number, y: number, h: number, size: number, weight = 800, face = FONT): void => { const each = Math.min(size * 1.08, h / t.length); g.font = `${weight} ${each / 1.08}px ${face}`; [...t].forEach((l, i) => { g.save(); g.translate(x, y + (i - (t.length - 1) / 2) * each); if (l === 'ー') g.rotate(Math.PI / 2); g.fillText(l, 0, 0); g.restore(); }); };
  const clip = (s: Sign, f: () => void): void => { g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip(); g.translate(s.x, s.y); f(); g.restore(); };
  const wide: Sign[] = [], tall: Sign[] = [], green: Sign[] = [];

  // rooftop boards, 512 x 256
  const boards: ((w: number, h: number) => void)[] = [
    (w, h) => { const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, '#0b2f7a'); f.addColorStop(1, '#0a1230'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; fit('青凪ホテル', w / 2, h * 0.42, w * 0.8, 92, 600, MINCHO); g.fillStyle = '#e8c46a'; fit('HOTEL AONAGI', w / 2, h * 0.76, w * 0.6, 34, 500); },
    (w, h) => { g.fillStyle = '#d81e1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff200'; fit('月見屋ラーメン', w / 2, h * 0.4, w * 0.9, 90); g.fillStyle = '#fff'; fit('深夜三時まで営業', w / 2, h * 0.78, w * 0.8, 44, 700); },
    (w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#0a7d4a'; g.fillRect(0, h * 0.7, w, h * 0.3); fit('みどり丘歯科', w / 2, h * 0.36, w * 0.88, 86); g.fillStyle = '#fff'; fit('土日も診療  7F', w / 2, h * 0.85, w * 0.7, 40, 700); },
    (w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#ff8a2a'); f.addColorStop(1, '#e02a5a'); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; fit('ツバメ住建', w * 0.5, h * 0.4, w * 0.8, 92); fit('借りる・買う・貸す', w / 2, h * 0.78, w * 0.76, 40, 700); },
    (w, h) => { g.fillStyle = '#101014'; g.fillRect(0, 0, w, h); g.fillStyle = '#6fe0ff'; g.beginPath(); g.arc(w * 0.2, h / 2, h * 0.3, 0, 7); g.fill(); g.fillStyle = '#101014'; g.beginPath(); g.arc(w * 0.25, h * 0.44, h * 0.26, 0, 7); g.fill(); g.fillStyle = '#fff'; fit('夜光時計', w * 0.64, h * 0.42, w * 0.56, 80, 600, MINCHO); fit('YAKOH', w * 0.64, h * 0.76, w * 0.3, 34, 400); },
    (w, h) => { g.fillStyle = '#ffe14a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; fit('カラオケ', w * 0.5, h * 0.33, w * 0.8, 96); g.fillStyle = '#d4145a'; fit('ほしぞら', w * 0.5, h * 0.74, w * 0.7, 90); },
    (w, h) => { g.fillStyle = '#e9eef2'; g.fillRect(0, 0, w, h); const f = g.createRadialGradient(w * 0.78, h * 0.5, 10, w * 0.78, h * 0.5, h * 0.6); f.addColorStop(0, '#fff'); f.addColorStop(0.5, '#9fd0f2'); f.addColorStop(1, '#e9eef2'); g.fillStyle = f; g.fillRect(w * 0.5, 0, w * 0.5, h); g.fillStyle = '#1a3f7a'; fit('みなと信用組合', w * 0.42, h * 0.5, w * 0.72, 70); },
    (w, h) => { g.fillStyle = '#04120c'; g.fillRect(0, 0, w, h); g.fillStyle = '#3cff9a'; fit('駐車場 24h', w / 2, h * 0.36, w * 0.86, 84); g.fillStyle = '#ff5a3a'; fit('空車あり', w / 2, h * 0.76, w * 0.6, 66); },
  ];
  boards.forEach((f, i) => { const s = { x: (i % 4) * 512, y: Math.floor(i / 4) * 256, w: 512, h: 256 }; wide.push(s); clip(s, () => f(512, 256)); });

  // signs hanging on house fronts, 128 x 512
  const hang: [string, string, string, string?][] = [['居酒屋とんぼ', '#fff6e0', '#a01515'], ['カラオケ', '#ff2f6d', '#ffffff'], ['麻雀東風荘', '#0f6b3a', '#ffffff'], ['ひかり整体', '#ffffff', '#1160b0'], ['薬くすり', '#ffffff', '#d01818'], ['酒場よなが', '#1b1208', '#ffb347', MINCHO], ['ホテル青凪', '#12265e', '#ffffff'], ['焼肉三代目', '#c4161c', '#ffe86a'], ['質かわせみ', '#ffd400', '#101010'], ['喫茶ゆうべ', '#3a1d10', '#ffd9a0', MINCHO], ['学習塾まなび', '#0b8fc4', '#ffffff'], ['貸会議室', '#f5f5f5', '#333333'], ['占い三日月', '#3b1568', '#ffc8ff', MINCHO], ['寿司さざなみ', '#ffffff', '#14306a', MINCHO], ['コインランドリー', '#bfeaff', '#0a4f8a'], ['ビリヤード', '#0c0c0c', '#46ff8e']];
  hang.forEach(([t, back, ink, face], i) => { const s = { x: i * 128, y: 512, w: 128, h: 512 }; tall.push(s); clip(s, () => { g.fillStyle = back; g.fillRect(0, 0, 128, 512); g.strokeStyle = ink; g.globalAlpha = 0.5; g.lineWidth = 4; g.strokeRect(7, 7, 114, 498); g.globalAlpha = 1; g.fillStyle = ink; down(t, 64, 256, 460, 96, 800, face ?? FONT); }); });

  // overhead road signs, 1024 x 512: white on green
  const road: ((w: number, h: number) => void)[] = [
    (w, h) => { g.fillStyle = '#fff'; fit('渋谷', w * 0.33, h * 0.36, w * 0.5, 170, 700); fit('用賀', w * 0.75, h * 0.36, w * 0.4, 120, 700); fit('Shibuya', w * 0.33, h * 0.6, w * 0.5, 60, 500); fit('Yoga', w * 0.75, h * 0.6, w * 0.4, 52, 500); arrow(w * 0.33, h * 0.83); arrow(w * 0.75, h * 0.83); },
    (w, h) => { g.fillStyle = '#fff'; fit('出口', w * 0.17, h * 0.2, w * 0.3, 76, 700); fit('池尻', w * 0.5, h * 0.42, w * 0.6, 170, 700); fit('Ikejiri', w * 0.5, h * 0.66, w * 0.5, 60, 500); fit('800m', w * 0.8, h * 0.2, w * 0.3, 76, 700); arrow(w * 0.5, h * 0.86); },
  ];
  const arrow = (x: number, y: number): void => { g.beginPath(); g.moveTo(x - 13, y - 44); g.lineTo(x + 13, y - 44); g.lineTo(x + 13, y + 4); g.lineTo(x + 42, y + 4); g.lineTo(x, y + 46); g.lineTo(x - 42, y + 4); g.lineTo(x - 13, y + 4); g.fill(); };
  road.forEach((f, i) => { const s = { x: i * 1024, y: 1024, w: 1024, h: 512 }; green.push(s); clip(s, () => { g.fillStyle = '#0a6b45'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.roundRect(16, 16, 992, 480, 34); g.stroke(); f(1024, 512); }); });

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.anisotropy = 8; texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter;
  return { texture, wide, tall, green };
}
/** corners of a sign in the sheet */
export const spot = (s: Sign): [number, number, number, number] => [(s.x + 1) / SIZE, (s.y + 1) / SIZE, (s.w - 2) / SIZE, (s.h - 2) / SIZE];

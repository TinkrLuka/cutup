import * as THREE from 'three/webgpu';
import { Fn, texture, uv } from 'three/tsl';
import { carLight, hazed, lampLight, roadNormal, roadPlace, type N } from './night.ts';
import { CROSSING, NAMES, NO_ENTRY, NO_PARKING, ONE_WAY, PLACE, SPEED } from './roadSignShape.ts';

// The painted plates of the road signs. Where they stand is in roadSignShape.ts.

const SIZE = 2048, BLUE = '#0b3f9c', RED = '#c4141c';
function sheet(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d')!, FONT = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const say = (t: string, x: number, y: number, most: number, size: number, ink = '#fff', weight = 700, face = FONT): void => { g.fillStyle = ink; g.font = `${weight} ${size}px ${face}`; const w = g.measureText(t).width; if (w > most) g.font = `${weight} ${size * most / w}px ${face}`; g.fillText(t, x, y); };
  const disc = (x: number, r: number, ink: string): void => { g.fillStyle = ink; g.beginPath(); g.arc(x, 128, r, 0, 7); g.fill(); }, X = (i: number): number => i * 256 + 128;
  g.fillStyle = RED; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(26, 34); g.lineTo(230, 34); g.lineTo(128, 212); g.closePath(); g.stroke(); say('止まれ', 128, 78, 150, 50); say('STOP', 128, 122, 90, 30);
  ['30', '40', '50'].forEach((t, i) => { disc(X(SPEED + i), 128, RED); disc(X(SPEED + i), 100, '#f3f3f0'); say(t, X(SPEED + i), 136, 150, 132, '#0b2f86', 700, 'Helvetica, Arial, sans-serif'); });
  { const x = X(NO_PARKING); disc(x, 128, RED); disc(x, 102, '#0d47a8'); g.strokeStyle = RED; g.lineWidth = 26; g.beginPath(); g.moveTo(x - 74, 54); g.lineTo(x + 74, 202); g.stroke(); }
  { const x = X(NO_ENTRY); disc(x, 128, '#f3f3f0'); disc(x, 122, RED); g.fillStyle = '#f3f3f0'; g.fillRect(x - 84, 106, 168, 44); }
  { const x = ONE_WAY * 256; g.fillStyle = BLUE; g.fillRect(x, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + 128, 18); g.lineTo(x + 222, 118); g.lineTo(x + 166, 118); g.lineTo(x + 166, 238); g.lineTo(x + 90, 238); g.lineTo(x + 90, 118); g.lineTo(x + 34, 118); g.fill(); }
  { const x = CROSSING * 256; g.fillStyle = BLUE; g.fillRect(x, 0, 256, 256); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + 128, 18); g.lineTo(x + 240, 226); g.lineTo(x + 16, 226); g.fill(); g.fillStyle = '#12161c'; g.beginPath(); g.arc(x + 130, 88, 13, 0, 7); g.fill(); g.lineCap = 'round'; g.strokeStyle = '#12161c'; g.lineWidth = 17; g.beginPath(); g.moveTo(x + 128, 112); g.lineTo(x + 124, 152); g.lineTo(x + 146, 200); g.moveTo(x + 124, 152); g.lineTo(x + 100, 198); g.stroke(); g.lineWidth = 11; g.beginPath(); g.moveTo(x + 100, 140); g.lineTo(x + 126, 116); g.lineTo(x + 154, 142); g.stroke(); for (let i = 0; i < 6; i++) g.fillRect(x + 40 + i * 31, 210, 18, 9); }
  // the boards: which ways lead on. 1 left, 2 straight, 4 right
  for (let w = 1; w < 8; w++) {
    const i = w - 1, x = (i % 4) * 512, y = 256 + (i >> 2) * 512; g.save(); g.translate(x, y); g.fillStyle = BLUE; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(13, 13, 486, 486); g.lineCap = 'butt'; g.lineWidth = 34; const head = (X1: number, Y1: number, a: number): void => { g.save(); g.translate(X1, Y1); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -46); g.lineTo(42, 14); g.lineTo(-42, 14); g.fill(); g.restore(); };
    g.beginPath(); g.moveTo(256, 470); g.lineTo(256, w & 2 ? 214 : 306); g.stroke(); if (w & 2) head(256, 212, 0); for (const k of [-1, 1]) if (w & (k < 0 ? 1 : 4)) { g.beginPath(); g.moveTo(256, 306); g.lineTo(256 + k * 150, 306); g.stroke(); head(256 + k * 150, 306, k * Math.PI / 2); } if (!(w & 2)) { g.fillStyle = '#fff'; g.fillRect(239, 289, 34, 34); } g.restore();
  }
  NAMES.forEach((n, i) => { const w = SIZE / 7, x = (i % 7) * w, y = 1280 + Math.floor(i / 7) * 190; g.fillStyle = BLUE; g.fillRect(x, y, w, 190); const [jp, en] = PLACE[n]; say(jp, x + w / 2, y + 74, w - 24, 122); say(en, x + w / 2, y + 162, w - 24, 58, '#fff', 600, 'Helvetica, Arial, sans-serif'); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
/** Sheet metal with a foil that throws light back: bright in your own headlamps, readable under street lamps. */
export function roadSignLook(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial(), pic = sheet();
  m.colorNode = Fn(() => { const at: N = roadPlace().toVar(), c: N = (texture(pic, uv()) as N).rgb, cars: N = carLight(at, roadNormal()).toVar(); return hazed(c.mul(lampLight(at, roadNormal()).mul(0.8).add(cars.xyz.mul(1.2)).add(0.2))); })() as N;
  return m;
}


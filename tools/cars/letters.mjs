// The writing on your car without anybody's brand: same place, size, colour and kind of letters, but the name of this game.
// node tools/cars/letters.mjs <folder of pictures>
import { writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { root } from './browser.mjs';
const { chromium } = await import(`${root}node_modules/playwright-core/index.mjs`), to = process.argv[2];
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage();
const made = await p.evaluate(() => {
  const F = 'Superclarendon, "Rockwell", serif', out = {};
  const sheet = (n, w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g); out[n] = c.toDataURL('image/png'); };
  /** a word stretched to exactly this box */
  const word = (g, t, x, y, w, h, colour, font = `bold 200px ${F}`) => { g.save(); g.font = font; g.fillStyle = colour; const m = g.measureText(t), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight; g.translate(x, y); g.scale(w / (l + r), h / (a + d)); g.fillText(t, l, a); g.restore(); };
  const slant = (g, x0, x1) => { g.fillStyle = '#ecedf0'; g.beginPath(); g.moveTo(x0, 18); g.lineTo(x0 + 130, 18); g.lineTo(x1 + 130, 115); g.lineTo(x1, 115); g.fill(); };
  sheet('banner', 2048, 130, (g) => { for (const x of [64, 260, 456]) slant(g, x, x + 147); for (const x of [1464, 1660, 1856]) slant(g, x, x - 147); word(g, 'CutUp', 712, 18, 624, 97, '#ecedf0'); });
  sheet('seat', 512, 192, (g) => { word(g, 'CutUp', 46, 12, 422, 88, '#dcdce0'); word(g, 'After Midnight', 48, 125, 416, 27, '#c9c9ce'); });
  sheet('spoke', 1024, 256, (g) => { word(g, 'CutUp', 22, 47, 760, 137, '#1d1e22'); g.strokeStyle = '#1d1e22'; g.lineWidth = 6; g.beginPath(); g.moveTo(562, 252); g.lineTo(1000, 52); g.stroke(); });
  sheet('bumper', 1024, 190, (g) => word(g, 'CutUp', 18, 12, 988, 168, '#939a98'));
  sheet('badge', 208, 288, (g) => { g.fillStyle = '#ccced2'; g.fillRect(0, 0, 208, 288); g.fillStyle = '#101114'; g.beginPath(); g.roundRect(14, 14, 181, 260, 32); g.fill(); word(g, 'C', 52, 36, 104, 108, '#e8e9ed'); word(g, 'U', 44, 146, 120, 108, '#e8e9ed'); });
  sheet('nos', 512, 768, (g) => { g.fillStyle = '#ec5a10'; g.fillRect(0, 0, 512, 768); word(g, 'N2O', 84, 92, 350, 206, '#f4f4f4', 'bold 200px Helvetica'); g.fillStyle = '#101113'; g.beginPath(); g.roundRect(90, 400, 332, 368, 30); g.fill(); g.fillStyle = '#7c7d80'; for (let i = 0; i < 9; i++) g.fillRect(130, 449 + i * 32, i % 3 ? 240 : 170, 8); });
  return out;
});
for (const [n, d] of Object.entries(made)) writeFileSync(`${to}/mine-${n}.png`, Buffer.from(d.split(',')[1], 'base64'));
for (const n of ['banner', 'seat', 'spoke', 'badge', 'nos']) if (existsSync(`${to}/mine-${n}.webp`)) unlinkSync(`${to}/mine-${n}.webp`);
await b.close();

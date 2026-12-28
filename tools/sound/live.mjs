// Hidden check that the sound starts in a real browser and costs nothing on the game's own thread.
// Needs `npx vite build` first. Silent.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const server = await preview({ preview: { port: 5880, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 900, height: 560 } }), log = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 300)); }); page.on('pageerror', (e) => log.push(String(e).slice(0, 300)));
await page.goto('http://127.0.0.1:5880/?test'); await page.waitForFunction(() => window.cutup, null, { timeout: 60000 });
await page.keyboard.down('KeyW'); await page.waitForTimeout(1500);
console.log(JSON.stringify(await page.evaluate(async () => {
  const c = window.cutup;
  const gears = new Set(), seen = []; const end = performance.now() + 9000; let cost = 0, n = 0; const u = c.sound.update.bind(c.sound); c.sound.update = (...a) => { const t = performance.now(); u(...a); cost += performance.now() - t; n++; };
  while (performance.now() < end) { gears.add(c.car.gear); seen.push(c.car.boost); await new Promise((r) => setTimeout(r, 100)); }
  c.sound.play('hit', 0.8); c.sound.play('whoosh', 0.8, 1, 30, 2); await new Promise((r) => setTimeout(r, 500));
  return { state: c.sound.state, gears: [...gears], mph: Math.round(c.car.speed * 2.237), boost: Math.max(...seen).toFixed(2), msPerPicture: (cost / n).toFixed(3) };
})));
console.log(log.length ? log.join('\n') : 'console clean');
await browser.close(); await server.close(); process.exit(0);

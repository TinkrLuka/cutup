// Your car from the front quarter while it drives, in a hidden Chrome. DIST=folder of a build, NAME=start of the picture names. node tools/closeup.mjs 200 700 ...
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const spots = process.argv.slice(2).map(Number), name = process.env.NAME ?? 'close', port = 5700 + Math.floor(Math.random() * 90), log = [];
mkdirSync('shots', { recursive: true });
await preview({ build: { outDir: process.env.DIST ?? 'dist' }, preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
page.on('pageerror', (e) => log.push(String(e.stack ?? e).slice(0, 500))); page.on('console', (m) => { if (m.type() === 'error') log.push(m.text().slice(0, 300)); });
try {
  await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&scale=2${process.env.RAIN ? '&rain=1' : ''}`);
  await page.waitForFunction(() => window.cutup, null, { timeout: 60000 });
  await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
  for (const s of spots) {
    await page.evaluate((s) => { const c = window.cutup; clearInterval(window.eyes); c.traffic.setEnabled(false, c.car); c.car.place(c.road, s, 0, 27); c.rig.snap(); window.eyes = setInterval(() => { const p = c.car.pose; c.eye = { at: [p.s + 4.6, p.d + 3, 2.3], to: [p.s - 0.6, p.d, 0.5], fov: 48 }; }, 3); }, s);
    await page.waitForTimeout(1100); await page.screenshot({ path: `shots/${name}-${s}.png` });
  }
  await page.evaluate(() => { clearInterval(window.eyes); window.cutup.eye = null; }); await page.waitForTimeout(300); await page.screenshot({ path: `shots/${name}-chase.png` });
} finally { console.log(name, log.slice(0, 6).join('\n') || 'no page errors'); await browser.close(); process.exit(0); }

// Pictures of an angry driver in a hidden Chrome. Needs `npx vite build` first. node tools/rage.mjs [tokyo|highway]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const map = process.argv[2] ?? 'tokyo', port = 5700 + Math.floor(Math.random() * 90);
mkdirSync('shots', { recursive: true });
const server = await preview({ preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 } }), log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 500)}`));
try {
  await page.goto(`http://127.0.0.1:${port}/?test&map=${map}`);
  await page.waitForFunction(() => window.cutup, null, { timeout: 60000 });
  // where: metres ahead, metres across. hurt: damage so far
  const pose = (ds, dd, hurt, how) => page.evaluate(([ds, dd, hurt, how]) => {
    const c = window.cutup, t = c.traffic, me = c.car.pose;
    if (how === 'start') { c.car.place(c.road, me.s + 40, 0, 22); t.setEnabled(true, c.car); c.rig.snap(); }
    window.clearInterval(window.hold);
    let i = 0; while (t.kind[i] === 1 || t.halfLen[i] > 2.5 || !t.live[i]) i++;
    if (how === 'start') { t.enrage(i, 3); window.who = i; } i = window.who;
    t.hurt[i] = hurt;
    window.hold = setInterval(() => { if (how === 'free') return; t.s[i] = t.ps[i] = me.s + ds; t.d[i] = t.pd[i] = me.d + dd; t.speed[i] = c.car.u; t.rage[i] = 60; t.level[i] = window.level ?? 3; for (let j = 0; j < t.live.length; j++) if (j !== i && Math.abs(t.s[j] - me.s) < 25) t.live[j] = 0; }, 4);
  }, [ds, dd, hurt, how]);
  const shot = (n) => page.screenshot({ path: `shots/rage-${map}-${n}.png` });
  await page.keyboard.press('h'); await page.keyboard.down('w');
  await pose(9, 3, 0, 'start'); await page.waitForTimeout(900); await shot('ahead');
  for (const l of [1, 2]) { await page.evaluate((l) => { window.level = l; }, l); await page.waitForTimeout(300); await shot('ahead-' + l); }
  await page.evaluate(() => { window.level = 3; });
  await pose(-9, 1.5, 0, 'hold'); await page.evaluate(() => { const c = window.cutup; window.chase = setInterval(() => { const s = c.car.pose.s; c.eye = { at: [s + 5, 2.5, 1.7], to: [s - 9, 1, 0.8], fov: 50 }; }, 4); }); await page.waitForTimeout(400); await shot('behind');
  await page.evaluate(() => { clearInterval(window.chase); window.cutup.eye = null; });
  await pose(0.5, -2.9, 0, 'hold'); await page.waitForTimeout(500); await shot('beside');
  // a real shove dents it and swaps in the copy that can bend; then the last one finishes it
  await page.evaluate(() => { const c = window.cutup, t = c.traffic, i = window.who, p = c.model.root.position; clearInterval(window.hold); c.car.scrape = 0; t.s[i] = c.car.pose.s + 6; t.d[i] = c.car.pose.d + 2.6; t.rage[i] = 60; t.wake(i, c.road); c.crash.push(i + 1, c.crash.x[i + 1], 0.5, c.crash.z[i + 1] - 1.5, 3500, 0); });
  await page.waitForTimeout(700); await shot('knocked');
  await page.evaluate(() => { const t = window.cutup.traffic; window.before = { rage: t.rage[window.who], hurt: t.hurt[window.who] }; t.rage[window.who] = 60; t.hurt[window.who] = 1.01; });
  await page.waitForTimeout(250); await shot('dead');
  console.log(await page.evaluate(() => { const t = window.cutup.traffic, i = window.who; return JSON.stringify({ before: window.before, rage: t.rage[i], wreck: t.wreck[i], toast: document.body.innerText.match(/Angry[^\n]*/)?.[0] }); }));
} finally { console.log(log.slice(0, 12).join('\n') || 'no page errors'); await browser.close(); await server.close?.(); process.exit(0); }

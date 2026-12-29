// Where the processor's time goes while driving through a town: OUT=folder of an unminified build TOWN=x node tools/profile-town.mjs x,y,heading [seconds]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 5890 + Math.floor(Math.random() * 90), server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${process.env.TOWN ?? 'shibuya'}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.waitForTimeout(1500);
const [x, y, h] = process.argv[2].split(',').map(Number), secs = Number(process.argv[3] ?? 8);
await page.evaluate(([x, y, h]) => { const c = window.cutup, q = c.road.lane(y - 6000, x, h * Math.PI / 180); c.car.place(c.road, q.s, q.d, 12, q.yaw); c.rig.snap(); }, [x, y, h]); await page.waitForTimeout(3000);
const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); const n0 = await page.evaluate(() => { window.framesSeen = 0; const f = () => { window.framesSeen++; requestAnimationFrame(f); }; requestAnimationFrame(f); return 0; });
await page.waitForTimeout(secs * 1000); const frames = await page.evaluate(() => window.framesSeen), { profile } = await cdp.send('Profiler.stop'), self = new Map(), total = new Map(), at = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); void n0;
for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] / 1000, seen = new Set(); let n = at.get(id); const name = (m) => `${m.callFrame.functionName || '(nameless)'}:${m.callFrame.lineNumber}`; self.set(name(n), (self.get(name(n)) ?? 0) + d); for (let k = id; k !== undefined; k = up.get(k)) { n = at.get(k); if (!seen.has(name(n))) { seen.add(name(n)); total.set(name(n), (total.get(name(n)) ?? 0) + d); } } });
const show = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => `${(v / frames).toFixed(2)} ${n}`).join('\n  '); console.log(process.env.TOWN, frames, 'frames, ms per frame\n own time:\n  ' + show(self, 22) + '\n with everything inside:\n  ' + show(total, 34));
await browser.close(); await server.close?.(); process.exit(0);

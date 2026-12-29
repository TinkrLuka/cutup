// Pictures of the everyday cars standing on a town street: node tools/fleet.mjs   OUT=dist folder
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 5900 + Math.floor(Math.random() * 90), log = [], town = process.env.TOWN ?? 'ginza', [x, y, h] = (process.env.AT ?? '0,0,0').split(',').map(Number);
const server = await preview({ build: { outDir: process.env.OUT ?? 'dist' }, preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 1.5 });
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 2500)}`); }); page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 700)}`));
if (process.env.LOOK) await page.addInitScript(() => { const w = console.warn; let n = 0; console.warn = (...a) => { if (n++ < 2) w(a.join(' ') + '\n' + new Error().stack); }; });
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${town}`); await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
if (process.env.LOOK) console.log(JSON.stringify(await page.evaluate(() => { const out = {}; for (const c of window.cutup.trafficMesh.copies) c.root.traverse((o) => { if (o.isMesh && c.kind > 4 && !o.geometry.getAttribute("extra")) out[c.kind + " " + o.name + " " + o.material.type + o.material.side] = Object.keys(o.geometry.attributes).join(); }); return out; })));
const views = [['rear', 1], ['front', -1], ['far', 1]];
for (const [name, side] of views) {
  await page.evaluate(([x, y, h, side, name]) => { // six cars two by two ahead of the camera, held in place
    const c = window.cutup, a = h * Math.PI / 180, q = c.road.lane(y - 6000, x, a), t = c.traffic; c.car.place(c.road, q.s, q.d, 0, q.yaw); t.setEnabled(true, c.car); clearInterval(window.hold);
    const size = [[2.3475, 0.8475, 1.525], [1.6975, 0.7375, 1.79], [2.18, 0.8475, 1.46]], gap = name === 'far' ? 30 : 0;
    const put = () => { for (let i = 0; i < t.live.length; i++) { if (i > 5) { t.live[i] = 0; continue; } const m = i % 3, f = 12 + gap + Math.floor(i / 2) * 6.5, w = (i % 2 ? 1.6 : -1.6), s = q.s + Math.cos(q.yaw) * f - Math.sin(q.yaw) * w, d = q.d + Math.sin(q.yaw) * f + Math.cos(q.yaw) * w; t.live[i] = 1; t.born[i] = 10 + i; t.kind[i] = 0; t.model[i] = m + 1; t.hot[i] = 0; [t.halfLen[i], t.halfWid[i], t.height[i]] = size[m]; t.s[i] = t.ps[i] = s; t.d[i] = t.pd[i] = d; t.yaw[i] = t.pyaw[i] = q.yaw + (side < 0 ? Math.PI : 0) + 0.25; t.speed[i] = 0; t.wreck[i] = 0; } };
    put(); window.hold = setInterval(put, 2); const at = (f, w) => [q.s + Math.cos(q.yaw) * f - Math.sin(q.yaw) * w, q.d + Math.sin(q.yaw) * f + Math.cos(q.yaw) * w]; c.eye = { at: [...at(6.4, -3.4), 1.7], to: [...at(15 + gap, 0.2), 0.75], fov: name === 'far' ? 16 : 46 };
  }, [x, y, h, side, name]);
  await page.waitForTimeout(1500); await page.screenshot({ path: `shots/fleet-${name}.jpg`, type: 'jpeg', quality: 92 });
}
console.log(log.slice(0, 8).join('\n') || 'no errors'); await browser.close(); await server.close(); process.exit(0);

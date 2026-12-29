// The player's car after different crashes, close up, on either map. Needs `npx vite build` first.
// node tools/dents.mjs [out name] [highway|tokyo] [case ...]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [tag = 'now', map = 'highway', ...only] = process.argv.slice(2);
mkdirSync('shots', { recursive: true });
const port = 5900 + Math.floor(Math.random() * 90);
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 710 }, deviceScaleFactor: 1 });
const log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(m.text().slice(0, 500)); });
page.on('pageerror', (e) => log.push(String(e.stack ?? e).slice(0, 500)));
await page.goto(`http://127.0.0.1:${port}/?test&map=${map}&scale=1.25`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {});
await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
await page.evaluate((map) => {
  const c = window.cutup, { renderer, scene, camera, model, traffic, car, road, effects, crash } = c, loop = renderer.getAnimationLoop();
  renderer.setAnimationLoop(null);
  let now = performance.now() + 1000;
  c.run = async (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; loop(now); if (i % 6 === 5) await new Promise(requestAnimationFrame); } await new Promise(requestAnimationFrame); };
  c.fresh = async () => { traffic.setEnabled(false, car); c.act('KeyR'); car.place(road, map === 'tokyo' ? 2149 : 900, 0, 0); effects.clear(); c.model.glass?.clear(); c.rig.snap(); await c.run(30); };
  /** the same two calls the game makes for a crash. [x, y, z, push x, y, z, strength, spread, slide x, y, z] */
  c.blow = async (list) => {
    for (const [x, y, z, dx, dy, dz, strength, spread = 0.8, sx = 0, sy = 0, sz = 0] of list) {
      const h = { slot: 0, x, y, z, dx, dy, dz, strength, spread, by: -1, sx, sy, sz };
      model.marks?.hit(h, Math.max(1.5, strength * 2), spread, [0.55, 0.56, 0.58]); model.scuff?.(h, strength);
      if (Math.hypot(sx, sy, sz) > 3) for (let k = 0; k < 16; k++) { h.z = z + (sz ? (k / 16) * 3 * Math.sign(-z || 1) : 0); model.marks?.rub(h, 0.05, [0.55, 0.56, 0.58], 0.5, 0.5); model.scuff?.(h, 0.5); }
      model.damage.hit(x, y, z, dx, dy, dz, strength, spread);
      for (let k = 0; k < 40 && model.damage.busy; k++) model.damage.update(20);
      for (let k = 0; k < 6; k++) model.paintMarks?.(renderer);
    }
    for (let i = 0; i < 90; i++) model.damage.swing?.(1 / 60, 0, 1);
    await c.run(150);
    effects.clear(); for (const p of model.damage.parts) if (p.gone) p.object.visible = false; // look at the car, not at what lies around
  };
  c.view = (eye, at, fov) => {
    const V = camera.position.constructor; model.root.updateMatrixWorld(true);
    const e = model.root.localToWorld(new V(...eye)), a = model.root.localToWorld(new V(...at));
    camera.up.set(0, 1, 0); camera.rotation.order = 'XYZ'; camera.position.copy(e); camera.lookAt(a); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); renderer.render(scene, camera);
  };
}, map);
const F = [[-2.6, 1.3, -4.6], [0, 0.45, -1.2], 34], G = [[0.3, 0.85, -5], [0, 0.45, -1.6], 28], R = [[2.8, 1.3, 4.6], [0, 0.55, 1], 34], L = [[-4.6, 1.2, -1], [0, 0.5, -0.2], 40], T = [[-2.6, 2.9, 1.5], [0, 0.9, 0], 40], K = [[-2.1, 0.55, -1.6], [-0.9, 0.35, -1.2], 26];
const CASES = {
  corner: [[[-0.7, 0.5, -2.2, 0.3, 0, 0.95, 8, 0.6]], F, G],
  square: [[[0.1, 0.5, -2.3, 0, 0, 1, 9, 1.2]], F, G],
  wreck: [[[0.1, 0.5, -2.3, 0, 0, 1, 19, 1.4], [0.1, 0.5, -2.3, 0, 0, 1, 12, 1.4]], F, G],
  side: [[[-0.95, 0.5, -1.5, 1, 0, 0, 4, 0.9, 0, 0, 22]], L, K],
  rear: [[[0.5, 0.55, 2.3, -0.1, 0, -1, 9, 1]], R, [[0, 1.1, 5], [0, 0.5, 1.5], 30]],
  rearoff: [[[0.1, 0.5, 2.3, 0, 0, -1, 19, 1.4], [0.1, 0.5, 2.3, 0, 0, -1, 10, 1.4]], R, [[0, 1.1, 5], [0, 0.5, 1.5], 30]],
  roof: [[[-0.3, 1.2, 0.1, 0.1, -1, 0, 7, 1, 3, 0, 14], [0.4, 0.75, -1.2, 0, -1, 0, 5, 1, 3, 0, 14]], T, F],
};
const tiles = [];
for (const [name, [blows, ...eyes]] of Object.entries(CASES)) {
  if (only.length && !only.includes(name)) continue;
  await page.evaluate(() => window.cutup.fresh()); await page.evaluate((b) => window.cutup.blow(b), blows);
  console.log(name, await page.evaluate(() => { const d = window.cutup.model.damage; return JSON.stringify({ bend: +d.deepest.toFixed(2), marks: window.cutup.model.marks?.total, off: d.parts.filter((p) => p.gone).map((p) => p.object.name), hang: d.parts.filter((p) => p.state === 1).map((p) => p.object.name + (p.droops ? ' droops' : '')) }); }));
  for (const [eye, at, fov] of eyes) { await page.evaluate((a) => window.cutup.view(...a), [eye, at, fov]); tiles.push((await page.screenshot({ type: 'jpeg', quality: 90 })).toString('base64')); }
}
const url = await page.evaluate(async (list) => {
  const g = document.createElement('canvas').getContext('2d'), pics = await Promise.all(list.map(async (b) => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b)).blob()))), w = 900, h = Math.round((w * pics[0].height) / pics[0].width);
  const cols = list.length > 4 ? 4 : 2; g.canvas.width = cols * w; g.canvas.height = Math.ceil(pics.length / cols) * h; g.imageSmoothingQuality = 'high';
  pics.forEach((p, i) => g.drawImage(p, (i % cols) * w, Math.floor(i / cols) * h, w - 3, h - 3));
  return g.canvas.toDataURL('image/jpeg', 0.9);
}, tiles);
writeFileSync(`shots/${tag}-dents-${map}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
console.log(log.length ? [...new Set(log)].slice(0, 5).join('\n') : 'console clean');
await browser.close(); await server.close?.(); process.exit(0);

// Who asks for how many draws, per picture (wet road mirror, paint reflection, main): OUT=folder TOWN=x node tools/draws-town.mjs x,y,heading
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 5700 + Math.floor(Math.random() * 90), server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${process.env.TOWN ?? 'shibuya'}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.waitForTimeout(1000);
for (const v of process.argv.slice(2)) console.log(v, await page.evaluate(async ([x, y, h]) => {
  const c = window.cutup, { renderer, scene, tokyo, model } = c, q = c.road.lane(y - 6000, x, h * Math.PI / 180); c.quality.auto = false; c.car.place(c.road, q.s, q.d, 0, q.yaw); c.traffic.setEnabled(true, c.car); c.rig.snap(); await new Promise((r) => setTimeout(r, 3000));
  const stuff = new Map(Object.entries(tokyo.stuff).map(([k, m]) => [m, k])), count = {}, sums = {}; let frames = 0;
  const under = (o, top) => { for (let p = o; p; p = p.parent) if (p === top) return true; return false; };
  const who = (o, m) => under(o, model.root) ? 'YOUR CAR' : c.trafficMesh && under(o, c.trafficMesh.group) ? 'TRAFFIC' : stuff.get(o.material) ?? (o.name || m.name || o.parent?.name || o.type);
  const real = renderer._renderObjectDirect; renderer._renderObjectDirect = function (o, m, ...a) {
    const t = this.getRenderTarget(), pass = !t ? 'screen' : t.isCubeRenderTarget || t.texture?.isCubeTexture ? 'paint' : t === tokyo.mirror.target ? 'mirror' : t === tokyo.main ? 'main' : 'other';
    sums[pass] = (sums[pass] ?? 0) + 1; const k = `${pass} ${who(o, m)}`; count[k] = (count[k] ?? 0) + 1; return real.call(this, o, m, ...a); };
  const n0 = renderer.info.frame ?? 0; await new Promise((r) => { const f = () => { if (++frames < 60) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); void n0; renderer._renderObjectDirect = real;
  const n = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k).map(([a, b]) => `${a} ${(b / frames).toFixed(0)}`).join(', ');
  return `per picture: ${n(sums, 9)}\n  ${n(count, 45)}`;
}, v.split(',').map(Number)));
await browser.close(); await server.close?.(); process.exit(0);

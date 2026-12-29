// What each material of a town costs on the graphics chip: draws the same picture again and again with it left out.
// (the quickest of several tries, so that other programs disturb it less)
// OUT=dist-town TOWN=magome node tools/cost-town.mjs x,y,heading ...
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 5800 + Math.floor(Math.random() * 90), server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${process.env.TOWN ?? 'shibuya'}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.waitForTimeout(900);
for (const v of process.argv.slice(2)) {
  const out = await page.evaluate(async ([x, y, h]) => {
    const c = window.cutup, { renderer, scene, camera, tokyo, road, car } = c, dev = renderer.backend.device.queue; c.traffic.setEnabled(false, car); const q = road.lane(y - 6000, x, h * Math.PI / 180); car.place(road, q.s, q.d, 0, q.yaw); c.rig.snap(); c.quality.auto = false; c.quality.scale = 1.75; renderer.setPixelRatio(1.75);
    window.loopFn ??= renderer.getAnimationLoop?.() ?? null; await new Promise((r) => setTimeout(r, 2500)); renderer.setAnimationLoop(null);
    const meshes = []; scene.traverse((m) => { if (m.isMesh && m.visible) meshes.push(m); }); const stuffOf = (m) => Object.entries(tokyo.stuff).find(([, v]) => v === m.material)?.[0] ?? 'other', groups = {}; for (const m of meshes) (groups[stuffOf(m)] ??= []).push(m);
    const count = Object.entries(groups).map(([k, l]) => `${k} ${l.length}`).sort((a, b) => b.split(' ').pop() - a.split(' ').pop()).slice(0, 14).join(', ');
    const all = () => tokyo.render(renderer, scene, camera, c.notInPaint), burst = async () => { const t = performance.now(); for (let i = 0; i < 8; i++) all(); await dev.onSubmittedWorkDone(); return (performance.now() - t) / 8; }, least = (a) => Math.min(...a);
    const base = [], res = []; for (let i = 0; i < 4; i++) await burst();
    const tests = { mirror: () => { const d = tokyo.mirror.draw; tokyo.mirror.draw = () => {}; return () => { tokyo.mirror.draw = d; }; }, ...Object.fromEntries(Object.entries(groups).map(([k, l]) => [k, () => { l.forEach((m) => { m.visible = false; }); return () => l.forEach((m) => { m.visible = true; }); }])) };
    for (const k in tests) { const d = []; for (let i = 0; i < 3; i++) { base.push(await burst()); const back = tests[k](); all(); await dev.onSubmittedWorkDone(); d.push(await burst()); back(); } res.push([k, least(d)]); }
    renderer.setAnimationLoop(window.loopFn);
    let cpu = 1e9; for (let k = 0; k < 6; k++) { const t = performance.now(); all(); cpu = Math.min(cpu, performance.now() - t); await dev.onSubmittedWorkDone(); }
    return `${count}\n  processor ${cpu.toFixed(1)} ms, ${renderer.info.render.drawCalls} draws | everything ${least(base).toFixed(1)} ms | ` + res.map(([k, v]) => [k, least(base) - v]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
  }, v.split(',').map(Number));
  console.log(v, out);
}
await browser.close(); await server.close?.(); process.exit(0);

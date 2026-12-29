// What each material of a place costs on the graphics chip: draws the same picture again and again with it left out.
// (the quickest of several tries, so that other programs disturb it less)
// OUT=dist-x PART=pass SEED=3 node tools/cost.mjs 600 1480
import { chromium } from 'playwright-core';
import { preview } from 'vite';
const port = 5800 + Math.floor(Math.random() * 90), server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&part=${encodeURIComponent(process.env.PART ?? 'loop')}&seed=${process.env.SEED ?? 3}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }); await page.waitForTimeout(700);
await page.evaluate(() => window.cutup.traffic.setEnabled(false, window.cutup.car));
for (const s of process.argv.slice(2).map(Number)) {
  const out = await page.evaluate(async (s) => {
    const c = window.cutup, { renderer, scene, camera, tokyo } = c, q = renderer.backend.device.queue; c.road.ensure(s + 2400); c.car.place(c.road, s, 0, 0); c.rig.snap(); c.quality.auto = false; c.quality.scale = 1.75; renderer.setPixelRatio(1.75);
    window.loopFn ??= renderer.getAnimationLoop?.() ?? null; await new Promise((r) => setTimeout(r, 5000)); // new road is worked out in the background
    const part = c.road.on(s).part.plan.name, slots = tokyo.pool.slots.filter((q) => q.busy && q.root.visible), all = () => tokyo.render(renderer, scene, camera, c.notInPaint);
    const burst = async () => { const t = performance.now(); for (let i = 0; i < 8; i++) all(); await q.onSubmittedWorkDone(); return (performance.now() - t) / 8; }, least = (a) => Math.min(...a);
    renderer.setAnimationLoop(null); const names = [...new Set(slots.map((m) => m.room.stuff))], res = [], base = [];
    const hide = (list) => { const was = list.map((m) => m.visible); list.forEach((m) => { m.visible = false; }); return () => list.forEach((m, i) => { m.visible = was[i]; }); };
    const tests = Object.fromEntries(names.map((n) => [n, () => hide(slots.filter((m) => m.room.stuff === n).map((m) => m.root))])); tests.mirror = () => { const d = tokyo.mirror.draw; tokyo.mirror.draw = () => {}; return () => { tokyo.mirror.draw = d; }; }; tests.paint = () => { const n = tokyo.cubeFaces; tokyo.cubeFaces = 0; return () => { tokyo.cubeFaces = n; }; };
    for (let i = 0; i < 4; i++) await burst();
    for (const k in tests) { const d = []; for (let i = 0; i < 4; i++) { base.push(await burst()); const back = tests[k](); all(); await q.onSubmittedWorkDone(); const b = await burst(); back(); d.push(b); } res.push([k, least(d)]); }
    renderer.setAnimationLoop(window.loopFn);
    return `${part} at ${s}: everything ${least(base).toFixed(1)} ms | ` + res.map(([k, v]) => [k, least(base) - v]).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
  }, s);
  console.log(out);
}
await browser.close(); await server.close?.(); process.exit(0);

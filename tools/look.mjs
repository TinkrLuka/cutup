// Trackpad view, light on the car and flashing dots, in a hidden Chrome. Needs `npx vite build` first.
// node tools/look.mjs pan 1590 | strip 1590,0,60,0 12 6 | flash 1590,60 ...
// strip: metre, across, mph, degrees sideways; number of pictures; frames between them. Time is stepped by hand, exactly 60 a second.
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [mode = 'pan', ...rest] = process.argv.slice(2);
mkdirSync('shots', { recursive: true });
const port = 5400 + Math.floor(Math.random() * 90);
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 2 });
const log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => log.push(String(e.stack ?? e).slice(0, 500)));
await page.goto(`http://127.0.0.1:${port}/?test&map=${process.env.MAP ?? 'tokyo'}&scale=2${process.env.PART ? '&part=' + process.env.PART : ''}${process.env.AA ? '&aa=' + process.env.AA : ''}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 });
await page.waitForTimeout(500);
await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
await page.evaluate(() => {
  const c = window.cutup, loop = c.renderer.getAnimationLoop(), poll = c.input.poll.bind(c.input), p = { x: 0, z: 0, psi: 0, k: 0 };
  c.quality.auto = false; c.quality.scale = 2; c.renderer.setPixelRatio(2);
  let now = performance.now(), across = 0, turned = 0, speed = 0;
  // keep the car on its line and at its speed, turned sideways if asked
  c.input.poll = () => { poll(); if (!window.hold) return; const me = c.car.pose, v = speed; c.road.at(me.s, p); if (turned) { me.yaw = p.psi + turned; c.car.vx = Math.sin(p.psi) * v; c.car.vz = -Math.cos(p.psi) * v; me.x = p.x + Math.cos(p.psi) * across; me.z = p.z + Math.sin(p.psi) * across; } else { c.road.at(me.s + 5 + v * 0.3, p); const e = Math.atan2(p.x + Math.cos(p.psi) * across - me.x, -(p.z + Math.sin(p.psi) * across - me.z)) - me.yaw; Object.assign(c.input.controls, { steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 3)), throttle: c.car.speed < v ? 0.7 : 0, brake: 0 }); } };
  window.put = (s, d = 0, mph = 0, deg = 0, cars = false) => { across = d; speed = mph / 2.237; turned = deg * Math.PI / 180; window.hold = true; c.traffic.setEnabled(false, c.car); c.car.place(c.road, s, d, speed); if (cars) c.traffic.setEnabled(true, c.car); c.rig.snap(); c.renderer.setAnimationLoop(null); };
  window.steps = async (n) => { for (let i = 0; i < n; i++) { now += 1000 / 60; loop(now); } await c.renderer.backend.device.queue.onSubmittedWorkDone(); };
  window.live = () => { window.hold = false; c.renderer.setAnimationLoop(loop); };
});
const sheet = async (shots, cols, file, wide = 735) => {
  const url = await page.evaluate(async ([shots, cols, wide]) => {
    const im = await Promise.all(shots.map(async ([b, t]) => [await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), t])), hi = Math.round(im[0][0].height / im[0][0].width * wide), cv = document.createElement('canvas'); cv.width = cols * wide; cv.height = Math.ceil(im.length / cols) * hi;
    const g = cv.getContext('2d'); g.font = '18px sans-serif'; g.fillStyle = '#fff'; im.forEach(([m, t], i) => { const x = i % cols * wide, y = Math.floor(i / cols) * hi; g.drawImage(m, x, y, wide, hi); g.fillText(t, x + 8, y + 22); }); return cv.toDataURL('image/png').slice(22);
  }, [shots, cols, wide]);
  writeFileSync(`shots/${file}.png`, Buffer.from(url, 'base64')); console.log(`shots/${file}.png`);
};
const snap = async (clip) => (await page.screenshot({ ...(clip ? { clip } : {}), scale: clip?.full ? 'device' : 'css' })).toString('base64');

if (mode === 'time') {
  // one number to compare two builds: OUT=old, OUT=new
  console.log(await page.evaluate(async (s) => { const c = window.cutup, q = c.renderer.backend.device.queue, res = []; window.put(s); await window.steps(20); for (let i = 0; i < 60; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) c.tokyo.render(c.renderer, c.scene, c.camera, c.notInPaint); await q.onSubmittedWorkDone(); res.push((performance.now() - t) / 10); } res.sort((a, b) => a - b); return `${res[6].toFixed(2)} ms at best, ${res[30].toFixed(2)} usual`; }, Number(rest[0]) || 1590));
} else if (mode === 'pan') {
  for (const a of rest.length ? rest : ['1590']) {
    const [s, d = 0, mph = 0] = a.split(',').map(Number), shots = [];
    await page.evaluate(([s, d, mph]) => { window.put(s, d, mph); window.live(); window.hold = true; window.path = []; const c = window.cutup, was = c.rig.update.bind(c.rig); c.rig.update = (...q) => { was(...q); window.path.push([performance.now(), c.rig.turnX, c.rig.turnY]); }; }, [s, d, mph]);
    await page.mouse.move(700, 400);
    const send = async (dx, dy, n) => { for (let i = 0; i < n; i++) { const k = 0.85 + 0.3 * ((i * 7) % 5) / 4; await page.mouse.wheel(Math.round(dx * k), Math.round(dy * k)); await page.waitForTimeout(12); } };
    const roll = async (dx, dy) => { for (let k = 1; Math.hypot(dx, dy) * k > 0.5; k *= 0.95) { await page.mouse.wheel(Math.round(dx * k), Math.round(dy * k)); await page.waitForTimeout(12); } };
    const keep = async (t) => { await page.evaluate(() => { window.cutup.rig.held = 9; }); await page.waitForTimeout(120); shots.push([await snap(), t]); }; // a picture takes longer than the view waits
    await keep('usual'); await send(-25, 0, 9); await keep('fingers right'); await send(-25, 0, 9); await keep('further'); await send(-25, 0, 12); await keep('front');
    await send(-25, 0, 14); await keep('other side'); await send(0, 40, 20); await keep('low'); await send(0, -40, 30); await keep('high');
    const left = await page.evaluate(() => { window.cutup.rig.held = 0.2; return performance.now(); }); await roll(-40, 0); await page.waitForTimeout(700); shots.push([await snap(), 'fingers off, roll-on over']); // late when the machine is busy
    const r = await page.evaluate((left) => { const p = window.path; let most = 0; for (let i = 1; i < p.length; i++) { const v = Math.abs(p[i][1] - p[i - 1][1]); most = Math.max(most, Math.min(v, Math.PI * 2 - v)); } const home = p.find((q) => q[0] > left && Math.abs(q[1]) < 0.03 && Math.abs(q[2]) < 0.03); return { mostPerPicture: +most.toFixed(3), homeAfterMs: home && Math.round(home[0] - left), scrolled: [scrollX, scrollY, visualViewport.scale], history: history.length }; }, left);
    console.log(a, JSON.stringify(r)); await sheet(shots, 4, `pan-${s}`);
  }
} else if (mode === 'strip') {
  const [s, d = 0, mph = 60, deg = 0, look = 0] = (rest[0] ?? '1590').split(',').map(Number), n = Number(rest[1]) || 12, gap = Number(rest[2]) || 6, shots = [];
  await page.evaluate(async ([s, d, mph, deg, cars]) => { window.put(s, d, mph, deg, cars); await window.steps(40); }, [s, d, mph, deg, !!process.env.CARS]);
  for (let i = 0; i < n; i++) {
    const t = await page.evaluate(async ([gap, look]) => { const c = window.cutup; if (look) { c.rig.turnX = look * Math.PI / 180; c.rig.held = 9; } await window.steps(gap); return `${c.car.pose.s.toFixed(1)} m, lamps every 34 m, last ${((c.car.pose.s - 17) % 34).toFixed(1)} m ago`; }, [gap, look]);
    shots.push([await snap({ x: 385, y: 330, width: 700, height: 440 }), t]);
  }
  await sheet(shots, 3, `strip-${s}${deg ? '-side' : ''}${look ? '-look' + look : ''}`, 700);
} else if (mode === 'flash') {
  // drive at real speed: dots that light up for a single picture and are gone in the next, measured at full sharpness
  for (const a of rest) {
    const [s, mph = 60] = a.split(',').map(Number), shots = [];
    await page.evaluate(async ([s, mph]) => { window.put(s, 0, mph); window.cutup.tokyo.shutter.value = 0; await window.steps(40); }, [s, mph]);
    for (let i = 0; i < 12; i++) { await page.evaluate(() => window.steps(1)); shots.push(await snap({ x: 0, y: 330, width: 1470, height: 420, full: true })); }
    const r = await page.evaluate(async (shots) => {
      const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), L = []; let last;
      for (const b of shots) { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()); g.canvas.width = i.width; g.canvas.height = i.height; g.drawImage(i, 0, 0); last = g.getImageData(0, 0, i.width, i.height); const D = last.data, l = new Uint8Array(D.length / 4); for (let k = 0; k < l.length; k++) l[k] = Math.max(D[k * 4], D[k * 4 + 1], D[k * 4 + 2]); L.push(l); }
      let n = 0, strong = 0; const W = last.width, D = last.data, H = last.height;
      for (let f = 1; f + 1 < L.length; f++) for (let k = 0; k < L[f].length; k++) { const v = L[f][k] - Math.max(L[f - 1][k], L[f + 1][k]); if (v > 25) { n++; D[k * 4] = 255; D[k * 4 + 1] = v > 70 ? 255 : 0; D[k * 4 + 2] = 255; if (v > 70) strong++; } }
      g.putImageData(last, 0, 0); return { map: g.canvas.toDataURL().slice(22), flashesPerPicture: Math.round(n / (L.length - 2)), strong: Math.round(strong / (L.length - 2)), of: W * H };
    }, shots);
    writeFileSync(`shots/flash-${s}.png`, Buffer.from(r.map, 'base64')); delete r.map; console.log(a, JSON.stringify(r));
    const part = await page.evaluate(async (shots) => { const out = []; for (const b of shots) { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob(), 1740, 60, 1200, 760), c = document.createElement('canvas'); c.width = 1200; c.height = 760; c.getContext('2d').drawImage(i, 0, 0); out.push(c.toDataURL().slice(22)); } return out; }, shots.slice(2, 10));
    await sheet(part.map((b, i) => [b, `picture ${i}`]), 4, `drive-${s}`, 600);
  }
}
if (mode === 'beat') {
  // every single picture while passing lamps: how bright are places on the car and on the road beside it, and do they jump?
  const [s, d = 0, mph = 60, deg = 0, look = 0] = (rest[0] ?? '1590').split(',').map(Number), n = Number(rest[1]) || 80, spots = { roof: [650, 485, 170, 40], window: [650, 530, 170, 60], fenderL: [560, 600, 60, 30], fenderR: [850, 600, 60, 30], tail: [640, 650, 190, 40], roadL: [420, 640, 100, 80], roadR: [950, 640, 100, 80] };
  await page.evaluate(async ([s, d, mph, deg, mips, env]) => { const c = window.cutup; if (mips) Object.defineProperty(c.tokyo.cube.texture, 'mipmapsAutoUpdate', { get: () => true, set() {} }); if (env.FACES) c.tokyo.cubeFaces = +env.FACES; if (env.OFF === 'lights') c.tokyo.lights.forEach((l) => { l.color.setRGB = () => l.color; l.color.set(0); }); window.put(s, d, mph, deg, false); await window.steps(40); window.g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); window.rows = []; }, [s, d, mph, deg, !!process.env.MIPS, { FACES: process.env.FACES, OFF: process.env.OFF }]);
  for (let i = 0; i < n; i++) {
    await page.evaluate(async (look) => { const c = window.cutup; if (look) { c.rig.turnX = look * Math.PI / 180; c.rig.held = 9; } await window.steps(1); }, look);
    const shot = await snap({ x: 400, y: 440, width: 670, height: 330 });
    await page.evaluate(async ([b, spots]) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), g = window.g; g.canvas.width = i.width; g.canvas.height = i.height; g.drawImage(i, 0, 0); const row = { s: window.cutup.car.pose.s, face: window.cutup.tokyo.face }; for (const k in spots) { const [x, y, w, h] = spots[k], D = g.getImageData(x - 400, y - 440, w, h).data; let t = 0, top = 0; for (let j = 0; j < D.length; j += 4) { const v = Math.max(D[j], D[j + 1], D[j + 2]); t += v; if (v > 200) top++; } row[k] = t / (D.length / 4); } window.rows.push(row); }, [shot, spots]);
  }
  const rows = await page.evaluate(() => window.rows);
  if (process.env.LIST) console.log(rows.map((r) => `${r.s.toFixed(1)} side ${r.face}: ${r.fenderL.toFixed(0)}`).join(' | '));
  for (const k in spots) {
    const v = rows.map((r) => r[k]), jump = v.slice(1).map((x, i) => Math.abs(x - v[i])).sort((a, b) => a - b), back = v.slice(1, -1).map((x, i) => (x - v[i]) * (v[i + 2] - x) < 0 ? Math.min(Math.abs(x - v[i]), Math.abs(v[i + 2] - x)) : 0);
    console.log(`${k.padEnd(8)} from ${Math.min(...v).toFixed(0)} to ${Math.max(...v).toFixed(0)}, step usual ${jump[jump.length >> 1].toFixed(1)} largest ${jump.at(-1).toFixed(1)}, back and forth ${(back.reduce((a, b) => a + b, 0) / back.length).toFixed(2)} | ${v.filter((_, i) => i % 3 === 0).map((x) => x.toFixed(0)).join(' ')}`);
  }
}
if (mode === 'film') {
  // pictures in a row, exactly as shown while driving: metre, mph. Also how much each part of the picture pumps up and down
  for (const a of rest) {
    const [s, mph = 120, look = 0] = a.split(',').map(Number), shots = [], n = 24;
    await page.evaluate(async ([s, mph]) => { window.put(s, 0, mph); await window.steps(50); }, [s, mph]);
    for (let i = 0; i < n; i++) { await page.evaluate(async (look) => { if (look) { const r = window.cutup.rig; r.turnX = look * Math.PI / 180; r.held = 9; } await window.steps(1); }, look); shots.push(await snap()); }
    const r = await page.evaluate(async (shots) => {
      const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), W = 42, H = 25, F = []; g.canvas.width = W; g.canvas.height = H;
      for (const b of shots) { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob(), { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' }); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, W, H).data; F.push(Float32Array.from({ length: W * H }, (_, k) => Math.max(D[k * 4], D[k * 4 + 1], D[k * 4 + 2]))); }
      // brightness that goes up in one picture and down in the next, or the other way round
      const rows = []; for (let y = 0; y < H; y++) { let line = ''; for (let x = 0; x < W; x++) { let t = 0; for (let f = 1; f + 1 < F.length; f++) { const k = y * W + x, u = F[f][k] - F[f - 1][k], v = F[f][k] - F[f + 1][k]; if (u * v > 0) t += Math.min(Math.abs(u), Math.abs(v)); } const v = t / (F.length - 2); rows.sum = (rows.sum ?? 0) + v; line += v < 1 ? '.' : v < 9.5 ? Math.round(v) : '#'; } rows.push(line); }
      const all = F.map((f) => f.reduce((a, b) => a + b, 0) / f.length); return { map: rows.join('\n'), flicker: +(rows.sum / W / H).toFixed(2), whole: all.map((v) => v.toFixed(1)).join(' ') };
    }, shots);
    console.log(a, 'flicker', r.flicker, '\nwhole picture', r.whole, '\n' + r.map); await sheet(shots.slice(0, 9).map((b, i) => [b, `picture ${i}`]), 3, `film-${process.env.NAME ?? ''}${s}-${mph}${look ? '-look' : ''}`, 735);
  }
}
console.log(log.length ? [...new Set(log)].slice(0, 5).join('\n') : 'console clean');
await browser.close(); await server.close?.(); process.exit(0);

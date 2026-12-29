// Pictures of a town in a hidden Chrome: node tools/town.mjs out x,y,heading[,mph[,seconds]][@x,y,h,x,y,h,angle] ...   OUT=dist folder, TOWN=name
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const [out = 'town', ...rest] = process.argv.slice(2), port = 5800 + Math.floor(Math.random() * 90); mkdirSync('shots', { recursive: true });
const server = await preview({ ...(process.env.OUT ? { build: { outDir: process.env.OUT } } : {}), preview: { port, strictPort: true, open: false }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=metal', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 1470, height: 870 }, deviceScaleFactor: 1.5 }), log = [];
page.on('console', (m) => { if (!['log', 'info'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 600)}`); }); page.on('pageerror', (e) => log.push(`pageerror: ${String(e.stack ?? e).slice(0, 700)}`));
const t0 = Date.now(); await page.goto(`http://127.0.0.1:${port}/?test&map=tokyo&town=${process.env.TOWN ?? 'shibuya'}`);
await page.waitForFunction(() => window.cutup, null, { timeout: 60000 }).catch(() => {}); console.log('ready in', Date.now() - t0, 'ms');
await page.addStyleTag({ content: 'body > *:not(canvas) { display: none !important }' });
if (rest[0] === 'drive') { // drives itself along the lanes: x,y,heading seconds mph
  const [x, y, h] = rest[1].split(',').map(Number), secs = Number(rest[2] ?? 25), mph = Number(rest[3] ?? 38);
  const r = await page.evaluate(async ([x, y, h, secs, mph, alone]) => {
    const c = window.cutup, { sim, car, road, traffic } = c, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); c.quality.auto = false; c.quality.scale = 1.75; c.renderer.setPixelRatio(1.75);
    const q = road.lane(y - 6000, x, h * Math.PI / 180); car.place(road, q.s, q.d, 5, q.yaw); traffic.setEnabled(!alone, car); c.rig.snap();
    let lane = -1, u = 0; const spot = (l, s) => { let i = 1; while (i < l.at.length - 1 && l.at[i] < s) i++; const t = (s - l.at[i - 1]) / (l.at[i] - l.at[i - 1] || 1); return [l.x[i - 1] + (l.x[i] - l.x[i - 1]) * t, l.y[i - 1] + (l.y[i] - l.y[i - 1]) * t]; };
    const step = sim.step.bind(sim), me = { steer: 0, throttle: 0, brake: 0 }; let stuck = 0, swaps = 0, was = road.inTown, lanes = 0;
    sim.step = (i) => {
      if (road.inTown !== was) { was = road.inTown; swaps++; lane = -1; }
      let aim; if (road.inTown) { const L = road.town.net.lanes, m = road.toTown(car.pose.x, car.pose.z);
        if (lane < 0) { let far = 1e9; const yaw = car.pose.yaw - road.town.psi; L.forEach((l, k) => { if (l.turn) return; for (let s = 0; s < l.long; s += 3) { const p = spot(l, s), e = spot(l, s + 1), a = Math.hypot(p[0] - m.x, p[1] - m.y) + 9 * (1 - Math.cos(Math.atan2(e[0] - p[0], e[1] - p[1]) - yaw)); if (a < far) { far = a; lane = k; u = s; } } }); }
        let p = spot(L[lane], u); for (let k = 0; k < 40 && Math.hypot(p[0] - m.x, p[1] - m.y) < 7; k++) { u += 0.5; if (u > L[lane].long) { const n = L[lane].next; if (!n.length) { p = spot(L[lane], u); if (u > L[lane].long + 60) break; continue; } u = 0; lane = n[Math.floor(Math.random() * n.length)]; lanes++; } p = spot(L[lane], u); }
        aim = road.toWorld(p[0], p[1]); } else { const p = road.at(car.pose.s + 9, { x: 0, z: 0, psi: 0, k: 0 }); aim = p; }
      const e = wrap(Math.atan2(aim.x - car.pose.x, -(aim.z - car.pose.z)) - car.pose.yaw), want = mph / 2.237 / (1 + Math.abs(e) * 3); Object.assign(i, { steer: Math.max(-1, Math.min(1, e * 2.4)), throttle: car.speed < want ? 0.7 : 0, brake: car.speed > want + 2 ? 0.5 : 0 }); step(i); car.repair();
      if (car.speed < 0.6) stuck++; else stuck = 0; if (stuck > 700) { stuck = 0; const q = road.inTown ? road.lane(car.pose.s + Math.random() * 60 - 30, car.pose.d + Math.random() * 60 - 30, Math.random() * 6) : null; if (q) { sim.crash.release(0); car.place(road, q.s, q.d, 5, q.yaw); lane = -1; } }
    };
    await new Promise((r) => setTimeout(r, 1200)); const a = [], cpu = []; let last = performance.now(), end = last + secs * 1000; c.probe.n = 0; c.probe.on = true;
    while (performance.now() < end) await new Promise(requestAnimationFrame); c.probe.on = false; for (let i = 0; i < c.probe.n; i++) { a.push(c.probe.dt[i]); cpu.push(c.probe.cpu[i]); } const s = [...a].sort((p, q) => p - q), k = [...cpu].sort((p, q) => p - q);
    return { frames: a.length, mean: a.reduce((p, q) => p + q, 0) / a.length, mid: s[a.length >> 1], worst: s.at(-1), p99: s[Math.floor(a.length * 0.99)], late: a.filter((v) => v > 20).length, cpuMid: k[a.length >> 1], cpu99: k[Math.floor(a.length * 0.99)], hitches: a.map((v, i) => [Math.round(a.slice(0, i).reduce((p, q) => p + q, 0) / 100) / 10, Math.round(v), Math.round(cpu[i])]).filter((q) => q[1] > 40).slice(0, 14).join(' | '), lanes, swaps, cars: traffic.live.reduce((p, q) => p + q, 0), poolLate: c.tokyo.townPool.late };
  }, [x, y, h, secs, mph, !!process.env.ALONE]); console.log(JSON.stringify(r)); await page.screenshot({ path: `shots/${out}-end.jpg`, type: 'jpeg', quality: 88 }); rest.length = 0;
}
let n = 0; for (const a of rest) {
  const [car, eye] = a.split('@'), [x, y, h, mph = 0, wait = 1.2] = car.split(',').map(Number), e = eye?.split(',').map(Number);
  await page.evaluate(([x, y, h, mph, e]) => { const c = window.cutup; c.eye = e ? { at: [e[1] - 6000, e[0], e[2]], to: [e[4] - 6000, e[3], e[5]], fov: e[6] ?? 45 } : null; const q = c.road.lane(y - 6000, x, h * Math.PI / 180 + c.road.town.psi); c.car.place(c.road, q.s, q.d, mph / 2.237, q.yaw); c.traffic.setEnabled(true, c.car); c.rig.snap(); }, [x, y, h, mph, e]);
  await page.waitForTimeout(wait * 1000); await page.screenshot({ path: `shots/${out}-${n++}.jpg`, type: 'jpeg', quality: 90 });
  console.log(a, await page.evaluate(() => { const c = window.cutup, i = c.renderer.info.render; return `cars ${c.traffic.live.reduce((a, b) => a + b, 0)}, draws ${i.drawCalls}, triangles ${i.triangles}`; }));
}
console.log(log.slice(0, 12).join('\n')); await browser.close(); await server.close(); process.exit(0);

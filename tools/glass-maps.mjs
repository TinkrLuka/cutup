// Draws the two crack pictures the RX-7's glass uses, into public/rx7/tex. node tools/glass-maps.mjs
//   glass_web.png    laminated glass and lamp covers: rays and rings around a hit, 2.4 m across
//                    red = crack, green = how far the damage must reach before it shows, blue = piece number
//   glass_cells.png  tempered glass: thousands of small cubes, stretched toward the hit, 1.4 m across
//                    red = crack, green and blue = two random numbers per cube
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
for (const [size, tail] of [[2048, ''], [1024, '_s']]) { // the small ones are for phones
const maps = await page.evaluate((N) => {
  let seed = 20261228;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const TAU = Math.PI * 2;
  const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---- web
  const W = 2.4, S = N / W, mid = N / 2;
  const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighten';
  const ink = (v) => { const k = Math.round(255 * Math.min(1, v)); return `rgb(${k},${k},${k})`; };
  /** a crack in short straight bits, each catching the light differently */
  const crack = (pts, wide, bright) => {
    for (let i = 1; i < pts.length; i++) {
      g.beginPath(); g.moveTo(mid + pts[i - 1][0] * S, mid + pts[i - 1][1] * S); g.lineTo(mid + pts[i][0] * S, mid + pts[i][1] * S);
      const f = 1 - (i / pts.length) * 0.5;
      g.lineWidth = Math.max(0.7, wide * f); g.strokeStyle = ink(bright * (0.35 + 0.65 * rnd()) * f); g.stroke();
    }
  };
  // rays: angle as a function of radius, so rings can end exactly on them
  const RAYS = 34, rays = [];
  for (let i = 0; i < RAYS; i++) {
    const a0 = ((i + (rnd() - 0.5) * 0.8) / RAYS) * TAU, long = rnd() < 0.3 ? 0.9 + rnd() * 0.5 : 0.22 + rnd() * rnd() * 0.75;
    const bend = (rnd() - 0.5) * 0.35, w = [rnd() * 6, rnd() * 6, 9 + rnd() * 14, 25 + rnd() * 30];
    rays.push({ long, at: (r) => a0 + bend * r + 0.018 * Math.sin(w[0] + r * w[2]) + 0.008 * Math.sin(w[1] + r * w[3]) });
  }
  for (const ray of rays) {
    const pts = [];
    for (let r = 0.006; r < ray.long; r += 0.008 + r * 0.05 * (0.5 + rnd())) { const a = ray.at(r) + (rnd() - 0.5) * 0.012; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    crack(pts, 2.2, 1);
    // forks
    for (let k = 0; k < 4; k++) if (rnd() < 0.62) {
      let r = 0.05 + rnd() * ray.long * 0.7, a = ray.at(r), h = a + (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.35), x = Math.cos(a) * r, y = Math.sin(a) * r; const p = [[x, y]];
      for (let n = 0, e = 5 + rnd() * 16; n < e; n++) { const s = 0.008 + rnd() * 0.016; x += Math.cos(h) * s; y += Math.sin(h) * s; h += (rnd() - 0.5) * 0.24; p.push([x, y]); }
      crack(p, 1.5, 0.8);
    }
  }
  // rings: arcs from ray to ray, close together near the hit, broken and rare far out
  for (let r = 0.014, n = 0; r < 0.95; r *= 1.115 + rnd() * 0.075, n++) {
    for (let i = 0; i < RAYS; i++) {
      const A = rays[i], B = rays[(i + 1) % RAYS];
      if (rnd() > 1.02 - smooth(0.1, 0.9, r) * 0.92 || r > Math.max(A.long, B.long)) continue;
      const r0 = r * (0.93 + rnd() * 0.14), r1 = r * (0.93 + rnd() * 0.14); let a = A.at(r0), b = B.at(r1); while (b < a - 1) b += TAU; while (b > a + 5) b -= TAU;
      const pts = [], m = 4 + Math.ceil(r * 14), sag = r * (rnd() - 0.35) * 0.035;
      for (let k = 0; k <= m; k++) { const t = k / m, q = r0 + (r1 - r0) * t + sag * Math.sin(t * Math.PI) + (rnd() - 0.5) * 0.0016, w = a + (b - a) * t; pts.push([Math.cos(w) * q, Math.sin(w) * q]); }
      crack(pts, 1.7, 0.85);
    }
  }
  // long sweeping curves, in pairs, where the sheet folded
  for (let k = 0; k < 9; k++) {
    const r = 0.16 + rnd() * 0.42, a = rnd() * TAU, span = 0.7 + rnd() * 1.5, drift = (rnd() - 0.5) * 0.12;
    for (let d = 0; d < 2 + (rnd() < 0.4); d++) { const pts = []; for (let t = 0; t <= 1; t += 0.03) { const q = r + drift * t + d * (0.006 + rnd() * 0.004) + 0.006 * Math.sin(t * 9 + k), w = a + span * t; pts.push([Math.cos(w) * q, Math.sin(w) * q]); } crack(pts, 1.5, 0.75); }
  }
  // crushed middle: short chips every way, packed at the hit
  for (let k = 0; k < 2600; k++) { const r = 0.085 * Math.pow(rnd(), 0.8), a = rnd() * TAU, h = rnd() * TAU, l = 0.002 + rnd() * 0.008; const x = Math.cos(a) * r, y = Math.sin(a) * r; crack([[x, y], [x + Math.cos(h) * l, y + Math.sin(h) * l]], 1.6, (1 - r / 0.1) * 1.1); }
  // glints: tiny flakes along the cracks
  for (let k = 0; k < 2200; k++) { const ray = rays[(rnd() * RAYS) | 0], r = rnd() * rnd() * ray.long, a = ray.at(r) + (rnd() - 0.5) * 0.14; g.fillStyle = ink(0.5 + rnd() * 0.5); g.beginPath(); g.ellipse(mid + Math.cos(a) * r * S, mid + Math.sin(a) * r * S, 0.8 + rnd() * 1.7, 0.6 + rnd(), rnd() * 3, 0, TAU); g.fill(); }
  const img = g.getImageData(0, 0, N, N), d = img.data;
  // number the pieces between the cracks
  const label = new Uint8Array(N * N), stack = new Int32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (label[i] || d[i * 4] > 70) continue;
    const v = 1 + ((rnd() * 254) | 0); let top = 0; stack[top++] = i; label[i] = v;
    while (top) { const p = stack[--top], x = p % N; for (const q of [p - N, p + N, x ? p - 1 : -1, x < N - 1 ? p + 1 : -1]) if (q >= 0 && q < N * N && !label[q] && d[q * 4] <= 70) { label[q] = v; stack[top++] = q; } }
  }
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const px = (x - mid) / S, py = (y - mid) / S, r = Math.hypot(px, py), a = Math.atan2(py, px);
    // damage runs ahead along some directions and lags along others
    const lag = 1 + 0.22 * Math.sin(a * 3 + 1) + 0.16 * Math.sin(a * 7 + 2.2) + 0.1 * Math.sin(a * 13 + r * 6);
    d[i * 4 + 1] = Math.min(255, (r * lag / 1.7) * 255);
    d[i * 4 + 2] = label[i] || label[i - 1] || label[i - N] || 128;
  }
  g.putImageData(img, 0, 0);

  // ---- cells
  const e = canvas(), h = e.getContext('2d'), im = h.createImageData(N, N), o = im.data;
  const CW = 1.4, M = 176, step = CW / M, sx = new Float32Array(M * M), sy = new Float32Array(M * M), ra = new Uint8Array(M * M), rb = new Uint8Array(M * M);
  for (let i = 0; i < M * M; i++) { sx[i] = ((i % M) + 0.06 + rnd() * 0.88) * step - CW / 2; sy[i] = (((i / M) | 0) + 0.06 + rnd() * 0.88) * step - CW / 2; ra[i] = rnd() * 256; rb[i] = rnd() * 256; }
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const px = ((x + 0.5) / N - 0.5) * CW, py = ((y + 0.5) / N - 0.5) * CW, r = Math.hypot(px, py) + 1e-6, ux = px / r, uy = py / r;
    const long = 1 - 0.62 * (1 - smooth(0.12, 0.6, r)) * smooth(0.0, 0.03, r); // near the hit the pieces are long splinters pointing at it
    const gx = Math.floor((px + CW / 2) / step), gy = Math.floor((py + CW / 2) / step);
    let f1 = 9, f2 = 9, id = 0;
    for (let v = gy - 3; v <= gy + 3; v++) for (let u = gx - 3; u <= gx + 3; u++) {
      const q = ((v + M) % M) * M + ((u + M) % M);
      if (u < 0 || v < 0 || u >= M || v >= M) continue;
      const ax = sx[q] - px, ay = sy[q] - py, al = (ax * ux + ay * uy) * long, ac = ax * uy - ay * ux, k = Math.sqrt(al * al + ac * ac);
      if (k < f1) { f2 = f1; f1 = k; id = q; } else if (k < f2) f2 = k;
    }
    const gap = (f2 - f1) * 1000, fat = 0.35 + (ra[id] / 255) * 0.75;
    o[i * 4] = 255 * (1 - smooth(fat * 0.5, fat + 0.9, gap)); o[i * 4 + 1] = ra[id]; o[i * 4 + 2] = rb[id]; o[i * 4 + 3] = 255;
  }
  h.putImageData(im, 0, 0);
  return [c.toDataURL('image/png'), e.toDataURL('image/png')];
}, size);
['glass_web', 'glass_cells'].forEach((n, i) => { const b = Buffer.from(maps[i].split(',')[1], 'base64'); writeFileSync(new URL(`../public/rx7/tex/${n}${tail}.png`, import.meta.url), b); console.log(n + tail, (b.length / 1e6).toFixed(1), 'MB'); });
}
await browser.close();

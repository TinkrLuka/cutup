// Draws the two crack pictures the RX-7's glass uses, into public/rx7/tex. node tools/glass-maps.mjs
//   glass_web.png    laminated glass and lamp covers: rays and rings around a hit, 2.4 m across
//                    red = crack, green = how far the damage must reach before it shows, blue = piece number
//   glass_cells.png  tempered glass: thousands of small cubes, stretched toward the hit, 1 m across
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
      g.lineWidth = Math.max(0.55, wide * f); g.strokeStyle = ink(bright * (0.35 + 0.65 * rnd()) * f); g.stroke();
    }
  };
  const px = N / 2048;
  // rays: few, thin, nearly straight, at uneven angles. A third cross the whole windshield, most stop early.
  const RAYS = 27, rays = [];
  for (let i = 0; i < RAYS; i++) {
    const a0 = ((i + (rnd() - 0.5) * 1.5) / RAYS) * TAU, long = rnd() < 0.36 ? 0.75 + rnd() * 0.7 : 0.12 + rnd() * rnd() * 0.6;
    const bend = (rnd() - 0.5) * 0.3, w = [rnd() * 6, 4 + rnd() * 7], from = rnd() < 0.45 ? 0.004 : 0.03 + rnd() * 0.12;
    rays.push({ long, from, a0, at: (r) => a0 + bend * r + 0.01 * Math.sin(w[0] + r * w[1]) });
  }
  rays.sort((p, q) => p.a0 - q.a0);
  const line = (ray, from, to, off, wide, bright) => {
    const pts = [];
    for (let r = from; r < to; r += 0.006 + r * 0.035 * (0.5 + rnd())) { const a = ray.at(r) + off / Math.max(0.02, r) + (rnd() - 0.5) * 0.004; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    crack(pts, wide, bright);
  };
  for (const ray of rays) {
    line(ray, ray.from, ray.long, 0, 1.5 * px, 1);
    if (rnd() < 0.3) line(ray, ray.from + 0.02 + rnd() * 0.1, ray.long * (0.4 + rnd() * 0.5), 0.0035 + rnd() * 0.004, 1 * px, 0.7); // the second sheet of glass cracks beside the first
    if (rnd() < 0.5) { // a fork that runs off and dies
      const r = Math.max(ray.from, ray.long * (0.2 + rnd() * 0.5)); let a = ray.at(r), h = a + (rnd() < 0.5 ? -1 : 1) * (0.2 + rnd() * 0.45), x = Math.cos(a) * r, y = Math.sin(a) * r; const p = [[x, y]], turn = (rnd() - 0.5) * 0.05;
      for (let n = 0, e = 5 + rnd() * 26; n < e; n++) { const q = 0.007 + rnd() * 0.012; x += Math.cos(h) * q; y += Math.sin(h) * q; h += turn + (rnd() - 0.5) * 0.05; p.push([x, y]); }
      crack(p, 1.2 * px, 0.8);
    }
  }
  // curved cracks between rays: they start on one, bow outward and stop at another. Crowded on one side, missing on the other.
  const side = rnd() * TAU;
  for (let k = 0; k < 330; k++) {
    const r = 0.026 + Math.pow(rnd(), 2.1) * 0.6, i = (rnd() * RAYS) | 0, A = rays[i];
    const lean = 0.5 + 0.5 * Math.cos(A.a0 - side);
    if (rnd() > 0.12 + 0.88 * lean * lean + (r < 0.075 ? 0.6 : 0) || r > A.long) continue;
    const span = 1 + ((rnd() * rnd() * 3.4) | 0), B = rays[(i + span) % RAYS];
    let a = A.at(r), r1 = r * (0.82 + rnd() * 0.36), b = B.at(r1); while (b < a) b += TAU; if (b - a > 1.7) continue;
    if (rnd() < 0.3) b = a + (b - a) * (0.3 + rnd() * 0.6); // some give up on the way
    const pts = [], m = 5 + Math.ceil(r * (b - a) * 90), bow = r * (rnd() - 0.2) * 0.1;
    for (let n = 0; n <= m; n++) { const t = n / m, q = r + (r1 - r) * t + bow * Math.sin(t * Math.PI) + (rnd() - 0.5) * 0.0012, w = a + (b - a) * t; pts.push([Math.cos(w) * q, Math.sin(w) * q]); }
    crack(pts, 1.35 * px, 0.9);
  }
  // chips flaked off along the cracks, thick near the hit
  for (let k = 0; k < 900; k++) { const ray = rays[(rnd() * RAYS) | 0], r = 0.02 + rnd() * rnd() * rnd() * ray.long, a = ray.at(r) + (rnd() - 0.5) * 0.02 / Math.max(0.05, r), z = (0.7 + rnd() * rnd() * 3.2) * px; g.fillStyle = ink(0.45 + rnd() * 0.55); g.save(); g.translate(mid + Math.cos(a) * r * S, mid + Math.sin(a) * r * S); g.rotate(rnd() * 6); g.beginPath(); g.moveTo(-z, -z * 0.5); g.lineTo(z, -z * 0.2); g.lineTo(z * 0.2, z * 0.7); g.fill(); g.restore(); }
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
  const CW = 1, M = 170, step = CW / M, sx = new Float32Array(M * M), sy = new Float32Array(M * M), ra = new Uint8Array(M * M), rb = new Uint8Array(M * M);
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
    const gap = (f2 - f1) * 1000, fat = 0.2 + (ra[id] / 255) * 0.5;
    o[i * 4] = 255 * (1 - smooth(fat * 0.5, fat + 0.75, gap)); o[i * 4 + 1] = ra[id]; o[i * 4 + 2] = rb[id]; o[i * 4 + 3] = 255;
  }
  h.putImageData(im, 0, 0);
  return [c.toDataURL('image/png'), e.toDataURL('image/png')];
}, size);
['glass_web', 'glass_cells'].forEach((n, i) => { const b = Buffer.from(maps[i].split(',')[1], 'base64'); writeFileSync(new URL(`../public/rx7/tex/${n}${tail}.png`, import.meta.url), b); console.log(n + tail, (b.length / 1e6).toFixed(1), 'MB'); });
}
await browser.close();

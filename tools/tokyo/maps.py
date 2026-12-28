"""Surface pictures for the Tokyo map, made from numbers only. All of them repeat without a seam.
Run: "$(ls /Applications/Blender.app/Contents/Resources/*/python/bin/python3* | head -1)" tools/tokyo/maps.py"""
import numpy as np, struct, zlib, os
OUT = os.path.join(os.path.dirname(__file__), '../../public/tokyo/')
N = 1024
rng = np.random.default_rng(5)

def png(name, a):
    a = a.copy(); a[..., 3] = .25 + .75 * np.clip(a[..., 3], 0, 1) # a fully clear pixel would lose its colour in the browser
    a = np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8); h, w, c = a.shape
    raw = b''.join(b'\0' + a[y].tobytes() for y in range(h))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    open(OUT + name, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, {1: 0, 3: 2, 4: 6}[c], 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))

def smooth(x): return x * x * (3 - 2 * x)
Y, X = np.mgrid[0:N, 0:N] / N
def noise(fx, fy=None, seed=0):
    fy = fy or fx; g = np.random.default_rng(seed).random((fy, fx))
    x, y = X * fx, Y * fy; i, j = x.astype(int), y.astype(int); u, v = smooth(x - i), smooth(y - j)
    a, b, c, d = g[j % fy, i % fx], g[j % fy, (i + 1) % fx], g[(j + 1) % fy, i % fx], g[(j + 1) % fy, (i + 1) % fx]
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v
def fbm(fx, fy=None, o=5, seed=0, gain=.5):
    fy = fy or fx; s = 0; t = 0; a = 1
    for k in range(o): s = s + a * noise(fx << k, fy << k, seed * 31 + k); t += a; a *= gain
    return s / t
def norm(a): lo, hi = np.percentile(a, [1, 99]); return np.clip((a - lo) / (hi - lo), 0, 1)
def cells(n, seed, wx=0, wy=0):
    """nearest and second nearest random point, its id, on a repeating grid"""
    r = np.random.default_rng(seed); px, py, idn = r.random((n, n)), r.random((n, n)), r.random((n, n))
    x, y = (X + wx) * n, (Y + wy) * n; i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    d1 = np.full((N, N), 9.); d2 = d1.copy(); who = np.zeros((N, N))
    for b in (-1, 0, 1):
        for a in (-1, 0, 1):
            ii, jj = (i + a) % n, (j + b) % n
            d = np.hypot(i + a + px[jj, ii] - x, j + b + py[jj, ii] - y)
            new = d < d1; d2 = np.where(new, d1, np.minimum(d2, d)); who = np.where(new, idn[jj, ii], who); d1 = np.where(new, d, d1)
    return d1, d2, who
def slope(h, k): return (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k

# 1. Asphalt, 1.2 m wide: stones of three sizes sunk in tar. red/green = tilt, blue = height, alpha = stone shade
H = np.zeros((N, N)); tone = np.full((N, N), .32)
for n, seed, top, share in ((230, 1, .55, .9), (130, 2, .8, .75), (82, 3, 1., .6)):
    d1, d2, who = cells(n, seed, (noise(64, seed=seed) - .5) * .006, (noise(64, seed=seed + 9) - .5) * .006)
    edge = np.clip((d2 - d1) * 2.6, 0, 1); lump = smooth(edge) ** .6 * (top * (.62 + .38 * ((who * 7) % 1))) * (who < share)
    up = lump > H; H = np.where(up, lump, H); tone = np.where(up, .35 + .6 * ((who * 13) % 1) ** 1.6, tone)
H = H * (.86 + .14 * fbm(24, seed=4)) + .05 * fbm(200, o=2, seed=6)
sx, sy = slope(H, 1.5); ln = np.sqrt(sx * sx + sy * sy + 1)
png('asphalt.png', np.dstack([sx / ln * .5 + .5, sy / ln * .5 + .5, norm(H), tone]))

# 2. Wear, 9 m wide: red = cracks, green and blue = two big soft noises, alpha = fine smudges
w1, w2 = (fbm(6, seed=11) - .5) * .09, (fbm(6, seed=12) - .5) * .09
j1, j2 = (fbm(60, o=3, seed=13) - .5) * .012, (fbm(60, o=3, seed=14) - .5) * .012
crack = np.zeros((N, N))
for n, s, wide, lo in ((3, 21, .010, .50), (9, 22, .016, .60), (24, 23, .03, .68)):
    d1, d2, _ = cells(n, s, w1 + j1, w2 + j2); line = np.clip(1 - (d2 - d1) / (wide * (.5 + fbm(40, seed=s))), 0, 1)
    crack = np.maximum(crack, line * smooth(np.clip((fbm(4, o=3, seed=s + 5) - lo) * 14 + .5, 0, 1)))
png('wear.png', np.dstack([crack, norm(fbm(3, o=7, seed=31)), norm(fbm(5, o=7, seed=32)), norm(fbm(24, o=5, seed=33, gain=.7))]))

# 3. Concrete, 4 m wide: red = blotches, green = rain streaks, blue = pits, alpha = long scrapes
streak = norm(fbm(90, 2, o=4, seed=41)) * norm(fbm(9, 2, o=4, seed=42))
d1, _, who = cells(70, 43); pit = np.clip(1 - d1 / (.05 + .16 * who ** 4), 0, 1) * (who > .72)
scrape = np.zeros((N, N))
for k in range(170):
    y0, x0, ln, th, dr = rng.random(), rng.random(), rng.uniform(.05, .5), rng.uniform(.6, 3.2) / N, rng.normal(0, .02)
    u = ((X - x0) % 1) / ln; dy = (Y - y0 - dr * u + .5) % 1 - .5
    scrape = np.maximum(scrape, np.clip(1.4 - np.abs(dy) / th, 0, 1) * (u < 1) * np.sin(np.clip(u, 0, 1) * 3.14) ** .5 * rng.uniform(.3, 1))
scrape *= .35 + .65 * norm(fbm(80, o=3, seed=44))
png('concrete.png', np.dstack([norm(fbm(4, o=8, seed=45, gain=.6)), norm(streak), np.clip(pit + .25 * norm(fbm(170, o=2, seed=46)), 0, 1), scrape]))

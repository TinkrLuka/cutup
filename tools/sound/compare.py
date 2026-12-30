#!/usr/bin/env python3
"""Compares the words and boxes both games drew (tools/sound/screens.sh). python3 tools/sound/compare.py <folder> [sharpness]"""
import json, os, re, sys
d = sys.argv[1]; k = float(sys.argv[2]) if len(sys.argv) > 2 else 2; bad = 0; worst = [0, 0, 0, 0]
def colour(c):
    n = [float(x) for x in re.findall(r'[\d.]+', c)]; return [*n[:3], n[3] * 255 if len(n) > 3 else 255]
def hexa(h): return [int(h[i:i + 2], 16) for i in (0, 2, 4, 6)]
def join(words):  # the browser keeps some lines in pieces, the engine draws the speed digit by digit
    out = []
    for w in words:
        l = out[-1] if out else None
        if l and l[2] == w[2] and l[4] == w[4] == 64: l[0] += w[0]; l[3] = w[1] + w[3] - l[1]
        else: out.append(list(w))
    return out
for name in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/screens/check/states.json'))):
    web = json.load(open(f'{d}/web/{name}.json')); own = json.load(open(f'{d}/own/{name}.json')); miss = []
    if name == 'loading': web['words'] = web['words'][:1]; web['boxes'] = web['boxes'][:2]; own = [o for o in own if o[0] == 'word' and 'Loading' in o[1] or o[0] == 'box' and o[3] < 460 and o[4] != 260]
    mine = join([[o[1], *o[2:7], o[6]] for o in own if o[0] == 'word']); left = list(mine)
    fps = [w for w in web['words'] if w[2] == 13 and w[1] < 200]; web['words'] = [w for w in web['words'] if w not in fps]
    left = [m for m in left if 'ms worst' not in m[0]]
    for w in web['words']:
        # the browser lists words that are scrolled out of a list as well
        hit = min((m for m in left if m[0].strip() == w[0]), key=lambda m: abs(m[1] - w[1]) + abs(m[2] - w[2]), default=None)
        if not hit: miss.append(('no word', w[0], [round(v, 1) for v in w[1:4]])); continue
        left.remove(hit); off = [abs(hit[1] - w[1]), abs(hit[2] - w[2]), abs(hit[3] - w[3]) if w[6] != '64px' else 0]; c = max(abs(a - b) for a, b in zip(hexa(hit[6])[:3], colour(w[5])))
        for i in range(3): worst[i] = max(worst[i], off[i])
        worst[3] = max(worst[3], c)
        if max(off) > 0.6 or c > 1.5: miss.append(('word', w[0], [round(v, 2) for v in w[1:4]], [round(v, 2) for v in hit[1:4]], c))
    miss += [('extra word', m[0], m[1:3]) for m in left]
    boxes = [o for o in own if o[0] == 'box']
    for b in web['boxes']:
        if b[5].startswith('rgb(') and b[0] == 'S' and b[3] == 26: continue  # colour dots
        hit = next((o for o in boxes if max(abs(o[i + 2] - b[i + 1]) for i in range(4)) < 0.6 and max(abs(x - y) for x, y in zip(hexa(o[6]), colour(b[5]))) < 1.6), None)
        if not hit: miss.append(('no box', b[0], [round(v, 2) for v in b[1:5]], b[5]))
    print(f'{name:16} {len(web["words"])} words, {len(web["boxes"])} boxes, {len(miss)} different'); bad += len(miss)
    for m in miss[:8]: print('   ', *m)
print('furthest apart, in page pixels: left %.2f, top %.2f, width %.2f; colour %d of 255' % tuple(worst))

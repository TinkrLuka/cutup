import * as THREE from 'three/webgpu';
import { Fn, abs, attribute, cos, cross, dot, exp, float, floor, fract, fwidth, mix, modelWorldMatrix, normalize, normalWorldGeometry, positionLocal, positionWorld, sin, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4, renderGroup } from 'three/tsl';
import { grime, hash1, hazed, map4, night, type N } from './night.ts';
import { leaves, surface, SURFACE } from './photos.ts';
import { MOON } from './passShape.ts';

// ---- materials ------------------------------------------------------------------------------------------------

const MIST = [0.052, 0.062, 0.084];
/** pale mist that lies where the ground drops away from the road */
const misty = (c: N, deep: N): N => { const p: N = positionWorld.xz, w: N = map4(grime.wear, p.div(170).add(vec2(night.time.mul(0.0022), night.time.mul(0.0013)))).y; return mix(c, vec3(MIST[0], MIST[1], MIST[2]).mul(w.mul(0.7).add(0.65)), deep.mul(smoothstep(0.12, 0.72, w.add(deep.mul(0.35)))).mul(0.86)); };

/** Forest floor, rock where it is steep. glow: baked light, uv.y: how deep under the road. */
export function landMaterial(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  m.colorNode = Fn(() => {
    const p: N = positionWorld, n: N = normalWorldGeometry.toVar(), steep: N = smoothstep(0.84, 0.66, abs(n.y)).toVar();
    const q: N = mix(p.xz, vec2(p.x.add(p.z), p.y.mul(1.3)), steep), a: N = map4(grime.wear, p.xz.div(13)).toVar(), b: N = map4(grime.concrete, q.div(5.5)).toVar(), d: N = map4(grime.asphalt, q.div(2.6)).toVar(), near: N = smoothstep(0.5, 0.06, fwidth(q.x).max(fwidth(q.y)));
    const litter: N = mix(surface(SURFACE.grass, p.xz, 3.1), surface(SURFACE.grass, p.xz.mul(0.71).add(3.7), 3.1), smoothstep(0.4, 0.6, a.w)).mul(mix(vec3(0.5, 0.4, 0.26), vec3(0.44, 0.5, 0.29), smoothstep(0.38, 0.66, a.y))).mul(a.z.mul(0.6).add(0.6));
    const rock: N = mix(surface(SURFACE.stone, q, 7).mul(0.75), mix(vec3(0.15, 0.145, 0.13), vec3(0.24, 0.23, 0.21), b.x), 0.4).mul(b.y.mul(-0.55).add(1)).mul(mix(float(0.85), d.z.mul(0.7).add(0.5), near)), c: N = mix(litter, mix(rock, litter, smoothstep(0.6, 0.85, a.z).mul(0.6)), steep);
    const lies: N = smoothstep(0.5, 0.78, abs(n.y).add(a.y.sub(0.5).mul(0.35))).mul(night.snow), white: N = mix(vec3(0.5, 0.525, 0.57), vec3(0.36, 0.38, 0.42), a.z.mul(0.5)).mul(d.z.mul(0.2).mul(near).add(0.86));
    return hazed(misty(mix(c, white, lies).mul((attribute('glow', 'vec3') as N).add(vec3(0.018, 0.022, 0.032).mul(lies))).mul(1.5), (attribute('uv', 'vec2') as N).y));
  })() as N;
  return m;
}

/** Shared by all trees. `spot` x y z size, `turn` angle, height; `glow` light and a number of its own. */
function grown(shade: (kind: N, deep: N, own: N, n: N, high: N) => N, cutOut: ((kind: N, deep: N) => N) | null): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), spot: N = attribute('spot', 'vec4'), turn: N = attribute('turn', 'vec2'), k: N = attribute('uv', 'vec2'), g: N = attribute('light', 'vec4');
  const cs: N = cos(turn.x), sn: N = sin(turn.x), spin = (v: N): N => vec3(v.x.mul(cs).sub(v.z.mul(sn)), v.y, v.x.mul(sn).add(v.z.mul(cs)));
  const sway: N = sin(night.time.mul(0.9).add(spot.x.mul(0.3)).add(positionLocal.y.mul(0.2))).mul(positionLocal.y.max(0).pow(1.5)).mul(0.0022);
  m.positionNode = spin(positionLocal.mul(vec3(1, turn.y, 1))).mul(spot.w).add(spot.xyz).add(vec3(sway, 0, sway.mul(0.6)));
  const n: N = varying(normalize(modelWorldMatrix.mul(vec4(spin(attribute('normal', 'vec3')), 0)).xyz)), high: N = varying(positionLocal.y), light: N = varying(g), kind: N = varying(k.x), deep: N = varying(k.y);
  m.colorNode = Fn(() => hazed(shade(kind, deep, light, normalize(n), high)))() as N;
  if (cutOut) { m.opacityNode = cutOut(kind, deep); m.alphaToCoverage = true; m.alphaTest = 0.08; }
  return m;
}
/** bark: long ridges with dark cracks. around: once around the trunk */
const barkLook = (around: N, high: N, a: N, b: N): N => { const w: N = map4(grime.concrete, vec2(around.mul(2), high.mul(0.42))).toVar(), v: N = map4(grime.wear, vec2(around.mul(5), high.mul(0.23))).toVar(), crack: N = smoothstep(0.3, 0.7, w.x.mul(0.5).add(v.y.mul(0.55))); return mix(a.mul(0.55), mix(a, b, w.y), crack).mul(v.z.mul(0.5).add(0.7)); };
/** Cedars. `whole`: trees further off, closed shapes with the needles painted on */
export function treeMaterial(whole = false): THREE.MeshBasicNodeMaterial {
  const cell = (q: N): N => q.mul(0.485).add(0.5).clamp(0.008, 0.992).add(1).div(2), bough = (): N => texture(leaves, cell(varying(attribute('glow', 'vec3')).xy)) as N;
  const far = (): N => { const p: N = vec2(positionWorld.x.mul(0.8).add(positionWorld.z), positionWorld.y).div(1.9).toVar(), g: N = p, q: N = abs(fract(p.mul(0.5)).mul(2).sub(1)).mul(1.5).sub(0.75); return (texture(leaves, cell(q)) as N).grad(g.dFdx().mul(0.36), g.dFdy().mul(0.36)); };
  return grown((kind, deep, light, n, high) => {
    const pic: N = (whole ? far() : bough()).toVar(), needles: N = mix(pic.rgb, vec3(0.72, 1, 0.62).mul(dot(pic.rgb, vec3(0.3, 0.55, 0.15))), 0.5).mul(light.w.mul(0.35).add(0.62)).toVar(), bark: N = barkLook(whole ? positionWorld.x.add(positionWorld.z) : deep, positionWorld.y, vec3(0.15, 0.088, 0.055), vec3(0.2, 0.15, 0.115));
    needles.assign(mix(needles, vec3(0.55, 0.6, 0.68), smoothstep(0.3, 0.62, map4(grime.wear, positionWorld.xz.add(positionWorld.y).div(3.1)).y.mul(0.5).add(deep.mul(0.45))).mul(night.snow).mul(0.62)));
    const moon: N = dot(n, vec3(...MOON)).max(0).mul(0.85).add(0.16), up: N = exp(high.sub(7).max(0).mul(-0.22)); // lamps reach only the lower boughs
    return mix(bark, needles, kind).mul(light.xyz.mul(up).mul(2.1).add(vec3(0.33, 0.42, 0.5).mul(moon))).mul(mix(float(1), deep.mul(whole ? 0.75 : 0.85).add(whole ? 0.32 : 0.2), kind));
  }, whole ? (kind, deep) => mix(float(1), far().a, kind.mul(smoothstep(0.35, 0.8, deep))) : (kind) => mix(float(1), bough().a, kind));
}
/** Tall grass: dark at the foot, dry and pale towards the tips. */
export function reedMaterial(): THREE.MeshBasicNodeMaterial {
  const tone: N = varying(attribute('glow', 'vec3').x);
  return grown((_kind, deep, light, n) => { const own: N = fract(light.w.mul(13)), dry: N = smoothstep(0.35, 1, tone.mul(0.7).add(deep.mul(0.45)).add(own.mul(0.25)).add(night.snow.mul(0.5)));
    return mix(vec3(0.07, 0.105, 0.03), vec3(0.3, 0.25, 0.125), dry).mul(deep.mul(0.85).add(0.2)).mul(light.xyz.mul(2.1).add(vec3(0.05, 0.055, 0.065)).add(vec3(0.05).mul(dot(n, vec3(...MOON)).max(0)))); }, null);
}
/** a bare twig with snow on it, drawn once */
function bareTwig(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), W = c.width = c.height = 512, g = c.getContext('2d')!; let seed = 5; const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647; g.lineCap = 'round';
  const grow = (x: number, y: number, a: number, l: number, w: number): void => { if (w < 1.1 || l < 9) return; const b = a + (rnd() - 0.5) * 0.35, X = x + Math.sin(b) * l, Y = y - Math.cos(b) * l; g.strokeStyle = `rgb(${62 + rnd() * 22},${52 + rnd() * 18},${44 + rnd() * 16})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (rnd() < 0.62) { g.strokeStyle = '#dfe4ee'; g.lineWidth = Math.max(1.6, w * 0.5); g.beginPath(); g.moveTo(x - w * 0.35, y - w * 0.3); g.lineTo(X - w * 0.35, Y - w * 0.3); g.stroke(); } grow(X, Y, b, l * 0.86, w * 0.74); if (rnd() < 0.55) grow(X, Y, b + 0.45 + rnd() * 0.4, l * 0.74, w * 0.62); if (rnd() < 0.55) grow(X, Y, b - 0.45 - rnd() * 0.4, l * 0.74, w * 0.62); };
  grow(W / 2, W * 0.98, 0, 92, 8); grow(W * 0.5, W * 0.98, -0.6, 80, 6); grow(W * 0.5, W * 0.98, 0.6, 80, 6);
  // the colour runs on under the clear parts, or far twigs would turn dark at their rims
  const p = g.getImageData(0, 0, W, W), d = p.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 250) { const t = d[i + 3] / 255; d[i] = d[i] * t + 92 * (1 - t); d[i + 1] = d[i + 1] * t + 84 * (1 - t); d[i + 2] = d[i + 2] * t + 78 * (1 - t); if (d[i + 3] === 0) d[i + 3] = 1; } g.putImageData(p, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.premultiplyAlpha = false; t.anisotropy = 8; return t;
}
/** Broad-leaved street trees, lit by the lamps among them. */
export function leafMaterial(): THREE.MeshBasicNodeMaterial {
  const winter = bareTwig(), twig = (light: N): N => { const k: N = varying(attribute('glow', 'vec3')), kind: N = varying(light), col: N = step(0.62, kind).sub(step(0.86, kind)), row: N = step(0.86, kind); return mix(texture(leaves, k.xy.mul(0.49).add(0.5).clamp(0.008, 0.992).add(vec2(col, row)).div(2)) as N, texture(winter, k.xy.mul(0.5).add(0.5)) as N, night.snow); };
  return grown((kind, deep, light, n, high) => {
    const pic: N = twig(light.w), leaf: N = mix(pic.rgb, mix(vec3(0.9, 1, 0.76), vec3(1.15), night.snow).mul(dot(pic.rgb, vec3(0.3, 0.55, 0.15))), 0.55).mul(0.95).mul(deep.mul(0.95).add(0.17)).mul(fract(light.w.mul(37)).mul(0.35).add(0.85)), bark: N = barkLook(deep, positionWorld.y, vec3(0.115, 0.1, 0.085), vec3(0.17, 0.155, 0.135)), up: N = exp(high.sub(4.2).abs().mul(-0.16));
    // lamps stand among the crowns: bright from the side and below, the top against the sky dark
    return mix(bark, leaf, kind).mul(light.xyz.mul(up).mul(n.y.mul(-0.22).add(0.95)).mul(2.5).add(vec3(0.05, 0.045, 0.045)));
  }, (kind, deep) => mix(float(1), twig(attribute('light', 'vec4').w).a.mul(mix(float(1), step(0.45, fract(deep.mul(97.3))), night.snow)), kind));
}
/** a twig in full bloom, drawn once: some two hundred five-petalled flowers, pale pink with a dark red eye, between them buds and a little bark */
function blossomTwig(): THREE.CanvasTexture {
  const c = document.createElement('canvas'), W = c.width = c.height = 512, g = c.getContext('2d')!; let seed = 7; const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = '#3a2520'; for (let k = 0; k < 7; k++) { g.lineWidth = 7 - k * 0.6; g.beginPath(); g.moveTo(W / 2, W); g.quadraticCurveTo(W / 2 + (k - 3) * 22, W * 0.6, W * (0.12 + k * 0.127), W * (0.42 - Math.sin(k / 6 * Math.PI) * 0.28)); g.stroke(); }
  const all = Array.from({ length: 250 }, () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.43; return [W / 2 + Math.cos(a) * r * W, W * 0.47 + Math.sin(a) * r * W * 0.98, 12 + rnd() * 9, rnd() * 6.283, rnd()]; });
  all.forEach(([x, y, r, turn, own], n) => { const back = n / all.length, lay = 0.62 + rnd() * 0.38, tone = 0.66 + back * 0.34; g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, lay);
    for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * 1.2566); const f = g.createRadialGradient(0, r * 0.2, 0, 0, r * 0.6, r); f.addColorStop(0, `rgb(${Math.round(232 * tone)},${Math.round(150 * tone)},${Math.round(172 * tone)})`); f.addColorStop(0.45, `rgb(${Math.round(248 * tone)},${Math.round((206 + own * 14) * tone)},${Math.round((218 + own * 10) * tone)})`); f.addColorStop(1, `rgb(${Math.round(255 * tone)},${Math.round((232 + own * 14) * tone)},${Math.round((238 + own * 10) * tone)})`); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 0.75, r * 0.35, -r * 0.5, r * 1.05, -r * 0.1, r * 1.0); g.lineTo(0, r * 0.88); g.lineTo(r * 0.1, r * 1.0); g.bezierCurveTo(r * 0.5, r * 1.05, r * 0.75, r * 0.35, 0, 0); g.fill(); g.restore(); }
    g.fillStyle = `rgba(150,40,62,${0.5 + own * 0.4})`; g.beginPath(); g.arc(0, 0, r * 0.15, 0, 7); g.fill(); g.restore(); });
  // the colour runs on under the clear parts, or the rims would turn dark in the distance
  const p = g.getImageData(0, 0, W, W), d = p.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 250) { const t = d[i + 3] / 255; d[i] = d[i] * t + 236 * (1 - t); d[i + 1] = d[i + 1] * t + 198 * (1 - t); d[i + 2] = d[i + 2] * t + 208 * (1 - t); if (d[i + 3] === 0) d[i + 3] = 1; } g.putImageData(p, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.premultiplyAlpha = false; t.anisotropy = 8; return t;
}
export function blossomMaterial(): THREE.MeshBasicNodeMaterial {
  const twig = blossomTwig(), pic = (): N => texture(twig, (varying(attribute('glow', 'vec3')) as N).xy.mul(0.5).add(0.5)) as N;
  return grown((kind, deep, light, n, high) => {
    const petals: N = pic().rgb.mul(deep.mul(0.8).add(0.25)), bark: N = barkLook(deep, positionWorld.y, vec3(0.075, 0.05, 0.042), vec3(0.12, 0.085, 0.07)), under: N = n.y.mul(-0.35).add(0.75), glow: N = light.xyz.mul(1.6).add(vec3(0.05, 0.035, 0.03));
    return mix(bark, petals, kind).mul(glow.mul(under).add(vec3(0.2, 0.25, 0.36).mul(dot(n, vec3(...MOON)).max(0).mul(0.8).add(0.2)))).mul(mix(float(1), smoothstep(1, 5, high).mul(0.3).add(0.75), kind));
  }, (kind) => mix(float(1), pic().a, kind));
}
/** 1 on the mountain: there the sky is dark enough for the moon */
export const moonlit = uniform(0).setGroup(renderGroup);
/** which way it stands. Over the sea it stands above the water */
export const moonAt = uniform(new THREE.Vector3(-0.34, 0.2, -0.92).normalize()).setGroup(renderGroup);
/** the moon and a few stars, added to the night sky. `y` how high this spot of the sky is */
export const moon = (way: N, y: N): N => {
  const to: N = moonAt as unknown as N, c: N = dot(way, to), side: N = cross(way, to).length(), disc: N = smoothstep(0.034, 0.0325, side).mul(step(0, c)), marks: N = map4(grime.wear, vec2(way.x, way.y).mul(9)).y.mul(0.5).add(0.62);
  const cell: N = floor(way.mul(95)), id: N = hash1(cell.x.add(cell.y.mul(7.3)).add(cell.z.mul(13.7))), star: N = step(0.985, id).mul(smoothstep(0.3, 0.1, fract(way.mul(95)).sub(0.5).length())).mul(id.sub(0.985).mul(24));
  return vec3(1, 0.95, 0.84).mul(disc.mul(marks).mul(1.5).add(exp(side.mul(-9)).mul(0.055).mul(step(0, c)))).add(vec3(0.8, 0.88, 1).mul(star).mul(smoothstep(0.12, 0.4, y))).mul(moonlit);
};

// Data file -> three.js pieces painted from one car picture plus shared pattern, sticker and wear layers.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { geometry, Atlas, sheet, clamp, poly } from './kit.js'
import { build as saloon } from './car.js'
import { build as tall } from './tall.js'
import { stickerUV, SCELL, SW, SH, PC, PR, PG, PN } from './layers.js'
export function assemble(S, D, lod, size = 2048) {
  const parts = (S.shape === 'tall' ? tall : saloon)(S, lod), atlas = new Atlas(size, S.long, S.wide, S.tall ?? 1.53), K = 1 / 2048, y0 = 2 * 600 + 664; atlas.second = stickerUV
  const flat = (m, c) => geometry(m, atlas, (() => { const [x, y, w, h] = D.CELL[c]; return () => [(x + w / 2) * K, 1 - (y0 + y + h / 2) * K] })())
  const each = (g, f) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) f(i, [p.getX(i), p.getY(i), p.getZ(i)], n.getX(i)) }
  /** stretch a part over a small sheet; U and V give 0..1 across and up */
  const fit = (m, c, U, V) => { const g = flat(m, c), [x, y, w, h] = D.CELL[c]; each(g, (i, q) => g.attributes.uv.setXY(i, (x + 1 + U(q) * (w - 2)) * K, 1 - (y0 + y + 1 + (1 - V(q)) * (h - 2)) * K)); return g }
  /** same, over a small sheet of the sticker layer */
  const stick = (m, base, c, U, V) => { const g = flat(m, base), [x, y, w, h] = SCELL[c]; each(g, (i, q, nx) => g.attributes.uv1.setXY(i, (x + clamp(U(q, nx)) * w) / SW, 1 - (y + (1 - clamp(V(q))) * h) / SH)); return g }
  const kind = (g, v) => { g.attributes.variant.array.fill(v); return g }
  const r = (a, b, k) => q => (q[k] - a) / (b - a), P = S.plates, plate = (q, d) => { const [y, z, lean = 0, x = 0] = q; return sheet([[x - .165, y, z], [x + .165, y, z], [x + .165, y + .165, z + lean], [x - .165, y + .165, z + lean]], [0, 0, d]) }
  /** plates sample their own sheet; uv1 is 0..1 over the plate, the car's seed picks the cell */
  const plateOn = (q, d) => { const g = kind(flat(plate(q, d), 'white'), 6), U = r((q[3] ?? 0) - .165 * d, (q[3] ?? 0) + .165 * d, 0), V = r(q[0], q[0] + .165, 1); each(g, (i, p) => g.attributes.uv1.setXY(i, U(p), V(p))); return g }
  const nearScreen = S.SCREEN && [['SCREEN', 'F'], ['BACK', 'B']].map(([k, v]) => [poly(S[k], .03), v]), shell = (p, n) => { const front = p[0][2] < 2.6, [f, v] = nearScreen[front ? 0 : 1], z = p[0][2]; const high = p[0][1] > 1.3; if (high && n[1] > 1.6 * Math.max(Math.abs(n[0]), Math.abs(n[2]))) return 'T'; if ((z < 2.02 || z > 3.45) && Math.min(...p.map(q => f(q[0], q[1]))) < .0155) return v; return high && n[1] > Math.max(Math.abs(n[0]), Math.abs(n[2])) ? 'T' : upright(p, n) }, upright = (p, n) => Math.abs(n[0]) > Math.abs(n[2]) * 1.3 ? (n[0] > 0 ? 'R' : 'L') : n[2] > 0 ? 'B' : 'F', body = S.views ? S.views({ parts, atlas, geometry, upright, lod }) : [geometry(parts.body, atlas, (p, n) => { const z = (p[0][2] + p[1][2] + p[2][2]) / 3; return z < S.lampEdge[0] ? 'F' : z > S.lampEdge[1] ? 'B' : n[0] > 0 ? 'R' : 'L' }), geometry(parts.lids, atlas, () => 'T'), geometry(parts.shell, atlas, lod ? shell : (p, n) => p[0][2] < 1.6 && Math.max(...p.map(q => q[1])) < .96 && Math.min(...p.map(q => Math.abs(q[0]))) < .722 ? 'F' : Math.min(p[0][1], p[1][1], p[2][1]) > 1.4185 && n[1] > Math.max(Math.abs(n[0]), Math.abs(n[2])) * (p[0][2] < 2.02 ? 1.6 : 1) ? 'T' : upright(p, n)), ...Object.entries(parts.rims).map(([v, m]) => geometry(m.both(), atlas, () => v)), geometry(parts.bumpers, atlas, upright)], sign = [], badges = []
  body.push(flat(parts.dark, 'dark')); const F = { black: 'black', chrome: 'chrome', seats: 'seat', covers: 'cloth', cabin: 'cabin', lining: 'seat', exhaust: 'black', mirrorGlass: 'chrome', shell2: 'white', mirrors: 'mirror' }; for (const k in F) if (parts[k]) body.push(flat(parts[k], F[k]))
  if (parts.grille) body.push(fit(parts.grille, 'grille', r(.392, -.392, 0), r(.572, .80, 1)))
  body.push(plateOn(P.front, -1), plateOn(P.rear, 1))
  if (parts.signs) { parts.signs.forEach((s, i) => sign.push(kind(stick(s.part, 'lit', s.cell, (q, nx) => Math.abs(nx) > .9 ? .02 : q[2] < 2.4 ? .5 - q[0] / s.w : .5 + q[0] / s.w, r(...s.y, 1)), i))); sign.push(kind(flat(parts.signBase, 'black'), 9), kind(flat(parts.amber, 'amber'), 9)) }
  if (parts.roofBits) sign.push(flat(parts.roofBits, 'black'))
  if (parts.emblems) for (const e of parts.emblems) badges.push(fit(e.part, e.cell, r(...e.x, 0), r(...e.y, 1)))
  if (parts.badges) badges.push(fit(parts.badges, 'crown', r(.032, -.032, 0), r(.655, .737, 1)), flat(parts.badgeOval, 'chrome'), fit(parts.badgeText, 'script', r(.31, .60, 0), r(...S.badge.text, 1)))
  const w = S.wheel.rim + .002, wheel = mergeGeometries([flat(parts.tyre, 'tyre'), kind(fit(parts.rim, 'wheel', q => .5 + q[2] / w / 2, q => .5 + q[1] / w / 2), 5)])
  const g = { body: mergeGeometries(body), glass: geometry(parts.glass, atlas), wheel }; if (sign.length) g.taxi = mergeGeometries(sign); if (badges.length) g.badges = mergeGeometries(badges)
  const shellBox = new THREE.Box3(); for (const k of ['body', 'lids', 'shell', 'bumpers']) for (const q of parts[k].p) shellBox.expandByPoint(new THREE.Vector3(...q)); D.draw(atlas)
  return { g, shellBox, atlas, coverShift: (D.CELL.cover[0] - D.CELL.wheel[0]) * K, axles: S.axles, drips: S.drips, arch: [S.wheel.r, S.arch.a, S.arch.b], doors: S.doors ?? [1.41, 2.44], plateFrom: S.plateKind === 'kei' ? 0 : PG, wheels: S.axles.flatMap(z => [1, -1].map(s => ({ x: s * S.wheel.x, y: S.wheel.r, z, flip: s < 0 }))) }
}
export const count = g => g.index.count / 3
const VERT = `attribute vec2 uv1; attribute float variant; attribute vec3 aA, aB, aC; attribute vec4 aP; attribute vec2 aQ; uniform float uCover, uPlateFrom;
varying vec2 vS; varying vec3 vA, vB, vC, vO, vN0; varying vec4 vP; varying float vW, vPl;\n`
const FRAG = `precision highp sampler2DArray; uniform sampler2D uMask, uNoise, uPlates; uniform sampler2DArray uPattern, uSticker; uniform vec2 uAxles, uDoors; uniform vec3 uArch; uniform vec2 uDrips[7];
varying vec2 vS; varying vec3 vA, vB, vC, vO, vN0; varying vec4 vP; varying float vW, vPl; vec3 kM; float kPaint, kFade, kDirt, kLamp, kPeel, kScuff; vec2 kDent;\n`
/** order: body colour, pattern, stickers, then age: fading, scratches, chips, rust, dirt, dull lamps */
const COLOUR = `#include <map_fragment>
kM = texture2D(uMask, vMapUv).rgb; kPaint = smoothstep(.25, .75, kM.r); float w = vP.z;
vec2 pt = smoothstep(.35, .65, texture(uPattern, vec3(vMapUv, vP.x)).rg); vec4 st = mix(texture(uSticker, vec3(vS, vP.y)), texture2D(uPlates, vS), step(.5, vPl));
vec3 pc = mix(mix(vA, vB, pt.r), vC, pt.g);
vec3 an = abs(vN0); vec2 q = an.y > .7 ? vO.xz : an.x > .5 ? vO.zy : vO.xy; q += vP.w * vec2(7.3, 3.1); if (vW > .5) q = vO.zy * 1.7 + vP.w * 9.;
vec4 n1 = texture2D(uNoise, q * .55), n2 = texture2D(uNoise, q * 1.9 + .37); float up = smoothstep(.5, .95, vN0.y), old = w * w;
kFade = kPaint * w * w * 1.15 * (.25 + .75 * up) * smoothstep(.25, .75, n1.r + (w - .5) * .4); float lum = dot(pc, vec3(.3, .55, .15));
pc = mix(pc, mix(vec3(lum), pc, .55) * .8 + .10, kFade * .75);
// one panel resprayed in a shade that does not quite match (some cars)
float hp = fract(vP.w * 57.31), panel = step(.35, w) * step(hp, .55) * step(.5, an.x) * (1. - vW) * step(vO.y, .98) * step(0., vO.x * (fract(vP.w * 91.7) - .5)); float pz = hp < .28 ? step(uDoors.x, vO.z) * step(vO.z, uDoors.y) : step(vO.z, uDoors.x);
pc = mix(pc, pc * (.80 + .42 * fract(vP.w * 13.7)) + .012, panel * pz);
// clear coat lifting off in pale patches on roof, hood and boot
float edgeN = n1.r * .62 + n2.r * .28 + n2.g * .10; kPeel = kPaint * up * smoothstep(.40, .85, w) * smoothstep(.0, .09, edgeN + n2.g * .12 - (.82 - .20 * w * (.55 + .45 * fract(vP.w * 23.1)))); pc = mix(pc, mix(vec3(lum), pc, .5) * .75 + .05 + .15 * smoothstep(.02, .3, lum), kPeel * .75);
pc = mix(pc, st.rgb, st.a * (1. - (1. - step(.5, vPl)) * smoothstep(.70, .76, n2.g * .6 + n1.r * .4 + old * .10) * smoothstep(.3, .8, w)));
float low = 1. - smoothstep(.2, .85, vO.y), nose = 1. - smoothstep(.1, .9, vO.z), body = kPaint * (1. - vW);
float scr = n1.b * smoothstep(.3, .9, w) * (1. - up * .7); pc = mix(pc, vec3(.62), scr * .65 * body);
float chip = smoothstep(.0, .03, n2.g * .55 + n1.r * .45 - (.86 - w * (.10 + .10 * max(low, nose)))); pc = mix(pc, mix(vec3(.33, .33, .32), pc * .55, .4), chip * body);
float ad = min(length((vO.zy - vec2(uAxles.x, uArch.x)) / uArch.yz), length((vO.zy - vec2(uAxles.y, uArch.x)) / uArch.yz)), lip = (1. - smoothstep(1., 1.16, ad)) * step(.5, an.x), sill = 1. - smoothstep(.2, .30, vO.y);
float rust = smoothstep(.62, .72, n2.r * .7 + n1.r * .3 + max(lip, sill) * .24 - .06 + (w - .75) * .5) * smoothstep(.45, .7, w) * max(lip, sill) * body; pc = mix(pc, mix(vec3(.19, .07, .025), vec3(.34, .15, .05), n2.g), rust);
diffuseColor.rgb *= mix(vec3(1.), pc, kPaint);
kLamp = (1. - kPaint) * smoothstep(.8, .95, kM.g) * (1. - smoothstep(.1, .3, kM.b)) * w; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.93, .85, .66) + .03, kLamp * .8);
// plastic bumpers go grey and get scuffed on the corners
float plastic = (1. - kPaint) * smoothstep(.10, .20, kM.g) * (1. - smoothstep(.30, .38, kM.g)) * (1. - vW); kScuff = plastic * smoothstep(.25, .8, w) * clamp(.35 * n1.r + smoothstep(.52, .62, n2.r * .5 + n2.g * .3 + smoothstep(.55, .85, abs(vO.x)) * .16) * .8 + n1.b * .8, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .265, .255), kScuff * .8);
// a few drips, only below things that hold water; each has its own length, width and bend, pushed back by the wind
float runs = 0.; if (an.x > .5 && vW < .5) for (int i = 0; i < 7; i++) { vec2 D = uDrips[i]; float h = fract(sin(float(i) * 12.99 + vP.w * 78.2 + step(0., vO.x) * 3.7) * 4375.5), h2 = fract(h * 17.3), down = D.y - vO.y, len = .10 + .38 * h2; float bend = down * (.10 + .25 * h) + (n1.r - .5) * .10 * smoothstep(0., .2, down) + (n2.r - .5) * .03; float dx = vO.z - D.x - (h2 - .5) * .10 - bend; float wide = .006 + .016 * h + down * .035 * h2; runs += step(.45, h + w * .35) * exp(-dx * dx / (wide * wide)) * smoothstep(0., .015, down) * (1. - smoothstep(len * .3, len, down)) * (.35 + .65 * n2.r); }
runs = clamp(runs, 0., 1.) * kPaint * smoothstep(.25, .8, w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .068, .058), runs * .6);
// soft uneven film, and mud thrown back in a fan behind each wheel
float film = smoothstep(.42, .72, n1.r * .55 + n2.r * .30 + n1.b * .05 + (1. - smoothstep(.2, 1., vO.y)) * .16); vec2 bz = vO.z - uAxles; vec2 fan2 = smoothstep(vec2(.28), vec2(.42), bz) * (1. - smoothstep(vec2(.45), vec2(1.15), bz + n1.r * .5)) * (1. - smoothstep(vec2(.10), vec2(.62), vec2(vO.y) - bz * .12 + (n2.r - .5) * .22)); float fan = max(fan2.x, fan2.y) * step(.5, an.x);
kDent = (vec2(texture2D(uNoise, q * .55 + vec2(.012, 0.)).r, texture2D(uNoise, q * .55 + vec2(0., .012)).r) - n1.r) * smoothstep(.2, .9, w) * kPaint * smoothstep(.45, .62, n1.r);
float splash = low * low * (.15 + 1.5 * smoothstep(.3, .7, n1.r * .6 + n2.r * .4)) + lip * .4 + .17 * film * (1. - up * .5) + fan * (.35 + .75 * n2.r) + .10 * up * n1.r; splash *= mix(.6, 1., kPaint); kDirt = clamp(vW > .5 ? w * w * (.35 + .5 * n1.r) : splash * w * 1.05, 0., .85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.155, .135, .105), kDirt);\n`
/** cars carry their own look, so one draw covers every colour, livery and age */
export function paintMaterial(atlas, L, o) {
  const T = (c, srgb) => { const t = new THREE.CanvasTexture(c.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }, M = o.far ? new THREE.MeshStandardMaterial() : new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .04, specularIntensity: .5 })
  M.map = T(atlas.c, true); M.emissiveMap = T(atlas.g, true); M.emissive = new THREE.Color(1, 1, 1).multiplyScalar(o.night ?? 0); const mask = T(atlas.m)
  M.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uMask: { value: mask }, uNoise: { value: L.noise }, uPattern: { value: L.pattern }, uSticker: { value: L.sticker }, uPlates: { value: L.plates }, uCover: { value: o.coverShift }, uPlateFrom: { value: o.plateFrom }, uDoors: { value: new THREE.Vector2(...o.doors) }, uArch: { value: new THREE.Vector3(...o.arch) }, uAxles: { value: new THREE.Vector2(...o.axles) }, uDrips: { value: o.drips.map(d => new THREE.Vector2(...d)) } })
    s.vertexShader = VERT + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvS = uv1; vA = aA; vB = aB; vC = aC; vP = aP; vO = position; vN0 = normal; vW = step(0., aQ.x); vPl = step(5.5, variant) * step(variant, 6.5); if (vPl > .5) { float n = aQ.y < -.5 ? uPlateFrom + floor(fract(aP.w * 7.13) * (${PN}. - uPlateFrom)) : floor(fract(aP.w * 7.13) * ${PG}.); vS = (vec2(mod(n, ${PC}.), ${PR - 1}. - floor(n / ${PC}.)) + mix(vec2(.02), vec2(.98), uv1)) / vec2(${PC}., ${PR}.); } if (variant > 4.5 && variant < 5.5 && aQ.x > .5) vMapUv.x += uCover;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif ((variant > -.5 && variant < 3.5 && abs(variant - aQ.y) > .5) || (variant > 8.5 && aQ.y < -.5 && vW < .5)) transformed = vec3(0., .5, 2.);')
    s.fragmentShader = FRAG + s.fragmentShader.replace('#include <map_fragment>', COLOUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(mix(.95, .06, kM.g), .42 + .3 * max(kFade, kPeel), kPaint), .95, max(kDirt, kLamp * .35));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kM.b * (1. - kDirt);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(vec3(1.), pc, kPaint);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 dv = normalize(cross(normal, abs(normal.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))); normal = normalize(normal + (dv * kDent.x + cross(normal, dv) * kDent.y) * 1.5); }')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n#ifdef USE_CLEARCOAT\nclearcoatNormal = normal;\n#endif')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = kPaint * clamp(1. - kFade * .8 - kPeel - kDirt * 1.6 - rust - scr * .3, 0., 1.); material.clearcoatRoughness = mix(.04, .30, vP.z * (.4 + .6 * n1.r));\n#endif')
  }
  M.customProgramCacheKey = () => 'traffic' + (o.far ? 1 : 0); return M
}
export const glassMaterial = far => far ? new THREE.MeshStandardMaterial({ color: '#0b0f11', roughness: .06 }) : new THREE.MeshPhysicalMaterial({ color: '#141c1c', roughness: .03, transparent: true, opacity: .66, side: THREE.DoubleSide, depthWrite: false })
/** cars: [{ x, z, turn?, look }] -> one InstancedMesh per piece */
export function fleet(a, mats, cars) {
  const G = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color()
  for (const k of ['body', 'taxi', 'badges', 'wheel', 'glass']) {
    const src = a.g[k]; if (!src || !cars.length) continue; const per = k === 'wheel' ? 4 : 1, n = cars.length * per, g = new THREE.BufferGeometry(); g.setIndex(src.index); for (const at in src.attributes) g.setAttribute(at, src.attributes[at])
    const m = new THREE.InstancedMesh(g, k === 'glass' ? mats.glass : mats.paint, n); m.name = k; m.frustumCulled = false; m.castShadow = k !== 'glass'; m.receiveShadow = k === 'body'
    const A = { aA: [3], aB: [3], aC: [3], aP: [4], aQ: [2] }; for (const q in A) A[q].push(new Float32Array(n * A[q][0]))
    cars.forEach((car, i) => { const L = car.look; for (let j = 0; j < per; j++) { const w = a.wheels[j], t = i * per + j; R.setFromAxisAngle(up, car.turn ?? 0); P.set(per > 1 ? w.x : 0, per > 1 ? w.y : 0, per > 1 ? w.z : 0).applyQuaternion(R); P.x += car.x; P.z += car.z; Q.copy(R); if (per > 1 && w.flip) Q.multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.PI)); m.setMatrixAt(t, M.compose(P, Q, one)); c.set(L.A).toArray(A.aA[1], t * 3); c.set(L.B).toArray(A.aB[1], t * 3); c.set(L.C).toArray(A.aC[1], t * 3); A.aP[1].set([L.pattern, L.sticker, L.wear, L.seed], t * 4); A.aQ[1].set([per > 1 ? L.hub : -1, L.sign], t * 2) } })
    if (k !== 'glass') for (const q in A) g.setAttribute(q, new THREE.InstancedBufferAttribute(A[q][1], A[q][0])); G.add(m)
  }
  return G
}

// copied from cop-model/viewer/src/places.ts, types removed
/** two sets built from plain geometry : a container yard under a cloudy sky, and a lit road tunnel */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
function noise(size        , base          , amp        , scale        , seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d') , im = g.createImageData(size, size); let s = seed
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, lat = Array.from({ length: 5 }, (_, o) => { const n = scale << o; return { n, v: Float32Array.from({ length: n * n }, rnd) } })
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0; lat.forEach(({ n, v: L }, o) => { const fx = x / size * n, fy = y / size * n, i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, q = (p        , r        ) => L[(r % n) * n + (p % n)]; v += ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b - .5) / (1 + o * .35) })
    v = v * amp + (rnd() - .5) * amp * .9; const k = (y * size + x) * 4; for (let q = 0; q < 3; q++) im.data[k + q] = base[q] + v; im.data[k + 3] = 255
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
/** plain made-up markings, 8 cells : top half long numbers, bottom half weight tables */
function markings() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d') ; g.fillStyle = '#fff'; g.textBaseline = 'top'; let s = 11; const r = (n        ) => (s = (s * 16807) % 2147483647) % n
  for (let i = 0; i < 4; i++) {
    const x = i * 512 + 20; g.font = 'bold 92px Arial Narrow, Arial'; g.fillText(['KTLU', 'BRDU', 'MOSU', 'HANU'][i], x, 20); g.fillText(String(200000 + r(700000)) + ' ' + r(10), x, 130); g.fillText(['22G1', '42G1', '45G1', '22G1'][i], x, 240); g.beginPath(); g.ellipse(x + 400, 420, 46, 66, 0, 0, 7); g.fill()
    g.font = 'bold 40px Arial Narrow, Arial'; ['MAX. GROSS', 'TARE', 'NET', 'CU. CAP.'].forEach((t, j) => { g.fillText(t, x, 540 + j * 108); g.fillText(String(2000 + r(29000)).replace(/(\d+)(\d{3})/, '$1.$2') + ' KG', x + 260, 540 + j * 108); g.fillText(String(5000 + r(60000)).replace(/(\d+)(\d{3})/, '$1.$2') + ' LB', x + 260, 584 + j * 108) })
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
                                                                           
const tint = (g                      , c             ) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }
/** one container face with the roof behind it : corrugated side (real ribs, 280 mm pitch) or the door end */
function container(out      , at               , color        , len        , door         , id        , plain = false) {
  const h = 2.59, c = new THREE.Color(color), steel = c.clone().lerp(new THREE.Color(0x8d979d), .55), seal = c.clone().multiplyScalar(.22), add = (g                      , x        , y        , z        , q = c) => { g.translate(x, y, z); g.applyMatrix4(at); out.body.push(tint(g, q)) }
  const box = (w        , hh        , d        , x        , y        , z        , q = c) => add(new THREE.BoxGeometry(w, hh, d), x, y, z, q)
  const mark = (cell        , w        , hh        , x        , y        , z        ) => { const g = new THREE.PlaneGeometry(w, hh), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (cell % 4 + u.getX(i)) / 4, (u.getY(i) + (cell < 4 ? 1 : 0)) / 2); g.translate(x, y, z); g.applyMatrix4(at); out.marks.push(g) }
  if (plain) {   // seen only in reflections : ribs and rods, none of the thin frames that would draw outlines on polished metal
    const n = Math.round(len / .28) * 4, g = new THREE.PlaneGeometry(len + .07, h + .02, n, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, [0, -.02, -.07, -.05][(i % (n + 1)) % 4])
    const f = g.toNonIndexed(); f.computeVertexNormals(); const m = f.attributes.position.count; add(f, 0, h / 2, 0); const a = f.attributes.color                         
    for (let i = 0; i < m; i += 6) { const k = .72 + .5 * (((Math.floor(i / 12) + id * 3) * 7919 % 97) / 97); for (let j = i; j < i + 6; j++) a.setXYZ(j, a.getX(j) * k, a.getY(j) * k, a.getZ(j) * k) }
    if (door) for (const sx of [-1, 1]) for (const o of [.22, .72]) add(new THREE.CylinderGeometry(.03, .03, h, 8), sx * len / 2 * o, h / 2, .06, steel)
    return
  }
  box(len, .16, .1, 0, .08, 0); box(len, .12, .1, 0, h - .06, 0); box(.16, h, .1, -len / 2 + .08, h / 2, 0); box(.16, h, .1, len / 2 - .08, h / 2, 0); box(len, .02, 2.4, 0, h, -1.2)
  for (const sx of [-1, 1]) for (const y of [.06, h - .06]) box(.18, .12, .13, sx * (len / 2 - .09), y, 0, steel)
  if (!door) {
    const n = Math.round(len / .28) * 4, g = new THREE.PlaneGeometry(len, h - .3, n, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, [0, 0, -.036, -.036][(i % (n + 1)) % 4])
    const f = g.toNonIndexed(); f.computeVertexNormals(); add(f, 0, h / 2, 0); mark(id % 4, 1.1, .8, len / 2 - 1, h - .75, .012); return
  }
  for (const sx of [-1, 1]) {
    const w = len / 2 - .19, x = sx * (w / 2 + .012); box(w, h - .34, .04, x, h / 2, -.03, seal); box(w - .05, h - .4, .05, x, h / 2, -.02)
    for (let k = 0; k < 4; k++) box(w - .12, .17, .03, x, .5 + k * .53, .012)
    for (const o of [.22, .72]) { const rx = sx * w * o + sx * .02, r = new THREE.CylinderGeometry(.019, .019, h - .14, 10); add(r, rx, h / 2, .075, steel); for (const y of [.13, .62, 1.3, 1.98, h - .13]) box(.11, .07, .06, rx, y, .05, steel); box(.34, .035, .022, rx + .15 * (o < .5 ? 1 : -1) * sx, .98 + o * .16, .1, steel) }
    for (const y of [.4, .95, 1.6, 2.2]) box(.13, .07, .05, sx * (len / 2 - .13), y, .05, steel)
  }
  mark(id % 4, .8, .6, .62, h - .62, .046); mark(4 + (id * 3) % 4, .72, .62, .62, 1.25, .046)
}
/** worn concrete close up : pale and dark stones 3 to 15 mm across in a 1.6 m tile */
function stones() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d') ; g.fillStyle = 'rgb(128,127,125)'; g.fillRect(0, 0, 1024, 1024); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 52000; i++) { const x = r() * 1024, y = r() * 1024, q = .8 + r() * r() * r() * 4.2, l = r() < .5 ? 70 + r() * 50 : 135 + r() * 70, w = r() * 14 - 5; g.fillStyle = `rgba(${l + w},${l + w * .4},${l - w},${.35 + r() * .5})`; for (const [a, b] of [[0, 0], [x > 1010 ? -1024 : 0, y > 1010 ? -1024 : 0]]) { g.beginPath(); g.ellipse(x + a, y + b, q, q * (.6 + r() * .4), r() * 3, 0, 7); g.fill() } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t
}
export function yard(near = false) {
  const s = new THREE.Scene(), blues = [0x7d8388, 0x565b60, 0x9a9fa3, 0x6b7075, 0x45494d, 0xa9adb0]; let k = 0; const out       = { body: [], marks: [] }
  const row = (x        , z        , rot        , len        , n        , door         , lv = 2) => { for (let i = 0; i < n; i++) for (let l = 0; l < lv; l++) { const d = (i - (n - 1) / 2) * (len + .07), j = k++, m = new THREE.Matrix4().makeRotationY(rot + ((j * 7) % 5 - 2) * .004); m.setPosition(x + Math.cos(rot) * d, l * 2.6, z - Math.sin(rot) * d); container(out, m, blues[j * 5 % 6], len, door, j, near) } }
  if (near) { row(-4.6, 0, Math.PI / 2, 2.44, 8, true); row(5, 1, -Math.PI / 2, 6.06, 3, false); row(5.3, 1, -Math.PI / 2, 2.44, 1, true); row(0, 7.2, Math.PI, 2.44, 5, true); row(0, -7.4, 0, 2.44, 5, true) } else { row(-7.5, 0, Math.PI / 2, 2.44, 11, true); row(8.5, 2, -Math.PI / 2, 12.2, 3, false); row(0, 13, Math.PI, 2.44, 9, true); row(0, -11, 0, 6.06, 4, false, 3) }
  const body = new THREE.Mesh(mergeGeometries(out.body.map(g => g.index ? g.toNonIndexed() : g)) , new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 })); body.receiveShadow = true; s.add(body)
  if (false) s.add(new THREE.Mesh(mergeGeometries(out.marks) , new THREE.MeshStandardMaterial({ color: 0xd5dcdf, alphaMap: markings(), alphaTest: .4, roughness: .6 })))
  const t = noise(1024, [104, 105, 108], 13, 24); t.repeat.set(16, 16)
  const gm = new THREE.MeshStandardMaterial({ map: t, roughness: .97 }), grit = stones(); gm.customProgramCacheKey = () => 'grit' + near
  gm.onBeforeCompile = q => { q.uniforms.grit = { value: grit }; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grit;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb*=texture2D(grit,vMapUv*${near ? '.55' : '3.1'}).rgb*2.*mix(1.,texture2D(grit,vMapUv*.83+.31).g*2.,.45);`) }
  const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), gm); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.name = 'ground'; s.add(g); return s
}
/** office front : rows of windows on pale or dark walls, 8 floors by 8 bays, all drawn here */
function front(seed        , wall        , pane          , band         ) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d') ; g.fillStyle = wall; g.fillRect(0, 0, 512, 512); let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + (band ? 0 : 9), y = j * 64 + 12, w = band ? 62 : 46, h = 38; g.fillStyle = pane[Math.floor(r() * pane.length)]; g.fillRect(x, y, w, h); g.fillStyle = `rgba(255,255,255,${r() * .16})`; g.fillRect(x, y, w, h * r()); g.fillStyle = 'rgba(10,12,14,.5)'; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y, w, 2) }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
/** a wide city street on a wet-grey morning : plain made-up buildings, railings, lamp posts and road paint */
export function street(near = false) {
  const s = new THREE.Scene(), glass = ['#27343b', '#334650', '#1d272c', '#4a606a', '#3c4f57'], kinds = [front(3, '#8f9496', glass, false), front(8, '#53585c', ['#1b2226', '#28343a', '#34444c'], true), front(17, '#b4b6b5', ['#46555d', '#35424a', '#62747d'], false), front(29, '#2e3437', ['#56707a', '#6c8690', '#435862', '#2b3a41'], true)].map(map => new THREE.MeshStandardMaterial({ map, roughness: .55 })), parts                           = [[], [], [], []]
  const block = (k        , x        , z        , w        , d        , h        ) => { const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const side = Math.abs(n.getX(i)) > .5 ? d : w; Math.abs(n.getY(i)) > .5 ? u.setXY(i, 0, 0) : u.setXY(i, u.getX(i) * Math.round(side / 3) / 8, u.getY(i) * Math.round(h / 3.4) / 8) } g.translate(x, h / 2, z); parts[k].push(g) }
  // far side of the crossing, seen behind the car in the front three-quarter view ; gaps let the sky down to the road
  for (const q of [[0, 30, 34, 13, 12, 27], [1, 52, 22, 14, 14, 38], [2, 46, 48, 15, 13, 21], [3, 20, 58, 12, 12, 46], [2, 4, 66, 13, 10, 24], [0, -14, 62, 11, 12, 33], [1, 64, -2, 14, 16, 26], [3, 60, -26, 14, 14, 34],
    [1, -34, 18, 12, 13, 22], [0, -38, -4, 13, 15, 30], [2, -32, -26, 11, 13, 19], [3, -46, -44, 14, 14, 42], [2, -20, -58, 14, 11, 25], [1, 2, -66, 13, 12, 36], [0, 22, -54, 13, 11, 22], [2, 42, -48, 13, 13, 29]]) block(q[0], q[1] * 1.45, q[2] * 1.45, q[3], q[4], q[5])
  if (near) { let s0 = 5; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; for (let a = 0; a < 34; a++) { const t = (a + r() * .7) / 34 * Math.PI * 2, d = 13 + r() * 6; block(1 + 2 * (a % 2), Math.sin(t) * d / 1, Math.cos(t) * d, .5 + r() * 1.6, .5 + r() * 1.6, 2 + r() * 5.5) } }
  parts.forEach((g, i) => { if (g.length) s.add(new THREE.Mesh(mergeGeometries(g) , kinds[i])) }); if (near) kinds.forEach(k => k.color.setScalar(.5))      // what the paint reflects : deep walls against a bright sky, as in the photo
  const flat                         = [], add = (g                      , x        , y        , z        , c        ) => { g.translate(x, y, z); flat.push(tint(g.toNonIndexed(), new THREE.Color(c))) }
  for (const sx of [-1, 1]) {
    const x = sx * (sx > 0 ? 8.5 : 9.5); add(new THREE.BoxGeometry(7, .15, 120), x + sx * 3.5, .075, 0, 0x8b8c8b); add(new THREE.BoxGeometry(.18, .17, 120), x, .085, 0, 0xa6a7a5)
    for (let z = -50; z <= 50; z += 2) { add(new THREE.CylinderGeometry(.035, .035, .9, 8), x + sx * .5, .6, z, 0x2f5a4c) } for (const y of [.55, .8, 1.03]) add(new THREE.BoxGeometry(.045, .05, 100), x + sx * .5, y, 0, 0x2f5a4c)
    for (let z = -44; z <= 44; z += 22) { add(new THREE.CylinderGeometry(.07, .11, 8.4, 10), x + sx * 1.1, 4.2, z + sx * 5, 0x4a4e50); add(new THREE.BoxGeometry(1.9, .09, .22), x + sx * .2, 8.4, z + sx * 5, 0x4a4e50) }
  }
  add(new THREE.BoxGeometry(70, 1.1, 5), 70, 6.2, 84, 0x8e9393); add(new THREE.BoxGeometry(70, 1., .2), 70, 7.2, 81.6, 0x9fa5a6); for (const px of [44, 66, 88]) add(new THREE.CylinderGeometry(.9, .9, 7, 16), px, 3, 84, 0x868a8a)      // raised road
  const f = new THREE.Mesh(mergeGeometries(flat) , new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })); f.receiveShadow = true; s.add(f)
  const pm = new THREE.MeshStandardMaterial({ color: 0xc9cac6, roughness: .8, polygonOffset: true, polygonOffsetFactor: -1 }), line = (x        , z        , w        , d        ) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pm); m.rotation.x = -Math.PI / 2; m.position.set(x, .004, z); m.receiveShadow = true; s.add(m) }
  line(8.1, 0, .15, 110); line(-9.1, 0, .15, 110); for (let z = -50; z < 50; z += 10) { line(3.4, z + 3, .15, 5); line(-3.9, z, .15, 5) } for (let x = -8.2; x < 8; x += 1) line(x, 13, .45, 4)
  const t = noise(1024, [70, 71, 74], 12, 24); t.repeat.set(20, 20); const gm = new THREE.MeshStandardMaterial({ map: t, roughness: .82, color: near ? 0x707070 : 0xffffff }), grit = stones()
  gm.onBeforeCompile = q => { q.uniforms.grit = { value: grit }; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grit;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb*=texture2D(grit,vMapUv*4.1).rgb*2.*mix(1.,texture2D(grit,vMapUv*.83+.31).g*2.,.5);`) }
  const g = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), gm); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.name = 'ground'; s.add(g); return s
}
export function tunnel() {
  const s = new THREE.Scene(), L = 90, W = 5.2, H = 4.4, prof                  = [new THREE.Vector2(-W, 0), new THREE.Vector2(-W, 2.1)]
  for (let i = 0; i <= 20; i++) { const a = Math.PI - i / 20 * Math.PI; prof.push(new THREE.Vector2(Math.cos(a) * W, 2.1 + Math.sin(a) * (H - 2.1))) } prof.push(new THREE.Vector2(W, 0))
  const pos           = [], uv           = [], ix           = []; let d = 0
  prof.forEach((p, i) => { if (i) d += p.distanceTo(prof[i - 1]); pos.push(p.x, p.y, -L / 2, p.x, p.y, L / 2); uv.push(d / 4, 0, d / 4, L / 4); if (i) { const a = i * 2 - 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals()
  s.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: noise(1024, [142, 134, 122], 60, 6, 11), roughness: .8, side: THREE.DoubleSide })))
  const rt = noise(1024, [58, 58, 60], 40, 8, 5); rt.repeat.set(4, 34); const r = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, L), new THREE.MeshStandardMaterial({ map: rt, roughness: .62 })); r.rotation.x = -Math.PI / 2; r.name = 'ground'; s.add(r)
  const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(22, 15.5, 8.5) }), white = new THREE.MeshStandardMaterial({ color: 0xd8d8d2, roughness: .8 })
  for (let z = -42; z <= 42; z += 4) for (const x of [-2.6, 2.6]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.28, .05, 1.9), lm); b.position.set(x, 3.98, z); b.rotation.z = x > 0 ? -.38 : .38; s.add(b) }
  for (const x of [-4.1, 4.1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(.12, L), white); b.rotation.x = -Math.PI / 2; b.position.set(x, .004, 0); s.add(b) }
  for (const z of [-24, -8, 8, 24]) { const p = new THREE.PointLight(0xffc98a, 52, 0, 2); p.position.set(0, 3.5, z); s.add(p) }
  s.add(new THREE.HemisphereLight(0xffcf98, 0x6a5238, .55))
  return s
}

// node check.mjs [car] : size, wheels on the ground, triangle limits, part names, files. Reads work/info.json and out/.
import fs from 'node:fs'
const car = process.argv[2] ?? 'crown-comfort', S = (await import(`./cars/${car}.js`)).default, I = JSON.parse(fs.readFileSync('work/info.json')); let bad = 0
const ok = (t, v, extra = '') => { console.log(v ? 'pass' : 'FAIL', t, extra); if (!v) bad++ }
const LIMIT = [16000, 2000], NAMES = [['body', 'glass', 'taxi', 'badges', 'wheel_FR', 'wheel_FL', 'wheel_RR', 'wheel_RL'], ['body', 'glass', 'taxi', 'wheel_FR', 'wheel_FL', 'wheel_RR', 'wheel_RL']]
I.forEach((l, i) => {
  const n = i ? 'far ' : 'near', mm = (a, b) => Math.round((a - b) * 1000), near = (a, b, t) => Math.abs(a - b) <= t
  const L = mm(l.shell.max[2], l.shell.min[2]), W = mm(l.shell.max[0], l.shell.min[0]), H = mm(l.shell.max[1], 0)
  ok(`${n} length ${L} mm, real ${S.long * 1000}`, near(L, S.long * 1000, 15)); ok(`${n} width ${W} mm, real ${S.wide * 1000}`, near(W, S.wide * 1000, 15)); ok(`${n} height ${H} mm, real ${S.high * 1000}`, near(H, S.high * 1000, 15))
  ok(`${n} wheels touch the ground`, Math.abs(l.wheels[0][1]) < .001, `${(l.wheels[0][1] * 1000).toFixed(2)} mm`); ok(`${n} wheelbase ${mm(l.axles[1], l.axles[0])} mm, real ${S.wheelbase}`, near(mm(l.axles[1], l.axles[0]), S.wheelbase, 2))
  ok(`${n} triangles ${l.total}, limit ${LIMIT[i]}`, l.total <= LIMIT[i]); ok(`${n} part names`, NAMES[i].every(k => l.names.includes(k)) && l.names.length === NAMES[i].length, l.names.join(' ')); ok(`${n} no broken numbers`, l.bad === 0)
})
// places where two drawings meet must match, except on the lamp edges and the window and gutter trim, where a line is meant to be
JSON.parse(fs.readFileSync('work/joins.json')).forEach((r, i) => { const stray = Object.entries(r.out).flatMap(([k, v]) => v.filter(p => !S.lampEdge.some(z => Math.abs(p[2] - z) < .035) && p[1] < 1.38).map(p => k + ' ' + p)); ok(`${i ? 'far ' : 'near'} paint joins, ${r.joins} checked`, !stray.length, stray.slice(0, 5).join(' | ')) })
for (const f of ['near.glb', 'far.glb', 'mask.near.png', 'mask.far.png', 'glow.near.png', 'glow.far.png']) ok('file ' + f, fs.existsSync(`out/${car}.${f}`) && fs.statSync(`out/${car}.${f}`).size > 1000)
for (const f of ['near', 'far']) { const b = fs.readFileSync(`out/${car}.${f}.glb`), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); ok(`${f}.glb has its parts by name`, NAMES[f === 'near' ? 0 : 1].every(k => j.nodes.some(q => q.name === k))) }
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0)

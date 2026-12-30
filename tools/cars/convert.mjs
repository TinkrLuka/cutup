// Turns the finished shaders of the browser game (tools/cars/shaders.mjs) into Godot shaders: node tools/cars/convert.mjs <folder with them> <game/carlook>
// Same arithmetic, other names. Shaders that differ only in a few numbers become one, with the numbers as settings.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
const [from, to] = process.argv.slice(2), all = JSON.parse(readFileSync(`${from}/materials.json`, 'utf8'));
mkdirSync(`${to}/shaders`, { recursive: true });

// numbers every car material shares: handed over once a picture, see numbers.gd
export const SHARED = { s_car: 'vec2', s_ahead: 'vec2', s_at: 'vec2', s_floor: 'float', s_tail: 'vec4', s_streetSize: 'vec2', s_glareMost: 'float', s_daylight: 'float', p_night: 'vec3', p_mirror: 'vec3', p_gloss: 'float',
  n_count: 'int', n_beacon: 'vec4', n_travel: 'float', n_mirrored: 'float', n_tunnel: 'vec2', n_street: 'vec2', n_neon: 'vec3', n_tube: 'vec3' };
const FIXED = { n_lamps: '1.0', n_heads: '1.0', n_side: '( -1.0 )', n_byPart: '1.0', n_partStart: '0.0', n_townAt: 'vec2( 0.0 )' };
const ROWS = { s_caught: 0, s_caughtSoft: 1, n_tones: 2, n_cars: 3, n_sizes: 4 };
const close = (t, i) => { const o = t[i], c = { '(': ')', '[': ']' }[o]; let d = 0; for (; i < t.length; i++) { if (t[i] === o) d++; else if (t[i] === c && !--d) return i; } throw new Error('open bracket'); };
const esc = (x) => x.replace(/[$]/g, '\\$&');

function parts(text) {
  const p = { uniforms: {}, varyings: {}, attributes: {}, vars: '', codes: '', body: '' };
  for (const m of text.matchAll(/layout\( std140 \) uniform \w+ \{([^}]*)\};/g)) for (const u of m[1].matchAll(/(\w+) (\w+);/g)) p.uniforms[u[2]] = { type: u[1] };
  for (const m of text.matchAll(/^uniform (\w+) (\w+);/gm)) p.uniforms[m[2]] = { type: m[1] };
  for (const m of text.matchAll(/^uniform (NodeBuffer\w+) \{\s*(\w+) (\w+)\[(\d+)\];/gm)) p.uniforms[m[3]] = { type: m[2], list: Number(m[4]), block: m[1] };
  for (const m of text.matchAll(/^(flat )?(?:smooth centroid )?(?:out|in) (\w+) (\w+);/gm)) p.varyings[m[3]] = { type: m[2], flat: !!m[1] };
  for (const m of text.matchAll(/^layout\( location = \d+ \) in (\w+) (\w+);/gm)) p.attributes[m[2]] = m[1];
  const cut = (a, b) => { const i = text.indexOf(a) + a.length; return text.slice(i, text.indexOf(b, i)); };
  p.vars = cut('// vars\n', '// codes'); p.codes = cut('// codes', 'void main() {');
  p.locals = [...cut('// varyings', '// vars').matchAll(/^(\w+) (\w+);/gm)].map((m) => `${m[1]} ${m[2]};`).join('\n');
  const b = text.slice(text.indexOf('void main() {')); p.body = b.slice(b.indexOf('// flow'), b.lastIndexOf('}')).replace(/\t?\/\/.*\n/g, '');
  return p;
}

function convert(name, m) {
  const V = parts(readFileSync(`${from}/${m.shader}.vert`, 'utf8')), F = parts(readFileSync(`${from}/${m.shader}.frag`, 'utf8')), told = m.uniforms, U = { ...V.uniforms, ...F.uniforms };
  let v = V.body, f = F.body, codes = F.codes; const params = {}, need = {}, head = [];
  const both = (g) => { v = g(v); f = g(f); codes = g(codes); };
  const word = (a, b) => both((t) => t.replace(new RegExp(`(?<![\\w.])${esc(a)}(?!\\w)`, 'g'), b));

  // the one pane that is drawn nearer than it is: its own place seen from the eye, instead of a way there and back over the screen
  f = f.replace(/\( cameraProjectionMatrixInverse \* v_clipSpace \)/g, 'v_clipSpace');
  v = v.replace(/\n\tvec4 VERTEX_nodeConst(\d+) = \( cameraProjectionMatrix \* (.*) \);\n\tv_clipSpace = VERTEX_nodeConst\1;/, (_, k, x) => `\n\tv_clipSpace = ${x};\n\tVERTEX = v_clipSpace.xyz;`);
  // lamps: five of them, in the order the code meets them
  let n = 0; const lamp = {};
  f = f.replace(/vec3 (\w+) = \( (nodeUniform\d+) - (v_positionView|positionView) \);/g, (_, c, at, me) => { lamp[c] = n; return `vec3 ${c} = ( ( VIEW_MATRIX * vec4( car_lamp_at${n++}, 1.0 ) ).xyz - ${me} );`; });
  f = f.replace(/\( nodeUniform\d+ \* vec3\( (fn\d+)\( length\( (\w+) \), nodeUniform\d+, nodeUniform\d+ \) \) \)/g, (_, fn, c) => `( car_lamp_light${lamp[c]} * vec3( ${fn}( length( ${c} ), 0.0, 2.0 ) ) )`);
  for (let i = 0; i < n; i++) { need[`car_lamp_at${i}`] = 'vec3'; need[`car_lamp_light${i}`] = 'vec3'; }
  // which way up a picture is stored: all of ours count rows from the top
  both((t) => t.replace(/bool\( (nodeUniform\d+) \)/g, 'false'));
  // place and turn of the object
  v = v.replace(/\( cameraViewMatrix \* (nodeUniform\d+) \)/g, 'MODEL_VIEW');
  for (const [k, u] of Object.entries(V.uniforms)) if (u.type === 'mat4' && k.startsWith('nodeUniform')) { v = v.replace(new RegExp(`(?<!\\w)${k}(?!\\w)`, 'g'), 'MODEL_MATRIX'); }
  v = v.replace(/MODEL_VIEW/g, '( VIEW_MATRIX * MODEL_MATRIX )');
  f = f.replace(/\( (nodeUniform\d+) \* vec4\( (\w+), 1\.0 \) \)\.xyz/g, '$2'); // the still sky is never turned
  // pictures laid several times over a surface: just a factor
  f = f.replace(/\( (nodeUniform\d+) \* vec3\( (\w+), 1\.0 \) \)\.xy/g, '( $2 * REPEAT )');
  { let at = 0, k = 0; while ((at = f.indexOf('REPEAT', at)) >= 0) { const t = /texture\( (nodeUniform\d+),/.exec(f.slice(at)); const id = `repeat${k++}`; params[id] = { type: 'vec2', value: told[t[1]].repeat }; f = f.slice(0, at) + id + f.slice(at + 6); at += id.length; } }

  // lists that all share: rows of one small picture of numbers
  for (const [k, u] of Object.entries(U)) if (u.list) {
    const what = told[u.block], own = typeof what === 'object'; if (!what) throw new Error(`${name}: ${u.block}`);
    if (own) { params[k] = { type: 'vec4', list: u.list, value: what.list.map((x) => [...x, 0, 0, 0].slice(0, 4)) }; continue; }
    need.car_numbers = 'sampler2D';
    both((t) => { let i; const re = new RegExp(`(?<!\\w)${k}\\[`); while ((i = t.search(re)) >= 0) { const o = i + k.length, e = close(t, o); t = `${t.slice(0, i)}texelFetch( car_numbers, ivec2( int(${t.slice(o + 1, e)}), ${ROWS[what]} ), 0 )${t.slice(e + 1)}`; } return t; });
  }
  // the numbers of one traffic car: where it is on the road, in the world, its paint
  if (/^(crowd|cracked|open)\b/.test(name) && /body|glass|wind|cabin|MeshBasicNode/.test(name)) {
    const ride = /\bsin\( ([\w]+)\.z \)/.exec(f)?.[1], spot = /v_positionWorld - (\w+)\.xyz/.exec(f)?.[1], names = new Set([...f.matchAll(/\b(node(?:Varying|Uniform)\d+)\b/g)].map((x) => x[1]).filter((x) => (F.varyings[x] ?? U[x])?.type === 'vec4' && !U[x]?.list && x !== ride && x !== spot));
    if (names.size !== 1) throw new Error(`${name}: which one is the paint? ${[...names]}`); const tint = [...names][0];
    for (const [a, b] of [[ride, 'v_ride'], [spot, 'v_spot'], [tint, 'v_tint']]) { // in the corner part the crowd has its own names for them
      const given = new RegExp(`\\n\\t${a} = (\\w+);`).exec(v); if (given) { v = v.replace(given[0], ''); v = v.replace(new RegExp(`(?<!\\w)${given[1]}(?!\\w)`, 'g'), b); }
      word(a, b); delete V.varyings[a]; delete F.varyings[a]; V.varyings[b] = { type: 'vec4', flat: true };
    }
    need.car_rides = 'sampler2D'; const who = m.instanced ? 'int( INSTANCE_CUSTOM.x + 0.5 )' : 'who'; if (!m.instanced) head.push('instance uniform int who = 0;');
    v = `\n\t{ int i = ${who}; v_ride = texelFetch( car_rides, ivec2( i, 0 ), 0 ); v_spot = texelFetch( car_rides, ivec2( i, 1 ), 0 ); v_tint = texelFetch( car_rides, ivec2( i, 2 ), 0 ); }\n${v}`;
  }
  // Godot has placed each member of a crowd already
  v = v.replace(/\n\tpositionLocal = \( mat4\( nodeAttribute\d.*\n/, '\n').replace(/\n\tmat4 nodeConst\d+ = mat4\( nodeAttribute.*\n/, '\n').replace(/\n\tnormalLocal = normalize\( \( transpose\( inverse\( mat3.*\n/, '\n');
  // fields of a corner
  const rim = V.attributes.hurt && !V.attributes.rest && !/^(crowd|cracked|open)/.test(name);
  if (V.attributes.color === 'vec4') v = v.replace(/(?<![\w.])color(?!\w)/g, 'COLOR');
  const WHERE = { uv: 'UV', _ao: 'CUSTOM0.x', hurt: 'CUSTOM0.y', aCover: 'CUSTOM0.z', core: 'CUSTOM0.x', rest: 'CUSTOM1.xyz', paneAt: 'UV2', color: m.instanced && /MeshBasicMaterial\.2|MeshBasicMaterial\.4|MeshStandard/.test(name) ? 'COLOR.xyz' : 'CUSTOM1.xyz', aLook: 'INSTANCE_CUSTOM', aSeed: 'INSTANCE_CUSTOM.xy', nodeAttribute4: 'INSTANCE_CUSTOM.xyz' };
  if (rim) v = v.replace(/(nodeVarying\d+) = position;/g, '$1 = CUSTOM1.xyz;');
  for (const a of Object.keys(V.attributes)) if (WHERE[a]) v = v.replace(new RegExp(`(?<![\\w.])${a}(?!\\w)`, 'g'), WHERE[a]);
  v = v.replace(/gl_InstanceID/g, 'INSTANCE_ID');

  // pictures
  const srgb = [], used = (k) => new RegExp(`(?<!\\w)${k}(?!\\w)`).test(v + f + codes);
  both((t) => t.replace(/\( at\.x < -3000\.0 \)|\( (\w+)\.x < -3000\.0 \)/g, 'false'));
  for (const [k, u] of Object.entries(U)) if (/^sampler/.test(u.type) && used(k)) {
    const t = told[k]; let id = null;
    if (u.type === 'samplerCube') id = t.space === 'srgb-linear' ? 'sky' : 'car_env';
    else if (t.format === 1030 && t.size[0] === 16) id = 'lut';
    if (id === 'car_env') { need.car_env = 'samplerCube'; word(k, id); continue; }
    const wrap = t.wrap[0] === 1000 ? 'repeat_enable' : 'repeat_disable', hint = u.type === 'samplerCube' ? 'filter_linear_mipmap' : `${t.space === 'srgb' ? 'source_color, ' : ''}${t.min === 1008 ? 'filter_linear_mipmap_anisotropic' : 'filter_linear'}, ${wrap}`;
    if (t.wrap[0] === 1000 && t.wrap[1] === 1001) f = f.replace(new RegExp(`texture\\( ${k}, (\\w+) \\)`, 'g'), `texture( ${k}, vec2( $1.x, clamp( $1.y, 0.002, 0.998 ) ) )`);
    if (t.wrap[0] === 1002) { let i = 0; while ((i = f.indexOf(`texture( ${k}, `, i)) >= 0) { const o = i + 7, e = close(f, o), arg = f.slice(o + 2 + k.length + 2, e); f = `${f.slice(0, i)}texture( ${k}, car_mirror(${arg}) )${f.slice(e + 1)}`; i += 9; } head.push('vec2 car_mirror( vec2 p ) { return 1.0 - abs( mod( p, 2.0 ) - 1.0 ); }'); }
    params[id ?? k] = { type: u.type, hint, picture: t.id, src: t.src ?? '', space: t.space, order: id }; if (id) word(k, id);
  }
  // everything else is either shared, fixed, or a setting of the material
  for (const [k, u] of Object.entries(U)) {
    if (u.list || /^sampler/.test(u.type) || !used(k)) continue;
    if (FIXED[k]) { word(k, FIXED[k]); continue; }
    if (SHARED[k]) { need['car_' + k] = SHARED[k]; word(k, 'car_' + k); continue; }
    if (/^camera|^modelNormal/.test(k)) continue;
    if (u.type === 'int') { word(k, '0'); continue; } // which of two places a mesh counts its metres in: the road
    params[k] = { type: u.type, value: told[k] };
  }
  both((t) => t.replace(/cameraViewMatrix/g, 'VIEW_MATRIX').replace(/cameraWorldMatrix/g, 'INV_VIEW_MATRIX').replace(/cameraProjectionMatrixInverse/g, 'INV_PROJECTION_MATRIX').replace(/cameraProjectionMatrix/g, 'PROJECTION_MATRIX').replace(/cameraPosition/g, 'CAMERA_POSITION_WORLD').replace(/modelNormalMatrix/g, /INSTANCE_CUSTOM/.test(v) ? 'transpose( inverse( mat3( MODEL_MATRIX ) ) )' : 'MODEL_NORMAL_MATRIX').replace(/gl_FrontFacing/g, 'FRONT_FACING').replace(/dFdy\(/g, 'car_dy('));

  // leave the last step, from the eye to the screen, to Godot
  const nearer = /VERTEX = v_clipSpace/.test(v), pull = m.offset ? 0.0012 * -m.offset : 0;
  const moved = /positionLocal = (?!position;)/.test(v);
  let end = ''; if (nearer) end = ''; else if (pull) end = `\tVERTEX = v_positionView * ( 1.0 - ${pull.toFixed(5)} );\n`; else if (moved) end = '\tVERTEX = positionLocal;\n';
  v = v.split('\n').filter((l) => !/gl_Position|gl_PointSize|VERTEX_v_modelViewProjection/.test(l)).join('\n');
  const eye = nearer || pull, decl = (t) => t.split('\n').filter((l) => l.trim() && !/VERTEX_v_model/.test(l)).map((l) => '\t' + l.trim()).join('\n');
  const names = { ...V.varyings, ...F.varyings }, modes = ['unshaded', 'fog_disabled', 'shadows_disabled', 'ambient_light_disabled'];
  modes.push(m.side === 2 ? 'cull_disabled' : m.side === 1 ? 'cull_front' : 'cull_back'); if (eye) modes.push('skip_vertex_transform');
  if (m.transparent) modes.push(m.blending === 5 ? 'blend_premul_alpha' : m.blending === 2 ? 'blend_add' : 'blend_mix', m.depthWrite ? 'depth_draw_always' : 'depth_draw_never');
  f = f.replace(/discard;/g, 'discard;');
  const text = [`shader_type spatial;\nrender_mode ${modes.join(', ')};`, ...Object.keys(need).sort().map((k) => `global uniform ${need[k]} ${k}${need[k] === 'samplerCube' ? ' : filter_linear_mipmap' : /^sampler/.test(need[k]) ? ' : filter_nearest' : ''};`), 'UNIFORMS',
    ...[...new Set(head)], ...Object.entries(names).map(([k, x]) => `varying ${x.flat ? 'flat ' : ''}${x.type} ${k};`), codes.includes('car_dy(') || f.includes('car_dy(') ? '#define car_dy(x) ( -dFdy( x ) )' : '', codes.trim(),
    `void vertex() {\n\tvec3 position = VERTEX;${/\bnormal\b/.test(v) ? '\n\tvec3 normal = NORMAL;' : ''}\n${decl(V.locals)}\n${decl(V.vars)}\n${v.trimEnd()}\n${end}}`,
    `void fragment() {\n\tvec4 fragColor;\n${decl(F.vars)}\n${f.trimEnd()}\n\tALBEDO = fragColor.rgb;${m.transparent ? '\n\tALPHA = fragColor.a;' : ''}\n}`].filter(Boolean).join('\n');
  return { text, params, used: need };
}

// one name for one thing, in the order they come up
function settle(c) {
  const seen = new Map(), count = {}; let t = c.text;
  const kind = { nodeVar: 'a', nodeConst: 'c', nodeVarying: 'vy', nodeUniform: 'u', fn: 'fn' };
  t = t.replace(/\b(nodeVarying|nodeVar|nodeConst|nodeUniform|fn)(\d+)\b/g, (x, k) => { if (!seen.has(x)) { count[k] = (count[k] ?? 0) + 1; seen.set(x, `${kind[k]}${count[k] - 1}`); } return seen.get(x); });
  c.params = Object.fromEntries(Object.entries(c.params).map(([k, p]) => [seen.get(k) ?? k, p])); c.text = t; return c;
}
const made = {}; for (const [name, m] of Object.entries(all)) { if (m.error || /flare/.test(name)) continue; try { made[name] = settle(convert(name, m)); } catch (e) { console.log('FAILED', name, String(e.stack).split('\n').slice(0, 3).join(' | ')); } }

// shaders alike but for a few numbers become one
const NUM = /(?<![\w.])\d+\.\d+(?:e-?\d+)?(?![\w.])/g, sets = new Map();
for (const [name, c] of Object.entries(made)) { const key = c.text.replace(NUM, '#') + JSON.stringify(Object.entries(c.params).map(([k, p]) => [k, p.type, p.hint, p.list])); if (!sets.has(key)) sets.set(key, []); sets.get(key).push(name); }
for (const f of readdirSync(`${to}/shaders`)) if (/^c_/.test(f)) unlinkSync(`${to}/shaders/${f}`);
const table = {}; let files = 0;
for (const names of sets.values()) {
  const nums = names.map((n) => made[n].text.match(NUM) ?? []), diff = nums[0].map((_, i) => i).filter((i) => nums.some((l) => l[i] !== nums[0][i]));
  // the same change in several places is one setting
  const slot = new Map(), of = {}; for (const i of diff) { const k = nums.map((l) => l[i]).join('|'); if (!slot.has(k)) slot.set(k, `k${slot.size}`); of[i] = slot.get(k); }
  let i = 0; const first = made[names[0]]; let text = first.text.replace(NUM, (x) => of[i++] ?? x);
  names.forEach((n, j) => { for (const [k, id] of slot) made[n].params[id] = { type: 'float', value: Number(k.split('|')[j]) }; });
  const lines = Object.entries(first.params).sort(([a], [b]) => a < b ? -1 : 1).map(([k, p]) => `uniform ${p.type} ${k}${p.list ? `[${p.list}]` : ''}${p.hint ? ` : ${p.hint}` : ''};`);
  text = text.replace('UNIFORMS', lines.join('\n'));
  const id = 'c_' + createHash('sha1').update(text).digest('hex').slice(0, 6); writeFileSync(`${to}/shaders/${id}.gdshader`, `// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.\n// ${names.slice(0, 6).join(', ')}\n${text}\n`); files++;
  for (const n of names) table[n] = { shader: id, order: all[n].order, transparent: all[n].transparent, params: made[n].params };
}
writeFileSync(`${from}/table.json`, JSON.stringify(table)); console.log(Object.keys(made).length, 'materials,', files, 'shaders'); for (const names of sets.values()) console.log(table[names[0]].shader, names.length, names.slice(0, 5).join(' '), Object.keys(table[names[0]].params).filter((k) => /^k\d/.test(k)).join(','));

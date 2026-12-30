// Turns the finished shaders of the browser game (tools/shaders.mjs) into Godot shaders.
// node tools/convert.mjs <folder with the printed shaders>  ->  game/roads/shaders/*.gdshader
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const from = process.argv[2], to = new URL('../game/roads/shaders/', import.meta.url).pathname; mkdirSync(to, { recursive: true });
const ALL = { wall: 'wall', 'area-wall': 'area-wall', advert: 'advert', asphalt: 'asphalt', plain: 'plain', panels: 'panels', tubes: 'tubes', concrete: 'concrete', metal: 'metal', glow: 'glow', halo: 'halo', tiles: 'tiles', rainbow: 'rainbow', water: 'water', board: 'board', other0: 'ground', other19: 'quay', other20: 'quay-lamps', other21: 'quay-land', other22: 'quay-houses' };
const PLACE = { position: 'VERTEX', normal: 'NORMAL', uv: 'UV', place: 'CUSTOM0.xyz', lean: 'CUSTOM1.xyz', data: 'CUSTOM2', info: 'CUSTOM2', tint: 'CUSTOM3.xyz', spot: 'VERTEX', glow: 'CUSTOM0.xyz', wide: 'CUSTOM0.w' };
const texture = (t) => t.src ? 'p_' + t.src.split('/').pop().split('.')[0] : t.kind === 'CanvasTexture' ? 'p_signs' : t.kind === 'DataArrayTexture' ? `p_photos${t.size[2]}` : t.data === 'Uint16Array' ? (t.size[0] === 1280 ? 'p_field' : 'p_town') : null;
const members = (glsl) => { const out = {}; for (const [, body] of glsl.matchAll(/layout\( std140 \) uniform \w+ \{([\s\S]*?)\};/g)) for (const [, type, name] of body.matchAll(/(\w+) (\w+);/g)) out[name] = type; return out; };
const main = (glsl) => { const a = glsl.indexOf('void main() {') + 13; return glsl.slice(a, glsl.lastIndexOf('}')).split('\n').filter((l) => l.trim() && !/^\s*\/\//.test(l)).join('\n'); };
const vars = (glsl) => { const a = glsl.indexOf('// vars'), b = glsl.indexOf('// codes'); return glsl.slice(a + 7, b).split('\n').filter((l) => l.trim()).map((l) => '\t' + l.trim()).join('\n'); };
/** GLSL leaves the power of a negative number open; a square is a square */
const words = (s) => s.replace(/\bpow\(/g, 'xpow(').replace(/\[ (\d+)u \]/g, '[ $1 ]').replace(/mat2\( (\w+), (\w+), \( - (\w+) \), (\w+) \)/g, 'mat2( vec2( $1, $2 ), vec2( - $3, $4 ) )').replace(/\bcameraPosition\b/g, 'CAMERA_POSITION_WORLD').replace(/\bcameraViewMatrix\b/g, 'VIEW_MATRIX').replace(/\bcameraProjectionMatrix\b/g, 'PROJECTION_MATRIX');
const globals = new Map();
for (const [id, name] of Object.entries(ALL)) {
  const d = JSON.parse(readFileSync(`${from}/${id}.json`, 'utf8')), u = d.uniforms, all = { ...members(d.vertexShader), ...members(d.fragmentShader) };
  let v = main(d.vertexShader), f = main(d.fragmentShader), head = [], names = {};
  const swap = (a, b) => { const r = new RegExp(`\\b${a}\\b`, 'g'); v = v.replace(r, b); f = f.replace(r, b); };
  for (const [n, type] of Object.entries(all)) {
    if (/^camera/.test(n)) continue;
    if (n === 'n_partStart') { head.push('instance uniform float n_partStart = 0.0;'); continue; }
    if (n === 'n_mirrored') continue;
    if (n.startsWith('n_')) { globals.set(n, type); head.push(`global uniform ${type} ${n};`); continue; }
    const value = u[n];
    if (type === 'uint') { swap(n, 'false'); f = f.replace(/bool\( false \)/g, 'false'); v = v.replace(/bool\( false \)/g, 'false'); }
    else if (type === 'mat4') swap(n, /board|advert/.test(name) && new RegExp(`${n} \\* vec4\\( cameraPosition`).test(v) ? 'inverse( MODEL_MATRIX )' : 'MODEL_MATRIX');
    else if (type === 'mat3') swap(n, 'MODEL_NORMAL_MATRIX');
    else if (type === 'int') swap(n, '0');
    else if (type === 'float' && (new RegExp(`DiffuseColor.w \\* ${n} `).test(f))) swap(n, '1.0');
    else if (name === 'halo' && type === 'float') swap(n, f.includes(`${n} * 2.6`) ? 'n_time' : '0.0');
    else if (name === 'halo' && type === 'vec2') swap(n, 'vec2( 0.5 )');
    else if (name === 'asphalt') swap(n, type === 'vec2' ? 'VIEWPORT_SIZE' : 'n_mirrorHigh');
    else if (name.startsWith('quay') && type === 'vec2') { swap(n, 'n_shoreAt'); globals.set('n_shoreAt', 'vec2'); if (!head.includes('global uniform vec2 n_shoreAt;')) head.push('global uniform vec2 n_shoreAt;'); }
    else { console.log(name, 'unknown', type, n, value); swap(n, type === 'float' ? '0.0' : `${type}( 0.0 )`); }
  }
  if (name === 'halo' && !head.some((l) => l.includes('n_time'))) { head.push('global uniform float n_time;'); globals.set('n_time', 'float'); }
  // lists of numbers: cars, their sizes, lamp colours, lines of the shore
  for (const glsl of [d.vertexShader, d.fragmentShader]) for (const [, block, type, n, many] of glsl.matchAll(/uniform (NodeBuffer_\w+) \{\s*(\w+) (\w+)\[(\d+)\];/g)) {
    const told = String(u[block] ?? '').replace('list ', '').trim(), real = told || 'n_lines', size = real === 'n_lines' ? 3 : real === 'n_tones' ? 5 : 14;
    swap(n, real); const line = `uniform ${type} ${real}[${size}];`; if (!head.includes(line)) head.push(line); void many;
  }
  let mirror = 0;
  for (const glsl of [d.fragmentShader]) for (const [, type, n] of glsl.matchAll(/uniform (sampler2D(?:Array)?) (\w+);/g)) {
    const t = u[n]; let p = texture(t);
    if (!p) { p = ['p_mirror', 'p_damp', 'p_dry'][mirror++]; if (p === 'p_mirror') f = f.replace(new RegExp(`textureLod\\( ${n}, `, 'g'), 'mirrored_lod( '); }
    swap(n, p);
    const hint = p === 'p_mirror' ? null : [t.space === 'srgb' ? 'source_color' : null, t.mips ? 'filter_linear_mipmap_anisotropic' : 'filter_linear', t.wrap[0] === 1000 ? 'repeat_enable' : 'repeat_disable'].filter(Boolean).join(', ');
    const line = hint ? `uniform ${type} ${p} : ${hint};` : [0, 1, 2, 3].map((i) => `uniform sampler2D p_mirror${i} : filter_linear, repeat_disable;`).join('\n'); if (!head.includes(line)) head.push(line);
  }
  if (name === 'asphalt') f = f.replace(/\( vec2\( gl_FragCoord\.xy\.x, \( VIEWPORT_SIZE\.y - gl_FragCoord\.xy\.y \) \) \/ VIEWPORT_SIZE \)/g, 'SCREEN_UV');
  if (/in vec3 data;/.test(d.vertexShader)) PLACE.data = 'CUSTOM2.xyz'; else PLACE.data = 'CUSTOM2';
  // corners
  v = v.replace(/^\s*(modelViewMatrix|v_positionView|VERTEX_v_modelViewProjection|gl_Position|gl_PointSize|v_normalViewGeometry|normalViewGeometry) .*$/gm, (l) => name === 'halo' && /modelViewMatrix =|v_positionView =/.test(l) ? l : '');
  v = v.replace(/v_normalWorldGeometry = .*;/, 'v_normalWorldGeometry = normalize( MODEL_NORMAL_MATRIX * normalLocal );');
  for (const [a, b] of Object.entries(PLACE)) { if (!new RegExp(`in \\w+ ${a};`).test(d.vertexShader)) continue; v = v.replace(new RegExp(`(?<![\\w.])${a}\\b`, 'g'), b === 'VERTEX' && a === 'position' ? 'corner' : b); }
  const varyings = [...d.vertexShader.matchAll(/^out (\w+) (\w+);/gm)].map(([, t, n]) => `varying ${t} ${n};`), wants = /n_mirrored/;
  const local = [...d.vertexShader.matchAll(/^(vec3|vec4|float) (positionLocal|normalLocal|v_positionView);/gm)].map(([, t, n]) => `\t${t} ${n};`);
  if (name === 'halo') { v = v.replace(/\bcorner\.xy\b/g, '( UV - vec2( 0.5 ) )').replace(/positionLocal = corner;/, 'positionLocal = VERTEX;'); }
  const place = name === 'halo' ? '\tPOSITION = PROJECTION_MATRIX * v_positionView;\n\tvec3 world = ( INV_VIEW_MATRIX * v_positionView ).xyz;' : `\tvec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;\n\tPOSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );`;
  const pull = name === 'tiles' ? '\tif ( CAMERA_VISIBLE_LAYERS == 1u ) POSITION.z *= 1.0004; // lies on the road without fighting it\n' : '';
  const modes = ['unshaded', 'fog_disabled', d.side === 2 ? 'cull_disabled' : 'cull_back', ...(d.blending === 2 ? ['blend_add', 'depth_draw_never'] : [])];
  head.push('global uniform vec4 n_roadPlane;'); if (name === 'asphalt') head.push('global uniform float n_mirrorHigh;');
  f = f.replace(/fragColor = (.*);/, 'vec4 fragColor = $1;\n\tALBEDO = fragColor.xyz;' + (d.blending === 2 ? '\n\tALPHA = 1.0;' : ''));
  const out = `// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode ${modes.join(', ')};

${head.join('\n')}

${varyings.join('\n')}

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }
${name === 'asphalt' ? `vec4 mirrored_lod( vec2 at, float level ) {
	if ( level < 1.0 ) return mix( textureLod( p_mirror0, at, 0.0 ), textureLod( p_mirror1, at, 0.0 ), max( level, 0.0 ) );
	if ( level < 2.0 ) return mix( textureLod( p_mirror1, at, 0.0 ), textureLod( p_mirror2, at, 0.0 ), level - 1.0 );
	return mix( textureLod( p_mirror2, at, 0.0 ), textureLod( p_mirror3, at, 0.0 ), min( level - 2.0, 1.0 ) );
}
` : ''}
void vertex() {
	vec3 corner = VERTEX;
${wants.test(v) ? '\tfloat n_mirrored = CAMERA_VISIBLE_LAYERS == 1u ? 0.0 : 1.0;\n' : ''}${local.join('\n')}
${vars(d.vertexShader).split('\n').filter((l) => !/positionLocal|normalLocal|v_positionView/.test(l) && !/modelViewMatrix/.test(l) || /modelViewMatrix =/.test(v)).join('\n')}
${words(v).split('\n').filter((l) => l.trim()).join('\n')}
${place}
${pull}	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
${wants.test(f) ? '\tfloat n_mirrored = CAMERA_VISIBLE_LAYERS == 1u ? 0.0 : 1.0;\n' : ''}${vars(d.fragmentShader)}
${words(f)}
}
`;
  writeFileSync(`${to}${name}.gdshader`, out);
}
const zero = { float: '0.0', int: '1', vec2: 'Vector2(0, 0)', vec3: 'Vector3(0, 0, 0)', vec4: 'Vector4(0, 0, 0, 0)' };
globals.set('n_roadPlane', 'vec4'); globals.set('n_mirrorHigh', 'float');
const lines = [...globals].sort().map(([n, t]) => `${n}={\n"type": "${t}",\n"value": ${zero[t]}\n}`).join('\n');
const p = new URL('../game/project.godot', import.meta.url).pathname, old = readFileSync(p, 'utf8').replace(/\n\[shader_globals\][\s\S]*?(?=\n\[\w|$)/, '').trimEnd();
writeFileSync(p, `${old}\n\n[shader_globals]\n\n${lines}\n`);
console.log(globals.size, 'shared numbers');

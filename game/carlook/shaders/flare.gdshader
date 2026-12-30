// The soft light around a lamp, by hand from `flare` in browser/src/world/tokyo.ts: always faces the eye.
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled, skip_vertex_transform;
uniform vec3 colour = vec3(1.0, 0.06, 0.03);
void vertex() {
	float size = length(MODEL_MATRIX[0].xyz);
	VERTEX = (VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0)).xyz + vec3(VERTEX.xy * size, 0.0);
}
void fragment() {
	float r = length(UV - 0.5) * 2.0;
	ALBEDO = colour * exp(r * -6.0) * 0.3 * smoothstep(1.0, 0.6, r);
	ALPHA = 1.0;
}

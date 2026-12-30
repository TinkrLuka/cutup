shader_type spatial;
// Low cloud lit from below by the city: brown at the horizon, almost black above (browser/src/world/tokyo.ts)
render_mode unshaded, fog_disabled, cull_disabled, depth_draw_never;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 way;
void vertex() {
	vec4 far = INV_PROJECTION_MATRIX * vec4(VERTEX.xy * 2.0, 0.5, 1.0);
	way = mat3(INV_VIEW_MATRIX) * (far.xyz / far.w);
	POSITION = vec4(VERTEX.xy * 2.0, 0.0, 1.0);
}
void fragment() {
	vec3 n = normalize(way);
	float y = n.y, patchy = sin(n.x * 5.0 + n.z * 3.0) * sin(n.z * 7.0 - n.x * 2.0 + y * 9.0) * 0.12 + 1.0;
	vec2 roof = n.xz / (max(y, 0.05) + 0.12);
	float cloud = texture(p_wear, roof * 0.11).y * 0.65 + texture(p_wear, roof * 0.31 + 0.4).z * 0.35;
	ALBEDO = mix(vec3(0.05, 0.037, 0.036), vec3(0.0065, 0.0075, 0.0135), smoothstep(-0.02, 0.36, y)) * patchy
		+ mix(vec3(0.036, 0.024, 0.019), vec3(0.012, 0.01, 0.011), smoothstep(0.0, 0.7, y)) * smoothstep(0.38, 0.8, cloud) * smoothstep(-0.02, 0.1, y);
}

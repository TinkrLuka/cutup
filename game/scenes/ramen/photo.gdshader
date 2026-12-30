shader_type spatial;
// a photographed or drawn surface that repeats: plaster, concrete, wood, tin, tiles
#include "surface.gdshaderinc"
uniform sampler2D c_map : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D n_map : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D r_map : hint_default_white, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec2 size = vec2(2.0);
uniform vec3 tint = vec3(1.0);
uniform float dirty = 0.7;
uniform float bump = 1.0;
void vertex() {
	P = VERTEX; LG = CUSTOM0; AX = main_axis(NORMAL);
	TANGENT = right_at(main_axis(NORMAL)); BINORMAL = up_at(main_axis(NORMAL));
}
void fragment() {
	vec2 m = metres_at(P, AX), uv = m / size;
	float g = grime_at(m, P, AX, dirty);
	vec3 c = texture(c_map, uv).rgb * tint;
	c *= 0.86 + 0.28 * texture(dirt, m * 0.071 + 0.3).r; // no two places alike
	ALBEDO = mix(c, c * 0.42 + vec3(0.004, 0.0035, 0.003), g);
	NORMAL_MAP = texture(n_map, uv).rgb; NORMAL_MAP_DEPTH = bump;
	ROUGHNESS = clamp(texture(r_map, uv).g + g * 0.12, 0.08, 1.0);
	vec3 l = stored_at(UV2, LG) * under_car(P, AX);
	IRRADIANCE = vec4(l, 1.0);
	SPECULAR = 0.5 * open_to_light(l);
}

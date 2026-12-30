shader_type spatial;
// old asphalt with repairs, cracks, worn white lines and two tracks polished by tyres
#include "surface.gdshaderinc"
uniform sampler2D c_map : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D n_map : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D r_map : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D wear : filter_linear_mipmap_anisotropic, repeat_disable;
void vertex() {
	P = VERTEX; LG = CUSTOM0; AX = main_axis(NORMAL);
	TANGENT = right_at(main_axis(NORMAL)); BINORMAL = up_at(main_axis(NORMAL));
}
void fragment() {
	vec2 m = P.xz;
	vec4 w = texture(wear, vec2((m.x + 50.0) / 104.0, (m.y - 1.75) / 5.6));
	vec4 d = texture(dirt, m * 0.09), f = texture(dirt, m * 0.7);
	vec2 uv = m / 1.6, uv2 = vec2(m.y, -m.x) / 2.3 + 0.37; // two sizes, turned, so that the pattern never shows
	float k = smoothstep(0.35, 0.65, d.a);
	vec3 a = mix(texture(c_map, uv).rgb, texture(c_map, uv2).rgb, k);
	float lum = dot(a, vec3(0.33));
	vec3 c = a * (0.75 + 0.5 * d.r) * mix(0.55, 1.45, w.b);
	float crack = smoothstep(0.25, 0.75, w.g);
	c *= 1.0 - 0.72 * crack;
	float paint = smoothstep(0.42, 0.60, w.r + (0.12 - lum) * 1.3 + (f.b - 0.5) * 0.5);
	c = mix(c, vec3(0.46, 0.45, 0.42) * (0.7 + 0.4 * d.a), paint);
	c *= 1.0 - 0.18 * w.a * (1.0 - paint);
	c *= 1.0 - 0.45 * smoothstep(0.5, 0.95, d.a * 0.7 + f.a * 0.4) * 0.6; // oil and old spills
	ALBEDO = c * mix(0.52, 0.85, paint); // beside night photos the scan was too pale
	NORMAL_MAP = mix(texture(n_map, uv).rgb, texture(n_map, uv2).rgb, k); NORMAL_MAP_DEPTH = 1.1 * (1.0 - 0.4 * w.a) * (1.0 - 0.5 * paint);
	float r = mix(texture(r_map, uv).g, texture(r_map, uv2).g, k);
	ROUGHNESS = clamp(r * 0.76 - w.a * 0.26 - paint * 0.10 - smoothstep(0.55, 0.85, f.a * 0.5 + d.r * 0.5) * 0.16 + crack * 0.2, 0.26, 1.0);
	vec3 l = stored_at(UV2, LG) * under_car(P, AX);
	IRRADIANCE = vec4(l, 1.0);
	SPECULAR = 0.5 * open_to_light(l);
}

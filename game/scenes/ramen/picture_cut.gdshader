shader_type spatial;
render_mode alpha_to_coverage;
#define CUT
// signs, posters, cloth: a drawn picture, some lit from behind
#include "surface.gdshaderinc"
uniform sampler2D picture : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform float rough = 0.6;
uniform float glow = 0.0;
uniform float dirty = 0.4;
void vertex() { P = VERTEX; LG = CUSTOM0; AX = main_axis(NORMAL); }
void fragment() {
	vec4 t = texture(picture, UV);
	float g = grime_at(metres_at(P, AX), P, AX, dirty * (glow > 0.5 ? 0.35 : 1.0));
	ALBEDO = mix(t.rgb, t.rgb * 0.5 + 0.005, g) * (glow > 0.5 ? 0.5 : 1.0);
	ROUGHNESS = clamp(rough + g * 0.3, 0.05, 1.0);
	vec3 l = stored_at(UV2, LG);
	IRRADIANCE = vec4(l, 1.0);
	SPECULAR = 0.5 * open_to_light(l);
	EMISSION = t.rgb * glow * (1.0 - g * 0.5);
#ifdef CUT
	ALPHA = t.a;
	ALPHA_SCISSOR_THRESHOLD = 0.5;
	ALPHA_ANTIALIASING_EDGE = 0.3;
	ALPHA_TEXTURE_COORDINATE = UV * vec2(textureSize(picture, 0));
#endif
}

shader_type spatial;
render_mode cull_disabled;
// painted metal, plastic, wood, leaves: colour and roughness come with the corners. UV.x = how strongly it glows, UV.y = how dirty it is
#include "surface.gdshaderinc"
void vertex() { P = VERTEX; LG = CUSTOM0; AX = main_axis(NORMAL); }
void fragment() {
	vec3 c = COLOR.rgb * COLOR.rgb;
	float g = UV.x > 0.5 ? 0.0 : grime_at(metres_at(P, AX), P, AX, 0.35 + UV.y * 1.2);
	ALBEDO = mix(c, c * 0.45 + vec3(0.006, 0.005, 0.004), g);
	ROUGHNESS = clamp(COLOR.a + g * 0.3 + (texture(dirt, metres_at(P, AX) * 1.7).a - 0.5) * 0.18, 0.05, 1.0);
	METALLIC = LG.a * (1.0 - g * 0.7);
	vec3 l = stored_at(UV2, LG);
	IRRADIANCE = vec4(l, 1.0);
	SPECULAR = 0.5 * open_to_light(l);
	EMISSION = c * UV.x;
}

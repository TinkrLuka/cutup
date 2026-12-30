shader_type spatial;
render_mode cull_disabled, depth_draw_never;
// clear shop window: only reflections and a little dust
#include "surface.gdshaderinc"
void vertex() { P = VERTEX; LG = CUSTOM0; AX = main_axis(NORMAL); }
void fragment() {
	float g = grime_at(metres_at(P, AX), P, AX, 0.6);
	ALBEDO = vec3(0.25); ROUGHNESS = 0.06; SPECULAR = 0.5;
	IRRADIANCE = vec4(stored_at(UV2, LG), 1.0);
	float fr = pow(1.0 - clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 5.0);
	ALPHA = clamp(0.04 + g * 0.06 + fr * 0.7, 0.0, 1.0);
}

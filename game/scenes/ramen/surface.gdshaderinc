// Shared by every surface of the street. Real light falls on it; the light of all other lamps, bounces included, was calculated once and is stored:
// big faces read it from the light map (UV2), small parts carry it at their corners (CUSTOM0.rgb).
uniform sampler2D light_map : filter_linear, repeat_disable, hint_default_black;
uniform sampler2D dirt : filter_linear_mipmap, repeat_enable;
global uniform float ramen_stored;
global uniform vec4 ramen_car; // where the car stands (x, height of its tyres, z) and which way it points: it keeps the stored light off the ground below it
varying vec3 P;
varying flat vec3 AX; // the main direction the face looks at
varying vec4 LG;
vec3 main_axis(vec3 n) {
	vec3 a = abs(n);
	return a.y > 0.7 ? vec3(0.0, sign(n.y), 0.0) : (a.x > a.z ? vec3(sign(n.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(n.z)));
}
// metres on the face: x to the right, y down
vec2 metres_at(vec3 at, vec3 ax) { return ax.y != 0.0 ? at.xz : (ax.x != 0.0 ? vec2(-at.z * ax.x, -at.y) : vec2(at.x * ax.z, -at.y)); }
vec3 right_at(vec3 ax) { return ax.y != 0.0 ? vec3(1.0, 0.0, 0.0) : (ax.x != 0.0 ? vec3(0.0, 0.0, -ax.x) : vec3(ax.z, 0.0, 0.0)); }
vec3 up_at(vec3 ax) { return ax.y != 0.0 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0); }
vec3 stored_at(vec2 uv2, vec4 lg) { return (uv2.x < 0.0 ? lg.rgb : textureLod(light_map, uv2, 0.0).rgb) * ramen_stored; }
float under_car(vec3 at, vec3 ax) {
	vec2 d = at.xz - ramen_car.xz; float h = at.y - ramen_car.y;
	if (ax.y < 0.5 || abs(h) > 0.5 || dot(d, d) > 16.0) return 1.0;
	float c = cos(ramen_car.w), s = sin(ramen_car.w); d = abs(vec2(c * d.x - s * d.y, s * d.x + c * d.y));
	vec2 q = d - vec2(0.72, 1.95); float r = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.12; // outline of the floor of the car
	return mix(0.06, 1.0, smoothstep(-0.35, 0.65, r) * 0.75 + 0.25 * smoothstep(0.0, 1.6, r));
}
// how much of the reflections a dark corner keeps
float open_to_light(vec3 l) { return clamp(dot(l, vec3(0.33)) * 60.0, 0.12, 1.0); }
// years of dirt: large stains, water marks under edges, splashes near the ground. returns 0 clean .. 1 dirty
float grime_at(vec2 m, vec3 at, vec3 ax, float amount) {
	float wall = 1.0 - abs(ax.y);
	vec4 a = texture(dirt, m * 0.13);
	float run = wall > 0.5 ? texture(dirt, vec2(m.x * 0.42, m.y * 0.11)).g : a.b;
	float g = smoothstep(0.35, 0.95, a.r * 0.6 + a.a * 0.45) * 0.55 + smoothstep(0.55, 0.95, run) * 0.5 * wall;
	g += wall * (1.0 - smoothstep(0.0, 0.55, at.y + (a.a - 0.5) * 0.4)) * 0.45;
	return clamp(g * amount, 0.0, 1.0);
}

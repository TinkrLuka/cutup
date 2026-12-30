shader_type spatial;
// The plain test road: grey with lane lines. The real road surface comes in the test scenes.
uniform float half_width = 13.6;
void fragment() {
	float x = UV.x, s = UV.y, w = fwidth(x) + 0.001;
	float lane = abs(fract((x + 11.0) / 4.4 + 0.5) - 0.5) * 4.4;
	float dash = step(abs(x), 10.0) * smoothstep(0.075 + w, 0.075 - w, lane) * step(fract(s / 12.0), 0.5);
	float side = smoothstep(0.09 + w, 0.09 - w, abs(abs(x) - 11.0));
	ALBEDO = mix(vec3(0.045), vec3(0.55), max(dash, side));
	ROUGHNESS = 0.72;
}

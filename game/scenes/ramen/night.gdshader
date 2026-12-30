shader_type sky;
// clear city night: nearly black above, a warm grey glow over the roofs, a few stars
void sky() {
	float h = clamp(EYEDIR.y, 0.0, 1.0);
	vec3 c = mix(vec3(0.036, 0.029, 0.024), vec3(0.0085, 0.0095, 0.0125), smoothstep(0.0, 0.75, sqrt(h)));
	COLOR = EYEDIR.y < 0.0 ? vec3(0.002) : c; // below the ground: dark, for the open edge of a pavement
}

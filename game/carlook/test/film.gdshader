shader_type canvas_item;
render_mode unshaded;
// the film curve the browser ends with, nothing around it
void fragment() {
	vec3 c = texture(TEXTURE, UV).rgb * (1.05 / 0.6);
	c = vec3(dot(vec3(0.59719, 0.35458, 0.04823), c), dot(vec3(0.07600, 0.90834, 0.01566), c), dot(vec3(0.02840, 0.13383, 0.83777), c));
	c = (c * (c + 0.0245786) - 0.000090537) / (c * (c * 0.983729 + 0.4329510) + 0.238081);
	c = clamp(vec3(dot(vec3(1.60475, -0.53108, -0.07367), c), dot(vec3(-0.10208, 1.10813, -0.00605), c), dot(vec3(-0.00327, -0.07276, 1.07602), c)), 0.0, 1.0);
	COLOR = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)), 1.0);
}

#[compute]
#version 450
// The end of every picture, the same steps as in the browser game: glow around bright things, darker corners, colour, film curve, grain.
// step 0: what is bright, at half size.  1: soften sideways or up and down.  2: everything together.
layout(local_size_x = 8, local_size_y = 8) in;
layout(set = 0, binding = 0) uniform sampler2D from;
layout(rgba16f, set = 0, binding = 1) uniform restrict writeonly image2D to;
layout(set = 1, binding = 0) uniform sampler2D glow0;
layout(set = 1, binding = 1) uniform sampler2D glow1;
layout(set = 1, binding = 2) uniform sampler2D glow2;
layout(set = 1, binding = 3) uniform sampler2D glow3;
layout(set = 1, binding = 4) uniform sampler2D glow4;
layout(push_constant, std430) uniform Given { vec2 way; int step_; int reach; float time; float raw; vec2 spare; } g;

void bright(ivec2 at, vec2 uv) {
	vec4 c = min(texture(from, uv), vec4(30.0));
	float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
	imageStore(to, at, vec4(c.rgb * smoothstep(1.2, 1.21, l), 1.0));
}
void soften(ivec2 at, vec2 uv) {
	float sigma = float(g.reach) / 3.0;
	vec3 sum = texture(from, uv).rgb * 0.39894 / sigma;
	for (int i = 1; i < g.reach; i += 2) { // two dots with one look
		float a = 0.39894 * exp(-0.5 * float(i * i) / (sigma * sigma)) / sigma, b = i + 1 < g.reach ? 0.39894 * exp(-0.5 * float((i + 1) * (i + 1)) / (sigma * sigma)) / sigma : 0.0;
		vec2 off = g.way * ((float(i) * a + float(i + 1) * b) / (a + b));
		sum += (texture(from, uv + off).rgb + texture(from, uv - off).rgb) * (a + b);
	}
	imageStore(to, at, vec4(sum, 1.0));
}
vec3 curve(vec3 c) {
	c *= 1.05 / 0.6;
	c = vec3(dot(vec3(0.59719, 0.35458, 0.04823), c), dot(vec3(0.07600, 0.90834, 0.01566), c), dot(vec3(0.02840, 0.13383, 0.83777), c));
	c = (c * (c + 0.0245786) - 0.000090537) / (c * (c * 0.983729 + 0.4329510) + 0.238081);
	return clamp(vec3(dot(vec3(1.60475, -0.53108, -0.07367), c), dot(vec3(-0.10208, 1.10813, -0.00605), c), dot(vec3(-0.00327, -0.07276, 1.07602), c)), 0.0, 1.0);
}
float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }
void film(ivec2 at, vec2 uv) {
	vec3 c = texelFetch(from, at, 0).rgb;
	if (g.raw < 0.5) {
		// each size counts 1.2 minus its share, seven tenths of the way (radius 0.7)
		c += 0.3 * (texture(glow0, uv).rgb * 0.44 + texture(glow1, uv).rgb * 0.52 + texture(glow2, uv).rgb * 0.6 + texture(glow3, uv).rgb * 0.68 + texture(glow4, uv).rgb * 0.76);
		vec2 mid = uv - 0.5;
		c *= 1.0 - dot(mid, mid) * 0.6;
		float lum = dot(c, vec3(0.3, 0.55, 0.15));
		c = max(mix(vec3(lum), c, 1.13), 0.0);
		c *= mix(vec3(0.6, 0.78, 0.98), vec3(1.06, 1.0, 0.95), smoothstep(0.004, 0.16, lum));
		c = max(c + noise(uv * vec2(917.3, 613.7) + fract(g.time * 7.13)) * (c + 0.004) * 0.1, 0.0);
	}
	imageStore(to, at, vec4(curve(c), 1.0));
}
void main() {
	ivec2 at = ivec2(gl_GlobalInvocationID.xy), size = imageSize(to);
	if (any(greaterThanEqual(at, size))) return;
	vec2 uv = (vec2(at) + 0.5) / vec2(size);
	if (g.step_ == 0) bright(at, uv); else if (g.step_ == 1) soften(at, uv); else film(at, uv);
}

#[compute]
#version 450
// Copies of the picture in the wet road: sharp, half, quarter and eighth size, and smears for damp and nearly dry stone (browser/src/world/mirror.ts)
layout(local_size_x = 8, local_size_y = 8) in;
layout(set = 0, binding = 0) uniform sampler2D from;
layout(rgba16f, set = 0, binding = 1) uniform restrict writeonly image2D to;
layout(push_constant, std430) uniform Given { vec2 way; int taps; float spread; float most; float s1; float s2; float s3; } g;
void main() {
	ivec2 at = ivec2(gl_GlobalInvocationID.xy), size = imageSize(to);
	if (any(greaterThanEqual(at, size))) return;
	vec2 uv = (vec2(at) + 0.5) / vec2(size);
	vec3 sum = vec3(0.0); float all = 0.0;
	for (int i = -g.taps; i <= g.taps; i++) { // no taps: a plain copy, or the mean of four dots when it gets smaller
		float w = exp(-pow(abs(float(i)) / g.spread, 2.0) / 2.0);
		sum += min(textureLod(from, uv + g.way * float(i), 0.0).rgb, g.most) * w; all += w;
	}
	imageStore(to, at, vec4(sum / all, 1.0));
}

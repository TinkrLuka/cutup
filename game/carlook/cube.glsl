#[compute]
#version 450
// step 0: one side of the street as a small camera saw it goes into the cube the paint mirrors (cubes are seen from outside, so left is right).
// step 1: the next softer copy, four dots into one.
layout(local_size_x = 8, local_size_y = 8) in;
layout(set = 0, binding = 0) uniform sampler2D from;
layout(rgba16f, set = 0, binding = 1) uniform restrict writeonly image2D to;
layout(push_constant, std430) uniform Given { int soften; int a; int b; int c; } g;
void main() {
	ivec2 at = ivec2(gl_GlobalInvocationID.xy), size = imageSize(to);
	if (any(greaterThanEqual(at, size))) return;
	vec4 c;
	if (g.soften == 0) c = texelFetch(from, ivec2(size.x - 1 - at.x, at.y), 0);
	else c = textureLod(from, (vec2(at) + 0.5) / vec2(size), 0.0);
	imageStore(to, at, vec4(min(c.rgb, vec3(60000.0)), 1.0));
}

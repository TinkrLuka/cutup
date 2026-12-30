// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// fx.MeshBasicNodeMaterial.2
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, blend_add, depth_draw_never;

varying vec4 vy0;
varying vec2 vy1;
void vertex() {
	vec3 position = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	mat4 modelViewMatrix;

	positionLocal = position;
	vy0 = INSTANCE_CUSTOM;
	vy1 = UV;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
}
void fragment() {
	vec4 fragColor;



	fragColor = vec4( vy0.xyz, ( ( 1.0 - smoothstep( 0.1, 1.0, ( length( ( vy1 - vec2( 0.5 ) ) ) * 2.0 ) ) ) * vy0.w ) );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_back, blend_add, depth_draw_never;

global uniform float n_time;
global uniform vec4 n_roadPlane;

varying vec3 nodeVarying1;
varying float nodeVarying2;
varying vec2 nodeVarying5;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec4 v_positionView;
	mat4 modelViewMatrix;
	positionLocal = VERTEX;
	positionLocal = VERTEX;
	nodeVarying1 = CUSTOM0.xyz;
	nodeVarying5 = UV;
	nodeVarying2 = CUSTOM0.w;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	vec4 nodeConst2 = ( modelViewMatrix * vec4( positionLocal, 1.0 ) );
	float nodeConst3 = 0.0;
	float nodeConst4 = cos( nodeConst3 );
	float nodeConst5 = sin( nodeConst3 );
	v_positionView = vec4( ( nodeConst2.xy + ( mat2( vec2( nodeConst4, nodeConst5 ), vec2( - nodeConst5, nodeConst4 ) ) * ( ( ( UV - vec2( 0.5 ) ) - ( vec2( 0.5 ) - vec2( 0.5 ) ) ) * ( vec2( length( MODEL_MATRIX[ 0 ].xyz ), length( MODEL_MATRIX[ 1 ].xyz ) ) * vec2( CUSTOM0.w ) ) ) ) ), nodeConst2.zw );
	POSITION = PROJECTION_MATRIX * v_positionView;
	vec3 world = ( INV_VIEW_MATRIX * v_positionView ).xyz;
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	vec4 DiffuseColor;
	float nodeConst0 = ( length( ( nodeVarying5 - vec2( 0.5 ) ) ) * 2.0 );
	float nodeConst1 = smoothstep( 0.1, 0.05, nodeVarying1.y );
	DiffuseColor = vec4( ( ( ( nodeVarying1 * vec3( ( ( exp( ( nodeConst0 * -5.5 ) ) * 0.19 ) + ( ( ( exp( ( ( nodeConst0 * nodeConst0 ) * -260.0 ) ) * 3.0 ) * nodeConst1 ) + ( ( exp( ( ( nodeConst0 * nodeConst0 ) * -420.0 ) ) * 9.0 ) * smoothstep( 4.0, 3.9, nodeVarying2 ) ) ) ) ) ) * vec3( smoothstep( 1.0, 0.7, nodeConst0 ) ) ) * vec3( mix( 1.0, ( ( sin( ( n_time * 2.6 ) ) * 0.5 ) + 0.6 ), nodeConst1 ) ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * 1.0 );
	vec4 fragColor = max( vec4( DiffuseColor.xyz, DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.xyz;
	ALPHA = 1.0;
}

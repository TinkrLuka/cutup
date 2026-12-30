// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

instance uniform float n_partStart = 0.0;
global uniform float n_travel;
global uniform vec3 n_tube;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec3 nodeVarying4;
varying vec4 nodeVarying5;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;

	nodeVarying4 = CUSTOM0.xyz;
	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	nodeVarying5 = CUSTOM2;
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	float n_mirrored = CAMERA_VISIBLE_LAYERS == 1u ? 0.0 : 1.0;
	vec4 DiffuseColor;
	vec3 nodeVar0;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( nodeVarying4 + vec3( n_partStart, 0.0, 0.0 ) );
	float nodeConst0 = ( ( nodeVar0.x / 3.4 ) + 0.3088235294117647 );
	float nodeConst1 = ( max( ( max( ( n_travel * 3.0 ), fwidth( nodeVar0.x ) ) / 3.4 ), 0.004 ) / 2.0 );
	float nodeConst2 = ( nodeConst0 + nodeConst1 );
	float nodeConst3 = ( nodeConst0 - nodeConst1 );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), mix( vec3( 0.05, 0.04, 0.025 ), ( ( n_tube * vec3( nodeVarying5.w ) ) * vec3( ( ( n_mirrored * 9.0 ) + 1.0 ) ) ), mix( 0.6176470588235294, ( ( ( ( floor( nodeConst2 ) * 0.6176470588235294 ) + min( fract( nodeConst2 ), 0.6176470588235294 ) ) - ( ( floor( nodeConst3 ) * 0.6176470588235294 ) + min( fract( nodeConst3 ), 0.6176470588235294 ) ) ) / ( nodeConst1 * 2.0 ) ), smoothstep( 1.0, 0.6, ( nodeConst1 * 2.0 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * 1.0 );
	DiffuseColor.w = 1.0;
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	indirectDiffuse = vec4( 0.0, 0.0, 0.0, 0.0 ).xyz;
	indirectDiffuse = ( vec4( indirectDiffuse, 1.0 ) + vec4( 1.0, 1.0, 1.0, 0.0 ) ).xyz;
	indirectDiffuse = ( indirectDiffuse * vec3( ambientOcclusion ) );
	indirectDiffuse = ( indirectDiffuse * DiffuseColor.xyz );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	vec4 fragColor = max( vec4( outgoingLight, DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.xyz;
}

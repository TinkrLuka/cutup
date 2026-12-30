// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

global uniform vec2 n_shoreAt;
uniform vec4 n_lines[3];
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	float nodeVar0;
	positionLocal = corner;
	vec2 nodeConst0 = ( positionLocal.xz + n_shoreAt );
	nodeVar0 = ( ( ( 1.0 * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 0 ].xy ) + n_lines[ 0 ].z ) ) ) * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 1 ].xy ) + n_lines[ 1 ].z ) ) ) * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 2 ].xy ) + n_lines[ 2 ].z ) ) );
	positionLocal = vec3( positionLocal.x, ( ( positionLocal.y * nodeVar0 ) - ( ( 1.0 - nodeVar0 ) * 4.0 ) ), positionLocal.z );
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	float n_mirrored = CAMERA_VISIBLE_LAYERS == 1u ? 0.0 : 1.0;
	vec4 DiffuseColor;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( vec3( 1.0, 0.74, 0.46 ) * vec3( 9.0 ) ) * vec3( ( ( n_mirrored * 2.0 ) + 1.0 ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

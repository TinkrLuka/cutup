// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

instance uniform float n_partStart = 0.0;
global uniform float n_time;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying float nodeVarying2;
varying vec3 nodeVarying5;
varying vec4 nodeVarying6;
varying vec3 nodeVarying7;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;

	positionLocal = corner;
	normalLocal = NORMAL;
	float nodeConst0 = ( max( ( ( length( ( ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz - CAMERA_POSITION_WORLD ) ) * 0.0005 ) - CUSTOM2.z ), 0.0 ) * step( 0.001, CUSTOM2.z ) );
	positionLocal = ( positionLocal + ( normalLocal * vec3( nodeConst0 ) ) );
	nodeVarying5 = CUSTOM0.xyz;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	nodeVarying6 = CUSTOM2;
	nodeVarying7 = CUSTOM1.xyz;
	nodeVarying2 = mix( 1.0, ( CUSTOM2.z / max( ( CUSTOM2.z + nodeConst0 ), 0.001 ) ), step( 0.001, CUSTOM2.z ) );
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	float n_mirrored = CAMERA_VISIBLE_LAYERS == 1u ? 0.0 : 1.0;
	vec4 DiffuseColor;
	vec3 nodeVar0;
	vec2 nodeVar1;
	vec2 nodeVar2;
	bool nodeVar3;
	vec2 nodeVar4;
	vec4 nodeVar5;
	vec4 nodeVar6;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( nodeVarying5 + vec3( n_partStart, 0.0, 0.0 ) );
	nodeVar1 = ( vec2( ( nodeVar0.x + nodeVar0.y ), nodeVar0.z ) / vec2( 5.0 ) );
	nodeVar3 = false;
	if ( nodeVar3 ) {
		nodeVar4 = nodeVar1;
		nodeVar2 = vec2( nodeVar4.x, 1.0 - nodeVar4.y );
	} else {
		nodeVar2 = nodeVar1;
	}
	nodeVar5 = texture( p_wear, nodeVar2 );
	nodeVar6 = nodeVar5;
	float nodeConst1 = ( step( nodeVarying6.x, 0.5 ) + ( step( 0.5, nodeVarying6.x ) * step( nodeVarying6.x, 1.5 ) ) );
	float nodeConst2 = mix( ( ( ( nodeVar0.x / 204.0 ) - ( n_time * 0.035 ) ) + nodeVarying6.w ), ( clamp( ( ( 46.0 - nodeVar0.z ) / 62.0 ), 0.0, 1.0 ) * -0.8 ), nodeConst1 );
	vec3 nodeConst3 = vec3( xpow( clamp( ( abs( ( ( fract( ( nodeConst2 + 0.0 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ), xpow( clamp( ( abs( ( ( fract( ( nodeConst2 + 0.3333333333333333 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ), xpow( clamp( ( abs( ( ( fract( ( nodeConst2 + 0.6666666666666666 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ) );
	float nodeConst4 = fract( ( nodeVar0.z / 3.0 ) );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( mix( ( nodeConst3 * vec3( ( mix( nodeVarying6.y, min( nodeVarying6.y, 1.6 ), smoothstep( 90.0, 420.0, length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) ) ) * ( ( n_mirrored * 3.0 ) + 1.0 ) ) ) ), ( ( ( ( ( mix( nodeConst3, vec3( ( ( ( nodeConst3.x * 0.3 ) + ( nodeConst3.y * 0.55 ) ) + ( nodeConst3.z * 0.15 ) ) ), 0.06 ) * vec3( ( ( vec4( nodeVar6.xyz, max( ( ( nodeVar6.w - 0.25 ) / 0.75 ), 0.0 ) ).z * 0.5 ) + 0.6 ) ) ) * vec3( ( ( ( smoothstep( 0.012, 0.03, nodeConst4 ) * smoothstep( 1.0, 0.985, nodeConst4 ) ) * 0.45 ) + 0.55 ) ) ) * vec3( mix( 1.0, ( ( ( exp( ( fract( ( ( nodeVar0.z + 34.0 ) / 17.0 ) ) * -1.5 ) ) * 0.85 ) + 0.3 ) * ( ( ( ( abs( nodeVarying7.x ) * 0.45 ) + ( abs( nodeVarying7.y ) * 0.25 ) ) + ( max( ( - nodeVarying7.z ), 0.0 ) * 0.5 ) ) + 0.4 ) ), nodeConst1 ) ) ) * vec3( nodeVarying6.y ) ) * vec3( ( ( n_mirrored * 1.5 ) + 1.0 ) ) ), ( step( nodeVarying6.x, 0.5 ) + step( 2.5, nodeVarying6.x ) ) ) * vec3( nodeVarying2 ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

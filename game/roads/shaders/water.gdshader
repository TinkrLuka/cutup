// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

instance uniform float n_partStart = 0.0;
global uniform float n_time;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec3 nodeVarying4;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;

	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	nodeVarying4 = CUSTOM0.xyz;
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	vec4 DiffuseColor;
	vec2 nodeVar0;
	vec2 nodeVar1;
	bool nodeVar2;
	vec2 nodeVar3;
	vec4 nodeVar4;
	vec4 nodeVar5;
	vec2 nodeVar6;
	vec2 nodeVar7;
	bool nodeVar8;
	vec2 nodeVar9;
	vec4 nodeVar10;
	vec4 nodeVar11;
	vec2 nodeVar12;
	vec2 nodeVar13;
	bool nodeVar14;
	vec2 nodeVar15;
	vec4 nodeVar16;
	vec4 nodeVar17;
	vec3 nodeVar18;
	vec2 nodeVar19;
	vec2 nodeVar20;
	bool nodeVar21;
	vec2 nodeVar22;
	vec4 nodeVar23;
	vec4 nodeVar24;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( ( v_positionWorld.xz / vec2( 31.0 ) ) + vec2( ( n_time * 0.009 ), ( n_time * 0.006 ) ) );
	nodeVar2 = false;
	if ( nodeVar2 ) {
		nodeVar3 = nodeVar0;
		nodeVar1 = vec2( nodeVar3.x, 1.0 - nodeVar3.y );
	} else {
		nodeVar1 = nodeVar0;
	}
	nodeVar4 = texture( p_wear, nodeVar1 );
	nodeVar5 = nodeVar4;
	nodeVar6 = ( ( v_positionWorld.xz / vec2( 9.7 ) ) - vec2( ( n_time * 0.02 ), ( n_time * -0.013 ) ) );
	nodeVar8 = false;
	if ( nodeVar8 ) {
		nodeVar9 = nodeVar6;
		nodeVar7 = vec2( nodeVar9.x, 1.0 - nodeVar9.y );
	} else {
		nodeVar7 = nodeVar6;
	}
	nodeVar10 = texture( p_wear, nodeVar7 );
	nodeVar11 = nodeVar10;
	nodeVar12 = ( ( v_positionWorld.xz / vec2( 3.1 ) ) + vec2( ( n_time * 0.03 ) ) );
	nodeVar14 = false;
	if ( nodeVar14 ) {
		nodeVar15 = nodeVar12;
		nodeVar13 = vec2( nodeVar15.x, 1.0 - nodeVar15.y );
	} else {
		nodeVar13 = nodeVar12;
	}
	nodeVar16 = texture( p_wear, nodeVar13 );
	nodeVar17 = nodeVar16;
	vec3 nodeConst0 = ( v_positionWorld - CAMERA_POSITION_WORLD );
	float nodeConst1 = length( nodeConst0 );
	vec3 nodeConst2 = ( nodeConst0 / vec3( nodeConst1 ) );
	vec2 nodeConst3 = ( vec4( nodeVar11.xyz, max( ( ( nodeVar11.w - 0.25 ) / 0.75 ), 0.0 ) ).xy - vec2( 0.5 ) );
	vec2 nodeConst4 = ( vec4( nodeVar17.xyz, max( ( ( nodeVar17.w - 0.25 ) / 0.75 ), 0.0 ) ).xy - vec2( 0.5 ) );
	vec2 nodeConst5 = ( ( ( ( vec4( nodeVar5.xyz, max( ( ( nodeVar5.w - 0.25 ) / 0.75 ), 0.0 ) ).xy - vec2( 0.5 ) ) * vec2( 0.1 ) ) + ( nodeConst3 * vec2( 0.09 ) ) ) + ( ( nodeConst4 * vec2( 0.07 ) ) * vec2( smoothstep( 500.0, 40.0, nodeConst1 ) ) ) );
	vec3 nodeConst6 = normalize( vec3( nodeConst5.x, 1.0, nodeConst5.y ) );
	nodeVar18 = ( nodeConst2 - ( nodeConst6 * vec3( ( dot( nodeConst6, nodeConst2 ) * 2.0 ) ) ) );
	nodeVar19 = ( vec2( ( v_positionWorld.xz.x / 41.0 ), ( v_positionWorld.xz.y / 41.0 ) ) + vec2( ( n_time * 0.006 ) ) );
	nodeVar21 = false;
	if ( nodeVar21 ) {
		nodeVar22 = nodeVar19;
		nodeVar20 = vec2( nodeVar22.x, 1.0 - nodeVar22.y );
	} else {
		nodeVar20 = nodeVar19;
	}
	nodeVar23 = texture( p_wear, nodeVar20 );
	nodeVar24 = nodeVar23;
	float nodeConst7 = max( nodeVar18.y, 0.004 );
	float nodeConst8 = atan( nodeVar18.x, nodeVar18.z );
	float nodeConst9 = floor( ( nodeConst8 * 95.0 ) );
	float nodeConst10 = fract( ( sin( ( ( ( nodeConst9 * 1.7 ) + 9.0 ) * 91.17 ) ) * 43758.5453 ) );
	float nodeConst11 = ( ( xpow( fract( ( sin( ( ( nodeConst9 + 0.5 ) * 91.17 ) ) * 43758.5453 ) ), 3.0 ) * 0.22 ) + 0.02 );
	vec3 nodeConst12 = ( nodeVarying4 + vec3( n_partStart, 0.0, 0.0 ) );
	float nodeConst13 = ( ( ( nodeConst12.x + ( nodeConst3.x * 26.0 ) ) / 204.0 ) - ( n_time * 0.035 ) );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( mix( vec3( 0.05, 0.038, 0.037 ), vec3( 0.007, 0.008, 0.014 ), smoothstep( 0.0, 0.3, nodeConst7 ) ) + mix( ( ( ( ( ( mix( vec3( 1.0, 0.76, 0.5 ), vec3( 0.72, 0.86, 1.0 ), step( 0.55, nodeConst10 ) ) * vec3( step( 0.42, nodeConst10 ) ) ) * vec3( smoothstep( nodeConst11, ( nodeConst11 * 0.3 ), nodeConst7 ) ) ) * vec3( smoothstep( 0.5, 0.2, abs( ( fract( ( nodeConst8 * 95.0 ) ) - 0.5 ) ) ) ) ) * vec3( 0.55 ) ) * vec3( 0.6 ) ), ( ( vec3( 0.86, 0.81, 0.76 ) * vec3( smoothstep( 0.16, 0.01, nodeConst7 ) ) ) * vec3( 0.11 ) ), smoothstep( 0.2, 0.7, min( fwidth( ( nodeConst8 * 95.0 ) ), 4.0 ) ) ) ) * vec3( ( ( xpow( ( 1.0 - clamp( dot( nodeConst6, ( - nodeConst2 ) ), 0.0, 1.0 ) ), 5.0 ) * 0.95 ) + 0.03 ) ) ) + vec3( 0.0025, 0.004, 0.0055 ) ) + ( ( vec3( xpow( clamp( ( abs( ( ( fract( ( nodeConst13 + 0.0 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ), xpow( clamp( ( abs( ( ( fract( ( nodeConst13 + 0.3333333333333333 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ), xpow( clamp( ( abs( ( ( fract( ( nodeConst13 + 0.6666666666666666 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ) ) * vec3( ( exp( ( max( ( abs( nodeConst12.y ) - 15.0 ), 0.0 ) * -0.045 ) ) * smoothstep( 0.1, 0.95, ( ( ( ( vec4( nodeVar24.xyz, max( ( ( nodeVar24.w - 0.25 ) / 0.75 ), 0.0 ) ).y * 0.5 ) + 0.25 ) + ( nodeConst4.y * 0.5 ) ) + ( nodeConst3.x * 0.35 ) ) ) ) ) ) * vec3( 0.13 ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

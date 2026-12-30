// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_back;

global uniform float n_snow;
global uniform float n_rural;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_concrete : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2DArray p_photos8 : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;

	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	vec4 DiffuseColor;
	vec2 nodeVar0;
	vec2 nodeVar1;
	vec2 nodeVar2;
	bool nodeVar3;
	vec2 nodeVar4;
	vec4 nodeVar5;
	vec4 nodeVar6;
	vec4 nodeVar7;
	vec2 nodeVar8;
	vec2 nodeVar9;
	bool nodeVar10;
	vec2 nodeVar11;
	vec4 nodeVar12;
	vec4 nodeVar13;
	vec4 nodeVar14;
	vec2 nodeVar15;
	vec2 nodeVar16;
	bool nodeVar17;
	vec2 nodeVar18;
	vec4 nodeVar19;
	vec3 nodeVar20;
	vec2 nodeVar21;
	vec2 nodeVar22;
	bool nodeVar23;
	vec2 nodeVar24;
	vec4 nodeVar25;
	vec4 nodeVar26;
	vec4 nodeVar27;
	vec2 nodeVar28;
	vec2 nodeVar29;
	bool nodeVar30;
	vec2 nodeVar31;
	vec4 nodeVar32;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = vec2( ( ( v_positionWorld.xz.x * 0.94 ) + ( v_positionWorld.xz.y * 0.34 ) ), ( ( v_positionWorld.xz.y * 0.94 ) - ( v_positionWorld.xz.x * 0.34 ) ) );
	nodeVar1 = ( nodeVar0 / vec2( 13.0 ) );
	nodeVar3 = false;
	if ( nodeVar3 ) {
		nodeVar4 = nodeVar1;
		nodeVar2 = vec2( nodeVar4.x, 1.0 - nodeVar4.y );
	} else {
		nodeVar2 = nodeVar1;
	}
	nodeVar5 = texture( p_wear, nodeVar2 );
	nodeVar6 = nodeVar5;
	nodeVar7 = vec4( nodeVar6.xyz, max( ( ( nodeVar6.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar8 = ( nodeVar0 / vec2( 5.0 ) );
	nodeVar10 = false;
	if ( nodeVar10 ) {
		nodeVar11 = nodeVar8;
		nodeVar9 = vec2( nodeVar11.x, 1.0 - nodeVar11.y );
	} else {
		nodeVar9 = nodeVar8;
	}
	nodeVar12 = texture( p_concrete, nodeVar9 );
	nodeVar13 = nodeVar12;
	nodeVar14 = vec4( nodeVar13.xyz, max( ( ( nodeVar13.w - 0.25 ) / 0.75 ), 0.0 ) );
	vec2 nodeConst0 = ( vec2( nodeVar0.x, ( - nodeVar0.y ) ) / vec2( 2.6 ) );
	nodeVar15 = nodeConst0;
	nodeVar17 = false;
	if ( nodeVar17 ) {
		nodeVar18 = nodeVar15;
		nodeVar16 = vec2( nodeVar18.x, 1.0 - nodeVar18.y );
	} else {
		nodeVar16 = nodeVar15;
	}
	nodeVar19 = texture( p_photos8, vec3( nodeVar16, 5 ) );
	float nodeConst1 = max( max( fwidth( nodeVar0.x ), fwidth( nodeVar0.y ) ), 0.01 );
	float nodeConst2 = ( ( fract( ( nodeVar0.x / 52.0 ) ) - 0.5 ) * 52.0 );
	float nodeConst3 = abs( nodeConst2 );
	float nodeConst4 = ( ( fract( ( nodeVar0.y / 68.0 ) ) - 0.5 ) * 68.0 );
	float nodeConst5 = abs( nodeConst4 );
	float nodeConst6 = max( smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst3 - 4.0 ) ), smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst5 - 4.0 ) ) );
	float nodeConst7 = ( ( exp( ( xpow( ( nodeConst3 - 4.8 ), 2.0 ) * -0.028 ) ) * exp( ( xpow( ( ( fract( ( nodeVar0.y / 26.0 ) ) - 0.5 ) * 26.0 ), 2.0 ) * -0.022 ) ) ) + ( exp( ( xpow( ( nodeConst5 - 4.8 ), 2.0 ) * -0.028 ) ) * exp( ( xpow( ( ( fract( ( ( nodeVar0.x + 9.0 ) / 26.0 ) ) - 0.5 ) * 26.0 ), 2.0 ) * -0.022 ) ) ) );
	nodeVar20 = ( mix( mix( mix( mix( ( vec3( 0.022, 0.021, 0.02 ) * vec3( ( nodeVar7.y + 0.5 ) ) ), ( ( nodeVar19.xyz * vec3( ( ( nodeVar14.x * 0.5 ) + 0.5 ) ) ) * vec3( ( ( nodeVar7.y * 0.7 ) + 0.45 ) ) ), smoothstep( 2.4, 0.5, nodeConst1 ) ), ( vec3( 0.115, 0.108, 0.1 ) * vec3( ( ( nodeVar14.x * 0.5 ) + 0.6 ) ) ), ( max( smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst3 - 6.4 ) ), smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst5 - 6.4 ) ) ) * ( 1.0 - nodeConst6 ) ) ), ( vec3( 0.05, 0.049, 0.05 ) * vec3( ( ( nodeVar7.z * 0.7 ) + 0.6 ) ) ), nodeConst6 ), ( vec3( 0.42, 0.41, 0.38 ) * vec3( ( ( nodeVar14.y * 0.4 ) + 0.6 ) ) ), ( clamp( ( ( ( ( ( ( ( smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst3 - 0.09 ) ) * step( 0.5, fract( ( nodeVar0.y / 9.0 ) ) ) ) * step( 7.0, nodeConst5 ) ) + ( ( smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst5 - 0.09 ) ) * step( 0.5, fract( ( nodeVar0.x / 9.0 ) ) ) ) * step( 7.0, nodeConst3 ) ) ) + ( smoothstep( nodeConst1, ( - nodeConst1 ), ( abs( ( nodeConst3 - 3.6 ) ) - 0.06 ) ) * step( 7.0, nodeConst5 ) ) ) + ( smoothstep( nodeConst1, ( - nodeConst1 ), ( abs( ( nodeConst5 - 3.6 ) ) - 0.06 ) ) * step( 7.0, nodeConst3 ) ) ) * ( 1.0 - ( smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst3 - 5.2 ) ) * smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst5 - 5.2 ) ) ) ) ) + ( ( ( smoothstep( nodeConst1, ( - nodeConst1 ), ( abs( ( nodeConst3 - 6.2 ) ) - 1.3 ) ) * smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst5 - 3.4 ) ) ) * step( 0.5, fract( ( nodeConst4 / 0.9 ) ) ) ) + ( ( smoothstep( nodeConst1, ( - nodeConst1 ), ( abs( ( nodeConst5 - 6.2 ) ) - 1.3 ) ) * smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst3 - 3.4 ) ) ) * step( 0.5, fract( ( nodeConst2 / 0.9 ) ) ) ) ) ), 0.0, 1.0 ) * smoothstep( 0.5, 0.12, nodeConst1 ) ) ) * ( vec3( 1.0, 0.79, 0.56 ) * vec3( ( ( ( nodeConst7 * 1.15 ) + 0.1 ) + ( ( exp( ( min( nodeConst3, nodeConst5 ) * -0.03 ) ) * 0.5 ) * smoothstep( 2.4, 0.5, nodeConst1 ) ) ) ) ) );
	if ( ( n_rural > 0.01 ) ) {
		nodeVar21 = ( nodeVar0 / vec2( 47.0 ) );
		nodeVar23 = false;
		if ( nodeVar23 ) {
			nodeVar24 = nodeVar21;
			nodeVar22 = vec2( nodeVar24.x, 1.0 - nodeVar24.y );
		} else {
			nodeVar22 = nodeVar21;
		}
		nodeVar25 = texture( p_wear, nodeVar22 );
		nodeVar26 = nodeVar25;
		nodeVar27 = vec4( nodeVar26.xyz, max( ( ( nodeVar26.w - 0.25 ) / 0.75 ), 0.0 ) );
		vec2 nodeConst8 = ( vec2( nodeVar0.x, ( - nodeVar0.y ) ) / vec2( 3.1 ) );
		nodeVar28 = nodeConst8;
		nodeVar30 = false;
		if ( nodeVar30 ) {
			nodeVar31 = nodeVar28;
			nodeVar29 = vec2( nodeVar31.x, 1.0 - nodeVar31.y );
		} else {
			nodeVar29 = nodeVar28;
		}
		nodeVar32 = texture( p_photos8, vec3( nodeVar29, 7 ) );
		nodeVar20 = mix( nodeVar20, ( mix( ( ( mix( ( nodeVar32.xyz * mix( vec3( 0.5, 0.56, 0.34 ), vec3( 0.46, 0.4, 0.27 ), smoothstep( 0.35, 0.7, nodeVar27.y ) ) ), ( vec3( 0.15, 0.138, 0.12 ) * vec3( ( ( nodeVar14.x * 0.6 ) + 0.6 ) ) ), smoothstep( 0.52, 0.66, ( ( nodeVar7.w * 0.6 ) + ( nodeVar27.z * 0.45 ) ) ) ) * vec3( ( 1.0 - n_snow ) ) ) + ( ( vec3( 0.36, 0.38, 0.425 ) * vec3( ( ( nodeVar7.z * 0.35 ) + 0.7 ) ) ) * vec3( n_snow ) ) ), ( vec3( 0.075, 0.074, 0.075 ) * vec3( ( ( nodeVar7.z * 0.7 ) + 0.6 ) ) ), max( smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst3 - 2.3 ) ), smoothstep( nodeConst1, ( - nodeConst1 ), ( nodeConst5 - 2.3 ) ) ) ) * ( vec3( 1.0, 0.86, 0.68 ) * vec3( ( ( ( mix( nodeConst7, 0.13, smoothstep( 0.25, 1.1, nodeConst1 ) ) * 0.9 ) + ( exp( ( min( nodeConst3, nodeConst5 ) * -0.09 ) ) * 0.1 ) ) + 0.17 ) ) ) ), n_rural );
	}
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), nodeVar20, exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

global uniform vec2 n_shoreAt;
global uniform float n_snow;
global uniform float n_rural;
uniform vec4 n_lines[3];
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
	vec4 DiffuseColor;
	vec2 nodeVar1;
	vec2 nodeVar2;
	vec2 nodeVar3;
	bool nodeVar4;
	vec2 nodeVar5;
	vec4 nodeVar6;
	vec4 nodeVar7;
	vec4 nodeVar8;
	vec2 nodeVar9;
	vec2 nodeVar10;
	bool nodeVar11;
	vec2 nodeVar12;
	vec4 nodeVar13;
	vec4 nodeVar14;
	vec4 nodeVar15;
	vec2 nodeVar16;
	vec2 nodeVar17;
	bool nodeVar18;
	vec2 nodeVar19;
	vec4 nodeVar20;
	vec3 nodeVar21;
	vec2 nodeVar22;
	vec2 nodeVar23;
	bool nodeVar24;
	vec2 nodeVar25;
	vec4 nodeVar26;
	vec4 nodeVar27;
	vec4 nodeVar28;
	vec2 nodeVar29;
	vec2 nodeVar30;
	bool nodeVar31;
	vec2 nodeVar32;
	vec4 nodeVar33;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar1 = vec2( ( ( v_positionWorld.xz.x * 0.94 ) + ( v_positionWorld.xz.y * 0.34 ) ), ( ( v_positionWorld.xz.y * 0.94 ) - ( v_positionWorld.xz.x * 0.34 ) ) );
	nodeVar2 = ( nodeVar1 / vec2( 13.0 ) );
	nodeVar4 = false;
	if ( nodeVar4 ) {
		nodeVar5 = nodeVar2;
		nodeVar3 = vec2( nodeVar5.x, 1.0 - nodeVar5.y );
	} else {
		nodeVar3 = nodeVar2;
	}
	nodeVar6 = texture( p_wear, nodeVar3 );
	nodeVar7 = nodeVar6;
	nodeVar8 = vec4( nodeVar7.xyz, max( ( ( nodeVar7.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar9 = ( nodeVar1 / vec2( 5.0 ) );
	nodeVar11 = false;
	if ( nodeVar11 ) {
		nodeVar12 = nodeVar9;
		nodeVar10 = vec2( nodeVar12.x, 1.0 - nodeVar12.y );
	} else {
		nodeVar10 = nodeVar9;
	}
	nodeVar13 = texture( p_concrete, nodeVar10 );
	nodeVar14 = nodeVar13;
	nodeVar15 = vec4( nodeVar14.xyz, max( ( ( nodeVar14.w - 0.25 ) / 0.75 ), 0.0 ) );
	vec2 nodeConst1 = ( vec2( nodeVar1.x, ( - nodeVar1.y ) ) / vec2( 2.6 ) );
	nodeVar16 = nodeConst1;
	nodeVar18 = false;
	if ( nodeVar18 ) {
		nodeVar19 = nodeVar16;
		nodeVar17 = vec2( nodeVar19.x, 1.0 - nodeVar19.y );
	} else {
		nodeVar17 = nodeVar16;
	}
	nodeVar20 = texture( p_photos8, vec3( nodeVar17, 5 ) );
	float nodeConst2 = max( max( fwidth( nodeVar1.x ), fwidth( nodeVar1.y ) ), 0.01 );
	float nodeConst3 = ( ( fract( ( nodeVar1.x / 52.0 ) ) - 0.5 ) * 52.0 );
	float nodeConst4 = abs( nodeConst3 );
	float nodeConst5 = ( ( fract( ( nodeVar1.y / 68.0 ) ) - 0.5 ) * 68.0 );
	float nodeConst6 = abs( nodeConst5 );
	float nodeConst7 = max( smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst4 - 4.0 ) ), smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst6 - 4.0 ) ) );
	float nodeConst8 = ( ( exp( ( xpow( ( nodeConst4 - 4.8 ), 2.0 ) * -0.028 ) ) * exp( ( xpow( ( ( fract( ( nodeVar1.y / 26.0 ) ) - 0.5 ) * 26.0 ), 2.0 ) * -0.022 ) ) ) + ( exp( ( xpow( ( nodeConst6 - 4.8 ), 2.0 ) * -0.028 ) ) * exp( ( xpow( ( ( fract( ( ( nodeVar1.x + 9.0 ) / 26.0 ) ) - 0.5 ) * 26.0 ), 2.0 ) * -0.022 ) ) ) );
	nodeVar21 = ( mix( mix( mix( mix( ( vec3( 0.022, 0.021, 0.02 ) * vec3( ( nodeVar8.y + 0.5 ) ) ), ( ( nodeVar20.xyz * vec3( ( ( nodeVar15.x * 0.5 ) + 0.5 ) ) ) * vec3( ( ( nodeVar8.y * 0.7 ) + 0.45 ) ) ), smoothstep( 2.4, 0.5, nodeConst2 ) ), ( vec3( 0.115, 0.108, 0.1 ) * vec3( ( ( nodeVar15.x * 0.5 ) + 0.6 ) ) ), ( max( smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst4 - 6.4 ) ), smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst6 - 6.4 ) ) ) * ( 1.0 - nodeConst7 ) ) ), ( vec3( 0.05, 0.049, 0.05 ) * vec3( ( ( nodeVar8.z * 0.7 ) + 0.6 ) ) ), nodeConst7 ), ( vec3( 0.42, 0.41, 0.38 ) * vec3( ( ( nodeVar15.y * 0.4 ) + 0.6 ) ) ), ( clamp( ( ( ( ( ( ( ( smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst4 - 0.09 ) ) * step( 0.5, fract( ( nodeVar1.y / 9.0 ) ) ) ) * step( 7.0, nodeConst6 ) ) + ( ( smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst6 - 0.09 ) ) * step( 0.5, fract( ( nodeVar1.x / 9.0 ) ) ) ) * step( 7.0, nodeConst4 ) ) ) + ( smoothstep( nodeConst2, ( - nodeConst2 ), ( abs( ( nodeConst4 - 3.6 ) ) - 0.06 ) ) * step( 7.0, nodeConst6 ) ) ) + ( smoothstep( nodeConst2, ( - nodeConst2 ), ( abs( ( nodeConst6 - 3.6 ) ) - 0.06 ) ) * step( 7.0, nodeConst4 ) ) ) * ( 1.0 - ( smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst4 - 5.2 ) ) * smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst6 - 5.2 ) ) ) ) ) + ( ( ( smoothstep( nodeConst2, ( - nodeConst2 ), ( abs( ( nodeConst4 - 6.2 ) ) - 1.3 ) ) * smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst6 - 3.4 ) ) ) * step( 0.5, fract( ( nodeConst5 / 0.9 ) ) ) ) + ( ( smoothstep( nodeConst2, ( - nodeConst2 ), ( abs( ( nodeConst6 - 6.2 ) ) - 1.3 ) ) * smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst4 - 3.4 ) ) ) * step( 0.5, fract( ( nodeConst3 / 0.9 ) ) ) ) ) ), 0.0, 1.0 ) * smoothstep( 0.5, 0.12, nodeConst2 ) ) ) * ( vec3( 1.0, 0.79, 0.56 ) * vec3( ( ( ( nodeConst8 * 1.15 ) + 0.1 ) + ( ( exp( ( min( nodeConst4, nodeConst6 ) * -0.03 ) ) * 0.5 ) * smoothstep( 2.4, 0.5, nodeConst2 ) ) ) ) ) );
	if ( ( n_rural > 0.01 ) ) {
		nodeVar22 = ( nodeVar1 / vec2( 47.0 ) );
		nodeVar24 = false;
		if ( nodeVar24 ) {
			nodeVar25 = nodeVar22;
			nodeVar23 = vec2( nodeVar25.x, 1.0 - nodeVar25.y );
		} else {
			nodeVar23 = nodeVar22;
		}
		nodeVar26 = texture( p_wear, nodeVar23 );
		nodeVar27 = nodeVar26;
		nodeVar28 = vec4( nodeVar27.xyz, max( ( ( nodeVar27.w - 0.25 ) / 0.75 ), 0.0 ) );
		vec2 nodeConst9 = ( vec2( nodeVar1.x, ( - nodeVar1.y ) ) / vec2( 3.1 ) );
		nodeVar29 = nodeConst9;
		nodeVar31 = false;
		if ( nodeVar31 ) {
			nodeVar32 = nodeVar29;
			nodeVar30 = vec2( nodeVar32.x, 1.0 - nodeVar32.y );
		} else {
			nodeVar30 = nodeVar29;
		}
		nodeVar33 = texture( p_photos8, vec3( nodeVar30, 7 ) );
		nodeVar21 = mix( nodeVar21, ( mix( ( ( mix( ( nodeVar33.xyz * mix( vec3( 0.5, 0.56, 0.34 ), vec3( 0.46, 0.4, 0.27 ), smoothstep( 0.35, 0.7, nodeVar28.y ) ) ), ( vec3( 0.15, 0.138, 0.12 ) * vec3( ( ( nodeVar15.x * 0.6 ) + 0.6 ) ) ), smoothstep( 0.52, 0.66, ( ( nodeVar8.w * 0.6 ) + ( nodeVar28.z * 0.45 ) ) ) ) * vec3( ( 1.0 - n_snow ) ) ) + ( ( vec3( 0.36, 0.38, 0.425 ) * vec3( ( ( nodeVar8.z * 0.35 ) + 0.7 ) ) ) * vec3( n_snow ) ) ), ( vec3( 0.075, 0.074, 0.075 ) * vec3( ( ( nodeVar8.z * 0.7 ) + 0.6 ) ) ), max( smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst4 - 2.3 ) ), smoothstep( nodeConst2, ( - nodeConst2 ), ( nodeConst6 - 2.3 ) ) ) ) * ( vec3( 1.0, 0.86, 0.68 ) * vec3( ( ( ( mix( nodeConst8, 0.13, smoothstep( 0.25, 1.1, nodeConst2 ) ) * 0.9 ) + ( exp( ( min( nodeConst4, nodeConst6 ) * -0.09 ) ) * 0.1 ) ) + 0.17 ) ) ) ), n_rural );
	}
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), nodeVar21, exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

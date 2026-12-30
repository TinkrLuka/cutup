// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

global uniform vec2 n_shoreAt;
uniform vec4 n_lines[3];
uniform sampler2D p_concrete : filter_linear_mipmap_anisotropic, repeat_enable;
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
	float nodeVar0;
	positionLocal = corner;
	vec2 nodeConst0 = ( positionLocal.xz + n_shoreAt );
	nodeVar0 = ( ( ( 1.0 * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 0 ].xy ) + n_lines[ 0 ].z ) ) ) * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 1 ].xy ) + n_lines[ 1 ].z ) ) ) * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 2 ].xy ) + n_lines[ 2 ].z ) ) );
	positionLocal = vec3( positionLocal.x, ( ( positionLocal.y * nodeVar0 ) - ( ( 1.0 - nodeVar0 ) * 4.0 ) ), positionLocal.z );
	nodeVarying4 = CUSTOM2.xyz;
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
	bool nodeVar3;
	vec2 nodeVar4;
	vec4 nodeVar5;
	vec4 nodeVar6;
	vec2 nodeVar7;
	vec2 nodeVar8;
	bool nodeVar9;
	vec2 nodeVar10;
	vec4 nodeVar11;
	vec4 nodeVar12;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar1 = ( nodeVarying4.xy / vec2( 7.0 ) );
	nodeVar3 = false;
	if ( nodeVar3 ) {
		nodeVar4 = nodeVar1;
		nodeVar2 = vec2( nodeVar4.x, 1.0 - nodeVar4.y );
	} else {
		nodeVar2 = nodeVar1;
	}
	nodeVar5 = texture( p_concrete, nodeVar2 );
	nodeVar6 = nodeVar5;
	nodeVar7 = ( nodeVarying4.xy / vec2( 23.0, 9.0 ) );
	nodeVar9 = false;
	if ( nodeVar9 ) {
		nodeVar10 = nodeVar7;
		nodeVar8 = vec2( nodeVar10.x, 1.0 - nodeVar10.y );
	} else {
		nodeVar8 = nodeVar7;
	}
	nodeVar11 = texture( p_wear, nodeVar8 );
	nodeVar12 = nodeVar11;
	float nodeConst1 = max( fwidth( nodeVarying4.x ), 0.01 );
	float nodeConst2 = ( ( fract( ( nodeVarying4.x / 15.9 ) ) - 0.5 ) * 15.9 );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( mix( ( ( ( ( vec3( 0.3, 0.285, 0.26 ) * vec3( ( ( vec4( nodeVar6.xyz, max( ( ( nodeVar6.w - 0.25 ) / 0.75 ), 0.0 ) ).x * 0.5 ) + 0.5 ) ) ) * vec3( ( ( vec4( nodeVar12.xyz, max( ( ( nodeVar12.w - 0.25 ) / 0.75 ), 0.0 ) ).y * 0.6 ) + 0.5 ) ) ) * vec3( mix( ( ( smoothstep( 0.03, 0.07, abs( ( fract( ( nodeVarying4.x / 5.3 ) ) - 0.5 ) ) ) * 0.4 ) + 0.6 ), 0.95, smoothstep( 0.2, 1.0, nodeConst1 ) ) ) ) * vec3( ( ( smoothstep( -0.1, 0.9, nodeVarying4.y ) * 0.7 ) + 0.3 ) ) ), vec3( 0.09, 0.09, 0.09 ), nodeVarying4.z ) * vec3( 1.0, 0.76, 0.5 ) ) * vec3( ( ( ( mix( exp( ( ( nodeConst2 * nodeConst2 ) * -0.045 ) ), 0.52, smoothstep( 3.0, 9.0, nodeConst1 ) ) * ( ( smoothstep( -0.5, 5.0, nodeVarying4.y ) * 0.75 ) + 0.25 ) ) * 2.6 ) + 0.1 ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

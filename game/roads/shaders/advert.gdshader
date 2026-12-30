// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_signs : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec2 nodeVarying4;
varying vec4 nodeVarying5;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;

	positionLocal = corner;
	positionLocal = ( positionLocal + ( ( ( inverse( MODEL_MATRIX ) * vec4( CAMERA_POSITION_WORLD, 1.0 ) ).xyz - positionLocal ) * vec3( 0.002 ) ) );
	nodeVarying4 = UV;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	nodeVarying5 = CUSTOM2;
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
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( nodeVarying4 * vec2( 3.0 ) );
	nodeVar2 = false;
	if ( nodeVar2 ) {
		nodeVar3 = nodeVar0;
		nodeVar1 = vec2( nodeVar3.x, 1.0 - nodeVar3.y );
	} else {
		nodeVar1 = nodeVar0;
	}
	nodeVar4 = texture( p_wear, nodeVar1 );
	nodeVar5 = nodeVar4;
	nodeVar6 = nodeVarying4;
	nodeVar8 = false;
	if ( nodeVar8 ) {
		nodeVar9 = nodeVar6;
		nodeVar7 = vec2( nodeVar9.x, 1.0 - nodeVar9.y );
	} else {
		nodeVar7 = nodeVar6;
	}
	nodeVar10 = texture( p_signs, nodeVar7 );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( ( ( nodeVar10.xyz * vec3( 0.92 ) ) + vec3( 0.012 ) ) * vec3( nodeVarying5.y ) ) * vec3( 1.05 ) ) * vec3( ( ( sin( ( nodeVarying4.y * 1400.0 ) ) * 0.03 ) + 0.97 ) ) ) * vec3( ( ( vec4( nodeVar5.xyz, max( ( ( nodeVar5.w - 0.25 ) / 0.75 ), 0.0 ) ).w * 0.25 ) + 0.8 ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

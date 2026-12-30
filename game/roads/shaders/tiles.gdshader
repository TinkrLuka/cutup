// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_back, blend_add, depth_draw_never;

instance uniform float n_partStart = 0.0;
global uniform int n_count;
global uniform float n_time;
global uniform vec4 n_beacon;
global uniform float n_travel;
global uniform float n_heads;
uniform vec4 n_cars[14];
uniform vec4 n_sizes[14];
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
	nodeVarying5 = CUSTOM2;
	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	if ( CAMERA_VISIBLE_LAYERS == 1u ) POSITION.z *= 1.0004; // lies on the road without fighting it
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	vec4 DiffuseColor;
	vec3 nodeVar0;
	float nodeVar1;
	vec3 nodeVar2;
	float nodeVar3;
	vec4 nodeVar4;
	vec2 nodeVar5;
	float nodeVar6;
	vec2 nodeVar7;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( nodeVarying4 + vec3( n_partStart, 0.0, 0.0 ) );
	nodeVar1 = nodeVarying5.y;
	float nodeConst0 = ( ( ( nodeVar0.x - ( abs( nodeVar0.y ) * 1.6 ) ) / 62.0 ) - ( n_time * 0.22 ) );
	vec3 nodeConst1 = vec3( xpow( clamp( ( abs( ( ( fract( ( nodeConst0 + 0.0 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ), xpow( clamp( ( abs( ( ( fract( ( nodeConst0 + 0.3333333333333333 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ), xpow( clamp( ( abs( ( ( fract( ( nodeConst0 + 0.6666666666666666 ) ) * 6.0 ) - 3.0 ) ) - 1.0 ), 0.015, 1.0 ), 1.4 ) );
	vec2 nodeConst2 = ( vec2( nodeVar0.x, nodeVar0.y ) / vec2( 6.8, 2.066666666666667 ) );
	vec2 nodeConst3 = floor( nodeConst2 );
	vec2 nodeConst4 = max( fwidth( nodeConst2 ), 0.001 );
	float nodeConst5 = ( smoothstep( 0.5, 0.12, max( nodeConst4.x, nodeConst4.y ) ) * ( ( smoothstep( 1.1, 0.25, n_travel ) * 0.8 ) + 0.2 ) );
	float nodeConst6 = mix( 0.55, fract( ( sin( ( ( ( nodeConst3.x * 7.31 ) + ( nodeConst3.y * 3.17 ) ) * 91.17 ) ) * 43758.5453 ) ), nodeConst5 );
	float nodeConst7 = fract( ( sin( ( ( ( ( nodeConst3.x * 3.71 ) + ( nodeConst3.y * 11.3 ) ) + 0.3 ) * 91.17 ) ) * 43758.5453 ) );
	float nodeConst8 = mix( smoothstep( ( nodeConst7 * 0.9 ), ( ( nodeConst7 * 0.9 ) + 0.1 ), nodeVar1 ), nodeVar1, nodeVarying5.x );
	vec2 nodeConst9 = ( vec2( 0.034, 0.034 ) / vec2( 6.8, 2.066666666666667 ) );
	vec2 nodeConst10 = max( max( nodeConst4, nodeConst9 ), vec2( ( ( n_travel / vec2( 6.8, 2.066666666666667 ).x ) * 0.4 ), 0.0 ) );
	vec2 nodeConst11 = ( ( smoothstep( ( nodeConst10 * vec2( 1.5 ) ), ( nodeConst10 * vec2( 0.5 ) ), ( ( vec2( 1.0 ) - abs( ( fract( nodeConst2 ) - vec2( 0.5 ) ) ) ) - vec2( 0.5 ) ) ) * sqrt( ( nodeConst9 / max( nodeConst4, nodeConst9 ) ) ) ) * ( max( nodeConst4, nodeConst9 ) / nodeConst10 ) );
	nodeVar2 = vec3( 0.0, 0.0, 0.0 );
	nodeVar3 = 1.0;
	for ( int i = 0; i < n_count; i ++ ) {
		nodeVar4 = n_cars[ ( i + 0 ) ];
		float nodeConst12 = ( nodeVar0.y - nodeVar4.y );
		float nodeConst13 = cos( nodeVar4.z );
		float nodeConst14 = ( nodeVar0.x - nodeVar4.x );
		float nodeConst15 = sin( nodeVar4.z );
		nodeVar5 = vec2( ( ( nodeConst12 * nodeConst13 ) - ( nodeConst14 * nodeConst15 ) ), ( ( nodeConst14 * nodeConst13 ) + ( nodeConst12 * nodeConst15 ) ) );
		if ( ( ( ( nodeVar5.y > -14.0 ) && ( nodeVar5.y < 75.0 ) ) && ( abs( nodeVar5.x ) < 24.0 ) ) ) {
			vec2 nodeConst16 = ( abs( nodeVar5 ) - ( n_sizes[ i ].yx - vec2( 0.1 ) ) );
			nodeVar3 = ( nodeVar3 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( nodeConst16, 0.0 ) ) + min( max( nodeConst16.x, nodeConst16.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, nodeVar0.z ) ) );
			nodeVar6 = ( nodeVar5.y - n_sizes[ i ].x );
			nodeVar2 = ( nodeVar2 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - xpow( ( nodeVar5.x / ( ( nodeVar6 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - xpow( ( ( nodeVar5.x - ( nodeVar6 * 0.05 ) ) / ( ( nodeVar6 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( nodeVar0.z - 0.62 ) + ( nodeVar6 * 0.011 ) ) ) ) * clamp( ( ( ( ( vec3( 0.0, 0.0, 1.0 ).z * 0.62 ) / ( ( max( nodeVar6, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( vec3( 0.0, 0.0, 1.0 ).x * cos( nodeVar4.z ) ) + ( vec3( 0.0, 0.0, 1.0 ).y * sin( nodeVar4.z ) ) ) ), 0.0 ) ) + ( abs( ( ( vec3( 0.0, 0.0, 1.0 ).y * cos( nodeVar4.z ) ) - ( vec3( 0.0, 0.0, 1.0 ).x * sin( nodeVar4.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, nodeVar6 ) ) * ( 17.0 / xpow( ( ( max( nodeVar6, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * n_sizes[ i ].w ) * n_heads ) ) ) );
			float nodeConst17 = ( ( - nodeVar5.y ) - n_sizes[ i ].x );
			nodeVar2 = ( nodeVar2 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( xpow( max( nodeConst17, 0.0 ), 2.0 ) + ( xpow( nodeVar5.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, nodeConst17 ) ) * ( ( nodeVar4.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, nodeVar0.z ) ) ) );
		}
	}
	if ( ( ( n_beacon.x + n_beacon.y ) > 0.01 ) ) {
		float nodeConst18 = ( nodeVar0.y - n_cars[ 0 ].y );
		float nodeConst19 = cos( n_cars[ 0 ].z );
		float nodeConst20 = ( nodeVar0.x - n_cars[ 0 ].x );
		float nodeConst21 = sin( n_cars[ 0 ].z );
		nodeVar7 = vec2( ( ( nodeConst18 * nodeConst19 ) - ( nodeConst20 * nodeConst21 ) ), ( ( nodeConst20 * nodeConst19 ) + ( nodeConst18 * nodeConst21 ) ) );
		float nodeConst22 = length( nodeVar7 );
		vec2 nodeConst23 = ( nodeVar7 / vec2( max( nodeConst22, 0.01 ) ) );
		vec2 nodeConst24 = vec2( sin( n_beacon.z ), cos( n_beacon.z ) );
		float nodeConst25 = ( smoothstep( 1.2, 3.6, nodeConst22 ) / ( ( ( nodeConst22 * nodeConst22 ) * 0.016 ) + 1.0 ) );
		nodeVar2 = ( nodeVar2 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( n_beacon.x * ( ( xpow( max( dot( nodeConst23, nodeConst24 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * nodeConst25 ) ) ) );
		nodeVar2 = ( nodeVar2 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( n_beacon.y * ( ( xpow( max( ( - dot( nodeConst23, nodeConst24 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * nodeConst25 ) ) ) );
	}
	float nodeConst26 = clamp( ( nodeVar0.z / 0.86 ), 0.0, 1.0 );
	DiffuseColor = vec4( ( ( mix( nodeConst1, vec3( ( ( ( nodeConst1.x * 0.3 ) + ( nodeConst1.y * 0.55 ) ) + ( nodeConst1.z * 0.15 ) ) ), 0.04 ) * vec3( mix( ( ( ( ( ( ( ( nodeConst6 * nodeConst6 ) * 0.13 ) + 0.055 ) * ( ( ( sin( ( ( n_time * 0.7 ) + ( nodeConst6 * 6.28 ) ) ) * 0.18 ) * nodeConst5 ) + 1.0 ) ) * nodeConst8 ) + ( ( max( nodeConst11.x, nodeConst11.y ) * 0.75 ) * ( nodeVar1 * nodeVar1 ) ) ) * ( ( vec4( nodeVar2, nodeVar3 ).w * 0.85 ) + 0.15 ) ), ( ( ( ( xpow( nodeConst26, 3.0 ) * 0.32 ) + ( xpow( ( 1.0 - nodeConst26 ), 3.0 ) * 0.17 ) ) + 0.03 ) * nodeConst8 ), nodeVarying5.x ) ) ) * vec3( exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * 1.0 );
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
	ALPHA = 1.0;
}

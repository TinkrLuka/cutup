// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_back;

instance uniform float n_partStart = 0.0;
global uniform int n_count;
global uniform float n_time;
global uniform vec4 n_beacon;
global uniform float n_rain;
global uniform float n_travel;
global uniform float n_lamps;
global uniform float n_half;
global uniform float n_first;
global uniform float n_dots;
global uniform float n_heads;
global uniform float n_side;
global uniform vec2 n_tunnel;
global uniform vec2 n_street;
global uniform vec3 n_neon;
global uniform vec2 n_townAt;
global uniform float n_snow;
global uniform float n_byPart;
global uniform vec3 n_tube;
global uniform float n_wet;
uniform vec4 n_cars[14];
uniform vec4 n_sizes[14];
uniform vec4 n_tones[5];
uniform sampler2D p_asphalt : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_town : filter_linear, repeat_disable;
uniform sampler2D p_mirror0 : filter_linear, repeat_disable;
uniform sampler2D p_mirror1 : filter_linear, repeat_disable;
uniform sampler2D p_mirror2 : filter_linear, repeat_disable;
uniform sampler2D p_mirror3 : filter_linear, repeat_disable;
uniform sampler2D p_damp : filter_linear, repeat_disable;
uniform sampler2D p_dry : filter_linear, repeat_disable;
global uniform vec4 n_roadPlane;
global uniform float n_mirrorHigh;

varying vec3 v_positionWorld;
varying vec3 v_normalWorldGeometry;
varying vec3 nodeVarying6;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }
vec4 mirrored_lod( vec2 at, float level ) {
	if ( level < 1.0 ) return mix( textureLod( p_mirror0, at, 0.0 ), textureLod( p_mirror1, at, 0.0 ), max( level, 0.0 ) );
	if ( level < 2.0 ) return mix( textureLod( p_mirror1, at, 0.0 ), textureLod( p_mirror2, at, 0.0 ), level - 1.0 );
	return mix( textureLod( p_mirror2, at, 0.0 ), textureLod( p_mirror3, at, 0.0 ), min( level - 2.0, 1.0 ) );
}

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;
	vec3 normalViewGeometry;
	nodeVarying6 = CUSTOM0.xyz;
	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	normalLocal = NORMAL;
	v_normalWorldGeometry = normalize( MODEL_NORMAL_MATRIX * normalLocal );
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	vec4 DiffuseColor;
	vec3 nodeVar0;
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
	vec4 nodeVar20;
	vec4 nodeVar21;
	vec2 nodeVar22;
	vec2 nodeVar23;
	bool nodeVar24;
	vec2 nodeVar25;
	vec4 nodeVar26;
	vec4 nodeVar27;
	vec4 nodeVar28;
	float nodeVar29;
	float nodeVar30;
	float nodeVar31;
	float nodeVar32;
	float nodeVar33;
	float nodeVar34;
	float nodeVar35;
	float nodeVar36;
	float nodeVar37;
	vec3 nodeVar38;
	float nodeVar39;
	vec4 nodeVar40;
	vec2 nodeVar41;
	float nodeVar42;
	vec2 nodeVar43;
	vec4 nodeVar44;
	float nodeVar45;
	vec3 nodeVar46;
	vec2 nodeVar47;
	vec2 nodeVar48;
	bool nodeVar49;
	vec2 nodeVar50;
	vec4 nodeVar51;
	vec3 nodeVar52;
	float nodeVar53;
	vec3 nodeVar54;
	vec3 nodeVar55;
	vec3 nodeVar56;
	vec3 nodeVar57;
	vec3 nodeVar58;
	vec3 nodeVar59;
	vec3 nodeVar60;
	vec3 nodeVar61;
	vec3 nodeVar62;
	vec3 nodeVar63;
	vec3 nodeVar64;
	vec3 nodeVar65;
	vec3 nodeVar66;
	vec3 nodeVar67;
	vec3 nodeVar68;
	vec3 nodeVar69;
	vec3 nodeVar70;
	vec3 nodeVar71;
	vec3 nodeVar72;
	vec3 nodeVar73;
	vec3 nodeVar74;
	vec2 nodeVar75;
	vec2 nodeVar76;
	vec2 nodeVar77;
	bool nodeVar78;
	vec2 nodeVar79;
	vec4 nodeVar80;
	vec2 nodeVar81;
	vec2 nodeVar82;
	bool nodeVar83;
	vec2 nodeVar84;
	vec4 nodeVar85;
	vec2 nodeVar86;
	vec2 nodeVar87;
	bool nodeVar88;
	vec2 nodeVar89;
	vec4 nodeVar90;
	vec2 nodeVar91;
	vec2 nodeVar92;
	bool nodeVar93;
	vec2 nodeVar94;
	vec4 nodeVar95;
	vec2 nodeVar96;
	vec2 nodeVar97;
	bool nodeVar98;
	vec2 nodeVar99;
	vec4 nodeVar100;
	vec2 nodeVar101;
	vec2 nodeVar102;
	bool nodeVar103;
	vec2 nodeVar104;
	vec4 nodeVar105;
	vec2 nodeVar106;
	vec2 nodeVar107;
	bool nodeVar108;
	vec2 nodeVar109;
	vec4 nodeVar110;
	vec3 normalWorldGeometry;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( nodeVarying6 + vec3( n_partStart, 0.0, 0.0 ) );
	vec2 nodeConst0 = vec2( nodeVar0.y, nodeVar0.x );
	nodeVar1 = ( nodeConst0 / vec2( 1.2 ) );
	nodeVar3 = false;
	if ( nodeVar3 ) {
		nodeVar4 = nodeVar1;
		nodeVar2 = vec2( nodeVar4.x, 1.0 - nodeVar4.y );
	} else {
		nodeVar2 = nodeVar1;
	}
	nodeVar5 = texture( p_asphalt, nodeVar2 );
	nodeVar6 = nodeVar5;
	nodeVar7 = vec4( nodeVar6.xyz, max( ( ( nodeVar6.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar8 = ( nodeConst0 / vec2( 9.0 ) );
	nodeVar10 = false;
	if ( nodeVar10 ) {
		nodeVar11 = nodeVar8;
		nodeVar9 = vec2( nodeVar11.x, 1.0 - nodeVar11.y );
	} else {
		nodeVar9 = nodeVar8;
	}
	nodeVar12 = texture( p_wear, nodeVar9 );
	nodeVar13 = nodeVar12;
	nodeVar14 = vec4( nodeVar13.xyz, max( ( ( nodeVar13.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar15 = ( vec2( ( ( nodeConst0.y * 0.8 ) + ( nodeConst0.x * 0.3 ) ), ( nodeConst0.x * -0.8 ) ) / vec2( 61.0, 37.0 ) );
	nodeVar17 = false;
	if ( nodeVar17 ) {
		nodeVar18 = nodeVar15;
		nodeVar16 = vec2( nodeVar18.x, 1.0 - nodeVar18.y );
	} else {
		nodeVar16 = nodeVar15;
	}
	nodeVar19 = texture( p_wear, nodeVar16 );
	nodeVar20 = nodeVar19;
	nodeVar21 = vec4( nodeVar20.xyz, max( ( ( nodeVar20.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar22 = ( vec2( ( nodeVar0.y / 7.0 ), ( nodeVar0.x / 150.0 ) ) + vec2( 0.37 ) );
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
	float nodeConst1 = ( nodeVar0.y + ( ( nodeVar14.y - 0.5 ) * 0.035 ) );
	float nodeConst2 = max( fwidth( nodeVar0.y ), 0.0008 );
	float nodeConst3 = max( fwidth( nodeVar0.x ), 0.0008 );
	float nodeConst4 = ( mod( ( nodeVar0.y + 73.1 ), 3.4 ) - 1.7 );
	float nodeConst5 = fract( ( sin( dot( vec2( ( floor( ( ( nodeVar0.y + 5.1 ) / 3.4 ) ) + 3.1 ), floor( ( nodeVar0.x / 23.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
	if ( ( fract( ( nodeConst5 * 23.0 ) ) > 0.45 ) ) {
		nodeVar29 = 0.0;
	} else {
		nodeVar29 = ( ( fract( ( nodeConst5 * 91.0 ) ) - 0.5 ) * 1.7 );
	}
	if ( ( fract( ( nodeConst5 * 23.0 ) ) > 0.45 ) ) {
		nodeVar30 = 1.54;
	} else {
		nodeVar30 = 0.75;
	}
	float nodeConst6 = ( ( nodeConst5 * 9.0 ) + 2.0 );
	float nodeConst7 = mod( nodeVar0.x, 23.0 );
	float nodeConst8 = ( max( ( abs( ( nodeConst4 - nodeVar29 ) ) - nodeVar30 ), max( ( nodeConst6 - nodeConst7 ), ( nodeConst7 - ( nodeConst6 + ( ( fract( ( nodeConst5 * 57.0 ) ) * 9.0 ) + 2.4 ) ) ) ) ) + ( ( nodeVar14.w - 0.5 ) * 0.05 ) );
	float nodeConst9 = step( 0.66, nodeConst5 );
	float nodeConst10 = ( smoothstep( 0.02, -0.02, nodeConst8 ) * nodeConst9 );
	float nodeConst11 = ( smoothstep( 0.5, 0.08, abs( ( abs( nodeConst4 ) - 0.8 ) ) ) * step( abs( nodeVar0.y ), 5.1 ) );
	float nodeConst12 = abs( ( mod( ( nodeVar0.x + 11.0 ), 41.0 ) - 20.5 ) );
	float nodeConst13 = ( ( clamp( ( ( ( 0.17 - nodeConst12 ) / nodeConst3 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.17 * 2.0 ) / nodeConst3 ), 1.0 ) ) * 1.0 );
	nodeVar31 = ( ( max( ( ( ( clamp( ( ( ( 0.07 - abs( ( mod( ( nodeConst1 + 71.4 ), 3.4 ) - 1.7 ) ) ) / nodeConst2 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.07 * 2.0 ) / nodeConst2 ), 1.0 ) ) * ( clamp( ( ( ( 3.0 - abs( ( mod( nodeVar0.x, 15.0 ) - 7.5 ) ) ) / nodeConst3 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 3.0 * 2.0 ) / nodeConst3 ), 1.0 ) ) ) * step( abs( nodeVar0.y ), ( 5.1 - 0.6 ) ) ), ( clamp( ( ( ( 0.085 - abs( ( abs( nodeConst1 ) - 5.1 ) ) ) / nodeConst2 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.085 * 2.0 ) / nodeConst2 ), 1.0 ) ) ) * ( 1.0 - ( smoothstep( 0.3, 0.95, ( ( ( ( ( nodeVar14.w * 0.55 ) + ( nodeVar21.z * 0.3 ) ) + ( ( 1.0 - nodeVar7.z ) * 0.42 ) ) + ( nodeConst10 * 0.5 ) ) + ( nodeConst11 * 0.1 ) ) ) * 0.92 ) ) ) * ( 1.0 - nodeConst13 ) );
	nodeVar32 = 0.0;
	nodeVar33 = 0.0;
	nodeVar34 = 0.0;
	nodeVar35 = 0.0;
	if ( ( ( n_snow > 0.5 ) && ( ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) < 0.99 ) ) ) {
		float nodeConst14 = ( ( smoothstep( 0.52, 0.74, ( ( ( ( ( ( nodeVar14.y * 0.5 ) + ( nodeVar7.z * 0.2 ) ) + ( nodeVar14.w * 0.3 ) ) + ( smoothstep( ( 5.1 - 1.6 ), ( 5.1 + 0.5 ), abs( nodeVar0.y ) ) * 0.42 ) ) - ( nodeConst11 * 0.12 ) ) - 0.04 ) ) * ( 1.0 - ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) ) * 0.85 );
		nodeVar35 = nodeConst14;
		nodeVar34 = max( nodeVar34, nodeConst14 );
		nodeVar33 = max( nodeVar33, nodeConst14 );
	}
	float nodeConst15 = smoothstep( ( 5.1 + 0.1 ), ( 5.1 + 0.95 ), abs( nodeVar0.y ) );
	float nodeConst16 = step( 0.5, fract( ( nodeConst5 * 131.0 ) ) );
	float nodeConst17 = ( ( ( ( ( ( ( nodeVar21.z * 0.6 ) + ( nodeVar14.y * 0.26 ) ) + ( nodeConst11 * 0.1 ) ) + ( ( nodeConst15 * ( 1.0 - nodeVar32 ) ) * 0.2 ) ) - ( nodeVar32 * 0.05 ) ) + ( nodeVar28.z * 0.12 ) ) + ( ( nodeConst10 * nodeConst16 ) * -0.1 ) );
	float nodeConst18 = mix( mix( n_wet, min( n_wet, 0.82 ), ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ), 0.35, nodeVar33 );
	nodeVar36 = ( ( smoothstep( 0.66, 0.88, ( ( ( nodeConst17 + ( nodeConst18 * 0.2 ) ) - 0.12 ) + ( ( ( 0.5 - nodeVar7.z ) * ( 1.0 - nodeVar32 ) ) * 0.05 ) ) ) * ( 1.0 - nodeConst13 ) ) * ( 1.0 - nodeVar34 ) );
	nodeVar37 = ( clamp( ( ( nodeConst11 * 0.18 ) + ( ( smoothstep( 0.2, 0.75, ( nodeConst17 + ( nodeConst18 - 0.7 ) ) ) * 0.5 ) + 0.45 ) ), 0.0, 1.0 ) * min( ( nodeConst18 * 1.3 ), 1.0 ) );
	nodeVar38 = vec3( 0.0, 0.0, 0.0 );
	nodeVar39 = 1.0;
	for ( int i = 0; i < n_count; i ++ ) {
		nodeVar40 = n_cars[ ( i + 0 ) ];
		float nodeConst19 = ( nodeVar0.y - nodeVar40.y );
		float nodeConst20 = cos( nodeVar40.z );
		float nodeConst21 = ( nodeVar0.x - nodeVar40.x );
		float nodeConst22 = sin( nodeVar40.z );
		nodeVar41 = vec2( ( ( nodeConst19 * nodeConst20 ) - ( nodeConst21 * nodeConst22 ) ), ( ( nodeConst21 * nodeConst20 ) + ( nodeConst19 * nodeConst22 ) ) );
		if ( ( ( ( nodeVar41.y > -14.0 ) && ( nodeVar41.y < 75.0 ) ) && ( abs( nodeVar41.x ) < 24.0 ) ) ) {
			vec2 nodeConst23 = ( abs( nodeVar41 ) - ( n_sizes[ i ].yx - vec2( 0.1 ) ) );
			nodeVar39 = ( nodeVar39 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( nodeConst23, 0.0 ) ) + min( max( nodeConst23.x, nodeConst23.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, nodeVar0.z ) ) );
			nodeVar42 = ( nodeVar41.y - n_sizes[ i ].x );
			vec2 nodeConst24 = ( ( nodeVar7.xy - vec2( 0.5 ) ) * vec2( ( ( nodeVar32 * -1.5 ) + 2.0 ) ) );
			vec3 nodeConst25 = normalize( ( vec3( ( nodeConst24.y * 0.8 ), ( nodeConst24.x * 0.8 ), 1.0 ) * vec3( ( 1.0 - nodeVar36 ), ( 1.0 - nodeVar36 ), 1.0 ) ) );
			nodeVar38 = ( nodeVar38 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - xpow( ( nodeVar41.x / ( ( nodeVar42 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - xpow( ( ( nodeVar41.x - ( nodeVar42 * 0.05 ) ) / ( ( nodeVar42 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( nodeVar0.z - 0.62 ) + ( nodeVar42 * 0.011 ) ) ) ) * clamp( ( ( ( ( nodeConst25.z * 0.62 ) / ( ( max( nodeVar42, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( nodeConst25.x * cos( nodeVar40.z ) ) + ( nodeConst25.y * sin( nodeVar40.z ) ) ) ), 0.0 ) ) + ( abs( ( ( nodeConst25.y * cos( nodeVar40.z ) ) - ( nodeConst25.x * sin( nodeVar40.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, nodeVar42 ) ) * ( 17.0 / xpow( ( ( max( nodeVar42, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * n_sizes[ i ].w ) * n_heads ) ) ) );
			float nodeConst26 = ( ( - nodeVar41.y ) - n_sizes[ i ].x );
			nodeVar38 = ( nodeVar38 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( xpow( max( nodeConst26, 0.0 ), 2.0 ) + ( xpow( nodeVar41.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, nodeConst26 ) ) * ( ( nodeVar40.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, nodeVar0.z ) ) ) );
		}
	}
	if ( ( ( n_beacon.x + n_beacon.y ) > 0.01 ) ) {
		float nodeConst27 = ( nodeVar0.y - n_cars[ 0 ].y );
		float nodeConst28 = cos( n_cars[ 0 ].z );
		float nodeConst29 = ( nodeVar0.x - n_cars[ 0 ].x );
		float nodeConst30 = sin( n_cars[ 0 ].z );
		nodeVar43 = vec2( ( ( nodeConst27 * nodeConst28 ) - ( nodeConst29 * nodeConst30 ) ), ( ( nodeConst29 * nodeConst28 ) + ( nodeConst27 * nodeConst30 ) ) );
		float nodeConst31 = length( nodeVar43 );
		vec2 nodeConst32 = ( nodeVar43 / vec2( max( nodeConst31, 0.01 ) ) );
		vec2 nodeConst33 = vec2( sin( n_beacon.z ), cos( n_beacon.z ) );
		float nodeConst34 = ( smoothstep( 1.2, 3.6, nodeConst31 ) / ( ( ( nodeConst31 * nodeConst31 ) * 0.016 ) + 1.0 ) );
		nodeVar38 = ( nodeVar38 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( n_beacon.x * ( ( xpow( max( dot( nodeConst32, nodeConst33 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * nodeConst34 ) ) ) );
		nodeVar38 = ( nodeVar38 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( n_beacon.y * ( ( xpow( max( ( - dot( nodeConst32, nodeConst33 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * nodeConst34 ) ) ) );
	}
	nodeVar44 = vec4( nodeVar38, nodeVar39 );
	if ( ( nodeConst16 > 0.5 ) ) {
		nodeVar45 = 0.62;
	} else {
		nodeVar45 = 1.28;
	}
	vec3 nodeConst35 = mix( vec3( 0.34, 0.33, 0.3 ), vec3( 0.62, 0.61, 0.57 ), ( ( nodeVar14.z * 0.6 ) + ( nodeVar7.w * 0.4 ) ) );
	vec3 nodeConst36 = ( mix( ( mix( mix( ( ( mix( ( ( ( ( mix( vec3( 0.055, 0.055, 0.057 ), vec3( 0.19, 0.186, 0.178 ), ( nodeVar7.w * smoothstep( 0.25, 0.75, nodeVar7.z ) ) ) * vec3( ( ( ( nodeVar21.y * 0.5 ) + ( nodeVar28.y * 0.45 ) ) + 0.5 ) ) ) * vec3( ( ( nodeVar14.z * 0.3 ) + 0.85 ) ) ) * vec3( mix( 1.0, nodeVar45, nodeConst10 ) ) ) * vec3( ( 1.0 - ( nodeConst11 * 0.17 ) ) ) ), ( vec3( 0.062, 0.055, 0.046 ) * vec3( ( ( nodeVar14.w * 0.7 ) + 0.6 ) ) ), ( ( nodeConst15 * 0.75 ) * ( ( nodeVar21.z * 0.6 ) + 0.4 ) ) ) * vec3( ( 1.0 - ( max( ( ( ( nodeVar14.x * smoothstep( 0.62, 0.85, nodeVar21.y ) ) * ( 1.0 - nodeConst10 ) ) * 0.8 ), ( ( ( smoothstep( 0.045, 0.02, abs( nodeConst8 ) ) * nodeConst9 ) * smoothstep( 0.06, 0.02, nodeConst2 ) ) * 0.9 ) ) * 0.86 ) ) ) ) * vec3( ( 1.0 - ( ( ( smoothstep( 0.55, 0.0, abs( nodeConst4 ) ) * step( abs( nodeVar0.y ), 5.1 ) ) * nodeVar28.z ) * 0.3 ) ) ) ), nodeConst35, nodeVar31 ), ( vec3( 0.1, 0.095, 0.09 ) * vec3( ( ( nodeVar14.w * 0.6 ) + 0.5 ) ) ), nodeConst13 ) * vec3( ( 1.0 - ( ( ( clamp( ( ( ( 0.018 - abs( ( nodeConst12 - ( ( ( abs( ( mod( nodeVar0.y, 0.12 ) - 0.06 ) ) - 0.03 ) * 1.6 ) * smoothstep( 0.05, 0.02, nodeConst2 ) ) ) ) ) / nodeConst3 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.018 * 2.0 ) / nodeConst3 ), 1.0 ) ) * 1.0 ) * 0.95 ) ) ) ), ( mix( vec3( 0.42, 0.44, 0.48 ), vec3( 0.17, 0.17, 0.175 ), ( smoothstep( 5.1, ( 5.1 - 2.0 ), abs( nodeVar0.y ) ) * 0.7 ) ) * vec3( ( ( nodeVar7.z * 0.3 ) + 0.8 ) ) ), nodeVar35 ) * vec3( mix( 1.0, 0.56, max( nodeVar37, nodeVar36 ) ) ) );
	nodeVar46 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVar0.x < -3000.0 ) ) {
		vec2 nodeConst24 = ( ( nodeVar7.xy - vec2( 0.5 ) ) * vec2( ( ( nodeVar32 * -1.5 ) + 2.0 ) ) );
		vec3 nodeConst25 = normalize( ( vec3( ( nodeConst24.y * 0.8 ), ( nodeConst24.x * 0.8 ), 1.0 ) * vec3( ( 1.0 - nodeVar36 ), ( 1.0 - nodeVar36 ), 1.0 ) ) );
		vec2 nodeConst37 = ( ( ( ( ( ( nodeVar0.yx - vec2( 0.0, -6000.0 ) ) + ( nodeConst25.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		nodeVar47 = nodeConst37;
		nodeVar49 = false;
		if ( nodeVar49 ) {
			nodeVar50 = nodeVar47;
			nodeVar48 = vec2( nodeVar50.x, 1.0 - nodeVar50.y );
		} else {
			nodeVar48 = nodeVar47;
		}
		nodeVar51 = textureLod( p_town, nodeVar48, 0.0 );
		nodeVar46 = ( ( nodeVar51.xyz * vec3( ( ( max( nodeConst25.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeVar0.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
	} else {
		nodeVar52 = vec3( 0.0, 0.0, 0.0 );
		nodeVar53 = floor( ( ( nodeVar0.x / 34.0 ) - 0.5 ) );
		float nodeConst38 = ( nodeVar53 + -1.0 );
		nodeVar54 = ( vec3( ( ( nodeConst38 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst39 = fract( ( ( floor( ( nodeConst38 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst40 = ( ( nodeConst38 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst40 + ( step( nodeConst40, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar55 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst40 + ( step( nodeConst40, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar56 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst40 + ( step( nodeConst40, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar57 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst40 + ( step( nodeConst40, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar58 = n_tones[ 1 ].xyz;
					} else {
						nodeVar58 = n_tones[ 0 ].xyz;
					}
					nodeVar57 = nodeVar58;
				}
				nodeVar56 = nodeVar57;
			}
			nodeVar55 = nodeVar56;
		}
		vec2 nodeConst24 = ( ( nodeVar7.xy - vec2( 0.5 ) ) * vec2( ( ( nodeVar32 * -1.5 ) + 2.0 ) ) );
		vec3 nodeConst25 = normalize( ( vec3( ( nodeConst24.y * 0.8 ), ( nodeConst24.x * 0.8 ), 1.0 ) * vec3( ( 1.0 - nodeVar36 ), ( 1.0 - nodeVar36 ), 1.0 ) ) );
		float nodeConst41 = length( nodeVar54 );
		vec3 nodeConst42 = ( nodeVar54 / vec3( nodeConst41 ) );
		vec3 nodeConst43 = ( nodeVar0 + ( nodeVar54 * vec3( ( ( 0.45 - nodeVar0.z ) / max( nodeVar54.z, 0.1 ) ) ) ) );
		float nodeConst44 = ( nodeConst43.y - n_cars[ 0 ].y );
		float nodeConst45 = cos( n_cars[ 0 ].z );
		float nodeConst46 = ( nodeConst43.x - n_cars[ 0 ].x );
		float nodeConst47 = sin( n_cars[ 0 ].z );
		vec2 nodeConst48 = ( abs( vec2( ( ( nodeConst44 * nodeConst45 ) - ( nodeConst46 * nodeConst47 ) ), ( ( nodeConst46 * nodeConst45 ) + ( nodeConst44 * nodeConst47 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		vec3 nodeConst49 = ( nodeVar0 + ( nodeVar54 * vec3( ( ( 0.95 - nodeVar0.z ) / max( nodeVar54.z, 0.1 ) ) ) ) );
		float nodeConst50 = ( nodeConst49.y - n_cars[ 0 ].y );
		float nodeConst51 = cos( n_cars[ 0 ].z );
		float nodeConst52 = ( nodeConst49.x - n_cars[ 0 ].x );
		float nodeConst53 = sin( n_cars[ 0 ].z );
		vec2 nodeConst54 = ( abs( vec2( ( ( nodeConst50 * nodeConst51 ) - ( nodeConst52 * nodeConst53 ) ), ( ( nodeConst52 * nodeConst51 ) + ( nodeConst50 * nodeConst53 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		nodeVar52 = ( nodeVar52 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst39, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst39 ) ), nodeVar55, n_byPart ) * vec3( ( ( ( ( clamp( dot( nodeConst25, nodeConst42 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst42.z ) * ( 1.75 - ( nodeConst42.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst41 * nodeConst41 ) ) * ( ( smoothstep( -0.22, 0.3, min( ( length( max( nodeConst48, 0.0 ) ) + min( max( nodeConst48.x, nodeConst48.y ), 0.0 ) ), ( ( length( max( nodeConst54, 0.0 ) ) + min( max( nodeConst54.x, nodeConst54.y ), 0.0 ) ) + 0.12 ) ) ) * 0.94 ) + 0.06 ) ) ) ) );
		float nodeConst55 = ( nodeVar53 + 0.0 );
		nodeVar59 = ( vec3( ( ( nodeConst55 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst56 = fract( ( ( floor( ( nodeConst55 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst57 = ( ( nodeConst55 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst57 + ( step( nodeConst57, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar60 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst57 + ( step( nodeConst57, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar61 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst57 + ( step( nodeConst57, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar62 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst57 + ( step( nodeConst57, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar63 = n_tones[ 1 ].xyz;
					} else {
						nodeVar63 = n_tones[ 0 ].xyz;
					}
					nodeVar62 = nodeVar63;
				}
				nodeVar61 = nodeVar62;
			}
			nodeVar60 = nodeVar61;
		}
		float nodeConst58 = length( nodeVar59 );
		vec3 nodeConst59 = ( nodeVar59 / vec3( nodeConst58 ) );
		vec3 nodeConst60 = ( nodeVar0 + ( nodeVar59 * vec3( ( ( 0.45 - nodeVar0.z ) / max( nodeVar59.z, 0.1 ) ) ) ) );
		float nodeConst61 = ( nodeConst60.y - n_cars[ 0 ].y );
		float nodeConst62 = cos( n_cars[ 0 ].z );
		float nodeConst63 = ( nodeConst60.x - n_cars[ 0 ].x );
		float nodeConst64 = sin( n_cars[ 0 ].z );
		vec2 nodeConst65 = ( abs( vec2( ( ( nodeConst61 * nodeConst62 ) - ( nodeConst63 * nodeConst64 ) ), ( ( nodeConst63 * nodeConst62 ) + ( nodeConst61 * nodeConst64 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		vec3 nodeConst66 = ( nodeVar0 + ( nodeVar59 * vec3( ( ( 0.95 - nodeVar0.z ) / max( nodeVar59.z, 0.1 ) ) ) ) );
		float nodeConst67 = ( nodeConst66.y - n_cars[ 0 ].y );
		float nodeConst68 = cos( n_cars[ 0 ].z );
		float nodeConst69 = ( nodeConst66.x - n_cars[ 0 ].x );
		float nodeConst70 = sin( n_cars[ 0 ].z );
		vec2 nodeConst71 = ( abs( vec2( ( ( nodeConst67 * nodeConst68 ) - ( nodeConst69 * nodeConst70 ) ), ( ( nodeConst69 * nodeConst68 ) + ( nodeConst67 * nodeConst70 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		nodeVar52 = ( nodeVar52 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst56, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst56 ) ), nodeVar60, n_byPart ) * vec3( ( ( ( ( clamp( dot( nodeConst25, nodeConst59 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst59.z ) * ( 1.75 - ( nodeConst59.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst58 * nodeConst58 ) ) * ( ( smoothstep( -0.22, 0.3, min( ( length( max( nodeConst65, 0.0 ) ) + min( max( nodeConst65.x, nodeConst65.y ), 0.0 ) ), ( ( length( max( nodeConst71, 0.0 ) ) + min( max( nodeConst71.x, nodeConst71.y ), 0.0 ) ) + 0.12 ) ) ) * 0.94 ) + 0.06 ) ) ) ) );
		float nodeConst72 = ( nodeVar53 + 1.0 );
		nodeVar64 = ( vec3( ( ( nodeConst72 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst73 = fract( ( ( floor( ( nodeConst72 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst74 = ( ( nodeConst72 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst74 + ( step( nodeConst74, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar65 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst74 + ( step( nodeConst74, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar66 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst74 + ( step( nodeConst74, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar67 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst74 + ( step( nodeConst74, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar68 = n_tones[ 1 ].xyz;
					} else {
						nodeVar68 = n_tones[ 0 ].xyz;
					}
					nodeVar67 = nodeVar68;
				}
				nodeVar66 = nodeVar67;
			}
			nodeVar65 = nodeVar66;
		}
		float nodeConst75 = length( nodeVar64 );
		vec3 nodeConst76 = ( nodeVar64 / vec3( nodeConst75 ) );
		vec3 nodeConst77 = ( nodeVar0 + ( nodeVar64 * vec3( ( ( 0.45 - nodeVar0.z ) / max( nodeVar64.z, 0.1 ) ) ) ) );
		float nodeConst78 = ( nodeConst77.y - n_cars[ 0 ].y );
		float nodeConst79 = cos( n_cars[ 0 ].z );
		float nodeConst80 = ( nodeConst77.x - n_cars[ 0 ].x );
		float nodeConst81 = sin( n_cars[ 0 ].z );
		vec2 nodeConst82 = ( abs( vec2( ( ( nodeConst78 * nodeConst79 ) - ( nodeConst80 * nodeConst81 ) ), ( ( nodeConst80 * nodeConst79 ) + ( nodeConst78 * nodeConst81 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		vec3 nodeConst83 = ( nodeVar0 + ( nodeVar64 * vec3( ( ( 0.95 - nodeVar0.z ) / max( nodeVar64.z, 0.1 ) ) ) ) );
		float nodeConst84 = ( nodeConst83.y - n_cars[ 0 ].y );
		float nodeConst85 = cos( n_cars[ 0 ].z );
		float nodeConst86 = ( nodeConst83.x - n_cars[ 0 ].x );
		float nodeConst87 = sin( n_cars[ 0 ].z );
		vec2 nodeConst88 = ( abs( vec2( ( ( nodeConst84 * nodeConst85 ) - ( nodeConst86 * nodeConst87 ) ), ( ( nodeConst86 * nodeConst85 ) + ( nodeConst84 * nodeConst87 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		nodeVar52 = ( nodeVar52 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst73, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst73 ) ), nodeVar65, n_byPart ) * vec3( ( ( ( ( clamp( dot( nodeConst25, nodeConst76 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst76.z ) * ( 1.75 - ( nodeConst76.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst75 * nodeConst75 ) ) * ( ( smoothstep( -0.22, 0.3, min( ( length( max( nodeConst82, 0.0 ) ) + min( max( nodeConst82.x, nodeConst82.y ), 0.0 ) ), ( ( length( max( nodeConst88, 0.0 ) ) + min( max( nodeConst88.x, nodeConst88.y ), 0.0 ) ) + 0.12 ) ) ) * 0.94 ) + 0.06 ) ) ) ) );
		float nodeConst89 = ( nodeVar53 + 2.0 );
		nodeVar69 = ( vec3( ( ( nodeConst89 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst90 = fract( ( ( floor( ( nodeConst89 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst91 = ( ( nodeConst89 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst91 + ( step( nodeConst91, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar70 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst91 + ( step( nodeConst91, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar71 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst91 + ( step( nodeConst91, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar72 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst91 + ( step( nodeConst91, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar73 = n_tones[ 1 ].xyz;
					} else {
						nodeVar73 = n_tones[ 0 ].xyz;
					}
					nodeVar72 = nodeVar73;
				}
				nodeVar71 = nodeVar72;
			}
			nodeVar70 = nodeVar71;
		}
		float nodeConst92 = length( nodeVar69 );
		vec3 nodeConst93 = ( nodeVar69 / vec3( nodeConst92 ) );
		vec3 nodeConst94 = ( nodeVar0 + ( nodeVar69 * vec3( ( ( 0.45 - nodeVar0.z ) / max( nodeVar69.z, 0.1 ) ) ) ) );
		float nodeConst95 = ( nodeConst94.y - n_cars[ 0 ].y );
		float nodeConst96 = cos( n_cars[ 0 ].z );
		float nodeConst97 = ( nodeConst94.x - n_cars[ 0 ].x );
		float nodeConst98 = sin( n_cars[ 0 ].z );
		vec2 nodeConst99 = ( abs( vec2( ( ( nodeConst95 * nodeConst96 ) - ( nodeConst97 * nodeConst98 ) ), ( ( nodeConst97 * nodeConst96 ) + ( nodeConst95 * nodeConst98 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		vec3 nodeConst100 = ( nodeVar0 + ( nodeVar69 * vec3( ( ( 0.95 - nodeVar0.z ) / max( nodeVar69.z, 0.1 ) ) ) ) );
		float nodeConst101 = ( nodeConst100.y - n_cars[ 0 ].y );
		float nodeConst102 = cos( n_cars[ 0 ].z );
		float nodeConst103 = ( nodeConst100.x - n_cars[ 0 ].x );
		float nodeConst104 = sin( n_cars[ 0 ].z );
		vec2 nodeConst105 = ( abs( vec2( ( ( nodeConst101 * nodeConst102 ) - ( nodeConst103 * nodeConst104 ) ), ( ( nodeConst103 * nodeConst102 ) + ( nodeConst101 * nodeConst104 ) ) ) ) - ( n_sizes[ 0 ].yx - vec2( 0.12, 0.2 ) ) );
		nodeVar52 = ( nodeVar52 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst90, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst90 ) ), nodeVar70, n_byPart ) * vec3( ( ( ( ( clamp( dot( nodeConst25, nodeConst93 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst93.z ) * ( 1.75 - ( nodeConst93.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst92 * nodeConst92 ) ) * ( ( smoothstep( -0.22, 0.3, min( ( length( max( nodeConst99, 0.0 ) ) + min( max( nodeConst99.x, nodeConst99.y ), 0.0 ) ), ( ( length( max( nodeConst105, 0.0 ) ) + min( max( nodeConst105.x, nodeConst105.y ), 0.0 ) ) + 0.12 ) ) ) * 0.94 ) + 0.06 ) ) ) ) );
		vec2 nodeConst106 = vec2( ( -5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst107 = max( length( nodeConst106 ), 0.18 );
		vec2 nodeConst108 = vec2( ( 5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst109 = max( length( nodeConst108 ), 0.18 );
		float nodeConst110 = ( ( nodeVar0.x / 83.0 ) + -1.0 );
		vec2 nodeConst111 = vec2( ( -10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst112 = dot( nodeConst111, nodeConst111 );
		float nodeConst113 = ( ( nodeVar0.x / 61.0 ) + 1.0 );
		vec2 nodeConst114 = vec2( ( 10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst115 = dot( nodeConst114, nodeConst114 );
		nodeVar46 = ( mix( ( ( nodeVar52 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeConst25.yz, ( nodeConst106 / vec2( nodeConst107 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst107 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst107 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeConst25.yz, ( nodeConst108 / vec2( nodeConst109 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst109 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst109 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst110, ( nodeConst110 + 2.1 ), ( nodeConst110 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeConst25.yz, ( nodeConst111 / vec2( max( sqrt( nodeConst112 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst112 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst113, ( nodeConst113 + 2.1 ), ( nodeConst113 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeConst25.yz, ( nodeConst114 / vec2( max( sqrt( nodeConst115 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst115 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeVar0.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar0.x ) ) ), step( nodeVar0.x, ( n_partStart - 1000.0 ) ) ) ) ) );
	}
	vec2 nodeConst24 = ( ( nodeVar7.xy - vec2( 0.5 ) ) * vec2( ( ( nodeVar32 * -1.5 ) + 2.0 ) ) );
	vec3 nodeConst25 = normalize( ( vec3( ( nodeConst24.y * 0.8 ), ( nodeConst24.x * 0.8 ), 1.0 ) * vec3( ( 1.0 - nodeVar36 ), ( 1.0 - nodeVar36 ), 1.0 ) ) );
	float nodeConst116 = ( nodeVar0.z - 0.85 );
	vec3 nodeConst117 = vec3( ( ( fract( ( ( nodeVar0.x - n_first ) / 4.25 ) ) - 0.5 ) * 4.25 ), ( ( - ( nodeVar0.y - n_half ) ) + 0.1 ), ( - nodeConst116 ) );
	float nodeConst118 = ( dot( nodeConst117, nodeConst117 ) + 0.012 );
	nodeVar74 = ( ( mix( nodeConst36, ( nodeConst36 * vec3( 0.92, 0.97, 1.04 ) ), nodeVar37 ) * ( ( ( nodeVar46 + nodeVar44.xyz ) + ( ( ( ( ( vec3( 0.6, 0.8, 1.0 ) * vec3( ( ( ( clamp( ( ( ( dot( nodeConst25, nodeConst117 ) / sqrt( nodeConst118 ) ) * 0.7 ) + 0.3 ), 0.0, 1.0 ) / nodeConst118 ) * 0.05 ) * smoothstep( 0.05, -0.12, nodeConst116 ) ) ) ) * vec3( ( ( fract( ( mod( floor( ( ( nodeVar0.x - n_first ) / 4.25 ) ), 8.0 ) * 0.618 ) ) * 0.4 ) + 0.75 ) ) ) * vec3( n_dots ) ) * vec3( ( 1.0 - ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) ) ) * vec3( ( 1.0 - max( ( smoothstep( -12.0, 12.0, ( nodeVar0.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar0.x ) ) ), step( nodeVar0.x, ( n_partStart - 1000.0 ) ) ) ) ) ) ) + vec3( 0.011, 0.011, 0.015 ) ) ) * vec3( nodeVar44.w ) );
	nodeVar74 = ( nodeVar74 + ( ( ( nodeConst35 * vec3( nodeVar31 ) ) * vec3( nodeVar44.y ) ) * vec3( 0.8 ) ) );
	nodeVar75 = vec2( 0.0, 0.0 );
	vec3 nodeConst119 = ( v_positionWorld - CAMERA_POSITION_WORLD );
	float nodeConst120 = length( nodeConst119 );
	if ( ( ( ( ( n_rain * ( 1.0 - ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) ) * step( nodeVar33, 0.01 ) ) * smoothstep( 24.0, 14.0, nodeConst120 ) ) > 0.02 ) ) {
		vec2 nodeConst121 = ( ( nodeConst0 / vec2( 0.34 ) ) + vec2( 0.0 ) );
		vec2 nodeConst122 = floor( nodeConst121 );
		float nodeConst123 = fract( ( sin( dot( nodeConst122, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
		float nodeConst124 = ( ( ( n_time * 1.9 ) + ( nodeConst123 * 9.0 ) ) + 0.0 );
		vec2 nodeConst125 = ( fract( nodeConst121 ) - ( ( vec2( fract( ( sin( dot( ( nodeConst122 + vec2( ( floor( nodeConst124 ) * 0.37 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) ), fract( ( sin( dot( ( nodeConst122 - vec2( ( floor( nodeConst124 ) * 0.73 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) ) ) * vec2( 0.4 ) ) + vec2( 0.3 ) ) );
		float nodeConst126 = length( nodeConst125 );
		float nodeConst127 = fract( nodeConst124 );
		nodeVar75 = ( nodeVar75 + ( ( ( nodeConst125 / vec2( ( nodeConst126 + 0.01 ) ) ) * vec2( ( ( sin( ( ( nodeConst126 - ( nodeConst127 * 0.5 ) ) * 44.0 ) ) * smoothstep( 0.11, 0.0, abs( ( nodeConst126 - ( nodeConst127 * 0.34 ) ) ) ) ) * ( 1.0 - nodeConst127 ) ) ) ) * vec2( step( nodeConst123, n_rain ) ) ) );
		vec2 nodeConst128 = ( ( nodeConst0 / vec2( 0.21 ) ) + vec2( 3.65 ) );
		vec2 nodeConst129 = floor( nodeConst128 );
		float nodeConst130 = fract( ( sin( dot( nodeConst129, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
		float nodeConst131 = ( ( ( n_time * 1.9 ) + ( nodeConst130 * 9.0 ) ) + 0.5 );
		vec2 nodeConst132 = ( fract( nodeConst128 ) - ( ( vec2( fract( ( sin( dot( ( nodeConst129 + vec2( ( floor( nodeConst131 ) * 0.37 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) ), fract( ( sin( dot( ( nodeConst129 - vec2( ( floor( nodeConst131 ) * 0.73 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) ) ) * vec2( 0.4 ) ) + vec2( 0.3 ) ) );
		float nodeConst133 = length( nodeConst132 );
		float nodeConst134 = fract( nodeConst131 );
		nodeVar75 = ( nodeVar75 + ( ( ( nodeConst132 / vec2( ( nodeConst133 + 0.01 ) ) ) * vec2( ( ( sin( ( ( nodeConst133 - ( nodeConst134 * 0.5 ) ) * 44.0 ) ) * smoothstep( 0.11, 0.0, abs( ( nodeConst133 - ( nodeConst134 * 0.34 ) ) ) ) ) * ( 1.0 - nodeConst134 ) ) ) ) * vec2( step( nodeConst130, n_rain ) ) ) );
		nodeVar75 = ( nodeVar75 * vec2( ( smoothstep( 24.0, 6.0, nodeConst120 ) * ( ( nodeVar36 * 0.028 ) + ( nodeVar37 * 0.006 ) ) ) ) );
	}
	vec2 nodeConst135 = SCREEN_UV;
	vec2 nodeConst136 = ( vec2( ( 1.0 - nodeConst135.x ), nodeConst135.y ) + ( ( ( ( nodeConst24 * vec2( mix( 0.012, 0.0, nodeVar36 ) ) ) * vec2( smoothstep( 40.0, 2.0, nodeConst120 ) ) ) + vec2( ( ( nodeVar14.w - 0.5 ) * 0.004 ), 0.0 ) ) + nodeVar75 ) );
	float nodeConst137 = mix( mix( 0.22, 0.115, nodeVar37 ), 0.011, xpow( nodeVar36, 1.5 ) );
	float nodeConst138 = min( nodeConst137, 0.04 );
	float nodeConst139 = ( nodeConst138 / 1.6 );
	vec2 nodeConst140 = ( nodeConst136 + vec2( 0.0, ( nodeConst139 * -2.0 ) ) );
	nodeVar76 = nodeConst140;
	nodeVar78 = false;
	if ( nodeVar78 ) {
		nodeVar79 = nodeVar76;
		nodeVar77 = vec2( nodeVar79.x, 1.0 - nodeVar79.y );
	} else {
		nodeVar77 = nodeVar76;
	}
	float nodeConst141 = log2( max( ( ( nodeConst138 * n_mirrorHigh ) * 0.42 ), 1.0 ) );
	nodeVar80 = mirrored_lod( nodeVar77, nodeConst141 );
	float nodeConst142 = ( 0.0820849986238988 / ( ( max( max( nodeVar80.xyz.x, nodeVar80.xyz.y ), nodeVar80.xyz.z ) * 0.15 ) + 1.0 ) );
	vec2 nodeConst143 = ( nodeConst136 + vec2( 0.0, ( nodeConst139 * -1.0 ) ) );
	nodeVar81 = nodeConst143;
	nodeVar83 = false;
	if ( nodeVar83 ) {
		nodeVar84 = nodeVar81;
		nodeVar82 = vec2( nodeVar84.x, 1.0 - nodeVar84.y );
	} else {
		nodeVar82 = nodeVar81;
	}
	nodeVar85 = mirrored_lod( nodeVar82, nodeConst141 );
	float nodeConst144 = ( 0.5352614285189903 / ( ( max( max( nodeVar85.xyz.x, nodeVar85.xyz.y ), nodeVar85.xyz.z ) * 0.15 ) + 1.0 ) );
	vec2 nodeConst145 = ( nodeConst136 + vec2( 0.0, ( nodeConst139 * 0.0 ) ) );
	nodeVar86 = nodeConst145;
	nodeVar88 = false;
	if ( nodeVar88 ) {
		nodeVar89 = nodeVar86;
		nodeVar87 = vec2( nodeVar89.x, 1.0 - nodeVar89.y );
	} else {
		nodeVar87 = nodeVar86;
	}
	nodeVar90 = mirrored_lod( nodeVar87, nodeConst141 );
	float nodeConst146 = ( 1.0 / ( ( max( max( nodeVar90.xyz.x, nodeVar90.xyz.y ), nodeVar90.xyz.z ) * 0.15 ) + 1.0 ) );
	vec2 nodeConst147 = ( nodeConst136 + vec2( 0.0, ( nodeConst139 * 1.0 ) ) );
	nodeVar91 = nodeConst147;
	nodeVar93 = false;
	if ( nodeVar93 ) {
		nodeVar94 = nodeVar91;
		nodeVar92 = vec2( nodeVar94.x, 1.0 - nodeVar94.y );
	} else {
		nodeVar92 = nodeVar91;
	}
	nodeVar95 = mirrored_lod( nodeVar92, nodeConst141 );
	float nodeConst148 = ( 0.5352614285189903 / ( ( max( max( nodeVar95.xyz.x, nodeVar95.xyz.y ), nodeVar95.xyz.z ) * 0.15 ) + 1.0 ) );
	vec2 nodeConst149 = ( nodeConst136 + vec2( 0.0, ( nodeConst139 * 2.0 ) ) );
	nodeVar96 = nodeConst149;
	nodeVar98 = false;
	if ( nodeVar98 ) {
		nodeVar99 = nodeVar96;
		nodeVar97 = vec2( nodeVar99.x, 1.0 - nodeVar99.y );
	} else {
		nodeVar97 = nodeVar96;
	}
	nodeVar100 = mirrored_lod( nodeVar97, nodeConst141 );
	float nodeConst150 = ( 0.0820849986238988 / ( ( max( max( nodeVar100.xyz.x, nodeVar100.xyz.y ), nodeVar100.xyz.z ) * 0.15 ) + 1.0 ) );
	nodeVar101 = nodeConst136;
	nodeVar103 = false;
	if ( nodeVar103 ) {
		nodeVar104 = nodeVar101;
		nodeVar102 = vec2( nodeVar104.x, 1.0 - nodeVar104.y );
	} else {
		nodeVar102 = nodeVar101;
	}
	nodeVar105 = textureLod( p_damp, nodeVar102, 0.0 );
	nodeVar106 = nodeConst136;
	nodeVar108 = false;
	if ( nodeVar108 ) {
		nodeVar109 = nodeVar106;
		nodeVar107 = vec2( nodeVar109.x, 1.0 - nodeVar109.y );
	} else {
		nodeVar107 = nodeVar106;
	}
	nodeVar110 = textureLod( p_dry, nodeVar107, 0.0 );
	normalWorldGeometry = normalize( v_normalWorldGeometry );
	nodeVar74 = ( nodeVar74 + ( ( ( mix( ( ( ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( nodeVar80.xyz * vec3( nodeConst142 ) ) ) + ( nodeVar85.xyz * vec3( nodeConst144 ) ) ) + ( nodeVar90.xyz * vec3( nodeConst146 ) ) ) + ( nodeVar95.xyz * vec3( nodeConst148 ) ) ) + ( nodeVar100.xyz * vec3( nodeConst150 ) ) ) / vec3( ( ( ( ( ( 0.0 + nodeConst142 ) + nodeConst144 ) + nodeConst146 ) + nodeConst148 ) + nodeConst150 ) ) ), mix( nodeVar105.xyz, nodeVar110.xyz, smoothstep( 0.115, 0.22, nodeConst137 ) ), smoothstep( 0.018, 0.08, nodeConst137 ) ) * vec3( ( ( xpow( ( 1.0 - clamp( dot( normalWorldGeometry, ( - ( nodeConst119 / vec3( nodeConst120 ) ) ) ), 0.0, 1.0 ) ), 5.0 ) * 0.98 ) + 0.02 ) ) ) * vec3( ( ( mix( ( ( nodeVar37 * 1.25 ) * ( ( mix( nodeVar7.z, 0.6, nodeVar32 ) * 0.6 ) + 0.45 ) ), 1.0, nodeVar36 ) * mix( 1.0, 0.55, ( nodeVar31 * ( 1.0 - nodeVar36 ) ) ) ) * ( ( nodeVar34 * -0.94 ) + 1.0 ) ) ) ) * vec3( mix( nodeVar44.w, 1.0, 0.35 ) ) ) );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), nodeVar74, exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

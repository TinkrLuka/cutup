// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_back;

instance uniform float n_partStart = 0.0;
global uniform int n_count;
global uniform vec4 n_beacon;
global uniform float n_travel;
global uniform float n_lamps;
global uniform float n_heads;
global uniform float n_side;
global uniform vec2 n_tunnel;
global uniform vec2 n_street;
global uniform vec3 n_neon;
global uniform vec2 n_townAt;
global uniform float n_byPart;
global uniform vec3 n_tube;
uniform vec4 n_tones[5];
uniform vec4 n_cars[14];
uniform vec4 n_sizes[14];
uniform sampler2DArray p_photos14 : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_concrete : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_town : filter_linear, repeat_disable;
uniform sampler2D p_inside : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec3 v_normalWorldGeometry;
varying vec2 nodeVarying6;
varying vec3 nodeVarying7;
varying vec4 nodeVarying8;
varying vec3 nodeVarying9;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;
	vec3 normalViewGeometry;
	nodeVarying6 = UV;
	nodeVarying7 = CUSTOM0.xyz;
	nodeVarying8 = CUSTOM2;
	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	nodeVarying9 = CUSTOM1.xyz;
	normalLocal = NORMAL;
	v_normalWorldGeometry = normalize( MODEL_NORMAL_MATRIX * normalLocal );
	vec3 world = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	POSITION = PROJECTION_MATRIX * ( VIEW_MATRIX * vec4( world, 1.0 ) );
	// the picture in the wet road starts at the road: everything below its surface is cut away
	if ( CAMERA_VISIBLE_LAYERS == 2u ) POSITION.z = POSITION.w - 0.6 * ( dot( world, n_roadPlane.xyz ) - n_roadPlane.w );
}

void fragment() {
	vec4 DiffuseColor;
	vec2 nodeVar0;
	vec3 nodeVar1;
	vec2 nodeVar2;
	vec2 nodeVar3;
	bool nodeVar4;
	vec2 nodeVar5;
	vec4 nodeVar6;
	vec4 nodeVar7;
	float nodeVar8;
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
	vec4 nodeVar21;
	vec4 nodeVar22;
	vec3 nodeVar23;
	vec2 nodeVar24;
	vec2 nodeVar25;
	bool nodeVar26;
	vec2 nodeVar27;
	vec4 nodeVar28;
	vec3 nodeVar29;
	float nodeVar30;
	vec3 nodeVar31;
	vec3 nodeVar32;
	vec3 nodeVar33;
	vec3 nodeVar34;
	vec3 nodeVar35;
	vec3 nodeVar36;
	vec3 nodeVar37;
	vec3 nodeVar38;
	vec3 nodeVar39;
	vec3 nodeVar40;
	vec3 nodeVar41;
	vec3 nodeVar42;
	vec3 nodeVar43;
	vec3 nodeVar44;
	vec3 nodeVar45;
	vec3 nodeVar46;
	vec3 nodeVar47;
	vec3 nodeVar48;
	vec3 nodeVar49;
	vec3 nodeVar50;
	vec3 nodeVar51;
	float nodeVar52;
	vec4 nodeVar53;
	vec2 nodeVar54;
	float nodeVar55;
	vec2 nodeVar56;
	vec3 nodeVar57;
	vec2 nodeVar58;
	vec2 nodeVar59;
	bool nodeVar60;
	vec2 nodeVar61;
	vec4 nodeVar62;
	vec3 nodeVar63;
	float nodeVar64;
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
	vec3 nodeVar75;
	vec3 nodeVar76;
	vec3 nodeVar77;
	vec3 nodeVar78;
	vec3 nodeVar79;
	vec3 nodeVar80;
	vec3 nodeVar81;
	vec3 nodeVar82;
	vec3 nodeVar83;
	vec3 nodeVar84;
	vec3 nodeVar85;
	float nodeVar86;
	vec4 nodeVar87;
	vec2 nodeVar88;
	float nodeVar89;
	vec2 nodeVar90;
	vec3 normalWorldGeometry;
	float nodeVar91;
	float nodeVar92;
	vec2 nodeVar93;
	vec2 nodeVar94;
	bool nodeVar95;
	vec2 nodeVar96;
	vec4 nodeVar97;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = nodeVarying6;
	nodeVar1 = ( nodeVarying7 + vec3( n_partStart, 0.0, 0.0 ) );
	vec2 nodeConst0 = ( vec2( floor( ( nodeVarying8.x * 173.0 ) ), floor( ( nodeVarying8.x * 61.0 ) ) ) * vec2( step( nodeVarying8.y, 7.5 ) ) );
	vec2 nodeConst1 = vec2( ( ( nodeVar0.x + nodeConst0.x ) / nodeVarying8.z ), ( - ( ( nodeVar0.y + nodeConst0.y ) / nodeVarying8.w ) ) );
	nodeVar2 = nodeConst1;
	nodeVar4 = false;
	if ( nodeVar4 ) {
		nodeVar5 = nodeVar2;
		nodeVar3 = vec2( nodeVar5.x, 1.0 - nodeVar5.y );
	} else {
		nodeVar3 = nodeVar2;
	}
	nodeVar6 = texture( p_photos14, vec3( nodeVar3, int( floor( ( nodeVarying8.y + 0.5 ) ) ) ) );
	nodeVar7 = nodeVar6;
	vec2 nodeConst2 = floor( nodeVar0 );
	nodeVar8 = fract( ( sin( dot( ( nodeConst2 + vec2( ( nodeVarying8.x * 311.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
	if ( ( abs( ( nodeVarying8.y - 8.0 ) ) < 0.5 ) ) {
		float nodeConst3 = fract( ( nodeVarying8.x * 47.3 ) );
		vec3 nodeConst4 = ( ( nodeVar7.xyz / vec3( max( ( ( nodeVar7.xyz.x + nodeVar7.xyz.y ) + nodeVar7.xyz.z ), 0.001 ) ) ) - vec3( 0.43673012318029114, 0.3393057110862262, 0.22396416573348266 ) );
		float nodeConst5 = step( 0.142, nodeVar0.y );
		nodeVar7 = vec4( mix( nodeVar7.xyz, min( ( mix( mix( vec3( 0.39, 0.303, 0.2 ), vec3( 0.62, 0.56, 0.45 ), step( 0.25, nodeConst3 ) ), mix( vec3( 0.36, 0.35, 0.335 ), vec3( 0.26, 0.175, 0.125 ), step( 0.75, nodeConst3 ) ), step( 0.5, nodeConst3 ) ) * vec3( ( dot( nodeVar7.xyz, vec3( 0.3, 0.6, 0.1 ) ) / 0.3188 ) ) ), 0.9 ), ( ( smoothstep( 0.07, 0.0434, length( ( nodeConst4 - ( vec3( 0.6864473351024218, 0.039650387587143614, -0.7260977226895651 ) * vec3( max( dot( nodeConst4, vec3( 0.6864473351024218, 0.039650387587143614, -0.7260977226895651 ) ), 0.0 ) ) ) ) ) ) * ( 1.0 - nodeVar7.w ) ) * nodeConst5 ) ), nodeVar7.w );
	}
	if ( ( abs( ( nodeVarying8.y - 9.0 ) ) < 0.5 ) ) {
		float nodeConst3 = fract( ( nodeVarying8.x * 47.3 ) );
		vec3 nodeConst6 = ( ( nodeVar7.xyz / vec3( max( ( ( nodeVar7.xyz.x + nodeVar7.xyz.y ) + nodeVar7.xyz.z ), 0.001 ) ) ) - vec3( 0.312, 0.328, 0.36 ) );
		float nodeConst5 = step( 0.142, nodeVar0.y );
		nodeVar7 = vec4( mix( nodeVar7.xyz, min( ( mix( mix( vec3( 0.078, 0.082, 0.09 ), vec3( 0.165, 0.112, 0.082 ), step( 0.25, nodeConst3 ) ), mix( vec3( 0.045, 0.062, 0.092 ), vec3( 0.13, 0.125, 0.115 ), step( 0.75, nodeConst3 ) ), step( 0.5, nodeConst3 ) ) * vec3( ( dot( nodeVar7.xyz, vec3( 0.3, 0.6, 0.1 ) ) / 0.08159999999999999 ) ) ), 0.9 ), ( ( smoothstep( 0.06, 0.0372, length( ( nodeConst6 - ( vec3( -0.6172133998483674, -0.15430334996209105, 0.77151674981046 ) * vec3( max( dot( nodeConst6, vec3( -0.6172133998483674, -0.15430334996209105, 0.77151674981046 ) ), 0.0 ) ) ) ) ) ) * ( 1.0 - nodeVar7.w ) ) * nodeConst5 ) ), nodeVar7.w );
	}
	if ( ( abs( ( nodeVarying8.y - 10.0 ) ) < 0.5 ) ) {
		float nodeConst3 = fract( ( nodeVarying8.x * 47.3 ) );
		vec3 nodeConst7 = ( ( nodeVar7.xyz / vec3( max( ( ( nodeVar7.xyz.x + nodeVar7.xyz.y ) + nodeVar7.xyz.z ), 0.001 ) ) ) - vec3( 0.4203539823008849, 0.3466076696165191, 0.23303834808259585 ) );
		float nodeConst5 = step( 0.142, nodeVar0.y );
		nodeVar7 = vec4( mix( nodeVar7.xyz, min( ( mix( mix( vec3( 0.6, 0.53, 0.4 ), vec3( 0.64, 0.63, 0.59 ), step( 0.25, nodeConst3 ) ), mix( vec3( 0.4, 0.385, 0.355 ), vec3( 0.5, 0.39, 0.3 ), step( 0.75, nodeConst3 ) ), step( 0.5, nodeConst3 ) ) * vec3( ( dot( nodeVar7.xyz, vec3( 0.3, 0.6, 0.1 ) ) / 0.2423 ) ) ), 0.9 ), ( ( smoothstep( 0.07, 0.0434, length( ( nodeConst7 - ( vec3( 0.6521029148690777, 0.09947332599697774, -0.751576240866056 ) * vec3( max( dot( nodeConst7, vec3( 0.6521029148690777, 0.09947332599697774, -0.751576240866056 ) ), 0.0 ) ) ) ) ) ) * ( 1.0 - nodeVar7.w ) ) * nodeConst5 ) ), nodeVar7.w );
	}
	if ( ( abs( ( nodeVarying8.y - 13.0 ) ) < 0.5 ) ) {
		float nodeConst3 = fract( ( nodeVarying8.x * 47.3 ) );
		vec3 nodeConst8 = ( ( nodeVar7.xyz / vec3( max( ( ( nodeVar7.xyz.x + nodeVar7.xyz.y ) + nodeVar7.xyz.z ), 0.001 ) ) ) - vec3( 0.29186602870813394, 0.37320574162679426, 0.33492822966507174 ) );
		float nodeConst5 = step( 0.142, nodeVar0.y );
		nodeVar7 = vec4( mix( nodeVar7.xyz, min( ( mix( mix( vec3( 0.16, 0.236, 0.2 ), vec3( 0.15, 0.205, 0.265 ), step( 0.25, nodeConst3 ) ), mix( vec3( 0.48, 0.44, 0.34 ), vec3( 0.2, 0.115, 0.075 ), step( 0.75, nodeConst3 ) ), step( 0.5, nodeConst3 ) ) * vec3( ( dot( nodeVar7.xyz, vec3( 0.3, 0.6, 0.1 ) ) / 0.2163 ) ) ), 0.9 ), ( ( smoothstep( 0.046, 0.02852, length( ( nodeConst8 - ( vec3( -0.7205561941158012, 0.6928424943421166, 0.027713699773684475 ) * vec3( max( dot( nodeConst8, vec3( -0.7205561941158012, 0.6928424943421166, 0.027713699773684475 ) ), 0.0 ) ) ) ) ) ) * ( 1.0 - nodeVar7.w ) ) * nodeConst5 ) ), nodeVar7.w );
	}
	if ( ( abs( ( nodeVarying8.y - 12.0 ) ) < 0.5 ) ) {
		float nodeConst3 = fract( ( nodeVarying8.x * 47.3 ) );
		float nodeConst5 = step( 0.142, nodeVar0.y );
		nodeVar7 = vec4( ( nodeVar7.xyz * mix( vec3( 1.0, 1.0, 1.0 ), mix( mix( vec3( 1.0, 1.0, 1.0 ), vec3( 1.0, 0.9, 0.73 ), step( 0.25, nodeConst3 ) ), mix( vec3( 0.82, 0.87, 0.92 ), vec3( 0.84, 0.72, 0.59 ), step( 0.75, nodeConst3 ) ), step( 0.5, nodeConst3 ) ), ( ( smoothstep( 0.85, 0.7, dot( nodeVar7.xyz, vec3( 0.3, 0.6, 0.1 ) ) ) * ( 1.0 - nodeVar7.w ) ) * nodeConst5 ) ) ), nodeVar7.w );
	}
	nodeVar9 = ( ( vec2( ( nodeVar1.x + nodeVar1.y ), ( - nodeVar1.z ) ) / vec2( 9.0 ) ) + vec2( nodeVarying8.x ) );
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
	nodeVar16 = ( ( vec2( ( nodeVar1.x - nodeVar1.y ), nodeVar1.z ) / vec2( 23.0 ) ) + vec2( ( nodeVarying8.x * 3.0 ) ) );
	nodeVar18 = false;
	if ( nodeVar18 ) {
		nodeVar19 = nodeVar16;
		nodeVar17 = vec2( nodeVar19.x, 1.0 - nodeVar19.y );
	} else {
		nodeVar17 = nodeVar16;
	}
	nodeVar20 = texture( p_wear, nodeVar17 );
	nodeVar21 = nodeVar20;
	nodeVar22 = vec4( nodeVar21.xyz, max( ( ( nodeVar21.w - 0.25 ) / 0.75 ), 0.0 ) );
	float nodeConst9 = step( 7.5, nodeVarying8.y );
	nodeVar23 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVar1.x < -3000.0 ) ) {
		vec2 nodeConst10 = ( ( ( ( ( ( nodeVar1.yx - vec2( 0.0, -6000.0 ) ) + ( nodeVarying9.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		nodeVar24 = nodeConst10;
		nodeVar26 = false;
		if ( nodeVar26 ) {
			nodeVar27 = nodeVar24;
			nodeVar25 = vec2( nodeVar27.x, 1.0 - nodeVar27.y );
		} else {
			nodeVar25 = nodeVar24;
		}
		nodeVar28 = textureLod( p_town, nodeVar25, 0.0 );
		nodeVar23 = ( ( nodeVar28.xyz * vec3( ( ( max( nodeVarying9.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeVar1.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
	} else {
		nodeVar29 = vec3( 0.0, 0.0, 0.0 );
		nodeVar30 = floor( ( ( nodeVar1.x / 34.0 ) - 0.5 ) );
		float nodeConst11 = ( nodeVar30 + -1.0 );
		nodeVar31 = ( vec3( ( ( nodeConst11 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst12 = fract( ( ( floor( ( nodeConst11 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst13 = ( ( nodeConst11 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar32 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar33 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar34 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar35 = n_tones[ 1 ].xyz;
					} else {
						nodeVar35 = n_tones[ 0 ].xyz;
					}
					nodeVar34 = nodeVar35;
				}
				nodeVar33 = nodeVar34;
			}
			nodeVar32 = nodeVar33;
		}
		float nodeConst14 = length( nodeVar31 );
		vec3 nodeConst15 = ( nodeVar31 / vec3( nodeConst14 ) );
		nodeVar29 = ( nodeVar29 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst12, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst12 ) ), nodeVar32, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst15 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst15.z ) * ( 1.75 - ( nodeConst15.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst14 * nodeConst14 ) ) ) ) );
		float nodeConst16 = ( nodeVar30 + 0.0 );
		nodeVar36 = ( vec3( ( ( nodeConst16 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst17 = fract( ( ( floor( ( nodeConst16 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst18 = ( ( nodeConst16 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar37 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar38 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar39 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar40 = n_tones[ 1 ].xyz;
					} else {
						nodeVar40 = n_tones[ 0 ].xyz;
					}
					nodeVar39 = nodeVar40;
				}
				nodeVar38 = nodeVar39;
			}
			nodeVar37 = nodeVar38;
		}
		float nodeConst19 = length( nodeVar36 );
		vec3 nodeConst20 = ( nodeVar36 / vec3( nodeConst19 ) );
		nodeVar29 = ( nodeVar29 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst17, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst17 ) ), nodeVar37, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst20 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst20.z ) * ( 1.75 - ( nodeConst20.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst19 * nodeConst19 ) ) ) ) );
		float nodeConst21 = ( nodeVar30 + 1.0 );
		nodeVar41 = ( vec3( ( ( nodeConst21 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst22 = fract( ( ( floor( ( nodeConst21 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst23 = ( ( nodeConst21 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar42 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar43 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar44 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar45 = n_tones[ 1 ].xyz;
					} else {
						nodeVar45 = n_tones[ 0 ].xyz;
					}
					nodeVar44 = nodeVar45;
				}
				nodeVar43 = nodeVar44;
			}
			nodeVar42 = nodeVar43;
		}
		float nodeConst24 = length( nodeVar41 );
		vec3 nodeConst25 = ( nodeVar41 / vec3( nodeConst24 ) );
		nodeVar29 = ( nodeVar29 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst22, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst22 ) ), nodeVar42, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst25 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst25.z ) * ( 1.75 - ( nodeConst25.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst24 * nodeConst24 ) ) ) ) );
		float nodeConst26 = ( nodeVar30 + 2.0 );
		nodeVar46 = ( vec3( ( ( nodeConst26 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst27 = fract( ( ( floor( ( nodeConst26 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst28 = ( ( nodeConst26 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar47 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar48 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar49 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar50 = n_tones[ 1 ].xyz;
					} else {
						nodeVar50 = n_tones[ 0 ].xyz;
					}
					nodeVar49 = nodeVar50;
				}
				nodeVar48 = nodeVar49;
			}
			nodeVar47 = nodeVar48;
		}
		float nodeConst29 = length( nodeVar46 );
		vec3 nodeConst30 = ( nodeVar46 / vec3( nodeConst29 ) );
		nodeVar29 = ( nodeVar29 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst27, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst27 ) ), nodeVar47, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst30 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst30.z ) * ( 1.75 - ( nodeConst30.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst29 * nodeConst29 ) ) ) ) );
		vec2 nodeConst31 = vec2( ( -5.65 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst32 = max( length( nodeConst31 ), 0.18 );
		vec2 nodeConst33 = vec2( ( 5.65 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst34 = max( length( nodeConst33 ), 0.18 );
		float nodeConst35 = ( ( nodeVar1.x / 83.0 ) + -1.0 );
		vec2 nodeConst36 = vec2( ( -10.5 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst37 = dot( nodeConst36, nodeConst36 );
		float nodeConst38 = ( ( nodeVar1.x / 61.0 ) + 1.0 );
		vec2 nodeConst39 = vec2( ( 10.5 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst40 = dot( nodeConst39, nodeConst39 );
		nodeVar23 = ( mix( ( ( nodeVar29 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst31 / vec2( nodeConst32 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst32 ) * ( ( ( ( cos( ( nodeVar1.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst32 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst33 / vec2( nodeConst34 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst34 ) * ( ( ( ( cos( ( nodeVar1.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst34 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeVar1.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar1.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst35, ( nodeConst35 + 2.1 ), ( nodeConst35 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst36 / vec2( max( sqrt( nodeConst37 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst37 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst38, ( nodeConst38 + 2.1 ), ( nodeConst38 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst39 / vec2( max( sqrt( nodeConst40 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst40 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeVar1.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar1.x ) ) ), step( nodeVar1.x, ( n_partStart - 1000.0 ) ) ) ) ) );
	}
	nodeVar51 = vec3( 0.0, 0.0, 0.0 );
	nodeVar52 = 1.0;
	for ( int i = 0; i < n_count; i ++ ) {
		nodeVar53 = n_cars[ ( i + 0 ) ];
		float nodeConst41 = ( nodeVar1.y - nodeVar53.y );
		float nodeConst42 = cos( nodeVar53.z );
		float nodeConst43 = ( nodeVar1.x - nodeVar53.x );
		float nodeConst44 = sin( nodeVar53.z );
		nodeVar54 = vec2( ( ( nodeConst41 * nodeConst42 ) - ( nodeConst43 * nodeConst44 ) ), ( ( nodeConst43 * nodeConst42 ) + ( nodeConst41 * nodeConst44 ) ) );
		if ( ( ( ( nodeVar54.y > -14.0 ) && ( nodeVar54.y < 75.0 ) ) && ( abs( nodeVar54.x ) < 24.0 ) ) ) {
			vec2 nodeConst45 = ( abs( nodeVar54 ) - ( n_sizes[ i ].yx - vec2( 0.1 ) ) );
			nodeVar52 = ( nodeVar52 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( nodeConst45, 0.0 ) ) + min( max( nodeConst45.x, nodeConst45.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, nodeVar1.z ) ) );
			nodeVar55 = ( nodeVar54.y - n_sizes[ i ].x );
			nodeVar51 = ( nodeVar51 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - xpow( ( nodeVar54.x / ( ( nodeVar55 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - xpow( ( ( nodeVar54.x - ( nodeVar55 * 0.05 ) ) / ( ( nodeVar55 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( nodeVar1.z - 0.62 ) + ( nodeVar55 * 0.011 ) ) ) ) * clamp( ( ( ( ( nodeVarying9.z * 0.62 ) / ( ( max( nodeVar55, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( nodeVarying9.x * cos( nodeVar53.z ) ) + ( nodeVarying9.y * sin( nodeVar53.z ) ) ) ), 0.0 ) ) + ( abs( ( ( nodeVarying9.y * cos( nodeVar53.z ) ) - ( nodeVarying9.x * sin( nodeVar53.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, nodeVar55 ) ) * ( 17.0 / xpow( ( ( max( nodeVar55, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * n_sizes[ i ].w ) * n_heads ) ) ) );
			float nodeConst46 = ( ( - nodeVar54.y ) - n_sizes[ i ].x );
			nodeVar51 = ( nodeVar51 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( xpow( max( nodeConst46, 0.0 ), 2.0 ) + ( xpow( nodeVar54.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, nodeConst46 ) ) * ( ( nodeVar53.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, nodeVar1.z ) ) ) );
		}
	}
	if ( ( ( n_beacon.x + n_beacon.y ) > 0.01 ) ) {
		float nodeConst47 = ( nodeVar1.y - n_cars[ 0 ].y );
		float nodeConst48 = cos( n_cars[ 0 ].z );
		float nodeConst49 = ( nodeVar1.x - n_cars[ 0 ].x );
		float nodeConst50 = sin( n_cars[ 0 ].z );
		nodeVar56 = vec2( ( ( nodeConst47 * nodeConst48 ) - ( nodeConst49 * nodeConst50 ) ), ( ( nodeConst49 * nodeConst48 ) + ( nodeConst47 * nodeConst50 ) ) );
		float nodeConst51 = length( nodeVar56 );
		vec2 nodeConst52 = ( nodeVar56 / vec2( max( nodeConst51, 0.01 ) ) );
		vec2 nodeConst53 = vec2( sin( n_beacon.z ), cos( n_beacon.z ) );
		float nodeConst54 = ( smoothstep( 1.2, 3.6, nodeConst51 ) / ( ( ( nodeConst51 * nodeConst51 ) * 0.016 ) + 1.0 ) );
		nodeVar51 = ( nodeVar51 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( n_beacon.x * ( ( xpow( max( dot( nodeConst52, nodeConst53 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * nodeConst54 ) ) ) );
		nodeVar51 = ( nodeVar51 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( n_beacon.y * ( ( xpow( max( ( - dot( nodeConst52, nodeConst53 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * nodeConst54 ) ) ) );
	}
	nodeVar57 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVar1.x < -3000.0 ) ) {
		vec2 nodeConst55 = ( ( ( ( ( ( nodeVar1.yx - vec2( 0.0, -6000.0 ) ) + ( nodeVarying9.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		nodeVar58 = nodeConst55;
		nodeVar60 = false;
		if ( nodeVar60 ) {
			nodeVar61 = nodeVar58;
			nodeVar59 = vec2( nodeVar61.x, 1.0 - nodeVar61.y );
		} else {
			nodeVar59 = nodeVar58;
		}
		nodeVar62 = textureLod( p_town, nodeVar59, 0.0 );
		nodeVar57 = ( ( nodeVar62.xyz * vec3( ( ( max( nodeVarying9.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeVar1.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
	} else {
		nodeVar63 = vec3( 0.0, 0.0, 0.0 );
		nodeVar64 = floor( ( ( nodeVar1.x / 34.0 ) - 0.5 ) );
		float nodeConst56 = ( nodeVar64 + -1.0 );
		nodeVar65 = ( vec3( ( ( nodeConst56 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst57 = fract( ( ( floor( ( nodeConst56 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst58 = ( ( nodeConst56 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst58 + ( step( nodeConst58, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar66 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst58 + ( step( nodeConst58, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar67 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst58 + ( step( nodeConst58, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar68 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst58 + ( step( nodeConst58, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar69 = n_tones[ 1 ].xyz;
					} else {
						nodeVar69 = n_tones[ 0 ].xyz;
					}
					nodeVar68 = nodeVar69;
				}
				nodeVar67 = nodeVar68;
			}
			nodeVar66 = nodeVar67;
		}
		float nodeConst59 = length( nodeVar65 );
		vec3 nodeConst60 = ( nodeVar65 / vec3( nodeConst59 ) );
		nodeVar63 = ( nodeVar63 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst57, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst57 ) ), nodeVar66, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst60 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst60.z ) * ( 1.75 - ( nodeConst60.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst59 * nodeConst59 ) ) ) ) );
		float nodeConst61 = ( nodeVar64 + 0.0 );
		nodeVar70 = ( vec3( ( ( nodeConst61 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst62 = fract( ( ( floor( ( nodeConst61 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst63 = ( ( nodeConst61 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst63 + ( step( nodeConst63, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar71 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst63 + ( step( nodeConst63, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar72 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst63 + ( step( nodeConst63, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar73 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst63 + ( step( nodeConst63, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar74 = n_tones[ 1 ].xyz;
					} else {
						nodeVar74 = n_tones[ 0 ].xyz;
					}
					nodeVar73 = nodeVar74;
				}
				nodeVar72 = nodeVar73;
			}
			nodeVar71 = nodeVar72;
		}
		float nodeConst64 = length( nodeVar70 );
		vec3 nodeConst65 = ( nodeVar70 / vec3( nodeConst64 ) );
		nodeVar63 = ( nodeVar63 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst62, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst62 ) ), nodeVar71, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst65 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst65.z ) * ( 1.75 - ( nodeConst65.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst64 * nodeConst64 ) ) ) ) );
		float nodeConst66 = ( nodeVar64 + 1.0 );
		nodeVar75 = ( vec3( ( ( nodeConst66 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst67 = fract( ( ( floor( ( nodeConst66 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst68 = ( ( nodeConst66 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst68 + ( step( nodeConst68, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar76 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst68 + ( step( nodeConst68, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar77 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst68 + ( step( nodeConst68, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar78 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst68 + ( step( nodeConst68, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar79 = n_tones[ 1 ].xyz;
					} else {
						nodeVar79 = n_tones[ 0 ].xyz;
					}
					nodeVar78 = nodeVar79;
				}
				nodeVar77 = nodeVar78;
			}
			nodeVar76 = nodeVar77;
		}
		float nodeConst69 = length( nodeVar75 );
		vec3 nodeConst70 = ( nodeVar75 / vec3( nodeConst69 ) );
		nodeVar63 = ( nodeVar63 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst67, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst67 ) ), nodeVar76, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst70 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst70.z ) * ( 1.75 - ( nodeConst70.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst69 * nodeConst69 ) ) ) ) );
		float nodeConst71 = ( nodeVar64 + 2.0 );
		nodeVar80 = ( vec3( ( ( nodeConst71 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar1 );
		float nodeConst72 = fract( ( ( floor( ( nodeConst71 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst73 = ( ( nodeConst71 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst73 + ( step( nodeConst73, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar81 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst73 + ( step( nodeConst73, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar82 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst73 + ( step( nodeConst73, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar83 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst73 + ( step( nodeConst73, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar84 = n_tones[ 1 ].xyz;
					} else {
						nodeVar84 = n_tones[ 0 ].xyz;
					}
					nodeVar83 = nodeVar84;
				}
				nodeVar82 = nodeVar83;
			}
			nodeVar81 = nodeVar82;
		}
		float nodeConst74 = length( nodeVar80 );
		vec3 nodeConst75 = ( nodeVar80 / vec3( nodeConst74 ) );
		nodeVar63 = ( nodeVar63 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst72, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst72 ) ), nodeVar81, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying9, nodeConst75 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst75.z ) * ( 1.75 - ( nodeConst75.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst74 * nodeConst74 ) ) ) ) );
		vec2 nodeConst76 = vec2( ( -5.65 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst77 = max( length( nodeConst76 ), 0.18 );
		vec2 nodeConst78 = vec2( ( 5.65 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst79 = max( length( nodeConst78 ), 0.18 );
		float nodeConst80 = ( ( nodeVar1.x / 83.0 ) + -1.0 );
		vec2 nodeConst81 = vec2( ( -10.5 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst82 = dot( nodeConst81, nodeConst81 );
		float nodeConst83 = ( ( nodeVar1.x / 61.0 ) + 1.0 );
		vec2 nodeConst84 = vec2( ( 10.5 - nodeVar1.y ), ( 5.0 - nodeVar1.z ) );
		float nodeConst85 = dot( nodeConst84, nodeConst84 );
		nodeVar57 = ( mix( ( ( nodeVar63 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst76 / vec2( nodeConst77 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst77 ) * ( ( ( ( cos( ( nodeVar1.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst77 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst78 / vec2( nodeConst79 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst79 ) * ( ( ( ( cos( ( nodeVar1.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst79 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeVar1.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar1.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst80, ( nodeConst80 + 2.1 ), ( nodeConst80 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst81 / vec2( max( sqrt( nodeConst82 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst82 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst83, ( nodeConst83 + 2.1 ), ( nodeConst83 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying9.yz, ( nodeConst84 / vec2( max( sqrt( nodeConst85 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst85 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeVar1.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar1.x ) ) ), step( nodeVar1.x, ( n_partStart - 1000.0 ) ) ) ) ) );
	}
	nodeVar85 = vec3( 0.0, 0.0, 0.0 );
	nodeVar86 = 1.0;
	for ( int i = 0; i < n_count; i ++ ) {
		nodeVar87 = n_cars[ ( i + 0 ) ];
		float nodeConst86 = ( nodeVar1.y - nodeVar87.y );
		float nodeConst87 = cos( nodeVar87.z );
		float nodeConst88 = ( nodeVar1.x - nodeVar87.x );
		float nodeConst89 = sin( nodeVar87.z );
		nodeVar88 = vec2( ( ( nodeConst86 * nodeConst87 ) - ( nodeConst88 * nodeConst89 ) ), ( ( nodeConst88 * nodeConst87 ) + ( nodeConst86 * nodeConst89 ) ) );
		if ( ( ( ( nodeVar88.y > -14.0 ) && ( nodeVar88.y < 75.0 ) ) && ( abs( nodeVar88.x ) < 24.0 ) ) ) {
			vec2 nodeConst90 = ( abs( nodeVar88 ) - ( n_sizes[ i ].yx - vec2( 0.1 ) ) );
			nodeVar86 = ( nodeVar86 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( nodeConst90, 0.0 ) ) + min( max( nodeConst90.x, nodeConst90.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, nodeVar1.z ) ) );
			nodeVar89 = ( nodeVar88.y - n_sizes[ i ].x );
			nodeVar85 = ( nodeVar85 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - xpow( ( nodeVar88.x / ( ( nodeVar89 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - xpow( ( ( nodeVar88.x - ( nodeVar89 * 0.05 ) ) / ( ( nodeVar89 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( nodeVar1.z - 0.62 ) + ( nodeVar89 * 0.011 ) ) ) ) * clamp( ( ( ( ( nodeVarying9.z * 0.62 ) / ( ( max( nodeVar89, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( nodeVarying9.x * cos( nodeVar87.z ) ) + ( nodeVarying9.y * sin( nodeVar87.z ) ) ) ), 0.0 ) ) + ( abs( ( ( nodeVarying9.y * cos( nodeVar87.z ) ) - ( nodeVarying9.x * sin( nodeVar87.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, nodeVar89 ) ) * ( 17.0 / xpow( ( ( max( nodeVar89, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * n_sizes[ i ].w ) * n_heads ) ) ) );
			float nodeConst91 = ( ( - nodeVar88.y ) - n_sizes[ i ].x );
			nodeVar85 = ( nodeVar85 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( xpow( max( nodeConst91, 0.0 ), 2.0 ) + ( xpow( nodeVar88.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, nodeConst91 ) ) * ( ( nodeVar87.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, nodeVar1.z ) ) ) );
		}
	}
	if ( ( ( n_beacon.x + n_beacon.y ) > 0.01 ) ) {
		float nodeConst92 = ( nodeVar1.y - n_cars[ 0 ].y );
		float nodeConst93 = cos( n_cars[ 0 ].z );
		float nodeConst94 = ( nodeVar1.x - n_cars[ 0 ].x );
		float nodeConst95 = sin( n_cars[ 0 ].z );
		nodeVar90 = vec2( ( ( nodeConst92 * nodeConst93 ) - ( nodeConst94 * nodeConst95 ) ), ( ( nodeConst94 * nodeConst93 ) + ( nodeConst92 * nodeConst95 ) ) );
		float nodeConst96 = length( nodeVar90 );
		vec2 nodeConst97 = ( nodeVar90 / vec2( max( nodeConst96, 0.01 ) ) );
		vec2 nodeConst98 = vec2( sin( n_beacon.z ), cos( n_beacon.z ) );
		float nodeConst99 = ( smoothstep( 1.2, 3.6, nodeConst96 ) / ( ( ( nodeConst96 * nodeConst96 ) * 0.016 ) + 1.0 ) );
		nodeVar85 = ( nodeVar85 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( n_beacon.x * ( ( xpow( max( dot( nodeConst97, nodeConst98 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * nodeConst99 ) ) ) );
		nodeVar85 = ( nodeVar85 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( n_beacon.y * ( ( xpow( max( ( - dot( nodeConst97, nodeConst98 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * nodeConst99 ) ) ) );
	}
	vec3 nodeConst100 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	vec3 nodeConst101 = mix( vec3( 0.05, 0.042, 0.042 ), vec3( 0.014, 0.017, 0.026 ), smoothstep( -0.25, 0.35, nodeConst100.y ) );
	normalWorldGeometry = normalize( v_normalWorldGeometry );
	float nodeConst102 = max( ( - dot( nodeConst100, normalWorldGeometry ) ), 0.03 );
	float nodeConst103 = ( ( xpow( ( 1.0 - nodeConst102 ), 4.0 ) * 0.85 ) + 0.07 );
	float nodeConst104 = fract( ( nodeVar8 * 57.31 ) );
	float nodeConst105 = clamp( ( step( nodeVarying8.y, 1.5 ) + ( step( 2.5, nodeVarying8.y ) * step( nodeVarying8.y, 5.5 ) ) ), 0.0, 1.0 );
	float nodeConst106 = mix( ( step( 0.55, nodeConst104 ) + 2.0 ), step( 0.7, nodeConst104 ), nodeConst105 );
	vec2 nodeConst107 = fract( nodeVar0 );
	float nodeConst108 = fract( ( nodeVar8 * 913.7 ) );
	vec2 nodeConst109 = vec2( ( ( nodeConst107.x * 1.9 ) + ( nodeConst108 * 4.1 ) ), ( nodeConst107.y * 3.0 ) );
	vec2 nodeConst110 = ( vec2( dot( nodeConst100, normalize( cross( vec3( 0.0, 1.0, 0.0 ), normalWorldGeometry ) ) ), nodeConst100.y ) / vec2( max( nodeConst102, 0.06 ) ) );
	if ( ( nodeConst110.x > 0.0 ) ) {
		nodeVar91 = ( 6.0 - nodeConst109.x );
	} else {
		nodeVar91 = nodeConst109.x;
	}
	float nodeConst111 = ( nodeVar91 / max( abs( nodeConst110.x ), 0.001 ) );
	if ( ( nodeConst110.y > 0.0 ) ) {
		nodeVar92 = ( 3.0 - nodeConst109.y );
	} else {
		nodeVar92 = nodeConst109.y;
	}
	float nodeConst112 = ( nodeVar92 / max( abs( nodeConst110.y ), 0.001 ) );
	float nodeConst113 = min( min( nodeConst111, nodeConst112 ), 5.0 );
	vec2 nodeConst114 = ( nodeConst109 + ( nodeConst110 * vec2( nodeConst113 ) ) );
	float nodeConst115 = ( 6.0 / ( nodeConst113 + 6.0 ) );
	vec2 nodeConst116 = ( ( vec2( mod( nodeConst106, 2.0 ), floor( ( nodeConst106 / 2.0 ) ) ) + clamp( vec2( ( ( ( ( nodeConst114.x / 6.0 ) - 0.5 ) * nodeConst115 ) + 0.5 ), ( ( - ( ( ( nodeConst114.y / 3.0 ) - 0.5 ) * nodeConst115 ) ) + 0.5 ) ), vec2( 0.005 ), vec2( 0.995 ) ) ) / vec2( 2.0 ) );
	nodeVar93 = nodeConst116;
	nodeVar95 = false;
	if ( nodeVar95 ) {
		nodeVar96 = nodeVar93;
		nodeVar94 = vec2( nodeVar96.x, 1.0 - nodeVar96.y );
	} else {
		nodeVar94 = nodeVar93;
	}
	vec2 nodeConst117 = ( ( nodeVar0 * vec2( 1.9, 3.0 ) ) / vec2( 6.0, 3.0 ) );
	float nodeConst118 = ( ( nodeConst115 * ( ( ( step( nodeConst112, min( nodeConst111, 5.0 ) ) * step( nodeConst110.y, 0.0 ) ) * 11.0 ) + 1.0 ) ) / 2.0 );
	nodeVar97 = textureGrad( p_inside, nodeVar94, ( dFdx( nodeConst117 ) * vec2( nodeConst118 ) ), ( dFdy( nodeConst117 ) * vec2( nodeConst118 ) ) );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), mix( ( ( ( ( nodeVar7.xyz * ( mix( vec3( 1.05, 0.98, 0.88 ), vec3( 0.88, 0.95, 1.04 ), fract( ( nodeVarying8.x * 29.0 ) ) ) * vec3( ( ( fract( ( nodeVarying8.x * 83.0 ) ) * 0.45 ) + 0.62 ) ) ) ) * vec3( mix( ( ( nodeVar15.x * 0.4 ) + 0.75 ), ( ( nodeVar15.x * 0.2 ) + 0.92 ), nodeConst9 ) ) ) * vec3( ( ( smoothstep( 0.4, 0.95, ( ( nodeVar15.y * 0.6 ) + ( nodeVar22.z * 0.5 ) ) ) * mix( -0.42, ( xpow( fract( ( nodeVarying8.x * 71.0 ) ), 3.0 ) * -0.4 ), nodeConst9 ) ) + 1.0 ) ) ) * ( ( ( nodeVar23 + vec4( nodeVar51, nodeVar52 ).xyz ) + ( vec3( 1.0, 0.76, 0.54 ) * vec3( ( exp( ( max( nodeVar1.z, 0.0 ) * -0.07 ) ) * 0.1 ) ) ) ) + ( vec3( 0.02, 0.023, 0.034 ) * vec3( ( ( max( nodeVarying9.z, 0.0 ) * 0.8 ) + 0.55 ) ) ) ) ), mix( ( ( ( nodeVar7.xyz * vec3( mix( 0.07, 0.36, nodeConst9 ) ) ) * ( ( ( ( nodeVar57 + vec4( nodeVar85, nodeVar86 ).xyz ) + ( vec3( 1.0, 0.76, 0.54 ) * vec3( ( exp( ( max( nodeVar1.z, 0.0 ) * -0.07 ) ) * 0.1 ) ) ) ) + ( vec3( 0.02, 0.023, 0.034 ) * vec3( ( ( max( nodeVarying9.z, 0.0 ) * 0.8 ) + 0.55 ) ) ) ) + vec3( 0.1 ) ) ) + ( ( ( nodeConst101 * vec3( nodeConst103 ) ) * vec3( ( ( nodeConst104 * 0.5 ) + 0.75 ) ) ) * vec3( 1.5 ) ) ), ( ( ( ( mix( mix( nodeVar97.xyz, ( vec3( 0.44, 0.41, 0.36 ) + vec3( ( ( smoothstep( 0.035, 0.015, abs( ( ( nodeConst107.y - 0.8 ) - ( ( - nodeConst100.y ) * 0.12 ) ) ) ) * nodeConst105 ) * 0.6 ) ) ), smoothstep( 0.25, 0.8, max( fwidth( nodeVar0.x ), fwidth( nodeVar0.y ) ) ) ), ( ( nodeVar7.xyz * vec3( 1.5 ) ) + vec3( 0.06 ) ), smoothstep( 0.16, 0.42, dot( nodeVar7.xyz, vec3( 0.3, 0.6, 0.1 ) ) ) ) * mix( mix( vec3( 1.0, 0.74, 0.46 ), vec3( 1.0, 0.86, 0.68 ), nodeConst104 ), mix( vec3( 0.86, 0.95, 1.0 ), vec3( 1.0, 0.92, 0.78 ), step( 0.6, nodeConst104 ) ), nodeConst105 ) ) * vec3( ( ( nodeConst108 * 0.9 ) + 0.35 ) ) ) * vec3( mix( 1.0, ( ( exp( ( xpow( length( vec2( ( nodeConst107.x - ( ( nodeConst104 * 0.5 ) + 0.25 ) ), ( ( nodeConst107.y - 0.72 ) * 1.3 ) ) ), 2.0 ) * -4.5 ) ) * 1.05 ) + 0.16 ), nodeConst9 ) ) ) + ( nodeConst101 * vec3( nodeConst103 ) ) ), step( nodeVar8, mix( 0.34, mix( 0.12, 0.85, step( 0.68, fract( ( sin( ( ( nodeConst2.y + ( nodeVarying8.x * 97.0 ) ) * 91.17 ) ) * 43758.5453 ) ) ) ), nodeConst105 ) ) ), nodeVar7.w ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

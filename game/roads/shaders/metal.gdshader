// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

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
global uniform float n_snow;
global uniform float n_byPart;
global uniform vec3 n_tube;
instance uniform float n_partStart = 0.0;
uniform vec4 n_tones[5];
uniform vec4 n_cars[14];
uniform vec4 n_sizes[14];
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_town : filter_linear, repeat_disable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec3 v_normalWorldGeometry;
varying vec3 nodeVarying6;
varying vec3 nodeVarying7;
varying vec4 nodeVarying8;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;
	vec3 normalViewGeometry;
	nodeVarying6 = CUSTOM0.xyz;
	nodeVarying7 = CUSTOM1.xyz;
	nodeVarying8 = CUSTOM2;
	normalLocal = NORMAL;
	v_normalWorldGeometry = normalize( MODEL_NORMAL_MATRIX * normalLocal );
	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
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
	vec3 nodeVar14;
	vec2 nodeVar15;
	vec2 nodeVar16;
	bool nodeVar17;
	vec2 nodeVar18;
	vec4 nodeVar19;
	vec3 nodeVar20;
	float nodeVar21;
	vec3 nodeVar22;
	vec3 nodeVar23;
	vec3 nodeVar24;
	vec3 nodeVar25;
	vec3 nodeVar26;
	vec3 nodeVar27;
	vec3 nodeVar28;
	vec3 nodeVar29;
	vec3 nodeVar30;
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
	float nodeVar43;
	vec4 nodeVar44;
	vec2 nodeVar45;
	float nodeVar46;
	vec2 nodeVar47;
	vec3 nodeVar48;
	vec3 normalWorldGeometry;
	float nodeVar49;
	float nodeVar50;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( nodeVarying6 + vec3( n_partStart, 0.0, 0.0 ) );
	nodeVar1 = ( vec2( ( nodeVar0.x + nodeVar0.y ), nodeVar0.z ) / vec2( 3.0 ) );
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
	nodeVar8 = ( nodeVar0.xy / vec2( 1.7 ) );
	nodeVar10 = false;
	if ( nodeVar10 ) {
		nodeVar11 = nodeVar8;
		nodeVar9 = vec2( nodeVar11.x, 1.0 - nodeVar11.y );
	} else {
		nodeVar9 = nodeVar8;
	}
	nodeVar12 = texture( p_wear, nodeVar9 );
	nodeVar13 = nodeVar12;
	nodeVar14 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVar0.x < -3000.0 ) ) {
		vec2 nodeConst0 = ( ( ( ( ( ( nodeVar0.yx - vec2( 0.0, -6000.0 ) ) + ( nodeVarying7.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		nodeVar15 = nodeConst0;
		nodeVar17 = false;
		if ( nodeVar17 ) {
			nodeVar18 = nodeVar15;
			nodeVar16 = vec2( nodeVar18.x, 1.0 - nodeVar18.y );
		} else {
			nodeVar16 = nodeVar15;
		}
		nodeVar19 = textureLod( p_town, nodeVar16, 0.0 );
		nodeVar14 = ( ( nodeVar19.xyz * vec3( ( ( max( nodeVarying7.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeVar0.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
	} else {
		nodeVar20 = vec3( 0.0, 0.0, 0.0 );
		nodeVar21 = floor( ( ( nodeVar0.x / 34.0 ) - 0.5 ) );
		float nodeConst1 = ( nodeVar21 + -1.0 );
		nodeVar22 = ( vec3( ( ( nodeConst1 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst2 = fract( ( ( floor( ( nodeConst1 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst3 = ( ( nodeConst1 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst3 + ( step( nodeConst3, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar23 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst3 + ( step( nodeConst3, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar24 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst3 + ( step( nodeConst3, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar25 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst3 + ( step( nodeConst3, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar26 = n_tones[ 1 ].xyz;
					} else {
						nodeVar26 = n_tones[ 0 ].xyz;
					}
					nodeVar25 = nodeVar26;
				}
				nodeVar24 = nodeVar25;
			}
			nodeVar23 = nodeVar24;
		}
		float nodeConst4 = length( nodeVar22 );
		vec3 nodeConst5 = ( nodeVar22 / vec3( nodeConst4 ) );
		nodeVar20 = ( nodeVar20 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst2, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst2 ) ), nodeVar23, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst5 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst5.z ) * ( 1.75 - ( nodeConst5.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst4 * nodeConst4 ) ) ) ) );
		float nodeConst6 = ( nodeVar21 + 0.0 );
		nodeVar27 = ( vec3( ( ( nodeConst6 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst7 = fract( ( ( floor( ( nodeConst6 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst8 = ( ( nodeConst6 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar28 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar29 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar30 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar31 = n_tones[ 1 ].xyz;
					} else {
						nodeVar31 = n_tones[ 0 ].xyz;
					}
					nodeVar30 = nodeVar31;
				}
				nodeVar29 = nodeVar30;
			}
			nodeVar28 = nodeVar29;
		}
		float nodeConst9 = length( nodeVar27 );
		vec3 nodeConst10 = ( nodeVar27 / vec3( nodeConst9 ) );
		nodeVar20 = ( nodeVar20 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst7, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst7 ) ), nodeVar28, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst10 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst10.z ) * ( 1.75 - ( nodeConst10.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst9 * nodeConst9 ) ) ) ) );
		float nodeConst11 = ( nodeVar21 + 1.0 );
		nodeVar32 = ( vec3( ( ( nodeConst11 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst12 = fract( ( ( floor( ( nodeConst11 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst13 = ( ( nodeConst11 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar33 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar34 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar35 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar36 = n_tones[ 1 ].xyz;
					} else {
						nodeVar36 = n_tones[ 0 ].xyz;
					}
					nodeVar35 = nodeVar36;
				}
				nodeVar34 = nodeVar35;
			}
			nodeVar33 = nodeVar34;
		}
		float nodeConst14 = length( nodeVar32 );
		vec3 nodeConst15 = ( nodeVar32 / vec3( nodeConst14 ) );
		nodeVar20 = ( nodeVar20 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst12, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst12 ) ), nodeVar33, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst15 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst15.z ) * ( 1.75 - ( nodeConst15.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst14 * nodeConst14 ) ) ) ) );
		float nodeConst16 = ( nodeVar21 + 2.0 );
		nodeVar37 = ( vec3( ( ( nodeConst16 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst17 = fract( ( ( floor( ( nodeConst16 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst18 = ( ( nodeConst16 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar38 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar39 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar40 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar41 = n_tones[ 1 ].xyz;
					} else {
						nodeVar41 = n_tones[ 0 ].xyz;
					}
					nodeVar40 = nodeVar41;
				}
				nodeVar39 = nodeVar40;
			}
			nodeVar38 = nodeVar39;
		}
		float nodeConst19 = length( nodeVar37 );
		vec3 nodeConst20 = ( nodeVar37 / vec3( nodeConst19 ) );
		nodeVar20 = ( nodeVar20 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst17, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst17 ) ), nodeVar38, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst20 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst20.z ) * ( 1.75 - ( nodeConst20.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst19 * nodeConst19 ) ) ) ) );
		vec2 nodeConst21 = vec2( ( -5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst22 = max( length( nodeConst21 ), 0.18 );
		vec2 nodeConst23 = vec2( ( 5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst24 = max( length( nodeConst23 ), 0.18 );
		float nodeConst25 = ( ( nodeVar0.x / 83.0 ) + -1.0 );
		vec2 nodeConst26 = vec2( ( -10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst27 = dot( nodeConst26, nodeConst26 );
		float nodeConst28 = ( ( nodeVar0.x / 61.0 ) + 1.0 );
		vec2 nodeConst29 = vec2( ( 10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst30 = dot( nodeConst29, nodeConst29 );
		nodeVar14 = ( mix( ( ( nodeVar20 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst21 / vec2( nodeConst22 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst22 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst22 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst23 / vec2( nodeConst24 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst24 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst24 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst25, ( nodeConst25 + 2.1 ), ( nodeConst25 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst26 / vec2( max( sqrt( nodeConst27 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst27 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst28, ( nodeConst28 + 2.1 ), ( nodeConst28 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst29 / vec2( max( sqrt( nodeConst30 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst30 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeVar0.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar0.x ) ) ), step( nodeVar0.x, ( n_partStart - 1000.0 ) ) ) ) ) );
	}
	nodeVar42 = vec3( 0.0, 0.0, 0.0 );
	nodeVar43 = 1.0;
	for ( int i = 0; i < n_count; i ++ ) {
		nodeVar44 = n_cars[ ( i + 0 ) ];
		float nodeConst31 = ( nodeVar0.y - nodeVar44.y );
		float nodeConst32 = cos( nodeVar44.z );
		float nodeConst33 = ( nodeVar0.x - nodeVar44.x );
		float nodeConst34 = sin( nodeVar44.z );
		nodeVar45 = vec2( ( ( nodeConst31 * nodeConst32 ) - ( nodeConst33 * nodeConst34 ) ), ( ( nodeConst33 * nodeConst32 ) + ( nodeConst31 * nodeConst34 ) ) );
		if ( ( ( ( nodeVar45.y > -14.0 ) && ( nodeVar45.y < 75.0 ) ) && ( abs( nodeVar45.x ) < 24.0 ) ) ) {
			vec2 nodeConst35 = ( abs( nodeVar45 ) - ( n_sizes[ i ].yx - vec2( 0.1 ) ) );
			nodeVar43 = ( nodeVar43 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( nodeConst35, 0.0 ) ) + min( max( nodeConst35.x, nodeConst35.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, nodeVar0.z ) ) );
			nodeVar46 = ( nodeVar45.y - n_sizes[ i ].x );
			nodeVar42 = ( nodeVar42 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - xpow( ( nodeVar45.x / ( ( nodeVar46 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - xpow( ( ( nodeVar45.x - ( nodeVar46 * 0.05 ) ) / ( ( nodeVar46 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( nodeVar0.z - 0.62 ) + ( nodeVar46 * 0.011 ) ) ) ) * clamp( ( ( ( ( nodeVarying7.z * 0.62 ) / ( ( max( nodeVar46, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( nodeVarying7.x * cos( nodeVar44.z ) ) + ( nodeVarying7.y * sin( nodeVar44.z ) ) ) ), 0.0 ) ) + ( abs( ( ( nodeVarying7.y * cos( nodeVar44.z ) ) - ( nodeVarying7.x * sin( nodeVar44.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, nodeVar46 ) ) * ( 17.0 / xpow( ( ( max( nodeVar46, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * n_sizes[ i ].w ) * n_heads ) ) ) );
			float nodeConst36 = ( ( - nodeVar45.y ) - n_sizes[ i ].x );
			nodeVar42 = ( nodeVar42 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( xpow( max( nodeConst36, 0.0 ), 2.0 ) + ( xpow( nodeVar45.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, nodeConst36 ) ) * ( ( nodeVar44.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, nodeVar0.z ) ) ) );
		}
	}
	if ( ( ( n_beacon.x + n_beacon.y ) > 0.01 ) ) {
		float nodeConst37 = ( nodeVar0.y - n_cars[ 0 ].y );
		float nodeConst38 = cos( n_cars[ 0 ].z );
		float nodeConst39 = ( nodeVar0.x - n_cars[ 0 ].x );
		float nodeConst40 = sin( n_cars[ 0 ].z );
		nodeVar47 = vec2( ( ( nodeConst37 * nodeConst38 ) - ( nodeConst39 * nodeConst40 ) ), ( ( nodeConst39 * nodeConst38 ) + ( nodeConst37 * nodeConst40 ) ) );
		float nodeConst41 = length( nodeVar47 );
		vec2 nodeConst42 = ( nodeVar47 / vec2( max( nodeConst41, 0.01 ) ) );
		vec2 nodeConst43 = vec2( sin( n_beacon.z ), cos( n_beacon.z ) );
		float nodeConst44 = ( smoothstep( 1.2, 3.6, nodeConst41 ) / ( ( ( nodeConst41 * nodeConst41 ) * 0.016 ) + 1.0 ) );
		nodeVar42 = ( nodeVar42 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( n_beacon.x * ( ( xpow( max( dot( nodeConst42, nodeConst43 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * nodeConst44 ) ) ) );
		nodeVar42 = ( nodeVar42 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( n_beacon.y * ( ( xpow( max( ( - dot( nodeConst42, nodeConst43 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * nodeConst44 ) ) ) );
	}
	nodeVar48 = ( ( nodeVar14 + vec4( nodeVar42, nodeVar43 ).xyz ) + vec3( 0.03, 0.028, 0.03 ) );
	normalWorldGeometry = normalize( v_normalWorldGeometry );
	nodeVar48 = ( nodeVar48 + ( vec3( 1.0, 0.93, 0.8 ) * vec3( ( ( ( max( ( - nodeVarying8.w ), 0.0 ) * ( ( ( ( normalWorldGeometry.y * 0.35 ) + ( normalWorldGeometry.x * 0.3 ) ) + ( normalWorldGeometry.z * 0.18 ) ) + 0.55 ) ) * exp( ( max( nodeVar0.z, 0.0 ) * -0.016 ) ) ) * 0.5 ) ) ) );
	if ( ( nodeVarying8.w < 0.0 ) ) {
		nodeVar49 = 0.2;
	} else {
		nodeVar49 = 0.5;
	}
	if ( ( nodeVarying8.w < 0.0 ) ) {
		nodeVar50 = 0.18;
	} else {
		nodeVar50 = 0.7;
	}
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( mix( mix( ( nodeVarying8.xyz * vec3( ( ( nodeVar7.z * nodeVar49 ) + 0.65 ) ) ), vec3( 0.09, 0.045, 0.022 ), ( smoothstep( 0.72, 0.9, ( ( nodeVar7.w * 0.5 ) + ( nodeVar7.y * 0.55 ) ) ) * nodeVar50 ) ), vec3( 0.62, 0.65, 0.7 ), ( smoothstep( 0.45, 0.8, ( nodeVarying7.z + ( ( vec4( nodeVar13.xyz, max( ( ( nodeVar13.w - 0.25 ) / 0.75 ), 0.0 ) ).y - 0.5 ) * 0.3 ) ) ) * n_snow ) ) * nodeVar48 ) + ( ( ( nodeVar48 * vec3( xpow( ( 1.0 - abs( dot( normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) ), normalWorldGeometry ) ) ), 4.0 ) ) ) * vec3( max( nodeVarying8.w, 0.0 ) ) ) * vec3( 0.25 ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

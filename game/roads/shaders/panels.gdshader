// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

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
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_concrete : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_town : filter_linear, repeat_disable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec3 v_normalWorldGeometry;
varying vec3 nodeVarying6;
varying vec3 nodeVarying7;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;
	vec3 normalViewGeometry;
	nodeVarying6 = CUSTOM0.xyz;
	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	nodeVarying7 = CUSTOM1.xyz;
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
	float nodeVar1;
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
	vec3 nodeVar16;
	vec2 nodeVar17;
	vec2 nodeVar18;
	bool nodeVar19;
	vec2 nodeVar20;
	vec4 nodeVar21;
	vec3 nodeVar22;
	float nodeVar23;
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
	vec3 nodeVar43;
	vec3 nodeVar44;
	float nodeVar45;
	vec4 nodeVar46;
	vec2 nodeVar47;
	float nodeVar48;
	vec2 nodeVar49;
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
	nodeVar1 = smoothstep( 0.75, 0.2, ( n_travel * 0.8823529411764706 ) );
	nodeVar2 = vec2( ( nodeVar0.x / 7.0 ), ( nodeVar0.z / 4.0 ) );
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
	nodeVar9 = vec2( ( nodeVar0.x / 4.0 ), ( ( - nodeVar0.z ) / 5.0 ) );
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
	vec2 nodeConst0 = vec2( floor( ( nodeVar0.x / 1.7 ) ), floor( ( nodeVar0.z / 0.92 ) ) );
	float nodeConst1 = fract( ( sin( ( ( ( ( nodeConst0.x * 3.7 ) + ( nodeConst0.y * 17.3 ) ) + ( sign( nodeVar0.y ) * 5.0 ) ) * 91.17 ) ) * 43758.5453 ) );
	float nodeConst2 = clamp( ( ( smoothstep( 2.6, 0.5, ( nodeVar0.z + ( ( ( nodeVar8.y - 0.5 ) * ( ( smoothstep( 0.75, 0.2, ( n_travel * 0.21428571428571427 ) ) * 0.7 ) + 0.3 ) ) * 1.2 ) ) ) * 0.62 ) + ( smoothstep( 0.35, 0.9, mix( 0.5, nodeVar15.y, ( ( smoothstep( 0.75, 0.2, ( n_travel * 0.375 ) ) * 0.8 ) + 0.2 ) ) ) * 0.4 ) ), 0.0, 0.86 );
	float nodeConst3 = max( fwidth( nodeVar0.x ), 0.001 );
	float nodeConst4 = max( fwidth( nodeVar0.z ), 0.001 );
	nodeVar16 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVar0.x < -3000.0 ) ) {
		vec2 nodeConst5 = ( ( ( ( ( ( nodeVar0.yx - vec2( 0.0, -6000.0 ) ) + ( nodeVarying7.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		nodeVar17 = nodeConst5;
		nodeVar19 = false;
		if ( nodeVar19 ) {
			nodeVar20 = nodeVar17;
			nodeVar18 = vec2( nodeVar20.x, 1.0 - nodeVar20.y );
		} else {
			nodeVar18 = nodeVar17;
		}
		nodeVar21 = textureLod( p_town, nodeVar18, 0.0 );
		nodeVar16 = ( ( nodeVar21.xyz * vec3( ( ( max( nodeVarying7.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeVar0.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
	} else {
		nodeVar22 = vec3( 0.0, 0.0, 0.0 );
		nodeVar23 = floor( ( ( nodeVar0.x / 34.0 ) - 0.5 ) );
		float nodeConst6 = ( nodeVar23 + -1.0 );
		nodeVar24 = ( vec3( ( ( nodeConst6 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst7 = fract( ( ( floor( ( nodeConst6 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst8 = ( ( nodeConst6 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar25 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar26 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar27 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst8 + ( step( nodeConst8, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar28 = n_tones[ 1 ].xyz;
					} else {
						nodeVar28 = n_tones[ 0 ].xyz;
					}
					nodeVar27 = nodeVar28;
				}
				nodeVar26 = nodeVar27;
			}
			nodeVar25 = nodeVar26;
		}
		float nodeConst9 = length( nodeVar24 );
		vec3 nodeConst10 = ( nodeVar24 / vec3( nodeConst9 ) );
		nodeVar22 = ( nodeVar22 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst7, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst7 ) ), nodeVar25, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst10 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst10.z ) * ( 1.75 - ( nodeConst10.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst9 * nodeConst9 ) ) ) ) );
		float nodeConst11 = ( nodeVar23 + 0.0 );
		nodeVar29 = ( vec3( ( ( nodeConst11 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst12 = fract( ( ( floor( ( nodeConst11 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst13 = ( ( nodeConst11 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar30 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar31 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar32 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst13 + ( step( nodeConst13, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar33 = n_tones[ 1 ].xyz;
					} else {
						nodeVar33 = n_tones[ 0 ].xyz;
					}
					nodeVar32 = nodeVar33;
				}
				nodeVar31 = nodeVar32;
			}
			nodeVar30 = nodeVar31;
		}
		float nodeConst14 = length( nodeVar29 );
		vec3 nodeConst15 = ( nodeVar29 / vec3( nodeConst14 ) );
		nodeVar22 = ( nodeVar22 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst12, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst12 ) ), nodeVar30, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst15 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst15.z ) * ( 1.75 - ( nodeConst15.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst14 * nodeConst14 ) ) ) ) );
		float nodeConst16 = ( nodeVar23 + 1.0 );
		nodeVar34 = ( vec3( ( ( nodeConst16 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst17 = fract( ( ( floor( ( nodeConst16 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst18 = ( ( nodeConst16 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar35 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar36 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar37 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst18 + ( step( nodeConst18, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar38 = n_tones[ 1 ].xyz;
					} else {
						nodeVar38 = n_tones[ 0 ].xyz;
					}
					nodeVar37 = nodeVar38;
				}
				nodeVar36 = nodeVar37;
			}
			nodeVar35 = nodeVar36;
		}
		float nodeConst19 = length( nodeVar34 );
		vec3 nodeConst20 = ( nodeVar34 / vec3( nodeConst19 ) );
		nodeVar22 = ( nodeVar22 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst17, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst17 ) ), nodeVar35, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst20 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst20.z ) * ( 1.75 - ( nodeConst20.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst19 * nodeConst19 ) ) ) ) );
		float nodeConst21 = ( nodeVar23 + 2.0 );
		nodeVar39 = ( vec3( ( ( nodeConst21 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst22 = fract( ( ( floor( ( nodeConst21 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst23 = ( ( nodeConst21 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar40 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar41 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar42 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar43 = n_tones[ 1 ].xyz;
					} else {
						nodeVar43 = n_tones[ 0 ].xyz;
					}
					nodeVar42 = nodeVar43;
				}
				nodeVar41 = nodeVar42;
			}
			nodeVar40 = nodeVar41;
		}
		float nodeConst24 = length( nodeVar39 );
		vec3 nodeConst25 = ( nodeVar39 / vec3( nodeConst24 ) );
		nodeVar22 = ( nodeVar22 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst22, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst22 ) ), nodeVar40, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying7, nodeConst25 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst25.z ) * ( 1.75 - ( nodeConst25.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst24 * nodeConst24 ) ) ) ) );
		vec2 nodeConst26 = vec2( ( -5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst27 = max( length( nodeConst26 ), 0.18 );
		vec2 nodeConst28 = vec2( ( 5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst29 = max( length( nodeConst28 ), 0.18 );
		float nodeConst30 = ( ( nodeVar0.x / 83.0 ) + -1.0 );
		vec2 nodeConst31 = vec2( ( -10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst32 = dot( nodeConst31, nodeConst31 );
		float nodeConst33 = ( ( nodeVar0.x / 61.0 ) + 1.0 );
		vec2 nodeConst34 = vec2( ( 10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst35 = dot( nodeConst34, nodeConst34 );
		nodeVar16 = ( mix( ( ( nodeVar22 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst26 / vec2( nodeConst27 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst27 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst27 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst28 / vec2( nodeConst29 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst29 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst29 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst30, ( nodeConst30 + 2.1 ), ( nodeConst30 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst31 / vec2( max( sqrt( nodeConst32 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst32 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst33, ( nodeConst33 + 2.1 ), ( nodeConst33 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying7.yz, ( nodeConst34 / vec2( max( sqrt( nodeConst35 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst35 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeVar0.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar0.x ) ) ), step( nodeVar0.x, ( n_partStart - 1000.0 ) ) ) ) ) );
	}
	nodeVar44 = vec3( 0.0, 0.0, 0.0 );
	nodeVar45 = 1.0;
	for ( int i = 0; i < n_count; i ++ ) {
		nodeVar46 = n_cars[ ( i + 0 ) ];
		float nodeConst36 = ( nodeVar0.y - nodeVar46.y );
		float nodeConst37 = cos( nodeVar46.z );
		float nodeConst38 = ( nodeVar0.x - nodeVar46.x );
		float nodeConst39 = sin( nodeVar46.z );
		nodeVar47 = vec2( ( ( nodeConst36 * nodeConst37 ) - ( nodeConst38 * nodeConst39 ) ), ( ( nodeConst38 * nodeConst37 ) + ( nodeConst36 * nodeConst39 ) ) );
		if ( ( ( ( nodeVar47.y > -14.0 ) && ( nodeVar47.y < 75.0 ) ) && ( abs( nodeVar47.x ) < 24.0 ) ) ) {
			vec2 nodeConst40 = ( abs( nodeVar47 ) - ( n_sizes[ i ].yx - vec2( 0.1 ) ) );
			nodeVar45 = ( nodeVar45 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( nodeConst40, 0.0 ) ) + min( max( nodeConst40.x, nodeConst40.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, nodeVar0.z ) ) );
			nodeVar48 = ( nodeVar47.y - n_sizes[ i ].x );
			nodeVar44 = ( nodeVar44 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - xpow( ( nodeVar47.x / ( ( nodeVar48 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - xpow( ( ( nodeVar47.x - ( nodeVar48 * 0.05 ) ) / ( ( nodeVar48 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( nodeVar0.z - 0.62 ) + ( nodeVar48 * 0.011 ) ) ) ) * clamp( ( ( ( ( nodeVarying7.z * 0.62 ) / ( ( max( nodeVar48, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( nodeVarying7.x * cos( nodeVar46.z ) ) + ( nodeVarying7.y * sin( nodeVar46.z ) ) ) ), 0.0 ) ) + ( abs( ( ( nodeVarying7.y * cos( nodeVar46.z ) ) - ( nodeVarying7.x * sin( nodeVar46.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, nodeVar48 ) ) * ( 17.0 / xpow( ( ( max( nodeVar48, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * n_sizes[ i ].w ) * n_heads ) ) ) );
			float nodeConst41 = ( ( - nodeVar47.y ) - n_sizes[ i ].x );
			nodeVar44 = ( nodeVar44 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( xpow( max( nodeConst41, 0.0 ), 2.0 ) + ( xpow( nodeVar47.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, nodeConst41 ) ) * ( ( nodeVar46.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, nodeVar0.z ) ) ) );
		}
	}
	if ( ( ( n_beacon.x + n_beacon.y ) > 0.01 ) ) {
		float nodeConst42 = ( nodeVar0.y - n_cars[ 0 ].y );
		float nodeConst43 = cos( n_cars[ 0 ].z );
		float nodeConst44 = ( nodeVar0.x - n_cars[ 0 ].x );
		float nodeConst45 = sin( n_cars[ 0 ].z );
		nodeVar49 = vec2( ( ( nodeConst42 * nodeConst43 ) - ( nodeConst44 * nodeConst45 ) ), ( ( nodeConst44 * nodeConst43 ) + ( nodeConst42 * nodeConst45 ) ) );
		float nodeConst46 = length( nodeVar49 );
		vec2 nodeConst47 = ( nodeVar49 / vec2( max( nodeConst46, 0.01 ) ) );
		vec2 nodeConst48 = vec2( sin( n_beacon.z ), cos( n_beacon.z ) );
		float nodeConst49 = ( smoothstep( 1.2, 3.6, nodeConst46 ) / ( ( ( nodeConst46 * nodeConst46 ) * 0.016 ) + 1.0 ) );
		nodeVar44 = ( nodeVar44 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( n_beacon.x * ( ( xpow( max( dot( nodeConst47, nodeConst48 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * nodeConst49 ) ) ) );
		nodeVar44 = ( nodeVar44 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( n_beacon.y * ( ( xpow( max( ( - dot( nodeConst47, nodeConst48 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * nodeConst49 ) ) ) );
	}
	vec3 nodeConst50 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	normalWorldGeometry = normalize( v_normalWorldGeometry );
	vec3 nodeConst51 = reflect( nodeConst50, normalWorldGeometry );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( mix( ( vec3( 0.6, 0.585, 0.53 ) * vec3( mix( 0.92, ( ( ( nodeConst1 * 0.13 ) + 0.87 ) * ( ( step( nodeConst1, 0.03 ) * -0.45 ) + 1.0 ) ), nodeVar1 ) ) ), vec3( 0.05, 0.045, 0.038 ), nodeConst2 ) * vec3( ( 1.0 - ( max( ( ( clamp( ( ( ( 0.009 - abs( ( abs( ( mod( nodeVar0.x, 1.7 ) - 0.85 ) ) - 0.85 ) ) ) / nodeConst3 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.009 * 2.0 ) / nodeConst3 ), 1.0 ) ) * nodeVar1 ), ( clamp( ( ( ( 0.008 - abs( ( abs( ( mod( nodeVar0.z, 0.92 ) - 0.46 ) ) - 0.46 ) ) ) / nodeConst4 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.008 * 2.0 ) / nodeConst4 ), 1.0 ) ) ) * 0.72 ) ) ) ) * ( nodeVar16 + vec4( nodeVar44, nodeVar45 ).xyz ) ) + ( ( ( ( n_tube * vec3( ( ( exp( ( abs( ( ( max( abs( nodeConst51.x ), abs( nodeConst51.z ) ) * ( ( 5.0 - nodeVar0.z ) / max( nodeConst51.y, 0.02 ) ) ) - 9.0 ) ) * -0.24 ) ) * step( 0.0, nodeConst51.y ) ) * ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) ) ) * vec3( ( ( xpow( ( 1.0 - abs( dot( nodeConst50, normalWorldGeometry ) ) ), 4.0 ) * 0.8 ) + 0.05 ) ) ) * vec3( 1.1 ) ) * vec3( ( 1.0 - nodeConst2 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

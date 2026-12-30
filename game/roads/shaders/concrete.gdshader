// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_disabled;

instance uniform float n_partStart = 0.0;
global uniform int n_count;
global uniform vec4 n_beacon;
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
uniform vec4 n_cars[14];
uniform vec4 n_sizes[14];
uniform vec4 n_tones[5];
uniform sampler2D p_concrete : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_town : filter_linear, repeat_disable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec3 nodeVarying4;
varying vec3 nodeVarying5;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;

	nodeVarying4 = CUSTOM0.xyz;
	nodeVarying5 = CUSTOM1.xyz;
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
	vec2 nodeVar16;
	vec2 nodeVar17;
	bool nodeVar18;
	vec2 nodeVar19;
	vec4 nodeVar20;
	vec4 nodeVar21;
	vec4 nodeVar22;
	vec2 nodeVar23;
	vec2 nodeVar24;
	bool nodeVar25;
	vec2 nodeVar26;
	vec4 nodeVar27;
	vec4 nodeVar28;
	vec3 nodeVar29;
	float nodeVar30;
	vec4 nodeVar31;
	vec2 nodeVar32;
	float nodeVar33;
	vec2 nodeVar34;
	vec4 nodeVar35;
	vec3 nodeVar36;
	vec3 nodeVar37;
	vec2 nodeVar38;
	vec2 nodeVar39;
	bool nodeVar40;
	vec2 nodeVar41;
	vec4 nodeVar42;
	vec3 nodeVar43;
	float nodeVar44;
	vec3 nodeVar45;
	vec3 nodeVar46;
	vec3 nodeVar47;
	vec3 nodeVar48;
	vec3 nodeVar49;
	vec3 nodeVar50;
	vec3 nodeVar51;
	vec3 nodeVar52;
	vec3 nodeVar53;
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
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = ( nodeVarying4 + vec3( n_partStart, 0.0, 0.0 ) );
	nodeVar1 = mix( nodeVar0.x, nodeVar0.y, step( abs( nodeVarying5.y ), ( abs( nodeVarying5.x ) - 0.01 ) ) );
	float nodeConst0 = smoothstep( 0.6, 0.9, abs( nodeVarying5.z ) );
	vec2 nodeConst1 = mix( vec2( nodeVar1, nodeVar0.z ), vec2( nodeVar0.x, nodeVar0.y ), nodeConst0 );
	nodeVar2 = ( ( nodeConst1 * vec2( 1.0, -1.0 ) ) / vec2( 4.0 ) );
	nodeVar4 = false;
	if ( nodeVar4 ) {
		nodeVar5 = nodeVar2;
		nodeVar3 = vec2( nodeVar5.x, 1.0 - nodeVar5.y );
	} else {
		nodeVar3 = nodeVar2;
	}
	nodeVar6 = texture( p_concrete, nodeVar3 );
	nodeVar7 = nodeVar6;
	nodeVar8 = vec4( nodeVar7.xyz, max( ( ( nodeVar7.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar9 = ( ( ( nodeConst1 * vec2( 1.0, -1.0 ) ) / vec2( 23.0, 9.0 ) ) + vec2( 0.4 ) );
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
	nodeVar16 = ( nodeConst1 / vec2( 5.0 ) );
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
	nodeVar23 = ( nodeVar0.xy / vec2( 1.7 ) );
	nodeVar25 = false;
	if ( nodeVar25 ) {
		nodeVar26 = nodeVar23;
		nodeVar24 = vec2( nodeVar26.x, 1.0 - nodeVar26.y );
	} else {
		nodeVar24 = nodeVar23;
	}
	nodeVar27 = texture( p_wear, nodeVar24 );
	nodeVar28 = nodeVar27;
	nodeVar29 = vec3( 0.0, 0.0, 0.0 );
	nodeVar30 = 1.0;
	for ( int i = 0; i < n_count; i ++ ) {
		nodeVar31 = n_cars[ ( i + 0 ) ];
		float nodeConst2 = ( nodeVar0.y - nodeVar31.y );
		float nodeConst3 = cos( nodeVar31.z );
		float nodeConst4 = ( nodeVar0.x - nodeVar31.x );
		float nodeConst5 = sin( nodeVar31.z );
		nodeVar32 = vec2( ( ( nodeConst2 * nodeConst3 ) - ( nodeConst4 * nodeConst5 ) ), ( ( nodeConst4 * nodeConst3 ) + ( nodeConst2 * nodeConst5 ) ) );
		if ( ( ( ( nodeVar32.y > -14.0 ) && ( nodeVar32.y < 75.0 ) ) && ( abs( nodeVar32.x ) < 24.0 ) ) ) {
			vec2 nodeConst6 = ( abs( nodeVar32 ) - ( n_sizes[ i ].yx - vec2( 0.1 ) ) );
			nodeVar30 = ( nodeVar30 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( nodeConst6, 0.0 ) ) + min( max( nodeConst6.x, nodeConst6.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, nodeVar0.z ) ) );
			nodeVar33 = ( nodeVar32.y - n_sizes[ i ].x );
			nodeVar29 = ( nodeVar29 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - xpow( ( nodeVar32.x / ( ( nodeVar33 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - xpow( ( ( nodeVar32.x - ( nodeVar33 * 0.05 ) ) / ( ( nodeVar33 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( nodeVar0.z - 0.62 ) + ( nodeVar33 * 0.011 ) ) ) ) * clamp( ( ( ( ( nodeVarying5.z * 0.62 ) / ( ( max( nodeVar33, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( nodeVarying5.x * cos( nodeVar31.z ) ) + ( nodeVarying5.y * sin( nodeVar31.z ) ) ) ), 0.0 ) ) + ( abs( ( ( nodeVarying5.y * cos( nodeVar31.z ) ) - ( nodeVarying5.x * sin( nodeVar31.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, nodeVar33 ) ) * ( 17.0 / xpow( ( ( max( nodeVar33, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * n_sizes[ i ].w ) * n_heads ) ) ) );
			float nodeConst7 = ( ( - nodeVar32.y ) - n_sizes[ i ].x );
			nodeVar29 = ( nodeVar29 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( xpow( max( nodeConst7, 0.0 ), 2.0 ) + ( xpow( nodeVar32.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, nodeConst7 ) ) * ( ( nodeVar31.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, nodeVar0.z ) ) ) );
		}
	}
	if ( ( ( n_beacon.x + n_beacon.y ) > 0.01 ) ) {
		float nodeConst8 = ( nodeVar0.y - n_cars[ 0 ].y );
		float nodeConst9 = cos( n_cars[ 0 ].z );
		float nodeConst10 = ( nodeVar0.x - n_cars[ 0 ].x );
		float nodeConst11 = sin( n_cars[ 0 ].z );
		nodeVar34 = vec2( ( ( nodeConst8 * nodeConst9 ) - ( nodeConst10 * nodeConst11 ) ), ( ( nodeConst10 * nodeConst9 ) + ( nodeConst8 * nodeConst11 ) ) );
		float nodeConst12 = length( nodeVar34 );
		vec2 nodeConst13 = ( nodeVar34 / vec2( max( nodeConst12, 0.01 ) ) );
		vec2 nodeConst14 = vec2( sin( n_beacon.z ), cos( n_beacon.z ) );
		float nodeConst15 = ( smoothstep( 1.2, 3.6, nodeConst12 ) / ( ( ( nodeConst12 * nodeConst12 ) * 0.016 ) + 1.0 ) );
		nodeVar29 = ( nodeVar29 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( n_beacon.x * ( ( xpow( max( dot( nodeConst13, nodeConst14 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * nodeConst15 ) ) ) );
		nodeVar29 = ( nodeVar29 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( n_beacon.y * ( ( xpow( max( ( - dot( nodeConst13, nodeConst14 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * nodeConst15 ) ) ) );
	}
	nodeVar35 = vec4( nodeVar29, nodeVar30 );
	float nodeConst16 = floor( ( nodeVar1 / 10.0 ) );
	float nodeConst17 = smoothstep( 0.6, 0.9, nodeVarying5.z );
	vec3 nodeConst18 = mix( ( ( mix( vec3( 0.2, 0.193, 0.18 ), vec3( 0.36, 0.35, 0.325 ), ( ( nodeVar8.x * 0.6 ) + ( nodeVar15.x * 0.5 ) ) ) * vec3( ( ( fract( ( sin( ( ( nodeConst16 + 0.3 ) * 91.17 ) ) * 43758.5453 ) ) * 0.22 ) + 0.88 ) ) ) * vec3( ( 1.0 - ( ( ( smoothstep( 0.25, 0.9, ( ( nodeVar8.y * 0.55 ) + ( nodeVar15.y * 0.65 ) ) ) * ( 1.0 - ( nodeConst0 * 0.75 ) ) ) * ( 1.0 - nodeConst17 ) ) * 0.62 ) ) ) ), vec3( 0.055, 0.052, 0.045 ), ( ( smoothstep( 0.32, 0.0, ( nodeVar0.z + ( ( nodeVar22.y - 0.5 ) * 0.3 ) ) ) * 0.8 ) * ( 1.0 - nodeConst17 ) ) );
	if ( ( fract( ( sin( ( ( ( nodeConst16 * 3.0 ) + floor( ( nodeVar0.z * 9.0 ) ) ) * 91.17 ) ) * 43758.5453 ) ) > 0.8 ) ) {
		nodeVar36 = vec3( 0.4, 0.4, 0.4 );
	} else {
		nodeVar36 = vec3( 0.028, 0.028, 0.028 );
	}
	float nodeConst19 = max( fwidth( nodeVar1 ), 0.0008 );
	nodeVar37 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVar0.x < -3000.0 ) ) {
		vec2 nodeConst20 = ( ( ( ( ( ( nodeVar0.yx - vec2( 0.0, -6000.0 ) ) + ( nodeVarying5.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		nodeVar38 = nodeConst20;
		nodeVar40 = false;
		if ( nodeVar40 ) {
			nodeVar41 = nodeVar38;
			nodeVar39 = vec2( nodeVar41.x, 1.0 - nodeVar41.y );
		} else {
			nodeVar39 = nodeVar38;
		}
		nodeVar42 = textureLod( p_town, nodeVar39, 0.0 );
		nodeVar37 = ( ( nodeVar42.xyz * vec3( ( ( max( nodeVarying5.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeVar0.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
	} else {
		nodeVar43 = vec3( 0.0, 0.0, 0.0 );
		nodeVar44 = floor( ( ( nodeVar0.x / 34.0 ) - 0.5 ) );
		float nodeConst21 = ( nodeVar44 + -1.0 );
		nodeVar45 = ( vec3( ( ( nodeConst21 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst22 = fract( ( ( floor( ( nodeConst21 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst23 = ( ( nodeConst21 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar46 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar47 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar48 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst23 + ( step( nodeConst23, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar49 = n_tones[ 1 ].xyz;
					} else {
						nodeVar49 = n_tones[ 0 ].xyz;
					}
					nodeVar48 = nodeVar49;
				}
				nodeVar47 = nodeVar48;
			}
			nodeVar46 = nodeVar47;
		}
		float nodeConst24 = length( nodeVar45 );
		vec3 nodeConst25 = ( nodeVar45 / vec3( nodeConst24 ) );
		nodeVar43 = ( nodeVar43 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst22, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst22 ) ), nodeVar46, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying5, nodeConst25 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst25.z ) * ( 1.75 - ( nodeConst25.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst24 * nodeConst24 ) ) ) ) );
		float nodeConst26 = ( nodeVar44 + 0.0 );
		nodeVar50 = ( vec3( ( ( nodeConst26 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst27 = fract( ( ( floor( ( nodeConst26 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst28 = ( ( nodeConst26 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar51 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar52 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar53 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst28 + ( step( nodeConst28, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar54 = n_tones[ 1 ].xyz;
					} else {
						nodeVar54 = n_tones[ 0 ].xyz;
					}
					nodeVar53 = nodeVar54;
				}
				nodeVar52 = nodeVar53;
			}
			nodeVar51 = nodeVar52;
		}
		float nodeConst29 = length( nodeVar50 );
		vec3 nodeConst30 = ( nodeVar50 / vec3( nodeConst29 ) );
		nodeVar43 = ( nodeVar43 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst27, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst27 ) ), nodeVar51, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying5, nodeConst30 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst30.z ) * ( 1.75 - ( nodeConst30.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst29 * nodeConst29 ) ) ) ) );
		float nodeConst31 = ( nodeVar44 + 1.0 );
		nodeVar55 = ( vec3( ( ( nodeConst31 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst32 = fract( ( ( floor( ( nodeConst31 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst33 = ( ( nodeConst31 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst33 + ( step( nodeConst33, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar56 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst33 + ( step( nodeConst33, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar57 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst33 + ( step( nodeConst33, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar58 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst33 + ( step( nodeConst33, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar59 = n_tones[ 1 ].xyz;
					} else {
						nodeVar59 = n_tones[ 0 ].xyz;
					}
					nodeVar58 = nodeVar59;
				}
				nodeVar57 = nodeVar58;
			}
			nodeVar56 = nodeVar57;
		}
		float nodeConst34 = length( nodeVar55 );
		vec3 nodeConst35 = ( nodeVar55 / vec3( nodeConst34 ) );
		nodeVar43 = ( nodeVar43 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst32, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst32 ) ), nodeVar56, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying5, nodeConst35 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst35.z ) * ( 1.75 - ( nodeConst35.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst34 * nodeConst34 ) ) ) ) );
		float nodeConst36 = ( nodeVar44 + 2.0 );
		nodeVar60 = ( vec3( ( ( nodeConst36 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeVar0 );
		float nodeConst37 = fract( ( ( floor( ( nodeConst36 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float nodeConst38 = ( ( nodeConst36 + 0.5 ) * 34.0 );
		if ( ( ( nodeConst38 + ( step( nodeConst38, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
			nodeVar61 = n_tones[ 4 ].xyz;
		} else {
			if ( ( ( nodeConst38 + ( step( nodeConst38, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
				nodeVar62 = n_tones[ 3 ].xyz;
			} else {
				if ( ( ( nodeConst38 + ( step( nodeConst38, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
					nodeVar63 = n_tones[ 2 ].xyz;
				} else {
					if ( ( ( nodeConst38 + ( step( nodeConst38, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
						nodeVar64 = n_tones[ 1 ].xyz;
					} else {
						nodeVar64 = n_tones[ 0 ].xyz;
					}
					nodeVar63 = nodeVar64;
				}
				nodeVar62 = nodeVar63;
			}
			nodeVar61 = nodeVar62;
		}
		float nodeConst39 = length( nodeVar60 );
		vec3 nodeConst40 = ( nodeVar60 / vec3( nodeConst39 ) );
		nodeVar43 = ( nodeVar43 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst37, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst37 ) ), nodeVar61, n_byPart ) * vec3( ( ( ( clamp( dot( nodeVarying5, nodeConst40 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst40.z ) * ( 1.75 - ( nodeConst40.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst39 * nodeConst39 ) ) ) ) );
		vec2 nodeConst41 = vec2( ( -5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst42 = max( length( nodeConst41 ), 0.18 );
		vec2 nodeConst43 = vec2( ( 5.65 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst44 = max( length( nodeConst43 ), 0.18 );
		float nodeConst45 = ( ( nodeVar0.x / 83.0 ) + -1.0 );
		vec2 nodeConst46 = vec2( ( -10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst47 = dot( nodeConst46, nodeConst46 );
		float nodeConst48 = ( ( nodeVar0.x / 61.0 ) + 1.0 );
		vec2 nodeConst49 = vec2( ( 10.5 - nodeVar0.y ), ( 5.0 - nodeVar0.z ) );
		float nodeConst50 = dot( nodeConst49, nodeConst49 );
		nodeVar37 = ( mix( ( ( nodeVar43 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeVarying5.yz, ( nodeConst41 / vec2( nodeConst42 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst42 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst42 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeVarying5.yz, ( nodeConst43 / vec2( nodeConst44 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst44 ) * ( ( ( ( cos( ( nodeVar0.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst44 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst45, ( nodeConst45 + 2.1 ), ( nodeConst45 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying5.yz, ( nodeConst46 / vec2( max( sqrt( nodeConst47 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst47 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst48, ( nodeConst48 + 2.1 ), ( nodeConst48 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeVarying5.yz, ( nodeConst49 / vec2( max( sqrt( nodeConst50 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst50 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeVar0.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar0.x ) ) ), step( nodeVar0.x, ( n_partStart - 1000.0 ) ) ) ) ) );
	}
	float nodeConst51 = ( nodeVar0.z - 0.85 );
	vec3 nodeConst52 = vec3( ( ( fract( ( ( nodeVar0.x - n_first ) / 4.25 ) ) - 0.5 ) * 4.25 ), ( ( - ( nodeVar0.y - n_half ) ) + 0.1 ), ( - nodeConst51 ) );
	float nodeConst53 = ( dot( nodeConst52, nodeConst52 ) + 0.012 );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( mix( ( ( ( mix( mix( nodeConst18, ( nodeConst18 * vec3( 0.45 ) ), ( nodeConst17 * nodeVar22.z ) ), nodeVar36, ( ( ( ( ( nodeVar8.w * smoothstep( 0.12, 0.3, nodeVar0.z ) ) * smoothstep( 0.86, 0.6, nodeVar0.z ) ) * smoothstep( 0.35, 0.65, ( nodeVar15.x + nodeVar22.x ) ) ) * ( 1.0 - nodeConst17 ) ) * 0.8 ) ) * vec3( ( 1.0 - ( nodeVar8.z * 0.4 ) ) ) ) * vec3( ( 1.0 - ( ( clamp( ( ( ( 0.012 - abs( ( mod( nodeVar1, 10.0 ) - 5.0 ) ) ) / nodeConst19 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.012 * 2.0 ) / nodeConst19 ), 1.0 ) ) * 0.8 ) ) ) ) * vec3( 0.8 ) ), vec3( 0.62, 0.65, 0.7 ), ( smoothstep( 0.45, 0.8, ( nodeVarying5.z + ( ( vec4( nodeVar28.xyz, max( ( ( nodeVar28.w - 0.25 ) / 0.75 ), 0.0 ) ).y - 0.5 ) * 0.3 ) ) ) * n_snow ) ) * ( ( ( nodeVar37 + nodeVar35.xyz ) + ( vec3( 0.022, 0.022, 0.026 ) * vec3( ( ( smoothstep( 3.0, 0.0, nodeVar0.z ) * 0.8 ) + 0.35 ) ) ) ) + ( ( ( ( ( vec3( 0.6, 0.8, 1.0 ) * vec3( ( ( ( clamp( ( ( ( dot( nodeVarying5, nodeConst52 ) / sqrt( nodeConst53 ) ) * 0.7 ) + 0.3 ), 0.0, 1.0 ) / nodeConst53 ) * 0.05 ) * smoothstep( 0.05, -0.12, nodeConst51 ) ) ) ) * vec3( ( ( fract( ( mod( floor( ( ( nodeVar0.x - n_first ) / 4.25 ) ), 8.0 ) * 0.618 ) ) * 0.4 ) + 0.75 ) ) ) * vec3( n_dots ) ) * vec3( ( 1.0 - ( smoothstep( -5.0, 5.0, ( nodeVar0.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeVar0.x ) ) ) ) ) ) * vec3( ( 1.0 - max( ( smoothstep( -12.0, 12.0, ( nodeVar0.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeVar0.x ) ) ), step( nodeVar0.x, ( n_partStart - 1000.0 ) ) ) ) ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

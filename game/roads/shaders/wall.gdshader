// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_back;

instance uniform float n_partStart = 0.0;
global uniform float n_travel;
global uniform float n_lamps;
global uniform float n_side;
global uniform vec2 n_tunnel;
global uniform vec2 n_street;
global uniform vec3 n_neon;
global uniform vec2 n_townAt;
global uniform float n_snow;
global uniform float n_byPart;
global uniform vec3 n_tube;
uniform vec4 n_tones[5];
uniform sampler2D p_concrete : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_wear : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D p_town : filter_linear, repeat_disable;
uniform sampler2D p_inside : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
global uniform vec4 n_roadPlane;

varying vec3 v_positionWorld;
varying vec3 v_normalWorldGeometry;
varying vec2 nodeVarying6;
varying vec4 nodeVarying7;
varying vec3 nodeVarying8;
varying vec3 nodeVarying9;
varying vec3 nodeVarying10;

float xpow( float a, float b ) { return b == 2.0 ? a * a : pow( max( a, 0.0 ), b ); }
vec3 xpow( vec3 a, vec3 b ) { return vec3( xpow( a.x, b.x ), xpow( a.y, b.y ), xpow( a.z, b.z ) ); }

void vertex() {
	vec3 corner = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;
	vec3 normalViewGeometry;
	nodeVarying6 = UV;
	nodeVarying7 = CUSTOM2;
	nodeVarying8 = CUSTOM0.xyz;
	nodeVarying9 = CUSTOM1.xyz;
	positionLocal = corner;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	nodeVarying10 = CUSTOM3.xyz;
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
	vec3 nodeVar15;
	vec3 nodeVar16;
	float nodeVar17;
	vec2 nodeVar18;
	vec2 nodeVar19;
	bool nodeVar20;
	vec2 nodeVar21;
	vec4 nodeVar22;
	vec3 nodeVar23;
	float nodeVar24;
	vec3 nodeVar25;
	vec3 nodeVar26;
	vec3 nodeVar27;
	vec3 nodeVar28;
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
	float nodeVar47;
	vec3 normalWorldGeometry;
	float nodeVar48;
	float nodeVar49;
	float nodeVar50;
	float nodeVar51;
	float nodeVar52;
	float nodeVar53;
	float nodeVar54;
	float nodeVar55;
	float nodeVar56;
	float nodeVar57;
	float nodeVar58;
	float nodeVar59;
	float nodeVar60;
	float nodeVar61;
	float nodeVar62;
	float nodeVar63;
	float nodeVar64;
	float nodeVar65;
	float nodeVar66;
	float nodeVar67;
	float nodeVar68;
	float nodeVar69;
	float nodeVar70;
	vec2 nodeVar71;
	vec2 nodeVar72;
	bool nodeVar73;
	vec2 nodeVar74;
	vec4 nodeVar75;
	vec3 nodeVar76;
	float nodeVar77;
	float nodeVar78;
	float nodeVar79;
	float nodeVar80;
	float nodeVar81;
	float nodeVar82;
	float nodeVar83;
	vec3 nodeVar84;
	float nodeVar85;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar0 = nodeVarying6;
	float nodeConst0 = ( floor( ( ( nodeVarying7.x * 4096.0 ) + 0.5 ) ) / 4096.0 );
	nodeVar1 = ( ( vec2( nodeVar0.x, ( - nodeVar0.y ) ) / vec2( 6.0 ) ) + vec2( nodeConst0 ) );
	nodeVar3 = false;
	if ( nodeVar3 ) {
		nodeVar4 = nodeVar1;
		nodeVar2 = vec2( nodeVar4.x, 1.0 - nodeVar4.y );
	} else {
		nodeVar2 = nodeVar1;
	}
	nodeVar5 = texture( p_concrete, nodeVar2 );
	nodeVar6 = nodeVar5;
	nodeVar7 = vec4( nodeVar6.xyz, max( ( ( nodeVar6.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar8 = ( ( nodeVar0 / vec2( 19.0 ) ) + vec2( ( nodeConst0 * 7.0 ) ) );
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
	nodeVar15 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVarying8.x > -5000.0 ) ) {
		nodeVar16 = vec3( 0.0, 0.0, 0.0 );
		vec3 nodeConst1 = ( nodeVarying8 + vec3( n_partStart, 0.0, 0.0 ) );
		if ( ( nodeConst1.x < -3000.0 ) ) {
			if ( ( nodeConst1.y > 0.0 ) ) {
				nodeVar17 = -0.96;
			} else {
				nodeVar17 = 0.96;
			}
			vec3 nodeConst2 = mix( nodeVarying9, normalize( vec3( 0.0, nodeVar17, 0.28 ) ), 0.12 );
			vec2 nodeConst3 = ( ( ( ( ( ( nodeConst1.yx - vec2( 0.0, -6000.0 ) ) + ( nodeConst2.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
			nodeVar18 = nodeConst3;
			nodeVar20 = false;
			if ( nodeVar20 ) {
				nodeVar21 = nodeVar18;
				nodeVar19 = vec2( nodeVar21.x, 1.0 - nodeVar21.y );
			} else {
				nodeVar19 = nodeVar18;
			}
			nodeVar22 = textureLod( p_town, nodeVar19, 0.0 );
			nodeVar16 = ( ( nodeVar22.xyz * vec3( ( ( max( nodeConst2.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeConst1.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		} else {
			nodeVar23 = vec3( 0.0, 0.0, 0.0 );
			nodeVar24 = floor( ( ( nodeConst1.x / 34.0 ) - 0.5 ) );
			float nodeConst4 = ( nodeVar24 + -1.0 );
			nodeVar25 = ( vec3( ( ( nodeConst4 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst1 );
			float nodeConst5 = fract( ( ( floor( ( nodeConst4 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst6 = ( ( nodeConst4 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst6 + ( step( nodeConst6, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar26 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst6 + ( step( nodeConst6, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar27 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst6 + ( step( nodeConst6, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar28 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst6 + ( step( nodeConst6, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
							nodeVar29 = n_tones[ 1 ].xyz;
						} else {
							nodeVar29 = n_tones[ 0 ].xyz;
						}
						nodeVar28 = nodeVar29;
					}
					nodeVar27 = nodeVar28;
				}
				nodeVar26 = nodeVar27;
			}
			if ( ( nodeConst1.y > 0.0 ) ) {
				nodeVar30 = -0.96;
			} else {
				nodeVar30 = 0.96;
			}
			vec3 nodeConst2 = mix( nodeVarying9, normalize( vec3( 0.0, nodeVar30, 0.28 ) ), 0.12 );
			float nodeConst7 = length( nodeVar25 );
			vec3 nodeConst8 = ( nodeVar25 / vec3( nodeConst7 ) );
			nodeVar23 = ( nodeVar23 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst5, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst5 ) ), nodeVar26, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst2, nodeConst8 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst8.z ) * ( 1.75 - ( nodeConst8.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst7 * nodeConst7 ) ) ) ) );
			float nodeConst9 = ( nodeVar24 + 0.0 );
			nodeVar31 = ( vec3( ( ( nodeConst9 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst1 );
			float nodeConst10 = fract( ( ( floor( ( nodeConst9 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst11 = ( ( nodeConst9 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst11 + ( step( nodeConst11, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar32 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst11 + ( step( nodeConst11, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar33 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst11 + ( step( nodeConst11, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar34 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst11 + ( step( nodeConst11, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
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
			float nodeConst12 = length( nodeVar31 );
			vec3 nodeConst13 = ( nodeVar31 / vec3( nodeConst12 ) );
			nodeVar23 = ( nodeVar23 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst10, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst10 ) ), nodeVar32, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst2, nodeConst13 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst13.z ) * ( 1.75 - ( nodeConst13.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst12 * nodeConst12 ) ) ) ) );
			float nodeConst14 = ( nodeVar24 + 1.0 );
			nodeVar36 = ( vec3( ( ( nodeConst14 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst1 );
			float nodeConst15 = fract( ( ( floor( ( nodeConst14 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst16 = ( ( nodeConst14 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst16 + ( step( nodeConst16, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar37 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst16 + ( step( nodeConst16, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar38 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst16 + ( step( nodeConst16, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar39 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst16 + ( step( nodeConst16, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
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
			float nodeConst17 = length( nodeVar36 );
			vec3 nodeConst18 = ( nodeVar36 / vec3( nodeConst17 ) );
			nodeVar23 = ( nodeVar23 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst15, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst15 ) ), nodeVar37, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst2, nodeConst18 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst18.z ) * ( 1.75 - ( nodeConst18.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst17 * nodeConst17 ) ) ) ) );
			float nodeConst19 = ( nodeVar24 + 2.0 );
			nodeVar41 = ( vec3( ( ( nodeConst19 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst1 );
			float nodeConst20 = fract( ( ( floor( ( nodeConst19 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst21 = ( ( nodeConst19 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst21 + ( step( nodeConst21, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar42 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst21 + ( step( nodeConst21, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar43 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst21 + ( step( nodeConst21, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar44 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst21 + ( step( nodeConst21, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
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
			float nodeConst22 = length( nodeVar41 );
			vec3 nodeConst23 = ( nodeVar41 / vec3( nodeConst22 ) );
			nodeVar23 = ( nodeVar23 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst20, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst20 ) ), nodeVar42, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst2, nodeConst23 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst23.z ) * ( 1.75 - ( nodeConst23.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst22 * nodeConst22 ) ) ) ) );
			vec2 nodeConst24 = vec2( ( -5.65 - nodeConst1.y ), ( 5.0 - nodeConst1.z ) );
			float nodeConst25 = max( length( nodeConst24 ), 0.18 );
			vec2 nodeConst26 = vec2( ( 5.65 - nodeConst1.y ), ( 5.0 - nodeConst1.z ) );
			float nodeConst27 = max( length( nodeConst26 ), 0.18 );
			float nodeConst28 = ( ( nodeConst1.x / 83.0 ) + -1.0 );
			vec2 nodeConst29 = vec2( ( -10.5 - nodeConst1.y ), ( 5.0 - nodeConst1.z ) );
			float nodeConst30 = dot( nodeConst29, nodeConst29 );
			float nodeConst31 = ( ( nodeConst1.x / 61.0 ) + 1.0 );
			vec2 nodeConst32 = vec2( ( 10.5 - nodeConst1.y ), ( 5.0 - nodeConst1.z ) );
			float nodeConst33 = dot( nodeConst32, nodeConst32 );
			nodeVar16 = ( mix( ( ( nodeVar23 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeConst2.yz, ( nodeConst24 / vec2( nodeConst25 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst25 ) * ( ( ( ( cos( ( nodeConst1.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst25 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeConst2.yz, ( nodeConst26 / vec2( nodeConst27 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst27 ) * ( ( ( ( cos( ( nodeConst1.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst27 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeConst1.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeConst1.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst28, ( nodeConst28 + 2.1 ), ( nodeConst28 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeConst2.yz, ( nodeConst29 / vec2( max( sqrt( nodeConst30 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst30 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst31, ( nodeConst31 + 2.1 ), ( nodeConst31 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeConst2.yz, ( nodeConst32 / vec2( max( sqrt( nodeConst33 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst33 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeConst1.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeConst1.x ) ) ), step( nodeConst1.x, ( n_partStart - 1000.0 ) ) ) ) ) );
		}
		nodeVar15 = nodeVar16;
	}
	nodeVar46 = ( ( ( vec3( 1.0, 0.72, 0.47 ) * vec3( ( ( exp( ( max( v_positionWorld.y, 0.0 ) * -0.06 ) ) * 0.24 ) + 0.012 ) ) ) + vec3( 0.016, 0.0155, 0.021 ) ) + nodeVar15 );
	float nodeConst34 = max( fwidth( nodeVar0.x ), 0.002 );
	float nodeConst35 = max( fwidth( nodeVar0.y ), 0.002 );
	if ( ( nodeVarying7.y > 1.5 ) ) {
		nodeVar47 = 0.35;
	} else {
		nodeVar47 = 0.0;
	}
	vec2 nodeConst36 = floor( ( nodeVar0 / vec2( 1.8, 0.9 ) ) );
	vec2 nodeConst37 = ( nodeVar0 - ( nodeConst36 * vec2( 1.8, 0.9 ) ) );
	normalWorldGeometry = normalize( v_normalWorldGeometry );
	float nodeConst38 = ( ( step( 7.5, nodeVarying7.y ) * step( nodeVarying7.y, 8.5 ) ) * step( normalWorldGeometry.y, -0.5 ) );
	vec3 nodeConst39 = mix( mix( ( mix( ( ( ( nodeVarying10 * vec3( ( ( ( nodeVar7.x * 0.35 ) + ( nodeVar14.y * 0.3 ) ) + 0.55 ) ) ) * vec3( ( 1.0 - ( smoothstep( 0.45, 1.0, ( ( nodeVar7.y * 0.5 ) + ( nodeVar14.z * 0.6 ) ) ) * ( fract( ( nodeConst0 * 17.0 ) ) * 0.55 ) ) ) ) ) * vec3( ( 1.0 - ( ( max( ( clamp( ( ( ( 0.006 - abs( ( mod( nodeVar0.x, 0.24 ) - 0.12 ) ) ) / nodeConst34 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.006 * 2.0 ) / nodeConst34 ), 1.0 ) ), ( clamp( ( ( ( 0.004 - abs( ( mod( nodeVar0.y, 0.07 ) - 0.035 ) ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.004 * 2.0 ) / nodeConst35 ), 1.0 ) ) ) * smoothstep( 0.05, 0.01, nodeConst35 ) ) * nodeVar47 ) ) ) ), ( ( vec3( 0.2, 0.205, 0.2 ) * vec3( ( ( mix( smoothstep( 0.3, 0.7, ( abs( ( fract( ( nodeVar0.y * 16.0 ) ) - 0.5 ) ) * 2.0 ) ), 0.5, smoothstep( 0.02, 0.06, nodeConst35 ) ) * 0.75 ) + 0.2 ) ) ) * vec3( ( ( nodeVar14.y * 0.6 ) + 0.4 ) ) ), ( step( 6.5, nodeVarying7.y ) * step( nodeVarying7.y, 7.5 ) ) ) * vec3( mix( 1.0, 0.62, ( step( 7.5, nodeVarying7.y ) * step( nodeVarying7.y, 8.5 ) ) ) ) ), ( ( ( vec3( 0.42, 0.41, 0.39 ) * vec3( ( ( fract( ( sin( ( ( ( nodeConst36.x * 7.1 ) + ( nodeConst36.y * 3.7 ) ) * 91.17 ) ) * 43758.5453 ) ) * 0.12 ) + 0.88 ) ) ) * vec3( ( ( nodeVar14.y * 0.25 ) + 0.8 ) ) ) * vec3( ( 1.0 - ( max( ( clamp( ( ( ( 0.008 - min( nodeConst37.x, ( vec2( 1.8, 0.9 ).x - nodeConst37.x ) ) ) / nodeConst34 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.008 * 2.0 ) / nodeConst34 ), 1.0 ) ), ( clamp( ( ( ( 0.008 - min( nodeConst37.y, ( vec2( 1.8, 0.9 ).y - nodeConst37.y ) ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.008 * 2.0 ) / nodeConst35 ), 1.0 ) ) ) * 0.7 ) ) ) ), nodeConst38 ), vec3( 0.6, 0.63, 0.68 ), ( smoothstep( 0.5, 0.9, normalWorldGeometry.y ) * n_snow ) );
	if ( ( nodeVarying7.y > 1.5 ) ) {
		nodeVar48 = 1.0;
	} else {
		nodeVar48 = 0.0;
	}
	float nodeConst40 = floor( ( nodeVar0.y / nodeVarying7.z ) );
	float nodeConst41 = ( nodeVar0.y - ( nodeConst40 * nodeVarying7.z ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar49 = 0.05;
	} else {
		if ( ( nodeVarying7.y > 2.5 ) ) {
			nodeVar50 = 0.5;
		} else {
			nodeVar50 = 0.95;
		}
		nodeVar49 = nodeVar50;
	}
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar51 = 0.3;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			nodeVar52 = 0.07;
		} else {
			if ( ( nodeVarying7.y < 2.5 ) ) {
				nodeVar53 = 0.85;
			} else {
				nodeVar53 = 0.1;
			}
			nodeVar52 = nodeVar53;
		}
		nodeVar51 = nodeVar52;
	}
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar54 = 5.6;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			nodeVar55 = ( 1.5 + ( fract( ( nodeConst0 * 31.0 ) ) * 1.6 ) );
		} else {
			if ( ( nodeVarying7.y < 2.5 ) ) {
				nodeVar56 = 3.2;
			} else {
				nodeVar56 = 1.7;
			}
			nodeVar55 = nodeVar56;
		}
		nodeVar54 = nodeVar55;
	}
	float nodeConst42 = ( nodeVarying7.w / max( floor( ( nodeVarying7.w / nodeVar54 ) ), 1.0 ) );
	float nodeConst43 = floor( ( nodeVar0.x / nodeConst42 ) );
	float nodeConst44 = ( nodeVar0.x - ( nodeConst43 * nodeConst42 ) );
	if ( ( nodeVarying7.y > 1.5 ) ) {
		nodeVar57 = 1.0;
	} else {
		nodeVar57 = 0.0;
	}
	float nodeConst45 = min( ( nodeConst44 - nodeVar51 ), ( ( nodeConst42 - nodeVar51 ) - nodeConst44 ) );
	vec3 nodeConst46 = ( CAMERA_POSITION_WORLD - v_positionWorld );
	vec3 nodeConst47 = ( nodeConst46 / vec3( length( nodeConst46 ) ) );
	float nodeConst48 = max( dot( nodeConst47, normalWorldGeometry ), 0.02 );
	vec2 nodeConst49 = ( vec2( dot( ( - nodeConst47 ), normalize( cross( vec3( 0.0, 1.0, 0.0 ), normalWorldGeometry ) ) ), ( - nodeConst47.y ) ) / vec2( nodeConst48 ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar59 = 0.0;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			nodeVar60 = 0.09;
		} else {
			nodeVar60 = 0.15;
		}
		nodeVar59 = nodeVar60;
	}
	float nodeConst50 = ( nodeVar59 * smoothstep( 0.12, 0.05, nodeConst34 ) );
	float nodeConst51 = ( nodeConst41 + ( nodeConst49.y * nodeConst50 ) );
	if ( ( nodeConst51 < nodeVar49 ) ) {
		nodeVar58 = 1.15;
	} else {
		if ( ( nodeVarying7.y < 0.5 ) ) {
			nodeVar62 = 0.75;
		} else {
			nodeVar62 = 0.55;
		}
		float nodeConst52 = ( nodeVarying7.z - nodeVar62 );
		if ( ( nodeConst51 > nodeConst52 ) ) {
			nodeVar61 = 0.3;
		} else {
			nodeVar61 = 0.6;
		}
		nodeVar58 = nodeVar61;
	}
	vec3 nodeConst53 = ( ( - nodeConst47 ) + ( normalWorldGeometry * vec3( ( nodeConst48 * 2.0 ) ) ) );
	float nodeConst54 = ( atan( nodeConst53.x, nodeConst53.z ) * 70.0 );
	float nodeConst55 = ( nodeConst53.y * 95.0 );
	float nodeConst56 = fract( ( sin( dot( vec2( floor( nodeConst54 ), floor( nodeConst55 ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
	float nodeConst57 = fract( ( sin( dot( vec2( ( nodeConst43 + ( nodeConst0 * 91.0 ) ), ( nodeConst40 + ( nodeConst0 * 53.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
	float nodeConst58 = fract( ( nodeConst57 * 97.3 ) );
	vec3 nodeConst59 = ( ( ( mix( vec3( 0.016, 0.018, 0.026 ), vec3( 0.075, 0.053, 0.04 ), smoothstep( 0.35, -0.2, nodeConst53.y ) ) + ( ( ( vec3( ( ( ( ( step( 0.86, nodeConst56 ) * smoothstep( 0.5, 0.3, abs( ( fract( nodeConst54 ) - 0.5 ) ) ) ) * smoothstep( 0.5, 0.25, abs( ( fract( nodeConst55 ) - 0.5 ) ) ) ) * smoothstep( 0.42, 0.1, nodeConst53.y ) ) * smoothstep( 0.4, 0.05, nodeConst34 ) ) ) * vec3( 1.0, 0.85, 0.62 ) ) * vec3( ( ( nodeConst56 - 0.86 ) * 0.9 ) ) ) * vec3( 0.0 ) ) ) * vec3( ( ( xpow( ( 1.0 - nodeConst48 ), 3.0 ) * 1.6 ) + 0.35 ) ) ) * vec3( ( ( nodeConst58 * 0.7 ) + 0.6 ) ) );
	float nodeConst60 = ( step( 0.5, nodeVarying7.y ) * step( nodeVarying7.y, 1.5 ) );
	float nodeConst61 = ( nodeConst44 + ( nodeConst49.x * nodeConst50 ) );
	float nodeConst62 = fract( ( nodeConst57 * 531.7 ) );
	float nodeConst63 = ( ( nodeConst61 * ( ( nodeConst62 * 16.0 ) + 26.0 ) ) + ( sin( ( ( nodeConst61 * 5.0 ) + ( nodeConst57 * 20.0 ) ) ) * 1.8 ) );
	float nodeConst64 = mix( 0.7, ( ( ( xpow( abs( sin( nodeConst63 ) ), 0.7 ) * 0.55 ) + 0.38 ) + ( sin( ( nodeConst63 * 2.7 ) ) * 0.06 ) ), smoothstep( 0.05, 0.015, nodeConst34 ) );
	vec3 nodeConst65 = ( mix( mix( mix( vec3( 0.56, 0.47, 0.35 ), vec3( 0.4, 0.45, 0.4 ), step( 0.45, nodeConst58 ) ), mix( vec3( 0.5, 0.33, 0.25 ), vec3( 0.34, 0.4, 0.5 ), step( 0.86, nodeConst58 ) ), step( 0.72, nodeConst58 ) ), vec3( 0.55, 0.55, 0.52 ), nodeConst60 ) * vec3( mix( nodeConst64, mix( 0.72, ( ( smoothstep( 0.12, 0.4, fract( ( nodeConst51 * 14.0 ) ) ) * 0.5 ) + 0.42 ), smoothstep( 0.03, 0.01, nodeConst35 ) ), nodeConst60 ) ) );
	if ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) ) {
		if ( ( nodeVarying7.y < 0.5 ) ) {
			nodeVar64 = 0.75;
		} else {
			nodeVar64 = 0.55;
		}
		float nodeConst52 = ( nodeVarying7.z - nodeVar64 );
		nodeVar63 = step( ( nodeConst52 - ( ( ( fract( ( nodeConst57 * 977.0 ) ) * 1.5 ) * step( 0.35, nodeConst62 ) ) * ( nodeConst52 - nodeVar49 ) ) ), nodeConst41 );
	} else {
		nodeVar63 = ( step( 0.35, nodeConst62 ) * ( 1.0 - ( step( abs( ( nodeConst44 - ( nodeConst42 * fract( ( nodeConst57 * 613.0 ) ) ) ) ), 0.35 ) * step( 0.7, nodeConst58 ) ) ) );
	}
	if ( ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( ( nodeVarying7.y > 2.5 ) && ( nodeConst0 < 0.5 ) ) ) ) {
		bool nodeConst66 = ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( nodeVarying7.y > 2.5 ) );
		if ( nodeConst66 ) {
			nodeVar66 = fract( ( sin( dot( vec2( ( floor( ( nodeVar0.x / 6.0 ) ) + ( nodeConst0 * 91.0 ) ), ( nodeConst40 + ( nodeConst0 * 53.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
		} else {
			nodeVar66 = nodeConst57;
		}
		nodeVar65 = step( 0.7, nodeVar66 );
	} else {
		bool nodeConst66 = ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( nodeVarying7.y > 2.5 ) );
		if ( nodeConst66 ) {
			nodeVar67 = fract( ( sin( dot( vec2( ( floor( ( nodeVar0.x / 6.0 ) ) + ( nodeConst0 * 91.0 ) ), ( nodeConst40 + ( nodeConst0 * 53.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
		} else {
			nodeVar67 = nodeConst57;
		}
		nodeVar65 = ( step( 0.55, fract( ( nodeVar67 * 13.7 ) ) ) + 2.0 );
	}
	bool nodeConst66 = ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( nodeVarying7.y > 2.5 ) );
	if ( nodeConst66 ) {
		nodeVar68 = mod( ( nodeVar0.x + ( nodeConst49.x * nodeConst50 ) ), 6.0 );
	} else {
		nodeVar68 = ( nodeConst61 + ( nodeConst62 * max( ( 6.0 - nodeConst42 ), 0.0 ) ) );
	}
	vec2 nodeConst67 = vec2( nodeVar68, max( ( nodeConst51 - 0.05 ), 0.01 ) );
	if ( ( nodeConst49.x > 0.0 ) ) {
		nodeVar69 = ( 6.0 - nodeConst67.x );
	} else {
		nodeVar69 = nodeConst67.x;
	}
	float nodeConst68 = ( nodeVar69 / max( abs( nodeConst49.x ), 0.001 ) );
	if ( ( nodeConst49.y > 0.0 ) ) {
		float nodeConst69 = ( nodeVarying7.z - 0.15 );
		nodeVar70 = ( nodeConst69 - nodeConst67.y );
	} else {
		nodeVar70 = nodeConst67.y;
	}
	float nodeConst70 = ( nodeVar70 / max( abs( nodeConst49.y ), 0.001 ) );
	float nodeConst71 = min( min( nodeConst68, nodeConst70 ), 5.0 );
	vec2 nodeConst72 = ( nodeConst67 + ( nodeConst49 * vec2( nodeConst71 ) ) );
	float nodeConst73 = ( 6.0 / ( nodeConst71 + 6.0 ) );
	float nodeConst69 = ( nodeVarying7.z - 0.15 );
	vec2 nodeConst74 = ( ( vec2( mod( nodeVar65, 2.0 ), floor( ( nodeVar65 / 2.0 ) ) ) + clamp( vec2( ( ( ( ( nodeConst72.x / 6.0 ) - 0.5 ) * nodeConst73 ) + 0.5 ), ( ( - ( ( ( nodeConst72.y / nodeConst69 ) - 0.5 ) * nodeConst73 ) ) + 0.5 ) ), vec2( 0.005 ), vec2( 0.995 ) ) ) / vec2( 2.0 ) );
	nodeVar71 = nodeConst74;
	nodeVar73 = false;
	if ( nodeVar73 ) {
		nodeVar74 = nodeVar71;
		nodeVar72 = vec2( nodeVar74.x, 1.0 - nodeVar74.y );
	} else {
		nodeVar72 = nodeVar71;
	}
	vec2 nodeConst75 = ( nodeVar0 / vec2( 6.0, nodeConst69 ) );
	float nodeConst76 = ( ( nodeConst73 * ( ( ( step( nodeConst70, min( nodeConst68, 5.0 ) ) * step( nodeConst49.y, 0.0 ) ) * 11.0 ) + 1.0 ) ) / 2.0 );
	nodeVar75 = textureGrad( p_inside, nodeVar72, ( dFdx( nodeConst75 ) * vec2( nodeConst76 ) ), ( dFdy( nodeConst75 ) * vec2( nodeConst76 ) ) );
	float nodeConst77 = ( ( exp( ( xpow( length( ( vec2( nodeConst61, nodeConst51 ) - vec2( ( nodeConst42 * ( ( nodeConst62 * 0.5 ) + 0.25 ) ), ( nodeVarying7.z - 0.7 ) ) ) ), 1.5 ) * -0.42 ) ) * 1.15 ) + 0.2 );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar76 = mix( vec3( 1.0, 0.7, 0.4 ), vec3( 1.0, 0.86, 0.68 ), nodeConst58 );
	} else {
		nodeVar76 = mix( vec3( 0.86, 0.95, 1.0 ), vec3( 1.0, 0.9, 0.74 ), step( 0.62, nodeConst58 ) );
	}
	vec3 nodeConst78 = ( ( mix( mix( nodeVar75.xyz, ( mix( ( ( nodeConst65 * vec3( nodeConst77 ) ) * vec3( 1.05 ) ), mix( ( nodeVar75.xyz * vec3( 0.8 ) ), ( ( vec3( 0.5, 0.5, 0.47 ) * vec3( nodeConst64 ) ) * vec3( nodeConst77 ) ), 0.62 ), ( step( 0.62, nodeConst62 ) * ( 1.0 - nodeConst60 ) ) ) * nodeVar76 ), nodeVar63 ), ( vec3( 0.36, 0.34, 0.3 ) * nodeVar76 ), smoothstep( 0.35, 1.2, nodeConst34 ) ) * vec3( ( ( xpow( fract( ( nodeConst57 * 389.0 ) ), 2.4 ) * 2.7 ) + 0.14 ) ) ) * vec3( 1.1 ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar77 = 0.42;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			float nodeConst79 = fract( ( sin( ( ( nodeConst40 + ( nodeConst0 * 211.0 ) ) * 91.17 ) ) * 43758.5453 ) );
			if ( ( nodeConst79 > 0.72 ) ) {
				nodeVar79 = 0.8;
			} else {
				nodeVar79 = 0.1;
			}
			nodeVar78 = nodeVar79;
		} else {
			if ( ( nodeVarying7.y < 2.5 ) ) {
				nodeVar80 = 0.3;
			} else {
				float nodeConst79 = fract( ( sin( ( ( nodeConst40 + ( nodeConst0 * 211.0 ) ) * 91.17 ) ) * 43758.5453 ) );
				if ( ( nodeConst79 > 0.6 ) ) {
					nodeVar81 = 0.7;
				} else {
					nodeVar81 = 0.12;
				}
				nodeVar80 = nodeVar81;
			}
			nodeVar78 = nodeVar80;
		}
		nodeVar77 = nodeVar78;
	}
	float nodeConst80 = step( nodeConst57, nodeVar77 );
	float nodeConst81 = min( ( nodeConst61 - nodeVar51 ), ( ( nodeConst42 - nodeVar51 ) - nodeConst61 ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar82 = 0.75;
	} else {
		nodeVar82 = 0.55;
	}
	float nodeConst52 = ( nodeVarying7.z - nodeVar82 );
	float nodeConst82 = min( ( nodeConst51 - nodeVar49 ), ( nodeConst52 - nodeConst51 ) );
	if ( ( nodeVarying7.y < 2.5 ) ) {
		nodeVar83 = 0.0;
	} else {
		nodeVar83 = 9.0;
	}
	vec3 nodeConst83 = mix( ( mix( ( nodeConst59 + ( ( ( nodeConst65 * nodeVar46 ) * vec3( nodeVar63 ) ) * vec3( 0.34 ) ) ), nodeConst78, ( nodeConst80 * 0.94 ) ) + ( nodeConst59 * vec3( 0.4 ) ) ), ( ( mix( vec3( 0.3, 0.3, 0.29 ), vec3( 0.09, 0.08, 0.07 ), step( 0.5, fract( ( nodeConst0 * 63.0 ) ) ) ) * nodeVar46 ) + ( ( nodeConst78 * vec3( nodeConst80 ) ) * vec3( 0.06 ) ) ), ( ( 1.0 - smoothstep( 0.035, 0.05, min( min( nodeConst81, nodeConst82 ), ( abs( ( nodeConst61 - ( nodeConst42 * 0.5 ) ) ) + nodeVar83 ) ) ) ) * 0.94 ) );
	float nodeConst84 = step( 6.5, nodeVarying7.y );
	float nodeConst85 = ( ( clamp( ( ( nodeConst45 / nodeConst34 ) + 0.5 ), 0.0, 1.0 ) * clamp( ( ( min( ( nodeConst41 - nodeVar49 ), ( nodeConst52 - nodeConst41 ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) ) * ( 1.0 - nodeConst84 ) );
	float nodeConst86 = ( ( ( ( exp( ( xpow( ( nodeConst44 - ( nodeConst42 * 0.5 ) ), 2.0 ) * -0.32 ) ) * smoothstep( 0.2, 2.5, nodeConst41 ) ) * step( 0.12, nodeConst58 ) ) * 0.5 ) + 0.02 );
	if ( ( fract( ( nodeConst0 * 77.0 ) ) > 0.5 ) ) {
		nodeVar84 = vec3( 0.86, 0.95, 0.9 );
	} else {
		nodeVar84 = vec3( 1.0, 0.8, 0.55 );
	}
	if ( ( fract( ( nodeConst0 * 41.0 ) ) > 0.55 ) ) {
		nodeVar85 = mix( ( clamp( ( ( ( 0.016 - abs( ( mod( nodeConst44, 0.13 ) - 0.065 ) ) ) / nodeConst34 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.016 * 2.0 ) / nodeConst34 ), 1.0 ) ), 0.3, smoothstep( 0.04, 0.12, nodeConst34 ) );
	} else {
		nodeVar85 = 1.0;
	}
	float nodeConst87 = length( ( nodeConst37 - ( vec2( 1.8, 0.9 ) * vec2( 0.5 ) ) ) );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), mix( mix( mix( mix( ( ( ( nodeConst39 * nodeVar46 ) * vec3( ( ( ( ( ( ( nodeVar48 * step( nodeVarying7.y, 2.5 ) ) * ( clamp( ( ( ( 0.035 - abs( ( ( nodeConst41 - nodeVar49 ) + 0.035 ) ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.035 * 2.0 ) / nodeConst35 ), 1.0 ) ) ) * step( ( nodeVar51 - 0.06 ), min( nodeConst44, ( nodeConst42 - nodeConst44 ) ) ) ) * smoothstep( 0.1, 0.04, nodeConst35 ) ) * 0.45 ) + 1.0 ) ) ) * vec3( ( ( ( ( ( ( ( nodeVar57 * step( nodeVarying7.y, 2.5 ) ) * smoothstep( 0.75, 0.0, ( ( nodeVar49 - 0.07 ) - nodeConst41 ) ) ) * step( nodeConst41, ( nodeVar49 - 0.07 ) ) ) * smoothstep( 0.1, 0.0, abs( nodeConst45 ) ) ) * ( ( nodeVar14.x * 0.6 ) + 0.25 ) ) * -0.55 ) + 1.0 ) ) ), mix( ( ( nodeConst39 * nodeVar46 ) * vec3( nodeVar58 ) ), nodeConst83, ( clamp( ( ( nodeConst81 / nodeConst34 ) + 0.5 ), 0.0, 1.0 ) * clamp( ( ( nodeConst82 / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) ) ), nodeConst85 ), mix( mix( mix( ( ( vec3( 0.3, 0.29, 0.27 ) * vec3( nodeConst86 ) ) * nodeVar84 ), ( nodeConst83 * vec3( 0.8 ) ), ( ( nodeConst85 * 0.55 ) * step( 0.62, nodeConst62 ) ) ), ( ( vec3( 0.1, 0.09, 0.09 ) * vec3( nodeConst86 ) ) * nodeVar84 ), ( ( clamp( ( ( ( 0.45 - abs( ( nodeConst44 - ( nodeConst42 * 0.24 ) ) ) ) / nodeConst34 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.45 * 2.0 ) / nodeConst34 ), 1.0 ) ) * step( nodeConst41, 2.1 ) ) ), ( ( nodeConst39 * nodeVar46 ) + ( ( nodeConst39 * vec3( nodeConst86 ) ) * vec3( 0.05 ) ) ), max( ( ( step( nodeConst41, 1.15 ) * step( 0.12, nodeConst41 ) ) * nodeVar85 ), step( ( nodeVarying7.z - 0.28 ), nodeConst41 ) ) ), ( step( nodeVarying7.y, 0.5 ) * ( 1.0 - nodeConst84 ) ) ), ( ( nodeConst39 * nodeVar46 ) + ( ( ( vec3( 1.0, 0.9, 0.75 ) * vec3( ( ( smoothstep( 0.11, ( 0.09 - max( nodeConst34, nodeConst35 ) ), nodeConst87 ) * 5.0 ) + ( exp( ( nodeConst87 * -3.2 ) ) * 0.1 ) ) ) ) * vec3( ( step( abs( ( mod( nodeConst36.x, 3.0 ) - 1.0 ) ), 0.5 ) * step( abs( ( mod( nodeConst36.y, 5.0 ) - 2.0 ) ), 0.5 ) ) ) ) * vec3( nodeConst38 ) ) ), nodeConst84 ), ( ( mix( vec3( 0.05, 0.05, 0.052 ), vec3( 0.6, 0.63, 0.68 ), n_snow ) * ( nodeVar46 + vec3( 0.012 ) ) ) * vec3( ( nodeVar14.y + 0.4 ) ) ), step( 8.5, nodeVarying7.y ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

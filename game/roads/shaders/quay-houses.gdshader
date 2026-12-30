// Made by tools/convert.mjs from the browser game. Do not edit by hand.
shader_type spatial;
render_mode unshaded, fog_disabled, cull_back;

global uniform vec2 n_shoreAt;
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
uniform vec4 n_lines[3];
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
	float nodeVar0;
	vec3 normalViewGeometry;
	positionLocal = corner;
	vec2 nodeConst0 = ( CUSTOM1.xyz.xz + n_shoreAt );
	nodeVar0 = ( ( ( 1.0 * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 0 ].xy ) + n_lines[ 0 ].z ) ) ) * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 1 ].xy ) + n_lines[ 1 ].z ) ) ) * smoothstep( 0.0, 24.0, ( dot( nodeConst0, n_lines[ 2 ].xy ) + n_lines[ 2 ].z ) ) );
	positionLocal = vec3( positionLocal.x, ( ( positionLocal.y * nodeVar0 ) - ( ( 1.0 - nodeVar0 ) * 4.0 ) ), positionLocal.z );
	nodeVarying6 = UV;
	nodeVarying7 = CUSTOM2;
	nodeVarying8 = CUSTOM0.xyz;
	nodeVarying9 = CUSTOM1.xyz;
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
	vec3 nodeVar16;
	vec3 nodeVar17;
	float nodeVar18;
	vec2 nodeVar19;
	vec2 nodeVar20;
	bool nodeVar21;
	vec2 nodeVar22;
	vec4 nodeVar23;
	vec3 nodeVar24;
	float nodeVar25;
	vec3 nodeVar26;
	vec3 nodeVar27;
	vec3 nodeVar28;
	vec3 nodeVar29;
	vec3 nodeVar30;
	float nodeVar31;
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
	float nodeVar48;
	vec3 normalWorldGeometry;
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
	float nodeVar71;
	vec2 nodeVar72;
	vec2 nodeVar73;
	bool nodeVar74;
	vec2 nodeVar75;
	vec4 nodeVar76;
	vec3 nodeVar77;
	float nodeVar78;
	float nodeVar79;
	float nodeVar80;
	float nodeVar81;
	float nodeVar82;
	float nodeVar83;
	float nodeVar84;
	vec3 nodeVar85;
	float nodeVar86;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	nodeVar1 = nodeVarying6;
	float nodeConst1 = ( floor( ( ( nodeVarying7.x * 4096.0 ) + 0.5 ) ) / 4096.0 );
	nodeVar2 = ( ( vec2( nodeVar1.x, ( - nodeVar1.y ) ) / vec2( 6.0 ) ) + vec2( nodeConst1 ) );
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
	nodeVar9 = ( ( nodeVar1 / vec2( 19.0 ) ) + vec2( ( nodeConst1 * 7.0 ) ) );
	nodeVar11 = false;
	if ( nodeVar11 ) {
		nodeVar12 = nodeVar9;
		nodeVar10 = vec2( nodeVar12.x, 1.0 - nodeVar12.y );
	} else {
		nodeVar10 = nodeVar9;
	}
	nodeVar13 = texture( p_wear, nodeVar10 );
	nodeVar14 = nodeVar13;
	nodeVar15 = vec4( nodeVar14.xyz, max( ( ( nodeVar14.w - 0.25 ) / 0.75 ), 0.0 ) );
	nodeVar16 = vec3( 0.0, 0.0, 0.0 );
	if ( ( nodeVarying8.x > -5000.0 ) ) {
		nodeVar17 = vec3( 0.0, 0.0, 0.0 );
		vec3 nodeConst2 = ( nodeVarying8 + vec3( n_partStart, 0.0, 0.0 ) );
		if ( ( nodeConst2.x < -3000.0 ) ) {
			if ( ( nodeConst2.y > 0.0 ) ) {
				nodeVar18 = -0.96;
			} else {
				nodeVar18 = 0.96;
			}
			vec3 nodeConst3 = mix( nodeVarying9, normalize( vec3( 0.0, nodeVar18, 0.28 ) ), 0.12 );
			vec2 nodeConst4 = ( ( ( ( ( ( nodeConst2.yx - vec2( 0.0, -6000.0 ) ) + ( nodeConst3.yx * vec2( 1.6 ) ) ) - n_townAt ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
			nodeVar19 = nodeConst4;
			nodeVar21 = false;
			if ( nodeVar21 ) {
				nodeVar22 = nodeVar19;
				nodeVar20 = vec2( nodeVar22.x, 1.0 - nodeVar22.y );
			} else {
				nodeVar20 = nodeVar19;
			}
			nodeVar23 = textureLod( p_town, nodeVar20, 0.0 );
			nodeVar17 = ( ( nodeVar23.xyz * vec3( ( ( max( nodeConst3.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( nodeConst2.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		} else {
			nodeVar24 = vec3( 0.0, 0.0, 0.0 );
			nodeVar25 = floor( ( ( nodeConst2.x / 34.0 ) - 0.5 ) );
			float nodeConst5 = ( nodeVar25 + -1.0 );
			nodeVar26 = ( vec3( ( ( nodeConst5 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst2 );
			float nodeConst6 = fract( ( ( floor( ( nodeConst5 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst7 = ( ( nodeConst5 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst7 + ( step( nodeConst7, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar27 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst7 + ( step( nodeConst7, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar28 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst7 + ( step( nodeConst7, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar29 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst7 + ( step( nodeConst7, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
							nodeVar30 = n_tones[ 1 ].xyz;
						} else {
							nodeVar30 = n_tones[ 0 ].xyz;
						}
						nodeVar29 = nodeVar30;
					}
					nodeVar28 = nodeVar29;
				}
				nodeVar27 = nodeVar28;
			}
			if ( ( nodeConst2.y > 0.0 ) ) {
				nodeVar31 = -0.96;
			} else {
				nodeVar31 = 0.96;
			}
			vec3 nodeConst3 = mix( nodeVarying9, normalize( vec3( 0.0, nodeVar31, 0.28 ) ), 0.12 );
			float nodeConst8 = length( nodeVar26 );
			vec3 nodeConst9 = ( nodeVar26 / vec3( nodeConst8 ) );
			nodeVar24 = ( nodeVar24 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst6, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst6 ) ), nodeVar27, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst3, nodeConst9 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst9.z ) * ( 1.75 - ( nodeConst9.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst8 * nodeConst8 ) ) ) ) );
			float nodeConst10 = ( nodeVar25 + 0.0 );
			nodeVar32 = ( vec3( ( ( nodeConst10 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst2 );
			float nodeConst11 = fract( ( ( floor( ( nodeConst10 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst12 = ( ( nodeConst10 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst12 + ( step( nodeConst12, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar33 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst12 + ( step( nodeConst12, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar34 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst12 + ( step( nodeConst12, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar35 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst12 + ( step( nodeConst12, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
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
			float nodeConst13 = length( nodeVar32 );
			vec3 nodeConst14 = ( nodeVar32 / vec3( nodeConst13 ) );
			nodeVar24 = ( nodeVar24 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst11, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst11 ) ), nodeVar33, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst3, nodeConst14 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst14.z ) * ( 1.75 - ( nodeConst14.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst13 * nodeConst13 ) ) ) ) );
			float nodeConst15 = ( nodeVar25 + 1.0 );
			nodeVar37 = ( vec3( ( ( nodeConst15 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst2 );
			float nodeConst16 = fract( ( ( floor( ( nodeConst15 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst17 = ( ( nodeConst15 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst17 + ( step( nodeConst17, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar38 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst17 + ( step( nodeConst17, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar39 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst17 + ( step( nodeConst17, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar40 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst17 + ( step( nodeConst17, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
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
			float nodeConst18 = length( nodeVar37 );
			vec3 nodeConst19 = ( nodeVar37 / vec3( nodeConst18 ) );
			nodeVar24 = ( nodeVar24 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst16, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst16 ) ), nodeVar38, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst3, nodeConst19 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst19.z ) * ( 1.75 - ( nodeConst19.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst18 * nodeConst18 ) ) ) ) );
			float nodeConst20 = ( nodeVar25 + 2.0 );
			nodeVar42 = ( vec3( ( ( nodeConst20 + 0.5 ) * 34.0 ), ( n_side * 4.9 ), 9.2 ) - nodeConst2 );
			float nodeConst21 = fract( ( ( floor( ( nodeConst20 / 5.0 ) ) * 0.618 ) + 0.31 ) );
			float nodeConst22 = ( ( nodeConst20 + 0.5 ) * 34.0 );
			if ( ( ( nodeConst22 + ( step( nodeConst22, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 4 ].w ) ) {
				nodeVar43 = n_tones[ 4 ].xyz;
			} else {
				if ( ( ( nodeConst22 + ( step( nodeConst22, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 3 ].w ) ) {
					nodeVar44 = n_tones[ 3 ].xyz;
				} else {
					if ( ( ( nodeConst22 + ( step( nodeConst22, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 2 ].w ) ) {
						nodeVar45 = n_tones[ 2 ].xyz;
					} else {
						if ( ( ( nodeConst22 + ( step( nodeConst22, ( n_partStart - 1000.0 ) ) * 3400.0 ) ) > n_tones[ 1 ].w ) ) {
							nodeVar46 = n_tones[ 1 ].xyz;
						} else {
							nodeVar46 = n_tones[ 0 ].xyz;
						}
						nodeVar45 = nodeVar46;
					}
					nodeVar44 = nodeVar45;
				}
				nodeVar43 = nodeVar44;
			}
			float nodeConst23 = length( nodeVar42 );
			vec3 nodeConst24 = ( nodeVar42 / vec3( nodeConst23 ) );
			nodeVar24 = ( nodeVar24 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( nodeConst21, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, nodeConst21 ) ), nodeVar43, n_byPart ) * vec3( ( ( ( clamp( dot( nodeConst3, nodeConst24 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, nodeConst24.z ) * ( 1.75 - ( nodeConst24.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( nodeConst23 * nodeConst23 ) ) ) ) );
			vec2 nodeConst25 = vec2( ( -5.65 - nodeConst2.y ), ( 5.0 - nodeConst2.z ) );
			float nodeConst26 = max( length( nodeConst25 ), 0.18 );
			vec2 nodeConst27 = vec2( ( 5.65 - nodeConst2.y ), ( 5.0 - nodeConst2.z ) );
			float nodeConst28 = max( length( nodeConst27 ), 0.18 );
			float nodeConst29 = ( ( nodeConst2.x / 83.0 ) + -1.0 );
			vec2 nodeConst30 = vec2( ( -10.5 - nodeConst2.y ), ( 5.0 - nodeConst2.z ) );
			float nodeConst31 = dot( nodeConst30, nodeConst30 );
			float nodeConst32 = ( ( nodeConst2.x / 61.0 ) + 1.0 );
			vec2 nodeConst33 = vec2( ( 10.5 - nodeConst2.y ), ( 5.0 - nodeConst2.z ) );
			float nodeConst34 = dot( nodeConst33, nodeConst33 );
			nodeVar17 = ( mix( ( ( nodeVar24 * vec3( n_lamps ) ) * vec3( 1.9 ) ), ( n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( nodeConst3.yz, ( nodeConst25 / vec2( nodeConst26 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst26 ) * ( ( ( ( cos( ( nodeConst2.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst26 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( nodeConst3.yz, ( nodeConst27 / vec2( nodeConst28 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / nodeConst28 ) * ( ( ( ( cos( ( nodeConst2.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( n_travel * 0.4411764705882353 ) ) ) * exp( ( nodeConst28 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( nodeConst2.x - n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( n_tunnel.y - nodeConst2.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( nodeConst29, ( nodeConst29 + 2.1 ), ( nodeConst29 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeConst3.yz, ( nodeConst30 / vec2( max( sqrt( nodeConst31 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst31 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( nodeConst32, ( nodeConst32 + 2.1 ), ( nodeConst32 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( nodeConst3.yz, ( nodeConst33 / vec2( max( sqrt( nodeConst34 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( nodeConst34 * 0.02 ) + 1.0 ) ) ) ) ) * n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( nodeConst2.x - n_street.x ) ) * smoothstep( -12.0, 12.0, ( n_street.y - nodeConst2.x ) ) ), step( nodeConst2.x, ( n_partStart - 1000.0 ) ) ) ) ) );
		}
		nodeVar16 = nodeVar17;
	}
	nodeVar47 = ( ( ( vec3( 1.0, 0.72, 0.47 ) * vec3( ( ( exp( ( max( v_positionWorld.y, 0.0 ) * -0.06 ) ) * 0.24 ) + 0.012 ) ) ) + vec3( 0.016, 0.0155, 0.021 ) ) + nodeVar16 );
	float nodeConst35 = max( fwidth( nodeVar1.x ), 0.002 );
	float nodeConst36 = max( fwidth( nodeVar1.y ), 0.002 );
	if ( ( nodeVarying7.y > 1.5 ) ) {
		nodeVar48 = 0.35;
	} else {
		nodeVar48 = 0.0;
	}
	vec2 nodeConst37 = floor( ( nodeVar1 / vec2( 1.8, 0.9 ) ) );
	vec2 nodeConst38 = ( nodeVar1 - ( nodeConst37 * vec2( 1.8, 0.9 ) ) );
	normalWorldGeometry = normalize( v_normalWorldGeometry );
	float nodeConst39 = ( ( step( 7.5, nodeVarying7.y ) * step( nodeVarying7.y, 8.5 ) ) * step( normalWorldGeometry.y, -0.5 ) );
	vec3 nodeConst40 = mix( mix( ( mix( ( ( ( nodeVarying10 * vec3( ( ( ( nodeVar8.x * 0.35 ) + ( nodeVar15.y * 0.3 ) ) + 0.55 ) ) ) * vec3( ( 1.0 - ( smoothstep( 0.45, 1.0, ( ( nodeVar8.y * 0.5 ) + ( nodeVar15.z * 0.6 ) ) ) * ( fract( ( nodeConst1 * 17.0 ) ) * 0.55 ) ) ) ) ) * vec3( ( 1.0 - ( ( max( ( clamp( ( ( ( 0.006 - abs( ( mod( nodeVar1.x, 0.24 ) - 0.12 ) ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.006 * 2.0 ) / nodeConst35 ), 1.0 ) ), ( clamp( ( ( ( 0.004 - abs( ( mod( nodeVar1.y, 0.07 ) - 0.035 ) ) ) / nodeConst36 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.004 * 2.0 ) / nodeConst36 ), 1.0 ) ) ) * smoothstep( 0.05, 0.01, nodeConst36 ) ) * nodeVar48 ) ) ) ), ( ( vec3( 0.2, 0.205, 0.2 ) * vec3( ( ( mix( smoothstep( 0.3, 0.7, ( abs( ( fract( ( nodeVar1.y * 16.0 ) ) - 0.5 ) ) * 2.0 ) ), 0.5, smoothstep( 0.02, 0.06, nodeConst36 ) ) * 0.75 ) + 0.2 ) ) ) * vec3( ( ( nodeVar15.y * 0.6 ) + 0.4 ) ) ), ( step( 6.5, nodeVarying7.y ) * step( nodeVarying7.y, 7.5 ) ) ) * vec3( mix( 1.0, 0.62, ( step( 7.5, nodeVarying7.y ) * step( nodeVarying7.y, 8.5 ) ) ) ) ), ( ( ( vec3( 0.42, 0.41, 0.39 ) * vec3( ( ( fract( ( sin( ( ( ( nodeConst37.x * 7.1 ) + ( nodeConst37.y * 3.7 ) ) * 91.17 ) ) * 43758.5453 ) ) * 0.12 ) + 0.88 ) ) ) * vec3( ( ( nodeVar15.y * 0.25 ) + 0.8 ) ) ) * vec3( ( 1.0 - ( max( ( clamp( ( ( ( 0.008 - min( nodeConst38.x, ( vec2( 1.8, 0.9 ).x - nodeConst38.x ) ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.008 * 2.0 ) / nodeConst35 ), 1.0 ) ), ( clamp( ( ( ( 0.008 - min( nodeConst38.y, ( vec2( 1.8, 0.9 ).y - nodeConst38.y ) ) ) / nodeConst36 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.008 * 2.0 ) / nodeConst36 ), 1.0 ) ) ) * 0.7 ) ) ) ), nodeConst39 ), vec3( 0.6, 0.63, 0.68 ), ( smoothstep( 0.5, 0.9, normalWorldGeometry.y ) * n_snow ) );
	if ( ( nodeVarying7.y > 1.5 ) ) {
		nodeVar49 = 1.0;
	} else {
		nodeVar49 = 0.0;
	}
	float nodeConst41 = floor( ( nodeVar1.y / nodeVarying7.z ) );
	float nodeConst42 = ( nodeVar1.y - ( nodeConst41 * nodeVarying7.z ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar50 = 0.05;
	} else {
		if ( ( nodeVarying7.y > 2.5 ) ) {
			nodeVar51 = 0.5;
		} else {
			nodeVar51 = 0.95;
		}
		nodeVar50 = nodeVar51;
	}
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar52 = 0.3;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			nodeVar53 = 0.07;
		} else {
			if ( ( nodeVarying7.y < 2.5 ) ) {
				nodeVar54 = 0.85;
			} else {
				nodeVar54 = 0.1;
			}
			nodeVar53 = nodeVar54;
		}
		nodeVar52 = nodeVar53;
	}
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar55 = 5.6;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			nodeVar56 = ( 1.5 + ( fract( ( nodeConst1 * 31.0 ) ) * 1.6 ) );
		} else {
			if ( ( nodeVarying7.y < 2.5 ) ) {
				nodeVar57 = 3.2;
			} else {
				nodeVar57 = 1.7;
			}
			nodeVar56 = nodeVar57;
		}
		nodeVar55 = nodeVar56;
	}
	float nodeConst43 = ( nodeVarying7.w / max( floor( ( nodeVarying7.w / nodeVar55 ) ), 1.0 ) );
	float nodeConst44 = floor( ( nodeVar1.x / nodeConst43 ) );
	float nodeConst45 = ( nodeVar1.x - ( nodeConst44 * nodeConst43 ) );
	if ( ( nodeVarying7.y > 1.5 ) ) {
		nodeVar58 = 1.0;
	} else {
		nodeVar58 = 0.0;
	}
	float nodeConst46 = min( ( nodeConst45 - nodeVar52 ), ( ( nodeConst43 - nodeVar52 ) - nodeConst45 ) );
	vec3 nodeConst47 = ( CAMERA_POSITION_WORLD - v_positionWorld );
	vec3 nodeConst48 = ( nodeConst47 / vec3( length( nodeConst47 ) ) );
	float nodeConst49 = max( dot( nodeConst48, normalWorldGeometry ), 0.02 );
	vec2 nodeConst50 = ( vec2( dot( ( - nodeConst48 ), normalize( cross( vec3( 0.0, 1.0, 0.0 ), normalWorldGeometry ) ) ), ( - nodeConst48.y ) ) / vec2( nodeConst49 ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar60 = 0.0;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			nodeVar61 = 0.09;
		} else {
			nodeVar61 = 0.15;
		}
		nodeVar60 = nodeVar61;
	}
	float nodeConst51 = ( nodeVar60 * smoothstep( 0.12, 0.05, nodeConst35 ) );
	float nodeConst52 = ( nodeConst42 + ( nodeConst50.y * nodeConst51 ) );
	if ( ( nodeConst52 < nodeVar50 ) ) {
		nodeVar59 = 1.15;
	} else {
		if ( ( nodeVarying7.y < 0.5 ) ) {
			nodeVar63 = 0.75;
		} else {
			nodeVar63 = 0.55;
		}
		float nodeConst53 = ( nodeVarying7.z - nodeVar63 );
		if ( ( nodeConst52 > nodeConst53 ) ) {
			nodeVar62 = 0.3;
		} else {
			nodeVar62 = 0.6;
		}
		nodeVar59 = nodeVar62;
	}
	vec3 nodeConst54 = ( ( - nodeConst48 ) + ( normalWorldGeometry * vec3( ( nodeConst49 * 2.0 ) ) ) );
	float nodeConst55 = ( atan( nodeConst54.x, nodeConst54.z ) * 70.0 );
	float nodeConst56 = ( nodeConst54.y * 95.0 );
	float nodeConst57 = fract( ( sin( dot( vec2( floor( nodeConst55 ), floor( nodeConst56 ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
	float nodeConst58 = fract( ( sin( dot( vec2( ( nodeConst44 + ( nodeConst1 * 91.0 ) ), ( nodeConst41 + ( nodeConst1 * 53.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
	float nodeConst59 = fract( ( nodeConst58 * 97.3 ) );
	vec3 nodeConst60 = ( ( ( mix( vec3( 0.016, 0.018, 0.026 ), vec3( 0.075, 0.053, 0.04 ), smoothstep( 0.35, -0.2, nodeConst54.y ) ) + ( ( ( vec3( ( ( ( ( step( 0.86, nodeConst57 ) * smoothstep( 0.5, 0.3, abs( ( fract( nodeConst55 ) - 0.5 ) ) ) ) * smoothstep( 0.5, 0.25, abs( ( fract( nodeConst56 ) - 0.5 ) ) ) ) * smoothstep( 0.42, 0.1, nodeConst54.y ) ) * smoothstep( 0.4, 0.05, nodeConst35 ) ) ) * vec3( 1.0, 0.85, 0.62 ) ) * vec3( ( ( nodeConst57 - 0.86 ) * 0.9 ) ) ) * vec3( 0.0 ) ) ) * vec3( ( ( xpow( ( 1.0 - nodeConst49 ), 3.0 ) * 1.6 ) + 0.35 ) ) ) * vec3( ( ( nodeConst59 * 0.7 ) + 0.6 ) ) );
	float nodeConst61 = ( step( 0.5, nodeVarying7.y ) * step( nodeVarying7.y, 1.5 ) );
	float nodeConst62 = ( nodeConst45 + ( nodeConst50.x * nodeConst51 ) );
	float nodeConst63 = fract( ( nodeConst58 * 531.7 ) );
	float nodeConst64 = ( ( nodeConst62 * ( ( nodeConst63 * 16.0 ) + 26.0 ) ) + ( sin( ( ( nodeConst62 * 5.0 ) + ( nodeConst58 * 20.0 ) ) ) * 1.8 ) );
	float nodeConst65 = mix( 0.7, ( ( ( xpow( abs( sin( nodeConst64 ) ), 0.7 ) * 0.55 ) + 0.38 ) + ( sin( ( nodeConst64 * 2.7 ) ) * 0.06 ) ), smoothstep( 0.05, 0.015, nodeConst35 ) );
	vec3 nodeConst66 = ( mix( mix( mix( vec3( 0.56, 0.47, 0.35 ), vec3( 0.4, 0.45, 0.4 ), step( 0.45, nodeConst59 ) ), mix( vec3( 0.5, 0.33, 0.25 ), vec3( 0.34, 0.4, 0.5 ), step( 0.86, nodeConst59 ) ), step( 0.72, nodeConst59 ) ), vec3( 0.55, 0.55, 0.52 ), nodeConst61 ) * vec3( mix( nodeConst65, mix( 0.72, ( ( smoothstep( 0.12, 0.4, fract( ( nodeConst52 * 14.0 ) ) ) * 0.5 ) + 0.42 ), smoothstep( 0.03, 0.01, nodeConst36 ) ), nodeConst61 ) ) );
	if ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) ) {
		if ( ( nodeVarying7.y < 0.5 ) ) {
			nodeVar65 = 0.75;
		} else {
			nodeVar65 = 0.55;
		}
		float nodeConst53 = ( nodeVarying7.z - nodeVar65 );
		nodeVar64 = step( ( nodeConst53 - ( ( ( fract( ( nodeConst58 * 977.0 ) ) * 1.5 ) * step( 0.35, nodeConst63 ) ) * ( nodeConst53 - nodeVar50 ) ) ), nodeConst42 );
	} else {
		nodeVar64 = ( step( 0.35, nodeConst63 ) * ( 1.0 - ( step( abs( ( nodeConst45 - ( nodeConst43 * fract( ( nodeConst58 * 613.0 ) ) ) ) ), 0.35 ) * step( 0.7, nodeConst59 ) ) ) );
	}
	if ( ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( ( nodeVarying7.y > 2.5 ) && ( nodeConst1 < 0.5 ) ) ) ) {
		bool nodeConst67 = ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( nodeVarying7.y > 2.5 ) );
		if ( nodeConst67 ) {
			nodeVar67 = fract( ( sin( dot( vec2( ( floor( ( nodeVar1.x / 6.0 ) ) + ( nodeConst1 * 91.0 ) ), ( nodeConst41 + ( nodeConst1 * 53.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
		} else {
			nodeVar67 = nodeConst58;
		}
		nodeVar66 = step( 0.7, nodeVar67 );
	} else {
		bool nodeConst67 = ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( nodeVarying7.y > 2.5 ) );
		if ( nodeConst67 ) {
			nodeVar68 = fract( ( sin( dot( vec2( ( floor( ( nodeVar1.x / 6.0 ) ) + ( nodeConst1 * 91.0 ) ), ( nodeConst41 + ( nodeConst1 * 53.0 ) ) ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ) );
		} else {
			nodeVar68 = nodeConst58;
		}
		nodeVar66 = ( step( 0.55, fract( ( nodeVar68 * 13.7 ) ) ) + 2.0 );
	}
	bool nodeConst67 = ( ( ( nodeVarying7.y > 0.5 ) && ( nodeVarying7.y < 1.5 ) ) || ( nodeVarying7.y > 2.5 ) );
	if ( nodeConst67 ) {
		nodeVar69 = mod( ( nodeVar1.x + ( nodeConst50.x * nodeConst51 ) ), 6.0 );
	} else {
		nodeVar69 = ( nodeConst62 + ( nodeConst63 * max( ( 6.0 - nodeConst43 ), 0.0 ) ) );
	}
	vec2 nodeConst68 = vec2( nodeVar69, max( ( nodeConst52 - 0.05 ), 0.01 ) );
	if ( ( nodeConst50.x > 0.0 ) ) {
		nodeVar70 = ( 6.0 - nodeConst68.x );
	} else {
		nodeVar70 = nodeConst68.x;
	}
	float nodeConst69 = ( nodeVar70 / max( abs( nodeConst50.x ), 0.001 ) );
	if ( ( nodeConst50.y > 0.0 ) ) {
		float nodeConst70 = ( nodeVarying7.z - 0.15 );
		nodeVar71 = ( nodeConst70 - nodeConst68.y );
	} else {
		nodeVar71 = nodeConst68.y;
	}
	float nodeConst71 = ( nodeVar71 / max( abs( nodeConst50.y ), 0.001 ) );
	float nodeConst72 = min( min( nodeConst69, nodeConst71 ), 5.0 );
	vec2 nodeConst73 = ( nodeConst68 + ( nodeConst50 * vec2( nodeConst72 ) ) );
	float nodeConst74 = ( 6.0 / ( nodeConst72 + 6.0 ) );
	float nodeConst70 = ( nodeVarying7.z - 0.15 );
	vec2 nodeConst75 = ( ( vec2( mod( nodeVar66, 2.0 ), floor( ( nodeVar66 / 2.0 ) ) ) + clamp( vec2( ( ( ( ( nodeConst73.x / 6.0 ) - 0.5 ) * nodeConst74 ) + 0.5 ), ( ( - ( ( ( nodeConst73.y / nodeConst70 ) - 0.5 ) * nodeConst74 ) ) + 0.5 ) ), vec2( 0.005 ), vec2( 0.995 ) ) ) / vec2( 2.0 ) );
	nodeVar72 = nodeConst75;
	nodeVar74 = false;
	if ( nodeVar74 ) {
		nodeVar75 = nodeVar72;
		nodeVar73 = vec2( nodeVar75.x, 1.0 - nodeVar75.y );
	} else {
		nodeVar73 = nodeVar72;
	}
	vec2 nodeConst76 = ( nodeVar1 / vec2( 6.0, nodeConst70 ) );
	float nodeConst77 = ( ( nodeConst74 * ( ( ( step( nodeConst71, min( nodeConst69, 5.0 ) ) * step( nodeConst50.y, 0.0 ) ) * 11.0 ) + 1.0 ) ) / 2.0 );
	nodeVar76 = textureGrad( p_inside, nodeVar73, ( dFdx( nodeConst76 ) * vec2( nodeConst77 ) ), ( dFdy( nodeConst76 ) * vec2( nodeConst77 ) ) );
	float nodeConst78 = ( ( exp( ( xpow( length( ( vec2( nodeConst62, nodeConst52 ) - vec2( ( nodeConst43 * ( ( nodeConst63 * 0.5 ) + 0.25 ) ), ( nodeVarying7.z - 0.7 ) ) ) ), 1.5 ) * -0.42 ) ) * 1.15 ) + 0.2 );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar77 = mix( vec3( 1.0, 0.7, 0.4 ), vec3( 1.0, 0.86, 0.68 ), nodeConst59 );
	} else {
		nodeVar77 = mix( vec3( 0.86, 0.95, 1.0 ), vec3( 1.0, 0.9, 0.74 ), step( 0.62, nodeConst59 ) );
	}
	vec3 nodeConst79 = ( ( mix( mix( nodeVar76.xyz, ( mix( ( ( nodeConst66 * vec3( nodeConst78 ) ) * vec3( 1.05 ) ), mix( ( nodeVar76.xyz * vec3( 0.8 ) ), ( ( vec3( 0.5, 0.5, 0.47 ) * vec3( nodeConst65 ) ) * vec3( nodeConst78 ) ), 0.62 ), ( step( 0.62, nodeConst63 ) * ( 1.0 - nodeConst61 ) ) ) * nodeVar77 ), nodeVar64 ), ( vec3( 0.36, 0.34, 0.3 ) * nodeVar77 ), smoothstep( 0.35, 1.2, nodeConst35 ) ) * vec3( ( ( xpow( fract( ( nodeConst58 * 389.0 ) ), 2.4 ) * 2.7 ) + 0.14 ) ) ) * vec3( 1.1 ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar78 = 0.42;
	} else {
		if ( ( nodeVarying7.y < 1.5 ) ) {
			float nodeConst80 = fract( ( sin( ( ( nodeConst41 + ( nodeConst1 * 211.0 ) ) * 91.17 ) ) * 43758.5453 ) );
			if ( ( nodeConst80 > 0.72 ) ) {
				nodeVar80 = 0.8;
			} else {
				nodeVar80 = 0.1;
			}
			nodeVar79 = nodeVar80;
		} else {
			if ( ( nodeVarying7.y < 2.5 ) ) {
				nodeVar81 = 0.3;
			} else {
				float nodeConst80 = fract( ( sin( ( ( nodeConst41 + ( nodeConst1 * 211.0 ) ) * 91.17 ) ) * 43758.5453 ) );
				if ( ( nodeConst80 > 0.6 ) ) {
					nodeVar82 = 0.7;
				} else {
					nodeVar82 = 0.12;
				}
				nodeVar81 = nodeVar82;
			}
			nodeVar79 = nodeVar81;
		}
		nodeVar78 = nodeVar79;
	}
	float nodeConst81 = step( nodeConst58, nodeVar78 );
	float nodeConst82 = min( ( nodeConst62 - nodeVar52 ), ( ( nodeConst43 - nodeVar52 ) - nodeConst62 ) );
	if ( ( nodeVarying7.y < 0.5 ) ) {
		nodeVar83 = 0.75;
	} else {
		nodeVar83 = 0.55;
	}
	float nodeConst53 = ( nodeVarying7.z - nodeVar83 );
	float nodeConst83 = min( ( nodeConst52 - nodeVar50 ), ( nodeConst53 - nodeConst52 ) );
	if ( ( nodeVarying7.y < 2.5 ) ) {
		nodeVar84 = 0.0;
	} else {
		nodeVar84 = 9.0;
	}
	vec3 nodeConst84 = mix( ( mix( ( nodeConst60 + ( ( ( nodeConst66 * nodeVar47 ) * vec3( nodeVar64 ) ) * vec3( 0.34 ) ) ), nodeConst79, ( nodeConst81 * 0.94 ) ) + ( nodeConst60 * vec3( 0.4 ) ) ), ( ( mix( vec3( 0.3, 0.3, 0.29 ), vec3( 0.09, 0.08, 0.07 ), step( 0.5, fract( ( nodeConst1 * 63.0 ) ) ) ) * nodeVar47 ) + ( ( nodeConst79 * vec3( nodeConst81 ) ) * vec3( 0.06 ) ) ), ( ( 1.0 - smoothstep( 0.035, 0.05, min( min( nodeConst82, nodeConst83 ), ( abs( ( nodeConst62 - ( nodeConst43 * 0.5 ) ) ) + nodeVar84 ) ) ) ) * 0.94 ) );
	float nodeConst85 = step( 6.5, nodeVarying7.y );
	float nodeConst86 = ( ( clamp( ( ( nodeConst46 / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * clamp( ( ( min( ( nodeConst42 - nodeVar50 ), ( nodeConst53 - nodeConst42 ) ) / nodeConst36 ) + 0.5 ), 0.0, 1.0 ) ) * ( 1.0 - nodeConst85 ) );
	float nodeConst87 = ( ( ( ( exp( ( xpow( ( nodeConst45 - ( nodeConst43 * 0.5 ) ), 2.0 ) * -0.32 ) ) * smoothstep( 0.2, 2.5, nodeConst42 ) ) * step( 0.12, nodeConst59 ) ) * 0.5 ) + 0.02 );
	if ( ( fract( ( nodeConst1 * 77.0 ) ) > 0.5 ) ) {
		nodeVar85 = vec3( 0.86, 0.95, 0.9 );
	} else {
		nodeVar85 = vec3( 1.0, 0.8, 0.55 );
	}
	if ( ( fract( ( nodeConst1 * 41.0 ) ) > 0.55 ) ) {
		nodeVar86 = mix( ( clamp( ( ( ( 0.016 - abs( ( mod( nodeConst45, 0.13 ) - 0.065 ) ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.016 * 2.0 ) / nodeConst35 ), 1.0 ) ), 0.3, smoothstep( 0.04, 0.12, nodeConst35 ) );
	} else {
		nodeVar86 = 1.0;
	}
	float nodeConst88 = length( ( nodeConst38 - ( vec2( 1.8, 0.9 ) * vec2( 0.5 ) ) ) );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), mix( mix( mix( mix( ( ( ( nodeConst40 * nodeVar47 ) * vec3( ( ( ( ( ( ( nodeVar49 * step( nodeVarying7.y, 2.5 ) ) * ( clamp( ( ( ( 0.035 - abs( ( ( nodeConst42 - nodeVar50 ) + 0.035 ) ) ) / nodeConst36 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.035 * 2.0 ) / nodeConst36 ), 1.0 ) ) ) * step( ( nodeVar52 - 0.06 ), min( nodeConst45, ( nodeConst43 - nodeConst45 ) ) ) ) * smoothstep( 0.1, 0.04, nodeConst36 ) ) * 0.45 ) + 1.0 ) ) ) * vec3( ( ( ( ( ( ( ( nodeVar58 * step( nodeVarying7.y, 2.5 ) ) * smoothstep( 0.75, 0.0, ( ( nodeVar50 - 0.07 ) - nodeConst42 ) ) ) * step( nodeConst42, ( nodeVar50 - 0.07 ) ) ) * smoothstep( 0.1, 0.0, abs( nodeConst46 ) ) ) * ( ( nodeVar15.x * 0.6 ) + 0.25 ) ) * -0.55 ) + 1.0 ) ) ), mix( ( ( nodeConst40 * nodeVar47 ) * vec3( nodeVar59 ) ), nodeConst84, ( clamp( ( ( nodeConst82 / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * clamp( ( ( nodeConst83 / nodeConst36 ) + 0.5 ), 0.0, 1.0 ) ) ), nodeConst86 ), mix( mix( mix( ( ( vec3( 0.3, 0.29, 0.27 ) * vec3( nodeConst87 ) ) * nodeVar85 ), ( nodeConst84 * vec3( 0.8 ) ), ( ( nodeConst86 * 0.55 ) * step( 0.62, nodeConst63 ) ) ), ( ( vec3( 0.1, 0.09, 0.09 ) * vec3( nodeConst87 ) ) * nodeVar85 ), ( ( clamp( ( ( ( 0.45 - abs( ( nodeConst45 - ( nodeConst43 * 0.24 ) ) ) ) / nodeConst35 ) + 0.5 ), 0.0, 1.0 ) * min( ( ( 0.45 * 2.0 ) / nodeConst35 ), 1.0 ) ) * step( nodeConst42, 2.1 ) ) ), ( ( nodeConst40 * nodeVar47 ) + ( ( nodeConst40 * vec3( nodeConst87 ) ) * vec3( 0.05 ) ) ), max( ( ( step( nodeConst42, 1.15 ) * step( 0.12, nodeConst42 ) ) * nodeVar86 ), step( ( nodeVarying7.z - 0.28 ), nodeConst42 ) ) ), ( step( nodeVarying7.y, 0.5 ) * ( 1.0 - nodeConst85 ) ) ), ( ( nodeConst40 * nodeVar47 ) + ( ( ( vec3( 1.0, 0.9, 0.75 ) * vec3( ( ( smoothstep( 0.11, ( 0.09 - max( nodeConst35, nodeConst36 ) ), nodeConst88 ) * 5.0 ) + ( exp( ( nodeConst88 * -3.2 ) ) * 0.1 ) ) ) ) * vec3( ( step( abs( ( mod( nodeConst37.x, 3.0 ) - 1.0 ) ), 0.5 ) * step( abs( ( mod( nodeConst37.y, 5.0 ) - 2.0 ) ), 0.5 ) ) ) ) * vec3( nodeConst39 ) ) ), nodeConst85 ), ( ( mix( vec3( 0.05, 0.05, 0.052 ), vec3( 0.6, 0.63, 0.68 ), n_snow ) * ( nodeVar47 + vec3( 0.012 ) ) ) * vec3( ( nodeVar15.y + 0.4 ) ) ), step( 8.5, nodeVarying7.y ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

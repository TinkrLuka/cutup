// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// crowd.MeshBasicNodeMaterial.6, crowd.MeshBasicNodeMaterial.7
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back;
global uniform samplerCube car_env : filter_linear_mipmap;
global uniform vec4 car_n_beacon;
global uniform int car_n_count;
global uniform float car_n_mirrored;
global uniform vec3 car_n_neon;
global uniform vec2 car_n_street;
global uniform float car_n_travel;
global uniform vec3 car_n_tube;
global uniform vec2 car_n_tunnel;
global uniform sampler2D car_numbers : filter_nearest;
global uniform sampler2D car_rides : filter_nearest;
uniform float m_opacity;
uniform sampler2D u0 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u1 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u10 : filter_linear, repeat_disable;
uniform sampler2D u2 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2DArray u3 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec4 u4[13];
uniform sampler2DArray u5 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec4 u6[13];
uniform vec4 u7[13];
uniform sampler2D u8 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u9 : filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 v_positionWorld;
varying vec3 v_normalViewGeometry;
varying float vy0;
varying vec2 vy1;
varying vec3 vy2;
varying vec3 vy3;
varying flat vec4 v_ride;
varying flat vec4 v_spot;
varying flat vec4 v_tint;
void vertex() {
	vec3 position = VERTEX;
	vec3 normal = NORMAL;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;
	vec3 a0;
	mat4 modelViewMatrix;

	{ int i = int( INSTANCE_CUSTOM.x + 0.5 ); v_ride = texelFetch( car_rides, ivec2( i, 0 ), 0 ); v_spot = texelFetch( car_rides, ivec2( i, 1 ), 0 ); v_tint = texelFetch( car_rides, ivec2( i, 2 ), 0 ); }

	positionLocal = position;
	normalLocal = normal;

	if ( ( ( ( CUSTOM1.xyz.z > -0.5 ) && ( CUSTOM1.xyz.z < 2.5 ) ) && ( abs( ( CUSTOM1.xyz.z - floor( ( v_tint.w / 1024.0 ) ) ) ) > 0.5 ) ) ) {

		a0 = vec3( 0.0, 0.5, 0.0 );

	} else {

		a0 = positionLocal;

	}

	positionLocal = a0;
	vy1 = UV;
	vy0 = CUSTOM1.xyz.z;
	vy2 = CUSTOM1.xyz;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( transpose( inverse( mat3( MODEL_MATRIX ) ) ) * normalLocal ), 0.0 ) ).xyz );
	vy3 = position;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	VERTEX = positionLocal;
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	vec2 a1;
	vec2 a2;
	bool a3;
	vec2 a4;
	vec4 a5;
	vec3 a6;
	vec2 a7;
	vec2 a8;
	bool a9;
	vec2 a10;
	vec4 a11;
	vec3 a12;
	vec2 a13;
	vec2 a14;
	bool a15;
	vec2 a16;
	vec4 a17;
	vec3 a18;
	float a19;
	vec3 a20;
	float a21;
	vec2 a22;
	vec2 a23;
	bool a24;
	vec2 a25;
	vec4 a26;
	vec4 a27;
	vec2 a28;
	vec2 a29;
	bool a30;
	vec2 a31;
	vec4 a32;
	vec2 a33;
	vec2 a34;
	bool a35;
	vec2 a36;
	vec4 a37;
	vec3 a38;
	vec3 a39;
	vec3 normalViewGeometry;
	vec3 normalView;
	vec3 normalWorld;
	vec3 a40;
	vec2 a41;
	vec2 a42;
	bool a43;
	vec2 a44;
	vec4 a45;
	vec4 a46;
	float a47;
	float a48;
	float a49;
	vec3 a50;
	vec2 a51;
	vec2 a52;
	bool a53;
	vec2 a54;
	vec4 a55;
	vec3 a56;
	float a57;
	vec3 a58;
	vec3 a59;
	vec3 a60;
	vec3 a61;
	vec3 a62;
	vec3 a63;
	vec3 a64;
	vec3 a65;
	vec3 a66;
	vec3 a67;
	vec3 a68;
	vec3 a69;
	vec3 a70;
	vec3 a71;
	vec3 a72;
	vec3 a73;
	vec3 a74;
	vec3 a75;
	vec3 a76;
	vec3 a77;
	vec3 a78;
	float a79;
	vec4 a80;
	vec2 a81;
	float a82;
	vec2 a83;
	vec4 a84;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	a1 = vy1;
	a3 = false;

	if ( a3 ) {

		a4 = a1;
		a2 = vec2( a4.x, 1.0 - a4.y );

	} else {

		a2 = a1;

	}

	a5 = texture( u0, a2 );
	a6 = a5.xyz;
	a7 = vy1;
	a9 = false;

	if ( a9 ) {

		a10 = a7;
		a8 = vec2( a10.x, 1.0 - a10.y );

	} else {

		a8 = a7;

	}

	a11 = texture( u1, a8 );
	a12 = a11.xyz;
	a13 = vy1;
	a15 = false;

	if ( a15 ) {

		a16 = a13;
		a14 = vec2( a16.x, 1.0 - a16.y );

	} else {

		a14 = a13;

	}

	a17 = texture( u2, a14 );
	a18 = a17.xyz;
	a19 = 0.0;
	a20 = v_tint.xyz;
	a19 = a12.z;
	a18 = ( a18 * vec3( mix( 0.42, 1.0, ( smoothstep( 0.02, 0.08, a18.x ) * step( a18.y, ( a18.x * 0.35 ) ) ) ) ) );
	a12.z = ( smoothstep( 0.02, 0.08, a18.x ) * step( a18.y, ( a18.x * 0.35 ) ) );
	a21 = vy0;
	a22 = vy2.xy;
	a24 = false;

	if ( a24 ) {

		a25 = a22;
		a23 = vec2( a25.x, 1.0 - a25.y );

	} else {

		a23 = a22;

	}

	int c0 = int( mod( floor( ( v_tint.w / 32.0 ) ), 32.0 ) );
	a26 = texture( u3, vec3( a23, int( ( u4[ c0 ].xy.y + 0.5 ) ) ) );
	float c1 = ( step( 5.5, a21 ) * step( a21, 6.5 ) );
	a27 = ( a26 * vec4( ( 1.0 - c1 ) ) );
	a28 = vy1;
	a30 = false;

	if ( a30 ) {

		a31 = a28;
		a29 = vec2( a31.x, 1.0 - a31.y );

	} else {

		a29 = a28;

	}

	a32 = texture( u5, vec3( a29, int( ( u4[ c0 ].xy.x + 0.5 ) ) ) );
	vec2 c2 = smoothstep( vec2( 0.35 ), vec2( 0.65 ), a32.xy );
	a20 = mix( mix( a20, u6[ c0 ].xyz, c2.x ), u7[ c0 ].xyz, c2.y );
	a20 = ( ( a20 * vec3( ( 1.0 - a27.w ) ) ) + a27.xyz );
	a18 = ( a18 * mix( vec3( 1.0, 1.0, 1.0 ), a20, a12.x ) );
	a18 = ( a18 * vec3( ( 1.0 - ( ( step( -0.5, a21 ) * step( a21, 2.5 ) ) * 0.86 ) ) ) );
	float c3 = mod( v_tint.w, 32.0 );
	a33 = ( ( vec2( mod( c3, 8.0 ), floor( ( c3 / 8.0 ) ) ) + ( ( vy2.xy * vec2( 0.97 ) ) + vec2( 0.015 ) ) ) / vec2( 8.0, 4.0 ) );
	a35 = false;

	if ( a35 ) {

		a36 = a33;
		a34 = vec2( a36.x, 1.0 - a36.y );

	} else {

		a34 = a33;

	}

	a37 = texture( u8, a34 );
	float c4 = ( step( 6.5, a21 ) * step( a21, 7.5 ) );
	a6 = mix( mix( a6, a37.xyz, c1 ), vec3( 0.0022, 0.0028, 0.003 ), c4 );
	a12 = mix( mix( a12, vec3( 0.0, 0.25, 0.0 ), c1 ), vec3( 0.0, 1.0, 0.0 ), c4 );
	a18 = mix( mix( a18, ( a37.xyz * vec3( 0.012 ) ), c1 ), vec3( 0.0, 0.0, 0.0 ), c4 );
	a19 = ( a19 * ( 1.0 - max( c1, c4 ) ) );
	a12.y = ( a12.y * ( 1.0 - ( ( step( 4.5, a21 ) * step( a21, 5.5 ) ) * 0.7 ) ) );
	vec3 c5 = ( v_positionWorld - v_spot.xyz );
	vec3 c6 = vec3( sin( v_ride.z ), 0.0, ( - cos( v_ride.z ) ) );
	vec3 c7 = vec3( cos( v_ride.z ), 0.0, sin( v_ride.z ) );
	a38 = vec3( ( v_ride.x + dot( c5, c6 ) ), ( v_ride.y + dot( c5, c7 ) ), c5.y );
	normalViewGeometry = normalize( v_normalViewGeometry );
	normalView = normalViewGeometry;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c8 = normalize( normalWorld );
	vec3 c9 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );

	if ( ( dot( c8, c9 ) > 0.0 ) ) {

		a39 = ( - c8 );

	} else {

		a39 = c8;

	}

	a40 = vec3( dot( a39, c6 ), dot( a39, c7 ), a39.y );
	a41 = ( ( a38.xz + v_spot.xz ) / vec2( 3.0 ) );
	a43 = false;

	if ( a43 ) {

		a44 = a41;
		a42 = vec2( a44.x, 1.0 - a44.y );

	} else {

		a42 = a41;

	}

	a45 = texture( u9, a42 );
	a46 = a45;
	float c10 = ( vy3.x / 1.0 );
	a47 = ( max( 0.0, ( smoothstep( 0.03, 0.2, a18.x ) * ( 1.0 - a12.z ) ) ) * smoothstep( 0.36, 0.38, abs( c10 ) ) );
	a47 = max( a47, ( ( ( ( step( 0.23, a6.x ) * step( 0.06, a6.y ) ) * step( a6.y, 0.25 ) ) * step( a6.z, 0.03 ) ) * ( 1.0 - a12.x ) ) );

	if ( ( ( v_spot.w > 1.5 ) || ( ( v_spot.w * c10 ) > 0.01 ) ) ) {

		a48 = 1.0;

	} else {

		a48 = 0.0;

	}

	a49 = ( a47 * a48 );
	a18 = mix( a18, ( vec3( 1.0, 0.36, 0.02 ) * vec3( 0.55 ) ), a49 );
	a12 = ( a12 * vec3( 1.0, 1.0, ( 1.0 - a49 ) ) );
	float c11 = ( ( ( smoothstep( 0.75, 0.15, c5.y ) * 0.5 ) + 0.1 ) * ( ( vec4( a46.xyz, max( ( ( a46.w - 0.25 ) / 0.75 ), 0.0 ) ).w * 0.7 ) + 0.4 ) );
	a50 = vec3( 0.0, 0.0, 0.0 );

	if ( false ) {

		vec2 c12 = ( ( ( ( ( ( a38.yx - vec2( 0.0, -6000.0 ) ) + ( a40.yx * vec2( 1.6 ) ) ) - vec2( 0.0 ) ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		a51 = c12;
		a53 = false;

		if ( a53 ) {

			a54 = a51;
			a52 = vec2( a54.x, 1.0 - a54.y );

		} else {

			a52 = a51;

		}

		a55 = textureLod( u10, a52, 0.0 );
		a50 = ( ( a55.xyz * vec3( ( ( max( a40.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( a38.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		

	} else {

		a56 = vec3( 0.0, 0.0, 0.0 );
		a57 = floor( ( ( a38.x / 34.0 ) - 0.5 ) );
		float c13 = ( a57 + -1.0 );
		a58 = ( vec3( ( ( c13 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c14 = fract( ( ( floor( ( c13 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c15 = ( ( c13 + 0.5 ) * 34.0 );

		if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a59 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a60 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a61 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a62 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a62 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a61 = a62;

				}

				a60 = a61;

			}

			a59 = a60;

		}

		float c16 = length( a58 );
		vec3 c17 = ( a58 / vec3( c16 ) );
		a56 = ( a56 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c14, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c14 ) ), a59, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c17 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c17.z ) * ( 1.75 - ( c17.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c16 * c16 ) ) ) ) );
		float c18 = ( a57 + 0.0 );
		a63 = ( vec3( ( ( c18 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c19 = fract( ( ( floor( ( c18 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c20 = ( ( c18 + 0.5 ) * 34.0 );

		if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a64 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a65 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a66 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a67 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a67 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a66 = a67;

				}

				a65 = a66;

			}

			a64 = a65;

		}

		float c21 = length( a63 );
		vec3 c22 = ( a63 / vec3( c21 ) );
		a56 = ( a56 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c19, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c19 ) ), a64, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c22 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c22.z ) * ( 1.75 - ( c22.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c21 * c21 ) ) ) ) );
		float c23 = ( a57 + 1.0 );
		a68 = ( vec3( ( ( c23 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c24 = fract( ( ( floor( ( c23 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c25 = ( ( c23 + 0.5 ) * 34.0 );

		if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a69 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a70 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a71 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a72 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a72 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a71 = a72;

				}

				a70 = a71;

			}

			a69 = a70;

		}

		float c26 = length( a68 );
		vec3 c27 = ( a68 / vec3( c26 ) );
		a56 = ( a56 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c24, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c24 ) ), a69, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c27 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c27.z ) * ( 1.75 - ( c27.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c26 * c26 ) ) ) ) );
		float c28 = ( a57 + 2.0 );
		a73 = ( vec3( ( ( c28 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c29 = fract( ( ( floor( ( c28 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c30 = ( ( c28 + 0.5 ) * 34.0 );

		if ( ( ( c30 + ( step( c30, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a74 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c30 + ( step( c30, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a75 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c30 + ( step( c30, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a76 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c30 + ( step( c30, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a77 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a77 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a76 = a77;

				}

				a75 = a76;

			}

			a74 = a75;

		}

		float c31 = length( a73 );
		vec3 c32 = ( a73 / vec3( c31 ) );
		a56 = ( a56 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c29, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c29 ) ), a74, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c32 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c32.z ) * ( 1.75 - ( c32.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c31 * c31 ) ) ) ) );
		vec2 c33 = vec2( ( -5.65 - a38.y ), ( 5.0 - a38.z ) );
		float c34 = max( length( c33 ), 0.18 );
		vec2 c35 = vec2( ( 5.65 - a38.y ), ( 5.0 - a38.z ) );
		float c36 = max( length( c35 ), 0.18 );
		float c37 = ( ( a38.x / 83.0 ) + -1.0 );
		vec2 c38 = vec2( ( -10.5 - a38.y ), ( 5.0 - a38.z ) );
		float c39 = dot( c38, c38 );
		float c40 = ( ( a38.x / 61.0 ) + 1.0 );
		vec2 c41 = vec2( ( 10.5 - a38.y ), ( 5.0 - a38.z ) );
		float c42 = dot( c41, c41 );
		a50 = ( mix( ( ( a56 * vec3( 1.0 ) ) * vec3( 1.9 ) ), ( car_n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( a40.yz, ( c33 / vec2( c34 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c34 ) * ( ( ( ( cos( ( a38.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c34 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( a40.yz, ( c35 / vec2( c36 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c36 ) * ( ( ( ( cos( ( a38.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c36 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( a38.x - car_n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( car_n_tunnel.y - a38.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( c37, ( c37 + 2.1 ), ( c37 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a40.yz, ( c38 / vec2( max( sqrt( c39 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c39 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( c40, ( c40 + 2.1 ), ( c40 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a40.yz, ( c41 / vec2( max( sqrt( c42 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c42 * 0.02 ) + 1.0 ) ) ) ) ) * car_n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( a38.x - car_n_street.x ) ) * smoothstep( -12.0, 12.0, ( car_n_street.y - a38.x ) ) ), step( a38.x, ( 0.0 - 1000.0 ) ) ) ) ) );
		

	}

	a78 = vec3( 0.0, 0.0, 0.0 );
	a79 = 1.0;

	for ( int i = 0; i < car_n_count; i ++ ) {

		a80 = texelFetch( car_numbers, ivec2( int( ( i + 0 ) ), 3 ), 0 );
		float c43 = ( a38.y - a80.y );
		float c44 = cos( a80.z );
		float c45 = ( a38.x - a80.x );
		float c46 = sin( a80.z );
		a81 = vec2( ( ( c43 * c44 ) - ( c45 * c46 ) ), ( ( c45 * c44 ) + ( c43 * c46 ) ) );

		if ( ( ( ( a81.y > -14.0 ) && ( a81.y < 75.0 ) ) && ( abs( a81.x ) < 24.0 ) ) ) {

			vec2 c47 = ( abs( a81 ) - ( texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).yx - vec2( 0.1 ) ) );
			a79 = ( a79 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( c47, 0.0 ) ) + min( max( c47.x, c47.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, a38.z ) ) );
			a82 = ( a81.y - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a78 = ( a78 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - pow( ( a81.x / ( ( a82 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - pow( ( ( a81.x - ( a82 * 0.05 ) ) / ( ( a82 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( a38.z - 0.62 ) + ( a82 * 0.011 ) ) ) ) * clamp( ( ( ( ( a40.z * 0.62 ) / ( ( max( a82, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( a40.x * cos( a80.z ) ) + ( a40.y * sin( a80.z ) ) ) ), 0.0 ) ) + ( abs( ( ( a40.y * cos( a80.z ) ) - ( a40.x * sin( a80.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, a82 ) ) * ( 17.0 / pow( ( ( max( a82, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).w ) * 1.0 ) ) ) );
			float c48 = ( ( - a81.y ) - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a78 = ( a78 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( pow( max( c48, 0.0 ), 2.0 ) + ( pow( a81.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, c48 ) ) * ( ( a80.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, a38.z ) ) ) );
			

		}


	}


	if ( ( ( car_n_beacon.x + car_n_beacon.y ) > 0.01 ) ) {

		float c49 = ( a38.y - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).y );
		float c50 = cos( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		float c51 = ( a38.x - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).x );
		float c52 = sin( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		a83 = vec2( ( ( c49 * c50 ) - ( c51 * c52 ) ), ( ( c51 * c50 ) + ( c49 * c52 ) ) );
		float c53 = length( a83 );
		vec2 c54 = ( a83 / vec2( max( c53, 0.01 ) ) );
		vec2 c55 = vec2( sin( car_n_beacon.z ), cos( car_n_beacon.z ) );
		float c56 = ( smoothstep( 1.2, 3.6, c53 ) / ( ( ( c53 * c53 ) * 0.016 ) + 1.0 ) );
		a78 = ( a78 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( car_n_beacon.x * ( ( pow( max( dot( c54, c55 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * c56 ) ) ) );
		a78 = ( a78 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( car_n_beacon.y * ( ( pow( max( ( - dot( c54, c55 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * c56 ) ) ) );
		

	}

	float c57 = ( ( smoothstep( 0.02, 0.5, c5.y ) * 0.75 ) + 0.25 );
	vec3 c58 = reflect( c9, a39 );
	a84 = textureLod( car_env, c58, mix( 2.6, 1.4, a12.y ) );
	vec3 c59 = min( a84.xyz, 6.0 );
	float c60 = step( v_ride.w, -0.5 );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( ( ( mix( mix( a6, ( a6 * a20 ), a12.x ), vec3( 0.07, 0.062, 0.052 ), ( c11 * ( 1.0 - ( a12.y * 0.7 ) ) ) ) * ( ( ( a50 * vec3( 0.9 ) ) + ( vec4( a78, a79 ).xyz * vec3( 0.8 ) ) ) + ( vec3( 0.035, 0.03, 0.03 ) * vec3( ( ( a40.z * 0.5 ) + 0.6 ) ) ) ) ) * vec3( c57 ) ) * vec3( mix( 1.0, 0.25, a12.y ) ) ) + ( c59 * vec3( ( ( ( ( ( pow( ( 1.0 - max( dot( a39, ( - c9 ) ), 0.0 ) ), 5.0 ) * 0.9 ) + mix( 0.045, 0.07, a12.y ) ) * max( a12.x, a12.y ) ) * c57 ) * ( 1.0 - c11 ) ) ) ) ) + ( ( ( ( ( c59 * a6 ) * vec3( a19 ) ) * vec3( c57 ) ) * vec3( ( 1.0 - c11 ) ) ) * vec3( 0.55 ) ) ) + ( ( ( a18 * vec3( ( ( mix( 1.0, ( ( v_ride.w * 5.0 ) + 0.75 ), a12.z ) * ( 1.0 - c60 ) ) + ( c60 * 0.004 ) ) ) ) * vec3( mix( 16.0, 5.0, a12.z ) ) ) * vec3( ( ( car_n_mirrored * 3.0 ) + 1.0 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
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

	fragColor = max( vec4( outgoingLight, DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

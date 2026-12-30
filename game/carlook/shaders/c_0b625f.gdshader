// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// crowd.MeshBasicNodeMaterial.10, crowd.MeshBasicNodeMaterial.11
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
uniform sampler2D u2 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u3 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u4 : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D u5 : filter_linear, repeat_disable;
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
	mat4 modelViewMatrix;

	{ int i = int( INSTANCE_CUSTOM.x + 0.5 ); v_ride = texelFetch( car_rides, ivec2( i, 0 ), 0 ); v_spot = texelFetch( car_rides, ivec2( i, 1 ), 0 ); v_tint = texelFetch( car_rides, ivec2( i, 2 ), 0 ); }

	positionLocal = position;
	normalLocal = normal;
	vy1 = UV;
	vy0 = CUSTOM1.xyz.z;
	vy2 = CUSTOM1.xyz;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( transpose( inverse( mat3( MODEL_MATRIX ) ) ) * normalLocal ), 0.0 ) ).xyz );
	vy3 = position;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec4 a4;
	vec3 a5;
	vec2 a6;
	vec2 a7;
	bool a8;
	vec2 a9;
	vec4 a10;
	vec3 a11;
	vec2 a12;
	vec2 a13;
	bool a14;
	vec2 a15;
	vec4 a16;
	vec3 a17;
	float a18;
	vec3 a19;
	float a20;
	vec2 a21;
	vec2 a22;
	bool a23;
	vec2 a24;
	vec4 a25;
	vec3 a26;
	vec3 a27;
	vec3 normalViewGeometry;
	vec3 normalView;
	vec3 normalWorld;
	vec3 a28;
	vec2 a29;
	vec2 a30;
	bool a31;
	vec2 a32;
	vec4 a33;
	vec4 a34;
	float a35;
	float a36;
	float a37;
	vec3 a38;
	vec2 a39;
	vec2 a40;
	bool a41;
	vec2 a42;
	vec4 a43;
	vec3 a44;
	float a45;
	vec3 a46;
	vec3 a47;
	vec3 a48;
	vec3 a49;
	vec3 a50;
	vec3 a51;
	vec3 a52;
	vec3 a53;
	vec3 a54;
	vec3 a55;
	vec3 a56;
	vec3 a57;
	vec3 a58;
	vec3 a59;
	vec3 a60;
	vec3 a61;
	vec3 a62;
	vec3 a63;
	vec3 a64;
	vec3 a65;
	vec3 a66;
	float a67;
	vec4 a68;
	vec2 a69;
	float a70;
	vec2 a71;
	vec4 a72;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	a0 = vy1;
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, a1 );
	a5 = a4.xyz;
	a6 = vy1;
	a8 = false;

	if ( a8 ) {

		a9 = a6;
		a7 = vec2( a9.x, 1.0 - a9.y );

	} else {

		a7 = a6;

	}

	a10 = texture( u1, a7 );
	a11 = a10.xyz;
	a12 = vy1;
	a14 = false;

	if ( a14 ) {

		a15 = a12;
		a13 = vec2( a15.x, 1.0 - a15.y );

	} else {

		a13 = a12;

	}

	a16 = texture( u2, a13 );
	a17 = a16.xyz;
	a18 = 0.0;
	a19 = v_tint.xyz;
	a18 = a11.z;
	a17 = ( a17 * vec3( mix( 0.42, 1.0, ( smoothstep( 0.02, 0.08, a17.x ) * step( a17.y, ( a17.x * 0.35 ) ) ) ) ) );
	a11.z = ( smoothstep( 0.02, 0.08, a17.x ) * step( a17.y, ( a17.x * 0.35 ) ) );
	a20 = vy0;
	float c0 = mod( v_tint.w, 32.0 );
	a21 = ( ( vec2( mod( c0, 8.0 ), floor( ( c0 / 8.0 ) ) ) + ( ( vy2.xy * vec2( 0.97 ) ) + vec2( 0.015 ) ) ) / vec2( 8.0, 4.0 ) );
	a23 = false;

	if ( a23 ) {

		a24 = a21;
		a22 = vec2( a24.x, 1.0 - a24.y );

	} else {

		a22 = a21;

	}

	a25 = texture( u3, a22 );
	float c1 = ( step( 5.5, a20 ) * step( a20, 6.5 ) );
	float c2 = ( step( 6.5, a20 ) * step( a20, 7.5 ) );
	a5 = mix( mix( a5, a25.xyz, c1 ), vec3( 0.0022, 0.0028, 0.003 ), c2 );
	a11 = mix( mix( a11, vec3( 0.0, 0.25, 0.0 ), c1 ), vec3( 0.0, 1.0, 0.0 ), c2 );
	a17 = mix( mix( a17, ( a25.xyz * vec3( 0.012 ) ), c1 ), vec3( 0.0, 0.0, 0.0 ), c2 );
	a18 = ( a18 * ( 1.0 - max( c1, c2 ) ) );
	a11.y = ( a11.y * ( 1.0 - ( ( step( 4.5, a20 ) * step( a20, 5.5 ) ) * 0.7 ) ) );
	vec3 c3 = ( v_positionWorld - v_spot.xyz );
	vec3 c4 = vec3( sin( v_ride.z ), 0.0, ( - cos( v_ride.z ) ) );
	vec3 c5 = vec3( cos( v_ride.z ), 0.0, sin( v_ride.z ) );
	a26 = vec3( ( v_ride.x + dot( c3, c4 ) ), ( v_ride.y + dot( c3, c5 ) ), c3.y );
	normalViewGeometry = normalize( v_normalViewGeometry );
	normalView = normalViewGeometry;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c6 = normalize( normalWorld );
	vec3 c7 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );

	if ( ( dot( c6, c7 ) > 0.0 ) ) {

		a27 = ( - c6 );

	} else {

		a27 = c6;

	}

	a28 = vec3( dot( a27, c4 ), dot( a27, c5 ), a27.y );
	a29 = ( ( a26.xz + v_spot.xz ) / vec2( 3.0 ) );
	a31 = false;

	if ( a31 ) {

		a32 = a29;
		a30 = vec2( a32.x, 1.0 - a32.y );

	} else {

		a30 = a29;

	}

	a33 = texture( u4, a30 );
	a34 = a33;
	float c8 = ( vy3.x / 1.0 );
	a35 = ( max( a11.z, ( smoothstep( 0.03, 0.2, a17.x ) * 1.0 ) ) * smoothstep( 0.36, 0.38, abs( c8 ) ) );
	a35 = max( a35, ( ( ( ( step( 0.23, a5.x ) * step( 0.06, a5.y ) ) * step( a5.y, 0.25 ) ) * step( a5.z, 0.03 ) ) * ( 1.0 - a11.x ) ) );

	if ( ( ( v_spot.w > 1.5 ) || ( ( v_spot.w * c8 ) > 0.01 ) ) ) {

		a36 = 1.0;

	} else {

		a36 = 0.0;

	}

	a37 = ( a35 * a36 );
	a17 = mix( a17, ( vec3( 1.0, 0.36, 0.02 ) * vec3( 0.55 ) ), a37 );
	a11 = ( a11 * vec3( 1.0, 1.0, ( 1.0 - a37 ) ) );
	float c9 = ( ( ( smoothstep( 0.75, 0.15, c3.y ) * 0.5 ) + 0.1 ) * ( ( vec4( a34.xyz, max( ( ( a34.w - 0.25 ) / 0.75 ), 0.0 ) ).w * 0.7 ) + 0.4 ) );
	a38 = vec3( 0.0, 0.0, 0.0 );

	if ( false ) {

		vec2 c10 = ( ( ( ( ( ( a26.yx - vec2( 0.0, -6000.0 ) ) + ( a28.yx * vec2( 1.6 ) ) ) - vec2( 0.0 ) ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		a39 = c10;
		a41 = false;

		if ( a41 ) {

			a42 = a39;
			a40 = vec2( a42.x, 1.0 - a42.y );

		} else {

			a40 = a39;

		}

		a43 = textureLod( u5, a40, 0.0 );
		a38 = ( ( a43.xyz * vec3( ( ( max( a28.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( a26.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		

	} else {

		a44 = vec3( 0.0, 0.0, 0.0 );
		a45 = floor( ( ( a26.x / 34.0 ) - 0.5 ) );
		float c11 = ( a45 + -1.0 );
		a46 = ( vec3( ( ( c11 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c12 = fract( ( ( floor( ( c11 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c13 = ( ( c11 + 0.5 ) * 34.0 );

		if ( ( ( c13 + ( step( c13, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a47 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c13 + ( step( c13, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a48 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c13 + ( step( c13, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a49 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c13 + ( step( c13, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a50 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a50 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a49 = a50;

				}

				a48 = a49;

			}

			a47 = a48;

		}

		float c14 = length( a46 );
		vec3 c15 = ( a46 / vec3( c14 ) );
		a44 = ( a44 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c12, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c12 ) ), a47, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c15 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c15.z ) * ( 1.75 - ( c15.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c14 * c14 ) ) ) ) );
		float c16 = ( a45 + 0.0 );
		a51 = ( vec3( ( ( c16 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c17 = fract( ( ( floor( ( c16 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c18 = ( ( c16 + 0.5 ) * 34.0 );

		if ( ( ( c18 + ( step( c18, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a52 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c18 + ( step( c18, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a53 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c18 + ( step( c18, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a54 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c18 + ( step( c18, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a55 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a55 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a54 = a55;

				}

				a53 = a54;

			}

			a52 = a53;

		}

		float c19 = length( a51 );
		vec3 c20 = ( a51 / vec3( c19 ) );
		a44 = ( a44 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c17, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c17 ) ), a52, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c20 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c20.z ) * ( 1.75 - ( c20.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c19 * c19 ) ) ) ) );
		float c21 = ( a45 + 1.0 );
		a56 = ( vec3( ( ( c21 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c22 = fract( ( ( floor( ( c21 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c23 = ( ( c21 + 0.5 ) * 34.0 );

		if ( ( ( c23 + ( step( c23, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a57 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c23 + ( step( c23, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a58 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c23 + ( step( c23, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a59 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c23 + ( step( c23, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a60 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a60 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a59 = a60;

				}

				a58 = a59;

			}

			a57 = a58;

		}

		float c24 = length( a56 );
		vec3 c25 = ( a56 / vec3( c24 ) );
		a44 = ( a44 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c22, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c22 ) ), a57, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c25 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c25.z ) * ( 1.75 - ( c25.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c24 * c24 ) ) ) ) );
		float c26 = ( a45 + 2.0 );
		a61 = ( vec3( ( ( c26 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c27 = fract( ( ( floor( ( c26 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c28 = ( ( c26 + 0.5 ) * 34.0 );

		if ( ( ( c28 + ( step( c28, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a62 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c28 + ( step( c28, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a63 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c28 + ( step( c28, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a64 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c28 + ( step( c28, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a65 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a65 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a64 = a65;

				}

				a63 = a64;

			}

			a62 = a63;

		}

		float c29 = length( a61 );
		vec3 c30 = ( a61 / vec3( c29 ) );
		a44 = ( a44 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c27, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c27 ) ), a62, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c30 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c30.z ) * ( 1.75 - ( c30.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c29 * c29 ) ) ) ) );
		vec2 c31 = vec2( ( -5.65 - a26.y ), ( 5.0 - a26.z ) );
		float c32 = max( length( c31 ), 0.18 );
		vec2 c33 = vec2( ( 5.65 - a26.y ), ( 5.0 - a26.z ) );
		float c34 = max( length( c33 ), 0.18 );
		float c35 = ( ( a26.x / 83.0 ) + -1.0 );
		vec2 c36 = vec2( ( -10.5 - a26.y ), ( 5.0 - a26.z ) );
		float c37 = dot( c36, c36 );
		float c38 = ( ( a26.x / 61.0 ) + 1.0 );
		vec2 c39 = vec2( ( 10.5 - a26.y ), ( 5.0 - a26.z ) );
		float c40 = dot( c39, c39 );
		a38 = ( mix( ( ( a44 * vec3( 1.0 ) ) * vec3( 1.9 ) ), ( car_n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( a28.yz, ( c31 / vec2( c32 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c32 ) * ( ( ( ( cos( ( a26.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c32 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( a28.yz, ( c33 / vec2( c34 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c34 ) * ( ( ( ( cos( ( a26.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c34 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( a26.x - car_n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( car_n_tunnel.y - a26.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( c35, ( c35 + 2.1 ), ( c35 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a28.yz, ( c36 / vec2( max( sqrt( c37 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c37 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( c38, ( c38 + 2.1 ), ( c38 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a28.yz, ( c39 / vec2( max( sqrt( c40 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c40 * 0.02 ) + 1.0 ) ) ) ) ) * car_n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( a26.x - car_n_street.x ) ) * smoothstep( -12.0, 12.0, ( car_n_street.y - a26.x ) ) ), step( a26.x, ( 0.0 - 1000.0 ) ) ) ) ) );
		

	}

	a66 = vec3( 0.0, 0.0, 0.0 );
	a67 = 1.0;

	for ( int i = 0; i < car_n_count; i ++ ) {

		a68 = texelFetch( car_numbers, ivec2( int( ( i + 0 ) ), 3 ), 0 );
		float c41 = ( a26.y - a68.y );
		float c42 = cos( a68.z );
		float c43 = ( a26.x - a68.x );
		float c44 = sin( a68.z );
		a69 = vec2( ( ( c41 * c42 ) - ( c43 * c44 ) ), ( ( c43 * c42 ) + ( c41 * c44 ) ) );

		if ( ( ( ( a69.y > -14.0 ) && ( a69.y < 75.0 ) ) && ( abs( a69.x ) < 24.0 ) ) ) {

			vec2 c45 = ( abs( a69 ) - ( texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).yx - vec2( 0.1 ) ) );
			a67 = ( a67 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( c45, 0.0 ) ) + min( max( c45.x, c45.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, a26.z ) ) );
			a70 = ( a69.y - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a66 = ( a66 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - pow( ( a69.x / ( ( a70 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - pow( ( ( a69.x - ( a70 * 0.05 ) ) / ( ( a70 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( a26.z - 0.62 ) + ( a70 * 0.011 ) ) ) ) * clamp( ( ( ( ( a28.z * 0.62 ) / ( ( max( a70, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( a28.x * cos( a68.z ) ) + ( a28.y * sin( a68.z ) ) ) ), 0.0 ) ) + ( abs( ( ( a28.y * cos( a68.z ) ) - ( a28.x * sin( a68.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, a70 ) ) * ( 17.0 / pow( ( ( max( a70, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).w ) * 1.0 ) ) ) );
			float c46 = ( ( - a69.y ) - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a66 = ( a66 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( pow( max( c46, 0.0 ), 2.0 ) + ( pow( a69.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, c46 ) ) * ( ( a68.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, a26.z ) ) ) );
			

		}


	}


	if ( ( ( car_n_beacon.x + car_n_beacon.y ) > 0.01 ) ) {

		float c47 = ( a26.y - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).y );
		float c48 = cos( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		float c49 = ( a26.x - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).x );
		float c50 = sin( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		a71 = vec2( ( ( c47 * c48 ) - ( c49 * c50 ) ), ( ( c49 * c48 ) + ( c47 * c50 ) ) );
		float c51 = length( a71 );
		vec2 c52 = ( a71 / vec2( max( c51, 0.01 ) ) );
		vec2 c53 = vec2( sin( car_n_beacon.z ), cos( car_n_beacon.z ) );
		float c54 = ( smoothstep( 1.2, 3.6, c51 ) / ( ( ( c51 * c51 ) * 0.016 ) + 1.0 ) );
		a66 = ( a66 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( car_n_beacon.x * ( ( pow( max( dot( c52, c53 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * c54 ) ) ) );
		a66 = ( a66 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( car_n_beacon.y * ( ( pow( max( ( - dot( c52, c53 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * c54 ) ) ) );
		

	}

	float c55 = ( ( smoothstep( 0.02, 0.5, c3.y ) * 0.75 ) + 0.25 );
	vec3 c56 = reflect( c7, a27 );
	a72 = textureLod( car_env, c56, mix( 2.6, 1.4, a11.y ) );
	vec3 c57 = min( a72.xyz, 6.0 );
	float c58 = step( v_ride.w, -0.5 );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( ( ( mix( mix( a5, ( a5 * a19 ), a11.x ), vec3( 0.07, 0.062, 0.052 ), ( c9 * ( 1.0 - ( a11.y * 0.7 ) ) ) ) * ( ( ( a38 * vec3( 0.9 ) ) + ( vec4( a66, a67 ).xyz * vec3( 0.8 ) ) ) + ( vec3( 0.035, 0.03, 0.03 ) * vec3( ( ( a28.z * 0.5 ) + 0.6 ) ) ) ) ) * vec3( c55 ) ) * vec3( mix( 1.0, 0.25, a11.y ) ) ) + ( c57 * vec3( ( ( ( ( ( pow( ( 1.0 - max( dot( a27, ( - c7 ) ), 0.0 ) ), 5.0 ) * 0.9 ) + mix( 0.045, 0.07, a11.y ) ) * max( a11.x, a11.y ) ) * c55 ) * ( 1.0 - c9 ) ) ) ) ) + ( ( ( ( ( c57 * a5 ) * vec3( a18 ) ) * vec3( c55 ) ) * vec3( ( 1.0 - c9 ) ) ) * vec3( 0.55 ) ) ) + ( ( ( a17 * vec3( ( ( mix( 1.0, ( ( v_ride.w * 5.0 ) + 0.75 ), a11.z ) * ( 1.0 - c58 ) ) + ( c58 * 0.004 ) ) ) ) * vec3( mix( 16.0, 5.0, a11.z ) ) ) * vec3( ( ( car_n_mirrored * 3.0 ) + 1.0 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

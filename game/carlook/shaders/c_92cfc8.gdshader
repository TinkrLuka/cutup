// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// crowd.MeshBasicNodeMaterial, crowd.MeshBasicNodeMaterial.2, crowd.MeshBasicNodeMaterial.3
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
uniform sampler2D u3 : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D u4 : filter_linear, repeat_disable;
varying vec3 v_positionWorld;
varying vec3 v_normalViewGeometry;
varying vec2 vy0;
varying vec3 vy1;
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
	vy0 = UV;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( transpose( inverse( mat3( MODEL_MATRIX ) ) ) * normalLocal ), 0.0 ) ).xyz );
	vy1 = position;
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
	vec3 a18;
	vec3 a19;
	vec3 a20;
	vec3 normalViewGeometry;
	vec3 normalView;
	vec3 normalWorld;
	vec3 a21;
	vec2 a22;
	vec2 a23;
	bool a24;
	vec2 a25;
	vec4 a26;
	vec4 a27;
	float a28;
	float a29;
	float a30;
	vec3 a31;
	vec2 a32;
	vec2 a33;
	bool a34;
	vec2 a35;
	vec4 a36;
	vec3 a37;
	float a38;
	vec3 a39;
	vec3 a40;
	vec3 a41;
	vec3 a42;
	vec3 a43;
	vec3 a44;
	vec3 a45;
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
	float a60;
	vec4 a61;
	vec2 a62;
	float a63;
	vec2 a64;
	vec4 a65;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	a0 = vy0;
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, a1 );
	a5 = a4.xyz;
	a6 = vy0;
	a8 = false;

	if ( a8 ) {

		a9 = a6;
		a7 = vec2( a9.x, 1.0 - a9.y );

	} else {

		a7 = a6;

	}

	a10 = texture( u1, a7 );
	a11 = a10.xyz;
	a12 = vy0;
	a14 = false;

	if ( a14 ) {

		a15 = a12;
		a13 = vec2( a15.x, 1.0 - a15.y );

	} else {

		a13 = a12;

	}

	a16 = texture( u2, a13 );
	a17 = a16.xyz;
	a18 = v_tint.xyz;
	vec3 c0 = ( v_positionWorld - v_spot.xyz );
	vec3 c1 = vec3( sin( v_ride.z ), 0.0, ( - cos( v_ride.z ) ) );
	vec3 c2 = vec3( cos( v_ride.z ), 0.0, sin( v_ride.z ) );
	a19 = vec3( ( v_ride.x + dot( c0, c1 ) ), ( v_ride.y + dot( c0, c2 ) ), c0.y );
	normalViewGeometry = normalize( v_normalViewGeometry );
	normalView = normalViewGeometry;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c3 = normalize( normalWorld );
	vec3 c4 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );

	if ( ( dot( c3, c4 ) > 0.0 ) ) {

		a20 = ( - c3 );

	} else {

		a20 = c3;

	}

	a21 = vec3( dot( a20, c1 ), dot( a20, c2 ), a20.y );
	a22 = ( ( a19.xz + v_spot.xz ) / vec2( 3.0 ) );
	a24 = false;

	if ( a24 ) {

		a25 = a22;
		a23 = vec2( a25.x, 1.0 - a25.y );

	} else {

		a23 = a22;

	}

	a26 = texture( u3, a23 );
	a27 = a26;
	float c5 = ( vy1.x / 1.0 );
	a28 = ( max( a11.z, ( smoothstep( 0.03, 0.2, a17.x ) * 1.0 ) ) * smoothstep( 0.36, 0.38, abs( c5 ) ) );
	a28 = max( a28, ( ( ( ( step( 0.23, a5.x ) * step( 0.06, a5.y ) ) * step( a5.y, 0.25 ) ) * step( a5.z, 0.03 ) ) * ( 1.0 - a11.x ) ) );

	if ( ( ( v_spot.w > 1.5 ) || ( ( v_spot.w * c5 ) > 0.01 ) ) ) {

		a29 = 1.0;

	} else {

		a29 = 0.0;

	}

	a30 = ( a28 * a29 );
	a17 = mix( a17, ( vec3( 1.0, 0.36, 0.02 ) * vec3( 0.55 ) ), a30 );
	a11 = ( a11 * vec3( 1.0, 1.0, ( 1.0 - a30 ) ) );
	float c6 = ( ( ( smoothstep( 0.75, 0.15, c0.y ) * 0.5 ) + 0.1 ) * ( ( vec4( a27.xyz, max( ( ( a27.w - 0.25 ) / 0.75 ), 0.0 ) ).w * 0.7 ) + 0.4 ) );
	a31 = vec3( 0.0, 0.0, 0.0 );

	if ( false ) {

		vec2 c7 = ( ( ( ( ( ( a19.yx - vec2( 0.0, -6000.0 ) ) + ( a21.yx * vec2( 1.6 ) ) ) - vec2( 0.0 ) ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		a32 = c7;
		a34 = false;

		if ( a34 ) {

			a35 = a32;
			a33 = vec2( a35.x, 1.0 - a35.y );

		} else {

			a33 = a32;

		}

		a36 = textureLod( u4, a33, 0.0 );
		a31 = ( ( a36.xyz * vec3( ( ( max( a21.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( a19.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		

	} else {

		a37 = vec3( 0.0, 0.0, 0.0 );
		a38 = floor( ( ( a19.x / 34.0 ) - 0.5 ) );
		float c8 = ( a38 + -1.0 );
		a39 = ( vec3( ( ( c8 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c9 = fract( ( ( floor( ( c8 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c10 = ( ( c8 + 0.5 ) * 34.0 );

		if ( ( ( c10 + ( step( c10, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a40 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c10 + ( step( c10, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a41 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c10 + ( step( c10, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a42 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c10 + ( step( c10, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a43 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a43 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a42 = a43;

				}

				a41 = a42;

			}

			a40 = a41;

		}

		float c11 = length( a39 );
		vec3 c12 = ( a39 / vec3( c11 ) );
		a37 = ( a37 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c9, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c9 ) ), a40, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c12 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c12.z ) * ( 1.75 - ( c12.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c11 * c11 ) ) ) ) );
		float c13 = ( a38 + 0.0 );
		a44 = ( vec3( ( ( c13 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c14 = fract( ( ( floor( ( c13 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c15 = ( ( c13 + 0.5 ) * 34.0 );

		if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a45 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a46 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a47 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c15 + ( step( c15, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a48 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a48 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a47 = a48;

				}

				a46 = a47;

			}

			a45 = a46;

		}

		float c16 = length( a44 );
		vec3 c17 = ( a44 / vec3( c16 ) );
		a37 = ( a37 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c14, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c14 ) ), a45, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c17 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c17.z ) * ( 1.75 - ( c17.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c16 * c16 ) ) ) ) );
		float c18 = ( a38 + 1.0 );
		a49 = ( vec3( ( ( c18 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c19 = fract( ( ( floor( ( c18 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c20 = ( ( c18 + 0.5 ) * 34.0 );

		if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a50 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a51 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a52 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c20 + ( step( c20, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a53 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a53 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a52 = a53;

				}

				a51 = a52;

			}

			a50 = a51;

		}

		float c21 = length( a49 );
		vec3 c22 = ( a49 / vec3( c21 ) );
		a37 = ( a37 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c19, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c19 ) ), a50, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c22 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c22.z ) * ( 1.75 - ( c22.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c21 * c21 ) ) ) ) );
		float c23 = ( a38 + 2.0 );
		a54 = ( vec3( ( ( c23 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c24 = fract( ( ( floor( ( c23 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c25 = ( ( c23 + 0.5 ) * 34.0 );

		if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a55 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a56 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a57 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c25 + ( step( c25, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a58 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a58 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a57 = a58;

				}

				a56 = a57;

			}

			a55 = a56;

		}

		float c26 = length( a54 );
		vec3 c27 = ( a54 / vec3( c26 ) );
		a37 = ( a37 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c24, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c24 ) ), a55, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c27 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c27.z ) * ( 1.75 - ( c27.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c26 * c26 ) ) ) ) );
		vec2 c28 = vec2( ( -5.65 - a19.y ), ( 5.0 - a19.z ) );
		float c29 = max( length( c28 ), 0.18 );
		vec2 c30 = vec2( ( 5.65 - a19.y ), ( 5.0 - a19.z ) );
		float c31 = max( length( c30 ), 0.18 );
		float c32 = ( ( a19.x / 83.0 ) + -1.0 );
		vec2 c33 = vec2( ( -10.5 - a19.y ), ( 5.0 - a19.z ) );
		float c34 = dot( c33, c33 );
		float c35 = ( ( a19.x / 61.0 ) + 1.0 );
		vec2 c36 = vec2( ( 10.5 - a19.y ), ( 5.0 - a19.z ) );
		float c37 = dot( c36, c36 );
		a31 = ( mix( ( ( a37 * vec3( 1.0 ) ) * vec3( 1.9 ) ), ( car_n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( a21.yz, ( c28 / vec2( c29 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c29 ) * ( ( ( ( cos( ( a19.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c29 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( a21.yz, ( c30 / vec2( c31 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c31 ) * ( ( ( ( cos( ( a19.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c31 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( a19.x - car_n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( car_n_tunnel.y - a19.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( c32, ( c32 + 2.1 ), ( c32 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a21.yz, ( c33 / vec2( max( sqrt( c34 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c34 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( c35, ( c35 + 2.1 ), ( c35 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a21.yz, ( c36 / vec2( max( sqrt( c37 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c37 * 0.02 ) + 1.0 ) ) ) ) ) * car_n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( a19.x - car_n_street.x ) ) * smoothstep( -12.0, 12.0, ( car_n_street.y - a19.x ) ) ), step( a19.x, ( 0.0 - 1000.0 ) ) ) ) ) );
		

	}

	a59 = vec3( 0.0, 0.0, 0.0 );
	a60 = 1.0;

	for ( int i = 0; i < car_n_count; i ++ ) {

		a61 = texelFetch( car_numbers, ivec2( int( ( i + 0 ) ), 3 ), 0 );
		float c38 = ( a19.y - a61.y );
		float c39 = cos( a61.z );
		float c40 = ( a19.x - a61.x );
		float c41 = sin( a61.z );
		a62 = vec2( ( ( c38 * c39 ) - ( c40 * c41 ) ), ( ( c40 * c39 ) + ( c38 * c41 ) ) );

		if ( ( ( ( a62.y > -14.0 ) && ( a62.y < 75.0 ) ) && ( abs( a62.x ) < 24.0 ) ) ) {

			vec2 c42 = ( abs( a62 ) - ( texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).yx - vec2( 0.1 ) ) );
			a60 = ( a60 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( c42, 0.0 ) ) + min( max( c42.x, c42.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, a19.z ) ) );
			a63 = ( a62.y - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a59 = ( a59 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - pow( ( a62.x / ( ( a63 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - pow( ( ( a62.x - ( a63 * 0.05 ) ) / ( ( a63 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( a19.z - 0.62 ) + ( a63 * 0.011 ) ) ) ) * clamp( ( ( ( ( a21.z * 0.62 ) / ( ( max( a63, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( a21.x * cos( a61.z ) ) + ( a21.y * sin( a61.z ) ) ) ), 0.0 ) ) + ( abs( ( ( a21.y * cos( a61.z ) ) - ( a21.x * sin( a61.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, a63 ) ) * ( 17.0 / pow( ( ( max( a63, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).w ) * 1.0 ) ) ) );
			float c43 = ( ( - a62.y ) - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a59 = ( a59 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( pow( max( c43, 0.0 ), 2.0 ) + ( pow( a62.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, c43 ) ) * ( ( a61.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, a19.z ) ) ) );
			

		}


	}


	if ( ( ( car_n_beacon.x + car_n_beacon.y ) > 0.01 ) ) {

		float c44 = ( a19.y - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).y );
		float c45 = cos( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		float c46 = ( a19.x - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).x );
		float c47 = sin( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		a64 = vec2( ( ( c44 * c45 ) - ( c46 * c47 ) ), ( ( c46 * c45 ) + ( c44 * c47 ) ) );
		float c48 = length( a64 );
		vec2 c49 = ( a64 / vec2( max( c48, 0.01 ) ) );
		vec2 c50 = vec2( sin( car_n_beacon.z ), cos( car_n_beacon.z ) );
		float c51 = ( smoothstep( 1.2, 3.6, c48 ) / ( ( ( c48 * c48 ) * 0.016 ) + 1.0 ) );
		a59 = ( a59 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( car_n_beacon.x * ( ( pow( max( dot( c49, c50 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * c51 ) ) ) );
		a59 = ( a59 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( car_n_beacon.y * ( ( pow( max( ( - dot( c49, c50 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * c51 ) ) ) );
		

	}

	float c52 = ( ( smoothstep( 0.02, 0.5, c0.y ) * 0.75 ) + 0.25 );
	vec3 c53 = reflect( c4, a20 );
	a65 = textureLod( car_env, c53, mix( 2.6, 1.4, a11.y ) );
	float c54 = step( v_ride.w, -0.5 );
	DiffuseColor = vec4( mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( ( ( mix( mix( a5, ( a5 * a18 ), a11.x ), vec3( 0.07, 0.062, 0.052 ), ( c6 * ( 1.0 - ( a11.y * 0.7 ) ) ) ) * ( ( ( a31 * vec3( 0.9 ) ) + ( vec4( a59, a60 ).xyz * vec3( 0.8 ) ) ) + ( vec3( 0.035, 0.03, 0.03 ) * vec3( ( ( a21.z * 0.5 ) + 0.6 ) ) ) ) ) * vec3( c52 ) ) * vec3( mix( 1.0, 0.25, a11.y ) ) ) + ( min( a65.xyz, 6.0 ) * vec3( ( ( ( ( ( pow( ( 1.0 - max( dot( a20, ( - c4 ) ), 0.0 ) ), 5.0 ) * 0.9 ) + mix( 0.045, 0.07, a11.y ) ) * max( a11.x, a11.y ) ) * c52 ) * ( 1.0 - c6 ) ) ) ) ) + vec3( 0.0, 0.0, 0.0 ) ) + ( ( ( a17 * vec3( ( ( mix( 1.0, ( ( v_ride.w * 5.0 ) + 0.75 ), a11.z ) * ( 1.0 - c54 ) ) + ( c54 * 0.004 ) ) ) ) * vec3( mix( 16.0, 5.0, a11.z ) ) ) * vec3( ( ( car_n_mirrored * 3.0 ) + 1.0 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), 1.0 );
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

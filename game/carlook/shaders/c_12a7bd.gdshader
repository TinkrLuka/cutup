// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// open.windshield.8, open.windshield.9, open.windshield.10, open.windshield.11
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_disabled;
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
uniform vec4 u3[13];
uniform vec4 u4[13];
uniform sampler2D u5 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u6 : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D u7 : filter_linear, repeat_disable;
instance uniform int who = 0;
varying vec3 v_positionWorld;
varying vec3 v_normalViewGeometry;
varying float vy0;
varying float vy1;
varying vec2 vy2;
varying vec3 vy3;
varying float vy4;
varying vec3 vy5;
varying flat vec4 v_ride;
varying flat vec4 v_spot;
varying flat vec4 v_tint;
int fn0 ( float x ) {

	float a0;

	a0 = x;

	return int( floor( a0 ) );

}

float fn1 ( float t ) {

	float a0;

	a0 = t;

	return ( ( ( a0 * a0 ) * a0 ) * ( ( a0 * ( ( a0 * 6.0 ) - 15.0 ) ) + 10.0 ) );

}

uint fn2 ( uint x, int k ) {

	int a0;
	uint a1;

	a0 = k;
	a1 = x;

	return ( ( a1 << uint( a0 ) ) | ( a1 >> uint( ( 32 - a0 ) ) ) );

}

uint fn3 ( uint a, uint b, uint c ) {

	uint a0;
	uint a1;
	uint a2;

	a0 = c;
	a1 = b;
	a2 = a;
	a0 = ( a0 ^ a1 );
	a0 = ( a0 - fn2( a1, 14 ) );
	a2 = ( a2 ^ a0 );
	a2 = ( a2 - fn2( a0, 11 ) );
	a1 = ( a1 ^ a2 );
	a1 = ( a1 - fn2( a2, 25 ) );
	a0 = ( a0 ^ a1 );
	a0 = ( a0 - fn2( a1, 16 ) );
	a2 = ( a2 ^ a0 );
	a2 = ( a2 - fn2( a0, 4 ) );
	a1 = ( a1 ^ a2 );
	a1 = ( a1 - fn2( a2, 14 ) );
	a0 = ( a0 ^ a1 );
	a0 = ( a0 - fn2( a1, 24 ) );

	return a0;

}

uint fn4 ( int x, int y, int z ) {

	int a0;
	int a1;
	int a2;
	uint a3;
	uint a4;
	uint a5;
	uint a6;

	a0 = z;
	a1 = y;
	a2 = x;
	a3 = 3u;
	a4 = 0u;
	a5 = 0u;
	a6 = 0u;
	a6 = ( ( 3735928559u + ( a3 << 2u ) ) + 13u );
	a5 = a6;
	a4 = a5;
	a4 = ( a4 + uint( a2 ) );
	a5 = ( a5 + uint( a1 ) );
	a6 = ( a6 + uint( a0 ) );

	return fn3( a4, a5, a6 );

}

float fn5 ( bool b, float t, float f ) {

	float a0;
	float a1;
	bool a2;
	float a3;

	a0 = f;
	a1 = t;
	a2 = b;

	return a2 ? a1 : a0;

}

float fn6 ( float val, bool b ) {

	bool a0;
	float a1;
	float a2;

	a0 = b;
	a1 = val;

	return a0 ? ( - a1 ) : a1;

}

float fn7 ( uint hash, float x, float y, float z ) {

	float a0;
	float a1;
	float a2;
	uint a3;
	uint a4;
	float a5;
	float a6;

	a0 = z;
	a1 = y;
	a2 = x;
	a3 = hash;
	a4 = ( a3 & 15u );
	a5 = fn5( ( a4 < 8u ), a2, a1 );
	a6 = fn5( ( a4 < 4u ), a1, fn5( ( ( a4 == 12u ) || ( a4 == 14u ) ), a2, a0 ) );

	return ( fn6( a5, bool( ( a4 & 1u ) ) ) + fn6( a6, bool( ( a4 & 2u ) ) ) );

}

float fn8 ( float v0, float v1, float v2, float v3, float v4, float v5, float v6, float v7, float s, float t, float r ) {

	float a0;
	float a1;
	float a2;
	float a3;
	float a4;
	float a5;
	float a6;
	float a7;
	float a8;
	float a9;
	float a10;
	float a11;
	float a12;
	float a13;

	a0 = r;
	a1 = t;
	a2 = s;
	a3 = v7;
	a4 = v6;
	a5 = v5;
	a6 = v4;
	a7 = v3;
	a8 = v2;
	a9 = v1;
	a10 = v0;
	a11 = ( 1.0 - a2 );
	a12 = ( 1.0 - a1 );
	a13 = ( 1.0 - a0 );

	return ( ( a13 * ( ( a12 * ( ( a10 * a11 ) + ( a9 * a2 ) ) ) + ( a1 * ( ( a8 * a11 ) + ( a7 * a2 ) ) ) ) ) + ( a0 * ( ( a12 * ( ( a6 * a11 ) + ( a5 * a2 ) ) ) + ( a1 * ( ( a4 * a11 ) + ( a3 * a2 ) ) ) ) ) );

}

float fn9 ( float v ) {

	float a0;

	a0 = v;

	return ( 0.982 * a0 );

}

float fn10 ( vec3 p ) {

	vec3 a0;
	int a1;
	int a2;
	int a3;
	float a4;
	float a5;
	float a6;
	float a7;
	float a8;
	float a9;
	float a10;
	float a11;
	float a12;
	float a13;

	a0 = p;
	a1 = 0;
	a2 = 0;
	a3 = 0;
	a4 = a0.x;
	a1 = fn0( a4 );
	a5 = ( a4 - float( a1 ) );
	a6 = a0.y;
	a2 = fn0( a6 );
	a7 = ( a6 - float( a2 ) );
	a8 = a0.z;
	a3 = fn0( a8 );
	a9 = ( a8 - float( a3 ) );
	a10 = fn1( a5 );
	a11 = fn1( a7 );
	a12 = fn1( a9 );
	a13 = fn8( fn7( fn4( a1, a2, a3 ), a5, a7, a9 ), fn7( fn4( ( a1 + 1 ), a2, a3 ), ( a5 - 1.0 ), a7, a9 ), fn7( fn4( a1, ( a2 + 1 ), a3 ), a5, ( a7 - 1.0 ), a9 ), fn7( fn4( ( a1 + 1 ), ( a2 + 1 ), a3 ), ( a5 - 1.0 ), ( a7 - 1.0 ), a9 ), fn7( fn4( a1, a2, ( a3 + 1 ) ), a5, a7, ( a9 - 1.0 ) ), fn7( fn4( ( a1 + 1 ), a2, ( a3 + 1 ) ), ( a5 - 1.0 ), a7, ( a9 - 1.0 ) ), fn7( fn4( a1, ( a2 + 1 ), ( a3 + 1 ) ), a5, ( a7 - 1.0 ), ( a9 - 1.0 ) ), fn7( fn4( ( a1 + 1 ), ( a2 + 1 ), ( a3 + 1 ) ), ( a5 - 1.0 ), ( a7 - 1.0 ), ( a9 - 1.0 ) ), a10, a11, a12 );

	return fn9( a13 );

}
void vertex() {
	vec3 position = VERTEX;
	vec3 normal = NORMAL;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 normalLocal;
	mat4 modelViewMatrix;

	{ int i = who; v_ride = texelFetch( car_rides, ivec2( i, 0 ), 0 ); v_spot = texelFetch( car_rides, ivec2( i, 1 ), 0 ); v_tint = texelFetch( car_rides, ivec2( i, 2 ), 0 ); }

	vy2 = UV;
	vy0 = CUSTOM1.xyz.z;
	vy1 = position.y;
	vy3 = CUSTOM1.xyz;
	positionLocal = position;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	vy4 = CUSTOM0.y;
	vy5 = position;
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
	vec3 a35;
	float a36;
	float a37;
	float a38;
	vec3 a39;
	vec2 a40;
	vec2 a41;
	bool a42;
	vec2 a43;
	vec4 a44;
	vec3 a45;
	float a46;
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
	vec3 a67;
	float a68;
	vec4 a69;
	vec2 a70;
	float a71;
	vec2 a72;
	vec4 a73;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	a0 = vy2;
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, a1 );
	a5 = a4.xyz;
	a6 = vy2;
	a8 = false;

	if ( a8 ) {

		a9 = a6;
		a7 = vec2( a9.x, 1.0 - a9.y );

	} else {

		a7 = a6;

	}

	a10 = texture( u1, a7 );
	a11 = a10.xyz;
	a12 = vy2;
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
	int c0 = int( mod( floor( ( v_tint.w / 32.0 ) ), 32.0 ) );
	a19 = mix( a19, u3[ c0 ].xyz, ( smoothstep( 1.555, 1.565, ( vy1 * 1.0 ) ) * u4[ c0 ].xy.x ) );
	float c1 = mod( v_tint.w, 32.0 );
	a21 = ( ( vec2( mod( c1, 8.0 ), floor( ( c1 / 8.0 ) ) ) + ( ( vy3.xy * vec2( 0.97 ) ) + vec2( 0.015 ) ) ) / vec2( 8.0, 4.0 ) );
	a23 = false;

	if ( a23 ) {

		a24 = a21;
		a22 = vec2( a24.x, 1.0 - a24.y );

	} else {

		a22 = a21;

	}

	a25 = texture( u5, a22 );
	float c2 = ( step( 5.5, a20 ) * step( a20, 6.5 ) );
	float c3 = ( step( 6.5, a20 ) * step( a20, 7.5 ) );
	a5 = mix( mix( a5, a25.xyz, c2 ), vec3( 0.0022, 0.0028, 0.003 ), c3 );
	a11 = mix( mix( a11, vec3( 0.0, 0.25, 0.0 ), c2 ), vec3( 0.0, 1.0, 0.0 ), c3 );
	a17 = mix( mix( a17, ( a25.xyz * vec3( 0.012 ) ), c2 ), vec3( 0.0, 0.0, 0.0 ), c3 );
	a18 = ( a18 * ( 1.0 - max( c2, c3 ) ) );
	a11.y = ( a11.y * ( 1.0 - ( ( step( 4.5, a20 ) * step( a20, 5.5 ) ) * 0.7 ) ) );
	vec3 c4 = ( v_positionWorld - v_spot.xyz );
	vec3 c5 = vec3( sin( v_ride.z ), 0.0, ( - cos( v_ride.z ) ) );
	vec3 c6 = vec3( cos( v_ride.z ), 0.0, sin( v_ride.z ) );
	a26 = vec3( ( v_ride.x + dot( c4, c5 ) ), ( v_ride.y + dot( c4, c6 ) ), c4.y );
	normalViewGeometry = normalize( v_normalViewGeometry );
	normalView = ( normalViewGeometry * vec3( ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c7 = normalize( normalWorld );
	vec3 c8 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );

	if ( ( dot( c7, c8 ) > 0.0 ) ) {

		a27 = ( - c7 );

	} else {

		a27 = c7;

	}

	a28 = vec3( dot( a27, c5 ), dot( a27, c6 ), a27.y );
	a29 = ( ( a26.xz + v_spot.xz ) / vec2( 3.0 ) );
	a31 = false;

	if ( a31 ) {

		a32 = a29;
		a30 = vec2( a32.x, 1.0 - a32.y );

	} else {

		a30 = a29;

	}

	a33 = texture( u6, a30 );
	a34 = a33;

	if ( ( vy3.z > 6.5 ) ) {

		discard;
		

	}

	a35 = mix( a5, ( a5 * a19 ), a11.x );

	if ( ( vy4 > 0.02 ) ) {

		float c9 = ( ( ( fn10( ( vy5 * vec3( 3.1 ) ) ) * 1.0 ) + 0.0 ) + ( ( ( fn10( ( vy5 * vec3( 17.0 ) ) ) * 1.0 ) + 0.0 ) * 0.5 ) );
		float c10 = ( ( ( max( ( ( ( ( fn10( ( vy5 * vec3( 190.0, 7.0, 24.0 ) ) ) * 1.0 ) + 0.0 ) * 0.55 ) + ( c9 * 0.45 ) ), ( ( ( ( 1.0 - ( abs( ( ( fn10( ( vy5 * vec3( 4.0, 7.0, 5.0 ) ) ) * 1.0 ) + 0.0 ) ) * 26.0 ) ) * 0.4 ) + ( c9 * 0.4 ) ) - 0.16 ) ) + ( min( vy4, 0.7 ) * 0.42 ) ) - 0.4 ) * smoothstep( 0.03, 0.2, vy4 ) );
		float c11 = ( ( smoothstep( 0.02, 0.12, c10 ) * a11.x ) * 0.8 );
		a35 = ( mix( a35, mix( vec3( 0.1, 0.1, 0.105 ), vec3( 0.24, 0.24, 0.25 ), smoothstep( 0.1, 0.3, c10 ) ), c11 ) * vec3( ( 1.0 - ( vy4 * 0.35 ) ) ) );
		a17 = ( a17 * vec3( ( 1.0 - smoothstep( 0.3, 0.75, ( vy4 + ( ( ( fn10( ( vy5 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.2 ) ) ) ) ) );
		a11 = ( a11 * vec3( ( 1.0 - ( c11 * 0.8 ) ) ) );
		

	}

	float c12 = ( vy5.x / 1.475 );
	a36 = ( max( a11.z, ( smoothstep( 0.03, 0.2, a17.x ) * 1.0 ) ) * smoothstep( 0.36, 0.38, abs( c12 ) ) );
	a36 = max( a36, ( ( ( ( step( 0.23, a5.x ) * step( 0.06, a5.y ) ) * step( a5.y, 0.25 ) ) * step( a5.z, 0.03 ) ) * ( 1.0 - a11.x ) ) );

	if ( ( ( v_spot.w > 1.5 ) || ( ( v_spot.w * c12 ) > 0.01 ) ) ) {

		a37 = 1.0;

	} else {

		a37 = 0.0;

	}

	a38 = ( a36 * a37 );
	a17 = mix( a17, ( vec3( 1.0, 0.36, 0.02 ) * vec3( 0.55 ) ), a38 );
	a11 = ( a11 * vec3( 1.0, 1.0, ( 1.0 - a38 ) ) );
	float c13 = ( ( ( smoothstep( 0.75, 0.15, c4.y ) * 0.5 ) + 0.1 ) * ( ( vec4( a34.xyz, max( ( ( a34.w - 0.25 ) / 0.75 ), 0.0 ) ).w * 0.7 ) + 0.4 ) );
	a39 = vec3( 0.0, 0.0, 0.0 );

	if ( false ) {

		vec2 c14 = ( ( ( ( ( ( a26.yx - vec2( 0.0, -6000.0 ) ) + ( a28.yx * vec2( 1.6 ) ) ) - vec2( 0.0 ) ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		a40 = c14;
		a42 = false;

		if ( a42 ) {

			a43 = a40;
			a41 = vec2( a43.x, 1.0 - a43.y );

		} else {

			a41 = a40;

		}

		a44 = textureLod( u7, a41, 0.0 );
		a39 = ( ( a44.xyz * vec3( ( ( max( a28.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( a26.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		

	} else {

		a45 = vec3( 0.0, 0.0, 0.0 );
		a46 = floor( ( ( a26.x / 34.0 ) - 0.5 ) );
		float c15 = ( a46 + -1.0 );
		a47 = ( vec3( ( ( c15 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c16 = fract( ( ( floor( ( c15 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c17 = ( ( c15 + 0.5 ) * 34.0 );

		if ( ( ( c17 + ( step( c17, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a48 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c17 + ( step( c17, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a49 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c17 + ( step( c17, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a50 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c17 + ( step( c17, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a51 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a51 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a50 = a51;

				}

				a49 = a50;

			}

			a48 = a49;

		}

		float c18 = length( a47 );
		vec3 c19 = ( a47 / vec3( c18 ) );
		a45 = ( a45 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c16, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c16 ) ), a48, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c19 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c19.z ) * ( 1.75 - ( c19.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c18 * c18 ) ) ) ) );
		float c20 = ( a46 + 0.0 );
		a52 = ( vec3( ( ( c20 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c21 = fract( ( ( floor( ( c20 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c22 = ( ( c20 + 0.5 ) * 34.0 );

		if ( ( ( c22 + ( step( c22, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a53 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c22 + ( step( c22, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a54 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c22 + ( step( c22, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a55 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c22 + ( step( c22, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a56 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a56 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a55 = a56;

				}

				a54 = a55;

			}

			a53 = a54;

		}

		float c23 = length( a52 );
		vec3 c24 = ( a52 / vec3( c23 ) );
		a45 = ( a45 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c21, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c21 ) ), a53, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c24 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c24.z ) * ( 1.75 - ( c24.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c23 * c23 ) ) ) ) );
		float c25 = ( a46 + 1.0 );
		a57 = ( vec3( ( ( c25 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c26 = fract( ( ( floor( ( c25 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c27 = ( ( c25 + 0.5 ) * 34.0 );

		if ( ( ( c27 + ( step( c27, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a58 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c27 + ( step( c27, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a59 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c27 + ( step( c27, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a60 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c27 + ( step( c27, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a61 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a61 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a60 = a61;

				}

				a59 = a60;

			}

			a58 = a59;

		}

		float c28 = length( a57 );
		vec3 c29 = ( a57 / vec3( c28 ) );
		a45 = ( a45 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c26, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c26 ) ), a58, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c29 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c29.z ) * ( 1.75 - ( c29.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c28 * c28 ) ) ) ) );
		float c30 = ( a46 + 2.0 );
		a62 = ( vec3( ( ( c30 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a26 );
		float c31 = fract( ( ( floor( ( c30 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c32 = ( ( c30 + 0.5 ) * 34.0 );

		if ( ( ( c32 + ( step( c32, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a63 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c32 + ( step( c32, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a64 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c32 + ( step( c32, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a65 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c32 + ( step( c32, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a66 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a66 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a65 = a66;

				}

				a64 = a65;

			}

			a63 = a64;

		}

		float c33 = length( a62 );
		vec3 c34 = ( a62 / vec3( c33 ) );
		a45 = ( a45 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c31, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c31 ) ), a63, 1.0 ) * vec3( ( ( ( clamp( dot( a28, c34 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c34.z ) * ( 1.75 - ( c34.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c33 * c33 ) ) ) ) );
		vec2 c35 = vec2( ( -5.65 - a26.y ), ( 5.0 - a26.z ) );
		float c36 = max( length( c35 ), 0.18 );
		vec2 c37 = vec2( ( 5.65 - a26.y ), ( 5.0 - a26.z ) );
		float c38 = max( length( c37 ), 0.18 );
		float c39 = ( ( a26.x / 83.0 ) + -1.0 );
		vec2 c40 = vec2( ( -10.5 - a26.y ), ( 5.0 - a26.z ) );
		float c41 = dot( c40, c40 );
		float c42 = ( ( a26.x / 61.0 ) + 1.0 );
		vec2 c43 = vec2( ( 10.5 - a26.y ), ( 5.0 - a26.z ) );
		float c44 = dot( c43, c43 );
		a39 = ( mix( ( ( a45 * vec3( 1.0 ) ) * vec3( 1.9 ) ), ( car_n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( a28.yz, ( c35 / vec2( c36 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c36 ) * ( ( ( ( cos( ( a26.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c36 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( a28.yz, ( c37 / vec2( c38 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c38 ) * ( ( ( ( cos( ( a26.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c38 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( a26.x - car_n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( car_n_tunnel.y - a26.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( c39, ( c39 + 2.1 ), ( c39 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a28.yz, ( c40 / vec2( max( sqrt( c41 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c41 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( c42, ( c42 + 2.1 ), ( c42 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a28.yz, ( c43 / vec2( max( sqrt( c44 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c44 * 0.02 ) + 1.0 ) ) ) ) ) * car_n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( a26.x - car_n_street.x ) ) * smoothstep( -12.0, 12.0, ( car_n_street.y - a26.x ) ) ), step( a26.x, ( 0.0 - 1000.0 ) ) ) ) ) );
		

	}

	a67 = vec3( 0.0, 0.0, 0.0 );
	a68 = 1.0;

	for ( int i = 0; i < car_n_count; i ++ ) {

		a69 = texelFetch( car_numbers, ivec2( int( ( i + 0 ) ), 3 ), 0 );
		float c45 = ( a26.y - a69.y );
		float c46 = cos( a69.z );
		float c47 = ( a26.x - a69.x );
		float c48 = sin( a69.z );
		a70 = vec2( ( ( c45 * c46 ) - ( c47 * c48 ) ), ( ( c47 * c46 ) + ( c45 * c48 ) ) );

		if ( ( ( ( a70.y > -14.0 ) && ( a70.y < 75.0 ) ) && ( abs( a70.x ) < 24.0 ) ) ) {

			vec2 c49 = ( abs( a70 ) - ( texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).yx - vec2( 0.1 ) ) );
			a68 = ( a68 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( c49, 0.0 ) ) + min( max( c49.x, c49.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, a26.z ) ) );
			a71 = ( a70.y - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a67 = ( a67 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - pow( ( a70.x / ( ( a71 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - pow( ( ( a70.x - ( a71 * 0.05 ) ) / ( ( a71 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( a26.z - 0.62 ) + ( a71 * 0.011 ) ) ) ) * clamp( ( ( ( ( a28.z * 0.62 ) / ( ( max( a71, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( a28.x * cos( a69.z ) ) + ( a28.y * sin( a69.z ) ) ) ), 0.0 ) ) + ( abs( ( ( a28.y * cos( a69.z ) ) - ( a28.x * sin( a69.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, a71 ) ) * ( 17.0 / pow( ( ( max( a71, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).w ) * 1.0 ) ) ) );
			float c50 = ( ( - a70.y ) - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a67 = ( a67 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( pow( max( c50, 0.0 ), 2.0 ) + ( pow( a70.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, c50 ) ) * ( ( a69.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, a26.z ) ) ) );
			

		}


	}


	if ( ( ( car_n_beacon.x + car_n_beacon.y ) > 0.01 ) ) {

		float c51 = ( a26.y - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).y );
		float c52 = cos( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		float c53 = ( a26.x - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).x );
		float c54 = sin( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		a72 = vec2( ( ( c51 * c52 ) - ( c53 * c54 ) ), ( ( c53 * c52 ) + ( c51 * c54 ) ) );
		float c55 = length( a72 );
		vec2 c56 = ( a72 / vec2( max( c55, 0.01 ) ) );
		vec2 c57 = vec2( sin( car_n_beacon.z ), cos( car_n_beacon.z ) );
		float c58 = ( smoothstep( 1.2, 3.6, c55 ) / ( ( ( c55 * c55 ) * 0.016 ) + 1.0 ) );
		a67 = ( a67 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( car_n_beacon.x * ( ( pow( max( dot( c56, c57 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * c58 ) ) ) );
		a67 = ( a67 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( car_n_beacon.y * ( ( pow( max( ( - dot( c56, c57 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * c58 ) ) ) );
		

	}

	float c59 = ( ( smoothstep( 0.02, 0.5, c4.y ) * 0.75 ) + 0.25 );
	vec3 c60 = reflect( c8, a27 );
	a73 = textureLod( car_env, c60, mix( 2.6, 1.4, a11.y ) );
	vec3 c61 = min( a73.xyz, 6.0 );
	float c62 = step( v_ride.w, -0.5 );
	DiffuseColor = vec4( mix( vec3( 0.011, 0.0105, 0.01 ), mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( ( ( mix( a35, vec3( 0.07, 0.062, 0.052 ), ( c13 * ( 1.0 - ( a11.y * 0.7 ) ) ) ) * ( ( ( a39 * vec3( 0.9 ) ) + ( vec4( a67, a68 ).xyz * vec3( 0.8 ) ) ) + ( vec3( 0.035, 0.03, 0.03 ) * vec3( ( ( a28.z * 0.5 ) + 0.6 ) ) ) ) ) * vec3( c59 ) ) * vec3( mix( 1.0, 0.25, a11.y ) ) ) + ( c61 * vec3( ( ( ( ( ( pow( ( 1.0 - max( dot( a27, ( - c8 ) ), 0.0 ) ), 5.0 ) * 0.9 ) + mix( 0.045, 0.07, a11.y ) ) * max( a11.x, a11.y ) ) * c59 ) * ( 1.0 - c13 ) ) ) ) ) + ( ( ( ( ( c61 * a5 ) * vec3( a18 ) ) * vec3( c59 ) ) * vec3( ( 1.0 - c13 ) ) ) * vec3( 0.55 ) ) ) + ( ( ( a17 * vec3( ( ( mix( 1.0, ( ( v_ride.w * 5.0 ) + 0.75 ), a11.z ) * ( 1.0 - c62 ) ) + ( c62 * 0.004 ) ) ) ) * vec3( mix( 16.0, 5.0, a11.z ) ) ) * vec3( ( ( car_n_mirrored * 3.0 ) + 1.0 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), float( FRONT_FACING ) ), 1.0 );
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

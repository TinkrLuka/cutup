// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// cracked.glass right a.12, cracked.glass right a.13, cracked.glass right a.14, cracked.glass right a.15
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
uniform vec4 u0;
uniform sampler2D u1 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u10 : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D u11 : filter_linear, repeat_disable;
uniform sampler2D u2 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u3 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2DArray u4 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec4 u5[13];
uniform sampler2DArray u6 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform vec4 u7[13];
uniform vec4 u8[13];
uniform sampler2D u9 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
instance uniform int who = 0;
varying vec3 v_positionWorld;
varying vec3 v_normalViewGeometry;
varying float vy0;
varying vec2 vy1;
varying vec3 vy2;
varying vec3 vy3;
varying float vy4;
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

uvec3 fn11 ( uint a, uint b, uint c ) {

	uint a0;
	uint a1;
	uint a2;

	a0 = a;
	a1 = b;
	a2 = c;
	a0 = ( a0 - a2 );
	a0 = ( a0 ^ fn2( a2, 4 ) );
	a2 = ( a2 + a1 );
	a1 = ( a1 - a0 );
	a1 = ( a1 ^ fn2( a0, 6 ) );
	a0 = ( a0 + a2 );
	a2 = ( a2 - a1 );
	a2 = ( a2 ^ fn2( a1, 8 ) );
	a1 = ( a1 + a0 );
	a0 = ( a0 - a2 );
	a0 = ( a0 ^ fn2( a2, 16 ) );
	a2 = ( a2 + a1 );
	a1 = ( a1 - a0 );
	a1 = ( a1 ^ fn2( a0, 19 ) );
	a0 = ( a0 + a2 );
	a2 = ( a2 - a1 );
	a2 = ( a2 ^ fn2( a1, 4 ) );
	a1 = ( a1 + a0 );

	return uvec3( a0, a1, a2 );

}

float fn12 ( uint bits ) {

	uint a0;

	a0 = bits;

	return ( float( a0 ) / 4294967295.0 );

}

vec3 fn13 ( vec3 position ) {

	vec3 a0;
	int a1;
	int a2;
	int a3;
	uint a4;
	uint a5;
	uint a6;
	uint a7;
	uvec3 a8;

	a0 = position;
	a1 = int( floor( a0.x ) );
	a2 = int( floor( a0.y ) );
	a3 = int( floor( a0.z ) );
	a4 = 3735928588u;
	a5 = 0u;
	a6 = 0u;
	a7 = 0u;
	a7 = a4;
	a6 = a7;
	a5 = a6;
	a5 = ( a5 + uint( a1 ) );
	a6 = ( a6 + uint( a2 ) );
	a7 = ( a7 + uint( a3 ) );
	a8 = fn11( a5, a6, a7 );

	return vec3( fn12( fn3( a8.x, a8.y, a8.z ) ), fn12( fn3( ( a8.x + 1u ), a8.y, a8.z ) ), fn12( fn3( ( a8.x + 2u ), a8.y, a8.z ) ) );

}

float fn14 ( vec3 p, int x, int y, int z, int xoff, int yoff, int zoff, float jitter, int metric ) {

	int a0;
	float a1;
	int a2;
	int a3;
	int a4;
	int a5;
	int a6;
	int a7;
	vec3 a8;
	vec3 a9;
	vec3 a10;
	vec3 a11;

	a0 = metric;
	a1 = jitter;
	a2 = zoff;
	a3 = yoff;
	a4 = xoff;
	a5 = z;
	a6 = y;
	a7 = x;
	a8 = p;
	a9 = fn13( vec3( float( ( a7 + a4 ) ), float( ( a6 + a3 ) ), float( ( a5 + a2 ) ) ) );
	a9 = ( a9 - vec3( 0.5 ) );
	a9 = ( a9 * vec3( a1 ) );
	a9 = ( a9 + vec3( 0.5 ) );
	a10 = ( vec3( float( a7 ), float( a6 ), float( a5 ) ) + a9 );
	a11 = ( a10 - a8 );

	if ( ( a0 == 2 ) ) {

		return ( ( abs( a11.x ) + abs( a11.y ) ) + abs( a11.z ) );

	}


	if ( ( a0 == 3 ) ) {

		return max( max( abs( a11.x ), abs( a11.y ) ), abs( a11.z ) );

	}


	return dot( a11, a11 );

}

vec2 fn15 ( vec3 p, float jitter, int metric ) {

	int a0;
	float a1;
	vec3 a2;
	int a3;
	int a4;
	int a5;
	float a6;
	float a8;
	float a10;
	vec3 a12;
	vec2 a13;
	float a14;

	a0 = metric;
	a1 = jitter;
	a2 = p;
	a3 = 0;
	a4 = 0;
	a5 = 0;
	a6 = a2.x;
	a3 = fn0( a6 );
	float a7 = ( a6 - float( a3 ) );
	a8 = a2.y;
	a4 = fn0( a8 );
	float a9 = ( a8 - float( a4 ) );
	a10 = a2.z;
	a5 = fn0( a10 );
	float a11 = ( a10 - float( a5 ) );
	a12 = vec3( a7, a9, a11 );
	a13 = vec2( 1000000.0, 1000000.0 );

	for ( int x = -1; x <= 1; x ++ ) {


		for ( int y = -1; y <= 1; y ++ ) {


			for ( int z = -1; z <= 1; z ++ ) {

				a14 = fn14( a12, x, y, z, a3, a4, a5, a1, a0 );

				if ( ( a14 < a13.x ) ) {

					a13.y = a13.x;
					a13.x = a14;
					

				} else {


					if ( ( a14 < a13.y ) ) {

						a13.y = a14;
						

					}

					

				}


			}


		}


	}


	if ( ( a0 == 0 ) ) {

		a13 = sqrt( a13 );
		

	}


	return a13;

}
void vertex() {
	vec3 position = VERTEX;
	vec3 normal = NORMAL;
	vec3 positionLocal;
	vec3 v_positionView;
	vec3 a0;
	vec3 normalLocal;
	mat4 modelViewMatrix;

	{ int i = who; v_ride = texelFetch( car_rides, ivec2( i, 0 ), 0 ); v_spot = texelFetch( car_rides, ivec2( i, 1 ), 0 ); v_tint = texelFetch( car_rides, ivec2( i, 2 ), 0 ); }

	positionLocal = position;

	if ( ( ( ( CUSTOM1.xyz.z > -0.5 ) && ( CUSTOM1.xyz.z < 2.5 ) ) && ( abs( ( CUSTOM1.xyz.z - floor( ( u0.w / 1024.0 ) ) ) ) > 0.5 ) ) ) {

		a0 = vec3( 0.0, 0.5, 0.0 );

	} else {

		a0 = positionLocal;

	}

	positionLocal = a0;
	vy1 = UV;
	vy0 = CUSTOM1.xyz.z;
	vy2 = CUSTOM1.xyz;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	vy3 = position;
	vy4 = CUSTOM0.y;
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
	vec3 a47;
	float a48;
	float a49;
	float a50;
	vec3 a51;
	vec2 a52;
	vec2 a53;
	bool a54;
	vec2 a55;
	vec4 a56;
	vec3 a57;
	float a58;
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
	vec3 a79;
	float a80;
	vec4 a81;
	vec2 a82;
	float a83;
	vec2 a84;
	vec4 a85;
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

	a5 = texture( u1, a2 );
	a6 = a5.xyz;
	a7 = vy1;
	a9 = false;

	if ( a9 ) {

		a10 = a7;
		a8 = vec2( a10.x, 1.0 - a10.y );

	} else {

		a8 = a7;

	}

	a11 = texture( u2, a8 );
	a12 = a11.xyz;
	a13 = vy1;
	a15 = false;

	if ( a15 ) {

		a16 = a13;
		a14 = vec2( a16.x, 1.0 - a16.y );

	} else {

		a14 = a13;

	}

	a17 = texture( u3, a14 );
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
	a26 = texture( u4, vec3( a23, int( ( u5[ c0 ].xy.y + 0.5 ) ) ) );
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

	a32 = texture( u6, vec3( a29, int( ( u5[ c0 ].xy.x + 0.5 ) ) ) );
	vec2 c2 = smoothstep( vec2( 0.35 ), vec2( 0.65 ), a32.xy );
	a20 = mix( mix( a20, u7[ c0 ].xyz, c2.x ), u8[ c0 ].xyz, c2.y );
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

	a37 = texture( u9, a34 );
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
	normalView = ( normalViewGeometry * vec3( ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 ) ) );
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

	a45 = texture( u10, a42 );
	a46 = a45;
	float c10 = length( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	float c11 = ( ( c10 * 0.0035 ) + 0.02 );
	float c12 = max( ( smoothstep( c11, 0.0, ( fn15( ( ( vy3 * vec3( 4.5 ) ) + vec3( ( ( ( fn10( ( vy3 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.12 ) ) ), 1.0, 1 ).y - fn15( ( ( vy3 * vec3( 4.5 ) ) + vec3( ( ( ( fn10( ( vy3 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.12 ) ) ), 1.0, 1 ).x ) ) * ( ( smoothstep( 45.0, 12.0, c10 ) * 0.6 ) + 0.15 ) ), ( ( smoothstep( ( c11 * 2.0 ), 0.0, ( fn15( ( vy3 * vec3( 17.0 ) ), 1.0, 1 ).y - fn15( ( vy3 * vec3( 17.0 ) ), 1.0, 1 ).x ) ) * 0.22 ) * smoothstep( 9.0, 3.0, c10 ) ) );
	a12.y = ( a12.y * ( 1.0 - ( c12 * 0.6 ) ) );
	a47 = mix( mix( a6, ( a6 * a20 ), a12.x ), vec3( 0.42, 0.47, 0.47 ), ( ( c12 + 0.05 ) * a12.y ) );

	if ( ( vy4 > 0.02 ) ) {

		float c13 = ( ( ( fn10( ( vy3 * vec3( 3.1 ) ) ) * 1.0 ) + 0.0 ) + ( ( ( fn10( ( vy3 * vec3( 17.0 ) ) ) * 1.0 ) + 0.0 ) * 0.5 ) );
		float c14 = ( ( ( max( ( ( ( ( fn10( ( vy3 * vec3( 190.0, 7.0, 24.0 ) ) ) * 1.0 ) + 0.0 ) * 0.55 ) + ( c13 * 0.45 ) ), ( ( ( ( 1.0 - ( abs( ( ( fn10( ( vy3 * vec3( 4.0, 7.0, 5.0 ) ) ) * 1.0 ) + 0.0 ) ) * 26.0 ) ) * 0.4 ) + ( c13 * 0.4 ) ) - 0.16 ) ) + ( min( vy4, 0.7 ) * 0.42 ) ) - 0.4 ) * smoothstep( 0.03, 0.2, vy4 ) );
		float c15 = ( ( smoothstep( 0.02, 0.12, c14 ) * a12.x ) * 0.8 );
		a47 = ( mix( a47, mix( vec3( 0.1, 0.1, 0.105 ), vec3( 0.24, 0.24, 0.25 ), smoothstep( 0.1, 0.3, c14 ) ), c15 ) * vec3( ( 1.0 - ( vy4 * 0.35 ) ) ) );
		a18 = ( a18 * vec3( ( 1.0 - smoothstep( 0.3, 0.75, ( vy4 + ( ( ( fn10( ( vy3 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.2 ) ) ) ) ) );
		a12 = ( a12 * vec3( ( 1.0 - ( c15 * 0.8 ) ) ) );
		

	}

	float c16 = ( vy3.x / 1.695 );
	a48 = ( max( 0.0, ( smoothstep( 0.03, 0.2, a18.x ) * ( 1.0 - a12.z ) ) ) * smoothstep( 0.36, 0.38, abs( c16 ) ) );
	a48 = max( a48, ( ( ( ( step( 0.23, a6.x ) * step( 0.06, a6.y ) ) * step( a6.y, 0.25 ) ) * step( a6.z, 0.03 ) ) * ( 1.0 - a12.x ) ) );

	if ( ( ( v_spot.w > 1.5 ) || ( ( v_spot.w * c16 ) > 0.01 ) ) ) {

		a49 = 1.0;

	} else {

		a49 = 0.0;

	}

	a50 = ( a48 * a49 );
	a18 = mix( a18, ( vec3( 1.0, 0.36, 0.02 ) * vec3( 0.55 ) ), a50 );
	a12 = ( a12 * vec3( 1.0, 1.0, ( 1.0 - a50 ) ) );
	float c17 = ( ( ( smoothstep( 0.75, 0.15, c5.y ) * 0.5 ) + 0.1 ) * ( ( vec4( a46.xyz, max( ( ( a46.w - 0.25 ) / 0.75 ), 0.0 ) ).w * 0.7 ) + 0.4 ) );
	a51 = vec3( 0.0, 0.0, 0.0 );

	if ( false ) {

		vec2 c18 = ( ( ( ( ( ( a38.yx - vec2( 0.0, -6000.0 ) ) + ( a40.yx * vec2( 1.6 ) ) ) - vec2( 0.0 ) ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		a52 = c18;
		a54 = false;

		if ( a54 ) {

			a55 = a52;
			a53 = vec2( a55.x, 1.0 - a55.y );

		} else {

			a53 = a52;

		}

		a56 = textureLod( u11, a53, 0.0 );
		a51 = ( ( a56.xyz * vec3( ( ( max( a40.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( a38.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		

	} else {

		a57 = vec3( 0.0, 0.0, 0.0 );
		a58 = floor( ( ( a38.x / 34.0 ) - 0.5 ) );
		float c19 = ( a58 + -1.0 );
		a59 = ( vec3( ( ( c19 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c20 = fract( ( ( floor( ( c19 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c21 = ( ( c19 + 0.5 ) * 34.0 );

		if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a60 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a61 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a62 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a63 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a63 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a62 = a63;

				}

				a61 = a62;

			}

			a60 = a61;

		}

		float c22 = length( a59 );
		vec3 c23 = ( a59 / vec3( c22 ) );
		a57 = ( a57 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c20, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c20 ) ), a60, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c23 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c23.z ) * ( 1.75 - ( c23.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c22 * c22 ) ) ) ) );
		float c24 = ( a58 + 0.0 );
		a64 = ( vec3( ( ( c24 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c25 = fract( ( ( floor( ( c24 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c26 = ( ( c24 + 0.5 ) * 34.0 );

		if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a65 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a66 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a67 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a68 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a68 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a67 = a68;

				}

				a66 = a67;

			}

			a65 = a66;

		}

		float c27 = length( a64 );
		vec3 c28 = ( a64 / vec3( c27 ) );
		a57 = ( a57 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c25, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c25 ) ), a65, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c28 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c28.z ) * ( 1.75 - ( c28.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c27 * c27 ) ) ) ) );
		float c29 = ( a58 + 1.0 );
		a69 = ( vec3( ( ( c29 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c30 = fract( ( ( floor( ( c29 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c31 = ( ( c29 + 0.5 ) * 34.0 );

		if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a70 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a71 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a72 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a73 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a73 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a72 = a73;

				}

				a71 = a72;

			}

			a70 = a71;

		}

		float c32 = length( a69 );
		vec3 c33 = ( a69 / vec3( c32 ) );
		a57 = ( a57 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c30, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c30 ) ), a70, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c33 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c33.z ) * ( 1.75 - ( c33.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c32 * c32 ) ) ) ) );
		float c34 = ( a58 + 2.0 );
		a74 = ( vec3( ( ( c34 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a38 );
		float c35 = fract( ( ( floor( ( c34 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c36 = ( ( c34 + 0.5 ) * 34.0 );

		if ( ( ( c36 + ( step( c36, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a75 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c36 + ( step( c36, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a76 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c36 + ( step( c36, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a77 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c36 + ( step( c36, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a78 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a78 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a77 = a78;

				}

				a76 = a77;

			}

			a75 = a76;

		}

		float c37 = length( a74 );
		vec3 c38 = ( a74 / vec3( c37 ) );
		a57 = ( a57 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c35, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c35 ) ), a75, 1.0 ) * vec3( ( ( ( clamp( dot( a40, c38 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c38.z ) * ( 1.75 - ( c38.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c37 * c37 ) ) ) ) );
		vec2 c39 = vec2( ( -5.65 - a38.y ), ( 5.0 - a38.z ) );
		float c40 = max( length( c39 ), 0.18 );
		vec2 c41 = vec2( ( 5.65 - a38.y ), ( 5.0 - a38.z ) );
		float c42 = max( length( c41 ), 0.18 );
		float c43 = ( ( a38.x / 83.0 ) + -1.0 );
		vec2 c44 = vec2( ( -10.5 - a38.y ), ( 5.0 - a38.z ) );
		float c45 = dot( c44, c44 );
		float c46 = ( ( a38.x / 61.0 ) + 1.0 );
		vec2 c47 = vec2( ( 10.5 - a38.y ), ( 5.0 - a38.z ) );
		float c48 = dot( c47, c47 );
		a51 = ( mix( ( ( a57 * vec3( 1.0 ) ) * vec3( 1.9 ) ), ( car_n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( a40.yz, ( c39 / vec2( c40 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c40 ) * ( ( ( ( cos( ( a38.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c40 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( a40.yz, ( c41 / vec2( c42 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c42 ) * ( ( ( ( cos( ( a38.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c42 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( a38.x - car_n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( car_n_tunnel.y - a38.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( c43, ( c43 + 2.1 ), ( c43 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a40.yz, ( c44 / vec2( max( sqrt( c45 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c45 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( c46, ( c46 + 2.1 ), ( c46 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a40.yz, ( c47 / vec2( max( sqrt( c48 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c48 * 0.02 ) + 1.0 ) ) ) ) ) * car_n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( a38.x - car_n_street.x ) ) * smoothstep( -12.0, 12.0, ( car_n_street.y - a38.x ) ) ), step( a38.x, ( 0.0 - 1000.0 ) ) ) ) ) );
		

	}

	a79 = vec3( 0.0, 0.0, 0.0 );
	a80 = 1.0;

	for ( int i = 0; i < car_n_count; i ++ ) {

		a81 = texelFetch( car_numbers, ivec2( int( ( i + 0 ) ), 3 ), 0 );
		float c49 = ( a38.y - a81.y );
		float c50 = cos( a81.z );
		float c51 = ( a38.x - a81.x );
		float c52 = sin( a81.z );
		a82 = vec2( ( ( c49 * c50 ) - ( c51 * c52 ) ), ( ( c51 * c50 ) + ( c49 * c52 ) ) );

		if ( ( ( ( a82.y > -14.0 ) && ( a82.y < 75.0 ) ) && ( abs( a82.x ) < 24.0 ) ) ) {

			vec2 c53 = ( abs( a82 ) - ( texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).yx - vec2( 0.1 ) ) );
			a80 = ( a80 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( c53, 0.0 ) ) + min( max( c53.x, c53.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, a38.z ) ) );
			a83 = ( a82.y - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a79 = ( a79 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - pow( ( a82.x / ( ( a83 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - pow( ( ( a82.x - ( a83 * 0.05 ) ) / ( ( a83 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( a38.z - 0.62 ) + ( a83 * 0.011 ) ) ) ) * clamp( ( ( ( ( a40.z * 0.62 ) / ( ( max( a83, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( a40.x * cos( a81.z ) ) + ( a40.y * sin( a81.z ) ) ) ), 0.0 ) ) + ( abs( ( ( a40.y * cos( a81.z ) ) - ( a40.x * sin( a81.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, a83 ) ) * ( 17.0 / pow( ( ( max( a83, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).w ) * 1.0 ) ) ) );
			float c54 = ( ( - a82.y ) - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a79 = ( a79 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( pow( max( c54, 0.0 ), 2.0 ) + ( pow( a82.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, c54 ) ) * ( ( a81.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, a38.z ) ) ) );
			

		}


	}


	if ( ( ( car_n_beacon.x + car_n_beacon.y ) > 0.01 ) ) {

		float c55 = ( a38.y - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).y );
		float c56 = cos( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		float c57 = ( a38.x - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).x );
		float c58 = sin( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		a84 = vec2( ( ( c55 * c56 ) - ( c57 * c58 ) ), ( ( c57 * c56 ) + ( c55 * c58 ) ) );
		float c59 = length( a84 );
		vec2 c60 = ( a84 / vec2( max( c59, 0.01 ) ) );
		vec2 c61 = vec2( sin( car_n_beacon.z ), cos( car_n_beacon.z ) );
		float c62 = ( smoothstep( 1.2, 3.6, c59 ) / ( ( ( c59 * c59 ) * 0.016 ) + 1.0 ) );
		a79 = ( a79 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( car_n_beacon.x * ( ( pow( max( dot( c60, c61 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * c62 ) ) ) );
		a79 = ( a79 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( car_n_beacon.y * ( ( pow( max( ( - dot( c60, c61 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * c62 ) ) ) );
		

	}

	float c63 = ( ( smoothstep( 0.02, 0.5, c5.y ) * 0.75 ) + 0.25 );
	vec3 c64 = reflect( c9, a39 );
	a85 = textureLod( car_env, c64, mix( 2.6, 1.4, a12.y ) );
	vec3 c65 = min( a85.xyz, 6.0 );
	float c66 = step( v_ride.w, -0.5 );
	DiffuseColor = vec4( mix( vec3( 0.011, 0.0105, 0.01 ), mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( ( ( mix( a47, vec3( 0.07, 0.062, 0.052 ), ( c17 * ( 1.0 - ( a12.y * 0.7 ) ) ) ) * ( ( ( a51 * vec3( 0.9 ) ) + ( vec4( a79, a80 ).xyz * vec3( 0.8 ) ) ) + ( vec3( 0.035, 0.03, 0.03 ) * vec3( ( ( a40.z * 0.5 ) + 0.6 ) ) ) ) ) * vec3( c63 ) ) * vec3( mix( 1.0, 0.25, a12.y ) ) ) + ( c65 * vec3( ( ( ( ( ( pow( ( 1.0 - max( dot( a39, ( - c9 ) ), 0.0 ) ), 5.0 ) * 0.9 ) + mix( 0.045, 0.07, a12.y ) ) * max( a12.x, a12.y ) ) * c63 ) * ( 1.0 - c17 ) ) ) ) ) + ( ( ( ( ( c65 * a6 ) * vec3( a19 ) ) * vec3( c63 ) ) * vec3( ( 1.0 - c17 ) ) ) * vec3( 0.55 ) ) ) + ( ( ( a18 * vec3( ( ( mix( 1.0, ( ( v_ride.w * 5.0 ) + 0.75 ), a12.z ) * ( 1.0 - c66 ) ) + ( c66 * 0.004 ) ) ) ) * vec3( mix( 16.0, 5.0, a12.z ) ) ) * vec3( ( ( car_n_mirrored * 3.0 ) + 1.0 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), float( FRONT_FACING ) ), 1.0 );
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

// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// cracked.glass right a, cracked.glass right a.2, cracked.glass right a.3, cracked.glass right a.4, cracked.glass right a.5, cracked.glass right a.6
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
uniform float k0;
uniform float m_opacity;
uniform sampler2D u0 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u1 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u2 : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u3 : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D u4 : filter_linear, repeat_disable;
instance uniform int who = 0;
varying vec3 v_positionWorld;
varying vec3 v_normalViewGeometry;
varying vec2 vy0;
varying vec3 vy1;
varying float vy2;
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
	vec3 normalLocal;
	mat4 modelViewMatrix;

	{ int i = who; v_ride = texelFetch( car_rides, ivec2( i, 0 ), 0 ); v_spot = texelFetch( car_rides, ivec2( i, 1 ), 0 ); v_tint = texelFetch( car_rides, ivec2( i, 2 ), 0 ); }

	vy0 = UV;
	positionLocal = position;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	vy1 = position;
	vy2 = CUSTOM0.y;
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
	vec3 a28;
	float a29;
	float a30;
	float a31;
	vec3 a32;
	vec2 a33;
	vec2 a34;
	bool a35;
	vec2 a36;
	vec4 a37;
	vec3 a38;
	float a39;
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
	vec3 a60;
	float a61;
	vec4 a62;
	vec2 a63;
	float a64;
	vec2 a65;
	vec4 a66;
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
	normalView = ( normalViewGeometry * vec3( ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 ) ) );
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
	float c5 = length( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	float c6 = ( ( c5 * 0.0035 ) + 0.02 );
	float c7 = max( ( smoothstep( c6, 0.0, ( fn15( ( ( vy1 * vec3( 4.5 ) ) + vec3( ( ( ( fn10( ( vy1 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.12 ) ) ), 1.0, 1 ).y - fn15( ( ( vy1 * vec3( 4.5 ) ) + vec3( ( ( ( fn10( ( vy1 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.12 ) ) ), 1.0, 1 ).x ) ) * ( ( smoothstep( 45.0, 12.0, c5 ) * 0.6 ) + 0.15 ) ), ( ( smoothstep( ( c6 * 2.0 ), 0.0, ( fn15( ( vy1 * vec3( 17.0 ) ), 1.0, 1 ).y - fn15( ( vy1 * vec3( 17.0 ) ), 1.0, 1 ).x ) ) * 0.22 ) * smoothstep( 9.0, 3.0, c5 ) ) );
	a11.y = ( a11.y * ( 1.0 - ( c7 * 0.6 ) ) );
	a28 = mix( mix( a5, ( a5 * a18 ), a11.x ), vec3( 0.42, 0.47, 0.47 ), ( ( c7 + 0.05 ) * a11.y ) );

	if ( ( vy2 > 0.02 ) ) {

		float c8 = ( ( ( fn10( ( vy1 * vec3( 3.1 ) ) ) * 1.0 ) + 0.0 ) + ( ( ( fn10( ( vy1 * vec3( 17.0 ) ) ) * 1.0 ) + 0.0 ) * 0.5 ) );
		float c9 = ( ( ( max( ( ( ( ( fn10( ( vy1 * vec3( 190.0, 7.0, 24.0 ) ) ) * 1.0 ) + 0.0 ) * 0.55 ) + ( c8 * 0.45 ) ), ( ( ( ( 1.0 - ( abs( ( ( fn10( ( vy1 * vec3( 4.0, 7.0, 5.0 ) ) ) * 1.0 ) + 0.0 ) ) * 26.0 ) ) * 0.4 ) + ( c8 * 0.4 ) ) - 0.16 ) ) + ( min( vy2, 0.7 ) * 0.42 ) ) - 0.4 ) * smoothstep( 0.03, 0.2, vy2 ) );
		float c10 = ( ( smoothstep( 0.02, 0.12, c9 ) * a11.x ) * 0.8 );
		a28 = ( mix( a28, mix( vec3( 0.1, 0.1, 0.105 ), vec3( 0.24, 0.24, 0.25 ), smoothstep( 0.1, 0.3, c9 ) ), c10 ) * vec3( ( 1.0 - ( vy2 * 0.35 ) ) ) );
		a17 = ( a17 * vec3( ( 1.0 - smoothstep( 0.3, 0.75, ( vy2 + ( ( ( fn10( ( vy1 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.2 ) ) ) ) ) );
		a11 = ( a11 * vec3( ( 1.0 - ( c10 * 0.8 ) ) ) );
		

	}

	float c11 = ( vy1.x / k0 );
	a29 = ( max( a11.z, ( smoothstep( 0.03, 0.2, a17.x ) * 1.0 ) ) * smoothstep( 0.36, 0.38, abs( c11 ) ) );
	a29 = max( a29, ( ( ( ( step( 0.23, a5.x ) * step( 0.06, a5.y ) ) * step( a5.y, 0.25 ) ) * step( a5.z, 0.03 ) ) * ( 1.0 - a11.x ) ) );

	if ( ( ( v_spot.w > 1.5 ) || ( ( v_spot.w * c11 ) > 0.01 ) ) ) {

		a30 = 1.0;

	} else {

		a30 = 0.0;

	}

	a31 = ( a29 * a30 );
	a17 = mix( a17, ( vec3( 1.0, 0.36, 0.02 ) * vec3( 0.55 ) ), a31 );
	a11 = ( a11 * vec3( 1.0, 1.0, ( 1.0 - a31 ) ) );
	float c12 = ( ( ( smoothstep( 0.75, 0.15, c0.y ) * 0.5 ) + 0.1 ) * ( ( vec4( a27.xyz, max( ( ( a27.w - 0.25 ) / 0.75 ), 0.0 ) ).w * 0.7 ) + 0.4 ) );
	a32 = vec3( 0.0, 0.0, 0.0 );

	if ( false ) {

		vec2 c13 = ( ( ( ( ( ( a19.yx - vec2( 0.0, -6000.0 ) ) + ( a21.yx * vec2( 1.6 ) ) ) - vec2( 0.0 ) ) / vec2( 2.0 ) ) + vec2( 0.5 ) ) / vec2( 640.0 ) );
		a33 = c13;
		a35 = false;

		if ( a35 ) {

			a36 = a33;
			a34 = vec2( a36.x, 1.0 - a36.y );

		} else {

			a34 = a33;

		}

		a37 = textureLod( u4, a34, 0.0 );
		a32 = ( ( a37.xyz * vec3( ( ( max( a21.z, 0.0 ) * 0.6 ) + 0.4 ) ) ) * vec3( exp( ( max( ( a19.z - 5.0 ), 0.0 ) * -0.11 ) ) ) );
		

	} else {

		a38 = vec3( 0.0, 0.0, 0.0 );
		a39 = floor( ( ( a19.x / 34.0 ) - 0.5 ) );
		float c14 = ( a39 + -1.0 );
		a40 = ( vec3( ( ( c14 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c15 = fract( ( ( floor( ( c14 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c16 = ( ( c14 + 0.5 ) * 34.0 );

		if ( ( ( c16 + ( step( c16, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a41 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c16 + ( step( c16, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a42 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c16 + ( step( c16, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a43 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c16 + ( step( c16, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a44 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a44 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a43 = a44;

				}

				a42 = a43;

			}

			a41 = a42;

		}

		float c17 = length( a40 );
		vec3 c18 = ( a40 / vec3( c17 ) );
		a38 = ( a38 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c15, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c15 ) ), a41, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c18 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c18.z ) * ( 1.75 - ( c18.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c17 * c17 ) ) ) ) );
		float c19 = ( a39 + 0.0 );
		a45 = ( vec3( ( ( c19 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c20 = fract( ( ( floor( ( c19 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c21 = ( ( c19 + 0.5 ) * 34.0 );

		if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a46 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a47 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a48 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c21 + ( step( c21, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a49 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a49 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a48 = a49;

				}

				a47 = a48;

			}

			a46 = a47;

		}

		float c22 = length( a45 );
		vec3 c23 = ( a45 / vec3( c22 ) );
		a38 = ( a38 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c20, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c20 ) ), a46, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c23 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c23.z ) * ( 1.75 - ( c23.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c22 * c22 ) ) ) ) );
		float c24 = ( a39 + 1.0 );
		a50 = ( vec3( ( ( c24 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c25 = fract( ( ( floor( ( c24 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c26 = ( ( c24 + 0.5 ) * 34.0 );

		if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a51 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a52 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a53 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c26 + ( step( c26, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a54 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a54 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a53 = a54;

				}

				a52 = a53;

			}

			a51 = a52;

		}

		float c27 = length( a50 );
		vec3 c28 = ( a50 / vec3( c27 ) );
		a38 = ( a38 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c25, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c25 ) ), a51, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c28 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c28.z ) * ( 1.75 - ( c28.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c27 * c27 ) ) ) ) );
		float c29 = ( a39 + 2.0 );
		a55 = ( vec3( ( ( c29 + 0.5 ) * 34.0 ), ( ( -1.0 ) * 4.9 ), 9.2 ) - a19 );
		float c30 = fract( ( ( floor( ( c29 / 5.0 ) ) * 0.618 ) + 0.31 ) );
		float c31 = ( ( c29 + 0.5 ) * 34.0 );

		if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).w ) ) {

			a56 = texelFetch( car_numbers, ivec2( int( 4u ), 2 ), 0 ).xyz;

		} else {


			if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).w ) ) {

				a57 = texelFetch( car_numbers, ivec2( int( 3u ), 2 ), 0 ).xyz;

			} else {


				if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).w ) ) {

					a58 = texelFetch( car_numbers, ivec2( int( 2u ), 2 ), 0 ).xyz;

				} else {


					if ( ( ( c31 + ( step( c31, ( 0.0 - 1000.0 ) ) * 3400.0 ) ) > texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).w ) ) {

						a59 = texelFetch( car_numbers, ivec2( int( 1u ), 2 ), 0 ).xyz;

					} else {

						a59 = texelFetch( car_numbers, ivec2( int( 0u ), 2 ), 0 ).xyz;

					}

					a58 = a59;

				}

				a57 = a58;

			}

			a56 = a57;

		}

		float c32 = length( a55 );
		vec3 c33 = ( a55 / vec3( c32 ) );
		a38 = ( a38 + ( mix( mix( mix( vec3( 1.0, 0.8, 0.58 ), vec3( 1.0, 0.53, 0.19 ), step( c30, 0.34 ) ), vec3( 0.84, 1.0, 0.94 ), step( 0.74, c30 ) ), a56, 1.0 ) * vec3( ( ( ( clamp( dot( a21, c33 ), 0.0, 1.0 ) * ( smoothstep( 0.16, 0.74, c33.z ) * ( 1.75 - ( c33.z * 0.95 ) ) ) ) * 84.63999999999999 ) / ( c32 * c32 ) ) ) ) );
		vec2 c34 = vec2( ( -5.65 - a19.y ), ( 5.0 - a19.z ) );
		float c35 = max( length( c34 ), 0.18 );
		vec2 c36 = vec2( ( 5.65 - a19.y ), ( 5.0 - a19.z ) );
		float c37 = max( length( c36 ), 0.18 );
		float c38 = ( ( a19.x / 83.0 ) + -1.0 );
		vec2 c39 = vec2( ( -10.5 - a19.y ), ( 5.0 - a19.z ) );
		float c40 = dot( c39, c39 );
		float c41 = ( ( a19.x / 61.0 ) + 1.0 );
		vec2 c42 = vec2( ( 10.5 - a19.y ), ( 5.0 - a19.z ) );
		float c43 = dot( c42, c42 );
		a32 = ( mix( ( ( a38 * vec3( 1.0 ) ) * vec3( 1.9 ) ), ( car_n_tube * vec3( ( ( 0.16 + ( ( ( clamp( ( ( dot( a21.yz, ( c34 / vec2( c35 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c35 ) * ( ( ( ( cos( ( a19.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c35 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) + ( ( ( clamp( ( ( dot( a21.yz, ( c36 / vec2( c37 ) ) ) * 0.86 ) + 0.14 ), 0.0, 1.0 ) / c37 ) * ( ( ( ( cos( ( a19.x * 1.8479956785822313 ) ) * 0.45 ) * smoothstep( 0.75, 0.2, ( car_n_travel * 0.4411764705882353 ) ) ) * exp( ( c37 * -1.1 ) ) ) + 1.0 ) ) * 1.5 ) ) ) ), ( smoothstep( -5.0, 5.0, ( a19.x - car_n_tunnel.x ) ) * smoothstep( -5.0, 5.0, ( car_n_tunnel.y - a19.x ) ) ) ) + ( ( ( ( vec3( 0.0, 0.0, 0.0 ) + ( ( ( cos( vec3( c38, ( c38 + 2.1 ), ( c38 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a21.yz, ( c39 / vec2( max( sqrt( c40 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c40 * 0.02 ) + 1.0 ) ) ) ) ) + ( ( ( cos( vec3( c41, ( c41 + 2.1 ), ( c41 + 4.2 ) ) ) * vec3( 0.55 ) ) + vec3( 1.0 ) ) * vec3( ( clamp( ( ( dot( a21.yz, ( c42 / vec2( max( sqrt( c43 ), 0.3 ) ) ) ) * 0.6 ) + 0.4 ), 0.0, 1.0 ) / ( ( c43 * 0.02 ) + 1.0 ) ) ) ) ) * car_n_neon ) * vec3( max( ( smoothstep( -12.0, 12.0, ( a19.x - car_n_street.x ) ) * smoothstep( -12.0, 12.0, ( car_n_street.y - a19.x ) ) ), step( a19.x, ( 0.0 - 1000.0 ) ) ) ) ) );
		

	}

	a60 = vec3( 0.0, 0.0, 0.0 );
	a61 = 1.0;

	for ( int i = 0; i < car_n_count; i ++ ) {

		a62 = texelFetch( car_numbers, ivec2( int( ( i + 0 ) ), 3 ), 0 );
		float c44 = ( a19.y - a62.y );
		float c45 = cos( a62.z );
		float c46 = ( a19.x - a62.x );
		float c47 = sin( a62.z );
		a63 = vec2( ( ( c44 * c45 ) - ( c46 * c47 ) ), ( ( c46 * c45 ) + ( c44 * c47 ) ) );

		if ( ( ( ( a63.y > -14.0 ) && ( a63.y < 75.0 ) ) && ( abs( a63.x ) < 24.0 ) ) ) {

			vec2 c48 = ( abs( a63 ) - ( texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).yx - vec2( 0.1 ) ) );
			a61 = ( a61 * mix( 1.0, smoothstep( -0.5, 0.75, ( length( max( c48, 0.0 ) ) + min( max( c48.x, c48.y ), 0.0 ) ) ), smoothstep( 1.2, 0.0, a19.z ) ) );
			a64 = ( a63.y - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a60 = ( a60 + ( vec3( 1.0, 0.95, 0.86 ) * vec3( ( ( ( ( ( ( ( ( exp( ( - pow( ( a63.x / ( ( a64 * 0.24 ) + 0.9 ) ), 2.0 ) ) ) * 0.75 ) + ( exp( ( - pow( ( ( a63.x - ( a64 * 0.05 ) ) / ( ( a64 * 0.07 ) + 0.7 ) ), 2.0 ) ) ) * 0.65 ) ) * smoothstep( 0.1, -0.12, ( ( a19.z - 0.62 ) + ( a64 * 0.011 ) ) ) ) * clamp( ( ( ( ( a21.z * 0.62 ) / ( ( max( a64, 1.0 ) * 0.1 ) + 1.0 ) ) + max( ( - ( ( a21.x * cos( a62.z ) ) + ( a21.y * sin( a62.z ) ) ) ), 0.0 ) ) + ( abs( ( ( a21.y * cos( a62.z ) ) - ( a21.x * sin( a62.z ) ) ) ) * 0.12 ) ), 0.0, 1.0 ) ) * smoothstep( 0.2, 4.5, a64 ) ) * ( 17.0 / pow( ( ( max( a64, 0.0 ) * 0.09 ) + 1.0 ), 2.0 ) ) ) * texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).w ) * 1.0 ) ) ) );
			float c49 = ( ( - a63.y ) - texelFetch( car_numbers, ivec2( int( i ), 4 ), 0 ).x );
			a60 = ( a60 + ( ( vec3( 1.0, 0.035, 0.015 ) * vec3( ( ( ( 1.0 / ( ( ( pow( max( c49, 0.0 ), 2.0 ) + ( pow( a63.x, 2.0 ) * 0.8 ) ) * 0.55 ) + 0.9 ) ) * smoothstep( -0.3, 0.7, c49 ) ) * ( ( a62.w * 1.1 ) + 0.3 ) ) ) ) * vec3( smoothstep( 2.2, 0.5, a19.z ) ) ) );
			

		}


	}


	if ( ( ( car_n_beacon.x + car_n_beacon.y ) > 0.01 ) ) {

		float c50 = ( a19.y - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).y );
		float c51 = cos( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		float c52 = ( a19.x - texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).x );
		float c53 = sin( texelFetch( car_numbers, ivec2( int( 0 ), 3 ), 0 ).z );
		a65 = vec2( ( ( c50 * c51 ) - ( c52 * c53 ) ), ( ( c52 * c51 ) + ( c50 * c53 ) ) );
		float c54 = length( a65 );
		vec2 c55 = ( a65 / vec2( max( c54, 0.01 ) ) );
		vec2 c56 = vec2( sin( car_n_beacon.z ), cos( car_n_beacon.z ) );
		float c57 = ( smoothstep( 1.2, 3.6, c54 ) / ( ( ( c54 * c54 ) * 0.016 ) + 1.0 ) );
		a60 = ( a60 + ( vec3( 1.0, 0.03, 0.015 ) * vec3( ( ( car_n_beacon.x * ( ( pow( max( dot( c55, c56 ), 0.0 ), 5.0 ) * 1.6 ) + 0.5 ) ) * c57 ) ) ) );
		a60 = ( a60 + ( vec3( 0.03, 0.1, 1.0 ) * vec3( ( ( car_n_beacon.y * ( ( pow( max( ( - dot( c55, c56 ) ), 0.0 ), 5.0 ) * 1.6 ) + 0.4 ) ) * c57 ) ) ) );
		

	}

	float c58 = ( ( smoothstep( 0.02, 0.5, c0.y ) * 0.75 ) + 0.25 );
	vec3 c59 = reflect( c4, a20 );
	a66 = textureLod( car_env, c59, mix( 2.6, 1.4, a11.y ) );
	float c60 = step( v_ride.w, -0.5 );
	DiffuseColor = vec4( mix( vec3( 0.011, 0.0105, 0.01 ), mix( ( vec3( 0.021, 0.0195, 0.025 ) * vec3( ( ( smoothstep( 90.0, 0.0, v_positionWorld.y ) * 1.5 ) + 0.6 ) ) ), ( ( ( ( ( ( mix( a28, vec3( 0.07, 0.062, 0.052 ), ( c12 * ( 1.0 - ( a11.y * 0.7 ) ) ) ) * ( ( ( a32 * vec3( 0.9 ) ) + ( vec4( a60, a61 ).xyz * vec3( 0.8 ) ) ) + ( vec3( 0.035, 0.03, 0.03 ) * vec3( ( ( a21.z * 0.5 ) + 0.6 ) ) ) ) ) * vec3( c58 ) ) * vec3( mix( 1.0, 0.25, a11.y ) ) ) + ( min( a66.xyz, 6.0 ) * vec3( ( ( ( ( ( pow( ( 1.0 - max( dot( a20, ( - c4 ) ), 0.0 ) ), 5.0 ) * 0.9 ) + mix( 0.045, 0.07, a11.y ) ) * max( a11.x, a11.y ) ) * c58 ) * ( 1.0 - c12 ) ) ) ) ) + vec3( 0.0, 0.0, 0.0 ) ) + ( ( ( a17 * vec3( ( ( mix( 1.0, ( ( v_ride.w * 5.0 ) + 0.75 ), a11.z ) * ( 1.0 - c60 ) ) + ( c60 * 0.004 ) ) ) ) * vec3( mix( 16.0, 5.0, a11.z ) ) ) * vec3( ( ( car_n_mirrored * 3.0 ) + 1.0 ) ) ) ), exp( ( length( ( v_positionWorld - CAMERA_POSITION_WORLD ) ) * -0.0017 ) ) ), float( FRONT_FACING ) ), 1.0 );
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

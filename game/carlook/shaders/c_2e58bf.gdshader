// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// fx.MeshBasicNodeMaterial
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, blend_mix, depth_draw_never;
global uniform float car_s_daylight;

varying vec4 vy0;
varying vec2 vy1;
varying flat uint vy2;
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
	vec3 positionLocal;
	vec3 v_positionView;
	mat4 modelViewMatrix;

	positionLocal = position;
	vy0 = INSTANCE_CUSTOM;
	vy1 = UV;
	vy2 = uint( INSTANCE_ID );
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
}
void fragment() {
	vec4 fragColor;


	float c0 = ( length( ( vy1 - vec2( 0.5 ) ) ) * 2.0 );
	float c1 = ( float( vy2 ) * 3.71 );

	fragColor = vec4( ( vy0.xyz * vec3( car_s_daylight ) ), ( ( smoothstep( 0.02, 0.75, ( ( 1.0 - c0 ) + ( ( ( ( fn10( vec3( ( ( vy1 * vec2( 2.3 ) ) + vec2( c1 ) ), ( vy0.w * 2.0 ) ) ) * 1.0 ) + 0.0 ) + ( ( ( fn10( vec3( ( ( vy1 * vec2( 5.6 ) ) - vec2( c1 ) ), ( vy0.w * 4.0 ) ) ) * 1.0 ) + 0.0 ) * 0.5 ) ) * 0.42 ) ) ) * smoothstep( 1.0, 0.8, c0 ) ) * vy0.w ) );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

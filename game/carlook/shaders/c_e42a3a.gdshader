// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7-broken.smoke_broken, rx7-broken.smoke_broken.2, cop-broken.smoke_broken, cop-broken.smoke_broken.2
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, blend_premul_alpha, depth_draw_never;
global uniform samplerCube car_env : filter_linear_mipmap;
global uniform vec3 car_lamp_at0;
global uniform vec3 car_lamp_at1;
global uniform vec3 car_lamp_at2;
global uniform vec3 car_lamp_at3;
global uniform vec3 car_lamp_at4;
global uniform vec3 car_lamp_light0;
global uniform vec3 car_lamp_light1;
global uniform vec3 car_lamp_light2;
global uniform vec3 car_lamp_light3;
global uniform vec3 car_lamp_light4;
global uniform sampler2D car_numbers : filter_nearest;
global uniform vec2 car_s_ahead;
global uniform vec2 car_s_at;
global uniform vec2 car_s_car;
global uniform float car_s_floor;
global uniform float car_s_glareMost;
global uniform vec2 car_s_streetSize;
uniform vec2 g_fallen;
uniform vec4 g_hit0;
uniform vec4 g_hit1;
uniform float k0;
uniform float k1;
uniform float k2;
uniform float k3;
uniform float k4;
uniform sampler2D lut : filter_linear, repeat_disable;
uniform vec3 m_emissive;
uniform float m_emissiveIntensity;
uniform float m_envMapIntensity;
uniform float m_ior;
uniform float m_metalness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform samplerCube sky : filter_linear_mipmap;
uniform sampler2D u0 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u1 : filter_linear, repeat_disable;
uniform sampler2D u2 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform float u3;
vec2 car_mirror( vec2 p ) { return 1.0 - abs( mod( p, 2.0 ) - 1.0 ); }
varying vec3 v_positionWorld;
varying vec3 vy0;
varying vec3 vy1;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
varying vec2 vy2;
varying float vy3;
#define car_dy(x) ( -dFdy( x ) )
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

uint fn4 ( int x, int y ) {

	int a0;
	int a1;
	uint a2;
	uint a3;
	uint a4;
	uint a5;

	a0 = y;
	a1 = x;
	a2 = 2u;
	a3 = 0u;
	a4 = 0u;
	a5 = 0u;
	a5 = ( ( 3735928559u + ( a2 << 2u ) ) + 13u );
	a4 = a5;
	a3 = a4;
	a3 = ( a3 + uint( a1 ) );
	a4 = ( a4 + uint( a0 ) );

	return fn3( a3, a4, a5 );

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

float fn7 ( uint hash, float x, float y ) {

	float a0;
	float a1;
	uint a2;
	uint a3;
	float a4;
	float a5;

	a0 = y;
	a1 = x;
	a2 = hash;
	a3 = ( a2 & 7u );
	a4 = fn5( ( a3 < 4u ), a1, a0 );
	a5 = ( 2.0 * fn5( ( a3 < 4u ), a0, a1 ) );

	return ( fn6( a4, bool( ( a3 & 1u ) ) ) + fn6( a5, bool( ( a3 & 2u ) ) ) );

}

float fn8 ( float v0, float v1, float v2, float v3, float s, float t ) {

	float a0;
	float a1;
	float a2;
	float a3;
	float a4;
	float a5;
	float a6;

	a0 = t;
	a1 = s;
	a2 = v3;
	a3 = v2;
	a4 = v1;
	a5 = v0;
	a6 = ( 1.0 - a1 );

	return ( ( ( 1.0 - a0 ) * ( ( a5 * a6 ) + ( a4 * a1 ) ) ) + ( a0 * ( ( a3 * a6 ) + ( a2 * a1 ) ) ) );

}

float fn9 ( float v ) {

	float a0;

	a0 = v;

	return ( 0.6616 * a0 );

}

float fn10 ( vec2 p ) {

	vec2 a0;
	int a1;
	int a2;
	float a3;
	float a4;
	float a5;
	float a6;
	float a7;
	float a8;
	float a9;

	a0 = p;
	a1 = 0;
	a2 = 0;
	a3 = a0.x;
	a1 = fn0( a3 );
	a4 = ( a3 - float( a1 ) );
	a5 = a0.y;
	a2 = fn0( a5 );
	a6 = ( a5 - float( a2 ) );
	a7 = fn1( a4 );
	a8 = fn1( a6 );
	a9 = fn8( fn7( fn4( a1, a2 ), a4, a6 ), fn7( fn4( ( a1 + 1 ), a2 ), ( a4 - 1.0 ), a6 ), fn7( fn4( a1, ( a2 + 1 ) ), a4, ( a6 - 1.0 ) ), fn7( fn4( ( a1 + 1 ), ( a2 + 1 ) ), ( a4 - 1.0 ), ( a6 - 1.0 ) ), a7, a8 );

	return fn9( a9 );

}

uint fn11 ( int x, int y, int z ) {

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

float fn12 ( uint hash, float x, float y, float z ) {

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

float fn13 ( float v0, float v1, float v2, float v3, float v4, float v5, float v6, float v7, float s, float t, float r ) {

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

float fn14 ( float v ) {

	float a0;

	a0 = v;

	return ( 0.982 * a0 );

}

float fn15 ( vec3 p ) {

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
	a13 = fn13( fn12( fn11( a1, a2, a3 ), a5, a7, a9 ), fn12( fn11( ( a1 + 1 ), a2, a3 ), ( a5 - 1.0 ), a7, a9 ), fn12( fn11( a1, ( a2 + 1 ), a3 ), a5, ( a7 - 1.0 ), a9 ), fn12( fn11( ( a1 + 1 ), ( a2 + 1 ), a3 ), ( a5 - 1.0 ), ( a7 - 1.0 ), a9 ), fn12( fn11( a1, a2, ( a3 + 1 ) ), a5, a7, ( a9 - 1.0 ) ), fn12( fn11( ( a1 + 1 ), a2, ( a3 + 1 ) ), ( a5 - 1.0 ), a7, ( a9 - 1.0 ) ), fn12( fn11( a1, ( a2 + 1 ), ( a3 + 1 ) ), a5, ( a7 - 1.0 ), ( a9 - 1.0 ) ), fn12( fn11( ( a1 + 1 ), ( a2 + 1 ), ( a3 + 1 ) ), ( a5 - 1.0 ), ( a7 - 1.0 ), ( a9 - 1.0 ) ), a10, a11, a12 );

	return fn14( a13 );

}

vec3 fn16 ( vec3 specularColor, float specularF90, vec2 dfg ) {

	

	vec3 c0 = ( ( specularColor * vec3( dfg.x ) ) + vec3( ( specularF90 * dfg.y ) ) );
	vec3 c1 = ( specularColor + ( ( vec3( 1.0 ) - specularColor ) * vec3( 0.047619 ) ) );
	float c2 = ( 1.0 - ( dfg.x + dfg.y ) );

	return ( c0 + ( ( ( c0 * c1 ) / ( vec3( 1.0 ) - ( vec3( c2 ) * c1 ) ) ) * vec3( c2 ) ) );

}

float fn17 ( float lightDistance, float cutoffDistance, float decayExponent ) {

	float a0;


	if ( ( cutoffDistance > 0.0 ) ) {

		float c0 = ( 1.0 / max( pow( lightDistance, decayExponent ), 0.01 ) );
		float c1 = ( lightDistance / cutoffDistance );
		float c2 = clamp( ( 1.0 - ( ( ( c1 * c1 ) * c1 ) * c1 ) ), 0.0, 1.0 );
		a0 = ( c0 * ( c2 * c2 ) );

	} else {

		float c0 = ( 1.0 / max( pow( lightDistance, decayExponent ), 0.01 ) );
		a0 = c0;

	}


	return a0;

}

float fn18 ( float alpha, float dotNL, float dotNV ) {

	

	float c0 = ( alpha * alpha );

	return ( 0.5 / max( ( ( dotNL * sqrt( ( c0 + ( ( 1.0 - c0 ) * ( dotNV * dotNV ) ) ) ) ) + ( dotNV * sqrt( ( c0 + ( ( 1.0 - c0 ) * ( dotNL * dotNL ) ) ) ) ) ), 0.000001 ) );

}

float fn19 ( float alpha, float dotNH ) {

	

	float c0 = ( alpha * alpha );
	float c1 = ( 1.0 - ( ( dotNH * dotNH ) * ( 1.0 - c0 ) ) );

	return ( ( c0 / ( c1 * c1 ) ) * 0.3183098861837907 );

}
void vertex() {
	vec3 position = VERTEX;
	vec3 normal = NORMAL;
	vec3 positionLocal;
	mat4 modelViewMatrix;
	vec3 normalLocal;

	vy2 = UV2;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	positionLocal = position;
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	vy0 = ( MODEL_MATRIX * vec4( position, 1.0 ) ).xyz;
	vy1 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vy3 = CUSTOM0.x;
}
void fragment() {
	vec4 fragColor;
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec4 a4;
	vec2 a5;
	vec2 a6;
	bool a7;
	vec2 a8;
	float a9;
	vec4 DiffuseColor;
	vec3 positionViewDirection;
	float a10;
	vec2 a11;
	vec2 a12;
	bool a13;
	vec2 a14;
	vec4 a15;
	float a16;
	vec4 a17;
	vec2 a18;
	vec2 a19;
	bool a20;
	vec2 a21;
	vec4 a22;
	float a23;
	vec2 a24;
	vec2 a25;
	bool a26;
	vec2 a27;
	vec4 a28;
	float a29;
	float Metalness;
	float Roughness;
	vec3 normalViewGeometry;
	float IOR;
	vec3 SpecularColor;
	vec3 SpecularColorBlended;
	float SpecularF90;
	vec3 DiffuseContribution;
	vec3 EmissiveColor;
	vec4 Output;
	vec3 NORMAL_normalView;
	vec3 normalView;
	vec2 a30;
	vec2 a31;
	bool a32;
	vec2 a33;
	vec2 a34;
	vec3 totalScatteringDielectric;
	vec3 a35;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 a36;
	vec3 a37;
	vec3 a38;
	vec3 a39;
	vec3 radiance;
	vec4 a40;
	vec3 irradiance;
	vec3 normalWorld;
	vec4 a41;
	float ambientOcclusion;
	vec3 a42;
	vec3 indirectDiffuse;
	vec3 a43;
	vec3 indirectSpecular;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	vec3 a44;
	vec3 a45;
	float a46;
	float a47;
	vec3 a48;
	float a49;
	float a50;
	float a51;
	float a52;
	float a53;
	float a54;
	float a55;
	float a56;
	float a57;
	float a58;
	float a59;
	vec4 a60;
	float a61;
	float a62;
	float a63;
	float a64;
	float a65;
	float a66;
	float a67;
	float a68;
	float a69;
	float a70;
	vec4 a71;
	float a72;
	vec3 a73;
	float a74;
	float a75;
	float a76;
	float a77;
	float a78;
	float a79;
	float a80;
	float a81;
	float a82;
	float a83;
	float a84;
	vec4 a85;
	float a86;
	float a87;
	float a88;
	float a89;
	float a90;
	float a91;
	float a92;
	float a93;
	float a94;
	float a95;
	vec4 a96;

	vec2 c0 = ( vy2 - g_hit0.xy );
	float c1 = cos( g_hit0.z );
	float c2 = sin( g_hit0.z );
	vec2 c3 = vec2( ( ( c0.x * c1 ) - ( c0.y * c2 ) ), ( ( c0.x * c2 ) + ( c0.y * c1 ) ) );
	float c4 = length( c3 );
	a0 = ( ( c3 / vec2( 1.008 ) ) + vec2( 0.5 ) );
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, a1 );
	a5 = ( ( vy2 - vec2( -k0, -k1 ) ) / vec2( k2, k3 ) );
	a7 = false;

	if ( a7 ) {

		a8 = a5;
		a6 = vec2( a8.x, 1.0 - a8.y );

	} else {

		a6 = a5;

	}

	a9 = texture( u1, a6 ).x;
	float c5 = max( ( ( ( c4 + ( ( a4.z - 0.5 ) * 0.09 ) ) + ( ( ( fn10( ( vy2 * vec2( 26.0 ) ) ) * 1.0 ) + 0.0 ) * 0.03 ) ) - g_fallen.x ), ( 0.004 - ( a9 * 0.12 ) ) );

	if ( ( ! ( c5 > 0.0 ) ) ) {

		discard;
		

	}

	positionViewDirection = normalize( v_positionViewDirection );
	float c6 = ( ( fn15( vec3( ( vy2 * vec2( 17.0 ) ), ( ( positionViewDirection.x * 3.0 ) + ( positionViewDirection.y * 4.0 ) ) ) ) * 1.0 ) + 0.0 );
	float c7 = ( ( fn10( ( vy2 * vec2( 120.0 ) ) ) * 1.0 ) + 0.0 );
	float c8 = smoothstep( -0.28, 0.42, ( c6 + ( c7 * 0.35 ) ) );

	if ( ( g_hit0.w > 0.001 ) ) {

		a10 = 1.0;

	} else {

		a10 = 0.0;

	}

	float c9 = ( ( 1.0 - smoothstep( ( g_hit0.w * 0.6 ), ( ( g_hit0.w * 1.1 ) + 0.0001 ), ( ( ( ( a4.y * 1.1 ) + ( ( c4 / 0.714 ) * 0.9 ) ) * 0.357 ) * ( ( a4.z * 0.5 ) + 0.75 ) ) ) ) * a10 );
	vec2 c10 = ( vy2 - g_hit1.xy );
	float c11 = cos( g_hit1.z );
	float c12 = sin( g_hit1.z );
	vec2 c13 = vec2( ( ( c10.x * c11 ) - ( c10.y * c12 ) ), ( ( c10.x * c12 ) + ( c10.y * c11 ) ) );
	a11 = ( ( c13 / vec2( 1.008 ) ) + vec2( 0.5 ) );
	a13 = false;

	if ( a13 ) {

		a14 = a11;
		a12 = vec2( a14.x, 1.0 - a14.y );

	} else {

		a12 = a11;

	}

	a15 = texture( u0, a12 );
	float c14 = length( c13 );

	if ( ( g_hit1.w > 0.001 ) ) {

		a16 = 1.0;

	} else {

		a16 = 0.0;

	}

	float c15 = ( ( 1.0 - smoothstep( ( g_hit1.w * 0.6 ), ( ( g_hit1.w * 1.1 ) + 0.0001 ), ( ( ( ( a15.y * 1.1 ) + ( ( c14 / 0.714 ) * 0.9 ) ) * 0.357 ) * ( ( a15.z * 0.5 ) + 0.75 ) ) ) ) * a16 );
	float c16 = max( ( pow( a4.x, 0.62 ) * c9 ), ( pow( a15.x, 0.62 ) * c15 ) );
	float c17 = ( smoothstep( 0.42, 0.75, ( ( c6 * 0.7 ) + ( c7 * 0.75 ) ) ) * c16 );
	float c18 = ( ( g_hit0.w * 0.075 ) + 0.00504 );
	a18 = ( ( c3 / vec2( 0.8 ) ) + vec2( 0.5 ) );
	a20 = false;

	if ( a20 ) {

		a21 = a18;
		a19 = vec2( a21.x, 1.0 - a21.y );

	} else {

		a19 = a18;

	}

	a22 = texture( u2, car_mirror(a19 ) );

	if ( ( g_hit0.w > 0.001 ) ) {

		a23 = 1.0;

	} else {

		a23 = 0.0;

	}

	float c19 = ( ( 1.0 - smoothstep( ( c18 * 0.72 ), ( c18 * 1.05 ), ( ( length( ( c3 * vec2( 0.82, 1.15 ) ) ) + ( ( ( fn10( ( c3 * vec2( 90.47619047619048 ) ) ) * 1.0 ) + 0.0 ) * ( c18 * 0.35 ) ) ) + ( ( a22.y - 0.5 ) * ( c18 * 0.3 ) ) ) ) ) * a23 );
	float c20 = ( ( g_hit1.w * 0.075 ) + 0.00504 );
	a24 = ( ( c13 / vec2( 0.8 ) ) + vec2( 0.5 ) );
	a26 = false;

	if ( a26 ) {

		a27 = a24;
		a25 = vec2( a27.x, 1.0 - a27.y );

	} else {

		a25 = a24;

	}

	a28 = texture( u2, car_mirror(a25 ) );

	if ( ( g_hit1.w > 0.001 ) ) {

		a29 = 1.0;

	} else {

		a29 = 0.0;

	}

	float c21 = ( ( 1.0 - smoothstep( ( c20 * 0.72 ), ( c20 * 1.05 ), ( ( length( ( c13 * vec2( 0.82, 1.15 ) ) ) + ( ( ( fn10( ( c13 * vec2( 90.47619047619048 ) ) ) * 1.0 ) + 0.0 ) * ( c20 * 0.35 ) ) ) + ( ( a28.y - 0.5 ) * ( c20 * 0.3 ) ) ) ) ) * a29 );

	if ( ( c19 > c21 ) ) {

		a17 = a22;

	} else {

		a17 = a28;

	}

	float c22 = ( ( sin( ( ( ( ( a17.y * 61.0 ) + ( positionViewDirection.x * 27.0 ) ) + ( positionViewDirection.y * 33.0 ) ) + ( a17.z * 19.0 ) ) ) * 0.5 ) + 0.5 );
	float c23 = max( c19, c21 );
	float c24 = ( ( max( ( c9 * exp( ( c4 * -5.0 ) ) ), ( c15 * exp( ( c14 * -5.0 ) ) ) ) * ( ( ( ( fn10( ( vy2 * vec2( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.5 ) + 0.6 ) ) * ( max( g_hit0.w, g_hit1.w ) * 0.2 ) );
	float c25 = clamp( max( ( ( ( c16 * mix( 0.42, 0.95, c8 ) ) + ( c17 * 0.5 ) ) + c24 ), ( ( c23 * ( ( ( a17.x * 0.35 ) + ( c22 * 0.45 ) ) + 0.3 ) ) * ( ( smoothstep( 0.0, 0.012, min( c4, c14 ) ) * -0.1 ) + 1.1 ) ) ), 0.0, 0.96 );
	float c26 = ( 1.0 - smoothstep( 0.0, 0.0025, c5 ) );
	float c27 = clamp( ( c25 + ( c26 * 0.6 ) ), 0.0, 0.95 );
	DiffuseColor = vec4( ( mix( max( mix( mix( ( vec3( 0.035, 0.06, 0.055 ) * vec3( 1.6 ) ), vec3( 0.86, 0.97, 0.95 ), ( ( ( c8 * 0.62 ) + 0.2 ) + c17 ) ), mix( mix( vec3( 0.36, 0.62, 0.56 ), vec3( 0.86, 0.97, 0.95 ), ( c22 * c22 ) ), vec3( 0.035, 0.06, 0.055 ), ( step( 0.86, a17.z ) * 0.7 ) ), ( c23 * 0.9 ) ), ( ( vec3( 0.36, 0.62, 0.56 ) * vec3( ( c24 / ( c25 + 0.02 ) ) ) ) * vec3( 0.8 ) ) ), vec3( 0.86, 0.97, 0.95 ), c26 ) * vec3( c27 ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * ( c27 + ( ( 1.0 - c27 ) * k4 ) ) );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c28 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( ( 0.02 + ( c27 * 0.22 ) ), 0.045 ) + max( max( c28.x, c28.y ), c28.z ) ), 1.0 );
	IOR = m_ior;
	float c29 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c29 * c29 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
	SpecularColorBlended = mix( SpecularColor, DiffuseColor.xyz, Metalness );
	SpecularF90 = mix( m_specularIntensity, 1.0, Metalness );
	DiffuseContribution = ( DiffuseColor.xyz * vec3( ( 1.0 - m_metalness ) ) );
	EmissiveColor = ( m_emissive * vec3( m_emissiveIntensity ) );
	NORMAL_normalView = normalViewGeometry;
	float c30 = fract( ( a4.z + ( a15.z * c15 ) ) );
	vec3 c31 = ( ( ( vec3( ( c30 - 0.5 ), ( fract( ( c30 * 7.3 ) ) - 0.5 ), 0.0 ) * vec3( max( c9, c15 ) ) ) * vec3( 0.1 ) ) + ( ( vec3( ( a17.y - 0.5 ), ( a17.z - 0.5 ), 0.0 ) * vec3( c23 ) ) * vec3( 0.9 ) ) );
	normalView = normalize( ( NORMAL_normalView + c31 ) );
	vec2 c32 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a30 = c32;
	a32 = false;

	if ( a32 ) {

		a33 = a30;
		a31 = vec2( a33.x, 1.0 - a33.y );

	} else {

		a31 = a30;

	}

	a34 = textureLod( lut, a31, 0.0 ).xy;
	vec2 dfg = a34;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn16( SpecularColor, SpecularF90, dfg );
	vec3 c33 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c34 = normalize( c33 );
	a35 = ( vec3( clamp( dot( normalView, c34 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn17( length( c33 ), 0.0, 2.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	float c35 = clamp( dot( positionViewDirection, normalize( ( c34 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c36 = exp2( ( ( ( c35 * -5.55473 ) - 6.98316 ) * c35 ) );
	directDiffuse = ( directDiffuse + ( ( a35 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c36 ) ) ) + vec3( ( SpecularF90 * c36 ) ) ) ) ) );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	vec3 c37 = normalize( ( c34 + positionViewDirection ) );
	float c38 = clamp( dot( positionViewDirection, c37 ), 0.0, 1.0 );
	float c39 = exp2( ( ( ( c38 * -5.55473 ) - 6.98316 ) * c38 ) );
	float c40 = max( Roughness, 0.045 );
	float c41 = ( c40 * c40 );
	directSpecular = ( directSpecular + ( ( a35 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c39 ) ) ) + vec3( ( SpecularF90 * c39 ) ) ) * vec3( fn18( c41, clamp( dot( normalView, c34 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c41, clamp( dot( normalView, c37 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c42 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c43 = normalize( c42 );
	a36 = ( vec3( clamp( dot( normalView, c43 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn17( length( c42 ), 0.0, 2.0 ) ) ) );
	float c44 = clamp( dot( positionViewDirection, normalize( ( c43 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c45 = exp2( ( ( ( c44 * -5.55473 ) - 6.98316 ) * c44 ) );
	directDiffuse = ( directDiffuse + ( ( a36 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c45 ) ) ) + vec3( ( SpecularF90 * c45 ) ) ) ) ) );
	vec3 c46 = normalize( ( c43 + positionViewDirection ) );
	float c47 = clamp( dot( positionViewDirection, c46 ), 0.0, 1.0 );
	float c48 = exp2( ( ( ( c47 * -5.55473 ) - 6.98316 ) * c47 ) );
	float c49 = max( Roughness, 0.045 );
	float c50 = ( c49 * c49 );
	directSpecular = ( directSpecular + ( ( a36 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c48 ) ) ) + vec3( ( SpecularF90 * c48 ) ) ) * vec3( fn18( c50, clamp( dot( normalView, c43 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c50, clamp( dot( normalView, c46 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c51 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c52 = normalize( c51 );
	a37 = ( vec3( clamp( dot( normalView, c52 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn17( length( c51 ), 0.0, 2.0 ) ) ) );
	float c53 = clamp( dot( positionViewDirection, normalize( ( c52 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c54 = exp2( ( ( ( c53 * -5.55473 ) - 6.98316 ) * c53 ) );
	directDiffuse = ( directDiffuse + ( ( a37 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c54 ) ) ) + vec3( ( SpecularF90 * c54 ) ) ) ) ) );
	vec3 c55 = normalize( ( c52 + positionViewDirection ) );
	float c56 = clamp( dot( positionViewDirection, c55 ), 0.0, 1.0 );
	float c57 = exp2( ( ( ( c56 * -5.55473 ) - 6.98316 ) * c56 ) );
	float c58 = max( Roughness, 0.045 );
	float c59 = ( c58 * c58 );
	directSpecular = ( directSpecular + ( ( a37 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c57 ) ) ) + vec3( ( SpecularF90 * c57 ) ) ) * vec3( fn18( c59, clamp( dot( normalView, c52 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c59, clamp( dot( normalView, c55 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c60 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c61 = normalize( c60 );
	a38 = ( vec3( clamp( dot( normalView, c61 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn17( length( c60 ), 0.0, 2.0 ) ) ) );
	float c62 = clamp( dot( positionViewDirection, normalize( ( c61 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c63 = exp2( ( ( ( c62 * -5.55473 ) - 6.98316 ) * c62 ) );
	directDiffuse = ( directDiffuse + ( ( a38 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c63 ) ) ) + vec3( ( SpecularF90 * c63 ) ) ) ) ) );
	vec3 c64 = normalize( ( c61 + positionViewDirection ) );
	float c65 = clamp( dot( positionViewDirection, c64 ), 0.0, 1.0 );
	float c66 = exp2( ( ( ( c65 * -5.55473 ) - 6.98316 ) * c65 ) );
	float c67 = max( Roughness, 0.045 );
	float c68 = ( c67 * c67 );
	directSpecular = ( directSpecular + ( ( a38 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c66 ) ) ) + vec3( ( SpecularF90 * c66 ) ) ) * vec3( fn18( c68, clamp( dot( normalView, c61 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c68, clamp( dot( normalView, c64 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c69 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c70 = normalize( c69 );
	a39 = ( vec3( clamp( dot( normalView, c70 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn17( length( c69 ), 0.0, 2.0 ) ) ) );
	float c71 = clamp( dot( positionViewDirection, normalize( ( c70 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c72 = exp2( ( ( ( c71 * -5.55473 ) - 6.98316 ) * c71 ) );
	directDiffuse = ( directDiffuse + ( ( a39 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c72 ) ) ) + vec3( ( SpecularF90 * c72 ) ) ) ) ) );
	vec3 c73 = normalize( ( c70 + positionViewDirection ) );
	float c74 = clamp( dot( positionViewDirection, c73 ), 0.0, 1.0 );
	float c75 = exp2( ( ( ( c74 * -5.55473 ) - 6.98316 ) * c74 ) );
	float c76 = max( Roughness, 0.045 );
	float c77 = ( c76 * c76 );
	directSpecular = ( directSpecular + ( ( a39 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c75 ) ) ) + vec3( ( SpecularF90 * c75 ) ) ) * vec3( fn18( c77, clamp( dot( normalView, c70 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c77, clamp( dot( normalView, c73 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	radiance = vec3( 0.0, 0.0, 0.0 );
	vec3 c78 = normalize( ( INV_VIEW_MATRIX * vec4( normalize( mix( reflect( ( - positionViewDirection ), normalView ), normalView, ( ( ( Roughness * Roughness ) * Roughness ) * Roughness ) ) ), 0.0 ) ).xyz );
	float c79 = clamp( Roughness, 0.0, 1.0 );
	a40 = textureLod( sky, c78, ( ( u3 * c79 ) * ( 2.0 - c79 ) ) );
	radiance = ( radiance + ( a40.xyz * vec3( m_envMapIntensity ) ) );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	float c80 = clamp( 1.0, 0.0, 1.0 );
	a41 = textureLod( sky, normalWorld, ( ( u3 * c80 ) * ( 2.0 - c80 ) ) );
	irradiance = ( irradiance + ( ( a41.xyz * vec3( 3.141592653589793 ) ) * vec3( m_envMapIntensity ) ) );
	ambientOcclusion = 1.0;
	a42 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = ( indirectDiffuse + a42 );
	a43 = ( radiance * mix( totalScatteringDielectric, fn16( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = ( indirectSpecular + a43 );
	float c81 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c81 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c81 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c81 ) ), c81 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	Output = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	vec3 c82 = normalize( ( vy0 - CAMERA_POSITION_WORLD ) );
	vec3 c83 = normalize( vy1 );

	if ( ( dot( c83, c82 ) > 0.0 ) ) {

		a44 = ( - c83 );

	} else {

		a44 = c83;

	}

	a45 = reflect( c82, a44 );
	a46 = smoothstep( 0.03, 0.3, length( fwidth( c83 ) ) );
	vec2 c84 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c85 = ( ( a45.x * c84.x ) + ( a45.z * c84.y ) );

	if ( ( a45.y > 0.0 ) ) {

		float c86 = ( v_positionWorld.y - car_s_floor );
		a47 = ( car_s_streetSize.y - c86 );

	} else {

		float c86 = ( v_positionWorld.y - car_s_floor );
		a47 = max( c86, 0.1 );

	}

	a48 = ( v_positionWorld + ( a45 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c84 ) ) * sign( c85 ) ) ), 0.3 ) / max( abs( c85 ), 0.002 ) ), ( a47 / max( abs( a45.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a49 = mix( 0.4, 4.0, a46 );
	vec3 c87 = abs( a45 );

	if ( ( ( c87.x > c87.y ) && ( c87.x > c87.z ) ) ) {


		if ( ( a45.x > 0.0 ) ) {

			a52 = 0.0;

		} else {

			a52 = 1.0;

		}

		a51 = a52;

	} else {


		if ( ( c87.y > c87.z ) ) {


			if ( ( a45.y > 0.0 ) ) {

				a54 = 2.0;

			} else {

				a54 = 3.0;

			}

			a53 = a54;

		} else {


			if ( ( a45.z > 0.0 ) ) {

				a55 = 4.0;

			} else {

				a55 = 5.0;

			}

			a53 = a55;

		}

		a51 = a53;

	}

	vec3 c88 = ( a48 - texelFetch( car_numbers, ivec2( int( int( a51 ) ), 0 ), 0 ).xyz );
	vec3 c89 = abs( c88 );

	if ( ( ( c89.x > c89.y ) && ( c89.x > c89.z ) ) ) {


		if ( ( c88.x > 0.0 ) ) {

			a56 = 0.0;

		} else {

			a56 = 1.0;

		}

		a50 = a56;

	} else {


		if ( ( c89.y > c89.z ) ) {


			if ( ( c88.y > 0.0 ) ) {

				a58 = 2.0;

			} else {

				a58 = 3.0;

			}

			a57 = a58;

		} else {


			if ( ( c88.z > 0.0 ) ) {

				a59 = 4.0;

			} else {

				a59 = 5.0;

			}

			a57 = a59;

		}

		a50 = a57;

	}

	vec3 c90 = ( a48 - texelFetch( car_numbers, ivec2( int( int( a50 ) ), 0 ), 0 ).xyz );
	a60 = textureLod( car_env, c90, 0.0 );
	vec3 c91 = abs( a45 );

	if ( ( ( c91.x > c91.y ) && ( c91.x > c91.z ) ) ) {


		if ( ( a45.x > 0.0 ) ) {

			a63 = 0.0;

		} else {

			a63 = 1.0;

		}

		a62 = a63;

	} else {


		if ( ( c91.y > c91.z ) ) {


			if ( ( a45.y > 0.0 ) ) {

				a65 = 2.0;

			} else {

				a65 = 3.0;

			}

			a64 = a65;

		} else {


			if ( ( a45.z > 0.0 ) ) {

				a66 = 4.0;

			} else {

				a66 = 5.0;

			}

			a64 = a66;

		}

		a62 = a64;

	}

	vec3 c92 = ( a48 - texelFetch( car_numbers, ivec2( int( int( a62 ) ), 1 ), 0 ).xyz );
	vec3 c93 = abs( c92 );

	if ( ( ( c93.x > c93.y ) && ( c93.x > c93.z ) ) ) {


		if ( ( c92.x > 0.0 ) ) {

			a67 = 0.0;

		} else {

			a67 = 1.0;

		}

		a61 = a67;

	} else {


		if ( ( c93.y > c93.z ) ) {


			if ( ( c92.y > 0.0 ) ) {

				a69 = 2.0;

			} else {

				a69 = 3.0;

			}

			a68 = a69;

		} else {


			if ( ( c92.z > 0.0 ) ) {

				a70 = 4.0;

			} else {

				a70 = 5.0;

			}

			a68 = a70;

		}

		a61 = a68;

	}

	vec3 c94 = ( a48 - texelFetch( car_numbers, ivec2( int( int( a61 ) ), 1 ), 0 ).xyz );
	a71 = textureLod( car_env, c94, max( a49, 1.0 ) );
	vec3 c95 = mix( a60.xyz, a71.xyz, clamp( a49, 0.0, 1.0 ) );
	float c96 = mix( car_s_glareMost, 1.1, a46 );
	vec2 c97 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c98 = ( ( a45.x * c97.x ) + ( a45.z * c97.y ) );

	if ( ( a45.y > 0.0 ) ) {

		float c99 = ( v_positionWorld.y - car_s_floor );
		a72 = ( car_s_streetSize.y - c99 );

	} else {

		float c99 = ( v_positionWorld.y - car_s_floor );
		a72 = max( c99, 0.1 );

	}

	a73 = ( v_positionWorld + ( a45 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c97 ) ) * sign( c98 ) ) ), 0.3 ) / max( abs( c98 ), 0.002 ) ), ( a72 / max( abs( a45.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a74 = 3.6;
	vec3 c100 = abs( a45 );

	if ( ( ( c100.x > c100.y ) && ( c100.x > c100.z ) ) ) {


		if ( ( a45.x > 0.0 ) ) {

			a77 = 0.0;

		} else {

			a77 = 1.0;

		}

		a76 = a77;

	} else {


		if ( ( c100.y > c100.z ) ) {


			if ( ( a45.y > 0.0 ) ) {

				a79 = 2.0;

			} else {

				a79 = 3.0;

			}

			a78 = a79;

		} else {


			if ( ( a45.z > 0.0 ) ) {

				a80 = 4.0;

			} else {

				a80 = 5.0;

			}

			a78 = a80;

		}

		a76 = a78;

	}

	vec3 c101 = ( a73 - texelFetch( car_numbers, ivec2( int( int( a76 ) ), 0 ), 0 ).xyz );
	vec3 c102 = abs( c101 );

	if ( ( ( c102.x > c102.y ) && ( c102.x > c102.z ) ) ) {


		if ( ( c101.x > 0.0 ) ) {

			a81 = 0.0;

		} else {

			a81 = 1.0;

		}

		a75 = a81;

	} else {


		if ( ( c102.y > c102.z ) ) {


			if ( ( c101.y > 0.0 ) ) {

				a83 = 2.0;

			} else {

				a83 = 3.0;

			}

			a82 = a83;

		} else {


			if ( ( c101.z > 0.0 ) ) {

				a84 = 4.0;

			} else {

				a84 = 5.0;

			}

			a82 = a84;

		}

		a75 = a82;

	}

	vec3 c103 = ( a73 - texelFetch( car_numbers, ivec2( int( int( a75 ) ), 0 ), 0 ).xyz );
	a85 = textureLod( car_env, c103, 0.0 );
	vec3 c104 = abs( a45 );

	if ( ( ( c104.x > c104.y ) && ( c104.x > c104.z ) ) ) {


		if ( ( a45.x > 0.0 ) ) {

			a88 = 0.0;

		} else {

			a88 = 1.0;

		}

		a87 = a88;

	} else {


		if ( ( c104.y > c104.z ) ) {


			if ( ( a45.y > 0.0 ) ) {

				a90 = 2.0;

			} else {

				a90 = 3.0;

			}

			a89 = a90;

		} else {


			if ( ( a45.z > 0.0 ) ) {

				a91 = 4.0;

			} else {

				a91 = 5.0;

			}

			a89 = a91;

		}

		a87 = a89;

	}

	vec3 c105 = ( a73 - texelFetch( car_numbers, ivec2( int( int( a87 ) ), 1 ), 0 ).xyz );
	vec3 c106 = abs( c105 );

	if ( ( ( c106.x > c106.y ) && ( c106.x > c106.z ) ) ) {


		if ( ( c105.x > 0.0 ) ) {

			a92 = 0.0;

		} else {

			a92 = 1.0;

		}

		a86 = a92;

	} else {


		if ( ( c106.y > c106.z ) ) {


			if ( ( c105.y > 0.0 ) ) {

				a94 = 2.0;

			} else {

				a94 = 3.0;

			}

			a93 = a94;

		} else {


			if ( ( c105.z > 0.0 ) ) {

				a95 = 4.0;

			} else {

				a95 = 5.0;

			}

			a93 = a95;

		}

		a86 = a93;

	}

	vec3 c107 = ( a73 - texelFetch( car_numbers, ivec2( int( int( a86 ) ), 1 ), 0 ).xyz );
	a96 = textureLod( car_env, c107, max( a74, 1.0 ) );
	vec3 c108 = mix( a85.xyz, a96.xyz, clamp( a74, 0.0, 1.0 ) );
	float c109 = mix( ( car_s_glareMost * 0.2 ), 1.1, a46 );
	vec4 c110 = vec4( ( ( ( c95 * vec3( ( c96 / max( max( max( c95.x, c95.y ), c95.z ), c96 ) ) ) ) * vec3( 0.8 ) ) + ( ( c108 * vec3( ( c109 / max( max( max( c108.x, c108.y ), c108.z ), c109 ) ) ) ) * vec3( 0.45 ) ) ), pow( ( 1.0 - clamp( dot( a44, ( - c82 ) ), 0.0, 1.0 ) ), 5.0 ) );
	float c111 = ( ( ( ( ( c110.w * 0.96 ) + 0.045 ) * 1.3 ) * smoothstep( 0.02, 0.38, vy3 ) ) * ( 1.0 - ( 0.0 * 0.8 ) ) );
	vec3 c112 = ( ( c110.xyz * vec3( 1.0, 1.0, 1.0 ) ) * vec3( c111 ) );

	fragColor = vec4( ( ( min( Output.xyz, vec3( 1.3, 1.3, 1.3 ) ) * vec3( ( 1.0 - c111 ) ) ) + ( c112 / vec3( ( ( max( max( c112.x, c112.y ), c112.z ) / 1.3 ) + 1.0 ) ) ) ), k4 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7-broken.glass_front_broken, cop-broken.glass_front_broken
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, skip_vertex_transform, blend_premul_alpha, depth_draw_never;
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
uniform vec4 g_hit0;
uniform vec4 g_hit1;
uniform float k0;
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
uniform sampler2D u1 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform float u2;
vec2 car_mirror( vec2 p ) { return 1.0 - abs( mod( p, 2.0 ) - 1.0 ); }
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec4 v_clipSpace;
varying vec2 vy0;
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

uint fn11 ( int x, int y ) {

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

float fn12 ( uint hash, float x, float y ) {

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

float fn13 ( float v0, float v1, float v2, float v3, float s, float t ) {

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

float fn14 ( float v ) {

	float a0;

	a0 = v;

	return ( 0.6616 * a0 );

}

float fn15 ( vec2 p ) {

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
	a9 = fn13( fn12( fn11( a1, a2 ), a4, a6 ), fn12( fn11( ( a1 + 1 ), a2 ), ( a4 - 1.0 ), a6 ), fn12( fn11( a1, ( a2 + 1 ) ), a4, ( a6 - 1.0 ) ), fn12( fn11( ( a1 + 1 ), ( a2 + 1 ) ), ( a4 - 1.0 ), ( a6 - 1.0 ) ), a7, a8 );

	return fn14( a9 );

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
	vec3 v_positionView;
	vec3 positionLocal;
	mat4 modelViewMatrix;
	vec3 normalLocal;

	vy0 = UV2;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	positionLocal = position;
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	v_clipSpace = vec4( ( v_positionView * vec3( ( 1.0 - ( 0.045 / length( v_positionView ) ) ) ) ), 1.0 );
	VERTEX = v_clipSpace.xyz;
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	vec3 positionViewDirection;
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec4 a4;
	float a5;
	vec2 a6;
	vec2 a7;
	bool a8;
	vec2 a9;
	vec4 a10;
	float a11;
	vec4 a12;
	vec2 a13;
	vec2 a14;
	bool a15;
	vec2 a16;
	vec4 a17;
	float a18;
	vec2 a19;
	vec2 a20;
	bool a21;
	vec2 a22;
	vec4 a23;
	float a24;
	float Metalness;
	float Roughness;
	vec3 normalViewGeometry;
	float IOR;
	vec3 SpecularColor;
	vec3 SpecularColorBlended;
	float SpecularF90;
	vec3 DiffuseContribution;
	vec3 EmissiveColor;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	vec3 radiance;
	vec3 irradiance;
	float ambientOcclusion;
	vec3 NORMAL_normalView;
	vec3 normalView;
	vec2 a25;
	vec2 a26;
	bool a27;
	vec2 a28;
	vec2 a29;
	vec3 totalScatteringDielectric;
	vec3 positionView;
	vec3 a30;
	vec3 a31;
	vec3 a32;
	vec3 a33;
	vec3 a34;
	vec4 a35;
	vec3 normalWorld;
	vec4 a36;
	vec3 a37;
	vec3 a38;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	positionViewDirection = normalize( v_positionViewDirection );
	float c0 = ( ( fn10( vec3( ( vy0 * vec2( 17.0 ) ), ( ( positionViewDirection.x * 3.0 ) + ( positionViewDirection.y * 4.0 ) ) ) ) * 1.0 ) + 0.0 );
	float c1 = ( ( fn15( ( vy0 * vec2( 120.0 ) ) ) * 1.0 ) + 0.0 );
	float c2 = smoothstep( -0.28, 0.42, ( c0 + ( c1 * 0.35 ) ) );
	vec2 c3 = ( vy0 - g_hit0.xy );
	float c4 = cos( g_hit0.z );
	float c5 = sin( g_hit0.z );
	vec2 c6 = vec2( ( ( c3.x * c4 ) - ( c3.y * c5 ) ), ( ( c3.x * c5 ) + ( c3.y * c4 ) ) );
	a0 = ( ( c6 / vec2( 2.4 ) ) + vec2( 0.5 ) );
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, a1 );
	float c7 = length( c6 );

	if ( ( g_hit0.w > 0.001 ) ) {

		a5 = 1.0;

	} else {

		a5 = 0.0;

	}

	float c8 = ( ( 1.0 - smoothstep( ( g_hit0.w * 0.6 ), ( ( g_hit0.w * 1.1 ) + 0.0001 ), ( ( ( ( a4.y * 1.1 ) + ( ( c7 / 1.7 ) * 0.9 ) ) * 0.85 ) * ( ( a4.z * 0.5 ) + 0.75 ) ) ) ) * a5 );
	vec2 c9 = ( vy0 - g_hit1.xy );
	float c10 = cos( g_hit1.z );
	float c11 = sin( g_hit1.z );
	vec2 c12 = vec2( ( ( c9.x * c10 ) - ( c9.y * c11 ) ), ( ( c9.x * c11 ) + ( c9.y * c10 ) ) );
	a6 = ( ( c12 / vec2( 2.4 ) ) + vec2( 0.5 ) );
	a8 = false;

	if ( a8 ) {

		a9 = a6;
		a7 = vec2( a9.x, 1.0 - a9.y );

	} else {

		a7 = a6;

	}

	a10 = texture( u0, a7 );
	float c13 = length( c12 );

	if ( ( g_hit1.w > 0.001 ) ) {

		a11 = 1.0;

	} else {

		a11 = 0.0;

	}

	float c14 = ( ( 1.0 - smoothstep( ( g_hit1.w * 0.6 ), ( ( g_hit1.w * 1.1 ) + 0.0001 ), ( ( ( ( a10.y * 1.1 ) + ( ( c13 / 1.7 ) * 0.9 ) ) * 0.85 ) * ( ( a10.z * 0.5 ) + 0.75 ) ) ) ) * a11 );
	float c15 = max( ( pow( a4.x, 0.62 ) * c8 ), ( pow( a10.x, 0.62 ) * c14 ) );
	float c16 = ( smoothstep( 0.42, 0.75, ( ( c0 * 0.7 ) + ( c1 * 0.75 ) ) ) * c15 );
	float c17 = ( ( g_hit0.w * 0.075 ) + 0.012 );
	a13 = ( ( c6 / vec2( 0.8 ) ) + vec2( 0.5 ) );
	a15 = false;

	if ( a15 ) {

		a16 = a13;
		a14 = vec2( a16.x, 1.0 - a16.y );

	} else {

		a14 = a13;

	}

	a17 = texture( u1, car_mirror(a14 ) );

	if ( ( g_hit0.w > 0.001 ) ) {

		a18 = 1.0;

	} else {

		a18 = 0.0;

	}

	float c18 = ( ( 1.0 - smoothstep( ( c17 * 0.72 ), ( c17 * 1.05 ), ( ( length( ( c6 * vec2( 0.82, 1.15 ) ) ) + ( ( ( fn15( ( c6 * vec2( 38.0 ) ) ) * 1.0 ) + 0.0 ) * ( c17 * 0.35 ) ) ) + ( ( a17.y - 0.5 ) * ( c17 * 0.3 ) ) ) ) ) * a18 );
	float c19 = ( ( g_hit1.w * 0.075 ) + 0.012 );
	a19 = ( ( c12 / vec2( 0.8 ) ) + vec2( 0.5 ) );
	a21 = false;

	if ( a21 ) {

		a22 = a19;
		a20 = vec2( a22.x, 1.0 - a22.y );

	} else {

		a20 = a19;

	}

	a23 = texture( u1, car_mirror(a20 ) );

	if ( ( g_hit1.w > 0.001 ) ) {

		a24 = 1.0;

	} else {

		a24 = 0.0;

	}

	float c20 = ( ( 1.0 - smoothstep( ( c19 * 0.72 ), ( c19 * 1.05 ), ( ( length( ( c12 * vec2( 0.82, 1.15 ) ) ) + ( ( ( fn15( ( c12 * vec2( 38.0 ) ) ) * 1.0 ) + 0.0 ) * ( c19 * 0.35 ) ) ) + ( ( a23.y - 0.5 ) * ( c19 * 0.3 ) ) ) ) ) * a24 );

	if ( ( c18 > c20 ) ) {

		a12 = a17;

	} else {

		a12 = a23;

	}

	float c21 = ( ( sin( ( ( ( ( a12.y * 61.0 ) + ( positionViewDirection.x * 27.0 ) ) + ( positionViewDirection.y * 33.0 ) ) + ( a12.z * 19.0 ) ) ) * 0.5 ) + 0.5 );
	float c22 = max( c18, c20 );
	float c23 = ( ( max( ( c8 * exp( ( c7 * -5.0 ) ) ), ( c14 * exp( ( c13 * -5.0 ) ) ) ) * ( ( ( ( fn15( ( vy0 * vec2( 9.0 ) ) ) * 1.0 ) + 0.0 ) * 0.5 ) + 0.6 ) ) * ( max( g_hit0.w, g_hit1.w ) * 0.2 ) );
	float c24 = clamp( max( ( ( ( c15 * mix( 0.42, 0.95, c2 ) ) + ( c16 * 0.5 ) ) + c23 ), ( ( c22 * ( ( ( a12.x * 0.35 ) + ( c21 * 0.45 ) ) + 0.3 ) ) * ( ( smoothstep( 0.0, 0.012, min( c7, c13 ) ) * -0.1 ) + 1.1 ) ) ), 0.0, 0.96 );
	DiffuseColor = vec4( ( max( mix( mix( ( vec3( 0.035, 0.06, 0.055 ) * vec3( 1.6 ) ), vec3( 0.86, 0.97, 0.95 ), ( ( ( c2 * 0.62 ) + 0.2 ) + c16 ) ), mix( mix( vec3( 0.36, 0.62, 0.56 ), vec3( 0.86, 0.97, 0.95 ), ( c21 * c21 ) ), vec3( 0.035, 0.06, 0.055 ), ( step( 0.86, a12.z ) * 0.7 ) ), ( c22 * 0.9 ) ), ( ( vec3( 0.36, 0.62, 0.56 ) * vec3( ( c23 / ( c24 + 0.02 ) ) ) ) * vec3( 0.8 ) ) ) * vec3( c24 ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * ( c24 + ( ( 1.0 - c24 ) * k0 ) ) );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c25 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( ( 0.02 + ( c24 * 0.22 ) ), 0.045 ) + max( max( c25.x, c25.y ), c25.z ) ), 1.0 );
	IOR = m_ior;
	float c26 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c26 * c26 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
	SpecularColorBlended = mix( SpecularColor, DiffuseColor.xyz, Metalness );
	SpecularF90 = mix( m_specularIntensity, 1.0, Metalness );
	DiffuseContribution = ( DiffuseColor.xyz * vec3( ( 1.0 - m_metalness ) ) );
	EmissiveColor = ( m_emissive * vec3( m_emissiveIntensity ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	NORMAL_normalView = normalViewGeometry;
	float c27 = fract( ( a4.z + ( a10.z * c14 ) ) );
	vec3 c28 = ( ( ( vec3( ( c27 - 0.5 ), ( fract( ( c27 * 7.3 ) ) - 0.5 ), 0.0 ) * vec3( max( c8, c14 ) ) ) * vec3( 0.1 ) ) + ( ( vec3( ( a12.y - 0.5 ), ( a12.z - 0.5 ), 0.0 ) * vec3( c22 ) ) * vec3( 0.9 ) ) );
	normalView = normalize( ( NORMAL_normalView + c28 ) );
	vec2 c29 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a25 = c29;
	a27 = false;

	if ( a27 ) {

		a28 = a25;
		a26 = vec2( a28.x, 1.0 - a28.y );

	} else {

		a26 = a25;

	}

	a29 = textureLod( lut, a26, 0.0 ).xy;
	vec2 dfg = a29;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn16( SpecularColor, SpecularF90, dfg );
	vec4 c30 = v_clipSpace;
	positionView = ( c30.xyz / vec3( c30.w ) );
	vec3 c31 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - positionView );
	vec3 c32 = normalize( c31 );
	a30 = ( vec3( clamp( dot( normalView, c32 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn17( length( c31 ), 0.0, 2.0 ) ) ) );
	float c33 = clamp( dot( positionViewDirection, normalize( ( c32 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c34 = exp2( ( ( ( c33 * -5.55473 ) - 6.98316 ) * c33 ) );
	directDiffuse = ( directDiffuse + ( ( a30 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c34 ) ) ) + vec3( ( SpecularF90 * c34 ) ) ) ) ) );
	vec3 c35 = normalize( ( c32 + positionViewDirection ) );
	float c36 = clamp( dot( positionViewDirection, c35 ), 0.0, 1.0 );
	float c37 = exp2( ( ( ( c36 * -5.55473 ) - 6.98316 ) * c36 ) );
	float c38 = max( Roughness, 0.045 );
	float c39 = ( c38 * c38 );
	directSpecular = ( directSpecular + ( ( a30 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c37 ) ) ) + vec3( ( SpecularF90 * c37 ) ) ) * vec3( fn18( c39, clamp( dot( normalView, c32 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c39, clamp( dot( normalView, c35 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c40 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - positionView );
	vec3 c41 = normalize( c40 );
	a31 = ( vec3( clamp( dot( normalView, c41 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn17( length( c40 ), 0.0, 2.0 ) ) ) );
	float c42 = clamp( dot( positionViewDirection, normalize( ( c41 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c43 = exp2( ( ( ( c42 * -5.55473 ) - 6.98316 ) * c42 ) );
	directDiffuse = ( directDiffuse + ( ( a31 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c43 ) ) ) + vec3( ( SpecularF90 * c43 ) ) ) ) ) );
	vec3 c44 = normalize( ( c41 + positionViewDirection ) );
	float c45 = clamp( dot( positionViewDirection, c44 ), 0.0, 1.0 );
	float c46 = exp2( ( ( ( c45 * -5.55473 ) - 6.98316 ) * c45 ) );
	float c47 = max( Roughness, 0.045 );
	float c48 = ( c47 * c47 );
	directSpecular = ( directSpecular + ( ( a31 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c46 ) ) ) + vec3( ( SpecularF90 * c46 ) ) ) * vec3( fn18( c48, clamp( dot( normalView, c41 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c48, clamp( dot( normalView, c44 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c49 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - positionView );
	vec3 c50 = normalize( c49 );
	a32 = ( vec3( clamp( dot( normalView, c50 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn17( length( c49 ), 0.0, 2.0 ) ) ) );
	float c51 = clamp( dot( positionViewDirection, normalize( ( c50 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c52 = exp2( ( ( ( c51 * -5.55473 ) - 6.98316 ) * c51 ) );
	directDiffuse = ( directDiffuse + ( ( a32 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c52 ) ) ) + vec3( ( SpecularF90 * c52 ) ) ) ) ) );
	vec3 c53 = normalize( ( c50 + positionViewDirection ) );
	float c54 = clamp( dot( positionViewDirection, c53 ), 0.0, 1.0 );
	float c55 = exp2( ( ( ( c54 * -5.55473 ) - 6.98316 ) * c54 ) );
	float c56 = max( Roughness, 0.045 );
	float c57 = ( c56 * c56 );
	directSpecular = ( directSpecular + ( ( a32 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c55 ) ) ) + vec3( ( SpecularF90 * c55 ) ) ) * vec3( fn18( c57, clamp( dot( normalView, c50 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c57, clamp( dot( normalView, c53 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c58 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - positionView );
	vec3 c59 = normalize( c58 );
	a33 = ( vec3( clamp( dot( normalView, c59 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn17( length( c58 ), 0.0, 2.0 ) ) ) );
	float c60 = clamp( dot( positionViewDirection, normalize( ( c59 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c61 = exp2( ( ( ( c60 * -5.55473 ) - 6.98316 ) * c60 ) );
	directDiffuse = ( directDiffuse + ( ( a33 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c61 ) ) ) + vec3( ( SpecularF90 * c61 ) ) ) ) ) );
	vec3 c62 = normalize( ( c59 + positionViewDirection ) );
	float c63 = clamp( dot( positionViewDirection, c62 ), 0.0, 1.0 );
	float c64 = exp2( ( ( ( c63 * -5.55473 ) - 6.98316 ) * c63 ) );
	float c65 = max( Roughness, 0.045 );
	float c66 = ( c65 * c65 );
	directSpecular = ( directSpecular + ( ( a33 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c64 ) ) ) + vec3( ( SpecularF90 * c64 ) ) ) * vec3( fn18( c66, clamp( dot( normalView, c59 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c66, clamp( dot( normalView, c62 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c67 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - positionView );
	vec3 c68 = normalize( c67 );
	a34 = ( vec3( clamp( dot( normalView, c68 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn17( length( c67 ), 0.0, 2.0 ) ) ) );
	float c69 = clamp( dot( positionViewDirection, normalize( ( c68 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c70 = exp2( ( ( ( c69 * -5.55473 ) - 6.98316 ) * c69 ) );
	directDiffuse = ( directDiffuse + ( ( a34 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c70 ) ) ) + vec3( ( SpecularF90 * c70 ) ) ) ) ) );
	vec3 c71 = normalize( ( c68 + positionViewDirection ) );
	float c72 = clamp( dot( positionViewDirection, c71 ), 0.0, 1.0 );
	float c73 = exp2( ( ( ( c72 * -5.55473 ) - 6.98316 ) * c72 ) );
	float c74 = max( Roughness, 0.045 );
	float c75 = ( c74 * c74 );
	directSpecular = ( directSpecular + ( ( a34 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c73 ) ) ) + vec3( ( SpecularF90 * c73 ) ) ) * vec3( fn18( c75, clamp( dot( normalView, c68 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn19( c75, clamp( dot( normalView, c71 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c76 = normalize( ( INV_VIEW_MATRIX * vec4( normalize( mix( reflect( ( - positionViewDirection ), normalView ), normalView, ( ( ( Roughness * Roughness ) * Roughness ) * Roughness ) ) ), 0.0 ) ).xyz );
	float c77 = clamp( Roughness, 0.0, 1.0 );
	a35 = textureLod( sky, c76, ( ( u2 * c77 ) * ( 2.0 - c77 ) ) );
	radiance = ( radiance + ( a35.xyz * vec3( m_envMapIntensity ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	float c78 = clamp( 1.0, 0.0, 1.0 );
	a36 = textureLod( sky, normalWorld, ( ( u2 * c78 ) * ( 2.0 - c78 ) ) );
	irradiance = ( irradiance + ( ( a36.xyz * vec3( 3.141592653589793 ) ) * vec3( m_envMapIntensity ) ) );
	a37 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a37 );
	a38 = ( radiance * mix( totalScatteringDielectric, fn16( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a38 );
	float c79 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c79 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c79 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c79 ) ), c79 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7-broken.glass_rear_broken, rx7-broken.glass_rear_broken.2, rx7-broken.glass_side_broken, rx7-broken.glass_side_broken.2, cop-broken.glass_rear_broken, cop-broken.glass_side_broken
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, blend_premul_alpha, depth_draw_never;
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
uniform vec2 g_fallen;
uniform vec4 g_hit0;
uniform vec4 g_hit1;
uniform vec2 g_slump;
uniform vec2 g_up;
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
uniform float u2;
vec2 car_mirror( vec2 p ) { return 1.0 - abs( mod( p, 2.0 ) - 1.0 ); }
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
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

vec3 fn11 ( vec3 specularColor, float specularF90, vec2 dfg ) {

	

	vec3 c0 = ( ( specularColor * vec3( dfg.x ) ) + vec3( ( specularF90 * dfg.y ) ) );
	vec3 c1 = ( specularColor + ( ( vec3( 1.0 ) - specularColor ) * vec3( 0.047619 ) ) );
	float c2 = ( 1.0 - ( dfg.x + dfg.y ) );

	return ( c0 + ( ( ( c0 * c1 ) / ( vec3( 1.0 ) - ( vec3( c2 ) * c1 ) ) ) * vec3( c2 ) ) );

}

float fn12 ( float lightDistance, float cutoffDistance, float decayExponent ) {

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

float fn13 ( float alpha, float dotNL, float dotNV ) {

	

	float c0 = ( alpha * alpha );

	return ( 0.5 / max( ( ( dotNL * sqrt( ( c0 + ( ( 1.0 - c0 ) * ( dotNV * dotNV ) ) ) ) ) + ( dotNV * sqrt( ( c0 + ( ( 1.0 - c0 ) * ( dotNL * dotNL ) ) ) ) ) ), 0.000001 ) );

}

float fn14 ( float alpha, float dotNH ) {

	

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

	vy0 = UV2;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	positionLocal = position;
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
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
	vec2 a10;
	vec2 a11;
	bool a12;
	vec2 a13;
	vec2 a14;
	vec3 totalScatteringDielectric;
	vec3 a15;
	vec3 a16;
	vec3 a17;
	vec3 a18;
	vec3 a19;
	vec4 a20;
	vec3 normalWorld;
	vec4 a21;
	vec3 a22;
	vec3 a23;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	vec2 c0 = ( vy0 - g_hit0.xy );
	float c1 = cos( g_hit0.z );
	float c2 = sin( g_hit0.z );
	vec2 c3 = vec2( ( ( c0.x * c1 ) - ( c0.y * c2 ) ), ( ( c0.x * c2 ) + ( c0.y * c1 ) ) );
	float c4 = ( ( fn10( ( vy0 * vec2( 8.0 ) ) ) * 1.0 ) + 0.0 );
	float c5 = ( ( fn10( ( ( vy0 * vec2( 43.0 ) ) + vec2( 7.0 ) ) ) * 1.0 ) + 0.0 );
	a0 = ( ( c3 / vec2( 1.0 ) ) + vec2( 0.5 ) );
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, car_mirror(a1 ) );
	float c6 = ( ( ( c4 * 0.07 ) + ( c5 * 0.012 ) ) + ( ( a4.y - 0.5 ) * 0.01 ) );
	vec2 c7 = ( vy0 - g_hit1.xy );
	float c8 = cos( g_hit1.z );
	float c9 = sin( g_hit1.z );
	a5 = ( ( vy0 - vec2( -k0, -k1 ) ) / vec2( k2, k3 ) );
	a7 = false;

	if ( a7 ) {

		a8 = a5;
		a6 = vec2( a8.x, 1.0 - a8.y );

	} else {

		a6 = a5;

	}

	a9 = texture( u1, a6 ).x;
	float c10 = max( min( ( ( mix( length( c3 ), ( ( ( g_slump.y - dot( vy0, g_up ) ) + ( c4 * 0.16 ) ) + ( ( ( fn10( ( vy0 * vec2( 3.5 ) ) ) * 1.0 ) + 0.0 ) * 0.14 ) ), g_slump.x ) + c6 ) - g_fallen.x ), ( ( length( vec2( ( ( c7.x * c8 ) - ( c7.y * c9 ) ), ( ( c7.x * c9 ) + ( c7.y * c8 ) ) ) ) + c6 ) - g_fallen.y ) ), ( ( ( ( ( c4 * 0.019 ) + ( c5 * 0.012 ) ) + ( ( a4.y - 0.5 ) * 0.01 ) ) + 0.012 ) - ( a9 * 0.12 ) ) );

	if ( ( ! ( c10 > 0.0 ) ) ) {

		discard;
		

	}

	positionViewDirection = normalize( v_positionViewDirection );
	float c11 = ( ( sin( ( ( ( ( a4.y * 57.0 ) + ( positionViewDirection.x * 29.0 ) ) + ( positionViewDirection.y * 37.0 ) ) + ( a4.z * 23.0 ) ) ) * 0.5 ) + 0.5 );
	float c12 = smoothstep( -0.35, 0.55, ( c4 + ( ( ( fn10( ( ( vy0 * vec2( 2.6 ) ) + ( positionViewDirection.xy * vec2( 0.8 ) ) ) ) * 1.0 ) + 0.0 ) * 0.8 ) ) );
	float c13 = ( step( 0.62, c11 ) * c12 );
	float c14 = ( a4.x * mix( 0.35, 1.0, c12 ) );
	float c15 = smoothstep( 0.93, 1.0, c11 );
	float c16 = ( 1.0 - smoothstep( 0.002, 0.01, c10 ) );
	float c17 = ( 1.0 - smoothstep( 0.0006, 0.0026, c10 ) );
	float c18 = clamp( ( ( ( ( ( ( ( c14 * 0.34 ) + ( ( a4.z * a4.z ) * 0.24 ) ) + ( c13 * 0.2 ) ) + ( c15 * 0.7 ) ) + ( c17 * 0.8 ) ) + ( c16 * 0.3 ) ) + 0.1 ), 0.0, 0.97 );
	DiffuseColor = vec4( ( mix( mix( mix( mix( vec3( 0.035, 0.06, 0.055 ), vec3( 0.36, 0.62, 0.56 ), ( ( a4.z * 0.55 ) + 0.12 ) ), vec3( 0.86, 0.97, 0.95 ), clamp( ( ( ( c13 * 0.3 ) + ( c14 * 0.42 ) ) + c15 ), 0.0, 1.0 ) ), ( vec3( 0.36, 0.62, 0.56 ) * vec3( 0.95 ) ), ( c16 * 0.55 ) ), vec3( 0.86, 0.97, 0.95 ), ( c17 * 0.85 ) ) * vec3( c18 ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * ( c18 + ( ( 1.0 - c18 ) * k4 ) ) );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c19 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( ( 0.02 + ( c18 * 0.22 ) ), 0.045 ) + max( max( c19.x, c19.y ), c19.z ) ), 1.0 );
	IOR = m_ior;
	float c20 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c20 * c20 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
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
	vec3 c21 = ( vec3( ( a4.y - 0.5 ), ( a4.z - 0.5 ), 0.0 ) * vec3( 0.8 ) );
	normalView = normalize( ( NORMAL_normalView + c21 ) );
	vec2 c22 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a10 = c22;
	a12 = false;

	if ( a12 ) {

		a13 = a10;
		a11 = vec2( a13.x, 1.0 - a13.y );

	} else {

		a11 = a10;

	}

	a14 = textureLod( lut, a11, 0.0 ).xy;
	vec2 dfg = a14;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn11( SpecularColor, SpecularF90, dfg );
	vec3 c23 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c24 = normalize( c23 );
	a15 = ( vec3( clamp( dot( normalView, c24 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn12( length( c23 ), 0.0, 2.0 ) ) ) );
	float c25 = clamp( dot( positionViewDirection, normalize( ( c24 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c26 = exp2( ( ( ( c25 * -5.55473 ) - 6.98316 ) * c25 ) );
	directDiffuse = ( directDiffuse + ( ( a15 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c26 ) ) ) + vec3( ( SpecularF90 * c26 ) ) ) ) ) );
	vec3 c27 = normalize( ( c24 + positionViewDirection ) );
	float c28 = clamp( dot( positionViewDirection, c27 ), 0.0, 1.0 );
	float c29 = exp2( ( ( ( c28 * -5.55473 ) - 6.98316 ) * c28 ) );
	float c30 = max( Roughness, 0.045 );
	float c31 = ( c30 * c30 );
	directSpecular = ( directSpecular + ( ( a15 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c29 ) ) ) + vec3( ( SpecularF90 * c29 ) ) ) * vec3( fn13( c31, clamp( dot( normalView, c24 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c31, clamp( dot( normalView, c27 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c32 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c33 = normalize( c32 );
	a16 = ( vec3( clamp( dot( normalView, c33 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn12( length( c32 ), 0.0, 2.0 ) ) ) );
	float c34 = clamp( dot( positionViewDirection, normalize( ( c33 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c35 = exp2( ( ( ( c34 * -5.55473 ) - 6.98316 ) * c34 ) );
	directDiffuse = ( directDiffuse + ( ( a16 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c35 ) ) ) + vec3( ( SpecularF90 * c35 ) ) ) ) ) );
	vec3 c36 = normalize( ( c33 + positionViewDirection ) );
	float c37 = clamp( dot( positionViewDirection, c36 ), 0.0, 1.0 );
	float c38 = exp2( ( ( ( c37 * -5.55473 ) - 6.98316 ) * c37 ) );
	float c39 = max( Roughness, 0.045 );
	float c40 = ( c39 * c39 );
	directSpecular = ( directSpecular + ( ( a16 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c38 ) ) ) + vec3( ( SpecularF90 * c38 ) ) ) * vec3( fn13( c40, clamp( dot( normalView, c33 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c40, clamp( dot( normalView, c36 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c41 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c42 = normalize( c41 );
	a17 = ( vec3( clamp( dot( normalView, c42 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn12( length( c41 ), 0.0, 2.0 ) ) ) );
	float c43 = clamp( dot( positionViewDirection, normalize( ( c42 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c44 = exp2( ( ( ( c43 * -5.55473 ) - 6.98316 ) * c43 ) );
	directDiffuse = ( directDiffuse + ( ( a17 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c44 ) ) ) + vec3( ( SpecularF90 * c44 ) ) ) ) ) );
	vec3 c45 = normalize( ( c42 + positionViewDirection ) );
	float c46 = clamp( dot( positionViewDirection, c45 ), 0.0, 1.0 );
	float c47 = exp2( ( ( ( c46 * -5.55473 ) - 6.98316 ) * c46 ) );
	float c48 = max( Roughness, 0.045 );
	float c49 = ( c48 * c48 );
	directSpecular = ( directSpecular + ( ( a17 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c47 ) ) ) + vec3( ( SpecularF90 * c47 ) ) ) * vec3( fn13( c49, clamp( dot( normalView, c42 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c49, clamp( dot( normalView, c45 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c50 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c51 = normalize( c50 );
	a18 = ( vec3( clamp( dot( normalView, c51 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn12( length( c50 ), 0.0, 2.0 ) ) ) );
	float c52 = clamp( dot( positionViewDirection, normalize( ( c51 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c53 = exp2( ( ( ( c52 * -5.55473 ) - 6.98316 ) * c52 ) );
	directDiffuse = ( directDiffuse + ( ( a18 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c53 ) ) ) + vec3( ( SpecularF90 * c53 ) ) ) ) ) );
	vec3 c54 = normalize( ( c51 + positionViewDirection ) );
	float c55 = clamp( dot( positionViewDirection, c54 ), 0.0, 1.0 );
	float c56 = exp2( ( ( ( c55 * -5.55473 ) - 6.98316 ) * c55 ) );
	float c57 = max( Roughness, 0.045 );
	float c58 = ( c57 * c57 );
	directSpecular = ( directSpecular + ( ( a18 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c56 ) ) ) + vec3( ( SpecularF90 * c56 ) ) ) * vec3( fn13( c58, clamp( dot( normalView, c51 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c58, clamp( dot( normalView, c54 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c59 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c60 = normalize( c59 );
	a19 = ( vec3( clamp( dot( normalView, c60 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn12( length( c59 ), 0.0, 2.0 ) ) ) );
	float c61 = clamp( dot( positionViewDirection, normalize( ( c60 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c62 = exp2( ( ( ( c61 * -5.55473 ) - 6.98316 ) * c61 ) );
	directDiffuse = ( directDiffuse + ( ( a19 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c62 ) ) ) + vec3( ( SpecularF90 * c62 ) ) ) ) ) );
	vec3 c63 = normalize( ( c60 + positionViewDirection ) );
	float c64 = clamp( dot( positionViewDirection, c63 ), 0.0, 1.0 );
	float c65 = exp2( ( ( ( c64 * -5.55473 ) - 6.98316 ) * c64 ) );
	float c66 = max( Roughness, 0.045 );
	float c67 = ( c66 * c66 );
	directSpecular = ( directSpecular + ( ( a19 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c65 ) ) ) + vec3( ( SpecularF90 * c65 ) ) ) * vec3( fn13( c67, clamp( dot( normalView, c60 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c67, clamp( dot( normalView, c63 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c68 = normalize( ( INV_VIEW_MATRIX * vec4( normalize( mix( reflect( ( - positionViewDirection ), normalView ), normalView, ( ( ( Roughness * Roughness ) * Roughness ) * Roughness ) ) ), 0.0 ) ).xyz );
	float c69 = clamp( Roughness, 0.0, 1.0 );
	a20 = textureLod( sky, c68, ( ( u2 * c69 ) * ( 2.0 - c69 ) ) );
	radiance = ( radiance + ( a20.xyz * vec3( m_envMapIntensity ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	float c70 = clamp( 1.0, 0.0, 1.0 );
	a21 = textureLod( sky, normalWorld, ( ( u2 * c70 ) * ( 2.0 - c70 ) ) );
	irradiance = ( irradiance + ( ( a21.xyz * vec3( 3.141592653589793 ) ) * vec3( m_envMapIntensity ) ) );
	a22 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a22 );
	a23 = ( radiance * mix( totalScatteringDielectric, fn11( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a23 );
	float c71 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c71 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c71 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c71 ) ), c71 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

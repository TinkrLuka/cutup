// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7-bits.glass_clump, cop-bits.glass_clump
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_disabled, blend_premul_alpha, depth_draw_never;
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
uniform sampler2D lut : filter_linear, repeat_disable;
uniform vec3 m_emissive;
uniform float m_emissiveIntensity;
uniform float m_envMapIntensity;
uniform float m_ior;
uniform float m_metalness;
uniform float m_roughness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform samplerCube sky : filter_linear_mipmap;
uniform sampler2D u0 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform float u1;
vec2 car_mirror( vec2 p ) { return 1.0 - abs( mod( p, 2.0 ) - 1.0 ); }
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
varying vec3 vy0;
varying vec2 vy1;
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
	vec3 normalLocal;
	mat4 modelViewMatrix;

	positionLocal = position;
	normalLocal = normal;
	vy0 = position;
	vy1 = INSTANCE_CUSTOM.xy;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( transpose( inverse( mat3( MODEL_MATRIX ) ) ) * normalLocal ), 0.0 ) ).xyz );
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
}
void fragment() {
	vec4 fragColor;
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec4 a4;
	vec4 DiffuseColor;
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
	vec3 positionViewDirection;
	vec2 a5;
	vec2 a6;
	bool a7;
	vec2 a8;
	vec2 a9;
	vec3 totalScatteringDielectric;
	vec3 a10;
	vec3 a11;
	vec3 a12;
	vec3 a13;
	vec3 a14;
	vec4 a15;
	vec3 normalWorld;
	vec4 a16;
	vec3 a17;
	vec3 a18;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	a0 = ( vy1 + ( vy0.xy * vec2( 0.07 ) ) );
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, car_mirror(a1 ) );
	float c1 = ( ( ( ( 0.47 + ( ( ( fn10( vec3( ( vy0.xy * vec2( 2.6 ) ), ( vy1.x * 40.0 ) ) ) * 1.0 ) + 0.0 ) * 0.3 ) ) - 0.05 ) + ( ( a4.y - 0.5 ) * 0.07 ) ) - length( vy0.xy ) );

	if ( ( ! ( c1 > 0.0 ) ) ) {

		discard;
		

	}

	float c2 = step( 0.7, a4.y );
	float c3 = ( 1.0 - smoothstep( 0.0, 0.05, c1 ) );
	float c4 = clamp( ( ( ( ( ( a4.x * 0.35 ) + ( a4.z * 0.25 ) ) + ( c2 * 0.25 ) ) + ( c3 * 0.5 ) ) + 0.12 ), 0.0, 0.95 );
	DiffuseColor = vec4( ( mix( vec3( 0.16, 0.3, 0.27 ), vec3( 0.86, 0.97, 0.95 ), clamp( ( ( ( a4.x * 0.45 ) + ( c2 * 0.35 ) ) + ( c3 * 0.5 ) ), 0.0, 1.0 ) ) * vec3( c4 ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * c4 );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c5 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( m_roughness, 0.045 ) + max( max( c5.x, c5.y ), c5.z ) ), 1.0 );
	IOR = m_ior;
	float c6 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c6 * c6 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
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
	NORMAL_normalView = ( normalViewGeometry * vec3( ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 ) ) );
	vec3 c7 = ( vec3( ( a4.y - 0.5 ), ( a4.z - 0.5 ), 0.0 ) * vec3( 0.7 ) );
	normalView = normalize( ( NORMAL_normalView + c7 ) );
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c8 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a5 = c8;
	a7 = false;

	if ( a7 ) {

		a8 = a5;
		a6 = vec2( a8.x, 1.0 - a8.y );

	} else {

		a6 = a5;

	}

	a9 = textureLod( lut, a6, 0.0 ).xy;
	vec2 dfg = a9;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn11( SpecularColor, SpecularF90, dfg );
	vec3 c9 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c10 = normalize( c9 );
	a10 = ( vec3( clamp( dot( normalView, c10 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn12( length( c9 ), 0.0, 2.0 ) ) ) );
	float c11 = clamp( dot( positionViewDirection, normalize( ( c10 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c12 = exp2( ( ( ( c11 * -5.55473 ) - 6.98316 ) * c11 ) );
	directDiffuse = ( directDiffuse + ( ( a10 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c12 ) ) ) + vec3( ( SpecularF90 * c12 ) ) ) ) ) );
	vec3 c13 = normalize( ( c10 + positionViewDirection ) );
	float c14 = clamp( dot( positionViewDirection, c13 ), 0.0, 1.0 );
	float c15 = exp2( ( ( ( c14 * -5.55473 ) - 6.98316 ) * c14 ) );
	float c16 = max( Roughness, 0.045 );
	float c17 = ( c16 * c16 );
	directSpecular = ( directSpecular + ( ( a10 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c15 ) ) ) + vec3( ( SpecularF90 * c15 ) ) ) * vec3( fn13( c17, clamp( dot( normalView, c10 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c17, clamp( dot( normalView, c13 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c18 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c19 = normalize( c18 );
	a11 = ( vec3( clamp( dot( normalView, c19 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn12( length( c18 ), 0.0, 2.0 ) ) ) );
	float c20 = clamp( dot( positionViewDirection, normalize( ( c19 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c21 = exp2( ( ( ( c20 * -5.55473 ) - 6.98316 ) * c20 ) );
	directDiffuse = ( directDiffuse + ( ( a11 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c21 ) ) ) + vec3( ( SpecularF90 * c21 ) ) ) ) ) );
	vec3 c22 = normalize( ( c19 + positionViewDirection ) );
	float c23 = clamp( dot( positionViewDirection, c22 ), 0.0, 1.0 );
	float c24 = exp2( ( ( ( c23 * -5.55473 ) - 6.98316 ) * c23 ) );
	float c25 = max( Roughness, 0.045 );
	float c26 = ( c25 * c25 );
	directSpecular = ( directSpecular + ( ( a11 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c24 ) ) ) + vec3( ( SpecularF90 * c24 ) ) ) * vec3( fn13( c26, clamp( dot( normalView, c19 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c26, clamp( dot( normalView, c22 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c27 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c28 = normalize( c27 );
	a12 = ( vec3( clamp( dot( normalView, c28 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn12( length( c27 ), 0.0, 2.0 ) ) ) );
	float c29 = clamp( dot( positionViewDirection, normalize( ( c28 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c30 = exp2( ( ( ( c29 * -5.55473 ) - 6.98316 ) * c29 ) );
	directDiffuse = ( directDiffuse + ( ( a12 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c30 ) ) ) + vec3( ( SpecularF90 * c30 ) ) ) ) ) );
	vec3 c31 = normalize( ( c28 + positionViewDirection ) );
	float c32 = clamp( dot( positionViewDirection, c31 ), 0.0, 1.0 );
	float c33 = exp2( ( ( ( c32 * -5.55473 ) - 6.98316 ) * c32 ) );
	float c34 = max( Roughness, 0.045 );
	float c35 = ( c34 * c34 );
	directSpecular = ( directSpecular + ( ( a12 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c33 ) ) ) + vec3( ( SpecularF90 * c33 ) ) ) * vec3( fn13( c35, clamp( dot( normalView, c28 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c35, clamp( dot( normalView, c31 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c36 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c37 = normalize( c36 );
	a13 = ( vec3( clamp( dot( normalView, c37 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn12( length( c36 ), 0.0, 2.0 ) ) ) );
	float c38 = clamp( dot( positionViewDirection, normalize( ( c37 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c39 = exp2( ( ( ( c38 * -5.55473 ) - 6.98316 ) * c38 ) );
	directDiffuse = ( directDiffuse + ( ( a13 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c39 ) ) ) + vec3( ( SpecularF90 * c39 ) ) ) ) ) );
	vec3 c40 = normalize( ( c37 + positionViewDirection ) );
	float c41 = clamp( dot( positionViewDirection, c40 ), 0.0, 1.0 );
	float c42 = exp2( ( ( ( c41 * -5.55473 ) - 6.98316 ) * c41 ) );
	float c43 = max( Roughness, 0.045 );
	float c44 = ( c43 * c43 );
	directSpecular = ( directSpecular + ( ( a13 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c42 ) ) ) + vec3( ( SpecularF90 * c42 ) ) ) * vec3( fn13( c44, clamp( dot( normalView, c37 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c44, clamp( dot( normalView, c40 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c45 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c46 = normalize( c45 );
	a14 = ( vec3( clamp( dot( normalView, c46 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn12( length( c45 ), 0.0, 2.0 ) ) ) );
	float c47 = clamp( dot( positionViewDirection, normalize( ( c46 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c48 = exp2( ( ( ( c47 * -5.55473 ) - 6.98316 ) * c47 ) );
	directDiffuse = ( directDiffuse + ( ( a14 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c48 ) ) ) + vec3( ( SpecularF90 * c48 ) ) ) ) ) );
	vec3 c49 = normalize( ( c46 + positionViewDirection ) );
	float c50 = clamp( dot( positionViewDirection, c49 ), 0.0, 1.0 );
	float c51 = exp2( ( ( ( c50 * -5.55473 ) - 6.98316 ) * c50 ) );
	float c52 = max( Roughness, 0.045 );
	float c53 = ( c52 * c52 );
	directSpecular = ( directSpecular + ( ( a14 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c51 ) ) ) + vec3( ( SpecularF90 * c51 ) ) ) * vec3( fn13( c53, clamp( dot( normalView, c46 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c53, clamp( dot( normalView, c49 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c54 = normalize( ( INV_VIEW_MATRIX * vec4( normalize( mix( reflect( ( - positionViewDirection ), normalView ), normalView, ( ( ( Roughness * Roughness ) * Roughness ) * Roughness ) ) ), 0.0 ) ).xyz );
	float c55 = clamp( Roughness, 0.0, 1.0 );
	a15 = textureLod( sky, c54, ( ( u1 * c55 ) * ( 2.0 - c55 ) ) );
	radiance = ( radiance + ( a15.xyz * vec3( m_envMapIntensity ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	float c56 = clamp( 1.0, 0.0, 1.0 );
	a16 = textureLod( sky, normalWorld, ( ( u1 * c56 ) * ( 2.0 - c56 ) ) );
	irradiance = ( irradiance + ( ( a16.xyz * vec3( 3.141592653589793 ) ) * vec3( m_envMapIntensity ) ) );
	a17 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a17 );
	a18 = ( radiance * mix( totalScatteringDielectric, fn11( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a18 );
	float c57 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c57 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c57 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c57 ) ), c57 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

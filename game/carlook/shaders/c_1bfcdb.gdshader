// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.spoke_blur, rx7.spoke_blur.2, rx7.spoke_blur.3, rx7.spoke_blur.4, cop.spoke_blur, cop.spoke_blur.2
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_disabled, blend_mix, depth_draw_never;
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
global uniform vec2 car_s_streetSize;
uniform sampler2D lut : filter_linear, repeat_disable;
uniform vec3 m_color;
uniform vec3 m_emissive;
uniform float m_emissiveIntensity;
uniform float m_ior;
uniform float m_metalness;
uniform float m_roughness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform float u0;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
varying vec3 v_positionWorld;
varying vec3 vy0;
varying vec3 vy1;
varying float vy2;
varying float vy3;
varying float vy4;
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

	vy1 = CUSTOM1.xyz;
	vy2 = CUSTOM0.y;
	vy3 = CUSTOM0.z;
	vy4 = CUSTOM0.x;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	positionLocal = position;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vy0 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	float AmbientOcclusion;
	float Metalness;
	float Roughness;
	vec3 normalViewGeometry;
	float IOR;
	vec3 SpecularColor;
	vec3 SpecularColorBlended;
	float SpecularF90;
	vec3 DiffuseContribution;
	vec3 EmissiveColor;
	vec3 NORMAL_normalView;
	vec3 normalView;
	vec3 normalWorld;
	float a0;
	vec3 a1;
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
	vec4 a13;
	float a14;
	float a15;
	float a16;
	float a17;
	float a18;
	float a19;
	float a20;
	float a21;
	float a22;
	float a23;
	vec4 a24;
	vec4 a25;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	vec3 radiance;
	vec3 irradiance;
	float ambientOcclusion;
	vec3 positionViewDirection;
	vec2 a26;
	vec2 a27;
	bool a28;
	vec2 a29;
	vec2 a30;
	vec3 totalScatteringDielectric;
	vec3 a31;
	vec3 a32;
	vec3 a33;
	vec3 a34;
	vec3 a35;
	vec3 a36;
	vec3 a37;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	float c0 = length( vy1.yz );
	vec2 c1 = ( vy1.yz / vec2( max( c0, 0.001 ) ) );
	float c2 = ( ( smoothstep( 0.0, 0.3, ( ( ( ( ( ( ( fn10( vec3( ( c0 * 420.0 ), ( c1 * vec2( 1.6 ) ) ) ) * 1.0 ) + 0.0 ) * 0.75 ) + ( ( ( fn10( vec3( ( c0 * 30.0 ), ( c1 * vec2( 2.5 ) ) ) ) * 1.0 ) + 0.0 ) * 0.55 ) ) + ( vy2 * 0.45 ) ) + ( smoothstep( 0.12, 0.24, c0 ) * 0.3 ) ) - 0.5 ) ) * smoothstep( 0.0, 0.1, vy2 ) ) * 0.75 );
	vec3 c3 = mix( m_color, vec3( 0.2, 0.195, 0.19 ), c2 );
	DiffuseColor = vec4( c3, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * ( ( vy3 * u0 ) * 0.74 ) );
	AmbientOcclusion = clamp( vy4, 0.0, 1.0 );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c4 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( mix( m_roughness, 0.6, c2 ), 0.045 ) + max( max( c4.x, c4.y ), c4.z ) ), 1.0 );
	IOR = m_ior;
	float c5 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c5 * c5 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
	SpecularColorBlended = mix( SpecularColor, DiffuseColor.xyz, Metalness );
	SpecularF90 = mix( m_specularIntensity, 1.0, Metalness );
	DiffuseContribution = ( DiffuseColor.xyz * vec3( ( 1.0 - m_metalness ) ) );
	vec3 c6 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	NORMAL_normalView = ( normalViewGeometry * vec3( ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 ) ) );
	normalView = NORMAL_normalView;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c7 = reflect( c6, normalWorld );
	vec2 c8 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c9 = ( ( c7.x * c8.x ) + ( c7.z * c8.y ) );

	if ( ( c7.y > 0.0 ) ) {

		float c10 = ( v_positionWorld.y - car_s_floor );
		a0 = ( car_s_streetSize.y - c10 );

	} else {

		float c10 = ( v_positionWorld.y - car_s_floor );
		a0 = max( c10, 0.1 );

	}

	a1 = ( v_positionWorld + ( c7 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c8 ) ) * sign( c9 ) ) ), 0.3 ) / max( abs( c9 ), 0.002 ) ), ( a0 / max( abs( c7.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c11 = normalize( vy0 );
	float c12 = smoothstep( 0.03, 0.3, length( fwidth( c11 ) ) );
	a2 = max( ( sqrt( m_roughness ) * 6.0 ), ( c12 * 4.0 ) );
	vec3 c13 = abs( c7 );

	if ( ( ( c13.x > c13.y ) && ( c13.x > c13.z ) ) ) {


		if ( ( c7.x > 0.0 ) ) {

			a5 = 0.0;

		} else {

			a5 = 1.0;

		}

		a4 = a5;

	} else {


		if ( ( c13.y > c13.z ) ) {


			if ( ( c7.y > 0.0 ) ) {

				a7 = 2.0;

			} else {

				a7 = 3.0;

			}

			a6 = a7;

		} else {


			if ( ( c7.z > 0.0 ) ) {

				a8 = 4.0;

			} else {

				a8 = 5.0;

			}

			a6 = a8;

		}

		a4 = a6;

	}

	vec3 c14 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a4 ) ), 0 ), 0 ).xyz );
	vec3 c15 = abs( c14 );

	if ( ( ( c15.x > c15.y ) && ( c15.x > c15.z ) ) ) {


		if ( ( c14.x > 0.0 ) ) {

			a9 = 0.0;

		} else {

			a9 = 1.0;

		}

		a3 = a9;

	} else {


		if ( ( c15.y > c15.z ) ) {


			if ( ( c14.y > 0.0 ) ) {

				a11 = 2.0;

			} else {

				a11 = 3.0;

			}

			a10 = a11;

		} else {


			if ( ( c14.z > 0.0 ) ) {

				a12 = 4.0;

			} else {

				a12 = 5.0;

			}

			a10 = a12;

		}

		a3 = a10;

	}

	vec3 c16 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a3 ) ), 0 ), 0 ).xyz );
	a13 = textureLod( car_env, c16, 0.0 );
	vec3 c17 = abs( c7 );

	if ( ( ( c17.x > c17.y ) && ( c17.x > c17.z ) ) ) {


		if ( ( c7.x > 0.0 ) ) {

			a16 = 0.0;

		} else {

			a16 = 1.0;

		}

		a15 = a16;

	} else {


		if ( ( c17.y > c17.z ) ) {


			if ( ( c7.y > 0.0 ) ) {

				a18 = 2.0;

			} else {

				a18 = 3.0;

			}

			a17 = a18;

		} else {


			if ( ( c7.z > 0.0 ) ) {

				a19 = 4.0;

			} else {

				a19 = 5.0;

			}

			a17 = a19;

		}

		a15 = a17;

	}

	vec3 c18 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a15 ) ), 1 ), 0 ).xyz );
	vec3 c19 = abs( c18 );

	if ( ( ( c19.x > c19.y ) && ( c19.x > c19.z ) ) ) {


		if ( ( c18.x > 0.0 ) ) {

			a20 = 0.0;

		} else {

			a20 = 1.0;

		}

		a14 = a20;

	} else {


		if ( ( c19.y > c19.z ) ) {


			if ( ( c18.y > 0.0 ) ) {

				a22 = 2.0;

			} else {

				a22 = 3.0;

			}

			a21 = a22;

		} else {


			if ( ( c18.z > 0.0 ) ) {

				a23 = 4.0;

			} else {

				a23 = 5.0;

			}

			a21 = a23;

		}

		a14 = a21;

	}

	vec3 c20 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a14 ) ), 1 ), 0 ).xyz );
	a24 = textureLod( car_env, c20, max( a2, 1.0 ) );
	vec3 c21 = mix( vec3( 0.04, 0.04, 0.04 ), c3, m_metalness );
	a25 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( m_emissive * vec3( m_emissiveIntensity ) ) + ( ( min( ( min( mix( a13.xyz, a24.xyz, clamp( a2, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c12 ) ) * ( c21 + ( ( ( ( vec3( 1.0, 1.0, 1.0 ) - c21 ) * vec3( pow( ( 1.0 - clamp( abs( dot( c11, ( - c6 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec3( ( 1.0 - m_roughness ) ) ) * vec3( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec3( 1.0, 1.0, 1.0 ) ) + ( ( ( min( a25.xyz, 0.12 ) * c3 ) * vec3( ( 1.0 - m_metalness ) ) ) * vec3( 0.9 ) ) ) * vec3( clamp( vy4, 0.0, 1.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c22 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a26 = c22;
	a28 = false;

	if ( a28 ) {

		a29 = a26;
		a27 = vec2( a29.x, 1.0 - a29.y );

	} else {

		a27 = a26;

	}

	a30 = textureLod( lut, a27, 0.0 ).xy;
	vec2 dfg = a30;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn11( SpecularColor, SpecularF90, dfg );
	vec3 c23 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c24 = normalize( c23 );
	a31 = ( vec3( clamp( dot( normalView, c24 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn12( length( c23 ), 0.0, 2.0 ) ) ) );
	float c25 = clamp( dot( positionViewDirection, normalize( ( c24 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c26 = exp2( ( ( ( c25 * -5.55473 ) - 6.98316 ) * c25 ) );
	directDiffuse = ( directDiffuse + ( ( a31 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c26 ) ) ) + vec3( ( SpecularF90 * c26 ) ) ) ) ) );
	vec3 c27 = normalize( ( c24 + positionViewDirection ) );
	float c28 = clamp( dot( positionViewDirection, c27 ), 0.0, 1.0 );
	float c29 = exp2( ( ( ( c28 * -5.55473 ) - 6.98316 ) * c28 ) );
	float c30 = max( Roughness, 0.045 );
	float c31 = ( c30 * c30 );
	directSpecular = ( directSpecular + ( ( a31 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c29 ) ) ) + vec3( ( SpecularF90 * c29 ) ) ) * vec3( fn13( c31, clamp( dot( normalView, c24 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c31, clamp( dot( normalView, c27 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c32 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c33 = normalize( c32 );
	a32 = ( vec3( clamp( dot( normalView, c33 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn12( length( c32 ), 0.0, 2.0 ) ) ) );
	float c34 = clamp( dot( positionViewDirection, normalize( ( c33 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c35 = exp2( ( ( ( c34 * -5.55473 ) - 6.98316 ) * c34 ) );
	directDiffuse = ( directDiffuse + ( ( a32 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c35 ) ) ) + vec3( ( SpecularF90 * c35 ) ) ) ) ) );
	vec3 c36 = normalize( ( c33 + positionViewDirection ) );
	float c37 = clamp( dot( positionViewDirection, c36 ), 0.0, 1.0 );
	float c38 = exp2( ( ( ( c37 * -5.55473 ) - 6.98316 ) * c37 ) );
	float c39 = max( Roughness, 0.045 );
	float c40 = ( c39 * c39 );
	directSpecular = ( directSpecular + ( ( a32 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c38 ) ) ) + vec3( ( SpecularF90 * c38 ) ) ) * vec3( fn13( c40, clamp( dot( normalView, c33 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c40, clamp( dot( normalView, c36 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c41 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c42 = normalize( c41 );
	a33 = ( vec3( clamp( dot( normalView, c42 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn12( length( c41 ), 0.0, 2.0 ) ) ) );
	float c43 = clamp( dot( positionViewDirection, normalize( ( c42 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c44 = exp2( ( ( ( c43 * -5.55473 ) - 6.98316 ) * c43 ) );
	directDiffuse = ( directDiffuse + ( ( a33 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c44 ) ) ) + vec3( ( SpecularF90 * c44 ) ) ) ) ) );
	vec3 c45 = normalize( ( c42 + positionViewDirection ) );
	float c46 = clamp( dot( positionViewDirection, c45 ), 0.0, 1.0 );
	float c47 = exp2( ( ( ( c46 * -5.55473 ) - 6.98316 ) * c46 ) );
	float c48 = max( Roughness, 0.045 );
	float c49 = ( c48 * c48 );
	directSpecular = ( directSpecular + ( ( a33 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c47 ) ) ) + vec3( ( SpecularF90 * c47 ) ) ) * vec3( fn13( c49, clamp( dot( normalView, c42 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c49, clamp( dot( normalView, c45 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c50 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c51 = normalize( c50 );
	a34 = ( vec3( clamp( dot( normalView, c51 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn12( length( c50 ), 0.0, 2.0 ) ) ) );
	float c52 = clamp( dot( positionViewDirection, normalize( ( c51 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c53 = exp2( ( ( ( c52 * -5.55473 ) - 6.98316 ) * c52 ) );
	directDiffuse = ( directDiffuse + ( ( a34 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c53 ) ) ) + vec3( ( SpecularF90 * c53 ) ) ) ) ) );
	vec3 c54 = normalize( ( c51 + positionViewDirection ) );
	float c55 = clamp( dot( positionViewDirection, c54 ), 0.0, 1.0 );
	float c56 = exp2( ( ( ( c55 * -5.55473 ) - 6.98316 ) * c55 ) );
	float c57 = max( Roughness, 0.045 );
	float c58 = ( c57 * c57 );
	directSpecular = ( directSpecular + ( ( a34 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c56 ) ) ) + vec3( ( SpecularF90 * c56 ) ) ) * vec3( fn13( c58, clamp( dot( normalView, c51 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c58, clamp( dot( normalView, c54 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c59 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c60 = normalize( c59 );
	a35 = ( vec3( clamp( dot( normalView, c60 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn12( length( c59 ), 0.0, 2.0 ) ) ) );
	float c61 = clamp( dot( positionViewDirection, normalize( ( c60 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c62 = exp2( ( ( ( c61 * -5.55473 ) - 6.98316 ) * c61 ) );
	directDiffuse = ( directDiffuse + ( ( a35 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c62 ) ) ) + vec3( ( SpecularF90 * c62 ) ) ) ) ) );
	vec3 c63 = normalize( ( c60 + positionViewDirection ) );
	float c64 = clamp( dot( positionViewDirection, c63 ), 0.0, 1.0 );
	float c65 = exp2( ( ( ( c64 * -5.55473 ) - 6.98316 ) * c64 ) );
	float c66 = max( Roughness, 0.045 );
	float c67 = ( c66 * c66 );
	directSpecular = ( directSpecular + ( ( a35 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c65 ) ) ) + vec3( ( SpecularF90 * c65 ) ) ) * vec3( fn13( c67, clamp( dot( normalView, c60 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c67, clamp( dot( normalView, c63 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a36 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a36 );
	a37 = ( radiance * mix( totalScatteringDielectric, fn11( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a37 );
	float c68 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c68 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c68 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c68 ) ), c68 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

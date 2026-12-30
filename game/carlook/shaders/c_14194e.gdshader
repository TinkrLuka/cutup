// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// cop.white
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_disabled;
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
global uniform vec4 car_s_tail;
uniform sampler2D lut : filter_linear, repeat_disable;
uniform vec3 m_color;
uniform vec3 m_emissive;
uniform float m_emissiveIntensity;
uniform float m_ior;
uniform float m_metalness;
uniform float m_opacity;
uniform float m_roughness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform sampler2D u0 : filter_linear_mipmap_anisotropic, repeat_disable;
varying vec3 v_positionWorld;
varying vec3 vy0;
varying vec3 vy1;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
varying vec3 vy2;
varying float vy3;
varying float vy4;
varying vec3 vy5;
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

	vy2 = CUSTOM1.xyz;
	vy3 = CUSTOM0.y;
	vy4 = CUSTOM0.x;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	positionLocal = position;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vy1 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
	vy5 = position;
	vy0 = ( MODEL_MATRIX * vec4( position, 1.0 ) ).xyz;
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	vec2 a0;
	vec2 a1;
	vec2 a2;
	vec2 a3;
	vec2 a4;
	vec2 a5;
	bool a6;
	vec2 a7;
	vec2 a8;
	vec2 a9;
	vec2 a10;
	vec2 a11;
	vec2 a12;
	vec2 a13;
	vec2 a14;
	vec2 a15;
	vec4 a16;
	vec4 a17;
	vec4 a18;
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
	float a19;
	vec3 a20;
	float a21;
	float a22;
	float a23;
	float a24;
	float a25;
	float a26;
	float a27;
	float a28;
	float a29;
	float a30;
	float a31;
	vec4 a32;
	float a33;
	float a34;
	float a35;
	float a36;
	float a37;
	float a38;
	float a39;
	float a40;
	float a41;
	float a42;
	vec4 a43;
	vec4 a44;
	vec4 Output;
	vec3 positionViewDirection;
	vec2 a45;
	vec2 a46;
	bool a47;
	vec2 a48;
	vec2 a49;
	vec3 totalScatteringDielectric;
	vec3 a50;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 a51;
	vec3 a52;
	vec3 a53;
	vec3 a54;
	float ambientOcclusion;
	vec3 irradiance;
	vec3 a55;
	vec3 indirectDiffuse;
	vec3 radiance;
	vec3 a56;
	vec3 indirectSpecular;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	vec3 a57;
	vec3 a58;
	float a59;
	float a60;
	vec3 a61;
	float a62;
	float a63;
	float a64;
	float a65;
	float a66;
	float a67;
	float a68;
	float a69;
	float a70;
	float a71;
	float a72;
	vec4 a73;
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
	vec4 a84;
	float a85;
	vec3 a86;
	float a87;
	float a88;
	float a89;
	float a90;
	float a91;
	float a92;
	float a93;
	float a94;
	float a95;
	float a96;
	float a97;
	vec4 a98;
	float a99;
	float a100;
	float a101;
	float a102;
	float a103;
	float a104;
	float a105;
	float a106;
	float a107;
	float a108;
	vec4 a109;

	vec3 c0 = dFdx( vy2 );
	vec3 c1 = car_dy( vy2 );
	vec3 c2 = abs( cross( c0, c1 ) );

	if ( ( c2.y > max( c2.x, c2.z ) ) ) {

		a0 = ( vec2( 2.5, 3.8 ) + vy2.zx );

	} else {


		if ( ( c2.x > c2.z ) ) {


			if ( ( vy2.x < 0.0 ) ) {

				a2 = vec2( 2.5, 0.0 );

			} else {

				a2 = vec2( 2.5, 1.35 );

			}

			a1 = ( a2 + vy2.zy );

		} else {


			if ( ( vy2.z < 0.0 ) ) {

				a3 = vec2( 1.1, 4.9 );

			} else {

				a3 = vec2( 3.4, 4.9 );

			}

			a1 = ( a3 + vy2.xy );

		}

		a0 = a1;

	}

	vec2 c3 = ( ( ( a0 / vec2( 5.0, 6.302 ) ) * vec2( 1.0, -1.0 ) ) + vec2( 0.0, 1.0 ) );
	a4 = c3;
	a6 = false;

	if ( a6 ) {

		a7 = a4;
		a5 = vec2( a7.x, 1.0 - a7.y );

	} else {

		a5 = a4;

	}


	if ( ( c2.y > max( c2.x, c2.z ) ) ) {

		a8 = ( vec2( 0.0, 0.0 ) + c0.zx );

	} else {


		if ( ( c2.x > c2.z ) ) {


			if ( ( vy2.x < 0.0 ) ) {

				a10 = vec2( 0.0, 0.0 );

			} else {

				a10 = vec2( 0.0, 0.0 );

			}

			a9 = ( a10 + c0.zy );

		} else {


			if ( ( vy2.z < 0.0 ) ) {

				a11 = vec2( 0.0, 0.0 );

			} else {

				a11 = vec2( 0.0, 0.0 );

			}

			a9 = ( a11 + c0.xy );

		}

		a8 = a9;

	}


	if ( ( c2.y > max( c2.x, c2.z ) ) ) {

		a12 = ( vec2( 0.0, 0.0 ) + c1.zx );

	} else {


		if ( ( c2.x > c2.z ) ) {


			if ( ( vy2.x < 0.0 ) ) {

				a14 = vec2( 0.0, 0.0 );

			} else {

				a14 = vec2( 0.0, 0.0 );

			}

			a13 = ( a14 + c1.zy );

		} else {


			if ( ( vy2.z < 0.0 ) ) {

				a15 = vec2( 0.0, 0.0 );

			} else {

				a15 = vec2( 0.0, 0.0 );

			}

			a13 = ( a15 + c1.xy );

		}

		a12 = a13;

	}

	a16 = textureGrad( u0, a5, ( ( ( a8 / vec2( 5.0, 6.302 ) ) * vec2( 1.0, -1.0 ) ) + vec2( 0.0, 0.0 ) ), ( ( ( a12 / vec2( 5.0, 6.302 ) ) * vec2( 1.0, -1.0 ) ) + vec2( 0.0, 0.0 ) ) );
	a17 = a16;

	if ( ( vy3 > 0.04 ) ) {

		float c4 = ( ( fn10( ( vy2 * vec3( 38.0 ) ) ) * 1.0 ) + 0.0 );
		float c5 = ( ( fn10( ( vy2 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 );
		float c6 = ( ( ( ( ( vy3 * 0.95 ) + ( c4 * 0.3 ) ) + ( ( ( fn10( ( vy2 * vec3( 130.0 ) ) ) * 1.0 ) + 0.0 ) * 0.22 ) ) + ( c5 * 0.3 ) ) - 0.74 );
		float c7 = ( ( smoothstep( 0.0, 0.07, c6 ) * ( 1.0 - a17.w ) ) * 0.85 );
		a17 = vec4( ( a17.xyz + ( mix( vec3( 0.2, 0.2, 0.205 ), vec3( 0.42, 0.42, 0.42 ), smoothstep( 0.12, 0.3, c6 ) ) * vec3( c7 ) ) ), ( a17.w + c7 ) );
		float c8 = ( smoothstep( 0.012, 0.003, abs( ( c5 + ( c4 * 0.1 ) ) ) ) * smoothstep( 0.5, 0.8, ( vy3 + ( c4 * 0.2 ) ) ) );
		a17 = vec4( ( ( a17.xyz * vec3( ( 1.0 - c8 ) ) ) + ( vec3( 0.004, 0.004, 0.004 ) * vec3( c8 ) ) ), max( a17.w, c8 ) );
		

	}

	a18 = vec4( a17.xyz, clamp( a17.w, 0.0, 1.0 ) );
	vec3 c9 = ( ( m_color * vec3( ( 1.0 - a18.w ) ) ) + a18.xyz );
	DiffuseColor = vec4( c9, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
	DiffuseColor.w = 1.0;
	AmbientOcclusion = clamp( vy4, 0.0, 1.0 );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c10 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( mix( m_roughness, 0.5, a18.w ), 0.045 ) + max( max( c10.x, c10.y ), c10.z ) ), 1.0 );
	IOR = m_ior;
	float c11 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c11 * c11 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
	SpecularColorBlended = mix( SpecularColor, DiffuseColor.xyz, Metalness );
	SpecularF90 = mix( m_specularIntensity, 1.0, Metalness );
	DiffuseContribution = ( DiffuseColor.xyz * vec3( ( 1.0 - m_metalness ) ) );
	vec3 c12 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	NORMAL_normalView = ( normalViewGeometry * vec3( ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 ) ) );
	normalView = NORMAL_normalView;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c13 = reflect( c12, normalWorld );
	vec2 c14 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c15 = ( ( c13.x * c14.x ) + ( c13.z * c14.y ) );

	if ( ( c13.y > 0.0 ) ) {

		float c16 = ( v_positionWorld.y - car_s_floor );
		a19 = ( car_s_streetSize.y - c16 );

	} else {

		float c16 = ( v_positionWorld.y - car_s_floor );
		a19 = max( c16, 0.1 );

	}

	a20 = ( v_positionWorld + ( c13 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c14 ) ) * sign( c15 ) ) ), 0.3 ) / max( abs( c15 ), 0.002 ) ), ( a19 / max( abs( c13.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c17 = normalize( vy1 );
	float c18 = smoothstep( 0.03, 0.3, length( fwidth( c17 ) ) );
	a21 = max( ( sqrt( m_roughness ) * 6.0 ), ( c18 * 4.0 ) );
	vec3 c19 = abs( c13 );

	if ( ( ( c19.x > c19.y ) && ( c19.x > c19.z ) ) ) {


		if ( ( c13.x > 0.0 ) ) {

			a24 = 0.0;

		} else {

			a24 = 1.0;

		}

		a23 = a24;

	} else {


		if ( ( c19.y > c19.z ) ) {


			if ( ( c13.y > 0.0 ) ) {

				a26 = 2.0;

			} else {

				a26 = 3.0;

			}

			a25 = a26;

		} else {


			if ( ( c13.z > 0.0 ) ) {

				a27 = 4.0;

			} else {

				a27 = 5.0;

			}

			a25 = a27;

		}

		a23 = a25;

	}

	vec3 c20 = ( a20 - texelFetch( car_numbers, ivec2( int( int( a23 ) ), 0 ), 0 ).xyz );
	vec3 c21 = abs( c20 );

	if ( ( ( c21.x > c21.y ) && ( c21.x > c21.z ) ) ) {


		if ( ( c20.x > 0.0 ) ) {

			a28 = 0.0;

		} else {

			a28 = 1.0;

		}

		a22 = a28;

	} else {


		if ( ( c21.y > c21.z ) ) {


			if ( ( c20.y > 0.0 ) ) {

				a30 = 2.0;

			} else {

				a30 = 3.0;

			}

			a29 = a30;

		} else {


			if ( ( c20.z > 0.0 ) ) {

				a31 = 4.0;

			} else {

				a31 = 5.0;

			}

			a29 = a31;

		}

		a22 = a29;

	}

	vec3 c22 = ( a20 - texelFetch( car_numbers, ivec2( int( int( a22 ) ), 0 ), 0 ).xyz );
	a32 = textureLod( car_env, c22, 0.0 );
	vec3 c23 = abs( c13 );

	if ( ( ( c23.x > c23.y ) && ( c23.x > c23.z ) ) ) {


		if ( ( c13.x > 0.0 ) ) {

			a35 = 0.0;

		} else {

			a35 = 1.0;

		}

		a34 = a35;

	} else {


		if ( ( c23.y > c23.z ) ) {


			if ( ( c13.y > 0.0 ) ) {

				a37 = 2.0;

			} else {

				a37 = 3.0;

			}

			a36 = a37;

		} else {


			if ( ( c13.z > 0.0 ) ) {

				a38 = 4.0;

			} else {

				a38 = 5.0;

			}

			a36 = a38;

		}

		a34 = a36;

	}

	vec3 c24 = ( a20 - texelFetch( car_numbers, ivec2( int( int( a34 ) ), 1 ), 0 ).xyz );
	vec3 c25 = abs( c24 );

	if ( ( ( c25.x > c25.y ) && ( c25.x > c25.z ) ) ) {


		if ( ( c24.x > 0.0 ) ) {

			a39 = 0.0;

		} else {

			a39 = 1.0;

		}

		a33 = a39;

	} else {


		if ( ( c25.y > c25.z ) ) {


			if ( ( c24.y > 0.0 ) ) {

				a41 = 2.0;

			} else {

				a41 = 3.0;

			}

			a40 = a41;

		} else {


			if ( ( c24.z > 0.0 ) ) {

				a42 = 4.0;

			} else {

				a42 = 5.0;

			}

			a40 = a42;

		}

		a33 = a40;

	}

	vec3 c26 = ( a20 - texelFetch( car_numbers, ivec2( int( int( a33 ) ), 1 ), 0 ).xyz );
	a43 = textureLod( car_env, c26, max( a21, 1.0 ) );
	vec3 c27 = mix( vec3( 0.01, 0.01, 0.01 ), c9, m_metalness );
	a44 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( m_emissive * vec3( m_emissiveIntensity ) ) + ( ( min( ( min( mix( a32.xyz, a43.xyz, clamp( a21, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c18 ) ) * ( c27 + ( ( ( ( vec3( 1.0, 1.0, 1.0 ) - c27 ) * vec3( pow( ( 1.0 - clamp( abs( dot( c17, ( - c12 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec3( ( 1.0 - m_roughness ) ) ) * vec3( mix( 0.25, 1.0, m_metalness ) ) ) ) ), vec3( 1.0, 1.0, 1.0 ) ) + ( ( ( min( a44.xyz, 0.12 ) * c9 ) * vec3( ( 1.0 - m_metalness ) ) ) * vec3( 0.9 ) ) ) * vec3( clamp( vy4, 0.0, 1.0 ) ) ) );
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c28 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a45 = c28;
	a47 = false;

	if ( a47 ) {

		a48 = a45;
		a46 = vec2( a48.x, 1.0 - a48.y );

	} else {

		a46 = a45;

	}

	a49 = textureLod( lut, a46, 0.0 ).xy;
	vec2 dfg = a49;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn11( SpecularColor, SpecularF90, dfg );
	vec3 c29 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c30 = normalize( c29 );
	a50 = ( vec3( clamp( dot( normalView, c30 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn12( length( c29 ), 0.0, 2.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	float c31 = clamp( dot( positionViewDirection, normalize( ( c30 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c32 = exp2( ( ( ( c31 * -5.55473 ) - 6.98316 ) * c31 ) );
	directDiffuse = ( directDiffuse + ( ( a50 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c32 ) ) ) + vec3( ( SpecularF90 * c32 ) ) ) ) ) );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	vec3 c33 = normalize( ( c30 + positionViewDirection ) );
	float c34 = clamp( dot( positionViewDirection, c33 ), 0.0, 1.0 );
	float c35 = exp2( ( ( ( c34 * -5.55473 ) - 6.98316 ) * c34 ) );
	float c36 = max( Roughness, 0.045 );
	float c37 = ( c36 * c36 );
	directSpecular = ( directSpecular + ( ( a50 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c35 ) ) ) + vec3( ( SpecularF90 * c35 ) ) ) * vec3( fn13( c37, clamp( dot( normalView, c30 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c37, clamp( dot( normalView, c33 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c38 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c39 = normalize( c38 );
	a51 = ( vec3( clamp( dot( normalView, c39 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn12( length( c38 ), 0.0, 2.0 ) ) ) );
	float c40 = clamp( dot( positionViewDirection, normalize( ( c39 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c41 = exp2( ( ( ( c40 * -5.55473 ) - 6.98316 ) * c40 ) );
	directDiffuse = ( directDiffuse + ( ( a51 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c41 ) ) ) + vec3( ( SpecularF90 * c41 ) ) ) ) ) );
	vec3 c42 = normalize( ( c39 + positionViewDirection ) );
	float c43 = clamp( dot( positionViewDirection, c42 ), 0.0, 1.0 );
	float c44 = exp2( ( ( ( c43 * -5.55473 ) - 6.98316 ) * c43 ) );
	float c45 = max( Roughness, 0.045 );
	float c46 = ( c45 * c45 );
	directSpecular = ( directSpecular + ( ( a51 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c44 ) ) ) + vec3( ( SpecularF90 * c44 ) ) ) * vec3( fn13( c46, clamp( dot( normalView, c39 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c46, clamp( dot( normalView, c42 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c47 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c48 = normalize( c47 );
	a52 = ( vec3( clamp( dot( normalView, c48 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn12( length( c47 ), 0.0, 2.0 ) ) ) );
	float c49 = clamp( dot( positionViewDirection, normalize( ( c48 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c50 = exp2( ( ( ( c49 * -5.55473 ) - 6.98316 ) * c49 ) );
	directDiffuse = ( directDiffuse + ( ( a52 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c50 ) ) ) + vec3( ( SpecularF90 * c50 ) ) ) ) ) );
	vec3 c51 = normalize( ( c48 + positionViewDirection ) );
	float c52 = clamp( dot( positionViewDirection, c51 ), 0.0, 1.0 );
	float c53 = exp2( ( ( ( c52 * -5.55473 ) - 6.98316 ) * c52 ) );
	float c54 = max( Roughness, 0.045 );
	float c55 = ( c54 * c54 );
	directSpecular = ( directSpecular + ( ( a52 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c53 ) ) ) + vec3( ( SpecularF90 * c53 ) ) ) * vec3( fn13( c55, clamp( dot( normalView, c48 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c55, clamp( dot( normalView, c51 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c56 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c57 = normalize( c56 );
	a53 = ( vec3( clamp( dot( normalView, c57 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn12( length( c56 ), 0.0, 2.0 ) ) ) );
	float c58 = clamp( dot( positionViewDirection, normalize( ( c57 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c59 = exp2( ( ( ( c58 * -5.55473 ) - 6.98316 ) * c58 ) );
	directDiffuse = ( directDiffuse + ( ( a53 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c59 ) ) ) + vec3( ( SpecularF90 * c59 ) ) ) ) ) );
	vec3 c60 = normalize( ( c57 + positionViewDirection ) );
	float c61 = clamp( dot( positionViewDirection, c60 ), 0.0, 1.0 );
	float c62 = exp2( ( ( ( c61 * -5.55473 ) - 6.98316 ) * c61 ) );
	float c63 = max( Roughness, 0.045 );
	float c64 = ( c63 * c63 );
	directSpecular = ( directSpecular + ( ( a53 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c62 ) ) ) + vec3( ( SpecularF90 * c62 ) ) ) * vec3( fn13( c64, clamp( dot( normalView, c57 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c64, clamp( dot( normalView, c60 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c65 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c66 = normalize( c65 );
	a54 = ( vec3( clamp( dot( normalView, c66 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn12( length( c65 ), 0.0, 2.0 ) ) ) );
	float c67 = clamp( dot( positionViewDirection, normalize( ( c66 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c68 = exp2( ( ( ( c67 * -5.55473 ) - 6.98316 ) * c67 ) );
	directDiffuse = ( directDiffuse + ( ( a54 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c68 ) ) ) + vec3( ( SpecularF90 * c68 ) ) ) ) ) );
	vec3 c69 = normalize( ( c66 + positionViewDirection ) );
	float c70 = clamp( dot( positionViewDirection, c69 ), 0.0, 1.0 );
	float c71 = exp2( ( ( ( c70 * -5.55473 ) - 6.98316 ) * c70 ) );
	float c72 = max( Roughness, 0.045 );
	float c73 = ( c72 * c72 );
	directSpecular = ( directSpecular + ( ( a54 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c71 ) ) ) + vec3( ( SpecularF90 * c71 ) ) ) * vec3( fn13( c73, clamp( dot( normalView, c66 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c73, clamp( dot( normalView, c69 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = 1.0;
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	a55 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = ( indirectDiffuse + a55 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	a56 = ( radiance * mix( totalScatteringDielectric, fn11( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = ( indirectSpecular + a56 );
	float c74 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c74 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c74 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c74 ) ), c74 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	Output = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	vec3 c75 = vec3( ( abs( vy5.x ) - car_s_tail.x ), ( vy5.y - car_s_tail.y ), ( vy5.z - car_s_tail.z ) );
	vec3 c76 = normalize( ( vy0 - CAMERA_POSITION_WORLD ) );

	if ( ( dot( c17, c76 ) > 0.0 ) ) {

		a57 = ( - c17 );

	} else {

		a57 = c17;

	}

	a58 = reflect( c76, a57 );
	a59 = c18;
	vec2 c77 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c78 = ( ( a58.x * c77.x ) + ( a58.z * c77.y ) );

	if ( ( a58.y > 0.0 ) ) {

		float c79 = ( v_positionWorld.y - car_s_floor );
		a60 = ( car_s_streetSize.y - c79 );

	} else {

		float c79 = ( v_positionWorld.y - car_s_floor );
		a60 = max( c79, 0.1 );

	}

	a61 = ( v_positionWorld + ( a58 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c77 ) ) * sign( c78 ) ) ), 0.3 ) / max( abs( c78 ), 0.002 ) ), ( a60 / max( abs( a58.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a62 = mix( 0.4, 4.0, a59 );
	vec3 c80 = abs( a58 );

	if ( ( ( c80.x > c80.y ) && ( c80.x > c80.z ) ) ) {


		if ( ( a58.x > 0.0 ) ) {

			a65 = 0.0;

		} else {

			a65 = 1.0;

		}

		a64 = a65;

	} else {


		if ( ( c80.y > c80.z ) ) {


			if ( ( a58.y > 0.0 ) ) {

				a67 = 2.0;

			} else {

				a67 = 3.0;

			}

			a66 = a67;

		} else {


			if ( ( a58.z > 0.0 ) ) {

				a68 = 4.0;

			} else {

				a68 = 5.0;

			}

			a66 = a68;

		}

		a64 = a66;

	}

	vec3 c81 = ( a61 - texelFetch( car_numbers, ivec2( int( int( a64 ) ), 0 ), 0 ).xyz );
	vec3 c82 = abs( c81 );

	if ( ( ( c82.x > c82.y ) && ( c82.x > c82.z ) ) ) {


		if ( ( c81.x > 0.0 ) ) {

			a69 = 0.0;

		} else {

			a69 = 1.0;

		}

		a63 = a69;

	} else {


		if ( ( c82.y > c82.z ) ) {


			if ( ( c81.y > 0.0 ) ) {

				a71 = 2.0;

			} else {

				a71 = 3.0;

			}

			a70 = a71;

		} else {


			if ( ( c81.z > 0.0 ) ) {

				a72 = 4.0;

			} else {

				a72 = 5.0;

			}

			a70 = a72;

		}

		a63 = a70;

	}

	vec3 c83 = ( a61 - texelFetch( car_numbers, ivec2( int( int( a63 ) ), 0 ), 0 ).xyz );
	a73 = textureLod( car_env, c83, 0.0 );
	vec3 c84 = abs( a58 );

	if ( ( ( c84.x > c84.y ) && ( c84.x > c84.z ) ) ) {


		if ( ( a58.x > 0.0 ) ) {

			a76 = 0.0;

		} else {

			a76 = 1.0;

		}

		a75 = a76;

	} else {


		if ( ( c84.y > c84.z ) ) {


			if ( ( a58.y > 0.0 ) ) {

				a78 = 2.0;

			} else {

				a78 = 3.0;

			}

			a77 = a78;

		} else {


			if ( ( a58.z > 0.0 ) ) {

				a79 = 4.0;

			} else {

				a79 = 5.0;

			}

			a77 = a79;

		}

		a75 = a77;

	}

	vec3 c85 = ( a61 - texelFetch( car_numbers, ivec2( int( int( a75 ) ), 1 ), 0 ).xyz );
	vec3 c86 = abs( c85 );

	if ( ( ( c86.x > c86.y ) && ( c86.x > c86.z ) ) ) {


		if ( ( c85.x > 0.0 ) ) {

			a80 = 0.0;

		} else {

			a80 = 1.0;

		}

		a74 = a80;

	} else {


		if ( ( c86.y > c86.z ) ) {


			if ( ( c85.y > 0.0 ) ) {

				a82 = 2.0;

			} else {

				a82 = 3.0;

			}

			a81 = a82;

		} else {


			if ( ( c85.z > 0.0 ) ) {

				a83 = 4.0;

			} else {

				a83 = 5.0;

			}

			a81 = a83;

		}

		a74 = a81;

	}

	vec3 c87 = ( a61 - texelFetch( car_numbers, ivec2( int( int( a74 ) ), 1 ), 0 ).xyz );
	a84 = textureLod( car_env, c87, max( a62, 1.0 ) );
	vec3 c88 = mix( a73.xyz, a84.xyz, clamp( a62, 0.0, 1.0 ) );
	float c89 = mix( car_s_glareMost, 1.1, a59 );
	vec2 c90 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c91 = ( ( a58.x * c90.x ) + ( a58.z * c90.y ) );

	if ( ( a58.y > 0.0 ) ) {

		float c92 = ( v_positionWorld.y - car_s_floor );
		a85 = ( car_s_streetSize.y - c92 );

	} else {

		float c92 = ( v_positionWorld.y - car_s_floor );
		a85 = max( c92, 0.1 );

	}

	a86 = ( v_positionWorld + ( a58 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c90 ) ) * sign( c91 ) ) ), 0.3 ) / max( abs( c91 ), 0.002 ) ), ( a85 / max( abs( a58.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a87 = 3.6;
	vec3 c93 = abs( a58 );

	if ( ( ( c93.x > c93.y ) && ( c93.x > c93.z ) ) ) {


		if ( ( a58.x > 0.0 ) ) {

			a90 = 0.0;

		} else {

			a90 = 1.0;

		}

		a89 = a90;

	} else {


		if ( ( c93.y > c93.z ) ) {


			if ( ( a58.y > 0.0 ) ) {

				a92 = 2.0;

			} else {

				a92 = 3.0;

			}

			a91 = a92;

		} else {


			if ( ( a58.z > 0.0 ) ) {

				a93 = 4.0;

			} else {

				a93 = 5.0;

			}

			a91 = a93;

		}

		a89 = a91;

	}

	vec3 c94 = ( a86 - texelFetch( car_numbers, ivec2( int( int( a89 ) ), 0 ), 0 ).xyz );
	vec3 c95 = abs( c94 );

	if ( ( ( c95.x > c95.y ) && ( c95.x > c95.z ) ) ) {


		if ( ( c94.x > 0.0 ) ) {

			a94 = 0.0;

		} else {

			a94 = 1.0;

		}

		a88 = a94;

	} else {


		if ( ( c95.y > c95.z ) ) {


			if ( ( c94.y > 0.0 ) ) {

				a96 = 2.0;

			} else {

				a96 = 3.0;

			}

			a95 = a96;

		} else {


			if ( ( c94.z > 0.0 ) ) {

				a97 = 4.0;

			} else {

				a97 = 5.0;

			}

			a95 = a97;

		}

		a88 = a95;

	}

	vec3 c96 = ( a86 - texelFetch( car_numbers, ivec2( int( int( a88 ) ), 0 ), 0 ).xyz );
	a98 = textureLod( car_env, c96, 0.0 );
	vec3 c97 = abs( a58 );

	if ( ( ( c97.x > c97.y ) && ( c97.x > c97.z ) ) ) {


		if ( ( a58.x > 0.0 ) ) {

			a101 = 0.0;

		} else {

			a101 = 1.0;

		}

		a100 = a101;

	} else {


		if ( ( c97.y > c97.z ) ) {


			if ( ( a58.y > 0.0 ) ) {

				a103 = 2.0;

			} else {

				a103 = 3.0;

			}

			a102 = a103;

		} else {


			if ( ( a58.z > 0.0 ) ) {

				a104 = 4.0;

			} else {

				a104 = 5.0;

			}

			a102 = a104;

		}

		a100 = a102;

	}

	vec3 c98 = ( a86 - texelFetch( car_numbers, ivec2( int( int( a100 ) ), 1 ), 0 ).xyz );
	vec3 c99 = abs( c98 );

	if ( ( ( c99.x > c99.y ) && ( c99.x > c99.z ) ) ) {


		if ( ( c98.x > 0.0 ) ) {

			a105 = 0.0;

		} else {

			a105 = 1.0;

		}

		a99 = a105;

	} else {


		if ( ( c99.y > c99.z ) ) {


			if ( ( c98.y > 0.0 ) ) {

				a107 = 2.0;

			} else {

				a107 = 3.0;

			}

			a106 = a107;

		} else {


			if ( ( c98.z > 0.0 ) ) {

				a108 = 4.0;

			} else {

				a108 = 5.0;

			}

			a106 = a108;

		}

		a99 = a106;

	}

	vec3 c100 = ( a86 - texelFetch( car_numbers, ivec2( int( int( a99 ) ), 1 ), 0 ).xyz );
	a109 = textureLod( car_env, c100, max( a87, 1.0 ) );
	vec3 c101 = mix( a98.xyz, a109.xyz, clamp( a87, 0.0, 1.0 ) );
	float c102 = mix( ( car_s_glareMost * 0.2 ), 1.1, a59 );
	vec4 c103 = vec4( ( ( ( c88 * vec3( ( c89 / max( max( max( c88.x, c88.y ), c88.z ), c89 ) ) ) ) * vec3( 0.8 ) ) + ( ( c101 * vec3( ( c102 / max( max( max( c101.x, c101.y ), c101.z ), c102 ) ) ) ) * vec3( 0.45 ) ) ), pow( ( 1.0 - clamp( dot( a57, ( - c76 ) ), 0.0, 1.0 ) ), 5.0 ) );
	float c104 = ( ( ( ( ( c103.w * 0.96 ) + 0.045 ) * 1.0 ) * smoothstep( 0.02, 0.38, vy4 ) ) * ( 1.0 - ( a18.w * 0.8 ) ) );
	vec3 c105 = ( ( c103.xyz * vec3( 1.0, 1.0, 1.0 ) ) * vec3( c104 ) );

	fragColor = vec4( ( ( min( ( ( ( ( mix( Output.xyz, vec3( dot( Output.xyz, vec3( 0.5, 0.4, 0.1 ) ) ), ( ( a18.w * 0.6 ) + 0.1 ) ) * mix( vec3( 0.62, 0.65, 0.7 ), vec3( 0.95, 0.95, 0.95 ), a18.w ) ) * vec3( mix( 0.06, 1.0, smoothstep( 0.1, 0.72, vy4 ) ) ) ) * vec3( mix( 0.45, 1.0, smoothstep( 0.1, 0.9, ( v_positionWorld.y - car_s_floor ) ) ) ) ) + ( ( ( ( ( vec3( 1.0, 0.06, 0.02 ) * vec3( car_s_tail.w ) ) / vec3( ( ( dot( c75, c75 ) * 26.0 ) + 0.35 ) ) ) * vec3( smoothstep( -0.9, -0.1, c75.z ) ) ) * vec3( vy4 ) ) * vec3( smoothstep( 5.0, 3.4, length( ( v_positionWorld.xz - car_s_car ) ) ) ) ) ), vec3( 1.3, 1.3, 1.3 ) ) * vec3( ( 1.0 - c104 ) ) ) + ( c105 / vec3( ( ( max( max( c105.x, c105.y ), c105.z ) / 1.3 ) + 1.0 ) ) ) ), 1.0 );
	ALBEDO = fragColor.rgb;
}

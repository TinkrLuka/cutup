// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.carbon, cop.carbon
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
global uniform vec2 car_s_streetSize;
uniform sampler2D lut : filter_linear, repeat_disable;
uniform float m_clearcoat;
uniform float m_clearcoatRoughness;
uniform vec3 m_color;
uniform vec3 m_emissive;
uniform float m_emissiveIntensity;
uniform float m_ior;
uniform float m_metalness;
uniform vec2 m_normalScale;
uniform float m_opacity;
uniform float m_roughness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform vec2 repeat0;
uniform vec2 repeat1;
uniform sampler2D u0 : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D u1 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u2 : filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
varying vec3 v_positionWorld;
varying vec3 vy0;
varying vec2 vy1;
varying vec3 vy2;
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

	vy1 = UV;
	vy2 = CUSTOM1.xyz;
	vy3 = CUSTOM0.y;
	vy4 = CUSTOM0.x;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	positionLocal = position;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	vy0 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec4 a4;
	vec2 a5;
	vec2 a6;
	vec2 a7;
	vec2 a8;
	vec2 a9;
	vec2 a10;
	bool a11;
	vec2 a12;
	vec2 a13;
	vec2 a14;
	vec2 a15;
	vec2 a16;
	vec2 a17;
	vec2 a18;
	vec2 a19;
	vec2 a20;
	vec4 a21;
	vec4 a22;
	vec4 a23;
	float AmbientOcclusion;
	float Metalness;
	float Roughness;
	vec3 normalViewGeometry;
	float IOR;
	vec3 SpecularColor;
	vec3 SpecularColorBlended;
	float SpecularF90;
	vec3 DiffuseContribution;
	float Clearcoat;
	float ClearcoatRoughness;
	vec3 EmissiveColor;
	vec3 NORMAL_normalView;
	float a24;
	vec3 tangentViewFrame;
	vec3 NORMAL_tangentView;
	vec3 bitangentViewFrame;
	vec3 NORMAL_bitangentView;
	mat3 NORMAL_TBNViewMatrix;
	vec2 a25;
	vec2 a26;
	bool a27;
	vec2 a28;
	vec4 a29;
	vec3 normalView;
	vec3 normalWorld;
	float a30;
	vec3 a31;
	float a32;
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
	float a44;
	float a45;
	float a46;
	float a47;
	float a48;
	float a49;
	float a50;
	float a51;
	float a52;
	float a53;
	vec4 a54;
	vec4 a55;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	vec3 radiance;
	vec3 irradiance;
	float ambientOcclusion;
	vec3 clearcoatRadiance;
	vec3 clearcoatSpecularDirect;
	vec3 clearcoatSpecularIndirect;
	vec3 positionViewDirection;
	vec2 a56;
	vec2 a57;
	bool a58;
	vec2 a59;
	vec2 a60;
	vec3 totalScatteringDielectric;
	vec3 a61;
	vec3 clearcoatNormalView;
	vec3 a62;
	vec3 a63;
	vec3 a64;
	vec3 a65;
	vec3 a66;
	vec2 a67;
	vec2 a68;
	bool a69;
	vec2 a70;
	vec2 a71;
	vec3 a72;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	a0 = ( vy1 * repeat0 );
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, a1 );
	vec3 c0 = dFdx( vy2 );
	vec3 c1 = car_dy( vy2 );
	vec3 c2 = abs( cross( c0, c1 ) );

	if ( ( c2.y > max( c2.x, c2.z ) ) ) {

		a5 = ( vec2( 2.5, 3.8 ) + vy2.zx );

	} else {


		if ( ( c2.x > c2.z ) ) {


			if ( ( vy2.x < 0.0 ) ) {

				a7 = vec2( 2.5, 0.0 );

			} else {

				a7 = vec2( 2.5, 1.35 );

			}

			a6 = ( a7 + vy2.zy );

		} else {


			if ( ( vy2.z < 0.0 ) ) {

				a8 = vec2( 1.1, 4.9 );

			} else {

				a8 = vec2( 3.4, 4.9 );

			}

			a6 = ( a8 + vy2.xy );

		}

		a5 = a6;

	}

	vec2 c3 = ( ( ( a5 / vec2( 5.0, 6.302 ) ) * vec2( 1.0, -1.0 ) ) + vec2( 0.0, 1.0 ) );
	a9 = c3;
	a11 = false;

	if ( a11 ) {

		a12 = a9;
		a10 = vec2( a12.x, 1.0 - a12.y );

	} else {

		a10 = a9;

	}


	if ( ( c2.y > max( c2.x, c2.z ) ) ) {

		a13 = ( vec2( 0.0, 0.0 ) + c0.zx );

	} else {


		if ( ( c2.x > c2.z ) ) {


			if ( ( vy2.x < 0.0 ) ) {

				a15 = vec2( 0.0, 0.0 );

			} else {

				a15 = vec2( 0.0, 0.0 );

			}

			a14 = ( a15 + c0.zy );

		} else {


			if ( ( vy2.z < 0.0 ) ) {

				a16 = vec2( 0.0, 0.0 );

			} else {

				a16 = vec2( 0.0, 0.0 );

			}

			a14 = ( a16 + c0.xy );

		}

		a13 = a14;

	}


	if ( ( c2.y > max( c2.x, c2.z ) ) ) {

		a17 = ( vec2( 0.0, 0.0 ) + c1.zx );

	} else {


		if ( ( c2.x > c2.z ) ) {


			if ( ( vy2.x < 0.0 ) ) {

				a19 = vec2( 0.0, 0.0 );

			} else {

				a19 = vec2( 0.0, 0.0 );

			}

			a18 = ( a19 + c1.zy );

		} else {


			if ( ( vy2.z < 0.0 ) ) {

				a20 = vec2( 0.0, 0.0 );

			} else {

				a20 = vec2( 0.0, 0.0 );

			}

			a18 = ( a20 + c1.xy );

		}

		a17 = a18;

	}

	a21 = textureGrad( u1, a10, ( ( ( a13 / vec2( 5.0, 6.302 ) ) * vec2( 1.0, -1.0 ) ) + vec2( 0.0, 0.0 ) ), ( ( ( a17 / vec2( 5.0, 6.302 ) ) * vec2( 1.0, -1.0 ) ) + vec2( 0.0, 0.0 ) ) );
	a22 = a21;

	if ( ( vy3 > 0.04 ) ) {

		float c4 = ( ( fn10( ( vy2 * vec3( 38.0 ) ) ) * 1.0 ) + 0.0 );
		float c5 = ( ( fn10( ( vy2 * vec3( 9.0 ) ) ) * 1.0 ) + 0.0 );
		float c6 = ( ( ( ( ( vy3 * 0.95 ) + ( c4 * 0.3 ) ) + ( ( ( fn10( ( vy2 * vec3( 130.0 ) ) ) * 1.0 ) + 0.0 ) * 0.22 ) ) + ( c5 * 0.3 ) ) - 0.74 );
		float c7 = ( ( smoothstep( 0.0, 0.07, c6 ) * ( 1.0 - a22.w ) ) * 0.85 );
		a22 = vec4( ( a22.xyz + ( mix( vec3( 0.2, 0.2, 0.205 ), vec3( 0.42, 0.42, 0.42 ), smoothstep( 0.12, 0.3, c6 ) ) * vec3( c7 ) ) ), ( a22.w + c7 ) );
		float c8 = ( smoothstep( 0.012, 0.003, abs( ( c5 + ( c4 * 0.1 ) ) ) ) * smoothstep( 0.5, 0.8, ( vy3 + ( c4 * 0.2 ) ) ) );
		a22 = vec4( ( ( a22.xyz * vec3( ( 1.0 - c8 ) ) ) + ( vec3( 0.004, 0.004, 0.004 ) * vec3( c8 ) ) ), max( a22.w, c8 ) );
		

	}

	a23 = vec4( a22.xyz, clamp( a22.w, 0.0, 1.0 ) );
	vec4 c9 = ( ( ( vec4( m_color, 1.0 ) * a4 ) * vec4( ( 1.0 - a23.w ) ) ) + vec4( a23.xyz, 1.0 ) );
	DiffuseColor = c9;
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
	DiffuseColor.w = 1.0;
	AmbientOcclusion = clamp( vy4, 0.0, 1.0 );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c10 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( mix( m_roughness, 0.5, a23.w ), 0.045 ) + max( max( c10.x, c10.y ), c10.z ) ), 1.0 );
	IOR = m_ior;
	float c11 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c11 * c11 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
	SpecularColorBlended = mix( SpecularColor, DiffuseColor.xyz, Metalness );
	SpecularF90 = mix( m_specularIntensity, 1.0, Metalness );
	DiffuseContribution = ( DiffuseColor.xyz * vec3( ( 1.0 - m_metalness ) ) );
	Clearcoat = m_clearcoat;
	vec3 c12 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	ClearcoatRoughness = min( ( max( m_clearcoatRoughness, 0.045 ) + max( max( c12.x, c12.y ), c12.z ) ), 1.0 );
	vec3 c13 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	float c14 = ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 );
	NORMAL_normalView = ( normalViewGeometry * vec3( c14 ) );
	vec3 c15 = cross( car_dy( v_positionView ), NORMAL_normalView );
	vec2 c16 = dFdx( vy1 );
	vec3 c17 = cross( NORMAL_normalView, dFdx( v_positionView ) );
	vec2 c18 = car_dy( vy1 );
	vec3 c19 = ( ( c15 * vec3( c16.x ) ) + ( c17 * vec3( c18.x ) ) );
	vec3 c20 = ( ( c15 * vec3( c16.y ) ) + ( c17 * vec3( c18.y ) ) );
	float c21 = max( dot( c19, c19 ), dot( c20, c20 ) );

	if ( ( c21 == 0.0 ) ) {

		a24 = 0.0;

	} else {

		a24 = inversesqrt( c21 );

	}

	tangentViewFrame = ( c19 * vec3( a24 ) );
	NORMAL_tangentView = ( tangentViewFrame * vec3( c14 ) );
	bitangentViewFrame = ( c20 * vec3( a24 ) );
	NORMAL_bitangentView = ( bitangentViewFrame * vec3( c14 ) );
	NORMAL_TBNViewMatrix = mat3( NORMAL_tangentView, NORMAL_bitangentView, NORMAL_normalView );
	a25 = ( vy1 * repeat1 );
	a27 = false;

	if ( a27 ) {

		a28 = a25;
		a26 = vec2( a28.x, 1.0 - a28.y );

	} else {

		a26 = a25;

	}

	a29 = texture( u2, a26 );
	vec4 c22 = ( ( a29 * vec4( 2.0 ) ) - vec4( 1.0 ) );
	normalView = normalize( ( NORMAL_TBNViewMatrix * vec3( ( c22.xy * m_normalScale ), c22.z ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c23 = reflect( c13, normalWorld );
	vec2 c24 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c25 = ( ( c23.x * c24.x ) + ( c23.z * c24.y ) );

	if ( ( c23.y > 0.0 ) ) {

		float c26 = ( v_positionWorld.y - car_s_floor );
		a30 = ( car_s_streetSize.y - c26 );

	} else {

		float c26 = ( v_positionWorld.y - car_s_floor );
		a30 = max( c26, 0.1 );

	}

	a31 = ( v_positionWorld + ( c23 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c24 ) ) * sign( c25 ) ) ), 0.3 ) / max( abs( c25 ), 0.002 ) ), ( a30 / max( abs( c23.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c27 = normalize( vy0 );
	float c28 = smoothstep( 0.03, 0.3, length( fwidth( c27 ) ) );
	a32 = max( ( sqrt( m_roughness ) * 6.0 ), ( c28 * 4.0 ) );
	vec3 c29 = abs( c23 );

	if ( ( ( c29.x > c29.y ) && ( c29.x > c29.z ) ) ) {


		if ( ( c23.x > 0.0 ) ) {

			a35 = 0.0;

		} else {

			a35 = 1.0;

		}

		a34 = a35;

	} else {


		if ( ( c29.y > c29.z ) ) {


			if ( ( c23.y > 0.0 ) ) {

				a37 = 2.0;

			} else {

				a37 = 3.0;

			}

			a36 = a37;

		} else {


			if ( ( c23.z > 0.0 ) ) {

				a38 = 4.0;

			} else {

				a38 = 5.0;

			}

			a36 = a38;

		}

		a34 = a36;

	}

	vec3 c30 = ( a31 - texelFetch( car_numbers, ivec2( int( int( a34 ) ), 0 ), 0 ).xyz );
	vec3 c31 = abs( c30 );

	if ( ( ( c31.x > c31.y ) && ( c31.x > c31.z ) ) ) {


		if ( ( c30.x > 0.0 ) ) {

			a39 = 0.0;

		} else {

			a39 = 1.0;

		}

		a33 = a39;

	} else {


		if ( ( c31.y > c31.z ) ) {


			if ( ( c30.y > 0.0 ) ) {

				a41 = 2.0;

			} else {

				a41 = 3.0;

			}

			a40 = a41;

		} else {


			if ( ( c30.z > 0.0 ) ) {

				a42 = 4.0;

			} else {

				a42 = 5.0;

			}

			a40 = a42;

		}

		a33 = a40;

	}

	vec3 c32 = ( a31 - texelFetch( car_numbers, ivec2( int( int( a33 ) ), 0 ), 0 ).xyz );
	a43 = textureLod( car_env, c32, 0.0 );
	vec3 c33 = abs( c23 );

	if ( ( ( c33.x > c33.y ) && ( c33.x > c33.z ) ) ) {


		if ( ( c23.x > 0.0 ) ) {

			a46 = 0.0;

		} else {

			a46 = 1.0;

		}

		a45 = a46;

	} else {


		if ( ( c33.y > c33.z ) ) {


			if ( ( c23.y > 0.0 ) ) {

				a48 = 2.0;

			} else {

				a48 = 3.0;

			}

			a47 = a48;

		} else {


			if ( ( c23.z > 0.0 ) ) {

				a49 = 4.0;

			} else {

				a49 = 5.0;

			}

			a47 = a49;

		}

		a45 = a47;

	}

	vec3 c34 = ( a31 - texelFetch( car_numbers, ivec2( int( int( a45 ) ), 1 ), 0 ).xyz );
	vec3 c35 = abs( c34 );

	if ( ( ( c35.x > c35.y ) && ( c35.x > c35.z ) ) ) {


		if ( ( c34.x > 0.0 ) ) {

			a50 = 0.0;

		} else {

			a50 = 1.0;

		}

		a44 = a50;

	} else {


		if ( ( c35.y > c35.z ) ) {


			if ( ( c34.y > 0.0 ) ) {

				a52 = 2.0;

			} else {

				a52 = 3.0;

			}

			a51 = a52;

		} else {


			if ( ( c34.z > 0.0 ) ) {

				a53 = 4.0;

			} else {

				a53 = 5.0;

			}

			a51 = a53;

		}

		a44 = a51;

	}

	vec3 c36 = ( a31 - texelFetch( car_numbers, ivec2( int( int( a44 ) ), 1 ), 0 ).xyz );
	a54 = textureLod( car_env, c36, max( a32, 1.0 ) );
	vec4 c37 = mix( vec4( vec3( 0.006, 0.006, 0.006 ), 1.0 ), c9, m_metalness );
	a55 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( vec4( ( m_emissive * vec3( m_emissiveIntensity ) ), 1.0 ) + ( ( min( ( vec4( min( mix( a43.xyz, a54.xyz, clamp( a32, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c28 ) ), 1.0 ) * ( c37 + ( ( ( ( vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) - c37 ) * vec4( pow( ( 1.0 - clamp( abs( dot( c27, ( - c13 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec4( ( 1.0 - m_roughness ) ) ) * vec4( mix( 0.15, 1.0, m_metalness ) ) ) ) ), vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) ) + ( ( ( vec4( min( a55.xyz, 0.12 ), 1.0 ) * c9 ) * vec4( ( 1.0 - m_metalness ) ) ) * vec4( 0.9 ) ) ) * vec4( clamp( vy4, 0.0, 1.0 ) ) ) ).xyz;
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	clearcoatRadiance = vec3( 0.0, 0.0, 0.0 );
	clearcoatSpecularDirect = vec3( 0.0, 0.0, 0.0 );
	clearcoatSpecularIndirect = vec3( 0.0, 0.0, 0.0 );
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c38 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a56 = c38;
	a58 = false;

	if ( a58 ) {

		a59 = a56;
		a57 = vec2( a59.x, 1.0 - a59.y );

	} else {

		a57 = a56;

	}

	a60 = textureLod( lut, a57, 0.0 ).xy;
	vec2 dfg = a60;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn11( SpecularColor, SpecularF90, dfg );
	vec3 c39 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c40 = normalize( c39 );
	vec3 c41 = ( car_lamp_light0 * vec3( fn12( length( c39 ), 0.0, 2.0 ) ) );
	a61 = ( vec3( clamp( dot( normalView, c40 ), 0.0, 1.0 ) ) * c41 );
	clearcoatNormalView = NORMAL_normalView;
	vec3 c42 = normalize( ( c40 + positionViewDirection ) );
	float c43 = clamp( dot( positionViewDirection, c42 ), 0.0, 1.0 );
	float c44 = exp2( ( ( ( c43 * -5.55473 ) - 6.98316 ) * c43 ) );
	float c45 = max( ClearcoatRoughness, 0.045 );
	float c46 = ( c45 * c45 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c40 ), 0.0, 1.0 ) ) * c41 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c44 ) ) ) + vec3( ( 1.0 * c44 ) ) ) * vec3( fn13( c46, clamp( dot( clearcoatNormalView, c40 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c46, clamp( dot( clearcoatNormalView, c42 ), 0.0, 1.0 ) ) ) ) ) );
	float c47 = clamp( dot( positionViewDirection, normalize( ( c40 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c48 = exp2( ( ( ( c47 * -5.55473 ) - 6.98316 ) * c47 ) );
	directDiffuse = ( directDiffuse + ( ( a61 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c48 ) ) ) + vec3( ( SpecularF90 * c48 ) ) ) ) ) );
	vec3 c49 = normalize( ( c40 + positionViewDirection ) );
	float c50 = clamp( dot( positionViewDirection, c49 ), 0.0, 1.0 );
	float c51 = exp2( ( ( ( c50 * -5.55473 ) - 6.98316 ) * c50 ) );
	float c52 = max( Roughness, 0.045 );
	float c53 = ( c52 * c52 );
	directSpecular = ( directSpecular + ( ( a61 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c51 ) ) ) + vec3( ( SpecularF90 * c51 ) ) ) * vec3( fn13( c53, clamp( dot( normalView, c40 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c53, clamp( dot( normalView, c49 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c54 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c55 = normalize( c54 );
	vec3 c56 = ( car_lamp_light1 * vec3( fn12( length( c54 ), 0.0, 2.0 ) ) );
	a62 = ( vec3( clamp( dot( normalView, c55 ), 0.0, 1.0 ) ) * c56 );
	vec3 c57 = normalize( ( c55 + positionViewDirection ) );
	float c58 = clamp( dot( positionViewDirection, c57 ), 0.0, 1.0 );
	float c59 = exp2( ( ( ( c58 * -5.55473 ) - 6.98316 ) * c58 ) );
	float c60 = max( ClearcoatRoughness, 0.045 );
	float c61 = ( c60 * c60 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c55 ), 0.0, 1.0 ) ) * c56 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c59 ) ) ) + vec3( ( 1.0 * c59 ) ) ) * vec3( fn13( c61, clamp( dot( clearcoatNormalView, c55 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c61, clamp( dot( clearcoatNormalView, c57 ), 0.0, 1.0 ) ) ) ) ) );
	float c62 = clamp( dot( positionViewDirection, normalize( ( c55 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c63 = exp2( ( ( ( c62 * -5.55473 ) - 6.98316 ) * c62 ) );
	directDiffuse = ( directDiffuse + ( ( a62 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c63 ) ) ) + vec3( ( SpecularF90 * c63 ) ) ) ) ) );
	vec3 c64 = normalize( ( c55 + positionViewDirection ) );
	float c65 = clamp( dot( positionViewDirection, c64 ), 0.0, 1.0 );
	float c66 = exp2( ( ( ( c65 * -5.55473 ) - 6.98316 ) * c65 ) );
	float c67 = max( Roughness, 0.045 );
	float c68 = ( c67 * c67 );
	directSpecular = ( directSpecular + ( ( a62 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c66 ) ) ) + vec3( ( SpecularF90 * c66 ) ) ) * vec3( fn13( c68, clamp( dot( normalView, c55 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c68, clamp( dot( normalView, c64 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c69 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c70 = normalize( c69 );
	vec3 c71 = ( car_lamp_light2 * vec3( fn12( length( c69 ), 0.0, 2.0 ) ) );
	a63 = ( vec3( clamp( dot( normalView, c70 ), 0.0, 1.0 ) ) * c71 );
	vec3 c72 = normalize( ( c70 + positionViewDirection ) );
	float c73 = clamp( dot( positionViewDirection, c72 ), 0.0, 1.0 );
	float c74 = exp2( ( ( ( c73 * -5.55473 ) - 6.98316 ) * c73 ) );
	float c75 = max( ClearcoatRoughness, 0.045 );
	float c76 = ( c75 * c75 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c70 ), 0.0, 1.0 ) ) * c71 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c74 ) ) ) + vec3( ( 1.0 * c74 ) ) ) * vec3( fn13( c76, clamp( dot( clearcoatNormalView, c70 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c76, clamp( dot( clearcoatNormalView, c72 ), 0.0, 1.0 ) ) ) ) ) );
	float c77 = clamp( dot( positionViewDirection, normalize( ( c70 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c78 = exp2( ( ( ( c77 * -5.55473 ) - 6.98316 ) * c77 ) );
	directDiffuse = ( directDiffuse + ( ( a63 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c78 ) ) ) + vec3( ( SpecularF90 * c78 ) ) ) ) ) );
	vec3 c79 = normalize( ( c70 + positionViewDirection ) );
	float c80 = clamp( dot( positionViewDirection, c79 ), 0.0, 1.0 );
	float c81 = exp2( ( ( ( c80 * -5.55473 ) - 6.98316 ) * c80 ) );
	float c82 = max( Roughness, 0.045 );
	float c83 = ( c82 * c82 );
	directSpecular = ( directSpecular + ( ( a63 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c81 ) ) ) + vec3( ( SpecularF90 * c81 ) ) ) * vec3( fn13( c83, clamp( dot( normalView, c70 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c83, clamp( dot( normalView, c79 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c84 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c85 = normalize( c84 );
	vec3 c86 = ( car_lamp_light3 * vec3( fn12( length( c84 ), 0.0, 2.0 ) ) );
	a64 = ( vec3( clamp( dot( normalView, c85 ), 0.0, 1.0 ) ) * c86 );
	vec3 c87 = normalize( ( c85 + positionViewDirection ) );
	float c88 = clamp( dot( positionViewDirection, c87 ), 0.0, 1.0 );
	float c89 = exp2( ( ( ( c88 * -5.55473 ) - 6.98316 ) * c88 ) );
	float c90 = max( ClearcoatRoughness, 0.045 );
	float c91 = ( c90 * c90 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c85 ), 0.0, 1.0 ) ) * c86 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c89 ) ) ) + vec3( ( 1.0 * c89 ) ) ) * vec3( fn13( c91, clamp( dot( clearcoatNormalView, c85 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c91, clamp( dot( clearcoatNormalView, c87 ), 0.0, 1.0 ) ) ) ) ) );
	float c92 = clamp( dot( positionViewDirection, normalize( ( c85 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c93 = exp2( ( ( ( c92 * -5.55473 ) - 6.98316 ) * c92 ) );
	directDiffuse = ( directDiffuse + ( ( a64 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c93 ) ) ) + vec3( ( SpecularF90 * c93 ) ) ) ) ) );
	vec3 c94 = normalize( ( c85 + positionViewDirection ) );
	float c95 = clamp( dot( positionViewDirection, c94 ), 0.0, 1.0 );
	float c96 = exp2( ( ( ( c95 * -5.55473 ) - 6.98316 ) * c95 ) );
	float c97 = max( Roughness, 0.045 );
	float c98 = ( c97 * c97 );
	directSpecular = ( directSpecular + ( ( a64 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c96 ) ) ) + vec3( ( SpecularF90 * c96 ) ) ) * vec3( fn13( c98, clamp( dot( normalView, c85 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c98, clamp( dot( normalView, c94 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c99 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c100 = normalize( c99 );
	vec3 c101 = ( car_lamp_light4 * vec3( fn12( length( c99 ), 0.0, 2.0 ) ) );
	a65 = ( vec3( clamp( dot( normalView, c100 ), 0.0, 1.0 ) ) * c101 );
	vec3 c102 = normalize( ( c100 + positionViewDirection ) );
	float c103 = clamp( dot( positionViewDirection, c102 ), 0.0, 1.0 );
	float c104 = exp2( ( ( ( c103 * -5.55473 ) - 6.98316 ) * c103 ) );
	float c105 = max( ClearcoatRoughness, 0.045 );
	float c106 = ( c105 * c105 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c100 ), 0.0, 1.0 ) ) * c101 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c104 ) ) ) + vec3( ( 1.0 * c104 ) ) ) * vec3( fn13( c106, clamp( dot( clearcoatNormalView, c100 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c106, clamp( dot( clearcoatNormalView, c102 ), 0.0, 1.0 ) ) ) ) ) );
	float c107 = clamp( dot( positionViewDirection, normalize( ( c100 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c108 = exp2( ( ( ( c107 * -5.55473 ) - 6.98316 ) * c107 ) );
	directDiffuse = ( directDiffuse + ( ( a65 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c108 ) ) ) + vec3( ( SpecularF90 * c108 ) ) ) ) ) );
	vec3 c109 = normalize( ( c100 + positionViewDirection ) );
	float c110 = clamp( dot( positionViewDirection, c109 ), 0.0, 1.0 );
	float c111 = exp2( ( ( ( c110 * -5.55473 ) - 6.98316 ) * c110 ) );
	float c112 = max( Roughness, 0.045 );
	float c113 = ( c112 * c112 );
	directSpecular = ( directSpecular + ( ( a65 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c111 ) ) ) + vec3( ( SpecularF90 * c111 ) ) ) * vec3( fn13( c113, clamp( dot( normalView, c100 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c113, clamp( dot( normalView, c109 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a66 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a66 );
	vec2 c114 = vec2( ClearcoatRoughness, clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) );
	a67 = c114;
	a69 = false;

	if ( a69 ) {

		a70 = a67;
		a68 = vec2( a70.x, 1.0 - a70.y );

	} else {

		a68 = a67;

	}

	a71 = textureLod( lut, a68, 0.0 ).xy;
	clearcoatSpecularIndirect = ( clearcoatSpecularIndirect + ( clearcoatRadiance * ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( a71.x ) ) + vec3( ( 1.0 * a71.y ) ) ) ) );
	a72 = ( radiance * mix( totalScatteringDielectric, fn11( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a72 );
	clearcoatSpecularIndirect = ( clearcoatSpecularIndirect * vec3( clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( ClearcoatRoughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 ) ) );
	float c115 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c115 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c115 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c115 ) ), c115 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	float c116 = clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 );
	float c117 = exp2( ( ( ( c116 * -5.55473 ) - 6.98316 ) * c116 ) );
	outgoingLight = ( ( outgoingLight * ( vec3( 1.0 ) - ( vec3( Clearcoat ) * ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c117 ) ) ) + vec3( ( 1.0 * c117 ) ) ) ) ) ) + ( ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * vec3( Clearcoat ) ) );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

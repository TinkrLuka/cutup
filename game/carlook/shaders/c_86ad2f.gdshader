// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.orange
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
global uniform float car_p_gloss;
global uniform vec3 car_p_mirror;
global uniform vec3 car_p_night;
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
uniform vec2 m_normalScale;
uniform float m_opacity;
uniform float m_roughness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform vec2 repeat0;
uniform sampler2D u0 : filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D u1 : filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 v_positionWorld;
varying vec3 vy0;
varying vec3 vy1;
varying vec3 v_positionView;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 vy2;
varying float vy3;
varying float vy4;
varying vec2 vy5;
varying vec3 vy6;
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
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	vy5 = UV;
	vy1 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
	vy6 = position;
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
	float a19;
	vec3 tangentViewFrame;
	vec3 NORMAL_tangentView;
	vec3 bitangentViewFrame;
	vec3 NORMAL_bitangentView;
	mat3 NORMAL_TBNViewMatrix;
	vec2 a20;
	vec2 a21;
	bool a22;
	vec2 a23;
	vec4 a24;
	vec3 normalView;
	vec3 normalWorld;
	float a25;
	vec3 a26;
	float a27;
	float a28;
	float a29;
	float a30;
	float a31;
	float a32;
	float a33;
	float a34;
	float a35;
	float a36;
	float a37;
	vec4 a38;
	float a39;
	float a40;
	float a41;
	float a42;
	float a43;
	float a44;
	float a45;
	float a46;
	float a47;
	float a48;
	vec4 a49;
	vec4 a50;
	vec4 Output;
	vec3 positionViewDirection;
	vec2 a51;
	vec2 a52;
	bool a53;
	vec2 a54;
	vec2 a55;
	vec3 totalScatteringDielectric;
	vec3 a56;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 a57;
	vec3 a58;
	vec3 a59;
	vec3 a60;
	float ambientOcclusion;
	vec3 irradiance;
	vec3 a61;
	vec3 indirectDiffuse;
	vec3 radiance;
	vec3 a62;
	vec3 indirectSpecular;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	vec3 a63;
	vec3 a64;
	float a65;
	float a66;
	vec3 a67;
	float a68;
	float a69;
	float a70;
	float a71;
	float a72;
	float a73;
	float a74;
	float a75;
	float a76;
	float a77;
	float a78;
	vec4 a79;
	float a80;
	float a81;
	float a82;
	float a83;
	float a84;
	float a85;
	float a86;
	float a87;
	float a88;
	float a89;
	vec4 a90;
	float a91;
	vec3 a92;
	float a93;
	float a94;
	float a95;
	float a96;
	float a97;
	float a98;
	float a99;
	float a100;
	float a101;
	float a102;
	float a103;
	vec4 a104;
	float a105;
	float a106;
	float a107;
	float a108;
	float a109;
	float a110;
	float a111;
	float a112;
	float a113;
	float a114;
	vec4 a115;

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
	float c13 = ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 );
	NORMAL_normalView = ( normalViewGeometry * vec3( c13 ) );
	vec3 c14 = cross( car_dy( v_positionView ), NORMAL_normalView );
	vec2 c15 = dFdx( vy5 );
	vec3 c16 = cross( NORMAL_normalView, dFdx( v_positionView ) );
	vec2 c17 = car_dy( vy5 );
	vec3 c18 = ( ( c14 * vec3( c15.x ) ) + ( c16 * vec3( c17.x ) ) );
	vec3 c19 = ( ( c14 * vec3( c15.y ) ) + ( c16 * vec3( c17.y ) ) );
	float c20 = max( dot( c18, c18 ), dot( c19, c19 ) );

	if ( ( c20 == 0.0 ) ) {

		a19 = 0.0;

	} else {

		a19 = inversesqrt( c20 );

	}

	tangentViewFrame = ( c18 * vec3( a19 ) );
	NORMAL_tangentView = ( tangentViewFrame * vec3( c13 ) );
	bitangentViewFrame = ( c19 * vec3( a19 ) );
	NORMAL_bitangentView = ( bitangentViewFrame * vec3( c13 ) );
	NORMAL_TBNViewMatrix = mat3( NORMAL_tangentView, NORMAL_bitangentView, NORMAL_normalView );
	a20 = ( vy5 * repeat0 );
	a22 = false;

	if ( a22 ) {

		a23 = a20;
		a21 = vec2( a23.x, 1.0 - a23.y );

	} else {

		a21 = a20;

	}

	a24 = texture( u1, a21 );
	vec4 c21 = ( ( a24 * vec4( 2.0 ) ) - vec4( 1.0 ) );
	normalView = normalize( ( NORMAL_TBNViewMatrix * vec3( ( c21.xy * m_normalScale ), c21.z ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c22 = reflect( c12, normalWorld );
	vec2 c23 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c24 = ( ( c22.x * c23.x ) + ( c22.z * c23.y ) );

	if ( ( c22.y > 0.0 ) ) {

		float c25 = ( v_positionWorld.y - car_s_floor );
		a25 = ( car_s_streetSize.y - c25 );

	} else {

		float c25 = ( v_positionWorld.y - car_s_floor );
		a25 = max( c25, 0.1 );

	}

	a26 = ( v_positionWorld + ( c22 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c23 ) ) * sign( c24 ) ) ), 0.3 ) / max( abs( c24 ), 0.002 ) ), ( a25 / max( abs( c22.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c26 = normalize( vy1 );
	float c27 = smoothstep( 0.03, 0.3, length( fwidth( c26 ) ) );
	a27 = max( ( sqrt( m_roughness ) * 6.0 ), ( c27 * 4.0 ) );
	vec3 c28 = abs( c22 );

	if ( ( ( c28.x > c28.y ) && ( c28.x > c28.z ) ) ) {


		if ( ( c22.x > 0.0 ) ) {

			a30 = 0.0;

		} else {

			a30 = 1.0;

		}

		a29 = a30;

	} else {


		if ( ( c28.y > c28.z ) ) {


			if ( ( c22.y > 0.0 ) ) {

				a32 = 2.0;

			} else {

				a32 = 3.0;

			}

			a31 = a32;

		} else {


			if ( ( c22.z > 0.0 ) ) {

				a33 = 4.0;

			} else {

				a33 = 5.0;

			}

			a31 = a33;

		}

		a29 = a31;

	}

	vec3 c29 = ( a26 - texelFetch( car_numbers, ivec2( int( int( a29 ) ), 0 ), 0 ).xyz );
	vec3 c30 = abs( c29 );

	if ( ( ( c30.x > c30.y ) && ( c30.x > c30.z ) ) ) {


		if ( ( c29.x > 0.0 ) ) {

			a34 = 0.0;

		} else {

			a34 = 1.0;

		}

		a28 = a34;

	} else {


		if ( ( c30.y > c30.z ) ) {


			if ( ( c29.y > 0.0 ) ) {

				a36 = 2.0;

			} else {

				a36 = 3.0;

			}

			a35 = a36;

		} else {


			if ( ( c29.z > 0.0 ) ) {

				a37 = 4.0;

			} else {

				a37 = 5.0;

			}

			a35 = a37;

		}

		a28 = a35;

	}

	vec3 c31 = ( a26 - texelFetch( car_numbers, ivec2( int( int( a28 ) ), 0 ), 0 ).xyz );
	a38 = textureLod( car_env, c31, 0.0 );
	vec3 c32 = abs( c22 );

	if ( ( ( c32.x > c32.y ) && ( c32.x > c32.z ) ) ) {


		if ( ( c22.x > 0.0 ) ) {

			a41 = 0.0;

		} else {

			a41 = 1.0;

		}

		a40 = a41;

	} else {


		if ( ( c32.y > c32.z ) ) {


			if ( ( c22.y > 0.0 ) ) {

				a43 = 2.0;

			} else {

				a43 = 3.0;

			}

			a42 = a43;

		} else {


			if ( ( c22.z > 0.0 ) ) {

				a44 = 4.0;

			} else {

				a44 = 5.0;

			}

			a42 = a44;

		}

		a40 = a42;

	}

	vec3 c33 = ( a26 - texelFetch( car_numbers, ivec2( int( int( a40 ) ), 1 ), 0 ).xyz );
	vec3 c34 = abs( c33 );

	if ( ( ( c34.x > c34.y ) && ( c34.x > c34.z ) ) ) {


		if ( ( c33.x > 0.0 ) ) {

			a45 = 0.0;

		} else {

			a45 = 1.0;

		}

		a39 = a45;

	} else {


		if ( ( c34.y > c34.z ) ) {


			if ( ( c33.y > 0.0 ) ) {

				a47 = 2.0;

			} else {

				a47 = 3.0;

			}

			a46 = a47;

		} else {


			if ( ( c33.z > 0.0 ) ) {

				a48 = 4.0;

			} else {

				a48 = 5.0;

			}

			a46 = a48;

		}

		a39 = a46;

	}

	vec3 c35 = ( a26 - texelFetch( car_numbers, ivec2( int( int( a39 ) ), 1 ), 0 ).xyz );
	a49 = textureLod( car_env, c35, max( a27, 1.0 ) );
	vec3 c36 = mix( vec3( 0.01, 0.01, 0.01 ), c9, m_metalness );
	a50 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( m_emissive * vec3( m_emissiveIntensity ) ) + ( ( min( ( min( mix( a38.xyz, a49.xyz, clamp( a27, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c27 ) ) * ( c36 + ( ( ( ( vec3( 1.0, 1.0, 1.0 ) - c36 ) * vec3( pow( ( 1.0 - clamp( abs( dot( c26, ( - c12 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec3( ( 1.0 - m_roughness ) ) ) * vec3( mix( 0.25, 1.0, m_metalness ) ) ) ) ), vec3( 1.0, 1.0, 1.0 ) ) + ( ( ( min( a50.xyz, 0.12 ) * c9 ) * vec3( ( 1.0 - m_metalness ) ) ) * vec3( 0.9 ) ) ) * vec3( clamp( vy4, 0.0, 1.0 ) ) ) );
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c37 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a51 = c37;
	a53 = false;

	if ( a53 ) {

		a54 = a51;
		a52 = vec2( a54.x, 1.0 - a54.y );

	} else {

		a52 = a51;

	}

	a55 = textureLod( lut, a52, 0.0 ).xy;
	vec2 dfg = a55;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn11( SpecularColor, SpecularF90, dfg );
	vec3 c38 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c39 = normalize( c38 );
	a56 = ( vec3( clamp( dot( normalView, c39 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn12( length( c38 ), 0.0, 2.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	float c40 = clamp( dot( positionViewDirection, normalize( ( c39 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c41 = exp2( ( ( ( c40 * -5.55473 ) - 6.98316 ) * c40 ) );
	directDiffuse = ( directDiffuse + ( ( a56 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c41 ) ) ) + vec3( ( SpecularF90 * c41 ) ) ) ) ) );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	vec3 c42 = normalize( ( c39 + positionViewDirection ) );
	float c43 = clamp( dot( positionViewDirection, c42 ), 0.0, 1.0 );
	float c44 = exp2( ( ( ( c43 * -5.55473 ) - 6.98316 ) * c43 ) );
	float c45 = max( Roughness, 0.045 );
	float c46 = ( c45 * c45 );
	directSpecular = ( directSpecular + ( ( a56 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c44 ) ) ) + vec3( ( SpecularF90 * c44 ) ) ) * vec3( fn13( c46, clamp( dot( normalView, c39 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c46, clamp( dot( normalView, c42 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c47 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c48 = normalize( c47 );
	a57 = ( vec3( clamp( dot( normalView, c48 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn12( length( c47 ), 0.0, 2.0 ) ) ) );
	float c49 = clamp( dot( positionViewDirection, normalize( ( c48 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c50 = exp2( ( ( ( c49 * -5.55473 ) - 6.98316 ) * c49 ) );
	directDiffuse = ( directDiffuse + ( ( a57 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c50 ) ) ) + vec3( ( SpecularF90 * c50 ) ) ) ) ) );
	vec3 c51 = normalize( ( c48 + positionViewDirection ) );
	float c52 = clamp( dot( positionViewDirection, c51 ), 0.0, 1.0 );
	float c53 = exp2( ( ( ( c52 * -5.55473 ) - 6.98316 ) * c52 ) );
	float c54 = max( Roughness, 0.045 );
	float c55 = ( c54 * c54 );
	directSpecular = ( directSpecular + ( ( a57 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c53 ) ) ) + vec3( ( SpecularF90 * c53 ) ) ) * vec3( fn13( c55, clamp( dot( normalView, c48 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c55, clamp( dot( normalView, c51 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c56 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c57 = normalize( c56 );
	a58 = ( vec3( clamp( dot( normalView, c57 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn12( length( c56 ), 0.0, 2.0 ) ) ) );
	float c58 = clamp( dot( positionViewDirection, normalize( ( c57 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c59 = exp2( ( ( ( c58 * -5.55473 ) - 6.98316 ) * c58 ) );
	directDiffuse = ( directDiffuse + ( ( a58 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c59 ) ) ) + vec3( ( SpecularF90 * c59 ) ) ) ) ) );
	vec3 c60 = normalize( ( c57 + positionViewDirection ) );
	float c61 = clamp( dot( positionViewDirection, c60 ), 0.0, 1.0 );
	float c62 = exp2( ( ( ( c61 * -5.55473 ) - 6.98316 ) * c61 ) );
	float c63 = max( Roughness, 0.045 );
	float c64 = ( c63 * c63 );
	directSpecular = ( directSpecular + ( ( a58 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c62 ) ) ) + vec3( ( SpecularF90 * c62 ) ) ) * vec3( fn13( c64, clamp( dot( normalView, c57 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c64, clamp( dot( normalView, c60 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c65 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c66 = normalize( c65 );
	a59 = ( vec3( clamp( dot( normalView, c66 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn12( length( c65 ), 0.0, 2.0 ) ) ) );
	float c67 = clamp( dot( positionViewDirection, normalize( ( c66 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c68 = exp2( ( ( ( c67 * -5.55473 ) - 6.98316 ) * c67 ) );
	directDiffuse = ( directDiffuse + ( ( a59 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c68 ) ) ) + vec3( ( SpecularF90 * c68 ) ) ) ) ) );
	vec3 c69 = normalize( ( c66 + positionViewDirection ) );
	float c70 = clamp( dot( positionViewDirection, c69 ), 0.0, 1.0 );
	float c71 = exp2( ( ( ( c70 * -5.55473 ) - 6.98316 ) * c70 ) );
	float c72 = max( Roughness, 0.045 );
	float c73 = ( c72 * c72 );
	directSpecular = ( directSpecular + ( ( a59 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c71 ) ) ) + vec3( ( SpecularF90 * c71 ) ) ) * vec3( fn13( c73, clamp( dot( normalView, c66 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c73, clamp( dot( normalView, c69 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c74 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c75 = normalize( c74 );
	a60 = ( vec3( clamp( dot( normalView, c75 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn12( length( c74 ), 0.0, 2.0 ) ) ) );
	float c76 = clamp( dot( positionViewDirection, normalize( ( c75 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c77 = exp2( ( ( ( c76 * -5.55473 ) - 6.98316 ) * c76 ) );
	directDiffuse = ( directDiffuse + ( ( a60 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c77 ) ) ) + vec3( ( SpecularF90 * c77 ) ) ) ) ) );
	vec3 c78 = normalize( ( c75 + positionViewDirection ) );
	float c79 = clamp( dot( positionViewDirection, c78 ), 0.0, 1.0 );
	float c80 = exp2( ( ( ( c79 * -5.55473 ) - 6.98316 ) * c79 ) );
	float c81 = max( Roughness, 0.045 );
	float c82 = ( c81 * c81 );
	directSpecular = ( directSpecular + ( ( a60 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c80 ) ) ) + vec3( ( SpecularF90 * c80 ) ) ) * vec3( fn13( c82, clamp( dot( normalView, c75 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn14( c82, clamp( dot( normalView, c78 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = 1.0;
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	a61 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = ( indirectDiffuse + a61 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	a62 = ( radiance * mix( totalScatteringDielectric, fn11( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = ( indirectSpecular + a62 );
	float c83 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c83 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c83 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c83 ) ), c83 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	Output = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	vec3 c84 = vec3( ( abs( vy6.x ) - car_s_tail.x ), ( vy6.y - car_s_tail.y ), ( vy6.z - car_s_tail.z ) );
	vec3 c85 = normalize( ( vy0 - CAMERA_POSITION_WORLD ) );

	if ( ( dot( c26, c85 ) > 0.0 ) ) {

		a63 = ( - c26 );

	} else {

		a63 = c26;

	}

	a64 = reflect( c85, a63 );
	a65 = c27;
	vec2 c86 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c87 = ( ( a64.x * c86.x ) + ( a64.z * c86.y ) );

	if ( ( a64.y > 0.0 ) ) {

		float c88 = ( v_positionWorld.y - car_s_floor );
		a66 = ( car_s_streetSize.y - c88 );

	} else {

		float c88 = ( v_positionWorld.y - car_s_floor );
		a66 = max( c88, 0.1 );

	}

	a67 = ( v_positionWorld + ( a64 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c86 ) ) * sign( c87 ) ) ), 0.3 ) / max( abs( c87 ), 0.002 ) ), ( a66 / max( abs( a64.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a68 = mix( 0.4, 4.0, a65 );
	vec3 c89 = abs( a64 );

	if ( ( ( c89.x > c89.y ) && ( c89.x > c89.z ) ) ) {


		if ( ( a64.x > 0.0 ) ) {

			a71 = 0.0;

		} else {

			a71 = 1.0;

		}

		a70 = a71;

	} else {


		if ( ( c89.y > c89.z ) ) {


			if ( ( a64.y > 0.0 ) ) {

				a73 = 2.0;

			} else {

				a73 = 3.0;

			}

			a72 = a73;

		} else {


			if ( ( a64.z > 0.0 ) ) {

				a74 = 4.0;

			} else {

				a74 = 5.0;

			}

			a72 = a74;

		}

		a70 = a72;

	}

	vec3 c90 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a70 ) ), 0 ), 0 ).xyz );
	vec3 c91 = abs( c90 );

	if ( ( ( c91.x > c91.y ) && ( c91.x > c91.z ) ) ) {


		if ( ( c90.x > 0.0 ) ) {

			a75 = 0.0;

		} else {

			a75 = 1.0;

		}

		a69 = a75;

	} else {


		if ( ( c91.y > c91.z ) ) {


			if ( ( c90.y > 0.0 ) ) {

				a77 = 2.0;

			} else {

				a77 = 3.0;

			}

			a76 = a77;

		} else {


			if ( ( c90.z > 0.0 ) ) {

				a78 = 4.0;

			} else {

				a78 = 5.0;

			}

			a76 = a78;

		}

		a69 = a76;

	}

	vec3 c92 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a69 ) ), 0 ), 0 ).xyz );
	a79 = textureLod( car_env, c92, 0.0 );
	vec3 c93 = abs( a64 );

	if ( ( ( c93.x > c93.y ) && ( c93.x > c93.z ) ) ) {


		if ( ( a64.x > 0.0 ) ) {

			a82 = 0.0;

		} else {

			a82 = 1.0;

		}

		a81 = a82;

	} else {


		if ( ( c93.y > c93.z ) ) {


			if ( ( a64.y > 0.0 ) ) {

				a84 = 2.0;

			} else {

				a84 = 3.0;

			}

			a83 = a84;

		} else {


			if ( ( a64.z > 0.0 ) ) {

				a85 = 4.0;

			} else {

				a85 = 5.0;

			}

			a83 = a85;

		}

		a81 = a83;

	}

	vec3 c94 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a81 ) ), 1 ), 0 ).xyz );
	vec3 c95 = abs( c94 );

	if ( ( ( c95.x > c95.y ) && ( c95.x > c95.z ) ) ) {


		if ( ( c94.x > 0.0 ) ) {

			a86 = 0.0;

		} else {

			a86 = 1.0;

		}

		a80 = a86;

	} else {


		if ( ( c95.y > c95.z ) ) {


			if ( ( c94.y > 0.0 ) ) {

				a88 = 2.0;

			} else {

				a88 = 3.0;

			}

			a87 = a88;

		} else {


			if ( ( c94.z > 0.0 ) ) {

				a89 = 4.0;

			} else {

				a89 = 5.0;

			}

			a87 = a89;

		}

		a80 = a87;

	}

	vec3 c96 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a80 ) ), 1 ), 0 ).xyz );
	a90 = textureLod( car_env, c96, max( a68, 1.0 ) );
	vec3 c97 = mix( a79.xyz, a90.xyz, clamp( a68, 0.0, 1.0 ) );
	float c98 = mix( car_s_glareMost, 1.1, a65 );
	vec2 c99 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c100 = ( ( a64.x * c99.x ) + ( a64.z * c99.y ) );

	if ( ( a64.y > 0.0 ) ) {

		float c101 = ( v_positionWorld.y - car_s_floor );
		a91 = ( car_s_streetSize.y - c101 );

	} else {

		float c101 = ( v_positionWorld.y - car_s_floor );
		a91 = max( c101, 0.1 );

	}

	a92 = ( v_positionWorld + ( a64 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c99 ) ) * sign( c100 ) ) ), 0.3 ) / max( abs( c100 ), 0.002 ) ), ( a91 / max( abs( a64.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a93 = 3.6;
	vec3 c102 = abs( a64 );

	if ( ( ( c102.x > c102.y ) && ( c102.x > c102.z ) ) ) {


		if ( ( a64.x > 0.0 ) ) {

			a96 = 0.0;

		} else {

			a96 = 1.0;

		}

		a95 = a96;

	} else {


		if ( ( c102.y > c102.z ) ) {


			if ( ( a64.y > 0.0 ) ) {

				a98 = 2.0;

			} else {

				a98 = 3.0;

			}

			a97 = a98;

		} else {


			if ( ( a64.z > 0.0 ) ) {

				a99 = 4.0;

			} else {

				a99 = 5.0;

			}

			a97 = a99;

		}

		a95 = a97;

	}

	vec3 c103 = ( a92 - texelFetch( car_numbers, ivec2( int( int( a95 ) ), 0 ), 0 ).xyz );
	vec3 c104 = abs( c103 );

	if ( ( ( c104.x > c104.y ) && ( c104.x > c104.z ) ) ) {


		if ( ( c103.x > 0.0 ) ) {

			a100 = 0.0;

		} else {

			a100 = 1.0;

		}

		a94 = a100;

	} else {


		if ( ( c104.y > c104.z ) ) {


			if ( ( c103.y > 0.0 ) ) {

				a102 = 2.0;

			} else {

				a102 = 3.0;

			}

			a101 = a102;

		} else {


			if ( ( c103.z > 0.0 ) ) {

				a103 = 4.0;

			} else {

				a103 = 5.0;

			}

			a101 = a103;

		}

		a94 = a101;

	}

	vec3 c105 = ( a92 - texelFetch( car_numbers, ivec2( int( int( a94 ) ), 0 ), 0 ).xyz );
	a104 = textureLod( car_env, c105, 0.0 );
	vec3 c106 = abs( a64 );

	if ( ( ( c106.x > c106.y ) && ( c106.x > c106.z ) ) ) {


		if ( ( a64.x > 0.0 ) ) {

			a107 = 0.0;

		} else {

			a107 = 1.0;

		}

		a106 = a107;

	} else {


		if ( ( c106.y > c106.z ) ) {


			if ( ( a64.y > 0.0 ) ) {

				a109 = 2.0;

			} else {

				a109 = 3.0;

			}

			a108 = a109;

		} else {


			if ( ( a64.z > 0.0 ) ) {

				a110 = 4.0;

			} else {

				a110 = 5.0;

			}

			a108 = a110;

		}

		a106 = a108;

	}

	vec3 c107 = ( a92 - texelFetch( car_numbers, ivec2( int( int( a106 ) ), 1 ), 0 ).xyz );
	vec3 c108 = abs( c107 );

	if ( ( ( c108.x > c108.y ) && ( c108.x > c108.z ) ) ) {


		if ( ( c107.x > 0.0 ) ) {

			a111 = 0.0;

		} else {

			a111 = 1.0;

		}

		a105 = a111;

	} else {


		if ( ( c108.y > c108.z ) ) {


			if ( ( c107.y > 0.0 ) ) {

				a113 = 2.0;

			} else {

				a113 = 3.0;

			}

			a112 = a113;

		} else {


			if ( ( c107.z > 0.0 ) ) {

				a114 = 4.0;

			} else {

				a114 = 5.0;

			}

			a112 = a114;

		}

		a105 = a112;

	}

	vec3 c109 = ( a92 - texelFetch( car_numbers, ivec2( int( int( a105 ) ), 1 ), 0 ).xyz );
	a115 = textureLod( car_env, c109, max( a93, 1.0 ) );
	vec3 c110 = mix( a104.xyz, a115.xyz, clamp( a93, 0.0, 1.0 ) );
	float c111 = mix( ( car_s_glareMost * 0.2 ), 1.1, a65 );
	vec4 c112 = vec4( ( ( ( c97 * vec3( ( c98 / max( max( max( c97.x, c97.y ), c97.z ), c98 ) ) ) ) * vec3( 0.8 ) ) + ( ( c110 * vec3( ( c111 / max( max( max( c110.x, c110.y ), c110.z ), c111 ) ) ) ) * vec3( 0.45 ) ) ), pow( ( 1.0 - clamp( dot( a63, ( - c85 ) ), 0.0, 1.0 ) ), 5.0 ) );
	float c113 = ( ( ( ( ( c112.w * 0.96 ) + 0.045 ) * car_p_gloss ) * smoothstep( 0.02, 0.38, vy4 ) ) * ( 1.0 - ( a18.w * 0.8 ) ) );
	vec3 c114 = ( ( c112.xyz * car_p_mirror ) * vec3( c113 ) );

	fragColor = vec4( ( ( min( ( ( ( ( mix( Output.xyz, vec3( dot( Output.xyz, vec3( 0.5, 0.4, 0.1 ) ) ), ( ( a18.w * 0.6 ) + 0.1 ) ) * mix( car_p_night, vec3( 0.95, 0.95, 0.95 ), a18.w ) ) * vec3( mix( 0.06, 1.0, smoothstep( 0.1, 0.72, vy4 ) ) ) ) * vec3( mix( 0.45, 1.0, smoothstep( 0.1, 0.9, ( v_positionWorld.y - car_s_floor ) ) ) ) ) + ( ( ( ( ( vec3( 1.0, 0.06, 0.02 ) * vec3( car_s_tail.w ) ) / vec3( ( ( dot( c84, c84 ) * 26.0 ) + 0.35 ) ) ) * vec3( smoothstep( -0.9, -0.1, c84.z ) ) ) * vec3( vy4 ) ) * vec3( smoothstep( 5.0, 3.4, length( ( v_positionWorld.xz - car_s_car ) ) ) ) ) ), vec3( 1.3, 1.3, 1.3 ) ) * vec3( ( 1.0 - c113 ) ) ) + ( c114 / vec3( ( ( max( max( c114.x, c114.y ), c114.z ) / 1.3 ) + 1.0 ) ) ) ), 1.0 );
	ALBEDO = fragColor.rgb;
}

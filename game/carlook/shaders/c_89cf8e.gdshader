// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.frit, cop.frit
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back;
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
varying vec3 v_positionWorld;
varying vec3 vy0;
varying vec3 vy1;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
varying float vy2;
#define car_dy(x) ( -dFdy( x ) )
vec3 fn0 ( vec3 specularColor, float specularF90, vec2 dfg ) {

	

	vec3 c0 = ( ( specularColor * vec3( dfg.x ) ) + vec3( ( specularF90 * dfg.y ) ) );
	vec3 c1 = ( specularColor + ( ( vec3( 1.0 ) - specularColor ) * vec3( 0.047619 ) ) );
	float c2 = ( 1.0 - ( dfg.x + dfg.y ) );

	return ( c0 + ( ( ( c0 * c1 ) / ( vec3( 1.0 ) - ( vec3( c2 ) * c1 ) ) ) * vec3( c2 ) ) );

}

float fn1 ( float lightDistance, float cutoffDistance, float decayExponent ) {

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

float fn2 ( float alpha, float dotNL, float dotNV ) {

	

	float c0 = ( alpha * alpha );

	return ( 0.5 / max( ( ( dotNL * sqrt( ( c0 + ( ( 1.0 - c0 ) * ( dotNV * dotNV ) ) ) ) ) + ( dotNV * sqrt( ( c0 + ( ( 1.0 - c0 ) * ( dotNL * dotNL ) ) ) ) ) ), 0.000001 ) );

}

float fn3 ( float alpha, float dotNH ) {

	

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

	vy2 = CUSTOM0.x;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	positionLocal = position;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vy1 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
	vy0 = ( MODEL_MATRIX * vec4( position, 1.0 ) ).xyz;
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
	vec4 Output;
	vec3 positionViewDirection;
	vec2 a26;
	vec2 a27;
	bool a28;
	vec2 a29;
	vec2 a30;
	vec3 totalScatteringDielectric;
	vec3 a31;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 a32;
	vec3 a33;
	vec3 a34;
	vec3 a35;
	float ambientOcclusion;
	vec3 irradiance;
	vec3 a36;
	vec3 indirectDiffuse;
	vec3 radiance;
	vec3 a37;
	vec3 indirectSpecular;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	vec3 a38;
	vec3 a39;
	float a40;
	float a41;
	vec3 a42;
	float a43;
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
	float a55;
	float a56;
	float a57;
	float a58;
	float a59;
	float a60;
	float a61;
	float a62;
	float a63;
	float a64;
	vec4 a65;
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

	DiffuseColor = vec4( m_color, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
	DiffuseColor.w = 1.0;
	AmbientOcclusion = clamp( vy2, 0.0, 1.0 );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c0 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( m_roughness, 0.045 ) + max( max( c0.x, c0.y ), c0.z ) ), 1.0 );
	IOR = m_ior;
	float c1 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c1 * c1 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
	SpecularColorBlended = mix( SpecularColor, DiffuseColor.xyz, Metalness );
	SpecularF90 = mix( m_specularIntensity, 1.0, Metalness );
	DiffuseContribution = ( DiffuseColor.xyz * vec3( ( 1.0 - m_metalness ) ) );
	vec3 c2 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	NORMAL_normalView = normalViewGeometry;
	normalView = NORMAL_normalView;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c3 = reflect( c2, normalWorld );
	vec2 c4 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c5 = ( ( c3.x * c4.x ) + ( c3.z * c4.y ) );

	if ( ( c3.y > 0.0 ) ) {

		float c6 = ( v_positionWorld.y - car_s_floor );
		a0 = ( car_s_streetSize.y - c6 );

	} else {

		float c6 = ( v_positionWorld.y - car_s_floor );
		a0 = max( c6, 0.1 );

	}

	a1 = ( v_positionWorld + ( c3 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c4 ) ) * sign( c5 ) ) ), 0.3 ) / max( abs( c5 ), 0.002 ) ), ( a0 / max( abs( c3.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c7 = normalize( vy1 );
	float c8 = smoothstep( 0.03, 0.3, length( fwidth( c7 ) ) );
	a2 = max( ( sqrt( m_roughness ) * 6.0 ), ( c8 * 4.0 ) );
	vec3 c9 = abs( c3 );

	if ( ( ( c9.x > c9.y ) && ( c9.x > c9.z ) ) ) {


		if ( ( c3.x > 0.0 ) ) {

			a5 = 0.0;

		} else {

			a5 = 1.0;

		}

		a4 = a5;

	} else {


		if ( ( c9.y > c9.z ) ) {


			if ( ( c3.y > 0.0 ) ) {

				a7 = 2.0;

			} else {

				a7 = 3.0;

			}

			a6 = a7;

		} else {


			if ( ( c3.z > 0.0 ) ) {

				a8 = 4.0;

			} else {

				a8 = 5.0;

			}

			a6 = a8;

		}

		a4 = a6;

	}

	vec3 c10 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a4 ) ), 0 ), 0 ).xyz );
	vec3 c11 = abs( c10 );

	if ( ( ( c11.x > c11.y ) && ( c11.x > c11.z ) ) ) {


		if ( ( c10.x > 0.0 ) ) {

			a9 = 0.0;

		} else {

			a9 = 1.0;

		}

		a3 = a9;

	} else {


		if ( ( c11.y > c11.z ) ) {


			if ( ( c10.y > 0.0 ) ) {

				a11 = 2.0;

			} else {

				a11 = 3.0;

			}

			a10 = a11;

		} else {


			if ( ( c10.z > 0.0 ) ) {

				a12 = 4.0;

			} else {

				a12 = 5.0;

			}

			a10 = a12;

		}

		a3 = a10;

	}

	vec3 c12 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a3 ) ), 0 ), 0 ).xyz );
	a13 = textureLod( car_env, c12, 0.0 );
	vec3 c13 = abs( c3 );

	if ( ( ( c13.x > c13.y ) && ( c13.x > c13.z ) ) ) {


		if ( ( c3.x > 0.0 ) ) {

			a16 = 0.0;

		} else {

			a16 = 1.0;

		}

		a15 = a16;

	} else {


		if ( ( c13.y > c13.z ) ) {


			if ( ( c3.y > 0.0 ) ) {

				a18 = 2.0;

			} else {

				a18 = 3.0;

			}

			a17 = a18;

		} else {


			if ( ( c3.z > 0.0 ) ) {

				a19 = 4.0;

			} else {

				a19 = 5.0;

			}

			a17 = a19;

		}

		a15 = a17;

	}

	vec3 c14 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a15 ) ), 1 ), 0 ).xyz );
	vec3 c15 = abs( c14 );

	if ( ( ( c15.x > c15.y ) && ( c15.x > c15.z ) ) ) {


		if ( ( c14.x > 0.0 ) ) {

			a20 = 0.0;

		} else {

			a20 = 1.0;

		}

		a14 = a20;

	} else {


		if ( ( c15.y > c15.z ) ) {


			if ( ( c14.y > 0.0 ) ) {

				a22 = 2.0;

			} else {

				a22 = 3.0;

			}

			a21 = a22;

		} else {


			if ( ( c14.z > 0.0 ) ) {

				a23 = 4.0;

			} else {

				a23 = 5.0;

			}

			a21 = a23;

		}

		a14 = a21;

	}

	vec3 c16 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a14 ) ), 1 ), 0 ).xyz );
	a24 = textureLod( car_env, c16, max( a2, 1.0 ) );
	vec3 c17 = mix( vec3( 0.04, 0.04, 0.04 ), m_color, m_metalness );
	a25 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( m_emissive * vec3( m_emissiveIntensity ) ) + ( ( min( ( min( mix( a13.xyz, a24.xyz, clamp( a2, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c8 ) ) * ( c17 + ( ( ( ( vec3( 1.0, 1.0, 1.0 ) - c17 ) * vec3( pow( ( 1.0 - clamp( abs( dot( c7, ( - c2 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec3( ( 1.0 - m_roughness ) ) ) * vec3( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec3( 1.0, 1.0, 1.0 ) ) + ( ( ( min( a25.xyz, 0.12 ) * m_color ) * vec3( ( 1.0 - m_metalness ) ) ) * vec3( 0.9 ) ) ) * vec3( clamp( vy2, 0.0, 1.0 ) ) ) );
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c18 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a26 = c18;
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
	totalScatteringDielectric = fn0( SpecularColor, SpecularF90, dfg );
	vec3 c19 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c20 = normalize( c19 );
	a31 = ( vec3( clamp( dot( normalView, c20 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn1( length( c19 ), 0.0, 2.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	float c21 = clamp( dot( positionViewDirection, normalize( ( c20 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c22 = exp2( ( ( ( c21 * -5.55473 ) - 6.98316 ) * c21 ) );
	directDiffuse = ( directDiffuse + ( ( a31 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c22 ) ) ) + vec3( ( SpecularF90 * c22 ) ) ) ) ) );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	vec3 c23 = normalize( ( c20 + positionViewDirection ) );
	float c24 = clamp( dot( positionViewDirection, c23 ), 0.0, 1.0 );
	float c25 = exp2( ( ( ( c24 * -5.55473 ) - 6.98316 ) * c24 ) );
	float c26 = max( Roughness, 0.045 );
	float c27 = ( c26 * c26 );
	directSpecular = ( directSpecular + ( ( a31 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c25 ) ) ) + vec3( ( SpecularF90 * c25 ) ) ) * vec3( fn2( c27, clamp( dot( normalView, c20 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c27, clamp( dot( normalView, c23 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c28 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c29 = normalize( c28 );
	a32 = ( vec3( clamp( dot( normalView, c29 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn1( length( c28 ), 0.0, 2.0 ) ) ) );
	float c30 = clamp( dot( positionViewDirection, normalize( ( c29 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c31 = exp2( ( ( ( c30 * -5.55473 ) - 6.98316 ) * c30 ) );
	directDiffuse = ( directDiffuse + ( ( a32 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c31 ) ) ) + vec3( ( SpecularF90 * c31 ) ) ) ) ) );
	vec3 c32 = normalize( ( c29 + positionViewDirection ) );
	float c33 = clamp( dot( positionViewDirection, c32 ), 0.0, 1.0 );
	float c34 = exp2( ( ( ( c33 * -5.55473 ) - 6.98316 ) * c33 ) );
	float c35 = max( Roughness, 0.045 );
	float c36 = ( c35 * c35 );
	directSpecular = ( directSpecular + ( ( a32 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c34 ) ) ) + vec3( ( SpecularF90 * c34 ) ) ) * vec3( fn2( c36, clamp( dot( normalView, c29 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c36, clamp( dot( normalView, c32 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c37 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c38 = normalize( c37 );
	a33 = ( vec3( clamp( dot( normalView, c38 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn1( length( c37 ), 0.0, 2.0 ) ) ) );
	float c39 = clamp( dot( positionViewDirection, normalize( ( c38 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c40 = exp2( ( ( ( c39 * -5.55473 ) - 6.98316 ) * c39 ) );
	directDiffuse = ( directDiffuse + ( ( a33 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c40 ) ) ) + vec3( ( SpecularF90 * c40 ) ) ) ) ) );
	vec3 c41 = normalize( ( c38 + positionViewDirection ) );
	float c42 = clamp( dot( positionViewDirection, c41 ), 0.0, 1.0 );
	float c43 = exp2( ( ( ( c42 * -5.55473 ) - 6.98316 ) * c42 ) );
	float c44 = max( Roughness, 0.045 );
	float c45 = ( c44 * c44 );
	directSpecular = ( directSpecular + ( ( a33 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c43 ) ) ) + vec3( ( SpecularF90 * c43 ) ) ) * vec3( fn2( c45, clamp( dot( normalView, c38 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c45, clamp( dot( normalView, c41 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c46 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c47 = normalize( c46 );
	a34 = ( vec3( clamp( dot( normalView, c47 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn1( length( c46 ), 0.0, 2.0 ) ) ) );
	float c48 = clamp( dot( positionViewDirection, normalize( ( c47 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c49 = exp2( ( ( ( c48 * -5.55473 ) - 6.98316 ) * c48 ) );
	directDiffuse = ( directDiffuse + ( ( a34 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c49 ) ) ) + vec3( ( SpecularF90 * c49 ) ) ) ) ) );
	vec3 c50 = normalize( ( c47 + positionViewDirection ) );
	float c51 = clamp( dot( positionViewDirection, c50 ), 0.0, 1.0 );
	float c52 = exp2( ( ( ( c51 * -5.55473 ) - 6.98316 ) * c51 ) );
	float c53 = max( Roughness, 0.045 );
	float c54 = ( c53 * c53 );
	directSpecular = ( directSpecular + ( ( a34 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c52 ) ) ) + vec3( ( SpecularF90 * c52 ) ) ) * vec3( fn2( c54, clamp( dot( normalView, c47 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c54, clamp( dot( normalView, c50 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c55 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c56 = normalize( c55 );
	a35 = ( vec3( clamp( dot( normalView, c56 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn1( length( c55 ), 0.0, 2.0 ) ) ) );
	float c57 = clamp( dot( positionViewDirection, normalize( ( c56 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c58 = exp2( ( ( ( c57 * -5.55473 ) - 6.98316 ) * c57 ) );
	directDiffuse = ( directDiffuse + ( ( a35 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c58 ) ) ) + vec3( ( SpecularF90 * c58 ) ) ) ) ) );
	vec3 c59 = normalize( ( c56 + positionViewDirection ) );
	float c60 = clamp( dot( positionViewDirection, c59 ), 0.0, 1.0 );
	float c61 = exp2( ( ( ( c60 * -5.55473 ) - 6.98316 ) * c60 ) );
	float c62 = max( Roughness, 0.045 );
	float c63 = ( c62 * c62 );
	directSpecular = ( directSpecular + ( ( a35 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c61 ) ) ) + vec3( ( SpecularF90 * c61 ) ) ) * vec3( fn2( c63, clamp( dot( normalView, c56 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c63, clamp( dot( normalView, c59 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = 1.0;
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	a36 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = ( indirectDiffuse + a36 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	a37 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = ( indirectSpecular + a37 );
	float c64 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c64 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c64 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c64 ) ), c64 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	Output = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	vec3 c65 = normalize( ( vy0 - CAMERA_POSITION_WORLD ) );

	if ( ( dot( c7, c65 ) > 0.0 ) ) {

		a38 = ( - c7 );

	} else {

		a38 = c7;

	}

	a39 = reflect( c65, a38 );
	a40 = c8;
	vec2 c66 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c67 = ( ( a39.x * c66.x ) + ( a39.z * c66.y ) );

	if ( ( a39.y > 0.0 ) ) {

		float c68 = ( v_positionWorld.y - car_s_floor );
		a41 = ( car_s_streetSize.y - c68 );

	} else {

		float c68 = ( v_positionWorld.y - car_s_floor );
		a41 = max( c68, 0.1 );

	}

	a42 = ( v_positionWorld + ( a39 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c66 ) ) * sign( c67 ) ) ), 0.3 ) / max( abs( c67 ), 0.002 ) ), ( a41 / max( abs( a39.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a43 = mix( 0.4, 4.0, a40 );
	vec3 c69 = abs( a39 );

	if ( ( ( c69.x > c69.y ) && ( c69.x > c69.z ) ) ) {


		if ( ( a39.x > 0.0 ) ) {

			a46 = 0.0;

		} else {

			a46 = 1.0;

		}

		a45 = a46;

	} else {


		if ( ( c69.y > c69.z ) ) {


			if ( ( a39.y > 0.0 ) ) {

				a48 = 2.0;

			} else {

				a48 = 3.0;

			}

			a47 = a48;

		} else {


			if ( ( a39.z > 0.0 ) ) {

				a49 = 4.0;

			} else {

				a49 = 5.0;

			}

			a47 = a49;

		}

		a45 = a47;

	}

	vec3 c70 = ( a42 - texelFetch( car_numbers, ivec2( int( int( a45 ) ), 0 ), 0 ).xyz );
	vec3 c71 = abs( c70 );

	if ( ( ( c71.x > c71.y ) && ( c71.x > c71.z ) ) ) {


		if ( ( c70.x > 0.0 ) ) {

			a50 = 0.0;

		} else {

			a50 = 1.0;

		}

		a44 = a50;

	} else {


		if ( ( c71.y > c71.z ) ) {


			if ( ( c70.y > 0.0 ) ) {

				a52 = 2.0;

			} else {

				a52 = 3.0;

			}

			a51 = a52;

		} else {


			if ( ( c70.z > 0.0 ) ) {

				a53 = 4.0;

			} else {

				a53 = 5.0;

			}

			a51 = a53;

		}

		a44 = a51;

	}

	vec3 c72 = ( a42 - texelFetch( car_numbers, ivec2( int( int( a44 ) ), 0 ), 0 ).xyz );
	a54 = textureLod( car_env, c72, 0.0 );
	vec3 c73 = abs( a39 );

	if ( ( ( c73.x > c73.y ) && ( c73.x > c73.z ) ) ) {


		if ( ( a39.x > 0.0 ) ) {

			a57 = 0.0;

		} else {

			a57 = 1.0;

		}

		a56 = a57;

	} else {


		if ( ( c73.y > c73.z ) ) {


			if ( ( a39.y > 0.0 ) ) {

				a59 = 2.0;

			} else {

				a59 = 3.0;

			}

			a58 = a59;

		} else {


			if ( ( a39.z > 0.0 ) ) {

				a60 = 4.0;

			} else {

				a60 = 5.0;

			}

			a58 = a60;

		}

		a56 = a58;

	}

	vec3 c74 = ( a42 - texelFetch( car_numbers, ivec2( int( int( a56 ) ), 1 ), 0 ).xyz );
	vec3 c75 = abs( c74 );

	if ( ( ( c75.x > c75.y ) && ( c75.x > c75.z ) ) ) {


		if ( ( c74.x > 0.0 ) ) {

			a61 = 0.0;

		} else {

			a61 = 1.0;

		}

		a55 = a61;

	} else {


		if ( ( c75.y > c75.z ) ) {


			if ( ( c74.y > 0.0 ) ) {

				a63 = 2.0;

			} else {

				a63 = 3.0;

			}

			a62 = a63;

		} else {


			if ( ( c74.z > 0.0 ) ) {

				a64 = 4.0;

			} else {

				a64 = 5.0;

			}

			a62 = a64;

		}

		a55 = a62;

	}

	vec3 c76 = ( a42 - texelFetch( car_numbers, ivec2( int( int( a55 ) ), 1 ), 0 ).xyz );
	a65 = textureLod( car_env, c76, max( a43, 1.0 ) );
	vec3 c77 = mix( a54.xyz, a65.xyz, clamp( a43, 0.0, 1.0 ) );
	float c78 = mix( car_s_glareMost, 1.1, a40 );
	vec2 c79 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c80 = ( ( a39.x * c79.x ) + ( a39.z * c79.y ) );

	if ( ( a39.y > 0.0 ) ) {

		float c81 = ( v_positionWorld.y - car_s_floor );
		a66 = ( car_s_streetSize.y - c81 );

	} else {

		float c81 = ( v_positionWorld.y - car_s_floor );
		a66 = max( c81, 0.1 );

	}

	a67 = ( v_positionWorld + ( a39 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c79 ) ) * sign( c80 ) ) ), 0.3 ) / max( abs( c80 ), 0.002 ) ), ( a66 / max( abs( a39.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a68 = 3.6;
	vec3 c82 = abs( a39 );

	if ( ( ( c82.x > c82.y ) && ( c82.x > c82.z ) ) ) {


		if ( ( a39.x > 0.0 ) ) {

			a71 = 0.0;

		} else {

			a71 = 1.0;

		}

		a70 = a71;

	} else {


		if ( ( c82.y > c82.z ) ) {


			if ( ( a39.y > 0.0 ) ) {

				a73 = 2.0;

			} else {

				a73 = 3.0;

			}

			a72 = a73;

		} else {


			if ( ( a39.z > 0.0 ) ) {

				a74 = 4.0;

			} else {

				a74 = 5.0;

			}

			a72 = a74;

		}

		a70 = a72;

	}

	vec3 c83 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a70 ) ), 0 ), 0 ).xyz );
	vec3 c84 = abs( c83 );

	if ( ( ( c84.x > c84.y ) && ( c84.x > c84.z ) ) ) {


		if ( ( c83.x > 0.0 ) ) {

			a75 = 0.0;

		} else {

			a75 = 1.0;

		}

		a69 = a75;

	} else {


		if ( ( c84.y > c84.z ) ) {


			if ( ( c83.y > 0.0 ) ) {

				a77 = 2.0;

			} else {

				a77 = 3.0;

			}

			a76 = a77;

		} else {


			if ( ( c83.z > 0.0 ) ) {

				a78 = 4.0;

			} else {

				a78 = 5.0;

			}

			a76 = a78;

		}

		a69 = a76;

	}

	vec3 c85 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a69 ) ), 0 ), 0 ).xyz );
	a79 = textureLod( car_env, c85, 0.0 );
	vec3 c86 = abs( a39 );

	if ( ( ( c86.x > c86.y ) && ( c86.x > c86.z ) ) ) {


		if ( ( a39.x > 0.0 ) ) {

			a82 = 0.0;

		} else {

			a82 = 1.0;

		}

		a81 = a82;

	} else {


		if ( ( c86.y > c86.z ) ) {


			if ( ( a39.y > 0.0 ) ) {

				a84 = 2.0;

			} else {

				a84 = 3.0;

			}

			a83 = a84;

		} else {


			if ( ( a39.z > 0.0 ) ) {

				a85 = 4.0;

			} else {

				a85 = 5.0;

			}

			a83 = a85;

		}

		a81 = a83;

	}

	vec3 c87 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a81 ) ), 1 ), 0 ).xyz );
	vec3 c88 = abs( c87 );

	if ( ( ( c88.x > c88.y ) && ( c88.x > c88.z ) ) ) {


		if ( ( c87.x > 0.0 ) ) {

			a86 = 0.0;

		} else {

			a86 = 1.0;

		}

		a80 = a86;

	} else {


		if ( ( c88.y > c88.z ) ) {


			if ( ( c87.y > 0.0 ) ) {

				a88 = 2.0;

			} else {

				a88 = 3.0;

			}

			a87 = a88;

		} else {


			if ( ( c87.z > 0.0 ) ) {

				a89 = 4.0;

			} else {

				a89 = 5.0;

			}

			a87 = a89;

		}

		a80 = a87;

	}

	vec3 c89 = ( a67 - texelFetch( car_numbers, ivec2( int( int( a80 ) ), 1 ), 0 ).xyz );
	a90 = textureLod( car_env, c89, max( a68, 1.0 ) );
	vec3 c90 = mix( a79.xyz, a90.xyz, clamp( a68, 0.0, 1.0 ) );
	float c91 = mix( ( car_s_glareMost * 0.2 ), 1.1, a40 );
	vec4 c92 = vec4( ( ( ( c77 * vec3( ( c78 / max( max( max( c77.x, c77.y ), c77.z ), c78 ) ) ) ) * vec3( 0.8 ) ) + ( ( c90 * vec3( ( c91 / max( max( max( c90.x, c90.y ), c90.z ), c91 ) ) ) ) * vec3( 0.45 ) ) ), pow( ( 1.0 - clamp( dot( a38, ( - c65 ) ), 0.0, 1.0 ) ), 5.0 ) );
	float c93 = ( ( ( ( ( c92.w * 0.96 ) + 0.045 ) * 1.2 ) * smoothstep( 0.02, 0.38, vy2 ) ) * ( 1.0 - ( 0.0 * 0.8 ) ) );
	vec3 c94 = ( ( c92.xyz * vec3( 1.0, 1.0, 1.0 ) ) * vec3( c93 ) );

	fragColor = vec4( ( ( min( ( Output.xyz * vec3( mix( 0.15, 1.0, smoothstep( 0.1, 0.7, vy2 ) ) ) ), vec3( 1.3, 1.3, 1.3 ) ) * vec3( ( 1.0 - c93 ) ) ) + ( c94 / vec3( ( ( max( max( c94.x, c94.y ), c94.z ) / 1.3 ) + 1.0 ) ) ) ), 1.0 );
	ALBEDO = fragColor.rgb;
}

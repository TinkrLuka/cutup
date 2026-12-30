// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.plate_rear, cop.plate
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
uniform vec2 repeat0;
uniform vec2 repeat1;
uniform sampler2D u0 : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D u1 : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
varying vec3 v_positionWorld;
varying vec3 vy0;
varying vec2 vy1;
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

	vy1 = UV;
	vy2 = CUSTOM0.x;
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
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec4 a4;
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
	vec2 a5;
	vec2 a6;
	bool a7;
	vec2 a8;
	vec4 a9;
	vec3 NORMAL_normalView;
	vec3 normalView;
	vec3 normalWorld;
	float a10;
	vec3 a11;
	float a12;
	float a13;
	float a14;
	float a15;
	float a16;
	float a17;
	float a18;
	float a19;
	float a20;
	float a21;
	float a22;
	vec4 a23;
	float a24;
	float a25;
	float a26;
	float a27;
	float a28;
	float a29;
	float a30;
	float a31;
	float a32;
	float a33;
	vec4 a34;
	vec4 a35;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	vec3 radiance;
	vec3 irradiance;
	float ambientOcclusion;
	vec3 positionViewDirection;
	vec2 a36;
	vec2 a37;
	bool a38;
	vec2 a39;
	vec2 a40;
	vec3 totalScatteringDielectric;
	vec3 a41;
	vec3 a42;
	vec3 a43;
	vec3 a44;
	vec3 a45;
	vec3 a46;
	vec3 a47;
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
	DiffuseColor = ( vec4( m_color, 1.0 ) * a4 );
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
	a5 = ( vy1 * repeat1 );
	a7 = false;

	if ( a7 ) {

		a8 = a5;
		a6 = vec2( a8.x, 1.0 - a8.y );

	} else {

		a6 = a5;

	}

	a9 = texture( u1, a6 );
	vec3 c2 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	NORMAL_normalView = normalViewGeometry;
	normalView = NORMAL_normalView;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c3 = reflect( c2, normalWorld );
	vec2 c4 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c5 = ( ( c3.x * c4.x ) + ( c3.z * c4.y ) );

	if ( ( c3.y > 0.0 ) ) {

		float c6 = ( v_positionWorld.y - car_s_floor );
		a10 = ( car_s_streetSize.y - c6 );

	} else {

		float c6 = ( v_positionWorld.y - car_s_floor );
		a10 = max( c6, 0.1 );

	}

	a11 = ( v_positionWorld + ( c3 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c4 ) ) * sign( c5 ) ) ), 0.3 ) / max( abs( c5 ), 0.002 ) ), ( a10 / max( abs( c3.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c7 = normalize( vy0 );
	float c8 = smoothstep( 0.03, 0.3, length( fwidth( c7 ) ) );
	a12 = max( ( sqrt( m_roughness ) * 6.0 ), ( c8 * 4.0 ) );
	vec3 c9 = abs( c3 );

	if ( ( ( c9.x > c9.y ) && ( c9.x > c9.z ) ) ) {


		if ( ( c3.x > 0.0 ) ) {

			a15 = 0.0;

		} else {

			a15 = 1.0;

		}

		a14 = a15;

	} else {


		if ( ( c9.y > c9.z ) ) {


			if ( ( c3.y > 0.0 ) ) {

				a17 = 2.0;

			} else {

				a17 = 3.0;

			}

			a16 = a17;

		} else {


			if ( ( c3.z > 0.0 ) ) {

				a18 = 4.0;

			} else {

				a18 = 5.0;

			}

			a16 = a18;

		}

		a14 = a16;

	}

	vec3 c10 = ( a11 - texelFetch( car_numbers, ivec2( int( int( a14 ) ), 0 ), 0 ).xyz );
	vec3 c11 = abs( c10 );

	if ( ( ( c11.x > c11.y ) && ( c11.x > c11.z ) ) ) {


		if ( ( c10.x > 0.0 ) ) {

			a19 = 0.0;

		} else {

			a19 = 1.0;

		}

		a13 = a19;

	} else {


		if ( ( c11.y > c11.z ) ) {


			if ( ( c10.y > 0.0 ) ) {

				a21 = 2.0;

			} else {

				a21 = 3.0;

			}

			a20 = a21;

		} else {


			if ( ( c10.z > 0.0 ) ) {

				a22 = 4.0;

			} else {

				a22 = 5.0;

			}

			a20 = a22;

		}

		a13 = a20;

	}

	vec3 c12 = ( a11 - texelFetch( car_numbers, ivec2( int( int( a13 ) ), 0 ), 0 ).xyz );
	a23 = textureLod( car_env, c12, 0.0 );
	vec3 c13 = abs( c3 );

	if ( ( ( c13.x > c13.y ) && ( c13.x > c13.z ) ) ) {


		if ( ( c3.x > 0.0 ) ) {

			a26 = 0.0;

		} else {

			a26 = 1.0;

		}

		a25 = a26;

	} else {


		if ( ( c13.y > c13.z ) ) {


			if ( ( c3.y > 0.0 ) ) {

				a28 = 2.0;

			} else {

				a28 = 3.0;

			}

			a27 = a28;

		} else {


			if ( ( c3.z > 0.0 ) ) {

				a29 = 4.0;

			} else {

				a29 = 5.0;

			}

			a27 = a29;

		}

		a25 = a27;

	}

	vec3 c14 = ( a11 - texelFetch( car_numbers, ivec2( int( int( a25 ) ), 1 ), 0 ).xyz );
	vec3 c15 = abs( c14 );

	if ( ( ( c15.x > c15.y ) && ( c15.x > c15.z ) ) ) {


		if ( ( c14.x > 0.0 ) ) {

			a30 = 0.0;

		} else {

			a30 = 1.0;

		}

		a24 = a30;

	} else {


		if ( ( c15.y > c15.z ) ) {


			if ( ( c14.y > 0.0 ) ) {

				a32 = 2.0;

			} else {

				a32 = 3.0;

			}

			a31 = a32;

		} else {


			if ( ( c14.z > 0.0 ) ) {

				a33 = 4.0;

			} else {

				a33 = 5.0;

			}

			a31 = a33;

		}

		a24 = a31;

	}

	vec3 c16 = ( a11 - texelFetch( car_numbers, ivec2( int( int( a24 ) ), 1 ), 0 ).xyz );
	a34 = textureLod( car_env, c16, max( a12, 1.0 ) );
	vec4 c17 = mix( vec4( vec3( 0.04, 0.04, 0.04 ), 1.0 ), ( vec4( m_color, 1.0 ) * a4 ), m_metalness );
	a35 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( vec4( ( m_emissive * vec3( m_emissiveIntensity ) ), 1.0 ) * a9 ) + ( ( min( ( vec4( min( mix( a23.xyz, a34.xyz, clamp( a12, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c8 ) ), 1.0 ) * ( c17 + ( ( ( ( vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) - c17 ) * vec4( pow( ( 1.0 - clamp( abs( dot( c7, ( - c2 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec4( ( 1.0 - m_roughness ) ) ) * vec4( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) ) + ( ( ( vec4( min( a35.xyz, 0.12 ), 1.0 ) * ( vec4( m_color, 1.0 ) * a4 ) ) * vec4( ( 1.0 - m_metalness ) ) ) * vec4( 0.9 ) ) ) * vec4( clamp( vy2, 0.0, 1.0 ) ) ) ).xyz;
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c18 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a36 = c18;
	a38 = false;

	if ( a38 ) {

		a39 = a36;
		a37 = vec2( a39.x, 1.0 - a39.y );

	} else {

		a37 = a36;

	}

	a40 = textureLod( lut, a37, 0.0 ).xy;
	vec2 dfg = a40;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn0( SpecularColor, SpecularF90, dfg );
	vec3 c19 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c20 = normalize( c19 );
	a41 = ( vec3( clamp( dot( normalView, c20 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn1( length( c19 ), 0.0, 2.0 ) ) ) );
	float c21 = clamp( dot( positionViewDirection, normalize( ( c20 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c22 = exp2( ( ( ( c21 * -5.55473 ) - 6.98316 ) * c21 ) );
	directDiffuse = ( directDiffuse + ( ( a41 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c22 ) ) ) + vec3( ( SpecularF90 * c22 ) ) ) ) ) );
	vec3 c23 = normalize( ( c20 + positionViewDirection ) );
	float c24 = clamp( dot( positionViewDirection, c23 ), 0.0, 1.0 );
	float c25 = exp2( ( ( ( c24 * -5.55473 ) - 6.98316 ) * c24 ) );
	float c26 = max( Roughness, 0.045 );
	float c27 = ( c26 * c26 );
	directSpecular = ( directSpecular + ( ( a41 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c25 ) ) ) + vec3( ( SpecularF90 * c25 ) ) ) * vec3( fn2( c27, clamp( dot( normalView, c20 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c27, clamp( dot( normalView, c23 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c28 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c29 = normalize( c28 );
	a42 = ( vec3( clamp( dot( normalView, c29 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn1( length( c28 ), 0.0, 2.0 ) ) ) );
	float c30 = clamp( dot( positionViewDirection, normalize( ( c29 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c31 = exp2( ( ( ( c30 * -5.55473 ) - 6.98316 ) * c30 ) );
	directDiffuse = ( directDiffuse + ( ( a42 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c31 ) ) ) + vec3( ( SpecularF90 * c31 ) ) ) ) ) );
	vec3 c32 = normalize( ( c29 + positionViewDirection ) );
	float c33 = clamp( dot( positionViewDirection, c32 ), 0.0, 1.0 );
	float c34 = exp2( ( ( ( c33 * -5.55473 ) - 6.98316 ) * c33 ) );
	float c35 = max( Roughness, 0.045 );
	float c36 = ( c35 * c35 );
	directSpecular = ( directSpecular + ( ( a42 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c34 ) ) ) + vec3( ( SpecularF90 * c34 ) ) ) * vec3( fn2( c36, clamp( dot( normalView, c29 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c36, clamp( dot( normalView, c32 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c37 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c38 = normalize( c37 );
	a43 = ( vec3( clamp( dot( normalView, c38 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn1( length( c37 ), 0.0, 2.0 ) ) ) );
	float c39 = clamp( dot( positionViewDirection, normalize( ( c38 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c40 = exp2( ( ( ( c39 * -5.55473 ) - 6.98316 ) * c39 ) );
	directDiffuse = ( directDiffuse + ( ( a43 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c40 ) ) ) + vec3( ( SpecularF90 * c40 ) ) ) ) ) );
	vec3 c41 = normalize( ( c38 + positionViewDirection ) );
	float c42 = clamp( dot( positionViewDirection, c41 ), 0.0, 1.0 );
	float c43 = exp2( ( ( ( c42 * -5.55473 ) - 6.98316 ) * c42 ) );
	float c44 = max( Roughness, 0.045 );
	float c45 = ( c44 * c44 );
	directSpecular = ( directSpecular + ( ( a43 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c43 ) ) ) + vec3( ( SpecularF90 * c43 ) ) ) * vec3( fn2( c45, clamp( dot( normalView, c38 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c45, clamp( dot( normalView, c41 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c46 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c47 = normalize( c46 );
	a44 = ( vec3( clamp( dot( normalView, c47 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn1( length( c46 ), 0.0, 2.0 ) ) ) );
	float c48 = clamp( dot( positionViewDirection, normalize( ( c47 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c49 = exp2( ( ( ( c48 * -5.55473 ) - 6.98316 ) * c48 ) );
	directDiffuse = ( directDiffuse + ( ( a44 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c49 ) ) ) + vec3( ( SpecularF90 * c49 ) ) ) ) ) );
	vec3 c50 = normalize( ( c47 + positionViewDirection ) );
	float c51 = clamp( dot( positionViewDirection, c50 ), 0.0, 1.0 );
	float c52 = exp2( ( ( ( c51 * -5.55473 ) - 6.98316 ) * c51 ) );
	float c53 = max( Roughness, 0.045 );
	float c54 = ( c53 * c53 );
	directSpecular = ( directSpecular + ( ( a44 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c52 ) ) ) + vec3( ( SpecularF90 * c52 ) ) ) * vec3( fn2( c54, clamp( dot( normalView, c47 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c54, clamp( dot( normalView, c50 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c55 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c56 = normalize( c55 );
	a45 = ( vec3( clamp( dot( normalView, c56 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn1( length( c55 ), 0.0, 2.0 ) ) ) );
	float c57 = clamp( dot( positionViewDirection, normalize( ( c56 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c58 = exp2( ( ( ( c57 * -5.55473 ) - 6.98316 ) * c57 ) );
	directDiffuse = ( directDiffuse + ( ( a45 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c58 ) ) ) + vec3( ( SpecularF90 * c58 ) ) ) ) ) );
	vec3 c59 = normalize( ( c56 + positionViewDirection ) );
	float c60 = clamp( dot( positionViewDirection, c59 ), 0.0, 1.0 );
	float c61 = exp2( ( ( ( c60 * -5.55473 ) - 6.98316 ) * c60 ) );
	float c62 = max( Roughness, 0.045 );
	float c63 = ( c62 * c62 );
	directSpecular = ( directSpecular + ( ( a45 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c61 ) ) ) + vec3( ( SpecularF90 * c61 ) ) ) * vec3( fn2( c63, clamp( dot( normalView, c56 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c63, clamp( dot( normalView, c59 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a46 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a46 );
	a47 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a47 );
	float c64 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c64 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c64 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c64 ) ), c64 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

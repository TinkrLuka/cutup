// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.core, cop.core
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

	float c0 = ( vy1.x * 330.0 );
	float c1 = max( fwidth( c0 ), 0.02 );
	float c2 = ( vy1.y * 95.0 );
	float c3 = max( fwidth( c2 ), 0.02 );
	vec3 c4 = ( m_color * vec3( mix( ( ( ( mix( smoothstep( ( 0.3 - c1 ), ( 0.3 + c1 ), abs( ( fract( c0 ) - 0.5 ) ) ), 0.45, smoothstep( 0.35, 0.9, c1 ) ) * 0.45 ) + 0.3 ) * 0.5 ), 1.0, mix( smoothstep( ( 0.3 - c3 ), ( 0.3 + c3 ), abs( ( fract( c2 ) - 0.5 ) ) ), 0.45, smoothstep( 0.35, 0.9, c3 ) ) ) ) );
	DiffuseColor = vec4( c4, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
	DiffuseColor.w = 1.0;
	AmbientOcclusion = clamp( vy2, 0.0, 1.0 );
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
	vec3 c7 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	NORMAL_normalView = normalViewGeometry;
	normalView = NORMAL_normalView;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c8 = reflect( c7, normalWorld );
	vec2 c9 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c10 = ( ( c8.x * c9.x ) + ( c8.z * c9.y ) );

	if ( ( c8.y > 0.0 ) ) {

		float c11 = ( v_positionWorld.y - car_s_floor );
		a0 = ( car_s_streetSize.y - c11 );

	} else {

		float c11 = ( v_positionWorld.y - car_s_floor );
		a0 = max( c11, 0.1 );

	}

	a1 = ( v_positionWorld + ( c8 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c9 ) ) * sign( c10 ) ) ), 0.3 ) / max( abs( c10 ), 0.002 ) ), ( a0 / max( abs( c8.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c12 = normalize( vy0 );
	float c13 = smoothstep( 0.03, 0.3, length( fwidth( c12 ) ) );
	a2 = max( ( sqrt( m_roughness ) * 6.0 ), ( c13 * 4.0 ) );
	vec3 c14 = abs( c8 );

	if ( ( ( c14.x > c14.y ) && ( c14.x > c14.z ) ) ) {


		if ( ( c8.x > 0.0 ) ) {

			a5 = 0.0;

		} else {

			a5 = 1.0;

		}

		a4 = a5;

	} else {


		if ( ( c14.y > c14.z ) ) {


			if ( ( c8.y > 0.0 ) ) {

				a7 = 2.0;

			} else {

				a7 = 3.0;

			}

			a6 = a7;

		} else {


			if ( ( c8.z > 0.0 ) ) {

				a8 = 4.0;

			} else {

				a8 = 5.0;

			}

			a6 = a8;

		}

		a4 = a6;

	}

	vec3 c15 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a4 ) ), 0 ), 0 ).xyz );
	vec3 c16 = abs( c15 );

	if ( ( ( c16.x > c16.y ) && ( c16.x > c16.z ) ) ) {


		if ( ( c15.x > 0.0 ) ) {

			a9 = 0.0;

		} else {

			a9 = 1.0;

		}

		a3 = a9;

	} else {


		if ( ( c16.y > c16.z ) ) {


			if ( ( c15.y > 0.0 ) ) {

				a11 = 2.0;

			} else {

				a11 = 3.0;

			}

			a10 = a11;

		} else {


			if ( ( c15.z > 0.0 ) ) {

				a12 = 4.0;

			} else {

				a12 = 5.0;

			}

			a10 = a12;

		}

		a3 = a10;

	}

	vec3 c17 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a3 ) ), 0 ), 0 ).xyz );
	a13 = textureLod( car_env, c17, 0.0 );
	vec3 c18 = abs( c8 );

	if ( ( ( c18.x > c18.y ) && ( c18.x > c18.z ) ) ) {


		if ( ( c8.x > 0.0 ) ) {

			a16 = 0.0;

		} else {

			a16 = 1.0;

		}

		a15 = a16;

	} else {


		if ( ( c18.y > c18.z ) ) {


			if ( ( c8.y > 0.0 ) ) {

				a18 = 2.0;

			} else {

				a18 = 3.0;

			}

			a17 = a18;

		} else {


			if ( ( c8.z > 0.0 ) ) {

				a19 = 4.0;

			} else {

				a19 = 5.0;

			}

			a17 = a19;

		}

		a15 = a17;

	}

	vec3 c19 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a15 ) ), 1 ), 0 ).xyz );
	vec3 c20 = abs( c19 );

	if ( ( ( c20.x > c20.y ) && ( c20.x > c20.z ) ) ) {


		if ( ( c19.x > 0.0 ) ) {

			a20 = 0.0;

		} else {

			a20 = 1.0;

		}

		a14 = a20;

	} else {


		if ( ( c20.y > c20.z ) ) {


			if ( ( c19.y > 0.0 ) ) {

				a22 = 2.0;

			} else {

				a22 = 3.0;

			}

			a21 = a22;

		} else {


			if ( ( c19.z > 0.0 ) ) {

				a23 = 4.0;

			} else {

				a23 = 5.0;

			}

			a21 = a23;

		}

		a14 = a21;

	}

	vec3 c21 = ( a1 - texelFetch( car_numbers, ivec2( int( int( a14 ) ), 1 ), 0 ).xyz );
	a24 = textureLod( car_env, c21, max( a2, 1.0 ) );
	vec3 c22 = mix( vec3( 0.04, 0.04, 0.04 ), c4, m_metalness );
	a25 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( m_emissive * vec3( m_emissiveIntensity ) ) + ( ( min( ( min( mix( a13.xyz, a24.xyz, clamp( a2, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c13 ) ) * ( c22 + ( ( ( ( vec3( 1.0, 1.0, 1.0 ) - c22 ) * vec3( pow( ( 1.0 - clamp( abs( dot( c12, ( - c7 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec3( ( 1.0 - m_roughness ) ) ) * vec3( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec3( 1.0, 1.0, 1.0 ) ) + ( ( ( min( a25.xyz, 0.12 ) * c4 ) * vec3( ( 1.0 - m_metalness ) ) ) * vec3( 0.9 ) ) ) * vec3( clamp( vy2, 0.0, 1.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c23 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a26 = c23;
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
	vec3 c24 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c25 = normalize( c24 );
	a31 = ( vec3( clamp( dot( normalView, c25 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn1( length( c24 ), 0.0, 2.0 ) ) ) );
	float c26 = clamp( dot( positionViewDirection, normalize( ( c25 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c27 = exp2( ( ( ( c26 * -5.55473 ) - 6.98316 ) * c26 ) );
	directDiffuse = ( directDiffuse + ( ( a31 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c27 ) ) ) + vec3( ( SpecularF90 * c27 ) ) ) ) ) );
	vec3 c28 = normalize( ( c25 + positionViewDirection ) );
	float c29 = clamp( dot( positionViewDirection, c28 ), 0.0, 1.0 );
	float c30 = exp2( ( ( ( c29 * -5.55473 ) - 6.98316 ) * c29 ) );
	float c31 = max( Roughness, 0.045 );
	float c32 = ( c31 * c31 );
	directSpecular = ( directSpecular + ( ( a31 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c30 ) ) ) + vec3( ( SpecularF90 * c30 ) ) ) * vec3( fn2( c32, clamp( dot( normalView, c25 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c32, clamp( dot( normalView, c28 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c33 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c34 = normalize( c33 );
	a32 = ( vec3( clamp( dot( normalView, c34 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn1( length( c33 ), 0.0, 2.0 ) ) ) );
	float c35 = clamp( dot( positionViewDirection, normalize( ( c34 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c36 = exp2( ( ( ( c35 * -5.55473 ) - 6.98316 ) * c35 ) );
	directDiffuse = ( directDiffuse + ( ( a32 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c36 ) ) ) + vec3( ( SpecularF90 * c36 ) ) ) ) ) );
	vec3 c37 = normalize( ( c34 + positionViewDirection ) );
	float c38 = clamp( dot( positionViewDirection, c37 ), 0.0, 1.0 );
	float c39 = exp2( ( ( ( c38 * -5.55473 ) - 6.98316 ) * c38 ) );
	float c40 = max( Roughness, 0.045 );
	float c41 = ( c40 * c40 );
	directSpecular = ( directSpecular + ( ( a32 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c39 ) ) ) + vec3( ( SpecularF90 * c39 ) ) ) * vec3( fn2( c41, clamp( dot( normalView, c34 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c41, clamp( dot( normalView, c37 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c42 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c43 = normalize( c42 );
	a33 = ( vec3( clamp( dot( normalView, c43 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn1( length( c42 ), 0.0, 2.0 ) ) ) );
	float c44 = clamp( dot( positionViewDirection, normalize( ( c43 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c45 = exp2( ( ( ( c44 * -5.55473 ) - 6.98316 ) * c44 ) );
	directDiffuse = ( directDiffuse + ( ( a33 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c45 ) ) ) + vec3( ( SpecularF90 * c45 ) ) ) ) ) );
	vec3 c46 = normalize( ( c43 + positionViewDirection ) );
	float c47 = clamp( dot( positionViewDirection, c46 ), 0.0, 1.0 );
	float c48 = exp2( ( ( ( c47 * -5.55473 ) - 6.98316 ) * c47 ) );
	float c49 = max( Roughness, 0.045 );
	float c50 = ( c49 * c49 );
	directSpecular = ( directSpecular + ( ( a33 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c48 ) ) ) + vec3( ( SpecularF90 * c48 ) ) ) * vec3( fn2( c50, clamp( dot( normalView, c43 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c50, clamp( dot( normalView, c46 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c51 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c52 = normalize( c51 );
	a34 = ( vec3( clamp( dot( normalView, c52 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn1( length( c51 ), 0.0, 2.0 ) ) ) );
	float c53 = clamp( dot( positionViewDirection, normalize( ( c52 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c54 = exp2( ( ( ( c53 * -5.55473 ) - 6.98316 ) * c53 ) );
	directDiffuse = ( directDiffuse + ( ( a34 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c54 ) ) ) + vec3( ( SpecularF90 * c54 ) ) ) ) ) );
	vec3 c55 = normalize( ( c52 + positionViewDirection ) );
	float c56 = clamp( dot( positionViewDirection, c55 ), 0.0, 1.0 );
	float c57 = exp2( ( ( ( c56 * -5.55473 ) - 6.98316 ) * c56 ) );
	float c58 = max( Roughness, 0.045 );
	float c59 = ( c58 * c58 );
	directSpecular = ( directSpecular + ( ( a34 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c57 ) ) ) + vec3( ( SpecularF90 * c57 ) ) ) * vec3( fn2( c59, clamp( dot( normalView, c52 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c59, clamp( dot( normalView, c55 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c60 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c61 = normalize( c60 );
	a35 = ( vec3( clamp( dot( normalView, c61 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn1( length( c60 ), 0.0, 2.0 ) ) ) );
	float c62 = clamp( dot( positionViewDirection, normalize( ( c61 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c63 = exp2( ( ( ( c62 * -5.55473 ) - 6.98316 ) * c62 ) );
	directDiffuse = ( directDiffuse + ( ( a35 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c63 ) ) ) + vec3( ( SpecularF90 * c63 ) ) ) ) ) );
	vec3 c64 = normalize( ( c61 + positionViewDirection ) );
	float c65 = clamp( dot( positionViewDirection, c64 ), 0.0, 1.0 );
	float c66 = exp2( ( ( ( c65 * -5.55473 ) - 6.98316 ) * c65 ) );
	float c67 = max( Roughness, 0.045 );
	float c68 = ( c67 * c67 );
	directSpecular = ( directSpecular + ( ( a35 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c66 ) ) ) + vec3( ( SpecularF90 * c66 ) ) ) * vec3( fn2( c68, clamp( dot( normalView, c61 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c68, clamp( dot( normalView, c64 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a36 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a36 );
	a37 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a37 );
	float c69 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c69 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c69 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c69 ) ), c69 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

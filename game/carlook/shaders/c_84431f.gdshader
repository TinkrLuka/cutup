// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.lampbowl, cop.lampbowl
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
uniform float m_opacity;
uniform float m_roughness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform vec2 repeat0;
uniform sampler2D u0 : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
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
	float Clearcoat;
	float ClearcoatRoughness;
	vec3 EmissiveColor;
	vec3 NORMAL_normalView;
	vec3 normalView;
	vec3 normalWorld;
	float a5;
	vec3 a6;
	float a7;
	float a8;
	float a9;
	float a10;
	float a11;
	float a12;
	float a13;
	float a14;
	float a15;
	float a16;
	float a17;
	vec4 a18;
	float a19;
	float a20;
	float a21;
	float a22;
	float a23;
	float a24;
	float a25;
	float a26;
	float a27;
	float a28;
	vec4 a29;
	vec4 a30;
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
	vec2 a31;
	vec2 a32;
	bool a33;
	vec2 a34;
	vec2 a35;
	vec3 totalScatteringDielectric;
	vec3 a36;
	vec3 clearcoatNormalView;
	vec3 a37;
	vec3 a38;
	vec3 a39;
	vec3 a40;
	vec3 a41;
	vec2 a42;
	vec2 a43;
	bool a44;
	vec2 a45;
	vec2 a46;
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
	Clearcoat = m_clearcoat;
	vec3 c2 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	ClearcoatRoughness = min( ( max( m_clearcoatRoughness, 0.045 ) + max( max( c2.x, c2.y ), c2.z ) ), 1.0 );
	vec3 c3 = normalize( ( v_positionWorld - CAMERA_POSITION_WORLD ) );
	NORMAL_normalView = ( normalViewGeometry * vec3( ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 ) ) );
	normalView = NORMAL_normalView;
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c4 = reflect( c3, normalWorld );
	vec2 c5 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c6 = ( ( c4.x * c5.x ) + ( c4.z * c5.y ) );

	if ( ( c4.y > 0.0 ) ) {

		float c7 = ( v_positionWorld.y - car_s_floor );
		a5 = ( car_s_streetSize.y - c7 );

	} else {

		float c7 = ( v_positionWorld.y - car_s_floor );
		a5 = max( c7, 0.1 );

	}

	a6 = ( v_positionWorld + ( c4 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c5 ) ) * sign( c6 ) ) ), 0.3 ) / max( abs( c6 ), 0.002 ) ), ( a5 / max( abs( c4.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c8 = normalize( vy0 );
	float c9 = smoothstep( 0.03, 0.3, length( fwidth( c8 ) ) );
	a7 = max( ( sqrt( m_roughness ) * 6.0 ), ( c9 * 4.0 ) );
	vec3 c10 = abs( c4 );

	if ( ( ( c10.x > c10.y ) && ( c10.x > c10.z ) ) ) {


		if ( ( c4.x > 0.0 ) ) {

			a10 = 0.0;

		} else {

			a10 = 1.0;

		}

		a9 = a10;

	} else {


		if ( ( c10.y > c10.z ) ) {


			if ( ( c4.y > 0.0 ) ) {

				a12 = 2.0;

			} else {

				a12 = 3.0;

			}

			a11 = a12;

		} else {


			if ( ( c4.z > 0.0 ) ) {

				a13 = 4.0;

			} else {

				a13 = 5.0;

			}

			a11 = a13;

		}

		a9 = a11;

	}

	vec3 c11 = ( a6 - texelFetch( car_numbers, ivec2( int( int( a9 ) ), 0 ), 0 ).xyz );
	vec3 c12 = abs( c11 );

	if ( ( ( c12.x > c12.y ) && ( c12.x > c12.z ) ) ) {


		if ( ( c11.x > 0.0 ) ) {

			a14 = 0.0;

		} else {

			a14 = 1.0;

		}

		a8 = a14;

	} else {


		if ( ( c12.y > c12.z ) ) {


			if ( ( c11.y > 0.0 ) ) {

				a16 = 2.0;

			} else {

				a16 = 3.0;

			}

			a15 = a16;

		} else {


			if ( ( c11.z > 0.0 ) ) {

				a17 = 4.0;

			} else {

				a17 = 5.0;

			}

			a15 = a17;

		}

		a8 = a15;

	}

	vec3 c13 = ( a6 - texelFetch( car_numbers, ivec2( int( int( a8 ) ), 0 ), 0 ).xyz );
	a18 = textureLod( car_env, c13, 0.0 );
	vec3 c14 = abs( c4 );

	if ( ( ( c14.x > c14.y ) && ( c14.x > c14.z ) ) ) {


		if ( ( c4.x > 0.0 ) ) {

			a21 = 0.0;

		} else {

			a21 = 1.0;

		}

		a20 = a21;

	} else {


		if ( ( c14.y > c14.z ) ) {


			if ( ( c4.y > 0.0 ) ) {

				a23 = 2.0;

			} else {

				a23 = 3.0;

			}

			a22 = a23;

		} else {


			if ( ( c4.z > 0.0 ) ) {

				a24 = 4.0;

			} else {

				a24 = 5.0;

			}

			a22 = a24;

		}

		a20 = a22;

	}

	vec3 c15 = ( a6 - texelFetch( car_numbers, ivec2( int( int( a20 ) ), 1 ), 0 ).xyz );
	vec3 c16 = abs( c15 );

	if ( ( ( c16.x > c16.y ) && ( c16.x > c16.z ) ) ) {


		if ( ( c15.x > 0.0 ) ) {

			a25 = 0.0;

		} else {

			a25 = 1.0;

		}

		a19 = a25;

	} else {


		if ( ( c16.y > c16.z ) ) {


			if ( ( c15.y > 0.0 ) ) {

				a27 = 2.0;

			} else {

				a27 = 3.0;

			}

			a26 = a27;

		} else {


			if ( ( c15.z > 0.0 ) ) {

				a28 = 4.0;

			} else {

				a28 = 5.0;

			}

			a26 = a28;

		}

		a19 = a26;

	}

	vec3 c17 = ( a6 - texelFetch( car_numbers, ivec2( int( int( a19 ) ), 1 ), 0 ).xyz );
	a29 = textureLod( car_env, c17, max( a7, 1.0 ) );
	vec4 c18 = mix( vec4( vec3( 0.04, 0.04, 0.04 ), 1.0 ), ( vec4( m_color, 1.0 ) * a4 ), m_metalness );
	a30 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( vec4( ( m_emissive * vec3( m_emissiveIntensity ) ), 1.0 ) + ( ( min( ( vec4( min( mix( a18.xyz, a29.xyz, clamp( a7, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c9 ) ), 1.0 ) * ( c18 + ( ( ( ( vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) - c18 ) * vec4( pow( ( 1.0 - clamp( abs( dot( c8, ( - c3 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec4( ( 1.0 - m_roughness ) ) ) * vec4( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) ) + ( ( ( vec4( min( a30.xyz, 0.12 ), 1.0 ) * ( vec4( m_color, 1.0 ) * a4 ) ) * vec4( ( 1.0 - m_metalness ) ) ) * vec4( 0.9 ) ) ) * vec4( clamp( vy2, 0.0, 1.0 ) ) ) ).xyz;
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
	vec2 c19 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a31 = c19;
	a33 = false;

	if ( a33 ) {

		a34 = a31;
		a32 = vec2( a34.x, 1.0 - a34.y );

	} else {

		a32 = a31;

	}

	a35 = textureLod( lut, a32, 0.0 ).xy;
	vec2 dfg = a35;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn0( SpecularColor, SpecularF90, dfg );
	vec3 c20 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c21 = normalize( c20 );
	vec3 c22 = ( car_lamp_light0 * vec3( fn1( length( c20 ), 0.0, 2.0 ) ) );
	a36 = ( vec3( clamp( dot( normalView, c21 ), 0.0, 1.0 ) ) * c22 );
	clearcoatNormalView = NORMAL_normalView;
	vec3 c23 = normalize( ( c21 + positionViewDirection ) );
	float c24 = clamp( dot( positionViewDirection, c23 ), 0.0, 1.0 );
	float c25 = exp2( ( ( ( c24 * -5.55473 ) - 6.98316 ) * c24 ) );
	float c26 = max( ClearcoatRoughness, 0.045 );
	float c27 = ( c26 * c26 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c21 ), 0.0, 1.0 ) ) * c22 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c25 ) ) ) + vec3( ( 1.0 * c25 ) ) ) * vec3( fn2( c27, clamp( dot( clearcoatNormalView, c21 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c27, clamp( dot( clearcoatNormalView, c23 ), 0.0, 1.0 ) ) ) ) ) );
	float c28 = clamp( dot( positionViewDirection, normalize( ( c21 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c29 = exp2( ( ( ( c28 * -5.55473 ) - 6.98316 ) * c28 ) );
	directDiffuse = ( directDiffuse + ( ( a36 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c29 ) ) ) + vec3( ( SpecularF90 * c29 ) ) ) ) ) );
	vec3 c30 = normalize( ( c21 + positionViewDirection ) );
	float c31 = clamp( dot( positionViewDirection, c30 ), 0.0, 1.0 );
	float c32 = exp2( ( ( ( c31 * -5.55473 ) - 6.98316 ) * c31 ) );
	float c33 = max( Roughness, 0.045 );
	float c34 = ( c33 * c33 );
	directSpecular = ( directSpecular + ( ( a36 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c32 ) ) ) + vec3( ( SpecularF90 * c32 ) ) ) * vec3( fn2( c34, clamp( dot( normalView, c21 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c34, clamp( dot( normalView, c30 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c35 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c36 = normalize( c35 );
	vec3 c37 = ( car_lamp_light1 * vec3( fn1( length( c35 ), 0.0, 2.0 ) ) );
	a37 = ( vec3( clamp( dot( normalView, c36 ), 0.0, 1.0 ) ) * c37 );
	vec3 c38 = normalize( ( c36 + positionViewDirection ) );
	float c39 = clamp( dot( positionViewDirection, c38 ), 0.0, 1.0 );
	float c40 = exp2( ( ( ( c39 * -5.55473 ) - 6.98316 ) * c39 ) );
	float c41 = max( ClearcoatRoughness, 0.045 );
	float c42 = ( c41 * c41 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c36 ), 0.0, 1.0 ) ) * c37 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c40 ) ) ) + vec3( ( 1.0 * c40 ) ) ) * vec3( fn2( c42, clamp( dot( clearcoatNormalView, c36 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c42, clamp( dot( clearcoatNormalView, c38 ), 0.0, 1.0 ) ) ) ) ) );
	float c43 = clamp( dot( positionViewDirection, normalize( ( c36 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c44 = exp2( ( ( ( c43 * -5.55473 ) - 6.98316 ) * c43 ) );
	directDiffuse = ( directDiffuse + ( ( a37 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c44 ) ) ) + vec3( ( SpecularF90 * c44 ) ) ) ) ) );
	vec3 c45 = normalize( ( c36 + positionViewDirection ) );
	float c46 = clamp( dot( positionViewDirection, c45 ), 0.0, 1.0 );
	float c47 = exp2( ( ( ( c46 * -5.55473 ) - 6.98316 ) * c46 ) );
	float c48 = max( Roughness, 0.045 );
	float c49 = ( c48 * c48 );
	directSpecular = ( directSpecular + ( ( a37 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c47 ) ) ) + vec3( ( SpecularF90 * c47 ) ) ) * vec3( fn2( c49, clamp( dot( normalView, c36 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c49, clamp( dot( normalView, c45 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c50 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c51 = normalize( c50 );
	vec3 c52 = ( car_lamp_light2 * vec3( fn1( length( c50 ), 0.0, 2.0 ) ) );
	a38 = ( vec3( clamp( dot( normalView, c51 ), 0.0, 1.0 ) ) * c52 );
	vec3 c53 = normalize( ( c51 + positionViewDirection ) );
	float c54 = clamp( dot( positionViewDirection, c53 ), 0.0, 1.0 );
	float c55 = exp2( ( ( ( c54 * -5.55473 ) - 6.98316 ) * c54 ) );
	float c56 = max( ClearcoatRoughness, 0.045 );
	float c57 = ( c56 * c56 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c51 ), 0.0, 1.0 ) ) * c52 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c55 ) ) ) + vec3( ( 1.0 * c55 ) ) ) * vec3( fn2( c57, clamp( dot( clearcoatNormalView, c51 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c57, clamp( dot( clearcoatNormalView, c53 ), 0.0, 1.0 ) ) ) ) ) );
	float c58 = clamp( dot( positionViewDirection, normalize( ( c51 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c59 = exp2( ( ( ( c58 * -5.55473 ) - 6.98316 ) * c58 ) );
	directDiffuse = ( directDiffuse + ( ( a38 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c59 ) ) ) + vec3( ( SpecularF90 * c59 ) ) ) ) ) );
	vec3 c60 = normalize( ( c51 + positionViewDirection ) );
	float c61 = clamp( dot( positionViewDirection, c60 ), 0.0, 1.0 );
	float c62 = exp2( ( ( ( c61 * -5.55473 ) - 6.98316 ) * c61 ) );
	float c63 = max( Roughness, 0.045 );
	float c64 = ( c63 * c63 );
	directSpecular = ( directSpecular + ( ( a38 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c62 ) ) ) + vec3( ( SpecularF90 * c62 ) ) ) * vec3( fn2( c64, clamp( dot( normalView, c51 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c64, clamp( dot( normalView, c60 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c65 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c66 = normalize( c65 );
	vec3 c67 = ( car_lamp_light3 * vec3( fn1( length( c65 ), 0.0, 2.0 ) ) );
	a39 = ( vec3( clamp( dot( normalView, c66 ), 0.0, 1.0 ) ) * c67 );
	vec3 c68 = normalize( ( c66 + positionViewDirection ) );
	float c69 = clamp( dot( positionViewDirection, c68 ), 0.0, 1.0 );
	float c70 = exp2( ( ( ( c69 * -5.55473 ) - 6.98316 ) * c69 ) );
	float c71 = max( ClearcoatRoughness, 0.045 );
	float c72 = ( c71 * c71 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c66 ), 0.0, 1.0 ) ) * c67 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c70 ) ) ) + vec3( ( 1.0 * c70 ) ) ) * vec3( fn2( c72, clamp( dot( clearcoatNormalView, c66 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c72, clamp( dot( clearcoatNormalView, c68 ), 0.0, 1.0 ) ) ) ) ) );
	float c73 = clamp( dot( positionViewDirection, normalize( ( c66 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c74 = exp2( ( ( ( c73 * -5.55473 ) - 6.98316 ) * c73 ) );
	directDiffuse = ( directDiffuse + ( ( a39 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c74 ) ) ) + vec3( ( SpecularF90 * c74 ) ) ) ) ) );
	vec3 c75 = normalize( ( c66 + positionViewDirection ) );
	float c76 = clamp( dot( positionViewDirection, c75 ), 0.0, 1.0 );
	float c77 = exp2( ( ( ( c76 * -5.55473 ) - 6.98316 ) * c76 ) );
	float c78 = max( Roughness, 0.045 );
	float c79 = ( c78 * c78 );
	directSpecular = ( directSpecular + ( ( a39 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c77 ) ) ) + vec3( ( SpecularF90 * c77 ) ) ) * vec3( fn2( c79, clamp( dot( normalView, c66 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c79, clamp( dot( normalView, c75 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c80 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c81 = normalize( c80 );
	vec3 c82 = ( car_lamp_light4 * vec3( fn1( length( c80 ), 0.0, 2.0 ) ) );
	a40 = ( vec3( clamp( dot( normalView, c81 ), 0.0, 1.0 ) ) * c82 );
	vec3 c83 = normalize( ( c81 + positionViewDirection ) );
	float c84 = clamp( dot( positionViewDirection, c83 ), 0.0, 1.0 );
	float c85 = exp2( ( ( ( c84 * -5.55473 ) - 6.98316 ) * c84 ) );
	float c86 = max( ClearcoatRoughness, 0.045 );
	float c87 = ( c86 * c86 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c81 ), 0.0, 1.0 ) ) * c82 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c85 ) ) ) + vec3( ( 1.0 * c85 ) ) ) * vec3( fn2( c87, clamp( dot( clearcoatNormalView, c81 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c87, clamp( dot( clearcoatNormalView, c83 ), 0.0, 1.0 ) ) ) ) ) );
	float c88 = clamp( dot( positionViewDirection, normalize( ( c81 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c89 = exp2( ( ( ( c88 * -5.55473 ) - 6.98316 ) * c88 ) );
	directDiffuse = ( directDiffuse + ( ( a40 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c89 ) ) ) + vec3( ( SpecularF90 * c89 ) ) ) ) ) );
	vec3 c90 = normalize( ( c81 + positionViewDirection ) );
	float c91 = clamp( dot( positionViewDirection, c90 ), 0.0, 1.0 );
	float c92 = exp2( ( ( ( c91 * -5.55473 ) - 6.98316 ) * c91 ) );
	float c93 = max( Roughness, 0.045 );
	float c94 = ( c93 * c93 );
	directSpecular = ( directSpecular + ( ( a40 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c92 ) ) ) + vec3( ( SpecularF90 * c92 ) ) ) * vec3( fn2( c94, clamp( dot( normalView, c81 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c94, clamp( dot( normalView, c90 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a41 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a41 );
	vec2 c95 = vec2( ClearcoatRoughness, clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) );
	a42 = c95;
	a44 = false;

	if ( a44 ) {

		a45 = a42;
		a43 = vec2( a45.x, 1.0 - a45.y );

	} else {

		a43 = a42;

	}

	a46 = textureLod( lut, a43, 0.0 ).xy;
	clearcoatSpecularIndirect = ( clearcoatSpecularIndirect + ( clearcoatRadiance * ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( a46.x ) ) + vec3( ( 1.0 * a46.y ) ) ) ) );
	a47 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a47 );
	clearcoatSpecularIndirect = ( clearcoatSpecularIndirect * vec3( clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( ClearcoatRoughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 ) ) );
	float c96 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c96 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c96 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c96 ) ), c96 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	float c97 = clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 );
	float c98 = exp2( ( ( ( c97 * -5.55473 ) - 6.98316 ) * c97 ) );
	outgoingLight = ( ( outgoingLight * ( vec3( 1.0 ) - ( vec3( Clearcoat ) * ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c98 ) ) ) + vec3( ( 1.0 * c98 ) ) ) ) ) ) + ( ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * vec3( Clearcoat ) ) );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

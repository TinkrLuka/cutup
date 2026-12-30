// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.dashcarbon, cop.dashcarbon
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
uniform sampler2D u1 : filter_linear_mipmap_anisotropic, repeat_enable;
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
	float a5;
	vec3 tangentViewFrame;
	vec3 NORMAL_tangentView;
	vec3 bitangentViewFrame;
	vec3 NORMAL_bitangentView;
	mat3 NORMAL_TBNViewMatrix;
	vec2 a6;
	vec2 a7;
	bool a8;
	vec2 a9;
	vec4 a10;
	vec3 normalView;
	vec3 normalWorld;
	float a11;
	vec3 a12;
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
	float a23;
	vec4 a24;
	float a25;
	float a26;
	float a27;
	float a28;
	float a29;
	float a30;
	float a31;
	float a32;
	float a33;
	float a34;
	vec4 a35;
	vec4 a36;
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
	vec2 a37;
	vec2 a38;
	bool a39;
	vec2 a40;
	vec2 a41;
	vec3 totalScatteringDielectric;
	vec3 a42;
	vec3 clearcoatNormalView;
	vec3 a43;
	vec3 a44;
	vec3 a45;
	vec3 a46;
	vec3 a47;
	vec2 a48;
	vec2 a49;
	bool a50;
	vec2 a51;
	vec2 a52;
	vec3 a53;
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
	float c4 = ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 );
	NORMAL_normalView = ( normalViewGeometry * vec3( c4 ) );
	vec3 c5 = cross( car_dy( v_positionView ), NORMAL_normalView );
	vec2 c6 = dFdx( vy1 );
	vec3 c7 = cross( NORMAL_normalView, dFdx( v_positionView ) );
	vec2 c8 = car_dy( vy1 );
	vec3 c9 = ( ( c5 * vec3( c6.x ) ) + ( c7 * vec3( c8.x ) ) );
	vec3 c10 = ( ( c5 * vec3( c6.y ) ) + ( c7 * vec3( c8.y ) ) );
	float c11 = max( dot( c9, c9 ), dot( c10, c10 ) );

	if ( ( c11 == 0.0 ) ) {

		a5 = 0.0;

	} else {

		a5 = inversesqrt( c11 );

	}

	tangentViewFrame = ( c9 * vec3( a5 ) );
	NORMAL_tangentView = ( tangentViewFrame * vec3( c4 ) );
	bitangentViewFrame = ( c10 * vec3( a5 ) );
	NORMAL_bitangentView = ( bitangentViewFrame * vec3( c4 ) );
	NORMAL_TBNViewMatrix = mat3( NORMAL_tangentView, NORMAL_bitangentView, NORMAL_normalView );
	a6 = ( vy1 * repeat1 );
	a8 = false;

	if ( a8 ) {

		a9 = a6;
		a7 = vec2( a9.x, 1.0 - a9.y );

	} else {

		a7 = a6;

	}

	a10 = texture( u1, a7 );
	vec4 c12 = ( ( a10 * vec4( 2.0 ) ) - vec4( 1.0 ) );
	normalView = normalize( ( NORMAL_TBNViewMatrix * vec3( ( c12.xy * m_normalScale ), c12.z ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c13 = reflect( c3, normalWorld );
	vec2 c14 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c15 = ( ( c13.x * c14.x ) + ( c13.z * c14.y ) );

	if ( ( c13.y > 0.0 ) ) {

		float c16 = ( v_positionWorld.y - car_s_floor );
		a11 = ( car_s_streetSize.y - c16 );

	} else {

		float c16 = ( v_positionWorld.y - car_s_floor );
		a11 = max( c16, 0.1 );

	}

	a12 = ( v_positionWorld + ( c13 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c14 ) ) * sign( c15 ) ) ), 0.3 ) / max( abs( c15 ), 0.002 ) ), ( a11 / max( abs( c13.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c17 = normalize( vy0 );
	float c18 = smoothstep( 0.03, 0.3, length( fwidth( c17 ) ) );
	a13 = max( ( sqrt( m_roughness ) * 6.0 ), ( c18 * 4.0 ) );
	vec3 c19 = abs( c13 );

	if ( ( ( c19.x > c19.y ) && ( c19.x > c19.z ) ) ) {


		if ( ( c13.x > 0.0 ) ) {

			a16 = 0.0;

		} else {

			a16 = 1.0;

		}

		a15 = a16;

	} else {


		if ( ( c19.y > c19.z ) ) {


			if ( ( c13.y > 0.0 ) ) {

				a18 = 2.0;

			} else {

				a18 = 3.0;

			}

			a17 = a18;

		} else {


			if ( ( c13.z > 0.0 ) ) {

				a19 = 4.0;

			} else {

				a19 = 5.0;

			}

			a17 = a19;

		}

		a15 = a17;

	}

	vec3 c20 = ( a12 - texelFetch( car_numbers, ivec2( int( int( a15 ) ), 0 ), 0 ).xyz );
	vec3 c21 = abs( c20 );

	if ( ( ( c21.x > c21.y ) && ( c21.x > c21.z ) ) ) {


		if ( ( c20.x > 0.0 ) ) {

			a20 = 0.0;

		} else {

			a20 = 1.0;

		}

		a14 = a20;

	} else {


		if ( ( c21.y > c21.z ) ) {


			if ( ( c20.y > 0.0 ) ) {

				a22 = 2.0;

			} else {

				a22 = 3.0;

			}

			a21 = a22;

		} else {


			if ( ( c20.z > 0.0 ) ) {

				a23 = 4.0;

			} else {

				a23 = 5.0;

			}

			a21 = a23;

		}

		a14 = a21;

	}

	vec3 c22 = ( a12 - texelFetch( car_numbers, ivec2( int( int( a14 ) ), 0 ), 0 ).xyz );
	a24 = textureLod( car_env, c22, 0.0 );
	vec3 c23 = abs( c13 );

	if ( ( ( c23.x > c23.y ) && ( c23.x > c23.z ) ) ) {


		if ( ( c13.x > 0.0 ) ) {

			a27 = 0.0;

		} else {

			a27 = 1.0;

		}

		a26 = a27;

	} else {


		if ( ( c23.y > c23.z ) ) {


			if ( ( c13.y > 0.0 ) ) {

				a29 = 2.0;

			} else {

				a29 = 3.0;

			}

			a28 = a29;

		} else {


			if ( ( c13.z > 0.0 ) ) {

				a30 = 4.0;

			} else {

				a30 = 5.0;

			}

			a28 = a30;

		}

		a26 = a28;

	}

	vec3 c24 = ( a12 - texelFetch( car_numbers, ivec2( int( int( a26 ) ), 1 ), 0 ).xyz );
	vec3 c25 = abs( c24 );

	if ( ( ( c25.x > c25.y ) && ( c25.x > c25.z ) ) ) {


		if ( ( c24.x > 0.0 ) ) {

			a31 = 0.0;

		} else {

			a31 = 1.0;

		}

		a25 = a31;

	} else {


		if ( ( c25.y > c25.z ) ) {


			if ( ( c24.y > 0.0 ) ) {

				a33 = 2.0;

			} else {

				a33 = 3.0;

			}

			a32 = a33;

		} else {


			if ( ( c24.z > 0.0 ) ) {

				a34 = 4.0;

			} else {

				a34 = 5.0;

			}

			a32 = a34;

		}

		a25 = a32;

	}

	vec3 c26 = ( a12 - texelFetch( car_numbers, ivec2( int( int( a25 ) ), 1 ), 0 ).xyz );
	a35 = textureLod( car_env, c26, max( a13, 1.0 ) );
	vec4 c27 = mix( vec4( vec3( 0.04, 0.04, 0.04 ), 1.0 ), ( vec4( m_color, 1.0 ) * a4 ), m_metalness );
	a36 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( vec4( ( m_emissive * vec3( m_emissiveIntensity ) ), 1.0 ) + ( ( min( ( vec4( min( mix( a24.xyz, a35.xyz, clamp( a13, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c18 ) ), 1.0 ) * ( c27 + ( ( ( ( vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) - c27 ) * vec4( pow( ( 1.0 - clamp( abs( dot( c17, ( - c3 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec4( ( 1.0 - m_roughness ) ) ) * vec4( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec4( vec3( 1.0, 1.0, 1.0 ), 1.0 ) ) + ( ( ( vec4( min( a36.xyz, 0.12 ), 1.0 ) * ( vec4( m_color, 1.0 ) * a4 ) ) * vec4( ( 1.0 - m_metalness ) ) ) * vec4( 0.9 ) ) ) * vec4( clamp( vy2, 0.0, 1.0 ) ) ) ).xyz;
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
	vec2 c28 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a37 = c28;
	a39 = false;

	if ( a39 ) {

		a40 = a37;
		a38 = vec2( a40.x, 1.0 - a40.y );

	} else {

		a38 = a37;

	}

	a41 = textureLod( lut, a38, 0.0 ).xy;
	vec2 dfg = a41;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn0( SpecularColor, SpecularF90, dfg );
	vec3 c29 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c30 = normalize( c29 );
	vec3 c31 = ( car_lamp_light0 * vec3( fn1( length( c29 ), 0.0, 2.0 ) ) );
	a42 = ( vec3( clamp( dot( normalView, c30 ), 0.0, 1.0 ) ) * c31 );
	clearcoatNormalView = NORMAL_normalView;
	vec3 c32 = normalize( ( c30 + positionViewDirection ) );
	float c33 = clamp( dot( positionViewDirection, c32 ), 0.0, 1.0 );
	float c34 = exp2( ( ( ( c33 * -5.55473 ) - 6.98316 ) * c33 ) );
	float c35 = max( ClearcoatRoughness, 0.045 );
	float c36 = ( c35 * c35 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c30 ), 0.0, 1.0 ) ) * c31 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c34 ) ) ) + vec3( ( 1.0 * c34 ) ) ) * vec3( fn2( c36, clamp( dot( clearcoatNormalView, c30 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c36, clamp( dot( clearcoatNormalView, c32 ), 0.0, 1.0 ) ) ) ) ) );
	float c37 = clamp( dot( positionViewDirection, normalize( ( c30 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c38 = exp2( ( ( ( c37 * -5.55473 ) - 6.98316 ) * c37 ) );
	directDiffuse = ( directDiffuse + ( ( a42 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c38 ) ) ) + vec3( ( SpecularF90 * c38 ) ) ) ) ) );
	vec3 c39 = normalize( ( c30 + positionViewDirection ) );
	float c40 = clamp( dot( positionViewDirection, c39 ), 0.0, 1.0 );
	float c41 = exp2( ( ( ( c40 * -5.55473 ) - 6.98316 ) * c40 ) );
	float c42 = max( Roughness, 0.045 );
	float c43 = ( c42 * c42 );
	directSpecular = ( directSpecular + ( ( a42 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c41 ) ) ) + vec3( ( SpecularF90 * c41 ) ) ) * vec3( fn2( c43, clamp( dot( normalView, c30 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c43, clamp( dot( normalView, c39 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c44 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c45 = normalize( c44 );
	vec3 c46 = ( car_lamp_light1 * vec3( fn1( length( c44 ), 0.0, 2.0 ) ) );
	a43 = ( vec3( clamp( dot( normalView, c45 ), 0.0, 1.0 ) ) * c46 );
	vec3 c47 = normalize( ( c45 + positionViewDirection ) );
	float c48 = clamp( dot( positionViewDirection, c47 ), 0.0, 1.0 );
	float c49 = exp2( ( ( ( c48 * -5.55473 ) - 6.98316 ) * c48 ) );
	float c50 = max( ClearcoatRoughness, 0.045 );
	float c51 = ( c50 * c50 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c45 ), 0.0, 1.0 ) ) * c46 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c49 ) ) ) + vec3( ( 1.0 * c49 ) ) ) * vec3( fn2( c51, clamp( dot( clearcoatNormalView, c45 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c51, clamp( dot( clearcoatNormalView, c47 ), 0.0, 1.0 ) ) ) ) ) );
	float c52 = clamp( dot( positionViewDirection, normalize( ( c45 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c53 = exp2( ( ( ( c52 * -5.55473 ) - 6.98316 ) * c52 ) );
	directDiffuse = ( directDiffuse + ( ( a43 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c53 ) ) ) + vec3( ( SpecularF90 * c53 ) ) ) ) ) );
	vec3 c54 = normalize( ( c45 + positionViewDirection ) );
	float c55 = clamp( dot( positionViewDirection, c54 ), 0.0, 1.0 );
	float c56 = exp2( ( ( ( c55 * -5.55473 ) - 6.98316 ) * c55 ) );
	float c57 = max( Roughness, 0.045 );
	float c58 = ( c57 * c57 );
	directSpecular = ( directSpecular + ( ( a43 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c56 ) ) ) + vec3( ( SpecularF90 * c56 ) ) ) * vec3( fn2( c58, clamp( dot( normalView, c45 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c58, clamp( dot( normalView, c54 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c59 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c60 = normalize( c59 );
	vec3 c61 = ( car_lamp_light2 * vec3( fn1( length( c59 ), 0.0, 2.0 ) ) );
	a44 = ( vec3( clamp( dot( normalView, c60 ), 0.0, 1.0 ) ) * c61 );
	vec3 c62 = normalize( ( c60 + positionViewDirection ) );
	float c63 = clamp( dot( positionViewDirection, c62 ), 0.0, 1.0 );
	float c64 = exp2( ( ( ( c63 * -5.55473 ) - 6.98316 ) * c63 ) );
	float c65 = max( ClearcoatRoughness, 0.045 );
	float c66 = ( c65 * c65 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c60 ), 0.0, 1.0 ) ) * c61 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c64 ) ) ) + vec3( ( 1.0 * c64 ) ) ) * vec3( fn2( c66, clamp( dot( clearcoatNormalView, c60 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c66, clamp( dot( clearcoatNormalView, c62 ), 0.0, 1.0 ) ) ) ) ) );
	float c67 = clamp( dot( positionViewDirection, normalize( ( c60 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c68 = exp2( ( ( ( c67 * -5.55473 ) - 6.98316 ) * c67 ) );
	directDiffuse = ( directDiffuse + ( ( a44 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c68 ) ) ) + vec3( ( SpecularF90 * c68 ) ) ) ) ) );
	vec3 c69 = normalize( ( c60 + positionViewDirection ) );
	float c70 = clamp( dot( positionViewDirection, c69 ), 0.0, 1.0 );
	float c71 = exp2( ( ( ( c70 * -5.55473 ) - 6.98316 ) * c70 ) );
	float c72 = max( Roughness, 0.045 );
	float c73 = ( c72 * c72 );
	directSpecular = ( directSpecular + ( ( a44 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c71 ) ) ) + vec3( ( SpecularF90 * c71 ) ) ) * vec3( fn2( c73, clamp( dot( normalView, c60 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c73, clamp( dot( normalView, c69 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c74 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c75 = normalize( c74 );
	vec3 c76 = ( car_lamp_light3 * vec3( fn1( length( c74 ), 0.0, 2.0 ) ) );
	a45 = ( vec3( clamp( dot( normalView, c75 ), 0.0, 1.0 ) ) * c76 );
	vec3 c77 = normalize( ( c75 + positionViewDirection ) );
	float c78 = clamp( dot( positionViewDirection, c77 ), 0.0, 1.0 );
	float c79 = exp2( ( ( ( c78 * -5.55473 ) - 6.98316 ) * c78 ) );
	float c80 = max( ClearcoatRoughness, 0.045 );
	float c81 = ( c80 * c80 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c75 ), 0.0, 1.0 ) ) * c76 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c79 ) ) ) + vec3( ( 1.0 * c79 ) ) ) * vec3( fn2( c81, clamp( dot( clearcoatNormalView, c75 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c81, clamp( dot( clearcoatNormalView, c77 ), 0.0, 1.0 ) ) ) ) ) );
	float c82 = clamp( dot( positionViewDirection, normalize( ( c75 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c83 = exp2( ( ( ( c82 * -5.55473 ) - 6.98316 ) * c82 ) );
	directDiffuse = ( directDiffuse + ( ( a45 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c83 ) ) ) + vec3( ( SpecularF90 * c83 ) ) ) ) ) );
	vec3 c84 = normalize( ( c75 + positionViewDirection ) );
	float c85 = clamp( dot( positionViewDirection, c84 ), 0.0, 1.0 );
	float c86 = exp2( ( ( ( c85 * -5.55473 ) - 6.98316 ) * c85 ) );
	float c87 = max( Roughness, 0.045 );
	float c88 = ( c87 * c87 );
	directSpecular = ( directSpecular + ( ( a45 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c86 ) ) ) + vec3( ( SpecularF90 * c86 ) ) ) * vec3( fn2( c88, clamp( dot( normalView, c75 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c88, clamp( dot( normalView, c84 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c89 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c90 = normalize( c89 );
	vec3 c91 = ( car_lamp_light4 * vec3( fn1( length( c89 ), 0.0, 2.0 ) ) );
	a46 = ( vec3( clamp( dot( normalView, c90 ), 0.0, 1.0 ) ) * c91 );
	vec3 c92 = normalize( ( c90 + positionViewDirection ) );
	float c93 = clamp( dot( positionViewDirection, c92 ), 0.0, 1.0 );
	float c94 = exp2( ( ( ( c93 * -5.55473 ) - 6.98316 ) * c93 ) );
	float c95 = max( ClearcoatRoughness, 0.045 );
	float c96 = ( c95 * c95 );
	clearcoatSpecularDirect = ( clearcoatSpecularDirect + ( ( vec3( clamp( dot( clearcoatNormalView, c90 ), 0.0, 1.0 ) ) * c91 ) * ( ( ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c94 ) ) ) + vec3( ( 1.0 * c94 ) ) ) * vec3( fn2( c96, clamp( dot( clearcoatNormalView, c90 ), 0.0, 1.0 ), clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c96, clamp( dot( clearcoatNormalView, c92 ), 0.0, 1.0 ) ) ) ) ) );
	float c97 = clamp( dot( positionViewDirection, normalize( ( c90 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c98 = exp2( ( ( ( c97 * -5.55473 ) - 6.98316 ) * c97 ) );
	directDiffuse = ( directDiffuse + ( ( a46 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c98 ) ) ) + vec3( ( SpecularF90 * c98 ) ) ) ) ) );
	vec3 c99 = normalize( ( c90 + positionViewDirection ) );
	float c100 = clamp( dot( positionViewDirection, c99 ), 0.0, 1.0 );
	float c101 = exp2( ( ( ( c100 * -5.55473 ) - 6.98316 ) * c100 ) );
	float c102 = max( Roughness, 0.045 );
	float c103 = ( c102 * c102 );
	directSpecular = ( directSpecular + ( ( a46 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c101 ) ) ) + vec3( ( SpecularF90 * c101 ) ) ) * vec3( fn2( c103, clamp( dot( normalView, c90 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c103, clamp( dot( normalView, c99 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a47 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a47 );
	vec2 c104 = vec2( ClearcoatRoughness, clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) );
	a48 = c104;
	a50 = false;

	if ( a50 ) {

		a51 = a48;
		a49 = vec2( a51.x, 1.0 - a51.y );

	} else {

		a49 = a48;

	}

	a52 = textureLod( lut, a49, 0.0 ).xy;
	clearcoatSpecularIndirect = ( clearcoatSpecularIndirect + ( clearcoatRadiance * ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( a52.x ) ) + vec3( ( 1.0 * a52.y ) ) ) ) );
	a53 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a53 );
	clearcoatSpecularIndirect = ( clearcoatSpecularIndirect * vec3( clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( ClearcoatRoughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 ) ) );
	float c105 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c105 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c105 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c105 ) ), c105 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	float c106 = clamp( dot( clearcoatNormalView, positionViewDirection ), 0.0, 1.0 );
	float c107 = exp2( ( ( ( c106 * -5.55473 ) - 6.98316 ) * c106 ) );
	outgoingLight = ( ( outgoingLight * ( vec3( 1.0 ) - ( vec3( Clearcoat ) * ( ( vec3( 0.04, 0.04, 0.04 ) * vec3( ( 1.0 - c107 ) ) ) + vec3( ( 1.0 * c107 ) ) ) ) ) ) + ( ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * vec3( Clearcoat ) ) );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

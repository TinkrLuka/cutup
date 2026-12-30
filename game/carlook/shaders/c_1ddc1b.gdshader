// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.carpet, rx7.fabric, rx7.fabric2, cop.carpet, cop.fabric, cop.fabric2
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
uniform sampler2D u0 : filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 v_positionView;
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionWorld;
varying vec3 vy0;
varying float vy1;
varying vec2 vy2;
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

	vy1 = CUSTOM0.x;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	positionLocal = position;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	vy2 = UV;
	vy0 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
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
	float a0;
	vec3 tangentViewFrame;
	vec3 NORMAL_tangentView;
	vec3 bitangentViewFrame;
	vec3 NORMAL_bitangentView;
	mat3 NORMAL_TBNViewMatrix;
	vec2 a1;
	vec2 a2;
	bool a3;
	vec2 a4;
	vec4 a5;
	vec3 normalView;
	vec3 normalWorld;
	float a6;
	vec3 a7;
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
	float a18;
	vec4 a19;
	float a20;
	float a21;
	float a22;
	float a23;
	float a24;
	float a25;
	float a26;
	float a27;
	float a28;
	float a29;
	vec4 a30;
	vec4 a31;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	vec3 radiance;
	vec3 irradiance;
	float ambientOcclusion;
	vec3 positionViewDirection;
	vec2 a32;
	vec2 a33;
	bool a34;
	vec2 a35;
	vec2 a36;
	vec3 totalScatteringDielectric;
	vec3 a37;
	vec3 a38;
	vec3 a39;
	vec3 a40;
	vec3 a41;
	vec3 a42;
	vec3 a43;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	DiffuseColor = vec4( m_color, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
	DiffuseColor.w = 1.0;
	AmbientOcclusion = clamp( vy1, 0.0, 1.0 );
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
	float c3 = ( ( float( FRONT_FACING ) * 2.0 ) - 1.0 );
	NORMAL_normalView = ( normalViewGeometry * vec3( c3 ) );
	vec3 c4 = cross( car_dy( v_positionView ), NORMAL_normalView );
	vec2 c5 = dFdx( vy2 );
	vec3 c6 = cross( NORMAL_normalView, dFdx( v_positionView ) );
	vec2 c7 = car_dy( vy2 );
	vec3 c8 = ( ( c4 * vec3( c5.x ) ) + ( c6 * vec3( c7.x ) ) );
	vec3 c9 = ( ( c4 * vec3( c5.y ) ) + ( c6 * vec3( c7.y ) ) );
	float c10 = max( dot( c8, c8 ), dot( c9, c9 ) );

	if ( ( c10 == 0.0 ) ) {

		a0 = 0.0;

	} else {

		a0 = inversesqrt( c10 );

	}

	tangentViewFrame = ( c8 * vec3( a0 ) );
	NORMAL_tangentView = ( tangentViewFrame * vec3( c3 ) );
	bitangentViewFrame = ( c9 * vec3( a0 ) );
	NORMAL_bitangentView = ( bitangentViewFrame * vec3( c3 ) );
	NORMAL_TBNViewMatrix = mat3( NORMAL_tangentView, NORMAL_bitangentView, NORMAL_normalView );
	a1 = ( vy2 * repeat0 );
	a3 = false;

	if ( a3 ) {

		a4 = a1;
		a2 = vec2( a4.x, 1.0 - a4.y );

	} else {

		a2 = a1;

	}

	a5 = texture( u0, a2 );
	vec4 c11 = ( ( a5 * vec4( 2.0 ) ) - vec4( 1.0 ) );
	normalView = normalize( ( NORMAL_TBNViewMatrix * vec3( ( c11.xy * m_normalScale ), c11.z ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c12 = reflect( c2, normalWorld );
	vec2 c13 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c14 = ( ( c12.x * c13.x ) + ( c12.z * c13.y ) );

	if ( ( c12.y > 0.0 ) ) {

		float c15 = ( v_positionWorld.y - car_s_floor );
		a6 = ( car_s_streetSize.y - c15 );

	} else {

		float c15 = ( v_positionWorld.y - car_s_floor );
		a6 = max( c15, 0.1 );

	}

	a7 = ( v_positionWorld + ( c12 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c13 ) ) * sign( c14 ) ) ), 0.3 ) / max( abs( c14 ), 0.002 ) ), ( a6 / max( abs( c12.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c16 = normalize( vy0 );
	float c17 = smoothstep( 0.03, 0.3, length( fwidth( c16 ) ) );
	a8 = max( ( sqrt( m_roughness ) * 6.0 ), ( c17 * 4.0 ) );
	vec3 c18 = abs( c12 );

	if ( ( ( c18.x > c18.y ) && ( c18.x > c18.z ) ) ) {


		if ( ( c12.x > 0.0 ) ) {

			a11 = 0.0;

		} else {

			a11 = 1.0;

		}

		a10 = a11;

	} else {


		if ( ( c18.y > c18.z ) ) {


			if ( ( c12.y > 0.0 ) ) {

				a13 = 2.0;

			} else {

				a13 = 3.0;

			}

			a12 = a13;

		} else {


			if ( ( c12.z > 0.0 ) ) {

				a14 = 4.0;

			} else {

				a14 = 5.0;

			}

			a12 = a14;

		}

		a10 = a12;

	}

	vec3 c19 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a10 ) ), 0 ), 0 ).xyz );
	vec3 c20 = abs( c19 );

	if ( ( ( c20.x > c20.y ) && ( c20.x > c20.z ) ) ) {


		if ( ( c19.x > 0.0 ) ) {

			a15 = 0.0;

		} else {

			a15 = 1.0;

		}

		a9 = a15;

	} else {


		if ( ( c20.y > c20.z ) ) {


			if ( ( c19.y > 0.0 ) ) {

				a17 = 2.0;

			} else {

				a17 = 3.0;

			}

			a16 = a17;

		} else {


			if ( ( c19.z > 0.0 ) ) {

				a18 = 4.0;

			} else {

				a18 = 5.0;

			}

			a16 = a18;

		}

		a9 = a16;

	}

	vec3 c21 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a9 ) ), 0 ), 0 ).xyz );
	a19 = textureLod( car_env, c21, 0.0 );
	vec3 c22 = abs( c12 );

	if ( ( ( c22.x > c22.y ) && ( c22.x > c22.z ) ) ) {


		if ( ( c12.x > 0.0 ) ) {

			a22 = 0.0;

		} else {

			a22 = 1.0;

		}

		a21 = a22;

	} else {


		if ( ( c22.y > c22.z ) ) {


			if ( ( c12.y > 0.0 ) ) {

				a24 = 2.0;

			} else {

				a24 = 3.0;

			}

			a23 = a24;

		} else {


			if ( ( c12.z > 0.0 ) ) {

				a25 = 4.0;

			} else {

				a25 = 5.0;

			}

			a23 = a25;

		}

		a21 = a23;

	}

	vec3 c23 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a21 ) ), 1 ), 0 ).xyz );
	vec3 c24 = abs( c23 );

	if ( ( ( c24.x > c24.y ) && ( c24.x > c24.z ) ) ) {


		if ( ( c23.x > 0.0 ) ) {

			a26 = 0.0;

		} else {

			a26 = 1.0;

		}

		a20 = a26;

	} else {


		if ( ( c24.y > c24.z ) ) {


			if ( ( c23.y > 0.0 ) ) {

				a28 = 2.0;

			} else {

				a28 = 3.0;

			}

			a27 = a28;

		} else {


			if ( ( c23.z > 0.0 ) ) {

				a29 = 4.0;

			} else {

				a29 = 5.0;

			}

			a27 = a29;

		}

		a20 = a27;

	}

	vec3 c25 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a20 ) ), 1 ), 0 ).xyz );
	a30 = textureLod( car_env, c25, max( a8, 1.0 ) );
	vec3 c26 = mix( vec3( 0.04, 0.04, 0.04 ), m_color, m_metalness );
	a31 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( m_emissive * vec3( m_emissiveIntensity ) ) + ( ( min( ( min( mix( a19.xyz, a30.xyz, clamp( a8, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c17 ) ) * ( c26 + ( ( ( ( vec3( 1.0, 1.0, 1.0 ) - c26 ) * vec3( pow( ( 1.0 - clamp( abs( dot( c16, ( - c2 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec3( ( 1.0 - m_roughness ) ) ) * vec3( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec3( 1.0, 1.0, 1.0 ) ) + ( ( ( min( a31.xyz, 0.12 ) * m_color ) * vec3( ( 1.0 - m_metalness ) ) ) * vec3( 0.9 ) ) ) * vec3( clamp( vy1, 0.0, 1.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c27 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a32 = c27;
	a34 = false;

	if ( a34 ) {

		a35 = a32;
		a33 = vec2( a35.x, 1.0 - a35.y );

	} else {

		a33 = a32;

	}

	a36 = textureLod( lut, a33, 0.0 ).xy;
	vec2 dfg = a36;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn0( SpecularColor, SpecularF90, dfg );
	vec3 c28 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c29 = normalize( c28 );
	a37 = ( vec3( clamp( dot( normalView, c29 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn1( length( c28 ), 0.0, 2.0 ) ) ) );
	float c30 = clamp( dot( positionViewDirection, normalize( ( c29 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c31 = exp2( ( ( ( c30 * -5.55473 ) - 6.98316 ) * c30 ) );
	directDiffuse = ( directDiffuse + ( ( a37 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c31 ) ) ) + vec3( ( SpecularF90 * c31 ) ) ) ) ) );
	vec3 c32 = normalize( ( c29 + positionViewDirection ) );
	float c33 = clamp( dot( positionViewDirection, c32 ), 0.0, 1.0 );
	float c34 = exp2( ( ( ( c33 * -5.55473 ) - 6.98316 ) * c33 ) );
	float c35 = max( Roughness, 0.045 );
	float c36 = ( c35 * c35 );
	directSpecular = ( directSpecular + ( ( a37 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c34 ) ) ) + vec3( ( SpecularF90 * c34 ) ) ) * vec3( fn2( c36, clamp( dot( normalView, c29 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c36, clamp( dot( normalView, c32 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c37 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c38 = normalize( c37 );
	a38 = ( vec3( clamp( dot( normalView, c38 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn1( length( c37 ), 0.0, 2.0 ) ) ) );
	float c39 = clamp( dot( positionViewDirection, normalize( ( c38 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c40 = exp2( ( ( ( c39 * -5.55473 ) - 6.98316 ) * c39 ) );
	directDiffuse = ( directDiffuse + ( ( a38 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c40 ) ) ) + vec3( ( SpecularF90 * c40 ) ) ) ) ) );
	vec3 c41 = normalize( ( c38 + positionViewDirection ) );
	float c42 = clamp( dot( positionViewDirection, c41 ), 0.0, 1.0 );
	float c43 = exp2( ( ( ( c42 * -5.55473 ) - 6.98316 ) * c42 ) );
	float c44 = max( Roughness, 0.045 );
	float c45 = ( c44 * c44 );
	directSpecular = ( directSpecular + ( ( a38 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c43 ) ) ) + vec3( ( SpecularF90 * c43 ) ) ) * vec3( fn2( c45, clamp( dot( normalView, c38 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c45, clamp( dot( normalView, c41 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c46 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c47 = normalize( c46 );
	a39 = ( vec3( clamp( dot( normalView, c47 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn1( length( c46 ), 0.0, 2.0 ) ) ) );
	float c48 = clamp( dot( positionViewDirection, normalize( ( c47 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c49 = exp2( ( ( ( c48 * -5.55473 ) - 6.98316 ) * c48 ) );
	directDiffuse = ( directDiffuse + ( ( a39 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c49 ) ) ) + vec3( ( SpecularF90 * c49 ) ) ) ) ) );
	vec3 c50 = normalize( ( c47 + positionViewDirection ) );
	float c51 = clamp( dot( positionViewDirection, c50 ), 0.0, 1.0 );
	float c52 = exp2( ( ( ( c51 * -5.55473 ) - 6.98316 ) * c51 ) );
	float c53 = max( Roughness, 0.045 );
	float c54 = ( c53 * c53 );
	directSpecular = ( directSpecular + ( ( a39 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c52 ) ) ) + vec3( ( SpecularF90 * c52 ) ) ) * vec3( fn2( c54, clamp( dot( normalView, c47 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c54, clamp( dot( normalView, c50 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c55 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c56 = normalize( c55 );
	a40 = ( vec3( clamp( dot( normalView, c56 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn1( length( c55 ), 0.0, 2.0 ) ) ) );
	float c57 = clamp( dot( positionViewDirection, normalize( ( c56 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c58 = exp2( ( ( ( c57 * -5.55473 ) - 6.98316 ) * c57 ) );
	directDiffuse = ( directDiffuse + ( ( a40 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c58 ) ) ) + vec3( ( SpecularF90 * c58 ) ) ) ) ) );
	vec3 c59 = normalize( ( c56 + positionViewDirection ) );
	float c60 = clamp( dot( positionViewDirection, c59 ), 0.0, 1.0 );
	float c61 = exp2( ( ( ( c60 * -5.55473 ) - 6.98316 ) * c60 ) );
	float c62 = max( Roughness, 0.045 );
	float c63 = ( c62 * c62 );
	directSpecular = ( directSpecular + ( ( a40 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c61 ) ) ) + vec3( ( SpecularF90 * c61 ) ) ) * vec3( fn2( c63, clamp( dot( normalView, c56 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c63, clamp( dot( normalView, c59 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c64 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c65 = normalize( c64 );
	a41 = ( vec3( clamp( dot( normalView, c65 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn1( length( c64 ), 0.0, 2.0 ) ) ) );
	float c66 = clamp( dot( positionViewDirection, normalize( ( c65 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c67 = exp2( ( ( ( c66 * -5.55473 ) - 6.98316 ) * c66 ) );
	directDiffuse = ( directDiffuse + ( ( a41 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c67 ) ) ) + vec3( ( SpecularF90 * c67 ) ) ) ) ) );
	vec3 c68 = normalize( ( c65 + positionViewDirection ) );
	float c69 = clamp( dot( positionViewDirection, c68 ), 0.0, 1.0 );
	float c70 = exp2( ( ( ( c69 * -5.55473 ) - 6.98316 ) * c69 ) );
	float c71 = max( Roughness, 0.045 );
	float c72 = ( c71 * c71 );
	directSpecular = ( directSpecular + ( ( a41 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c70 ) ) ) + vec3( ( SpecularF90 * c70 ) ) ) * vec3( fn2( c72, clamp( dot( normalView, c65 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c72, clamp( dot( normalView, c68 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a42 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a42 );
	a43 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a43 );
	float c73 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c73 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c73 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c73 ) ), c73 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

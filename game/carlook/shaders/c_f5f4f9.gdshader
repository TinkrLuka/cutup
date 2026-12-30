// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.plastic, rx7.rubber, rx7.dashblack, cop.plastic, cop.lampribs, cop.dashblack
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
	NORMAL_normalView = normalViewGeometry;
	vec3 c3 = cross( car_dy( v_positionView ), NORMAL_normalView );
	vec2 c4 = dFdx( vy2 );
	vec3 c5 = cross( NORMAL_normalView, dFdx( v_positionView ) );
	vec2 c6 = car_dy( vy2 );
	vec3 c7 = ( ( c3 * vec3( c4.x ) ) + ( c5 * vec3( c6.x ) ) );
	vec3 c8 = ( ( c3 * vec3( c4.y ) ) + ( c5 * vec3( c6.y ) ) );
	float c9 = max( dot( c7, c7 ), dot( c8, c8 ) );

	if ( ( c9 == 0.0 ) ) {

		a0 = 0.0;

	} else {

		a0 = inversesqrt( c9 );

	}

	tangentViewFrame = ( c7 * vec3( a0 ) );
	NORMAL_tangentView = tangentViewFrame;
	bitangentViewFrame = ( c8 * vec3( a0 ) );
	NORMAL_bitangentView = bitangentViewFrame;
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
	vec4 c10 = ( ( a5 * vec4( 2.0 ) ) - vec4( 1.0 ) );
	normalView = normalize( ( NORMAL_TBNViewMatrix * vec3( ( c10.xy * m_normalScale ), c10.z ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	vec3 c11 = reflect( c2, normalWorld );
	vec2 c12 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c13 = ( ( c11.x * c12.x ) + ( c11.z * c12.y ) );

	if ( ( c11.y > 0.0 ) ) {

		float c14 = ( v_positionWorld.y - car_s_floor );
		a6 = ( car_s_streetSize.y - c14 );

	} else {

		float c14 = ( v_positionWorld.y - car_s_floor );
		a6 = max( c14, 0.1 );

	}

	a7 = ( v_positionWorld + ( c11 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c12 ) ) * sign( c13 ) ) ), 0.3 ) / max( abs( c13 ), 0.002 ) ), ( a6 / max( abs( c11.y ), 0.002 ) ) ), 140.0 ) ) ) );
	vec3 c15 = normalize( vy0 );
	float c16 = smoothstep( 0.03, 0.3, length( fwidth( c15 ) ) );
	a8 = max( ( sqrt( m_roughness ) * 6.0 ), ( c16 * 4.0 ) );
	vec3 c17 = abs( c11 );

	if ( ( ( c17.x > c17.y ) && ( c17.x > c17.z ) ) ) {


		if ( ( c11.x > 0.0 ) ) {

			a11 = 0.0;

		} else {

			a11 = 1.0;

		}

		a10 = a11;

	} else {


		if ( ( c17.y > c17.z ) ) {


			if ( ( c11.y > 0.0 ) ) {

				a13 = 2.0;

			} else {

				a13 = 3.0;

			}

			a12 = a13;

		} else {


			if ( ( c11.z > 0.0 ) ) {

				a14 = 4.0;

			} else {

				a14 = 5.0;

			}

			a12 = a14;

		}

		a10 = a12;

	}

	vec3 c18 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a10 ) ), 0 ), 0 ).xyz );
	vec3 c19 = abs( c18 );

	if ( ( ( c19.x > c19.y ) && ( c19.x > c19.z ) ) ) {


		if ( ( c18.x > 0.0 ) ) {

			a15 = 0.0;

		} else {

			a15 = 1.0;

		}

		a9 = a15;

	} else {


		if ( ( c19.y > c19.z ) ) {


			if ( ( c18.y > 0.0 ) ) {

				a17 = 2.0;

			} else {

				a17 = 3.0;

			}

			a16 = a17;

		} else {


			if ( ( c18.z > 0.0 ) ) {

				a18 = 4.0;

			} else {

				a18 = 5.0;

			}

			a16 = a18;

		}

		a9 = a16;

	}

	vec3 c20 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a9 ) ), 0 ), 0 ).xyz );
	a19 = textureLod( car_env, c20, 0.0 );
	vec3 c21 = abs( c11 );

	if ( ( ( c21.x > c21.y ) && ( c21.x > c21.z ) ) ) {


		if ( ( c11.x > 0.0 ) ) {

			a22 = 0.0;

		} else {

			a22 = 1.0;

		}

		a21 = a22;

	} else {


		if ( ( c21.y > c21.z ) ) {


			if ( ( c11.y > 0.0 ) ) {

				a24 = 2.0;

			} else {

				a24 = 3.0;

			}

			a23 = a24;

		} else {


			if ( ( c11.z > 0.0 ) ) {

				a25 = 4.0;

			} else {

				a25 = 5.0;

			}

			a23 = a25;

		}

		a21 = a23;

	}

	vec3 c22 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a21 ) ), 1 ), 0 ).xyz );
	vec3 c23 = abs( c22 );

	if ( ( ( c23.x > c23.y ) && ( c23.x > c23.z ) ) ) {


		if ( ( c22.x > 0.0 ) ) {

			a26 = 0.0;

		} else {

			a26 = 1.0;

		}

		a20 = a26;

	} else {


		if ( ( c23.y > c23.z ) ) {


			if ( ( c22.y > 0.0 ) ) {

				a28 = 2.0;

			} else {

				a28 = 3.0;

			}

			a27 = a28;

		} else {


			if ( ( c22.z > 0.0 ) ) {

				a29 = 4.0;

			} else {

				a29 = 5.0;

			}

			a27 = a29;

		}

		a20 = a27;

	}

	vec3 c24 = ( a7 - texelFetch( car_numbers, ivec2( int( int( a20 ) ), 1 ), 0 ).xyz );
	a30 = textureLod( car_env, c24, max( a8, 1.0 ) );
	vec3 c25 = mix( vec3( 0.04, 0.04, 0.04 ), m_color, m_metalness );
	a31 = textureLod( car_env, normalWorld, 6.0 );
	EmissiveColor = ( ( m_emissive * vec3( m_emissiveIntensity ) ) + ( ( min( ( min( mix( a19.xyz, a30.xyz, clamp( a8, 0.0, 1.0 ) ), mix( mix( 9.0, 0.35, sqrt( m_roughness ) ), 0.35, c16 ) ) * ( c25 + ( ( ( ( vec3( 1.0, 1.0, 1.0 ) - c25 ) * vec3( pow( ( 1.0 - clamp( abs( dot( c15, ( - c2 ) ) ), 0.0, 1.0 ) ), 5.0 ) ) ) * vec3( ( 1.0 - m_roughness ) ) ) * vec3( mix( 1.0, 1.0, m_metalness ) ) ) ) ), vec3( 1.0, 1.0, 1.0 ) ) + ( ( ( min( a31.xyz, 0.12 ) * m_color ) * vec3( ( 1.0 - m_metalness ) ) ) * vec3( 0.9 ) ) ) * vec3( clamp( vy1, 0.0, 1.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c26 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a32 = c26;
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
	vec3 c27 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c28 = normalize( c27 );
	a37 = ( vec3( clamp( dot( normalView, c28 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn1( length( c27 ), 0.0, 2.0 ) ) ) );
	float c29 = clamp( dot( positionViewDirection, normalize( ( c28 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c30 = exp2( ( ( ( c29 * -5.55473 ) - 6.98316 ) * c29 ) );
	directDiffuse = ( directDiffuse + ( ( a37 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c30 ) ) ) + vec3( ( SpecularF90 * c30 ) ) ) ) ) );
	vec3 c31 = normalize( ( c28 + positionViewDirection ) );
	float c32 = clamp( dot( positionViewDirection, c31 ), 0.0, 1.0 );
	float c33 = exp2( ( ( ( c32 * -5.55473 ) - 6.98316 ) * c32 ) );
	float c34 = max( Roughness, 0.045 );
	float c35 = ( c34 * c34 );
	directSpecular = ( directSpecular + ( ( a37 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c33 ) ) ) + vec3( ( SpecularF90 * c33 ) ) ) * vec3( fn2( c35, clamp( dot( normalView, c28 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c35, clamp( dot( normalView, c31 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c36 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c37 = normalize( c36 );
	a38 = ( vec3( clamp( dot( normalView, c37 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn1( length( c36 ), 0.0, 2.0 ) ) ) );
	float c38 = clamp( dot( positionViewDirection, normalize( ( c37 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c39 = exp2( ( ( ( c38 * -5.55473 ) - 6.98316 ) * c38 ) );
	directDiffuse = ( directDiffuse + ( ( a38 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c39 ) ) ) + vec3( ( SpecularF90 * c39 ) ) ) ) ) );
	vec3 c40 = normalize( ( c37 + positionViewDirection ) );
	float c41 = clamp( dot( positionViewDirection, c40 ), 0.0, 1.0 );
	float c42 = exp2( ( ( ( c41 * -5.55473 ) - 6.98316 ) * c41 ) );
	float c43 = max( Roughness, 0.045 );
	float c44 = ( c43 * c43 );
	directSpecular = ( directSpecular + ( ( a38 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c42 ) ) ) + vec3( ( SpecularF90 * c42 ) ) ) * vec3( fn2( c44, clamp( dot( normalView, c37 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c44, clamp( dot( normalView, c40 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c45 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c46 = normalize( c45 );
	a39 = ( vec3( clamp( dot( normalView, c46 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn1( length( c45 ), 0.0, 2.0 ) ) ) );
	float c47 = clamp( dot( positionViewDirection, normalize( ( c46 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c48 = exp2( ( ( ( c47 * -5.55473 ) - 6.98316 ) * c47 ) );
	directDiffuse = ( directDiffuse + ( ( a39 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c48 ) ) ) + vec3( ( SpecularF90 * c48 ) ) ) ) ) );
	vec3 c49 = normalize( ( c46 + positionViewDirection ) );
	float c50 = clamp( dot( positionViewDirection, c49 ), 0.0, 1.0 );
	float c51 = exp2( ( ( ( c50 * -5.55473 ) - 6.98316 ) * c50 ) );
	float c52 = max( Roughness, 0.045 );
	float c53 = ( c52 * c52 );
	directSpecular = ( directSpecular + ( ( a39 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c51 ) ) ) + vec3( ( SpecularF90 * c51 ) ) ) * vec3( fn2( c53, clamp( dot( normalView, c46 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c53, clamp( dot( normalView, c49 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c54 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c55 = normalize( c54 );
	a40 = ( vec3( clamp( dot( normalView, c55 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn1( length( c54 ), 0.0, 2.0 ) ) ) );
	float c56 = clamp( dot( positionViewDirection, normalize( ( c55 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c57 = exp2( ( ( ( c56 * -5.55473 ) - 6.98316 ) * c56 ) );
	directDiffuse = ( directDiffuse + ( ( a40 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c57 ) ) ) + vec3( ( SpecularF90 * c57 ) ) ) ) ) );
	vec3 c58 = normalize( ( c55 + positionViewDirection ) );
	float c59 = clamp( dot( positionViewDirection, c58 ), 0.0, 1.0 );
	float c60 = exp2( ( ( ( c59 * -5.55473 ) - 6.98316 ) * c59 ) );
	float c61 = max( Roughness, 0.045 );
	float c62 = ( c61 * c61 );
	directSpecular = ( directSpecular + ( ( a40 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c60 ) ) ) + vec3( ( SpecularF90 * c60 ) ) ) * vec3( fn2( c62, clamp( dot( normalView, c55 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c62, clamp( dot( normalView, c58 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c63 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c64 = normalize( c63 );
	a41 = ( vec3( clamp( dot( normalView, c64 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn1( length( c63 ), 0.0, 2.0 ) ) ) );
	float c65 = clamp( dot( positionViewDirection, normalize( ( c64 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c66 = exp2( ( ( ( c65 * -5.55473 ) - 6.98316 ) * c65 ) );
	directDiffuse = ( directDiffuse + ( ( a41 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c66 ) ) ) + vec3( ( SpecularF90 * c66 ) ) ) ) ) );
	vec3 c67 = normalize( ( c64 + positionViewDirection ) );
	float c68 = clamp( dot( positionViewDirection, c67 ), 0.0, 1.0 );
	float c69 = exp2( ( ( ( c68 * -5.55473 ) - 6.98316 ) * c68 ) );
	float c70 = max( Roughness, 0.045 );
	float c71 = ( c70 * c70 );
	directSpecular = ( directSpecular + ( ( a41 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c69 ) ) ) + vec3( ( SpecularF90 * c69 ) ) ) * vec3( fn2( c71, clamp( dot( normalView, c64 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c71, clamp( dot( normalView, c67 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	ambientOcclusion = ( ambientOcclusion * AmbientOcclusion );
	a42 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a42 );
	a43 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a43 );
	float c72 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c72 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c72 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c72 ) ), c72 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
}

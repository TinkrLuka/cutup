// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.smoke, cop.smoke
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, blend_premul_alpha, depth_draw_never;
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
uniform float k0;
uniform sampler2D lut : filter_linear, repeat_disable;
uniform vec3 m_color;
uniform vec3 m_emissive;
uniform float m_emissiveIntensity;
uniform float m_envMapIntensity;
uniform float m_ior;
uniform float m_metalness;
uniform float m_opacity;
uniform float m_roughness;
uniform vec3 m_specularColor;
uniform float m_specularIntensity;
uniform samplerCube sky : filter_linear_mipmap;
uniform float u0;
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

	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	positionLocal = position;
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
	vy0 = ( MODEL_MATRIX * vec4( position, 1.0 ) ).xyz;
	vy1 = ( MODEL_MATRIX * vec4( normal, 0.0 ) ).xyz;
	v_positionWorld = ( MODEL_MATRIX * vec4( positionLocal, 1.0 ) ).xyz;
	vy2 = CUSTOM0.x;
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	float Metalness;
	float Roughness;
	vec3 normalViewGeometry;
	float IOR;
	vec3 SpecularColor;
	vec3 SpecularColorBlended;
	float SpecularF90;
	vec3 DiffuseContribution;
	vec3 EmissiveColor;
	vec4 Output;
	vec3 NORMAL_normalView;
	vec3 normalView;
	vec3 positionViewDirection;
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec2 a4;
	vec3 totalScatteringDielectric;
	vec3 a5;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 a6;
	vec3 a7;
	vec3 a8;
	vec3 a9;
	vec3 radiance;
	vec4 a10;
	vec3 irradiance;
	vec3 normalWorld;
	vec4 a11;
	float ambientOcclusion;
	vec3 a12;
	vec3 indirectDiffuse;
	vec3 a13;
	vec3 indirectSpecular;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;
	vec3 a14;
	vec3 a15;
	float a16;
	float a17;
	vec3 a18;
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
	float a29;
	vec4 a30;
	float a31;
	float a32;
	float a33;
	float a34;
	float a35;
	float a36;
	float a37;
	float a38;
	float a39;
	float a40;
	vec4 a41;
	float a42;
	vec3 a43;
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
	float a54;
	vec4 a55;
	float a56;
	float a57;
	float a58;
	float a59;
	float a60;
	float a61;
	float a62;
	float a63;
	float a64;
	float a65;
	vec4 a66;

	DiffuseColor = vec4( m_color, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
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
	EmissiveColor = ( m_emissive * vec3( m_emissiveIntensity ) );
	NORMAL_normalView = normalViewGeometry;
	normalView = NORMAL_normalView;
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c2 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a0 = c2;
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = textureLod( lut, a1, 0.0 ).xy;
	vec2 dfg = a4;
	vec3 multiScatteringCompensation = ( ( SpecularColorBlended * vec3( ( ( 1.0 / ( dfg.x + dfg.y ) ) - 1.0 ) ) ) + vec3( 1.0 ) );
	totalScatteringDielectric = fn0( SpecularColor, SpecularF90, dfg );
	vec3 c3 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c4 = normalize( c3 );
	a5 = ( vec3( clamp( dot( normalView, c4 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn1( length( c3 ), 0.0, 2.0 ) ) ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	float c5 = clamp( dot( positionViewDirection, normalize( ( c4 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c6 = exp2( ( ( ( c5 * -5.55473 ) - 6.98316 ) * c5 ) );
	directDiffuse = ( directDiffuse + ( ( a5 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c6 ) ) ) + vec3( ( SpecularF90 * c6 ) ) ) ) ) );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	vec3 c7 = normalize( ( c4 + positionViewDirection ) );
	float c8 = clamp( dot( positionViewDirection, c7 ), 0.0, 1.0 );
	float c9 = exp2( ( ( ( c8 * -5.55473 ) - 6.98316 ) * c8 ) );
	float c10 = max( Roughness, 0.045 );
	float c11 = ( c10 * c10 );
	directSpecular = ( directSpecular + ( ( a5 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c9 ) ) ) + vec3( ( SpecularF90 * c9 ) ) ) * vec3( fn2( c11, clamp( dot( normalView, c4 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c11, clamp( dot( normalView, c7 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c12 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c13 = normalize( c12 );
	a6 = ( vec3( clamp( dot( normalView, c13 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn1( length( c12 ), 0.0, 2.0 ) ) ) );
	float c14 = clamp( dot( positionViewDirection, normalize( ( c13 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c15 = exp2( ( ( ( c14 * -5.55473 ) - 6.98316 ) * c14 ) );
	directDiffuse = ( directDiffuse + ( ( a6 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c15 ) ) ) + vec3( ( SpecularF90 * c15 ) ) ) ) ) );
	vec3 c16 = normalize( ( c13 + positionViewDirection ) );
	float c17 = clamp( dot( positionViewDirection, c16 ), 0.0, 1.0 );
	float c18 = exp2( ( ( ( c17 * -5.55473 ) - 6.98316 ) * c17 ) );
	float c19 = max( Roughness, 0.045 );
	float c20 = ( c19 * c19 );
	directSpecular = ( directSpecular + ( ( a6 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c18 ) ) ) + vec3( ( SpecularF90 * c18 ) ) ) * vec3( fn2( c20, clamp( dot( normalView, c13 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c20, clamp( dot( normalView, c16 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c21 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c22 = normalize( c21 );
	a7 = ( vec3( clamp( dot( normalView, c22 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn1( length( c21 ), 0.0, 2.0 ) ) ) );
	float c23 = clamp( dot( positionViewDirection, normalize( ( c22 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c24 = exp2( ( ( ( c23 * -5.55473 ) - 6.98316 ) * c23 ) );
	directDiffuse = ( directDiffuse + ( ( a7 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c24 ) ) ) + vec3( ( SpecularF90 * c24 ) ) ) ) ) );
	vec3 c25 = normalize( ( c22 + positionViewDirection ) );
	float c26 = clamp( dot( positionViewDirection, c25 ), 0.0, 1.0 );
	float c27 = exp2( ( ( ( c26 * -5.55473 ) - 6.98316 ) * c26 ) );
	float c28 = max( Roughness, 0.045 );
	float c29 = ( c28 * c28 );
	directSpecular = ( directSpecular + ( ( a7 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c27 ) ) ) + vec3( ( SpecularF90 * c27 ) ) ) * vec3( fn2( c29, clamp( dot( normalView, c22 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c29, clamp( dot( normalView, c25 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c30 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c31 = normalize( c30 );
	a8 = ( vec3( clamp( dot( normalView, c31 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn1( length( c30 ), 0.0, 2.0 ) ) ) );
	float c32 = clamp( dot( positionViewDirection, normalize( ( c31 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c33 = exp2( ( ( ( c32 * -5.55473 ) - 6.98316 ) * c32 ) );
	directDiffuse = ( directDiffuse + ( ( a8 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c33 ) ) ) + vec3( ( SpecularF90 * c33 ) ) ) ) ) );
	vec3 c34 = normalize( ( c31 + positionViewDirection ) );
	float c35 = clamp( dot( positionViewDirection, c34 ), 0.0, 1.0 );
	float c36 = exp2( ( ( ( c35 * -5.55473 ) - 6.98316 ) * c35 ) );
	float c37 = max( Roughness, 0.045 );
	float c38 = ( c37 * c37 );
	directSpecular = ( directSpecular + ( ( a8 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c36 ) ) ) + vec3( ( SpecularF90 * c36 ) ) ) * vec3( fn2( c38, clamp( dot( normalView, c31 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c38, clamp( dot( normalView, c34 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c39 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c40 = normalize( c39 );
	a9 = ( vec3( clamp( dot( normalView, c40 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn1( length( c39 ), 0.0, 2.0 ) ) ) );
	float c41 = clamp( dot( positionViewDirection, normalize( ( c40 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c42 = exp2( ( ( ( c41 * -5.55473 ) - 6.98316 ) * c41 ) );
	directDiffuse = ( directDiffuse + ( ( a9 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c42 ) ) ) + vec3( ( SpecularF90 * c42 ) ) ) ) ) );
	vec3 c43 = normalize( ( c40 + positionViewDirection ) );
	float c44 = clamp( dot( positionViewDirection, c43 ), 0.0, 1.0 );
	float c45 = exp2( ( ( ( c44 * -5.55473 ) - 6.98316 ) * c44 ) );
	float c46 = max( Roughness, 0.045 );
	float c47 = ( c46 * c46 );
	directSpecular = ( directSpecular + ( ( a9 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c45 ) ) ) + vec3( ( SpecularF90 * c45 ) ) ) * vec3( fn2( c47, clamp( dot( normalView, c40 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c47, clamp( dot( normalView, c43 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	radiance = vec3( 0.0, 0.0, 0.0 );
	vec3 c48 = normalize( ( INV_VIEW_MATRIX * vec4( normalize( mix( reflect( ( - positionViewDirection ), normalView ), normalView, ( ( ( Roughness * Roughness ) * Roughness ) * Roughness ) ) ), 0.0 ) ).xyz );
	float c49 = clamp( Roughness, 0.0, 1.0 );
	a10 = textureLod( sky, c48, ( ( u0 * c49 ) * ( 2.0 - c49 ) ) );
	radiance = ( radiance + ( a10.xyz * vec3( m_envMapIntensity ) ) );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	float c50 = clamp( 1.0, 0.0, 1.0 );
	a11 = textureLod( sky, normalWorld, ( ( u0 * c50 ) * ( 2.0 - c50 ) ) );
	irradiance = ( irradiance + ( ( a11.xyz * vec3( 3.141592653589793 ) ) * vec3( m_envMapIntensity ) ) );
	ambientOcclusion = 1.0;
	a12 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = ( indirectDiffuse + a12 );
	a13 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = ( indirectSpecular + a13 );
	float c51 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c51 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c51 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c51 ) ), c51 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );
	Output = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	vec3 c52 = normalize( ( vy0 - CAMERA_POSITION_WORLD ) );
	vec3 c53 = normalize( vy1 );

	if ( ( dot( c53, c52 ) > 0.0 ) ) {

		a14 = ( - c53 );

	} else {

		a14 = c53;

	}

	a15 = reflect( c52, a14 );
	a16 = smoothstep( 0.03, 0.3, length( fwidth( c53 ) ) );
	vec2 c54 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c55 = ( ( a15.x * c54.x ) + ( a15.z * c54.y ) );

	if ( ( a15.y > 0.0 ) ) {

		float c56 = ( v_positionWorld.y - car_s_floor );
		a17 = ( car_s_streetSize.y - c56 );

	} else {

		float c56 = ( v_positionWorld.y - car_s_floor );
		a17 = max( c56, 0.1 );

	}

	a18 = ( v_positionWorld + ( a15 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c54 ) ) * sign( c55 ) ) ), 0.3 ) / max( abs( c55 ), 0.002 ) ), ( a17 / max( abs( a15.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a19 = mix( 0.4, 4.0, a16 );
	vec3 c57 = abs( a15 );

	if ( ( ( c57.x > c57.y ) && ( c57.x > c57.z ) ) ) {


		if ( ( a15.x > 0.0 ) ) {

			a22 = 0.0;

		} else {

			a22 = 1.0;

		}

		a21 = a22;

	} else {


		if ( ( c57.y > c57.z ) ) {


			if ( ( a15.y > 0.0 ) ) {

				a24 = 2.0;

			} else {

				a24 = 3.0;

			}

			a23 = a24;

		} else {


			if ( ( a15.z > 0.0 ) ) {

				a25 = 4.0;

			} else {

				a25 = 5.0;

			}

			a23 = a25;

		}

		a21 = a23;

	}

	vec3 c58 = ( a18 - texelFetch( car_numbers, ivec2( int( int( a21 ) ), 0 ), 0 ).xyz );
	vec3 c59 = abs( c58 );

	if ( ( ( c59.x > c59.y ) && ( c59.x > c59.z ) ) ) {


		if ( ( c58.x > 0.0 ) ) {

			a26 = 0.0;

		} else {

			a26 = 1.0;

		}

		a20 = a26;

	} else {


		if ( ( c59.y > c59.z ) ) {


			if ( ( c58.y > 0.0 ) ) {

				a28 = 2.0;

			} else {

				a28 = 3.0;

			}

			a27 = a28;

		} else {


			if ( ( c58.z > 0.0 ) ) {

				a29 = 4.0;

			} else {

				a29 = 5.0;

			}

			a27 = a29;

		}

		a20 = a27;

	}

	vec3 c60 = ( a18 - texelFetch( car_numbers, ivec2( int( int( a20 ) ), 0 ), 0 ).xyz );
	a30 = textureLod( car_env, c60, 0.0 );
	vec3 c61 = abs( a15 );

	if ( ( ( c61.x > c61.y ) && ( c61.x > c61.z ) ) ) {


		if ( ( a15.x > 0.0 ) ) {

			a33 = 0.0;

		} else {

			a33 = 1.0;

		}

		a32 = a33;

	} else {


		if ( ( c61.y > c61.z ) ) {


			if ( ( a15.y > 0.0 ) ) {

				a35 = 2.0;

			} else {

				a35 = 3.0;

			}

			a34 = a35;

		} else {


			if ( ( a15.z > 0.0 ) ) {

				a36 = 4.0;

			} else {

				a36 = 5.0;

			}

			a34 = a36;

		}

		a32 = a34;

	}

	vec3 c62 = ( a18 - texelFetch( car_numbers, ivec2( int( int( a32 ) ), 1 ), 0 ).xyz );
	vec3 c63 = abs( c62 );

	if ( ( ( c63.x > c63.y ) && ( c63.x > c63.z ) ) ) {


		if ( ( c62.x > 0.0 ) ) {

			a37 = 0.0;

		} else {

			a37 = 1.0;

		}

		a31 = a37;

	} else {


		if ( ( c63.y > c63.z ) ) {


			if ( ( c62.y > 0.0 ) ) {

				a39 = 2.0;

			} else {

				a39 = 3.0;

			}

			a38 = a39;

		} else {


			if ( ( c62.z > 0.0 ) ) {

				a40 = 4.0;

			} else {

				a40 = 5.0;

			}

			a38 = a40;

		}

		a31 = a38;

	}

	vec3 c64 = ( a18 - texelFetch( car_numbers, ivec2( int( int( a31 ) ), 1 ), 0 ).xyz );
	a41 = textureLod( car_env, c64, max( a19, 1.0 ) );
	vec3 c65 = mix( a30.xyz, a41.xyz, clamp( a19, 0.0, 1.0 ) );
	float c66 = mix( car_s_glareMost, 1.1, a16 );
	vec2 c67 = vec2( ( - car_s_ahead.y ), car_s_ahead.x );
	float c68 = ( ( a15.x * c67.x ) + ( a15.z * c67.y ) );

	if ( ( a15.y > 0.0 ) ) {

		float c69 = ( v_positionWorld.y - car_s_floor );
		a42 = ( car_s_streetSize.y - c69 );

	} else {

		float c69 = ( v_positionWorld.y - car_s_floor );
		a42 = max( c69, 0.1 );

	}

	a43 = ( v_positionWorld + ( a15 * vec3( min( min( ( max( ( car_s_streetSize.x - ( ( car_s_at.x + dot( ( v_positionWorld.xz - car_s_car ), c67 ) ) * sign( c68 ) ) ), 0.3 ) / max( abs( c68 ), 0.002 ) ), ( a42 / max( abs( a15.y ), 0.002 ) ) ), 140.0 ) ) ) );
	a44 = 3.6;
	vec3 c70 = abs( a15 );

	if ( ( ( c70.x > c70.y ) && ( c70.x > c70.z ) ) ) {


		if ( ( a15.x > 0.0 ) ) {

			a47 = 0.0;

		} else {

			a47 = 1.0;

		}

		a46 = a47;

	} else {


		if ( ( c70.y > c70.z ) ) {


			if ( ( a15.y > 0.0 ) ) {

				a49 = 2.0;

			} else {

				a49 = 3.0;

			}

			a48 = a49;

		} else {


			if ( ( a15.z > 0.0 ) ) {

				a50 = 4.0;

			} else {

				a50 = 5.0;

			}

			a48 = a50;

		}

		a46 = a48;

	}

	vec3 c71 = ( a43 - texelFetch( car_numbers, ivec2( int( int( a46 ) ), 0 ), 0 ).xyz );
	vec3 c72 = abs( c71 );

	if ( ( ( c72.x > c72.y ) && ( c72.x > c72.z ) ) ) {


		if ( ( c71.x > 0.0 ) ) {

			a51 = 0.0;

		} else {

			a51 = 1.0;

		}

		a45 = a51;

	} else {


		if ( ( c72.y > c72.z ) ) {


			if ( ( c71.y > 0.0 ) ) {

				a53 = 2.0;

			} else {

				a53 = 3.0;

			}

			a52 = a53;

		} else {


			if ( ( c71.z > 0.0 ) ) {

				a54 = 4.0;

			} else {

				a54 = 5.0;

			}

			a52 = a54;

		}

		a45 = a52;

	}

	vec3 c73 = ( a43 - texelFetch( car_numbers, ivec2( int( int( a45 ) ), 0 ), 0 ).xyz );
	a55 = textureLod( car_env, c73, 0.0 );
	vec3 c74 = abs( a15 );

	if ( ( ( c74.x > c74.y ) && ( c74.x > c74.z ) ) ) {


		if ( ( a15.x > 0.0 ) ) {

			a58 = 0.0;

		} else {

			a58 = 1.0;

		}

		a57 = a58;

	} else {


		if ( ( c74.y > c74.z ) ) {


			if ( ( a15.y > 0.0 ) ) {

				a60 = 2.0;

			} else {

				a60 = 3.0;

			}

			a59 = a60;

		} else {


			if ( ( a15.z > 0.0 ) ) {

				a61 = 4.0;

			} else {

				a61 = 5.0;

			}

			a59 = a61;

		}

		a57 = a59;

	}

	vec3 c75 = ( a43 - texelFetch( car_numbers, ivec2( int( int( a57 ) ), 1 ), 0 ).xyz );
	vec3 c76 = abs( c75 );

	if ( ( ( c76.x > c76.y ) && ( c76.x > c76.z ) ) ) {


		if ( ( c75.x > 0.0 ) ) {

			a62 = 0.0;

		} else {

			a62 = 1.0;

		}

		a56 = a62;

	} else {


		if ( ( c76.y > c76.z ) ) {


			if ( ( c75.y > 0.0 ) ) {

				a64 = 2.0;

			} else {

				a64 = 3.0;

			}

			a63 = a64;

		} else {


			if ( ( c75.z > 0.0 ) ) {

				a65 = 4.0;

			} else {

				a65 = 5.0;

			}

			a63 = a65;

		}

		a56 = a63;

	}

	vec3 c77 = ( a43 - texelFetch( car_numbers, ivec2( int( int( a56 ) ), 1 ), 0 ).xyz );
	a66 = textureLod( car_env, c77, max( a44, 1.0 ) );
	vec3 c78 = mix( a55.xyz, a66.xyz, clamp( a44, 0.0, 1.0 ) );
	float c79 = mix( ( car_s_glareMost * 0.2 ), 1.1, a16 );
	vec4 c80 = vec4( ( ( ( c65 * vec3( ( c66 / max( max( max( c65.x, c65.y ), c65.z ), c66 ) ) ) ) * vec3( 0.8 ) ) + ( ( c78 * vec3( ( c79 / max( max( max( c78.x, c78.y ), c78.z ), c79 ) ) ) ) * vec3( 0.45 ) ) ), pow( ( 1.0 - clamp( dot( a14, ( - c52 ) ), 0.0, 1.0 ) ), 5.0 ) );
	float c81 = ( ( ( ( ( c80.w * 0.96 ) + 0.045 ) * 1.3 ) * smoothstep( 0.02, 0.38, vy2 ) ) * ( 1.0 - ( 0.0 * 0.8 ) ) );
	vec3 c82 = ( ( c80.xyz * vec3( 1.0, 1.0, 1.0 ) ) * vec3( c81 ) );

	fragColor = vec4( ( ( min( Output.xyz, vec3( 1.3, 1.3, 1.3 ) ) * vec3( ( 1.0 - c81 ) ) ) + ( c82 / vec3( ( ( max( max( c82.x, c82.y ), c82.z ) / 1.3 ) + 1.0 ) ) ) ), k0 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.MeshPhysicalNodeMaterial, cop.MeshPhysicalNodeMaterial
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, blend_mix, depth_draw_always;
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
varying vec3 v_normalViewGeometry;
varying vec3 v_positionViewDirection;
varying vec3 v_positionView;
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

	positionLocal = position;
	normalLocal = normal;
	v_normalViewGeometry = normalize( ( VIEW_MATRIX * vec4( ( MODEL_NORMAL_MATRIX * normalLocal ), 0.0 ) ).xyz );
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	v_positionViewDirection = ( - v_positionView );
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
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	vec3 radiance;
	vec3 irradiance;
	float ambientOcclusion;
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
	vec3 a6;
	vec3 a7;
	vec3 a8;
	vec3 a9;
	vec4 a10;
	vec3 normalWorld;
	vec4 a11;
	vec3 a12;
	vec3 a13;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	DiffuseColor = vec4( m_color, 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
	Metalness = m_metalness;
	normalViewGeometry = normalize( v_normalViewGeometry );
	vec3 c1 = max( abs( dFdx( normalViewGeometry ) ), abs( car_dy( normalViewGeometry ) ) );
	Roughness = min( ( max( m_roughness, 0.045 ) + max( max( c1.x, c1.y ), c1.z ) ), 1.0 );
	IOR = m_ior;
	float c2 = ( ( IOR - 1.0 ) / ( IOR + 1.0 ) );
	SpecularColor = ( min( ( vec3( ( c2 * c2 ) ) * m_specularColor ), vec3( 1.0, 1.0, 1.0 ) ) * vec3( m_specularIntensity ) );
	SpecularColorBlended = mix( SpecularColor, DiffuseColor.xyz, Metalness );
	SpecularF90 = mix( m_specularIntensity, 1.0, Metalness );
	DiffuseContribution = ( DiffuseColor.xyz * vec3( ( 1.0 - m_metalness ) ) );
	EmissiveColor = ( m_emissive * vec3( m_emissiveIntensity ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	radiance = vec3( 0.0, 0.0, 0.0 );
	irradiance = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	NORMAL_normalView = normalViewGeometry;
	normalView = NORMAL_normalView;
	positionViewDirection = normalize( v_positionViewDirection );
	vec2 c3 = vec2( Roughness, clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) );
	a0 = c3;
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
	vec3 c4 = ( ( VIEW_MATRIX * vec4( car_lamp_at0, 1.0 ) ).xyz - v_positionView );
	vec3 c5 = normalize( c4 );
	a5 = ( vec3( clamp( dot( normalView, c5 ), 0.0, 1.0 ) ) * ( car_lamp_light0 * vec3( fn1( length( c4 ), 0.0, 2.0 ) ) ) );
	float c6 = clamp( dot( positionViewDirection, normalize( ( c5 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c7 = exp2( ( ( ( c6 * -5.55473 ) - 6.98316 ) * c6 ) );
	directDiffuse = ( directDiffuse + ( ( a5 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c7 ) ) ) + vec3( ( SpecularF90 * c7 ) ) ) ) ) );
	vec3 c8 = normalize( ( c5 + positionViewDirection ) );
	float c9 = clamp( dot( positionViewDirection, c8 ), 0.0, 1.0 );
	float c10 = exp2( ( ( ( c9 * -5.55473 ) - 6.98316 ) * c9 ) );
	float c11 = max( Roughness, 0.045 );
	float c12 = ( c11 * c11 );
	directSpecular = ( directSpecular + ( ( a5 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c10 ) ) ) + vec3( ( SpecularF90 * c10 ) ) ) * vec3( fn2( c12, clamp( dot( normalView, c5 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c12, clamp( dot( normalView, c8 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c13 = ( ( VIEW_MATRIX * vec4( car_lamp_at1, 1.0 ) ).xyz - v_positionView );
	vec3 c14 = normalize( c13 );
	a6 = ( vec3( clamp( dot( normalView, c14 ), 0.0, 1.0 ) ) * ( car_lamp_light1 * vec3( fn1( length( c13 ), 0.0, 2.0 ) ) ) );
	float c15 = clamp( dot( positionViewDirection, normalize( ( c14 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c16 = exp2( ( ( ( c15 * -5.55473 ) - 6.98316 ) * c15 ) );
	directDiffuse = ( directDiffuse + ( ( a6 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c16 ) ) ) + vec3( ( SpecularF90 * c16 ) ) ) ) ) );
	vec3 c17 = normalize( ( c14 + positionViewDirection ) );
	float c18 = clamp( dot( positionViewDirection, c17 ), 0.0, 1.0 );
	float c19 = exp2( ( ( ( c18 * -5.55473 ) - 6.98316 ) * c18 ) );
	float c20 = max( Roughness, 0.045 );
	float c21 = ( c20 * c20 );
	directSpecular = ( directSpecular + ( ( a6 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c19 ) ) ) + vec3( ( SpecularF90 * c19 ) ) ) * vec3( fn2( c21, clamp( dot( normalView, c14 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c21, clamp( dot( normalView, c17 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c22 = ( ( VIEW_MATRIX * vec4( car_lamp_at2, 1.0 ) ).xyz - v_positionView );
	vec3 c23 = normalize( c22 );
	a7 = ( vec3( clamp( dot( normalView, c23 ), 0.0, 1.0 ) ) * ( car_lamp_light2 * vec3( fn1( length( c22 ), 0.0, 2.0 ) ) ) );
	float c24 = clamp( dot( positionViewDirection, normalize( ( c23 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c25 = exp2( ( ( ( c24 * -5.55473 ) - 6.98316 ) * c24 ) );
	directDiffuse = ( directDiffuse + ( ( a7 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c25 ) ) ) + vec3( ( SpecularF90 * c25 ) ) ) ) ) );
	vec3 c26 = normalize( ( c23 + positionViewDirection ) );
	float c27 = clamp( dot( positionViewDirection, c26 ), 0.0, 1.0 );
	float c28 = exp2( ( ( ( c27 * -5.55473 ) - 6.98316 ) * c27 ) );
	float c29 = max( Roughness, 0.045 );
	float c30 = ( c29 * c29 );
	directSpecular = ( directSpecular + ( ( a7 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c28 ) ) ) + vec3( ( SpecularF90 * c28 ) ) ) * vec3( fn2( c30, clamp( dot( normalView, c23 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c30, clamp( dot( normalView, c26 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c31 = ( ( VIEW_MATRIX * vec4( car_lamp_at3, 1.0 ) ).xyz - v_positionView );
	vec3 c32 = normalize( c31 );
	a8 = ( vec3( clamp( dot( normalView, c32 ), 0.0, 1.0 ) ) * ( car_lamp_light3 * vec3( fn1( length( c31 ), 0.0, 2.0 ) ) ) );
	float c33 = clamp( dot( positionViewDirection, normalize( ( c32 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c34 = exp2( ( ( ( c33 * -5.55473 ) - 6.98316 ) * c33 ) );
	directDiffuse = ( directDiffuse + ( ( a8 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c34 ) ) ) + vec3( ( SpecularF90 * c34 ) ) ) ) ) );
	vec3 c35 = normalize( ( c32 + positionViewDirection ) );
	float c36 = clamp( dot( positionViewDirection, c35 ), 0.0, 1.0 );
	float c37 = exp2( ( ( ( c36 * -5.55473 ) - 6.98316 ) * c36 ) );
	float c38 = max( Roughness, 0.045 );
	float c39 = ( c38 * c38 );
	directSpecular = ( directSpecular + ( ( a8 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c37 ) ) ) + vec3( ( SpecularF90 * c37 ) ) ) * vec3( fn2( c39, clamp( dot( normalView, c32 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c39, clamp( dot( normalView, c35 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c40 = ( ( VIEW_MATRIX * vec4( car_lamp_at4, 1.0 ) ).xyz - v_positionView );
	vec3 c41 = normalize( c40 );
	a9 = ( vec3( clamp( dot( normalView, c41 ), 0.0, 1.0 ) ) * ( car_lamp_light4 * vec3( fn1( length( c40 ), 0.0, 2.0 ) ) ) );
	float c42 = clamp( dot( positionViewDirection, normalize( ( c41 + positionViewDirection ) ) ), 0.0, 1.0 );
	float c43 = exp2( ( ( ( c42 * -5.55473 ) - 6.98316 ) * c42 ) );
	directDiffuse = ( directDiffuse + ( ( a9 * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - ( ( SpecularColor * vec3( ( 1.0 - c43 ) ) ) + vec3( ( SpecularF90 * c43 ) ) ) ) ) );
	vec3 c44 = normalize( ( c41 + positionViewDirection ) );
	float c45 = clamp( dot( positionViewDirection, c44 ), 0.0, 1.0 );
	float c46 = exp2( ( ( ( c45 * -5.55473 ) - 6.98316 ) * c45 ) );
	float c47 = max( Roughness, 0.045 );
	float c48 = ( c47 * c47 );
	directSpecular = ( directSpecular + ( ( a9 * ( ( ( ( SpecularColorBlended * vec3( ( 1.0 - c46 ) ) ) + vec3( ( SpecularF90 * c46 ) ) ) * vec3( fn2( c48, clamp( dot( normalView, c41 ), 0.0, 1.0 ), clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) ) ) ) * vec3( fn3( c48, clamp( dot( normalView, c44 ), 0.0, 1.0 ) ) ) ) ) * multiScatteringCompensation ) );
	vec3 c49 = normalize( ( INV_VIEW_MATRIX * vec4( normalize( mix( reflect( ( - positionViewDirection ), normalView ), normalView, ( ( ( Roughness * Roughness ) * Roughness ) * Roughness ) ) ), 0.0 ) ).xyz );
	float c50 = clamp( Roughness, 0.0, 1.0 );
	a10 = textureLod( sky, c49, ( ( u0 * c50 ) * ( 2.0 - c50 ) ) );
	radiance = ( radiance + ( a10.xyz * vec3( m_envMapIntensity ) ) );
	normalWorld = normalize( ( vec4( normalView, 0.0 ) * VIEW_MATRIX ).xyz );
	float c51 = clamp( 1.0, 0.0, 1.0 );
	a11 = textureLod( sky, normalWorld, ( ( u0 * c51 ) * ( 2.0 - c51 ) ) );
	irradiance = ( irradiance + ( ( a11.xyz * vec3( 3.141592653589793 ) ) * vec3( m_envMapIntensity ) ) );
	a12 = ( ( ( irradiance * max( ( ( ( ( ( vec3( ambientOcclusion ) * ( ( DiffuseContribution * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( DiffuseContribution * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( ambientOcclusion ) ) + ( ( DiffuseContribution * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( ambientOcclusion ) ), ambientOcclusion ) ) * ( DiffuseContribution * vec3( 0.3183098861837907 ) ) ) * ( vec3( 1.0 ) - totalScatteringDielectric ) );
	indirectDiffuse = ( indirectDiffuse + a12 );
	a13 = ( radiance * mix( totalScatteringDielectric, fn0( DiffuseColor.xyz, SpecularF90, dfg ), Metalness ) );
	indirectSpecular = ( indirectSpecular + a13 );
	float c52 = clamp( ( ambientOcclusion - ( 1.0 - pow( ( clamp( dot( normalView, positionViewDirection ), 0.0, 1.0 ) + ambientOcclusion ), exp2( ( - ( 1.0 - ( Roughness * -16.0 ) ) ) ) ) ) ), 0.0, 1.0 );
	indirectSpecular = ( indirectSpecular * max( ( ( ( ( ( vec3( c52 ) * ( ( SpecularColorBlended * vec3( 2.0404 ) ) - vec3( 0.3324 ) ) ) + ( ( SpecularColorBlended * vec3( -4.7951 ) ) + vec3( 0.6417 ) ) ) * vec3( c52 ) ) + ( ( SpecularColorBlended * vec3( 2.7552 ) ) + vec3( 0.6903 ) ) ) * vec3( c52 ) ), c52 ) );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( ( outgoingLight + EmissiveColor ), DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

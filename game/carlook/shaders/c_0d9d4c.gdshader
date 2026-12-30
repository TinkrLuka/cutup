// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// rx7.MeshBasicNodeMaterial, cop.MeshBasicNodeMaterial
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back, skip_vertex_transform, blend_mix, depth_draw_never;
uniform vec3 m_color;
uniform sampler2D u0 : filter_linear_mipmap_anisotropic, repeat_disable;
varying vec2 vy0;
void vertex() {
	vec3 position = VERTEX;
	vec3 v_positionView;
	vec3 positionLocal;
	mat4 modelViewMatrix;

	vy0 = UV;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	positionLocal = position;
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	VERTEX = v_positionView * ( 1.0 - 0.00360 );
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	vec2 a0;
	vec2 a1;
	bool a2;
	vec2 a3;
	vec4 a4;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	DiffuseColor = vec4( m_color, 1.0 );
	a0 = vy0;
	a2 = false;

	if ( a2 ) {

		a3 = a0;
		a1 = vec2( a3.x, 1.0 - a3.y );

	} else {

		a1 = a0;

	}

	a4 = texture( u0, a1 );
	DiffuseColor.w = ( DiffuseColor.w * ( ( 1.0 - a4.x ) * 0.88 ) );
	directDiffuse = vec3( 0.0, 0.0, 0.0 );
	directSpecular = vec3( 0.0, 0.0, 0.0 );
	indirectDiffuse = vec3( 0.0, 0.0, 0.0 );
	indirectSpecular = vec3( 0.0, 0.0, 0.0 );
	ambientOcclusion = 1.0;
	indirectDiffuse = vec4( 0.0, 0.0, 0.0, 0.0 ).xyz;
	indirectDiffuse = ( vec4( indirectDiffuse, 1.0 ) + vec4( 1.0, 1.0, 1.0, 0.0 ) ).xyz;
	indirectDiffuse = ( indirectDiffuse * vec3( ambientOcclusion ) );
	indirectDiffuse = ( indirectDiffuse * DiffuseColor.xyz );
	totalDiffuse = ( directDiffuse + indirectDiffuse );
	totalSpecular = ( directSpecular + indirectSpecular );
	outgoingLight = ( totalDiffuse + totalSpecular );

	fragColor = max( vec4( outgoingLight, DiffuseColor.w ), 0.0 );
	ALBEDO = fragColor.rgb;
	ALPHA = fragColor.a;
}

// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// crowd.MeshBasicMaterial.3
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_back;
uniform vec3 m_color;
uniform float m_opacity;
varying vec3 vInstanceColor;
varying vec4 vy0;
void vertex() {
	vec3 position = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	mat4 modelViewMatrix;

	positionLocal = position;
	vInstanceColor = INSTANCE_CUSTOM.xyz;
	vy0 = vec4( CUSTOM1.xyz, 1.0 );
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
}
void fragment() {
	vec4 fragColor;
	vec4 DiffuseColor;
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
	float ambientOcclusion;
	vec3 totalDiffuse;
	vec3 totalSpecular;
	vec3 outgoingLight;

	DiffuseColor = ( vec4( m_color, 1.0 ) * ( vy0 * vec4( vInstanceColor, 1.0 ) ) );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
	DiffuseColor.w = 1.0;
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
}

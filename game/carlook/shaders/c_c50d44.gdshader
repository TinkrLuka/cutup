// Made by tools/cars/convert.mjs from the browser game. Not written by hand: change it there.
// fx.MeshBasicNodeMaterial.3
shader_type spatial;
render_mode unshaded, fog_disabled, shadows_disabled, ambient_light_disabled, cull_disabled, blend_add, depth_draw_never;
uniform float f_on;
uniform float f_t;
uniform float m_opacity;
varying vec2 vy0;
varying float vy1;
void vertex() {
	vec3 position = VERTEX;
	vec3 positionLocal;
	vec3 v_positionView;
	mat4 modelViewMatrix;

	positionLocal = position;
	float c0 = ( ( UV.y * UV.y ) * 0.035 );
	positionLocal = vec3( ( positionLocal.x + ( sin( ( ( f_t * 47.0 ) - ( UV.y * 6.0 ) ) ) * c0 ) ), ( positionLocal.y + ( sin( ( ( f_t * 61.0 ) - ( UV.y * 5.0 ) ) ) * c0 ) ), ( ( positionLocal.z * ( ( ( sin( ( f_t * 83.0 ) ) * 0.1 ) + ( sin( ( f_t * 131.0 ) ) * 0.07 ) ) + 1.0 ) ) * ( ( f_on * 0.75 ) + 0.25 ) ) );
	vy0 = UV;
	vy1 = CUSTOM0.x;
	modelViewMatrix = ( VIEW_MATRIX * MODEL_MATRIX );
	v_positionView = ( modelViewMatrix * vec4( positionLocal, 1.0 ) ).xyz;
	VERTEX = positionLocal;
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

	DiffuseColor = vec4( ( ( ( mix( mix( vec3( 0.05, 0.22, 1.0 ), vec3( 0.3, 0.05, 0.8 ), vy0.y ), vec3( 0.45, 0.75, 1.0 ), vy1 ) * vec3( mix( 0.75, 2.2, vy1 ) ) ) * vec3( pow( ( 1.0 - vy0.y ), 1.2 ) ) ) * vec3( f_on ) ), 1.0 );
	DiffuseColor.w = ( DiffuseColor.w * m_opacity );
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

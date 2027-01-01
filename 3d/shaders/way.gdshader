// A way on the map: a flat roll of clay with a thick black line around it, lit from behind.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;

instance uniform vec4 tone : source_color = vec4(1.0);
instance uniform float long = 6.0; // how many times as long as wide

varying flat float side; // 1: the upper edge of the drawing lies at the back

void vertex() {
	side = -normalize(MODEL_MATRIX[2].xyz).z;
}

void fragment() {
	vec2 p = (UV - 0.5) * 2.0 * vec2(long, 1.0);
	p.x = max(0.0, abs(p.x) - long + 1.0);
	float d = length(p), soft = fwidth(d) * 0.9;
	float inside = 1.0 - smoothstep(0.6 - soft, 0.6 + soft, d), height = (UV.y - 0.5) * 2.0 * side / 0.6;
	vec3 c = tone.rgb * (0.86 + 0.14 * smoothstep(-0.6, 0.8, height));
	ALBEDO = mix(vec3(0.0025, 0.0018, 0.006), c, inside);
	ALPHA = (1.0 - smoothstep(1.0 - 2.0 * soft, 1.0, d)) * tone.a;
}

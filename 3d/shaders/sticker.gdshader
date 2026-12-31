// The picture of an item with round corners, a golden frame and a thick black line.
shader_type spatial;
render_mode unshaded, depth_draw_never, cull_disabled, shadows_disabled;

uniform sampler2D picture : source_color, filter_linear_mipmap;
uniform float alpha = 1.0;

void fragment() {
	vec2 p = (UV - 0.5) * 2.3; // the picture goes from -1 to 1
	vec2 q = abs(p) - vec2(0.72);
	float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.28, w = fwidth(d);
	vec3 c = texture(picture, p * 0.5 + 0.5).rgb;
	c = mix(c, vec3(0.7, 0.46, 0.13), smoothstep(-0.08 - w, -0.08, d));
	c = mix(c, vec3(0.0015, 0.0015, 0.0037), smoothstep(-w, 0.0, d));
	ALBEDO = c;
	ALPHA = alpha * (1.0 - smoothstep(0.14 - w, 0.14, d));
}

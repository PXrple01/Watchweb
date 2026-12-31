// Behind the menus: the land gets soft the further it is away, and the edges of the picture a bit darker.
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform float much = 1.0; // 0: nothing at all, 1: everything

void fragment() {
	float far = smoothstep(0.66, 0.42, UV.y), near = smoothstep(0.86, 1.05, UV.y), soft = max(far, near * 0.7) * much;
	vec2 step_of = SCREEN_PIXEL_SIZE * soft * 3.4;
	float level = soft * 1.7;
	vec3 c = textureLod(screen, SCREEN_UV, level).rgb * 2.0;
	for (int i = 0; i < 6; i++) {
		float a = float(i) * 1.0472 + 0.4;
		c += textureLod(screen, SCREEN_UV + vec2(cos(a), sin(a)) * step_of, level).rgb;
	}
	c /= 8.0;
	vec2 q = (UV - vec2(0.5, 0.46)) * vec2(1.0, 1.15);
	float edge = smoothstep(0.25, 0.82, length(q));
	c *= mix(vec3(1.0), vec3(0.72, 0.68, 0.86), much) * mix(vec3(1.0), vec3(0.46, 0.4, 0.62), edge * much);
	COLOR = vec4(c, 1.0);
}

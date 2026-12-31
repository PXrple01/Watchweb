// Behind the menus: the land gets soft the further it is away, and everything turns bright and pastel like a morning.
shader_type canvas_item;
render_mode unshaded;

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform float much = 1.0; // 0: nothing at all, 1: everything

void fragment() {
	float far = smoothstep(0.66, 0.42, UV.y), near = smoothstep(0.86, 1.05, UV.y), soft = max(far, near * 0.7) * much;
	vec2 step_of = SCREEN_PIXEL_SIZE * soft * 2.4;
	float level = soft * 1.3;
	vec3 c = textureLod(screen, SCREEN_UV, level).rgb * 2.0;
	for (int i = 0; i < 6; i++) {
		float a = float(i) * 1.0472 + 0.4;
		c += textureLod(screen, SCREEN_UV + vec2(cos(a), sin(a)) * step_of, level).rgb;
	}
	c /= 8.0;
	// Dark colours are lifted, bright ones stay: like a thin white glaze over the clay
	vec3 day = pow(c, vec3(0.62));
	day = 1.0 - (1.0 - day) * (1.0 - vec3(0.36, 0.3, 0.42) * 0.62);
	day = mix(vec3(dot(day, vec3(0.3, 0.55, 0.15))), day, 1.08);
	c = mix(c, clamp(day, 0.0, 1.0), much);
	COLOR = vec4(c, 1.0);
}

// Petals, snow, sparks: each one drifts on its own way and comes back on the other side.
shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, skip_vertex_transform;

uniform vec3 room = vec3(19.0, 7.0, 13.0);
uniform float size = 0.08;
uniform float fall = -0.4;
uniform vec2 way = vec2(0.5, 0.1);
uniform float spin = 1.0;
uniform float glow = 0.0;
varying vec2 at;
varying flat float seen;

void vertex() {
	vec4 own = INSTANCE_CUSTOM;
	vec3 from = MODEL_MATRIX[3].xyz;
	float t = TIME * own.z;
	float high = fract(from.y + t * fall / room.y);
	float x = mod(from.x * room.x + t * way.x + sin(t * 0.5 + own.x * TAU) * 0.6 + room.x, room.x * 2.0) - room.x;
	float z = mod(from.z * room.z + t * way.y + cos(t * 0.4 + own.y * TAU) * 0.5 + room.z, room.z * 2.0) - room.z;
	vec4 p = VIEW_MATRIX * vec4(x, high * room.y - 1.5, z, 1.0);
	at = VERTEX.xy;
	float a = t * spin + own.x * TAU;
	vec2 flat_one = mat2(vec2(cos(a), sin(a)), vec2(-sin(a), cos(a))) * (VERTEX.xy * vec2(1.0, mix(1.0, 0.35 + 0.5 * abs(sin(t * 0.8 + own.y * 6.0)), min(1.0, spin))));
	p.xy += flat_one * size * (0.7 + own.y * 0.6) * mix(1.0, 2.2, glow);
	VERTEX = p.xyz;
	NORMAL = vec3(0.0, 0.0, 1.0);
	float life = smoothstep(0.0, 0.12, high) * (1.0 - smoothstep(0.85, 1.0, high));
	seen = life * mix(1.0, 0.55 + 0.45 * sin(t * 1.3 + own.x * 20.0), glow);
}

void fragment() {
	float d = length(at), w = fwidth(d);
	vec3 c = COLOR.rgb;
	ALBEDO = c;
	ALPHA = seen * mix(0.85 * (1.0 - smoothstep(1.0 - w * 1.5, 1.0, d)), (1.0 - smoothstep(0.2, 0.36, d)) + 0.35 * pow(max(0.0, 1.0 - d), 2.0), glow);
}

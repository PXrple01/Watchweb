// At night you only see what is close to you.
shader_type canvas_item;
uniform vec2 middle;
uniform float reach = 300.0;
varying vec2 at;
void vertex() { at = VERTEX; }
void fragment() {
	float d = length((at - middle) * vec2(1.0, 1.2)) / reach;
	COLOR = vec4(0.02, 0.02, 0.055, 0.9 * smoothstep(0.55, 1.0, d));
}

// The thick black line of a comic: the same body again, a bit larger and seen from the inside.
// It is only drawn where the figure itself is not (see comic.gdshader), so it always stays outside.
shader_type spatial;
render_mode unshaded, cull_front, shadows_disabled, depth_draw_never;
stencil_mode read, compare_not_equal, 0;

instance uniform float rim : instance_index(2) = 0.055; // how thick it is, in the size of the world
uniform vec4 ink : source_color = vec4(0.02, 0.02, 0.047, 1.0);

#include "res://shaders/flow.gdshaderinc"

void vertex() {
	float grown = length(MODEL_MATRIX[0].xyz);
#ifdef STILL
	VERTEX += NORMAL * rim / max(grown, 0.0001);
#else
	VERTEX = flowing(VERTEX) + NORMAL * rim / max(grown, 0.0001);
	VERTEX = resting(VERTEX, MODEL_MATRIX, 0.03);
#endif
}

void fragment() {
	ALBEDO = ink.rgb;
}

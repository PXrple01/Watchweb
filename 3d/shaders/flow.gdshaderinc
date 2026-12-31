// Cloth that hangs down: the further away from where it is fixed, the more it stays behind and waves.
instance uniform vec4 flow : instance_index(3) = vec4(0.0); // how far its end is to the side (x) and to the back (y), how much it waves, where in the wave it is
instance uniform vec2 hang : instance_index(4) = vec2(0.0, 0.0); // the height where it is fixed and how long it is, 0 is no cloth

vec3 flowing(vec3 p) {
	if (hang.y <= 0.0) return p;
	float w = clamp((hang.x - p.y) / hang.y, 0.0, 1.0);
	w *= w;
	float around = atan(p.x, p.z);
	vec2 wave = normalize(p.xz + vec2(0.0001)) * sin(flow.w + around * 3.0 + p.y * 0.22) * flow.z * w;
	vec2 far = flow.xy * w + wave;
	return p + vec3(far.x, dot(far, far) * 0.012 * w, far.y);
}

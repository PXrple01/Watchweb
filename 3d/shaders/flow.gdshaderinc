// Cloth that hangs down: the further away from where it is fixed, the more it stays behind and waves.
instance uniform vec4 flow : instance_index(3) = vec4(0.0); // how far its end is to the side (x) and to the back (y), how much it waves, where in the wave it is
instance uniform vec2 hang : instance_index(4) = vec2(0.0, 0.0); // the height where it is fixed and how long it is, 0 is no cloth

instance uniform vec4 ground : instance_index(5) = vec4(0.0, 0.0, 0.0, -1000.0); // what it stands on: where it looks and how far away it lies. All 0 is nothing

vec3 flowing(vec3 p) {
	if (hang.y <= 0.0) return p;
	float w = clamp((hang.x - p.y) / hang.y, 0.0, 1.0);
	w *= w;
	float around = atan(p.x, p.z);
	vec2 wave = normalize(p.xz + vec2(0.0001)) * sin(flow.w + around * 3.0 + p.y * 0.22) * flow.z * w;
	vec2 far = flow.xy * w + wave;
	return p + vec3(far.x, dot(far, far) * 0.012 * w, far.y);
}

// Clay that touches the ground lies down on it instead of running into it, and so does its black line
vec3 resting(vec3 p, mat4 place, float high) {
	float deep = ground.w + high - dot((place * vec4(p, 1.0)).xyz, ground.xyz);
	if (deep > 0.0) p += inverse(mat3(place)) * ground.xyz * deep;
	return p;
}

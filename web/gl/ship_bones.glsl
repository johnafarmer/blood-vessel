// The bones of a mast. Each one turns on the one below it, in the plane of the keel: y, z, how far it leans to the bow, and how far it has slid into the one below.
uniform vec4 uBones[17];
void boned(float which, inout vec3 p, inout vec3 n) {
  vec4 b = uBones[int(which + .5)]; float c = cos(b.z), s = sin(b.z);
  p = vec3(p.x, b.x + p.y * b.w * c + p.z * s, b.y - p.y * b.w * s + p.z * c); n = vec3(n.x, n.y * c + n.z * s, n.z * c - n.y * s);
}

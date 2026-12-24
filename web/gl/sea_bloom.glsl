// One step of the bloom: down to a picture half the size, or back up over the larger one.
uniform sampler2D uFrom;
uniform vec3 uStep;
varying vec2 vAt;
void main() {
#ifdef DOWN
  vec3 c = vec3(0.); float all = 0.;
  for (int i = 0; i < 4; i++) {
    vec3 s = min(texture2D(uFrom, vAt + uStep.xy * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb, vec3(40.)); float l = max(s.r, max(s.g, s.b));
    // One very bright point among dark ones would flicker, so it counts for less.
    float w = uStep.z > 0. ? 1. / (1. + l) : 1.; c += s * w * (uStep.z > 0. ? smoothstep(.75, 2.6, l) : 1.); all += w;
  }
  gl_FragColor = vec4(c / all, 1.);
#else
  vec3 c = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(uFrom, vAt + uStep.xy * vec2(x, y)).rgb * float((2 - abs(x)) * (2 - abs(y))) / 16.;
  gl_FragColor = vec4(c * .85, 1.);
#endif
}

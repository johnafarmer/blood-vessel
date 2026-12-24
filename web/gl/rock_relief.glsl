// From where every point of a skin lies: which way it faces, how open it is to the light around, and its four numbers for the material, softened for far away.
varying vec2 vAt;
uniform sampler2D uFrom, uLook;
uniform vec4 uStep;
layout(location = 1) out highp vec4 look_;
vec3 at_(vec2 q) { return textureLod(uFrom, uStep.z > .5 ? q : clamp(q, uStep.xy * .5, 1. - uStep.xy * .5), 0.).xyz; }
void main() {
  vec3 p = at_(vAt);
  vec2 dx = vec2(uStep.x, 0.), dy = vec2(0., uStep.y);
  vec3 a = at_(vAt + dx) - at_(vAt - dx), b = at_(vAt + dy) - at_(vAt - dy);
  vec3 n = cross(a, b) * uStep.w; float l = length(n);
  n = l > 1e-9 ? n / l : vec3(0., 1., 0.);
  // Looks around over the skin at four distances: whatever stands over the plane of this point takes light from it.
  float wide = max(length(a) * .5, .02), high = max(length(b) * .5, .02), closed = 0., all = 0.;
  float turn = hash(gl_FragCoord.xy) * 6.2831853;
  for (int r = 0; r < 4; r++) {
    float reach = 2.2 * pow(3.1, float(r));
    for (int i = 0; i < 10; i++) {
      float w = turn + float(i) * .62831853 + float(r) * .3;
      vec2 step_ = clamp(vec2(cos(w) / wide, sin(w) / high) * reach * uStep.xy, vec2(-.2), vec2(.2));
      vec3 to = at_(vAt + step_) - p; float far = length(to);
      closed += clamp(dot(to / max(far, .001), n) - .06, 0., 1.) * smoothstep(reach * 4., reach * .6, far); all += 1.;
    }
  }
  gl_FragColor = vec4(n, pow(clamp(1. - closed / all * 2.3, 0., 1.), 1.25));
  look_ = textureLod(uLook, vAt, 0.);
}

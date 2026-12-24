#include <life>
varying vec3 vWorld, vNormal2; varying float vAlong, vThin;
// Glow, dying, hurt.
uniform vec3 uShow;
void main() {
  vec3 v = normalize(uEye - vWorld), n = normalize(vNormal2); float nv = clamp(dot(n, v), 0., 1.), lit = 1. - smoothstep(.0, .2, vAlong - (1. - uShow.y * 1.6)) * step(.001, uShow.y);
  float run = pow(max(.5 + .5 * sin(vAlong * 17. - uTime * 2.6), 0.), 10.);
  vec3 c = mix(mix(LAVENDER, vec3(.95, .74, .68), .35) * .30, PERIWINKLE * .8, smoothstep(.1, .9, vAlong)) * (.35 + .8 * pow(1. - nv, 1.5)) * (.5 + .7 * uShow.x);
  c += vec3(.8, .88, 1.) * run * .55 * uShow.x + uShow.z * PERIWINKLE * .35;
  float a = vThin * smoothstep(1., .85, vAlong); gl_FragColor = living((c * lit + wetLight(vWorld, n, v, 60.) * .3) * a, .85 * a, vWorld);
}

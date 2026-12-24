// The wall under the coast: black wet rock with blood running down it, and ruby on its edges as long as it is under the sea.
#include <rock_cold>
varying vec2 vSkin; varying vec3 vSide, vWorld, vPlace;
uniform sampler2D uSkinNormal, uSkinLook, uStoneGrain;
uniform mat4 uLeft, uRight, uBack;
void main() {
  vec4 a = texture2D(uSkinNormal, vSkin, .6), look = texture2D(uSkinLook, vSkin); vec3 n = normalize(a.xyz); float open = a.w;
  float s = vSide.z > .5 ? vPlace.z * .3 + vPlace.x : vPlace.x - vPlace.z * .3;
  vec4 g = texture2D(uStoneGrain, vec2(s, vPlace.y) / 34.), t = texture2D(uThreads, vec2(s * .021, vPlace.y * .0030 + uTime * .021 * uRise));
  n = normalize(n + vec3(g.x - .5, g.y - .5, 0.) * 1.1);
  n = normalize((mat3(uLeft) * vSide.x + mat3(uBack) * vSide.y + mat3(uRight) * vSide.z) * n);
  vec3 v = normalize(uEye - vWorld);
  // The faces between the steps at both ends are new, and look sideways.
  float outer = smoothstep(640., 760., vPlace.x) + smoothstep(690., 810., -vPlace.x);
  vec3 face = cross(dFdx(vWorld), dFdy(vWorld)); float wide = length(face);
  if (outer > 0. && uRise > 0. && wide > 1e-6) { face /= dot(face, v) < 0. ? -wide : wide; n = normalize(n * (1. - outer * uRise * .6) + face * outer * uRise * .7 + 1e-5); }
  vec3 c = mix(vec3(.012, .010, .014), vec3(.105, .092, .092), pow(clamp(look.x * .8 + (g.z - .42) * 1.3, 0., 1.), 1.6)) * (1. - .7 * look.y);
  // Blood runs in the hollows between the buttresses.
  float run = smoothstep(.44, .68, t.b * .55 + t.r * .35 + look.w * .28 - open * .14) * uRise;
  c = mix(c, vec3(.190, .0070, .0130) * (.25 + 1.6 * t.r * t.r), run); n = normalize(n + vec3((t.g - .5) * run * .9, 0., 0.));
  c *= mix(.10, 1., open);
  vec3 light = skyAround(vWorld, n) + uLightColor * lightReach(vWorld) * max(dot(n, uLightDir), 0.);
  vec3 o = c * light, cold = coldOn(n, v, mix(18., 60., run)); float reach = coldAt(vWorld) * open;
  o += reach * COLD * (c * cold.x * .9 + cold.y * (.035 + run * .12 * t.r) + cold.z * mix(.045, .02, run));
  if (vWorld.y < 0.) {
    vec3 to = normalize(lightUnder() + vec3(0., .35, 0.)); float up = smoothstep(.35, .95, dot(n, to)) * pow(open, 3.);
    o += uSeaLight * lightDown(-vWorld.y * .8) * vec3(1.5, .046, .064) * up * smoothstep(0., -6., vWorld.y) * (.3 + 1.2 * shaftAt(vWorld, 2.));
  }
  o *= mix(1., .22, smoothstep(-2740., -3000., vWorld.z) * uRise);
  o += gapOn(vWorld, n, v, c, run) * open;
  // From the far rim down it is black and swallows even the haze. Only the edge of it stands out, a thin hard line.
  float back = smoothstep(.10, .75, vSide.y) * uRise, edge = smoothstep(-74., -44., vPlace.y);
  vec3 far = seen(o, vWorld);
  gl_FragColor = vec4(mix(far, vec3(.0011, .0006, .0010) + (o + reach * COLD * .020) * edge * edge, back), 1.);
}

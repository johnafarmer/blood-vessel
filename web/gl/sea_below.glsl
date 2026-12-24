// The blood between the eye and everything solid, laid over the whole picture when the eye is under the surface. Light falls through it in shafts.
#include <air>
varying vec2 vAt;
uniform mat4 uUnclip;
void main() {
  float depth = texture2D(uSceneDepth, vAt).x;
  vec4 p = uUnclip * vec4(vAt * 2. - 1., depth * 2. - 1., 1.);
  vec3 world = p.xyz / p.w, d = world - uEye; float far = length(d); d /= far;
  // What has an alpha of 0 brings its own blood.
  vec4 seen = texture2D(uScene, vAt); vec3 c = mix(seen.rgb, airBelow(seen.rgb, uEye, world), clamp(seen.a, 0., 1.));
  // Veils that hang in it at several distances and drift. What stands behind one is a little paler, so the deep falls into layers.
  float veil = 0.;
  for (int i = 0; i < 3; i++) {
    float s = i == 0 ? 34. : i == 1 ? 72. : 135.; vec3 q = uEye + d * s; vec2 at_ = vec2((q.x * .8 + q.z * .6) + q.y * .35, q.y * 1.9) * (i == 0 ? .0046 : i == 1 ? .0029 : .0018) + float(i) * .37 + vec2(uTime * .0011, uTime * .0004);
    veil += (smoothstep(.30, .74, texture2D(uGrain, at_).r * .6 + texture2D(uGrain, at_ * 2.7 + .3).a * .4) - .34) * smoothstep(s * .55, s * 1.15, far) * (i == 0 ? .5 : .85);
  }
  c += bloodGlow(min(uEye.y + d.y * 30., 0.), d) * veil * 1.0 * (1. - exp(-far * .02));
  // Shafts. They fan out from one point over the surface, and each is as bright all along as the place where it came in. So the light on the way of this look is
  // gathered in steps that are even on the surface, not on the way: neighbours along a shaft then look up the same places, and it stays clean without many steps.
  vec3 from = shaftSource(), up = from - uEye; vec2 reach = d.xz * up.y - up.xz * d.y; float m = max(length(reach), 1e-3), sum = 0., last = 0.; vec2 at = from.xz - up.xz * from.y / up.y, along = reach / m;
  const int STEPS = 10; float most = from.y * far * m / (up.y * max(up.y - d.y * far, 1.)); if (d.y * far > up.y) most = 400.;
  for (int i = 0; i < STEPS; i++) {
    float t = (float(i) + .5) / float(STEPS), r = 150. * t * t * .9 + 2. * t, s = r * up.y * up.y / max(from.y * m + r * up.y * d.y, 1e-3); if (from.y * m + r * up.y * d.y <= 0. || s > far * 1.2) break;
    float y = uEye.y + d.y * s; if (y > 4.) break;
    sum += shaftIn(at + along * r, from, 0.) * min(s - last, 40.) * exp(-s * .0090 + min(y, 0.) * .034) * smoothstep(far * 1.2, far * .7, s) * smoothstep(4., -5., y); last = s;
  }
  c += (uSeaLight * .55 + uLightColor * .60) * vec3(.86, .036, .080) * 15. * (1. - exp(-sum / 15.)) * .056;
  gl_FragColor = vec4(c, 1.);
}

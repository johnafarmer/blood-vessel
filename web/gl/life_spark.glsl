#include <life>
varying vec3 vWorld; varying vec4 vLook; varying float vAge; varying vec3 vPull;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.; q = vec2(dot(q, vPull.xy), dot(q, vec2(-vPull.y, vPull.x)) * vPull.z); float r = dot(q, q); if (r > 1.) discard;
  float kind = vLook.x, leave = 1. - vAge; vec4 c;
  if (kind < .5) {
    // A bubble: air in blood, lit on the side the light comes from, dark on the other, and soon gone.
    float up = .5 - .5 * (q.y * .9 + q.x * .3), rim = smoothstep(.25, .85, r) * smoothstep(1., .80, r) * up * up, spot = exp(-dot(q - vec2(-.25, -.45), q - vec2(-.25, -.45)) * 14.);
    vec3 light = uSeaLight * lightDown(-vWorld.y) * vec3(.95, .50, .52) + vec3(.016, .011, .013);
    float a = (rim * .75 + .10) * leave * min(vLook.w, 1.); c = living(light * (rim * .9 + spot * 1.7) * leave * leave * vLook.w, a * .14, vWorld);
  } else if (kind < 1.5) {
    float beat = .5 + .5 * sin(uTime * (9. + 9. * vLook.z) + vLook.z * 60.);
    vec3 tone = mix(PERIWINKLE, vec3(.86, .90, 1.), smoothstep(.30, .0, vAge) * .7 + .2 * beat);
    c = vec4(airGlow(tone * (1.5 * exp(-r * 10.) + .22 * exp(-r * 3.) * leave) * leave * leave * (.5 + beat) * vLook.w * 2., vWorld), 0.);
  } else if (kind < 2.5) {
    float puff = fbm(vec3(q * 1.7 + vLook.z * 9., vAge * 1.5)) * (1. - r); float a = smoothstep(.12, .55, puff) * leave * leave * .38 * vLook.w;
    // Over the sea it has the light of the sky, in the shut ship only that of her lamps.
    vec3 day = (uSkyHigh + uSkyLow) * .75 + uLightColor * .35, lamps = vec3(.20, .105, .075) * (.5 + .5 * uLamps) + uSeaLight * vec3(.10, .05, .06);
    c = vec4(airClear(uEyeUnder > 0. || uFold > .6 ? lamps : day, vWorld) * a, a);
  } else if (kind < 3.5) {
    vec3 n = vec3(q, sqrt(1. - r)); float a = smoothstep(1., .8, r) * min(leave * 5., 1.);
    c = vec4(airClear((uSkyLow + uLightColor * .5) * mix(vec3(.34, .014, .022), vec3(.62, .05, .07), r) + uLightColor * pow(max(-n.y, 0.), 10.) * .9 + PERIWINKLE * max(vLook.w - 1., 0.) * exp(-vAge * 6.) * .5 * exp(-r * 3.), vWorld) * a, a);
  } else {
    // A flash: a soft body of light that opens and is gone.
    float ring = exp(-pow((sqrt(r) - vAge * .9) * 7., 2.));
    c = vec4(airGlow((mix(PEARL, PERIWINKLE, vAge) * exp(-r * 5.) * (1. - r) + PERIWINKLE * ring * .22 * (1. - r)) * leave * leave * vLook.w, vWorld), 0.);
  }
  gl_FragColor = c;
}

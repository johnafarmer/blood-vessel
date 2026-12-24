// Draws the wake into its two pictures from above, the second one with WAY. See sea_wake.glsl for what they hold.
// vRow: meters to the side of her path, meters behind the stem, how hard she tore it, and meters along the path, which stay with the blood.
#include <shared>
#include <sea_grain>
uniform float uWakeAlong;
varying vec4 vRow;
varying vec2 vPlace;
/** A sharp little crest at `at`: hollow on both sides, steeper on the outer one. */
float crest(float o, float at, float wide) { float x = (o - at) / wide; return exp(-(sqrt(x * x + .012) - .11) * (x > 0. ? 1.9 : .78)); }
float line(float o, float at, float wide) { float x = (o - at) / wide; return exp(-x * x); }
/** How far out the arm lies so many meters behind the stem. */
float armAt(float s) { return 1.1 + 8.5 * (1. - exp(-s / 11.)) + .30 * s; }
void main() {
  float o = abs(vRow.x), side = sign(vRow.x), s = vRow.y, on = vRow.z; if (s < 0. || on <= 0.) discard;
#ifdef WAY
  gl_FragColor = vec4(o / armAt(s), uWakeAlong - vRow.w, side > 0. ? 1. : 0., s); return;
#endif
  vec4 slow = texture2D(uGrain, vPlace * .0037 + .3), quick = texture2D(uGrain, vPlace * .017);
  float open = min(s / 70., 1.), wander = ((slow.r - .5) * 4.2 + (quick.r - .5) * 1.6) * open, arm = armAt(s);
  // The arm is one long crest, with others behind it that start one after the other. Their height comes and goes along them.
  float high = 0., froth = 0.;
  for (int k = 0; k < 4; k++) {
    float f = float(k), at = arm * (1. - .155 * f) - f * .8 + wander * (1. - .1 * f), wide = (1.05 + .0080 * s + .9 * exp(-s / 30.)) * (1. - .13 * f), beat = .55 + .45 * sin(s * (.115 - .012 * f) - f * 1.9 + (side > 0. ? 1.3 : 0.) + (slow.a - .5) * 7.);
    float tall = (k == 0 ? 1.95 * exp(-s / 240.) + .45 * exp(-s / 520.) : (1.05 - .20 * f) * exp(-s / 190.) * smoothstep(8. * f, 40. + 14. * f, s)) * mix(1., beat, .45);
    high += crest(o, at, wide) * tall * smoothstep(0., 6., s) * mix(.30, 1., smoothstep(30., 80., s));
    froth = max(froth, (line(o, at + wide * .20, .30 + .0045 * s) + .45 * line(o, at + wide * 1.5, .8 + .014 * s)) * (k == 0 ? 1.20 * exp(-s / 420.) + .12 : (.86 - .09 * f) * exp(-s / 260.) * smoothstep(8. * f, 40. + 14. * f, s)) * mix(1., beat, .35));
  }
  // Astern: one broad lane of churned blood, torn into strands that run along it, with soft uneven sides.
  float b = s - 41., torn = 0.;
  if (b > 0.) {
    float in_ = 5.2 + .13 * b + wander * .8, run = uWakeAlong - vRow.w; torn = smoothstep(in_ * 1.12, in_ * .55, o) * smoothstep(0., 5., b);
    vec4 long_ = texture2D(uGrain, vec2(run * .0052, vRow.x / in_ * .46 + .4)), short_ = texture2D(uGrain, vec2(run * .0171 + .3, vRow.x / in_ * 1.15));
    float strand = smoothstep(.38, .68, long_.b * .5 + short_.b * .5), lump = quick.a * .6 + slow.a * .4;
    high = mix(high, high * .25, torn) + torn * ((strand - .45) * .85 + (lump - .5) * .8) * exp(-b / 130.);
    froth = max(froth, torn * (.40 + .50 * strand * (.55 + .9 * lump)) * (.92 * exp(-b / 120.) + .16));
  }
  // Beside the hull a wave stands up and falls over itself, and leaves a band of lace that widens aft.
  float hull = 4.7 * min(1., pow(max(s - .4, 0.) / 16., .7)), beside = o - hull, along = smoothstep(47., 40., s) * step(.2, s), band = along * smoothstep(4.4 + .15 * s, .4, beside);
  high += along * exp(-max(beside, 0.) / 2.2) * (.45 * exp(-s / 14.) + .24); froth = max(froth, band * (.38 + .72 * quick.a));
  // Between her side and the arm the bow wave has just fallen over: a fan of torn lace that thins out aft.
  float fan = smoothstep(arm + 1.4, arm - 1.2, o - wander) * smoothstep(1., 5., s) * exp(-s / 46.) * (1. - torn); froth = max(froth, fan * (.36 + .72 * quick.a)); high += fan * (slow.a - .45) * .5;
  float fresh = clamp(max(line(o, arm + wander, 1. + .012 * s) * exp(-s / 120.), max(torn * .8, max(band, fan))), 0., 1.), hers = smoothstep(1.12, .98, (o - wander) / arm) * exp(-s / 420.);
  gl_FragColor = vec4(high, clamp(froth, 0., 1.), fresh, max(hers, band)) * on;
}

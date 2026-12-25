// The sky as a color for every direction: air, clouds with the light behind them, sun, rays and far rain, and by night stars, their band and the moon.
// `eyes` is 1 for the sky that is looked at, and 0 for the one that is mirrored: that has no sun, moon or stars of its own, the sea adds them itself.
#ifndef OCEAN_SKY
#define OCEAN_SKY
#include <shared>
#include <noise>
#include <sea_grain>
uniform sampler2D uCloud;
uniform vec3 uCloudThin, uCloudThick, uSunSeen;
uniform vec4 uBand;

/** The clouds' texture as sharp as the picture allows, or `lod` steps softer. For the small map that is mirrored, `lod` is the step itself. */
vec4 cloudTex(vec2 q, float lod, float eyes) { return eyes > 0. ? texture2D(uCloud, q, lod) : textureLod(uCloud, q, lod + 1.5); }

/** How much cloud there is, 0 to 1, at a place on the flat ceiling they hang from. The fine parts eat into the edges of the great ones. */
float cloudAt(vec2 q, float lod, float fine, float eyes) {
  float big = cloudTex(q * vec2(.047, .062) + .21, lod, eyes).r, mid = cloudTex(q * vec2(.128, .171) + .57, lod, eyes).g;
  return .5 + (big - .5) * 1.05 + (mid - .5) * .34 + (fine > 0. ? (cloudTex(q * vec2(.41, .52), lod, eyes).b - .5) * .12 + (cloudTex(q * vec2(1.31, 1.77) + .3, lod, eyes).b - .5) * .055 + (cloudTex(q * vec2(3.9, 5.1), lod, eyes).g - .5) * .022 : 0.);
}

vec3 stars(vec3 d) {
  vec3 c = vec3(0.);
  for (int k = 0; k < 2; k++) {
    float many = k == 0 ? 62. : 150.; vec3 p = d * many, i = floor(p), at = vec3(hash(i), hash(i + 17.3), hash(i + 41.9)) * .7 + .15;
    float how = hash(i + 7.7), away = length(p - i - at) / many, size = k == 0 ? .00125 : .0008;
    float bright = pow(how, k == 0 ? 26. : 13.) * (k == 0 ? 3.2 : 1.1) * (.8 + .2 * sin(uTime * (1.5 + how * 3.) + how * 90.));
    c += bright * smoothstep(size * 1.5, size * .3, away) * mix(vec3(.62, .66, 1.), vec3(1., .86, .80), hash(i + 3.1));
  }
  // The band of all the others is a dust of them, thick in its middle and torn by darker dust, with hardly a color of its own.
  float off = dot(d, uBand.xyz); vec3 way = normalize(cross(uBand.xyz, vec3(0., 1., 0.))); vec2 q = vec2(dot(d, way) * .55, off * 1.1);
  float veil = texture2D(uCloud, q * .8 + .3).a, clot = texture2D(uCloud, q * 1.9).g, lane = texture2D(uCloud, q * vec2(1.1, 2.6) + .6).a; off += (veil - .5) * .16;
  float core = exp(-off * off * 900.) * smoothstep(.30, .72, clot), band = exp(-off * off * 130.) * smoothstep(.30, .66, veil * .6 + clot * .4) * (1. - .75 * exp(-off * off * 2600.) * smoothstep(.46, .60, lane));
  c += vec3(.030, .024, .046) * band + vec3(.062, .046, .070) * core;
  for (int k = 0; k < 2; k++) {
    float many = k == 0 ? 300. : 520.; vec3 p = d * many, i = floor(p), at = vec3(hash(i + 1.3), hash(i + 8.1), hash(i + 4.4)) * .6 + .2; float how = hash(i + 2.9);
    c += step(1. - (band * .30 + core * .34), hash(i)) * smoothstep(.34, .05, length(p - i - at)) * (.10 + 1.1 * pow(how, 9.)) * mix(vec3(.78, .76, 1.), vec3(1., .88, .84), hash(i + 6.6)) * (k == 0 ? 1. : .7);
  }
  return c;
}

/** The moon with its face. The last number is how much of it covers the sky there. */
vec4 moonFace(vec3 d) {
  const float R = .037;
  vec3 side = normalize(cross(uMoonDir, vec3(0., 1., 0.))), high = cross(side, uMoonDir); vec2 m = vec2(dot(d, side), dot(d, high)) / R; float r = dot(m, m);
  if (r > 1.05 || dot(d, uMoonDir) < 0.) return vec4(0.);
  vec2 q = m * (1. + r * .22) * .085; float seas = smoothstep(.47, .56, textureLod(uGrain, q * 1.9 + vec2(.13, .41), 1.).r), rough = textureLod(uGrain, q * 3.3 + .2, 1.).a;
  float pits = smoothstep(.10, .0, abs(length(m - vec2(-.18, -.58)) - .10)) * .25 + smoothstep(.05, .0, abs(length(m - vec2(.42, .20)) - .06)) * .2;
  return vec4(vec3(.95, .95, 1.) * (mix(1., .56, seas * .9) + (rough - .5) * .45 + pits) * (.72 + .28 * sqrt(max(1. - r, 0.))), smoothstep(1.03, .95, r));
}

vec3 sky(vec3 d, float eyes) {
  float up = max(d.y, 0.), day = 1. - uNight, open = 1. - uLightLoss, toSun = dot(d, uSunDir), sun = max(toSun, 0.), moon = max(dot(d, uMoonDir), 0.), up2 = smoothstep(-.08, .06, uSunDir.y);
  vec3 c = mix(uSkyLow, uSkyHigh, 1. - exp(-up * 5.));
  // A low sun paints the air around it, and the far side a little.
  float low = smoothstep(.42, .02, abs(uSunDir.y)) * day; vec2 flatSun = normalize(uSunDir.xz), flatD = normalize(d.xz + 1e-5); float side = dot(flatD, flatSun);
  c += uSunSeen * low * exp(-up * 6.) * (pow(max(side, 0.), 7.) * .34 + pow(max(side, 0.), 2.) * .07 + .01);
  if (eyes > 0. && uNight > .05) c += stars(d) * smoothstep(.25, 1., uNight) * open * smoothstep(.0, .22, up);

  // Clouds on a flat ceiling. They pass the light where they are thin, their undersides hang dark, and what faces the light is lit.
  vec2 q = d.xz / (up + .115) * .90; q = vec2(dot(q, vec2(.88, -.48)), dot(q, vec2(.48, .88))) + dot(uWind, vec2(.88, -.48)) * vec2(uTime * .0016, 0.);
  vec3 src = uNight > .5 ? uMoonDir : uSunDir; vec2 qs = src.xz / (max(src.y, .05) + .115) * .90; qs = vec2(dot(qs, vec2(.88, -.48)), dot(qs, vec2(.48, .88))) + dot(uWind, vec2(.88, -.48)) * vec2(uTime * .0016, 0.);
  vec2 off = qs - q; float away = length(off); off /= max(away, .001); float near = cloudAt(q, 0., 1., eyes), from = .540 - uOvercast * .26 + uNight * .055;
  // Under a closed sky what shows between the clouds is a higher, paler veil of them.
  c = mix(c, uCloudThin * (.34 + .5 * cloudTex(q * vec2(.09, .16) + .4, .5, eyes).a) * (1. + .3 * pow(sun, 6.)), smoothstep(.35, .8, uOvercast) * smoothstep(.0, .12, up) * .85);
  // A rift where the sun stands, long and torn, with the clouds drawn up around it.
  vec2 rift = vec2(dot(off, vec2(.93, .37)), dot(off, vec2(-.37, .93))) * away; near -= (day * uOvercast * .150 + uNight * .11) * exp(-rift.x * rift.x * mix(2.2, 1.6, uNight) - rift.y * rift.y * mix(30., 18., uNight));
  // Steps toward the light: a short one for the billows and a long one for the banks.
  float a1 = cloudAt(q + off * min(away, .11), .4, 1., eyes), a2 = cloudAt(q + off * min(away, .50), 1.6, 0., eyes), thick = smoothstep(from, from + .10, near), depth = max(near - from, 0.) * 6.;
  float rim = clamp((near - a1) * 4.5, -1., 1.), bank = clamp((near - a2) * 3.2, -1., 1.), through = exp(-depth * mix(1.9, 2.4, uStorm));
  float light = clamp(.02 + through * .70 + rim * .24 + bank * .42, 0., 1.4); vec3 cloud = mix(uCloudThick, uCloudThin, light);
  // What the sun sends through, most of it right in front, and the lit rims around it.
  float front = pow(sun, 34.) * .85 + pow(sun, 500.) * 1.4;
  cloud += uSunSeen * (front * (through * .85 + .02) + (pow(sun, 7.) * .85 + pow(sun, 40.) * 1.1) * max(rim * .8 + bank * .35, 0.) * through + pow(sun, 3.) * .05 * max(rim, 0.));
  c += uSunSeen * (pow(sun, 14.) * .20 + pow(sun, 700.) * .9) * (1. - .8 * thick);
  float lit = uNight * open * smoothstep(-.02, .10, uMoonDir.y);
  cloud += vec3(.62, .66, .92) * lit * (pow(moon, 26.) * .62 * through + pow(moon, 5.) * .050 * (.3 + through) + pow(moon, 260.) * .4) * (1. + rim * 1.1 + bank * .5);
  c += vec3(.55, .60, .95) * lit * (pow(moon, 90.) * .10 + pow(moon, 9.) * .010);
  float clears = smoothstep(.0, .035, up);
  if (eyes > 0.) {
    vec4 face = moonFace(d); c = mix(c, face.rgb * 1.15 * open, face.a * smoothstep(.1, .5, uNight));
    // The sun itself, blurred by what is in front.
    c += uSunSeen * (smoothstep(.99965, .99992, toSun) * 9. * max(1. - uOvercast * 1.6, 0.) + pow(sun, 3000.) * 3.) * up2;
    cloud += uSunSeen * (pow(sun, 1800.) * 4.5 * through + pow(sun, 700.) * 1.1 * through) * up2;
  }
  c = mix(c, cloud, thick * clears * mix(.90, 1., uOvercast));

  // Further than that ceiling reaches, clouds stand low in rows one behind the other, smaller and paler the lower they are, until the haze has them.
  float turn_ = atan(d.z, d.x) * .15915494, row = exp(-up * up * 42.) * smoothstep(.12, .55, uOvercast + uStorm);
  if (row > .02) {
    float drift = uTime * .00012, tall = sqrt(up + .004); vec2 g = vec2(turn_ * 3. + drift, tall * 1.55), g2 = vec2(turn_ * 8. + drift * 2., tall * 3.7 + .3);
    float mass = textureLod(uCloud, g, eyes > 0. ? .6 : 2.).g * .60 + textureLod(uCloud, g2, eyes > 0. ? .4 : 2.).g * .40, over = textureLod(uCloud, g + vec2(0., .035), 1.5).g * .60 + textureLod(uCloud, g2 + vec2(0., .06), 1.5).g * .40, stands = smoothstep(.455, .56, mass);
    vec3 bank_ = mix(uCloudThick, uCloudThin, clamp(.34 + (mass - over) * 3.2, .0, .95)); bank_ = mix(bank_, uSkyLow, .66 * exp(-up * 9.)); bank_ += uSunSeen * pow(sun, 9.) * .30 * (1. - stands * .6);
    c = mix(c, bank_, stands * row * .92);
  }

  // Rays that fall out of the rift, down and to both sides, some broad and some thin.
  if (uSunDir.y > .02 && day > .1) {
    vec3 x = normalize(cross(uSunDir, vec3(0., 1., 0.))), y = cross(x, uSunDir); vec2 m = vec2(dot(d, x), dot(d, y)); float far = length(m), turn = atan(m.x, -m.y);
    float ray = textureLod(uCloud, vec2(turn * .19 + .33, .37 + uTime * .0005), 4.).a * .55 + textureLod(uCloud, vec2(turn * .55, .71 - uTime * .0009), 4.5).a * .45;
    c += uSunSeen * (.10 + smoothstep(.47, .60, ray)) * .46 * exp(-(turn - .35) * (turn - .35) * 1.3) * smoothstep(.02, .10, far) * exp(-far * 3.1) * smoothstep(.2, .7, uOvercast) * step(0., toSun);
  }
  // At the end one last slash of cold light, high on the right.
  if (uLightLoss > 0. && eyes > 0.) { vec3 at = normalize(vec3(.62, .70, -.86)), along = normalize(vec3(.75, .62, .1)), over = cross(at, along); float m = dot(d, over), l = dot(d, along); vec2 g = vec2(l * .25, m * 1.4); float torn = texture2D(uGrain, g + vec2(uTime * .001, 0.)).b * .6 + texture2D(uGrain, g * 2.3 + .4).a * .5;
    c += vec3(.52, .52, .60) * uLightLoss * (1. - uLightLoss * .6) * exp(-m * m * 60.) * smoothstep(.40, .85, torn) * smoothstep(.62, .96, dot(d, at)) * .8; }
  // Rain, far off, in slanting curtains under the darkest cloud.
  float az = atan(d.z, d.x), where = smoothstep(.52, .70, textureLod(uGrain, vec2(az * .23 + .55, .13), 3.).r + uStorm * .12);
  float rain = where * (.55 + .9 * textureLod(uGrain, vec2(up * .22 + .4, az * 1.6 + up * .55), 1.).b) * smoothstep(.34, .05, up) * uOvercast;
  c = mix(c, mix(uCloudThick, uSkyLow, .42), clamp(rain * .55, 0., .8));
  // Everything far is lost in the air that lies on the water.
  return mix(c, uSkyLow * (1. + low * .25 * max(side, 0.)), exp(-up * 34.) * .85);
}
#endif

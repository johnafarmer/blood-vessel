// One speck of a trail. It belongs to a place on the way the skate swam and stays there, spreads slowly, and is carried round by small eddies.
#include <life>
// Where the ways are: a row of places for each trail, turning round so that a place keeps its column. Newest column of each, and how many places it has.
uniform highp sampler2D uWays;
uniform vec4 uTurns[5];
uniform float uKind, uCrowd, uFace;
// Chance numbers for this speck: which column and how far to the next, and four for its place and size.
attribute vec4 aSeed; attribute vec4 aDice;
varying vec3 vWorld; varying vec3 vLight; varying float vSoft;

vec4 way(int trail, int back) { ivec4 t = ivec4(uTurns[trail] + .5); int n = clamp(back, 0, t.y - 1); return texelFetch(uWays, ivec2((t.x - n + t.y * 8) % t.y, trail), 0); }

void main() {
  int trail = int(aSeed.w + .5); ivec4 t = ivec4(uTurns[trail] + .5);
  // The column never changes, so how far back it lies is counted from the newest.
  int back = (t.x - int(aSeed.x) + t.y * 8) % t.y; float age = float(back) + 1. - aSeed.y;
  vec4 a = way(trail, back - 1), b = way(trail, back), c = way(trail, back + 1), d = way(trail, back + 2);
  float f = 1. - aSeed.y;
  // Column `back` and the older one after it.
  vec3 at = b.xyz + .5 * f * (c.xyz - a.xyz + f * (2. * a.xyz - 5. * b.xyz + 4. * c.xyz - d.xyz + f * (3. * (b.xyz - c.xyz) + d.xyz - a.xyz)));
  float power = mix(b.w, c.w, f), gap = distance(b.xyz, c.xyz);
  vec3 go = normalize(c.xyz - a.xyz + vec3(1e-4)), side = normalize(cross(go, vec3(0., 1., 0.)) + vec3(1e-4)), up = cross(side, go);
  float main_ = trail == 0 ? 1. : 0., share = age / float(t.y);

  // Dense along a core of loose strands that wind around each other, thin outside it, and nowhere the same width.
  float mark = float(int(aSeed.x)) + aSeed.y, lump = noise(vec2(mark * .085, float(trail) * 7.)), knots = noise(vec2(mark * .31, 4.));
  float wide = main_ > .5 ? (.42 + 2.1 * smoothstep(0., .13, share) + .7 * smoothstep(.2, 1., share)) * (.55 + 1.0 * lump) * mix(.72, 1.15, smoothstep(.6, 1.5, gap)) + .011 * distance(b.xyz, uEye) : .10 + .5 * share;
  // Far off it draws together into one even line.
  float off_ = smoothstep(35., 115., distance(b.xyz, uEye)); lump = mix(lump, .5, off_); knots = mix(knots, .5, off_); wide = mix(wide, .30 + .0050 * distance(b.xyz, uEye), off_);
  float turn = aDice.x * 6.2831853, r = pow(aDice.y, uKind > .5 ? 1.2 : 2.6);
  float strand = floor(aDice.z * 3.), wind = strand * 2.0944 + mark * .16 + uTime * .22;
  vec2 core = vec2(cos(wind), sin(wind)) * wide * .34 * step(aDice.w, .68) * (.45 + .8 * knots);
  vec2 off = core + vec2(cos(turn), sin(turn)) * r * wide * (aDice.w < .68 ? .26 : 1.25);
  at += side * off.x + up * off.y * .8;
  vec3 eddy = vec3(noise(at * .22 + uTime * .10), noise(at.zxy * .22 + 9. - uTime * .08), noise(at.yzx * .22 + 21.)) - .5; at += eddy * wide * .95 * smoothstep(0., .25, share);

  vec4 p = viewMatrix * vec4(at, 1.); float far = -p.z, lens = projectionMatrix[1][1] * uScreen.y * .5;
  vWorld = at;
  float pick = fract(aDice.z * 17.3 + aDice.x * 3.1), size, light; vec3 tone;
  if (uKind < .5) {
    // Pinpricks: most of them dust, a few that catch the eye.
    float big = pow(pick, 12.), beat = .5 + .5 * sin(uTime * (1.2 + 3.5 * aDice.x) + aDice.y * 70.);
    size = mix(.0068, .046, big * big) * (.6 + .8 * aDice.w) * (1. + .011 * min(far, 90.)); light = mix(1.5, 5.5, big) * mix(1., .20 + 2.4 * pow(beat, 8.), .8);
    tone = mix(PERIWINKLE, vec3(.90, .93, 1.), clamp(.25 + big * 1.4 + pow(beat, 6.) * .5, 0., 1.)); tone = mix(tone, LAVENDER, step(.72, aDice.x) * .6);
  } else {
    // Milk: large and very faint, it holds the pinpricks together.
    size = (.30 + .9 * pick) * (.30 + wide * .50); light = .038 * (.55 + 1.0 * lump * lump); tone = mix(PERIWINKLE, LAVENDER, .35 + .4 * aDice.w);
  }
  // Far off only the palest of it comes through.
  tone = mix(tone, vec3(.74, .80, 1.), .55 * smoothstep(12., 60., far));
  if (uKind > .5) size *= 1. + .014 * min(far, 90.);
  // The blood takes more of the green than of the blue. Living light makes up for it, or it would turn violet.
  tone *= mix(vec3(1.), exp(min(far, 170.) * vec3(-.0010, .0022, -.0016)), smoothstep(20., 70., far) * step(.001, uEyeUnder));
  float px = size * lens / far, least = uKind < .5 ? 1.15 : 2., most = uKind < .5 ? 24. * uScreen.y / 1440. : 260. * uScreen.y / 1440.;
  // Smaller than a pixel it gives up light and not size, so nothing flickers far off. Very near it grows large and soft instead of bright.
  float keep = min(px / least, 1.); light *= keep * keep; vSoft = smoothstep(2.5, 9., px); if (uKind < .5) px *= 1. + 1.1 * vSoft;
  if (px > most) { light *= most / px; px = most; }
  light *= smoothstep(1., 6.5, far) * outsideShip(at) * power * smoothstep(0., 2.5, age) * uCrowd * (.55 + .9 * lump) * clamp(gap / (trail == 0 ? 1.5 : .9), .05, 1.6);
  // Far off, what is lost to the count of specks comes back, so the way reads to its end.
  if (uKind < .5) light *= 1. + 6. * smoothstep(5., 45., far) + 9. * smoothstep(45., 120., far); else { light *= (.32 + .7 * smoothstep(12., 55., far)) * (1. - smoothstep(50., 105., far)); tone = mix(tone, vec3(.60, .62, .88), .75); }
  // Seen from above it is a soft glimmer, also where the eye looks along it and all of it falls on one spot: the swell spreads it and breaks it up.
  if (uEyeUnder <= 0.) {
    vec3 look = normalize(uEye - at); float down = max(-at.y, 0.);
    float lens_ = smoothstep(.30, .85, noise(at.xz * .16 + uTime * vec2(.35, .27)) * .6 + noise(at.xz * .47 - uTime * .3) * .5);
    px = max(px * 3.4, 3.6); light *= .8 / (1. + 6. * smoothstep(5., 45., far) + 9. * smoothstep(45., 120., far)) / (1. + far * .012) * (.16 + 1.1 * uNight) * (.25 + 1.6 * lens_) * smoothstep(.02, .22, look.y) * exp(-down * .012);
    vSoft = 1.;
  }
  vLight = tone * light; gl_Position = projectionMatrix * p; gl_PointSize = px * 2. * uFace;
  if (light < .0004 || far < .3) gl_Position = vec4(2., 2., 2., 1.);
}

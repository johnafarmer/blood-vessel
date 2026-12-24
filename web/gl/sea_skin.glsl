// The small shapes on the surface: fibres, the strands of the wake, the pull of the drain, lace, and how thin a crest is.
#ifndef OCEAN_SKIN
#define OCEAN_SKIN
#include <sea_shape>
#include <sea_wake>
uniform sampler2D uWeave;

/** What the skin does to a place: how it leans, how rough that is once it is too fine to see, how much froth there is, how much of it hangs in strands, long streaks along the waves,
    and two slow noises: `rag` bends and ends what is drawn, `where` says which faces have much of it. */
struct Skin { vec2 lean; float rough; float lace; float fibre; float streak; float rag; float where; };

vec2 weaveLean(vec4 w, vec2 along, vec2 across, float much) { return (across * (w.r - .5) + along * (w.g - .5) * .35) * much; }

/** Reflections drawn out by the wind, at two sizes, with ripples crossing them here and there. No two run side by side for long: the slope and slow noise bend them, they
    gather on some faces, leave others smooth, and come to an end. Each gives way to roughness before it is too fine to draw. `slope` is how the waves lean. */
Skin skinAt(vec2 p, vec2 wind, float far, float calm, vec3 v, vec2 slope) {
  Skin s; vec2 side = vec2(-wind.y, wind.x);
  vec4 slow = textureLod(uGrain, p * .0046, 2.), bend = textureLod(uGrain, p * .0175 + .17, 4.); s.rag = bend.a; s.where = smoothstep(.43, .60, slow.a * .35 + bend.a * .65);
  float al = dot(p, wind) - uTime * .35 + dot(slope, wind) * .8, ac = dot(p, side) + (slow.r - .5) * 16. + dot(slope, side) * .9, lean_ = (bend.r - .5) * 6.5;
  // Near the eye the finest of them are left out, or the face would look combed.
  float near = 3.5 * exp(-far / 60.), much = mix(.12, 1.25, s.where), nb = exp(-far / 130.), nc = exp(-far / 55.);
  vec4 a = texture2D(uWeave, vec2(al / 27., (ac + lean_) / 31.), near), b = texture2D(uWeave, vec2(al / 11. + .37, (ac - lean_ * .7) / 17.), near);
  // These cross the others at an angle, short and round, and only where the noise lets them.
  vec2 t = vec2(al * .80 + ac * .60, ac * .80 - al * .60); vec4 c = texture2D(uWeave, vec2(t.x / 6.1 + .11, t.y / 11.3), near * .8); float cross_ = smoothstep(.52, .68, bend.a) * (1. - .6 * s.where);
  s.lean = weaveLean(a, wind, side, .26 * calm * much * exp(-far / 480.)) + weaveLean(b, wind, side, .19 * calm * much * nb) + weaveLean(c, wind * .8 + side * .6, side * .8 - wind * .6, .17 * calm * nc * cross_);
  // Ripples that lie across the wind, along the waves: they draw what is mirrored out into long bright streaks and break it into glints.
  vec4 e = texture2D(uWeave, vec2(ac / 23. + .2, al / 8.5), near * .6), g = texture2D(uWeave, vec2(ac / 6.1, al / 2.4 + .6), near * .6); float ne = exp(-far / 110.), ng = exp(-far / 34.);
  // Whoever looks across the wind sees the fibres lie across the view already, and there the ripples keep still.
  float down = abs(dot(normalize(v.xz), wind)); down = smoothstep(.25, .80, down);
  s.lean += weaveLean(e, side, wind, .24 * calm * ne * down * mix(.6, 1.15, s.where)) + weaveLean(g, side, wind, .08 * calm * ng * down * mix(.4, 1.2, s.where));
  s.rough = calm * calm * (.0016 * (1. - nb) + .0012 * (1. - nc) + .0009); s.fibre = a.b * .4 + b.b * .35 + c.b * .25;
  s.streak = mix(a.b * .50 + b.b * .50, e.b * .62 + g.b * .38, down) + (s.where - .5) * .13 + (bend.r - .5) * .10 - .022; s.lace = max(b.a * .45 + c.a * .72, a.a * .25 + b.a * .30 + c.a * .60);
  return s;
}

/** The same in the wake, where everything is drawn out along her way. `way` is what uWakeWay holds, `hers` how much of the surface is the wake's. */
void skinWake(inout Skin s, vec4 way, float hers, vec2 world, vec2 p, float far) {
  // Which way is out, from how `way.x` changes over the picture.
  vec2 dx = dFdx(world), dy = dFdy(world), du = vec2(dFdx(way.x), dFdy(way.x)); float area = dx.x * dy.y - dx.y * dy.x;
  vec2 out_ = vec2(du.x * dy.y - du.y * dx.y, du.y * dx.x - du.x * dy.x) * sign(area); float l = length(out_); out_ = l > 1e-9 ? out_ / l : vec2(1., 0.);
  vec2 along = vec2(-out_.y, out_.x); float side = way.z > .5 ? .37 : 0.;
  // Her strands wander too, and lie thick in some places and hardly at all in others.
  way.x += (s.rag - .5) * .10;  float near = 3.6 * exp(-far / 140.), thick_ = mix(.10, 1.15, s.where);
  vec4 a = texture2D(uWeave, vec2(way.y / 96. + side, way.x * 2. + side), near), b = texture2D(uWeave, vec2(way.y / 32. + side, way.x * 5. - side), near), c = texture2D(uWeave, p.yx / vec2(7.7, 7.1)), d = texture2D(uWeave, p.yx / vec2(3.1, 2.7) + .4);
  vec2 lean = weaveLean(a, along, out_, .40 * thick_) + weaveLean(b, along, out_, .28 * thick_ * exp(-far / 260.));
  s.lean = mix(s.lean, lean, hers * .85); vec4 e = texture2D(uWeave, vec2(way.y / 19. - side, way.x * 9. + side), near); s.fibre = mix(s.fibre, a.b * .44 + b.b * .40 + e.b * .16 + (thick_ - .72) * .07, hers);
  s.lace = mix(s.lace, max(b.a * .52 + c.a * .52, c.a * .40 + d.a * .72), min(hers * 1.5, 1.));
}

/** When it drains everything is pulled into long strands toward the dark. */
void skinDrain(inout Skin s, vec2 flat_, float far) {
  vec2 o = flat_ - uVoid.xz; float d = length(o), turn = atan(o.x, o.y); vec2 along = o / d, across = vec2(along.y, -along.x);
  turn += (textureLod(uGrain, flat_ * .0021, 2.).r - .5) * .055;
  vec4 a = texture2D(uWeave, vec2(d / 210. + uTime * .05, turn * 11.)), b = texture2D(uWeave, vec2(d / 74. + uTime * .13, turn * 31.)), c = texture2D(uWeave, vec2(d / 26. + uTime * .3, turn * 83.));
  float much = smoothstep(0., .3, uDrain) * .85; vec2 lean = weaveLean(a, along, across, .40) + weaveLean(b, along, across, .30 * exp(-far / 500.)) + weaveLean(c, along, across, .22 * exp(-far / 110.));
  s.lean = mix(s.lean, lean, much); s.fibre = mix(s.fibre, a.b * .4 + b.b * .4 + c.b * .2, much); s.lace = mix(s.lace, c.a * .62 + texture2D(uWeave, vec2(d / 9. + uTime * .7, turn * 211.)).a * .52, much);
}

/** Meters of blood the light has to come through on its way to the eye. The look bends down into the wave, and this is how far it goes until it comes out on the
    other side: a meter where a crest is sharp, and never where the back of a wave is broad. `slope` is how the waves lean here. */
float seaThick(vec2 flat_, vec3 world, vec3 v, vec2 slope) {
  vec2 go = -normalize(v.xz); float down = dot(slope, go) * .55 - .42, thick = 12., before = 0., at = 0., level = 0.; vec2 from = vec2(0.);
  for (int i = 0; i < 5; i++) {
    float t = i == 0 ? 0. : .45 * exp2(float(i - 1) * 1.1); vec2 p = flat_ + go * t + uDrift; vec3 m = rollersMove(p) + textureLod(uPlaces, vec3(p / uTiles.x + .5 / 128., 0.), 0.).xyz + textureLod(uPlaces, vec3(p / uTiles.y + .5 / 128., 1.), 0.).xyz;
    if (i == 0) { level = m.y; from = m.xz; continue; }
    float dist = max(t + dot(m.xz - from, go), 0.), over = m.y - (level + down * dist);
    // Between this step and the last the look came out into the air.
    if (over < 0.) { thick = mix(at, dist, clamp(before / max(before - over, 1e-4), 0., 1.)); break; }
    before = over; at = dist;
  }
  return thick;
}
#endif

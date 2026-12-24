// The tools the coast is sculpted with. Runs once at the start, in web/view/coast/bake.js.
#ifndef OCEAN_ROCK_SHAPE
#define OCEAN_ROCK_SHAPE
const float TURN = 6.2831853;

float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
/** Sharp crests between round hollows, 0 to 1. */
float ridged(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { float n = 1. - abs(noise(p) * 2. - 1.); s += a * n * n; p = p * 2.07 + 9.1; a *= .5; } return s; }

/** Between the points of a row, smooth through every one. */
#define ALONG(row, count, t, kind) float i_ = clamp(floor(t), 0., float(count) - 2.), f_ = clamp(t - i_, 0., 1.); int k_ = int(i_); \
  kind a_ = row[max(k_ - 1, 0)], b_ = row[k_], c_ = row[k_ + 1], d_ = row[min(k_ + 2, count - 1)]; \
  return b_ + .5 * f_ * (c_ - a_ + f_ * (2. * a_ - 5. * b_ + 4. * c_ - d_ + f_ * (3. * (b_ - c_) + d_ - a_)));

struct Column { float id; float across; float edge; };
/** Which column of a row of uneven ones a place belongs to, and where on its face: -1 to 1, and how far from the crack beside it, 0 to 1. */
Column column(float x, float seed) {
  float i = floor(x);
  float a = i + .72 * (hash(vec2(i, seed)) - .5), b = i + 1. + .72 * (hash(vec2(i + 1., seed)) - .5);
  if (x < a) { b = a; i -= 1.; a = i + .72 * (hash(vec2(i, seed)) - .5); }
  else if (x > b) { a = b; i += 1.; b = i + 1. + .72 * (hash(vec2(i + 1., seed)) - .5); }
  float t = (x - a) / (b - a);
  return Column(i, t * 2. - 1., min(t, 1. - t) * 2.);
}

/** Basalt: columns in columns in columns. `s` is meters across them and along them, `broken` 0 for flowing and whole to 1 for shattered.
    Answers how far the face stands out, in meters. look: how pale, how deep in a crack, how much it is a broken top, spare. */
float strata(vec2 s, float broken, float seed, out vec4 look) {
  s.x += (noise(vec2(s.x * .018 + seed, s.y * .011)) - .5) * 15. + (noise(vec2(s.x * .06, s.y * .035 + seed)) - .5) * 4.;
  float out_ = 0., pale = 0., crack = 0., top = 0.;
  // Where it is shattered, whole stacks stand out from the rest, each with a point of its own.
  Column stack = column(s.x / 47., seed + 40.);
  float tall = s.y / (62. * (.6 + .7 * hash(vec2(stack.id, seed + 41.)))) + hash(vec2(stack.id, seed + 42.)) * 5. + stack.across * .16;
  float rise = tall - floor(tall);
  out_ += broken * broken * (pow(rise, 1.4) * smoothstep(1., .94, rise) * 31. - 11. + (hash(vec3(stack.id, floor(tall), seed)) - .5) * 22. - 7. * pow(abs(stack.across), 4.)) * smoothstep(0., .08, stack.edge);
  float wide = 27., deep = 1., keep = mix(.35, 1., broken);
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    Column c = column(s.x / wide + fk * 7.3, seed + fk * 17.);
    // A column is broken off at uneven heights, on a slant, and each piece stands a little differently.
    float each = wide * mix(4.6, 2.5, broken) * (.7 + .8 * hash(vec2(c.id, seed + 3.)));
    float y = s.y / each + hash(vec2(c.id, seed + 5.)) * 9. + c.across * .10 * (hash(vec2(c.id, seed + 6.)) - .5) * 3.;
    float piece = floor(y), up = y - piece;
    float stands = mix(hash(vec2(c.id, seed + 8. + fk)), hash(vec3(c.id, piece, seed + fk)), .45 + .45 * broken) - .5;
    float face = 1. - pow(abs(c.across), 2.6);
    float tilt = c.across * (hash(vec3(c.id, piece, seed + 2.)) - .5);
    // Pieces lean out toward their tops, so an edge of them is a row of steps with points on it.
    float shard = (pow(up, 1.6) - .4) * broken * smoothstep(1., .93, up);
    // Beside a crack every face comes down to the same depth, so the sides of it are slopes and not leaps.
    out_ += deep * (stands * 9. + face * 3.4 + tilt * 5. * keep + shard * 6.5 * step(fk, 2.)) * smoothstep(0., .14 + fk * .10, c.edge);
    float gap = smoothstep(.16, .0, c.edge), cut = smoothstep(1.3, .2, min(up, 1. - up) * each / deep / 1.6) * step(.35, hash(vec3(c.id, piece, seed + 4.)));
    out_ -= deep * (gap * 2.2 + cut * mix(1.7, .7, broken)); gap = max(gap, cut * mix(.8, .3, broken));
    crack = max(crack, gap * (.9 - fk * .15));
    top = max(top, smoothstep(.9, 1., up) * broken * (1. - fk * .25));
    pale += (hash(vec3(c.id, piece, seed + 11.)) - .5) * (.62 - fk * .1);
    wide *= .37; deep *= .36;
  }
  // Beds that were laid down flat and cut across every column.
  float bed = noise(vec2(s.y * .09 + noise(s * .02) * 3., seed));
  out_ += (smoothstep(.45, .5, bed) - .5) * 1.3 * broken;
  look = vec4(clamp(.5 + pale * .55, 0., 1.), crack, top, 0.);
  return out_;
}
#endif

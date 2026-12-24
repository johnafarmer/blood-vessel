// The face of the compass: nacre, engraved. vFace is a place on it, 0.1085 to its edge, the bow at -z.
vec3 n_out_ = normalize((vec4(normal, 0.) * viewMatrix).xyz);
float r_ = length(vFace.xz) / .1085, a_ = atan(vFace.x, -vFace.z), turn_ = a_ / 6.2831853;
vec3 to_ = normalize(cameraPosition - vWorld); vec2 q_ = vFace.xz * 30.; q_ += fbm(q_ * .8) * 1.1;
// Mother of pearl: leaves of it, each with its own tilt, so that every movement of the ship sends color over them.
vec2 sway_ = vec2(dot(n_out_, vec3(1., 0., 0.)), dot(n_out_, vec3(0., 0., 1.)));
float leaf_ = fbm(q_ * vec2(1., 1.7)), grain_ = noise(q_ * vec2(9., 2.5)), fire_ = leaf_ * 3.4 + dot(to_.xz, vec2(4., 3.)) + dot(sway_, vec2(9., -7.)) + fbm(q_ * 2.3 + 4.) * 1.3;
vec3 opal_ = .5 + .5 * cos(6.2831853 * (fire_ * .42 + vec3(.0, .33, .60)));
vec3 c_ = mix(vec3(.66, .60, .67), vec3(.98, .94, .94), smoothstep(.22, .62, leaf_ + (grain_ - .5) * .25)); c_ *= mix(vec3(1.), .66 + .68 * opal_, .55 * smoothstep(.30, .62, fbm(q_ * 1.3 + 9.)) + .18);
c_ += pow(max(.5 + .5 * sin(fire_ * 5. + grain_ * 2.), 0.), 10.) * vec3(.22, .20, .26);
// Rings, ticks, a rose of eight points, small marks between them.
float line_ = 0., w_ = fwidth(r_) + .004;
for (int i = 0; i < 4; i++) { float at_ = i == 0 ? .74 : i == 1 ? .78 : i == 2 ? .94 : .42; line_ = max(line_, 1. - smoothstep(.0, w_ * 1.6, abs(r_ - at_) - .003)); }
float tick_ = abs(fract(turn_ * 72. + .5) - .5) / 72. * 6.2831853 * r_, big_ = abs(fract(turn_ * 24. + .5) - .5) / 24. * 6.2831853 * r_;
line_ = max(line_, (1. - smoothstep(.0, w_, tick_ - .002)) * step(.78, r_) * step(r_, .84)); line_ = max(line_, (1. - smoothstep(.0, w_, big_ - .005)) * step(.78, r_) * step(r_, .89));
float k8_ = abs(fract(turn_ * 8. + .5) - .5) * 2., long_ = mod(floor(turn_ * 8. + .5), 2.) < .5 ? .74 : .52, star_ = 1. - smoothstep(-.02, .02, k8_ - .40 * (1. - r_ / long_) * step(r_, long_));
star_ *= step(r_, long_); float side_ = step(0., fract(turn_ * 8. + .5) - .5);
c_ = mix(c_, mix(vec3(.10, .045, .025), vec3(.46, .25, .11), side_), star_ * .95); c_ = mix(c_, vec3(.16, .075, .045), line_ * .85);
c_ *= mix(.35, 1., smoothstep(1., .84, r_)); diffuseColor.rgb = c_; roughnessFactor = .20 + line_ * .3;
// It glows from within, more toward the flame under its edge.
totalEmissiveRadiance += c_ * mix(vec3(1., .50, .19), vec3(1., .80, .56), smoothstep(.95, .1, r_)) * uGlow[10].w * (.7 + 1.1 * smoothstep(1., .2, r_)) + c_ * opal_ * uGlow[10].w * .25;

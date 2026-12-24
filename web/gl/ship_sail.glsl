// A sail: a membrane thin enough for the sky and the sun to come through, with veins in it. `web` is its picture: vein, the red around it, how thick the cell is, whether it is there.
vec4 web = texture2D(uVeins, vSt);
// A gust has torn it from the foot up, in strips.
if (uTorn > 0.) web.a *= smoothstep(-.012, .012, vSt.y - uTorn * (.03 + .17 * pow(texture2D(uGlass, vec2(vSt.x * 1.3, vSt.y * .22)).a, 1.6) * (.4 + .9 * texture2D(uGlass, vec2(vSt.x * 4.1, vSt.y * .5) + .4).b)));
float there = clamp((web.a - .5) / max(fwidth(web.a), .02) + .5, 0., 1.);
if (there < .04) discard;
diffuseColor.a = there;
vec3 to_ = normalize(cameraPosition - vWorld), n_ = normalize((vec4(normal, 0.) * viewMatrix).xyz); float edge = pow(1. - abs(dot(n_, to_)), 2.);
// What lies in the skin stays where it is. The light that goes over it moves: clouds pass the sun, and the cloth turns in the wind.
vec2 on = vSt * uWide; vec4 skin = texture2D(uGlass, on * .185), fine = texture2D(uGlass, on.yx * .43 + .3), sky_ = texture2D(uGlass, on * .046 + vec2(uTime * .0065, uTime * -.0024) + n_.xy * .10);
// By day the finest veins sink into the skin, here more and there less, and only what comes from the spars stands out. By moonlight every one is seen.
float few = mix(.16, .85, smoothstep(.30, .72, texture2D(uGlass, on * .021 + .4).b)), red = mix(web.r * mix(few, 1., smoothstep(.50, .92, web.r)), web.r, uNight * .8); web.g *= mix(mix(.45, 1., smoothstep(.2, .7, web.r)), 1., uNight);
float thick = smoothstep(.16, .92, web.b * .8 + (skin.a - .5) * .45 + (fine.a - .5) * .22), pass_ = smoothstep(.12, .90, sky_.b);
float glint = (pow(skin.r, 1.5) * .9 + pow(fine.r, 1.6) * .5 + pow(skin.g, 1.4) * .7) * (.25 + 1.2 * pass_) * (1. - web.r) * (1. - thick * .55);
// What it lets through: pale in a thin cell, flesh in a thick one, wine in a vein. A slanting look goes a longer way.
vec3 through = mix(vec3(.94, .82, .83), vec3(.56, .37, .40), thick); through = pow(through, vec3(1. + edge * 1.1));
through *= mix(vec3(1.), vec3(.90, .50, .50), web.g * .95); through *= mix(vec3(1.), mix(mix(vec3(.62, .17, .18), vec3(.52, .075, .095), uNight), vec3(.17, .012, .030), smoothstep(.45, 1., red)), smoothstep(0., .62, red));
vec3 reach = lightReach(vWorld), sun = uLightColor * reach; float far_ = max(dot(-to_, uLightDir), 0.), back_ = max(dot(-n_, uLightDir), 0.), facing = smoothstep(-.10, .30, dot(-n_, uLightDir) + .15), open_ = 1. - uOvercast * .25;
// The sky behind it, blurred, then the light: warm and wide around where it stands, and spread in the skin.
vec3 behind = skyLight(normalize(-to_ + n_ * .06), .14) * .72 + skyAround(vWorld, -n_) * .20; behind *= mix(.52, 1.05, pass_);
vec3 warm = mix(vec3(1.0, .74, .60), vec3(.80, .88, 1.15), uNight);
vec3 light = sun * warm * (back_ * .20 + (pow(far_, 3.) * .30 + pow(far_, 16.) * .80 + pow(far_, 220.) * 1.7) * facing) * open_ * mix(.72, 1.25, pass_);
vec3 opal = .5 + .5 * cos(6.2831853 * (web.b * 1.6 + skin.a * .8 + dot(to_, n_) * 1.3 + sky_.b * .5 + vec3(.05, .34, .62)));
totalEmissiveRadiance += through * (behind + light) * mix(vec3(1.), .62 + .76 * opal, mix(.12, .24, uNight) * (1. - web.r));
totalEmissiveRadiance += through * glint * (behind * 1.5 + light * 3.2);
// By night it holds a little light of its own: milky blue, with small bright flecks.
float own = uNight * (1. - uLightLoss); vec3 milk = mix(vec3(.046, .052, .108), vec3(.112, .118, .205), pass_ * (1. - thick * .5));
totalEmissiveRadiance += own * (mix(milk * (.80 + .4 * opal), vec3(.070, .004, .018), smoothstep(.0, .5, web.r)) * (1. - web.g * .30) + glint * vec3(.30, .37, .62));
// What it sends back: a soft pearl.
diffuseColor.rgb = mix(vec3(.50, .43, .43), vec3(.32, .20, .21), thick) * mix(vec3(1.), vec3(.40, .06, .08), smoothstep(0., .5, web.r)) * mix(1., .72, web.g) * (.90 + .2 * opal);
roughnessFactor = .40 + .2 * thick;

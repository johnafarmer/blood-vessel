// What the ship is made of. `skins.bone({ ... })` and the others make materials that go through the kit like any other, and besides know their skin, how open each
// place lies to the sky, the amber lights around it, and the light that comes through the sails.
const KINDS = ['bone', 'sinew', 'plank', 'bronze', 'cord', 'glass'], SIDE = 1024, SKIN = { panel: 'plank' };

/** How each one looks. `s` is its skin here: lean along u and v, tone, how open. `at` is the place on the ship. */
const LOOKS = {
  bone: { color: '#e6d6b8', roughness: .46, deep: 1.15, surface: `
    float age = mix(s.b, texture2D(uSkin, vSt * vec2(.31, .43) + .27).b, .45), worn = vLook.y; vec3 c = mix(vec3(.46, .29, .165), diffuseColor.rgb, smoothstep(.06, .47, age));
    c = mix(c, vec3(.92, .86, .74), worn * smoothstep(.4, .8, age) * .55);
    c *= mix(vec3(.42, .26, .18), vec3(1.), smoothstep(.15, .85, vLook.x)); c *= mix(.42, 1., s.a);
    float low = smoothstep(2.4, -.3, at.y + (age - .5) * 1.6); c = mix(c, c * vec3(.62, .20, .17), low * .78 * uWet);
    diffuseColor.rgb = c; roughnessFactor = mix(.56, .30, worn) + (1. - s.a) * .3 - low * .22 * uWet;` },
  sinew: { color: '#2b080d', roughness: .42, deep: 1.7, surface: `
    vec3 c = mix(vec3(.022, .006, .011), vec3(.155, .020, .034), smoothstep(.15, .75, s.b)); c = mix(c, vec3(.27, .026, .038), smoothstep(.62, .95, s.b) * .6);
    float low = smoothstep(1.9, -.2, at.y + (s.b - .5) * 1.4); c = mix(c, vec3(.095, .004, .010), low * .6 * uWet);
    diffuseColor.rgb = c * mix(.5, 1., s.a); roughnessFactor = mix(.52, .34, s.b) - low * .16 * uWet;` },
  plank: { color: '#4a1218', roughness: .4, deep: 1.2, gloss: 1, wet: true, surface: `
    vec3 c = mix(vec3(.040, .004, .008), vec3(.215, .020, .030), smoothstep(.05, .9, s.b)); float pool = smoothstep(.40, .62, fbm(at.xz * vec2(.9, .45) + 3.));
    diffuseColor.rgb = c * mix(.16, 1., s.a) * mix(1., .72, pool); float drop = smoothstep(.72, .80, noise(at.xz * 23.)) * smoothstep(.45, .6, noise(at.xz * 3.1)); roughnessFactor = mix(.34, .12, max(pool, drop)) + (1. - s.a) * .25;
    normal = normalize(mix(normal, bare, pool * .55) + drop * .30 * vec3(noise(at.xz * 47.) - .5, noise(at.zx * 47.) - .5, 0.));
    // A film of blood lies on it: ruby where the light gets under.
    totalEmissiveRadiance += vec3(.40, .012, .026) * (uLightColor * lightReach(vWorld) * sailLight(vWorld) * .06 + skyAround(vWorld, vec3(0., 1., 0.)) * .05) * (.4 + .6 * pool + drop) * vLook.x * s.a;` },
  panel: { color: '#3a0e13', roughness: .5, deep: .8, gloss: .55, wet: true, surface: `
    vec3 c = mix(vec3(.034, .004, .008), vec3(.190, .020, .029), smoothstep(.1, .9, s.b)); diffuseColor.rgb = c * mix(.35, 1., s.a); roughnessFactor = mix(.62, .42, s.b);` },
  bronze: { color: '#6b4a30', roughness: .4, metalness: .92, deep: .5, surface: `
    float worn = clamp(vLook.y + (s.b - .5) * .4, 0., 1.); vec3 c = mix(vec3(.050, .030, .022), vec3(.62, .345, .17), smoothstep(.25, .95, worn));
    c = mix(c, vec3(.030, .020, .018), (1. - smoothstep(.2, .8, vLook.x)) * .8); diffuseColor.rgb = c; roughnessFactor = mix(.52, .26, worn); metalnessFactor = mix(.55, .95, worn);` },
  cord: { color: '#0d0809', roughness: .85, deep: 2.6, gloss: .09, surface: `
    diffuseColor.rgb = mix(vec3(.003, .0015, .002), vec3(.085, .038, .018), pow(s.b, 1.6)); roughnessFactor = .70 - s.b * .28;` },
};

export function skins({ kit, renderer, uniforms: u }) {
  const { THREE } = kit, pictures = {}, plain = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); plain.needsUpdate = true;
  KINDS.forEach((name, i) => {
    const room = new THREE.WebGLRenderTarget(SIDE, SIDE, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
    const pen = kit.screen(`#define KIND ${i}\n#include <ship_bake>`); kit.once(() => kit.pass(pen, room)); pictures[name] = room.texture;
  });
  const shared = { uGlow: { value: Array.from({ length: 22 }, () => new THREE.Vector4()) }, uStain: { value: plain }, uWet: { value: .5 }, uGone: { value: 0 }, uShut: { value: 0 }, uInside: { value: 0 } };

  /** Adds to what the kit has patched: soft light in bone, less sky where it is closed in, and amber. */
  function finish(it, thin, gloss = 1, ivory = false, wet = false) {
    const before = it.onBeforeCompile, key = it.customProgramCacheKey();
    it.customProgramCacheKey = () => `${key}|ship|${thin}|${gloss}|${ivory}|${wet}`;
    it.onBeforeCompile = (s, r) => {
      before(s, r); const reach = 'directLight.color *= lightReach(vWorld);', last = '#include <aomap_fragment>';
      for (const piece of [reach, last]) if (!s.fragmentShader.includes(piece)) throw new Error(`The kit's shader has no ${piece} any more.`);
      s.fragmentShader = s.fragmentShader.replace(reach, 'directLight.color *= lightReach(vWorld) * sailLight(vWorld);').replace(last, `{
        vec3 out_ = normalize((vec4(normal, 0.) * viewMatrix).xyz), p_ = (uShipBack * vec4(vWorld, 1.)).xyz, n_ = mat3(uShipBack) * out_, to_ = mat3(uShipBack) * normalize(cameraPosition - vWorld), d_, m_;
        float open_ = vLook.x, nv_ = clamp(dot(n_, to_), 0., 1.); vec3 f_ = mix(vec3(.04), diffuseColor.rgb, metalnessFactor); f_ += (1. - f_) * pow(1. - nv_, 5.) * (1. - material.roughness) * .8;
        reflectedLight.indirectDiffuse *= open_ ${thin ? '* (1. + uNight * .9)' : ''}; reflectedLight.indirectSpecular *= clamp(open_ * 1.25 - .15 + nv_ * .1, .04, 1.) * ${wet ? 'vec3(.86, .34, .36)' : gloss.toFixed(2)}; reflectedLight.directSpecular *= ${wet ? 'vec3(1., .62, .60)' : gloss.toFixed(2)};${wet ? ' reflectedLight.directSpecular = reflectedLight.directSpecular / (1. + reflectedLight.directSpecular * .75);' : ''}
        float deep_ = smoothstep(0., 6., -vWorld.y) * .80; if (deep_ > 0.) { reflectedLight.indirectDiffuse *= paler(skyAround(vWorld, out_), deep_); reflectedLight.indirectSpecular *= paler(bloodGlow(vWorld.y, out_), deep_ * .6); vec3 l_ = paler(uLightColor * lightReach(vWorld), deep_); reflectedLight.directDiffuse *= l_; reflectedLight.directSpecular *= l_; }
        if (uShut > 0.) { float in_ = 1. - uShut; reflectedLight.directDiffuse *= in_; reflectedLight.directSpecular *= in_; reflectedLight.indirectDiffuse *= in_; reflectedLight.indirectSpecular *= in_; }
        amberOn(p_, n_, to_, material.roughness, d_, m_); reflectedLight.directDiffuse += d_ * material.diffuseContribution * mix(.5, 1., open_)${ivory ? ' * vec3(.46, .70, 2.3)' : ''}; reflectedLight.directSpecular += m_ * f_${wet ? ' * 1.9' : ''};
        ${thin ? `float lean_ = dot(out_, uLightDir), soft_ = lean_ * .5 + .5; reflectedLight.directDiffuse += uLightColor * lightReach(vWorld) * sailLight(vWorld) * vec3(.95, .50, .30) * diffuseColor.rgb * max(soft_ * soft_ - max(lean_, 0.), 0.) * ${thin.toFixed(2)} * open_;` : ''}
      }\n${last}`);
      const air = /gl_FragColor\.rgb = (air\w*)\(gl_FragColor\.rgb, vWorld\);/; if (!air.test(s.fragmentShader)) throw new Error('The kit no longer lays the air over a material.');
      s.fragmentShader = s.fragmentShader.replace(air, (_, name) => `gl_FragColor.rgb = ${name}(gl_FragColor.rgb * kept(vWorld, ${thin ? '.96' : '.82'}), vWorld);`);
    };
    return it;
  }

  const HEAD = '#include <noise>\n#include <ship_skin>', VERTEX_HEAD = 'attribute vec4 aLook; varying vec4 vLook; varying vec2 vSt;';
  /** `surface` comes after the look of its kind. `own` is GLSL that comes before all of it. */
  function make(name, { surface = '', vertex = '', vertexHead = '', head = '', uniforms = {}, own = '', thin = name === 'bone' ? .55 : 0, ...rest } = {}) {
    const { surface: look, deep, gloss = 1, wet = false, ...base } = LOOKS[name];
    return finish(kit.solid({ ...base, ...rest, uniforms: { ...shared, uSkin: { value: pictures[SKIN[name] ?? name] }, ...uniforms }, head: `${HEAD}\n${head}`, vertexHead: `${VERTEX_HEAD}\n${vertexHead}`, vertex: `vLook = aLook; vSt = uv;\n${vertex}`,
      surface: `${own}\nvec3 at = (uShipBack * vec4(vWorld, 1.)).xyz, bare = normal; vec4 s = texture2D(uSkin, vSt); normal = leaned(normal, -vViewPosition, vSt, (s.rg - .5) * ${deep.toFixed(2)});\n${look}\n${surface}` }), thin, gloss, name === 'bone', wet);
  }
  /** A pane with a flame behind it. `aLamp` says which of the lights it is. */
  const glow = () => finish(kit.solid({ color: '#000', roughness: .25, uniforms: shared, vertexHead: `${VERTEX_HEAD}\nattribute float aLamp; flat varying int vLamp;`, vertex: 'vLook = aLook; vSt = uv; vLamp = int(aLamp + .5);', head: `${HEAD}\nflat varying int vLamp;`,
    surface: 'vec2 q = vSt * 2. - 1.; float strong = uGlow[vLamp].w, core = exp(-dot(q * vec2(1.1, .8), q * vec2(1.1, .8)) * 1.6); totalEmissiveRadiance = mix(vec3(.62, .105, .008), vec3(1., .56, .16), core) * (.5 + 2.6 * core) * strong * 1.7; diffuseColor.rgb = vec3(.02, .008, .004);' }), 0);
  return { glow, ...Object.fromEntries(Object.keys(LOOKS).map((n) => [n, (more) => make(n, more)])), shared, plain, glass: pictures.glass, finish, HEAD, VERTEX_HEAD };
}

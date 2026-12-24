// What comes off the coast as it rises: heavy drops that gather, hang and let go, and rock that has sat there for longer than anybody knows.
import { BLEND, LIP } from './wall.js';
import { TIPS } from './motion.js';

export function create({ scene, kit, coast }) {
  const { THREE } = kit, dice = kit.random(271), smooth = THREE.MathUtils.smoothstep;
  const lip = (t, off) => { const i = Math.min(Math.floor(t), LIP.length - 2), f = t - i, a = LIP[i], b = LIP[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / l * off, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / l * off]; };
  const sides = (t) => { const left = 1 - smooth(t, BLEND[0], BLEND[1]), right = smooth(t, BLEND[2], BLEND[3]); return [left, 1 - left - right, right]; };
  const many = (shape, rows) => { const g = new THREE.InstancedBufferGeometry(); g.index = shape.index; for (const n of ['position', 'normal']) g.setAttribute(n, shape.attributes[n]); for (const [n, size] of [['from_', 3], ['side', 3], ['kind', 4]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap((r) => r[n])), size)); g.instanceCount = rows.length; return g; };

  // A drop: round below, drawn out to a thread above.
  const line = []; for (let i = 0; i <= 18; i++) { const t = i / 18; line.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(t, .62)) * .5 * (1 - t * .55) + .012 * (1 - t), t * 2.6 - .5)); }
  const drop = new THREE.LatheGeometry(line, 14), rows = [];
  for (let k = 0; k < 64; k++) { const t = 1.6 + 20.4 * dice(), [x, z] = lip(t, 18 + dice() * 70); rows.push({ from_: [x, -20 - dice() * 190, z], side: sides(t), kind: [3.2 + dice() * dice() * 9, dice() * 50, 9 + dice() * 9, 0] }); }
  // Some are flung far out, and come down in front of everything.
  for (let k = 0; k < 30; k++) { const left = dice() < .5; rows.push({ from_: [(left ? -470 : 130) + dice() * 340, 40 + dice() * 170, -2480 + dice() * 520], side: left ? [1, 0, 0] : [0, 0, 1], kind: [(left ? 11 : 7.5) + dice() * dice() * 18, dice() * 50, 13 + dice() * 8, 0] }); }
  // Under both hooks, where they show best against the dark.
  for (const [name, side, reach] of [['left', [1, 0, 0], -1], ['right', [0, 0, 1], 1]]) for (let k = 0; k < 6; k++) { const back = 6 + k * k * 3.4; rows.push({ from_: [TIPS[name][0] + reach * back * (name === 'left' ? 1.1 : .55), TIPS[name][1] + (name === 'left' ? Math.min(back * .35, 14) : -back * .10) - 3, TIPS[name][2]], side, kind: [name === 'left' ? 4.2 : 3.0, dice() * 50, 10 + dice() * 8, 1] }); }
  const falls = `#include <rock_bones>\nuniform float uTime, uGone; attribute vec3 from_, side; attribute vec4 kind; varying float vLate;`;
  const drops = new THREE.Mesh(many(drop, rows), kit.solid({
    color: '#3a0308', roughness: .08, side: THREE.DoubleSide, vertexHead: falls,
    vertex: `vec3 top = risen(kind.w > .5 ? bowed(from_, side.x > .5 ? uBowLeft : uBowRight) : from_, side);
      float turn = fract(uTime / kind.z + kind.y), late = max(turn - .62, 0.) * kind.z, grown = smoothstep(0., .6, turn), size = kind.x * grown * uGone * smoothstep(2., 20., top.y);
      vec3 thin = vec3(1. - .22 * smoothstep(.45, .62, turn), 1. + .7 * smoothstep(.4, .62, turn) - .9 * smoothstep(0., .5, late), 1.); thin.z = thin.x;
      transformed = transformed * thin * size; transformed.y = transformed.y - size * 1.6 + 0.; transformed += top - vec3(0., 4.9 * late * late, 0.);`,
    head: '#include <rock_cold>\nuniform float uGone;',
    // The light goes through a drop and gathers low on the far side of it. High on the near side it shines.
    surface: `vec3 v = normalize(uEye - vWorld), m = normalize((vec4(normal, 0.) * viewMatrix).xyz); if (dot(m, v) < 0.) m = -m; float e = 1. - dot(m, v);
      float through = pow(max(dot(m, normalize(vec3(-.45, -.75, .25))), 0.), 2.), shine = pow(max(dot(m, normalize(normalize(vec3(.42, .62, .55)) + v)), 0.), 160.);
      diffuseColor.rgb = vec3(.030, .0010, .0025); totalEmissiveRadiance = (uSkyLow + uSkyHigh + .10) * (vec3(.030, .0006, .002) + vec3(.95, .035, .055) * through + vec3(.55, .05, .065) * pow(e, 3.)) + vec3(.9, .8, .82) * shine - veiled(vWorld);`,
    uniforms: { ...coast.told, ...coast.bones, uGone: { value: 0 } },
  }));
  drops.frustumCulled = false; scene.add(drops);

  const rock = kit.merge([new THREE.IcosahedronGeometry(1, 5).deleteAttribute('normal').deleteAttribute('uv')]), p = rock.attributes.position, stones = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .72 + .5 * kit.noise(x * 1.7 + 3, y * 1.7, z * 1.7) + .34 * Math.round(2 * kit.noise(x * 2.6, y * 2.6, z * 2.6 + 5)) / 2 + .16 * kit.noise(x * 7, y * 7, z * 7); p.setXYZ(i, x * n * 1.25, y * n, z * n * .8); }
  rock.computeVertexNormals();
  // The last ones fall when the tips meet, from both of them.
  for (let k = 0; k < 70; k++) { const left = k % 2 === 0, back = dice() ** 1.6, tip = TIPS[left ? 'left' : 'right']; stones.push({ from_: [tip[0] + (left ? -170 : 95) * back, tip[1] + (left ? 26 : 6) * Math.sin(back * 3), tip[2] + (dice() - .5) * 30], side: left ? [1, 0, 0] : [0, 0, 1], kind: [1.0 + dice() ** 3 * 9, 4 + dice() ** 2 * .05, (dice() - .5) * 9, dice() * 6] }); }
  for (let k = 0; k < 110; k++) { const t = 1.2 + 21 * dice(), [x, z] = lip(t, 6 + dice() * 40); stones.push({ from_: [x, -10 - dice() * 90, z], side: sides(t), kind: [1.2 + dice() ** 3 * 13, .08 + dice() * .8, (dice() - .5) * 8, dice() * 6] }); }
  const debris = new THREE.Mesh(many(rock, stones), kit.solid({
    color: '#1b1619', roughness: .8, vertexHead: `#include <rock_bones>\nuniform float uSince; attribute vec3 from_, side; attribute vec4 kind;`,
    // kind: size, when in the rise it lets go, how it tumbles, which way.
    vertex: `float late = uSince - kind.y * 25.; if (uSince > 90. && kind.y < 3.) late = -1.; vec3 top = risen(kind.y > 3. ? bowed(from_, side.x > .5 ? uBowLeft : uBowRight) : from_, side); float size = kind.x * step(0., late) * smoothstep(3., 15., top.y);
      float a = late * kind.z * .35 + kind.w, c = cos(a), d = sin(a); mat3 roll = mat3(c, d * .8, d * .6, -d, c * .8, c * .6, 0., -.6, .8);
      transformed = roll * transformed * size + top + vec3(sin(kind.w) * late * 3., -4.9 * late * late, 5. * late); objectNormal = roll * objectNormal;`,
    head: '#include <noise>\n#include <rock_cold>', surface: 'float g = fbm(vPlace * 3.); diffuseColor.rgb *= .25 + .9 * g; totalEmissiveRadiance = -veiled(vWorld);', uniforms: { ...coast.told, ...coast.bones, uSince: { value: 0 } },
  }));
  debris.frustumCulled = false; scene.add(debris);

  let since = 0, gone = drops.material.userData.vertex.own.uGone, clock = debris.material.userData.vertex.own.uSince;
  return {
    update(s) {
      // Seconds since it broke loose.
      const met = coast.motion.met; since = s.beat === 7 ? s.beat_part * 25 : met > 0 ? 100 + met : 99; clock.value = since; debris.visible = s.beat === 7 || (met > 0 && met < 9);
      gone.value = smooth(s.rise, .25, .6) * (1 - .4 * smooth(s.beat, 8, 9)); drops.visible = gone.value > 0;
    },
  };
}

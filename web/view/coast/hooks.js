// The stone that is seen all day: the great hook with its shelves, two smaller ones behind it, and the broken one far right with a hole at its foot.
import { BOW } from './motion.js';
import { blade, block } from './shapes.js';

// Inner edge x, y, ridge x, y, half as deep, and how far forward. From under the sea to the tip.
const GREAT = [
  [-222, -110, -770, -110, 125, 20], [-262, 0, -700, 0, 118, 10], [-294, 60, -640, 74, 108, 4], [-309, 128, -572, 132, 94, 0], [-312, 186, -500, 186, 80, 0],
  [-303, 240, -434, 246, 65, 0], [-281, 290, -376, 302, 49, 0], [-245, 326, -318, 347, 35, 0], [-201, 343, -240, 368, 22, 0], [-160, 338, -172, 353, 11, 0], [-121, 319, -122, 321, 0, 0],
];
const SMALL = [[40, -60, -150, -60, 52, 0], [22, 0, -118, 0, 46, 0], [4, 42, -92, 50, 38, 0], [-2, 82, -62, 96, 28, 0], [6, 120, -28, 138, 19, 0], [30, 146, 14, 164, 10, 0], [66, 158, 62, 166, 4, 0], [96, 151, 95, 152, 0, 0]];
// The broken one: a leg that ends in the beak, and a long back that comes down to the right of the hole.
const LEG = [[442, -70, 512, -70, 40, 0], [450, 0, 494, 0, 34, 0], [456, 26, 492, 26, 31, 0], [455, 54, 506, 58, 33, 0], [444, 80, 512, 92, 31, 0], [428, 98, 482, 118, 24, 0], [410, 107, 440, 124, 13, 0], [388, 115, 389, 116, 0, 0]];
const BACK = [[560, -80, 960, -80, 95, -30], [552, 0, 850, 0, 84, -22], [548, 24, 742, 34, 70, -14], [534, 44, 664, 62, 58, -8], [512, 58, 594, 88, 46, -4], [490, 72, 536, 108, 34, 0], [470, 84, 494, 116, 22, 0], [452, 98, 462, 112, 0, 0]];

export function create({ scene, kit, renderer, coast }) {
  const { THREE } = kit, { skin } = coast.bakery, sides = { left: new THREE.Group(), right: new THREE.Group() }, all = [];
  const add = (side, name, made, size, mesh, more) => {
    const it = skin({ name, ...made, size, mesh }), rock = coast.stone(it, more), meshes = [it.shape, it.mid, it.far].map((g) => new THREE.Mesh(g, rock));
    sides[side].add(...meshes); all.push({ ...it, meshes, side, middle: it.shape.boundingSphere.center, wide: it.shape.boundingSphere.radius });
  };
  add('left', 'great', blade(THREE, GREAT, { at: [0, 0, -2650], seed: 3 }), [2048, 2048], [640, 640], { bow: BOW.left, bare: [1, .36, .86] });
  add('left', 'shelf', block(THREE, { at: [-505, -2505], half: [120, 78], high: 176, seed: 5, turn: .1, foot: 62, tip: [-.3, -.6], size: .62 }), [2048, 512], [512, 176]);
  add('left', 'low', block(THREE, { at: [-585, -2400], half: [165, 80], high: 112, seed: 9, turn: -.06, foot: 70, tip: [-.5, -.2], size: .55 }), [2048, 512], [512, 160]);
  add('left', 'rocks', block(THREE, { at: [-650, -2290], half: [120, 42], high: 44, seed: 14, turn: -.1, foot: 40, tip: [-.6, -.2], size: .6 }), [1024, 512], [320, 120]);
  add('left', 'scree', block(THREE, { at: [-262, -2740], half: [74, 44], high: 46, seed: 23, turn: .2, foot: 40, tip: [-1, 0], size: .55 }), [1024, 512], [256, 110]);
  add('left', 'second', blade(THREE, SMALL, { at: [-330, 0, -3050], seed: 12, size: .55, scale: 1.12 }), [1024, 1024], [256, 256], { bow: [20, 170, 40], bare: [1, .2, .8] });
  add('left', 'third', blade(THREE, SMALL, { at: [-240, 0, -3260], seed: 19, size: .42, scale: .74 }), [1024, 1024], [220, 220], { bow: [10, 115, 34], bare: [1, .2, .8] });
  add('left', 'land', block(THREE, { at: [-420, -3090], half: [150, 60], high: 66, seed: 31, foot: 60, tip: [-1, 0], peak: .4, size: .8 }), [1024, 512], [256, 110]);
  add('left', 'peak', block(THREE, { at: [-900, -3150], half: [130, 90], high: 250, seed: 37, foot: 130, tip: [.3, 0], peak: .9 }), [1024, 512], [256, 128]);
  add('left', 'peaks', block(THREE, { at: [-1150, -2950], half: [190, 90], high: 190, seed: 41, foot: 110, tip: [-.3, 0], peak: .7 }), [1024, 512], [256, 128]);
  add('right', 'leg', blade(THREE, LEG, { at: [0, 0, -2560], seed: 21, size: .5 }), [1024, 1024], [320, 320], { bow: BOW.right, bare: [1, .55, .86] });
  add('right', 'back', blade(THREE, BACK, { at: [0, 0, -2560], seed: 27, size: .62 }), [2048, 1024], [400, 320], { bow: BOW.right });
  add('right', 'toes', block(THREE, { at: [436, -2525], half: [34, 20], high: 22, seed: 44, foot: 18, tip: [1, 0], size: .4 }), [1024, 512], [256, 100]);
  scene.add(sides.left, sides.right);
  for (const side of Object.values(sides)) side.matrixAutoUpdate = false;
  coast.skins = all;

  const at = new THREE.Vector3();
  return {
    update(s) {
      for (const [name, side] of Object.entries(sides)) { side.matrix.copy(coast.motion[name]); side.matrixWorldNeedsUpdate = true; }
      for (const it of all) {
        const far = at.copy(it.middle).applyMatrix4(coast.motion[it.side]).distanceTo(coast.eye) - it.wide;
        const which = far < 420 ? 0 : far < 1700 ? 1 : 2; it.meshes.forEach((m, i) => { m.visible = i === which; });
      }
    },
  };
}

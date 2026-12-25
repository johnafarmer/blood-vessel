// The view block by name. The one list of names on the page's side: the same names, sizes and order as blood/view.blood, and tests/view.test.js proves it.
// Drawing code only reads. `state.hour` is a number, `state.ship_pos` a row of numbers, `state.prey[3].pos` one part of one of many.
// The rows look straight into Blood's memory: read them each frame, and copy what should be kept.

const GUN = [['yaw', 1], ['pitch', 1], ['recoil', 1], ['loaded', 1]];
const PREY = [['kind', 1], ['pos', 3], ['quat', 4], ['size', 1], ['beat', 1], ['jaw', 1], ['glow', 1], ['hurt', 1], ['open', 1], ['dying', 1], ['ready', 1]];
const HARPOON = [['state', 1], ['pos', 3], ['dir', 3], ['from', 1], ['line_tension', 1], ['holds', 1]];
const BOAT = [['state', 1], ['pos', 3], ['quat', 4], ['sail', 1], ['lantern', 1]];

/** A name and how many numbers it has, or a name, how many of them there are, and what each one holds. */
export const NAMES = [
  ['time', 1], ['dt', 1], ['hour', 1], ['beat', 1], ['beat_part', 1], ['seed', 1], ['calm', 1], ['title', 1],
  ['sun_dir', 3], ['moon_dir', 3], ['night', 1], ['overcast', 1], ['storm', 1], ['wind', 2], ['swell', 1], ['drift', 2], ['rollers', 20], ['dread', 1], ['light_loss', 1],
  ['ship_pos', 3], ['ship_quat', 4], ['ship_vel', 3], ['speed', 1], ['heading', 1], ['heel', 1], ['pitch', 1], ['wheel', 1], ['rudder', 1], ['sail', 1],
  ['fold', 1], ['sealed', 1], ['depth', 1], ['shudder', 1], ['slam', 1], ['swim', 1], ['wet', 1], ['lamps', 1], ['pearls', 1], ['pearl_new', 1], ['needle', 1], ['slits', 1],
  ['eye_pos', 3], ['eye_quat', 4], ['eye_fov', 1], ['eye_mode', 1], ['eye_under', 1], ['look', 2], ['aim_dir', 3], ['eye_shift', 2],
  ['guns', 2, GUN], ['prey', 16, PREY],
  ['trail_len', 1], ['trail', 1024], ['lesser_len', 4], ['lesser', 512],
  ['harpoons', 6, HARPOON], ['boats', 5, BOAT],
  ['change', 1], ['rise', 1], ['lean', 1], ['close', 1], ['drain', 1], ['void_pos', 3], ['stones', 408],
  ['say', 1], ['say_seen', 1], ['loud_surface', 1], ['loud_deep', 1],
  ['cue_harpoon', 1], ['cue_hit', 1], ['cue_seal', 1], ['cue_jaw', 1], ['jaw_loud', 1],
];

const long = (names) => names.reduce((sum, [, many, parts]) => sum + many * (parts ? long(parts) : 1), 0);
export const LONG = long(NAMES);

function lay(target, row, names, from) {
  let at = from;
  for (const [name, many, parts] of names) {
    const here = at;
    if (parts) {
      const each = long(parts);
      target[name] = Object.freeze(Array.from({ length: many }, (_, i) => Object.freeze(lay({}, row, parts, here + i * each))));
      at += many * each;
    } else {
      if (many === 1) Object.defineProperty(target, name, { enumerable: true, get: () => row[here] });
      else target[name] = row.subarray(here, here + many);
      at += many;
    }
  }
  return target;
}

/** `row` is the Float32Array over the view block. */
export const state = (row) => Object.freeze(lay({}, row, NAMES, 0));

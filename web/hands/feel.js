// How a hand feels to the game: how far a drag turns the view, when a press is a drag and no click, and what a thumb or a stick asks of the ship.

/** A press is a click while it is shorter than this, in milliseconds, and has not become a drag. */
const SHORT = 350;

/**
 * Radians for a pixel, for a picture of this size: a drag over half of it turns a quarter circle. Wider than 16 by 9 is no further for a hand, and an upright
 * picture shows less from side to side, so it counts a little wider than it is and an aim stays calm.
 */
export const natural = (wide, high) => Math.PI / Math.min(Math.max(wide, Math.min(high, wide * 1.25)), high * 16 / 9);

/** `sense` 0 to 1 as a factor from .4 to 2.5, even to the hand. */
export const factor = (sense) => 2.5 ** ((sense - .5) * 2);

/** Follows one press. It becomes a drag `near` pixels from where it began, and only what goes beyond them counts, so the view starts from rest. */
export function follow(e, near) {
  let x = e.clientX, y = e.clientY, going = false;
  const at = e.timeStamp;
  return {
    get going() { return going; },
    /** The pixels it went on since the last time, or null while it is still a click. */
    move(to) {
      let dx = to.clientX - x, dy = to.clientY - y;
      if (!going) {
        const far = Math.hypot(dx, dy);
        if (far <= near) return null;
        going = true; dx *= 1 - near / far; dy *= 1 - near / far;
      }
      x = to.clientX; y = to.clientY;
      return [dx, dy];
    },
    click: (to) => !going && to.timeStamp - at < SHORT,
  };
}

const over = (v, dead) => Math.min(Math.max((v - dead) / (1 - dead), 0), 1);

/**
 * Steer and trim, -1 to 1 each, from how far a thumb or a stick is to the right and up, 1 being all the way. It leans toward steering: a turn that is not quite
 * level leaves the sails alone, and only a clear up or down trims them.
 */
export function course(x, y, dead) {
  const far = Math.max(Math.hypot(x, y), 1), side = Math.abs(x) / far, up = Math.abs(y) / far;
  return [Math.sign(x) * over(side - .12 * up, dead[0]) ** 1.3, Math.sign(y) * over(up - .5 * side, dead[1])];
}

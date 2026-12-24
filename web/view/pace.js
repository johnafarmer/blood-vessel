// Gives up pixels before it gives up smooth movement. When fewer pixels do not help, something else holds the page back and it gets its sharpness back for good.
const SLOW = 1 / 52, LEAST = .5;

export function pace() {
  let each = 1 / 60, since = 0, before = 0, was = 0, settled = false;
  /** A frame came after so many seconds. Answers how sharp the picture should be, 1 for all of it. */
  return (seconds, scale) => {
    // One long gap is a page that was away and says nothing.
    if (settled || seconds <= 0 || seconds > .12) return scale;
    each += (seconds - each) * .06; since += seconds;
    if (since < 1.6) return scale;
    if (was) { const old = was; was = 0; if (each > before * .92) { settled = true; return old; } }
    if (each < SLOW || scale <= LEAST) return scale;
    before = each; was = scale; since = 0;
    return Math.max(scale * .82, LEAST);
  };
}

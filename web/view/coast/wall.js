// Where the wall under the coast stands in the morning: its lip from far left around the back of the strait to far right, and any place on its face.
/** Where the lip runs, x and z, from left to right. The same row is in coast.blood. */
export const LIP = [
  [-1560, -2690], [-1270, -2370], [-980, -2235], [-720, -2195], [-480, -2215], [-318, -2320], [-228, -2490], [-206, -2680], [-204, -2870], [-184, -3060], [-140, -3230], [-44, -3370],
  [100, -3392], [226, -3310], [318, -3170], [374, -3000], [398, -2820], [396, -2640], [416, -2490], [530, -2410], [720, -2380], [960, -2390], [1260, -2460], [1570, -2700],
];
/** Where one side's way of moving goes over into the other's, along the row above. */
export const BLEND = [9.6, 12.2, 12.3, 14.6];
const LAST = LIP.length - 1;
/** Meters along the lip to each of its points. */
export const FAR = LIP.reduce((row, p, i) => { row.push(i ? row[i - 1] + Math.hypot(p[0] - LIP[i - 1][0], p[1] - LIP[i - 1][1]) : 0); return row; }, []);

const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
export const middleAt = (t) => smooth(9.5, 12, t) * (1 - smooth(12.6, 15, t));
/** How much a place along the lip moves with the left, the back and the right. */
export const sidesAt = (t) => { const left = 1 - smooth(BLEND[0], BLEND[1], t), right = smooth(BLEND[2], BLEND[3], t); return [left, 1 - left - right, right]; };

/** From a point of the row, such as 5.5, to meters along the lip, and back. */
export const along = (t) => { const i = Math.min(Math.max(Math.floor(t), 0), LAST - 1); return FAR[i] + (FAR[i + 1] - FAR[i]) * (t - i); };
export const point = (s) => { let i = 0; while (i < LAST - 1 && FAR[i + 1] < s) i++; return i + (s - FAR[i]) / (FAR[i + 1] - FAR[i]); };

const spline = (a, b, c, d, f) => b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
const lip = (t) => { const i = Math.min(Math.max(Math.floor(t), 0), LAST - 1), f = t - i, at = (k) => LIP[Math.min(Math.max(k, 0), LAST)]; return [0, 1].map((n) => spline(at(i - 1)[n], at(i)[n], at(i + 1)[n], at(i + 2)[n], f)); };
/** A place `s` meters along the lip, `d` down from it and `off` in front of the wall's mean face. */
export function wallAt(s, d, off = 0) {
  const t = Math.min(Math.max(point(s), .02), LAST - .02), [x, z] = lip(t), a = lip(t - .02), b = lip(t + .02), l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const e = Math.max(d, 0), reach = -34 * smooth(0, 170, e) + 150 * (e / 720) ** 2.1 + off;
  return { at: [x + out[0] * reach, -13 - 33 * middleAt(t) - d, z + out[1] * reach], out, side: sidesAt(t), t };
}

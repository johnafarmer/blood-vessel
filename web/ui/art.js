// What the menus and the short lines are drawn with: the name of the game in ivory letters, the ruby compass under it, and small pictures of the controls. All of it is
// line and curve, drawn for this game.
const make = (box, inside, more = '') => {
  const it = document.createElement('template');
  it.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${more}>${inside}</svg>`;
  return it.content.firstChild;
};

/** Each letter: where it stands, and its outline. */
const LETTERS = [
  ['translate(19 1) scale(1.051)', 'M0 0H25C42 0 53 7 53 18C53 27 47 33 35 36C49 38 57 45 57 57C57 72 44 79 25 79H0V78L8 75V4L0 1ZM19 3V35H24C35 35 41 29 41 19C41 8 34 3 24 3ZM19 38V75Q22 76 26 76C39 76 45 69 45 57C45 45 38 38 23 38Z'],
  ['translate(89.801 1) scale(1.051)', 'M0 0H28V1L19 4V75H31C43 75 47 70 52 58H53L49 79H0V78L8 75V4L0 1Z'],
  ['translate(155.348 1) scale(1.051)', 'M32 -2C50 -2 64 14 64 38C64 63 50 81 32 81C14 81 0 65 0 41C0 16 14 -2 32 -2ZM30 1C19 1 12 13 12 35C12 63 21 78 34 78C45 78 52 66 52 44C52 16 43 1 30 1Z'],
  ['translate(232.453 1) scale(1.051)', 'M32 -2C50 -2 64 14 64 38C64 63 50 81 32 81C14 81 0 65 0 41C0 16 14 -2 32 -2ZM30 1C19 1 12 13 12 35C12 63 21 78 34 78C45 78 52 66 52 44C52 16 43 1 30 1Z'],
  ['translate(309.557 1) scale(1.051)', 'M0 0H24C52 0 66 15 66 38C66 65 49 79 24 79H0V78L8 75V4L0 1ZM19 4V75L26 76C44 76 53 63 53 40C53 15 42 3 24 3Z'],
  ['translate(4.5 100) scale(0.962)', 'M0 0H28V1L20 4L37 60L56 4L47 1V0H67V1L61 4L32 88L6 4L0 1Z'],
  ['translate(83.085 100) scale(0.962)', 'M0 0H49L51 17H50Q45 4 34 4H19V36H32Q39 36 42 25H43V51H42Q39 40 32 40H19V75H35Q48 75 54 59H55L51 79H0V78L8 75V4L0 1Z'],
  ['translate(152.049 100) scale(0.962)', 'M41 1L43 19H42Q35 1 22 1C14 1 9 7 9 14C9 21 14 26 27 34C41 42 47 48 47 59C47 73 35 81 22 81Q13 81 5 77L2 80L0 58H1Q9 78 23 78C32 78 38 72 38 64C38 57 34 52 19 43C7 35 1 28 1 18C1 7 10 -2 23 -2Q31 -2 38 2L41 -1Z'],
  ['translate(213.318 100) scale(0.962)', 'M41 1L43 19H42Q35 1 22 1C14 1 9 7 9 14C9 21 14 26 27 34C41 42 47 48 47 59C47 73 35 81 22 81Q13 81 5 77L2 80L0 58H1Q9 78 23 78C32 78 38 72 38 64C38 57 34 52 19 43C7 35 1 28 1 18C1 7 10 -2 23 -2Q31 -2 38 2L41 -1Z'],
  ['translate(274.586 100) scale(0.962)', 'M0 0H49L51 17H50Q45 4 34 4H19V36H32Q39 36 42 25H43V51H42Q39 40 32 40H19V75H35Q48 75 54 59H55L51 79H0V78L8 75V4L0 1Z'],
  ['translate(343.551 100) scale(0.962)', 'M0 0H28V1L19 4V75H31C43 75 47 70 52 58H53L49 79H0V78L8 75V4L0 1Z'],
];

export const crest = () => make('0 -6 400 198', `<defs><linearGradient id="bone" x1=".2" y1="0" x2=".28" y2="1"><stop stop-color="#fff5db"/><stop offset=".44" stop-color="#eddbb9"/><stop offset=".54" stop-color="#fff1d2"/><stop offset="1" stop-color="#cba683"/></linearGradient></defs>
  ${LETTERS.map(([at, d]) => `<path fill-rule="evenodd" transform="${at}" d="${d}"/>`).join('')}`, 'class="crest" fill="url(#bone)" aria-hidden="true"');

export const compass = () => make('0 0 360 70', `<defs><linearGradient id="gold" x1="0" x2="1"><stop stop-color="#b18654" stop-opacity="0"/><stop offset=".29" stop-color="#b18654"/><stop offset=".5" stop-color="#ffe3a3"/><stop offset=".71" stop-color="#b18654"/><stop offset="1" stop-color="#b18654" stop-opacity="0"/></linearGradient><radialGradient id="ruby" cx=".62" cy=".9" r=".92"><stop stop-color="#ff8156"/><stop offset=".35" stop-color="#cc1b21"/><stop offset=".8" stop-color="#510817"/><stop offset="1" stop-color="#270813"/></radialGradient></defs>
  <path d="M4 35H160M200 35H356M60 39H132M228 39H300" stroke="url(#gold)" stroke-width="1.2"/>
  <path d="M118 35L141 32 148 35 141 38ZM242 35L219 32 212 35 219 38Z" fill="#c29668"/>
  <g stroke="#c19866" stroke-width="1"><path d="M151 35Q172 31 175 19L180 3 185 19Q188 31 209 35Q188 38 185 50L180 65 175 50Q172 38 151 35Z" fill="#170c10"/><path d="M162 26A21 21 0 0 1 173 15M187 15A21 21 0 0 1 198 26M162 44A21 21 0 0 0 173 55M187 55A21 21 0 0 0 198 44"/><path d="M180 21C178 29 171 33 171 39A9 9 0 0 0 189 39C189 33 182 29 180 21Z" fill="url(#ruby)" stroke="#ffb365" stroke-width="1.5"/><path d="M179 29 Q173 36 174 39" stroke="#ffe0bf" stroke-linecap="round" stroke-width="1.7"/></g>`, 'class="compass" fill="none" aria-hidden="true"');

// The controls, in a square of 32. On the glass they are the same pictures the buttons carry.
const ring = '<circle cx="16" cy="16" r="13"/>', letter = (text, size = 15) => `<text x="16" y="${16 + size * .345}" font-size="${size}" text-anchor="middle" fill="currentColor" stroke="none">${text}</text>`;
const stick = (text) => `${ring}<circle cx="16" cy="16" r="8.6"/>${letter(text, 11)}`;
const DRAWN = {
  helm: '<circle cx="16" cy="16" r="14"/><circle cx="16" cy="16" r="4.6"/><path d="M13.4 7l2.6-2 2.6 2M13.4 25l2.6 2 2.6-2M7 13.4l-2 2.6 2 2.6M25 13.4l2 2.6-2 2.6"/>',
  ring: '<path d="M13 4l3-2 3 2M13 28l3 2 3-2M4 13l-2 3 2 3M28 13l2 3-2 3"/>',
  fire: '<path d="M6 26L23 9M25 14L29 3 18 7 23 9ZM19 13l-6 1M9 24Q4 19 3 24C1 31 11 31 15 27"/>',
  down: '<path d="M5 10q3-3 6 0t6 0t6 0t5 0M16 13v14M10 21l6 6 6-6"/>',
  up: '<path d="M5 22q3-3 6 0t6 0t6 0t5 0M16 19V5M10 11l6-6 6 6"/>',
  view: '<path d="M2 16 Q16 -3 30 16 Q16 35 2 16ZM21 16A5 5 0 1 1 11 16A5 5 0 1 1 21 16"/>',
  pause: '<path d="M11 7h3v18h-3zM18 7h3v18h-3z"/>',
  sideways: '<path d="M4 16h24M9 11l-5 5 5 5M23 11l5 5-5 5"/>',
  upright: '<path d="M16 4v24M11 9l5-5 5 5M11 23l5 5 5-5"/>',
  LS: stick('L'), RS: stick('R'), A: ring + letter('A'), B: ring + letter('B'), Y: ring + letter('Y'),
  RT: `<path d="M4 25V15Q4 6 13 6H23Q28 6 28 11V25Z"/>${letter('RT', 12)}`,
  Start: `${ring}<path d="M10.5 12h11M10.5 16h11M10.5 20h11"/>`,
};
/** A small picture of a control. The words beside it, or `name`, say what it is. */
export const drawn = (which, name = '') => make('0 0 32 32', DRAWN[which], `class="drawn ${which}" fill="none" stroke="currentColor" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}`);

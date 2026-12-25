// Every word of the game, final. A row in brackets is a key, drawn as one, and `{x}` is the small picture of a control in ui/art.js. The rows follow the hand in use:
// `keys`, `touch` for the glass, and `pad`.
const every = (row) => ({ keys: row, touch: row, pad: row });

/** The short lines. The numbers are those of blood/say.blood. */
export const LINES = {
  1: { keys: [['A'], ['D'], 'Steer'], touch: ['{helm}', 'Sideways to steer'], pad: ['{LS}', 'Sideways to steer'] },
  2: { keys: [['W'], ['S'], 'Sail'], touch: ['{helm}', 'Up or down to sail'], pad: ['{LS}', 'Up or down to sail'] },
  3: { keys: [['V'], 'See her from outside'], touch: ['{view}', 'See her from outside'], pad: ['{Y}', 'See her from outside'] },
  4: { keys: [['C'], 'Dive'], touch: ['{down}', 'Dive'], pad: ['{B}', 'Dive'] },
  5: every(['Follow the light']),
  6: { keys: [['C'], 'Deeper', ['Space'], 'Higher'], touch: ['{down}', 'Deeper', '{up}', 'Higher'], pad: ['{B}', 'Deeper', '{A}', 'Higher'] },
  7: { keys: [['F'], 'Fire harpoon'], touch: ['{fire}', 'Harpoon'], pad: ['{RT}', 'Harpoon'] },
  8: { keys: [['Space'], 'Surface'], touch: ['{up}', 'Surface'], pad: ['{A}', 'Surface'] },
  9: { keys: [['F'], 'Throw them a line'], touch: ['{fire}', 'Throw them a line'], pad: ['{RT}', 'Throw them a line'] },
  10: every(['Sail for the daylight']),
  11: { keys: [['Drag'], 'Look around'], touch: ['Drag to look around'], pad: ['{RS}', 'Look around'] },
};

/** What is read when the game cannot open: no WebGL2, or a part of the page that never came. */
export const FAILED = 'The ocean could not open. Reload the page, or try another browser.';

export const TITLE = 'Blood Vessel', PAUSED = 'Paused', SETTINGS = 'Settings', CONTROLS = 'Controls', BACK = 'Back', ON = 'On', OFF = 'Off';
export const SAIL = 'Set sail', RESUME_VOYAGE = 'Resume voyage', RESUME = 'Resume', MAIN_MENU = 'Main menu';
/** The settings by their names in settings.js. */
export const FIVE = { sound: 'Volume', sense: 'Look sensitivity', flip_x: 'Invert horizontal', flip_y: 'Invert vertical', calm: 'Reduce motion' };

/** The controls: what each does, and what does it. */
export const HANDS = [
  ['Steer', { keys: ['A / D'], touch: ['{helm}', 'Helm', '{sideways}'], pad: ['{LS}', 'Left stick', '{sideways}'] }],
  ['Trim sails', { keys: ['W / S'], touch: ['{helm}', 'Helm', '{upright}'], pad: ['{LS}', 'Left stick', '{upright}'] }],
  ['Look and aim', { keys: ['Drag'], touch: ['Drag'], pad: ['{RS}', 'Right stick'] }],
  ['Harpoon', { keys: ['F / Click'], touch: ['{fire}', 'Harpoon'], pad: ['{RT}'] }],
  ['Dive / Rise', { keys: ['C / Space'], touch: ['{down}', 'Down', '/', '{up}', 'Up'], pad: ['{B}', '/', '{A}'] }],
  ['Change view', { keys: ['V'], touch: ['{view}', 'Eye'], pad: ['{Y}'] }],
  ['Pause', { keys: ['P / Esc'], touch: ['{pause}', 'Pause'], pad: ['{Start}', 'Start'] }],
  ['Mute sound', { keys: ['M'] }],
];

/** What a picture of a control is called where no word beside it says so. */
export const NAMES = {
  helm: 'Helm, steer and sail', fire: 'Fire harpoon', down: 'Dive deeper', up: 'Rise higher', view: 'Change view', pause: 'Pause voyage',
  LS: 'Left stick', RS: 'Right stick', RT: 'RT', A: 'A', B: 'B', Y: 'Y', Start: 'Start', sideways: '', upright: '',
};

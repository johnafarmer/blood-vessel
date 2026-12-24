<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/banner.jpg">
    <img src="docs/images/banner.webp" width="100%" alt="BLOOD VESSEL in one line of bone letters, wet with red drops, above dark waves that carry their reflection.">
  </picture>
</p>

<h3 align="center">When you dive, the sails become windows.</h3>

<p align="center">You steer a bone pirate ship over a sea of blood and follow a trail of light into the deep.</p>

<p align="center"><img src="docs/images/divider.jpg" width="100%" alt="A thin slice of the same dark pool."></p>

## Play Act I

**[Open the game file](dist/index.html)**, press **Download raw file** (the small arrow icon at its top right), and open the saved file in a browser on a computer.

![The view over a big ship's wheel of bone with a compass set in it. A red deck with a harpoon gun on each side and a few dark crew figures runs to two long bone spikes at the bow, under pale sails full of veins. Ahead is a dark red sea, a low sun behind grey clouds, and hooked dark rocks in the mist on both sides.](docs/images/helm-above.jpg)

![The same wheel and deck under the surface. Bone ribs arch overhead with the veined sails stretched between them, and red light falls from above. Ahead swims a glowing violet creature with wings, and a trail of white sparks leads from the bow to it past dark red spires of rock.](docs/images/helm-below.jpg)

The game is one file with nothing to install. It works with no internet connection, asks for nothing and stores nothing. Act I takes about ten to thirteen minutes, and needs a browser with WebGL2 and a graphics card.

## Controls

| | Keys and mouse | Controller |
| --- | --- | --- |
| Steer | `A` `D` | left stick |
| More or less sail | `W` `S` | left stick |
| Look and aim | drag | right stick |
| Harpoon | click | `RT` |
| Dive, and deeper | `C` | `B` |
| Higher, and surface | `Space` | `A` |
| Outside view, and back | `V` | `Y` |
| Pause | `P` or `Esc` | `Start` |
| Sound | `M` | |

On a touch screen, move the helm sideways to steer, and up or down to set the sail. Drag on the sea to look. Press the harpoon button or tap the sea to fire. The down button dives, the up button rises, and the eye shows the ship from outside. There is a pause button too.

Volume, look sensitivity, inverted looking and reduced motion are in Settings on the title screen or pause menu.

## Build and test

You need Node 24 or newer and pnpm. In a copy of this repository:

```sh
pnpm install
pnpm serve
```

Then open <http://127.0.0.1:8147>.

| To | Do |
| --- | --- |
| Pack the one file | `pnpm pack-game` |
| Compile the Blood code | `pnpm build` |
| Test the Blood code | `cd blood && blood test --release` |
| Test the page | `pnpm test` |
| Let test players sail the whole act | `pnpm test:act` |
| Let one test player sail it | `node tools/play.mjs --style average --seeds 7` |
| Take a picture | `node tools/look.mjs --pose wheel --out out/wheel.png` |

The compiled world, `web/ocean.wasm`, is included. Changing anything in `blood/` also takes [Blood](https://github.com/anomalyco/blood) 0.0.21, and Clang and lld 19 or newer. The page tests and the pictures use the Chrome or Chromium in `/usr/bin` on Linux, and films use FFmpeg.

## How it is built

The world is written in [Blood](https://github.com/anomalyco/blood), a young programming language, and runs as WebAssembly. The page draws it with three.js.

- **Blood decides and the page draws.** The sea, the ship, the hunt, the clock, the camera and which sound is due are all worked out in `blood/`. The JavaScript passes on what the player's hands do and draws what comes back. It decides nothing about the game.
- **Steps are fixed and deterministic.** The world moves in sixtieths of a second. The same seed and the same hands give the same act, and a step allocates no memory.
- **The sea has one truth.** `sea.height(x, z)` in Blood is a spectrum of waves brought back with an FFT. The ship floats on it, and the same numbers are the textures the surface is drawn from.
- **The view block** is one flat row of numbers that Blood fills after its steps. `blood/view.blood` names each one, `web/state.js` reads them by the same names, and a test holds the two together.
- **Shapes are made by code** when the page opens. The game loads no models, images or fonts.
- **The six sounds** in `web/sound/` were generated for the game with OpenAI's Sound tool.

| Where | What |
| --- | --- |
| `blood/` | the world: sea, ship, prey, story, camera and their tests |
| `web/view/` | everything that is drawn: sea, sky, ship, coast and life |
| `web/gl/` | the shaders |
| `web/hands/` | mouse, keys, touch and controllers |
| `web/ui/` | menus, words and sound |
| `tools/` | build, pack, serve, pictures and test players |
| `tests/` | tests of the world and of the page |
| `dist/index.html` | the finished game |

## License

Blood Vessel is source-available for noncommercial use, under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

Required Notice: Copyright (c) 2026 John Farmer (https://github.com/johnafarmer/blood-vessel)

What the game includes from others keeps its own licenses, in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). `dist/index.html` carries all three texts at its end, so it can be passed on by itself.

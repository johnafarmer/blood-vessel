# Blood Vessel

Act I of a small game. You steer a bone pirate ship across an ocean of blood, fold her shut, and dive after glowing trails. It takes about eleven minutes.

**Play it:** open `dist/index.html`. It is one file with everything in it, asks for nothing and stores nothing. It needs a browser with WebGL2 and a graphics card.

| Does | Keys and mouse | Touch | Controller |
| --- | --- | --- | --- |
| steer | `A` `D` | helm, sideways | left stick |
| more or less sail | `W` `S` | helm, up and down | left stick |
| look and aim | drag | drag on the sea | right stick |
| harpoon | click | harpoon button, or tap the sea | `RT` |
| dive, and deeper | `C` | down | `B` |
| higher, and surface | `Space` | up | `A` |
| see her from outside, and back | `V` | eye | `Y` |
| pause | `P` or `Esc` | pause | `Start` |
| sound | `M` | | |

Volume, look sensitivity, inverted looking and reduced motion are in Settings, on the title and in the pause.

## Build and test

You need Node 24 or newer and pnpm. The page tests and the pictures use the Chrome or Chromium in `/usr/bin` on Linux, and films use FFmpeg. The compiled world, `web/ocean.wasm`, is included. Changing anything in `blood/` also takes [Blood](https://github.com/anomalyco/blood) 0.0.21, and Clang and lld 19 or newer.

| To | Do |
| --- | --- |
| set up | `pnpm install` |
| see it | `pnpm serve`, then open http://127.0.0.1:8147 |
| pack the one file | `pnpm pack-game` |
| build Blood | `pnpm build` |
| test | `cd blood && blood test --release`, then `pnpm test` |
| play the whole act by test players | `pnpm test:act`, or `node tools/play.mjs --style average --seeds 7` |
| take a picture | `node tools/look.mjs --pose wheel --out out/wheel.png` |

## How it is built

The world is written in Blood and runs as WebAssembly. The page draws it with three.js.

- **Blood decides and the page draws.** The sea, the ship, the hunt, the clock, the camera and which sound is due are all worked out in `blood/`. The JavaScript passes on what the player's hands do and draws what comes back. It decides nothing about the game.
- **Steps are fixed and deterministic.** The world moves in sixtieths of a second. The same seed and the same hands give the same act, and a step allocates no memory.
- **The sea has one truth.** `sea.height(x, z)` in Blood is a spectrum of waves brought back with an FFT. The ship floats on it, and the same numbers are the textures the surface is drawn from.
- **The view block** is one flat row of numbers that Blood fills after its steps. `blood/view.blood` names each one, `web/state.js` reads them by the same names, and a test holds the two together.
- **Shapes are made by code** when the page opens. There are no models, images or fonts.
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

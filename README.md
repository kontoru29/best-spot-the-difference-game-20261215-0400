# The Lantern Keeper's Twins

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kontoru29/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kontoru29/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

A spot-the-difference game about a lantern keeper whose every picture exists
twice — and the twins never quite agree. Four hand-painted (in code) scenes,
each shown as two near-identical panels: Lantern Row at dusk (5 differences),
the Keeper's Cottage by the fire (7), the Night Market (9), and the Twin
Lighthouse on the last watch (12). The scenes are packed with props on
purpose, so a changed stripe, a missing jar or a flipped signpost hides among
its neighbours. A lantern clock drains while you hunt; wrong clicks dim it by
five seconds, hints pulse a broad region rather than pinpointing, and every
find rings a bell that climbs with your combo.

## Controls

- **Mouse / touch** — click a difference on either twin to mark it.
- **Arrow keys + Enter** — move the crosshair (mirrored on the other twin) and mark; **Tab** switches which twin the crosshair is on. Hold **Shift** for fine steps.
- **H** — hint (three per scene, pulses a region around one difference).
- **R** — retry the scene. **1–4** — jump to a scene. **M** — sound on/off. **N** — next scene after a win.

Scoring: 100 per find plus a combo bonus, −50 and −5 seconds per mistake,
−30 per hint, and a time bonus for finishing with lantern light to spare.
Stars reward clean, quick hunts.

## Run it

The game is plain static files with no build step and no network requests.
Serve the `game/` folder with any static server and open it in a desktop
browser, for example:

```sh
cd game && python3 -m http.server 8080
# then open the local address it prints
```

To produce the make.fun hand-in (copies `game/` and `screenshots/` out and
writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and canvas.
- `game/src/config.js` — layout, timing and scoring constants, coordinate maps.
- `game/src/scenes.js` — the four twin pictures, painted with canvas paths; each difference is one deliberate branch, listed with its coordinates.
- `game/src/state.js` — rules: clock, finding, mistakes, hints, combo, win/lose.
- `game/src/render.js` — HUD with the remain counter and pips, panels, markers, cards.
- `game/src/input.js` — mouse, touch and keyboard.
- `game/src/audio.js` — WebAudio synth chimes, thuds and fanfares; no audio files.
- `game/src/shots.js` — screenshot staging via `?shot=` parameters.
- `game/src/main.js` — boot and frame loop.
- `screenshots/` — real renders of the game; the first by name is the cover.
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in program and its vendored library.

Everything is original: scenes, names, sounds and code were made for this
bounty. MIT licensed; see `LICENSE`.

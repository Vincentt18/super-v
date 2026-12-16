# Super V: Shadowbound

![Super V: Shadowbound](assets/og-image.jpg)

A browser platformer about a shadow-wielding fighter. Slash, dash and cast shadow bolts through four realms, defeat the Shadow Knight, and outrun the rising void at the top of the Veil Spire.

**▶ [Play now](https://YOUR-USERNAME.github.io/super-v/)** — no install, runs in any modern browser on desktop or mobile.

## Features

- **Four hand-built realms:** Ruined Dungeon, Shadow Forest, Cursed Castle and the vertical Veil Spire. Each has its own mechanic: swinging blades, mana-draining fog, crumbling floors and crosswinds.
- **A two-phase boss** whose attacks are each signalled before they land.
- **Grades and best times:** every realm is graded S/A/B on time, souls collected and its hidden star, with separate best times for normal and hard mode.
- **Soul Shop:** spend collected souls on extra starting lives.
- **Hard mode** unlocks after you clear all four realms.
- **Accessibility:** reduced-motion setting, a left-handed touch layout, screen-reader announcements for key events, and auto-pause when the tab is hidden.

## Controls

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | A / D or ← / → | Left stick or D-pad | ← → |
| Run | Hold Shift | — | — |
| Jump / double jump | Space, W or ↑ | A (bottom) or D-pad up | ↑ |
| Dagger slash | J | X (left) | A |
| Shadow bolt (22 mana) | K | B (right) | B |
| Shadow dash | L | Y (top) | ✦ |
| Pause | P or Esc | Start | Ⅱ |

Stomp most enemies to bounce off them. Crawlers can only be hurt with a slash. Press F3 to show hitboxes and FPS.

## Run it locally

There is no build step. Either open `index.html` directly in a browser, or serve the folder with any static server:

```sh
npx serve .
# or
python -m http.server
```

Progress (unlocked realms, grades, best times, souls and settings) is saved in the browser's localStorage under keys prefixed with `superV.`.

## Project layout

```
index.html          Game loop, physics, entities, UI and audio
js/level-data.js    The four realm tile maps (one character per tile)
js/rendering.js     Canvas drawing for the level, player, enemies and boss
assets/             Character art (WebP), share image, icon and GSAP
favicon.svg         Browser tab icon
```

To add a realm, append an entry to `js/level-data.js`. The tile glyphs are handled in `buildLevel()` in `index.html`: `=` one-way platform, `M` moving platform, `^` spikes, `B` swinging blade, `D` falling block, `X` cracked wall, `Q` question block, `~` crumbling floor, `f` fog, `S`/`W`/`C`/`A` enemies, `o` soul, `*` hidden star, `R` checkpoint rune, `G` goal.

## Credits and licenses

- **Code:** MIT license — see [LICENSE](LICENSE).
- **Character art** (`assets/super-v-classic.webp`, `assets/super-v.webp`, `assets/og-image.jpg`): © the Super V author, all rights reserved. Not covered by the MIT license.
- **Animation:** [GSAP](https://gsap.com) 3.12.5, included unmodified in `assets/gsap.min.js` under the [GSAP Standard License](https://gsap.com/standard-license).
- Sound effects and music are synthesized at runtime with the Web Audio API; there are no audio files.

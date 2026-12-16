# Super V: Shadowbound

![Super V: Shadowbound](assets/og-image.jpg)

A browser platformer about a shadow-wielding fighter. Slash, dash and cast shadow bolts through four realms, defeat the Shadow Knight, and outrun the rising void at the top of the Veil Spire.

**▶ [Play now](https://vincentt18.github.io/super-v/)** — no install, runs in any modern browser on desktop or mobile. Tap **⤓ Install · Play offline** on the title screen (or, on iPhone, Share → Add to Home Screen) and it opens full screen and plays with no connection. On phones it switches to landscape when you tap to play.

## Features

- **Four hand-built realms:** Ruined Dungeon, Shadow Forest, Cursed Castle and the vertical Veil Spire. Each has its own mechanic: swinging blades, mana-draining fog, crumbling floors and crosswinds.
- **A two-phase boss** whose attacks are each signalled before they land.
- **Grades and best times:** every realm is graded S/A/B on time, souls collected and its hidden star, with separate best times for normal and hard mode.
- **Original slowed-phonk soundtrack**, synthesized live: distorted 808 bass, claps and a cowbell melody, in a different key for each realm. It plays throughout the game (softer in menus), has its own volume setting, and speeds up when the Shadow Knight enrages.
- **Soul Shop:** spend collected souls on extra starting lives.
- **Hard mode** unlocks after you clear all four realms.
- **Accessibility:** reduced-motion setting, a customizable HUD (size, transparency and which boxes show), a left-handed touch layout, screen-reader announcements for key events, and auto-pause when the tab is hidden.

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

Opened straight from the file, the game works but cannot install or run offline; those need http.

Progress (unlocked realms, grades, best times, souls and settings) is saved in the browser's localStorage under keys prefixed with `superV.`.

## Testing

Before pushing a change, run the smoke test (needs Node 22+ and Chrome or Edge; set `CHROME_PATH` if the browser is not found):

```sh
npm test
```

It serves the game locally and plays it in headless Chrome at desktop, phone-landscape and phone-portrait sizes. It checks that every realm starts with no errors, that the HUD doesn't overlap or change size, that the settings panel fits, and that the install files and offline mode work.

## Project layout

```
index.html          Game loop, physics, entities, UI and audio
js/level-data.js    The four realm tile maps (one character per tile)
js/rendering.js     Canvas drawing for the level, player, enemies and boss
assets/             Character art (WebP), share image, app icons and GSAP
favicon.svg         Browser tab icon
manifest.webmanifest  Install details for phones (name, icons, orientation)
sw.js               Offline support; bump CACHE when files change
tests/smoke.mjs     Automated smoke test (npm test)
```

To add a realm, append an entry to `js/level-data.js`. The tile glyphs are handled in `buildLevel()` in `index.html`: `=` one-way platform, `M` moving platform, `^` spikes, `B` swinging blade, `D` falling block, `X` cracked wall, `Q` question block, `~` crumbling floor, `f` fog, `S`/`W`/`C`/`A` enemies, `o` soul, `*` hidden star, `R` checkpoint rune, `G` goal.

## Credits and licenses

- **Code:** MIT license — see [LICENSE](LICENSE).
- **Character art** (`assets/super-v-classic.webp`, `assets/super-v.webp`, `assets/og-image.jpg`, `assets/icon-*.png`): © the Super V author, all rights reserved. Not covered by the MIT license.
- **Animation:** [GSAP](https://gsap.com) 3.12.5, included unmodified in `assets/gsap.min.js` under the [GSAP Standard License](https://gsap.com/standard-license).
- Sound effects and music are synthesized at runtime with the Web Audio API; there are no audio files. The soundtrack is an original composition and is covered by the MIT license with the rest of the code.

## Changelog

### v1.2 — 2026-12-16
- Animated loading screen; on phones it ends with "Tap to play".
- Install · Play offline button on the title screen (with Add to Home Screen steps on iPhone).
- Phones switch to landscape automatically where the browser allows; elsewhere the game asks you to rotate, with a "Play in portrait" option.
- Pause, music and fullscreen buttons now sit together at the top centre; the Lives, Time and Dash boxes are smaller.
- Removed the duplicate jump button from the left side of the touch controls.
- Louder music with a Music volume setting (Low, Medium, High, Max); music now also plays on the title screen and menus, at half volume.
- New HUD Layout settings: choose the HUD size and transparency, and show or hide Lives, Time, the run timer, the dash meter and Spire height. Replaces the Compact HUD switch, and keeps its choices for players who had it on.

### v1.1 — 2026-12-16
- Installable on phones (home-screen icon, full screen) and playable offline.
- New app icon featuring Super V.
- New original slowed-phonk soundtrack while playing.
- Compact HUD option in Settings; the run timer now shows only in hard mode.
- Fixed the Lives, Time and Dash boxes jumping in size while playing.
- Fixed the HUD overlapping on phones in both orientations.
- Fixed the settings panel being cut off on phones held sideways.
- Escape hint in the Veil Spire now points the right way.

### v1.0 — 2026-12-16
- First release: four realms, the Shadow Knight boss, the Veil Spire escape, grades, best times, Soul Shop and hard mode.

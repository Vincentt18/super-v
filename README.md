# Super V: Shadowbound

![Super V: Shadowbound](assets/og-image.jpg)

A browser platformer about a shadow-wielding fighter. Slash, dash and cast shadow bolts through five realms, defeat the Shadow Knight, outrun the rising void at the top of the Veil Spire, and outlast the tide in the Flooded Crypt.

**▶ [Play now](https://vincentt18.github.io/super-v/)** — no install, runs in any modern browser on desktop or mobile. Tap **⤓ Install · Play offline** on the title screen (or, on iPhone, Share → Add to Home Screen) and it opens full screen and plays with no connection. On phones it switches to landscape when you tap to play.

## Features

- **Five hand-built realms:** Ruined Dungeon, Shadow Forest, Cursed Castle, the vertical Veil Spire and the Flooded Crypt. Each has its own mechanic: swinging blades, mana-draining fog, crumbling floors, crosswinds and a rising tide.
- **Game modes:** a Daily Challenge (the same realm and twist for everyone each day, such as half time, one hit or low gravity; share your time with one tap, and keep a daily streak going), Boss Rush (the Shadow Knight, then his faster Ascended form), and Time Attack against a ghost of your best run.
- **A two-phase boss** whose attacks are each signalled before they land.
- **Grades and best times:** every realm is graded S/A/B on time, souls collected and its hidden star, with separate best times for normal and hard mode.
- **Original slowed-phonk soundtrack**, synthesized live: distorted 808 bass, claps and a cowbell melody, in a different key for each realm. It plays throughout the game (softer in menus), has its own volume setting, and speeds up when the Shadow Knight enrages.
- **Soul Shop:** spend collected souls on extra starting lives.
- **Records and Wardrobe:** story and mode stats, 16 achievements, and cape and aura colours that achievements unlock.
- **An ending** with a dawn scene, credits and your final tally, after the Flooded Crypt.
- **Hard mode** unlocks after you clear every realm: each realm is remixed with extra enemies, spikes and blades, and the Shadow Knight learns a new quake attack.
- **A secret realm** for players who find all five hidden stars.
- **Plays on anything:** every menu works with a controller (d-pad, A, B) or the arrow keys; Graphics: Auto drops to a Lite mode on slow phones.
- **Save codes:** copy your progress as text to back it up or move it to another device (Settings → Game).
- **Accessibility:** remappable keyboard and controller buttons, high-contrast warnings (every warning also has a shape cue), adjustable text size, adjustable touch buttons (size, transparency, height, position), separate master and music volume, reduced-motion setting, a customizable HUD (size, transparency and which boxes show), a left-handed touch layout, screen-reader announcements for key events, and auto-pause when the tab is hidden.

## Controls

Keys and controller buttons can be changed in Settings → Keyboard controls / Controller buttons, and the touch buttons resized and moved in Settings → Touch controls. The defaults:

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

GitHub runs the smoke test automatically on every push (see the Actions tab; the workflow is `.github/workflows/test.yml`). To run it yourself before pushing (needs Node 22+ and Chrome or Edge; set `CHROME_PATH` if the browser is not found):

```sh
npm test
```

It serves the game locally and plays it in headless Chrome at desktop, phone-landscape and phone-portrait sizes. It checks that every realm starts with no errors, that the HUD doesn't overlap or change size, that the settings panel fits, that key remapping, volume settings, game modes and records work, and that the install files and offline mode work.

## Project layout

```
index.html          Page markup and the loading screen
css/style.css       All styles
js/game.js          Game loop, physics, enemies, boss, levels, HUD and menus
js/level-data.js    The five realm tile maps (one character per tile)
js/rendering.js     Canvas drawing for the level, player, enemies, boss and water
js/audio.js         Sound effects and the synthesized soundtrack
js/shell.js         Loading screen, landscape on phones, install button
js/progress.js      Lifetime stats and achievements
js/modes.js         Daily Challenge, Boss Rush and Time Attack (ghost) records
js/menu-nav.js      Controller and arrow-key navigation for every menu
js/save.js          Save codes (export and import progress)
js/playtest.js      On-device playtest log and report
js/ending.js        Ending scene and credits
tools/package.mjs   Builds dist/super-v-web.zip for itch.io (npm run package)
ITCH.md             Store page text and upload settings
PLAYTEST.md         How to run a playtest session
assets/             Character art (WebP), share image, app icons and GSAP
favicon.svg         Browser tab icon
manifest.webmanifest  Install details for phones (name, icons, orientation)
sw.js               Offline support; bump CACHE when files change
tests/smoke.mjs     Automated smoke test (npm test)
```

To add a realm, append an entry to `js/level-data.js`. The tile glyphs are handled in `buildLevel()` in `js/game.js`: `=` one-way platform, `M` moving platform, `^` spikes, `B` swinging blade, `D` falling block, `X` cracked wall, `Q` question block, `~` crumbling floor, `f` fog, `S`/`W`/`C`/`A`/`U` enemies (U = drowned, crypt only), `o` soul, `*` hidden star, `R` checkpoint rune, `G` goal.

## Credits and licenses

- **Code:** MIT license — see [LICENSE](LICENSE).
- **Character art** (`assets/super-v-classic.webp`, `assets/super-v.webp`, `assets/og-image.jpg`, `assets/icon-*.png`): © the Super V author, all rights reserved. Not covered by the MIT license.
- **Animation:** [GSAP](https://gsap.com) 3.12.5, included unmodified in `assets/gsap.min.js` under the [GSAP Standard License](https://gsap.com/standard-license).
- Sound effects and music are synthesized at runtime with the Web Audio API; there are no audio files. The soundtrack is an original composition and is covered by the MIT license with the rest of the code.

## Changelog

### v1.6 — 2026-12-17
- Daily streak: clear the Daily on days in a row to build a 🔥 streak, shown in Game Modes, on the result screen and in your shared result.
- Hard mode is remixed: every realm gets extra enemies, spikes or blades, and the Shadow Knight (and the Ascended Knight in Boss Rush) gains a quake attack: shockwaves roll along the floor and must be jumped.
- A secret sixth realm opens when you find all five hidden stars. Clearing it earns a new achievement and the Abyss aura.
- Text size setting (Normal, Large, X-Large) for menus, hints and messages (Settings → Display).
- Code: the styles moved to `css/style.css` and the game code to `js/game.js`; `index.html` is now just the page.

### v1.5 — 2026-12-17
- Game feel: landing dust (bigger on hard landings, with a thud), running dust, a stronger hit-pause and spark when a slash connects, rising pitch on stomp chains and soul pickups, a red flash when hurt, and a white flash with slow motion on the final blow to a boss.
- Fixed: the stomp combo never reset, so the stomp score bonus kept growing for the whole run. It now resets when you land.
- Every menu works with a controller (d-pad or stick to move, A to select, B to go back, Start to resume) and with the arrow keys, Enter and Esc.
- Save codes: Settings → Game → Save data copies all progress as text; paste it on another device to load it.
- Settings is split into tabs: Audio, Controls, Display, Game.
- High-contrast warnings option; the tide warning now also shows ⚠ markers and a dashed waterline, and enemy shots are diamonds while your bolts are round, so warnings never depend on colour alone.
- Graphics setting (Auto, High, Lite). Auto switches to Lite if the game runs under about 50 fps.
- Ending: a dawn scene, a short epilogue, credits and your final tally after the Flooded Crypt.
- The pause and result screens show an animated pixel-art Super V, the same sprite as in game.
- Playtest report (Settings → Game): where hearts are lost in each realm, with a copyable summary. See PLAYTEST.md.
- `npm run package` builds an upload zip for itch.io; ITCH.md has the store page text.
- Fixed: the Install button disappeared if the browser refused to show the install prompt.

### v1.4 — 2026-12-16
- Daily Challenge: a Share result button copies your time and the game link (on phones it opens the share sheet).
- Losing a Daily, Boss Rush or Time Attack now says what happened and offers Try again, instead of the story's game-over text.
- Flooded Crypt: touching the water now costs one heart and returns you to the last dry ledge, instead of draining every heart. New enemy: the Drowned, which wakes and floats up with the tide.
- Records now separates story stats from mode stats (dailies, Boss Rush clears and best time, Time Attack runs).
- Wardrobe: achievements unlock 4 cape colours and 5 aura colours (shadow flame and slash).
- Controller buttons can be remapped; touch buttons can be resized, faded, raised and moved inward.
- Game Modes explains each mode the first time you open it; beating the Shadow Knight tells you Boss Rush is unlocked.
- The smoke test now runs on GitHub Actions for every push.

### v1.3 — 2026-12-16
- New fifth realm, the Flooded Crypt: the tide rises on a timer, so climb to a high ledge before it comes in. A countdown and a high-water mark show when and how high.
- Game Modes: Daily Challenge with a twist each day, Boss Rush (two knights in a row) and Time Attack against your own ghost.
- Records screen with lifetime stats and 15 achievements.
- Remappable keyboard controls (Settings → Keyboard controls); the on-screen hints follow your keys.
- Louder overall sound, with a new Master volume setting and a limiter so loud moments don't clip.
- Returning players get a much shorter loading screen.
- Code split: audio, loading/install, stats and modes now live in their own files under `js/`.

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

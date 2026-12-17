# Super V: Shadowbound

![Super V: Shadowbound](assets/og-image.jpg)

A browser platformer about a shadow-wielding fighter. Slash, dash and cast shadow bolts through five realms, defeat the Shadow Knight, outrun the rising void at the top of the Veil Spire, and outlast the tide in the Flooded Crypt.

**▶ [Play now](https://vincentt18.github.io/super-v/)** — no install, runs in any modern browser on desktop or mobile. Tap **⤓ Install · Play offline** on the title screen (or, on iPhone, Share → Add to Home Screen) and it opens full screen and plays with no connection. On phones it switches to landscape when you tap to play.

## Features

- **Five hand-built realms:** Ruined Dungeon, Shadow Forest, Cursed Castle, the vertical Veil Spire and the Flooded Crypt. Each has its own mechanic (swinging blades, mana-draining fog, crumbling floors, crosswinds and a rising tide), introduced on its own and then combined with the others, with two checkpoint runes per realm.
- **Game modes:** a Daily Challenge (the same realm and twist for everyone each day, such as half time, one hit or low gravity; share your time with one tap, and keep a daily streak going), Boss Rush (the three guardians, then the Shadow Knight and his faster Ascended form: five fights in a row), and Time Attack against a ghost of your best run.
- **A two-phase boss** whose attacks are each signalled before they land, and a **guardian** at the end of the Dungeon, the Forest and the Crypt that uses a few of his attacks.
- **Enemies that react:** soldiers stop with a ❗ and an alert sound when they spot you, then charge; wisps shake, then dive at you when you pass beneath. Guardians announce themselves by name and pause a beat before their first attack.
- **Grades and best times:** every realm is graded S/A/B on time, souls collected and its hidden star, with separate best times for normal and hard mode.
- **Original slowed-phonk soundtrack**, synthesized live: distorted 808 bass, claps and a cowbell melody, in a different key for each realm (the secret realm gets its own slower, darker variant with a low drone). It plays throughout the game (softer in menus), has its own volume setting, and speeds up when the Shadow Knight enrages.
- **Soul Shop** (Level Select or Settings): spend souls on extra starting lives and permanent story upgrades: Deep Well (+10 max mana, two levels), Quick Shadow (dash recharges 0.1 s faster, two levels) and Iron Heart (+1 heart). You collect souls in realms, each cleared realm turns its score into more (one per 1,000 points), and medals pay souls too. Once the upgrades are bought, souls buy cosmetic dash trails (Gilded, Ember, Frost and Prism).
- **Realm medals:** three per realm (no hit, all souls, par time), shown in Level Select, with a separate set for hard mode. Each pays 5 souls the first time. During a story run the HUD shows the realm's souls against its total and a par countdown that turns grey (PAR MISSED) once par is missed. The title screen shows your medal count, and all 18 earn the Medal Master achievement and the Starlight cape.
- **Records and Wardrobe:** story and mode stats (including stomps, guardians beaten, souls spent and medals), 17 achievements, and cape and aura colours that achievements unlock.
- **An ending** with a dawn scene, credits and your final tally, after the Flooded Crypt.
- **Hard mode** unlocks after you clear every realm: each realm is remixed with extra enemies, spikes and blades, and the Shadow Knight learns a new quake attack.
- **A secret realm** for players who find all five hidden stars.
- **Plays on anything:** every menu works with a controller (d-pad, A, B) or the arrow keys; Graphics: Auto drops to a Lite mode on slow phones.
- **Save codes:** copy your progress as text to back it up or move it to another device (Settings → Game).
- **Assist mode** (Settings → Game): slower game speed (85% or 70%), five hearts, no time limit, harmless tide and invincibility, each on its own. Assisted realms still unlock the next one; their grades, best times and achievements are not recorded.
- **Tutorial signs** in the first realm explain each move as you reach it, naming the key, controller button or touch button you are using.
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

GitHub runs the tests automatically on every push (see the Actions tab; the workflow is `.github/workflows/test.yml`). To run it yourself before pushing (needs Node 22+ and Chrome or Edge; set `CHROME_PATH` if the browser is not found):

```sh
npm test
```

This runs three sets of tests:

- **Unit tests** (`tests/unit.test.mjs`, under a second; `npm run test:unit` runs only these): save codes, Daily seeds and streaks across month, year and leap-day boundaries, records and achievements, the playtest report, tide timing, and checks that every realm map is well formed.
- **Smoke test** (`tests/smoke.mjs`): it serves the game locally and plays it in headless Chrome at desktop, phone-landscape and phone-portrait sizes. It checks that every realm starts with no errors, that the HUD doesn't overlap or change size, that the settings panel fits, that key remapping, volume settings, game modes and records work, and that the install files and offline mode work.
- **Gameplay checks** (`tests/gameplay.mjs`, about two minutes; `npm run test:gameplay` runs only these): it plays the real game in headless Chrome and fast-forwards through it to check what each realm contains, guardian fights, enemy reactions, runes, medals (normal and hard), the HUD medal trackers, Soul Shop upgrades and trails, Boss Rush's five fights, and the new stats.

## Project layout

```
index.html          Page markup and the loading screen
css/style.css       All styles
js/game/            The game itself, in load order (the files share one scope):
  config.js         Settings, graphics quality, assist mode and shared helpers
  input.js          Keyboard, controller and touch controls
  physics.js        Player movement, damage and game-mode rules
  entities.js       Enemies, the boss, projectiles and pickups
  levels.js         Building realms, grades, the Spire escape, the tide, the camera
  ui.js             HUD, results, pause and sharing
  panels.js         Every menu panel (settings, assist, controls, records…)
  loop.js           Fixed-step update, tutorial signs, drawing
  main.js           Menu buttons and start-up (runs last)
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
tests/unit.test.mjs Fast unit tests (npm run test:unit)
tests/smoke.mjs     Browser smoke test
tests/gameplay.mjs  Browser gameplay checks (npm test runs all three)
```

To add a realm, append an entry to `js/level-data.js`. The tile glyphs are handled in `buildLevel()` in `js/game/levels.js`: `=` one-way platform, `M` moving platform, `^` spikes, `B` swinging blade, `D` falling block, `X` cracked wall, `Q` question block, `~` crumbling floor, `f` fog, `S`/`W`/`C`/`A`/`U` enemies (U = drowned, crypt only; `s` is a calm soldier that never charges), `o` soul, `*` hidden star, `R` checkpoint rune (any number, in route order), `>` / `<` crosswind blowing right / left (4 × 2.5 tiles from that tile), `G` goal. A realm can have a `guardian` (title, hp, cool, patterns, hue); see the first realm.

## Credits and licenses

- **Code:** MIT license — see [LICENSE](LICENSE).
- **Character art** (`assets/super-v-classic.webp`, `assets/super-v.webp`, `assets/og-image.jpg`, `assets/icon-*.png`): © the Super V author, all rights reserved. Not covered by the MIT license.
- **Animation:** [GSAP](https://gsap.com) 3.12.5, included unmodified in `assets/gsap.min.js` under the [GSAP Standard License](https://gsap.com/standard-license).
- Sound effects and music are synthesized at runtime with the Web Audio API; there are no audio files. The soundtrack is an original composition and is covered by the MIT license with the rest of the code.

## Changelog

### v1.10.0 — 2026-12-18
- HUD medal trackers in story mode: the soul count shows this realm's souls against its total and ticks green when you have them all; a par countdown under the health and mana bars shows the time left to beat par, and turns grey (PAR MISSED) once it's gone or if Assist is on.
- Hard-mode medals: hard clears fill their own set of three medals per realm, with a par 15% looser. Level Select shows a HARD row once hard mode is unlocked, and the title screen counts them. Medal Master still needs the 18 normal medals.
- Boss Rush is now five fights: the Gate, Thorn and Drowned Wardens, then the Shadow Knight and the Ascended Knight. Each win gives back one point of health. Its best time is kept separately, so records from the old two-knight Boss Rush don't carry over.
- Dash trails in the Soul Shop: cosmetic colours for your dash (Gilded, Ember and Frost for 30 souls, Prism for 60), so souls keep a use after the upgrades are maxed.
- Records adds enemies stomped, guardians defeated, souls spent, and realm and hard medals.
- The gameplay checks now run in CI with the other tests (`tests/gameplay.mjs`).

### v1.9.0 — 2026-12-17
- Soul Shop upgrades, kept forever and used in story mode only (Daily, Boss Rush and Time Attack stay even): Deep Well +10 max mana (20, then 40 souls), Quick Shadow dash recharge 0.1 s faster (25, then 50) and Iron Heart +1 heart (60).
- Realm medals: No hit, All souls and Par time for every realm, including the secret one. Earned in any unassisted story clear (normal or hard), shown in Level Select and on the result screen, and each pays 5 souls once. Par times are in `js/level-data.js` (`par`, in seconds).
- The Soul Shop is now also in Level Select.
- Upgrades can be switched off (Settings → Game → Soul Shop upgrades) for the original difficulty; purchases are kept.
- The title screen shows your medal count (out of 18).
- New achievement, Medal Master: earn all 18 medals. It unlocks the Starlight cape.

### v1.8.0 — 2026-12-17
- Longer realms: the Dungeon, Forest, Castle and Crypt are now 100 tiles wide (from 60). The new second halves combine each realm's mechanic with others: blades guarding souls, fog over moving platforms, a blade-guarded ledge above a crumbling floor, dry ledges over gaps while the Drowned rise. The Veil Spire has ten new rows of climbing with a headwind, an archer and a blade. The time limit is now 200 seconds.
- A second rune in every realm, before the final stretch.
- Guardians: the Gate Warden (Dungeon), Thorn Warden (Forest) and Drowned Warden (Crypt) guard the exit, each using a few of the Shadow Knight's signalled attacks. In the Crypt the tide warning stays next to the guardian's health bar. Guardians are not counted as bosses.
- Enemies react: soldiers stop with a ❗ when they spot you ahead, then charge until they lose sight of you; wisps shake, then dive when you pass beneath. Enemies patrol three tiles each way (up from about one) and turn back at spikes.
- The Shadow Knight only hurts you by touch when you actually overlap him, so you can stand on a ledge above him.
- Score turns into souls: each cleared story realm adds one soul per 1,000 points scored in it, shown on the result screen.
- The first soldier in the Ruined Dungeon stays calm, and a new tutorial sign before the next one explains the ❗ and the charge. Soldier and wisp warnings now also play an alert sound.
- Guardians are announced by name with a sound, and hold still for about a second before their first attack.
- How to Play covers charging soldiers, diving wisps, guardians, the two runes and score to souls.
- Code: wind zones are map tiles (`>` and `<`), a realm can have any number of runes, and `s` places a calm soldier.

### v1.7.1 — 2026-12-17
- Fixed: souls from ? blocks counted toward the realm's soul total, so the result could read "13 / 12 souls" and make an S grade easier. They still add to your souls, but not to the grade.
- Fixed: quitting to the title right after losing your last heart could show GAME OVER on top of the title screen.
- Fixed: beating the Shadow Knight in the Daily or Boss Rush unlocked story realms.
- The Daily's ? blocks now give the same drops to everyone on the same day.
- Enemies only hurt you when you actually touch them; stomps and dash hits keep their generous range.
- Grade time limits scale with the realm's time, so hard mode's S and A need the same share of the clock as normal.
- Install description says five realms; store text no longer lists hard mode twice.

### v1.7 — 2026-12-17
- Assist mode (Settings → Game): game speed 85% or 70%, five hearts, no time limit, harmless tide, invincibility. Story mode only; assisted clears still open the next realm but don't record grades, best times or achievements, and the HUD shows an ASSIST badge.
- Tutorial signposts in the Ruined Dungeon explain double jump, spikes, cracked blocks, stomping, crawlers, runes, dash and the shadow bolt as you reach them. They name the key, controller button or touch button you are using, and can be turned off (Settings → Game).
- The Void Sanctum has its own music: a tritone lower, slower, with sparse hats, a low drone and a darker bell line.
- Unit tests for save codes, Daily seeds and streaks (month, year and leap-day boundaries), records, the playtest report, tide timing and realm maps. `npm test` runs them before the browser test.
- Code: `js/game.js` is split into nine files in `js/game/`.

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

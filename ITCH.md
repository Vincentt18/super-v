# Releasing on itch.io (and Newgrounds)

Everything here is ready to copy. Uploading needs your own account, so these steps are yours to do.

## 1. Build the upload

```sh
npm run package
```

This creates `dist/super-v-web.zip` (about 0.5 MB) with `index.html` at the top level.

## 2. Create the project on itch.io

Go to **itch.io → Dashboard → Create new project** and fill in:

| Field | Value |
|---|---|
| Title | Super V: Shadowbound |
| Project URL | `super-v` (or any free name) |
| Short description | A shadow-wielding platformer: five realms, a two-phase boss, a rising void and a flooding crypt. |
| Classification | Games |
| Kind of project | **HTML** |
| Release status | Released |
| Pricing | No payments (or "$0 or donate") |
| Uploads | `dist/super-v-web.zip`, tick **This file will be played in the browser** |
| Embed options | Viewport **960 × 540**, tick **Mobile friendly** (orientation: Landscape), tick **Fullscreen button**, leave **Automatically start** off |
| Genre | Platformer |
| Tags | `platformer`, `pixel-art`, `2d`, `action`, `boss-battle`, `retro`, `singleplayer`, `controller`, `mobile`, `short` |
| Input | Keyboard, Gamepad (any), Touchscreen |
| Accessibility | Tick: Configurable controls, Color-blind friendly, High contrast |
| Average session | About a half-hour |
| Languages | English |

Cover image: use `assets/og-image.jpg` (itch asks for 630 × 500; crop it there).
Screenshots: take 3–5 in game (the Spire void chase, the Flooded Crypt at high tide, the Shadow Knight, the Records/Wardrobe screen). A short GIF helps most; ScreenToGif (Windows) records one for free.

## 3. Page text (copy and paste)

> **The dark remembers your name.**
>
> Super V: Shadowbound is a fast pixel platformer. Slash, dash and cast shadow bolts through five hand-built realms:
>
> - **Ruined Dungeon:** swinging blades, cracked walls and the Gate Warden
> - **Shadow Forest:** fog that drains your mana, and the Thorn Warden
> - **Cursed Castle:** crumbling floors and the two-phase Shadow Knight
> - **Veil Spire:** climb through crosswinds, then outrun the rising void
> - **Flooded Crypt:** the tide comes in on a timer, the Drowned rise with it, and their Warden waits at the end
>
> **More to play:** a Daily Challenge with a twist (the same for everyone, so share your time), a five-fight Boss Rush, Time Attack against your own ghost, 17 achievements that unlock cape and aura colours, three medals in every realm (and three more in hard mode), a hard mode that remixes every realm, and a secret for anyone who finds all five hidden stars.
>
> **Plays your way:** keyboard, controller (menus too) or touch. Remap every key and button, resize the touch buttons, turn on high-contrast warnings or reduced motion. Progress saves in your browser, with save codes to move it between devices.
>
> The soundtrack is an original slowed-phonk loop, synthesized live in your browser.
>
> **Controls:** A/D or arrows to move · Space to jump (twice for double jump) · J slash · K shadow bolt · L dash · Shift run · P pause

## 4. Newgrounds

Newgrounds → **Upload → Game**. Upload the same zip, set the size to 960 × 540, tick "Touchscreen friendly", and reuse the page text above.

## 5. After release

Read every comment for the first week. Ask commenters to send a **Playtest report** (Settings → Game → Playtest report → Copy report): it shows where they lost hearts, per realm. See PLAYTEST.md.

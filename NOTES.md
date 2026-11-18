# Solmar — Afterglow · Stage 3

Start with `node serve.ts` and open <http://127.0.0.1:8080>. Desktop keyboard and mouse controls appear on the title screen. Everything under `game/` runs as static files: no build step, CDN, external font, runtime fetch, image asset or audio asset. Three.js is vendored locally; scenery, portraits, signs, music and effects are procedural.

## World and play

- Four districts use distinct palettes, parcel layouts and road widths: beachfront Sunset Quay, compact Mirador courtyards, Goldline towers and Tideline freight blocks. Solstice Avenue cuts diagonally across the grid; Mirador Rise adds a raised coastal drive and Pelican Causeway adds a waterfront route. The original traffic grid remains connected.
- Named landmarks include Lantern Gardens, Mirador Clockhouse, the Prism, Sundial Stadium, Amberlight Casino and Tideline Harbor. Working piers include cranes and moored boats. The full map shows districts, landmarks, coastal routes, jobs and story progress.
- Walking, sprinting, vehicle entry/exit, four base vehicle types, an unlockable fifth variant, acceleration, handbrake drift, collisions, lane traffic and intersection stops remain playable. Pedestrians scatter from moving cars and cower near gunfire; guards approach or flank during combat.
- Five wanted levels escalate through patrols, roadblocks and helicopter support. Breaking sight lets heat decay. Arrest or defeat returns the player to the safehouse, charges $350 and cancels the current activity while preserving completed jobs and respect.
- Pistol and shotgun combat includes mouse aim, ammunition, reloads, damage, health and armor. A carbine unlocks at 8 REP. Tyre smoke, collision sparks, bullet-hit particles, camera impacts, headlights, street lamps and a gradual sunset-to-night sky add feedback. Siren volume falls with police distance.
- Seven original story jobs cover delivery, pursuit, stealth, dock combat, escape, a timed drive and a final fight. Contacts, portraits, distance labels, world markers and the map show progress.
- Optional J/K/L activities add an eight-checkpoint solo street race (105 seconds, $1,400 / 3 REP), a five-checkpoint delivery trial (60 seconds, $900 / 2 REP), and a three-model vehicle theft list ($1,800 / 3 REP). Timed checkpoints require a vehicle; story jobs and side activities cannot run together. The HUD shows remaining activity time.
- At 6 REP, approach the safehouse to unlock the Vesper Sprint Elite. Locked Elite vehicles stay outside traffic, collision and map lists. Starting a new game removes prior unlock access. Safehouse care costs $150, restores health and armor, clears wanted status and saves, with a 60-second simulation cooldown.
- Version 3 saves retain health, armor, completed jobs, respect, cash, vehicle, position and unlocked upgrades. Versions 1 and 2 remain readable. The carbine is also derived from saved respect. One browser-local slot autosaves every 20 simulation seconds. Active jobs and side activities restart after Continue; completion rewards persist.

## Controls

WASD or arrows walk/drive; Shift sprints; Space drifts; F enters/exits a slow vehicle; right-drag looks around; E accepts a job or uses the safehouse; mouse aims and fires; 1/2/3 or Q select weapons; G reloads; J starts the race; K starts delivery; L starts the theft list; R toggles radio; M opens the map; Escape pauses. `?seed=1` selects a deterministic city. Remove the seed override to continue a save using a different seed.

## Verification

Use Node 22.18+; the geometry check uses Node's `registerHooks` API (verified with Node 26.7.0). Browser checks use installed macOS Chrome through its local DevTools protocol and SwiftShader. Start one server and run browser checks sequentially: they share port 9226 and one test profile.

```sh
node tests/activities.mjs
node tests/weapons.mjs
node tests/save-upgrades.mjs
node tests/story.mjs
node tests/stage2-check.mjs
node tests/world-polish.mjs
node tests/browser.mjs --play
node tests/browser.mjs --stage3
node tests/browser.mjs --profile
node tests/browser.mjs --shots --final
node tests/export.mjs
```

The six Node suites pass. They cover activity checkpoints, success/failure rewards, weapon unlock/reset, save validation, all story mechanics, wanted decay, recovery, coastal surface heights and batched body bounds. All authored JavaScript modules parse; game HTML/CSS/JavaScript stays within 120 columns and source modules have purpose headers. `main.ts` and `vendor/makefun-game.ts` remain unchanged.

Live Chrome checks cover walking, sprinting, vehicle entry/exit, acceleration, drift, radio, map, pause and save/continue; accepting and driving the first story delivery; reward persistence after reload; selecting, firing and reloading weapons; escalating police heat, pursuit and arrest recovery. Stage 3 checks cover timed-activity start and checkpoint advance, safehouse Elite unlock, visible carbine selection, rejection of an on-foot timed drive, and new-game cancellation/reset. Valid browser saves establish scenario starting points; subsequent gameplay uses keyboard and mouse input, with read-only diagnostics for assertions.

The final game contains 45 files totaling 875,666 bytes; `index.html` is 5,930 bytes. Final screenshots are four unedited 1280×800 browser JPEGs, each below 256 KiB. All four were visually inspected, along with the cover fitted to 768×480 and a native 768×480 responsive view. The latter exposed and fixed a stretched dialogue panel. `tests/export.mjs` makes two clean `MAKEFUN_OUTPUT_DIR=out node main.ts` runs, compares every output path and byte including `dossier.json`, validates screenshot dimensions and limits, then removes `out/`.

## Measured performance and limits

Vehicle-body batching and distance culling reduced live spawn-view draw calls from 457–461 before optimization to 274–279 in the final sampled run. Eight warm samples reported about 1.03–1.32 FPS with SwiftShader; mean render-submission windows ranged from 2.05–3.80 ms, with a 4.30 ms maximum submission. These measure CPU submission, not GPU frame duration; software rendering remains far below real time. Hardware FPS and audio listening remain unverified. Simulation uses fixed 60 Hz steps with a capped catch-up interval, so software-rendered play advances slower than wall time.

The complete seven-job story has not been played end to end in Chrome. Side-activity full rewards are covered by logic tests; live checks cover start and checkpoint advance rather than every complete route. New scenic routes are covered by surface tests and map rendering, not a complete live drive. No hardware-performance claim is made.

Two milestone commits finish Stage 3: gameplay/world progression, then final captures, readability, rendering optimization and verification. No push or submission is performed.

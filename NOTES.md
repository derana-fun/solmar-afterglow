# Solmar — Afterglow · Stage 2

Start with `node serve.ts` and open <http://127.0.0.1:8080>. Desktop keyboard and mouse controls are on the title screen. The game loads local static files and enables procedural WebAudio after you begin. No build step or runtime network access is required.

- Seeded city with four districts, a diagonal avenue, park, harbor piers, walkable shore, sunset lighting, and procedural scenery.
- Third-person walking and sprinting, four drivable car types, handbrake drift, collisions, intersection stops, and pedestrians that scatter from moving cars.
- Five wanted levels, line-of-sight search and heat decay, pursuing patrols, roadblocks, and a helicopter response. Being arrested or defeated returns the player to the safehouse with a cash penalty while retaining completed jobs and respect.
- Mouse-aimed pistol and shotgun combat, magazine and reserve ammunition, reloads, hostile guards, health, and armor.
- Seven original story jobs covering delivery, pursuit, stealth, dock combat, escape, a timed drive, and a final fight. Dialogue, objective distance, world markers, a minimap direction pointer, and the city-map story list show progress.
- Safehouse care costs $150, heals health and armor, clears wanted status, and saves progress, with a 60-second simulation cooldown.
- Fixed 60 Hz simulation updates; HUD, city map, synthesized radio and street audio, pause, and one browser-local save slot. Version 2 saves retain health, armor, completed jobs, respect, cash, and position; version 1 saves remain readable. `?seed=1` selects a specific city. Open without a seed override to continue an evening saved on another seed.

Use WASD to walk or drive, Shift to sprint, Space to drift, F to enter or exit a stopped vehicle, E to accept jobs or use the safehouse, mouse click to fire, 1/2 or Q to select weapons, G to reload, R to toggle radio, M for the map, and Escape to pause. Active jobs restart from their giver after Continue; completed jobs and rewards persist.

## Verification

With the existing server running, `node tests/browser.mjs --play` drives the actual game in Chrome. `node tests/browser.mjs --shots` renders the four deterministic views listed in `shots.json` into `.captures/`. These checks use macOS Chrome and Node 22 or later. Stage 2 checkpoints use valid browser-local saves; gameplay actions use keyboard and mouse input, with read-only runtime diagnostics for assertions.

Passed: all four Chrome scene renders; live walking, sprinting, vehicle entry/exit, acceleration, drift, radio, map, pause, and save/continue. The wanted/recovery, weapons, and story checks pass with `node tests/stage2-check.mjs`, `node tests/weapons.mjs`, and `node tests/story.mjs`.

Live Stage 2 checks passed: accepted and drove the first delivery, verified that its $450 reward and respect survived a page reload, switched weapons, fired and reloaded, escalated to three wanted stars, and verified police pursuit and arrest recovery. The full seven-job story was not playtested end to end in Chrome.

Two clean `MAKEFUN_OUTPUT_DIR=out node main.ts` exports matched every path, length, and SHA-256 hash, including `dossier.json`; temporary `out/` was removed. The game contains 43 files totaling 843,930 bytes; `index.html` is 5,152 bytes. Final captures are four 1280×800 JPEGs below 256 KiB each; the drive cover was also inspected at 768×480.

Audio listening and hardware FPS profiling remain untested. Headless SwiftShader runs much slower than real time, so browser check duration does not measure hardware frame rate.

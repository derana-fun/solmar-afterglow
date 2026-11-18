# Solmar — Afterglow · Stage 1

Start with `node serve.ts` and open <http://127.0.0.1:8080>. Desktop keyboard and mouse controls are on the title screen. The game loads local static files and enables audio after you begin.

- Seeded city with four districts, a walkable shore, sunset lighting, and procedural scenery.
- Third-person walking and sprinting, four drivable car types, handbrake drift, collisions, intersection stops, and pedestrians that scatter from moving cars.
- HUD, city map, synthesized radio and street audio, pause, and one browser-local save slot. `?seed=1` selects a specific city. Open without a seed override to continue an evening saved on another seed.

With the server running, `node tests/browser.mjs --play` checks live Chrome controls and save/continue. `node tests/browser.mjs --shots` renders the four views listed in `shots.json` into `.captures/`. The check uses macOS Chrome and Node 22 or later.

Verification: Chrome passed all four scene renders and live walking, sprinting, vehicle entry/exit, acceleration, drift, radio, map, pause, and save/continue checks. Two clean `MAKEFUN_OUTPUT_DIR=out node main.ts` exports matched every file byte-for-byte, including `dossier.json`; temporary `out/` was removed. Final captures are 1280×800 JPEGs below 256 KiB each. Audio listening and hardware FPS profiling remain untested.

## Stage 2

Add police response and a wanted level, then build missions and story around the debt. Add combat, weapons, a safehouse, and more districts. Use the fixed simulation step for gameplay updates, extend the versioned save for progress, and surface mission and wanted state in the HUD.

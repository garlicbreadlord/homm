# How the engine is wired

- `src/world.js` adapts `town.js` for the engine: `SIZE`, `ROADS`, `heightAt(x,z)`, `groundAt(x,z)` as weights
  {a asphalt, s sidewalk, r gravel, d dirt, f forest floor, g grass density}, and `makeTown()` ->
  { buildings:[{b,x,y,z,yaw}], props:[{x,y,z,yaw,pieces,lights,use}], lamps, trees, under, wires, pond, vehicles, spawn }.
  Street furniture is built here as pieces. Pieces with the same `grp` come loose as one object.
- `tools/build.mjs` bakes the ground maps from world.js (cached until it changes) and bundles `dist/`.
  `--debug` leaves the code readable, `--single` also writes one HTML file if it is under 15 MB.
- `main.js` runs a fixed 60 Hz step with interpolated drawing. `W` holds all state (`W_` on the page).
- `shaders.js` `patch(material, mode, defines, uniforms)`: every material goes through it. `post.js`: haze, AO, bloom, grade.
- `prims.js`: all pieces in seven instanced meshes. Groups per building: outside, small outside parts, inside.
- `extras.js`: sign lettering (pieces with `txt`, `tc`), power lines, pond.
- `destruct.js`: `hit`, `break`, `loose` (whole object), `collapse` (support graph), `blast`. Fresh debris ignores cars for .8 s.
- `src/stub/` holds old stand-ins that nothing uses now that the real modules exist.

## Testing without a GPU
Open `index.html#test`: nothing is drawn until asked. `GAME.step(1/60,n)`, `GAME.render()`, `GAME.teleport(x,z,yaw)`,
`GAME.look(yaw,pitch)`, `GAME.select(id)`, `GAME.fire()`, `GAME.spawn(id)`, `GAME.setTime/setWeather/torch`, `GAME.repair()`,
`GAME.stats()`. `W_.log` records sounds and actions. `node tools/shot.mjs out [names]` renders `tools/views.json`.

## Phones
- Building shapes and ground maps travel as plain grey pictures (`lod.png`, `world_h.png`, `world_g.png`); `src/blob.js` reads their bytes without a canvas.
- Phones load `tex/lo_*.webp`, 16 small textures to a sheet. `tools/build.mjs` makes them again (python3, Pillow) when a texture changes.
- `src/adapt.js` picks resolution and effects from frame times; `node tools/adapt_check.mjs` plays it against made-up phones.
- Frame work is shared out: `late()` in main.js says when a frame has done enough; `chrt -r 10 node tools/bench.mjs town visit drive` with `NODE=1` (and `MOBILE=1`) measures it.
- `node tools/touch.mjs out` plays with simulated fingers and checks sizes and overlaps on five screens; `node tools/fail.mjs out` checks the failure messages and that sound starts with the tap on Play.
- `MOBILE=1 node tools/profile.mjs out` counts calls, triangles and graphics memory (`TOP=1` lists the largest); `INIT=file` runs a script before the page.

## Hands, swings and car views
- `src/viewmodel.js`: `SWINGS` and `PUNCH` hold the key poses (camera space, seconds); the tool is posed first, then both hands are put on its grips and the arms solved, so hands cannot come loose. `contact()` in main.js applies a blow on the frame it lands; anything with `hurt(dmg,point,dir)` takes it.
- `armMesh(side)` returns `{hands:{relaxed,fist,grip,trigger,support},forearm,upper}`: swap modelled arms in there. Origin at the wrist, forearm +z, fingers -z, palm down; `splitArm()` cuts a one-piece arm at the wrist; `BAR` is the middle of a held rod in that space.
- `src/views.js`: zoom (`lens`) and the car cameras (`CAR_VIEWS`).
- `node tools/vm_sheet.mjs out [axe punch c_shotgunL ...]` draws contact sheets of the hands in seconds, without the town. `node tools/play.mjs hands contact` checks the logic.

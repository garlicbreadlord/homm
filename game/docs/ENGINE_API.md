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

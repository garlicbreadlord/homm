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
- `models.js`: models made in Blender (maple, oak, elm, birch, spruce, pine, power pole, parked cars, wild shrub, tall grass). `tools/pack_models.mjs <folder>` packs the
  shapes into `assets/models/models.bin`, `tools/pack_model_tex.py <folder>` the pictures; the build turns the shapes into `dist/models.png`.
  `Stand` shows poles and wagons in place of the plain ones until they are hit or driven. `node tools/play.mjs models` checks this.
  Trees with `leafMid` have four steps in `scatter.js`: full to 22 m, middle to 52 m, simple to 120 m (`D.b0`, `D.b1`, `D.mid`), then the baked picture.
  Near shadows use the middle level, wide ones the simple level with half the cards. Leaf materials with `CARD` light each leaf by the way it is turned.
  Parked cars (wagon, sedan, pickup; `carSkins` in wagon.js, `Stand.sets`): `rec.bl` = drawn from the model, `rec.tint` its paint, `rec.hex` the same colour for the car that is driven. Paint is neutral in the
  picture, red of `_r` says where it is. Past 32 m, and in `cars.js` past 58 m (`fleet.alt`), the simple one is drawn.
  `node tools/play.mjs tris_t2` counts triangles in fixed views, `tri_who` says who draws them.
- `post.js` also draws the glow and shafts of a low sun (`uShaft`, set in sky.js) and mirrors on wet ground (terrain writes 1 + wetness to alpha).
- Shop fronts: `facade()` in buildings.js builds the deep front (pilasters, bulkhead, cornice), `blade()` the hanging sign, `display()` the goods and bills behind the glass; `b.fr` marks a plan that has one. Street reflections in panes are in the `IS_GLASS` block of shaders.js.
- Sun in the haze: `uShaft` works from the picture, `uGod` walks along the view through the second shadow cascade (post.js, set in sky.js).
- `storage.js`: fronts marked `st`/`sk` in furniture.js open (`FR`, `PT` helpers); insides and things are built only while open, state is kept in `lot.sv.box`. Also pockets and the flashlight battery (`W.bat`, never drains while `W.creative`).
- Rooms: cloth boxes with a bevel of 2 cm or more are drawn padded (`soft`), long hangings with `lb` 4 in folds (`drape`); `shapeOf` in lod.js decides, everything else still sees boxes. `contact.js` gives the shaders the 16 nearest footprints of furniture for the shade under and behind it (`under`), `cnr` darkens corners. Clutter is in furniture.js (shoes, pile, basket, mail, meal...) and set out by `dress()`. Test: `node tools/play.mjs rooms`.
- `map.js`: small map and full map (M), painted from `TOWN`; people come from `W.people` ({pos|p|x,z}), the marker is `W.map.mark`. Test: `node tools/play.mjs storage`.
- `worn.js`: ivy on walls, fences and poles (merged meshes, not on phones; `AGE` says how likely each plan carries it), and tufts along fences and old walls. `broke(e)` drops the ivy of a broken piece, `reset()` brings it back. Peeling paint, moss and streaks are in `shaders.js` (FMAP), stains and leaves on the ground in `terrain.js` (TMAP). `node tools/play.mjs worn plants` tests growth and counts triangles.
- `extras.js`: sign lettering (pieces with `txt`, `tc`), power lines, pond.
- `destruct.js`: `hit`, `break`, `loose` (whole object), `collapse` (support graph), `blast`. Fresh debris ignores cars for .8 s.
- `src/stub/` holds old stand-ins that nothing uses now that the real modules exist.

## Testing without a GPU
Open `index.html#test`: nothing is drawn until asked. `GAME.step(1/60,n)`, `GAME.render()`, `GAME.teleport(x,z,yaw)`,
`GAME.look(yaw,pitch)`, `GAME.select(id)`, `GAME.fire()`, `GAME.spawn(id)`, `GAME.setTime/setWeather/torch`, `GAME.repair()`,
`GAME.stats()`. `W_.log` records sounds and actions. `node tools/shot.mjs out [names]` renders `tools/views.json`.

`NOPIC=1 node tools/keys.mjs out` plays with a real keyboard and mouse in half a minute (pointer lock, menus, typing, modes, drawers, driving); `node tools/play.mjs hunt6` checks modes, dying, every vehicle, water, map edge, houses and long play (`ARG='{"min":0}'` skips that), `toolbox_drawers` all placed furniture.
`ui.tip(id,[[key,what]])` shows one line of keys the first time; what was seen is saved.

## Speed on a PC
- `src/adapt.js` `Scaler` runs the Auto quality: starts at High, lowers only the resolution of the picture (the canvas keeps its size) and drops effects last. It uses the graphics card's own time where the browser gives it. `effects()` in main.js says what each level means.
- `src/perf.js`: F3 counter, `/bench` test drive (`W.perf.bench(seconds)`, result in `W.perf.last`). `node tools/play.mjs perf` plays the scaler against made-up cards and runs a short test drive.
- `node tools/play.mjs hitch` times single actions (drawers, doors, walking in, shooting, explosions, crashes); `garbage` lists what each frame leaves for the collector. Avoid closures and arrays in per-frame loops, and iterating Sets.
- Work that comes in lumps is shared out: `Destruct.surge` (explosions), `hanging` (what floats after a collapse), `Stream.jobs`.

## Phones
- Building shapes and ground maps travel as plain grey pictures (`lod.png`, `world_h.png`, `world_g.png`); `src/blob.js` reads their bytes without a canvas.
- Phones load `tex/lo_*.webp`, 16 small textures to a sheet. `tools/build.mjs` makes them again (python3, Pillow) when a texture changes.
- `src/adapt.js` picks resolution and effects from frame times; `node tools/adapt_check.mjs` plays it against made-up phones.
- Frame work is shared out: `late()` in main.js says when a frame has done enough; `chrt -r 10 node tools/bench.mjs town visit drive` with `NODE=1` (and `MOBILE=1`) measures it.
- `node tools/touch.mjs out` plays with simulated fingers and checks sizes and overlaps on five screens; `node tools/fail.mjs out` checks the failure messages and that sound starts with the tap on Play.
- `MOBILE=1 node tools/profile.mjs out` counts calls, triangles and graphics memory (`TOP=1` lists the largest); `INIT=file` runs a script before the page.

## Creative mode, command line, tinker menu
- `src/toolbox.js`: the list of everything that can be taken out, with pictures drawn from the real pieces. New furniture (`F` in furniture.js), street kinds (`P` in world.js) and plans appear by themselves; give them a readable name in `NAME`.
- `src/creative.js`: `W.creative`. A placed thing `T` keeps its pieces (`ps`), place (`x,y,z,q`), size (`sc`) and weight; `build(T)`, `unbuild(T)`, `rebuild(T)`, `free(T,1)` (physics on), `adopt(look())` turns something of the town into a thing. Placed houses use the 40 spare rows of the stream's table of lots.
- `src/console.js`: `W.console.run('/spawn chair 5')`, and the tinker menu. Commands are one object, `commands()`.
- The animation page lists `W.anims` (`{name: speed => ...}` or `{name: {play(speed)}}`) when it exists; a vehicle may carry `anims` of its own. `W.animK` is the preview speed (0 when closed).
- `node tools/play.mjs creative` places, loosens and removes every item without a browser.

## Hands, swings and car views
- `src/viewmodel.js`: `SWINGS` and `PUNCH` hold the key poses (camera space, seconds); the tool is posed first, then both hands are put on its grips and the arms solved, so hands cannot come loose. `contact()` in main.js applies a blow on the frame it lands; anything with `hurt(dmg,point,dir)` takes it.
- `armMesh(side)` returns `{hands:{relaxed,fist,grip,trigger,support},forearm,upper}`: swap modelled arms in there. Origin at the wrist, forearm +z, fingers -z, palm down; `splitArm()` cuts a one-piece arm at the wrist; `BAR` is the middle of a held rod in that space.
- `src/views.js`: zoom (`lens`) and the car cameras (`CAR_VIEWS`).
- `node tools/vm_sheet.mjs out [axe punch c_shotgunL ...]` draws contact sheets of the hands in seconds, without the town. `node tools/play.mjs hands contact` checks the logic.

## People
`src/figure.js`: the figure, made offline in `tools/people/` from MakeHuman's CC0 bodies (`garments.py g.pkl` hangs the clothes, `pack.py g.pkl <old Blender people>` writes `assets/models/people*`; one mesh for all, `aS` = two parts, their share and what it is, `aV` = clothing bits, `aF`/`aH` = womanly and stout shape) and its shader. `src/body.js`: looks, `Pose` (walk, run, sit, wave), `Crowd` (one draw near, one far, one per shadow cascade; `mark()` leaves a shot's mark).
`src/people.js`: `W.people.spawn(x,z,{sex:'man'|'woman',yaw,still,top,bottom,skin,hair,tall,heavy,bits})`, `.clear()`, `.max=n` (null: the town decides), `.on`.
Rays return `{e:{t:'person',person,part,hurt(dmg,p,dir,part)}}`.
`node tools/play.mjs people people_cost people_feet` tests them, `people_fall` writes falls as pictures for figure.mjs; `node tools/figure.mjs out script.js` draws figures in seconds.

## Water and swimming
- `town.js`: `lagoons` (shape `lagoonD`, bed and bank in `basin`, dressing after the reeds of the lake); `TOWN.lagoons`, `TOWN.water.lagoons`, `lagoonAt(x,z)`. Homes are laid out before `lgOn`, so a new lagoon moves no house.
- `water.js` `Water` (`W.sea`, not on phones, which keep `water()` in extras.js): drawn by `post.js` after everything solid into a copy of the picture (`post.pool()`), which also holds the depth that haze and shade use. `LOOK` sets colour, clearness and waves. `W.sea.ripple(x,z,s)`, `W.sea.under` (the water over the eye, or null), `P.breath`.
- See-through things that must show in front of water have to be drawn in `W.sea.scene` too (`over(mesh)`), as the particles are.
- Sounds played when they exist: `swim_stroke`, `water_in`, `water_out`, loop `underwater`; `sfx.dull(on)` closes the low-pass. Test: `node tools/play.mjs swim`.

## Shadow Realm
- `src/realm.js`: `W.realm` = `{on, k, rifts, enter(), leave(), toggle(), nearest(x,z)}`. The realm is the time of day `'realm'` (`T.realm` and the `rl` lines in sky.js) and runs on the night programs.
- The look: the world is bleached like paper by a black sun, and every shadow is a window full of stars. `realm()` in shaders.js does it from the direct light each pixel gets, inside `#if NUM_SPOT_LIGHTS>0`: daylight programs do not contain it. `STARS` there is the night itself; the water uses it too. `uRealm`: x how far it has come (0 = off), z how deep the player stands in shadow, w seconds. A material made with `patch(m,'plain',{KEEP:1})` keeps its colour over there (the player's hands and lost things do).
- `src/shade.js`: `W.shade` = what shadows mean there. `at(x,y,z)` is somebody in the shade; `hid` (in shade, no flashlight, no shot lately) hides the player from creatures; `slip` is crouch + Shift inside a shadow; `burn(c,dt,T)` is the flashlight on a creature. The town's people are there as shadows only (people.js). `Realm.tone/untone` puts all lamps out and back. Test: `node tools/play.mjs shade`.
- Arches: `SPOTS` in realm.js, each moves to the nearest free spot. The doorway is flat, turned by `rift.yaw` (scenery.js), and shows `tex/rift_view.webp` (tools/rift_view.mjs, then .py). `through(r,P,deep)` tells who walks in. `post.fu.uRif` bends the picture round one, `uTr` is the passage. Both are 0 when unused.
- Going in or out calls `W.creatures?.realm?.(on)`. Sounds `realm_amb`, `rift_loop` (loops) and `rift_open` are played when they exist.
- Commands: `/realm`, `/rift`. Menu changes of time or weather made over there are kept for the way back. Test: `node tools/play.mjs realm`.

## Creatures (src/creatures.js, tools/creatures)
Ten kinds: walker, hound, wraith, lurker, weaver, warden, dragger, watcher, brute, leviathan. None appear by themselves in the town.
- `W.creatures.spawn(kind,x,z,{y,yaw,n,still})`, `remove(c)`, `clear()`, `list`, `KINDS`, `max` (null = 7 in the realm), `set(on)` (Settings switch), `preload(kinds)` returns a promise.
- `W.creatures.realm(true)` keeps up to seven near the player, chosen by place and put down out of sight; `realm(false)` removes those it made. Creative mode is ignored until provoked, spectators always.
- `hex` slows the player, `dim` weakens the flashlight, `seenBy` 0..1 while the watcher looks at the player (for a screen effect).
- Sounds `mon_<kind>_<idle|alert|attack|hurt|die|step>` are played if audio.js has them.
- Files: `cr_<kind>.png` (mesh, bones, clips) and `models/cr_<kind>_{c,n,m,i}.webp`, loaded when a kind is first wanted, about 1 MB each.
- Make: `python3 tools/creatures/gen.py /tmp/cr/out [kinds]` (needs g++, xatlas, fast-simplification, scipy), then `python3 tools/creatures/pack.py /tmp/cr/out [blender zips]`. `OURS=a,b` names the kinds that keep the generated body when a Blender zip exists; `OURS=` takes every zip.
- Look: `node tools/creatures/sheet.mjs <made-dir> <picture-dir> kind[:turn|clips|dark|far]`. Test: `node tools/play.mjs creatures`, `node tools/play.mjs creatures_house`.
- `src/feet.js`: `Feet(creature)` plants the feet of walking kinds (leg table `LEGS`), sounds a step when a foot lands, and lays the dead on the ground. Test: `node tools/play.mjs creatures_move`.
- Encounters: `keep()` runs quiet, omen, hunt, quiet. `KINDS[k].weak` is the part that takes extra damage, `hint` the tip shown once. `passive` creatures wait until one comes close or is loud. `follow()`: now and then a small hunter comes through the rift and burns in daylight. `creatures.fear` drives `heart_beat`, `creatures.seenBy` the Watcher's stare in sky.js. Test: `node tools/play.mjs creatures_fight` (`ARG='{"s":600}'` for longer).
- `src/haunt.js`: in realm houses, writing on bare walls behind the player, doors that move, steps in the next room; `W.realm.haunt.write()`, `clear()`. Test: `node tools/play.mjs haunt`.
- `node tools/play.mjs realm_mix` mixes realm, creatures and lagoons with driving, flying, scopes, dying and removal; `PAGE=1 LITE=1 node tools/play.mjs page10 320 180` watches graphics memory over realm switches.

## Scenery (scenery.js)
- Sundials (`sundial`, `sundialf` broken) stand on open ground of the realm, turned to `REALM_SUN` (sky.js), 46 m or more apart. `Shade.at` counts the shadow of their blocks, and those of standing stones and arches, so it hides the player where one is seen. New models go into street.bin with `tools/add_scenery.mjs`; `tex` in `SHOW` names a repeating picture for near and far.
- `src/dial.js`: `W.dial.turn(q)` (F on a whole sundial) moves `REALM_SUN` a quarter round in six seconds, turns every whole dial with it and, at the end, their colliders (`settle`). Creatures get `lull` and lose the player meanwhile. `at` counts the quarters and lasts until the page is closed; friends get it as event `z`. Test: `node tools/play.mjs dial`.
- `src/guests.js`: customers on the chairs and booths of the nearest shop (`SAY` by plan; three, or one when `W.q.dim`). `q.guest` keeps them seated: no favors, no 'Come with me', and they duck instead of running. Test: `node tools/play.mjs guests`.
- `src/notes.js`: the notebook on J. `todo()` and `people()` look everything up in the parts it is about; new things to do belong there too. Only for free play. Test: `node tools/play.mjs notes`.
- `src/thief.js`: every five to nine minutes somebody runs out of an open shop 16 to 60 m away. `on.step` is 'run', then 'mine' once caught (hurt, knocked down, or run into). Giving the money back is a line at that shop's counter; walking off with it costs a good name. Test: `node tools/play.mjs thief`.
- `src/cookout.js`: a grill stands in the yard of the player's house, where the sign was. F on it asks all eight over (`friends()`), once per edition of the paper. Guests have `q.party`; the street has that many fewer people meanwhile (`n`). The picture is cut to the group (`crop`), kept in localStorage `homm-cookout-1`, hung with `home.gap()` and printed in the paper. Test: `node tools/play.mjs cookout`, ARG `{"all":1}` for every house.
- `src/stone.js`: once the story is done, Wren's small stone lies in the woods by the lagoon and hums (`stone_hum`); it is found by ear. Whoever has it hears the nearest lost thing hum in the Shadow Realm. Test: `node tools/play.mjs stone`.
- `src/ladder.js`: who has the hardware store's ladder. The clerk asks, notes beside five doors lead across the map, and in the end it leans behind the store. Afterwards it stands at the player's house, except that every third edition of the paper somebody has borrowed it. `place(lot, sides, what)` finds a free piece of outer wall. Test: `node tools/play.mjs ladder`.
- `src/lost.js`: eight lost things, one for each face of the town (`list`: owner, dial `q`, `h` = how many quarters the sun must be turned). A spark shows the place, `up` says how far the thing has come up. `save[name]`: 1 carried, 2 given back (localStorage `homm-lost-1`). talk.js asks `opts`, `say` and `clue`. With all eight back `W.lost.all` lets shadows hide the player with the flashlight on. Test: `node tools/play.mjs lost`.
`W.scenery` draws and places the Blender scenery: `recs` {k,x,y,z,yaw,s,solid,dark}; `dark` ones exist only in the realm (`realm(on)`, called by realm.js), swamp trees, cattails and the arch round each rift (`rift.yaw`) in both worlds. Within 36 m a solid one is a real prop (`stream.prop`, pieces in world.js `P`: deadtree, swamptree, standstone, bonepile, eggsacs, riftarch, cattails). Kinds with `own:1` in clutter.js `KIND` are drawn here, from the toolbox too. Shapes and pictures: tools/pack_street.*; play test `scenery`.
Carrier (`apc`) and helicopter (`heli`) come from army.bin: tools/pack_army.mjs with the tank, jeep, truck, carrier and scout folders.

## Keeping frames short (round 11)
- `src/late.js`: `later(file,srgb,wrap)` makes a texture whose picture is fetched after the title is on screen (army, Shadow Realm scenery); `go(R,busy)` hands one per frame to the card. In `#test` pages they load at once. `early([...])` (blob.js) starts data downloads before their turn.
- `W.des.job(f)` one job per calm step; `des.calm` holds what may wait longest (spilled drawers). `des.warm()` and a few dents at boot compile the code of the first crash.
- `phys.ground` measures far tiles five rows per step; only a tile within 9 m is made at once.
- Night and realm shaders: `nightMake` covers every material with its attributes and instancing. `Creatures.model()` keeps one undrawn body per make, `wear(g)` compiles it by day, by night and for shadow maps. New materials that only show over there must be in the scene (hidden is fine) before a rift is near. A test page skips all this unless `globalThis.__NIGHT=1`.
- `Water.ask/hid`: occlusion queries tell whether lake or creek is really seen; after 8 empty answers the copy pass is skipped.
- Widest sun shadow draws six-triangle trunks (`post()` in scatter.js).
- Tests: `play.mjs hitch` takes `ARG` `comp` (slowest parts), `calls` (names every call over that many ms), `seed`, `dump`; `play.mjs tri_by` lists triangles by owner.

## Home and what is kept
- What the player puts down at home is kept too: `stuff()` lists toolbox things in the house and yard (`mine(x,z)`, at most `ROOM`), `unpack()` sets them down again once the house is loaded, `park()` remembers the car left there (localStorage `homm-stuff-1`). Not with friends, and not in the realm.
- Shops pay at most half of the cheapest price of anything a shop sells (`CAP` in shops.js); the test compares every pair.
- `still(kind)` in `src/creatures.js` gives a mesh of a thing made with tools/creatures that does not move (deer_mount, boar_mount, hide, casserole). `W.home.heads` hangs the first deer and boar on free wall, `W.favors.carry()` holds the dish of the `pie` favor.
- `src/score.js`: `W.score`, the town's tune on a soft piano (`felt` in audio.js). Comes by itself every 7 to 12 minutes when it is calm, and after a few events in `W.log` (`EVENTS`). Danger or noise stops it, the ambience is never ducked for it. `key(p)` plays it note by note at a piano. Settings, Music. The Shadow Realm has its own piece, `dark`: one recording, `black_sun`, made by `tools/music/black_sun.py` and put behind the recorded sounds by `tools/add_music.mjs`. It plays shortly after arriving and later for somebody who hides, and fades out for danger, noise and the way home. Test `score`.
- `src/home.js`: `W.home`. Signs in five yards sell a house (`OFFERS`); the bought one moves `W.town.spawn`, `/tp home` and the thank-you car there. `first(kind)` puts a trophy on the wall, `present(name)` a present; `wall(B)` finds a bare piece of wall by rays once the player is inside. Money, pockets, house and keepsakes are in localStorage (`homm-purse-1`, `homm-home-1`), never written during the story or in the flat world. Test: `node tools/play.mjs home`, `ARG={"all":1}` tries a wall in every kind of house.

## Day and night
- `src/clock.js`: `W.clock` walks through `DAY` (morning, day, dusk, night, dawn; about 27 minutes, 4.5 of them night). `W.ui.world.passing === false` (Weather tab, "Time passes") stops it. It also stops in the story, the realm, the flat world and with friends.
- `W.dl.drift(time, secs)` glides the sky to a time in small steps, `W.dl.set` jumps. While `dl.dr` is set, `mood()` leaves the sky alone. `W.time` changes, with `relight()`, partway through the glide.
- Night shaders are prepared at dusk through `nightReady`, and night waits for them. `quality()` asks for them again when Low is switched on or off.
- On Low at night the nearest lamp throws no shadow and at most `LOW_LAMPS` are lit. If night still runs much slower than dusk, the clock shortens it to a dusk that turns into dawn.
- `visitors()` lets at most two creatures out of the nearest arch at night and takes them back at dawn. Test: `clock`.

## The morning paper
- `src/paper.js`: `W.paper` listens to `W.log`, walls lost per lot, burnt cars and people hurt, and prints an edition when the morning comes (or every 20 minutes when time stands still). `NEWS[kind] = {w(n): how much it matters, t(n, detail): [headline, story, what people say]}`. A new kind needs an entry there and a `note(kind, detail)`.
- The most important event so far is photographed: `due` makes the next frame call `shoot(canvas)`, at most once in 40 s. The picture is turned into dots when it is printed and kept in localStorage `homm-paper-1`.
- What was wrecked before the last edition is built again with the next one, when the player is more than 150 m away (`mend()`, `W.stream.mend(L)` for one lot).
- It lies by `W.town.spawn` and can be read at every `newsbox`. While it is open, `ui.sheet` holds it: anything with `close()` can use that. Test: `paper`.

## Officer Hale
`src/law.js` (`W.law`, test `law`). He reacts to people hurt and to theft, never to walls. `write(kind, heat)` adds to his list (`save`: hurt, dead, stole, broke; not kept between visits, and empty again when he gives up or the heat is gone), and from a heat of 2.6 he comes 8 to 15 seconds later; heat fades by 1 in 90 s. `on.step` goes `come`, `talk`, `way`, `cell`. He is a person with `law: 1` in the state `tail` with a `haste`, which falls while he runs. A door with `locked` does not open (`setDoor`). An arch clears the list, and so does paying, at the police station's desk too. Off in the story, the flat world, creative mode, god mode, together with others, and with the setting `law` off. The log says `['law', 'comes' | 'paid' | 'cell' | 'served' | 'broke' | 'ran' | 'fled' | 'arch']`.

## Fishing
- `src/fish.js`: a rod stands in a bucket at the water end of every jetty (`W.fish.spots`). `rod` is the spot it was taken from; it is in the hand while nothing else is (`held`). `on.step`: wind, fly, wait, fight, show. `click()` is asked first when the button goes down and answers true if the press was for the rod; `W.held` reels.
- The line: `ten` 0 to 1, breaks at 1, shown by the bend of the rod and the sound `bow_draw`, no bar. A fish runs and rests by turns (`run`), `k` is how hard it pulls. `grip()` is called by the view model, so that hand and rod move as one.
- What bites depends on `place(x, z)`: metres from the shore and lake, lagoon or creek. In the Shadow Realm it is shadow essence, sometimes with a lurker behind it. Old Walter comes once, far out in the lake, after five others.
- The item `fish` is food in crafting, sells, goes on the grill and is one of the favors. Saved in localStorage `homm-fish-1`. Test: `node tools/play.mjs fish`.

## The Roxy
- `src/roxy.js`: the cinema (plan `cinema`, room `auditorium`, the screen is its widest fabric box) shows a silent newsreel as soon as the player walks in. The film is cut from `reel`: whenever `W.paper.note` hears of something, `roll()` keeps twelve small grey frames of the real picture (`due`, `take(canvas)` right after a frame, eight a second). Nobody's death is filmed. Clips last until the page is closed and never leave the computer.
- With an empty reel it shows a film about nothing: a drawn tree. `cut()` makes the list of `[seconds, draw(t, u)]`; `age()` adds scratches, dust and sway.
- `dim(post.fu)` runs right before each frame and takes the exposure down while the film runs; the screen gets brighter by the same factor. Lamps of the hall go off through `glow` and come back. Music is the piece `film` in score.js. Test: `node tools/play.mjs roxy`.

## The audience of the Roxy
`W.audience` (src/audience.js) fills every chair of the cinema but one, in the middle of the middle row, while the player is within 34 m of it; they go again at 46 m. They are ordinary people with `extra` set: people.js moves them at an eighth of the pace while they sit, gives them no shadow, and draws them only while the player is in the building (`W.people.extras`), in detail only up to 1 m (lite), 1.7 m (dim) or 3.4 m. `W.people.crowd.grow(n)` makes room for n more people than usual; slots in use stay as they are. `W.audience.sit()` takes the free chair, `off()` or walking gets up, `seat` is the chair in the shape rider.js knows. Test: `node tools/play.mjs audience` (town and city).

## Company
- `src/company.js` (`W.pals`): people who come along ("Come with me" in `talk.js` calls `join`, "Stay here" `leave`), two at most. They get into the passenger seat and fight with a bat or a pan.
- Nobody remembers what the player did (Ethan, Dec 26: "a terrible game mechanic"): no reputation, grudges, discounts or remarks about old deeds. `favors.save` is only a count. People may react at the moment something happens (witness.js, a clerk, Officer Hale), and that is all.
- `fight` leads the body with `state 'led'` and `q.led = {x, z, v, yaw}` (people.js) and lifts the arm with `q.arms = {arm, pitch, sw}` (net.js `arms`). A creature hit by a friend may turn on them: `c.rival`, `c.rivalT`; `creatures.target` and `strikePlayer` look at these, and it uses no powers meanwhile. After enough blows (`hurt >= .4`) the friend goes home. Nobody dies of it. Only kinds in `DARES` are fought, from the larger ones the friend hides behind the player.
- Going to the Shadow Realm clears the town's people, so a friend waits as a note in `kept` and is made again at the arch. Test: `node tools/play.mjs company`.
- A body that lies still eases the push of its joints (`ease` in hits.js `stepRag`). Without it an arm caught under the body spins for ever and the person never gets up.

## Relics and old stones

- `relic(W, id)` (`src/relics.js`) makes one of the things people have lost as a group that stands upright, looks along +z and has its true size: `candle mugs cards wrench watch notebook keys photo letters`, and for the story `note` and `pack`, which stand on the ground. All of them share one drawn picture and three materials, so throw them away with `free(group)` and never dispose the materials. Test: `relics`.
- `new OldStone(W, group, { last })` (`src/oldstone.js`) is a standing stone with light in its cracks: `crack(0..1)` after a blow, `update(dt, t)` every frame, `shatter()`, `drop()`. Used by `story.js` and, small, by `stone.js`. Test: `oldstone`.

## Witnesses

`W.witness` (`src/witness.js`): people within 26 m say something about what the player has just done. It listens to `W.paper.note(kind)`, so a new kind of news is remarked on as soon as `SAW` has lines for it; a list of lines is a talk between two neighbors. `saw(kind, after)` for anything else. At most one remark in 11 s, never in the story or the Shadow Realm. Test: `witness`.

## Battle royale: how the others live (src/royale.js)
- A map may say where a match takes place: `TOWN.match = {x, z, r, high}`; later rings are scaled from `r`. `joined()` keeps only the pavements that hang together.
- `LEFT` is how many should be alive after so many seconds. Fights among those far away (`far`) follow it; those with bodies miss more when too many are gone. The last five are never settled by dice, they hunt the player.
- They pick up real things (`spot`, `grab`, `fetch`) and leave the worse gun, run for crates (`rush`), use bandages (`bind`) and fists (`fists`), cut through gardens (`cut`) and throw a grenade at whoever stays in a house (`flush`).
- `GOALS`: one at a time, kept in `homm-royale-2`; each brings a parachute colour (`CHUTE`). A win is in the next Courier (`champ`).
- Tests: `royale` (one match), `royale_life` (behaviour), `royale_bot` (a robot plays a match and says how it went).

## The antenna favor (src/aerial.js)
A favor of its own module, called by favors.js as `make_aerial`/`do_aerial`. Needs a walk-up with a way to the roof (`royale.heights.way`), so it is never offered on Hollow Pine. A favor that a map cannot offer returns null from its `make_`; `offer()` then goes through the kinds that were used already.

## Battle royale: roofs (src/heights.js)
`W.royale.heights`: `perch` is the lot whose roof the player stands on; `hid(a,b)` is there a building between two people, heights included; `send(f,L)` up the fire escape of a walk-up, `down(f)`, `drop(f)`. A fighter with `f.up` is carried through `q.pup` (`up.go` 1 up, -1 down, 0 on the roof), so the pavement rules of people.js do not apply. Tests: `MAP=city royale_roof`, `royale_match` (a whole match round a player who cannot be beaten; both maps).
`lotAt(x,z,m)` with m below 0 means: at least that far inside a building. Before Dec 25 it never answered, and `people.wall` was always false.

## Climbing (src/climb.js)
- Space with W held in front of anything between .55 and 2.15 m high: up on it when there is room to stand, else over it. Panes in the way break. `look()` finds the edge with rays only when Space is down, so it costs nothing otherwise. Test `climb` (ARG `every`: how many houses are left out).

## Horses (`src/horses.js`)
Two stand by every barn, and a map names more in `SPEC.horses` (`[[x, z, yaw, {coat, wild}], ...]`); `SPEC.wild` puts three wild ones in the most open place. `W.horses.put(x, z, {yaw, coat, wild})`
adds one later. `W.horses.on` is the ride `{h, c, v}` (c: the Creature); `step(dt)` moves the player instead of walking, `draw(a, dt)` poses the ridden horse before the view, `off(hard)` gets down. X calls the one
ridden last. A horse is a creature of kind `horse` (saddled) or `horse_wild` (bare, bolts the first time); one from the toolbox can be ridden too. The rider is posed by `astride()` in `rider.js`, and may shoot and
swing from the saddle. Only 3 (Low) or 6 are there at a time, within 115 m. Off in the story, the realm, the flat world and the battle royale. Test: `node tools/play.mjs horse`, any `MAP`.

## The sled (`src/sled.js`)
Only on a map whose SPEC has `piste` (a line of `[x, z]` from top to bottom; Stillwater Pass). `groom()` takes the grass off the run before the ground is made.
`W.sled.on` is the ride (null when nobody rides); `step(dt)` moves the player instead of walking, `draw(a)` places the sled between two steps. Seen from
outside the rider sits through `rider.js`: the ride has a `seat` and a `group`, like a car. Best time per map (`homm-sled-1`), times to beat in `TIMES`.
Off in the story, the realm, the flat world and the battle royale. Test: `MAP=snow node tools/play.mjs sled`.

## Sea fishing and the bet
A map with `sea: 1` in its SPEC has sea fish (`SALT` in `src/fish.js`) and its own giant, the Harbormaster (`save.sea`; `W.fish.met` is right on every map). Rods stand on jetties and at the outer
end of every pier. `W.fish.last` is the last catch, `W.fish.wish()` a fish somebody may ask for: the favor `catch` in `src/favors.js` is a bet on its kind and weight. Tests: `fish`, `favors` with `{"only":"catch"}`.
On a frozen lake (`ice: 1`) there are holes instead of jetties (`spots` with `ice`, built by `hole()`): a click lets the line straight down (`lower()`), the fish is fought in the hole, and the giant is Grandmother
(`save.ice`). `W.fish.where` says in words where this map's rods stand. Test: `MAP=snow node tools/play.mjs ice`.

## Finding the way (src/across.js)
`across(W, from, to)` gives the way on foot round houses, fences and water, 2 m at a time, as corners: `{path, left}`, or null
beyond about 70 m. `open(W, a, b)` says whether nothing stands in the straight line. Used by whoever follows the player
(`people.follow`, state `tail`: friends, passengers, Officer Hale) and by the battle royale (`royale.cut`). Test: `follow`, on every map.

## Drugs: growing, making, using (`garden.js`, `high.js`, `greens.js`, `trip.js`)
All invented: no real recipe, amount or method belongs in here. `W.garden.wild`: about 60 wild plants at fixed places of each map (`CROPS` says where each kind likes
to stand; never in a yard, on a road or under a tree), back ten minutes after picking. `growbox` and `labtable` are toolbox things and recipes (K). A grow box keeps
`T.grow = {k, g, w}` (kind, grown 0..1, water 0..1), saved with worlds (`g`) and with the home (three more numbers in a row). Dry plants wait, they do not die. The lab
is watching a color: `COOK` has the seconds in which it is right (2), before that 1, after that 0, and the flask blows up. `W.high.use(id)`, `STUFF` is the table of what
each does, `W.high.clear()` ends everything (death, leaving). `W.trip.want` is what the picture shows, `W.trip.k` its strength (Settings). Stash: O. In the toolbox they lie in the drawer Drugs (`drugItems()`, `it.drug`): in hand, a click takes one, `use(id, 1)`, and the stash is left alone. Not in the story and
the battle royale. Tests: `node tools/play.mjs garden`, and `tools/worlds_check.mjs` for the save. Pictures: `tools/greens_sheet.mjs`, `tools/trip_sheet.mjs`.

## Stored room light (`src/bake.js`, `src/roomlight.js`)
The building the player is in (or the nearest low one within 12 m, looking in) gets its daylight worked out once, in a second worker, from the pieces as they stand. `bake` turns them into cells, sends rays from a coarse grid three times (window light, then two bounces) and gathers a fine grid (12 cm and up), kept as one half-float 3D texture: light, the side it comes from, and how open the spot is. Blinds and curtains let some through. 1.6 to 6 s of one core, off the main thread; the last five buildings are kept.
`vol()` in shaders.js reads it (two texture reads) *instead of* the loop over windows, so it costs no frame time. While it is not there yet, or outside the box, the old window light is used and the two fade into each other over about a second (`W.vol.k`). `W.vol.on=false` gives the old light everywhere. How bright the room looks to the eye: `INK` and `EYE` in sky.js. Baked again when the sun has moved on, the day grows darker, or the building was hit (`B.hurts`).

## Recorded movement (`src/motion.js`, `src/moves.js`, `tools/people/moves.py`)
Walking, running, standing and talking come from recordings of real people (CMU motion capture database, see CREDITS.md). `moves.py` turns walks and runs into one average double step (32 frames of 19 numbers, plus how the foot rolls and lifts) and the rest into clips of 12 frames a second; `moves.js` is all of it as text, 40 KB, no file on the link. Everybody has their own walk and run (`Pose.gw`, `gr`, from `style`), half of them mirrored. On the ground the foot still goes back exactly as fast as the body goes ahead, so shoes stay where they are put. `Stander` plays the clips and lets one run softly into the next. Sitting, hands in pockets, fear, wounds and guns still lie on top, as before. `MOVE.on=false` in motion.js gives the calculated movement; `MOVE.arms` and `MOVE.body` say how strong the recording is.
Fists: `Boxer` in motion.js, a guard and four blows, on whenever `q.arms`/`q.pup` has `arm:1, gun:'hands'`; `sw` counts down from .42 and the fist is out when half of it is left.
Look at it: `node tools/figure.mjs out script.js` with `clip:[number,frame]` for one moment of a clip, `old:1` for the calculated movement.

## The better look of Dec 27: mirrors, folds, wear
- `gMirror` in graphics.js (on in Ultra only): polished floors and tables mirror the room. The prim shader writes how polished a spot is into alpha (1 to 2) and post.js uses its wet street search on it (`post.mirror`).
- Folds of shirts, sweaters and jackets on the trunk: figure.js, up to 14 m, everybody's own; the bump fades out before it is finer than a pixel.
- Close heads: up to four on Ultra, two below (`MOST`, `LOTS` in closehead.js).
- Furniture up close (not on `uFast`, up to 9 m): edges rubbed pale, uneven gloss, rims and coloured lines on plates, in shaders.js. `cyl` and `cone` have rounded rims (`rounded()` in prims.js); Low and all far views keep the plain ones.
- Rows of bottles and tins (`lb` 2 and 12): within 5.5 m and not on `uFast`, `rowOf()` in shaders.js follows the ray into the block and finds each one round; from further off and on Low they stay painted. `gRn` is a normal that replaces the piece's own.
- Ultra shadows (`uSoft`, `sFar()`): sharp where they touch, softer with the distance from what throws them.
- People in the stored room light get a stronger bright and shaded side (`gSoft` where `vol()` is read).
- Food: a piece with `lb` `LB.crust`, `apple`, `orange`, `sandwich` or `cake` (code `k` 0, the kind in the upper bits) is painted by `food()` in shaders.js, with the piece's own colour as the main one.
- Sitting: `legs()` in body.js picks how the legs lie (one foot ahead, ankles crossed, apart, drawn back, one leg over the other on benches only) and lets the body settle now and then. To see one: `seat:[hands,legs]` in tools/figure.mjs.
- `SOFTSUN`: `sFar()` is compiled only for ground, layers and prims, `rowOf()` not for glass, so the other shaders stay short. `MOSSY` is a plain switch, how much is `uMossy`.

## The player's look (`src/wardrobe.js`, `W.wardrobe`)
Who the player is, their hair and their clothes. One look for all worlds, in localStorage `homm-look-1`; friends in a room get it with the presence (`packLook`, checked by `unpackLook`). It is worn by the third-person body, the arms and hands, and the legs one sees looking down. On the old maps only the head is one's own.
- `open('edit'|'clothes'|'barber', done)` pauses the game, puts the player where they stand and films them on the game's canvas instead of the usual view. False when it cannot open. `edit` is free and offers everything; the shops offer their own things, for money.
- `kinds()` gives the rows to draw: `[{id, n, g, value, options:[{id, n, p, own, color, pic}]}]`. `p` is what it costs now (0 when it is owned), `color` a swatch, `pic` a small face (only `who`, empty without the private files). Ask again after every `set`: rows come and go (`coatC` only with a jacket). Ids: who, cut, trim, dye, top, topC, coatC, pat, bottom, botC, shoeC, hat, scarf, hatC.
- `set(id, value)`, `shuffle()`; `onChange` is called after either. `bill()` is `{sum, cash, short, lines:[{n, p, k}]}`.
- `close(true)` pays, keeps and saves; it returns false and stays open when the money is short. `close(false)` puts the old look back. `done` is called after closing.
- `rect = {x, y, w, h}`, fractions of the window: where the player should stand in the picture. The canvas lies below the page, so leave a hole there. `turn(radians)`, `frame('head'|'body'|'feet'|null)`; null follows what was changed last.
- `W.fit` (`wardrobeui.js`) is a plain page for it, `W.fit.open(mode)`. Shops call it (`DRESS` in shops.js), and "Your player" in the title menu.
- Hair: `cut` 1 to 9 is whose hair, 99 a buzz cut, 0 one's own; `trim` 1, .75, .5; `dye` a colour. Any person can have them (`lookOf`). `node tools/heads.mjs out script.js` draws close heads with them.
- Building plan `clothes` (9 wide, 11 deep, like `books`), with `F.fitting` for the booths. `barber` and `thrift` open the wardrobe too.
- Tests: `node tools/play.mjs wardrobe`; pictures with `PAGE=1 node tools/play.mjs wardrobe_pics`.

## Compressed pictures

Colour and normal pictures of half a million pixels or more (`_c`, `_n` in `dist/models`) are turned into KTX2 by `tools/ktx.mjs` during the build and stay compressed on the graphics card, at an eighth of the memory. Main Street in our software renderer: 2,014 MB before, 1,275 MB after.
- Load pictures through `src/late.js` only: `soon`, `later` or `picture`, always by the `.webp` name. It knows from `__KTX__` which ones arrive compressed. A plain `TextureLoader` finds no file.
- They travel as `.png` (see `src/blob.js`) or inside `smalls.png`; the decoder is `basis.png`. It runs without `eval`, see `noEval` in `tools/build.mjs`.
- The first build compresses about 220 pictures, some 10 minutes on 4 cores; after that they come from `node_modules/.cache/ktx`. `KTX_CACHE` names another folder. `NOKTX=1` skips it all for a quick trial build.
- Roughness and mask pictures stay WebP: ETC1S smears their channels, UASTC is ten times the download.

## Finding the way through a house (src/inside.js)
navcat (MIT, Recast's method in plain JavaScript) makes the walkable floor of a building from the pieces that still stand, stairs included, in the stream worker (about 0.1 s for a house). `W.inside.next(c, P, {shut})` gives the next corner for whoever is at c and wants to P, or null; everyone's way is looked up again about twice a second, one of them a step. After damage the floor is made anew, at most every 1.5 s, so stairs that are gone are no longer used.
Used by the creatures that fit through a door (`chase` in creatures.js, `r` up to .45) and by whoever follows the player (`tail` in people.js; `q.indoor` while in a house). Friends open doors, zombies and the like beat them down, those too weak for it (`bash` up to 5) need one that is open. `W.inside.on=false` gives the old ways. Of buildings over 30 m only the lowest 11 m are known. Open country (across.js) and the battle royale have ways of their own. Test: `node tools/play.mjs inside` (`ARG='{"n":14,"up":1}'` for houses with an upstairs, `off:1` without it).

## Sitting down and getting up
`src/sits.js` (from Quaternius's free pack by `tools/people/sits.py`) holds how far down and back the hips are and how far the body bows. `sitter()` in motion.js plays it for whoever sits with `o.free` (a bench); in cars, trains and cinema seats people settle as before. people.js holds them still until they stand (`pose.sit`). How they sit in between is still calculated (body.js `legs`, `seated`): the pack's sitting clips hardly move. Pictures: `sits` in tools/figure.mjs. Test: `node tools/play.mjs sits`.

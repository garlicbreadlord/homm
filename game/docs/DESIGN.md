# HŌMM Town: engine contract

A small town in a forest at night that you can walk and drive through. Every building can be
entered, everything makes a sound, and cars and weapons break things. The look and smoothness bar is
the game In Silence (reference shots on the build machine: /tmp/ref/s1..s11.jpg, NEVER committed or
copied into the game). All assets are original.

three.js r188 (ES modules, WebGL2 only) + rapier3d-compat, bundled by esbuild into one HTML.
Units are metres, y up. Yaw 0 looks along -z. Must run on phones (touch) and desktops.

## The look (measured from the references)
- Near-black surroundings: luminance (0-255) pct5/50/95 about 1 / 9 / 59 under a street lamp,
  1 / 4 / 74 for a flashlight in the woods, 1 / 6 / 93 for a flashlight indoors.
- Winter: blue haze, 2 / 36 / 131, mean rgb 35,46,59.
- Light is cool white, neutral to slightly blue; indoors a few warm lamps and candles.
- Soft round halo of fog around each lamp, visible flashlight haze, thick dark forest behind.
- Lush long curved grass blades, rich green in light, black out of it; ferns, mossy rocks, fallen
  logs, stumps, gravel paths, tall bare trunks that vanish upward into the dark.
- Photographic textures: worn wood, chipped paint, clear grain and specular response. Never flat colour.
- Minimal HUD: tiny white dot crosshair; two thin-bordered slots bottom centre; [E] prompts.

## Modules (game/src). Each file exports only what is listed
- texlist.js  LAYERS: ordered array of {n:name, m:metres per tile, t:1 if tintable}. LI: name -> index.
- prims.js    instanced renderer for pieces. - shaders.js shared lighting patch. - post.js post chain.
- flora.js    geometry only (no scene code). - vehicles.js, weapons.js  procedural meshes only.
- audio.js    procedural WebAudio engine. - ui.js HUD, creative menu, touch controls.
- buildings.js pure data, no three import. - town.js roads, lots, layout: pure data and functions.
- main.js     game loop, player, physics, destruction.

### Texture layers (assets/tex/<name>_c.webp colour, <name>_n.webp: R,G = normal xy (OpenGL, +y up), B = roughness), 512x512, seamless
Ground: grass_ground forest_floor dirt gravel asphalt sidewalk
Walls: clapboard shingle_wall board_batten brick stone stucco concrete log corrugated barnwood
Roofs: roof_asphalt roof_shake roof_metal roof_tile
Interior: floor_wood plaster wallpaper tile_white tile_checker carpet ceiling
Objects: wood_grain wood_worn painted_wood fabric leather metal_brushed metal_painted rust plastic cardboard broken_wood rug books rubber paper
Nature: bark_pine bark_birch rock moss
Tintable layers have near-neutral grey colour, mean about 0.72 sRGB, and are multiplied by the piece colour.
Leaf cards (assets/tex/leaf_<name>.webp, RGBA, 512x512): pine, oak, fern, bush, ivy, corn.

### Piece (used by buildings.js and prims.js)
{ k:'box'|'cyl'|'cone'|'wedge'|'sph',   // cyl/cone axis = y, cone = tapered 60% top; wedge = right triangular prism, ridge at +y,
                                        // triangle in xy with the right angle at (-x,-y), extruded along z
  p:[x,y,z] centre, s:[x,y,z] full size, r:[rx,ry,rz] radians, order YXZ (optional),
  m:'clapboard' layer, c:'#hex' tint,   // all faces
  mi:'plaster', ci:'#hex',              // optional: the local -z face uses these and is lit as interior
  in:0|1,                               // whole piece is inside a building
  b: bevel metres (default .008, 0 for tiling wall/floor/roof panels; up to .08 for cushions),
  e: emissive strength 0..8, g:1 glass (drawn in the transparent pass),
  snd:'wood'|'glass'|'metal'|'concrete'|'brick'|'fabric'|'ceramic'|'plastic'|'paper'|'foliage'|'plaster'|'rubber'|'dirt',
  hp: damage it takes (wall panel 60, glass 5, chair part 25, brick panel 160),
  sup: 'found' never breaks | 'wall' | 'floor' | 'roof' | 'trim' | undefined for furniture,
  grp: id string: pieces that belong to one object and move together (a chair),
  mass: optional kg, nocol:1 no collider (tiny trim) }
Texture coordinates come from the piece's original building-space position, so neighbouring panels continue the pattern.
Exterior wall panels are at most 1.25 m wide and one half storey high, floors 2x2 m, roof slabs 1.5x1.5 m, so breaking looks right.

### Building
makeBuilding(spec) -> { id, name, kind, w, d, h, floors, pieces:[Piece], 
  doors:[{p:[x,y,z] hinge bottom, w,h,t, yaw (closed), swing:+1|-1, m,c, snd, ext:0|1, glass:0|1}],
  rooms:[{n:'kitchen', min:[x,y,z], max:[x,y,z]}],       // boxes that clip room light
  lights:[{p, c:'#ffd9a0', i: intensity candela-ish 1..40, r: range m, room: index, sw:[x,y,z] switch position, on:0|1, grp of its lamp}],
  extLights:[{p, c, i, r}],                              // porch lamps, signs
  use:[{p, r:.6 reach, t:'tv'|'radio'|'fridge'|'tap'|'toilet'|'drawer'|'stove'|'piano'|'register'|'phone'|'clock'|'bell'|'jukebox'|'washer', grp, label}],
  stairs:[{min,max,dir}], solidRamps:[{p,s,r}] }         // invisible ramp colliders for stairs
Local origin: centre of the footprint at ground level, front door faces +z. No randomness except rng passed in.

### Audio (class Sfx)
await init() (after a user gesture); listener(pos, fwd, up, indoors 0..1); play(name, {p, v, rate, occl});
impact(snd, energy 0..1, {p, size}) hit; breakSnd(snd, size, {p}); touch(snd,{p}); step(surface,{p,run,crouch});
gun(kind,{p}); loop(name,{p,v}) -> {set({p,v,rate}), stop()}; engine(kind) -> {set({p,rpm 0..1,load,speed,skid}), stop()};
ambience({night,rain,snow,wind,indoors}). At most 32 voices, oldest and quietest go first. Everything synthesised.

### Vehicles
makeVehicle(kind,color) -> { group, body, wheels:[Object3D x4 FL FR RL RR], size:[w,h,l], wheelR, wheelPos, mass, seat:[x,y,z],
 lights:{head:[[x,y,z]x2], tail:[[x,y,z]x2]}, setLights(on,brake), dent(localPoint, localDir, amount), glass:[mesh], breakGlass(i), exhaust:[x,y,z] }
Vehicles face -z. kinds: sedan wagon pickup van sport police tractor
### Weapons
makeWeapon(kind) -> { group (grip at origin, barrel along -z), muzzle:[x,y,z], parts:{bolt,mag,slide,...}, twoHanded, icon(): small SVG string }
kinds: pistol revolver rifle shotgun smg launcher grenade hammer axe crowbar flashlight. makeHands() -> jacket sleeves and gloves.

### Flora
floraKit() -> { trees:[{name, trunk:BufferGeometry, leaves:BufferGeometry, layer, leaf, h, r}] (6+: tall pines, oaks, birch, dead snag),
 grassBlades(n), fern, bush, rock x3, log x2, stump x2, mushroom, corn, flower, deadBranch }. Attributes: position normal uv, color (AO in r, wind weight in g).

# Sound

`src/audio.js` (class Sfx) makes every sound in code. `src/soundscape.js` (class Soundscape) places the living town
around the player. No audio files.

## What main.js needs to change
```js
import {Soundscape} from './soundscape.js';
const scape = new Soundscape(sfx, { h:(x,z)=>W.ter.h(x,z), trees:(x,z)=>clamp(forestAt(x,z)*.8+.25) });   // trees is optional

// every frame, right after sfx.listener(...). It calls sfx.ambience itself, so remove the old sfx.ambience call.
scape.update(dt, { pos:[cam.position.x,cam.position.y,cam.position.z], indoors:W.indoor, time:W.time, weather:W.weather,
  near:W.near, ownRoom:true });      // ownRoom: the game already runs the clocks and fridges of the room itself

// W.near: refresh about twice a second. Each value is a density 0..1, a place [x,y,z] or {p,r}, or null.
//   trees 0..1 (forest density + street trees within 30 m)   road {p: nearest road point, r: 60}
//   water {p, r: 45, kind:'creek'|'fountain'|undefined}      flowers {p, r: 8}   porch / court / pole / lawn: place or null
//   shop 1 when inside a shop, else 0..1 by distance         school / church / park / farm {p, r: 120}

// Touch, hit, break: hand over the piece, not just its material, so a curtain, a book and a fence sound like themselves.
W.sfx.touchPiece=(q,o={})=>sfx.touchPiece(q,{...o,p:A(o.p)});
W.sfx.hitPiece=(q,e,o={})=>sfx.hitPiece(q,e,{...o,p:A(o.p),occl:occ(o.p)});
W.sfx.breakPiece=(q,o={})=>sfx.breakPiece(q,{...o,p:A(o.p),occl:occ(o.p)});
W.sfx.thing=(k,o={})=>sfx.thing(k,{...o,p:A(o.p)});
```
- stepPlayer: `W.sfx.touchPiece(e.p||{snd:e.snd,th:e.t}, ...)`; e.t of `car` and `tree` are already known things.
- useIt: call `if(sfx.thing(u.label,{p})) return` before the switch on `u.t`. It covers Fuel pump, Cooler, Filing cabinet,
  Tool chest, Wardrobe, Bell rope and Dryer.
- brush(): `sfx.thing(u.k==='corn'||u.k==='bush'?u.k:'bush',{p})`. Walking or falling into water: `sfx.splash(big,{p})`.
- destruct.js: `impact(p.snd,...)` -> `hitPiece(p,energy,{p:point})`, `breakSnd(p.snd,size,...)` -> `breakPiece(p,{p:point,size})`.
- world.js: street furniture is only recognised if its pieces say what they are: in `emit`, set `p.th = <prop kind>`.
- sfx.step(surface,{room: floor area in m2}) tightens boards in small rooms and adds the odd creaking board.

## Round 6: everything answers
- `src/hear.js` (class Hear, `W.hear`): footsteps of people within 22 m, tyres on gravel and grass, kerbs, the nearest tree in the wind,
  room size for the reverb, ivy (`brushIvy`), bushes in the way of a hand, a tool or a bullet (`leaf`), blows and bullets in the ground
  (`ground`), and what a car ran into (`struck`).
- `sfx.tool(kind, material)` lies on top of the hit: sledge, axe, crowbar, flashlight, each on wood, stone, metal and soft things.
  `strike()` in main.js gets the name of the tool as its last argument.
- `sfx.crash(size, {mat})`: wood, stone or 'tree' is heard first, the car under it.
- Pitch follows the real size within a size class. `occ()` in main.js: same room 0, next room .4, other floor .58, outside .5, other house .75.
- Three reverbs: outdoors, room, hall. `sfx.room(m3)` picks between room and hall. At most 32 voices, 10 of them HRTF, 3 of one name in 70 ms.
- Checks: `tools/play.mjs soundall` (does everything, in the real game code), `tools/sound_check.mjs` (every piece of every plan),
  `tools/sound_measure.mjs [name] [--all]` (level, attack, length, spectrum, clipping, likeness of takes), `tools/sound_offline.mjs`
  (the real audio graph in a browser: peak, muffling, tail, CPU).

## Things
`Sfx.things` lists all kinds. `Sfx.kindOf(piece)` works them out from texture, size and shape; `piece.th` overrides it.

## Memory
Only the core sounds are made at start. Others are made by the worker when first asked for (about 10 ms, up to 0.1 s for
long beds) and the least used are dropped above 84 MB on desktop or 36 MB on phones. Phones use a 22 kHz ceiling.
`sfx.preload([...names])` makes some ahead of time, for example gun sounds when a weapon is picked up.

## Mood
Owl and creaking houses only at night, thunder only in rain. By day: birds that keep their own trees and answer each
other, leaves that follow the gusts, cicadas, a mower, sprinklers, chimes, cars, a ball court, a plane, the church bell.

## Recorded sounds
- Sudden sounds are recordings. `tools/sound_manifest.py` says which files make up each sound; `python3 -I tools/pack_sounds.py <sources> [name part]`
  makes `assets/sounds/sounds.bin` and `src/recorded.js`, at the level of the synthesized sound each replaces. The build ships it as `sounds.png`.
- `audio.js` starts with the synthesizer and switches when the file has loaded; clips are decoded when first needed. Ambience, birds, engines,
  piano and the interface stay synthesized. `NEW` in recorded.js are sounds with no synthesized counterpart (`mon_*`, `rift_*`, `realm_amb`, water).
- `node tools/sound_pack_check.mjs` decodes every clip in Chrome and checks level, silence and clipping; `python3 -I tools/sound_tone.py` lists what
  still sounds like a tuned bar. Sources and licences: `docs/CREDITS.md`, shipped as `credits.txt`.

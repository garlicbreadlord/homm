# Direction from 23 December: a realistic daytime town with 500 buildings

Not a horror game. In Silence is only the bar for how real the materials, plants, props and light look. World
building first: the map, the houses and how they look and sound. Bright, natural, believable daylight; the town should
look like a photograph of a real small American town on a clear late-summer afternoon. Night, dusk, rain and snow stay as options.
Default: `day`, clear, fog near zero. Must open and run on an iPhone (touch, 256 px texture arrays, about 1M triangles, under 700 MB).

## Scale
- Town square `TOWN.size` 1500 m. 500 buildings: about 440 homes, 45 shops and services, the rest civic and farm.
- About 60 building PLANS. A plan is one makeBuilding() result; lots reuse plans with another palette and mirror.
  `TOWN.lots[]`: {id, plan:'key', pal:{wall,trim,door,roof,accent}, x,y,z,yaw, e:{x0,x1,z0,z1}}
  `PLANS`: key -> spec for makeBuilding (deterministic: same key, same geometry, always).
  `buildLot(lot)` -> Building with the palette applied. Pieces whose colour comes from the palette carry
  `ck:'wall'|'trim'|'door'|'roof'|'accent'` so distant copies can be tinted per instance.
- town.js must import in under 1 s with no building generated for all 500 lots (footprints come from the plan, once).

## Three levels of building
1. Near (about 55 m, phone 35 m): the real pieces, generated on approach a few ms per frame, interiors within about 25 m
   or when seen through a window or door, physics and destruction as now. Damage is remembered per lot when it is left.
2. Middle to about 260 m: one merged outside mesh per plan (from the real outside pieces, hidden faces dropped, 1.5k-4k
   triangles), instanced over its lots with palette tints. Must match level 1 so the switch cannot be seen.
3. Far: under 150 triangles per building, instanced.
Same idea for trees (full, simple, crossed cards), street furniture and parked cars. A damaged building stays damaged at every level.

## Daylight (sky.js, shaders.js, post.js)
Sun with cascaded shadows (3 cascades desktop, 2 phone; far cascades refreshed in turn), analytic sky with soft clouds, sky and
ground bounce light with openness (interiors are lit by windows, not by the open sky), sky reflection on glass, cars and wet
ground, ambient occlusion, light aerial haze, gentle bloom, neutral film grade. No crushed blacks, no fog wall, no vignette by day.
`setTime('day'|'morning'|'dusk'|'night'|'dawn')`.

## Working in parallel
Each worker has its own git worktree in /home/user/wt/<name> on local branch wt/<name>, commits there, and never pushes.
Stay inside the files you own; if another file truly needs a change, make it tiny and list it in your report.
Machine: 4 cores, no GPU, shared by all. Screenshots at 960x540 at most, few at a time; never leave browsers running.

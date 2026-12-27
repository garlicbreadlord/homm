# HŌMM Town for Windows

An Electron window around the built game. It serves the game from its own files, blocks every internet request, keeps saves in
`%APPDATA%\HOMM Town`, and adds Quit game, Full screen and the graphics card's name to the menus (`page.js`).

## Rebuild from the latest game

1. Merge the game's branch into yours. This folder does not touch the game's own files.
2. In `game/` run `npm ci`, and in `game/desktop/` run `npm ci`. Install `nsis` for the setup file.
3. Fill `game/private` (git ignores it): `sh tools/people/private.sh <unzipped heads> <unzipped close head 1> ...`, run `node tools/build.mjs` once,
   then `node desktop/faces.mjs` for the nine toolbox pictures. Copy `names.json` (the nine names, private as well) into it too.
4. `node desktop/build.mjs` writes `game/dist-desktop/HOMM-Town-Setup.exe`; `--small` makes it a fifth smaller but takes about five minutes. It stops with a message if the game's menus changed in a way `page.js` relies on.

`node desktop/build.mjs --linux` makes a copy for testing on Linux; `xvfb-run -a -s "-screen 0 960x540x24" node desktop/check.mjs` plays with it (run it alone: two at once are too slow to draw). `desktop/royale.mjs` plays part of a battle royale match the same way; `... royale.mjs <folder> city` does it on the city map.
- `desktop/worlds.mjs` checks that the worlds of My worlds outlive quitting, and that deleted ones stay deleted.

**Never commit or publish `game/private` or `game/dist-desktop`.** Both hold faces made from photos of real people, and their names.

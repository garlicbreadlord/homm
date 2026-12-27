# HŌMM Town for Windows

An Electron window around the built game. It serves the game from its own files, blocks every internet request except those for playing with friends, keeps saves in
`%APPDATA%\HOMM Town`, and adds Quit game, Full screen and the graphics card's name to the menus (`page.js`).

## Rebuild from the latest game

1. Merge the game's branch into yours. This folder does not touch the game's own files.
2. In `game/` run `npm ci`, and in `game/desktop/` run `npm ci`. Install `nsis` for the setup file.
3. Fill `game/private` (git ignores it): `sh tools/people/private.sh <unzipped heads> <unzipped close head 1> ...`, run `node tools/build.mjs` once,
   then `node desktop/faces.mjs` for the nine toolbox pictures. Copy `names.json` (the nine names, private as well) into it too.
4. `node desktop/build.mjs` writes `game/dist-desktop/HOMM-Town-Setup.exe`; `--small` makes it a fifth smaller but takes about five minutes. It stops with a message if the game's menus changed in a way `page.js` relies on.

`node desktop/build.mjs --linux` makes a copy for testing on Linux; `xvfb-run -a -s "-screen 0 960x540x24" node desktop/check.mjs` plays with it (run it alone: two at once are too slow to draw). `desktop/royale.mjs` plays part of a battle royale match the same way; `... royale.mjs <folder> city` does it on the city map.
- `desktop/friends_check.mjs` starts two Linux copies that meet in a room over a relay of its own (about 4 minutes).
- `desktop/worlds.mjs` checks that the worlds of My worlds outlive quitting, and that deleted ones stay deleted.

## Playing with friends

`friends.js` gives the game's `src/net.js` a room through [Trystero](https://github.com/dmotz/trystero) (MIT, version pinned). Public Nostr relays introduce the players, encrypted
with the room word; then the PCs talk directly over WebRTC. There is no server of ours and no account. Limits: everyone in a room can learn the others'
internet addresses, and some networks allow no direct connection. A paid or signed-up relay for the game's traffic (TURN) would fix that; there is none.
`build.mjs` writes the only servers the app may reach to `hosts.json`; `main.cjs` blocks the rest.

**Never commit or publish `game/private` or `game/dist-desktop`.** Both hold faces made from photos of real people, and their names.

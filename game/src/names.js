// What the nine faces of the town are called. The names here are made up. A file private/names.json (a list of nine, never in the
// repository, like the faces themselves) takes their place when the game is built.
/* global __NAMES__, __FACES__ */
export const PLAIN = ['Robin', 'Jules', 'Sam', 'Marty', 'Casey', 'Alex', 'Lou', 'Frankie', 'Charlie'];
const own = typeof __NAMES__ !== 'undefined' && __NAMES__;
export const NAMES = own?.length === PLAIN.length ? own : PLAIN;
const RE = new RegExp(`\\b(${PLAIN.join('|')})\\b`, 'g');
// the names in a line, a list or a table, keys as well, changed for the ones that count
export const named = x => typeof x === 'string' ? x.replace(RE, n => NAMES[PLAIN.indexOf(n)]) : Array.isArray(x) ? x.map(named) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [named(k), named(v)])) : x;
// What is kept between visits goes under the made-up names, so that it outlives a change of names
export const plain = n => { const i = NAMES.indexOf(n); return i < 0 ? n : PLAIN[i]; };
// Small square pictures of them, one web address each ('' without the private files)
export const FACES = typeof __FACES__ === 'undefined' ? [] : __FACES__;

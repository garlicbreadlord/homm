// Birds one can see: small flocks that walk about and peck on the ground, fly up together when somebody comes too close and settle
// somewhere else, a few on lamps and roofs, and gulls that circle over the harbour. Which kinds live here depends on the map (LIVES).
//   W.birds = new Birds(W, scene)   update(dt) every frame, moves and draws them   scare(p, r) a loud noise   shot(o, d, max) a bullet
//   flocks: [{k, st: 'ground' | 'air' | 'soar', b: [bird]}]   put(k, x, z, n) sets a flock down, for the tests
// One shape for each kind, drawn as instances. Every corner knows its place on a standing and on a flying bird, and the vertex
// shader goes from one to the other, beats the wings, bends the neck and swings the legs. So a flock is one draw call.
import * as THREE from 'three';
import { patch } from './shaders.js';
import { MAP_ID, SPEC } from './maps/index.js';
import { TOWN, lotAt, roadsAt, waterD, bridgeAt, areaAt, forestAt, groundAt } from './town.js';
const { sin, cos, min, max, hypot, abs, floor, random, PI, atan2, sqrt, exp } = Math, R = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0], cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a)), ss = u => u * u * (3 - 2 * u), damp = (a, b, k, dt) => b + (a - b) * exp(-k * dt), DEG = PI / 180;

// ------------------------------------------------------------------ the kinds, in metres. Forward is -z, the feet stand at y 0.
// ring: slices of the body from the rump to the beak, [z, y, half width, half height]; the fourth is the breast, the last three the head.
// fly: [z, y] of the same slices in flight, y from the middle of the body.  col: colour of each slice on top, at the side, below.
// fold: colours of the closed wing from shoulder to tip, [back, middle, lower edge].  wing: [out from the shoulder, front edge, back edge,
// colours front, middle, back, how much of the pale underside shows].  tip: the long feathers of the hand, [out, z].  legs: [y, half width]
export const KIND = {
  pigeon: {
    ring: [[.115, .084, .012, .010], [.070, .097, .037, .031], [.012, .117, .056, .053], [-.046, .142, .055, .055], [-.080, .180, .037, .038], [-.090, .216, .0235, .025], [-.099, .243, .0185, .0190], [-.118, .2475, .0165, .0165], [-.1335, .2415, .0080, .0090]],
    fly: [[.115, 0], [.070, 0], [.012, 0], [-.046, .002], [-.088, .010], [-.116, .018], [-.140, .024], [-.158, .0255], [-.173, .0205]],
    col: ['#8f97a1,#8b939d,#9aa1aa', '#b9bec5,#9aa2ab,#9aa1aa', '#939ba5,#8f97a2,#959da7', '#6d7683,#75707f,#847a88', '#3f6355,#45705c,#6e4f70', '#40584f,#47665a,#5a4a62', '#4f5863,#525b66,#565f6a', '#565f69,#59626c,#59626c', '#565f69,#59626c,#59626c'],
    fold: ['#8b939d,#a3abb4,#a7afb8', '#a2aab3,#afb6be,#a9b1ba', '#a3abb4,#a9b0b9,#8d959f', '#3a3e45,#3a3e45,#44484f'], end: [.200, .078, .017], bars: [[1.74, 1.50, 1.0], [.98, .80, 1.0]], bar: '#23262b',
    wing: [[0, -.012, .098, '#8b939d,#a9b0b8,#8d949e', .8], [.085, -.040, .092, '#8b939d,#aab2ba,#6d757f', .9], [.150, -.046, .080, '#7f8791,#a1a9b2,#565d67', .9], [.205, -.030, .066, '#59606a,#848c96,#494f58', .7]], tip: [[.302, .006], [.290, .034], [.262, .058], [.228, .076]], tipc: '#3f444c', under: '#c9ced3',
    tail: [.105, .021, .058, .74, '#8d959f', '#262a30', -.24], beak: [.0062, .0060, .020, -.007, '#e4e0dc', '#2c2b2d'], eye: ['#c2541d', .0042], legs: [[.080, .012, '#8f97a1'], [.034, .0040, '#b5534f'], [.004, .0028, '#b5534f']], lx: .022, hip: .008, toe: [.034, .020], foot: '#b5534f',
    peck: .62, walk: .42, step: .13, head: .020, n: [5, 11], gap: .55, shy: 4.2, v: 10.5, hz: 6.6, amp: 1.15, cruise: .95, glide: .3, call: 'bird_dove', cv: .55, rough: .62, tint: ['#ffffff', '#ffffff', '#f2f4f8', '#d9dde4', '#7d7f86', '#8a8f99', '#c9a895', '#ffffff']
  },
  gull: {
    ring: [[.200, .226, .018, .014], [.115, .236, .062, .054], [.012, .258, .087, .084], [-.086, .288, .081, .082], [-.142, .330, .052, .054], [-.163, .372, .038, .040], [-.178, .404, .0335, .034], [-.212, .412, .0300, .0295], [-.238, .400, .0140, .0165]],
    fly: [[.200, 0], [.115, 0], [.012, 0], [-.086, .002], [-.152, .010], [-.192, .017], [-.226, .022], [-.260, .025], [-.286, .015]],
    col: ['#f4f4f2,#f4f4f2,#f1f1ef', '#eceeef,#f1f2f1,#eeefed', '#aab3bb,#f0f1f0,#ecedeb', '#b9c0c6,#f3f3f1,#efefed', '#f3f3f1,#f6f6f4,#f4f4f2', '#f4f4f2,#f7f7f5,#f5f5f3', '#f6f6f4,#f7f7f5,#f5f5f3', '#f6f6f4,#f7f7f5,#f5f5f3', '#f6f6f4,#f6f6f4,#f4f4f2'],
    fold: ['#a7b0b8,#a9b2ba,#c3c9ce', '#a3acb4,#a6afb7,#aab3ba', '#a4adb5,#a3acb4,#c9ced2', '#a4adb5,#c9ced2,#eef0f0', '#1b1c1e,#1b1c1e,#d9dcde', '#17181a,#1b1c1e,#202123'], at: [3.35, 2.1, 1.0, .62, .55], end: [.375, .232, .022],
    wing: [[0, -.030, .165, '#a5aeb6,#a7b0b8,#f0f2f2', .9], [.170, -.082, .140, '#a5aeb6,#a7b0b8,#eef0f0', .9], [.310, -.100, .098, '#a3acb4,#a5aeb6,#eceeee', .9], [.480, -.056, .072, '#3a3d41,#8d959c,#cfd4d7', .5], [.632, .060, .078, '#0e0f10,#141516,#2a2b2d', 0]], under: '#eef0f0',
    tail: [.135, .036, .098, .8, '#f3f4f3', '#f5f5f4', -.10], beak: [.0100, .0125, .050, -.012, '#e3b63c', '#d9973a'], eye: ['#2a2620', .0062], legs: [[.190, .024, '#eceeec'], [.120, .0060, '#cf9c98'], [.006, .0048, '#cf9c98']], lx: .034, hip: .012, toe: [.058, .030], foot: '#c9928e', web: 1,
    peck: .6, walk: .48, step: .20, head: .010, n: [3, 6], gap: 1.0, shy: 5.6, v: 10.5, hz: 3.0, amp: .95, cruise: .62, glide: .75, call: 'bird_gull', cv: .8, rough: .6, tint: ['#ffffff', '#ffffff', '#f7f7f5', '#fbfaf6']
  },
  crow: {
    ring: [[.155, .165, .014, .012], [.095, .178, .046, .041], [.015, .201, .065, .063], [-.064, .229, .062, .063], [-.112, .264, .043, .044], [-.130, .297, .035, .037], [-.145, .323, .0305, .0315], [-.174, .331, .0275, .0275], [-.199, .321, .0125, .0155]],
    fly: [[.155, 0], [.095, 0], [.015, 0], [-.064, .002], [-.118, .009], [-.152, .015], [-.182, .021], [-.212, .024], [-.236, .014]],
    col: ['#1a1b1f,#17181b,#151618', '#1d1f25,#18191d,#151618', '#1f2129,#191a1f,#151618', '#20222a,#1a1b20,#161719', '#1e2028,#1a1b20,#161719', '#1c1e25,#191a1f,#161719', '#1b1d23,#18191d,#161719', '#1b1d23,#18191d,#161719', '#18191d,#17181b,#151618'],
    fold: ['#22242d,#1d1f26,#18191d', '#242733,#1f2129,#191a1f', '#20222b,#1c1e25,#18191d', '#17181b,#16171a,#151618'], end: [.268, .152, .018],
    wing: [[0, -.020, .165, '#1b1d23,#22242d,#1c1e25', .5], [.125, -.060, .160, '#1b1d23,#22242d,#1b1c21', .6], [.215, -.072, .145, '#1a1b20,#20222a,#191a1e', .6], [.290, -.050, .120, '#17181b,#1d1f25,#17181b', .5]], tip: [[.415, -.010], [.428, .032], [.412, .074], [.376, .108], [.330, .132]], tipc: '#141517', under: '#2b2d33',
    tail: [.165, .030, .078, .8, '#1c1e24', '#16171a', -.17], beak: [.0100, .0140, .050, -.014, '#1c1c1e', '#141416'], eye: ['#4a4038', .0046], legs: [[.150, .021, '#17181b'], [.076, .0062, '#1a1a1c'], [.005, .0048, '#1a1a1c']], lx: .028, hip: .014, toe: [.056, .024], foot: '#1a1a1c',
    peck: .62, walk: .5, step: .17, head: .012, n: [2, 6], gap: 1.3, shy: 6, v: 9.5, hz: 4.1, amp: 1.0, cruise: .72, glide: .35, call: 'bird_crow', cv: .7, rough: .55, tint: ['#ffffff']
  },
  sparrow: {
    ring: [[.040, .0475, .005, .004], [.026, .0510, .0160, .0148], [.004, .0590, .0238, .0232], [-.018, .0690, .0232, .0230], [-.030, .0800, .0178, .0178], [-.035, .0890, .0146, .0148], [-.0385, .0965, .0130, .0128], [-.0490, .0995, .0118, .0112], [-.0575, .0955, .0052, .0062]],
    fly: [[.040, 0], [.026, 0], [.004, 0], [-.018, .001], [-.032, .004], [-.042, .006], [-.050, .007], [-.060, .008], [-.068, .005]],
    col: ['#7d6a52,#8d8272,#b5ac9e', '#7f6f5c,#9d9385,#c3bbae', '#7a5636,#a89d8c,#c6beb1', '#7c5430,#a99c89,#8f8578', '#7d4c2a,#bdb5a8,#2a2522', '#6f5138,#cbc4b8,#211d1b', '#6b6864,#8a5a38,#4a413a', '#6b6864,#b3a896,#211d1b', '#625f5a,#4a4038,#25211e'],
    fold: ['#5f3f22,#8a5a30,#8d5c33', '#4f361f,#7d5330,#6d4a2c', '#5c4329,#6a4d31,#4f3b28', '#4a3a2a,#4a3a2a,#4f3f2f'], end: [.062, .0465, .0065], bars: [[2.75, 2.5, 1.0]], bar: '#e6e0d2',
    wing: [[0, -.006, .046, '#7a5230,#85582f,#5b432c', .7], [.032, -.016, .043, '#7a5230,#8a5b31,#54402b', .8], [.055, -.018, .038, '#6a4a2e,#6f5136,#4f3e2c', .8], [.076, -.012, .030, '#5a4430,#5f4a35,#4a3b2c', .6]], tip: [[.101, .004], [.096, .015], [.087, .024]], tipc: '#4d3e2e', under: '#b3a998',
    tail: [.056, .008, .020, .85, '#5e4a36', '#54422f', -.16], beak: [.0040, .0045, .0110, -.002, '#2e2a28', '#1f1c1a'], eye: ['#120f0d', .0024], legs: [[.042, .0048, '#b5ac9e'], [.018, .0014, '#a37b64'], [.0015, .0011, '#a37b64']], lx: .009, hip: .002, toe: [.013, .008], foot: '#a37b64',
    peck: .7, walk: .75, step: .10, hop: .032, head: 0, n: [4, 10], gap: .38, shy: 4.6, v: 8.5, hz: 13, amp: 1.05, cruise: .95, glide: .15, call: 'bird_sparrow', cv: .8, rough: .8, tint: ['#ffffff', '#ffffff', '#f3ece2', '#d8cdbf', '#e6d8c6']
  },
  egret: {
    ring: [[.170, .318, .014, .012], [.100, .333, .044, .043], [.010, .355, .060, .064], [-.070, .392, .048, .054], [-.116, .428, .027, .031], [-.136, .466, .0165, .018], [-.112, .512, .0135, .0145], [-.100, .556, .0140, .0150], [-.120, .580, .0165, .0165], [-.156, .578, .0095, .0100]],
    fly: [[.170, 0], [.100, 0], [.010, 0], [-.070, .002], [-.112, -.004], [-.142, -.010], [-.156, .014], [-.142, .038], [-.166, .054], [-.202, .050]], 
    col: Array(10).fill('#f7f8f8,#f6f7f8,#f0f2f4'), fold: ['#f8f9f9,#f6f7f8,#f3f4f6', '#f8f9f9,#f6f7f8,#f1f3f5', '#f7f8f9,#f4f6f7,#eff1f4', '#f6f7f8,#f4f5f7,#eff1f3'], end: [.232, .285, .026],
    wing: [[0, -.020, .175, '#f7f8f9,#f8f9f9,#f3f5f6', 0], [.140, -.070, .165, '#f7f8f9,#f8f9f9,#f3f5f6', 0], [.250, -.080, .145, '#f7f8f9,#f8f9f9,#f3f5f6', 0], [.350, -.050, .115, '#f7f8f9,#f8f9f9,#f3f5f6', 0]], tip: [[.450, .010], [.440, .050], [.405, .090]], tipc: '#f3f5f6', under: '#f4f6f7',
    tail: [.075, .024, .050, .8, '#f5f6f7', '#f5f6f7', -.3], beak: [.0062, .0075, .088, -.006, '#6f7466', '#17181a'], eye: ['#d9c25a', .0042], legs: [[.300, .020, '#f2f4f5'], [.235, .0058, '#1b1c1d'], [.008, .0050, '#1b1c1d']], lx: .022, hip: .015, toe: [.056, .026], foot: '#c9b53a',
    peck: .55, walk: .32, step: .26, head: .016, n: [1, 2], gap: 3, shy: 8, v: 8.2, hz: 2.6, amp: .85, cruise: .6, glide: .35, rough: .7, tint: ['#ffffff']
  }
};
// how often each kind turns up where it likes to be
const LIVES = { town: { sparrow: 3, pigeon: 1.6, crow: 1.6 }, city: { pigeon: 5, sparrow: 1 }, snow: { crow: 3, sparrow: 1.4 }, harbor: { gull: 5, sparrow: .5 }, medieval: { pigeon: 3, crow: 1.6, sparrow: 1.4 }, japan: { sparrow: 3, crow: 1.6, egret: 1.4 } }[MAP_ID] || { sparrow: 1 };
const FAR = 104, OLD = !!SPEC?.old;

// ------------------------------------------------------------------ one shape for a kind
const C0 = new THREE.Color(), rgb = c => { C0.set(c); return [C0.r, C0.g, C0.b]; }, three = s => s.split(',').map(rgb), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export function shape(K) {
  const V = [], F = [], S = K.ring, n = S.length, y0 = S[2][1], G = K.fly.map(([z, y], i) => [z, y0 + y, S[i][2], S[i][3]]), N = 6;
  const add = (a, b, c, p, g) => V.push({ a, b, c, p, g }) - 1, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a triangle whose front looks away from the point `from`, on the standing ('a') or the flying ('b') bird
  const tri = (i, j, k, from, on = 'a') => { const A = V[i][on], u = cross(sub(V[j][on], A), sub(V[k][on], A)), m = [0, 1, 2].map(q => (A[q] + V[j][on][q] + V[k][on][q]) / 3 - from[q]); F.push(u[0] * m[0] + u[1] * m[1] + u[2] * m[2] >= 0 ? [i, j, k] : [i, k, j]); };
  const quad = (a, b, c, d, from, on) => { tri(a, b, c, from, on); tri(b, d, c, from, on); };
  // a place on the skin: t counts slices from the rump, th goes from the back (0) over the side to the belly (PI)
  const at = (L, t, th, k = 1, o = 0) => { const i = min(n - 2, floor(t)), f = t - i, q = [0, 1, 2, 3].map(m => L[i][m] + (L[i + 1][m] - L[i][m]) * f), a = L[max(0, i - (f < .5 ? 1 : 0))], b = L[min(n - 1, i + (f < .5 ? 1 : 2))], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, h = (q[3] * k + o) * cos(th); return [sin(th) * (q[2] * k + o), q[1] - (b[0] - a[0]) / l * h, q[0] + (b[1] - a[1]) / l * h]; };
  const mid = (L, t) => at(L, t, 0, 0), neck = i => ss(cl((i - 3) / (n - 6)));
  // body, neck and head are one skin
  const col = K.col.map(three), ringOf = i => [...Array(N)].map((_, j) => { const th = j / N * 2 * PI, k = abs(wrap(th)) / PI, c = k < .5 ? mix(col[i][0], col[i][1], ss(k * 2)) : mix(col[i][1], col[i][2], ss(k * 2 - 1)); return add(at(S, i, th), at(G, i, th), c, [neck(i), 0, 0, 0], 'body'); }), rings = S.map((_, i) => ringOf(i));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < N; j++) quad(rings[i][j], rings[i][(j + 1) % N], rings[i + 1][j], rings[i + 1][(j + 1) % N], mid(S, i + .5));
  // the closed wings lie on the back and end over the tail; in flight they shrink into the body
  const fold = K.fold.map(three), T = K.at || [3.35, 2.1, 1.0], TH = [0, .95, 1.72], e = K.end, m = T.length;
  for (const s of [-1, 1]) {
    const lie = (t, th, o) => { const p = at(S, t, th, 1.03, o), q = at(G, t, th, .5); return [[s * p[0], p[1], p[2]], [s * q[0], q[1], q[2]]]; }, P = fold.map((c, i) => c.map((k, r) => { const [a, b] = i < m ? lie(T[i], r === 2 ? TH[r] - (i ? 0 : .25) : TH[r], i && r ? y0 * .012 : 0) : [[s * e[2] * [0, .8, 1][r], e[1] + e[2] * [.35, .1, -.35][r], e[0] - e[2] * r * .4], mid(G, .5)]; return add(a, b, k, [0, 0, 0, 0], 'fold' + s); }));
    for (let i = 0; i < m; i++) for (let r = 0; r < 2; r++) quad(P[i][r], P[i][r + 1], P[i + 1][r], P[i + 1][r + 1], mid(S, max(.4, (T[i] + (T[i + 1] ?? 0)) / 2)));
    // dark bars across it (a wing of the pigeon has two), a little proud of the feathers
    const on = (t, r) => { let i = T.findIndex((v, k) => t <= v && t >= (T[k + 1] ?? 0)); i = i < 0 ? 0 : i; const f = (T[i] - t) / (T[i] - (T[i + 1] ?? 0)), w = q => { const a = V[P[i][q]].a, b = V[P[i + 1][q]].a; return a.map((v, m) => v + (b[m] - v) * f); }; return r <= 1 ? w(0).map((v, m) => v + (w(1)[m] - v) * r) : w(1).map((v, m) => v + (w(2)[m] - v) * (r - 1)); };
    for (const [t0, t1, r0] of K.bars || []) { const c = rgb(K.bar), m = mid(S, max(.4, (t0 + t1) / 2)), Q = [[t0, 1.9], [t1, 1.9], [t0 + .12, r0], [t1 + .12, r0]].map(([t, r]) => { const p = on(t, r), d = sub(p, m), l = hypot(...d), k = 1 + y0 * .03 / l; return add(d.map((v, q) => m[q] + v * k), mid(G, 1), c, [0, 0, 0, 0], 'bar' + s); }); quad(...Q, m); }
    // the open wing: three rows of corners, front edge, middle, back edge; on the ground it waits inside the body
    const wy = G[3][1] + S[3][3] * .42, wx = S[3][2] * .62, wz = G[3][0] + (G[2][0] - G[3][0]) * .35, L = K.wing.at(-1)[0], hide = () => [0, S[2][1], K.hip], under = [s * L * .4, wy - 9, wz];
    const W = K.wing.map(([o, a, b, c, u]) => three(c).map((k, r) => { const z = [a, a + (b - a) * .36, b][r], ch = b - a; return add(hide(), [s * (wx + o), wy + ch * [-.01, .075, 0][r], wz + z], k, [0, 0, s, u], 'wing' + s); }));
    for (let i = 0; i < W.length - 1; i++) for (let r = 0; r < 2; r++) quad(W[i][r], W[i][r + 1], W[i + 1][r], W[i + 1][r + 1], under, 'b');
    const tip = K.tip; if (tip) { const [o, a, b, c, u] = K.wing.at(-1), cs = three(c), m = tip.length, root = f => add(hide(), [s * (wx + o - L * .012), wy + (b - a) * (f < .36 ? .075 * f / .36 : .075 * (1 - f) / .64), wz + a + (b - a) * f], f < .4 ? mix(cs[0], cs[1], f / .4) : mix(cs[1], cs[2], (f - .4) / .6), [0, 0, s, u], 'wing' + s); tip.forEach(([x, z], i) => tri(root(i / m), root((i + 1) / m), add(hide(), [s * (wx + x), wy + .002, wz + z], rgb(K.tipc), [0, 0, s, u * .5], 'wing' + s), under, 'b')); const v0 = V.length - m * 3 + 2; if (!K.split) for (let i = 0; i < m - 1; i++) { const a = v0 + i * 3, k = [0, 1, 2].map(q => (V[a].b[q] + V[a + 3].b[q]) / 2 * .8 + V[a - 1].b[q] * .2), j = add(V[a].a, k, V[a].c, V[a].p, 'wing' + s); tri(a, a - 1, j, under, 'b'); tri(j, a - 1, a + 3, under, 'b'); } }
    // legs: two narrow crossed strips, three toes in front and one behind, or a web; in flight they lie back under the tail
    const gy = G[1][1] - S[1][3] * .72, gz = G[1][0] - .1 * y0, hy = K.legs[0][0], J = K.legs, foot = J[2][0], lp = [0, s, 0, 0], put = (x, y, z, c, g) => add([s * K.lx + x, y, K.hip + z], [s * K.lx * .7 + x * .6, gy - z * .3, gz + (hy - y)], c, lp, g);
    for (const w of [0, 1]) { const P = J.map(([y, r, c]) => [-1, 1].map(q => put(w ? 0 : q * r, y, w ? q * r * 1.2 : 0, rgb(c), 'leg' + s + w))); for (let i = 0; i < 2; i++) quad(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], w ? [s * 9, 0, 0] : [0, 0, 9]); }
    const c = rgb(K.foot), [tf, tb] = K.toe, w = K.legs[2][1] * 1.3, toe = (a, l) => { const x = sin(a), z = -cos(a); tri(put(z * w, foot, -x * w, c, 'toe'), put(-z * w, foot, x * w, c, 'toe'), put(x * l, .001, z * l, c, 'toe'), [0, -9, 0]); };
    if (K.web) { tri(put(0, foot, .004, c, 'toe'), put(-tf * .5, .001, -tf * .85, c, 'toe'), put(0, .001, -tf, c, 'toe'), [0, -9, 0]); tri(put(0, foot, .004, c, 'toe'), put(tf * .5, .001, -tf * .85, c, 'toe'), put(0, .001, -tf, c, 'toe'), [0, -9, 0]); } else { toe(-.45, tf * .9); toe(0, tf); toe(.45, tf * .9); toe(PI, tb); }
    // the eye: a small diamond on the side of the head
    const E = n - 3 + .72, eyes = [[-1, 0], [0, 1], [0, -1], [1, 0]].map(([z, y]) => { const mk = L => { const p = at(L, E, 1.15, 1.04); return [s * p[0], p[1] + y * K.eye[1], p[2] + z * K.eye[1]]; }; return add(mk(S), mk(G), rgb(K.eye[0]), [1, 0, 0, 0], 'eye' + s); }); quad(...eyes, mid(S, E));
  }
  // tail: narrow on the ground, a fan in the air
  { const [l, w0, w1, band, c0, c1, dip] = K.tail, z0 = S[0][0] - .012 * y0 / .13, yS = S[0][1] + S[0][3] * .4, yG = G[0][1] + S[0][3] * .4, row = (k, f, c) => [-1, 1].map(s => add([s * w0 * f[0], yS + dip * l * k, z0 + l * k], [s * w1 * f[1], yG, z0 + l * k * (.98 - .06 * abs(s))], rgb(c), [0, 0, 0, .4], 'tail')), A = row(0, [.55, .22], c0), B = row(band, [1, .84], c0), B2 = row(band, [1, .84], c1), D = row(1, [.9, .95], c1), m = add([0, yS + dip * l * 1.03, z0 + l * 1.03], [0, yG, z0 + l * 1.05], rgb(c1), [0, 0, 0, .4], 'tail'), d = [0, -9, 0]; quad(A[0], A[1], B[0], B[1], d, 'b'); tri(B2[0], B2[1], m, d, 'b'); tri(B2[0], m, D[0], d, 'b'); tri(B2[1], m, D[1], d, 'b'); }
  // beak: four sides that meet in the tip
  { const [w, h, l, dip, c0, c1] = K.beak, end = L => mid(L, n - 1.02), base = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, y]) => add(...[S, G].map(L => { const m = end(L); return [x * w, m[1] + y * h, m[2]]; }), rgb(c0), [1, 0, 0, 0], 'beak' + x + y)), tip = [0, 1, 2, 3].map(i => add(...[S, G].map(L => { const m = end(L); return [0, m[1] + dip, m[2] - l]; }), rgb(c1), [1, 0, 0, 0], 'beak' + i)), m = end(S); for (let i = 0; i < 4; i++) tri(base[i], base[(i + 1) % 4], tip[i], [0, m[1] - .001, m[2]]); }
  // normals of both postures, smooth within a part
  const sm = new Map(), key = v => v.g + v.a.map(x => x.toFixed(4)) + v.b.map(x => x.toFixed(4)); for (const f of F) for (const on of ['a', 'b']) { const [A, B, C] = f.map(i => V[i][on]), u = cross(sub(B, A), sub(C, A)); for (const i of f) { const k = on + key(V[i]), q = sm.get(k); if (q) for (let m = 0; m < 3; m++) q[m] += u[m]; else sm.set(k, [...u]); } }
  const unit = (v, w) => { const l = hypot(...v); return l > 1e-11 ? v.map(x => x / l) : w ? unit(w) : [0, 1, 0]; }, NA = V.map(v => unit(sm.get('a' + key(v)) || [0, 1, 0], sm.get('b' + key(v)))), NB = V.map(v => unit(sm.get('b' + key(v)) || [0, 1, 0], sm.get('a' + key(v))));
  const g = new THREE.BufferGeometry(), set = (k, a, m = 3) => g.setAttribute(k, new THREE.Float32BufferAttribute(a.flat(), m)); set('position', V.map(v => v.a)); set('normal', NA); set('color', V.map(v => v.c)); set('aF', V.map(v => v.b)); set('aFn', NB); set('aP', V.map(v => v.p), 4); g.setIndex(F.flat());
  // how far the body must lean and the neck bend for the beak to touch the ground
  const hip = [K.legs[0][0] * 1.05, K.hip], nk = [S[4][1], S[4][0]], bk = V[V.length - 1].a, turn = (z, y, c, a) => [c[1] + (z - c[1]) * cos(a) - (y - c[0]) * sin(a), c[0] + (z - c[1]) * sin(a) + (y - c[0]) * cos(a)]; let lean = K.peck, bend = 0; for (let ok = 0; !ok && lean < 1.3; lean += .03) for (bend = .5; bend < 1.75 && !ok; bend += .03) { const q = turn(bk[2], bk[1], nk, bend); ok = turn(q[0], q[1], hip, lean)[1] < y0 * .04; }
  const L = K.wing.at(-1)[0], sh = [S[3][2] * .62, G[3][1] + S[3][3] * .42], wr = K.wing[K.wing.length > 4 ? 2 : 1][0]; g.userData = { hip, nk, bend, lean, tris: F.length, beak: [bk[1], bk[2]], uni: { uHip: { value: new THREE.Vector4(...hip, ...nk) }, uWng: { value: new THREE.Vector4(...sh, sh[0] + wr, L) }, uPk: { value: new THREE.Vector2(lean, bend) }, uUnd: { value: new THREE.Color(K.under) } } }; return g;
}
// aA: how far the wings are open, place in the beat, how wide they beat, legs (on the ground) or how high they are held (in the air)
// aN: pecking, look to the side, head held back, tail and hand drawn in      aP: neck, leg, wing, pale underside
export const VP = `attribute vec3 aF,aFn;attribute vec4 aP,aA,aN;uniform vec4 uHip,uWng;uniform vec2 uPk;varying float vUn;
vec2 trn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void bird(inout vec3 p,inout vec3 n){ float f=aA.x; p=mix(position,aF,f); n=normalize(mix(normal,aFn,f)+vec3(0.,1e-5,0.));
  if(aP.z!=0.){ float s=aP.z,x=p.x*s,nx=n.x*s,a=f*(aA.z*sin(aA.y)+aA.w),b=f*(aA.z*.75*sin(aA.y-1.15)-aA.z*.22-aA.w*.7),o=max(0.,x-uWng.x); vec2 q; // the hand follows the arm a little later
    p.z+=f*o*(aA.z*.22*cos(aA.y)-.05); if(x>uWng.z){ q=trn(vec2(x-uWng.z,p.y-uWng.y),b); x=uWng.z+q.x; p.y=uWng.y+q.y; q=trn(vec2(nx,n.y),b); nx=q.x; n.y=q.y; }
    q=trn(vec2(x-uWng.x,p.y-uWng.y),a); p.x=(uWng.x+q.x)*s; p.y=uWng.y+q.y; q=trn(vec2(nx,n.y),a); n.x=q.x*s; n.y=q.y; }
  else if(aP.y!=0.){ float a=(1.-f)*aA.w*aP.y; vec2 q=trn(vec2(p.z-uHip.y,p.y-uHip.x),a); p.z=uHip.y+q.x; p.y=uHip.x+q.y+(1.-f)*max(0.,a)*.10*uHip.x; }
  else { float w=aP.x; vec2 q; if(w>0.){ p.z+=w*aN.z; float a=w*aN.x*uPk.y; q=trn(vec2(p.z-uHip.w,p.y-uHip.z),a); p.z=uHip.w+q.x; p.y=uHip.z+q.y; q=trn(vec2(n.z,n.y),a); n.z=q.x; n.y=q.y;
      a=w*w*aN.y; q=trn(vec2(p.z-uHip.w,p.x),a); p.z=uHip.w+q.x; p.x=q.y; q=trn(vec2(n.z,n.x),a); n.z=q.x; n.x=q.y; }
    float a=aN.x*uPk.x*(1.-f); q=trn(vec2(p.z-uHip.y,p.y-uHip.x),a); p.z=uHip.y+q.x; p.y=uHip.x+q.y; q=trn(vec2(n.z,n.y),a); n.z=q.x; n.y=q.y; } }
`, VERT = `{ vec3 p,n; bird(p,n); transformed=p; vNormal=normalize(normalMatrix*(mat3(instanceMatrix)*n)); vUn=aP.w*aA.x; }\n`;
const NRM = `if(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,uUnd,vUn);\n`;

// ------------------------------------------------------------------ the birds
export class Birds {
  get max() { const q = this.W.q; return q.low ? 10 : q.dim || q.lite ? 25 : 60; } // the quality can change while playing
  constructor(W, scene) {
    const q = W.q; this.W = W; this.room = q.low ? 10 : 60; this.flocks = []; this.t = 0; this.quiet = 0; this.first = 1; this.kinds = {}; this.cam = W.cam?.position;
    for (const k of Object.keys(LIVES)) {
      const K = KIND[k], g = shape(K), u = g.userData, n = this.room, inst = (m, a) => new THREE.InstancedBufferAttribute(a = new Float32Array(n * m), m).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', inst(4)); g.setAttribute('aN', inst(4));
      const m = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: K.rough, side: THREE.DoubleSide }), 'plain', { TRACK: 1 }, u.uni, { key: 'bird', vp: VP, vert: VERT, fp: 'varying float vUn;uniform vec3 uUnd;\n', nrm: NRM }), n); // TRACK: no snow settles on them
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.visible = false; m.name = 'birds ' + k;
      const d = m.customDepthMaterial = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, u.uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VP).replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 p,n; bird(p,n); transformed=p; vUn=0.; }'); }; d.customProgramCacheKey = () => 'birdDepth';
      m.castShadow = !q.low; m.layers.mask = 3; /* only the shadow map nearest to the player */ scene.add(m); this.kinds[k] = { K, m, A: g.attributes.aA, N: g.attributes.aN, C: K.tint.map(rgb), n: 0, reach: K.wing.at(-1)[0] };
    }
    this.M = new THREE.Matrix4(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.Q = new THREE.Quaternion(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3(); this.o = new THREE.Vector3(); this.dn = new THREE.Vector3(0, -1, 0);
  }
  get hidden() { const W = this.W; return !!(W.realm?.on || W.flat?.on || !W.people); }
  get off() { const W = this.W; return this.hidden || W.time === 'night' || W.weather === 'rain' && !(W.rain < .35); }
  get count() { let n = 0; for (const f of this.flocks) n += f.b.length; return n; }
  floor(x, z) { return this.W.people.floor(x, z); }

  // ---------- where birds can stand
  ok(x, z, m = .3) { if (lotAt(x, z, m + .25) || this.W.people.hitOb(x, z, m)) return false; if (waterD(x, z) < .25 && !bridgeAt(x, z, -.4)) return false; for (const o of roadsAt(x, z)) if (o.e < (OLD ? -.3 : .35)) return false; return true; }
  // straight down from x, y, z: the height of what is there and whether it is level. phys.ray would look at every house for a line that has no direction on the map
  under(x, y, z, m, props) { const W = this.W, near = W.buildings.filter(b => (!props || b.isProp) && abs(b.x - x) < b.r && abs(b.z - z) < b.r), o = this.o.set(x, y, z), s = W.phys.stream || W.stream, a = near.length ? s.ray.call({ W: { buildings: near }, fine: s.fine }, o, this.dn, m) : null, b = W.phys.w.castRayAndGetNormal(this.ray ||= { origin: o, dir: this.dn }, a ? a.t : m, true, undefined, undefined, undefined, undefined, c => { const t = W.phys.map.get(c.handle)?.t; return t !== 'player' && t !== 'ground'; }); return b ? { y: y - b.timeOfImpact, up: b.normal.y } : a ? { y: a.p.y, up: a.n.y } : null; }
  // nothing above the spot: no bench, table, roof or parked car
  bare(x, y, z) { const h = this.under(x, y + 3, z, 3.4, 1); /* houses are ruled out already, and slow to ask */ return !h || h.y < y + .13; }
  likes(k, x, z) {
    if (TOWN.size && max(abs(x), abs(z)) > TOWN.size / 2 - 24) return false; if (k === 'egret') return waterD(x, z) < 3.2; if (forestAt(x, z) > .4) return false; const a = areaAt(x, z); if (a?.crop === 'corn') return false;
    if (k !== 'crow' && !(roadsAt(x, z)[0]?.e < 3) && /grass|forest/.test(groundAt(x, z)) && (k !== 'sparrow' || random() < .7)) return false; /* tall grass hides them */
    return k === 'crow' ? !lotAt(x, z, 7) : k === 'gull' ? waterD(x, z) < 60 : !!lotAt(x, z, k === 'pigeon' ? 26 : 16);
  }
  // room for n birds round a place: [[x, y, z]], or null
  spots(k, x, z, n) {
    if (!this.likes(k, x, z) || !this.ok(x, z)) return null; const K = KIND[k], y = this.floor(x, z), L = [], r = K.gap * sqrt(n) * .75; if (!Number.isFinite(y) || !this.bare(x, y, z)) return null;
    for (let i = 0; i < n * 4 && L.length < n; i++) { const a = R(0, 2 * PI), d = sqrt(random()) * r, u = x + cos(a) * d, v = z + sin(a) * d; if (L.some(p => hypot(p[0] - u, p[2] - v) < K.gap * .45) || !this.ok(u, v)) continue; const h = this.floor(u, v); if (abs(h - y) < .1 + d * .22 && this.bare(u, h, v)) L.push([u, h, v]); } return L.length < n ? null : L;
  }
  // one try to find a place between r0 and r1 metres from x, z
  find(k, x, z, r0, r1, n) {
    const a = R(0, 2 * PI), d = R(r0, r1); let u = x + cos(a) * d, v = z + sin(a) * d; if (!(k === 'egret' || random() < (k === 'crow' ? .8 : k === 'gull' ? .5 : .25))) { const L = this.W.people.nav.grid.get(floor(u / 20) * 4096 + floor(v / 20)); if (!L?.length) return null; const p = pick(L); if (p.off) return null; u = p.x + R(-2.5, 2.5); v = p.z + R(-2.5, 2.5); }
    const e = hypot(u - x, v - z); if (e < r0 * .85 || e > r1 * 1.15) return null; if (k === 'egret') { const w = waterD(u, v); if (w > 9 || w < .3) return null; } const s = this.spots(k, u, v, n); return s && { x: u, z: v, y: s[0][1], s };
  }
  // the top of a lamp or the edge of a roof near by. Only things that are really there now can be stood on
  roost(k, x, z) {
    const W = this.W, top = (u, y, v) => { const h = this.under(u, y, v, 40); return h && h.up > .93 && h.y > this.floor(u, v) + 2.4 ? h.y : null; };
    if (random() < .5) { const L = W.town.lamps.filter(l => abs(l.p[0] - x) < 45 && abs(l.p[2] - z) < 45 && hypot(l.p[0] - x, l.p[2] - z) > 9); if (!L.length) return null; const l = pick(L), y = top(l.p[0], l.p[1] + 1, l.p[2]); return y != null && abs(y - l.p[1]) < .9 ? { x: l.p[0], z: l.p[2], y, s: [[l.p[0], y, l.p[2]]], roost: 1 } : null; }
    const L = W.buildings.filter(b => !b.isProp && b.ready && b.l && hypot(b.x - x, b.z - z) < 42); if (!L.length) return null; const l = pick(L).l, c = cos(l.yaw), s = sin(l.yaw), u = R(l.e.x0 + .5, l.e.x1 - .5), v = l.e.z0 + .18, X = l.x + u * c + v * s, Z = l.z - u * s + v * c, y = top(X, l.y + 32, Z); return y != null ? { x: X, z: Z, y, s: [[X, y, Z]], roost: 1 } : null;
  }

  // ---------- flying
  // how high the way from a to b must rise in its middle to clear every roof; null when it cannot
  rise(x0, y0, z0, x1, y1, z1, side, most = 26, g = way(x0, z0, x1, z1, side, 1.1), m = 1.6) {
    let H = 0; for (let i = 1; i < 22; i++) { const u = i / 22, x = bez(u, x0, g[0], g[2], x1), z = bez(u, z0, g[1], g[3], z1), l = lotAt(x, z, m); if (!l) continue; const top = l.y + (this.W.stream.lots[l.i]?.h || 9) + 1.2; H = max(H, (top - (y0 + (y1 - y0) * ss(u))) / hill(u)); if (H > most) return null; } return H;
  }
  // looks for the next place while there is time, so that nothing has to be searched when they are startled
  plan(f) {
    if (f.k === 'gone') return; const P = this.W.player.p, k = f.k; if (f.next && (hypot(f.next.x - P.x, f.next.z - P.z) < 14)) f.next = null; if (f.next) return; const K = KIND[k];
    const s = K.shy > 0 && f.b.length < 3 && k !== 'egret' && k !== 'sparrow' && random() < .5 ? this.roost(k, f.x, f.z) : this.find(k, f.x, f.z, 25, 58, f.b.length); if (!s || hypot(s.x - P.x, s.z - P.z) < 16 || hypot(s.x - f.x, s.z - f.z) < 18) return; if (s.roost && f.b.length > 1) return; if (this.flocks.some(g => g !== f && hypot(g.x - s.x, g.z - s.z) < 9)) return;
    const side = random() < .5 ? -1 : 1, H = this.rise(f.x, f.y, f.z, s.x, s.y, s.z, side); if (H == null) return; f.next = { ...s, side, H: max(H, R(4.5, 8)) };
  }
  // all of them up and away: to the place they had in mind, or out of sight
  up(f, from, loud = 0) {
    const W = this.W, K = KIND[f.k], g = !loud && !this.off && f.next && (!from || hypot(f.next.x - from.x, f.next.z - from.z) > 14) ? f.next : null; let to = g;
    if (!to) { const a0 = from ? atan2(f.z - from.z, f.x - from.x) : R(0, 6.28); let best = null; for (const da of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) { const a = a0 + da, x = f.x + cos(a) * 118, z = f.z + sin(a) * 118, side = da >= 0 ? 1 : -1, y = f.y + 26, H = this.rise(f.x, f.y, f.z, x, y, z, side, 1e3); if (!best || H < best.H - 4) best = { x, z, y, side, H, away: 1 }; if (H < 8) break; } to = best; to.H = max(to.H, 3); }
    f.next = null; f.st = 'air'; f.to = to; f.gone = !!to.away; f.stay = 0; f.x = to.x; f.z = to.z; f.y = to.y; const n = f.b.filter(b => !b.dead).length;
    f.b.forEach((b, i) => { if (b.dead) return; const s = to.s ? to.s[i % to.s.length] : [to.x + R(-9, 9), to.y + R(-3, 4), to.z + R(-9, 9)], d = from ? hypot(b.x - from.x, b.z - from.z) : 0; this.send(b, s, to.side, to.H * R(1, 1.18) + (to.roost ? 1 : 0), b.st === 'air' ? 0 : min(.55, (loud ? 0 : max(0, d - K.shy) * .045) + random() * .16)); });
    if (n) W.sfx?.play('wings', { p: { x: f.b[0].x, y: f.b[0].y + .6, z: f.b[0].z }, v: min(1.25, .35 + n * .13) * (f.k === 'sparrow' ? .5 : 1) });
  }
  // every bird has a way of its own beside that of the others; of a few it takes the one with the least in the way
  send(b, s, side, H, wait) {
    const air = b.st === 'air', g0 = way(b.x, b.z, s[0], s[2], side, 1, air ? b.yaw : null); let g = g0, h = 1e9; for (let i = 0; i < 4 && h > H; i++) { const q = g0.map(v => v + R(-2, 2) * (1 + i * .8)), e = this.rise(b.x, b.y, b.z, s[0], s[1], s[2], side, 1e3, q, .7); if (e < h) { h = e; g = q; } } H = max(H, min(h, H + 14)); b.st = 'air'; Object.assign(b, { act: 'fly', wait, u: 0, H, air0: air, x0: b.x, y0: b.y, z0: b.z, x1: s[0], y1: s[1], z1: s[2], g, sp: air ? 1 : 0 });
  }

  // ---------- coming and going
  bird(k, p, st = 'ground') { return { st, x: p[0], y: p[1], z: p[2], yaw: R(-PI, PI), pitch: 0, roll: 0, f: st === 'ground' ? 0 : 1, ph: R(0, 6), amp: 0, dih: .1, peck: 0, look: 0, lookTo: 0, bob: 0, leg: 0, act: 'look', t: R(.2, 3), s: R(.93, 1.07), c: floor(random() * KIND[k].tint.length), beat: R(0, 5), hop: 0 }; }
  put(k, x, z, n) { const s = this.spots(k, x, z, n); if (!s) return null; const f = { k, st: 'ground', x, z, y: s[0][1], b: s.map(p => this.bird(k, p)), call: R(4, 20), t: random() * .1, stay: 0 }; this.flocks.push(f); return f; }
  unseen(x, z, d = 44) { const c = this.cam; return hypot(x - c.x, z - c.z) > d || !this.W.people.seen(x, z, c); }
  populate() {
    const W = this.W, P = W.player.p, most = floor(this.max * (W.royale?.on ? .5 : 1) * (W.time === 'day' || W.time === 'morning' ? 1 : .6)), have = this.count, room = most - have; if (room < 1) return;
    let sum = 0; const L = Object.entries(LIVES).map(([k, w]) => [k, w / (1 + 1.5 * this.flocks.filter(f => f.k === k).length)]); for (const l of L) sum += l[1]; let r = random() * sum, k = L[0][0]; for (const [n, w] of L) if ((r -= w) < 0) { k = n; break; }
    const K = KIND[k]; if (k === 'gull' && room >= 2 && !this.flocks.some(f => f.st === 'soar')) return this.soar(k, min(room, this.max > 30 ? 6 : this.max > 12 ? 4 : 2));
    if (k === 'crow' && MAP_ID !== 'city' && room >= 2 && this.max > 30 && random() < .3 && !this.flocks.some(f => f.st === 'soar')) return this.soar(k, 2);
    let n = min(room, floor(R(K.n[0], K.n[1] + 1)), this.max < 30 ? 6 : 99); if (n < min(2, K.n[0])) return; let s = null; if (/pigeon|gull|crow/.test(k) && random() < .3) { s = this.roost(k, P.x, P.z); n = 1; }
    s ||= this.find(k, P.x, P.z, 13, 62, n); if (!s || hypot(s.x - P.x, s.z - P.z) < 11 || this.flocks.some(f => hypot(f.x - s.x, f.z - s.z) < 14)) return; n = min(n, s.s.length); const f = { k, st: 'ground', x: s.x, z: s.z, y: s.y, b: s.s.slice(0, n).map(p => this.bird(k, p)), call: R(4, 25), t: random() * .1, stay: 0, roost: s.roost };
    if (this.unseen(s.x, s.z)) { this.flocks.push(f); return; }
    // in plain sight: they come flying from somewhere the player does not see
    for (let i = 0; i < 8; i++) { const a = R(0, 6.28), d = R(60, 92), x = s.x + cos(a) * d, z = s.z + sin(a) * d, side = random() < .5 ? 1 : -1; if (!this.unseen(x, z, 82)) continue; const y = this.floor(x, z) + 14, H = this.rise(x, y, z, s.x, s.y, s.z, side); if (H == null) continue; f.st = 'air'; f.to = { ...s, side, H }; f.b.forEach((b, i) => { const p = [b.x, b.y, b.z]; b.x = x + R(-4, 4); b.z = z + R(-4, 4); b.y = y + R(-1.5, 1.5); b.f = 1; this.send(b, p, side, H + 1.5, 0); b.sp = 1; }); this.flocks.push(f); return; }
  }
  // birds that circle high up: the middle of the circle drifts along with the player and, on the harbour map, out over the water
  soar(k, n) { const P = this.W.player.p, a = R(0, 6.28), x = P.x + cos(a) * 118, z = P.z + sin(a) * 118; this.flocks.push({ k, st: 'soar', x, z, y: max(this.floor(P.x, P.z), 0), hx: 0, hz: 0, ht: 0, call: R(2, 9), t: 0, b: [...Array(n)].map((_, i) => ({ ...this.bird(k, [x, 40, z], 'air'), act: 'soar', a: R(0, 6.28), r: R(11, 27), h: (MAP_ID === 'harbor' ? 13 : 27) + i * 2.3 + R(0, 3), turn: random() < .7 ? 1 : -1, sp: R(.9, 1.1), dx: R(-13, 13), dz: R(-13, 13) })) }); }

  // ---------- what frightens them
  scare(p, r) { const P = this.W.player.p; if (hypot(p.x - P.x, p.z - P.z) < r + 40) this.quiet = max(this.quiet, 12); /* for a while nobody new comes */ for (const f of this.flocks) { if (f.st === 'soar') { if (hypot(f.x - p.x, f.z - p.z) < r) f.shy = 25; continue; } if (f.gone || hypot(f.x - p.x, f.z - p.z) > r) continue; if (f.st === 'ground' || !f.gone) this.up(f, p, 1); } }
  fear(f) {
    const W = this.W, K = KIND[f.k], P = W.player, v = W.drive ? 0 : hypot(P.v.x, P.v.z), me = W.drive ? 0 : K.shy * (v > 4.2 ? 1.75 : v < .3 ? .72 : P.crouch ? .6 : 1), size = K.gap * sqrt(f.b.length) + 1; let ppl = null;
    const near = (x, z, r) => hypot(x - f.x, z - f.z) < r + size && f.b.some(b => b.st === 'ground' && !b.dead && hypot(b.x - x, b.z - z) < r); if (f.roost) { if (me && hypot(P.p.x - f.x, P.p.z - f.z) < 3 && abs(P.p.y - f.y) < 3) return P.p; return null; }
    if (me && abs(P.p.y - f.y) < 5 && near(P.p.x, P.p.z, me)) return P.p; for (const c of W.people.cars || []) if (c.s > 1 && near(c.x, c.z, min(13, K.shy * .8 + c.s * .55))) return c;
    for (const q of W.people.list) { const d = hypot(q.x - f.x, q.z - f.z); if (d > size + 6 || q.y > f.y + 3) continue; if (q.fear > 0 && near(q.x, q.z, 5)) return q; const run = hypot(q.vx || 0, q.vz || 0); if (near(q.x, q.z, run > 2.5 ? 3 : .55)) return q; ppl ||= []; ppl.push(q); }
    // somebody who only walks by: they step aside
    if (ppl) for (const b of f.b) if (b.st === 'ground' && !b.dead) for (const q of ppl) { const dx = b.x - q.x, dz = b.z - q.z, d = hypot(dx, dz); if (d < 1.5 && !b.away) { this.walk(b, f, atan2(-dx, -dz) + R(-.5, .5), R(.7, 1.3)); b.away = 1; } } return null;
  }

  // ---------- on the ground
  walk(b, f, yaw, d) { const x = b.x - sin(yaw) * d, z = b.z - cos(yaw) * d; if (!this.ok(x, z, .22) || !this.ok((x + b.x) / 2, (z + b.z) / 2, .22)) return false; const y = this.floor(x, z), ym = this.floor((x + b.x) / 2, (z + b.z) / 2); if (abs(ym - (y + b.y) / 2) > .025 || abs(y - b.y) > .03 + d * .25 || !this.bare(x, y, z)) return false; Object.assign(b, { act: 'walk', gx: b.x, gz: b.z, gy: b.y, tx: x, tz: z, ty: y, go: 0, len: d, to: yaw, away: 0 }); return true; }
  stand(b, f, K, dt) {
    b.t -= dt; b.f = damp(b.f, 0, 9, dt); b.amp = damp(b.amp, 0, 12, dt); b.pitch = damp(b.pitch, 0, 10, dt); b.roll = damp(b.roll, 0, 12, dt); b.ph += dt * K.hz * 5 * b.f; let peck = 0, hop = 0;
    if (b.act === 'walk') {
      const turn = wrap(b.to - b.yaw); b.yaw += turn * min(1, dt * 7); const sp = K.walk * (b.away ? 2 : 1) * (abs(turn) > .6 ? .15 : 1); b.go += sp * dt; const u = min(1, b.go / b.len); b.x = b.gx + (b.tx - b.gx) * u; b.z = b.gz + (b.tz - b.gz) * u; b.y = max(b.gy + (b.ty - b.gy) * u, this.floor(b.x, b.z) - .02); const st = b.go / K.step;
      if (K.hop) { hop = abs(sin(st * PI)) * K.hop; b.leg = 0; } else { b.leg = sin(st * PI) * .42; const w = st % 1; b.bob = K.head * (w < .7 ? -1 + w / .7 * 2 : 1 - (w - .7) / .3 * 2); } // the head stays where it is while the body moves on, then darts forward
      if (u >= 1) { b.away = 0; b.act = f.k !== 'egret' && random() < .72 ? 'peck' : 'look'; b.t = b.act === 'peck' ? R(.6, 2.6) : R(.4, 2.2); }
    } else {
      b.leg = damp(b.leg, 0, 12, dt); b.bob = damp(b.bob, 0, 10, dt); if (b.act === 'peck') { b.beat += dt * 7.5; peck = .66 + .34 * sin(b.beat); }
      if (b.t < 0) { const r = random(); if (f.roost) { b.act = 'look'; b.t = R(1, 5); if (random() < .25) b.yaw += R(-.8, .8); } else if (r < .5 && this.walk(b, f, hypot(b.x - f.x, b.z - f.z) > K.gap * sqrt(f.b.length) + .6 ? atan2(b.x - f.x, b.z - f.z) + R(-.6, .6) : b.yaw + R(-1.3, 1.3), K.hop ? K.step * floor(R(2, 7)) : R(.25, 1.1))) ; else if (r < .8 && f.k !== 'egret') { b.act = 'peck'; b.t = R(.5, 2.4); } else { b.act = 'look'; b.t = f.k === 'egret' ? R(3, 9) : R(.5, 2.6); } }
    }
    if ((b.lt = (b.lt ?? 0) - dt) < 0) { b.lt = R(.35, 1.9); b.lookTo = b.act === 'look' ? R(-1.25, 1.25) : R(-.25, .25); } b.look = damp(b.look, b.act === 'peck' ? 0 : b.lookTo, 16, dt); b.peck = damp(b.peck, peck, 16, dt); b.hop = hop;
  }
  // ---------- in the air
  fly(b, f, K, dt) {
    if (b.wait > 0) { b.wait -= dt; b.peck = damp(b.peck, 0, 20, dt); b.look = damp(b.look, 0, 20, dt); b.leg = 0; return; } const g = b.g, u = b.u, w = 1 - u, dx = 3 * (w * w * (g[0] - b.x0) + 2 * w * u * (g[2] - g[0]) + u * u * (b.x1 - g[2])), dz = 3 * (w * w * (g[1] - b.z0) + 2 * w * u * (g[3] - g[1]) + u * u * (b.z1 - g[3])), dy = (b.y1 - b.y0) * 6 * u * w + b.H * slope(u), left = hypot(b.x1 - b.x, b.z1 - b.z), end = f.gone ? 1 : cl(left / 5.5);
    b.sp = min(1, b.sp + dt / .9); const v = K.v * (.42 + .58 * ss(b.sp)) * (.30 + .70 * end); b.u = min(1, u + v * dt / max(1, hypot(dx, dy, dz))); const U = b.u; b.x = bez(U, b.x0, g[0], g[2], b.x1); b.z = bez(U, b.z0, g[1], g[3], b.z1); b.y = b.y0 + (b.y1 - b.y0) * ss(U) + b.H * hill(U); if (U < .2 || U > .7) b.y = max(b.y, this.floor(b.x, b.z)); /* low over a slope */ b.hop = 0;
    const yaw = atan2(-dx, -dz), t = wrap(yaw - b.yaw), h = hypot(dx, dz) || 1; b.yaw += t * min(1, dt * (b.sp < .5 && !b.air0 ? 9 : 14)); b.roll = damp(b.roll, cl(t * 5, -.75, .75) * end, 5, dt); const k = dy / h; b.pitch = damp(b.pitch, cl(k * .55, -.35, .75) + (1 - b.sp) * .30 + (1 - end) * .75, 9, dt);
    b.f = damp(b.f, 1, 16, dt); b.peck = damp(b.peck, 0, 14, dt); b.look = damp(b.look, 0, 10, dt); b.bob = damp(b.bob, 0, 10, dt); b.leg = 0; this.wings(b, K, dt, b.sp < 1 || end < 1 || k > .12, k < -.10 && end >= 1);
    if (b.u >= 1) { if (f.gone) { b.done = 1; return; } b.st = 'ground'; b.y = b.y1; b.x = b.x1; b.z = b.z1; b.act = 'look'; b.t = R(.6, 2.5); b.lt = 0; b.u = 0; }
  }
  // strong beats when they climb or land, else a few beats and a glide
  wings(b, K, dt, work, down) { b.beat -= dt; if (b.beat < 0) { b.rest = !b.rest && random() < .4 + K.glide * .6; b.beat = b.rest ? R(.5, 1.6) * (.4 + K.glide * 2.2) : R(.7, 1.9) * (1.5 - K.glide); } const glide = !work && (b.rest || down && K.glide > .2); b.amp = damp(b.amp, work ? K.amp : glide ? .02 : K.cruise, glide ? 5 : 9, dt); b.dih = damp(b.dih, glide ? .17 : .10, 4, dt); b.ph += dt * K.hz * 2 * PI * (work ? 1.12 : 1) * (glide && b.amp < .1 ? .15 : 1); }
  circle(f, K, dt) {
    const P = this.W.player.p, off = this.off || f.shy > 0; if (f.shy > 0) f.shy -= dt; if ((f.ht -= dt) < 0 || off !== f.was) { f.was = off; f.ht = R(9, 20); let x, z; if (off) { const a = atan2(f.z - P.z, f.x - P.x); x = P.x + cos(a) * 150; z = P.z + sin(a) * 150; } else for (let i = 0; i < 12; i++) { const a = R(0, 6.28), d = R(8, 46); x = P.x + cos(a) * d; z = P.z + sin(a) * d; if (f.k !== 'gull' || waterD(x, z) < -2) break; } f.hx = x; f.hz = z; }
    const dx = f.hx - f.x, dz = f.hz - f.z, d = hypot(dx, dz), v = min(6, d * .12); if (d > .5) { f.x += dx / d * v * dt; f.z += dz / d * v * dt; }
    for (const b of f.b) { const w = K.v * .82 * b.sp / b.r * b.turn; b.a += w * dt; const x = b.x, z = b.z; b.x = f.x + b.dx + cos(b.a) * b.r; b.z = f.z + b.dz + sin(b.a) * b.r * .82; const lift = sin(b.a * .5 + b.r) * 1.6 + sin(this.t * .31 + b.dx) * 1.1; b.y = f.y + b.h + lift; if (dt > 0 && hypot(b.x - x, b.z - z) > 1e-5) b.yaw = atan2(-(b.x - x), -(b.z - z)); b.f = 1; b.roll = damp(b.roll, b.turn * -.30 - .1 * sin(this.t * .7 + b.r) * b.turn, 3, dt); b.pitch = damp(b.pitch, .03, 3, dt); this.wings(b, K, dt, false, false); b.look = .25 * sin(this.t * .4 + b.dx); }
  }
  fall(b, f, dt) { if (b.dead === 1) { b.vy -= 9.8 * dt; b.vx *= exp(-dt); b.vz *= exp(-dt); b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.roll += dt * 7; b.pitch += dt * 3; b.f = damp(b.f, .35, 2, dt); b.amp = 0; const y = max(this.floor(b.x, b.z), f.k === 'gull' && waterD(b.x, b.z) < 0 ? (TOWN.water?.y ?? -1e9) : -1e9); if (b.y <= y + .03) { b.dead = 2; b.y = y + KIND[f.k].ring[2][2] * .9; b.roll = PI / 2 * (random() < .5 ? 1 : -1); b.pitch = 0; b.f = .12; b.peck = .4; b.gone = 40; } } else if ((b.gone -= dt) < 0 && this.unseen(b.x, b.z, 60)) b.done = 1; }
  // a bullet from o along d that goes no further than max. The first bird on its way falls
  shot(o, d, m) {
    if (this.hidden) return null; let hit = null, F = null; for (const f of this.flocks) { const y0 = KIND[f.k].ring[2][1], r = y0 * .42 + .035; for (const b of f.b) { if (b.dead) continue; const x = b.x - o.x, y = b.y + y0 - o.y, z = b.z - o.z, t = x * d.x + y * d.y + z * d.z; if (t < .3 || t > m || x * x + y * y + z * z - t * t > r * r) continue; m = t; hit = b; F = f; } }
    if (!hit) return null; const b = hit, y0 = KIND[F.k].ring[2][1]; Object.assign(b, { dead: 1, st: 'dead', vx: d.x * 2.2, vz: d.z * 2.2, vy: 1.2, act: 'dead', wait: 0 }); const c = rgb(KIND[F.k].fold[1].split(',')[1]); this.W.fx?.dust({ x: b.x, y: b.y + y0, z: b.z }, 9, .07, c.map(v => min(1, v * 1.2 + .05)), .9); return b;
  }

  update(dt) {
    const W = this.W, hide = this.hidden; if (hide) { if (!this.gone) { this.gone = 1; for (const k in this.kinds) this.kinds[k].m.visible = false; this.flocks.length = 0; this.first = 1; } return; } this.gone = 0;
    dt = min(dt, .1); this.t += dt; this.cam = W.cam.position; const P = W.player.p, off = this.off; if (this.quiet > 0) this.quiet -= dt;
    // the player was put somewhere else: begin again there
    if (this.px != null && hypot(P.x - this.px, P.z - this.pz) > 60) { this.flocks.length = 0; this.first = 1; } this.px = P.x; this.pz = P.z;
    if (!off && dt > 0) { if (this.first) { this.first++; for (let i = 0; i < 6; i++) this.populate(); if (this.first > 14) this.first = 0; } else if ((this.pop = (this.pop || 0) - dt) < 0) { this.pop = .3; if (!(this.quiet > 0)) this.populate(); } }
    for (let i = this.flocks.length - 1; i >= 0; i--) {
      const f = this.flocks[i], K = KIND[f.k]; f.d = hypot(f.x - this.cam.x, f.z - this.cam.z); if (f.st === 'soar') { this.circle(f, K, dt); for (const b of f.b) if (b.dead) this.fall(b, f, dt); if (f.d > (this.off || f.shy > 0 ? 128 : 170)) { this.flocks.splice(i, 1); continue; } }
      else {
        let air = 0; for (const b of f.b) { if (b.dead) this.fall(b, f, dt); else if (b.st === 'air') { this.fly(b, f, K, dt); air++; } else this.stand(b, f, K, dt); }
        if (f.st === 'air' && !air) { f.st = 'ground'; f.roost = f.to?.roost; f.stay = 0; }
        if ((f.t -= dt) < 0) { f.t = .1; if (f.st === 'ground') { f.stay += .1; const w = off ? P : this.fear(f); if (w) this.up(f, off ? null : w); else if (f.stay > 50 && random() < .004 && f.next) this.up(f, null); /* sometimes they just leave */ else if (f.roost && random() < .03 && f.d < 60) { const h = this.under(f.x, f.y + .5, f.z, .8); if (!h || abs(h.y - f.y) > .15) this.up(f, null); } } else if (f.st === 'air' && !f.gone && f.b.some(b => b.u > .5) && hypot(P.x - f.x, P.z - f.z) < K.shy * 1.5 && !f.turned) { f.turned = 1; this.up(f, P); } if (f.st === 'ground') f.turned = 0; f.pt = (f.pt || 0) + 1; if (f.pt % 4 === i % 4) this.plan(f); }
      }
      if (f.b.some(b => b.done)) f.b = f.b.filter(b => !b.done || !b.dead && !this.unseen(b.x, b.z, this.off ? 45 : 62) && (b.done = 0, this.send(b, [b.x - sin(b.yaw) * 90, b.y + 6, b.z - cos(b.yaw) * 90], 1, 0, 0), 1)); if (!f.b.length || off && f.b.every(b => this.unseen(b.x, b.z, 70)) || f.st === 'ground' && (f.d > FAR || f.d > 80 && this.unseen(f.x, f.z))) { this.flocks.splice(i, 1); continue; }
      if (K.call && (f.call -= dt) < 0) { f.call = f.st === 'soar' ? R(5, 16) : R(12, 45); const b = pick(f.b); if (!b.dead && f.d < 70) W.sfx?.play(K.call, { p: { x: b.x, y: b.y + .2, z: b.z }, v: K.cv * R(.6, 1) }); }
    }
    this.draw();
  }
  draw() {
    const { M, E, Q, V, S } = this, cam = this.cam, W = this.W; for (const k in this.kinds) this.kinds[k].n = 0;
    for (const f of this.flocks) { const D = this.kinds[f.k], far = D.reach > .2 ? 175 : 90; for (const b of f.b) { const dx = b.x - cam.x, dz = b.z - cam.z, d = hypot(dx, dz); if (d > far || d > 6 && dx * W.fx_ + dz * W.fz_ < -d * .35) continue; /* behind the player */ const i = D.n; if (i >= this.max) break; D.n++;
      M.compose(V.set(b.x, b.y + b.hop, b.z), Q.setFromEuler(E.set(b.pitch, b.yaw, b.roll)), S.setScalar(b.s)).toArray(D.m.instanceMatrix.array, i * 16); const a = D.A.array, n = D.N.array, c = D.C[b.c], C = D.m.instanceColor.array, o = i * 4; a[o] = b.f; a[o + 1] = b.ph; a[o + 2] = b.amp; a[o + 3] = b.st === 'ground' ? b.leg * (1 - b.f) : b.dih; n[o] = b.peck; n[o + 1] = b.look; n[o + 2] = b.bob; n[o + 3] = 0; C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; } }
    for (const k in this.kinds) { const D = this.kinds[k], m = D.m; m.count = D.n; m.visible = D.n > 0; if (!D.n) continue; for (const [a, s] of [[m.instanceMatrix, 16], [m.instanceColor, 3], [D.A, 4], [D.N, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, D.n * s); a.needsUpdate = true; } }
  }
}
const bez = (u, a, b, c, d) => { const w = 1 - u; return w * w * w * a + 3 * w * w * u * b + 3 * w * u * u * c + u * u * u * d; }, hill = u => 1 - abs(2 * u - 1) ** 2.6, slope = u => -5.2 * Math.sign(2 * u - 1) * abs(2 * u - 1) ** 1.6;
// the two points that bend a way to one side; who is already flying goes on as they were going
const way = (x0, z0, x1, z1, side, k = 1, yaw = null) => { const dx = x1 - x0, dz = z1 - z0, b = .26 * side * k, L = hypot(dx, dz) * .33; return [yaw == null ? x0 + dx * .33 - dz * b : x0 - sin(yaw) * L, yaw == null ? z0 + dz * .33 + dx * b : z0 - cos(yaw) * L, x1 - dx * .33 - dz * b, z1 - dz * .33 + dx * b]; };

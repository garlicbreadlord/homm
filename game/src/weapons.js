// Procedural weapons, tools and first-person hands. Grip at the origin, barrel along -z, y up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from './vehicles.js';
import { BUILD2, ICON2, SPEC } from './gunsmith.js';

const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const canvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; };
const tex = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------------------------------------------------------------- materials
// Two canvases per surface: colour, and roughness (green) with metalness (blue). UVs are metres.
const DEF = {
  blued: { col: '#33373c', ro: .4, me: .5, rep: 7 }, steel: { col: '#868a8c', ro: .38, me: .62, rep: 7 }, worn: { col: '#464542', ro: .6, me: .4, rep: 6, rust: 1 },
  wood: { col: '#74452a', ro: .5, me: 0, rep: 3.4, grain: 1 }, ash: { col: '#9a7646', ro: .66, me: 0, rep: 3, grain: 1 }, black: { col: '#1a1b1c', ro: .74, me: 0, rep: 9 },
  olive: { col: '#454a30', ro: .7, me: .1, rep: 5, chips: 1 }, red: { col: '#7c1c17', ro: .55, me: .1, rep: 5, chips: 1 }, brass: { col: '#b98d40', ro: .32, me: .62, rep: 8 },
  jacket: { col: '#2b3941', ro: .72, me: 0, rep: 9, weave: 1 }, glove: { col: '#2c2620', ro: .7, me: 0, rep: 11, leather: 1 }, denim: { col: '#33425a', ro: .9, me: 0, rep: 14, weave: 1 }, boot: { col: '#4a3422', ro: .6, me: 0, rep: 8, leather: 1 }, hide: { col: '#6a4a30', ro: .72, me: 0, rep: 11, leather: 1 }, knit: { col: '#26292c', ro: .98, me: 0, rep: 24, weave: 1 },
  chrome: { col: '#b4b9bd', ro: .2, me: .72, rep: 6 }, gunmetal: { col: '#4a4f55', ro: .42, me: .5, rep: 7 }, graphite: { col: '#2a2d32', ro: .55, me: .2, rep: 7 }, copper: { col: '#a8623a', ro: .34, me: .6, rep: 8 }, enamel: { col: '#a32018', ro: .26, me: .05, rep: 5 }, cream: { col: '#d9cfb4', ro: .4, me: 0, rep: 6 },
  yellow: { col: '#c08a1c', ro: .5, me: .05, rep: 5, chips: 1 }, blade: { col: '#d3d8dc', ro: .2, me: 1, rep: 2 }, silk: { col: '#1a2136', ro: .85, me: 0, rep: 30, weave: 1 }, velvet: { col: '#7a2430', ro: .95, me: 0, rep: 12, weave: 1 }, glass: { glass: 1 }, void: { glow: [0, 0, 0] },
  lit_green: { glow: [.25, 3, .5] }, lit_violet: { glow: [1.5, .45, 3.4] }, lit_plum: { glow: [2.1, .3, 3] }, lit_mint: { glow: [.3, 2.8, 1.7] }, lit_blue: { glow: [.5, 1.5, 3.4] }, lit_gold: { glow: [3.2, 1.7, .35] }, lit_white: { glow: [2.4, 2.7, 3] },
};
const MATS = {};
export function weaponMaterial(n) {
  if (MATS[n]) return MATS[n];
  if (DEF[n].glow) { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); m.color.setRGB(...DEF[n].glow); m.userData = { keep: 1, lit: m.color.clone() }; m.name = 'weapon_' + n; return m; } // one for each gun, as it brightens and dims
  if (DEF[n].glass) { const m = new THREE.MeshStandardMaterial({ color: '#cfe0e4', roughness: .06, transparent: true, opacity: .26, depthWrite: false, vertexColors: true }); m.name = 'weapon_' + n; return MATS[n] = m; }
  const d = DEF[n], S = 256, [c, g] = canvas(S), [o, h] = canvas(S); seed = 77 + n.length * 131 + n.charCodeAt(0);
  g.fillStyle = d.col; g.fillRect(0, 0, S, S); h.fillStyle = `rgb(255,${d.ro * 255 | 0},${d.me * 255 | 0})`; h.fillRect(0, 0, S, S);
  const blob = (q, x, y, r, col, a) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const X = x + dx, Y = y + dy; if (X + r < 0 || X - r > S || Y + r < 0 || Y - r > S) continue; const w = q.createRadialGradient(X, Y, 0, X, Y, r); w.addColorStop(0, `rgba(${col},${a})`); w.addColorStop(1, `rgba(${col},0)`); q.fillStyle = w; q.fillRect(X - r, Y - r, 2 * r, 2 * r); } };
  if (d.grain) { // grain runs along v (z of the part)
    for (let i = 0; i < 240; i++) { const x = rnd() * S, a = 1 + rnd() * 3, f = 1 + (rnd() * 2 | 0), p = rnd() * 6; g.strokeStyle = `rgba(${rnd() < .72 ? '22,9,3' : '220,170,110'},${.05 + rnd() * .22})`; g.lineWidth = .5 + rnd() * 1.6; for (const dx of [0, S, -S]) { g.beginPath(); for (let y = 0; y <= S; y += 8) g.lineTo(x + dx + Math.sin(y / S * 2 * PI * f + p) * a, y); g.stroke(); } }
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(15,6,2,${rnd() * .5})`; g.fillRect(rnd() * S, rnd() * S, 1, 3 + rnd() * 9); }
    for (let i = 0; i < 14; i++) { const x = rnd() * S, y = rnd() * S, r = 12 + rnd() * 40; blob(h, x, y, r, `255,${rnd() < .5 ? 190 : 80},0`, .6); blob(g, x, y, r, '12,6,3', .25); }
  } else {
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * .07})`; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2); }
    for (let i = 0; i < 18; i++) blob(h, rnd() * S, rnd() * S, 10 + rnd() * 40, `255,${Math.min(255, d.ro * 255 + 80) | 0},${d.me * 200 | 0}`, .5);
  }
  if (d.me > .3 || d.chips) for (let i = 0; i < 70; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * PI, l = 3 + rnd() * 26; g.strokeStyle = `rgba(200,205,210,${.05 + rnd() * .25})`; h.strokeStyle = `rgba(255,70,220,${rnd() * .5})`; for (const q of [g, h]) { q.lineWidth = .5 + rnd() * .5; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } }
  if (d.chips) for (let i = 0; i < 60; i++) { const x = rnd() * S, y = rnd() * S, r = .6 + rnd() * rnd() * 6; g.fillStyle = rnd() < .5 ? '#66645f' : '#4c2c1a'; h.fillStyle = 'rgb(255,130,170)'; for (const q of [g, h]) { q.beginPath(); q.ellipse(x, y, r, r * (.4 + rnd() * .6), rnd() * 3, 0, 7); q.fill(); } }
  if (d.rust) for (let i = 0; i < 26; i++) { const x = rnd() * S, y = rnd() * S, r = 5 + rnd() * 26; blob(g, x, y, r, '92,44,20', .6); blob(h, x, y, r, '255,235,20', .8); }
  if (d.leather) for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(0,0,0,${.1 + rnd() * .25})`; g.lineWidth = .7; g.beginPath(); const x = rnd() * S, y = rnd() * S; g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 10, y + (rnd() - .5) * 10); g.stroke(); }
  if (d.weave) for (let i = 0; i < S; i += 4) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(i, 0, 1, S); g.fillRect(0, i, S, 1); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(i + 2, 0, 1, S); }
  const orm = tex(o, false, d.rep);
  const m = new THREE.MeshStandardMaterial({ map: tex(c, true, d.rep), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, vertexColors: true });
  if (d.weave || d.leather) { m.bumpMap = m.map; m.bumpScale = .5; } m.name = 'weapon_' + n; return MATS[n] = m;
}

// ---------------------------------------------------------------- helpers
export class Gun {
  constructor() { this.group = new THREE.Group(); this.parts = {}; this.k = new Kit(); this.kits = [[this.group, this.k]]; }
  // Moving part: pieces added inside fn go to their own group, pivoted at p
  part(name, p, fn) { const g = new THREE.Group(); g.name = name; g.position.set(...p); this.group.add(g); this.parts[name] = g; g.userData.rest = g.position.clone(); const k = new Kit(), old = this.k; this.kits.push([g, k]); this.k = k; fn(k); this.k = old; return g; }
  done(kind, muzzle, twoHanded, extra = {}) {
    let tris = 0;
    for (const [g, k] of this.kits) for (const b in k.b) { const geo = mergeGeometries(k.b[b], false), m = new THREE.Mesh(geo, weaponMaterial(b)); m.name = b; m.castShadow = true; m.receiveShadow = true; g.add(m); tris += geo.index.count / 3; }
    this.group.name = kind;
    return { kind, group: this.group, muzzle, parts: this.parts, twoHanded, icon: () => icon(kind), stats: () => ({ total: tris }), ...extra };
  }
}
// Loft along z: stations [z, centreY, halfWidth, halfHeight, squareness 2..6, centreX?]
export function loft(k, b, st, n = 16, o = {}) {
  const P = [], I = [], sub = o.sub ?? 3, S = [];
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub, q = i ? st[i - 1] : st[i], e = st[i + 2] || st[i + 1]; S.push(st[i].map((v, a) => { const p0 = q[a] ?? 0, p1 = v ?? 0, p2 = st[i + 1][a] ?? 0, p3 = e[a] ?? 0; return a === 0 || o.linear ? lerp(p1, p2, t) : .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); })); }
  S.push(st[st.length - 1]);
  for (const [z, y, w, h, p = 2, x = 0] of S) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, c = Math.cos(a), s = Math.sin(a), r = Math.pow(Math.abs(c) ** p + Math.abs(s) ** p, -1 / p); P.push(x + c * r * w, y + s * r * h, z); }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, d = i * n + (j + 1) % n; I.push(a, a + n, d, d, a + n, d + n); }
  for (const e of [0, S.length - 1]) { const c = P.length / 3; P.push(S[e][5] || 0, S[e][1], S[e][0]); const o2 = P.length / 3; for (let j = 0; j < n; j++) P.push(P[(e * n + j) * 3], P[(e * n + j) * 3 + 1], P[(e * n + j) * 3 + 2]); for (let j = 0; j < n; j++) { const a = o2 + j, d = o2 + (j + 1) % n; e ? I.push(c, d, a) : I.push(c, a, d); } }
  if (st[st.length - 1][0] > st[0][0]) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } // faces look outward whichever way the stations run
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); if (o.warp) { o.warp(g); g.computeVertexNormals(); } return k.add(b, g, o);
}
const side = { r: [0, PI / 2, 0] };               // extrusions drawn in (−z, y), extruded across x
export const plate = (k, b, pts, w, x = 0, o = {}) => k.extrude(b, pts, w, { ...o, p: [x, 0, 0], ...side });
export const screw = (k, x, y, z, r = .004, b = 'steel') => { const s = Math.sign(x) || 1; k.cyl(b, r, r * .92, .003, [x, y, z], { n: 10, r: [0, 0, PI / 2] }); k.box('black', [.0012, r * 1.5, r * .35], [x + s * .0014, y, z], { sharp: 1, r: [.5, 0, 0] }); };
export const guard = (k, b, y0, z0, z1, drop = .03, w = .009) => k.tube(b, [[0, y0, z0], [0, y0 - drop * .8, z0 + .008], [0, y0 - drop, (z0 + z1) / 2], [0, y0 - drop * .9, z1 - .01], [0, y0, z1]], w * .32, { n: 14, rs: 5 });
export const trigger = (k, y, z) => k.tube('steel', [[0, y, z], [0, y - .01, z - .003], [0, y - .022, z - .008]], .0026, { n: 5, rs: 5 });
export const serr = (k, b, x, y, z, n, step, h, lean = 0) => { for (let i = 0; i < n; i++) k.both(s => k.box(b, [.0016, h, step * .45], [s * x, y, z + i * step], { sharp: 1, r: [lean, 0, 0] })); };
export const bore = (k, r, y, z, x = 0) => k.add('black', new THREE.CircleGeometry(r, 14), { p: [x, y, z - .0006], r: [0, PI, 0], color: '#050505' });

const BUILD = {
  rifle(G) {
    const { k } = G; // stock and forend in one loft: butt, wrist, magazine well, forend
    loft(k, 'wood', [[.36, -.075, .02, .062, 3], [.34, -.072, .023, .064, 3], [.2, -.05, .021, .05, 2.6], [.1, -.028, .019, .033, 2.3], [.045, -.012, .018, .025, 2.2], [0, -.002, .0185, .024, 2.3], [-.05, .002, .022, .026, 3], [-.2, .002, .0225, .026, 3], [-.32, .008, .02, .02, 2.6], [-.5, .012, .0175, .016, 2.4], [-.56, .013, .0165, .015, 2.4]], 18, { sub: 3 });
    k.box('worn', [.042, .128, .008], [0, -.075, .363], { rad: .003 }); screw(k, .001, -.04, .366); k.cyl('steel', .004, .004, .003, [0, -.11, .368], { r: [PI / 2, 0, 0], n: 8 });
    k.rod('blued', .0165, .0155, .2, [0, .032, -.1], { n: 20 }); k.box('blued', [.03, .022, .24], [0, .021, -.09], { rad: .004 });                               // receiver
    loft(k, 'blued', [[-.2, .032, .0145, .0145], [-.24, .032, .0125, .0125], [-.5, .032, .0095, .0095], [-.78, .032, .0082, .0082]], 16, { sub: 2 });
    k.rod('blued', .0105, .0105, .02, [0, .032, -.775], { n: 16 }); bore(k, .0045, .032, -.785);
    for (const z of [-.42, -.55]) { loft(k, 'blued', [[z - .011, .018, .0195, .0235, 2.4], [z + .011, .018, .0195, .0235, 2.4]], 16, { sub: 1 }); } k.tube('steel', [[-.02, -.006, -.42], [-.02, -.018, -.43], [.02, -.018, -.43], [.02, -.006, -.42]], .0018, { n: 8, rs: 4 });
    k.box('blued', [.012, .012, .022], [0, .045, -.755]); plate(k, 'blued', [[.748, .05], [.764, .05], [.759, .064], [.753, .064]], .002); k.both(s => k.box('blued', [.0018, .02, .012], [s * .0075, .057, -.756], { r: [0, 0, -s * .2] }));
    k.box('blued', [.018, .008, .07], [0, .048, -.245]); plate(k, 'steel', [[.215, .052], [.28, .052], [.28, .054], [.225, .063], [.215, .063]], .011); k.box('black', [.003, .004, .003], [0, .0635, -.217], { sharp: 1 }); for (let i = 0; i < 6; i++) k.box('blued', [.0125, .0008, .001], [0, .0575 - i * .0002, -.235 - i * .007], { sharp: 1 });
    k.box('black', [.017, .012, .085], [.0062, .041, -.1], { rad: .003 });                                                                                             // ejection port
    k.box('blued', [.026, .006, .12], [0, -.026, -.09], { rad: .002 }); k.box('worn', [.022, .012, .085], [0, -.032, -.1], { rad: .003 }); guard(k, 'blued', -.026, -.045, .02, .03, .012); G.part('trigger', [0, -.022, -.008], q => trigger(q, 0, 0));
    screw(k, .0225, .002, -.04, .005); screw(k, -.0225, .002, -.04, .005); screw(k, .022, .003, -.17, .005); screw(k, -.022, .003, -.17, .005);
    k.tube('black', [[0, -.02, -.42], [-.012, -.07, -.3], [-.02, -.1, -.05], [-.012, -.13, .2], [0, -.12, .27]], .0034, { n: 24, rs: 4 }); k.both(s => k.box('brass', [.002, .014, .03], [s * .022, -.06, .25], { rad: .001 }));
    G.part('bolt', [0, .035, .0], q => { q.rod('steel', .0088, .0088, .14, [0, 0, -.05], { n: 16 }); q.rod('blued', .0115, .0125, .034, [0, 0, .03], { n: 16 }); q.rod('steel', .006, .0075, .012, [0, 0, .052], { n: 12 }); q.tube('steel', [[.006, 0, .006], [.024, -.004, .008], [.042, -.02, .014], [.05, -.036, .02]], .0042, { n: 8, rs: 8 }); q.add('steel', new THREE.SphereGeometry(.0095, 14, 10), { p: [.052, -.042, .022] }); q.box('blued', [.004, .02, .012], [0, .015, .035], { rad: .0015 }); });
    return G.done('rifle', [0, .032, -.79], true, { eject: [.02, .045, -.09], support: [0, -.012, -.3], aim: [0, .066, .12] });
  },
  pistol(G) {
    const { k } = G;
    plate(k, 'blued', [[-.012, .018], [-.03, .012], [-.028, .004], [-.014, -.02], [-.03, -.085], [-.026, -.093], [.022, -.093], [.026, -.086], [.035, -.03], [.045, -.012], [.13, -.01], [.137, .004], [.137, .018]], .022, 0, { bev: .003 });
    k.both(s => { plate(k, 'wood', [[-.012, -.018], [-.026, -.08], [.018, -.08], [.03, -.028], [.024, -.016]], .006, s * .0135, { bev: .002 }); for (let i = 0; i < 7; i++) k.box('black', [.0008, .0008, .031], [s * .0166, -.028 - i * .0068, -.007 + i * .0015], { sharp: 1, r: [.25, 0, 0] }); for (const y of [-.032, -.072]) screw(k, s * .017, y, .002 + (-.032 - y) * .28, .0034); });
    guard(k, 'blued', -.011, -.095, -.036, .03, .011); G.part('trigger', [0, -.008, -.052], q => trigger(q, 0, 0));
    k.box('black', [.012, .004, .035], [0, -.011, -.115]); k.both(s => { k.box('steel', [.003, .007, .022], [s * .0125, .012, .012], { r: [.25, 0, 0] }); k.box('steel', [.003, .005, .026], [s * .0125, .01, -.03]); k.cyl('steel', .0035, .0035, .004, [s * .0118, -.012, -.028], { r: [0, 0, PI / 2], n: 8 }); });
    k.rod('steel', .0066, .0066, .19, [0, .03, -.05], { n: 14 }); bore(k, .0047, .03, -.1452);
    G.part('slide', [0, 0, 0], q => { plate(q, 'blued', [[-.03, .0195], [.138, .0195], [.142, .024], [.142, .042], [.137, .0465], [-.026, .0465], [-.031, .042]], .0255, 0, { bev: .003 }); serr(q, 'black', .0126, .034, .004, 8, .0032, .018, .18); q.box('black', [.012, .011, .034], [.0076, .041, -.062], { rad: .002 }); q.box('steel', [.0085, .007, .03], [.0084, .039, -.062], { rad: .001 }); q.box('blued', [.0045, .007, .008], [0, .05, -.13], { rad: .001 }); for (const s of [-1, 1]) q.box('blued', [.0072, .008, .008], [s * .0062, .0505, .018], { rad: .001 }); q.box('blued', [.02, .004, .009], [0, .047, .018], { rad: .001 }); });
    G.part('hammer', [0, .024, .03], q => { q.box('steel', [.006, .02, .007], [0, .008, .005], { r: [.5, 0, 0], rad: .002 }); q.box('steel', [.008, .005, .009], [0, .018, .012], { rad: .002 }); });
    G.part('mag', [0, -.09, 0], q => { q.box('blued', [.019, .012, .047], [0, -.006, .002], { rad: .003 }); q.box('blued', [.014, .08, .032], [0, .04, -.006], { r: [.22, 0, 0], rad: .003 }); q.rod('brass', .0045, .0045, .02, [0, .082, -.014], { n: 10 }); });
    return G.done('pistol', [0, .03, -.147], false, { eject: [.016, .045, -.062], support: [-.012, -.05, -.005], aim: [0, .053, .16] });
  },
  revolver(G) {
    const { k } = G;
    plate(k, 'steel', [[-.03, .024], [-.026, -.002], [-.012, -.014], [.028, -.013], [.04, -.006], [.104, -.006], [.106, .05], [.018, .052], [-.012, .045]], .017, 0, { bev: .003, holes: [[[.028, .0], [.028, .044], [.082, .044], [.082, .0]]] });
    loft(k, 'wood', [[-.012, .008, .0115, .017, 2.6], [.01, .012, .0125, .0175, 2.5], [.035, .019, .0135, .0185, 2.4], [.06, .03, .0148, .022, 2.5], [.082, .041, .0155, .0245, 2.6], [.092, .045, .0125, .021, 2.6]], 16, { sub: 3, r: [PI / 2, 0, 0] });
    k.both(s => { screw(k, s * .0142, -.045, .024, .004, 'brass'); screw(k, s * .0088, .006, -.004); screw(k, s * .0088, -.006, -.094); });
    k.rod('steel', .0098, .009, .165, [0, .036, -.186], { n: 20 }); k.box('steel', [.0075, .008, .163], [0, .049, -.186], { rad: .001 }); for (let i = 0; i < 5; i++) k.box('black', [.0078, .0045, .016], [0, .0465, -.135 - i * .026], { rad: .001 });
    loft(k, 'steel', [[-.105, .018, .006, .011, 3], [-.2, .02, .006, .009, 3], [-.262, .024, .005, .006, 3]], 10, { sub: 1 }); k.rod('steel', .0032, .0032, .13, [0, .017, -.172], { n: 8 }); bore(k, .0052, .036, -.2687); plate(k, 'steel', [[.236, .052], [.262, .052], [.258, .064], [.252, .064]], .003); k.box('red', [.0032, .004, .002], [0, .061, -.2525], { sharp: 1 });
    k.both(s => k.box('steel', [.004, .007, .008], [s * .0045, .054, -.018], { rad: .001 })); guard(k, 'steel', -.01, -.074, -.018, .03, .011); G.part('trigger', [0, -.006, -.034], q => trigger(q, 0, 0));
    G.part('cylinder', [0, .022, -.055], q => { q.rod('steel', .0215, .0215, .046, [0, 0, 0], { n: 30 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, x = Math.sin(a), y = Math.cos(a); q.rod('black', .0056, .0056, .0008, [x * .0142, y * .0142, -.0234], { n: 12 }); q.rod('brass', .0062, .0062, .0014, [x * .0142, y * .0142, .0236], { n: 12 }); const b = a + PI / 6; q.rod('blued', .0045, .0045, .03, [Math.sin(b) * .0222, Math.cos(b) * .0222, -.0085], { n: 8 }); } q.rod('steel', .004, .004, .058, [0, 0, 0], { n: 10 }); });
    G.part('hammer', [0, .03, .006], q => { q.box('steel', [.0065, .026, .009], [0, .012, .004], { r: [.45, 0, 0], rad: .002 }); q.box('steel', [.0095, .005, .014], [0, .025, .016], { r: [.3, 0, 0], rad: .002 }); });
    return G.done('revolver', [0, .036, -.27], false, { eject: [.02, .03, -.03], support: [-.012, -.045, .01], aim: [0, .066, .17] });
  },
  shotgun(G) {
    const { k } = G;
    loft(k, 'wood', [[.37, -.075, .019, .06, 3], [.35, -.073, .0215, .062, 3], [.2, -.045, .02, .046, 2.6], [.1, -.022, .018, .03, 2.2], [.045, -.006, .0175, .023, 2.2], [.01, .002, .018, .022, 2.6]], 18, { sub: 3 }); k.box('black', [.04, .124, .016], [0, -.075, .377], { rad: .004 }); for (let i = 0; i < 4; i++) k.box('black', [.041, .003, .017], [0, -.11 + i * .022, .377], { sharp: 1, color: '#444444' });
    plate(k, 'blued', [[-.03, .012], [-.02, .042], [.0, .05], [.21, .05], [.214, .044], [.214, -.012], [.2, -.018], [-.01, -.018], [-.03, -.008]], .034, 0, { bev: .004 }); k.box('black', [.004, .02, .066], [.0166, .029, -.115], { rad: .003 });
    k.rod('blued', .0118, .0108, .52, [0, .034, -.47], { n: 20 }); bore(k, .0088, .034, -.7302); k.rod('blued', .0122, .0122, .4, [0, .006, -.41], { n: 18 }); k.rod('steel', .0132, .0125, .022, [0, .006, -.612], { n: 18 }); k.box('blued', [.013, .042, .014], [0, .02, -.585], { rad: .004 });
    k.add('brass', new THREE.SphereGeometry(.0028, 10, 8), { p: [0, .047, -.72] }); k.box('blued', [.006, .003, .5], [0, .0465, -.46]); for (let i = 0; i < 12; i++) k.box('blued', [.005, .004, .005], [0, .0445, -.24 - i * .04], { sharp: 1 });
    guard(k, 'blued', -.017, -.075, .0, .031, .012); G.part('trigger', [0, -.015, -.028], q => trigger(q, 0, 0)); k.cyl('steel', .0035, .0035, .042, [0, -.012, .004], { r: [0, 0, PI / 2], n: 10 }); k.both(s => { screw(k, s * .0172, -.004, -.05); screw(k, s * .0172, -.004, -.16); }); k.box('black', [.02, .003, .075], [0, -.0185, -.14]);
    G.part('pump', [0, .006, -.38], q => { loft(q, 'wood', [[.085, 0, .018, .018, 2.4], [.075, 0, .021, .022, 2.6], [-.075, 0, .021, .022, 2.6], [-.085, 0, .018, .018, 2.4]], 18, { sub: 1 }); for (let i = 0; i < 9; i++) loft(q, 'wood', [[-.062 + i * .0155, -.001, .0222, .0232, 2.6], [-.056 + i * .0155, -.001, .0222, .0232, 2.6]], 18, { sub: 1, color: '#8a8a8a' }); q.both(s => q.box('steel', [.0025, .008, .13], [s * .0145, .002, .13])); });
    [-1].forEach(s => { for (let i = 0; i < 3; i++) { k.rod('red', .0088, .0088, .045, [0, 0, 0], { n: 12, m: new THREE.Matrix4().makeTranslation(s * .027, -.02, .14 + i * .022).multiply(new THREE.Matrix4().makeRotationX(0)) }); k.cyl('black', .0074, .0074, .0016, [s * .027, .0028, .14 + i * .022], { n: 12, color: '#5a1210' }); if (s < 0) k.cyl('brass', .0092, .0092, .012, [s * .027, -.046, .14 + i * .022], { n: 12 }); } });
    return G.done('shotgun', [0, .034, -.735], true, { eject: [.022, .03, -.115], support: [0, -.012, -.38], aim: [0, .056, .1] });
  },
  smg(G) {
    const { k } = G;
    plate(k, 'worn', [[-.075, .014], [-.075, .046], [-.068, .053], [.17, .053], [.178, .046], [.178, .014], [.17, .008], [-.068, .008]], .036, 0, { bev: .004 }); k.box('black', [.006, .016, .06], [.0162, .034, -.075], { rad: .003 });
    plate(k, 'black', [[-.014, .01], [-.03, -.088], [-.022, -.095], [.018, -.095], [.024, -.088], [.03, .01]], .026, 0, { bev: .004 }); for (let i = 0; i < 8; i++) k.both(s => k.box('black', [.0014, .003, .034], [s * .0134, -.02 - i * .009, .001 + i * .001], { sharp: 1 }));
    k.box('black', [.03, .02, .1], [0, .003, -.1], { rad: .005 }); guard(k, 'blued', -.004, -.1, -.03, .031, .011); G.part('trigger', [0, 0, -.052], q => trigger(q, 0, 0));
    k.rod('blued', .0135, .0135, .05, [0, .032, -.2], { n: 18 }); k.rod('blued', .0085, .0085, .1, [0, .032, -.25], { n: 14 }); k.rod('blued', .0145, .0145, .045, [0, .032, -.29], { n: 16 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; k.add('black', new THREE.CylinderGeometry(.0035, .0035, .002, 8), { m: new THREE.Matrix4().makeRotationZ(a).setPosition(-Math.sin(a) * .0145, .032 + Math.cos(a) * .0145, -.292) }); } bore(k, .0055, .032, -.3128);
    loft(k, 'black', [[.002, -.13, .013, .012, 3], [.03, -.133, .0135, .0125, 2.6], [.055, -.137, .015, .015, 2.6], [.078, -.141, .0145, .014, 2.6], [.084, -.142, .011, .011, 2.6]], 14, { sub: 2, r: [PI / 2, 0, 0] });
    k.both(s => { k.box('blued', [.004, .016, .01], [s * .008, .06, -.165], { rad: .001 }); k.box('blued', [.004, .012, .008], [s * .008, .058, .055], { rad: .001 }); screw(k, s * .0185, .02, .04); screw(k, s * .0185, .02, -.15); k.tube('blued', [[s * .02, .03, .07], [s * .02, .03, .24], [s * .018, .02, .262], [s * .018, -.05, .268]], .0036, { n: 16, rs: 6 }); }); k.box('blued', [.0022, .013, .003], [0, .058, -.165], { sharp: 1 }); k.box('blued', [.022, .004, .01], [0, .053, .055]); k.box('blued', [.04, .012, .008], [0, -.05, .268], { rad: .003 }); k.box('blued', [.04, .008, .008], [0, .02, .262], { rad: .003 });
    for (let i = 0; i < 7; i++) k.both(s => k.box('black', [.0014, .004, .02], [s * .0178, .044, -.16 + i * .012], { r: [.6, 0, 0], sharp: 1 }));
    G.part('bolt', [0, .053, -.1], q => { q.box('steel', [.012, .008, .016], [0, .003, 0], { rad: .002 }); q.cyl('steel', .006, .0075, .012, [0, .011, 0], { n: 12 }); });
    G.part('mag', [0, -.09, -.002], q => { q.box('blued', [.019, .15, .03], [0, -.055, 0], { rad: .003 }); q.box('blued', [.023, .008, .036], [0, -.133, 0], { rad: .002 }); for (let i = 0; i < 5; i++) q.both(s => q.box('black', [.0008, .002, .022], [s * .0096, -.03 - i * .02, 0], { sharp: 1 })); });
    return G.done('smg', [0, .032, -.315], true, { eject: [.02, .036, -.075], support: [0, -.045, -.135], aim: [0, .066, .2] });
  },
  launcher(G) {
    const { k } = G, y = .075;
    k.lathe('olive', [[.036, .5], [.052, .49], [.052, .47], [.038, .43], [.037, -.42], [.043, -.44], [.043, -.52], [.0385, -.525], [.0355, -.52], [.0355, .42], [.034, .5]].map(([r, z]) => [r, z]).reverse(), { r: [PI / 2, 0, 0], p: [0, y, -.05], n: 28 });
    k.add('black', new THREE.CircleGeometry(.0352, 20), { p: [0, y, .3], color: '#050505' }); for (const z of [-.36, -.12, .2]) k.lathe('worn', [[.0375, -.011], [.0412, -.009], [.0412, .009], [.0375, .011]], { r: [PI / 2, 0, 0], p: [0, y, z], n: 28 });
    k.lathe('wood', [[.038, -.1], [.045, -.092], [.0465, 0], [.045, .092], [.038, .1]], { r: [PI / 2, 0, 0], p: [0, y, .04], n: 28 }); for (let i = 0; i < 6; i++) k.lathe('wood', [[.0462, -.002], [.0474, 0], [.0462, .002]], { r: [PI / 2, 0, 0], p: [0, y, -.02 + i * .024], n: 24, color: '#777777' });
    plate(k, 'worn', [[-.03, .042], [.1, .042], [.095, .018], [.06, .01], [-.025, .012]], .026, 0, { bev: .003 }); plate(k, 'wood', [[-.014, .014], [-.034, -.078], [-.026, -.088], [.014, -.088], [.022, -.078], [.032, .014]], .027, 0, { bev: .005 }); k.both(s => { screw(k, s * .0145, -.02, 0, .0045); screw(k, s * .0145, -.065, .012, .0045); screw(k, s * .0142, .028, -.08); }); guard(k, 'worn', .013, -.09, -.032, .032, .012); G.part('trigger', [0, .016, -.052], q => trigger(q, 0, 0));
    plate(k, 'wood', [[.215, .034], [.2, -.06], [.206, -.07], [.24, -.07], [.248, -.06], [.255, .034]], .028, 0, { bev: .005 });
    k.box('worn', [.012, .03, .03], [-.042, y + .035, -.2], { rad: .003 }); k.rod('black', .015, .015, .13, [-.052, y + .062, -.18], { n: 18 }); k.rod('black', .019, .015, .03, [-.052, y + .062, -.255], { n: 18 }); k.rod('black', .013, .02, .03, [-.052, y + .062, -.105], { n: 18 }); k.cyl('steel', .008, .008, .014, [-.052, y + .082, -.18], { n: 12 }); k.add('steel', new THREE.CircleGeometry(.016, 16), { p: [-.052, y + .062, -.2705], r: [0, PI, 0], color: '#5a7f8c' });
    plate(k, 'worn', [[.4, .112], [.416, .112], [.411, .15], [.405, .15]], .003); k.box('worn', [.014, .02, .004], [0, .12, -.05], { rad: .001 });
    G.part('rocket', [0, y, -.57], q => { q.lathe('olive', [[0, .2], [.01, .195], [.026, .15], [.041, .085], [.0435, .06], [.041, .03], [.026, -.02], [.02, -.05], [.02, -.18], [0, -.18]].reverse(), { r: [-PI / 2, 0, 0], n: 24 }); q.lathe('steel', [[0, .222], [.004, .22], [.0085, .19], [.0105, .188]].reverse(), { r: [-PI / 2, 0, 0], n: 14 }); q.lathe('brass', [[.0436, .056], [.0442, .06], [.0436, .066]], { r: [-PI / 2, 0, 0], n: 24 }); for (let i = 0; i < 4; i++) q.box('steel', [.0015, .03, .045], [0, 0, 0], { sharp: 1, m: new THREE.Matrix4().makeRotationZ(i * PI / 2 + PI / 4).multiply(new THREE.Matrix4().makeTranslation(0, .021, .15)) }); });
    return G.done('launcher', [0, y, -.8], true, { support: [0, -.02, -.228], aim: [-.052, y + .062, .05] });
  },
  grenade(G) {
    const { k } = G, prof = (r, y) => [r, y];
    k.lathe('olive', [prof(0, -.05), prof(.016, -.049), prof(.0265, -.036), prof(.031, -.012), prof(.03, .012), prof(.022, .032), prof(.013, .038), prof(0, .038)], { n: 24 });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const y = -.034 + j * .0145, r = [.0268, .0304, .0308, .0286, .023][j], a = (i + .5) / 8 * 2 * PI; k.box('olive', [.0208 * r / .031, .0128, .007], [Math.sin(a) * (r - .0012), y, Math.cos(a) * (r - .0012)], { r: [[.45, .16, -.06, -.32, -.7][j] * -1, a, 0], rad: .002 }); }
    k.cyl('steel', .0125, .0115, .016, [0, .045, 0], { n: 16 }); k.box('worn', [.014, .016, .02], [0, .058, 0], { rad: .002 }); k.cyl('steel', .0025, .0025, .024, [0, .06, -.004], { r: [0, 0, PI / 2], n: 8 });
    G.part('lever', [0, .066, .006], q => { q.box('steel', [.011, .0018, .03], [0, 0, .008], { rad: .0006 }); q.box('steel', [.011, .06, .0018], [0, -.028, .03], { r: [.18, 0, 0], rad: .0006 }); q.box('steel', [.011, .024, .0018], [0, -.066, .031], { r: [-.12, 0, 0], rad: .0006 }); });
    G.part('pin', [.012, .06, -.004], q => { q.cyl('steel', .0012, .0012, .03, [-.01, 0, 0], { r: [0, 0, PI / 2], n: 6 }); q.add('steel', new THREE.TorusGeometry(.0125, .0011, 6, 28), { p: [.0155, -.006, 0], r: [0, .4, 0] }); });
    return G.done('grenade', [0, 0, 0], false, { support: [-.05, .06, 0] });
  },
  hammer(G) {
    const { k } = G; // sledge: handle runs up +y from the grip, head on top
    loft(k, 'ash', [[-.62, 0, .0145, .019, 2.4], [-.45, 0, .014, .0172, 2.3], [-.1, 0, .0145, .0168, 2.2], [.12, 0, .015, .0168, 2.1], [.25, 0, .0155, .017, 2.1], [.258, 0, .018, .0205, 2.1], [.27, 0, .0155, .018, 2.1]], 14, { sub: 2, r: [PI / 2, 0, 0] });
    for (let i = 0; i < 11; i++) k.add('black', new THREE.TorusGeometry(.0146, .0029, 6, 16), { p: [0, -.237 + i * .0056, 0], r: [PI / 2, 0, 0], s: [1, 1.1, 1] });
    loft(k, 'worn', [[-.098, 0, .031, .031, 5], [-.09, 0, .035, .035, 5], [-.05, 0, .034, .034, 6], [-.034, 0, .028, .032, 5], [.034, 0, .028, .032, 5], [.05, 0, .034, .034, 6], [.09, 0, .035, .035, 5], [.098, 0, .031, .031, 5]], 24, { sub: 1, linear: 1, p: [0, .6, 0] }); k.both(s => k.lathe('steel', [[0, .0995], [.024, .099], [.029, .096]].reverse(), { r: [s * PI / 2, 0, 0], p: [0, .6, 0], n: 20 })); k.box('steel', [.003, .004, .026], [0, .622, 0]); k.box('ash', [.026, .012, .034], [0, .628, 0], { rad: .004 });
    return G.done('hammer', [0, .6, -.1], true, { melee: 1, head: [0, .6, 0], support: [0, .26, 0] });
  },
  axe(G) {
    const { k } = G;
    loft(k, 'ash', [[-.52, 0, .0115, .02, 2.4], [-.38, .001, .0118, .0172, 2.3], [-.15, .003, .013, .0168, 2.2], [.05, .001, .0138, .0168, 2.1], [.17, 0, .0142, .017, 2.1], [.195, -.004, .0152, .0215, 2.2], [.215, -.009, .0155, .025, 2.2], [.226, -.01, .012, .021, 2.2]], 14, { sub: 3, r: [PI / 2, 0, 0] });
    const o = (z, y) => [z, y]; plate(k, 'red', [o(-.045, .455), o(.03, .46), o(.075, .435), o(.105, .418), o(.112, .535), o(.075, .527), o(.03, .512), o(-.045, .512)], .024, 0, { bev: .003 });
    const g = new THREE.BufferGeometry(), P = [], I = [], n = 10; for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(.412, .541, t), z = -.108 - .0, e = -.142 - .014 * Math.sin(PI * t); P.push(-.0125, lerp(.419, .534, t), z + .004, 0, y - .004 * (1 - 2 * t), e, .0125, lerp(.419, .534, t), z + .004); } for (let i = 0; i < n; i++) { const a = i * 3; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); } I.push(0, 2, 1, n * 3, n * 3 + 1, n * 3 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const f = g.toNonIndexed(); f.computeVertexNormals(); k.add('steel', f);
    k.box('steel', [.0232, .112, .022], [0, .4765, -.103], { rad: .002 }); k.box('worn', [.027, .058, .012], [0, .484, .046], { rad: .003 }); k.box('steel', [.004, .006, .03], [0, .521, -.002]); k.box('ash', [.02, .01, .036], [0, .518, -.002], { rad: .003 });
    k.tube('black', [[.013, -.205, .008], [.021, -.235, .02], [0, -.265, .026], [-.021, -.235, .02], [-.013, -.205, .008]], .0022, { n: 14, rs: 5 });
    return G.done('axe', [0, .48, -.14], true, { melee: 1, head: [0, .48, -.08], support: [0, .22, 0] });
  },
  crowbar(G) {
    const { k } = G;
    const pts = [[0, -.17, .045], [0, -.155, .02], [0, -.12, .002], [0, 0, 0], [0, .3, 0], [0, .4, 0], [0, .435, -.012], [0, .452, -.04], [0, .445, -.07], [0, .425, -.09]]; k.tube('red', pts, .0098, { n: 46, rs: 6, tension: .4 });
    const claw = (p, r, s) => { for (const x of [-1, 1]) k.add('worn', new THREE.ConeGeometry(.0085, .055, 4, 1), { m: new THREE.Matrix4().compose(new THREE.Vector3(p[0] + x * .0066, p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r, 0, -x * .1, 'YXZ')), new THREE.Vector3(.8, s, .45)) }); }; claw([0, .407, -.105], -2.45, 1); k.box('worn', [.0225, .016, .012], [0, .428, -.088], { r: [.7, 0, 0], rad: .003 }); k.box('worn', [.024, .03, .007], [0, -.18, .058], { r: [-1, 0, 0], rad: .002 });
    for (let i = 0; i < 12; i++) k.add('black', new THREE.TorusGeometry(.0108, .0022, 5, 12), { p: [0, -.075 + i * .011, 0], r: [PI / 2 + .12, 0, 0] });
    return G.done('crowbar', [0, .42, -.1], false, { melee: 1, head: [0, .43, -.08], support: [0, .18, 0] });
  },
  flashlight(G) {
    const { k } = G;
    k.lathe('blued', [[0, .085], [.013, .085], [.0148, .082], [.0148, .066], [.0136, .064], [.0136, -.055], [.016, -.062], [.0225, -.085], [.0235, -.09], [.0235, -.116], [.0215, -.119], [.02, -.119], [.0195, -.112]].map(([r, z]) => [r, -z]), { r: [-PI / 2, 0, 0], n: 28 });
    for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const a = (j + (i % 2) * .5) / 14 * 2 * PI; k.box('blued', [.0036, .0018, .008], [Math.sin(a) * .0138, Math.cos(a) * .0138, -.036 + i * .0105], { r: [0, 0, 0], sharp: 1, m: new THREE.Matrix4().makeRotationZ(-a).multiply(new THREE.Matrix4().makeTranslation(0, .0138, -.036 + i * .0105)) }); }
    for (const z of [-.093, -.099, -.105]) k.add('black', new THREE.TorusGeometry(.0236, .0011, 5, 24), { p: [0, 0, z] }); k.lathe('steel', [[.0195, .002], [.014, .012], [.005, .024], [.003, .026]], { r: [PI / 2, 0, 0], p: [0, 0, -.114], n: 24, color: '#ffffff' });
    k.cyl('black', .0062, .0058, .005, [0, .016, -.045], { n: 14 }); k.add('steel', new THREE.TorusGeometry(.0072, .0012, 5, 16), { p: [0, .0146, -.045], r: [PI / 2, 0, 0] }); k.tube('black', [[0, 0, .085], [.01, -.02, .1], [.004, -.06, .102], [-.012, -.05, .1], [0, 0, .085]], .0015, { n: 18, rs: 4 });
    const w = G.done('flashlight', [0, 0, -.12], false, { support: [0, 0, 0] });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.0198, 24), new THREE.MeshStandardMaterial({ color: '#b9c4c8', emissive: '#eef4ff', emissiveIntensity: 0, roughness: .08, transparent: true, opacity: .55 })); lens.position.z = -.1165; lens.rotation.y = PI; lens.name = 'lens'; w.group.add(lens); w.parts.lens = lens; w.setOn = on => { lens.material.emissiveIntensity = on ? 12 : 0; lens.material.opacity = on ? 1 : .55; }; return w;
  },
};
export const WEAPON_KINDS = Object.keys(BUILD);
const OUTSIDE = {}; // weapons that come from files: sniper.js
export const addWeapon = (kind, make) => { OUTSIDE[kind] = make; };
export function makeWeapon(kind = 'pistol') { return OUTSIDE[kind] ? OUTSIDE[kind]() : (BUILD[kind] || BUILD2[kind] || BUILD[SPEC[kind] ? 'rifle' : 'pistol'])(new Gun()); }

// ---------------------------------------------------------------- icons: white silhouettes, 48x24
const ICON = {
  rifle: 'M1 11h27l1-2h2v2h9l7 3v5l-9-3-5-1-2 3h-3l1-3H14l-2-1H1zM31 11l2 3h2l-2-3z', pistol: 'M11 6h25l1 2v4H26l-1 3h-4l-2 6h-7l3-9-4-2z', revolver: 'M5 7h20l2-1h8l3 2 3 7-1 6h-6l-2-6-4-2-2 3h-5l-1-3h-3v-3H5zM22 9h7v3h-7z',
  shotgun: 'M1 9h31l3 2 12 3v6l-12-4-4-1-2 2h-3l1-3h-5v1H11v-1H1z', smg: 'M3 9h6V7h20v2h13v8h-2v-6H31l2 8h-5l-1-5v9h-4l-1-9h-4l-1 3h-3l1-4H9v-1H3z', launcher: 'M1 9l8-4 3 3h31l4-2v9l-4-2H28l2 8h-4l-2-7h-6l-1 5h-3l-1-6h-1l-3 3z',
  grenade: 'M21 3h8l1 2h3l2 9-2 1-2-7h-2c4 2 5 5 5 8 0 4-3 7-8 7s-8-3-8-7c0-3 2-6 4-8z', hammer: 'M4 5h11v4h29v4H15v5H4z', axe: 'M5 3c4 1 7 2 10 5h29v4H15c-3 3-6 5-10 6-2-5-2-10 0-15z', crowbar: 'M3 14c0-5 3-8 7-8h30l5-3 1 2-5 5H11c-3 0-4 1-4 4z', flashlight: 'M4 6l9 2h30v8H13l-9 2z',
};
export const icon = kind => `<svg viewBox="0 0 48 24" fill="currentColor" aria-hidden="true"><path d="${ICON[kind] || ICON2[kind] || ICON.pistol}"/></svg>`;

// ---------------------------------------------------------------- hands
// Each hand is modelled closed around a bar of radius ~.018 that runs along local y through the origin;
// the palm is at +x for the right hand (mirrored for the left), fingers wrap round the -z side, forearm leaves along +z.
function handGeometry(sg, grip = .018, trig = false) {
  const k = new Kit(), hand = k, X = sg, P = (x, y, z) => [X * x, y, z];
  loft(k, 'glove', [[.066, -.006, .021, .032, 2.6, X * .02], [.045, -.004, .021, .041, 3, X * .023], [.018, 0, .0195, .046, 3.2, X * (grip + .015)], [-.012, .003, .0165, .045, 3, X * (grip + .013)], [-.03, .004, .011, .04, 2.8, X * (grip + .006)]], 18, { sub: 3 });
  const finger = (y, r, len, point) => { // knuckle to tip, wrapping the bar
    const R = grip + r * .95, pts = []; if (point) pts.push(P(grip + .012, y, -.02), P(grip + .008, y + .004, -.045), P(grip + .002, y + .004, -.07), P(grip - .008, y + .003, -.09));
    else for (let i = 0; i <= 6; i++) { const a = lerp(-.25, 2.95 * len, i / 6); pts.push(P(Math.cos(a) * (R + .004 * (1 - i / 6)), y - .003 * i / 6, -Math.sin(a) * (R + .005))); }
    k.tube('glove', pts, r, { n: 14, rs: 9 }); const e = pts[pts.length - 1]; k.add('glove', new THREE.SphereGeometry(r * 1.0, 10, 8), { p: e });
    const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); for (const t of [.34, .68]) { const p = c.getPoint(t), d = c.getTangent(t), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); k.add('glove', new THREE.TorusGeometry(r * .97, r * .16, 5, 10), { m: new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)), color: '#6d6d6d' }); }
  };
  finger(.034, .0108, .92, trig); finger(.0115, .0112, 1); finger(-.011, .0108, .98); finger(-.032, .0095, .9);
  { const pts = [P(.018, .026, .045), P(grip + .004, .044, .024), P(-.004, .046, .004 + grip * .5), P(-grip * .9, .043, -.012)]; k.tube('glove', pts, .0128, { n: 12, rs: 9 }); k.add('glove', new THREE.SphereGeometry(.0128, 10, 8), { p: pts[3] }); k.add('glove', new THREE.SphereGeometry(.021, 12, 9), { p: pts[0], s: [1, 1.1, 1.2] }); }
  for (let i = 0; i < 3; i++) k.tube('glove', [P(grip + .031, .025 - i * .022, .035), P(grip + .034, .027 - i * .022, .012), P(grip + .029, .028 - i * .022, -.008)], .0022, { n: 6, rs: 5, color: '#777777' }); // back seams
  const ka = new Kit(), WR = [X * .02, -.004, .06]; // forearm, pivoting at the wrist
  // knitted cuff, then a quilted sleeve: bulging rings pinched at the stitch lines
  loft(ka, 'knit', [[.05, -.004, .026, .032, 2.2, X * .02], [.07, -.006, .029, .034, 2.2, X * .02], [.11, -.008, .034, .038, 2.2, X * .018]], 18, { sub: 2 });
  const st = [], L = 7; st.push([.088, -.008, .036, .04, 2.2, X * .018]); for (let i = 0; i < L; i++) { const z = .092 + i * .058, w = .047 + i * .0045; st.push([z, -.008 - i * .002, w * .955, w * 1.01, 2.2, X * (.018 + i * .001)], [z + .012, -.008 - i * .002, w * 1.04, w * 1.09, 2.2, X * (.018 + i * .001)], [z + .034, -.008 - i * .002, w * 1.06, w * 1.12, 2.2, X * (.018 + i * .001)], [z + .052, -.008 - i * .002, w * 1.01, w * 1.06, 2.2, X * (.018 + i * .001)]); }
  loft(ka, 'jacket', st, 22, { sub: 2, linear: 1, warp: g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), n = Math.sin(a * 5 + z * 60) * .0026 + Math.sin(a * 9 - z * 130) * .0018 + Math.sin(a * 3 + z * 210) * .0014, r = Math.hypot(x, y) || 1; p.setXYZ(i, x + x / r * n, y + y / r * n, z); } } });
  ka.box('black', [.012, .022, .04], P(.02, .044, .105), { rad: .004 });
  const g = new THREE.Group(), arm = new THREE.Group(); let t = 0; arm.rotation.order = 'YXZ'; arm.position.set(...WR); g.add(arm); g.userData.arm = arm;
  for (const [kit, to] of [[hand, g], [ka, arm]]) for (const b in kit.b) { const geo = mergeGeometries(kit.b[b], false); if (to === arm) geo.translate(-WR[0], -WR[1], -WR[2]); const m = new THREE.Mesh(geo, weaponMaterial(b)); m.name = b; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); t += geo.index.count / 3; }
  g.userData.tris = t; return g;
}
// Per weapon: [position, rotation (YXZ), forearm pitch and yaw at the wrist] in weapon space, null = hidden, trig = index finger along the guard
export const HAND_POSES = {
  pistol: { R: [[0, -.038, .006], [-.24, -.06, 0], [.5, .1]], L: [[-.006, -.052, -.004], [-.1, -.45, -.1], [.4, .15]], trig: 1 }, revolver: { R: [[0, -.04, .024], [-.38, -.06, 0], [.65, .1]], L: [[-.006, -.052, .014], [-.2, -.45, -.1], [.5, .15]], trig: 1 },
  rifle: { R: [[0, -.026, .05], [-.42, -.06, 0], [.95, .3]], L: [[0, -.012, -.3], [.35, .5, 1.45], [0, 0]], trig: 1 }, shotgun: { R: [[0, -.02, .05], [-.42, -.06, 0], [.95, .3]], L: [[0, .002, -.38], [.35, .5, 1.45], [0, 0]], trig: 1, follow: 'pump' },
  smg: { R: [[0, -.04, .002], [-.08, -.06, 0], [.4, .2]], L: [[0, -.045, -.135], [-.05, -.3, 0], [.4, .2]], trig: 1 }, launcher: { R: [[0, -.03, .004], [-.16, -.06, 0], [.6, .1]], L: [[0, -.02, -.228], [-.06, -.3, 0], [.5, .2]], trig: 1 },
  grenade: { R: [[0, -.008, 0], [0, -.15, 0], [.3, 0]], L: null }, hammer: { R: [[0, 0, 0], [0, -.15, 0], [.35, 0]], L: [[0, .26, 0], [0, -.75, 0], [.6, 0]] }, axe: { R: [[0, 0, 0], [0, -.15, 0], [.35, 0]], L: [[0, .22, 0], [0, -.75, 0], [.6, 0]] },
  crowbar: { R: [[0, 0, 0], [0, -.15, 0], [.35, 0]], L: null }, flashlight: { R: null, L: [[0, 0, .01], [1.45, .1, 0], [-1.0, 0]] }, empty: { R: [[.17, -.2, -.35], [.5, -.2, 0], [0, 0]], L: [[-.17, -.2, -.35], [.5, .2, 0], [0, 0]] },
};
export function makeHands() {
  const group = new THREE.Group(), right = handGeometry(1), rightTrig = handGeometry(1, .016, true), left = handGeometry(-1), R = new THREE.Group(), L = new THREE.Group(); R.add(right, rightTrig); L.add(left); group.add(R, L); group.name = 'hands'; R.rotation.order = L.rotation.order = 'YXZ';
  // Pose for a weapon; attach group to weapon.group. Returns the pose so callers can animate from it.
  const pose = kind => { const p = HAND_POSES[kind] || HAND_POSES.empty; for (const [g, q] of [[R, p.R], [L, p.L]]) { g.visible = !!q; if (q) { g.position.set(...q[0]); g.rotation.set(...q[1]); for (const h of g.children) h.userData.arm.rotation.set(q[2][0], q[2][1] * (g === R ? 1 : -1), 0); } } rightTrig.visible = !!p.trig; right.visible = !p.trig; return p; };
  // Two-handed tools: turn each forearm toward a shoulder fixed in front-of-camera space, so sleeves stay low and never swing through the eye.
  const M = new THREE.Matrix4(), sv = new THREE.Vector3(), SH = [[R, [.34, -.62, .12]], [L, [-.3, -.66, .06]]];
  const reach = view => { for (const [g, sh] of SH) { if (!g.visible) continue; for (const h of g.children) { const arm = h.userData.arm; M.identity(); for (let o = h; o; o = o === view ? null : o.parent) { o.updateMatrix(); M.premultiply(o.matrix); } sv.set(...sh).applyMatrix4(M.invert()).sub(arm.position).normalize(); arm.rotation.set(-Math.asin(sv.y), Math.atan2(sv.x, sv.z), 0); arm.scale.z = 1.4; } } };
  pose('empty'); return { group, right: R, left: L, pose, reach, stats: () => ({ total: right.userData.tris + left.userData.tris }) };
}
// Where the weapon group sits in camera space at rest, and when aiming down the sights
export const VIEW_POSES = Object.fromEntries(WEAPON_KINDS.map(k => [k, {
  pistol: [[.14, -.15, -.36], [0, .03, 0]], revolver: [[.14, -.15, -.36], [0, .03, 0]], rifle: [[.13, -.15, -.3], [0, .04, 0]], shotgun: [[.13, -.15, -.3], [0, .04, 0]], smg: [[.14, -.16, -.34], [0, .04, 0]], launcher: [[.2, -.2, -.34], [0, .03, 0]],
  grenade: [[.17, -.16, -.34], [0, .2, .1]], hammer: [[.2, -.3, -.4], [-.55, .25, .35]], axe: [[.2, -.28, -.4], [-.55, .25, .35]], crowbar: [[.2, -.24, -.4], [-.5, .25, .3]], flashlight: [[-.18, -.17, -.34], [.02, -.05, 0]],
}[k]]));

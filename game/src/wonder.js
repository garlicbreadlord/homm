// The far-out rack: ray gun, plasma rifle, portal gun, railgun, laser sword, tractor beam, black hole launcher, storm gun,
// sofa cannon and sky beam. Here are their shapes, icons and how they are held; bonkers.js is what they do.
// Same frame as gunsmith.js: grip at the origin, barrel along -z, y up. Only gunsmith.js imports this file (it adds these
// lists to its own), and nothing here may use the other two files before they have loaded.
import * as THREE from 'three';
import { loft, plate, screw, guard, trigger, bore } from './weapons.js';
import { pistolGrip, around, rail, at } from './gunsmith.js';
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), blow = (u, d = .08) => u < d ? Math.sin(u / d * PI) : 0;
const turn = (k, b, pts, y = 0, o = {}) => k.lathe(b, pts.map(([z, r]) => [r, z]), { r: [PI / 2, 0, 0], p: [0, y, 0], n: 26, ...o }); // [z, radius] from front to back
const hoop = (k, b, r, t, y, z, o = {}) => k.add(b, new THREE.TorusGeometry(r, t, o.rs || 8, o.n || 28), { p: [0, y, z], ...o });
const ball = (k, b, r, p, o = {}) => k.add(b, new THREE.SphereGeometry(r, 20, 14), { p, ...o });
// What a gun loads: a glass cell with its light inside, in a metal cage
const cell = (q, lit, w = .02, h = .07) => { q.cyl(lit, w * .42, w * .42, h * .8, [0, -h * .5, 0], { n: 12 }); q.cyl('glass', w * .6, w * .6, h * .84, [0, -h * .5, 0], { n: 14 }); for (const y of [0, -h]) q.box('gunmetal', [w * 1.5, h * .16, w * 1.6], [0, y, 0], { rad: .003 }); q.both(s => q.box('gunmetal', [w * .16, h, w * .5], [s * w * .66, -h * .5, 0], { rad: .001 })); };

export const BUILD3 = {
  // red enamel teardrop, chrome rings that shrink toward a green glass bulb, cream grips
  ray(G) {
    const { k } = G, y = .038;
    turn(k, 'enamel', [[-.125, .012], [-.105, .021], [-.07, .031], [-.02, .0345], [.03, .028], [.065, .015], [.082, .004], [.084, 0]], y); turn(k, 'chrome', [[-.128, 0], [-.128, .0145], [-.118, .0165], [-.108, .0145]], y);
    k.rod('chrome', .0088, .0065, .115, [0, y, -.18], { n: 18 }); for (const [z, r] of [[-.142, .029], [-.166, .0245], [-.188, .0205], [-.208, .017]]) { turn(k, 'chrome', [[z - .0035, .006], [z - .0032, r - .002], [z - .001, r], [z + .001, r], [z + .0032, r - .002], [z + .0035, .006]], y); }
    turn(k, 'chrome', [[-.241, .006], [-.236, .0105], [-.226, .0105], [-.222, .007]], y); G.part('glow', [0, y, 0], q => { ball(q, 'lit_green', .0095, [0, 0, -.252]); hoop(q, 'lit_green', .0325, .0022, 0, -.052); }); ball(k, 'glass', .0135, [0, y, -.252]);
    plate(k, 'chrome', [[-.045, .07], [-.06, .083], [-.082, .098], [-.078, .083], [-.05, .068], [.05, .068], [.02, .072]].map(([a, b]) => [-a - .02, b]), .004); k.both(s => plate(k, 'chrome', [[-.05, 0], [-.075, .022], [-.07, .006], [-.03, -.004], [.03, -.004]].map(([a, b]) => [-a - .02, b + .036]), .003, s * .034));
    plate(k, 'cream', [[-.02, .016], [-.026, -.02], [-.05, -.086], [-.044, -.099], [.004, -.101], [.012, -.092], [.02, -.04], [.026, -.008], [.028, .016]], .029, 0, { bev: .007, bs: 3 }); k.both(s => { k.cyl('chrome', .007, .007, .004, [s * .0145, -.05, .018], { r: [0, 0, PI / 2], n: 14 }); k.cyl('enamel', .0045, .0045, .005, [s * .0147, -.05, .018], { r: [0, 0, PI / 2], n: 12 }); });
    guard(k, 'chrome', .006, -.088, -.024, .032, .011); G.part('trigger', [0, .004, -.045], q => trigger(q, 0, 0)); k.box('chrome', [.034, .008, .05], [0, -.1, .022], { r: [.1, 0, 0], rad: .003 });
    G.part('mag', [0, -.1, .022], q => cell(q, 'lit_green', .017, .034)); k.box('chrome', [.0028, .01, .003], [0, .081, .012], { rad: .001 }); return G.done('ray', [0, y, -.268], false, { support: [-.012, -.05, -.005], aim: [0, .092, .16] });
  },
  // heavy graphite carbine round a glass tube of violet light, with cooling fins
  plasma(G) {
    const { k } = G, y = .05; pistolGrip(k);
    loft(k, 'graphite', [[.2, .03, .019, .03, 4], [.12, .036, .022, .034, 4], [.02, .042, .0245, .038, 4], [-.1, .044, .026, .04, 4], [-.13, .046, .021, .032, 3.4]].reverse(), 24, { sub: 2 }); loft(k, 'black', [[.19, .026, .018, .028, 4], [.27, .004, .02, .055, 4], [.285, .002, .019, .053, 4]], 20, { sub: 2 });
    G.part('glow', [0, y, 0], q => { q.rod('lit_violet', .0095, .0095, .2, [0, 0, -.235], { n: 14 }); q.both(s => { for (let i = 0; i < 4; i++) q.box('lit_violet', [.0016, .006, .016], [s * .0252, -.002, -.02 - i * .023], { rad: .001 }); }); }); k.rod('glass', .0215, .0215, .2, [0, y, -.235], { n: 24 });
    for (let i = 0; i < 5; i++) turn(k, i % 4 ? 'gunmetal' : 'graphite', [[-.142 - i * .046, .0215], [-.1415 - i * .046, .029], [-.1345 - i * .046, .029], [-.134 - i * .046, .0215]], y); around(k, 'graphite', 3, .026, y, -.235, [.012, .006, .2], { off: PI });
    turn(k, 'gunmetal', [[-.405, .0125], [-.4, .02], [-.385, .024], [-.35, .026], [-.335, .0305], [-.326, .0305]], y); around(k, 'black', 6, .0225, y, -.372, [.005, .004, .03]); bore(k, .0122, y, -.4052); hoop(k, 'copper', .0215, .002, y, -.408);
    loft(k, 'black', [[-.335, .012, .014, .012, 4], [-.32, .01, .0185, .015, 4], [-.18, .008, .0195, .016, 4], [-.165, .012, .016, .013, 4]], 18, { sub: 1 }); for (let i = 0; i < 6; i++) k.box('gunmetal', [.034, .003, .008], [0, -.0065, -.2 - i * .021], { rad: .001 });
    guard(k, 'gunmetal', -.0, -.1, -.026, .031, .012); G.part('trigger', [0, .0, -.052], q => trigger(q, 0, 0)); rail(k, .0865, -.11, .07); k.box('gunmetal', [.022, .02, .035], [0, .1, .02], { rad: .004 }); hoop(k, 'gunmetal', .011, .0024, .119, .012, { n: 20 }); k.both(s => screw(k, s * .0255, .03, .06));
    G.part('mag', [0, -.0, -.115], q => cell(q, 'lit_violet', .026, .1)); return G.done('plasma', [0, y, -.415], true, { support: [0, -.006, -.25], aim: [0, .119, .1] });
  },
  // an instrument of brass and dark wood; the hoop in front is a small doorway, half mint and half violet
  portal(G) {
    const { k } = G, y = .055; plate(k, 'wood', [[-.02, .014], [-.024, -.02], [-.046, -.088], [-.04, -.1], [.006, -.102], [.014, -.09], [.021, -.04], [.03, .014]], .03, 0, { bev: .008, bs: 3 });
    turn(k, 'brass', [[-.16, .014], [-.156, .025], [-.13, .029], [-.05, .031], [.02, .031], [.05, .026], [.07, .014], [.076, 0]], y); for (const z of [-.13, -.09, -.05, -.01, .03]) hoop(k, 'copper', z > .02 ? .0295 : .0305, .0022, y, z); plate(k, 'wood', [[-.02, .02], [-.03, .008], [.12, .008], [.13, .02], [.12, .034], [-.01, .034]], .036, 0, { bev: .006 });
    k.both(s => k.tube('brass', [[s * .022, y, -.15], [s * .036, y, -.19], [s * .04, y, -.235], [s * .036, y, -.272]], .0045, { n: 14, rs: 8 })); k.rod('brass', .006, .003, .1, [0, y, -.2], { n: 12 }); k.add('brass', new THREE.TorusGeometry(.04, .0042, 10, 40), { m: new THREE.Matrix4().makeScale(.9, 1.45, 1).setPosition(0, y, -.275) });
    G.part('mint', [0, y, -.275], q => { q.add('lit_mint', new THREE.TorusGeometry(.0335, .0026, 8, 24, PI * .94), { m: new THREE.Matrix4().makeScale(.9, 1.45, 1).multiply(new THREE.Matrix4().makeRotationZ(PI * .53)) }); }); G.part('violet', [0, y, -.275], q => { q.add('lit_plum', new THREE.TorusGeometry(.0335, .0026, 8, 24, PI * .94), { m: new THREE.Matrix4().makeScale(.9, 1.45, 1).multiply(new THREE.Matrix4().makeRotationZ(-PI * .47)) }); });
    G.part('dial', [0, .094, -.03], q => { q.cyl('brass', .019, .021, .009, [0, 0, 0], { n: 28 }); q.cyl('cream', .0165, .0165, .001, [0, .005, 0], { n: 24 }); q.box('enamel', [.0016, .0016, .013], [0, .0062, -.004], { sharp: 1 }); for (let i = 0; i < 12; i++) q.box('black', [.0012, .0008, .003], [Math.sin(i * PI / 6) * .014, .0056, Math.cos(i * PI / 6) * .014], { sharp: 1, r: [0, i * PI / 6, 0] }); });
    guard(k, 'brass', .008, -.096, -.026, .034, .012); G.part('trigger', [0, .008, -.05], q => trigger(q, 0, 0)); return G.done('portal', [0, y, -.3], true, { support: [0, .012, -.105], aim: [0, .12, .1] });
  },
  // two long rails with a gap between them, coils along the way, a bank of capacitors on top
  rail(G) {
    const { k } = G, y = .05; pistolGrip(k);
    plate(k, 'graphite', [[-.24, .02], [-.25, -.045], [-.235, -.058], [-.2, -.052], [-.1, .0], [.12, -.004], [.15, .012], [.15, .078], [.13, .086], [-.06, .086], [-.1, .07], [-.22, .06]], .042, 0, { bev: .006 }); k.box('black', [.038, .115, .013], [0, .002, .25], { rad: .005 });
    k.both(s => { k.box('steel', [.0085, .03, .62], [s * .0165, y, -.45], { rad: .002 }); k.box('copper', [.002, .016, .61], [s * .0116, y, -.45], { rad: .0005 }); k.box('graphite', [.006, .012, .5], [s * .024, y, -.4], { rad: .002 }); });
    G.part('glow', [0, y, 0], q => { q.box('lit_blue', [.0045, .008, .58], [0, 0, -.44], { rad: .001 }); for (let i = 0; i < 4; i++) q.cyl('lit_blue', .0072, .0072, .02, [0, .046, .04 - i * .032], { n: 12, r: [PI / 2, 0, 0] }); });
    for (let i = 0; i < 6; i++) { const z = -.19 - i * .1; k.box('gunmetal', [.052, .056, .018], [0, y, z], { rad: .006 }); k.box('copper', [.054, .046, .006], [0, y, z], { rad: .003 }); } k.both(s => plate(k, 'steel', [[.74, y - .016], [.775, y - .007], [.775, y + .007], [.74, y + .016]], .008, s * .0165)); 
    for (let i = 0; i < 4; i++) { k.rod('glass', .0115, .0115, .022, [0, .096, .04 - i * .032], { n: 16 }); k.rod('gunmetal', .0125, .0125, .005, [0, .096, .024 - i * .032], { n: 16 }); } k.rod('gunmetal', .0125, .0125, .008, [0, .096, .056], { n: 16 }); k.tube('enamel', [[.012, .098, .056], [.024, .092, .08], [.022, .07, .1], [.018, .055, .09]], .003, { n: 14 }); k.tube('black', [[-.012, .098, .056], [-.026, .09, .085], [-.022, .065, .1], [-.018, .05, .08]], .003, { n: 14 });
    loft(k, 'black', [[-.42, .012, .016, .013, 4], [-.4, .01, .022, .017, 4], [-.26, .01, .022, .017, 4], [-.24, .012, .017, .013, 4]], 18, { sub: 1 }); guard(k, 'gunmetal', -.004, -.1, -.026, .031, .012); G.part('trigger', [0, -.002, -.052], q => trigger(q, 0, 0)); k.both(s => { screw(k, s * .0215, .03, .1); screw(k, s * .0215, .06, -.12); });
    G.part('mag', [0, .002, -.13], q => cell(q, 'lit_blue', .026, .075)); return G.done('rail', [0, y, -.79], true, { support: [0, -.006, -.33], aim: [0, .118, .12] });
  },
  // a turned hilt of worn chrome and leather. The blade is added by bonkers.js, which also lights it
  saber(G) {
    const { k } = G; const up = (b, pts, o) => k.lathe(b, pts.map(([y, r]) => [r, y]), { n: 24, ...o });
    up('chrome', [[-.13, 0], [-.13, .011], [-.126, .0155], [-.112, .0155], [-.108, .0125]]); up('hide', [[-.108, .0128], [-.04, .0138], [.045, .0128]]); for (let i = 0; i < 9; i++) k.add('black', new THREE.TorusGeometry(.0135, .0013, 5, 20), { p: [0, -.1 + i * .0165, 0], r: [PI / 2 + .16, 0, 0] });
    up('chrome', [[.045, .013], [.05, .0165], [.06, .0165], [.064, .014], [.085, .014], [.089, .0175], [.098, .0175], [.104, .0145], [.122, .0155], [.128, .018], [.134, .018], [.136, .0135], [.13, .0125], [.12, .0125]]); k.both(s => k.box('brass', [.004, .024, .007], [s * .0145, .075, 0], { rad: .001 })); k.box('enamel', [.006, .009, .005], [0, .074, .0145], { rad: .002 }); k.add('steel', new THREE.TorusGeometry(.006, .0014, 6, 14), { p: [0, -.136, 0] });
    return addBlade(G.done('saber', [0, 1, 0], false, { melee: 1, head: [0, .9, 0], support: [0, .18, 0] }));
  },
  // yellow work tool with three padded claws round a lens
  gravity(G) {
    const { k } = G, y = .05; pistolGrip(k);
    loft(k, 'yellow', [[-.17, y, .03, .032, 3], [-.14, y, .042, .044, 3.4], [-.02, .046, .04, .042, 3.6], [.08, .044, .034, .036, 3.4], [.11, .044, .022, .024, 3]], 26, { sub: 2 }); k.both(s => { for (let i = 0; i < 4; i++) k.box('black', [.003, .046, .009], [s * .0405, .048, -.02 - i * .02], { r: [.7, 0, 0], rad: .001 }); });
    turn(k, 'gunmetal', [[-.205, .022], [-.2, .034], [-.185, .038], [-.16, .038]], y); G.part('glow', [0, y, 0], q => { ball(q, 'lit_gold', .021, [0, 0, -.2], { s: [1, 1, 1] }); q.box('lit_gold', [.012, .003, .05], [0, .0455, .02], { rad: .001 }); });
    for (let i = 0; i < 3; i++) G.part('claw' + i, [Math.sin(i * PI * 2 / 3) * .036, y + Math.cos(i * PI * 2 / 3) * .036, -.18], q => { const a = i * PI * 2 / 3, m = new THREE.Matrix4().makeRotationZ(-a), t = (r, z) => new THREE.Vector3(0, r, z).applyMatrix4(m).toArray(); q.tube('gunmetal', [t(0, 0), t(.026, -.035), t(.03, -.075), t(.012, -.112)], .0062, { n: 14, rs: 8 }); q.tube('black', [t(.014, -.108), t(.004, -.12)], .009, { n: 3, rs: 8 }); ball(q, 'steel', .0085, [0, 0, 0]); });
    k.both(s => k.tube('black', [[s * .03, .02, -.13], [s * .046, .0, -.09], [s * .042, .01, -.02], [s * .03, .03, .03]], .0042, { n: 16 })); k.tube('gunmetal', [[0, .085, -.1], [0, .12, -.09], [0, .124, -.02], [0, .084, .01]], .007, { n: 18, rs: 8 }); loft(k, 'black', [[-.15, .006, .017, .012, 4], [-.13, .002, .021, .015, 4], [-.07, .002, .021, .015, 4]], 16, { sub: 1 });
    guard(k, 'gunmetal', -.0, -.085, -.026, .03, .012); G.part('trigger', [0, .0, -.05], q => trigger(q, 0, 0)); return G.done('gravity', [0, y, -.3], true, { support: [0, -.01, -.11], aim: [0, .13, .1] });
  },
  // a cage of rings round a ball that swallows light, on a fat launcher
  blackhole(G) {
    const { k } = G, y = .055; pistolGrip(k);
    loft(k, 'gunmetal', [[-.1, y, .034, .038, 4], [-.08, y, .038, .042, 4], [.06, .05, .034, .038, 4], [.16, .04, .024, .03, 4]], 24, { sub: 2 }); loft(k, 'black', [[.15, .034, .018, .024, 4], [.23, .012, .02, .05, 4], [.245, .01, .019, .048, 4]], 20, { sub: 1 });
    ball(k, 'void', .0285, [0, y, -.17]); G.part('spin', [0, y, -.17], q => { hoop(q, 'chrome', .043, .003, 0, 0, { r: [PI / 2, 0, 0] }); hoop(q, 'lit_plum', .0365, .0014, 0, 0, { r: [PI / 2 - .5, 0, 0], n: 36 }); }); G.part('spin2', [0, y, -.17], q => hoop(q, 'chrome', .0475, .003, 0, 0, { r: [0, PI / 2, 0] }));
    around(k, 'gunmetal', 4, .056, y, -.17, [.012, .008, .17], { off: PI / 4 }); turn(k, 'gunmetal', [[-.35, .036], [-.345, .05], [-.33, .055], [-.27, .058], [-.255, .062], [-.24, .062], [-.238, .05]], y); turn(k, 'black', [[-.348, .038], [-.3, .034], [-.25, .024]].reverse(), y); G.part('glow', [0, y, 0], q => { hoop(q, 'lit_plum', .046, .0024, 0, -.343, { n: 36 }); q.both(s => q.box('lit_plum', [.002, .005, .08], [s * .0385, 0, -.01], { rad: .001 })); });
    k.box('gunmetal', [.018, .02, .1], [0, .104, -.02], { rad: .004 }); k.box('black', [.022, .012, .03], [0, .12, .01], { rad: .003 }); loft(k, 'black', [[-.33, -.01, .015, .012, 4], [-.31, -.014, .022, .018, 4], [-.22, -.014, .022, .018, 4], [-.2, -.01, .016, .012, 4]], 16, { sub: 1 }); guard(k, 'gunmetal', -.0, -.1, -.026, .031, .012); G.part('trigger', [0, .0, -.052], q => trigger(q, 0, 0));
    G.part('mag', [0, .004, -.09], q => cell(q, 'lit_plum', .024, .07)); return G.done('blackhole', [0, y, -.37], true, { support: [0, -.032, -.265], aim: [0, .132, .1] });
  },
  // copper windings that run up to a steel ball; porcelain insulators, a rubber grip
  tesla(G) {
    const { k } = G, y = .052; pistolGrip(k);
    loft(k, 'wood', [[-.1, .046, .025, .032, 4], [.05, .044, .027, .036, 4], [.12, .036, .021, .028, 4], [.24, .008, .021, .05, 4], [.262, .004, .02, .052, 4]], 24, { sub: 2 }); k.box('brass', [.043, .108, .01], [0, .004, .264], { rad: .004 }); k.rod('black', .013, .013, .24, [0, y, -.21], { n: 18 });
    for (let i = 0; i < 24; i++) hoop(k, 'copper', .0215 - i * .0003, .0038, y, -.105 - i * .0078, { rs: 6, n: 22 }); for (const z of [-.302, -.318]) turn(k, 'cream', [[z - .007, .012], [z - .003, .024], [z + .003, .024], [z + .007, .012]], y); ball(k, 'chrome', .0285, [0, y, -.352]); hoop(k, 'brass', .029, .0026, y, -.352);
    G.part('glow', [0, y, 0], q => { for (let i = 0; i < 3; i++) q.rod('lit_blue', .0045, .0045, .026, [(i - 1) * .019, .053, .02], { n: 10 }); }); for (let i = 0; i < 3; i++) k.rod('glass', .0085, .0072, .04, [(i - 1) * .019, y + .053, .02], { n: 14 }); k.box('brass', [.062, .01, .05], [0, .086, .02], { rad: .003 }); for (let i = 0; i < 3; i++) k.rod('brass', .0088, .0088, .008, [(i - 1) * .019, y + .053, .043], { n: 14 });
    k.both(s => k.tube('enamel', [[s * .02, .1, .046], [s * .034, .08, .07], [s * .032, .05, .02], [s * .024, .05, -.09]], .003, { n: 18 })); loft(k, 'wood', [[-.29, .014, .014, .011, 4], [-.27, .01, .02, .016, 4], [-.14, .008, .021, .018, 4], [-.11, .014, .019, .014, 4]], 18, { sub: 1 }); guard(k, 'brass', -.0, -.1, -.026, .031, .012); G.part('trigger', [0, .0, -.052], q => trigger(q, 0, 0));
    G.part('mag', [0, .008, -.06], q => cell(q, 'lit_blue', .022, .07)); return G.done('tesla', [0, y, -.385], true, { support: [0, -.006, -.2], aim: [0, .12, .12] });
  },
  // a brass horn on an upholstered barrel with buttons and little turned feet
  sofa(G) {
    const { k } = G, y = .07; pistolGrip(k); const len = -.18;
    loft(k, 'velvet', [[-.29, y, .066, .066], [-.27, y, .076, .076], [-.2, y, .079, .079], [-.05, y, .079, .079], [.08, y, .076, .076], [.12, y, .062, .062], [.13, y, .04, .04]], 30, { sub: 3 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const a = (j + i % 2 * .5) / 8 * 2 * PI; if (Math.cos(a) < -.75) continue; ball(k, 'brass', .0048, [Math.sin(a) * .0785, y + Math.cos(a) * .0785, .06 - i * .09]); }
    turn(k, 'brass', [[-.5, .117], [-.503, .121], [-.497, .1235], [-.47, .108], [-.42, .088], [-.36, .076], [-.29, .07], [-.282, .078], [-.27, .0785]], y, { n: 40 }); turn(k, 'brass', [[-.27, .05], [-.36, .066], [-.42, .08], [-.47, .101], [-.5, .117]], y, { n: 40, color: '#b08a50' }); k.add('black', new THREE.CircleGeometry(.062, 28), { p: [0, y, -.33], r: [0, PI, 0], color: '#0a0a0a' });
    k.both(s => { for (const z of [-.22, .06]) k.lathe('wood', [[0, 0], [.006, 0], [.009, .008], [.007, .016], [.012, .026], [.013, .034], [0, .034]], { p: [s * .045, -.03, z], n: 14 }); }); k.box('wood', [.012, .018, .3], [0, .154, -.08], { rad: .005 }); k.rod('brass', .012, .01, .05, [0, y, .155], { n: 16 }); loft(k, 'velvet', [[.17, .05, .024, .03, 3], [.2, .045, .034, .055, 3.4], [.225, .045, .034, .055, 3.4], [.235, .045, .028, .046, 3]], 20, { sub: 2 });
    guard(k, 'brass', -.004, -.1, -.026, .031, .012); G.part('trigger', [0, -.002, -.052], q => trigger(q, 0, 0)); G.part('mag', [0, .16, .03], q => { q.box('velvet', [.05, .034, .04], [0, .02, 0], { rad: .01 }); q.box('wood', [.054, .006, .044], [0, .003, 0], { rad: .002 }); }); G.part('lever', [.08, y, .03], q => { q.rod('brass', .004, .004, .07, [.008, 0, -.02], { n: 10 }); ball(q, 'enamel', .011, [.008, 0, -.058]); });
    return G.done('sofa', [0, y, -.52], true, { support: [0, -.012, -.19], aim: [0, .178, .12] });
  },
  // field radio with a dish: it only points, the beam comes from above
  sky(G) {
    const { k } = G, y = .055; pistolGrip(k);
    k.box('olive', [.058, .076, .19], [0, .05, -.03], { rad: .008 }); k.box('black', [.05, .07, .05], [0, .034, .09], { rad: .008 }); loft(k, 'black', [[.1, .03, .018, .024, 4], [.2, .01, .02, .046, 4], [.215, .008, .019, .044, 4]], 20, { sub: 1 }); k.rod('gunmetal', .02, .017, .12, [0, y, -.185], { n: 22 });
    turn(k, 'chrome', [[-.31, .082], [-.3115, .084], [-.309, .0855], [-.29, .07], [-.268, .044], [-.25, .018], [-.245, .017]], y, { n: 40 }); turn(k, 'chrome', [[-.25, .0], [-.254, .018], [-.271, .044], [-.292, .068], [-.31, .082]], y, { n: 40, color: '#c9ced2' }); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; k.tube('gunmetal', [[Math.sin(a) * .066, y + Math.cos(a) * .066, -.292], [Math.sin(a) * .03, y + Math.cos(a) * .03, -.335], [0, y, -.352]], .0022, { n: 10 }); } k.rod('gunmetal', .008, .005, .03, [0, y, -.352], { n: 14 });
    G.part('glow', [0, y, 0], q => { ball(q, 'lit_white', .0065, [0, 0, -.372]); for (let i = 0; i < 5; i++) q.box('lit_white', [.002, .007, .009], [-.0296, .012, -.09 + i * .018], { rad: .001 }); }); k.tube('steel', [[.022, .085, .02], [.026, .2, .035], [.03, .31, .05]], .0018, { n: 8 }); ball(k, 'enamel', .0045, [.03, .312, .05]);
    k.both(s => { for (let i = 0; i < 4; i++) screw(k, s * .029, .022 + (i % 2) * .056, -.105 + (i > 1 ? .15 : 0)); }); k.cyl('black', .012, .013, .008, [.031, .05, -.02], { r: [0, 0, PI / 2], n: 18 }); k.cyl('steel', .007, .007, .01, [.032, .05, -.06], { r: [0, 0, PI / 2], n: 14 }); k.box('black', [.026, .022, .05], [0, .1, .0], { rad: .005 }); loft(k, 'black', [[-.23, .018, .014, .012, 4], [-.21, .014, .02, .016, 4], [-.13, .014, .02, .016, 4]], 16, { sub: 1 });
    guard(k, 'gunmetal', .004, -.096, -.026, .034, .012); G.part('trigger', [0, .002, -.052], q => trigger(q, 0, 0)); G.part('mag', [0, .012, -.075], q => cell(q, 'lit_white', .024, .06)); return G.done('sky', [0, y, -.38], true, { support: [0, -.003, -.17], aim: [0, .115, .1] });
  },
};
// The blade: a white-hot core in a coloured glow. Its length grows when it is switched on
export const BLADES = [['Green', [.12, 1, .22]], ['Violet', [.62, .16, 1]], ['Gold', [1, .62, .1]], ['Ice', [.2, .72, 1]], ['Rose', [1, .1, .34]]];
const glowMat = () => { const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(.1, 1, .2) }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN,vV;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 uC;uniform float uK;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uC*uK*(f*f*f*2.6+f*.25),1.);}' }); m.userData.keep = 1; return m; };
function addBlade(w) {
  const g = new THREE.Group(), core = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5) }), glow = glowMat(); core.userData.keep = 1; g.name = 'blade'; g.position.y = .13; w.parts.blade = g; w.group.add(g);
  const a = new THREE.Mesh(new THREE.CapsuleGeometry(.0078, .86, 6, 14).translate(0, .438, 0), core), b = new THREE.Mesh(new THREE.CapsuleGeometry(.027, .85, 8, 18).translate(0, .436, 0), glow); b.renderOrder = 6; g.add(a, b); w.core = core; w.glow = glow;
  w.tint = (c, k = 1) => { glow.uniforms.uC.value.setRGB(...c); glow.uniforms.uK.value = k; core.color.setRGB(2.6 + c[0] * 2.6, 2.6 + c[1] * 2.6, 2.6 + c[2] * 2.6); }; w.tint(BLADES[0][1]); return w;
}
export const ICON3 = {
  ray: 'M1 9h3V7h1v2h4V5h2v4h3V3h2v6c4-5 12-6 18-3l7-3-3 5c2 1 4 2 6 4-2 2-6 3-10 3h-2l3 7h-7l-3-7c-5 0-8-1-10-3v6h-2v-6h-3v4H9v-4H5v2H4v-2H1z', plasma: 'M0 9h3V7h4v1h22V6h12l7 2v9l-9-2-4-1 2 7h-4l-2-6h-4v7h-5v-7H5v-3H0zM9 10v2h16v-2z', portal: 'M7 2c4 0 6 4 6 8h3V8h18l4 2v6l3 7h-6l-3-7H16v-3h-3c0 4-2 8-6 8s-6-5-6-10 2-9 6-9zm0 3c-2 0-3 3-3 6s1 7 3 7 3-4 3-7-1-6-3-6z',
  rail: 'M0 9h27V6h8v3h8l5 1v8l-8-3h-2l2 7h-4l-2-6h-4v3h-4v-3H0v-2h26v-2H0z', saber: 'M1 10h30v3H1zM32 9h4v1h9l2 1v2l-2 1h-9v1h-4z', gravity: 'M1 4l7-1 6 4h17l5 3v5l-2 1 3 7h-5l-3-7H14l-6 5-7-1 1-2 5 0 4-4V9L7 6 2 6z', blackhole: 'M1 5h7l2 2h3a6 6 0 0 1 12 0h9l5 3 8 1v8l-9-4h-2l3 7h-5l-3-6h-6a6 6 0 0 1-12 0h-3l-2 2H1zm18 1a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  tesla: 'M5 6a5 5 0 0 1 5 3h2V6h2v3h2V6h2v3h2V6h2v3h2V6h2v3h12l9 2v8l-10-4h-2l3 7h-5l-3-7H16v2h-6v-2a5 5 0 1 1-5-9z', sofa: 'M0 1l11 4h22c3 0 4 2 4 4l3 1V6h4v12h-4v-4l-3 1 3 8h-5l-3-8H16v3h-3v-3h-2L0 20z', sky: 'M9 2c-2 3-3 6-3 9s1 6 3 9l4-6h4v2h16l3 7h-5l-1-4 13-2v-8l-9-1V0h-1v5H17v3h-4zM1 10h4v2H1z',
};
// ---------------------------------------------------------------- how they are held and worked
const FOR = [[-.5, .1, -.85], [-.75, -.5, .45]], R0 = [[.003, -.036, .004], [0, 1, .16], [-.15, -.12, 1], 'trigger', .017], L0 = (y, z, r = .022) => [[0, y, z], ...FOR, 'support', r], M0 = (y, z, r = .015) => [[0, y, z], [-.25, .93, -.25], [-.75, -.6, .3], 'grip', r];
// Taking the empty cell out and putting a fresh one in, whatever the gun: T seconds in all, p where the cell is
const load = (T, p) => ({ L: [[0, 'hold'], [T * .15, 'mag'], [T * .22, 'mag'], [T * .38, 'belt'], [T * .48, 'belt'], [T * .68, 'mag'], [T * .78, 'mag'], [T * .96, 'hold']], take: [T * .2, T * .7], mag: p });
// Lights on a gun breathe, and flare with each shot. k: how bright, over what it was built with
const lit = (g, k) => { if (g) for (const m of g.children) if (m.material.userData.lit) m.material.color.copy(m.material.userData.lit).multiplyScalar(k); };
const long = (view, y, z, o) => ({ view, kick: .8, long: .06, tilt: [.2, .1, .3], hold: { R: R0, L: L0(y, z, o.r) }, ...o });
export const SPEC3 = {
  ray: { view: [[.14, -.155, -.38], [0, .03, 0]], kick: .9, long: .03, tilt: [.2, .1, .3], hold: { R: [[.002, -.044, .006], [0, 1, .22], [-.12, -.2, 1], 'trigger', .0185], L: [[-.006, -.056, -.004], [.05, 1, .1], [-.42, -.35, .85], 'support', .031] }, at: { mag: M0(-.13, .022) }, reload: load(1.4, [0, -.13, .022]),
    parts(c) { lit(c.M.glow, (c.ammo ? .6 : .1) + .15 * Math.sin(c.vm.t * 5) + 3 * Math.exp(-c.u * 9)); } },
  plasma: long([[.13, -.17, -.33], [0, .045, 0]], -.008, -.25, { kick: .5, zoom: 1, at: { mag: M0(-.075, -.115) }, reload: load(1.9, [0, -.075, -.115]), parts(c) { lit(c.M.glow, (c.ammo ? .55 : .06) + .1 * Math.sin(c.vm.t * 11) + 1.6 * Math.exp(-c.u * 12)); } }),
  portal: long([[.14, -.17, -.32], [0, .06, 0]], .01, -.105, { kick: .7, noAim: 1, r: .024, parts(c) { const b = c.vm.W.bonk, A = b?.doors; lit(c.M.mint, (A?.[0] ? 1.2 : .35) + 3 * Math.exp(-(c.vm.W.t - (b?.shotAt?.[0] ?? -9)) * 6)); lit(c.M.violet, (A?.[1] ? 1.2 : .35) + 3 * Math.exp(-(c.vm.W.t - (b?.shotAt?.[1] ?? -9)) * 6)); c.M.dial.rotation.y = -(c.vm.W.player.yaw || 0); } }),
  rail: long([[.14, -.17, -.29], [0, .045, 0]], -.004, -.33, { kick: 3, long: .1, heavy: 1, at: { mag: M0(-.05, -.13) }, reload: load(2.3, [0, -.05, -.13]), parts(c) { const k = c.vm.W.bonk?.charge || 0; lit(c.M.glow, .12 + k * 3.4 + 4 * Math.exp(-c.u * 5) + (k > .98 ? Math.random() : 0)); } }),
  gravity: long([[.15, -.18, -.33], [0, .05, 0]], -.012, -.11, { kick: .3, noAim: 1, r: .024, parts(c) { const h = c.vm.W.bonk?.grab ? 1 : c.i.held ? .5 : 0, o = c.vm.claw = (c.vm.claw || 0) + (h - (c.vm.claw || 0)) * (1 - Math.exp(-c.dt * 9)); lit(c.M.glow, .35 + o * 2.4 + .15 * Math.sin(c.vm.t * 6)); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3, g = c.M['claw' + i]; g.rotation.set(Math.cos(a) * o * .42, 0, 0); g.rotation.y = -Math.sin(a) * o * .42; } } }),
  blackhole: long([[.14, -.19, -.32], [0, .05, 0]], -.03, -.265, { kick: 2.2, heavy: 1, r: .024, at: { mag: M0(-.05, -.09) }, reload: load(2.4, [0, -.05, -.09]), parts(c) { const s = c.vm.hole = (c.vm.hole || 0) + c.dt * (1.2 + 14 * Math.exp(-c.u * 1.5)); c.M.spin.rotation.set(s, s * .3, 0); c.M.spin2.rotation.set(0, 0, -s * .8); lit(c.M.glow, (c.ammo ? .6 : .1) + 3 * Math.exp(-c.u * 4)); } }),
  tesla: long([[.13, -.17, -.33], [0, .045, 0]], -.008, -.2, { kick: .3, zoom: 1, at: { mag: M0(-.05, -.06) }, reload: load(2, [0, -.05, -.06]), parts(c) { lit(c.M.glow, (c.ammo ? .4 : .05) + .3 * Math.random() + 2.4 * Math.exp(-c.u * 10)); } }),
  sofa: long([[.17, -.23, -.36], [0, .05, 0]], -.014, -.19, { kick: 3.2, heavy: 1, r: .028, at: { mag: [[-.01, .19, .03], [1, .1, .1], [-.2, -.9, .3], 'pinch', .024] }, reload: load(2.2, [-.01, .19, .03]), parts(c) { c.M.lever.rotation.y = c.u < .5 ? blow(c.u, .5) * -1.1 : c.t >= 0 ? at(c.t, [[0, 0], [1.7, 0], [1.9, -1], [2.1, 0]]) : 0; } }),
  sky: long([[.15, -.18, -.33], [0, .05, 0]], -.003, -.17, { kick: .4, zoom: 1, at: { mag: M0(-.04, -.075) }, reload: load(2.6, [0, -.04, -.075]), parts(c) { const k = c.vm.W.bonk?.calling ? 1 : 0; lit(c.M.glow, .3 + (k ? 2.5 * (Math.sin(c.vm.t * 24) > 0) : .15 * Math.sin(c.vm.t * 3))); } }),
};

// First-person arms, body and tool animation. Everything held is posed first; the hands are then put on its grips and the
// arms solved from the shoulders, so a hand can never leave what it holds.
import * as THREE from 'three';
import { Kit } from './vehicles.js';
import { loft, weaponMaterial, makeWeapon, HAND_POSES, VIEW_POSES } from './weapons.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion, PI = Math.PI;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const euler = (x, y, z) => new Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), rad = d => d * PI / 180;
const EASE = { io: t => t * t * (3 - 2 * t), in: t => t * t * (.35 + .65 * t), out: t => 1 - (1 - t) ** 2.4, lin: t => t, stop: t => 1 - (1 - t) ** 4 };

// ================================================================ arm meshes
// An arm piece has its origin at the wrist, the forearm along +z, the fingers along -z and the palm facing down.
// s = 1 is the right hand (thumb at -x), s = -1 the left. To use modelled arms, make armMesh() return them:
// { hand, forearm, upper }, each an Object3D; splitArm() cuts a one-piece arm at the wrist.
const POSES = {
  // curl: bend in degrees at the three joints of each finger; bar: the fingers go round a rod of this radius instead
  relaxed: { curl: [[14, 24, 14], [20, 30, 18], [24, 34, 20], [28, 38, 22]], thumb: [[-.021, -.006, -.02], [-.043, -.013, -.046], [-.049, -.022, -.074], [-.045, -.03, -.096]] },
  fist: { curl: [[84, 104, 76], [86, 106, 76], [88, 106, 74], [88, 104, 74]], thumb: [[-.021, -.01, -.02], [-.045, -.026, -.05], [-.036, -.048, -.078], [-.008, -.054, -.09]] },
  grip: { bar: .0165, turn: 200, thumb: [[-.021, -.01, -.02], [-.043, -.024, -.046], [-.041, -.052, -.06], [-.03, -.064, -.088]] },
  trigger: { bar: .0165, turn: 195, point: 1, thumb: [[-.021, -.01, -.02], [-.043, -.022, -.046], [-.043, -.05, -.066], [-.038, -.056, -.094]] },
  support: { bar: .022, turn: 135, thumb: [[-.021, -.01, -.022], [-.044, -.022, -.049], [-.047, -.05, -.063], [-.045, -.069, -.081]] },
};
const BAR = { y: -.0345, z: -.079 };                                  // middle of the held rod in wrist space, under the palm
// Smooth tube through pts with its own radius at each point and rounded ends
function limb(k, b, pts, rs, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), n = o.n || 14, m = o.rs || 10, P = [], I = [], R = [];
  const ring = [], up = V(...(o.up || [1, 0, 0])), T0 = c.getTangent(0), T1 = c.getTangent(1), a0 = c.getPoint(0), a1 = c.getPoint(1), r0 = rs[0], r1 = rs[rs.length - 1];
  for (const q of [1, .92, .7, .38]) ring.push([a0.clone().addScaledVector(T0, -r0 * q * (o.cap ?? .8)), T0, r0 * Math.sqrt(1 - q * q)]);
  for (let i = 0; i <= n; i++) { const t = i / n, f = t * (rs.length - 1), j = Math.min(rs.length - 2, Math.floor(f)); ring.push([c.getPoint(t), c.getTangent(t), lerp(rs[j], rs[j + 1], EASE.io(f - j))]); }
  for (const q of [.38, .7, .92, 1]) ring.push([a1.clone().addScaledVector(T1, r1 * q * (o.cap ?? .8)), T1, r1 * Math.sqrt(1 - q * q)]);
  const x = V(), y = V(); ring.forEach(([p, t, r], i) => { x.copy(up).addScaledVector(t, -up.dot(t)).normalize(); y.crossVectors(t, x); for (let j = 0; j < m; j++) { const a = j / m * 2 * PI, w = o.wave && r > .01 ? 1 + o.wave(i / ring.length, a) : 1; P.push(p.x + (x.x * Math.cos(a) + y.x * Math.sin(a)) * r * w, p.y + (x.y * Math.cos(a) + y.y * Math.sin(a)) * r * w * (o.flat || 1), p.z + (x.z * Math.cos(a) + y.z * Math.sin(a)) * r * w); } });
  for (let i = 0; i < ring.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, d = i * m + (j + 1) % m; I.push(a, d, a + m, d, d + m, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return k.add(b, g, o);
}
const wrinkle = (f, h) => (t, a) => Math.sin(t * f + Math.sin(a * 2) * 1.6) * h + Math.sin(a * 5 + t * f * .6) * h * .5;
const meshOf = k => { const g = new THREE.Group(); for (const b in k.b) { const m = new THREE.Mesh(mergeGeometries(k.b[b], false), weaponMaterial(b)); m.name = b; m.frustumCulled = false; g.add(m); } return g; };
export function handMesh(pose, s) {
  const k = new Kit(), D = POSES[pose], X = -s, P = (x, y, z) => [-x * X, y, z]; // points are written for the right hand
  loft(k, 'hide', [[.012, -.001, .024, .017, 2.2], [0, 0, .0275, .0185, 2.3], [-.03, .001, .036, .0175, 2.7], [-.06, .001, .0415, .016, 3], [-.082, -.001, .042, .0135, 3], [-.096, -.003, .038, .0095, 2.6]], 18, { sub: 3 });
  const F = [[-.031, .0098, .94], [-.0105, .0102, 1.04], [.0105, .0098, .97], [.0305, .0087, .8]];
  F.forEach(([x, r, len], i) => {
    const pts = [[x * .92, -.001, -.066]], z0 = -.09, sp = x * .1;
    if (D.bar && !(D.point && i === 0)) { const R = D.bar + r * .96, t = rad(D.turn) * (i === 3 ? .93 : 1); for (let j = 0; j <= 6; j++) { const a = lerp(.12, t, j / 6), q = lerp(R + .009, R, clamp(j / 2.2)); pts.push([x, BAR.y + Math.cos(a) * q, BAR.z - Math.sin(a) * q]); } }
    else { let a = 0, y = -.002, z = z0; const c = D.point ? [8, 20, 26] : D.curl[i]; pts.push([x, y, z]); [.044, .027, .021].forEach((l, j) => { const b = a + rad(c[j]) * .5; a += rad(c[j]); y -= Math.sin(b) * l * .3 * len; z -= Math.cos(b) * l * .3 * len; y -= Math.sin(a) * l * .7 * len; z -= Math.cos(a) * l * .7 * len; pts.push([x + sp * (D.curl && pose === 'relaxed' ? (j + 1) * .55 : 0), y, z]); }); }
    limb(k, 'hide', pts.map(p => P(...p)), [r * 1.12, r * 1.1, r * 1.02, r, r * .86], { n: 18, rs: 10 });
    limb(k, 'hide', [P(x * .9, .0135, -.028), P(x, .0125, -.06), P(x, .0085, -.09)], [.0015, .0032, .002], { n: 6, rs: 6, color: '#8f8f8f' });          // seams along the back
  });
  if (pose === 'fist') limb(k, 'hide', [P(-.022, -.026, -.083), P(.02, -.026, -.083)], [.0205, .0185], { n: 4, rs: 12 });
  limb(k, 'hide', D.thumb.map(p => P(...p)), [.0155, .0135, .0115, .0098], { n: 14, rs: 10 });
  loft(k, 'hide', [[.012, 0, .0285, .02, 2.2], [.004, 0, .0305, .0212, 2.2], [-.008, 0, .03, .0205, 2.2]], 18, { sub: 1, color: '#bdbdbd' });
  return meshOf(k);
}
function sleeveMeshes() {
  const k = new Kit(), u = new Kit();
  limb(k, 'knit', [[0, 0, .002], [0, 0, .05]], [.0262, .031], { n: 6, rs: 18, cap: .85 });
  limb(k, 'jacket', [[0, 0, .044], [0, -.002, .12], [0, -.003, .2], [0, 0, FORE]], [.036, .04, .0435, .046], { n: 30, rs: 22, cap: .95, wave: wrinkle(46, .022) });
  limb(k, 'jacket', [[0, 0, .046], [0, 0, .062]], [.0385, .0393], { n: 3, rs: 22, cap: .25, color: '#c4c4c4' });
  limb(u, 'jacket', [[0, 0, 0], [0, 0, .15], [0, 0, UPPER]], [.0455, .051, .06], { n: 22, rs: 22, cap: .95, wave: wrinkle(34, .02) });
  return [meshOf(k), meshOf(u)];
}
const FORE = .262, UPPER = .295;
export function armMesh(s) { const [forearm, upper] = sleeveMeshes(), hands = {}; for (const p in POSES) hands[p] = handMesh(p, s); return { hands, forearm, upper }; }
// Cuts a one-piece modelled arm at the wrist, so that the wrist can bend: returns [hand, forearm] geometries
export function splitArm(geo, z = .02) { const ix = geo.index ? geo.index.array : [...Array(geo.attributes.position.count).keys()], p = geo.attributes.position, a = [], b = []; for (let i = 0; i < ix.length; i += 3) ((p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3 < z ? a : b).push(ix[i], ix[i + 1], ix[i + 2]); return [a, b].map(q => { const g = geo.clone(); g.setIndex(q); return g; }); }

// ================================================================ solving
const X1 = V(1), Y1 = V(0, 1), Z1 = V(0, 0, 1), t1 = V(), t2 = V(), t3 = V(), mm = new THREE.Matrix4();
const basis = (x, y, z) => new Q().setFromRotationMatrix(mm.makeBasis(x, y, z));
// y along a, z as near to w as it can be
const frameYZ = (a, w) => { const y = a.clone().normalize(), z = w.clone().addScaledVector(y, -w.dot(y)); if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(y, -y.x); z.normalize(); return basis(y.clone().cross(z), y, z); };
const lookZ = (z, up) => { const k = z.clone().normalize(), x = up.clone().cross(k); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); return basis(x, k.clone().cross(x), k); };
// Two bones: where the middle joint goes. The root is pulled along when the target is out of reach.
function bend(root, end, a, b, pole) { const d = t1.copy(end).sub(root), L = d.length(), m = (a + b) * .985; if (L > m) { root.addScaledVector(d, (L - m) / L); d.copy(end).sub(root); } const l = Math.max(d.length(), Math.abs(a - b) + .02); d.normalize(); const x = clamp((a * a - b * b + l * l) / (2 * l), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x)); t2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); return root.clone().addScaledVector(d, x).addScaledVector(t2, h); }

class Arm {
  constructor(s) {
    this.s = s; this.g = new THREE.Group(); const m = armMesh(s); this.hands = m.hands; this.hand = new THREE.Group(); for (const p in m.hands) { m.hands[p].visible = false; this.hand.add(m.hands[p]); } this.forearm = m.forearm; this.upper = m.upper; this.g.add(this.hand, this.forearm, this.upper);
    // rod frame (y toward the thumb, fingers round -z) in wrist space
    this.bar = basis(V(0, s, 0), V(-s, 0, 0), Z1); this.barI = this.bar.clone().invert(); this.sh = V(); this.pole = V(); this.wp = V(); this.wq = new Q();
  }
  pose(n) { if (n !== this.pn) { this.pn = n; for (const p in this.hands) this.hands[p].visible = p === n; } }
  offset(r) { return t3.set(0, BAR.y + (POSES[this.pn].bar || .0165) - r, BAR.z); }
  // Hold a rod: p its point in the hand, q its frame; free = any turn round the rod will do, so take the one the elbow likes
  rod(p, q, r = .0165, free) {
    if (free) { const a = V(0, 1, 0).applyQuaternion(q); let w = V(0, 0, 1).applyQuaternion(q); for (let i = 0; i < 3; i++) { const f = frameYZ(a, w); this.wq.copy(f).multiply(this.barI); this.wp.copy(this.offset(r)).applyQuaternion(this.wq).negate().add(p); const e = bend(this.sh.clone(), this.wp, UPPER, FORE, this.pole); w = e.sub(this.wp); } q = frameYZ(a, w); }
    this.wq.copy(q).multiply(this.barI); this.wp.copy(this.offset(r)).applyQuaternion(this.wq).negate().add(p);
  }
  solve() { const e = bend(this.sh, this.wp, UPPER, FORE, this.pole); this.hand.position.copy(this.wp); this.hand.quaternion.copy(this.wq); const up = t3.copy(Y1).applyQuaternion(this.wq).clone(); this.elbow = e;
    this.forearm.position.copy(this.wp); const z = e.clone().sub(this.wp), l = z.length(); this.forearm.quaternion.copy(lookZ(z, up)); this.forearm.scale.z = l / FORE; const zu = this.sh.clone().sub(e); this.upper.position.copy(e); this.upper.quaternion.copy(lookZ(zu, up)); this.upper.scale.z = Math.max(.2, zu.length() / UPPER); }
}

// ================================================================ swings
// Keys: t seconds, p the lower hand (camera space), d the way the handle points, e the way the edge faces, r where the right
// hand holds along the handle, c the view's own [nod, turn, roll]. 'hit' plays after contact, 'miss' when nothing was there.
const fixTorch = euler(PI / 2, 0, 0);
export const SWINGS = {
  axe: { low: -.165, dur: 1.0, at: .42, reach: 2.1, stop: .075, snd: .27, kick: 1, rest: { p: [-.02, -.4, -.42], d: [.42, .76, -.5], e: [-.5, 0, -.86], r: .12 },
    wind: [{ t: .15, p: [.09, -.32, -.4], d: [.58, .8, -.1], e: [-.6, .3, -.75], r: .27, c: [.012, -.02, -.012] }, { t: .29, p: [.19, -.12, -.4], d: [.5, .62, .6], e: [-.35, .75, -.5], r: .33, c: [.03, -.035, -.025] }, { t: .335, p: [.195, -.11, -.39], d: [.48, .56, .67], e: [-.35, .78, -.5], r: .3, c: [.032, -.035, -.025] }, { t: .42, p: [.03, -.34, -.56], d: [-.1, .42, -.9], e: [-.5, -.82, -.28], r: -.035, c: [-.035, .015, .02], z: 'in' }],
    hit: [{ t: .06, p: [.025, -.355, -.575], d: [-.11, .38, -.92], e: [-.5, -.82, -.28], r: -.04, c: [-.05, .018, .024], z: 'stop' }, { t: .2, p: [.03, -.35, -.56], d: [-.09, .42, -.9], e: [-.5, -.82, -.28], r: -.02, c: [-.03, .01, .012] }, { t: .34, p: [.02, -.37, -.4], d: [.1, .62, -.78], e: [-.5, -.6, -.5], r: .06, c: [-.005, 0, 0] }],
    miss: [{ t: .09, p: [-.13, -.4, -.5], d: [-.66, -.4, -.64], e: [-.4, -.75, .52], r: -.04, c: [-.06, .05, .035], z: 'lin' }, { t: .2, p: [-.17, -.36, -.46], d: [-.78, -.38, -.5], e: [-.4, -.65, .64], r: -.03, c: [-.055, .055, .035], z: 'out' }, { t: .4, p: [-.1, -.42, -.41], d: [-.2, .6, -.78], e: [-.55, -.4, -.4], r: .05, c: [-.01, .01, .005] }] },
  hammer: { low: -.21, dur: 1.65, at: .92, reach: 2.3, stop: .11, snd: .74, kick: 1.9, rest: { p: [-.04, -.45, -.4], d: [.4, .72, -.56], e: [-.5, 0, -.86], r: .12 },
    wind: [{ t: .24, p: [.04, -.5, -.38], d: [.62, .62, -.48], e: [-.5, -.1, -.8], r: .32, c: [-.022, -.015, -.012] }, { t: .56, p: [.12, -.22, -.4], d: [.4, .86, .3], e: [-.3, .4, -.86], r: .44, c: [.03, -.02, -.02] }, { t: .7, p: [.11, -.08, -.42], d: [.24, .6, .76], e: [-.15, .8, -.6], r: .36, c: [.05, -.015, -.012] }, { t: .78, p: [.11, -.07, -.41], d: [.22, .5, .84], e: [-.15, .85, -.5], r: .3, c: [.052, -.012, -.01] }, { t: .92, p: [.02, -.4, -.54], d: [-.05, .38, -.92], e: [-.12, -.95, -.28], r: -.05, c: [-.05, 0, .004], z: 'in' }],
    hit: [{ t: .07, p: [.02, -.42, -.55], d: [-.05, .35, -.93], e: [-.12, -.95, -.25], r: -.055, c: [-.085, .004, .01], z: 'stop' }, { t: .22, p: [.02, -.41, -.52], d: [-.03, .44, -.9], e: [-.12, -.93, -.36], r: -.02, c: [-.05, 0, 0] }, { t: .5, p: [0, -.47, -.41], d: [.2, .5, -.82], e: [-.4, -.5, -.6], r: .08, c: [-.012, 0, 0] }],
    miss: [{ t: .09, p: [-.01, -.47, -.52], d: [-.12, -.28, -.95], e: [-.15, -.85, .45], r: -.07, c: [-.1, .01, .012], z: 'lin' }, { t: .26, p: [-.03, -.47, -.48], d: [-.16, -.36, -.92], e: [-.15, -.75, .62], r: -.06, c: [-.09, .01, .012], z: 'out' }, { t: .55, p: [-.04, -.5, -.41], d: [.12, .45, -.86], e: [-.4, -.5, -.6], r: .06, c: [-.015, 0, 0] }] },
  crowbar: { one: 1, dur: .62, at: .235, reach: 2.0, stop: .05, snd: .13, kick: .55, rest: { p: [.2, -.25, -.44], d: [-.12, .87, -.48], e: [-.35, 0, -.9] },
    wind: [{ t: .13, p: [.29, -.09, -.33], d: [.42, .8, .42], e: [-.45, .45, -.75], c: [.014, -.02, -.012] }, { t: .16, p: [.295, -.085, -.32], d: [.43, .77, .47], e: [-.45, .48, -.75], c: [.015, -.022, -.012] }, { t: .235, p: [.07, -.18, -.58], d: [-.2, .45, -.87], e: [-.62, -.7, -.3], c: [-.018, .015, .012], z: 'in' }],
    hit: [{ t: .05, p: [.065, -.185, -.59], d: [-.22, .42, -.88], e: [-.62, -.7, -.3], c: [-.026, .02, .015], z: 'stop' }, { t: .14, p: [.1, -.19, -.52], d: [-.1, .62, -.77], e: [-.6, -.5, -.5], c: [-.01, .005, .004] }],
    miss: [{ t: .07, p: [-.1, -.3, -.52], d: [-.84, -.05, -.54], e: [-.4, -.75, .55], c: [-.026, .035, .018], z: 'lin' }, { t: .13, p: [-.13, -.33, -.48], d: [-.93, -.2, -.3], e: [-.25, -.7, .65], c: [-.022, .035, .016], z: 'out' }, { t: .26, p: [.05, -.32, -.44], d: [-.5, .6, -.62], e: [-.5, -.3, -.6], c: [-.004, .008, .004] }] },
  flashlight: { one: 1, fix: 1, dur: .56, at: .21, reach: 1.8, stop: .045, snd: .11, kick: .4, rest: { p: [.19, -.2, -.42], d: [-.04, .05, -1], e: [0, -1, 0] },
    wind: [{ t: .13, p: [.27, -.06, -.33], d: [.3, .9, .2], e: [-.3, .3, -.9], c: [.012, -.016, -.01] }, { t: .21, p: [.13, -.17, -.54], d: [-.38, .62, -.69], e: [-.5, -.8, -.2], c: [-.014, .012, .01], z: 'in' }],
    hit: [{ t: .05, p: [.125, -.175, -.55], d: [-.4, .58, -.71], e: [-.5, -.8, -.2], c: [-.022, .016, .012], z: 'stop' }],
    miss: [{ t: .08, p: [-.08, -.26, -.54], d: [-.75, -.3, -.58], e: [-.3, -.9, .3], c: [-.022, .03, .014], z: 'out' }] },
};
const edge = (d, e) => { const y = V(...d).normalize(), z = V(...e).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); return basis(y.clone().cross(z), y, z); };
const keyOf = (S, k, r) => ({ t: k.t || 0, p: V(...k.p), q: k.q || edge(k.d, k.e), r: k.r || 0, c: V(...(k.c || [0, 0, 0])), z: k.z || 'io', a: k.a || 0 });
for (const n in SWINGS) { const S = SWINGS[n]; S.rest = keyOf(S, S.rest); for (const l of ['wind', 'hit', 'miss']) S[l] = S[l].map(k => keyOf(S, k)); }
// Fists: p the wrist, d = [pitch, yaw, roll] of the hand. Written for the right hand, mirrored for the left.
const fk = (t, p, d, c, z) => ({ t, p: V(...p), q: euler(...d), c: V(...(c || [0, 0, 0])), z: z || 'io', r: 0 });
export const PUNCH = {
  guard: fk(0, [.155, -.235, -.36], [.62, .3, -1.0]),
  light: { dur: .38, at: .12, reach: 1.45, stop: .04, kick: .35, wind: [fk(.05, [.185, -.25, -.3], [.45, .22, -1.0], [.004, -.012, 0]), fk(.12, [.035, -.105, -.53], [.1, .1, -.12], [-.006, .022, .006], 'in')], hit: [fk(.05, [.035, -.105, -.525], [.12, .1, -.1], [-.012, .026, .008], 'stop')], miss: [fk(.05, [.025, -.11, -.57], [.08, .12, -.05], [-.008, .03, .008], 'out')] },
  heavy: { dur: .72, at: .16, reach: 1.55, stop: .07, kick: 1, wind: [fk(.05, [.27, -.2, -.2], [.25, .3, -.7], [.008, -.045, -.012]), fk(.16, [.0, -.085, -.57], [.06, .14, 0], [-.014, .05, .016], 'in')], hit: [fk(.06, [0, -.09, -.56], [.09, .14, .02], [-.024, .058, .02], 'stop'), fk(.16, [.01, -.095, -.55], [.1, .14, 0], [-.016, .045, .012])], miss: [fk(.09, [-.07, -.12, -.57], [0, .4, .05], [-.018, .085, .026], 'out')] },
  charge: fk(0, [.285, -.215, -.17], [.3, .28, -.75], [.01, -.05, -.014]),
};
const out = { p: V(), q: new Q(), c: V(), r: 0 };
function along(a, ks, t) { let b = a, ta = a.t; for (const k of ks) { if (t < k.t) { const u = EASE[k.z]((t - ta) / (k.t - ta)); out.p.lerpVectors(b.p, k.p, u); out.q.slerpQuaternions(b.q, k.q, u); out.c.lerpVectors(b.c, k.c, u); out.r = lerp(b.r, k.r, u); return out; } b = k; ta = k.t; } out.p.copy(b.p); out.q.copy(b.q); out.c.copy(b.c); out.r = b.r; return out; }
const snap = o => ({ t: 0, p: o.p.clone(), q: o.q.clone(), c: o.c.clone(), r: o.r, z: 'io' });
const strikeAt = (S, rest, A) => { // where the swing A is now
  const T = A.t; if (!A.done) return along({ ...(A.from || rest), t: 0 }, S.wind, T);
  const u = T - S.at, l = A.hit ? S.hit : S.miss, last = l[l.length - 1], end = S.dur - S.at; if (u < last.t) return along({ ...S.wind[S.wind.length - 1], t: 0 }, l, u);
  return along(last, [{ ...rest, t: end }], u); };

// ================================================================ guns: what the hands do after a shot and while reloading
const at = (t, ks) => { let p = ks[0]; for (const k of ks) { if (t < k[0]) return lerp(p[1], k[1], EASE.io(clamp((t - p[0]) / (k[0] - p[0])))); p = k; } return p[1]; };
const B = (p, y, z, pose, r) => ({ p: V(...p), q: frameYZ(V(...y), V(...z)), pose, r });
const oldB = (h, pose, r) => ({ p: V(...h[0]), q: euler(...h[1]), pose, r });
const FOREND = [[-.5, .1, -.85], [-.75, -.5, .45]];
const HOLD = {};
for (const k of ['pistol', 'revolver', 'rifle', 'shotgun', 'smg', 'launcher']) { const h = HAND_POSES[k]; HOLD[k] = { R: oldB(h.R, 'trigger', .016), L: k === 'rifle' ? B([0, 0, -.27], ...FOREND, 'support', .0185) : k === 'shotgun' ? B([0, .004, -.38], ...FOREND, 'support', .0195) : oldB(h.L, /pistol|revolver/.test(k) ? 'support' : 'grip', /pistol|revolver/.test(k) ? .03 : .015) }; }
const LONG = id => id === 'rifle' || id === 'shotgun' ? .1 : id === 'smg' ? .07 : .03;
const BELT = [-.2, -.62, -.12], F = {
  mag: y => B([0, y, 0], [-.2, .95, -.2], [-.75, -.6, .3], 'grip', .014), slide: B([0, .052, .0], [.9, 0, .35], [-.3, .25, .9], 'grip', .012), smgBolt: B([.0, .072, -.1], [.9, 0, .35], [-.4, .3, .85], 'grip', .008),
  cyl: B([-.03, .0, -.05], [-.1, .4, -.9], [-.9, -.35, .1], 'grip', .02), port: B([0, -.035, -.14], [-.5, .1, -.85], [-.7, -.6, .4], 'grip', .009), rocket: B([0, .075, -.6], [-.5, 0, -.85], [-.7, -.5, .5], 'support', .03),
};
// [time, place] for a hand; 'belt' is out of sight low on that side
const RELOAD = {
  pistol: { L: [[0, 'hold'], [.2, 'mag'], [.4, 'belt'], [.48, 'belt'], [.68, 'mag'], [.76, 'mag'], [.96, 'slide'], [1.06, 'slide', .034], [1.13, 'slide'], [1.4, 'hold']], mag: -.13, take: [.18, .7], rack: 'slide' },
  smg: { L: [[0, 'hold'], [.2, 'mag'], [.4, 'belt'], [.48, 'belt'], [.68, 'mag'], [.76, 'mag'], [.96, 'smgBolt'], [1.06, 'smgBolt', .06], [1.14, 'smgBolt'], [1.4, 'hold']], mag: -.17, take: [.18, .7], rack: 'bolt' },
  revolver: { L: [[0, 'hold'], [.2, 'cyl'], [.42, 'belt'], [.52, 'belt'], [.7, 'cyl'], [.82, 'cyl', -.012], [1.15, 'cyl'], [1.4, 'hold']], round: [.45, .74] },
  shotgun: { L: [[0, 'hold'], [.2, 'belt'], [.4, 'port'], [.48, 'port', -.03], [.66, 'belt'], [.86, 'port'], [.94, 'port', -.03], [1.1, 'belt'], [1.26, 'port'], [1.33, 'port', -.03], [1.5, 'hold'], [1.6, 'hold', .085], [1.72, 'hold']], round: [.2, .46, .66, .92, 1.1, 1.32] },
  rifle: { R: [[0, 'hold'], [.14, 'bolt'], [.42, 'bolt'], [.6, 'beltR'], [.76, 'top'], [.86, 'top'], [1.0, 'bolt'], [1.3, 'bolt'], [1.46, 'hold']], round: [.55, .84] },
  launcher: { L: [[0, 'hold'], [.3, 'belt'], [.45, 'belt'], [.8, 'rocket', -.12], [1.05, 'rocket', .1], [1.4, 'hold']], rocket: [.4, 1.05] },
};
const boltUp = t => at(t, [[0, 0], [.14, 0], [.22, 1], [.38, 1], [1.1, 1], [1.2, 1], [1.3, 0]]), boltBack = t => at(t, [[0, 0], [.22, 0], [.34, .072], [1.02, .072], [1.18, 0]]);

// ================================================================ the view model
export class ViewModel {
  // o: cam, scene, adopt(group), fire hooks {impact(kind, reach, dmg) -> did it touch something, sound(name)}
  constructor(W, o) {
    this.W = W; Object.assign(this, o); this.rig = new THREE.Group(); this.rig.name = 'arms'; this.cam.add(this.rig); this.R = new Arm(1); this.L = new Arm(-1); this.rig.add(this.R.g, this.L.g);
    const k = new Kit(); k.rod('red', .0092, .0092, .05, [0, 0, 0], { n: 12 }); k.rod('brass', .0096, .0096, .013, [0, 0, .026], { n: 12 }); this.round = meshOf(k); this.rig.add(this.round); this.makeBody(); this.R.pose('relaxed'); this.L.pose('relaxed'); o.adopt(this.rig); o.adopt(this.body);
    this.wm = {}; this.id = 'none'; this.t = 0; this.shot = 9; this.gk = 0; this.side = 1; this.sx = this.sy = 0; this.c = V(); this.kp = this.kv = 0; this.aim = 0; this.run = 0; this.draw = 0; this.rel = -1; this.pk = 0; this.k = 1; this.gp = V(); this.gq = new Q(); this.air = 0;
  }
  makeBody() { // chest, legs and boots, seen when looking down
    const b = this.body = new THREE.Group(); b.name = 'body'; const k = new Kit(); loft(k, 'jacket', [[-.02, 0, .13, .075, 2.3], [-.1, 0, .19, .11, 2.6], [-.24, -.006, .185, .122, 2.6], [-.4, -.004, .17, .118, 2.5], [-.5, 0, .172, .112, 2.5], [-.53, 0, .165, .106, 2.5]].map(a => [-a[0], ...a.slice(1)]), 26, { sub: 4, r: [PI / 2, 0, 0], warp: g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + Math.sin(p.getZ(i) * 58 + Math.sin(p.getX(i) * 16) * 1.5) * .012; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i)); } } });
    k.box('black', [.012, .5, .008], [0, -.27, -.118], { rad: .003 }); this.torso = meshOf(k); b.add(this.torso);
    this.legs = [-1, 1].map(s => { const a = new Kit(), c = new Kit(), f = new Kit(); limb(a, 'denim', [[0, 0, 0], [0, 0, .2], [0, 0, .42]], [.088, .078, .062], { n: 18, rs: 18, wave: wrinkle(30, .018) }); limb(c, 'denim', [[0, 0, 0], [0, 0, .2], [0, 0, .36]], [.061, .06, .058], { n: 18, rs: 18, wave: wrinkle(40, .024), cap: .5 });
      loft(f, 'boot', [[-.185, -.052, .03, .022, 2.6], [-.165, -.045, .043, .03, 2.8], [-.1, -.038, .047, .037, 2.8], [-.04, -.018, .043, .056, 2.6], [.03, -.012, .04, .062, 2.5], [.075, -.018, .036, .056, 2.5]], 18, { sub: 3 }); loft(f, 'black', [[-.192, -.078, .036, .009, 3], [-.12, -.078, .05, .009, 3], [0, -.078, .043, .009, 3], [.082, -.078, .039, .009, 3]], 16, { sub: 2 }); limb(f, 'black', [[-.02, .024, -.065], [.02, .024, -.065]], [.003, .003], { n: 3, rs: 6, up: [0, 1, 0] }); limb(f, 'black', [[-.022, .008, -.092], [.022, .008, -.092]], [.003, .003], { n: 3, rs: 6, up: [0, 1, 0] });
      const g = { s, a: meshOf(a), c: meshOf(c), f: meshOf(f) }; b.add(g.a, g.c, g.f); return g; }); this.scene.add(b); }
  weapon(id) { if (this.wm[id]) return this.wm[id]; const m = makeWeapon(id); this.adopt(m.group); return this.wm[id] = { m, g: m.group }; }
  select(id) { if (this.cur) { this.rig.remove(this.cur.g); this.cur = null; } this.id = id || 'hands'; this.act = null; this.charge = 0; this.shot = 9; this.rel = -1; this.draw = 1; this.resetParts = 1; if (id && id !== 'hands') { this.cur = this.weapon(id); this.rig.add(this.cur.g); } return this.cur; }
  get busy() { return !!this.act || !!this.charge; }
  // A click with a tool or a bare hand
  swing(held) { this.wait = false; if (this.act && this.act.t < this.act.S.dur - .1) { this.wait = this.act.t > this.act.S.dur - .4; return false; } const S = SWINGS[this.id]; if (S) { this.act = { S, t: 0, from: this.last && snap(this.last) }; return true; } if (this.id !== 'hands' || this.charge) return false; this.charge = 1e-4; this.held = held; this.gk = Math.max(this.gk, .5); this.calm = 0; return true; }
  punch(heavy) { const S = heavy ? PUNCH.heavy : PUNCH.light; this.act = { S, t: heavy ? .05 : .03, punch: this.side, from: this.last && snap(this.last), heavy }; this.charge = 0; this.side *= -1; this.calm = 0; this.sound(heavy ? 'swing_heavy' : 'swing_light'); }
  fired() { this.shot = 0; }
  reload(t) { this.rel = 0; this.relT = t; }
  step(dt, i) { // timing of swings; contact happens here, on the frame where the head arrives
    const c = this.charge; if (c) { this.charge += dt; if (!i.held && this.charge > .035) this.punch(this.charge > .24); else if (this.charge > 1) this.punch(true); }
    const A = this.act; if (!A) return; if (A.stop > 0) { A.stop -= dt; return; } const S = A.S; if (!A.snd && S.snd != null && A.t + dt >= S.snd) { A.snd = 1; this.sound(this.id === 'hammer' || this.id === 'axe' ? 'swing_heavy' : 'swing_light'); }
    A.t += dt; if (!A.done && A.t >= S.at) { A.t = S.at; A.done = 1; A.hit = this.impact(A.punch ? A.heavy ? 'heavy' : 'light' : this.id, S.reach); if (A.hit) { A.stop = S.stop; this.kv -= S.kick * 1.1; } }
    if (A.t >= S.dur) this.act = null; }
  update(dt, i) { // i: P (player), aim, yaw/pitch, held, drive, zoom, eye, gun
    dt *= this.W?.animK || globalThis.W_?.animK || 1;
    this.dt = dt; const { R, L, rig } = this, P = i.P, T = this.t += dt, id = this.id, drv = i.drive; this.step(dt, i); if (this.shot < 9) this.shot += dt; if (this.rel >= 0 && (this.rel += dt) > this.relT) this.rel = -1;
    this.draw = damp(this.draw, 0, 9, dt); const move = drv ? 0 : clamp(P.sp / 3), run = this.run = damp(this.run, !drv && i.run && P.sp > 3.4 && !this.busy && this.rel < 0 && this.shot > .3 ? 1 : 0, 7, dt), aim = this.aim = damp(this.aim, i.aim && this.cur && !SWINGS[id] && id !== 'grenade' && this.rel < 0 && !(id === 'rifle' && this.shot < .8) ? 1 : 0, 12, dt);
    const dy = this.yaw == null ? 0 : Math.atan2(Math.sin(P.yaw - this.yaw), Math.cos(P.yaw - this.yaw)), dp = this.pitch == null ? 0 : P.pitch - this.pitch; this.yaw = P.yaw; this.pitch = P.pitch; const inv = dt > 0 ? .016 / dt : 0; this.sx = damp(this.sx, clamp(dy * inv * .5, -.045, .045), 10, dt); this.sy = damp(this.sy, clamp(dp * inv * .5, -.04, .04), 10, dt); this.air = damp(this.air, P.gr || drv ? 0 : clamp(-P.v.y * .012, -.05, .05), 8, dt);
    // spring that shakes the view after contact
    { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let j = 0; j < n; j++) { this.kv += (-this.kp * 420 - this.kv * 24) * h; this.kp += this.kv * h; } } this.c.set(0, 0, 0);
    this.W.vm = this.cur && !drv ? this.cur : null; if (this.cur) this.cur.g.visible = !drv; this.round.visible = false; rig.visible = !drv || !!i.wheel;
    this.k = drv ? 1 : i.kfov; if (drv) this.driver(i); else { if (rig.parent !== this.cam) { this.cam.add(rig); rig.position.set(0, 0, 0); rig.quaternion.identity(); } rig.scale.set(this.k, this.k, 1);
      const bs = Math.sin(P.bob), bc = Math.abs(Math.cos(P.bob)), sw = V(this.sx + bs * .009 * move * (1 + run), -.012 * bc * move * (1 + run) + Math.sin(T * 1.7) * .0028 - this.sy * .6 + this.air - this.draw * .34 - i.zoom * .12, 0).multiplyScalar(1 - aim * .75);
      const pt = -P.pitch, cp = Math.cos(pt), sp = Math.sin(pt), body = (x, y, z) => V(x, y * cp - z * sp, y * sp + z * cp); // the body does not nod with the head
      for (const a of [R, L]) { const w = this.cur ? .45 : 1, s = a.s, dn = clamp((-P.pitch - .7) / .6) * (this.cur ? 0 : 1); const q = -P.pitch * w, y = -.25, z = .05 + .09 * dn; a.sh.set(s * (.19 - .025 * dn), y * Math.cos(q) - z * Math.sin(q), y * Math.sin(q) + z * Math.cos(q)); a.pole.set(s * .55, -.85, .15); if (this.cur && !SWINGS[id] && s > 0) a.pole.set(.85, lerp(-.42, -1.6, aim), .1); }
      if (SWINGS[id]) this.tool(SWINGS[id], sw, run, body); else if (this.cur) this.gun(sw, run, aim, i, body); else this.fists(sw, run, body, i); R.solve(); L.solve(); }
    this.legsUpdate(i); this.c.x += this.kp * .06; return this.c; }
  relaxed(a, sw, run, body, k = 1) { // a hand that holds nothing
    const P = this.W.player, s = a.s, dn = clamp(-P.pitch / .9), ph = Math.sin(P.bob) * s, m = clamp(P.sp / 3), T = this.t; a.pose(run > .5 ? 'fist' : 'relaxed');
    const x = lerp(.245, .185, dn), y = lerp(-.362, -.47, dn) + run * .06, z = lerp(-.43, -.33, dn) + ph * (.035 + .1 * run) * m; const p = body(x * s, y + Math.sin(T * 1.7 + s * .5) * .004 + (run ? ph * .05 * run : 0), z); if (P.pitch > 0) p.lerp(V(x * s, y, z), .85); p.add(sw); p.y -= (1 - k) * .2;
    const n = euler(lerp(.42, .12, dn) + run * .5 + ph * .1 * m, s * (.34 + run * .1), -s * (.62 - .3 * dn + run * .5)); if (P.pitch < 0) n.premultiply(new Q().setFromAxisAngle(X1, -P.pitch)); a.wp.copy(p); a.wq.copy(n); a.pole.applyAxisAngle(X1, -P.pitch); }
  fists(sw, run, body, i) {
    const { R, L } = this, A = this.act; this.calm = (this.calm ?? 9) + this.dt; this.gk = damp(this.gk, A || this.charge ? 1 : this.calm < 1.3 ? 1 : 0, A || this.charge ? 26 : 5, this.dt); const g = this.gk;
    for (const a of [R, L]) { const s = a.s, P = PUNCH; this.relaxed(a, sw, run, body); const rp = a.wp.clone(), rq = a.wq.clone(); let o = null; const mine = A?.punch === s; if (mine) o = strikeAt(A.S, P.guard, A); else if (this.charge && this.side === s) o = along(P.guard, [{ ...P.charge, t: .26 }], this.charge); if (o) { this.last = snap(o); this.c.add(t1.set(o.c.x, o.c.y * s, o.c.z * s)); } else o = P.guard;
      const p = o.p.clone(), q = o.q.clone(); if (s < 0) { p.x *= -1; q.y *= -1; q.z *= -1; } if (mine) { const u = A.t - A.S.at, w = u < 0 ? EASE.io(clamp(1 + u / .08)) : EASE.io(clamp((A.S.dur - A.S.at - u) / .16)); if (u < 0 || A.near == null) A.near = this.near(); p.z += clamp(.68 - A.near, 0, .4) * w; } if (!mine && A) { p.z += .05; p.y -= .012; } p.add(sw); if (o === P.guard) p.y += Math.sin(this.t * 2.1 + s) * .004; const k = mine ? 1 : EASE.io(clamp(g)); a.wp.copy(rp).lerp(p, k); a.wq.copy(rq).slerp(q, k); if (k > .4) a.pose('fist'); if (k > .5) a.pole.set(s * .45, -1.3, .1); }
    if (!A && !this.charge) this.last = null; }
  tool(S, sw, run, body) {
    const { R, L, cur } = this, A = this.act, rest = S.rest, id0 = this.id; let o; if (A) { o = strikeAt(S, rest, A); this.c.copy(o.c); } else { o = along(rest, [], 0); }
    this.last = A ? snap(o) : null; const p = this.gp.copy(o.p).add(sw), q = this.gq.copy(o.q); if (run > .01 && !A) { q.premultiply(euler(-.25 * run, .3 * run, .2 * run)); p.y -= .05 * run; } if (this.draw > .01) q.premultiply(euler(-this.draw * .6, 0, -this.draw * .3));
    if (A) { const u = A.t - S.at, w = u < 0 ? EASE.io(clamp(1 + u / .13)) : A.hit ? EASE.io(clamp((S.dur - S.at - u) / .3)) : EASE.io(clamp(1 - u / .2)); if (u < 0 || A.near == null) A.near = this.near(); const head = S.one ? S.fix ? .11 : .43 : (id0 === 'axe' ? .48 : .6) - S.low, k = S.wind[S.wind.length - 1], z = -k.p.z + head * .9 + .02; p.z += clamp(z - A.near, -.16, .5) * w; }
    if (A?.hit && A.stop > 0) p.add(t1.set(Math.sin(this.t * 190) * .0025, Math.sin(this.t * 230) * .003, 0));
    const wq = S.fix ? q.clone().multiply(fixTorch) : q; const og = p.clone(); if (!S.one) og.addScaledVector(t1.set(0, 1, 0).applyQuaternion(q), -S.low); cur.g.quaternion.copy(wq); cur.g.position.copy(og); const ax = V(0, 1, 0).applyQuaternion(q);
    R.pose('grip'); if (S.one) R.rod(p, q, S.fix ? .0148 : .0105, 1); else R.rod(og.clone().addScaledVector(ax, o.r), q, .0175, 1);
    if (S.one) { this.relaxed(L, sw, run, body, .75); if (A) { L.pose('relaxed'); L.wp.lerp(V(-.2, -.27, -.4).add(sw), .7 * EASE.io(clamp(A.t / .1) * clamp((S.dur - A.t) / .2))); } } else { L.pose('grip'); L.rod(p, q, .0165, 1); } }
  gun(sw, run, aim, i, body) {
    const { R, L, cur } = this, id = this.id, m = cur.m, M = m.parts, vp = VIEW_POSES[id], a = m.aim || [0, .06, .1], t = this.rel, u = this.shot, D = this.gun_ || (this.gun_ = {}), rl = t >= 0 ? EASE.io(clamp(t / .22)) * EASE.io(clamp((this.relT - t) / .25)) : 0, kick = u < .5 ? Math.exp(-u * 17) * clamp(u * 90) : 0, ks = { pistol: 1, smg: .45, revolver: 1.7, rifle: 1.8, shotgun: 2.2, launcher: 2, grenade: 0 }[id];
    if (this.resetParts) { for (const n in M) if (M[n].userData.rest) M[n].position.copy(M[n].userData.rest); this.resetParts = 0; }
    const pump = id === 'shotgun' && u < .7 ? at(u, [[0, 0], [.24, 0], [.34, .088], [.4, .088], [.52, 0]]) : 0, cyc = id === 'rifle' && u < 1.05 && t < 0, ct = u + -.12, work = pump * 1.4 + (cyc ? at(u, [[0, 0], [.22, .1], [.7, .1], [.95, 0]]) : 0);
    const p = this.gp.set(lerp(vp[0][0], -a[0], aim), lerp(vp[0][1], -a[1], aim), lerp(vp[0][2] - LONG(id), Math.min(-.24, -a[2] - .17), aim)).add(sw); p.z += kick * .045 * ks; p.y += kick * .006 * ks - work * .12;
    const tilt = { pistol: [.18, .1, .3], revolver: [.45, .1, .35], smg: [.2, .1, .3], rifle: [-.05, .12, .12], shotgun: [.25, .1, .5], launcher: [.2, .1, .1], grenade: [0, 0, 0] }[id]; p.x += rl * -.03; p.y += rl * (id === 'launcher' ? -.06 : .035); p.z += rl * (id === 'launcher' ? .34 : id === 'pistol' || id === 'revolver' ? .06 : .05); p.y -= run * .05; p.x -= run * .05;
    const q = this.gq.copy(euler(vp[1][0] * (1 - aim) + kick * .11 * ks + rl * tilt[0] - this.draw * .7 - run * .28, vp[1][1] * (1 - aim) + rl * tilt[1] + run * .55 + this.sx * 1.2 * (1 - aim), vp[1][2] * (1 - aim) + rl * tilt[2] + work * .5 + run * .15)); cur.g.position.copy(p); cur.g.quaternion.copy(q);
    if (id === 'grenade') { const th = u < .55 ? at(u, [[0, 1], [.09, 1.6], [.3, 1.2], [.55, 0]]) : 0; cur.g.visible = !(u < .45) && i.ammo !== 0; R.pose('grip'); const gp = p.clone().add(t1.set(-.12 * th, -.02 * th, -.17 * th)); R.rod(gp, euler(-.5 * th, .15 + .2 * th, .3), .024); this.relaxed(L, sw, run, body, .75); return; }
    const H = HOLD[id], C = RELOAD[id], wp = f => f.p.clone().applyQuaternion(q).add(p), knob = V(.052, -.042, .022), boltT = t >= 0 && id === 'rifle' ? [boltUp(t), boltBack(t)] : cyc ? [at(ct, [[0, 0], [.1, 0], [.18, 1], [.42, 1], [.52, 0]]), at(ct, [[0, 0], [.18, 0], [.28, .072], [.32, .072], [.42, 0]])] : [0, 0];
    const boltF = () => { const k = knob.clone().applyAxisAngle(Z1, boltT[0] * 1.05); return B([k.x, .035 + k.y, k.z + boltT[1]], [-.25, .9, -.35], [.5, .2, .85], 'grip', .01); };
    const place = (n, off, hold, s) => { let f = n === 'hold' ? hold : n === 'mag' ? F.mag(C.mag) : n === 'bolt' ? boltF() : n === 'top' ? B([.015, .075, -.06], [-.6, .1, -.8], [.6, .5, .6], 'grip', .01) : F[n]; if (n === 'belt' || n === 'beltR') return { p: V(BELT[0] * -s, BELT[1], BELT[2]), q: euler(-.3, 0, 0), pose: 'grip', r: .015 }; const P = wp(f); if (off) P.add(t1.set(0, 0, off).applyQuaternion(q)); return { p: P, q: q.clone().multiply(f.q), pose: f.pose, r: f.r }; };
    const track = (l, tt, hold, s) => { let j = 0; while (j < l.length - 1 && tt >= l[j + 1][0]) j++; const a = l[j], b = l[Math.min(j + 1, l.length - 1)], A = place(a[1], a[2], hold, s), Bb = place(b[1], b[2], hold, s), k = b === a ? 0 : EASE.io(clamp((tt - a[0]) / (b[0] - a[0]))); return { p: A.p.lerp(Bb.p, k), q: A.q.slerp(Bb.q, k), pose: k < .5 ? A.pose : Bb.pose, r: lerp(A.r, Bb.r, k) }; };
    const pumpZ = id === 'shotgun' ? pump + (t >= 0 ? at(t, [[0, 0], [1.5, 0], [1.6, .085], [1.72, 0]]) : 0) : 0, hL = H.L; let lh = place('hold', pumpZ, hL, -1), rh = place('hold', 0, H.R, 1); if (t >= 0 && C.L) lh = track(C.L, t, hL, -1); if (t >= 0 && C.R) rh = track(C.R, t, H.R, 1); if (cyc) rh = track([[0, 'hold'], [.21, 'bolt'], [.68, 'bolt'], [.9, 'hold']], u, H.R, 1);
    for (const [a, h] of [[R, rh], [L, lh]]) { a.pose(h.pose); a.rod(h.p, h.q, h.r); }
    // moving parts
    const rest = (n, x = 0, y = 0, z = 0) => { const g = M[n]; if (g) { const r = g.userData.rest; g.position.set(r.x + x, r.y + y, r.z + z); } }; if (M.pump) rest('pump', 0, 0, pumpZ); if (id === 'rifle') { rest('bolt', 0, 0, boltT[1]); M.bolt.rotation.z = boltT[0] * 1.05; } if (M.slide) rest('slide', 0, 0, t >= 0 ? at(t, [[0, 0], [.96, 0], [1.06, .034], [1.12, 0]]) : i.ammo === 0 ? .034 : u < .09 ? Math.sin(u / .09 * PI) * .036 : 0); if (id === 'smg') rest('bolt', 0, 0, t >= 0 ? at(t, [[0, 0], [.96, 0], [1.06, .06], [1.14, 0]]) : u < .07 ? Math.sin(u / .07 * PI) * .05 : 0); if (M.cylinder) { const o = t >= 0 ? at(t, [[0, 0], [.12, 0], [.24, 1], [1.02, 1], [1.15, 0]]) : 0; rest('cylinder', -.034 * o, -.012 * o, 0); M.cylinder.rotation.z = u < .3 ? EASE.io(clamp((u - .1) / .18)) * PI / 3 : 0; } if (M.hammer) M.hammer.rotation.x = u < .12 ? -.5 : 0; if (M.trigger) M.trigger.rotation.x = u < .12 ? .25 : 0;
    if (M.mag && C?.take) { const on = t >= C.take[0] && t < C.take[1], r = M.mag.userData.rest; if (on) { const d = lh.p.clone().sub(wp(F.mag(C.mag))).applyQuaternion(q.clone().invert()); rest('mag', d.x, d.y, d.z); } else rest('mag'); M.mag.visible = true; }
    if (M.rocket) { const on = t >= 0 && t < 1.05; M.rocket.visible = i.ammo !== 0 && t < 0 || t > C.rocket[0]; if (on) { const d = lh.p.clone().sub(wp(F.rocket)).applyQuaternion(q.clone().invert()); rest('rocket', d.x, d.y, d.z - .1); } else rest('rocket'); }
    if (t >= 0 && C.round) for (let j = 0; j < C.round.length; j += 2) if (t > C.round[j] && t < C.round[j + 1]) { const h = C.R ? rh : lh; this.round.visible = true; this.round.position.copy(h.p); this.round.quaternion.copy(q); this.round.scale.setScalar(id === 'shotgun' ? 1 : .75); } }
  driver(i) { // hands on the wheel, in the car's own space
    const v = i.drive, { R, L, rig } = this; if (!i.wheel) return; if (rig.parent !== v.group) { v.group.add(rig); rig.position.set(0, 0, 0); rig.quaternion.identity(); rig.scale.set(1, 1, 1); } const q = new Q(), p = V(); mm.copy(v.steerM).multiply(new THREE.Matrix4().makeRotationZ(i.turn)); p.setFromMatrixPosition(mm); q.setFromRotationMatrix(mm); const s0 = v.seat, r = v.steerR;
    for (const a of [R, L]) { const s = a.s, an = .28, c = V(s * Math.cos(an) * r, Math.sin(an) * r, .002).applyQuaternion(q).add(p), y = V(-s * Math.sin(an), Math.cos(an), 0).applyQuaternion(q), z = V(s * .5, -.35, 1).normalize(); a.sh.set(s0[0] + s * .19, s0[1] - .27, s0[2] - .02); a.pole.set(s * .7, -.7, .1); a.pose('grip'); a.rod(c, frameYZ(y, z), .0145, 1); a.solve(); } }
  legsUpdate(i) { const P = i.P, b = this.body; b.visible = !i.drive && !P.swim && P.pitch < -.35 && !i.noBody; if (!b.visible) return; const e = this.cam.position, H = e.y - i.feet; b.position.set(e.x, e.y, e.z); b.rotation.y = P.yaw; const back = .13 + .05 * clamp(-P.pitch - .6), low = clamp((1.5 - H) / .5); this.torso.position.set(0, -.2 - low * .02, back); this.torso.rotation.x = -.05 - low * .3; const hip = V(0, -.74 + low * .12, back + .02 + low * .14), m = clamp(P.sp / 2.7), c = Math.cos(P.yaw), s = Math.sin(P.yaw), vz = P.sp > .1 ? (P.v.x * s + P.v.z * c) / Math.max(1, Math.hypot(P.v.x, P.v.z)) : 0, vx = P.sp > .1 ? (P.v.x * c - P.v.z * s) / Math.max(1, Math.hypot(P.v.x, P.v.z)) : 0;
    for (const g of this.legs) { const f = P.bob + (g.s > 0 ? 0 : PI), sw = Math.sin(f) * .3 * m, up = Math.max(0, Math.cos(f)) * .13 * m + (P.gr ? 0 : .1), ankle = V(g.s * .11 + vx * sw, -H + .087 + up, back - .03 + vz * sw - low * g.s * .16), root = V(g.s * .095, hip.y, hip.z), k = bend(root, ankle, .42, .43, V(g.s * .12, 0, -1)); g.a.position.copy(root); g.a.quaternion.copy(lookZ(k.clone().sub(root), V(0, 0, -1))); g.c.position.copy(k); g.c.quaternion.copy(lookZ(ankle.clone().sub(k), V(0, 0, -1))); g.f.position.copy(ankle); g.f.rotation.set(-Math.sin(f) * .3 * m * (up > .01 ? 1 : 0), -g.s * .12, 0); } }
}

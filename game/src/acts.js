// What people do with their hands and bodies while they stand somewhere: sweep, play, drum, juggle, dance, fish. The body's own movement
// (Pose.animate) comes first, then this bends it. Whatever is held is placed first and the hands go to it, so nothing floats.
//   act(q, dt)   q.act = {k: name, t: seconds, u: 0..1 where the scene decides, ...}   leaves what is held in q.held = [{k, p, r}] for scenes.js to draw
//   ACTS         the names
import * as THREE from 'three';
import { HIPS, CHEST, HEAD, UAL, UAR, FAL, FAR, HAL, HAR, THL, THR, SHL, SHR, FTL, FTR } from './figure.js';
import { hand, arm, bone } from './holdgun.js';
const V = THREE.Vector3, QT = THREE.Quaternion, { sin, cos, min, max, abs, sqrt, PI, exp, floor } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), sm = t => (t = cl(t)) * t * (3 - 2 * t);
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), YAW = new QT(), a = new V(), b = new V(), c = new V(), d = new V(), e = new V(), f = new V(), n = new V(), pole = new V(), q0 = new QT(), q1 = new QT(), M = new THREE.Matrix4(), foot = [new V(), new V()];
let Q = null, P = null, R = null, S = 1; // the person at work

// a place seen from the person: x to the right, y up from the ground, z behind
const at = (o, x, y, z) => o.set(x * S, y * S, z * S).applyQuaternion(YAW).add(a.set(Q.x, Q.pos.y, Q.z));
const dir = (o, x, y, z) => o.set(x, y, z).normalize();
// wrist at (x, y, z), fingers along f, palm towards n, all seen from the person; k: how far from where the arm would hang
function reach(left, x, y, z, fx, fy, fz, nx, ny, nz, out = .55) {
  hand(R[left ? HAL : HAR], dir(f, fx, fy, fz), dir(n, nx, ny, nz), left, YAW); arm(P, R, S, left ? UAL : UAR, at(b, x, y, z), pole.set(left ? -out : out, -1, .35).applyQuaternion(YAW));
}
// something held: its own y axis along (ux, uy, uz), its front towards (fx, fy, fz)
function held(k, x, y, z, ux, uy, uz, fx = 0, fy = 0, fz = -1, i = Q.held.length) {
  const H = Q.keep || (Q.keep = []), h = H[i] || (H[i] = { p: new V(), r: new QT() }); h.k = k; at(h.p, x, y, z); dir(d, ux, uy, uz); dir(e, -fx, -fy, -fz); e.addScaledVector(d, -e.dot(d)).normalize(); c.crossVectors(d, e); h.r.setFromRotationMatrix(M.makeBasis(c, d, e)).premultiply(YAW); h.s = S; Q.held.push(h); return h;
}
// a fist round a stick at height y of it
function grip(left, h, y, tilt = 0) { dir(f, left ? .25 : -.25, .1 + tilt, -1); dir(n, left ? 1 : -1, 0, 0); hand(R[left ? HAL : HAR], f, n, left, h.r); f.addScaledVector(n, -f.dot(n)).normalize(); b.set(left ? -.022 : .022, y, .006).addScaledVector(f, -.078).multiplyScalar(S).applyQuaternion(h.r).add(h.p); arm(P, R, S, left ? UAL : UAR, b, pole.set(left ? -.6 : .6, -1, .4).applyQuaternion(YAW)); }
// chest and head turn; everything that hangs on them follows
function bend(lean, turn = 0, side = 0, nod = 0) { q0.setFromAxisAngle(Y, turn).premultiply(q1.setFromAxisAngle(X, -lean)).premultiply(q1.setFromAxisAngle(Z, side)); q1.copy(YAW).multiply(q0).multiply(QI.copy(YAW).invert()); R[CHEST].premultiply(q1); if (nod) R[HEAD].premultiply(q0.setFromAxisAngle(a.copy(X).applyQuaternion(YAW), -nod)); Q.M.join(Q); }
const QI = new QT();
// the hips move, the feet stay (or are lifted by fl, fr)
function hips(x, y, z, fl = 0, fr = 0, twist = 0) {
  foot[0].copy(P[FTL]); foot[1].copy(P[FTR]); foot[0].y += fl * S; foot[1].y += fr * S; a.set(x * S, y * S, z * S).applyQuaternion(YAW); P[HIPS].add(a); if (twist) R[HIPS].premultiply(q0.setFromAxisAngle(Y, twist)); Q.M.join(Q);
  for (let k = 0; k < 2; k++) { const A = P[k ? THR : THL], l1 = .425 * S, l2 = .4 * S; d.subVectors(foot[k], A); let l = d.length(); const m = (l1 + l2) * .998; if (l > m) l = m; d.normalize(); const co = cl((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1); e.set(k ? .10 : -.10, 0, -1).applyQuaternion(YAW); e.addScaledVector(d, -e.dot(d)).normalize(); const kn = c.copy(A).addScaledVector(d, l1 * co).addScaledVector(e, l1 * sqrt(1 - co * co)).clone(), en = b.copy(A).addScaledVector(d, l).clone(), nn = d.clone().cross(e); bone(R[k ? THR : THL], A, kn, nn); bone(R[k ? SHR : SHL], kn, en, nn); }
  Q.M.join(Q);
}
const lids = (t, s) => sin(t * s) * .5 + .5;

const DO = {
  sweep(q, A, t) { // long strokes from right to left, a short way back
    const p = t * .62 % 1, s = p < .62 ? sm(p / .62) : 1 - sm((p - .62) / .38), up = p < .62 ? 0 : sin((p - .62) / .38 * PI), x = .42 - .72 * s; bend(.24 + .05 * s, -.12 + .30 * s, 0, .14); const tx = x, ty = .03 + .10 * up, tz = -.72 - .10 * sin(s * PI), hx = .10 - .10 * s, hy = 1.24, hz = -.20; const h = held(A.tool || 'broom', tx, ty, tz, hx - tx, hy - ty, hz - tz); grip(1, h, 1.16); grip(0, h, .76); A.beat = p < .1;
  },
  shovel(q, A, t) { // down into the snow, up and over the shoulder
    const p = t * .33 % 1, dig = sm(p / .28), lift = sm((p - .34) / .22), toss = sm((p - .52) / .12) - sm((p - .74) / .22), back = sm((p - .74) / .24), l = lift * (1 - back), g = dig * (1 - back); bend(.42 * g * (1 - .7 * l) + .10, .55 * toss, 0, .1); hips(0, -.10 * g * (1 - l), -.03); const tx = .02 - .42 * toss, ty = .10 - .06 * g + .62 * l + .22 * toss, tz = -.72 - .10 * g; const h = held('shovel', tx, ty, tz, .16 - tx * .8, .98 - ty + .22 * l, -.10 - tz); grip(1, h, .74 + .14 * (1 - l)); grip(0, h, 1.14 + .08 * (1 - l)); A.beat = p > .28 && p < .36; A.fly = toss > .7;
  },
  guitar(q, A, t) { // the right hand strums over the hole, the left goes up and down the neck
    const bt = A.bt ?? t * 1.8, st = sin(bt * PI * 2), ch = [0, .05, .12, .05][floor(bt / 4) % 4]; A.nk = (A.nk ?? 0) + (ch - (A.nk ?? 0)) * .14; hips(.02 * sin(bt * PI), -.012 - .010 * abs(sin(bt * PI)), 0); bend(.05, .06, .03 * sin(bt * PI), .16 + .05 * sin(bt * PI * 2)); const g = held(A.tool || 'guitar', .10, 1.07, -.235, -.90, .40, -.10, 0, .10, -1); 
    const nx = .10 - .90 * (.50 - A.nk) , ny = 1.07 + .40 * (.50 - A.nk); reach(1, nx - .02, ny - .10, -.300, .25, .90, -.10, .05, .15, 1, .5); reach(0, .20, 1.13 + .035 * st, -.345, -.80, -.52, .06, .05, -.05, 1, .9); return g;
  },
  drum(q, A, t) { // two sticks on a drum that stands in front, head at 1 m
    const l = A.l ?? lids(t, 9), r = A.r ?? 1 - l, hit = v => 1 - sm(v); bend(.10, .10 * (r - l), 0, .06); hips(0, -.05, 0); for (const k of [1, 0]) { const u = k ? l : r, s = k ? -1 : 1, x = s * (.19 + .06 * u), y = 1.10 + .42 * u * (A.big || .5), z = -.34 + .05 * u, h = held('stick', x, y, z, -s * .22, -.30 + 1.25 * u * (A.big || .5), -.90, 0, 1, 0); grip(k, h, -.02); }
  },
  handdrum(q, A, t) { const l = A.l ?? 0, r = A.r ?? 0; bend(.10, 0, 0, .1); hips(0, -.03, 0); reach(1, -.13, 1.02 + .16 * l, -.33, .15, -.10 + .5 * l, -1, 0, -1, -.1); reach(0, .13, 1.02 + .16 * r, -.33, -.15, -.10 + .5 * r, -1, 0, -1, -.1); },
  flute(q, A, t) { const w = sin(t * 1.9) * .03; bend(.03, .10 + w, 0, .02); hips(.012 * sin(t * 1.4), -.008, 0); R[HEAD].premultiply(q0.setFromAxisAngle(Y, -.18)); Q.M.join(Q); a.set(0, -.015 * S, -.115 * S).applyQuaternion(R[HEAD]).add(P[HEAD]); const y = (a.y - Q.pos.y) / S + .06; held('flute', -.03, y, -.155, 1, -.12, -.10); reach(1, .02, y - .055, -.27, .72, .52, .30, .1, .1, 1, .8); reach(0, .30, y - .12, -.27, .20, .95, .10, -.2, 0, 1, 1); },
  clap(q, A, t) { const bt = A.bt ?? t * 1.8, g = abs(sin(bt * PI)) ** .8 * .11 + .012; bend(.02, 0, .02 * sin(bt * PI), 0); hips(.018 * sin(bt * PI), -.008, 0); reach(0, g + .012, 1.16, -.25, -.20, .55, -.82, -1, 0, .1); reach(1, -g - .012, 1.16, -.25, .20, .55, -.82, 1, 0, .1); },
  pray(q, A, t) { const bow = sm(sin(t * .42 + (A.o || 0)) * 2.2 - .9); bend(.06 + .46 * bow, 0, 0, .22); a.set(0, .245 * S, -.215 * S).applyQuaternion(R[CHEST]).add(P[CHEST]); const y = (a.y - Q.pos.y) / S, F = -(sin(Q.yaw) * (a.x - Q.x) + cos(Q.yaw) * (a.z - Q.z)) / S; reach(0, .014, y, -F, -.02, .95, -.35 - .6 * bow, -1, 0, 0, .8); reach(1, -.014, y, -F, .02, .95, -.35 - .6 * bow, 1, 0, 0, .8); },
  drink(q, A, t) { // now and then a sip
    const p = (t * .11 + (A.o || 0)) % 1, u = sm(p / .10) - sm((p - .20) / .10), y = 1.10 + .36 * u, x = .17 - .115 * u, z = -.30 + .085 * u; if (u > .5) R[HEAD].premultiply(q0.setFromAxisAngle(a.copy(X).applyQuaternion(YAW), .16 * u)); Q.M.join(Q); held(A.tool || 'cup', x, y, z, 0, 1 - .1 * u, .55 * u); reach(0, x + .055, y - .02, z + .072, -.45, .06, -.9, -.9, 0, .45);
  },
  phone(q, A, t) { bend(.05, 0, 0, .34); held('phone', .06, 1.21, -.30, 0, .72, -.55, 0, -.55, -.72); reach(0, .095, 1.125, -.245, -.25, .82, -.45, -.15, .5, .85); },
  photo(q, A, t) { bend(-.02, 0, 0, 0); hips(0, -.05 * lids(t, .5), 0); held('phone', 0, 1.53, -.40, 1, 0, 0, 0, 0, -1); reach(0, .125, 1.47, -.335, -.40, .62, -.62, -.8, .2, -.2, .9); reach(1, -.125, 1.47, -.335, .40, .62, -.62, .8, .2, -.2, .9); },
  pose(q, A, t) { bend(0, .2, 0, 0); reach(0, .30, 1.42, -.24, .10, 1, -.05, 0, 0, -1, .9); }, // for the picture
  carry(q, A, t) { bend(-.07, 0, 0, 0); held(A.tool || 'crate', 0, 1.02, -.40, 0, 1, 0); reach(0, .235, .93, -.30, -.25, .10, -1, -.85, .5, 0, .7); reach(1, -.235, .93, -.30, .25, .10, -1, .85, .5, 0, .7); },
  fish(q, A, t) { const l = A.u || 0, w = sin(t * .7) * .02; bend(.03 - .12 * l, 0, 0, .06); const h = held('rod', .15, .98, -.18, -.08, .52 + .35 * l + w, -.88); grip(0, h, .10); grip(1, h, .36); },
  juggle(q, A, t) { // three balls, each thrown from one hand to the other
    const T = .74, hx = .21, ph = k => (t / T + k) % 1; hips(0, -.02 + .01 * sin(t * 8.5), 0); bend(0, 0, 0, -.10); const W = []; for (const k of [0, 1]) { const p = (t / (T * 1.333) + k * .5) % 1, s = k ? -1 : 1, x = s * (hx - .055 * cos(p * 2 * PI)), y = 1.045 + .055 * sin(p * 2 * PI + PI); W[k] = [x, y]; reach(k, x + s * .01, y - .02, -.285, -s * .12, .10, -1, 0, 1, .1); }
    for (let i = 0; i < 3; i++) { const u = t / (T * 1.333) * 1.0 + i * 2 / 3, m = floor(u * 1), p = u - m, from = (m + i) % 2 ? -1 : 1, fly = p < .72, v = p / .72; let x, y; if (fly) { x = from * hx * (.78 - 1.78 * v); y = 1.12 + 4 * .52 * v * (1 - v); } else { const k = from > 0 ? 1 : 0, g = sm((p - .72) / .28); x = -from * hx * (1 - .22 * g); y = 1.12 - .05 * sin(g * PI); } held('ball' + i, x, y, -.375, 0, 1, 0); }
  },
  dance(q, A, t) { // bounce from foot to foot, the arms swing along; A.v: which way of dancing
    const bt = A.bt ?? t * 1.8, w = bt * PI, s = sin(w), h = abs(s), v = A.v || 0, l = max(0, s) ** 1.5, r = max(0, -s) ** 1.5; hips(.055 * s, -.075 + .04 * h, 0, .10 * r * (v === 2 ? 1.6 : 1), .10 * l * (v === 2 ? 1.6 : 1), .16 * s); 
    if (v === 0) { bend(.06, -.26 * s, .05 * s, .04 * cos(w * 2)); reach(0, .27, 1.10 + .13 * s, -.24 - .07 * s, -.35, .55, -.7, -.9, .1, 0); reach(1, -.27, 1.10 - .13 * s, -.24 + .07 * s, .35, .55, -.7, .9, .1, 0); }
    else if (v === 1) { bend(.02, .12 * s, .09 * s, 0); reach(0, .30 + .05 * s, 1.72, -.12, .1 + .4 * s, 1, -.1, 0, .1, -1, 1.4); reach(1, -.30 + .05 * s, 1.72, -.12, -.1 + .4 * s, 1, -.1, 0, .1, -1, 1.4); }
    else { bend(0, .10 * s, 0, 0); reach(0, .185, .99, -.02, -.5, -.6, -.5, -.9, .2, 0, 1.6); reach(1, -.185, .99, -.02, .5, -.6, -.5, .9, .2, 0, 1.6); } // hands on the hips, a country step
  },
  taichi(q, A, t) { // slow circles, all together
    const w = t * .55, s = sin(w), k = cos(w); hips(.13 * s, -.14 - .035 * k, 0, 0, 0, .22 * s); bend(.02, .30 * s, 0, 0); reach(0, .12 + .24 * k * .6 + .10 * s, 1.18 + .22 * s, -.44, -.2, .72, -.6, 0, .1, -1, .9); reach(1, -.12 - .24 * k * .6 + .10 * s, 1.18 - .22 * s, -.44, .2, .5, -.8, 0, -.7, -.6, .9);
  },
  warm(q, A, t) { bend(.10, 0, 0, .08); const r = sin(t * 7) * .012 * (sin(t * .4 + (A.o || 0)) > .3 ? 1 : 0); reach(0, .13 - abs(r) * 4, 1.10 + r, -.38, -.1, .35, -.95, 0, -.75, -.65); reach(1, -.13 + abs(r) * 4, 1.10 - r, -.38, .1, .35, -.95, 0, -.75, -.65); },
  paint(q, A, t) { const s = sin(t * 2.3), g = sm(sin(t * .35) * 3), x = .10 + .10 * sin(t * .5) + .03 * s, y = 1.28 + .10 * sin(t * .73) + .04 * cos(t * 2.3); bend(.02, .08, 0, .04); const X_ = x * g + .02 * (1 - g), Y_ = y * g + 1.02 * (1 - g), Z_ = -.44 * g - .33 * (1 - g); held('brush', X_, Y_, Z_, -.12, .10 - .5 * (1 - g), -1); reach(0, X_ + .055, Y_ - .03, Z_ + .09, -.55, .15, -.8, -.6, -.1, .75); held('palette', -.17, 1.02, -.32, .05, 1, .12); reach(1, -.23, .985, -.235, .50, .05, -.86, 0, 1, .1); },
  // a ball between two: A.u 0..1 throws (1 lets go), A.g 0..1 hands out to catch
  toss(q, A, t) { const u = A.u || 0, g = A.g || 0, bk = sm(u / .55) * (1 - sm((u - .62) / .25)), fw = sm((u - .62) / .3) * (1 - sm((u - .97) / .03) * 0); hips(0, -.04 - .06 * g, .04 * bk - .05 * fw); bend(.05 + .16 * fw - .08 * bk, -.34 * bk + .28 * fw, 0, 0); const x = .20 + .13 * bk - .12 * fw, y = 1.12 + .52 * bk + .32 * fw * (u < 1 ? 1 : 0) + .12 * g, z = -.30 + .34 * bk - .42 * fw - .12 * g; if (A.has) held(A.tool || 'ball0', x - .02, y + .07, z - .11, 0, 1, 0); reach(0, x, y, z, -.12, .55, -.75, -.15, .55, -.6, .9); reach(1, -.18 + .05 * g, 1.12 + .12 * g, -.32 - .12 * g, .12, .55, -.75, .15, .55, -.6, .7); },
  cheer(q, A, t) { const s = sin(t * 8 + (A.o || 0)); hips(0, -.03 + .025 * abs(s), 0); reach(0, .26, 1.80 + .04 * s, -.10, .1, 1, -.1, -.3, 0, -1, 1.3); reach(1, -.26, 1.80 - .04 * s, -.10, -.1, 1, -.1, .3, 0, -1, 1.3); },
  sell(q, A, t) { const g = sm(sin(t * .8) * 2), s = sin(t * 2.6) * .04; bend(.05, .12 * sin(t * .5), 0, 0); reach(0, .30 + .06 * g, 1.10 + .20 * g + s, -.36, .3, .3, -.9, -.2, .9, 0); reach(1, -.27, 1.04, -.30, .1, .1, -1, .3, .9, 0); }, // look what I have
  lean(q, A, t) { reach(0, .12, 1.10, -.21, -.9, .15, -.25, 0, 0, 1, .9); reach(1, -.10, 1.15, -.24, .9, .1, -.2, 0, .1, 1, .9); bend(0, 0, 0, 0); } // arms folded
};
export const ACTS = Object.keys(DO), CLOSED = new Set(['sweep', 'shovel', 'drum', 'drink', 'phone', 'photo', 'fish', 'paint']);
export function act(q, dt) {
  const A = q.act; (q.held ||= []).length = 0; if (!A || !DO[A.k] || q.rag) return; A.t = (A.t ?? 0) + dt; Q = q; P = q.pose.P; R = q.pose.R; S = q.s; YAW.setFromAxisAngle(Y, q.yaw); DO[A.k](q, A, A.t); q.M.join(q);
}

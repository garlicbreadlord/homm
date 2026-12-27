// How somebody seen from outside holds a gun: the stock in the shoulder, the cheek on it, both hands where they belong; with nobody to shoot
// at, the muzzle points at the ground. For fighters, other players and one's own body in third person.
//   stance(q, u)   after the body's own movement: true if u.gun is a gun that is held this way (then join the body again, then settle)
//                  u: {gun: id, pitch, aim: 1 at the shoulder (as if left out), 0 carried low, kick: 1 down to 0 after a shot, load: 0 to 1 while loading, sw: seconds left of a blow}
//   settle(q)      after the joints are in place: remembers where the gun lies in the right hand
//   lay(q, group)  puts the gun there; false if this person holds nothing this way
import * as THREE from 'three';
import { CHEST, HEAD, UAL, UAR, FAL, FAR, HAL, HAR } from './figure.js';
const V = THREE.Vector3, QT = THREE.Quaternion, { min, max, exp, sqrt } = Math, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
// long guns: how far the butt is behind the grip and below it, where the left hand goes, height of the sights (gunsmith.js, weapons.js)
const LONG = { rifle: [.36, -.075, -.012, -.30, .066], lever: [.36, -.075, 0, -.25, .063], shotgun: [.375, -.075, -.012, -.38, .056], double: [.37, -.075, 0, -.23, .054], assault: [.28, -.03, .02, -.30, .097], lmg: [.30, -.03, .008, -.28, .094], sniper: [.345, -.05, -.012, -.30, .092], smg: [.265, -.02, -.045, -.135, .066], glauncher: [.25, -.02, -.02, -.272, .12], plasma: [.285, -.03, -.008, -.25, .119], rail: [.255, -.02, -.004, -.33, .118], portal: [.2, -.03, .01, -.105, .12], gravity: [.2, -.03, -.012, -.11, .13], blackhole: [.245, -.02, -.03, -.265, .132], tesla: [.265, -.03, -.008, -.2, .12], sofa: [.235, -.02, -.014, -.19, .178], sky: [.215, -.02, -.003, -.17, .115] };
const LOAD = { rifle: [0, .06, -.06], sniper: [0, -.06, -.12], lever: [.03, 0, -.10, 2], shotgun: [0, -.03, -.14, 3], double: [0, .05, -.12], assault: [0, -.14, -.12], lmg: [0, -.10, -.12], smg: [0, -.12, -.10], glauncher: [0, .03, -.12, 2], pistol: [0, -.12, .01] }; // where the left hand puts in what is loaded, and how often in one loading
const SHORT = { pistol: .053, revolver: .066, magnum: .074, ray: .092 };
// everything else in the hands: a swung tool, a bow, a tube on the shoulder, something fired from the hip
const SWING = { axe: .22, hammer: .24, crowbar: 0, saber: 0, sword: 0, rapier: 0, greatsword: -.14, katana: -.13, bat: .12, pan: 0 }, HIP = { minigun: [.100, -.15, .06], flamer: [-.012, -.34, .02] }, ONE = { flashlight: 1, grenade: 1, wand: 1, star: 1 };
const UP = .272, FORE = .262, A = new V(), B = new V(), C = new V(), D = new V(), E = new V(), F = new V(), G = new V(), T = new V(), q0 = new QT(), q1 = new QT(), q2 = new QT(), YAW = new QT(), M = new THREE.Matrix4();
const RIGHT = new V(-1, 0, 0), TOP = new V(0, -1, 0);
const f0 = [new V(0, -.26, -1).normalize(), new V(.62, .18, -.76).normalize(), new V(.30, -.42, -.86).normalize(), new V(-.10, -.42, -.90).normalize(), new V(0, -.26, -1).normalize()], n0 = [new V(-1, 0, -.05), new V(-.18, 1, .08), new V(.93, .25, .20), new V(-.90, .42, 0), new V(1, 0, -.05)];
n0.forEach((n, i) => n.addScaledVector(f0[i], -n.dot(f0[i])).normalize()); const c0 = [new V(.033, -.045, .024), 0, 0, new V(.037, -.025, .052)];
const STOCK = { rifle: 1, lever: 1, shotgun: 1, double: 1, sniper: 1 }, FRONT = { smg: 1, glauncher: 1 }; // held at the thin part of the stock; with a grip of its own in front // fingers and palm: right hand, left under a long gun, left round a pistol, right at a stock, left at a front grip
// a hand whose fingers point along f and whose palm looks along n, both in the axes of the gun
function hand(out, f, n, left, gun) { A.copy(f); B.copy(n).addScaledVector(A, -n.dot(f)).normalize(); C.copy(B).multiplyScalar(left ? 1 : -1); D.copy(A).negate(); E.crossVectors(C, D); return out.setFromRotationMatrix(M.makeBasis(C, D, E)).premultiply(gun); }
// a bone from a to b (down its own -y) that bends in the plane of n
function bone(out, a, b, n) { D.subVectors(a, b).normalize(); C.copy(n).addScaledVector(D, -n.dot(D)).normalize(); E.crossVectors(C, D); return out.setFromRotationMatrix(M.makeBasis(C, D, E)); }
function arm(P, R, s, ua, wrist, pole) { // shoulder, elbow, wrist; what cannot be reached is not reached
  const S = P[ua], a = UP * s, b = FORE * s; T.subVectors(wrist, S); let d = T.length(); const m = (a + b) * .985; if (d > m) d = m; T.normalize(); const c = min(1, max(-1, (a * a + d * d - b * b) / (2 * a * d)));
  F.copy(pole).addScaledVector(T, -pole.dot(T)).normalize(); const el = G.copy(S).addScaledVector(T, a * c).addScaledVector(F, a * sqrt(1 - c * c)), w = wrist.copy(S).addScaledVector(T, d), n = F.cross(T).normalize().clone(); bone(R[ua], S, el, n); bone(R[ua + 2], el, w, n);
}
const T0 = new V(), N0 = new V(), sinp = x => Math.sin(min(1, x) * Math.PI);
const gun = new QT(), at = new V(), low = new QT(), to = new V(), wr = new V(), wl = new V(), pole = new V(), g1 = new V();
export { hand, arm, bone }; // for acts.js: hands that work
export function stance(q, u) {
  const L = LONG[u.gun], S = SHORT[u.gun]; if (q.rag) { q.gunIn = null; return false; } if (!L && !S) return other(q, u); if (u.sw > 0) { q.gunIn = null; return false; } const o = q.pose, P = o.P, R = o.R, s = q.s, h = q.gunIn || (q.gunIn = { k: u.aim === 0 ? 0 : 1, t: o.t, p: new V(), r: new QT(), w: new V() });
  h.k += ((u.aim === 0 ? 0 : 1) - h.k) * (1 - exp(-9 * min(.2, max(0, o.t - h.t)))); h.t = o.t; const k = h.k * h.k * (3 - 2 * h.k), pitch = max(-.9, min(.9, u.pitch || 0)); YAW.setFromAxisAngle(Y, q.yaw);
  // the chest turns its left shoulder forward and leans into it
  A.copy(X).applyQuaternion(YAW); R[CHEST].premultiply(q0.setFromAxisAngle(Y, L ? -.30 - .20 * k : -.12 * (1 - k))).premultiply(q0.setFromAxisAngle(A, -.05 - .06 * k + pitch * .25 * k)); q.gunJoin(q);
  gun.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch)); low.copy(YAW).multiply(q0.setFromAxisAngle(Y, L ? .62 : .25)).multiply(q0.setFromAxisAngle(X, L ? -.62 : -.85));
  if (L) { // from the hollow of the shoulder forward
    at.set(.128, .408, -.062).multiplyScalar(s).applyQuaternion(R[CHEST]).add(P[CHEST]); at.sub(A.set(0, L[1], L[0]).applyQuaternion(gun)); to.set(.120, .315, -.105).multiplyScalar(s).applyQuaternion(R[CHEST]).add(P[CHEST]).sub(A.set(0, L[1], L[0]).applyQuaternion(low));
  } else { at.set(.03, .06 - S, -.50).applyQuaternion(gun).add(A.set(0, .10 * s, 0)).add(P[HEAD]); to.set(.03, -.36 * s, -.34 * s).applyQuaternion(YAW).add(P[HEAD]); }
  const kick = min(1, max(0, u.kick || 0)); if (kick > 0) { const b = kick * kick; at.add(A.set(0, .004, L ? .022 : .035).multiplyScalar(b).applyQuaternion(gun)); gun.multiply(q0.setFromAxisAngle(X, (L ? .035 : .16) * b)); }
  at.lerpVectors(to, at, k); gun.copy(low.slerp(gun, k));
  // the head comes down to the sights
  q1.copy(gun).multiply(q0.setFromAxisAngle(Z, L ? -.24 : -.04)).multiply(q0.setFromAxisAngle(X, L ? -.24 : -.05)); R[HEAD].slerp(q1, k * .92);
  // the hands: the wrist is a palm's length behind what it holds
  const j = STOCK[u.gun] ? 3 : 0; hand(R[HAR], f0[j], n0[j], 0, gun); wr.copy(c0[j]).addScaledVector(f0[j], -.076).applyQuaternion(gun).add(at); arm(P, R, s, UAR, wr, pole.set(.62 - .1 * k, -1, .30).applyQuaternion(YAW));
  const i = !L ? 2 : FRONT[u.gun] ? 4 : 1; hand(R[HAL], f0[i], n0[i], 1, gun);
  if (L) { const back = z => (i === 4 ? wl.set(-.033, L[2], L[3] - .010).addScaledVector(f0[4], -.076) : wl.set(0, L[2], z).addScaledVector(f0[1], -.082).addScaledVector(n0[1], -.020)).applyQuaternion(gun).add(at); let z = L[3]; for (let j = 0; i === 1 && j < 7 && back(z).distanceTo(P[UAL]) > .505 * s && z < -.13; j++) z += .035; back(z); } // as far forward as the arm goes without being stretched
  else wl.set(-.030, -.055, -.012).addScaledVector(f0[2], -.074).addScaledVector(n0[2], -.012).applyQuaternion(gun).add(at);
  if (u.load > 0 && u.load < 1) { // the left hand goes to the gun, to the belt for what is needed, back to the gun, and then where it was
    const m = L ? LOAD[u.gun] || LOAD.rifle : LOAD.pistol, c = u.load * (m[3] || 1) % 1, on = g1.set(m[0], m[1], m[2]).addScaledVector(f0[2], -.074).applyQuaternion(gun).add(at), belt = T0.set(-.20, -.12, -.14).multiplyScalar(s).applyQuaternion(R[CHEST]).add(P[CHEST]), e = t => t * t * (3 - 2 * t);
    if (c < .22) wl.lerp(on, e(c / .22)); else if (c < .45) wl.lerpVectors(on, belt, e((c - .22) / .23)); else if (c < .55) wl.copy(belt); else if (c < .80) wl.lerpVectors(belt, on, e((c - .55) / .25)); else { const k_ = e((c - .80) / .20); wl.lerpVectors(on, A.copy(wl), k_); }
  }
  arm(P, R, s, UAL, wl, pole.set(-.35, -1, .12).applyQuaternion(YAW)); h.p.copy(at); h.w.copy(wr); h.r.copy(gun); return true;
}
// an axe, a bow, a rocket launcher ...: q.gunIn as above, k is unused
const swing = (u, T) => { const t = 1 - min(1, u.sw / T); return t < .4 ? [t / .4, 0] : [1, min(1, (t - .4) / .28), max(0, (t - .72) / .28)]; }; // raised, brought down, back again
function other(q, u) {
  const id = u.gun, o = q.pose, P = o.P, R = o.R, s = q.s, two = SWING[id]; if (two === undefined && !HIP[id] && !ONE[id] && id !== 'bow' && id !== 'launcher') { q.gunIn = null; return false; }
  const h = q.gunIn || (q.gunIn = { k: 1, t: o.t, p: new V(), r: new QT(), w: new V() }), pitch = max(-.9, min(.9, u.pitch || 0)), aim = u.aim === 0 ? 0 : 1; h.k += (aim - h.k) * (1 - exp(-9 * min(.2, max(0, o.t - h.t)))); h.t = o.t; const k = h.k * h.k * (3 - 2 * h.k);
  YAW.setFromAxisAngle(Y, q.yaw); A.copy(X).applyQuaternion(YAW); const turn = (y, lean) => { R[CHEST].premultiply(q0.setFromAxisAngle(Y, y)).premultiply(q0.setFromAxisAngle(A, lean)); q.gunJoin(q); };
  const chest = (v, x, y, z) => v.set(x, y, z).multiplyScalar(s).applyQuaternion(YAW).add(P[CHEST]), wrist = (v, x, y, z, f, n, a, b) => v.set(x, y, z).addScaledVector(f, -a).addScaledVector(n, -b).applyQuaternion(gun).add(at);
  if (two !== undefined) { // carried slantwise; lifted over the right shoulder and brought down
    let up = 0, dn = 0; if (u.sw > 0) { const [a, b, c = 0] = swing(u, .42); up = a * a * (3 - 2 * a); dn = b * b * (1 - c); up *= 1 - c; } const hi = up * (1 - dn), lo = up * dn; turn(-.35 * hi + .45 * lo, .10 * hi - .30 * lo);
    if (two) { chest(at, .10 + .10 * hi - .10 * lo, .02 + .42 * hi - .02 * lo, -.24 - .06 * hi - .20 * lo); gun.copy(YAW).multiply(q0.setFromAxisAngle(Z, .75 * (1 - lo) - .95 * hi)).multiply(q0.setFromAxisAngle(X, -.25 + .95 * hi - 1.45 * lo)); }
    else { chest(at, .20 - .02 * lo, .02 + .44 * hi + .10 * lo, -.22 - .02 * hi - .26 * lo); gun.copy(YAW).multiply(q0.setFromAxisAngle(X, -.45 + 1.0 * hi - 1.0 * lo)); }
    hand(R[HAR], T0.set(-.25, .1, -1).normalize(), RIGHT, 0, gun); wrist(wr, .022, 0, .006, T0, RIGHT, .078, 0); arm(P, R, s, UAR, wr, pole.set(.6, -1, .5).applyQuaternion(YAW));
    if (two) { const f = T0.set(.25, .1, -1).normalize(), n = N0.set(1, 0, 0); hand(R[HAL], f, n, 1, gun); let y = two; for (let j = 0; j < 6; j++) { wrist(wl, -.022, y, .006, f, n, .078, 0); if (wl.distanceTo(P[UAL]) < .5 * s || y < .10) break; y -= .03; } arm(P, R, s, UAL, wl, pole.set(-.6, -1, .3).applyQuaternion(YAW)); }
  } else if (id === 'bow') { // held out in the left hand, the right one at the string
    turn(-.75 * k, 0); gun.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch * k - .5 * (1 - k))).multiply(q0.setFromAxisAngle(Z, -.12 - .5 * (1 - k))); A.set(-.02, .02, -.56).applyQuaternion(q1.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch))).multiplyScalar(s).add(P[UAL]); A.lerp(chest(B, -.16, .02, -.32), 1 - k); at.copy(A); const D0 = min(.36, .30 + .06 * k); q1.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch)); R[HEAD].slerp(q1, k * .8);
    const f = T0.set(.25, .12, -1).normalize(), n = N0.set(1, 0, .1).normalize(); hand(R[HAL], f, n, 1, gun); wrist(wl, -.022, 0, .01, f, n, .078, 0); arm(P, R, s, UAL, wl, pole.set(-.8, -.6, .1).applyQuaternion(YAW));
    const g = T0.set(-.25, .05, -1).normalize(), m = N0.set(-1, 0, .1).normalize(); hand(R[HAR], g, m, 0, gun); wrist(wr, .014, .05, D0, g, m, .085, 0); arm(P, R, s, UAR, wr, pole.set(.9, -.2, .5).applyQuaternion(YAW));
  } else if (id === 'launcher') { // the tube lies on the shoulder
    turn(-.22, -.05); gun.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch * k + .30 * (1 - k))); at.set(.165, .425, -.02).multiplyScalar(s).applyQuaternion(R[CHEST]).add(P[CHEST]).sub(A.set(0, .012, .20).applyQuaternion(gun)); R[HEAD].slerp(q1.copy(gun).multiply(q0.setFromAxisAngle(Z, -.10)), k * .85);
    hand(R[HAR], f0[0], n0[0], 0, gun); wrist(wr, .033, -.045, .024, f0[0], n0[0], .076, 0); arm(P, R, s, UAR, wr, pole.set(.5, -1, .2).applyQuaternion(YAW));
    hand(R[HAL], f0[4], n0[4], 1, gun); wrist(wl, -.033, -.022, -.212, f0[4], n0[4], .076, 0); arm(P, R, s, UAL, wl, pole.set(-.3, -1, .1).applyQuaternion(YAW));
  } else if (HIP[id]) { const H = HIP[id]; // from the hip
    turn(-.30, -.06); gun.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch * .9 * k - .35 * (1 - k))); chest(at, .16, H[2], -.20); hand(R[HAR], f0[0], n0[0], 0, gun); wrist(wr, .033, -.045, .024, f0[0], n0[0], .076, 0); arm(P, R, s, UAR, wr, pole.set(.6, -.6, .8).applyQuaternion(YAW));
    const over = H[0] > 0, f = over ? T0.set(.8, -.1, -.6).normalize() : f0[1], n = over ? TOP : n0[1]; hand(R[HAL], f, n, 1, gun); wrist(wl, 0, H[0], H[1], f, n, .072, .03); arm(P, R, s, UAL, wl, pole.set(-.7, -1, .2).applyQuaternion(YAW));
  } else { // in one hand, in front of the body
    const t = u.sw > 0 ? sinp(u.sw / .42) : 0; gun.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch + t * .5)); chest(at, .19, .17 + t * .25, -.36 - t * .1); const f = T0.set(-.35, .1, -1).normalize(), n = N0.set(-1, 0, .2).normalize(); hand(R[HAR], f, n, 0, gun); wrist(wr, .024, 0, .02, f, n, .078, 0); arm(P, R, s, UAR, wr, pole.set(.45, -1, .3).applyQuaternion(YAW));
  }
  h.p.copy(at); h.w.copy(wr); h.r.copy(gun); return true;
}
export function settle(q) { const h = q.gunIn; if (h) h.p.sub(h.w); }
const FLAT = new QT().setFromAxisAngle(X, Math.PI / 2); // the bat and the pan of company.js lie along -z, not upright
export function lay(q, g, flat) { const h = q.gunIn; if (!h || q.rag) return false; g.position.copy(q.pose.P[HAR]).add(h.p); g.quaternion.copy(h.r); if (flat) g.quaternion.multiply(FLAT); return true; }

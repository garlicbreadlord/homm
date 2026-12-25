// How somebody seen from outside holds a gun: the stock in the shoulder, the cheek on it, both hands where they belong; with nobody to shoot
// at, the muzzle points at the ground. For fighters, other players and one's own body in third person.
//   stance(q, u)   after the body's own movement: true if u.gun is a gun that is held this way (then join the body again, then settle)
//                  u: {gun: id, pitch, aim: 1 at the shoulder (as if left out), 0 carried low}
//   settle(q)      after the joints are in place: remembers where the gun lies in the right hand
//   lay(q, group)  puts the gun there; false if this person holds nothing this way
import * as THREE from 'three';
import { CHEST, HEAD, UAL, UAR, FAL, FAR, HAL, HAR } from './figure.js';
const V = THREE.Vector3, QT = THREE.Quaternion, { min, max, exp, sqrt } = Math, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
// long guns: how far the butt is behind the grip and below it, where the left hand goes, height of the sights (gunsmith.js, weapons.js)
const LONG = { rifle: [.36, -.075, -.012, -.30, .066], lever: [.36, -.075, .02, -.25, .063], shotgun: [.375, -.075, -.012, -.38, .056], double: [.37, -.075, 0, -.23, .054], assault: [.28, -.03, .02, -.30, .097], lmg: [.30, -.03, .008, -.28, .094], sniper: [.345, -.05, -.012, -.30, .092], smg: [.265, -.02, -.045, -.135, .066], glauncher: [.25, -.02, -.02, -.272, .12] };
const SHORT = { pistol: .053, revolver: .066, magnum: .074 };
const UP = .272, FORE = .262, A = new V(), B = new V(), C = new V(), D = new V(), E = new V(), F = new V(), G = new V(), T = new V(), q0 = new QT(), q1 = new QT(), q2 = new QT(), YAW = new QT(), M = new THREE.Matrix4();
const f0 = [new V(.02, -.22, -1).normalize(), new V(.74, .10, -.66).normalize(), new V(.30, -.42, -.86).normalize()], n0 = [new V(-1, 0, 0), new V(-.12, 1, 0), new V(.93, .25, .20)]; // fingers and palm: right hand, left under a long gun, left round a pistol
// a hand whose fingers point along f and whose palm looks along n, both in the axes of the gun
function hand(out, f, n, left, gun) { A.copy(f); B.copy(n).addScaledVector(A, -n.dot(f)).normalize(); C.copy(B).multiplyScalar(left ? 1 : -1); D.copy(A).negate(); E.crossVectors(C, D); return out.setFromRotationMatrix(M.makeBasis(C, D, E)).premultiply(gun); }
// a bone from a to b (down its own -y) that bends in the plane of n
function bone(out, a, b, n) { D.subVectors(a, b).normalize(); C.copy(n).addScaledVector(D, -n.dot(D)).normalize(); E.crossVectors(C, D); return out.setFromRotationMatrix(M.makeBasis(C, D, E)); }
function arm(P, R, s, ua, wrist, pole) { // shoulder, elbow, wrist; what cannot be reached is not reached
  const S = P[ua], a = UP * s, b = FORE * s; T.subVectors(wrist, S); let d = T.length(); const m = (a + b) * .985; if (d > m) d = m; T.normalize(); const c = min(1, max(-1, (a * a + d * d - b * b) / (2 * a * d)));
  F.copy(pole).addScaledVector(T, -pole.dot(T)).normalize(); const el = G.copy(S).addScaledVector(T, a * c).addScaledVector(F, a * sqrt(1 - c * c)), w = wrist.copy(S).addScaledVector(T, d), n = F.cross(T).normalize().clone(); bone(R[ua], S, el, n); bone(R[ua + 2], el, w, n);
}
const gun = new QT(), at = new V(), low = new QT(), to = new V(), wr = new V(), wl = new V(), pole = new V(), g1 = new V();
export function stance(q, u) {
  const L = LONG[u.gun], S = SHORT[u.gun]; if (!L && !S || u.sw > 0 || q.rag) { q.gunIn = null; return false; } const o = q.pose, P = o.P, R = o.R, s = q.s, h = q.gunIn || (q.gunIn = { k: u.aim === 0 ? 0 : 1, t: o.t, p: new V(), r: new QT(), w: new V() });
  h.k += ((u.aim === 0 ? 0 : 1) - h.k) * (1 - exp(-9 * min(.2, max(0, o.t - h.t)))); h.t = o.t; const k = h.k * h.k * (3 - 2 * h.k), pitch = max(-.9, min(.9, u.pitch || 0)); YAW.setFromAxisAngle(Y, q.yaw);
  // the chest turns its left shoulder forward and leans into it
  A.copy(X).applyQuaternion(YAW); R[CHEST].premultiply(q0.setFromAxisAngle(Y, L ? -.30 - .20 * k : -.12 * (1 - k))).premultiply(q0.setFromAxisAngle(A, -.05 - .06 * k + pitch * .25 * k)); q.gunJoin(q);
  gun.copy(YAW).multiply(q0.setFromAxisAngle(X, pitch)); low.copy(YAW).multiply(q0.setFromAxisAngle(Y, L ? .62 : .25)).multiply(q0.setFromAxisAngle(X, L ? -.62 : -.85));
  if (L) { // from the hollow of the shoulder forward
    at.set(.108, .412, -.086).multiplyScalar(s).applyQuaternion(R[CHEST]).add(P[CHEST]); at.sub(A.set(0, L[1], L[0]).applyQuaternion(gun)); to.set(.120, .315, -.105).multiplyScalar(s).applyQuaternion(R[CHEST]).add(P[CHEST]).sub(A.set(0, L[1], L[0]).applyQuaternion(low));
  } else { at.set(.03, .06 - S, -.50).applyQuaternion(gun).add(A.set(0, .10 * s, 0)).add(P[HEAD]); to.set(.03, -.36 * s, -.34 * s).applyQuaternion(YAW).add(P[HEAD]); }
  at.lerpVectors(to, at, k); gun.copy(low.slerp(gun, k));
  // the head comes down to the sights
  q1.copy(gun).multiply(q0.setFromAxisAngle(Z, L ? -.24 : -.04)).multiply(q0.setFromAxisAngle(X, L ? -.24 : -.05)); R[HEAD].slerp(q1, k * .92);
  // the hands: the wrist is a palm's length behind what it holds
  hand(R[HAR], f0[0], n0[0], 0, gun); wr.set(.026, -.045, .012).addScaledVector(f0[0], -.076).applyQuaternion(gun).add(at); arm(P, R, s, UAR, wr, pole.set(.62 - .1 * k, -1, .30).applyQuaternion(YAW));
  const i = L ? 1 : 2; hand(R[HAL], f0[i], n0[i], 1, gun);
  if (L) { const back = z => wl.set(0, L[2] - .012, z).addScaledVector(f0[1], -.072).addScaledVector(n0[1], -.030).applyQuaternion(gun).add(at); let z = L[3]; for (let j = 0; j < 7 && back(z).distanceTo(P[UAL]) > .505 * s && z < -.13; j++) z += .035; back(z); } // as far forward as the arm goes without being stretched
  else wl.set(-.030, -.055, -.012).addScaledVector(f0[2], -.074).addScaledVector(n0[2], -.012).applyQuaternion(gun).add(at);
  arm(P, R, s, UAL, wl, pole.set(-.35, -1, .12).applyQuaternion(YAW)); h.p.copy(at); h.w.copy(wr); h.r.copy(gun); return true;
}
export function settle(q) { const h = q.gunIn; if (h) h.p.sub(h.w); }
export function lay(q, g) { const h = q.gunIn; if (!h || q.rag) return false; g.position.copy(q.pose.P[HAR]).add(h.p); g.quaternion.copy(h.r); return true; }

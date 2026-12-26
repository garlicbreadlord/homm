// Whoever drives sits in the car: hips on the seat, feet on the floor, both hands on the wheel as it turns.
// Somebody with pup.side sits beside the driver, hands in the lap.
// The pose is made in the car's own space and then carried along with it, so it leans and bounces with the car.
import * as THREE from 'three';
import { gripAt } from './snowmobile.js';
import { HIPS, CHEST, HEAD, UAL, FAL, HAL, THL, SHL, FTL, NB, JOINT, TW } from './figure.js';
const V3 = THREE.Vector3, { max, min, sqrt, cos, sin, PI } = Math, V = (x = 0, y = 0, z = 0) => new V3(x, y, z);
const a = V(), b = V(), c = V(), n = V(), p = V(), t = V(), X = V(), Y = V(), Z = V(), m = new THREE.Matrix4(), w = new THREE.Matrix4(), r = new THREE.Matrix4(), e = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
const turn = (q, x, y, z) => q.setFromEuler(e.set(x, y, z, 'YXZ'));
// closed in with a turret: nobody to be seen
export const seats = v => !!v && !v.tur && !!v.seat && !v.wreck;
// a limb from top to bottom: y up the bone, its front towards f
const bone = (q, top, bot, f) => { Y.subVectors(top, bot).normalize(); X.crossVectors(Y, f).normalize(); Z.crossVectors(X, Y); q.setFromRotationMatrix(m.makeBasis(X, Y, Z)); };
export function ride(q, v, wheel = 0) {
  const { P, R } = q.pose, s = q.s, S = v.seat, side = q.pup?.side ? -1 : 1, sx = S[0] * side, steer = side > 0 && v.steerM, hy = S[4] ?? S[1] - .70 * s, hz = S[2] + .06, floor = S[3] ?? hy - .44, by = Math.sin(q.pose.t * 1.45) * .006;
  const at = (i, o) => { const A = JOINT[i], B = JOINT[o]; P[i].set((A[0] - B[0]) * s, (A[1] - B[1]) * s, (A[2] - B[2]) * s).applyQuaternion(R[o]).add(P[o]); };
  const B = v.bars; const lean = S[5] || 0; /* under a very low roof one lies more than one sits */ P[HIPS].set(sx, hy, hz); turn(R[HIPS], B ? -.14 : .2 + lean, 0, 0); at(CHEST, HIPS); turn(R[CHEST], (B ? -.2 : .1 + lean) + by, wheel * .04, -wheel * .03); at(HEAD, CHEST); turn(R[HEAD], -.02, wheel * .22, 0);
  if (steer) w.copy(v.steerM).multiply(r.makeRotationZ(wheel));
  for (let k = 0; k < 2; k++) {
    const d = k ? 1 : -1, two = (iu, il, ie, goal, l1, l2, pole, arm) => { // two bones from their joint to a goal
      const A = P[iu]; t.subVectors(goal, A); let L = t.length(); const top = (l1 + l2) * .995; if (L > top) { t.multiplyScalar(top / L); L = top; } const ca = max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))); n.copy(t).multiplyScalar(1 / L);
      p.copy(pole).addScaledVector(n, -pole.dot(n)).normalize(); b.copy(A).addScaledVector(n, l1 * ca).addScaledVector(p, l1 * sqrt(1 - ca * ca)); c.copy(A).add(t); if (arm) p.negate();
      bone(R[iu], A, b, FR.copy(p).negate()); bone(R[il], b, c, FR); P[il].copy(b); P[ie].copy(c); };
    at(UAL + k, CHEST); at(THL + k, HIPS);
    if (B) { gripAt(v, d, wheel, a); t.subVectors(P[UAL + k], a).normalize(); a.addScaledVector(t, .075 * s); } else if (steer) { const an = .28, x = d * cos(an) * v.steerR, y = sin(an) * v.steerR; a.set(x, y, .01).applyMatrix4(w); t.subVectors(P[UAL + k], a).normalize(); a.addScaledVector(t, .075 * s); } else a.set(sx + d * .15, hy + .13, hz - .34);
    two(UAL + k, FAL + k, HAL + k, a.clone(), .272 * s, .262 * s, c.set(d * .75, -.8, .15).clone(), 1); R[HAL + k].copy(R[FAL + k]);
    if (B) a.set(sx + d * .33, floor + .1, hz - .46); else a.set(sx + d * .11, floor + .1, hz - .70 * s); two(THL + k, SHL + k, FTL + k, a.clone(), .425 * s, .4 * s, c.set(d * .22, 1, -.35).clone()); turn(R[FTL + k], .35, -d * .1, 0);
  }
  const g = v.group; for (let i = 0; i < NB; i++) { P[i].applyQuaternion(g.quaternion).add(g.position); R[i].premultiply(g.quaternion); }
}
const FR = V();
// into the picture. From the driver's own eyes the head is not drawn, and the arms are the ones already on the wheel
export function seen(q, crowd, eyes) {
  if (q.slot < 0) return; q.nohead = eyes ? 1 : 0; (crowd.cut ||= new Uint8Array(crowd.marks.length))[q.slot] = q.nohead; q.pose.write(crowd.d, q.slot, q.s); if (!eyes) return;
  if (eyes > 1) { const n = q.slot * TW * 4; for (let j = 0; j < NB * 3; j++) for (let k = 0; k < 4; k++) crowd.d[n + j * 4 + k] = 0; return; } // the arms' own body sits there instead
  for (let k = 0; k < 2; k++) for (const i of [UAL + k, FAL + k, HAL + k]) { const S = q.pose.P[UAL + k]; for (let j = 0; j < 3; j++) { const o = q.slot * TW * 4 + (i * 3 + j) * 4; crowd.d[o] = crowd.d[o + 1] = crowd.d[o + 2] = 0; crowd.d[o + 3] = j ? j === 1 ? S.y : S.z : S.x; } }
}
export function riders(W) { const M = W.people; if (!M?.crowd) return; for (const q of M.list) { const v = q.pup?.car; if (v && !q.rag) { ride(q, v, q.pup.turn || 0); seen(q, M.crowd, q.me && W.camMode ? W.arms?.seated ? 2 : 1 : 0); } } }

// The other 99 while they are in the air: near by, somebody in a jump suit with helmet and goggles, first falling on their belly, then hanging
// under a parachute; further off a plain shape. The figures are cut out of the people's own simple clothes (figure.js) when a match starts.
//   J = new Jumpers(W, COUNT)   J.add(scene, colours)   J.draw(all, t, eye)   J.hide()   J.mine: a parachute of its own for the player
//   each of all: {i, x, y, z, air, open, sail 0..1 how far the parachute has filled}
import * as THREE from 'three';
import { BIT, JOINT, HIPS, CHEST, HEAD, UAL, UAR, FAL, FAR, HAL, HAR, THL, THR, SHL, SHR, FTL, FTR } from './figure.js';
const { sin, cos, max, min, abs, PI } = Math, V = THREE.Vector3, QT = THREE.Quaternion, X = new V(1, 0, 0), Z = new V(0, 0, 1), Y = new V(0, 1, 0);
const NEAR = 75, MOST = 30, SUITS = ['#5b6148', '#46566a', '#6d5a44', '#71403a', '#7a735f', '#4b4f57', '#54674f', '#6a6f78'], MEAN = .115; // how light the suits are on the whole, so that what is not cloth can keep its own colour under them
const UPPER = { [UAL]: CHEST, [UAR]: CHEST, [HEAD]: CHEST, [CHEST]: HIPS, [FAL]: UAL, [FAR]: UAR, [HAL]: FAL, [HAR]: FAR, [THL]: HIPS, [THR]: HIPS, [SHL]: THL, [SHR]: THR, [FTL]: SHL, [FTR]: SHR };
// turns of the joints, sideways (z) and forward (x), for the right side; the left one is its mirror image
const HANG = { chest: [0, .06], head: [0, .22], arm: [2.55, .25], fore: [3.32, .20], thigh: [.10, .42], shin: [.05, -.22], foot: [.05, -.55] };
const FALL = { chest: [0, -.12], head: [0, .55], arm: [1.62, -.30], fore: [2.75, -.12], thigh: [.38, -.06], shin: [.30, -1.0], foot: [.30, -1.5] };
function posed(crowd, S, whole, up) {
  const R = [], P = [], q = (z, x) => new QT().setFromAxisAngle(Z, z).multiply(new QT().setFromAxisAngle(X, x)), set = (a, b, [z, x]) => { R[a] = q(-z, x); R[b] = q(z, x); };
  R[HIPS] = new QT(); R[CHEST] = q(...S.chest); R[HEAD] = q(...S.head); set(UAL, UAR, S.arm); set(FAL, FAR, S.fore); set(HAL, HAR, S.fore); set(THL, THR, S.thigh); set(SHL, SHR, S.shin); set(FTL, FTR, S.foot);
  P[HIPS] = new V(...JOINT[HIPS]); for (const j of [CHEST, HEAD, UAL, UAR, FAL, FAR, HAL, HAR, THL, THR, SHL, SHR, FTL, FTR]) { const a = UPPER[j]; P[j] = new V(...JOINT[j]).sub(new V(...JOINT[a])).applyQuaternion(R[a]).add(P[a]); }
  const g = crowd.far.geometry, p = g.attributes.position, n = g.attributes.normal, s = g.attributes.aS, need = g.attributes.aV.array, I = g.index.array, WEAR = BIT.sweater | BIT.trousers | BIT.head0 | 1024 | 2048, O = [], N = [], C = [], K = [], at = new Map(), a = new V(), b = new V(), m = new V(), c = new THREE.Color();
  const point = i => {
    if (at.has(i)) return at.get(i); const j = Math.round(s.getX(i)), k = Math.round(s.getY(i)), w = s.getZ(i), y = p.getY(i), z = p.getZ(i), f = s.getW(i), put = (o, l, t) => { o.fromBufferAttribute(t ? n : p, i); if (!t) o.sub(m.set(...JOINT[l])); o.applyQuaternion(R[l]); if (!t) o.add(P[l]); return o; };
    put(a, j).multiplyScalar(1 - w).addScaledVector(put(b, k), w); a.y -= up; a.applyQuaternion(whole); O.push(a.x, a.y, a.z); put(a, j, 1).multiplyScalar(1 - w).addScaledVector(put(b, k, 1), w).normalize().applyQuaternion(whole); N.push(a.x, a.y, a.z);
    const head = f > 11.5 && f < 13.7; c.set('#ffffff'); if (f > 13.7) c.set(need[i] === 2048 ? '#3a3d40' : '#24272a').multiplyScalar(1 / MEAN); else if (f > 6.5 && f < 7.5) c.set('#1e1d1c').multiplyScalar(1 / MEAN); else if (f > 1.5 && f < 2.5) c.set('#1b1c1e').multiplyScalar(1 / MEAN); else if (head) c.set(f > 12.5 ? '#2a211a' : z < -.075 && y > 1.617 && y < 1.672 ? '#0c0f14' : y < 1.60 && z > -.10 || y > 1.69 ? '#24262a' : '#b98a6c').multiplyScalar(1 / MEAN);
    C.push(c.r, c.g, c.b); at.set(i, O.length / 3 - 1); return O.length / 3 - 1;
  };
  for (let i = 0; i < I.length; i += 3) { const b_ = need[I[i]], f = s.getW(I[i]); if (b_ && !(b_ & WEAR) || f > 12.5 && f < 13.7) continue; K.push(point(I[i]), point(I[i + 1]), point(I[i + 2])); } // the hair is under the helmet
  // the harness: two straps over the shoulders and one round each thigh are too thin to be seen from here; the lines end at the shoulders
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(O, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setIndex(K); return o;
}
// A parachute: cells filled with air, side by side, bent into a bow; each is a wing seen from its end. Lines run down to the shoulders
export function canopy(own, far) { // own: the player's, seen from below by somebody whose eyes are where the straps would be; far: a simple one
  const P = [], C = [], I = [], CELLS = 11, ACROSS = far ? 1 : 3, m = far ? 2 : 6, deep = 2.5, push = (x, y, z, c) => { P.push(x, y, z); C.push(c, c, c); return P.length / 3 - 1; };
  const bow = u => { const a = (u - .5) * 1.95; return [sin(a), cos(a)]; }, wing = v => .30 * (1.48 * Math.sqrt(v) - .63 * v - 1.76 * v * v + 1.42 * v ** 3 - .51 * v ** 4) * 1.6; // v from the front edge to the back one
  const place = (u, v, top) => { const [s, c] = bow(u), e = abs(u - .5) * 2, puff = top ? .10 * sin(((u * CELLS) % 1 || 0) * PI) * min(1, (1 - v) * 3) : .03 * sin(((u * CELLS) % 1 || 0) * PI), r = 3.75 + (top ? wing(v) * (1 - .35 * e * e) + puff : -puff * .4), d = deep * (1 - .22 * e ** 3); return [s * r, c * r + 1.95, (v - .42) * d + .12]; };
  for (const top of far ? [1] : [1, 0]) { // the colours change from cell to cell, so the points between two are there twice; their normals are made one below
    const M = top ? m : 2; for (let k = 0; k < CELLS; k++) { const c = (k === 5 ? 1.25 : k % 2 ? 1 : .80) * (top ? 1 : .86), o = P.length / 3; for (let i = 0; i <= ACROSS; i++) for (let j = 0; j <= M; j++) { const u = (k + min(.9999, i / ACROSS)) / CELLS, v = (j / M) ** 1.5; push(...place(i === ACROSS ? u + 1e-5 : u, v, top), c); } const w = M + 1; for (let i = 0; i < ACROSS; i++) for (let j = 0; j < M; j++) { const a = o + i * w + j; if (top) I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); else I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
  }
  const cloth = P.length / 3; for (let i = 0; i <= CELLS; i += 1) for (const v of [.10, .72]) { if (i % 2 && (far || v > .5)) continue; const [x, y, z] = place(min(.9999, i / CELLS), v, 0), s = x < 0 ? -.21 : .21, h = .62, r = own ? .005 : .010; const a = push(s, h, 0, .10), b = push(s + r, h, r, .10), c = push(x + r, y, z + r, .10), d = push(x, y, z, .10); I.push(a, b, c, a, c, d); } // lines
  if (!own) for (const s of [-.21, .21]) { const a = push(s * .82, -.02, .03, .07), b = push(s * .82 + .03, -.02, .03, .07), c = push(s + .02, .62, 0, .07), d = push(s, .62, 0, .07); I.push(a, b, c, a, c, d); } // the straps they are tied to
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal, by = new Map(); for (let i = 0; i < cloth; i++) { const k = (i < CELLS * (ACROSS + 1) * (m + 1) ? 't' : 'b') + [0, 1, 2].map(c => Math.round(P[i * 3 + c] * 200)).join(); (by.get(k) || by.set(k, []).get(k)).push(i); } for (const L of by.values()) if (L.length > 1) { const v = new V(); for (const i of L) v.add(new V().fromBufferAttribute(N, i)); v.normalize(); for (const i of L) N.setXYZ(i, v.x, v.y, v.z); } return g;
}
// from far away
function plain() { const L = [new THREE.CapsuleGeometry(.17, .42, 2, 6).translate(0, -.30, .02), new THREE.SphereGeometry(.12, 6, 5).translate(0, .20, 0), new THREE.CapsuleGeometry(.075, .75, 1, 5).rotateX(.25).translate(-.11, -1.0, -.1), new THREE.CapsuleGeometry(.075, .75, 1, 5).rotateX(.05).translate(.11, -1.0, -.05), new THREE.CapsuleGeometry(.05, .45, 1, 4).rotateZ(.25).translate(-.24, .24, 0), new THREE.CapsuleGeometry(.05, .45, 1, 4).rotateZ(-.25).translate(.24, .24, 0)], P = [], N = [], C = [], I = []; for (const g of L) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + o); } for (let i = 0; i < P.length; i++) C.push(1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; }
const M4 = new THREE.Matrix4(), Q = new QT(), Q2 = new QT(), B = new V(), S = new V(1, 1, 1);
export class Jumpers {
  constructor(W, count) {
    const mat = o => W.patch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .8, ...o }), {}), many = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.count = 0; o.name = 'jumpers'; return o; }, cloth = mat({ side: 2, roughness: .62 }), suit = mat({ roughness: .85 }), wing = canopy();
    this.sails = many(canopy(0, 1), cloth, count);
    this.chutes = many(wing, cloth, count); this.chutes.castShadow = true; this.hang = many(posed(W.people.crowd, HANG, new QT(), 1.42), suit, MOST); this.fall = many(posed(W.people.crowd, FALL, new QT().setFromAxisAngle(X, -1.38), 1.15), suit, MOST); this.rest = many(plain(), suit, count);
    this.mine = new THREE.Mesh(canopy(1), mat({ side: 2, roughness: .62, color: '#d8503a' })); this.mine.castShadow = true; this.mine.visible = false; this.suits = SUITS.map(c => new THREE.Color(c)); this.all = [this.chutes, this.sails, this.hang, this.fall, this.rest];
  }
  add(scene) { for (const m of this.all) scene.add(m); scene.add(this.mine); this.mine.visible = false; }
  remove(scene) { for (const m of this.all) scene.remove(m); scene.remove(this.mine); }
  hide() { for (const m of this.all) { m.count = 0; m.visible = false; } }
  draw(all, t, eye) {
    for (const m of this.all) m.count = 0; const put = (m, c) => { m.setMatrixAt(m.count, M4); m.setColorAt(m.count++, c); };
    for (const f of all) {
      if (!f.air) continue; const s = f.sail || 0, w = f.i * 1.7, near = Math.hypot(f.x - eye.x, f.y - eye.y, f.z - eye.z) < NEAR, sway = f.open ? .05 + .22 * (1 - s) : 0; Q.setFromAxisAngle(Y, f.i + (f.open ? sin(t * .21 + w) * .5 : t * .12 * (f.i % 2 ? 1 : -1))); Q.multiply(Q2.setFromAxisAngle(Z, sin(t * 1.1 + w) * (sway + (f.open ? 0 : .10)))).multiply(Q2.setFromAxisAngle(X, sin(t * .8 + w * 2) * (sway + (f.open ? 0 : .07)) * .8));
      B.set(f.x, f.y, f.z); M4.compose(B, Q, S.set(1, 1, 1)); const suit = this.suits[f.i % this.suits.length], own = near ? f.open ? this.hang : this.fall : this.rest, m = own.count < own.instanceMatrix.count ? own : this.rest;
      if (m === this.rest && !f.open) { Q.multiply(Q2.setFromAxisAngle(X, -1.38)); M4.compose(B, Q, S); } put(m, suit);
      if (f.open) { const k = .12 + .88 * s; M4.compose(B, Q, S.set(k, .55 + .45 * s, .3 + .7 * s)); put(near ? this.chutes : this.sails, f.cap); }
    }
    for (const m of this.all) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
  }
}

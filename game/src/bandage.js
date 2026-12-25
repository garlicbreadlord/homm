// A gauze bandage for the player's own arm: the roll in the right hand, the wrap on the left forearm over the sleeve, and
// the loose stretch between the two. No model files: the wrap is laid on the sleeve of handmodel.js as it is, and bends with it.
//   const B = new Bandage(arm.sleeve); arm.g.add(B.wrap); group.add(B.roll, B.link)
//   B.set(k)              how much is wound on, 0 to 1 (three turns, from the wrist up). 0 hides the wrap
//   B.follow()            after every arm.solve() while the wrap shows: lays it on the bent sleeve
//   B.tip                 {p, n, t}: where the gauze leaves the arm, away from the arm, and the way it is being wound (camera space, as the arm)
//   B.place(gap)          puts the roll where the winding wants it, gap metres from the arm, with its axis along the arm, and the link between
//   B.stretch()           only the link, when the roll has been put somewhere by hand
//   B.roll                a mesh, axis along its own z, 6 cm long; it gets thinner as k grows
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TURNS = 3, SEG = 24, N = TURNS * SEG, WIDE = .050, PITCH = .031, Z0 = .036, ACROSS = [0, .001, .02, .24, .5, .76, .98, .999, 1], M = ACROSS.length;
const a0 = V(), b0 = V(), q0 = new THREE.Quaternion(), X = V(), Y = V(), Zz = V();
let MAT = null;
// The weave: 24 threads each way, over and under, with gaps one can nearly see through; pressed creases along
function gauze() {
  if (MAT) return MAT; const S = 256, T = 24, c = new Uint8Array(S * S * 4), n = new Uint8Array(S * S * 4), h = new Float32Array(S * S), rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * T, v = y / S * T, iu = Math.floor(u), iv = Math.floor(v), du = u - iu - .5 + .10 * Math.sin(v * .8 + iu * 2.4) * Math.sin(PI * y / S), dv = v - iv - .5 + .10 * Math.sin(u * .8 + iv * 1.7) * Math.sin(PI * x / S), over = (iu + iv) % 2;
    const wu = .31 + .08 * rnd(iu), wv = .31 + .08 * rnd(iv + 50), tu = Math.max(0, 1 - (du / wu) ** 2), tv = Math.max(0, 1 - (dv / wv) ** 2), hu = tu ? Math.sqrt(tu) * (.6 + .4 * (over ? 1 : -1) * Math.cos(PI * dv)) : 0, hv = tv ? Math.sqrt(tv) * (.6 + .4 * (over ? -1 : 1) * Math.cos(PI * du)) : 0, H = Math.max(hu, hv), i = y * S + x;
    h[i] = H; const l = .60 + .40 * Math.min(1, H * 1.25) - .05 * rnd(hu > hv ? iu + 9 : iv + 70); c[i * 4] = 243 * l; c[i * 4 + 1] = 238 * l; c[i * 4 + 2] = 224 * l; c[i * 4 + 3] = 255;
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, g = (a, b) => h[((b + S) % S) * S + (a + S) % S], dx = (g(x + 1, y) - g(x - 1, y)) * .9, dy = (g(x, y + 1) - g(x, y - 1)) * .9, l = Math.hypot(dx, dy, 1); n[i] = 127.5 - 127.5 * dx / l; n[i + 1] = 127.5 - 127.5 * dy / l; n[i + 2] = 127.5 + 127.5 / l; n[i + 3] = 255; }
  const tex = (d, cs) => { const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = cs ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  MAT = new THREE.MeshStandardMaterial({ map: tex(c, 1), normalMap: tex(n), roughness: .95, metalness: 0, vertexColors: true, side: THREE.DoubleSide }); MAT.name = 'gauze'; return MAT;
}
const geom = (n, idx) => { const g = new THREE.BufferGeometry(), A = THREE.BufferAttribute; g.setAttribute('position', new A(new Float32Array(n * 3), 3)); g.setAttribute('normal', new A(new Float32Array(n * 3), 3)); g.setAttribute('uv', new A(new Float32Array(n * 2), 2)); g.setAttribute('color', new A(new Float32Array(n * 3).fill(1), 3)); g.setIndex(idx); return g; };
const grid = (a, b) => { const I = []; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const p = i * (b + 1) + j; I.push(p, p + b + 1, p + 1, p + 1, p + b + 1, p + b + 2); } return I; };

export class Bandage {
  constructor(sleeve) {
    this.S = sleeve; this.k = 0; this.tip = { p: V(), n: V(0, 1, 0), t: V(1, 0, 0), a: V(0, 0, 1) }; const mat = gauze();
    this.wrap = new THREE.Mesh(geom((N + 1) * M, grid(N, M - 1)), mat); this.roll = new THREE.Mesh(this.spool(), mat); this.link = new THREE.Mesh(geom(9 * 4, grid(8, 3)), mat);
    for (const m of [this.wrap, this.roll, this.link]) { m.frustumCulled = false; m.visible = false; } this.wrap.name = 'bandage'; this.roll.name = 'gauze roll'; this.link.name = 'gauze'; this.link.geometry.attributes.position.usage = THREE.DynamicDrawUsage; this.lay();
  }
  // how far the sleeve reaches out at height z in direction a, from its middle
  lay() {
    const { P, N: _, z: zs } = this.S, I = this.S.mesh.geometry.index.array, NZ = 30, NA = 36, z1 = Z0 + TURNS * PITCH + WIDE, R = this.R = new Float32Array(NZ * NA), C = this.C = []; let tri = []; for (let i = 0; i < I.length; i += 3) { const lo = Math.min(P[I[i] * 3 + 2], P[I[i + 1] * 3 + 2], P[I[i + 2] * 3 + 2]), hi = Math.max(P[I[i] * 3 + 2], P[I[i + 1] * 3 + 2], P[I[i + 2] * 3 + 2]); if (lo < z1 + .02 && hi > Z0 - .02) tri.push([I[i] * 3, I[i + 1] * 3, I[i + 2] * 3, lo, hi]); }
    for (let k = 0; k < NZ; k++) {
      const z = Z0 - .004 + (z1 - Z0 + .008) * k / (NZ - 1), L = []; for (const [a, b, c, lo, hi] of tri) if (lo <= z && hi >= z) { const o = []; for (const [p, q] of [[a, b], [b, c], [c, a]]) { const d = P[q + 2] - P[p + 2], t = (z - P[p + 2]) / d; if (d && t >= 0 && t <= 1) o.push(P[p] + (P[q] - P[p]) * t, P[p + 1] + (P[q + 1] - P[p + 1]) * t); } if (o.length >= 4) L.push(o); }
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const o of L) for (let i = 0; i < 4; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]); } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; C.push(cx, cy);
      for (let j = 0; j < NA; j++) { const ca = Math.cos(j / NA * 2 * PI), sa = Math.sin(j / NA * 2 * PI); let r = 0; for (const o of L) { const ax = o[0] - cx, ay = o[1] - cy, dx = o[2] - o[0], dy = o[3] - o[1], D = ca * dy - sa * dx; if (Math.abs(D) < 1e-9) continue; const s = (ax * dy - ay * dx) / D, t = (ax * sa - ay * ca) / D; if (s > r && t > -.01 && t < 1.01) r = s; } R[k * NA + j] = r; }
    }
    // pulled tight: gauze spans the hollows between folds
    for (let k = 0; k < NZ; k++) { const w = R.slice(k * NA, k * NA + NA); for (let n = 0; n < 6; n++) { const v = w.slice(); for (let j = 0; j < NA; j++) w[j] = Math.max(v[j], (v[(j + NA - 1) % NA] + v[(j + 1) % NA]) / 2 - .0002); } for (let j = 0; j < NA; j++) R[k * NA + j] = w[j]; }
    for (let n = 0; n < 2; n++) { const w = R.slice(); for (let k = 0; k < NZ; k++) for (let j = 0; j < NA; j++) R[k * NA + j] = Math.max(w[k * NA + j], w[Math.max(0, k - 1) * NA + j], w[Math.min(NZ - 1, k + 1) * NA + j], w[k * NA + (j + 1) % NA] - .0006, w[k * NA + (j + NA - 1) % NA] - .0006); } // and steps up over the cuff without the cuff coming through
    for (let n = 0; n < 2; n++) { const w = R.slice(); for (let k = 1; k < NZ - 1; k++) for (let j = 0; j < NA; j++) R[k * NA + j] = Math.max(w[k * NA + j], (w[(k - 1) * NA + j] + w[(k + 1) * NA + j]) / 2); }
    const at = (z, a) => { const f = Math.min(NZ - 1.001, Math.max(0, (z - Z0 + .004) / (z1 - Z0 + .008) * (NZ - 1))), k = Math.floor(f), t = f - k, g = ((a / (2 * PI)) % 1 + 1) % 1 * NA, j = Math.floor(g) % NA, u = g - Math.floor(g), e = (j + 1) % NA, r = (R[k * NA + j] * (1 - u) + R[k * NA + e] * u) * (1 - t) + (R[(k + 1) * NA + j] * (1 - u) + R[(k + 1) * NA + e] * u) * t; return [C[k * 2] + (C[k * 2 + 2] - C[k * 2]) * t, C[k * 2 + 1] + (C[k * 2 + 3] - C[k * 2 + 1]) * t, r]; };
    const g = this.wrap.geometry.attributes, B = this.B = new Float32Array((N + 1) * M * 3), W = this.W = new Float32Array((N + 1) * M), K = this.K = new Uint16Array((N + 1) * M), rings = zs.map((z, i) => [z, i]).sort((a, b) => a[0] - b[0]); this.rings = rings; let len = 0, was = null;
    const first = PI * .5; // begins on top, where one sees it
    for (let i = 0; i <= N; i++) {
      const f = i / SEG, a = first + f * 2 * PI, zc = Z0 + f * PITCH; for (let j = 0; j < M; j++) {
        const u = ACROSS[j], z = zc + u * WIDE, [cx, cy, r] = at(z, a), under = f >= 1 ? Math.max(0, 1 - u / .42) : 0, edge = j === 0 || j === M - 1, o = i * M + j; // the lower edge lies on the turn before
        const lift = edge ? (under ? .0012 : .0002) : .0017 + .0013 * Math.min(1, under * 3) + .0004 * Math.sin(u * 19 + Math.sin(f * 7) * 1.5) * Math.sin(PI * u), rr = r + lift, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        B[o * 3] = x; B[o * 3 + 1] = y; B[o * 3 + 2] = z; let k = 0; while (k < rings.length - 2 && rings[k + 1][0] < z) k++; K[o] = k; W[o] = Math.min(1, Math.max(0, (z - rings[k][0]) / (rings[k + 1][0] - rings[k][0]))); if (j === 4) { if (was) len += Math.hypot(x - was[0], y - was[1]); was = [x, y]; }
      }
      for (let j = 0; j < M; j++) { const o = i * M + j, u = ACROSS[j], next = f < TURNS - 1 ? Math.min(1, Math.max(0, 1 - (PITCH / WIDE - u) / .16)) * (u < PITCH / WIDE + .02 ? 1 : 0) : 0, l = (j === 0 || j === M - 1 ? .62 : 1) * (1 - .42 * next * next); g.color.setXYZ(o, l, l, l * .985); g.uv.setXY(o, len / .034, u * WIDE / .034); }
    }
    this.len = len;
  }
  spool() { // rolled gauze: the side, and both ends with the layers showing
    const A = 20, P = [], N_ = [], U = [], C = [], I = [], ring = (r, z, nx, nz, u, c) => { for (let j = 0; j <= A; j++) { const a = j / A * 2 * PI; P.push(Math.cos(a) * r, Math.sin(a) * r, z); N_.push(Math.cos(a) * nx, Math.sin(a) * nx, nz); U.push(nz ? a / (2 * PI) * 3 : a / (2 * PI) * 4, u); C.push(c, c, c * .985); } }, band = k => { for (let j = 0; j < A; j++) { const p = k * (A + 1) + j; I.push(p, p + 1, p + A + 1, p + 1, p + A + 2, p + A + 1); } };
    const R = .020, H = .030; ring(R * .94, -H, 0, -1, 0, .8); ring(R, -H + .0015, 1, 0, 0, .9); ring(R, H - .0015, 1, 0, 1.7, .9); ring(R * .94, H, 0, 1, 1.7, .8); band(0); band(1); band(2);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const b = P.length / 3 / (A + 1), r0 = .94 - k * .21, r1 = r0 - .21; ring(R * r0, s * (H - k * .0007), 0, s, k * .4, .86); ring(R * r1, s * (H - .0016 - k * .0007), 0, s, k * .4 + .4, k === 3 ? .30 : .60); if (s > 0) band(b); else for (let j = 0; j < A; j++) { const p = b * (A + 1) + j; I.push(p, p + A + 1, p + 1, p + 1, p + A + 1, p + A + 2); } }
    const g = geom(P.length / 3, I); g.attributes.position.array.set(P); g.attributes.normal.array.set(N_); g.attributes.uv.array.set(U); g.attributes.color.array.set(C); return g;
  }
  set(k) { this.k = k = Math.min(1, Math.max(0, k)); const n = this.n = Math.round(k * N); this.wrap.visible = n > 0; this.wrap.geometry.setDrawRange(0, n * (M - 1) * 6); const r = .55 + .45 * Math.sqrt(1 - .85 * k); this.roll.scale.set(r, r, 1); this.rr = .020 * r; }
  follow() {
    const { c, q } = this.S, g = this.wrap.geometry.attributes, A = g.position.array, F = g.normal.array, B = this.B, n = (this.n + 1) * M; if (!this.n && !this.roll.visible) return;
    for (let i = 0; i < n; i++) { const o = i * 3, k = this.K[i], w = this.W[i], r0 = this.rings[k][1], r1 = this.rings[k + 1][1]; a0.set(B[o], B[o + 1], 0).applyQuaternion(q[r0]).add(c[r0]); b0.set(B[o], B[o + 1], 0).applyQuaternion(q[r1]).add(c[r1]); a0.lerp(b0, w); A[o] = a0.x; A[o + 1] = a0.y; A[o + 2] = a0.z; }
    // normals from the shape as it now is
    for (let i = 0; i <= this.n; i++) for (let j = 0; j < M; j++) { const o = (i * M + j) * 3, i0 = Math.max(0, i - 1), i1 = this.n ? Math.min(this.n, i + 1) : 0, jj = Math.min(M - 2, Math.max(1, j)), j0 = Math.max(1, jj - 1), j1 = Math.min(M - 2, jj + 1), a = (i0 * M + jj) * 3, b = (i1 * M + jj) * 3, d = (i * M + j0) * 3, e = (i * M + j1) * 3; a0.set(A[b] - A[a], A[b + 1] - A[a + 1], A[b + 2] - A[a + 2]); b0.set(A[e] - A[d], A[e + 1] - A[d + 1], A[e + 2] - A[d + 2]); a0.cross(b0).normalize(); F[o] = a0.x; F[o + 1] = a0.y; F[o + 2] = a0.z; }
    g.position.needsUpdate = g.normal.needsUpdate = true;
    const T = this.tip, o = (this.n * M + 4) * 3, i = Math.max(0, this.n - 1), l = this.rings[this.K[this.n * M + 4]][1]; T.p.set(A[o], A[o + 1], A[o + 2]); T.a.set(0, 0, 1).applyQuaternion(q[l]);
    const an = PI * .5 + this.n / SEG * 2 * PI; T.n.set(Math.cos(an), Math.sin(an), 0).applyQuaternion(q[l]); T.t.set(-Math.sin(an), Math.cos(an), 0).applyQuaternion(q[l]);
  }
  place(gap = .05) { const T = this.tip; this.roll.position.copy(T.p).addScaledVector(T.t, gap).addScaledVector(T.n, this.rr * .6); m4.makeBasis(X.copy(T.n), Y.crossVectors(T.a, T.n), T.a); this.roll.quaternion.setFromRotationMatrix(m4).multiply(q0.setFromAxisAngle(Zz.set(0, 0, 1), this.k * 14)); this.stretch(); }
  stretch() { // from the arm to the outer side of the roll, a little slack
    const L = this.link; L.visible = this.roll.visible; if (!L.visible) return; const T = this.tip, A = L.geometry.attributes.position.array, F = L.geometry.attributes.normal.array, U = L.geometry.attributes.uv, ra = X.set(0, 0, 1).applyQuaternion(this.roll.quaternion), end = Y.copy(this.roll.position); a0.copy(end).sub(T.p); a0.addScaledVector(ra, -a0.dot(ra)).normalize(); b0.crossVectors(ra, a0); if (b0.dot(T.n) < 0) b0.negate(); end.addScaledVector(b0, this.rr); const d = end.distanceTo(T.p); if (ra.dot(T.a) < 0) ra.negate();
    for (let i = 0; i <= 8; i++) for (let j = 0; j < 4; j++) { const t = i / 8, u = j / 3 - .5, o = (i * 4 + j) * 3; a0.copy(T.p).lerp(end, t).addScaledVector(T.n, .0012 - Math.sin(PI * t) * .06 * d).addScaledVector(Zz.copy(T.a).lerp(ra, t).normalize(), u * WIDE * (1 - .05 * Math.sin(PI * t))); A[o] = a0.x; A[o + 1] = a0.y; A[o + 2] = a0.z; F[o] = b0.x; F[o + 1] = b0.y; F[o + 2] = b0.z; U.setXY(i * 4 + j, (t * d + this.k * this.len) / .034, (u + .5) * WIDE / .034); }
    L.geometry.attributes.position.needsUpdate = L.geometry.attributes.normal.needsUpdate = U.needsUpdate = true;
  }
}
const m4 = new THREE.Matrix4();

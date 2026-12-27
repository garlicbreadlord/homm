// Cherry petals: they come loose from the trees round the player, drift down on the wind and lie in a pink carpet under each crown.
//   new Petals(W, scene)   needs W.scat.T (the trees)   update(dt, camera position)
import * as THREE from 'three';
import { patch } from './shaders.js';
const { sin, cos, min, max, hypot, sqrt, floor, random, PI } = Math, R = (a, b) => a + random() * (b - a), SQ = 24, G = 7, SEE = 46; // G x G points to a carpet
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const TINT = ['#f6bfce', '#fbd7df', '#f2a9bf', '#fde6ea'];
function picture() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = seeded(515); g.fillStyle = 'rgba(246,196,210,0)'; g.fillRect(0, 0, S, S);
  // most of them near the trunk and in drifts, single ones at the edge
  const D = [...Array(26)].map(() => { const a = r() * 6.28, d = sqrt(r()) * .36; return [.5 + cos(a) * d, .5 + sin(a) * d, .03 + r() * .07]; });
  for (let i = 0; i < 9000; i++) { let x, y; if (r() < .55) { const q = D[floor(r() * D.length)], a = r() * 6.28, d = sqrt(-2 * Math.log(1 - r() * .98)) * q[2] * .6; x = q[0] + cos(a) * d; y = q[1] + sin(a) * d; } else { const a = r() * 6.28, d = r() ** .72 * .485; x = .5 + cos(a) * d; y = .5 + sin(a) * d; } const e = hypot(x - .5, y - .5); if (e > .49 || e > .33 && r() < (e - .33) / .16) continue;
    g.save(); g.translate(x * S, y * S); g.rotate(r() * 6.28); const s = 1.9 + r() * 1.3; g.scale(s, s * (.6 + r() * .4)); g.fillStyle = r() < .06 ? '#d99bae' : TINT[floor(r() * 4)]; g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(.95, -.8, .75, .7, 0, 1); g.bezierCurveTo(-.75, .7, -.95, -.8, 0, -1); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export class Petals {
  constructor(W, scene) {
    this.W = W; const q = W.q, dim = q.low || q.lite || q.dim; this.trees = new Map(); this.n = q.low ? 50 : dim ? 110 : 320; this.nc = q.low ? 8 : dim ? 14 : 30; this.spots = new Array(this.nc).fill(null); this.t = 0;
    W.scat.T.list.forEach(t => { if (W.scat.fk.trees[t.k].name !== 'sakura') return; const k = floor(t.x / SQ) * 4096 + floor(t.z / SQ); (this.trees.get(k) || this.trees.set(k, []).get(k)).push(t); });
    const n = this.nc, P = new Float32Array(n * G * G * 3), U = new Float32Array(n * G * G * 2), N = new Float32Array(n * G * G * 3), I = []; for (let c = 0; c < n; c++) for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const o = (c * G + i) * G + j; U[o * 2] = i / (G - 1); U[o * 2 + 1] = j / (G - 1); N[o * 3 + 1] = 1; if (i < G - 1 && j < G - 1) I.push(o, o + 1, o + G, o + 1, o + G + 1, o + G); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
    this.rug = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map: picture(), transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 'plain', {})); this.rug.frustumCulled = false; this.rug.receiveShadow = true; this.rug.renderOrder = 1; scene.add(this.rug);
    // one petal: a small cupped leaf
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([0, .1, -1, .62, .16, -.1, 0, 0, .1, -.62, .16, -.1, .3, .12, .8, -.3, .12, .8], 3)); pg.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 3, 5, 2, 2, 5, 4]); pg.computeVertexNormals();
    this.m = new THREE.InstancedMesh(pg, patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide, emissive: 0xf7b9ca, emissiveIntensity: .12 }), 'plain', {}), this.n); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const c = new THREE.Color(); this.p = []; for (let i = 0; i < this.n; i++) { this.m.setColorAt(i, c.set(TINT[i % 4])); this.p.push({ on: 0, wait: random() * 8 }); } scene.add(this.m);
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.A = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  near(p, r) { const L = []; for (let i = floor((p.x - r) / SQ); i <= floor((p.x + r) / SQ); i++) for (let j = floor((p.z - r) / SQ); j <= floor((p.z + r) / SQ); j++) for (const t of this.trees.get(i * 4096 + j) || []) { const d = hypot(t.x - p.x, t.z - p.z); if (d < r && !t.gone) L.push([d, t]); } return L.sort((a, b) => a[0] - b[0]).map(a => a[1]); }
  lay(i, t) { const T = this.W.ter, A = this.rug.geometry.attributes.position, a = A.array, r = t ? 4.9 * t.s : 0, w = t ? t.x * 3.7 % 6.28 : 0, c = cos(w), s = sin(w); for (let u = 0; u < G; u++) for (let v = 0; v < G; v++) { const o = ((i * G + u) * G + v) * 3; if (!t) { a[o] = a[o + 1] = a[o + 2] = 0; continue; } const x = (u / (G - 1) * 2 - 1) * r, z = (v / (G - 1) * 2 - 1) * r, X = t.x + x * c - z * s, Z = t.z + x * s + z * c; a[o] = X; a[o + 1] = T.h(X, Z) + (T.lift?.(X, Z) || 0) + .02; a[o + 2] = Z; } A.addUpdateRange(i * G * G * 3, G * G * 3); A.needsUpdate = true; this.spots[i] = t; }
  update(dt, cam) {
    const W = this.W, on = !W.realm?.on && !W.flat?.on; this.m.visible = this.rug.visible = on; if (!on) return;
    if ((this.t -= dt) < 0) { this.t = .5; this.close = this.near(cam, 26); this.want = this.near(cam, SEE).slice(0, this.nc); this.rug.geometry.attributes.position.clearUpdateRanges(); }
    // one carpet moves a frame, to the nearest tree without one
    const t = this.want?.find(t => !this.spots.includes(t)); if (t) { const i = this.spots.findIndex(s => !s || !this.want.includes(s)); if (i >= 0) this.lay(i, t); }
    const L = this.close || [], wx = 1.1 + .5 * sin(W.t * .31), wz = .45 * cos(W.t * .23), P = W.player.p, spd = W.rain > .3 ? 1.6 : 1;
    this.p.forEach((q, i) => {
      if (!q.on) { if ((q.wait -= dt) > 0 || !L.length) { this.m.setMatrixAt(i, this.M.makeScale(0, 0, 0)); return; } const t = L[min(L.length - 1, floor(random() ** 1.4 * L.length))], a = R(0, 6.28), r = sqrt(random()) * 4.2 * t.s; Object.assign(q, { on: 1, x: t.x + cos(a) * r, z: t.z + sin(a) * r, y: t.y + R(2.6, 5.4) * t.s, v: R(.55, .95), a: R(0, 6.28), b: R(.8, 2.2), s: R(.011, .017), lie: 0 }); }
      if (q.lie) { if ((q.lie -= dt) < 0) { q.on = 0; q.wait = R(0, 2); } }
      else { q.a += dt * q.b * 2; const k = sin(q.a); q.x += (wx + k * .5) * dt * spd; q.z += (wz + cos(q.a * .8) * .5) * dt * spd; q.y -= q.v * (1 + .4 * k) * dt * spd; const h = W.ter.h(q.x, q.z) + .02; if (q.y < h) { q.y = h; q.lie = R(2, 7); q.a = 0; } if (hypot(q.x - P.x, q.z - P.z) > 34) { q.on = 0; q.wait = R(0, 1); } }
      this.E.set(q.lie ? 0 : sin(q.a) * 1.2, q.b * 5 + q.a * .4, q.lie ? 0 : cos(q.a * 1.3) * 1.1); this.m.setMatrixAt(i, this.M.compose(this.A.set(q.x, q.y, q.z), this.Q.setFromEuler(this.E), this.S.setScalar(q.s)));
    }); this.m.instanceMatrix.needsUpdate = true;
  }
}

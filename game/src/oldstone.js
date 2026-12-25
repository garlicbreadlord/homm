// The story's stones: a standing stone with light in its cracks. The cracks run on with every blow, so one sees how much it still takes.
// The last one hangs in the air, trembles while it is hit, and falls apart; the others topple (story.js turns their group).
//   const s = new OldStone(W, group, { last })   crack(0..1, hit)   update(dt, t)   shatter()   drop()
import * as THREE from 'three';
const { sin, cos, atan2, hypot, min, max, random, PI } = Math, TOP = 2.35, FLOAT = .4, NEXT = 220, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3();
const made = new Map(); // one set of cracks for each shape

// The model stands in a heap of pebbles, all of one piece. For the last stone the foot is drawn in to a point: it hangs there like a shard torn out of the ground
const rocks = new Map(), LOW = .95, WAYS = 24;
function shard(geo) {
  if (rocks.has(geo)) return rocks.get(geo); const p = geo.getAttribute('position'), wide = new Float32Array(WAYS).fill(0), out = new Float32Array(p.count * 3), way = (x, z) => Math.floor((atan2(x, z) / PI + 1) / 2 * WAYS) % WAYS;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), z = p.getZ(i); if (y > LOW && y < LOW + .5) { const k = way(x, z); wide[k] = max(wide[k], hypot(x, z)); } }
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < LOW) { const d = hypot(x, z) || 1, k = max(0, y) / LOW, f = min(d, wide[way(x, z)] || .3) / d * (.08 + .92 * k ** .7); x *= f; z *= f; y = max(y * .04, y); }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  /* what was under the ground is folded into the tip */ const g = new THREE.BufferGeometry(); for (const k in geo.attributes) if (k !== 'position') g.setAttribute(k, geo.attributes[k]); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); if (geo.index) g.setIndex(geo.index); rocks.set(geo, g); return g;
}

// Thin strips that lie on the stone. They start low on its broad sides and are stored in the order in which they are reached
function cracks(geo) {
  if (made.has(geo)) return made.get(geo); let s = 4711; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const body = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), segs = [];
  const at = (a, y) => { V.set(sin(a), 0, cos(a)); ray.set(new THREE.Vector3(V.x * 3, y, V.z * 3), V.clone().negate()); const h = ray.intersectObject(body)[0]; return h && { p: h.point.clone().addScaledVector(h.face.normal, .007), n: h.face.normal.clone() }; };
  const run = (a, y, da, dy, n, w, t0) => {
    let o = at(a, y); for (let i = 0; i < n && o; i++) {
      a += da + (r() - .5) * .62; y += dy + (r() - .5) * .08; if (y < .12 || y > TOP) return; const q = at(a, y); if (!q || q.p.distanceTo(o.p) > .45) return;
      segs.push({ t: t0 + i, a: o, b: q, w0: w * (1 - i / n), w1: w * (1 - (i + 1) / n) }); if (i > 1 && i % 3 === 0 && w > .012) run(a, y, (r() - .5) * .4, (r() < .5 ? -1 : 1) * .09, 5, w * .6, t0 + i + 1); o = q;
    }
  };
  for (const side of [0, PI]) for (let k = 0; k < 6; k++) run(side + (r() - .5) * 1.3, 1.05 + r() * .4, (k % 2 ? 1 : -1) * (.03 + r() * .12), (k < 3 ? 1 : -1) * (.07 + r() * .05), 14, .024, k < 2 ? 0 : 2 + k);
  segs.sort((a, b) => a.t - b.t); const P = [], c = new THREE.Vector3();
  for (const g of segs) { const d = g.b.p.clone().sub(g.a.p), e = w => c.crossVectors(d, g.a.n).normalize().multiplyScalar(w).clone(), u = e(g.w0), v = e(g.w1), q = [g.a.p.clone().sub(u), g.a.p.clone().add(u), g.b.p.clone().add(v), g.b.p.clone().sub(v)]; for (const i of [0, 1, 2, 0, 2, 3]) P.push(q[i].x, q[i].y, q[i].z); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.n = P.length / 3; body.material.dispose(); made.set(geo, out); return out;
}

export class OldStone {
  constructor(W, g, { last = 0 } = {}) {
    this.W = W; this.g = g; this.last = last; this.k = this.want = 0; this.flash = 0; const S = this.S = W.scenery?.sets?.standstone, b = this.b = new THREE.Group(); g.add(b);
    const geo = S ? last ? shard(S.near.geometry) : S.near.geometry : OldStone.plain ||= new THREE.CylinderGeometry(.24, .42, 2.3, 7).translate(0, 1.2, 0), m = this.m = new THREE.Mesh(geo, S ? S.mat : W.patch(new THREE.MeshStandardMaterial({ color: '#5a5752', roughness: .95 }))); m.castShadow = m.receiveShadow = true; b.add(m);
    this.col = new THREE.Color(last ? '#e2bcff' : '#ffbe70').multiplyScalar(last ? 2.2 : 1.7); this.mat = new THREE.MeshBasicMaterial({ color: this.col.clone(), side: THREE.DoubleSide }); const c = cracks(geo); this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', c.getAttribute('position')); this.n = c.n;
    this.lines = new THREE.Mesh(this.geo, this.mat); this.lines.frustumCulled = false; b.add(this.lines); b.position.y = last ? FLOAT : -.05; if (last) b.scale.setScalar(1.1); this.draw();
  }
  draw() { this.geo.setDrawRange(0, Math.floor(this.n / 6 * (.3 + .7 * this.k)) * 6); }
  crack(k) { this.want = min(1, k); this.flash = 1; }
  update(dt, t) {
    if (this.bits) return this.fly(dt); if (this.out) return;
    if (this.k < this.want) { this.k = min(this.want, this.k + dt * 1.6); this.draw(); } this.flash = max(0, this.flash - dt * 3); const p = .8 + .2 * sin(t * (2 + 5 * this.k)) + this.flash * 1.6; this.mat.color.copy(this.col).multiplyScalar(p); this.glow = p;
    if (this.last) { const j = (this.flash * .03 + this.k * .006); this.b.position.set((random() - .5) * j, FLOAT + .05 * sin(t * 1.1) + (random() - .5) * j, (random() - .5) * j); this.b.rotation.set(.03 * sin(t * .7), .1 * sin(t * .23), .05 + .03 * cos(t * .9)); }
    const hum = this.lp ||= this.W.sfxRaw?.loop('stone_hum', { p: this.at(), v: 0 }); hum?.set({ p: this.at(), v: (this.last ? 1 : .6) * (1 + this.k), rate: 1 + this.k * .12 });
  }
  at() { const p = this.g.position; return [p.x, p.y + 1.3, p.z]; }
  quiet() { this.out = 1; this.lp?.stop(.15); this.lp = null; this.lines.visible = false; }
  // the last stone comes apart: pieces of the same rock that fall, roll a little and stay where they are
  shatter() {
    this.quiet(); if (!this.last) return; this.b.visible = false; const F = this.S?.far || this.m, N = 12, I = this.bits = new THREE.InstancedMesh(this.S ? shard(F.geometry) : F.geometry, F.material, N); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; this.g.add(I); this.age = 0;
    this.list = Array.from({ length: N }, (_, i) => { const a = i / N * 2 * PI * 2.4, s = .16 + .2 * (1 - i / N) + random() * .05; return { x: cos(a) * .2, y: FLOAT + .3 + i / N * 2.3, z: sin(a) * .15, vx: cos(a) * (.9 + random() * 1.7), vy: 1 + random() * 2.4, vz: sin(a) * (.9 + random() * 1.7), s: [s * 1.5, s * .55, s * 1.4], q: new THREE.Quaternion().random(), ax: new THREE.Vector3(random() - .5, random() - .5, random() - .5).normalize(), w: 4 + random() * 6, r: s * .32, n: 0 }; });
    this.fly(0);
  }
  fly(dt) {
    if (this.age > 5) return; this.age += dt; const W = this.W, g = this.g.position, a = this.g.rotation.y, h = min(dt, .05);
    this.list.forEach((o, i) => {
      if (!o.done) {
        o.vy -= 9.8 * h; o.x += o.vx * h; o.y += o.vy * h; o.z += o.vz * h; o.q.premultiply(Q.setFromAxisAngle(o.ax, o.w * h)); const f = W.ter.h(g.x + o.x * cos(a) + o.z * sin(a), g.z - o.x * sin(a) + o.z * cos(a)) - g.y + o.r;
        if (o.y < f && o.vy < 0) { o.y = f; if (o.vy < -1.5 && o.n++ < 1) W.sfx.play('break_concrete_s', { p: V.set(g.x + o.x, g.y + o.y, g.z + o.z).clone(), v: .5 }); o.vy *= -.25; o.vx *= .5; o.vz *= .5; o.w *= .4; if (Math.abs(o.vy) < .4) o.done = 1; }
      }
      // a piece is a small copy of the whole stone, turned about its own middle
      S1.set(o.s[0], o.s[1], o.s[2]); M.compose(V.set(0, -1.2, 0).multiply(S1).applyQuaternion(o.q).add(new THREE.Vector3(o.x, o.y, o.z)), o.q, S1); this.bits.setMatrixAt(i, M);
    }); this.bits.instanceMatrix.needsUpdate = true;
  }
  drop() { this.lp?.stop(.2); this.lp = null; this.geo.dispose(); this.mat.dispose(); this.bits?.dispose(); }
}

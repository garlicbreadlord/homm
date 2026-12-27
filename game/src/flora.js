// Plants, logs and rocks. Geometry only: every shape is built here from seeded maths, nothing is loaded.
// Attributes on every geometry: position, normal, uv, color.
//   color.r = ambient occlusion (grass: per-blade random), color.g = wind weight, color.b = moss amount (leaves: tone of the cluster, grass: second random)
// Bark and wood uv are in texture tiles (metres / metres-per-tile), leaf card uv has the stem at (0.5, 0) growing to v = 1.
import { SPEC } from './maps/index.js';
import * as THREE from 'three';
import { LAYERS, LI } from './texlist.js';

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const tile = layer => LAYERS[LI[layer]].m;

function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.sign = () => f() < .5 ? -1 : 1;
  return f;
}
// smooth 3D value noise in -1..1
function noise3(seed) {
  const h = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 1274126177) + seed | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 2147483648 - 1 };
  const s = t => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = s(x - X), v = s(y - Y), w = s(z - Z);
    const e = (j, k) => lerp(h(X, Y + j, Z + k), h(X + 1, Y + j, Z + k), u);
    return lerp(lerp(e(0, 0), e(1, 0), v), lerp(e(0, 1), e(1, 1), v), w);
  };
}

class Mesh {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = [] }
  get count() { return this.p.length / 3 }
  vert(p, n, u, v, ao = 1, wind = 0, moss = 0) {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(ao, wind, moss);
    return this.count - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c) }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d) }
  geo() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('uv', f(this.u, 2)); g.setAttribute('color', f(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// A tube along a path. rad(t, a) gives the radius at path fraction t and angle a.
// o: sides, layer, rep (repeats round), ao(t,p), wind(t,p), moss(p,n), cap ('point' closes the end)
function tube(M, path, rad, o) {
  const S = o.sides, R = path.length, m = tile(o.layer), g = [], len = [0];
  let side = null;
  for (let r = 1; r < R; r++) len[r] = len[r - 1] + path[r].distanceTo(path[r - 1]);
  const L = len[R - 1] || 1;
  for (let r = 0; r < R; r++) {
    const d = path[Math.min(R - 1, r + 1)].clone().sub(path[Math.max(0, r - 1)]).normalize();
    if (!side) side = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0);
    side.addScaledVector(d, -side.dot(d)).normalize();
    const b = d.clone().cross(side), row = [];
    for (let s = 0; s < S; s++) {
      const a = s / S * TAU, q = rad(len[r] / L, a);
      row.push(path[r].clone().addScaledVector(side, Math.cos(a) * q).addScaledVector(b, Math.sin(a) * q));
    }
    g.push(row);
  }
  const rep = o.rep || Math.max(1, Math.round(TAU * rad(.15, 0) / m)), v0 = o.v0 || 0, base = M.count;
  for (let r = 0; r < R; r++) for (let s = 0; s <= S; s++) {
    const k = s % S, p = g[r][k];
    const e1 = g[r][(k + 1) % S].clone().sub(g[r][(k + S - 1) % S]);
    const e2 = g[Math.min(R - 1, r + 1)][k].clone().sub(g[Math.max(0, r - 1)][k]);
    const n = e1.cross(e2);
    if (n.lengthSq() < 1e-14) n.copy(p).sub(path[r]);
    n.normalize();
    const t = len[r] / L;
    M.vert(p, n, s / S * rep, v0 + len[r] / m, o.ao ? o.ao(t, p) : 1, o.wind ? o.wind(t, p) : 0, o.moss ? o.moss(p, n) : 0);
  }
  for (let r = 0; r < R - 1; r++) for (let s = 0; s < S; s++) {
    const a = base + r * (S + 1) + s, b = a + 1, c = b + S + 1, d = a + S + 1;
    M.quad(a, b, c, d);
  }
  return g;
}

// A leaf card with its stem at `at`, growing along `dir`, `w` wide across `side`. `bow` bends it, so it never shows as a flat sheet.
function card(M, at, dir, side, w, h, nrm, ao, wind, tone = .5, bow = 0) {
  const s = side.clone().multiplyScalar(w / 2), e = dir.clone().multiplyScalar(h), i = M.count, f = side.clone().cross(dir).normalize();
  const N = (p, k) => nrm(p).addScaledVector(side, k * .3).normalize(), rows = bow ? [0, .55, 1] : [0, 1];
  for (const b of rows) for (const a of [-1, 1]) {
    const p = at.clone().addScaledVector(s, a).addScaledVector(e, b).addScaledVector(f, bow * h * (b === .55 ? .16 : b ? -.1 : 0));
    M.vert(p, N(p, a), (a + 1) / 2, b, ao * (b ? 1 : .8), wind * (b ? 1 : .6), tone);
  }
  for (let r = 0; r < rows.length - 1; r++) { const q = i + r * 2; M.quad(q, q + 1, q + 3, q + 2) }
}

const pathAt = (path, t) => { const x = clamp(t, 0, .9999) * (path.length - 1), i = Math.floor(x); return path[i].clone().lerp(path[i + 1], x - i) };

/* ---------- trees ---------- */
// A tree is first described (trunk path, limbs, stubs, cards), then written out twice: full and far version.
function describeTree(s) {
  const r = rng(s.seed), N = noise3(s.seed), T = { limbs: [], stubs: [], roots: [], cards: [] };
  const H = s.h, bend = r.range(0, TAU), ph = r.range(0, TAU), am = s.bend * H;
  const at = y => {
    const t = clamp(y / H);
    return V(Math.cos(bend) * am * t * t + Math.sin(t * 5 + ph) * am * .3 * t, y, Math.sin(bend) * am * t * t + Math.cos(t * 4.2 + ph) * am * .3 * t);
  };
  // rings are packed near the ground where the roots flare
  const ys = [-.5, -.12, .12, .4, .85, 1.6];
  for (let k = 1, n = s.rings - ys.length; k <= n; k++) ys.push(1.6 + (H - 1.6) * Math.pow(k / n, 1.08));
  T.trunk = ys.map(at); T.at = at;
  const lobes = Array.from({ length: s.rootN }, (_, i) => (i + r.range(-.3, .3)) / s.rootN * TAU);
  T.rad = (y, a) => {
    const t = clamp(y / H), base = s.r * (lerp(1, s.top, Math.pow(t, s.taper)) + .22 * Math.exp(-Math.max(0, y) / 1.1));
    let lobe = 0; for (const l of lobes) lobe += Math.pow(Math.max(0, Math.cos(a - l)), 6);
    return base * (1 + Math.exp(-Math.max(-.1, y) / .32) * (.18 + .75 * Math.min(1, lobe)) + N(Math.cos(a) * 1.1, y * .7, Math.sin(a) * 1.1) * s.lump);
  };
  T.lobes = lobes;
  for (const l of lobes) {
    const L = s.r * r.range(3, 5.2), d = V(Math.cos(l), 0, Math.sin(l)), sd = V(-d.z, 0, d.x), wob = r.range(-.5, .5), q = [];
    for (let k = 0; k <= 3; k++) { const t = k / 3; q.push(d.clone().multiplyScalar(s.r * .75 + L * t).addScaledVector(sd, wob * t * t * L * .5).setY(lerp(s.r * .42, -.16, Math.pow(t, .7)))) }
    T.roots.push({ q, r: s.r * r.range(.26, .38) });
  }
  for (let k = 0; k < s.stubs; k++) {
    const y = lerp(2.2, s.crown * H * 1.05, (k + r()) / s.stubs), a = r.range(0, TAU), d = V(Math.cos(a), r.range(-.15, .45), Math.sin(a)).normalize(), L = r() < .3 ? r.range(1, 2.1) : r.range(.18, .6);
    const p = at(y), rr = T.rad(y, a), mid = d.clone().multiplyScalar(rr * .7 + L * .55).add(p); mid.y += r.range(-.1, .06) * L;
    T.stubs.push({ q: [p.clone().addScaledVector(d, rr * .7), mid, p.clone().addScaledVector(d, rr * .7 + L).add(V(0, r.range(-.2, .1) * L, 0))], r: Math.min(rr * .34, .035 + L * .03) });
  }
  s.grow(T, r, s);
  // crown centre drives the soft normals
  const c = V(); T.cards.forEach(k => c.add(k.at)); T.c = T.cards.length ? c.divideScalar(T.cards.length) : V(0, H * .8, 0);
  return T;
}
const cardAO = (T, s, k) => {
  const ax = T.at(k.at.y), out = Math.hypot(k.at.x - ax.x, k.at.z - ax.z) / (s.spread || 3), up = clamp((k.at.y / s.h - s.crown) / (1 - s.crown));
  return clamp(.38 + .45 * out + .25 * up, .3, 1);
};
function writeTree(s, T, lod) {
  const B = new Mesh(), F = new Mesh(), y0 = T.trunk[0].y, layer = s.layer, H = s.h;
  const ao = (t, p) => clamp(.45 + Math.max(0, p.y) * .4, .35, 1) * (p.y > H * s.crown ? lerp(1, .7, clamp((p.y / H - s.crown) / .3)) : 1);
  const wind = (t, p) => Math.pow(clamp(p.y / H), 2) * .25;
  const moss = s.moss ? (p, n) => clamp(n.z * .6 + .35 - p.y / 3.2) * s.moss : null;
  const S = lod ? 5 : s.sides, ring = lod ? [0, 3, 6, Math.round((T.trunk.length + 5) / 2), T.trunk.length - 1].map(i => T.trunk[i]) : T.trunk;
  const L = ring.slice(1).reduce((a, p, i) => a + p.distanceTo(ring[i]), 0);
  tube(B, ring, (t, a) => T.rad(y0 + t * L, a), { sides: S, layer, ao, wind, moss, rep: Math.max(2, Math.round(TAU * s.r * 1.1 / tile(layer))) });
  const limb = (b, sides, step) => {
    const q = step ? [b.q[0], b.q[b.q.length - 1]] : b.q;
    tube(B, q, t => lerp(b.r, b.r1 ?? b.r * .16, t), { sides, layer, ao: t => lerp(.6, .9, t), wind: (t, p) => .25 * Math.pow(clamp(p.y / H), 2) + .35 * t, rep: 1 });
  };
  if (lod) { [...T.limbs].sort((a, b) => b.r - a.r).slice(0, s.farLimbs ?? 6).forEach(b => limb(b, 3, 1)) }
  else {
    T.roots.forEach(b => tube(B, b.q, t => lerp(b.r, .02, t), { sides: 5, layer, ao: t => lerp(.55, .4, t), moss, rep: 1 }));
    T.stubs.forEach(b => limb({ ...b, r1: b.r * .1 }, 3));
    T.limbs.forEach(b => limb(b, b.sides || 3));
  }
  const nrm = p => { const a = T.at(p.y), o = p.clone().sub(T.c); o.y *= .5; return o.normalize().add(V(p.x - a.x, 0, p.z - a.z).normalize().multiplyScalar(.7)).add(V(0, .45, 0)).normalize() };
  let ks = T.cards, grow = 1;
  if (lod) { const n = Math.min(Math.round((s.far || 56) * (lod === 2 ? 2.7 : .7)), ks.length), st = ks.length / n; ks = Array.from({ length: n }, (_, i) => T.cards[Math.min(T.cards.length - 1, Math.floor((i + .5) * st))]); grow = Math.min(2.3, Math.sqrt(st) * (lod === 2 ? .92 : .8)) }
  for (const k of ks) if (k.n) { const c = k.at.clone().addScaledVector(k.dir, k.h * .5), z = grow; card(F, c.addScaledVector(k.dir, -k.h * z * .5), k.dir, k.side, k.w * z, k.h * z, () => k.n.clone(), k.ao, k.wind, k.tone, lod ? 0 : k.bow) }
  else card(F, k.at, k.dir, k.side, k.w * grow, k.h * grow, s.flatNormals ? p => { const a = T.at(p.y); return V(p.x - a.x, .2, p.z - a.z).normalize() } : nrm, cardAO(T, s, k), .3 + .5 * clamp(k.at.y / H));
  return [B.geo(), F.geo()];
}

// Broadleaf and pine crowns are built from rounded masses of foliage ("lobes") set on an outline, the way real crowns
// read from the street: each mass is lit on its outside, dark underneath and dark toward the trunk.
function growCrown(T, r, s) {
  const y0 = s.h * s.crown, y1 = s.h * 1.0, H = y1 - y0, L = [], az = r.range(0, TAU);
  const wob = a => 1 + .1 * Math.sin(a * 2 + az) + .07 * Math.sin(a * 3 + az * 2);
  const rim = (t, a) => s.spread * s.shape(clamp(t)) * wob(a);
  const nL = Math.round(s.lobes * 1.55), kr = .80;
  for (let tries = 0; L.length < nL && tries < nL * 60; tries++) {
    const t = Math.pow(r(), s.fill || 1), a = r.range(0, TAU), lr = s.lobe * kr * r.range(.6, 1.35) * (1 - .25 * t), R = Math.max(0, rim(t, a) - lr * .75), q = L.length < nL * .8 ? r.range(.86, 1) : r.range(.2, .6);
    const y = y0 + H * t - lr * .35 * t, ax = T.at(Math.min(y, s.h * .96)), p = V(ax.x + Math.cos(a) * R * q, y, ax.z + Math.sin(a) * R * q);
    if (L.some(o => o.p.distanceTo(p) < (o.r + lr) * .5 * (1 - tries / nL / 90))) continue;
    L.push({ p, r: lr, t, a, q });
  }
  if (s.flat || s.weep > .5) L.push({ p: T.at(s.h * .97), r: s.lobe * .7, t: 1, a: 0, q: 0 });
  else { // a round top: one lobe in the middle and a ring of them just below
    L.push({ p: T.at(s.h * .9), r: s.lobe * .95, t: .95, a: 0, q: 0 });
    for (let k = 0; k < 5; k++) { const a = az + k * TAU / 5 + r.range(-.3, .3), R = s.spread * r.range(.3, .42), y = s.h * r.range(.79, .87), c = T.at(y); L.push({ p: V(c.x + Math.cos(a) * R, y, c.z + Math.sin(a) * R), r: s.lobe * r.range(.8, 1.05), t: .85, a, q: .9 }) }
  }
  const mid = V(0, y0 + H * (s.heart ?? .45), 0).add(T.at(s.h * .6).setY(0));
  for (const o of L) {
    // limb: leaves the trunk lower down and sweeps up into the mass
    const d = Math.hypot(o.p.x - T.at(o.p.y).x, o.p.z - T.at(o.p.y).z), by = clamp(o.p.y - d * s.sweep, s.h * s.crown * .82, s.h * .93), b = T.at(by), R = Math.max(.012, Math.min(T.rad(by, o.a) * .55, .02 + d * .022 * (s.limb || 1)));
    if (d > .25 && L.indexOf(o) % 5) T.limbs.push({ q: [b, b.clone().lerp(o.p, .35).add(V(0, d * .1 * (s.arch ?? 1), 0)), b.clone().lerp(o.p, .72).add(V(r.range(-.1, .1) * d, d * .07 * (s.arch ?? 1), r.range(-.1, .1) * d)), o.p], r: R, sides: R > .085 ? 5 : 3 });
    const core = clamp(1 - V(o.p.x - mid.x, (o.p.y - mid.y) * .8, o.p.z - mid.z).length() / s.spread), hue = r();
    const n = Math.round(s.per * 1.62 * Math.pow(o.r / s.lobe, 1.8) * (o.q < .7 && o.q > 0 ? .5 : 1));
    for (let k = 0; k < n; k++) {
      const z = 1 - 2 * (k + r()) / n, f = k * 2.39996 + hue * 6, c = Math.sqrt(1 - z * z), u = V(Math.cos(f) * c, z, Math.sin(f) * c), loose = r() < .2, rad = o.r * (loose ? r.range(1.05, 1.42) : r.range(.45, 1.02));
      const p = o.p.clone().add(V(u.x * rad, u.y * rad * (s.flat || .8), u.z * rad)), size = s.leafSize * r.range(.62, 1.12);
      const out = p.clone().sub(mid).normalize(), dir = u.clone().multiplyScalar(.75).add(out.clone().multiplyScalar(.35)).add(V(r.range(-.8, .8), r.range(-.5, .6) - (s.weep || 0), r.range(-.8, .8))).normalize();
      const side = dir.clone().cross(u.clone().add(V(r.range(-.9, .9), r.range(-.9, .9), r.range(-.9, .9)))).normalize();
      const ao = clamp((.62 + .38 * u.y) * (1 - .55 * core) * lerp(.6, 1, clamp(rad / o.r)) + .06 + .12 * o.t, .22, 1);
      T.cards.push({ at: p.addScaledVector(dir, -size * .5), dir, side, w: size, h: size, n: u.clone().multiplyScalar(.8).addScaledVector(out, .55).add(V(0, .28, 0)).normalize(), ao, wind: .25 + .45 * o.t, tone: clamp(hue * .65 + r() * .35), bow: r.sign() });
    }
  }
}
// Spruce and fir: tiers of drooping boughs down to the ground, each a pair of long flat sprays with hanging sides
function growSpruce(T, r, s) {
  const n = s.boughs;
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1), y = s.h * lerp(s.crown, .97, Math.pow(f, .9)) + r.range(-.12, .12), a = k * 2.39996 + r.range(-.3, .3), L = s.spread * (lerp(1, .1, Math.pow(f, s.cone)) * r.range(.82, 1.12) + .02), d = V(Math.cos(a), 0, Math.sin(a)), sd = V(-d.z, 0, d.x), sag = lerp(-.42, .55, Math.pow(f, 1.3)), p0 = T.at(y), hue = r();
    const q = [0, .5, 1].map(t => p0.clone().addScaledVector(d, L * t).add(V(0, L * (sag * t + .16 * t * t), 0))); if (L > .6) T.limbs.push({ q, r: lerp(.04, .012, f) });
    const parts = L > 1.1 ? [[.3, 1], [.62, -1], [.98, 0]] : [[.75, 0]];
    for (const [t, g] of parts) for (const roll of L > .8 ? [-.55, .55] : [.3]) {
      const dir = d.clone().add(V(0, sag * .9 - .12, 0)).addScaledVector(sd, g * .45 + roll * .3).normalize(), z = clamp(L * (g ? .62 : .72), .5, 2.1) * r.range(.9, 1.15), side = sd.clone().applyAxisAngle(d, roll + r.range(-.2, .2)), at = pathAt(q, t).addScaledVector(dir, -z * (g ? .35 : .62));
      side.addScaledVector(dir, -side.dot(dir)).normalize();
      T.cards.push({ at, dir, side, w: z * .95, h: z, n: d.clone().multiplyScalar(.85).add(V(0, .55, 0)).addScaledVector(sd, roll * .5).normalize(), ao: clamp(.3 + .62 * t * (g ? .9 : 1) + .12 * f, .25, 1), wind: .15 + .3 * f, tone: clamp(hue * .6 + r() * .4), bow: -1 });
    }
  }
  for (let j = 0; j < 3; j++) { const a = j / 3 * Math.PI, p = T.at(s.h * .955); T.cards.push({ at: p, dir: V(0, 1, 0), side: V(Math.cos(a), 0, Math.sin(a)), w: .5, h: .95, n: V(Math.cos(a), .7, Math.sin(a)).normalize(), ao: 1, wind: .5, tone: .5, bow: 0 }) }
}
// dead tree: a few heavy broken limbs, ivy climbing the lower trunk
function growSnag(T, r, s) {
  for (let k = 0; k < 7; k++) {
    const y = s.h * lerp(.42, .93, k / 6), a = k * 2.4 + r(), d = V(Math.cos(a), r.range(.25, .9), Math.sin(a)).normalize(), L = r.range(.8, 3.2), p = T.at(y), sd = d.clone().cross(UP).normalize(), w = r.range(-.35, .35) * L;
    const q = [p, p.clone().addScaledVector(d, L * .45).addScaledVector(sd, w * .5), p.clone().addScaledVector(d, L).addScaledVector(sd, w * .2).add(V(0, r.range(-.1, .3) * L, 0))];
    const R = T.rad(y, a) * .42; T.limbs.push({ q, r: R, r1: R * (L < 1.5 ? .5 : .15), sides: 5 });
    if (L > 1.5) for (const t of [.5, .75]) { const b = pathAt(q, t), e = d.clone().applyAxisAngle(UP, r.sign() * r.range(.5, 1)); T.limbs.push({ q: [b, b.clone().addScaledVector(e, L * r.range(.2, .45)).add(V(0, r.range(0, .25), 0))], r: R * .35 }) }
  }
  for (let k = 0; k < 70; k++) {
    const y = Math.pow(r(), 1.5) * 4.2, a = 1.2 + r.range(-1, 1) * lerp(2.4, .7, y / 4.2), p = T.at(y), rr = T.rad(y, a) + r.range(.02, .07), o = V(Math.cos(a), 0, Math.sin(a)), z = r.range(.34, .62);
    const roll = r.range(-.8, .8), side = V(-o.z, 0, o.x), dir = V(0, 1, 0).applyAxisAngle(o, roll);
    T.cards.push({ at: p.addScaledVector(o, rr).addScaledVector(dir, -z / 2), dir: dir.addScaledVector(o, .18).normalize(), side: side.applyAxisAngle(o, roll), w: z, h: z });
  }
}

const dome = (lo, k = .5) => t => Math.pow(Math.max(0, 1 - Math.pow(Math.abs((t - lo) / (t > lo ? 1 - lo : lo + .35)), 2.1)), k); // widest at height lo
const TREES = [ // kinds 0-6 keep the order the first town used
  { name: 'pine_tall', seed: 11, layer: 'bark_pine', leaf: 'pine', h: 23, r: .34, top: .12, taper: .85, bend: .016, lump: .07, sides: 11, rings: 12, rootN: 5, stubs: 8, crown: .48, spread: 3.7, shape: t => lerp(.95, .3, Math.pow(t, 1.4)) * (.75 + .25 * Math.sin(t * 24)), lobes: 26, lobe: 1.15, per: 17, flat: .5, sweep: .15, arch: .3, leafSize: 1.45, far: 90, moss: .5, grow: growCrown },
  { name: 'pine_bent', seed: 27, layer: 'bark_pine', leaf: 'pine', h: 18, r: .28, top: .12, taper: .8, bend: .05, lump: .09, sides: 11, rings: 13, rootN: 4, stubs: 8, crown: .55, spread: 3.6, shape: t => lerp(.8, .55, t) * (.8 + .2 * Math.sin(t * 17)), lobes: 18, lobe: 1.2, per: 18, flat: .45, sweep: .2, arch: .3, leafSize: 1.4, far: 76, moss: .6, grow: growCrown },
  { name: 'spruce', seed: 42, layer: 'bark_pine', leaf: 'spruce', h: 16, r: .24, top: .07, taper: .95, bend: .01, lump: .05, sides: 9, rings: 11, rootN: 4, stubs: 0, crown: .07, spread: 3.3, cone: .95, boughs: 84, far: 120, farLimbs: 0, moss: .3, grow: growSpruce },
  { name: 'oak', seed: 5, layer: 'bark_pine', leaf: 'oak', h: 15.5, r: .46, top: .16, taper: .8, bend: .03, lump: .1, sides: 12, rings: 11, rootN: 5, stubs: 1, crown: .27, spread: 6.7, shape: dome(.42, .55), lobes: 42, lobe: 1.75, per: 21, sweep: .55, limb: 1.4, leafSize: 1.65, far: 130, moss: .5, grow: growCrown },
  { name: 'maple', seed: 63, layer: 'bark_pine', leaf: 'maple', h: 13.5, r: .3, top: .14, taper: .85, bend: .02, lump: .07, sides: 11, rings: 11, rootN: 4, stubs: 0, crown: .29, spread: 4.7, shape: dome(.38, .55), lobes: 34, lobe: 1.4, per: 20, sweep: .8, leafSize: 1.4, far: 120, moss: .25, grow: growCrown },
  { name: 'birch', seed: 81, layer: 'bark_birch', leaf: 'birch', h: 13, r: .14, top: .12, taper: .85, bend: .045, lump: .04, sides: 9, rings: 12, rootN: 4, stubs: 2, crown: .28, spread: 2.7, shape: dome(.35, .7), lobes: 26, lobe: .95, per: 15, flat: 1.1, sweep: 1.1, weep: .7, leafSize: 1.15, far: 90, moss: .1, grow: growCrown },
  { name: 'snag', seed: 99, layer: 'bark_pine', leaf: 'ivy', h: 12, r: .34, top: .42, taper: 1, bend: .03, lump: .13, sides: 12, rings: 13, rootN: 6, stubs: 7, crown: .85, spread: .5, flatNormals: 1, moss: 1, grow: growSnag },
  { name: 'elm', seed: 17, layer: 'bark_pine', leaf: 'elm', h: 17, r: .4, top: .14, taper: .8, bend: .025, lump: .08, sides: 11, rings: 11, rootN: 5, stubs: 0, crown: .3, spread: 6.4, shape: t => lerp(.38, 1, Math.pow(clamp(t / .72), .8)) * Math.pow(clamp((1.04 - t) / .32), .5), lobes: 40, lobe: 1.55, per: 19, sweep: 1.25, limb: 1.3, weep: .35, leafSize: 1.5, far: 130, moss: .3, grow: growCrown },
  { name: 'plum', seed: 23, layer: 'bark_pine', leaf: 'plum', h: 5.6, r: .12, top: .2, taper: .8, bend: .03, lump: .06, sides: 8, rings: 9, rootN: 3, stubs: 0, crown: .27, spread: 2.3, shape: dome(.45, .55), lobes: 20, lobe: .85, per: 15, sweep: .9, leafSize: .95, far: 70, moss: .1, grow: growCrown },
  { name: 'myrtle', seed: 37, layer: 'bark_birch', leaf: 'blossom', h: 4.6, r: .085, top: .25, taper: .8, bend: .06, lump: .05, sides: 8, rings: 9, rootN: 3, stubs: 0, crown: .3, spread: 1.9, shape: dome(.55, .5), lobes: 17, lobe: .72, per: 14, sweep: 1.4, leafSize: .82, far: 60, moss: 0, grow: growCrown },
  { name: 'young', seed: 51, layer: 'bark_birch', leaf: 'elm', h: 6.2, r: .065, top: .25, taper: .9, bend: .015, lump: .03, sides: 7, rings: 9, rootN: 3, stubs: 0, crown: .34, spread: 1.55, shape: dome(.4, .6), lobes: 15, lobe: .72, per: 14, sweep: 1.1, leafSize: .85, far: 60, moss: 0, grow: growCrown },
  { name: 'columnar', seed: 71, layer: 'bark_pine', leaf: 'box', h: 5.2, r: .08, top: .2, taper: 1, bend: 0, lump: .03, sides: 6, rings: 8, rootN: 3, stubs: 0, crown: .02, spread: .85, shape: t => Math.pow(1 - Math.pow(t, 2.2), .6) * .95 + .05, lobes: 26, lobe: .5, per: 11, flat: 1.3, sweep: .5, leafSize: .72, far: 70, farLimbs: 0, moss: 0, grow: growCrown },
];

// The cherries and the bamboo stand on the Japanese map only, so that no other map makes their pictures
if (SPEC?.cherry) TREES.push(
  { name: 'sakura', seed: 91, layer: 'bark_pine', leaf: 'blossom', h: 7.6, r: .25, top: .2, taper: .7, bend: .05, lump: .12, sides: 11, rings: 11, rootN: 5, stubs: 1, crown: .3, spread: 4.7, shape: dome(.5, .5), lobes: 40, lobe: 1.25, per: 21, sweep: .55, limb: 1.7, leafSize: 1.18, far: 130, moss: .3, grow: growCrown },
  { name: 'bamboo', seed: 93, layer: 'bark_birch', leaf: 'elm', tint: '#a3b558', h: 10.5, r: .05, top: .4, taper: 1, bend: .05, lump: 0, sides: 6, rings: 10, rootN: 0, stubs: 0, crown: .3, spread: 1.7, far: 90, farLimbs: 6, moss: 0, grow: growBamboo });
// Bamboo: a clump of canes that lean outwards at the top, with small sprays from half their height on
function growBamboo(T, r, s) {
  for (let k = 0; k < 7; k++) {
    const a = k * 2.39996 + r.range(-.3, .3), o = V(Math.cos(a), 0, Math.sin(a)), q0 = k ? r.range(.25, .95) : 0, H = s.h * r.range(.78, 1.04), out = r.range(.5, 1.5), at = t => o.clone().multiplyScalar(q0 + out * t * t * t).setY(H * t - .1 - .35 * t * t * t * t);
    if (k) T.limbs.push({ q: [0, .3, .55, .78, 1].map(at), r: .048, r1: .014, sides: 6 });
    for (let j = 0; j < 17; j++) { const t = lerp(.36, .99, (j + r()) / 17), p = k ? at(t) : T.at(s.h * t), b = r.range(0, TAU), d = V(Math.cos(b), r.range(-.35, .3), Math.sin(b)).normalize(), z = r.range(.75, 1.25) * lerp(1.1, .8, t), side = V(-d.z, r.range(-.5, .5), d.x).normalize();
      T.cards.push({ at: p, dir: d, side, w: z * .8, h: z, n: d.clone().multiplyScalar(.7).add(V(0, .6, 0)).normalize(), ao: clamp(.45 + .5 * t), wind: .4 + .5 * t, tone: r(), bow: r.sign() }) }
  }
}

/* ---------- logs and stumps ---------- */
// The torn end of a trunk: bark runs out in uneven splinters, the inner wood sits lower and is ragged too.
// ring: outer ring positions, axis: outward direction, c: centre, len: splinter length
function tornEnd(B, W, ring, c, axis, len, r, barkTile, rough = 1) {
  const S = ring.length, tips = [], m = tile('broken_wood');
  const lean = r.range(0, TAU), hi = k => { const a = k / S * TAU; return Math.max(.04, .42 + .4 * Math.cos(a - lean) + .16 * Math.cos(a * 3 + 1)) };
  for (let k = 0; k < S; k++) tips.push(len * hi(k) * (.12 + 1.35 * Math.pow(r(), 1.7)) * rough);
  const flip = (a, b, d, M) => { // keep faces pointing away from the axis line for bark, whatever the ring direction
    const A = V(...M.p.slice(a * 3, a * 3 + 3)), B2 = V(...M.p.slice(b * 3, b * 3 + 3)), D = V(...M.p.slice(d * 3, d * 3 + 3)), n = V(...M.n.slice(a * 3, a * 3 + 3));
    B2.sub(A).cross(D.sub(A)).dot(n) >= 0 ? M.tri(a, b, d) : M.tri(a, d, b);
  };
  const out = k => ring[k % S].clone().sub(c).addScaledVector(axis, -ring[k % S].clone().sub(c).dot(axis)).normalize();
  const tip = k => ring[k % S].clone().addScaledVector(axis, tips[k % S]).addScaledVector(out(k), -.06 * tips[k % S]);
  for (let k = 0; k < S; k++) { // bark skin
    const n0 = out(k), n1 = out(k + 1), u0 = k / S * 2, i = B.count, v = l => l / barkTile;
    B.vert(ring[k], n0, u0, 0, .85); B.vert(ring[(k + 1) % S], n1, u0 + 2 / S, 0, .85); B.vert(tip(k + 1), n1, u0 + 2 / S, v(tips[(k + 1) % S]), 1); B.vert(tip(k), n0, u0, v(tips[k]), 1);
    flip(i, i + 1, i + 2, B); flip(i, i + 2, i + 3, B);
  }
  const rows = [.985, .74, .4, 0], P = rows.map((q, j) => Array.from({ length: S }, (_, k) => {
    const rad = ring[k].distanceTo(c);
    if (!j) return tip(k).addScaledVector(out(k), -.012);
    const depth = j === 3 ? len * .12 : len * hi(k) * [0, .55, .28][j] * (k % 2 ? r.range(.55, 1.5) : r.range(.1, .8));
    return c.clone().addScaledVector(out(k), rad * q).addScaledVector(axis, depth * rough);
  }));
  for (let j = 0; j < 3; j++) for (let k = 0; k < S; k++) { // wood, flat shaded so splinters catch the light
    const a = P[j][k], b = P[j][(k + 1) % S], d = P[j + 1][(k + 1) % S], e = P[j + 1][k];
    for (const t of j === 2 ? [[a, b, d]] : [[a, b, d], [a, d, e]]) {
      const n = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).normalize(), want = axis.clone().multiplyScalar(.6).addScaledVector(out(k), -.4), i = W.count, ok = n.dot(want) >= 0;
      if (!ok) n.negate();
      n.addScaledVector(axis, .35).normalize();
      for (const p of t) W.vert(p, n, (k + (p === b || p === d ? 1 : 0)) / S * 2, p.clone().sub(c).dot(axis) / m + j * .2, lerp(1, .5, j / 3));
      ok ? W.tri(i, i + 1, i + 2) : W.tri(i, i + 2, i + 1);
    }
  }
}
function makeLog({ seed, len, r: R, sides = 20, rings = 14, bend = .06, stubs = 4, layer = 'bark_pine' }) {
  const r = rng(seed), N = noise3(seed), B = new Mesh(), W = new Mesh(), path = [];
  for (let k = 0; k < rings; k++) { const t = k / (rings - 1); path.push(V((t - .5) * len, R * .82 + Math.sin(t * 4 + seed) * R * .12, Math.sin(t * Math.PI) * bend * len)) }
  const rad = (t, a) => R * lerp(1.06, .8, t) * (1 + .1 * N(t * len * 1.4, Math.cos(a) * 1.5, Math.sin(a) * 1.5) + .05 * N(t * len * 5, Math.cos(a) * 4, Math.sin(a) * 4));
  const moss = (p, n) => clamp(n.y * 1.1 - .15 + .55 * N(p.x * 1.7, 3, p.z * 1.7));
  const g = tube(B, path, rad, { sides, layer, rep: 2, moss, ao: (t, p) => clamp(.3 + p.y / R * .5, .3, 1) });
  tornEnd(B, W, g[rings - 1], path[rings - 1], path[rings - 1].clone().sub(path[rings - 2]).normalize(), R * 1.7, r, tile(layer));
  tornEnd(B, W, g[0], path[0], path[0].clone().sub(path[1]).normalize(), R * 1.1, r, tile(layer));
  for (let k = 0; k < stubs; k++) {
    const t = r.range(.15, .85), a = r.range(-.3, Math.PI * .9), p = pathAt(path, t), d = V(r.range(-.2, .6), Math.sin(a), Math.cos(a)).normalize(), l = R * r.range(.9, 2.4), s = p.clone().addScaledVector(d, R * .7);
    tube(B, [s, s.clone().addScaledVector(d, l * .55), s.clone().addScaledVector(d, l).add(V(l * .2, 0, 0))], q => R * lerp(.24, .09, q), { sides: 6, layer, rep: 1, moss: (p2, n) => clamp(n.y * .5) });
  }
  return { parts: [{ geo: B.geo(), layer }, { geo: W.geo(), layer: 'broken_wood' }], len, r: R, h: R * 1.8, snd: 'wood' };
}
function makeStump({ seed, h, r: R, splinter, sides = 34, layer = 'bark_pine' }) {
  const r = rng(seed), N = noise3(seed), B = new Mesh(), W = new Mesh(), path = [-.25, 0, .1, .25, .5, .8, 1].map((y, i) => V(Math.max(0, y) * h * .06, i < 2 ? y : i < 4 ? y * Math.min(1, h) : y * h, 0));
  const lobes = Array.from({ length: 5 }, (_, i) => (i + r.range(-.3, .3)) / 5 * TAU), L = h + .25;
  const rad = (t, a) => { const y = t * L - .25; let l = 0; for (const q of lobes) l += Math.pow(Math.max(0, Math.cos(a - q)), 5); return R * (1 + Math.exp(-Math.max(0, y) / .2) * (.15 + .75 * Math.min(1, l)) + .1 * N(Math.cos(a) * 1.6, y * 2, Math.sin(a) * 1.6)) };
  const moss = (p, n) => clamp(.75 - p.y / (h * 1.1) + .5 * N(p.x * 3, p.y * 3, p.z * 3) + n.z * .3);
  const g = tube(B, path, rad, { sides, layer, rep: 3, moss, ao: (t, p) => clamp(.4 + p.y * 1.4, .35, 1) }), n = path.length;
  tornEnd(B, W, g[n - 1], path[n - 1], UP.clone(), splinter, r, tile(layer));
  for (const l of lobes) { const d = V(Math.cos(l), 0, Math.sin(l)), q = [0, .33, .66, 1].map(t => d.clone().applyAxisAngle(UP, t * r.range(-.25, .25)).multiplyScalar(R * .8 + R * 2.1 * t).setY(lerp(R * .4, -.12, Math.pow(t, .7)))); tube(B, q, t => lerp(R * .3, .02, t), { sides: 6, layer, rep: 1, moss: (p, k) => clamp(k.y * .8), ao: () => .55 }) }
  return { parts: [{ geo: B.geo(), layer }, { geo: W.geo(), layer: 'broken_wood' }], h: h + splinter * .6, r: R * 1.2, snd: 'wood' };
}

/* ---------- rocks ---------- */
function makeRock(o) { const a = rockGeo(o); a.lod = rockGeo({ ...o, detail: 2 }).parts; return a }
function rockGeo({ seed, size, cuts, rough, detail = 7 }) {
  const r = rng(seed), N = noise3(seed), src = new THREE.IcosahedronGeometry(1, detail).attributes.position, ids = new Map(), P = [], T = [];
  for (let i = 0; i < src.count; i++) {
    const k = [src.getX(i), src.getY(i), src.getZ(i)].map(v => Math.round(v * 1e4)).join();
    if (!ids.has(k)) { ids.set(k, P.length); P.push(V().fromBufferAttribute(src, i)) }
    T.push(ids.get(k));
  }
  const planes = Array.from({ length: cuts }, () => [V(r.range(-1, 1), r.range(-.5, 1), r.range(-1, 1)).normalize(), r.range(.58, .86)]);
  for (const p of P) {
    p.multiplyScalar(1 + .22 * N(p.x * 1.3 + 9, p.y * 1.3, p.z * 1.3));
    for (const [n, d] of planes) { const x = p.dot(n) - d; if (x > 0) p.addScaledVector(n, -x * .9) } // broken faces
    const q = p.clone(); p.multiplyScalar(1 + rough * (.6 * N(q.x * 3.1, q.y * 3.1, q.z * 3.1) + .35 * N(q.x * 6.7, q.y * 6.7, q.z * 6.7)));
    p.set(p.x * size[0] / 2, p.y * size[1] / 2 + size[1] * .3, p.z * size[2] / 2);
  }
  const Ns = P.map(() => V()), tris = [];
  for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], n = P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a])); Ns[a].add(n); Ns[b].add(n); Ns[c].add(n); tris.push([a, b, c, n]) }
  Ns.forEach(n => n.normalize());
  // uv: box projection, so vertices are split only where the projection axis changes
  const M = new Mesh(), m = tile('rock'), done = new Map();
  const get = (v, ax) => {
    const k = v * 3 + ax; if (done.has(k)) return done.get(k);
    const p = P[v], n = Ns[v], uv = ax === 0 ? [p.z, p.y] : ax === 1 ? [p.x, p.z] : [p.x, p.y];
    const i = M.vert(p, n, uv[0] / m, uv[1] / m, clamp(.35 + p.y / size[1] * .9, .3, 1), 0, clamp(n.y * 1.15 - .35 + .7 * N(p.x * 2.2, p.y * 2.2 + 5, p.z * 2.2)));
    done.set(k, i); return i;
  };
  for (const [a, b, c, n] of tris) { const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z), ax = y >= x && y >= z ? 1 : x > z ? 0 : 2; M.tri(get(a, ax), get(b, ax), get(c, ax)) }
  return { parts: [{ geo: M.geo(), layer: 'rock' }], size, r: Math.max(size[0], size[2]) / 2, h: size[1] * .8, snd: 'concrete' };
}

/* ---------- small plants ---------- */
// A leaf blade that arches over: centre line plus two edges folded slightly upward
function arch(M, o) {
  const { base, yaw, len, w, rise, droop, segs = 5, fold = .15, ao = [.35, 1], wind = .7, shape = () => 1, roll = 0 } = o, d = V(Math.cos(yaw), 0, Math.sin(yaw)), sd = V(-d.z, 0, d.x), i0 = M.count;
  for (let k = 0; k <= segs; k++) {
    const t = k / segs, p = base.clone().addScaledVector(d, len * t * lerp(1, .82, t)).add(V(0, len * (rise * t - droop * t * t), 0));
    const tan = d.clone().multiplyScalar(1 - .36 * t).add(V(0, rise - 2 * droop * t, 0)).normalize(), s = sd.clone().applyAxisAngle(tan, roll * t), up = s.clone().cross(tan).normalize(); if (up.y < 0) up.negate();
    for (const e of [-1, 0, 1]) M.vert(p.clone().addScaledVector(s, e * w / 2 * shape(t)).addScaledVector(up, Math.abs(e) * w * fold), up.clone().addScaledVector(s, -e * .3).add(V(0, .3, 0)).normalize(), (e + 1) / 2, t, lerp(ao[0], ao[1], t), wind * t * t);
  }
  for (let k = 0; k < segs; k++) for (const e of [0, 1]) { const a = i0 + k * 3 + e; M.quad(a, a + 1, a + 4, a + 3) }
}
function makeFern(seed) { const a = fernGeo(seed, 5); a.lod = fernGeo(seed, 2, 2).parts; return a }
function fernGeo(seed, segs, skip = 1) {
  const r = rng(seed), M = new Mesh(), n = 13;
  for (let k = 0; k < n; k += skip) { const inner = k > 8; arch(M, { base: V(0, .02, 0), yaw: k * 2.39996 + r.range(-.25, .25), len: inner ? r.range(.4, .6) : r.range(.7, .98), w: r.range(.26, .36) * (skip > 1 ? 1.5 : 1), rise: inner ? r.range(1.2, 1.5) : r.range(.7, 1), droop: inner ? .75 : r.range(.72, .95), segs, fold: .1, roll: r.range(-.4, .4) }) }
  return { parts: [{ geo: M.geo(), leaf: 'fern' }], h: .6, r: .85, snd: 'foliage' };
}
function makeBush(seed, h, w, n) {
  const r = rng(seed), F = new Mesh(), B = new Mesh(), c = V(0, h * .35, 0);
  for (let k = 0; k < 7; k++) { const a = k * 2.4, d = V(Math.cos(a) * w * .3, h * r.range(.5, .8), Math.sin(a) * w * .3); tube(B, [V(0, -.08, 0), d.clone().multiplyScalar(.5).add(V(0, h * .06, 0)), d], t => lerp(.016, .004, t), { sides: 4, layer: 'bark_pine', rep: 1, ao: () => .5, wind: t => t * .4 }) }
  for (let k = 0; k < n; k++) {
    const a = r.range(0, TAU), e = Math.asin(r.range(-.1, 1)), q = Math.cbrt(r.range(.12, 1)), o = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), p = V(o.x * w / 2 * q, h * .12 + o.y * h * .72 * q, o.z * w / 2 * q);
    const dir = o.clone().add(V(r.range(-.6, .6), r.range(0, .7), r.range(-.6, .6))).normalize(), side = dir.clone().cross(V(r.range(-1, 1), r.range(-.4, .4), r.range(-1, 1))).normalize(), z = r.range(.3, .48) * Math.sqrt(h);
    card(F, p.addScaledVector(dir, -z * .35), dir, side, z, z, x => x.clone().sub(c).normalize().add(V(0, .5, 0)).normalize(), clamp(.25 + q * .6 + o.y * .2, .25, 1), .25 + .4 * o.y);
  }
  return { parts: [{ geo: F.geo(), leaf: 'bush' }, { geo: B.geo(), layer: 'bark_pine' }], lod: makeShrub({ seed, h, w, n: n * .7, size: .5 * Math.sqrt(h), leaf: 'bush', up: .8, core: 0 }).lod, h, r: w / 2, snd: 'foliage' };
}
// Garden shrub: a dense shell of small cards over a dark core, so no light shows through the middle.
// shape(o) scales the outline per direction; far version uses fewer, larger cards on the same shell.
function makeShrub({ seed, h, w, d = w, n, size, leaf, boxy = 0, bloom, up = .35, core = 1 }) {
  const L5 = Array.from({ length: 7 }, (_, i) => { const a = seed + i * 2.39996, y = [.95, .55, .35, .6, .15, .3, .05][i], c = Math.sqrt(1 - y * y); return V(Math.cos(a) * c, y, Math.sin(a) * c) });
  // a bush is several rounded masses grown together, with dark folds between them
  const lobe = o => { let q = 0; for (const l of L5) q = Math.max(q, o.dot(l)); return Math.pow(Math.max(0, q), 5) };
  const mk = lod => {
    const r = rng(seed), F = new Mesh(), K = new Mesh(), N = noise3(seed), m = lod ? Math.max(8, Math.round(n / 6)) : n, z0 = size * (lod ? 2.15 : 1);
    const sq = v => Math.sign(v) * Math.pow(Math.abs(v), lerp(1, .32, boxy)), at = (o, q) => V(sq(o.x) * w / 2 * q, h * .5 + sq(o.y) * h * .5 * q, sq(o.z) * d / 2 * q);
    for (let k = 0; k < m; k++) {
      const y = 1 - 1.72 * (k + r()) / m, f = k * 2.39996, c = Math.sqrt(Math.max(0, 1 - y * y)), o = V(Math.cos(f) * c, y, Math.sin(f) * c), lb = lobe(o), bump = boxy ? 1 + .17 * N(o.x * 5 + 3, o.y * 2.5, o.z * 5) + (y > .2 ? .10 * N(o.x * 13, 7, o.z * 11) : 0) : .64 + .46 * lb + .12 * N(o.x * 3, o.y * 3, o.z * 3), shoot = r() < (boxy ? (y > .15 ? .22 : .07) : .16) ? (boxy ? r.range(1.06, y > .15 ? 1.30 : 1.14) : r.range(1.05, 1.24)) : r.range(.7, 1), p = at(o, shoot * bump), nn = o.clone();
      if (boxy) { const e = V(sq(o.x), sq(o.y), sq(o.z)), g = Math.max(Math.abs(e.x), Math.abs(e.y), Math.abs(e.z)); nn.set(Math.abs(e.x) > g * .94 ? e.x : e.x * .15, Math.abs(e.y) > g * .94 ? e.y : e.y * .15, Math.abs(e.z) > g * .94 ? e.z : e.z * .15).normalize() }
      const lay = boxy ? .95 : .55, t = V(r.range(-1, 1), r.range(-.2, 1), r.range(-1, 1)); t.addScaledVector(nn, -t.dot(nn) * lay); const dir = t.addScaledVector(nn, up * r.range(.2, 1)).normalize(), side = dir.clone().cross(nn.clone().add(V(r.range(-.5, .5), r.range(-.5, .5), r.range(-.5, .5)))).normalize(), z = z0 * r.range(.75, 1.2), H = clamp(p.y / h);
      card(F, p.addScaledVector(dir, -z * .5), dir, side, z, z, () => nn.clone().add(V(0, .3, 0)).normalize(), lerp(.4, 1, Math.pow(H, .7)) * r.range(.8, 1) * (boxy ? 1 : lerp(.5, 1, clamp(lb * 1.4))), .08 + .2 * H, r(), lod ? 0 : .8);
    }
    if (core) { const g = new THREE.IcosahedronGeometry(1, lod ? 1 : 2).attributes.position; for (let i = 0; i < g.count; i += 3) { const v = [0, 1, 2].map(j => { const o = V().fromBufferAttribute(g, i + j), p = at(o, boxy ? .66 : .7 * (.62 + .46 * lobe(o))); p.y = Math.max(-.05, p.y); return K.vert(p, o, boxy ? (p.x + p.z) * .8 : .5 + .08 * o.x, boxy ? (p.y + p.z * .3) * .8 : .5 + .08 * o.z, boxy ? .5 : .3, .05, .2) }); K.tri(...v) } }
    const P = [{ geo: F.geo(), leaf }]; if (core) P.push({ geo: K.geo(), layer: 'moss', tint: '#8fa07a', cast: true });
    if (bloom) { // flower heads: a domed picture of florets facing out, crossed by a second one for depth
      const B = new Mesh(); for (let k = 0; k < bloom.n; k++) { const y = r.range(-.1, .95), f = k * 2.39996, c = Math.sqrt(1 - y * y), o = V(Math.cos(f) * c, y, Math.sin(f) * c), p = at(o, (.64 + .46 * lobe(o)) * 1.06), R = bloom.r * r.range(1.5, 2.4), t = r();
        const up2 = V(r.range(-.3, .3), 1, r.range(-.3, .3)); up2.addScaledVector(o, -up2.dot(o) * .8).normalize(); const side = up2.clone().cross(o).normalize(), nn = x => x.clone().sub(p).normalize().multiplyScalar(.7).add(o).normalize();
        card(B, p.clone().addScaledVector(up2, -R / 2).addScaledVector(o, R * .1), up2, side, R, R, nn, 1, .2, t, lod ? 0 : 1);
        if (!lod) card(B, p.clone().addScaledVector(o, -R * .45).addScaledVector(up2, R * .06), o, side, R * .95, R, nn, .85, .2, t, 0) }
      P.push({ geo: B.geo(), leaf: 'mophead', tint: bloom.c }) }
    return P;
  };
  return { parts: mk(0), lod: mk(1), h, w, d, r: Math.max(w, d) / 2, snd: 'foliage' };
}
// Broad ribbed leaves in a low rosette
function makeHosta(seed) {
  const r = rng(seed), mk = lod => { const M = new Mesh(), n = lod ? 9 : 22; for (let k = 0; k < n; k++) { const q = Math.sqrt((k + .5) / n); arch(M, { base: V(0, .02, 0), yaw: k * 2.39996 + r.range(-.2, .2), len: r.range(.3, .42) * lerp(.7, 1.1, q), w: r.range(.17, .23) * (lod ? 1.5 : 1), rise: lerp(1.7, .75, q), droop: lerp(.8, .85, q), segs: lod ? 2 : 4, fold: .14, roll: r.range(-.3, .3), ao: [.3, 1], wind: .25 }) } return [{ geo: M.geo(), leaf: 'hosta' }] };
  return { parts: mk(0), lod: mk(1), h: .4, r: .4, snd: 'foliage' };
}
// Upright crossed cards: reeds, tall roadside grass
function makeReeds(seed, h, w, n) {
  const mk = lod => { const r = rng(seed), M = new Mesh(); for (let k = 0; k < (lod ? 3 : n); k++) { const a = k * 2.4 + r(), q = lod ? 0 : r() * w * .4, s = V(Math.cos(a), 0, Math.sin(a)), H = h * r.range(.75, 1.1); card(M, V(Math.cos(a * 3) * q, -.05, Math.sin(a * 3) * q), V(r.range(-.15, .15), 1, r.range(-.15, .15)).normalize(), s, w, H, p => V(p.x, h * .8, p.z).normalize(), 1, .8, r(), lod ? 0 : 1) }
    const g = M, P = g.p; for (let i = 0; i < g.count; i++) { const y = P[i * 3 + 1]; g.c[i * 3] = lerp(.4, 1, clamp(y / h * 1.6)); g.c[i * 3 + 1] = clamp(y / h) * .7 } return [{ geo: M.geo(), leaf: 'reed' }] };
  return { parts: mk(0), lod: mk(1), h, r: w / 2, snd: 'foliage' };
}
// Ivy on a wall: hangs on local -z = wall side, 2 m wide, h tall, thinning at the top
function makeIvyWall(seed, w, h) {
  const mk = lod => { const r = rng(seed), M = new Mesh(), n = Math.round(w * h * (lod ? 1.6 : 7)); for (let k = 0; k < n; k++) { const y = Math.pow(r(), 1.35) * h, x = r.range(-.5, .5) * w * lerp(1, .55, y / h), z = (lod ? 1 : .55) * r.range(.75, 1.2), tilt = r.range(-.7, .7), side = V(Math.cos(tilt), Math.sin(tilt), r.range(-.25, .25)).normalize(), dir = V(-Math.sin(tilt), Math.cos(tilt), r.range(-.1, .3)).normalize(); card(M, V(x, y, r.range(.04, .14)).addScaledVector(dir, -z * .5), dir, side, z, z, () => V(x * .15, .35, 1).normalize(), r.range(.65, 1), .06, r(), 0) } return [{ geo: M.geo(), leaf: 'ivy' }] };
  return { parts: mk(0), lod: mk(1), h, r: w / 2, snd: 'foliage' };
}
function lathe(M, prof, at, tilt, sides, m, ao = () => 1) { // prof: [radius, y] bottom to top along the outside
  const i0 = M.count, q = new THREE.Quaternion().setFromUnitVectors(UP, tilt);
  prof.forEach(([x, y], j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], n2 = [b[1] - a[1], a[0] - b[0]];
    for (let s = 0; s <= sides; s++) { const t = s / sides * TAU; M.vert(V(Math.cos(t) * x, y, Math.sin(t) * x).applyQuaternion(q).add(at), V(Math.cos(t) * n2[0], n2[1], Math.sin(t) * n2[0]).normalize().applyQuaternion(q), s / sides * x * 6 / m, y / m, ao(j / (prof.length - 1))) } });
  for (let j = 0; j < prof.length - 1; j++) for (let s = 0; s < sides; s++) { const a = i0 + j * (sides + 1) + s; M.quad(a, a + sides + 1, a + sides + 2, a + 1) }
}
function makeMushrooms(seed) {
  const r = rng(seed), C = new Mesh(), S = new Mesh();
  [[0, 0, 1], [.09, .05, .65], [-.07, .07, .5], [.03, -.09, .8], [-.1, -.04, .35]].forEach(([x, z, k]) => {
    const tilt = V(x * 2.2 + r.range(-.1, .1), 1, z * 2.2 + r.range(-.1, .1)).normalize(), at = V(x, -.02, z), h = .11 * k + .02, R = .055 * k, top = at.clone().addScaledVector(tilt, h);
    lathe(S, [[.014 * k, 0], [.01 * k, h * .5], [.009 * k, h]], at, tilt, 7, 1, t => .5 + .4 * t);
    lathe(C, [[R * .2, -.002], [R * .92, -.012 * k], [R, 0], [R * .86, .018 * k], [R * .5, .034 * k], [R * .02, .04 * k]], top, tilt, 12, .8, t => t < .3 ? .4 : 1);
  });
  return { parts: [{ geo: C.geo(), layer: 'leather', tint: '#a9825c' }, { geo: S.geo(), layer: 'plaster', tint: '#d8cdb8' }], h: .15, r: .15, snd: 'foliage' };
}
function makeCorn(seed) {
  const r = rng(seed), S = new Mesh(), F = new Mesh(), E = new Mesh(), h = 2.25, lean = r.range(-.08, .08), at = y => V(lean * y * y * .25, y, lean * y * .15);
  tube(S, [-.1, .7, 1.4, h].map(at), t => lerp(.018, .006, t), { sides: 6, layer: 'bark_birch', rep: 1, ao: t => lerp(.4, 1, t), wind: t => t * t * .6 });
  for (let k = 0; k < 11; k++) { const y = lerp(.25, 2.02, k / 10), l = lerp(.75, .55, Math.abs(k / 10 - .45) * 1.6) * r.range(.9, 1.2); arch(F, { base: at(y), yaw: k * Math.PI + r.range(-.5, .5) + k * .12, len: l, w: .095, rise: r.range(.95, 1.4), droop: r.range(1, 1.5), segs: 5, fold: .14, ao: [lerp(.4, .85, k / 10), lerp(.7, 1, k / 10)], wind: .8, roll: r.range(-1, 1) }) }
  for (let k = 0; k < 6; k++) arch(F, { base: at(h - .04), yaw: k * 1.05, len: .24, w: .02, rise: k ? 1.5 : 4, droop: .7, segs: 2, wind: .9 });
  for (const [y, a] of [[1.02, .6], [1.25, 3.5]]) lathe(E, [[.012, 0], [.03, .05], [.032, .12], [.02, .2], [.003, .25]], at(y), V(Math.cos(a) * .4, 1, Math.sin(a) * .4).normalize(), 8, 1);
  const D = new Mesh(); for (let k = 0; k < 8; k++) arch(D, { base: at(lerp(.35, 2.05, k / 7)), yaw: k * Math.PI + r.range(-.6, .6), len: .8, w: .15, rise: 1.3, droop: 1.2, segs: 2, ao: [lerp(.4, .85, k / 7), lerp(.7, 1, k / 7)], wind: .8 });
  arch(D, { base: at(0), yaw: 0, len: .3, w: .05, rise: 9, droop: 0, segs: 1, ao: [.4, 1], wind: .5 });
  return { lod: [{ geo: D.geo(), leaf: 'corn' }], parts: [{ geo: F.geo(), leaf: 'corn' }, { geo: S.geo(), layer: 'plaster', tint: '#7f8a4a' }, { geo: E.geo(), layer: 'fabric', tint: '#8d9a55' }], h: 2.4, r: .55, snd: 'foliage' };
}
function makeFlowers(seed, petal, n) {
  const r = rng(seed), S = new Mesh(), P = new Mesh(), C = new Mesh();
  for (let k = 0; k < n; k++) {
    const a = k * 2.4, q = .16 * Math.sqrt(k / n), h = r.range(.28, .5), b = V(Math.cos(a) * q, -.02, Math.sin(a) * q), top = b.clone().add(V(Math.cos(a) * .07, h, Math.sin(a) * .07)), up = V(Math.cos(a) * .45, 1, Math.sin(a) * .45).normalize(), w = t => t * t * .7;
    tube(S, [b, b.clone().lerp(top, .55).add(V(0, .03, 0)), top], () => .0028, { sides: 3, layer: 'plaster', rep: 1, ao: t => lerp(.4, 1, t), wind: w });
    for (let j = 0; j < 2; j++) arch(S, { base: b.clone().lerp(top, .15 + j * .25), yaw: a + j * 2.6, len: .11, w: .022, rise: 1, droop: .8, segs: 2, shape: t => Math.sin(.3 + t * 2.7), wind: .3 });
    const s = up.clone().cross(V(1, 0, .2)).normalize(), f = up.clone().cross(s), N = 9, z = r.range(.03, .042);
    for (let j = 0; j < N; j++) { const t = j / N * TAU, d = s.clone().multiplyScalar(Math.cos(t)).addScaledVector(f, Math.sin(t)), e = d.clone().cross(up), i = P.count, nn = up.clone().addScaledVector(d, .2).normalize();
      for (const [l, x, y] of [[.12, 0, 0], [.75, -.26, .1], [1.05, 0, .02], [.75, .26, .1]]) P.vert(top.clone().addScaledVector(d, z * l).addScaledVector(e, z * x).addScaledVector(up, z * y), nn, x + .5, l, .6 + .4 * l, w(1)); P.quad(i, i + 3, i + 2, i + 1) }
    lathe(C, [[z * .3, -z * .05], [z * .3, z * .1], [z * .04, z * .22]], top, up, 6, 1); for (let j = C.count - 21; j < C.count; j++) C.c[j * 3 + 1] = w(1);
  }
  return { parts: [{ geo: P.geo(), layer: 'fabric', tint: petal }, { geo: S.geo(), layer: 'plaster', tint: '#50682f' }, { geo: C.geo(), layer: 'fabric', tint: '#c79a2c' }], h: .5, r: .2, snd: 'foliage' };
}
function makeDeadBranch(seed, L) {
  const r = rng(seed), M = new Mesh(), layer = 'bark_pine';
  const go = (p, d, l, R, lvl) => {
    const sd = V(-d.z, 0, d.x), k = r.range(-.2, .2) * l, q = [0, .35, .7, 1].map(t => { const x = p.clone().addScaledVector(d, l * t).addScaledVector(sd, Math.sin(t * 3) * k); x.y = Math.max(R * .5, x.y); return x });
    tube(M, q, t => R * lerp(1, lvl ? .15 : .28, t), { sides: lvl ? 4 : 7, layer, rep: 1, moss: (a, n) => clamp(n.y * .6 - .1), ao: (t, a) => clamp(.45 + a.y * 3, .45, 1) });
    if (lvl < 2) for (let j = 0, n = lvl ? 2 : 6; j < n; j++) { const t = lerp(.25, .95, (j + r() * .6) / n); go(pathAt(q, t), d.clone().applyAxisAngle(UP, (j % 2 ? 1 : -1) * r.range(.4, .95)).add(V(0, r.range(0, .45), 0)).normalize(), l * r.range(.25, .48) * (1.15 - t * .5), R * lerp(.55, .3, t), lvl + 1) }
  };
  go(V(-L / 2, .035, 0), V(1, .02, 0).normalize(), L, L * .021, 0);
  return { parts: [{ geo: M.geo(), layer }], len: L, h: L * .2, r: L / 2, snd: 'wood' };
}

/** A tuft of curved, tapering blades. uv.y = height along the blade, color = (random, wind weight, second random).
 * aRoot = where the blade stands, aBend = how far this point leans away from it, so a shader can shorten blades without thinning them. */
export function grassBlades({ blades = 5, segs = 3, h = .5, w = .018, spread = .12, seed = 7 } = {}) {
  const r = rng(seed), M = new Mesh(), Ro = [], Be = [];
  for (let b = 0; b < blades; b++) {
    const a = b * 2.39996 + r.range(-.5, .5), q = spread * Math.sqrt((b + .3) / blades), base = V(Math.cos(a) * q, 0, Math.sin(a) * q), yaw = a + r.range(-1.1, 1.1), d = V(Math.cos(yaw), 0, Math.sin(yaw)), face = yaw + r.range(-.7, .7), sd = V(-Math.sin(face), 0, Math.cos(face));
    const H = h * r.range(.55, 1.15), W = w * r.range(.75, 1.25), out = H * r.range(.18, .75), rn = r(), r2 = r(), i0 = M.count;
    for (let k = 0; k <= segs; k++) {
      const t = k / segs, p = base.clone().addScaledVector(d, out * t * t).add(V(0, H * (t - .28 * (out / H) * t * t * t), 0)), tan = d.clone().multiplyScalar(2 * out * t).add(V(0, H, 0)).normalize(), n = sd.clone().cross(tan).normalize(); if (n.dot(d) > 0) n.negate(); n.y = Math.abs(n.y);
      const lean = d.clone().multiplyScalar(out * t * t), tag = () => { Ro.push(base.x, base.z); Be.push(lean.x, lean.z) };
      const hw = W / 2 * (1 - Math.pow(t, 1.8)) * (.75 + .5 * Math.min(1, t * 3)), wind = t * t;
      if (k === segs) { M.vert(p, n, .5, 1, rn, wind, r2); tag() }
      else for (const e of [-1, 1]) { M.vert(p.clone().addScaledVector(sd, e * hw), n.clone().addScaledVector(sd, e * .45).normalize(), (e + 1) / 2, t, rn, wind, r2); tag() }
    }
    for (let k = 0; k < segs; k++) { const x = i0 + k * 2; k === segs - 1 ? M.tri(x, x + 1, x + 2) : M.quad(x, x + 1, x + 3, x + 2) }
  }
  const g = M.geo(); g.setAttribute('aRoot', new THREE.Float32BufferAttribute(Ro, 2)); g.setAttribute('aBend', new THREE.Float32BufferAttribute(Be, 2)); return g;
}

export function floraKit() { const s = floraSteps(); let r; do r = s.next(); while (!r.done); return r.value; }
// The same, one plant at a time, so that the page stays alive
export function* floraSteps() {
  const trees = []; for (const s of TREES) {
    const T = describeTree(s), [trunk, leaves] = writeTree(s, T, 0), [trunkLod, leavesLod] = writeTree(s, T, 1), leavesMid = writeTree(s, T, 2)[1];
    yield; trees.push({ name: s.name, spread: s.spread, crown: s.crown, trunk, leaves, trunkLod, leavesLod, leavesMid, layer: s.layer, tint: s.tint, leaf: s.leaf, h: s.h, r: s.r, snd: 'wood' });
  }
  return {
    trees, grassBlades,
    fern: makeFern(3), fern2: makeFern(17),
    bush: makeBush(4, 1.15, 1.7, 150), bushLow: makeBush(8, .55, 1.2, 80),
    boxwood: makeShrub({ seed: 61, h: .8, w: .95, n: 190, size: .3, leaf: 'box' }), yew: makeShrub({ seed: 62, h: 1.25, w: 1.5, d: 1.2, n: 280, size: .4, leaf: 'box', up: .6 }),
    shrub: makeShrub({ seed: 63, h: 1.2, w: 1.5, n: 230, size: .46, leaf: 'bush', up: .8 }), burgundy: makeShrub({ seed: 64, h: 1, w: 1.25, n: 200, size: .36, leaf: 'plum', up: .8 }),
    hydrangea: makeShrub({ seed: 65, h: 1.05, w: 1.35, n: 170, size: .44, leaf: 'hydr', up: .5, bloom: { n: 34, r: .1, c: '#b9c4e6' } }), hydrangeaPink: makeShrub({ seed: 66, h: 1, w: 1.3, n: 165, size: .44, leaf: 'hydr', up: .5, bloom: { n: 34, r: .095, c: '#e2a9bd' } }),
    hedge: makeShrub({ seed: 67, h: 1.15, w: 2.1, d: .72, n: 430, size: .285, leaf: 'box', boxy: 1, up: .25 }), hedgeTall: makeShrub({ seed: 68, h: 2, w: 2.1, d: .85, n: 600, size: .335, leaf: 'box', boxy: 1, up: .3 }),
    hosta: makeHosta(71), reeds: makeReeds(72, 1.7, 1.5, 7), tallGrass: makeReeds(73, 1, 1, 6), ivyWall: makeIvyWall(74, 2, 3),
    rocks: [
      makeRock({ seed: 2, size: [1.7, 1.15, 1.35], cuts: 8, rough: .13 }),
      makeRock({ seed: 14, size: [.95, .55, .8], cuts: 5, rough: .13, detail: 4 }),
      makeRock({ seed: 31, size: [2.9, 1.9, 2.2], cuts: 10, rough: .12, detail: 8 })],
    logs: [makeLog({ seed: 6, len: 5.6, r: .33 }), makeLog({ seed: 19, len: 3.1, r: .22, bend: .02, stubs: 3 })],
    stumps: [makeStump({ seed: 7, h: .55, r: .34, splinter: .38 }), makeStump({ seed: 23, h: 1.05, r: .3, splinter: 1.15 })],
    mushroom: makeMushrooms(5), corn: makeCorn(9), flowers: [makeFlowers(12, '#f3f0e6', 6), makeFlowers(44, '#8d78c8', 7), makeFlowers(45, '#d8433a', 9), makeFlowers(46, '#f0b52c', 9), makeFlowers(47, '#e48bb0', 9)],
    deadBranches: [makeDeadBranch(10, 1.9), makeDeadBranch(35, 1.1)],
  };
}

// Every leaf card the kit uses, and the small plants by the names the town uses (index = variant).
export const LEAVES = ['pine', 'spruce', 'oak', 'maple', 'birch', 'elm', 'ivy', 'plum', 'blossom', 'box', 'bush', 'hydr', 'fern', 'corn', 'reed', 'hosta', 'mophead'];
export const UNDER = { fern: ['fern', 'fern2'], bush: ['bush', 'bushLow'], shrub: ['shrub', 'yew', 'hydrangea', 'burgundy', 'hydrangeaPink'], boxwood: ['boxwood'], hydrangea: ['hydrangea', 'hydrangeaPink'], hedge: ['hedge'], hedgeTall: ['hedgeTall'], hosta: ['hosta'], reeds: ['reeds'], tallGrass: ['tallGrass'], ivy: ['ivyWall'],
  rock: ['rocks', 3], log: ['logs', 2], stump: ['stumps', 2], mushroom: ['mushroom'], corn: ['corn'], flower: ['flowers', 5], deadBranch: ['deadBranches', 2] };

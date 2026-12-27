// The garden's plants and what is made of them: looks only, all of it grown from numbers, no files. Real metres, y up.
//   KINDS                               'weed' | 'shroom' | 'moon' (Moonpetal) | 'snow' (Snowleaf) | 'frost' (Frostcap)
//   plantGeo(kind, stage, seed = 1)     stage 0 sprout, 1 young, 2 grown, 3 ripe. One indexed geometry, its origin at the soil
//   plantGeo(kind, 'far', seed, stage = 3)   the same plant in at most 300 triangles, with the same mean colour, for beyond 14 m
//   itemGeo(id)                         ITEMS: 'joint' | 'shrooms' | 'lsd' | 'meth' | 'coke' | 'dust'. The origin is where the fingers hold it, its long side is +y
//   glowOf(kind)                        null | {color, k}: the light a ripe one gives off, for a lamp or a halo
//   makeMat(W, defs = {}, o = {})       the one material for all of it, also on an InstancedMesh. defs go to W.patch, o to the material.
//     mat.userData.time.value: seconds, moves the wind   .wind.value: 0 still .. 1 breeze .. 3 storm   .glow.value: how strongly it glows (1)
// Attributes: position, normal, color (linear), glow (0..1), aux (metres it sways at the most, polish 0..1, 1 for a thin leaf).
// The shade inside a plant is worked out here: each corner looks up and around through a coarse grid of how much leaf there is, and is darkened by it.
import * as THREE from 'three';
const { sin, cos, min, max, abs, sqrt, hypot, floor, PI } = Math, TAU = PI * 2, GOLD = 2.39996;
export const KINDS = ['weed', 'shroom', 'moon', 'snow', 'frost'], ITEMS = ['joint', 'shrooms', 'lsd', 'meth', 'coke', 'dust'];
const GLOW = { moon: { color: '#9db4ff', k: .5 }, frost: { color: '#7fd0ff', k: .3 }, dust: { color: '#a04cff', k: .4 } };
export const glowOf = kind => GLOW[kind] || null;

// ---------- small things to reckon with
const rng = s => { let a = (s * 2654435761 + 1013904223) >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + f() * (b - a); return f; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => a + (b - a) * t, lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const sat = x => min(1, max(0, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, cc = new THREE.Color(), C = h => { cc.set(h); return [cc.r, cc.g, cc.b]; }, up = [0, 1, 0], out = (a, y = 0) => norm([cos(a), y, sin(a)]);
const square = (n, d) => norm(add(n, d, -dot(n, d))), side = d => norm(cross(abs(d[1]) > .95 ? [1, 0, 0] : up, d)), turn = (v, k, a) => { const c = cos(a), s = sin(a), x = cross(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
const tone = (c, r, k = .12, warm = .1) => { const l = 1 + r.r(-k, k), w = r.r(-warm, warm); return [c[0] * l * (1 + w), c[1] * l, c[2] * l * (1 - w)]; }; // no two leaves have quite the same green

// ---------- corners and triangles
class Build {
  constructor() { this.P = []; this.C = []; this.I = []; this.G = []; this.X = []; this.bend = []; this.set = { leaf: 0, gloss: 0, bend: 0 }; }
  v(p, c, glow = 0, flut = 0) { const s = this.set; this.P.push(...p); this.C.push(...c); this.G.push(glow); this.X.push(flut, s.gloss, s.leaf); this.bend.push(s.bend); return this.G.length - 1; }
  t(a, b, c) { this.I.push(a, b, c); }
  q(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  as(o, f) { const was = this.set; this.set = { ...was, ...o }; f(); this.set = was; }
  // a sheet of nu x nv patches, f(u, v) -> [p, colour, glow]. wrap: v goes round. The front is where u x v points; inv turns it over
  sheet(nu, nv, f, { wrap = 0, inv = 0 } = {}) { const id = [], w = wrap ? nv : nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j < w; j++) { const [p, c, g = 0, fl = 0] = f(i / nu, j / nv, i, j); id.push(this.v(p, c, g, fl)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = id[i * w + j], b = id[(i + 1) * w + j], c = id[(i + 1) * w + (j + 1) % w], d = id[i * w + (j + 1) % w]; inv ? this.q(a, d, c, b) : this.q(a, b, c, d); } }
  // something round that stands along a: f(u, th) -> [height, radius, colour, glow]
  lathe(o, a, nu, nv, f) { const s = side(a), t = cross(a, s); this.sheet(nu, nv, (u, v, i, j) => { const th = v * TAU, [h, r, c, g] = f(u, th, i, j); return [add(add(add(o, a, h), s, cos(th) * r), t, sin(th) * r), c, g]; }, { wrap: 1, inv: 1 }); }
  tube(pts, r, n, col) { const m = pts.length - 1; let s = side(norm(sub(pts[1], pts[0]))); const fr = pts.map((p, i) => { const d = norm(sub(pts[min(m, i + 1)], pts[max(0, i - 1)])); s = square(s, d); return [s, cross(d, s)]; });
    this.sheet(m, n, (u, v, i) => { const th = v * TAU, R = r(u), [a, b] = fr[i]; return [add(add(pts[i], a, cos(th) * R), b, sin(th) * R), col(u, th), 0]; }, { wrap: 1, inv: 1 }); }
  // a leaf from o along d with its upper face to n. droop: how far it bends over (radians). teeth: a saw edge. cm rib, ca near the rib, cb edge
  blade(o, d, n, L, W, { seg = 4, teeth = 0, droop = .5, fold = .2, cm, ca, cb = ca, prof = t => sin(PI * t ** .8), flut = .004, curl = 0 }) {
    const s = cross(d, n), D = droop || 1e-3, at = t => { const a = D * t; return [add(add(o, d, L * sin(a) / D), n, -L * (1 - cos(a)) / D), norm(add(mul(n, cos(a)), d, sin(a)))]; };
    const N = teeth || seg, mid = []; for (let i = 0; i <= N; i++) { const t = i / N; mid.push(this.v(at(t)[0], mul(cm, 1 - .15 * t), 0, flut * t)); }
    for (const q of [1, -1]) {
      const e = (t, w, c) => { const [p, m] = at(t); return this.v(add(add(p, s, q * w), m, w * (fold - curl * t)), c, 0, flut * t); }, tri = (a, b, c) => q > 0 ? this.t(a, b, c) : this.t(a, c, b);
      if (teeth) { let was = mid[0]; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, tip = i === N - 1 ? 0 : e(min(.97, t1 + .25 / N), W * prof(min(1, t1 * .97)) * 1.12, cb), nx = i === N - 1 ? mid[N] : e(t1 - .02, W * prof(t1) * .74, ca);
          if (!i) { tri(mid[0], tip, mid[1]); tri(mid[1], tip, nx); } else if (i === N - 1) tri(mid[i], was, mid[N]); else { tri(mid[i], was, tip); tri(mid[i], tip, mid[i + 1]); tri(mid[i + 1], tip, nx); } was = nx; } }
      else { let was = 0; for (let i = 1; i < N; i++) { const t = i / N, a = e(t, W * prof(t), cb); if (i === 1) tri(mid[0], a, mid[1]); else { tri(mid[i - 1], was, a); tri(mid[i - 1], a, mid[i]); } was = a; } tri(mid[N - 1], was, mid[N]); }
    }
  }
  // leaf as two triangles, for afar
  chip(o, d, n, L, W, c, droop = .25) { const s = cross(d, n), m = add(add(o, d, L * .45), n, L * .06), a = this.v(o, mul(c, .8)), b = this.v(add(m, s, W), c), e = this.v(add(add(o, d, L), n, -L * droop), c), f = this.v(add(m, s, -W), c); this.t(a, b, e); this.t(a, e, f); }
  // flat faced: each face has its own corners
  face(ps, c, g = 0) { const id = ps.map((p, i) => this.v(p, c[0].length ? c[i] : c, c[0].length && g.length ? g[i] : g)); for (let i = 1; i < id.length - 1; i++) this.t(id[0], id[i], id[i + 1]); }
  crystal(o, d, L, R, r, base, tip, glow, n = 6) { const s = side(d), t = cross(d, s), k0 = r() * TAU, rr = Array.from({ length: n }, () => R * r.r(.78, 1.18)), ring = (h, k, tilt = 0) => rr.map((q, i) => { const a = k0 + i / n * TAU; return add(add(add(o, d, h + tilt * cos(a) * R), s, cos(a) * q * k), t, sin(a) * q * k); }), a = ring(0, .8), b = ring(L * .74, 1, .5), top = add(add(o, d, L), s, r.r(-.3, .3) * R);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = r.r(.62, 1.25), l2 = r.r(.8, 1.5), lo = mul(base, l), hi = mul(lerp(base, tip, .7), l); this.face([a[j], b[j], b[i], a[i]], [lo, mul(hi, 1.1), hi, lo], [glow * .7, glow * .35, glow * .35, glow * .7]); this.face([b[j], top, b[i]], [mul(tip, l2 * .8), mul(tip, l2), mul(tip, l2 * .8)], [glow * .3, glow * .5, glow * .3]); } }
  ball(o, r, c0, c1, n = 6, m = 4) { this.lathe(o, up, m, n, u => [-cos(u * PI) * r, max(1e-5, sin(u * PI)) * r, lerp(c0, c1, u)]); }

  // Faces -> normals, the shade within, the wind, and the finished geometry.
  // H: how high the plant is, sway: metres its top moves, shade: how dark it gets inside, cy: leaves are lit as if on a ball around this height, grid: cells in the height
  done({ H = 1, sway = 0, shade = 1, cy = .35, grid = 14, soil = .5 } = {}) {
    const { P, C, I, G, X, bend } = this, n = G.length, N = new Float32Array(n * 3), cs = H / grid, cells = new Map(), key = (x, y, z) => (floor(x / cs) + 64) * 40000 + (floor(y / cs) + 64) * 200 + floor(z / cs) + 64, pt = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], J = [];
    for (let i = 0; i < I.length; i += 3) { const a = pt(I[i]), b = pt(I[i + 1]), c = pt(I[i + 2]), f = cross(sub(b, a), sub(c, a)), A = hypot(...f) / 2; if (A < 1e-12) continue; J.push(I[i], I[i + 1], I[i + 2]); for (let k = 0; k < 3; k++) for (let m = 0; m < 3; m++) N[I[i + k] * 3 + m] += f[m];
      if (shade) { const k = key((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3); cells.set(k, (cells.get(k) || 0) + A / (cs * cs)); } }
    const rays = [[0, 1, 0, 1.6]]; for (let i = 0; i < 5; i++) { rays.push([...out(i * TAU / 5, .9), 1]); rays.push([...out(i * TAU / 5 + .6, .1), .5]); }
    for (let i = 0; i < n; i++) { const p = pt(i); let m = norm([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); const o = norm([p[0], p[1] - H * cy, p[2]]), b = bend[i]; if (b) m = norm(add(add(mul(m, 1 - b), o, b), up, b * .35)); N.set(m, i * 3);
      if (shade) { let s = 0, w = 0; for (const [x, y, z, k0] of rays) { const k = k0 * (b ? 1 : max(.05, .4 + .6 * (x * m[0] + y * m[1] + z * m[2]))); let T = 0; for (let j = 0; j < 6; j++) { const r = cs * (.9 + j * 1.05); T += cells.get(key(p[0] + x * r, p[1] + y * r, p[2] + z * r)) || 0; } s += k * Math.exp(-T * .42 * shade); w += k; }
        const e = mix(1 - soil, 1, ss(-.02, .22, p[1] / H)), l = .16 + .84 * (s / w) ** .9 * e; for (let k = 0; k < 3; k++) C[i * 3 + k] *= l ** (k === 1 ? .94 : 1.02); } // what light there is among leaves is green
      const h = sat(p[1] / H); X[i * 3] = sway ? X[i * 3] + sway * h ** 1.6 : 0; }
    const g = new THREE.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), s)); at('position', P, 3); at('normal', N, 3); at('color', C, 3); at('glow', G, 1); at('aux', X, 3); g.setIndex(J); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
const pathOf = (o, d, L, n, lift, r, wob = .08) => { const p = [o]; let q = d; for (let i = 0; i < n; i++) { p.push(add(p[i], q, L / n)); q = norm(add([q[0] + r.r(-wob, wob), q[1], q[2] + r.r(-wob, wob)], up, lift / n)); } return p; }, along = (p, t) => { const x = min(p.length - 1.001, t * (p.length - 1)), i = floor(x); return [lerp(p[i], p[i + 1], x - i), norm(sub(p[i + 1], p[i]))]; };

// ---------- the five plants
const make = {
  weed(b, st, r, far) {
    const H = [.085, .4, .92, .98][st], stem = C('#75853f'), old = C('#6a6440'), g0 = C('#3f6a24'), g1 = C('#6d9440'), rib = C('#a9bd70');
    const leaf = (o, d, n, S, k, teeth, young) => { // a hand of narrow leaflets with saw edges
      const c = tone(lerp(g0, g1, young), r, .14, .1), cb = mul(c, 1.12), LL = [1, .88, .64, .36], AA = [0, .52, 1.08, 1.8]; n = square(n, d);
      for (let i = 0; i < k; i++) { const m = (i + 1) >> 1, q = i & 1 ? 1 : -1, a = q * AA[m] * r.r(.9, 1.08), dd = turn(d, n, a), L = S * LL[m] * r.r(.93, 1.05); if (far) { b.chip(o, dd, n, L, L * .17, c); continue; }
        b.blade(o, norm(add(dd, n, .12)), square(n, dd), L, L * .098, { teeth: teeth ? max(2, teeth - (m > 1 ? 1 : 0) - (m > 2 ? 1 : 0)) : 0, seg: 4, droop: r.r(.35, .95), fold: .28, cm: lerp(c, rib, .55), ca: c, cb, prof: t => t < .02 ? .1 : sin(PI * t ** .72) ** .85, flut: .006 }); } };
    if (!st) { const S0 = pathOf([0, -.01, 0], up, H * .82, 4, 0, r, .1), t = S0[4]; b.as({ bend: 0 }, () => b.tube(S0, u => .0022 - .0008 * u, 5, () => stem));  b.as({ leaf: 1, bend: .35 }, () => { for (let i = 0; i < 2; i++) { const d = out(i * PI + .4, .25); b.blade(lerp(S0[2], S0[3], .3), d, square(up, d), .022, .0065, { seg: 5, droop: .5, fold: .1, cm: rib, ca: g1, prof: t => sin(PI * t) ** .6 }); } for (let i = 0; i < 2; i++) leaf(t, out(i * PI + 1.9, .7), up, .038, 3, 3, .8); for (let i = 0; i < 2; i++) leaf(t, out(i * PI + .3, 1.6), up, .02, 1, 3, 1); }); return { H, sway: .003, shade: .5 }; }
    const S = pathOf([0, -.02, 0], up, H * .97, 9, 0, r, .05), nodes = [0, 4, 8, 8][st], wide = [0, .15, .37, .36][st], big = [0, .125, .19, .185][st], buds = [];
    b.tube(far ? [S[0], S[9]] : S, u => mix(.0105, .003, u) * H ** .8, far ? 3 : 6, (u, th) => mul(lerp(old, stem, u * 1.4 > 1 ? 1 : u * 1.4), .9 + .15 * sin(th * 3)));
    for (let i = 0; i < nodes; i++) for (let q = 0; q < 2; q++) {
      const t = mix(.13, .9, (i + q * .22) / nodes), [o] = along(S, t), a = i * 1.72 + q * PI + r.r(-.3, .3), L = wide * (1 - t * .82) * r.r(.85, 1.12) * (t < .2 ? .8 : 1), d = out(a, .62 + t * .55), y = ss(.25, 1, t);
      const br = pathOf(o, d, L, 3, .55, r, .1), end = br[3]; if (!far || i % 4 === 0) b.tube(far ? [br[0], br[3]] : br, u => mix(.0042, .0016, u) * H ** .7, 3, u => mul(stem, .8 + .3 * u));
      const S1 = big * mix(1.08, .62, y) * r.r(.88, 1.1);
      b.as({ leaf: 1, bend: .42 }, () => {
        const pd = out(a + r.r(-.25, .25), .28 + .3 * t), po = add(o, pd, S1 * .5); // the large leaf below the branch, on a stalk of its own
        if (!far) b.as({ bend: 0 }, () => b.tube([o, add(o, pd, S1 * .28), po], () => .0013, 3, () => lerp(stem, C('#8a5a48'), .3)));
        leaf(po, norm(add(pd, up, -.5)), add(up, pd, .25), S1, far ? 3 : 7, 5, y * .7);
        if (far) { leaf(end, norm(add(norm(sub(end, br[2])), up, -.2)), up, S1 * .95, 3, 0, .4 + y * .5); return; }
        for (let k = 0; k < (st === 2 ? 2 : 1); k++) { const [e] = along(br, k ? .62 : 1), aa = a + (k ? (q ? 1.15 : -1.15) : r.r(-.4, .4)), dd = out(aa, r.r(.1, .55)); leaf(e, dd, add(up, dd, .2), S1 * (k ? .72 : .66) * r.r(.85, 1.15), 5, st === 3 ? 3 : 4, .35 + y * .55); }
      });
      if (st === 3 && i > 0 && !(far && i % 3)) buds.push([along(br, .72)[0], norm(add(norm(sub(end, br[2])), up, .7)), mix(.11, .075, t) * r.r(.85, 1.15), mix(.023, .02, t), 17]);
    }
    const [top, td] = along(S, .84); if (st < 3) b.as({ leaf: 1, bend: .4 }, () => { for (let i = 0; i < (far ? 3 : 6); i++) leaf(along(S, .97 + .005 * i)[0], out(i * GOLD, .5 + i * .16), up, big * mix(.72, .3, i / 5), far ? 3 : 5, 4, .9); }); else buds.push([top, td, .25, .034, 78], [along(S, .7)[0], td, .17, .027, 30]);
    const pale = C('#a3b464'), frost = C('#cdd6a4'), dark = C('#6f8c42'), hair = [C('#d8752a'), C('#bf5518'), C('#e09448')];
    for (const [o, d, L, R, n] of buds) { const s = side(d), t = cross(d, s), rad = u => R * (sin(PI * min(1, .16 + u * .84)) ** .5 * (1.12 - .5 * u) + .08);
      if (far) { b.lathe(o, d, 2, n > 40 ? 4 : 3, (u, th) => [u * L * 1.05, u > .9 ? .001 : rad(u) * 1.35, mul(lerp(pale, hair[0], .05), .75 + .35 * u)]); continue; }
      b.as({ bend: .15 }, () => b.lathe(o, d, n > 20 ? 3 : 2, 4, (u, th) => [u * L * .96, rad(u) * .8 * (u > .95 ? .2 : 1), mul(dark, .9)]));
      for (let i = 0; i < n; i++) { const u = (i + .4) / n, a = i * GOLD + r.r(-.2, .2), w = add(mul(s, cos(a)), t, sin(a)), c = add(add(o, d, u * L), w, rad(u) * .82), p = norm(add(mul(d, 1 + u * .9), w, .95 - u * .45)), z = min(R * .95, .022) * r.r(.8, 1.2) * (1 - u * .3), e = cross(p, square(w, p)), f = cross(e, p), g = tone(lerp(pale, dark, r() * .35), r, .12, .08);
        b.as({ bend: .5, gloss: .12 }, () => { const m = add(c, p, z * .25), k = [[1, .05], [0, .7], [-1, .05], [0, -.6]].map(([x, y]) => b.v(add(add(m, e, x * z * .66), f, -y * z * -.9), mul(g, y > .3 ? .95 : y < 0 ? .5 : .74))), T = b.v(add(c, p, z * 1.35), lerp(g, frost, .45)); for (let j = 0; j < 4; j++) b.t(k[(j + 1) % 4], k[j], T); });
        for (let h = 0; h < 2; h++) { const hd = norm(add(add(p, w, r.r(0, .8)), e, r.r(-1, 1))), q = add(c, add(mul(p, z * r.r(.5, 1.2)), w, z * .25)), l = r.r(.013, .023), hc = hair[r() * 3 | 0]; b.as({ bend: 0 }, () => { const x = b.v(add(q, e, -.0014), hc), y = b.v(add(q, e, .0014), hc), m = b.v(add(add(q, hd, l), up, l * .25), mul(hc, 1.1)); b.t(x, y, m); }); }
        if (i % 5 === 2) b.as({ leaf: 1, bend: .3 }, () => b.blade(c, norm(add(w, d, .55)), square(add(d, w, .2), norm(add(w, d, .55))), R * r.r(1.5, 2.2), R * .17, { seg: 3, droop: .6, fold: .3, cm: g1, ca: mul(g1, 1.05), prof: t => sin(PI * t ** .6) })); }
    }
    return { H: H * 1.08, sway: .035 * H, shade: 1 };
  },

  shroom(b, st, r, far, only = 0) {
    const n = only || (far ? 8 : [6, 8, 8, 8][st]), G = [.2, .55, .9, 1][st], open = [0, .25, .75, 1][st], cream = C('#e4d8bd'), blue = C('#4a7190'), c0 = C('#60330f'), c1 = C('#96601f'), c2 = C('#c9a56c'), gA = C('#5b4136'), gB = C('#9a7d68'), put = [];
    for (let i = 0; i < n; i++) { const big = i < 3 ? 1 : r.r(.5, .92), h = mix(.056, .118, i ? sat(r.r(.1, .85) * big) : 1) * (st ? G : .16 + .1 * r()), R = mix(.013, .034, sat(big * r.r(.8, 1.05))) * (st ? .35 + .65 * G : .3), a = i * GOLD + r.r(-.3, .3), k = sqrt(i / n) * .036, f = [cos(a) * k, 0, sin(a) * k];
      // the caps keep clear of each other: each leans away until there is room
      let lean = k * .9, p; for (let j = 0; j < 24; j++) { p = [f[0] + cos(a) * lean, h, f[2] + sin(a) * lean]; if (put.every(q => hypot(p[0] - q.p[0], p[2] - q.p[2]) > (R + q.R) * .86 || abs(p[1] - q.p[1]) > .035)) break; lean += .004; } put.push({ f, p, h, R, a, hi: only ? 1 : r.r(.75, 1.15) }); }
    for (const { f, p, h, R, hi } of put) {
      const mid = [mix(f[0], p[0], .32) + r.r(-.003, .003), h * .5, mix(f[2], p[2], .32) + r.r(-.003, .003)], pts = far ? [f, p] : (only ? [0, .12, .3, .5, .72, .9, 1] : [0, .16, .4, .7, 1]).map(t => lerp(lerp(f, mid, t), lerp(mid, p, t), t)); pts[0] = add(pts[0], [0, -.006, 0]); const ax = norm(sub(p, mid)), rs = R * mix(.3, .118, open) + .0008, tint = r.r(.9, 1.06);
      b.as({ gloss: .12 }, () => b.tube(pts, u => rs * (1 + .55 * (1 - ss(0, .28, u)) + (st ? .1 * u : -.1)), far ? 3 : only ? 12 : 7, (u, th) => mul(lerp(lerp(cream, blue, .85 * (1 - ss(.04, .42, u + .06 * sin(th * 2 + R * 900)))), cream, ss(.4, 1, u) * .5), tint * (.88 + .1 * sin(th * 5 + u * 3)))));
      const hc = R * mix(1.25, mix(.95, .5, hi - .6), open), wa = r() * TAU, wv = open * .055, s = side(ax), t = cross(ax, s), rim = -R * .2, cap = (q, th) => { const w = 1 + wv * (sin(th * 2 + wa) + .6 * sin(th * 5 + wa * 3)) * q * q; return [rim + hc * (1 - q ** 2.15) + R * .07 * Math.exp(-q * q * 16) * open + wv * R * sin(th * 3 + wa) * q ** 4, R * w * q * (st ? 1 : .85 + .15 * q)]; };
      const at = (y, q, th) => add(add(add(p, ax, y), s, cos(th) * q), t, sin(th) * q), nv = far ? 5 : only ? 28 : 14, nu = far ? 2 : only ? 6 : 5;
      b.as({ gloss: far ? 0 : .5 }, () => b.sheet(nu, nv, (u, v) => { const th = v * TAU, q = far ? [.02, .62, 1][round(u * 2)] : only ? [.004, .2, .42, .64, .82, .95, 1][round(u * 6)] : [.004, .28, .56, .8, .95, 1][round(u * 5)], [y, x] = cap(q, th), str = 1 + .07 * sin(th * 9 + wa * 5) * q; return [at(y, x, th), mul(lerp(lerp(c0, c1, ss(.05, .55, q)), c2, ss(.62, 1, q) * .85), tint * str)]; }, { wrap: 1 }));
      if (far) { b.sheet(1, 5, (u, v) => { const th = v * TAU, [y, x] = cap(1, th); return [at(u ? y : y + R * .12, u ? x : .001, th), gA]; }, { wrap: 1, inv: 1 }); continue; }
      // under it: gills, in and out by turns, from the stem to a thin rolled rim
      if (st) b.sheet(2, nv * 2, (u, v, i, j) => { const th = v * TAU, [y, x] = cap(1, th), y9 = cap(.86, th)[0], e = 1 - (j & 1), g = PI / nv, rm = q => { const [Y, X] = cap(1, q); return at(Y, X * .995, q); }; return [i === 2 ? !e ? lerp(rm(th - g), rm(th + g), .5) : rm(th) : at(i === 2 ? y : i ? mix(y, y9, e ? .78 : .1) : y + R * (.12 + .1 * e) * mix(.4, 1, open), i === 2 ? x * .995 : i ? x * .86 : rs * 1.02, th), i === 2 ? mul(c2, .8) : mul(e ? gA : gB, i ? 1 : .6)]; }, { wrap: 1, inv: 1 });
      else b.sheet(1, 18, (u, v) => { const th = v * TAU, [y, x] = cap(1, th); return [at(y - (u ? 0 : .001), u ? x : rs, th), mul(c2, .7)]; }, { wrap: 1, inv: 1 });
      if (st > 1 && r() < .6) { const q = add(p, ax, -h * .2), c = mul(cream, .85); b.sheet(2, 10, (u, v, i, j) => { const th = v * TAU, w = rs * [1.05, 1.5, 1.75][i] * (1 + (i > 1 ? .12 * sin(j * 5) : 0)); return [add(add(add(q, ax, -[0, .001, .0038][i]), s, cos(th) * w), t, sin(th) * w), i > 1 ? mul(c, .72) : c]; }, { wrap: 1 }); }
    }
    return { H: .15 * G + (st ? 0 : .01), sway: .0008 * G, shade: .55, grid: 12, soil: .35 };
  },

  moon(b, st, r, far) {
    const H = [.07, .42, .86, .92][st], g0 = C('#56705f'), g1 = C('#8ba390'), rib = C('#dfe6da'), stem = C('#7c8f78'), dusk = C('#6a5a86');
    if (!st) { b.tube(pathOf([0, -.01, 0], up, H * .6, 3, 0, r, .1), () => .0016, 4, () => stem); b.as({ leaf: 1, bend: .3, gloss: .25 }, () => { for (let i = 0; i < 7; i++) { const d = out(i * GOLD, .35 + i * .28), L = mix(.05, .028, i / 6); b.blade([0, H * mix(.25, .6, i / 6), 0], d, square(up, d), L, L * .1, { seg: 5, droop: .7, cm: rib, ca: tone(lerp(g0, g1, i / 7), r) }); } }); return { H, sway: .003, shade: .5 }; }
    const n = [0, 3, 5, 5][st], heads = [];
    for (let i = 0; i < n; i++) { const a = i * TAU / n + r.r(-.3, .3), h = H * (i ? r.r(.68, .92) : 1.02), p = pathOf([cos(a) * .018, -.02, sin(a) * .018], out(a, i ? r.r(3, 4.2) : 9), h, 8, i ? .22 : 0, r, .045), m = far ? 7 : [0, 17, 24, 22][st];
      b.tube(far ? [p[0], p[4], p[8]] : p, u => mix(.0062, .0026, u) * H ** .5, far ? 3 : 6, u => lerp(lerp(dusk, stem, ss(0, .4, u)), g1, u * .4));
      b.as({ leaf: 1, bend: .3, gloss: .25 }, () => { for (let k = 0; k < m; k++) { const t = mix(.05, st === 3 ? .9 : .97, (k + r()) / m), [o] = along(p, t), aa = k * GOLD + i, d = out(aa, mix(.35, 1.1, t)), L = mix(.2, .075, t ** .8) * r.r(.85, 1.15) * (st === 1 ? .72 : 1), c = tone(lerp(g0, g1, t * .7 + r() * .3), r, .1, .05); if (far) b.chip(o, d, square(up, d), L * 1.15, L * .13, c, .45); else b.blade(o, d, square(up, d), L, L * .082, { seg: 5, droop: r.r(.8, 1.7), fold: .45, cm: lerp(c, rib, .6), ca: c, cb: lerp(c, g1, .5), prof: t => sin(PI * t ** .62) ** .8, flut: .008 }); } });
      const [o, d] = along(p, 1); heads.push([o, norm(add(d, out(a + r.r(-.5, .5), .1), i ? .75 : .35)), i ? r.r(.8, .97) : 1]);
      if (st > 1 && i < (far ? 0 : 4)) { const [q] = along(p, .74), e = out(a + (i & 1 ? 1.4 : -1.4), .95), w = pathOf(q, e, .1, 3, .5, r); b.tube(w, () => .002, 4, () => stem); heads.push([w[3], norm(add(e, up, .5)), r.r(.5, .66), i & 1]); } }
    const deep = C('#6a44bd'), vio = C('#9f82e6'), ice = C('#c4d4ff'), heart = C('#eaf4ff'), sep = C('#7f9486');
    for (const [o, d, k, shut] of heads) { const s = side(d), t = cross(d, s), R = .088 * k, ph = r() * TAU, green = st === 1;
      if (st < 3 || shut) { const L = R * (green ? .28 : .78), c = green ? g1 : vio; b.lathe(o, d, far ? 2 : 7, far ? 3 : 10, (u, th) => [u * L, max(.0004, L * .24 * sin(PI * u ** .62) ** .9 * (1 + .1 * sin(th * 5 + u * 5))), mul(lerp(sep, lerp(c, green ? g0 : deep, .5 + .5 * sin(th * 5 + u * 5)), ss(.12, .4, u)), 1)]); continue; }
      const petal = (a, L, W, a0, a1, lift, nu, nv, dim) => { const w = add(mul(s, cos(a)), t, sin(a)), e = cross(d, w), M = 14, ru = r() * 9, tw = r.r(-.12, .12); // from the heart outward: rises, opens, and its end turns back
        const mid = [[0, 0]]; for (let i = 0; i < M; i++) { const g = mix(a0, a1, (i / M) ** 1.2); const [x, y] = mid[i]; mid.push([x + sin(g) * L / M, y + cos(g) * L / M]); }
        b.sheet(nu, nv, (u, v) => { const x = u * M, i = min(M - 1, floor(x)), m = lerp([...mid[i], 0], [...mid[i + 1], 0], x - i), q = v * 2 - 1, wd = W * max(u > .99 ? .03 : .2, sin(PI * min(1, .1 + u * .9) ** 1.15) ** .75), g = mix(a0, a1, u ** 1.2), nn = add(mul(d, sin(g)), w, -cos(g)), y = wd * (.32 * q * q * (1 - u * .8)) + sin(u * 11 + ru + q * 2) * q * q * wd * .13 + lift; const c = lerp(lerp(ice, vio, ss(.08, .5, u)), deep, ss(.45, 1, u) * .75); // the veins are paler than the skin between them
          return [add(add(add(add(add(o, w, m[0]), d, m[1]), nn, y), e, q * wd), e, tw * u * u * W), mul(lerp(c, ice, (abs(q) < .1 ? .5 : .0) * (1 - u * .7)), dim * (1 - .12 * abs(q))), .55 * (1 - ss(0, .34, u)), .004 * u]; }); };
      b.as({ leaf: .9, bend: 0, gloss: .1 }, () => { if (far) { for (let i = 0; i < 5; i++) { const w = out(0), a = ph + i * TAU / 5, x = add(mul(s, cos(a)), t, sin(a)), e = cross(d, x), p = b.v(o, ice, .6), q = add(add(o, x, R * .8), d, R * .3); b.t(p, b.v(add(q, e, -R * .42), lerp(vio, ice, .3)), b.v(add(q, e, R * .42), lerp(vio, ice, .3))); } return; }
        for (let i = 0; i < 6; i++) petal(ph + i * TAU / 6 + r.r(-.08, .08), R * r.r(1.02, 1.14), R * .3, .75, 2.05, 0, 5, 4, .92); for (let i = 0; i < 5; i++) petal(ph + .5 + i * TAU / 5 + r.r(-.1, .1), R * r.r(.72, .8), R * .25, .35, 1.35, .001, 4, 4, 1.08); });
      if (far) continue;
      b.lathe(o, d, 4, 8, u => [R * .2 * sin(u * PI / 2), max(.0003, R * .115 * cos(u * PI / 2)), heart, 1]); // the heart, and threads around it
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + ph, w = add(mul(s, cos(a)), t, sin(a)), dd = norm(add(d, w, .55)), q = add(o, w, R * .06), e = cross(dd, w), z = R * r.r(.4, .52), x = add(q, dd, z); const A = b.v(add(q, e, -.0009), ice, .7), B = b.v(add(q, e, .0009), ice, .7), D = b.v(x, ice, .7); b.t(A, B, D); const y = [add(x, e, .0022), add(x, dd, .004), add(x, e, -.0022), add(x, dd, -.002)].map(v => b.v(v, heart, .9)); b.q(...y); }
      b.lathe(o, d, 2, 6, u => [-R * .12 + u * R * .14, .0028 + u * R * .05, sep]);
    }
    return { H, sway: .045 * H, shade: .8, cy: .4 };
  },

  snow(b, st, r, far) {
    const H = [.06, .34, .82, .86][st], g0 = C('#35523d'), g1 = C('#64856a'), white = C('#e6ece6'), rib = C('#9fb59f'), bark = C('#6e5b49'), twig = C('#8d8465');
    const leaf = (o, d, n, L, c, dro) => { // a waxy oval: green inside, and a frosted border
      n = square(n, d); const s = cross(d, n), W = L * .33, at = (x, y, z) => add(add(add(o, d, L * x), s, W * y), n, L * z - dro * L * x * x), rim = lerp(c, white, .88); if (far) return b.chip(o, d, n, L, W * 1.15, lerp(c, white, .3), dro);
      const E = [[.02, 0], [.24, .8], [.58, 1], [.87, .6], [1, 0], [.87, -.6], [.58, -1], [.24, -.8]], fl = .003, I = E.map(([x, y], i) => b.v(at(mix(.52, x, .82), y * .8, .1 * abs(y) - .015), i & 3 ? mul(c, i & 1 ? 1.08 : .94) : lerp(c, rib, .5), 0, fl * x)), O = E.map(([x, y]) => b.v(at(x, y, .015 + .13 * abs(y)), rim, 0, fl * x));
      for (const [x, y, z] of [[0, 1, 7], [7, 1, 2], [7, 2, 6], [6, 2, 3], [6, 3, 5], [5, 3, 4]]) b.t(I[x], I[y], I[z]); for (let i = 1; i < 7; i++) b.q(I[i], O[i], O[i + 1], I[i + 1]); };
    const wax = { leaf: 1, bend: .38, gloss: .5 };
    if (!st) { b.tube(pathOf([0, -.01, 0], up, H * .8, 3, 0, r, .1), () => .0014, 4, () => twig); b.as(wax, () => { for (let i = 0; i < 6; i++) { const d = out(i * PI / 2 * 1.02 + floor(i / 2) * .1 + (i & 1) * PI / 2, .3 + i * .16); leaf([0, H * mix(.3, .8, i / 5), 0], d, up, mix(.026, .013, i / 5), tone(lerp(g0, g1, .4 + i / 12), r), .15); } }); return { H, sway: .002, shade: .5 }; }
    const R = [0, .13, .32, .33][st], trunks = [], nT = [0, 4, 8, 8][st], nW = far ? 42 : [0, 15, 45, 40][st], nL = far ? 3 : [0, 6, 6, 6][st], Lf = [0, .042, .073, .073][st] * (far ? 1.5 : 1);
    for (let i = 0; i < nT; i++) { const a = i * GOLD, k = sqrt((i + .3) / nT), p = pathOf([cos(a) * .02, -.02, sin(a) * .02], out(a, mix(6, 1.75, k)), H * mix(.8, .62, k), 4, .25, r, .14); trunks.push(p); if (!far || i < 4) b.tube(far ? [p[0], p[4]] : p, u => mix(.0085, .0035, u) * H ** .6, far ? 3 : 4, u => lerp(bark, twig, u)); }
    for (let i = 0; i < nW; i++) { // twigs end on a dome, uneven as a bush is
      const t = (i + .5) / nW, a = i * GOLD, y = mix(1, .17, t ** .85), q = sqrt(max(0, 1 - ((y - .42) / .62) ** 2)) * (i % 4 === 2 ? r.r(.3, .65) : r.r(.84, 1.04)), end = [cos(a) * R * q, H * y * r.r(.9, 1.02), sin(a) * R * q]; let o, best = 9; for (const p of trunks) for (const u of [.35, .55, .75, .95]) { const [z] = along(p, u), e = z[1] < end[1] ? hypot(...sub(z, end)) : 9; if (e < best) { best = e; o = z; } } o ||= along(trunks[0], .15)[0];
      const m = add(lerp(o, end, .5), [0, .012, 0]), p = [o, m, end], dt = norm(sub(end, o)); if (!far) b.tube(p, u => mix(.0026, .001, u), 3, () => twig); const c0 = lerp(g0, g1, r.r(0, .55) + .2 * y);
      b.as(wax, () => { for (let k = 0; k < nL; k++) { const u = nL > 1 ? mix(max(.2, 1 - .27 / (best + .01)), 1, k / (nL - 1)) : 1, [z, d1] = along(p, u), aa = k * PI * .5 * 1.12 + i, s = side(d1), w = add(mul(s, cos(aa)), cross(d1, s), sin(aa)), d = norm(add(add(d1, w, k === nL - 1 ? .25 : 1.35), up, .12)), ow = norm([z[0], (z[1] - H * .3) * .8 + .04, z[2]]); leaf(z, d, norm(add(add(up, ow, .8), d1, .6)), Lf * r.r(.78, 1.15) * (k === nL - 1 ? .72 : 1), tone(c0, r, .1, .07), r.r(.02, .25)); } });
      if (st === 3 && (far ? i % 9 === 1 : i % 4 === 0)) { const w = C('#f4f3ea'), sh = C('#b9bdb4'), m2 = far ? 1 : 3 + (i & 1); for (let k = 0; k < m2; k++) { const bd = norm(add(add(norm(end), dt, .7), out(i + k * 2.1, .2), .75)), z = add(end, bd, far ? .015 : r.r(.016, .026)), rr = far ? .014 : r.r(.0062, .0082); b.as({ gloss: .55 }, () => { if (far) { const v = [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(q => b.v(add(z, q, rr), w)); b.t(v[0], v[1], v[3]); b.t(v[3], v[1], v[2]); b.t(v[2], v[1], v[4]); b.t(v[4], v[1], v[0]); } else { b.ball(z, rr, sh, w, 5, 3); } }); if (!far) { const e = side(bd); const A = b.v(add(end, e, .0008), twig), B = b.v(add(end, e, -.0008), twig), D = b.v(z, twig); b.t(A, B, D); } } }
    }
    return { H, sway: .018 * H, shade: .85, cy: .3, grid: 15 };
  },

  frost(b, st, r, far) {
    const K = [.13, .5, .95, 1][st], H = [.045, .15, .27, .345][st], deep = C('#2a5650'), skin = C('#528b80'), pale = C('#a2c8b8'), wool = C('#e3e2cf'), blush = C('#6f7f93');
    const body = (o, a, R, h, ribs, k, nu) => { const ph = r() * TAU, s = side(a), t = cross(a, s), nv = far ? k : ribs * k, prof = u => sin(PI * min(1, .2 + u * .8) ** .92) ** .52, col = (u, c) => mul(lerp(lerp(deep, skin, ss(.05, .75, c)), pale, ss(.72, 1, c) * .62 + .2 * (1 - ss(.1, .9, u)) * c), 1 - .25 * (1 - ss(0, .35, u)));
      const pos = (u, th, c) => { const e = R * prof(u) * (1 + (far ? 0 : .17 * (c - .55))) * (1 + .012 * sin(th * 2 + ph)), y = h * u - h * .09 * ss(.82, 1, u); return add(add(add(o, a, y), s, cos(th) * max(e, .0015)), t, sin(th) * max(e, .0015)); };
      b.as({ gloss: .22 }, () => b.sheet(nu, nv, (u, v) => { const th = v * TAU + ph, c = far ? .7 : (.5 + .5 * cos(v * TAU * ribs)) ** .7 * ss(1.02, .75, u) + (1 - ss(1.02, .75, u)) * .45; return [pos(u, th, c), lerp(col(u, c), blush, .22 * ss(.55, .95, u))]; }, { wrap: 1, inv: 1 }));
      if (!far) for (let i = 0; i < ribs; i++) for (let j = 1; j < nu; j++) { const u = (j + (i & 1) * .5) / nu; if (u > .93) continue; const th = i / ribs * TAU + ph, p = pos(u, th, 1.02), w = norm(sub(p, add(o, a, h * u * .75))), e = cross(w, a), z = max(.0007, R * .02); // a tuft of wool on the rib, and a thorn or two
          const q = [add(p, e, z), add(add(p, a, z * 1.3), w, z * .3), add(p, e, -z), add(add(p, a, -z), w, z * .3)].map(x => b.v(x, wool)), m = q; b.q(q[3], q[2], q[1], q[0]); if (st > 0) for (const y of [-.5, .55]) { const d = norm(add(add(w, a, r.r(.1, .7)), e, y)); b.t(b.v(add(p, a, -z * .4), wool), b.v(add(p, a, z * .4), wool), b.v(add(p, d, R * r.r(.13, .2)), C('#c9b78e'))); } }
      return add(o, a, h * .9); };
    const top = body([0, -.012 * K, 0], up, .135 * K, (st ? .235 : .33) * K, st ? 13 : 7, far ? 9 : st ? 4 : 4, far ? 5 : st ? 8 : 6), caps = [[top, up, .135 * K, 1]];
    if (st) for (let i = 0; i < [0, 1, 3, 3][st]; i++) { const a = i * 2.2 + r.r(-.25, .25), q = r.r(.4, .58) - i * .05, a1 = out(a, 2.4); caps.push([body([cos(a) * .155 * K, -.012 * K, sin(a) * .155 * K], a1, .135 * K * q, .235 * K * q * 1.02, 8, far ? 6 : 4, far ? 2 : 4), a1, .135 * K * q, q]); }
    if (st > 1) for (const [o, d, R, q] of caps) { // clear blue crystals break out of the crown
      const n = st === 2 ? (q === 1 ? 4 : 0) : far ? (q === 1 ? 5 : 1) : q === 1 ? 13 : 4; b.as({ gloss: 1 }, () => { for (let i = 0; i < n; i++) { const a = i * GOLD + .5, k = sqrt(i / n), w = out(a), dd = norm(add(d, w, k * .85 + r.r(-.08, .08))), L = (st === 2 ? .024 : mix(.135, .055, k) * r.r(.8, 1.12)) * (q === 1 ? 1 : q * .95); b.crystal(add(add(o, w, R * .42 * k), d, -.012 * q), dd, L, L * mix(.13, .17, k) * (far ? 1.4 : 1), r, C('#1f78c0'), C('#a6dcfb'), .5, far ? 3 : 6); } }); }
    return { H, sway: 0, shade: .35, grid: 10, soil: .45 };
  }
};
const round = Math.round, kin = (g, i) => { const l = g.attributes.aux.array[i * 3 + 2]; return l > 0 && l < 1 ? 3 : g.attributes.glow.array[i] > 0 ? 2 : l; }, mean = g => { const p = g.attributes.position.array, c = g.attributes.color.array, I = g.index.array, s = [0, 1, 2, 3].map(() => [0, 0, 0, 1e-9]); for (let i = 0; i < I.length; i += 3) { const v = [0, 1, 2].map(k => [p[I[i + k] * 3], p[I[i + k] * 3 + 1], p[I[i + k] * 3 + 2]]), A = hypot(...cross(sub(v[1], v[0]), sub(v[2], v[0]))), m = s[kin(g, I[i])]; m[3] += A; for (let k = 0; k < 9; k++) m[k % 3] += A * c[I[i + floor(k / 3)] * 3 + k % 3] / 3; } return s.map(m => m.slice(0, 3).map(x => x / m[3] || 0)); }, MEAN = {};
export function plantGeo(kind, stage = 3, seed = 1, farStage = 3) {
  const far = stage === 'far', st = far ? farStage : min(3, max(0, stage | 0)), b = new Build(), o = make[kind](b, st, rng(seed * 31 + KINDS.indexOf(kind) * 7 + 5), far), g = b.done(o);
  if (far) { let m = MEAN[kind + st]; if (!m) { const n = plantGeo(kind, st); m = MEAN[kind + st] = mean(n); n.dispose(); } const f = mean(g), c = g.attributes.color.array; for (let i = 0; i < c.length; i++) { const k = kin(g, i / 3 | 0); if (m[k][0] && f[k][0]) c[i] *= m[k][i % 3] / f[k][i % 3]; } } // stems and fruit, leaves, what glows, and petals, each for itself
  g.name = kind + ' ' + stage; return g;
}

// ---------- things for the hand
const item = {
  joint(b, r) { const L = .09, y0 = -.022, paper = C('#e9e2d2'), tan = C('#c9a877'), ash = C('#8b8781'), coal = C('#17120f'), n = 16, R = u => mix(.0027, .0047, u), wob = (u, th) => 1 + .035 * sin(th * 3 + u * 21) * ss(.2, .6, u) + .03 * sin(th * 2 - u * 34) * ss(.3, .8, u);
    b.as({ gloss: .05 }, () => b.lathe([0, y0, 0], up, 24, n, (u, th) => { const e = ss(.895, .94, u + .012 * sin(th * 2 + 1) + .008 * sin(th * 5)), seam = abs(((th / TAU - u * 1.3) % 1 + 1) % 1 - .5) < .035 ? .84 : 1, tip = ss(.96, 1, u), c = lerp(lerp(mul(paper, seam * (.95 + .05 * sin(u * 60 + th * 2))), C('#9a6a35'), ss(.86, .9, u) * .75), lerp(coal, ash, .35 + .35 * sin(th * 4 + u * 90)), e); return [u * L, max(1e-4, R(u) * wob(u, th) * (1 - .12 * e) * (1 - tip * .55)), u < .2 ? lerp(c, tan, .3) : c, e * tip * .5 * (sin(th * 3) > .2)]; }));
    b.lathe([0, y0 + L - .0006, 0], up, 2, 10, (u, th) => [.0012 * sin(u * PI / 2) * (1 + .4 * sin(th * 4)), max(1e-5, .0024 * cos(u * PI / 2)), sin(th * 3 + u * 4) > .3 ? C('#c23b0a') : ash, sin(th * 3 + u * 4) > .3 ? .8 : 0]);
    b.sheet(1, 40, (u, v) => { const a = v * TAU * 2.4, q = .00025 + .0009 * v; return [[cos(a) * q, y0 + .0004 - u * .0006, sin(a) * q], tan]; }); b.lathe([0, y0, 0], up, 1, n, (u, th) => [.0004, u ? .0002 : .0027, mul(tan, .55)]); return { H: .07, shade: 0 }; }, // the rolled card at its mouth
  shrooms(b, r) { make.shroom(b, 3, r, false, 3); const P = b.P; for (let i = 0; i < P.length; i += 3) { P[i] *= .8; P[i + 1] = P[i + 1] * .8 - .035; P[i + 2] *= .8; } return { H: .08, shade: .4, soil: 0 }; },
  lsd(b, r) { const h = .015, y = .009, T = .00018, wh = C('#f0ece0'), cols = ['#e0342c', '#f2a516', '#f6e23c', '#2fa84f', '#2878d0', '#7a3bb5'].map(C), ink = C('#26204a'), sq = th => 1 / max(abs(cos(th)), abs(sin(th)));
    const at = (q, th, z) => [cos(th) * q, y + sin(th) * q, z + .0006 * (cos(th) * q / h) ** 2]; // the sheet is a little bent
    for (const z of [1, -1]) { const F = (a, b_, c, d, col) => b.face(z > 0 ? [a, b_, c, d] : [d, c, b_, a], z > 0 ? col : wh), A = 12, S = 5, N = A * S, RR = 11, Rm = h * .86;
      for (let i = 0; i < N; i++) { const t0 = i / N * TAU, t1 = (i + 1) / N * TAU; for (let j = 0; j < (z > 0 ? RR : 0); j++) { const q0 = j / RR * Rm, q1 = (j + 1) / RR * Rm, tw = q => q / Rm * 1.9, arm = floor(i / S) % 6; F(at(q0, t0 + tw(q0), z * T), at(q1, t0 + tw(q1), z * T), at(q1, t1 + tw(q1), z * T), at(q0, t1 + tw(q0), z * T), j === RR - 1 ? ink : mul(cols[arm], (.92 + .08 * r()) * (j < 2 ? 1.05 : 1))); }
        const a0 = i / N * TAU + PI / 4, a1 = (i + 1) / N * TAU + PI / 4; F(at(z > 0 ? Rm : 0, a0, z * T), at(h * sq(a0), a0, z * T), at(h * sq(a1), a1, z * T), at(z > 0 ? Rm : 0, a1, z * T), wh); }
      if (z > 0) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i & 1 ? .0019 : .0046, a1 = a + TAU / 10, q1 = i & 1 ? .0046 : .0019; b.face([[0, y, T * 2.5], at(q, a, T * 2.5), at(q1, a1, T * 2.5)], C('#fff6d0')); } // a star in the middle
      for (let k = 1; k < 4; k++) for (let i = 0; i < 30; i++) for (const w of [0, 1]) { const p = (k / 4 * 2 - 1) * h, s = ((i + .5) / 30 * 2 - 1) * h, e = .00028, g = .00016, x = w ? p : s, v = w ? s : p, ex = w ? g : e, ey = w ? e : g, zz = z * T * 1.9 + .0006 * (x / h) ** 2; F([x - ex, y + v - ey, zz], [x + ex, y + v - ey, zz], [x + ex, y + v + ey, zz], [x - ex, y + v + ey, zz], C('#8d877c')); } } // rows of little holes, where it tears
    b.sheet(1, 96, (u, v) => { const a = v * TAU, q = h * sq(a) * (1 + .012 * (round(v * 96) & 1)); return [at(q, a, (u ? 1 : -1) * T), mul(wh, .85)]; }, { wrap: 1 }); return { H: .03, shade: 0 }; },
  meth(b, r) { const W = .021, H0 = -.018, H1 = .034, ic = C('#78bde4'), lt = C('#c4eafb'), film = C('#c4d6de'), fill = H0 + .031;
    b.as({ gloss: 1 }, () => { b.sheet(9, 14, (u, v) => { const th = v * TAU, k = sin(PI * min(1, .1 + u * .85)) ** .5; return [[cos(th) * (W - .0035) * k * r.r(.85, 1), H0 + .0015 + u * (fill - H0 - .006) * r.r(.94, 1), sin(th) * .0042 * k * r.r(.7, 1.1)], mul(lerp(ic, lt, r()), r.r(.4, .85)), .03]; }, { wrap: 1 }); for (let i = 0; i < 150; i++) { const u = r(), y = H0 + .003 + (fill - H0) * u * (1 - .25 * r()), k = sin(PI * min(1, (y - H0) / (fill - H0) * .55 + .28)), x = r.r(-1, 1) * (W - .0045), z = (r() < .5 ? -1 : 1) * .0062 * k * sqrt(max(.05, 1 - (x / W) ** 2)) * r.r(.55, 1), d = norm([r.r(-1, 1), r.r(-1, 1), r.r(-.35, .35)]), L = r.r(.003, .0088); b.crystal(add([x, y, z], d, -L / 2), d, L, L * r.r(.16, .3), r, mul(lerp(ic, lt, r() * .5), r.r(.8, 1.1)), lt, .06, 4); } });
    // the clear film itself is only where it catches the light: the seams, the zip, a few creases. Between them one looks straight through
    b.as({ gloss: 1 }, () => { const bar = (x0, y0, x1, y1, w, z, c, d = .0004) => { const n = norm([y1 - y0, x0 - x1, 0]), A = [x0, y0, z], B = [x1, y1, z], q = mul(n, w), f = [0, 0, d]; const v = [sub(A, q), add(A, q), add(B, q), sub(B, q)]; b.face(v.map(p => add(p, f)), c); b.face(v.map(p => sub(p, f)).reverse(), c); for (let i = 0; i < 4; i++) b.face([add(v[i], f), sub(v[i], f), sub(v[(i + 1) & 3], f), add(v[(i + 1) & 3], f)], mul(c, .9)); };
      for (const s of [-1, 1]) bar(s * W, H0, s * W, H1, .0008, 0, film); bar(-W, H0, W, H0, .0011, 0, film); bar(-W, H1, W, H1, .0005, .0007, film, .0002); bar(-W, H1, W, H1, .0005, -.0007, film, .0002); bar(-W, H1 - .0065, W, H1 - .0065, .0008, 0, C('#2f7fc0'), .0008); bar(-W, H1 - .0084, W, H1 - .0084, .0005, 0, lt, .0008);
}); return { H: .05, shade: 0 }; },
  coke(b, r) { const p = C('#ece9e0'), in_ = C('#d5d2c8'), pw = C('#fbfbf8'), W = .0165, y0 = -.02, yf = .012, yb = .027, z0 = .0035, blg = (x, y) => .0032 * (1 - (x / W) ** 2) * ss(y0, y0 + .012, y);
    const wall = (y1, z, out_, tear) => { for (const s of [0, 1]) b.sheet(8, 10, (u, v) => { const x = (v * 2 - 1) * W, Y = y1 + (tear ? .0011 * sin(v * 9 + 1) - .0012 * v : 0), y = mix(y0, Y, u), fl = tear ? .003 * ss(.75, 1, u) : .006 * ss(.55, 1, u), crease = abs(v - .5) < .06 || abs(y - .001) < .0018 ? .86 : 1; return [[x, y, z * (.0004 + blg(x, y) + (y > y0 + .001 ? .0005 : 0)) + (tear ? fl : -fl) + (s ? -z * .00025 : 0)], mul(s ? in_ : p, crease)]; }, { inv: (z > 0) === !s ? 1 : 0 }); };
    wall(yf, 1, 1, 1); wall(yb, -1, 1, 0); for (const s of [-1, 1]) b.sheet(6, 2, (u, v) => { const y = mix(y0, yf - .001, u); return [[s * (W + .0004 * sin(v * PI)), y, (v * 2 - 1) * (.0009 + .0012 * u)], mul(p, .9)]; }, { inv: s > 0 ? 1 : 0 });
    b.sheet(10, 16, (u, v) => { const a = v * TAU, k = u, x = cos(a) * k * W * .93, z = sin(a) * k * z0 * 1.35 + .0006, n = sin(x * 2300 + z * 900) * sin(z * 3100 + x * 700); return [[x, yf - .0045 + .0105 * (1 - k ** 1.7) * (.9 + .15 * sin(x * 260 + 1)) + n * .00045, z], mul(pw, .93 + .07 * n)]; }, { wrap: 1, inv: 1 });
    return { H: .05, shade: 0 }; },
  dust(b, r) { const gl = C('#9fb0b8'), hi = C('#dfeaf0'), v0 = C('#4a14a0'), v1 = C('#a65cff'), v2 = C('#e6c4ff'), cork = C('#a87c4f'), R = .0092, y0 = -.024, dust = .60, prof = [[0, .0001], [0, .75], [.012, .97], ...Array.from({ length: 21 }, (_, i) => [.04 + i * .029, 1]), [.66, 1], [.72, 1], [.78, .94], [.83, .74], [.86, .62], [.90, .6], [.915, .74], [.945, .76], [.96, .7], [.962, .5]], L = .046, n = 36;
    b.as({ gloss: .95 }, () => b.sheet(prof.length - 1, n, (u, v, i) => { const [y, q] = prof[i], th = v * TAU, line = dust + .02 * sin(th + 1) + .008 * sin(th * 3), k = y > .035 && y < line, sp = r(), c = k ? lerp(lerp(v0, v1, sat(sp * .6 + .15 + .3 * sin(th * 2 + y * 9))), v2, sp > .93 ? .25 : 0) : y < .04 ? lerp(gl, v1, .55) : lerp(mul(gl, .5 + .25 * abs(sin(th * 1.5 + .4)) ** 6 * 3), v1, .35 * (1 - ss(line, line + .2, y))); return [[cos(th) * q * R, y0 + y * L, sin(th) * q * R], y > .9 ? lerp(gl, hi, .5) : c, k ? sp > .95 ? 1 : .4 + .35 * sp : y < .04 ? .25 : .12 * (1 - ss(line, line + .25, y))]; }, { wrap: 1 }));
    b.lathe([0, y0 + L * .93, 0], up, 4, 14, (u, th) => [[0, .001, .0062, .0072, .0072][round(u * 4)], [.0044, .0046, .0052, .0047, .0001][round(u * 4)], mul(cork, r.r(.72, 1.15))]);
    b.as({ gloss: 1 }, () => { for (const [a, w, y1, y2] of [[.62, .035, .08, .72], [3.6, .035, .12, .7]]) b.sheet(8, 1, (u, v) => { const th = a + (v - .5) * 2 * w * sin(PI * (.04 + u * .92)); return [[cos(th) * R * 1.012, y0 + mix(y1, y2, u) * L, sin(th) * R * 1.012], mul(hi, .9), .1]; }); });
    return { H: .05, shade: 0 }; }
};
export function itemGeo(id) { const b = new Build(), g = b.done(item[id](b, rng(77 + ITEMS.indexOf(id)))); g.name = id; return g; }

// ---------- what they are all made of
export function makeMat(W, defs = {}, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .72, metalness: 0, ...o }), uni = { gTime: { value: 0 }, gWind: { value: 1 }, gGlowK: { value: 1 } }; m.name = 'greens'; W.patch(m, defs); // patch() puts its own hook in: ours goes round it
  const was = m.onBeforeCompile, key = m.customProgramCacheKey; m.userData.time = uni.gTime; m.userData.wind = uni.gWind; m.userData.glow = uni.gGlowK; m.customProgramCacheKey = () => 'greens' + key.call(m); m.forceSinglePass = true;
  m.onBeforeCompile = (s, R) => { was?.call(m, s, R); Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;attribute vec3 aux;varying vec3 vAux;varying vec3 vPl;uniform float gTime;uniform float gWind;').replace('#include <project_vertex>', `vAux=vec3(glow,aux.yz);vPl=position;
      if(aux.x>0.){ vec3 ip=vec3(0.);
        #ifdef USE_INSTANCING
        ip=instanceMatrix[3].xyz;
        #endif
        ip+=modelMatrix[3].xyz; float ph=gTime*1.35+dot(ip.xz,vec2(1.7,2.3)),gu=.65+.35*sin(gTime*.37+dot(ip.xz,vec2(.13,.09)));
        transformed.xz+=aux.x*gWind*gu*vec2(sin(ph)+.35*sin(ph*2.3+position.x*9.),.7*sin(ph*.83+1.3)+.35*sin(ph*2.9+position.z*11.)); transformed.y+=aux.x*gWind*gu*.35*sin(ph*3.1+dot(position,vec3(23.,17.,29.))); }
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAux;varying vec3 vPl;uniform float gGlowK;
      float gh3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float gn3(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(mix(gh3(i),gh3(i+vec3(1,0,0)),f.x),mix(gh3(i+vec3(0,1,0)),gh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh3(i+vec3(0,0,1)),gh3(i+vec3(1,0,1)),f.x),mix(gh3(i+vec3(0,1,1)),gh3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      // skin is never one flat colour: fine mottling, gone where it would be smaller than a pixel. The back of a leaf is paler and yellower
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float w=length(fwidth(vPl)),a=1.-smoothstep(.0008,.003,w),b=1.-smoothstep(.003,.012,w); diffuseColor.rgb*=1.+(gn3(vPl*620.+40.)-.5)*.26*a+(gn3(vPl*150.+90.)-.5)*mix(.14,.3,vAux.z)*b; if(vAux.z>.5&&!gl_FrontFacing)diffuseColor.rgb*=vec3(.98,1.,.78)*.86; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.14,vAux.y);')
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ?', 'gl_FrontFacing||vAux.z>.5 ?')) // a leaf is lit through: its back takes the light of its face
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vAux.x*vAux.x*1.6*gGlowK);'); };
  return m;
}

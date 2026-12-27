// Procedural vehicles: lofted body shells, glass, interiors, lamps and wheels. No scene code here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KNOWN } from './known.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise2 = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const texture = (c, srgb) => {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
};

// Box with a one-step chamfer: 24 shared vertices, 44 triangles. The bevel shades as a soft edge.
export function chamferBox(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2], P = [], N = [], I = [], id = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, p = [0, 0, 0], n = [0, 0, 0]; p[a] = s * H[a]; p[b] = u * (H[b] - r); p[c] = v * (H[c] - r); n[a] = s;
    const g = [0, 0, 0]; g[a] = s; g[b] = u; g[c] = v; id[a + g.join()] = P.length / 3; P.push(...p); N.push(...n);
  }
  const q = (...k) => { // wind outwards
    const v = k.map(i => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])), n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), m = v.reduce((a, b) => a.add(b), V(0, 0, 0)); if (n.dot(m) < 0) k.reverse();
    I.push(k[0], k[1], k[2]); if (k[3] !== undefined) I.push(k[0], k[2], k[3]);
  };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, at = (ax, s, u, v) => { const g = [0, 0, 0]; g[a] = s; g[b] = u; g[c] = v; return id[ax + g.join()]; };
    for (const s of [-1, 1]) { q(at(a, s, -1, -1), at(a, s, 1, -1), at(a, s, 1, 1), at(a, s, -1, 1)); for (const u of [-1, 1]) q(at(a, s, u, -1), at(a, s, u, 1), at(b, s, u, 1), at(b, s, u, -1)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) q(...[0, 1, 2].map(a => id[a + [x, y, z].join()]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

// ---------------------------------------------------------------- geometry kit (shared with weapons.js)
// Collects parts per material bucket and merges each bucket into one geometry.
// `cell` picks a swatch in the detail atlas, so one material can be rubber, chrome, cloth and plate.
export class Kit {
  constructor() { this.b = {}; this.m = new THREE.Matrix4(); }
  add(bucket, geo, { p, r, s, m, cell, color = '#ffffff', keepUV } = {}) {
    let g = geo.index ? geo : new THREE.BufferGeometry().copy(geo);
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const mat = m ? m.clone() : new THREE.Matrix4().compose(V(...(p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]), 'YXZ')), V(...(s || [1, 1, 1])));
    g = g.clone().applyMatrix4(mat);
    if (mat.determinant() < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } }
    const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    const uv = g.attributes.uv;
    if (cell !== undefined) {
      const [cx, cy, cw = 1, ch = 1] = CELLS[cell], k = 1 / 8, pad = .06;
      let u0 = 0, u1 = 1, v0 = 0, v1 = 1;
      if (keepUV) { u0 = v0 = Infinity; u1 = v1 = -Infinity; for (let i = 0; i < n; i++) { u0 = Math.min(u0, uv.getX(i)); u1 = Math.max(u1, uv.getX(i)); v0 = Math.min(v0, uv.getY(i)); v1 = Math.max(v1, uv.getY(i)); } }
      for (let i = 0; i < n; i++) {
        let u, v;
        if (keepUV) { u = (uv.getX(i) - u0) / (u1 - u0 || 1); v = (uv.getY(i) - v0) / (v1 - v0 || 1); }
        else { const t = triUV(P, N, i, 2.2); u = Math.abs(((t[0] % 2) + 2) % 2 - 1); v = Math.abs(((t[1] % 2) + 2) % 2 - 1); }
        uv.setXY(i, (cx + pad + u * (cw - 2 * pad)) * k, 1 - (cy + ch - pad - v * (ch - 2 * pad)) * k);
      }
    } else if (!keepUV) for (let i = 0; i < n; i++) { const t = triUV(P, N, i, 1); uv.setXY(i, t[0], t[1]); }
    if (!g.attributes.color) {
      const c = new THREE.Color(color), a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    g.clearGroups(); g.morphAttributes = {};
    (this.b[bucket] ||= []).push(g); return g;
  }
  box(b, s, p, o = {}) {
    const r = Math.min(o.rad ?? .012, Math.min(...s) * .49);
    return this.add(b, r > .0008 && !o.sharp ? (o.seg > 1 ? new RoundedBoxGeometry(s[0], s[1], s[2], 2, r) : chamferBox(...s, r)) : new THREE.BoxGeometry(...s), { ...o, p });
  }
  cyl(b, r0, r1, h, p, o = {}) { return this.add(b, new THREE.CylinderGeometry(r1, r0, h, o.n ?? 16, o.hs ?? 1, !!o.open, o.a0 ?? 0, o.a1 ?? 2 * PI), { ...o, p }); }
  // Cylinder along z
  rod(b, r0, r1, l, p, o = {}) { return this.cyl(b, r0, r1, l, p, { ...o, r: [-PI / 2, 0, 0] }); }
  tube(b, pts, rad, o = {}) { return this.add(b, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), !!o.closed, 'catmullrom', o.tension ?? .5), o.n ?? 12, rad, o.rs ?? 6, !!o.closed), o); }
  lathe(b, pts, o = {}) { return this.add(b, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.n ?? 20), o); }
  extrude(b, pts, depth, o = {}) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const bev = o.bev ?? .002, g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bev, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: o.bs ?? 2, curveSegments: 6 });
    g.translate(0, 0, -(depth - 2 * bev) / 2); return this.add(b, g, o);
  }
  // A surface patch fn(u,v) -> [x,y,z] with thickness th along its normal
  slab(b, fn, nu, nv, th, o = {}) {
    const P = [], I = [], at = (u, v) => V(...fn(u, v)), nrm = (u, v) => {
      const e = .004, a = at(Math.min(1, u + e), v).sub(at(Math.max(0, u - e), v)), c = at(u, Math.min(1, v + e)).sub(at(u, Math.max(0, v - e)));
      return a.cross(c).normalize();
    };
    const top = (nu + 1) * (nv + 1);
    for (const sd of [0, 1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = at(i / nu, j / nv); if (sd) p.addScaledVector(nrm(i / nu, j / nv), -th); P.push(p.x, p.y, p.z);
    }
    const q = (a, b2, c, d) => I.push(a, b2, d, b2, c, d), id = (i, j, s) => s * top + j * (nu + 1) + i;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { q(id(i, j, 0), id(i + 1, j, 0), id(i + 1, j + 1, 0), id(i, j + 1, 0)); if (th) q(id(i, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1), id(i + 1, j, 1)); }
    if (th) {   // rim, with its own vertices so the edge stays crisp
      const rim = [];
      for (let i = 0; i < nu; i++) rim.push([id(i + 1, 0, 0), id(i, 0, 0), id(i, 0, 1), id(i + 1, 0, 1)], [id(i, nv, 0), id(i + 1, nv, 0), id(i + 1, nv, 1), id(i, nv, 1)]);
      for (let j = 0; j < nv; j++) rim.push([id(0, j, 0), id(0, j + 1, 0), id(0, j + 1, 1), id(0, j, 1)], [id(nu, j + 1, 0), id(nu, j, 0), id(nu, j, 1), id(nu, j + 1, 1)]);
      for (const f of rim) { const k = P.length / 3; for (const x of f) P.push(P[x * 3], P[x * 3 + 1], P[x * 3 + 2]); q(k, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return this.add(b, g, o);
  }
  // Adds the same thing at +x and mirrored at -x
  both(fn) { fn(1); fn(-1); }
  merged(bucket) { const l = this.b[bucket]; return l ? mergeGeometries(l, false) : null; }
  tris() { const o = {}; let t = 0; for (const k in this.b) { o[k] = this.b[k].reduce((a, g) => a + g.index.count / 3, 0); t += o[k]; } o.total = t; return o; }
}
function triUV(P, N, i, k) {
  const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.abs(N.getX(i)), b = Math.abs(N.getY(i)), c = Math.abs(N.getZ(i));
  return a >= b && a >= c ? [z * k, y * k] : b >= c ? [x * k, z * k] : [x * k, y * k];
}

// ---------------------------------------------------------------- materials
// Detail atlas, 8x8 cells: [column, row, width, height]
const CELLS = {
  black: [0, 0], rubber: [1, 0], chrome: [2, 0], alu: [3, 0], steel: [4, 0], void: [5, 0], dash: [6, 0], rust: [7, 0],
  cloth: [0, 1], vinyl: [1, 1], carpet: [2, 1], tan: [3, 1], white: [4, 1], amber: [5, 1], red: [6, 1], green: [7, 1],
  plate: [0, 2, 2, 1], gauges: [2, 2, 2, 1], radio: [4, 2, 2, 1], mirror: [6, 2], bed: [7, 2],
};
const SURF = { // colour, roughness, metalness, grain
  black: ['#17181a', .62, 0, 14], rubber: ['#101011', .9, 0, 10], chrome: ['#b9bdc0', .2, .85, 12], alu: ['#8f9396', .42, .75, 16], steel: ['#4a4d50', .5, .7, 20], void: ['#030303', 1, 0, 2],
  dash: ['#24211e', .72, 0, 16], rust: ['#5b3420', .92, .1, 50], cloth: ['#4b4742', .97, 0, 34], vinyl: ['#2b2724', .55, 0, 12], carpet: ['#1d1b19', 1, 0, 26], tan: ['#857c6c', .95, 0, 7],
  white: ['#c9c7c0', .5, 0, 10], amber: ['#b5620f', .25, 0, 8], red: ['#7d1512', .25, 0, 8], green: ['#2c4a2c', .5, .1, 14], mirror: ['#8b98a3', .04, .95, 2], bed: ['#2c2e30', .8, .3, 50],
};
let ATLAS;
function atlas() {
  if (ATLAS) return ATLAS;
  const S = 1024, C = S / 8, [c, g] = canvas(S, S), [o, h] = canvas(S, S);
  g.fillStyle = '#17181a'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(255,160,0)'; h.fillRect(0, 0, S, S);
  let k = 1; const rnd = () => hash(k++, 3.3);
  for (const n in SURF) {
    const [col, ro, me, gr] = SURF[n], [cx, cy] = CELLS[n], x0 = cx * C, y0 = cy * C;
    g.save(); g.beginPath(); g.rect(x0, y0, C, C); g.clip(); h.save(); h.beginPath(); h.rect(x0, y0, C, C); h.clip();
    g.fillStyle = col; g.fillRect(x0, y0, C, C); h.fillStyle = `rgb(255,${ro * 255 | 0},${me * 255 | 0})`; h.fillRect(x0, y0, C, C);
    for (let i = 0; i < 900; i++) { const a = rnd() * gr / 255; g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,245,230'},${a})`; g.fillRect(x0 + rnd() * C, y0 + rnd() * C, 1 + rnd() * 3, 1 + rnd() * 2); }
    if (/chrome|alu|steel|black|bed|mirror/.test(n)) for (let i = 0; i < 26; i++) { // grime and fine scratches
      const x = x0 + rnd() * C, y = y0 + rnd() * C, r = 4 + rnd() * 22, gr2 = h.createRadialGradient(x, y, 0, x, y, r);
      gr2.addColorStop(0, `rgba(255,${Math.min(255, ro * 255 + 110) | 0},${me * 130 | 0},.55)`); gr2.addColorStop(1, `rgba(255,${ro * 255 | 0},${me * 255 | 0},0)`); h.fillStyle = gr2; h.fillRect(x - r, y - r, 2 * r, 2 * r);
      g.strokeStyle = `rgba(${rnd() < .6 ? '20,14,8' : '255,255,255'},${.05 + rnd() * .12})`; g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 40, y + (rnd() - .5) * 14); g.stroke();
    }
    if (n === 'cloth') for (let i = 0; i < C; i += 8) { g.fillStyle = `rgba(0,0,0,${i % 32 ? .13 : .4})`; g.fillRect(x0 + i, y0, 2, C); }
    g.restore(); h.restore();
  }
  { // number plate
    const x = 0, y = 2 * C; g.fillStyle = '#b9b7a8'; g.fillRect(x, y, 2 * C, C); h.fillStyle = 'rgb(255,115,40)'; h.fillRect(x, y, 2 * C, C);
    g.strokeStyle = '#27405f'; g.lineWidth = 4; g.strokeRect(x + 14, y + 14, 2 * C - 28, C - 28); g.fillStyle = '#1d3350'; g.textAlign = 'center';
    g.font = '700 56px Arial,sans-serif'; g.fillText('HM 4·217', x + C, y + 86, 2 * C - 50); g.font = '700 15px Arial,sans-serif'; g.fillText('PINE COUNTY', x + C, y + 35);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(60,42,24,${rnd() * .3})`; g.fillRect(x + rnd() * 2 * C, y + C * Math.sqrt(rnd()), 1 + rnd() * 5, 1 + rnd() * 3); }
  }
  { // instrument cluster
    const x = 2 * C, y = 2 * C; g.fillStyle = '#0b0b0c'; g.fillRect(x, y, 2 * C, C); h.fillStyle = 'rgb(255,60,0)'; h.fillRect(x, y, 2 * C, C);
    for (const [cx, r] of [[70, 42], [180, 42], [125, 20], [232, 16]]) {
      g.strokeStyle = '#b8b4a4'; g.lineWidth = 2; g.beginPath(); g.arc(x + cx, y + 64, r, 0, 7); g.stroke();
      for (let a = -2.3; a < 2.4; a += .33) { g.beginPath(); g.moveTo(x + cx + Math.sin(a) * r * .8, y + 64 - Math.cos(a) * r * .8); g.lineTo(x + cx + Math.sin(a) * r * .95, y + 64 - Math.cos(a) * r * .95); g.stroke(); }
      g.strokeStyle = '#d0561c'; g.beginPath(); g.moveTo(x + cx, y + 64); g.lineTo(x + cx - r * .6, y + 64 + r * .5); g.stroke();
    }
  }
  { // radio and heater controls
    const x = 4 * C, y = 2 * C; g.fillStyle = '#111'; g.fillRect(x, y, 2 * C, C); h.fillStyle = 'rgb(255,120,0)'; h.fillRect(x, y, 2 * C, C);
    g.fillStyle = '#2a3a2c'; g.fillRect(x + 60, y + 24, 136, 28); g.fillStyle = '#8fae86'; g.font = '700 18px Arial,sans-serif'; g.textAlign = 'center'; g.fillText('88  96  104', x + C, y + 45);
    g.fillStyle = '#85827a'; for (const cx of [32, 224]) { g.beginPath(); g.arc(x + cx, y + 40, 15, 0, 7); g.fill(); } for (let i = 0; i < 6; i++) g.fillRect(x + 62 + i * 23, y + 62, 18, 10); for (let i = 0; i < 3; i++) g.fillRect(x + 40, y + 88 + i * 12, 176, 3);
  }
  const map = texture(c, true), orm = texture(o, false);
  return ATLAS = { map, orm };
}
let DETAIL;
export function detailMaterial() {
  if (!DETAIL) { const a = atlas(); DETAIL = new THREE.MeshStandardMaterial({ map: a.map, roughnessMap: a.orm, metalnessMap: a.orm, roughness: 1, metalness: 1, vertexColors: true, side: THREE.DoubleSide }); DETAIL.name = 'vehicleDetail'; }
  return DETAIL;
}
let PAINT;
function paintTex() {
  if (PAINT) return PAINT;
  const S = 512, [c, g] = canvas(S, S), [o, h] = canvas(S, S); let k = 9; const rnd = () => hash(k++, 7.7);
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, S, S); h.fillStyle = 'rgb(255,120,255)'; h.fillRect(0, 0, S, S);
  const wrap = (x, y, r, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx + r > 0 && x + dx - r < S && y + dy + r > 0 && y + dy - r < S) f(x + dx, y + dy); };
  for (let i = 0; i < 90; i++) { // faded and dusty patches
    const r = 30 + rnd() * 90, d = rnd() < .5, a = .04 + rnd() * .07;
    wrap(rnd() * S, rnd() * S, r, (x, y) => { for (const [q, col] of [[g, d ? '70,60,48' : '255,255,255'], [h, d ? '255,210,120' : '255,90,255']]) { const w = q.createRadialGradient(x, y, 0, x, y, r); w.addColorStop(0, `rgba(${col},${q === h ? a * 4 : a})`); w.addColorStop(1, `rgba(${col},0)`); q.fillStyle = w; q.fillRect(x - r, y - r, 2 * r, 2 * r); } });
  }
  for (let i = 0; i < 2600; i++) { const x = rnd() * S, y = rnd() * S; g.fillStyle = `rgba(${rnd() < .7 ? '50,40,30' : '255,255,255'},${rnd() * .16})`; g.fillRect(x, y, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
  for (let i = 0; i < 46; i++) { const x = rnd() * S, y = rnd() * S, a = (rnd() - .5) * .8, l = 10 + rnd() * 60; g.strokeStyle = `rgba(${rnd() < .5 ? '40,36,32' : '255,255,255'},${.1 + rnd() * .2})`; g.lineWidth = .6 + rnd() * .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 9; i++) wrap(rnd() * S, rnd() * S, 8, (x, y) => { const r = 1.5 + rnd() * 3; g.fillStyle = 'rgba(88,46,24,.85)'; h.fillStyle = 'rgb(255,235,10)'; for (const q of [g, h]) { q.beginPath(); q.ellipse(x, y, r, r * .7, rnd() * 3, 0, 7); q.fill(); } });
  return PAINT = { map: texture(c, true), orm: texture(o, false) };
}
const PMC = {};
export function paintMaterial(hex, metal = .22) {
  return PMC[hex + metal] ||= (() => {
    const t = paintTex(), m = new THREE.MeshStandardMaterial({ color: hex, map: t.map, roughnessMap: t.orm, metalnessMap: t.orm, roughness: .72, metalness: metal, vertexColors: true, side: THREE.DoubleSide });
    m.name = 'vehiclePaint'; return m;
  })();
}
let LENS;
function lensTex() {
  if (LENS) return LENS;
  // left half: headlamp (fluted lens over a reflector bowl); right half: tail lamp ribs
  const [c, g] = canvas(512, 256), [e, h] = canvas(512, 256);
  let r = g.createRadialGradient(128, 128, 4, 128, 128, 180); r.addColorStop(0, '#f4f4ee'); r.addColorStop(.12, '#6d7173'); r.addColorStop(.35, '#a9adae'); r.addColorStop(.7, '#5d6163'); r.addColorStop(1, '#2b2d2f'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, 0, 3, 256); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 6, 0, 4, 256); } g.fillStyle = 'rgba(0,0,0,.3)'; for (const y of [84, 168]) g.fillRect(0, y, 256, 3);
  r = h.createRadialGradient(128, 128, 4, 128, 128, 175); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#d8d8d8'); r.addColorStop(1, '#4a4a4a'); h.fillStyle = r; h.fillRect(0, 0, 256, 256); h.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < 256; x += 16) h.fillRect(x, 0, 3, 256);
  g.fillStyle = '#fff'; g.fillRect(256, 0, 256, 256); h.fillStyle = '#fff'; h.fillRect(256, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(256, y, 256, 4); h.fillStyle = 'rgba(0,0,0,.45)'; h.fillRect(256, y, 256, 4); } for (let x = 256; x < 512; x += 24) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 4, 256); }
  return LENS = { map: texture(c, true), em: texture(e, true) };
}
let GLASS;
const glassMaterial = () => GLASS ||= Object.assign(new THREE.MeshStandardMaterial({ color: '#141b1e', roughness: .06, metalness: .1, transparent: true, opacity: .42, depthWrite: false }), { name: 'vehicleGlass' });

// ---------------------------------------------------------------- body specifications
// z runs from the nose (-L/2) to the tail. cowl/roofF/roofR/deck: windscreen base, roof front, roof rear, rear glass base.
const SPEC = {
  sedan: { L: 4.85, W: 1.8, H: 1.44, sill: .24, belt: .89, nose: .77, tail: .87, cowl: -.78, roofF: -.1, roofR: 1.0, deck: 1.52, wb: 2.78, fo: .95, R: .325, tw: .2, mass: 1450, cut: [.03, .4, .9, .97], doors: [-.72, .28, 1.14], lamps: 'quad', rim: 'cap', color: '#5f7480', bench: 1 },
  wagon: { L: 4.85, W: 1.8, H: 1.47, sill: .24, belt: .89, nose: .77, tail: .9, cowl: -.8, roofF: -.12, roofR: 2.1, deck: 2.36, wb: 2.78, fo: .95, R: .325, tw: .2, mass: 1600, cut: [.03, .33, .62, .96], doors: [-.74, .26, 1.12], lamps: 'rect', rim: 'steel', color: '#5a4a35', bench: 1, wood: 1, rack: 1 },
  pickup: { L: 5.19, W: 1.89, H: 1.75, sill: .42, belt: 1.12, nose: 1.02, tail: 1.12, cowl: -.95, roofF: -.42, roofR: .44, deck: .58, wb: 2.974, fo: 1.017, R: .377, tw: .24, mass: 1900, cut: [.04, .84], doors: [-.88, .4], lamps: 'rect', rim: 'steel', color: '#6b2b22', bed: [.72, 2.5] },
  van: { L: 5.24, W: 1.94, H: 2.18, sill: .3, belt: .98, nose: .82, tail: .98, cowl: -1.45, roofF: -.75, roofR: 2.4, deck: 2.5, wb: 3.114, fo: .87, R: .351, tw: .21, mass: 2100, cut: [.04, .3], panel: 1, sit: .24, doors: [-1.2, -.1, .9], lamps: 'round', rim: 'cap', color: '#a39f92' },
  sport: { L: 4.57, W: 1.84, H: 1.26, sill: .19, belt: .8, nose: .62, tail: .8, cowl: -.52, roofF: .18, roofR: 1.25, deck: 2, wb: 2.752, fo: .941, R: .325, tw: .245, mass: 1250, cut: [.03, .72, .97], doors: [-.28, .68], lamps: 'slim', rim: 'five', color: '#7a1a17', metal: .32 },
  hatchback: { L: 4.04, W: 1.71, H: 1.5, sill: .24, belt: .92, nose: .78, tail: .9, cowl: -.72, roofF: -.15, roofR: 1.6, deck: 1.82, wb: 2.669, fo: .705, R: .3023, tw: .18, mass: 1050, cut: [.03, .4, .9, .97], doors: [-.5, .48, 1.4], lamps: 'quad', rim: 'cap', color: '#8a9a5a', bench: 1 },
  offroader: { L: 4.06, W: 1.8, H: 1.87, sill: .34, belt: 1.1, nose: .95, tail: 1.1, cowl: -.78, roofF: -.5, roofR: 1.85, deck: 1.92, wb: 2.724, fo: .683, R: .3965, tw: .24, mass: 1800, cut: [.03, .4, .9, .97], doors: [-.58, .4, 1.5], lamps: 'round', rim: 'steel', color: '#5a6a48', bench: 1 },
  boxtruck: { L: 5.98, W: 2.11, H: 2.1, sill: .36, belt: 1.12, nose: .98, tail: 1.1, cowl: -1.62, roofF: -1.05, roofR: .3, deck: .4, wb: 3.558, fo: .99, R: .416, tw: .24, mass: 3400, cut: [.04, .84], sit: .28, doors: [-1.34, -.12], lamps: 'rect', rim: 'steel', color: '#d8d4c8', bed: [.5, 2.9] },
  bus: { L: 11, W: 2.5, H: 3.06, sill: .36, belt: 1.32, nose: 1.2, tail: 1.3, cowl: -5.2, roofF: -4.9, roofR: 5.0, deck: 5.2, wb: 5.9, fo: 2.35, R: .5, tw: .35, mass: 9500, cut: [.04, .3], panel: 1, doors: [-4.86, -3.92], lamps: 'round', rim: 'steel', color: '#2d4a6e', inBuilt: { seat: [-.60, 2.06, -4.13, .86, 1.36], wheel: [-.60, 1.50, -4.68, -.8] } }, // its shape, seats and dash are the model's (wagon.js)
  police: { L: 4.95, W: 1.86, H: 1.46, sill: .25, belt: .91, nose: .8, tail: .89, cowl: -.8, roofF: -.1, roofR: 1.05, deck: 1.58, wb: 2.9, fo: .95, R: .34, tw: .215, mass: 1750, cut: [.03, .4, .9, .97], doors: [-.74, .3, 1.18], lamps: 'quad', rim: 'steel', color: '#d6d6d0', bench: 1, police: 1 },
};
// Two cars that people know, all of them the model's (tools/cars): the 911 of 1989 to 1994 with the wide body, and the Countach of 1985
SPEC.p964 = { ...SPEC.sport, L: 4.25, W: 1.775, H: 1.31, sill: .2, belt: .87, nose: .6, tail: .75, cowl: -.5, roofF: -.05, roofR: .6, deck: 1.2, wb: 2.272, fo: .87, R: .318, tw: .23, mass: 1470, doors: [-.86, .4], lamps: 'round', color: '#a3160f', inBuilt: { seat: [-.355, 1.09, .05, .20, .43, .06], wheel: [-.355, .80, -.33, -.38] } };
SPEC.countach = { ...SPEC.sport, L: 4.14, W: 2, H: 1.07, sill: .17, belt: .8, nose: .42, tail: .88, cowl: -.9, roofF: -.28, roofR: .3, deck: .5, wb: 2.5, fo: .92, R: .31, tw: .285, mass: 1490, doors: [-.84, .2], color: '#a3130d', inBuilt: { seat: [-.375, .87, .0, .20, .26, .36], wheel: [-.375, .66, -.42, -.42] } };
for (const k in KNOWN) SPEC[k] = { ...SPEC.sport, lamps: 'round', ...KNOWN[k].spec }; // and the others of that kind
SPEC.plow = { ...SPEC.boxtruck, color: '#c8641c', mass: 5200 }; // the box truck with a blade and a salt spreader (the model's)
SPEC.taxi = { ...SPEC.sedan, color: '#f0b01e' }; // the sedan with a roof sign, lettering and a partition; its colour is in the picture
export const VEHICLE_KINDS = [...Object.keys(SPEC), 'tractor'], EXTRA = {}; // EXTRA: kinds made elsewhere (army.js), kind -> color => vehicle

function shell(spec, kit) {
  const { L, W, sill, belt, nose, tail, cowl, deck, wb, fo, R, bed } = spec, hw = W / 2, zf = -L / 2, zr = L / 2, axF = zf + fo, axR = axF + wb, ra = R + .065, flat = spec.panel || spec.rack;
  const top = z => z < cowl ? lerp(nose, belt, Math.pow(clamp((z - zf) / (cowl - zf), 0, 1), .7)) : z > deck ? lerp(belt, tail, (z - deck) / (zr - deck || 1)) : belt;
  const inset = (z, r = .075) => { const d = Math.min(z - zf, zr - z); return d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0; };
  const plan = z => hw - (z < 0 ? .1 : .06) * Math.pow(Math.abs(z) / (L / 2), 4) - inset(z);
  const arch = z => { let y = sill; for (const a of [axF, axR]) { const d = Math.abs(z - a); if (d < ra) y = Math.max(y, R + Math.sqrt(ra * ra - d * d) * 1.0); } return y; };
  const crease = lerp(sill, belt, .66);
  const sideX = (y, z) => {
    let x = plan(z);
    x -= .085 * Math.pow(clamp((crease - y) / (crease - sill), 0, 1), 2.2);          // tuck under
    x -= .045 * Math.pow(clamp((y - crease) / (belt - crease), 0, 1), 1.4);          // tumblehome
    x -= .012 * smooth(crease - .012, crease + .012, y);                             // shoulder line
    for (const a of [axF, axR]) { const d = Math.hypot(z - a, y - R) - ra; x += .024 * Math.exp(-Math.max(0, d) * 13) * (y > R * .8 ? 1 : .4); }
    return x;
  };
  const topIn = z => top(z) - inset(z) * .7;
  const rad = .035, crown = .035;
  // rows: 0..S side (absolute heights), then rounded shoulder, then the top out to the centre line
  const sideY = [0, .12, .3, .48, .63, .655, .675, .82, 1], S = sideY.length - 1, topT = [.018, .055, .14, .38, .58, 1];
  const row = (z, j) => {
    const yt = topIn(z);
    if (j <= S) { const y = Math.max(lerp(sill + inset(z) * .4, yt - rad, sideY[j]), Math.min(arch(z), yt - rad - .004 * (S - j))); return [sideX(y, z), y]; }
    const xs = sideX(yt - rad, z), t = topT[j - S - 1], x = xs * (1 - t);
    let y = yt - rad + rad * Math.sqrt(1 - (1 - clamp((xs - x) / .055, 0, 1)) ** 2) + crown * (1 - (x / xs) ** 2) * smooth(0, .3, Math.min(z - zf, zr - z));
    if (z < cowl) y += .012 * smooth(.62, .56, x / hw) * smooth(0, .4, z - zf);      // raised bonnet centre
    return [x, y];
  };
  const zs = new Set(); const push = z => zs.add(Math.round(clamp(z, zf, zr) * 1e4) / 1e4);
  for (const d of [0, .012, .035, .075]) { push(zf + d); push(zr - d); }
  for (let i = 0; i <= 22; i++) push(lerp(zf, zr, i / 22));
  for (const a of [axF, axR]) for (let i = 0; i <= 11; i++) push(a - ra * Math.cos(PI * i / 11));
  for (const z of [cowl, deck, ...(bed || [])]) push(z);
  let Z = [...zs].sort((a, b) => a - b); Z = Z.filter((z, i) => !i || z - Z[i - 1] > .011 || z === zr);
  const J = S + 1 + topT.length, P = [], I = [];
  for (const sg of [1, -1]) {
    const o = P.length / 3; for (const z of Z) for (let j = 0; j < J; j++) { const [x, y] = row(z, j); P.push(sg * x, y, z); }
    for (let i = 0; i < Z.length - 1; i++) for (let j = 0; j < J - 1; j++) {
      const zm = (Z[i] + Z[i + 1]) / 2; if (j > S + 1 && ((zm > cowl && zm < deck) || (bed && zm > bed[0] && zm < bed[1]))) continue;
      const a = o + i * J + j, b = a + 1, c = a + J + 1, d = a + J; sg > 0 ? I.push(a, b, d, b, c, d) : I.push(a, d, b, b, d, c);
    }
  }
  for (const [z, dir] of [[zf, -1], [zr, 1]]) { // end faces
    const o = P.length / 3, n = 6; for (let j = 0; j < J; j++) { const [x, y] = row(z, j); for (let i = 0; i <= n; i++) { const u = 1 - 2 * i / n; P.push(x * u, y, z + dir * .02 * (1 - u * u)); } }
    for (let j = 0; j < J - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, b = a + 1, c = b + n + 1, d = a + n + 1; dir < 0 ? I.push(a, b, d, b, c, d) : I.push(a, d, b, b, d, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getX(i) ** 2 + N.getY(i) ** 2 + N.getZ(i) ** 2 < .5) N.setXYZ(i, Math.sign(P[i * 3]) || 1, 0, 0);
  kit.add('paint', g);
  return { sideX, topIn, arch, axF, axR, ra, zf, zr, hw, crease, crown, rowTop: (x, z) => { const xs = sideX(topIn(z) - rad, z); return topIn(z) + crown * (1 - (x / xs) ** 2) * smooth(0, .3, Math.min(z - zf, zr - z)) + (z < cowl ? .012 * smooth(.62, .56, Math.abs(x) / hw) * smooth(0, .4, z - zf) : 0); } };
}

function makeCar(kind, color) {
  const sp = { ...SPEC[kind] }, k = new Kit(), B = shell(sp, k), { L, W, H, sill, belt, cowl, roofF, roofR, deck, R, tw, bed } = sp, { zf, zr, hw, sideX, axF, axR, ra, crease } = B;
  // seam or strip lying on the body side
  const sideLine = (bucket, pts, w, th, cell, extra = {}) => { // pts: [z,y][]
    k.both(sg => { for (let i = 0; i < pts.length - 1; i++) {
      const [z0, y0] = pts[i], [z1, y1] = pts[i + 1], l = Math.hypot(z1 - z0, y1 - y0) || 1, nz = -(y1 - y0) / l * w / 2, ny = (z1 - z0) / l * w / 2, n = Math.max(1, Math.ceil(l / .3));
      k.slab(bucket, (u, v) => { const t = sg > 0 ? u : 1 - u, z = lerp(z0, z1, t) + nz * (1 - 2 * v), y = lerp(y0, y1, t) + ny * (1 - 2 * v); return [sg * (sideX(y, z) + th), y, z]; }, n, w > .1 ? 6 : 1, extra.solid ? th + .004 : 0, { cell, ...extra });
    } });
  };
  const topLine = (x0, z0, x1, z1, w = .008) => k.slab('trim', (u, v) => { const l = Math.hypot(x1 - x0, z1 - z0), a = (z1 - z0) / l * w * (v - .5), b = -(x1 - x0) / l * w * (v - .5), x = lerp(x0, x1, u) + a, z = lerp(z0, z1, u) + b; return [x, B.rowTop(x, z) + .0025, z]; }, 7, 1, 0, { cell: 'void' });
  // ---- greenhouse
  const wb = hw - .085, wr = hw - (sp.panel ? .16 : .24), yb = belt - .012, yr = H - .045;
  const side = sg => (u, v, off = 0) => { const zb = lerp(cowl + .02, deck - .01, u), zt = lerp(roofF, roofR, u), q = v + .10 * v * (1 - v); return [sg * (lerp(wb, wr, q) + off), lerp(yb, yr, v), lerp(zb, zt, v)]; };
  const strip = (sg, u0, u1, v0, v1, off, th, bucket, o, nu = 1) => { const f = side(sg); k.slab(bucket, (u, v) => f(sg > 0 ? lerp(u1, u0, u) : lerp(u0, u1, u), lerp(v0, v1, v), off), nu, 4, th, o); };
  const cuts = [...sp.cut, 1], glassZones = []; let prev = 0;
  k.both(sg => {
    // pillars: [start,end] in u; glass between
    const pil = []; const pw = i => i === 0 ? [0, sp.cut[0] + .012] : i === sp.cut.length - 1 ? [sp.cut[i], 1] : [sp.cut[i] - .012, sp.cut[i] + (sp.panel ? .03 : .018)];
    for (let i = 0; i < sp.cut.length; i++) pil.push(pw(i));
    if (sp.panel) { pil.pop(); pil.push([sp.cut[1] - .01, 1]); }
    for (const [a, b] of pil) strip(sg, a, b, 0, 1, .006, .035, 'paint', {}, b - a > .3 ? 8 : 1);
    strip(sg, 0, 1, .93, 1.02, .008, .04, 'paint', {}, 10);                           // roof rail
    strip(sg, 0, 1, .9, .935, .004, .02, 'trim', { cell: 'rubber' }, 8);              // drip seal
    for (let i = 0; i < pil.length - 1; i++) {
      const a = pil[i][1], b = pil[i + 1][0]; if (b - a < .03) continue;
      strip(sg, a - .004, b + .004, .02, .93, -.006, .006, 'glass', {}, 3);
      for (const [c, d, e, f] of [[a - .002, a + .008, 0, .92], [b - .008, b + .002, 0, .92], [a, b, 0, .035]]) strip(sg, c, d, e, f, .002, .018, 'trim', { cell: 'rubber' }, d - c > .1 ? 3 : 1);
      strip(sg, a, b, -.012, .022, .014, .02, 'trim', { cell: 'chrome' }, 3);
    }
  });
  // roof skin
  k.slab('paint', (u, v) => { const x = lerp(-1, 1, u), e = Math.pow(Math.abs(x), 6); return [-x * (wr + .012), yr + .055 * (1 - x * x) - .012 * e + .02 * Math.sin(PI * v), lerp(roofF - .015, roofR + .015, v)].map((q, i) => i === 0 ? -q : q); }, 10, 8, -.03);
  k.slab('interior', (u, v) => [lerp(-wr, wr, u) * .97, yr - .012 + .03 * Math.sin(PI * u), lerp(roofF, roofR, v)], 4, 4, 0, { cell: 'tan' });
  // windscreen and rear glass, bowed in plan, with rubber surrounds
  const screen = (z0, z1, dir) => {
    const f = (u, v, off = 0) => { const x = lerp(-1, 1, dir < 0 ? 1 - u : u), bow = (1 - x * x) * (sp.panel || sp.bed && dir > 0 ? .05 : .09); const q = v + .1 * v * (1 - v); return [x * lerp(wb - .02, wr - .01, q), lerp(yb, yr, v) + .035 * v * (1 - x * x) + off * .5, lerp(z0, z1, v) + dir * (bow + off)]; };
    k.slab('glass', (u, v) => f(lerp(.03, .97, u), lerp(.03, .95, v)), 8, 4, .006, {});
    for (const [a, b, c, d] of [[0, .045, 0, 1], [.955, 1, 0, 1], [0, 1, 0, .05], [0, 1, .93, 1]]) k.slab('trim', (u, v) => f(lerp(a, b, u), lerp(c, d * .985, v), .002), b - a > .5 ? 8 : 1, d - c > .5 ? 4 : 1, .02, { cell: 'rubber' });
    return f;
  };
  const ws = screen(cowl + .02, roofF, -1), rs = screen(deck - .01, roofR, 1);
  for (const [a, b] of [[.16, .5], [.52, .86]]) { // wipers
    const p0 = ws(a, .03, .03), p1 = ws(b, .1, .02), m = ws((a + b) / 2, .07, .035);
    k.tube('trim', [p0, m, p1], .006, { n: 5, rs: 4, cell: 'black' }); k.tube('trim', [ws(a + .06, .07, .012), ws(b + .05, .12, .012)], .005, { n: 6, rs: 4, cell: 'rubber' });
  }
  k.slab('trim', (u, v) => { const x = lerp(-wb + .03, wb - .03, u), z = cowl + lerp(-.1, .08, v); return [x, Math.max(belt, B.rowTop(x, Math.min(z, cowl))) + .006, z - .08 * (1 - (x / wb) ** 2) * v]; }, 8, 1, .02, { cell: 'black' }); // scuttle
  if (sp.rack) k.both(s => { k.box('trim', [.03, .03, 1.7], [s * (wr - .1), H + .06, 1.05], { cell: 'chrome' }); for (const z of [.3, 1.05, 1.8]) k.box('trim', [.035, .07, .06], [s * (wr - .1), H + .03, z], { cell: 'black' }); });
  if (sp.rack) for (const z of [.55, 1.05, 1.55]) k.box('trim', [2 * wr - .2, .02, .045], [0, H + .07, z], { cell: 'chrome' });
  // ---- seams, mouldings, handles
  const yTop = belt - .02, dr = sp.doors, foot = sill + .05;
  const clear = z => Math.max(foot, B.arch(z) + .012);
  const seam = (z, lean = 0) => sideLine('trim', Array.from({ length: 6 }, (_, i) => { const y = lerp(clear(z), yTop, i / 5); return [z + lean * (y - foot), Math.max(y, clear(z + lean * (y - foot)))]; }), .009, .0025, 'void');
  dr.forEach((z, i) => seam(z, i === 0 ? .04 : 0));
  sideLine('trim', [[dr[0], foot], [Math.min(dr[dr.length - 1], axR - ra - .01), foot]], .009, .0025, 'void');
  for (let i = 0; i < dr.length - 1; i++) { const z = dr[i + 1] - .13, y = crease + .055; if (sp.panel && i === 1) continue;
    k.both(s => { const x = s * sideX(y, z); k.box('trim', [.012, .045, .16], [x, y, z], { cell: 'void' }); k.box('trim', [.022, .02, .13], [x + s * .012, y + .004, z], { cell: 'chrome' }); k.cyl('trim', .01, .01, .01, [x + s * .006, y - .04, z + .04], { r: [0, 0, PI / 2], n: 8, cell: 'chrome' }); }); }
  const yM = lerp(sill, belt, .42), bands = [[zf + .16, axF - ra - .02], [axF + ra + .02, axR - ra - .02], [axR + ra + .02, zr - .16]];
  for (const [a, b] of bands) if (b - a > .1) { const np = Math.ceil((b - a) / .5), ps = Array.from({ length: np + 1 }, (_, i) => [lerp(a, b, i / np), yM]); sideLine('trim', ps, .045, .012, 'black', { solid: 1 }); sideLine('trim', ps, .01, .0145, 'chrome', { solid: 1 }); }
  if (sp.wood) for (const [a, b] of [[axF + ra + .03, axR - ra - .03], [axR + ra + .03, zr - .14]]) sideLine('trim', Array.from({ length: 5 }, (_, i) => [lerp(a, b, i / 4), yM + .115]), .15, .006, 'tan');
  // arch lips and wheel wells
  k.both(s => { for (const a of [axF, axR]) {
    k.slab('paint', (u, v) => { const t = lerp(-.12, PI + .12, u), q = ra + .014 - .018 * v, z = a - Math.cos(t) * q, y = R + Math.sin(t) * q; return [s * (sideX(Math.max(y, sill), z) + .008 - .012 * v), Math.max(y, sill - .01), z].map((c, i) => i ? c : c); }, 18, 1, .022 * s);
    k.slab('trim', (u, v) => { const t = lerp(0, PI, u); return [s * lerp(sideX(Math.max(sill, R + Math.sin(t) * ra), a - Math.cos(t) * ra) - .006, hw - .42, v), R + Math.sin(t) * ra, a - Math.cos(t) * ra]; }, 12, 1, 0, { cell: 'void' });
    k.add('trim', new THREE.CircleGeometry(ra, 14, 0, PI), { p: [s * (hw - .42), R, a], r: [0, PI / 2, 0], cell: 'void' });
  } });
  // bonnet and boot shut lines
  const hx = hw * .8; if (!sp.panel) { topLine(-hx, zf + .13, hx, zf + .13); for (const s of [-1, 1]) topLine(s * hx, zf + .13, s * (hx + .02), cowl - .1); }
  if (!sp.rack && !sp.panel && !bed) { topLine(-hx, zr - .1, hx, zr - .1); for (const s of [-1, 1]) topLine(s * hx, deck + .12, s * hx, zr - .1); topLine(-hx, deck + .12, hx, deck + .12); }
  if (sp.lamps !== 'slim' && !sp.panel) k.box('trim', [.02, .025, .06], [0, B.rowTop(0, zf + .08) + .012, zf + .1], { cell: 'chrome' }); // plain bonnet mascot
  { const z = axR + .02, y = lerp(crease, belt, .45) - .03, q = .075, x = sideX(y, z); for (const [dz, dy, sz, sy] of [[0, q, 2 * q, .006], [0, -q, 2 * q, .006], [q, 0, .006, 2 * q], [-q, 0, .006, 2 * q]]) k.box('trim', [.006, sy, sz], [x - (y + dy - y) * .1, y + dy, z + dz], { sharp: 1, cell: 'void' }); }
  // ---- nose: grille, lamps, bumper
  const faceB = sill + .27, faceT = B.topIn(zf + .03) - .03, fy = (faceB + faceT) / 2, fh = faceT - faceB, slim = sp.lamps === 'slim', lw = sp.lamps === 'quad' ? .37 : sp.lamps === 'round' ? .22 : .26, lx = hw - .13 - lw / 2 - .03, gw = 2 * (lx - lw / 2) - .05;
  if (!slim) {
    k.box('trim', [gw, fh, .03], [0, fy, zf - .012], { cell: 'void', rad: .004 });
    k.box('trim', [gw + .03, .02, .05], [0, faceT + .004, zf - .02], { cell: 'chrome' }); k.box('trim', [gw + .03, .016, .05], [0, faceB - .004, zf - .02], { cell: 'chrome' });
    const nb = Math.max(3, Math.round(fh / .032)); for (let i = 1; i < nb; i++) k.box('trim', [gw - .01, .008, .03], [0, faceB + fh * i / nb, zf - .028], { cell: sp.police || bed ? 'black' : 'chrome', rad: .003 });
    for (const x of [-gw / 3, 0, gw / 3]) k.box('trim', [.014, fh, .034], [x, fy, zf - .026], { cell: 'black', rad: .003 });
  } else { k.box('trim', [1.1, .07, .03], [0, sill + .12, zf - .004], { cell: 'void' }); for (const s of [-1, 1]) { const a = s * .36, b = s * .72, z0 = zf + .2, z1 = zf + .42; topLine(a, z0, b, z0); topLine(a, z1, b, z1); topLine(a, z0, a, z1); topLine(b, z0, b, z1); } }
  const headL = [], tailL = [];
  const lens = (bucket, w, h, d, p, half, color, round) => {
    const g = round ? new THREE.SphereGeometry(w / 2, 16, 4, 0, 2 * PI, 0, PI / 2).scale(1, .35, 1).rotateX(-PI / 2) : chamferBox(w, h, d, Math.min(w, h, d) * .3);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); const P = g.attributes.position, U = g.attributes.uv; g.computeBoundingBox(); const b = g.boundingBox;
    for (let i = 0; i < P.count; i++) U.setXY(i, half * .5 + .01 + .48 * (P.getX(i) - b.min.x) / (b.max.x - b.min.x), .02 + .96 * (P.getY(i) - b.min.y) / (b.max.y - b.min.y));
    k.add(bucket, g, { p, keepUV: 1, color });
  };
  k.both(s => {
    const y = slim ? sill + .27 : fy, hh = slim ? .075 : Math.min(fh, .17), z = zf - .012;
    k.box('trim', [lw + .03, hh + .03, .05], [s * lx, y, z + .004], { cell: 'chrome', rad: .008 }); k.box('trim', [lw + .008, hh + .008, .05], [s * lx, y, z - .003], { cell: 'void', rad: .004 });
    if (sp.lamps === 'quad') for (const o of [-.095, .095]) lens('head', .165, hh - .012, .034, [s * lx + o, y, z - .018], 0, '#fff');
    else if (sp.lamps === 'round') lens('head', .19, .19, .05, [s * lx, y, z - .028], 0, '#fff', 1);
    else lens('head', lw - .012, hh - .008, .036, [s * lx, y, z - .018], 0, '#fff');
    headL.push([s * lx, y, z - .06]);
    const ix = hw - .115; k.box('trim', [.055, slim ? .06 : hh, .13], [s * (ix - .02), y, zf + .055], { cell: 'amber', rad: .012 });   // corner indicator
  });
  // bumpers with rubber strip and over-riders
  for (const [z, d] of [[zf, -1], [zr, 1]]) {
    const by = sill + (slim ? .1 : .15), bh = slim ? .12 : bed || sp.panel ? .16 : .125, cell = slim || sp.panel ? 'black' : 'chrome', bw = hw - .015;
    const curve = (u, off, yy) => { const x = lerp(-1, 1, u), a = Math.abs(x), e = Math.pow(a, 7); return [x * (bw + off), yy, z + d * (.105 + off - .03 * a * a - .17 * e)]; };
    const prof = [[0, -.5], [.022, -.3], [.03, 0], [.022, .3], [0, .5]];
    k.slab('trim', (u, v) => { const t = v * 4, i = Math.min(3, Math.floor(t)), f = t - i; return curve(d > 0 ? u : 1 - u, lerp(prof[i][0], prof[i + 1][0], f), by + bh * lerp(prof[i][1], prof[i + 1][1], f)); }, 16, 4, .05, { cell });
    k.slab('trim', (u, v) => curve(d > 0 ? u : 1 - u, .037, by + lerp(-.017, .017, v)), 16, 1, .012, { cell: 'rubber' });
    for (const s of [-1, 1]) { k.box('trim', [.05, bh + .05, .05], [s * .42, by, z + d * .135], { cell: slim ? 'black' : 'rubber', rad: .015 }); k.box('trim', [.06, .05, .16], [s * .5, by, z + d * .03], { cell: 'steel' }); }
    const pz = z + d * (d < 0 ? .158 : bed ? .158 : .03), py = d < 0 ? by - .005 : bed ? by : lerp(sill + .29, belt, .22);
    k.box('trim', [.35, .175, .008], [0, py, pz - d * .004], { cell: 'black', rad: .003 });
    k.add('trim', new THREE.PlaneGeometry(.32, .15), { p: [0, py, pz + d * .002], r: [0, d < 0 ? PI : 0, 0], cell: 'plate', keepUV: 1 });
    for (const sx of [-.13, .13]) k.cyl('trim', .006, .006, .006, [sx, py + .06, pz + d * .003], { r: [PI / 2, 0, 0], n: 6, cell: 'steel' });
    if (d < 0) k.box('trim', [2 * hw - .3, .1, .05], [0, sill + .05, zf + .1], { cell: 'black' });
    else k.box('trim', [2 * hw - .3, .1, .05], [0, sill + .05, zr - .1], { cell: 'black' });
  }
  // tail
  const tb = sill + .3, tt = (bed ? belt : B.topIn(zr - .03)) - .07;
  k.both(s => {
    const tall = bed || sp.panel || sp.rack, w = tall ? .11 : .4, h = tall ? Math.min(.38, tt - tb) : .13, x = hw - .1 - w / 2, y = tall ? (tb + tt) / 2 + .02 : tt - .09, z = zr + .01;
    k.box('trim', [w + .025, h + .025, .04], [s * x, y, z - .006], { cell: 'chrome', rad: .008 }); k.box('trim', [w + .006, h + .006, .04], [s * x, y, z], { cell: 'void', rad: .004 });
    const col = ['#8f1410', '#b7560e', '#b9b9b4'], f = [.5, .28, .22]; let a = 0;
    f.forEach((q, i) => { const c = a + q / 2; a += q; tall ? lens('tail', w - .006, h * q - .006, .035, [s * x, y + h / 2 - h * c, z + .012], 1, col[i]) : lens('tail', w * q - .005, h - .006, .035, [s * (x + w / 2 - w * c), y, z + .012], 1, col[i]); });
    tailL.push([s * x, y, z + .06]);
  });
  if (!bed) { k.box('trim', [.16, .02, .025], [0, tt - .02 - (sp.panel || sp.rack ? .1 : .12), zr + .03], { cell: 'chrome' }); }
  else { k.box('trim', [.2, .05, .02], [0, belt - .13, zr + .018], { cell: 'void' }); k.box('trim', [.17, .018, .02], [0, belt - .12, zr + .028], { cell: 'chrome' }); for (const s of [-1, 1]) k.box('trim', [.008, .5, .01], [s * (hw - .24), belt - .3, zr + .018], { cell: 'void', sharp: 1 }); }
  if (sp.panel) { // twin rear doors: painted panels leave one window in each
    for (const [a, b, c, d] of [[0, 1, 0, .42], [0, 1, .84, 1], [0, .13, .42, .84], [.87, 1, .42, .84], [.43, .57, .42, .84]]) k.slab('paint', (u, v) => rs(lerp(a, b, u), lerp(c, d, v), .016), b - a > .5 ? 8 : 1, 2, .02);
    k.slab('trim', (u, v) => rs(lerp(.496, .504, u), v, .019), 1, 5, 0, { cell: 'void' }); k.box('trim', [.01, .6, .012], [0, belt - .33, zr + .021], { cell: 'void', sharp: 1 }); k.box('trim', [.03, .16, .03], [.08, belt + .16, zr + .03], { cell: 'chrome', r: [-.08, 0, 0] }); k.both(s => { for (const y of [.62, .98]) k.cyl('trim', .015, .015, .1, [s * (hw - .06), y, zr - .02], { n: 8, cell: 'black' }); }); }
  if (sp.panel) sideLine('trim', [[dr[1] + .1, belt - .06], [axR + .75, belt - .06]], .03, .008, 'black', { solid: 1 }); // sliding door rail
  if (sp.spoiler) { k.box('paint', [1.5, .025, .2], [0, belt + .17, zr - .2], { rad: .012, r: [.08, 0, 0] }); k.both(s => k.box('paint', [.03, .15, .13], [s * .62, belt + .09, zr - .2], { r: [.2, 0, 0] })); }
  if (sp.spoiler) for (let i = 0; i < 5; i++) k.box('trim', [1.02, .012, .05], [0, lerp(yr, yb, .22 + i * .15) + .05, lerp(roofR, deck, .22 + i * .15) + .04], { cell: 'black', r: [.25, 0, 0] });
  // mirrors, aerial
  k.both(s => { const y = belt + .085, z = cowl + (sp.panel ? .18 : .3), x = hw + .05; k.box('trim', [.12, .025, .04], [s * (hw - .03), belt + .035, z], { cell: 'black', r: [0, 0, s * .3] }); k.box(bed || sp.panel ? 'trim' : 'paint', [.17, bed || sp.panel ? .2 : .115, .08], [s * x, y + .01, z], { rad: .025, seg: 2, ...(bed || sp.panel ? { cell: 'black' } : {}) }); k.box('trim', [.145, bed || sp.panel ? .17 : .09, .006], [s * x, y + .01, z + .041], { cell: 'mirror', rad: .002 }); });
  k.cyl('trim', .004, .002, .75, [hw * .82, belt + .36, cowl - .16], { n: 5, cell: 'chrome', r: [.15, 0, 0] });
  // ---- underside, exhaust, engine block-out
  k.box('trim', [W - .3, .06, L - .3], [0, sill + .02, 0], { cell: 'void', sharp: 1 });
  k.box('trim', [2 * (hw - .43), sp.nose - sill - .1, cowl - zf - .16], [0, (sp.nose + sill) / 2 - .03, (cowl + zf) / 2 + .02], { cell: 'void', sharp: 1 });
  if (!bed) k.box('trim', [2 * (hw - .43), belt - sill - .14, Math.max(.1, zr - axR + ra - .1)], [0, (belt + sill) / 2 - .06, (zr + axR - ra) / 2 - .02], { cell: 'void', sharp: 1 });
  k.tube('trim', [[hw - .5, sill - .03, axR - .3], [hw - .48, sill - .05, axR + .2], [hw - .45, sill - .02, zr + .02]], .026, { n: 8, rs: 8, cell: 'rust' }); k.rod('trim', .075, .075, .5, [hw - .5, sill - .03, axR - .55], { n: 10, cell: 'rust' });
  k.both(s => { for (const a of [axF, axR]) k.box('trim', [.5, .05, .06], [s * (hw - .45), R, a], { cell: 'steel' }); });
  // ---- load bed
  if (bed) {
    const [z0, z1] = bed, x = hw - .16, y = sill + .22, h = belt - y - .02;
    k.box('interior', [2 * x, .02, z1 - z0], [0, y, (z0 + z1) / 2], { cell: 'bed', sharp: 1 }); for (let i = -5; i <= 5; i++) k.box('interior', [.06, .014, z1 - z0 - .02], [i * x / 5.6, y + .015, (z0 + z1) / 2], { cell: 'bed' });
    k.both(s => { k.box('interior', [.03, h, z1 - z0], [s * x, y + h / 2, (z0 + z1) / 2], { cell: 'bed' }); k.box('trim', [.12, .025, z1 - z0 + .02], [s * (x + .045), belt + .004, (z0 + z1) / 2], { cell: 'black' }); k.box('interior', [.2, .26, ra * 2], [s * (x - .1), y + .13, axR], { cell: 'bed', rad: .04, seg: 2 }); });
    for (const z of [z0, z1 - .01]) k.box('interior', [2 * x, h, .03], [0, y + h / 2, z], { cell: 'bed' });
    k.box('paint', [2 * wb - .02, .62, .035], [0, belt - .32, deck + .03], { rad: .01 });
  }
  // ---- interior
  const seatZ = cowl + (sp.panel ? 1.0 : 1.08), sx = .37, fl = sill + .08, sy = fl + (sp.sit || (sp.panel || bed ? .42 : .24));
  k.box('interior', [2 * wb - .06, .03, deck - cowl], [0, fl, (cowl + deck) / 2], { cell: 'carpet', sharp: 1 });
  k.both(s => k.slab('interior', (u, v) => [s * (hw - .125 - .02 * Math.sin(PI * v)), lerp(fl, belt + .004, v), lerp(cowl - .05, deck, s > 0 ? 1 - u : u)], 4, 3, .02, { cell: 'vinyl' }));
  k.both(s => { k.box('interior', [.07, .05, .5], [s * (hw - .16), belt - .2, seatZ - .15], { cell: 'vinyl', rad: .02, seg: 2 }); k.cyl('interior', .014, .014, .05, [s * (hw - .16), belt - .32, seatZ - .4], { r: [0, 0, PI / 2], n: 8, cell: 'chrome' }); });
  const low = Math.max(0, sy + (bed ? .91 : .84) - (H - .17)); // under a low roof the cushion is lower, so that a head fits
  const seat = (x, z, w) => { k.box('interior', [w, .15, .5], [x, sy - low, z], { cell: 'cloth', rad: .05, seg: 2, r: [-.08, 0, 0] }); k.box('interior', [w, .6 + low, .14], [x, sy + .33 - low / 2, z + .28 - low * .1], { cell: 'cloth', rad: .05, seg: 2, r: [.2, 0, 0] }); for (const s of [-1, 1]) k.box('interior', [.07, .52, .17], [x + s * (w / 2 - .02), sy + .3, z + .255], { cell: 'vinyl', rad: .03, seg: 1, r: [.2, 0, 0] }); k.box('interior', [w * .55, .15, .08], [x, Math.min(sy + .71, yr - .1), z + .37], { cell: 'cloth', rad: .035, seg: 2, r: [.15, 0, 0] }); };
  if (bed) seat(0, seatZ, 1.36); else { seat(-sx, seatZ, .5); seat(sx, seatZ, .5); }
  if (sp.bench) { k.box('interior', [1.32, .17, .5], [0, sy, seatZ + .82], { cell: 'cloth', rad: .06, seg: 2 }); k.box('interior', [1.32, .56, .14], [0, sy + .27, Math.min(seatZ + 1.06, deck - .42)], { cell: 'cloth', rad: .05, seg: 2, r: [.22, 0, 0] }); }
  if (!sp.rack && !sp.panel && !bed) k.box('interior', [2 * wb - .1, .02, .5], [0, belt - .03, deck - .22], { cell: 'carpet' });
  if (sp.panel) { k.box('interior', [2 * wb - .1, .02, 3.3], [0, fl + .03, .75], { cell: 'bed' }); k.box('interior', [2 * wb - .12, 1.2, .025], [0, fl + .6, seatZ + .55], { cell: 'steel' }); }
  const dz = cowl + .2; k.box('interior', [2 * wb - .06, .26, .34], [0, belt - .14, dz], { cell: 'dash', rad: .06, seg: 2 }); k.box('interior', [.46, .13, .2], [-sx, belt + .012, dz + .08], { cell: 'dash', rad: .035, seg: 2 });
  k.add('interior', new THREE.PlaneGeometry(.38, .13), { p: [-sx, belt - .02, dz + .186], r: [-.12, 0, 0], cell: 'gauges', keepUV: 1 }); k.add('interior', new THREE.PlaneGeometry(.24, .13), { p: [.02, belt - .15, dz + .172], cell: 'radio', keepUV: 1 });
  k.box('interior', [.24, .34, .3], [.02, belt - .38, dz + .02], { cell: 'dash', rad: .02 }); k.box('interior', [.3, .012, .01], [sx, belt - .1, dz + .172], { cell: 'void' });
  const wheelM = new THREE.Matrix4().makeTranslation(-sx, belt - .03, dz + .33).multiply(new THREE.Matrix4().makeRotationX(-.42)), at = (g, o) => k.add('steer', g, { m: o.t || new THREE.Matrix4(), cell: o.cell || 'vinyl' });
  at(new THREE.TorusGeometry(.18, .014, 7, 28), {}); at(new RoundedBoxGeometry(.14, .08, .035, 2, .015), {}); for (const a of [.1, PI - .1, -PI / 2]) at(new THREE.BoxGeometry(.14, .028, .014), { t: new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(.1, 0, 0)) });
  k.add('interior', new THREE.CylinderGeometry(.025, .03, .26, 8), { m: wheelM.clone().multiply(new THREE.Matrix4().makeRotationX(PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, -.13, 0)), cell: 'black' });
  k.box('interior', [.2, .055, .02], [0, yr - .09, roofF + .02], { cell: 'black', rad: .01 }); k.both(s => k.box('interior', [.36, .12, .015], [s * .34, yr - .022, roofF + .1], { cell: 'tan', r: [1.5, 0, 0] }));
  k.cyl('interior', .009, .012, .2, [.02, fl + .2, seatZ - .35], { n: 6, cell: 'chrome', r: [.2, 0, 0] }); k.add('interior', new THREE.SphereGeometry(.024, 8, 6), { p: [.02, fl + .31, seatZ - .33], cell: 'vinyl' });
  // ---- police equipment
  if (sp.police) {
    k.box('trim', [1.15, .035, .2], [0, H + .035, .3], { cell: 'black' }); k.box('trim', [.26, .11, .26], [0, H + .1, .3], { cell: 'alu', rad: .02 });
    k.box('beaconR', [.44, .11, .24], [-.36, H + .1, .3], { rad: .03, seg: 2, color: '#a01212' }); k.box('beaconB', [.44, .11, .24], [.36, H + .1, .3], { rad: .03, seg: 2, color: '#1537a8' });
    k.both(s => { k.box('trim', [.04, .42, .05], [s * .28, sill + .3, zf - .16], { cell: 'black' }); k.cyl('trim', .07, .085, .1, [s * (hw - .02), belt + .1, cowl + .06], { r: [PI / 2, 0, 0], n: 12, cell: 'chrome' }); }); k.box('trim', [.62, .04, .05], [0, sill + .46, zf - .165], { cell: 'black' });
  }
  if (sp.inBuilt) { delete k.b.interior; wheelM.makeTranslation(...sp.inBuilt.wheel.slice(0, 3)).multiply(new THREE.Matrix4().makeRotationX(sp.inBuilt.wheel[3])); }
  return assemble(kind, sp, k, color || sp.color, {
    inBuilt: sp.inBuilt ? 1 : 0,
    wheelPos: [[-1, axF], [1, axF], [-1, axR], [1, axR]].map(([s, z]) => [s * (hw - tw / 2 - .03), R, z]), head: headL, tail: tailL, seat: sp.inBuilt ? sp.inBuilt.seat : [-sx, Math.min(sy + .78, H - .17), seatZ + (bed ? -.04 : .02), fl + .02, Math.min(sy + .78, H - .17) - (bed ? .77 : .70)], exhaust: [hw - .45, sill - .02, zr + .06], size: [W, H, L],
    tint: sp.police ? (x, y, z) => (y > belt - .005 && y < H + .2 && z > cowl - .02 && z < deck + .02) || (z > dr[0] && z < dr[2] && y > sill) ? 1 : .035 : null, belt, sill, ra, R, axF, axR, steerM: wheelM, steerR: .18,
  });
}

// ---------------------------------------------------------------- wheels
const WC = {};
export function wheelGeo(R, w, rim) {
  const key = [R, w, rim].join(); if (WC[key]) return WC[key];
  const k = new Kit(), n = 30, h = w / 2, ri = R * (rim === 'five' ? .68 : .62), ax = { r: [0, 0, PI / 2] };
  // tyre: lathe around y then turned onto x; tread blocks by stepping the radius
  const prof = [[ri, -h * .72], [ri + .008, -h * .86], [lerp(ri, R, .35), -h * 1.0], [lerp(ri, R, .7), -h * .99], [R * .965, -h * .84], [R, -h * .7], [R, -h * .3], [R * .972, -h * .26], [R * .972, -h * .2], [R, -h * .16], [R, h * .16], [R * .972, h * .2], [R * .972, h * .26], [R, h * .3], [R, h * .7], [R * .965, h * .84], [lerp(ri, R, .7), h * .99], [lerp(ri, R, .35), h], [ri + .008, h * .86], [ri, h * .72]];
  const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), n), P = g.attributes.position;
  for (let i = 0; i <= n; i++) for (let j = 5; j <= 14; j++) { const q = i * prof.length + j, off = (i + (j < 8 ? 0 : j > 11 ? 1 : 2)) % 3 === 0; if (off && ![7, 8, 11, 12].includes(j)) { P.setX(q, P.getX(q) * .972); P.setZ(q, P.getZ(q) * .972); } }
  for (let j = 0; j < prof.length; j++) { P.setX(n * prof.length + j, P.getX(j)); P.setZ(n * prof.length + j, P.getZ(j)); }
  g.computeVertexNormals(); k.add('w', g, { ...ax, cell: 'rubber' });
  k.add('w', new THREE.TorusGeometry(lerp(ri, R, .52), .0025, 3, 24), { p: [h * 1.0, 0, 0], r: [0, PI / 2, 0], cell: 'rubber', color: '#ffffff' });
  // rim barrel and lip; outer face is +x
  const bar = (pts, cell, seg = 24) => k.add('w', new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), seg), { r: [0, 0, -PI / 2], cell });
  bar([[ri - .03, -h * .7], [ri - .035, h * .3], [ri - .018, h * .62], [ri + .004, h * .84], [ri + .012, h * .8]], rim === 'steel' ? 'steel' : 'alu');
  bar([[0, -h * .1], [ri - .03, -h * .1]], 'void', 20); k.cyl('w', ri * .72, ri * .72, .014, [h * .02, 0, 0], { ...ax, n: 24, cell: 'steel' });
  if (rim === 'cap') { // pressed hubcap with fins
    bar([[ri - .012, h * .6], [ri * .8, h * .76], [ri * .74, h * .7], [ri * .4, h * .72], [ri * .34, h * .84], [ri * .12, h * .92], [0, h * .92]], 'alu');
    for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; k.box('w', [.014, ri * .28, .016], [h * .74, Math.cos(a) * ri * .57, Math.sin(a) * ri * .57], { r: [a, 0, 0], cell: 'steel', sharp: 1 }); }
  } else if (rim === 'steel') { // slotted steel wheel, nuts and centre cap
    bar([[ri - .02, h * .3], [ri * .8, h * .34], [ri * .66, h * .56], [ri * .42, h * .58], [ri * .36, h * .4], [0, h * .4]], 'steel');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; k.box('w', [.012, .022, .045], [h * .45, Math.cos(a) * ri * .74, Math.sin(a) * ri * .74], { r: [a, 0, 0], cell: 'void', rad: .005 }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; k.cyl('w', .012, .01, .025, [h * .45, Math.cos(a) * ri * .26, Math.sin(a) * ri * .26], { ...ax, n: 6, cell: 'chrome' }); } bar([[ri * .17, h * .4], [ri * .16, h * .7], [0, h * .76]], 'chrome', 16);
  } else { // five-spoke alloy
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI, c = Math.cos(a), s = Math.sin(a); k.box('w', [.034, ri * .82, ri * .3], [h * .5, c * ri * .55, s * ri * .55], { r: [a, 0, 0], cell: 'alu', rad: .014 }); k.box('w', [.012, ri * .5, ri * .08], [h * .5 + .015, c * ri * .55, s * ri * .55], { r: [a, 0, 0], cell: 'steel' }); k.cyl('w', .011, .009, .02, [h * .62, Math.cos(a + .63) * ri * .2, Math.sin(a + .63) * ri * .2], { ...ax, n: 6, cell: 'chrome' }); }
    bar([[ri * .3, h * .3], [ri * .27, h * .62], [ri * .12, h * .68], [0, h * .68]], 'alu', 20);
  }
  return WC[key] = k.merged('w');
}
export const lugGeo = (R, w) => { // tractor tyre with chevron lugs
  const key = 'lug' + R + w; if (WC[key]) return WC[key];
  const k = new Kit(), h = w / 2, ri = R * .56, q = [0, 0, -PI / 2];
  k.lathe('w', [[ri, -h * .7], [R * .75, -h], [R * .9, -h * .92], [R * .95, -h * .6], [R * .96, 0], [R * .95, h * .6], [R * .9, h * .92], [R * .75, h], [ri, h * .7]], { r: q, n: 36, cell: 'rubber' });
  const n = Math.round(R * 26); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / n * 2 * PI; const m = new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(s * h * .48, R * .965, 0)).multiply(new THREE.Matrix4().makeRotationY(s * .7)); k.add('w', new THREE.BoxGeometry(h * 1.05, R * .085, R * .06), { m, cell: 'rubber' }); }
  k.lathe('w', [[ri + .01, h * .72], [ri - .02, h * .66], [ri - .03, h * .1], [ri * .5, h * .02], [ri * .42, h * .2], [0, h * .2]], { r: q, n: 28, cell: 'white' }); k.lathe('w', [[0, -h * .05], [ri, -h * .05], [ri + .01, -h * .72]], { r: q, n: 24, cell: 'rust' });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; k.cyl('w', .016, .016, .03, [h * .2, Math.cos(a) * ri * .3, Math.sin(a) * ri * .3], { r: [0, 0, PI / 2], n: 6, cell: 'steel' }); }
  return WC[key] = k.merged('w');
};

// ---------------------------------------------------------------- tractor
function makeTractor(color) {
  const k = new Kit(), RR = .78, RF = .44, H = 2.45, W = 2.0, L = 3.9, zf = -L / 2;
  const hood = (u, v) => { const a = lerp(-.05 * PI, 1.05 * PI, u), z = lerp(-1.78, -.1, v), t = 1 - .1 * (1 - v), x = Math.cos(a), y = Math.sin(a), p = 3.2; const r = Math.pow(Math.abs(x) ** p + Math.abs(y) ** p, -1 / p); return [x * r * .31 * t, 1.12 + y * r * .32 * (.93 + .07 * v), z]; };
  k.slab('paint', hood, 20, 8, .02); k.box('trim', [.56, .58, .06], [0, 1.13, -1.77], { cell: 'void', rad: .04, seg: 2 });
  for (let i = 0; i < 11; i++) k.box('trim', [.46, .012, .03], [0, .9 + i * .045, -1.8], { cell: 'steel' }); k.box('trim', [.03, .56, .04], [0, 1.13, -1.805], { cell: 'chrome' });
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box('trim', [.01, .16, .03], [s * .312, 1.16, -1.2 + i * .06], { cell: 'void', r: [.3, 0, 0] });
  k.box('trim', [.36, .5, 1.55], [0, .72, -.95], { cell: 'steel', rad: .04 }); for (let i = 0; i < 4; i++) { k.cyl('trim', .05, .05, .1, [.2, .9, -1.4 + i * .25], { r: [0, 0, PI / 2], n: 10, cell: 'rust' }); k.tube('trim', [[-.18, .95, -1.4 + i * .25], [-.27, .9, -1.35 + i * .25], [-.2, .7, -1.3 + i * .25]], .012, { n: 6, rs: 5, cell: 'black' }); }
  k.cyl('trim', .075, .075, .22, [-.24, .72, -.8], { n: 14, cell: 'white' }); k.box('trim', [.5, .55, 1.3], [0, .74, .55], { cell: 'steel', rad: .06, seg: 2 }); k.rod('trim', .16, .16, .1, [0, .78, 1.24], { cell: 'rust' }); k.cyl('trim', .11, .11, 1.3, [0, RR, .95], { r: [0, 0, PI / 2], cell: 'steel' });
  k.box('trim', [1.2, .1, .12], [0, RF, -1.35], { cell: 'steel' }); k.box('trim', [.14, .2, .5], [0, .55, -1.55], { cell: 'steel' }); k.box('trim', [.7, .32, .1], [0, .8, -1.9], { cell: 'rust', rad: .02 });
  k.cyl('trim', .035, .035, .75, [.2, 1.72, -.75], { n: 12, cell: 'rust' }); k.cyl('trim', .06, .06, .4, [.2, 1.66, -.75], { n: 14, cell: 'steel' }); k.add('trim', new THREE.CylinderGeometry(.04, .04, .06, 10), { p: [.2, 2.12, -.74], r: [.7, 0, 0], cell: 'rust' }); k.cyl('trim', .055, .07, .14, [-.16, 1.52, -1.2], { n: 14, cell: 'black' }); k.cyl('trim', .03, .03, .12, [-.16, 1.44, -1.2], { n: 8, cell: 'black' });
  k.both(s => { // rear mudguards, steps, cab posts
    k.slab('paint', (u, v) => { const a = lerp(-.15, PI * .86, u); return [s * lerp(.46, .98, v), RR + Math.sin(a) * (RR + .09), .95 - Math.cos(a) * (RR + .09)]; }, 16, 2, s * -.02);
    k.slab('paint', (u, v) => { const a = lerp(-.1, PI * .86, u), r = lerp(.35, RR + .09, v); return [s * .46, RR + Math.sin(a) * r, .95 - Math.cos(a) * r]; }, 14, 2, .015);
    k.box('trim', [.36, .03, .3], [s * .6, .62, -.05], { cell: 'steel' }); k.box('trim', [.03, .3, .28], [s * .77, .5, -.05], { cell: 'steel' });
    for (const [x, z, xt, zt] of [[.52, .02, .5, .1], [.6, 1.3, .54, 1.22]]) k.tube('trim', [[s * x, z > 1 ? 1.45 : .75, z], [s * lerp(x, xt, .5), 1.7, lerp(z, zt, .5)], [s * xt, 2.36, zt]], .028, { n: 6, rs: 6, cell: 'black' });
    k.box('interior', [.32, .05, .5], [s * .66, 1.5, .85], { cell: 'vinyl', rad: .02 });
  });
  k.slab('paint', (u, v) => [lerp(-.68, .68, u), 2.4 + .05 * Math.sin(PI * u) * (1 - .3 * v), lerp(-.12, 1.45, v)], 8, 6, -.05);
  k.slab('glass', (u, v) => [lerp(-.5, .5, u), lerp(1.45, 2.35, v), lerp(.01, .09, v)], 2, 2, .006); for (const y of [1.45, 2.34]) k.box('trim', [1.05, .035, .035], [0, y, y < 2 ? .01 : .09], { cell: 'black' });
  k.box('interior', [1.0, .03, 1.1], [0, .82, .35], { cell: 'bed' }); k.box('interior', [.5, .1, .45], [0, 1.18, .72], { cell: 'vinyl', rad: .045, seg: 2 }); k.box('interior', [.48, .42, .09], [0, 1.42, .97], { cell: 'vinyl', rad: .04, seg: 2, r: [.15, 0, 0] }); k.cyl('interior', .05, .09, .3, [0, .98, .74], { n: 10, cell: 'black' });
  k.box('interior', [.5, .3, .18], [0, 1.28, -.03], { cell: 'dash', rad: .03 }); k.add('interior', new THREE.PlaneGeometry(.34, .15), { p: [0, 1.36, .062], r: [-.2, 0, 0], cell: 'gauges', keepUV: 1 });
  const m = new THREE.Matrix4().makeTranslation(0, 1.5, .28).multiply(new THREE.Matrix4().makeRotationX(-1.0)); k.add('steer', new THREE.TorusGeometry(.2, .014, 7, 28), { cell: 'vinyl' }); for (const a of [0, 2.1, 4.2]) k.add('steer', new THREE.BoxGeometry(.19, .02, .01), { m: new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(.1, 0, 0)), cell: 'chrome' }); k.tube('interior', [[0, 1.5, .28], [0, 1.35, .1], [0, 1.2, 0]], .022, { n: 4, cell: 'black' });
  for (const s of [-1, 1]) { k.cyl('interior', .008, .008, .32, [s * .3, 1.0, .4], { n: 6, cell: 'steel', r: [.2, 0, 0] }); k.add('interior', new THREE.SphereGeometry(.026, 8, 6), { p: [s * .3, 1.17, .43], cell: s > 0 ? 'red' : 'black' }); }
  const headL = [], tailL = []; k.both(s => {
    k.cyl('trim', .1, .085, .1, [s * .42, 1.12, -1.55], { r: [PI / 2, 0, 0], n: 16, cell: 'black' }); k.box('trim', [.12, .03, .03], [s * .33, 1.12, -1.52], { cell: 'steel' });
    for (const [b, x, y, z, w, dir, half, c] of [['head', .42, 1.12, -1.605, .17, 1, 0, '#fff'], ['tail', .85, 1.62, 1.33, .1, -1, 1, '#8f1410']]) { const g = new THREE.SphereGeometry(w / 2, 16, 6, 0, 2 * PI, 0, PI / 2).scale(1, .4, 1).rotateX(-PI / 2 * dir), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, half * .5 + .25 + .48 * P.getX(i) / w, .5 + .96 * P.getY(i) / w); k.add(b, g, { p: [s * x, y, z], keepUV: 1, color: c }); (b === 'head' ? headL : tailL).push([s * x, y, z - .05 * dir]); }
  });
  const v = assemble('tractor', { L, W, H, mass: 2600, metal: .1 }, k, color || '#3c5a34', { wheelPos: [[-.68, RF, -1.35], [.68, RF, -1.35], [-.75, RR, .95], [.75, RR, .95]], head: headL, tail: tailL, seat: [0, 1.98, .72, .84, 1.30], exhaust: [.2, 2.18, -.72], size: [W, H, L], belt: 1.4, sill: .7, ra: .8, R: RR, axF: -1.35, axR: .95, steerM: m, steerR: .2, wheels: [lugGeo(RF, .24), lugGeo(RR, .42)] });
  return v;
}

// ---------------------------------------------------------------- assembly, lights and damage
const DONE = {}; // finished parts per kind: the second car of a kind only copies arrays
export function assemble(kind, sp, k, color, o) {
  DONE[kind] ||= { sp, k, o, g: {} }; const D = DONE[kind];
  const group = new THREE.Group(), body = new THREE.Group(); group.name = kind; group.add(body);
  const meshes = {}, mk = (b, mat) => { const g = (D.g[b] ??= k.merged(b) || 0) && D.g[b].clone(); if (!g) return; const m = new THREE.Mesh(g, mat); m.name = b; m.castShadow = b !== 'glass'; m.receiveShadow = true; body.add(m); return meshes[b] = m; };
  const paint = mk('paint', paintMaterial(color, sp.metal));
  { // dirt low on the body, rust around the arches, two-tone tint
    const P = paint.geometry.attributes.position, C = paint.geometry.attributes.color;
    if (D.worn) C.array.set(D.worn); else for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = noise2(z * 6 + (x > 0 ? 40 : 0), y * 9), t = o.tint ? o.tint(x, y, z) : 1;
      const d = clamp((1 - smooth(o.sill, o.belt, y)) * (.45 + .6 * n) + .12 * n, 0, .85); let r = lerp(t, .23, d), g = lerp(t, .17, d), b = lerp(t, .115, d);
      const ed = Math.min(Math.hypot(z - o.axF, y - o.R), Math.hypot(z - o.axR, y - o.R)) - o.ra, ru = smooth(.05, 0, ed) * smooth(.5, .75, n) + smooth(.05, 0, y - o.sill) * smooth(.45, .7, n); if (ru > 0) { r = lerp(r, .22, ru); g = lerp(g, .085, ru); b = lerp(b, .035, ru); }
      C.setXYZ(i, r, g, b);
    }
    D.worn ||= C.array.slice();
  }
  mk('trim', detailMaterial()); mk('interior', detailMaterial()); const steer = o.steerM && mk('steer', detailMaterial()); if (steer) { delete meshes.steer; steer.name = 'interior'; steer.matrixAutoUpdate = false; steer.matrix.copy(o.steerM); } const glass = mk('glass', glassMaterial()); if (glass) glass.renderOrder = 2;
  const lt = lensTex(), lamp = (b, em) => mk(b, new THREE.MeshStandardMaterial({ map: lt.map, emissiveMap: lt.em, emissive: em, emissiveIntensity: 0, roughness: .12, metalness: .15, vertexColors: true }));
  const head = lamp('head', '#fff1d6'), tail = lamp('tail', '#ff0a06');
  const beacons = ['beaconR', 'beaconB'].map((b, i) => mk(b, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: i ? '#2050ff' : '#ff1a10', emissiveIntensity: 0, roughness: .15 }))).filter(Boolean);
  const wheels = o.wheelPos.map((p, i) => {
    const w = new THREE.Group(), m = new THREE.Mesh(o.wheels ? o.wheels[i >> 1] : wheelGeo(sp.R, sp.tw, sp.rim), detailMaterial()); m.castShadow = m.receiveShadow = true;
    if (i % 2 === 0) m.rotation.y = PI; w.add(m); w.position.set(...p); w.name = 'wheel' + i; group.add(w); return w;
  });
  // glass panes are islands of the merged glass mesh; breaking one collapses its triangles
  const panes = []; if (k.b.glass) { let at = 0; for (const g of k.b.glass) { g.computeBoundingBox(); panes.push({ start: at, count: g.index.count, center: g.boundingBox.getCenter(V(0, 0, 0)), size: g.boundingBox.getSize(V(0, 0, 0)), broken: false }); at += g.index.count; } }
  const soft = Object.values(meshes);
  const api = {
    kind, group, body, wheels, meshes, size: o.size, wheelR: sp.R || o.R, wheelRadii: o.wheelRadii ? o.wheelRadii : o.wheels ? [.44, .44, .78, .78] : Array(4).fill(sp.R), wheelPos: o.wheelPos, mass: sp.mass, seat: o.seat, exhaust: o.exhaust,
    lights: { head: o.head, tail: o.tail }, glass: glass ? [glass] : [], panes, beacons, inBuilt: o.inBuilt, steerMesh: steer || null, steerM: o.steerM, steerR: o.steerR,
    setLights(on, brake) { head.material.emissiveIntensity = on ? 9 : 0; tail.material.emissiveIntensity = brake ? 1.8 : on ? .7 : 0; },
    setSiren(t) { beacons.forEach((b, i) => { b.material.emissiveIntensity = t == null ? 0 : (Math.sin(t * 14) > 0) === !!i ? 8 : .2; }); },
    breakGlass(i) { const p = panes[i]; if (!p || p.broken) return false; p.broken = true; const a = glass.geometry.index; for (let j = p.start; j < p.start + p.count; j++) a.setX(j, 0); a.needsUpdate = true; return true; },
    nearestPane(pt) { let b = -1, d = Infinity; panes.forEach((p, i) => { const q = p.center.distanceTo(pt); if (!p.broken && q < d) { d = q; b = i; } }); return b; },
    // point and dir in the vehicle's local space; amount is metres of push at the centre
    parts: soft.length,
    // part: only that one of the body's meshes, so that the work can be spread over frames
    dent(point, dir, amount, radius = .3 + amount * 1.6, part = -1) {
      const c = V(...(point.isVector3 ? point.toArray() : point)), d = V(...(dir.isVector3 ? dir.toArray() : dir)).normalize(), v = V(0, 0, 0); let hit = 0;
      for (const m of part < 0 ? soft : [soft[part]]) {
        const g = m.geometry, P = g.attributes.position, touched = [];
        if (!g.userData.rest) { g.userData.rest = P.array.slice(); g.userData.restN = g.attributes.normal.array.slice(); g.userData.restC = m === paint ? g.attributes.color.array.slice() : null; } const rest = g.userData.rest;
        for (let i = 0; i < P.count; i++) {
          const pa = P.array, j = i * 3, ex = pa[j] - c.x, ey = pa[j + 1] - c.y, ez = pa[j + 2] - c.z, qq = ex * ex + ey * ey + ez * ez; if (qq > radius * radius) continue; const q = Math.sqrt(qq); v.set(pa[j], pa[j + 1], pa[j + 2]);
          const f = (1 - (q / radius) ** 2) ** 2, n = .6 + .8 * noise2(v.x * 11 + v.z * 7, v.y * 13), buckle = (noise2(v.z * 24 + 5, v.y * 24 + v.x * 9) - .5) * .09 * Math.min(1, amount * 4) * (m === paint ? 1 : .3);
          v.addScaledVector(d, f * (amount * n + buckle));
          const x0 = rest[i * 3], y0 = rest[i * 3 + 1], z0 = rest[i * 3 + 2], e = Math.hypot(v.x - x0, v.y - y0, v.z - z0), lim = .42; if (e > lim) v.set(x0 + (v.x - x0) * lim / e, y0 + (v.y - y0) * lim / e, z0 + (v.z - z0) * lim / e);
          P.setXYZ(i, v.x, v.y, v.z); touched.push(i);
          if (m === paint && f > .5 && n > 1.05) { const C = g.attributes.color, s = .3 * Math.min(1, amount * 5); C.setXYZ(i, lerp(C.getX(i), .3, s), lerp(C.getY(i), .29, s), lerp(C.getZ(i), .28, s)); C.needsUpdate = true; }
        }
        if (!touched.length) continue; hit += touched.length; P.needsUpdate = true;
        // normals again for the vertices that moved, from the triangles that touch them
        const N = g.attributes.normal, p = P.array, ix = g.index.array, sum = new Float32Array(P.count * 3), set = new Uint8Array(P.count); for (const i of touched) set[i] = 1;
        for (let i = 0; i < ix.length; i += 3) {
          const a = ix[i], b = ix[i + 1], e = ix[i + 2]; if (!(set[a] | set[b] | set[e])) continue; const A = a * 3, B = b * 3, E = e * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], wx = p[E] - p[A], wy = p[E + 1] - p[A + 1], wz = p[E + 2] - p[A + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
          sum[A] += nx; sum[A + 1] += ny; sum[A + 2] += nz; sum[B] += nx; sum[B + 1] += ny; sum[B + 2] += nz; sum[E] += nx; sum[E + 1] += ny; sum[E + 2] += nz;
        }
        for (const i of touched) { const o = i * 3, l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]); if (l > 1e-12) N.setXYZ(i, sum[o] / l, sum[o + 1] / l, sum[o + 2] / l); } N.needsUpdate = true;
      }
      return hit;
    },
    // straighten everything out again
    fix() {
      for (const m of soft) { const g = m.geometry, u = g.userData; if (!u.rest) continue; g.attributes.position.array.set(u.rest); g.attributes.position.needsUpdate = true; g.attributes.normal.array.set(u.restN); g.attributes.normal.needsUpdate = true; if (u.restC) { g.attributes.color.array.set(u.restC); g.attributes.color.needsUpdate = true; } u.rest = null; }
      if (glass && panes.some(p => p.broken)) { const a = glass.geometry.index; a.array.set(D.g.glass.index.array); a.needsUpdate = true; panes.forEach(p => { p.broken = false; }); }
    },
    stats() { let t = 0; const by = {}; group.traverse(q => { if (q.isMesh) { const n = q.geometry.index.count / 3; t += n; by[q.name || 'wheel'] = (by[q.name || 'wheel'] || 0) + n; } }); return { total: t, ...by }; },
    dispose() { for (const m of soft) m.geometry.dispose(); head.material.dispose(); tail.material.dispose(); beacons.forEach(b => b.material.dispose()); },
  };
  api.setLights(false, false); return api;
}

// A kind may wear a model from Blender (wagon.js); raw asks for the coded one
export const SKIN = {};
export function makeVehicle(kind = 'sedan', color, raw) {
  if (SKIN[kind] && !raw) return SKIN[kind](() => makeVehicle(kind, color, 1));
  if (EXTRA[kind]) return EXTRA[kind](color);
  if (kind !== 'tractor' && !SPEC[kind]) kind = 'sedan'; const D = DONE[kind];
  return D ? assemble(kind, D.sp, D.k, color || (kind === 'tractor' ? '#3c5a34' : D.sp.color), D.o) : kind === 'tractor' ? makeTractor(color) : makeCar(kind, color);
}

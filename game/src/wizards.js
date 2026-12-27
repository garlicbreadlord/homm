// Wizards: a cone of purple velvet with yellow stars from the neck to the ground, a cone of a hat, a beard down to the belt and
// a staff. Under it is one of the ordinary people (people.js), who keeps head, hands and shoes; the clothes are hung on the
// joints here, all wizards in one draw call for each piece.
//   W.wizards = new Wizards(W, scene)   robe(q) dresses a person   update(dt)   draw()   uses the spells of magic.js
import * as THREE from 'three';
import { patch } from './shaders.js';
import { JOINT, BIT, carried, HIPS, CHEST, HEAD, UAL, UAR, FAL, FAR, HAR, FTL, FTR } from './figure.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, { sin, cos, PI, min, max, abs, hypot, exp, atan2, random } = Math;
const cl = (v, a = 0, b = 1) => min(b, max(a, v)), R = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0], wrap = a => atan2(sin(a), cos(a));
const MAX = 14, NECK = 1.475, HEM = .56; // the most wizards at once; the height of the collar and the width of the hem at rest, metres
// how wide the robe is at a height of the resting body
const wide = y => { const u = cl(1 - y / NECK); return .072 + (HEM - .072) * (u * .9 + .1 * Math.sqrt(u)) + .035 * exp(-(((y - 1.36) / .09) ** 2)); };
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;

// ------------------------------------------------------------------ cloth
// The cone rolled out flat, so that stars stay stars: x round the wizard, y down. One picture for robe, sleeves and hat
const PIC = 1024, STARS = [];
function cloth() {
  const c = document.createElement('canvas'); c.width = c.height = PIC; const g = c.getContext('2d'), r = seeded(77); g.fillStyle = '#43147a'; g.fillRect(0, 0, PIC, PIC);
  for (let i = 0; i < 2600; i++) { const x = r() * PIC, y = r() * PIC, s = 6 + r() * 40; g.globalAlpha = .035; g.fillStyle = r() < .5 ? '#2a0a55' : '#6a2bb0'; g.beginPath(); g.ellipse(x, y, s * .4, s, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  const star = (x, y, s, a) => { g.beginPath(); for (let k = 0; k < 10; k++) { const t = a + k * PI / 5, q = k % 2 ? s * .42 : s; g.lineTo(x + sin(t) * q, y - cos(t) * q); } g.closePath(); g.fillStyle = '#f7c81e'; g.fill(); g.lineWidth = max(1.4, s * .07); g.strokeStyle = '#a8760c'; g.stroke(); };
  for (let k = 0; k < 900 && STARS.length < 70; k++) { const s = r() < .3 ? 44 + r() * 16 : 20 + r() * 14, x = r() * PIC, y = r() * PIC, d = (a, b) => { const e = abs(a - b); return min(e, PIC - e); }; if (STARS.some(o => hypot(d(o.x, x), d(o.y, y)) < o.s + s + 24)) continue; STARS.push({ x, y, s }); const a = (r() - .5) * .9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) star(x + i * PIC, y + j * PIC, s, a); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const M = 1 / .95; // one picture is this part of a metre of cloth
class Shape {
  constructor() { this.P = []; this.C = []; this.U = []; this.I = []; }
  // a skin over n x m points; f(u, v) gives [x, y, z], uv(u, v) the place in the cloth, col its shade
  skin(n, m, f, uv, col = [1, 1, 1], flip) {
    const o = this.P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { this.P.push(...f(i / n, j / m)); this.U.push(...uv(i / n, j / m)); this.C.push(...(typeof col === 'function' ? col(i / n, j / m) : col)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; flip ? this.I.push(a, b, a + 1, a + 1, b, b + 1) : this.I.push(a, a + 1, b, a + 1, b + 1, b); } return this;
  }
  // a lock of hair along the points p: flat, thick in the middle, thin at the tip
  lock(p, w, col, side) {
    const n = 7, m = 5, cu = new THREE.CatmullRomCurve3(p.map(q => new V3(...q))), T = new V3(), S = new V3(), N = new V3(), c = new V3(); return this.skin(n, m, (u, v) => { cu.getPoint(u, c); cu.getTangent(u, T); S.set(...side).addScaledVector(T, -T.dot(S)).normalize(); N.crossVectors(S, T); const k = w * (.55 + .8 * sin(PI * min(1, u * .8 + .16))) * (1 - u ** 3.2 * .96), a = -v * 2 * PI; return [c.x + S.x * cos(a) * k + N.x * sin(a) * k * .55, c.y + S.y * cos(a) * k + N.y * sin(a) * k * .55, c.z + S.z * cos(a) * k + N.z * sin(a) * k * .55]; }, () => [0, 0], (u, v) => { const s = (.80 + .2 * u) * (.86 + .14 * sin(v * 2 * PI * 2)); return col.map(x => x * s); });
  }
  // round: hair is lit like one soft mass about the axis (x, z), so that the tips of the locks have no dark undersides
  done(round) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); g.computeVertexNormals(); if (round) { const N = g.attributes.normal, P = this.P, t = new V3(), o = new V3(); for (let i = 0; i < N.count; i++) { t.fromBufferAttribute(N, i); o.set(P[i * 3] - round[0], 0, P[i * 3 + 2] - round[1]).normalize(); t.multiplyScalar(.55).addScaledVector(o, .75); t.y = max(t.y, .05); t.normalize(); N.setXYZ(i, t.x, t.y, t.z); } } return g; }
}
const GOLD = [1, 1, 1], DARK = [.13, .11, .16];
function shapes() {
  const r = seeded(4711), S = {};
  { // the robe: soft folds that deepen towards the hem, dark inside
    const k = new Shape(), fold = (a, y) => 1 + cl(1 - y / 1.25) ** 1.5 * (.060 * sin(a * 9 + .7 * sin(a * 2)) + .022 * sin(a * 17 + 1.3)), at = o => (u, v) => { const a = v * 2 * PI, y = NECK * (1 - u) + .012 * u, w = (wide(y) - o) * fold(a, y); return [-sin(a) * w, y, cos(a) * w * .94]; };
    const slant = 1.56, sect = 2 * PI * HEM / slant, uv = (u, v) => { const l = .1 + u * slant, t = (v - .5) * sect; return [l * sin(t) * M + .5, l * cos(t) * M]; }; k.skin(26, 72, at(0), uv, (u, v) => { const s = .72 + .28 * cl(.55 + .5 * sin(v * 2 * PI * 9 + .7 * sin(v * 4 * PI)) * cl(u * 1.6 - .2) + (u < .2 ? .4 : .1)); return [s, s, s]; }); k.skin(8, 40, at(.012), uv, DARK, 1);
    S.robe = k.done(); const h = new Shape(), ring = (y0, y1, o) => h.skin(2, 72, (u, v) => { const a = v * 2 * PI, y = y0 + (y1 - y0) * u, w = (wide(y) + o) * fold(a, y); return [-sin(a) * w, y, cos(a) * w * .94]; }, () => [0, 0], GOLD); ring(.075, .014, .004); ring(NECK + .004, NECK - .035, .008); S.trim = h.done();
  }
  { // sleeves, from the shoulder to the elbow and on to a wide mouth
    const tube = (k, L, ro, o = 0, col = [.92, .92, .92], flip) => k.skin(10, 22, (u, v) => { const a = v * 2 * PI, w = max(0, ro(u) - o); return [-sin(a) * w, .055 - u * (L + .055) - (cos(a) > 0 ? u * u * .05 : 0) * (L < .262 ? 1 : 0), cos(a) * w]; }, (u, v) => [v * .55 * M, u * .3 * M + .37], col, flip);
    const a = new Shape(); tube(a, .275, u => (.088 + .012 * u) * Math.sqrt(max(0, 1 - max(0, (.26 - u) / .26) ** 2))); S.upper = a.done(); const b = new Shape(), f = u => .086 + .085 * u ** 1.5; tube(b, .25, f); tube(b, .245, f, .010, DARK, 1); S.lower = b.done(); const c = new Shape(); c.skin(1, 22, (u, v) => { const a = v * 2 * PI, y = 1 - (1 - u) * .09, w = f(y) + .004; return [-sin(a) * w, .03 - y * .28 - (cos(a) > 0 ? y * y * .05 : 0), cos(a) * w]; }, () => [0, 0], GOLD); S.cuff = c.done();
  }
  { // the hat: a tall cone, its tip a little tired, a narrow brim, a yellow band. The origin is the joint of the head
    const k = new Shape(), b = new Shape(), H = .58, cy = .182, cz = -.018, at = (o = 0) => (u, v) => { const a = v * 2 * PI, w = (.128 * (1 - u) + .003) + o, y = u * H; return [-sin(a) * w + .035 * u * u * u, cy + y - .012 * u ** 4 * 8 - cos(a) * w * .10, cz + cos(a) * w * 1.13 + .085 * u ** 2.6]; };
    const uv = (u, v) => { const l = .02 + (1 - u) * .6, t = (v - .5) * 1.36; return [l * sin(t) * M + .22, l * cos(t) * M + .3]; }; k.skin(22, 36, at(), uv, [.95, .95, .95], 1); k.skin(4, 36, (u, v) => { const a = v * 2 * PI, w = .124 + u * .062; return [-sin(a) * w, cy + .004 - .016 * u * u - cos(a) * w * .10 + .010 * u * cos(a * 2), cz + cos(a) * w * 1.13]; }, (u, v) => [v * .8, u * .06], [.8, .8, .8]); k.skin(4, 36, (u, v) => { const a = v * 2 * PI, w = .124 + u * .062; return [-sin(a) * w, cy - .003 - .016 * u * u - cos(a) * w * .10 + .010 * u * cos(a * 2), cz + cos(a) * w * 1.13]; }, (u, v) => [v * .8, u * .06], DARK, 1);
    b.skin(2, 36, (u, v) => at(.004)(.012 + u * .068, v), () => [0, 0], GOLD, 1); S.hat = k.done(); S.band = b.done();
  }
  const white = () => { const s = .86 + r() * .14; return [s, s * .985, s * .95]; };
  { // what grows on the face: moustache, whiskers along the jaw, and the hair that falls out from under the hat. Same origin as the hat
    const k = new Shape(); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const y = .094 - i * .004, l = .075 + r() * .05; k.lock([[s * .002, y, -.150 - i * .001], [s * .024, y - .004, -.156], [s * (.040 + i * .004), y - .030, -.150], [s * (.050 + i * .006), y - .055 - l * .5, -.152], [s * (.044 + i * .007), y - .075 - l, -.158]], .0112, white(), [0, 1, .3]); }
      for (let i = 0; i < 6; i++) { const x = .016 + i * .0072, y = .1665 + .005 * sin(i / 5 * PI); k.lock([[s * x, y, -.134 + i * .0022], [s * (x + .008), y + .004, -.147 + i * .0026], [s * (x + .019), y - .001, -.146 + i * .0036], [s * (x + .027), y - .012, -.140 + i * .004]], .0062, white(), [0, 1, .3]); }
      for (let i = 0; i < 9; i++) { const a = i / 8, x = .080 - .010 * a, z = -.012 - .062 * a, y = .125 - .075 * a; k.lock([[s * x, y, z], [s * (x + .008), y - .035, z - .012], [s * (x + .006 - .02 * a), y - .085, z - .030], [s * (x - .015 - .02 * a), y - .15, z - .055]], .015, white(), [0, .3, -1]); }
      for (let i = 0; i < 6; i++) { const z = -.035 + i * .017; k.lock([[s * .082, .15, z], [s * .092, .07, z + .002], [s * .098, -.02, z + .004], [s * (.112 + r() * .015), -.10 - r() * .04, z + .008]], .0165, white(), [0, 0, 1]); }
      for (let i = 0; i < 12; i++) { const a = .35 + i / 11 * 1.22, x = sin(a + .35) * .086, z = .018 + .075 * -cos(a + 1.5) * 1; k.lock([[s * x, .185, z], [s * (x + .012), .11, z + .008], [s * (x + .014 + r() * .01), .02, z + .012], [s * (x + .02 + r() * .025), -.08 - r() * .05, z + .02 + r() * .02]], .0165, white(), [0, 0, 1]); } }
    for (let i = 0; i < 9; i++) { const x = (i / 8 - .5) * .13; k.lock([[x, .19, .075 - x * x * 3], [x * 1.1, .10, .092 - x * x * 3], [x * 1.25, .0, .096], [x * 1.4, -.11 - r() * .05, .115]], .0175, white(), [1, 0, 0]); } S.face = k.done([0, 0]);
  }
  { // the beard itself, written for the resting body: from the chin over the front of the robe
    const k = new Shape(), front = y => -(wide(y) * .94 + .006); for (let l = 0; l < 4; l++) for (let i = 0; i < 17 - l * 2; i++) { const n = 16 - l * 2, a = (i / n - .5) * 2, side = abs(a), y0 = 1.572 + .030 * side - l * .012, x0 = a * (.076 - l * .006), z0 = -.128 + .066 * side * side - l * .008, end = .80 + .40 * side ** 1.6 + l * .035 + r() * .07, j = () => (r() - .5) * .016, sp = 1.32 - .34 * l / 3, y1 = max(1.45, (y0 - .06) * .55 + end * .45 + .11), y2 = min((1.45 + end) * .5 + .03, (y1 - .11) * .6 + end * .4), tuck = 1 - .72 * (1 - side * .3);
      k.lock([[x0, y0, z0], [x0 * 1.18 + j() * .5, y0 - .060, z0 - .022], [x0 * sp * 1.18 + j(), y1 - .11, min(front(y1 - .11) - .035, -.165) - l * .012 + side * .03], [x0 * sp * 1.34 + j() * 2, y2, front(y2) - .045 - l * .013 + side * .040], [x0 * sp * 1.1 + j() * 2, (y2 + end) * .5, front((y2 + end) * .5) - .038 - l * .010 + side * .03], [x0 * sp * tuck + j() * 2, end, front(end) - .018 - l * .004]], .021 - .002 * l, white(), [1, 0, 0]); } S.beard = k.done([0, .06]);
  }
  { // the staff: crooked wood that opens into a claw round a stone. The hand is at the origin
    const k = new Shape(), W0 = [.36, .22, .12], rod = (p, w0, w1, c = W0) => { const cu = new THREE.CatmullRomCurve3(p.map(q => new V3(...q))), t = new V3(); k.skin(18, 8, (u, v) => { cu.getPoint(u, t); const a = v * 2 * PI, w = (w0 + (w1 - w0) * u) * (1 + .12 * sin(u * 40 + a * 2)); return [t.x + cos(a) * w, t.y, t.z + sin(a) * w]; }, () => [0, 0], (u, v) => c.map(x => x * (.75 + .3 * sin(v * 6.28 * 3 + u * 9) ** 2))); };
    rod([[.0, -.98, .0], [.01, -.5, .008], [-.006, 0, 0], [.008, .35, -.008], [0, .66, 0]], .014, .019); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .3; rod([[cos(a) * .008, .63, sin(a) * .008], [cos(a) * .052, .70, sin(a) * .052], [cos(a) * .058, .77, sin(a) * .058], [cos(a) * .018, .85 + i * .012, sin(a) * .018]], .011, .004); } S.staff = k.done(); S.stone = new THREE.OctahedronGeometry(.036, 1).translate(0, .755, 0);
  }
  return S;
}

const HELLO = ['Good day, traveller. Mind the stars, they are real.', 'Ah! You can see me. Most people only see the hat.', 'A wizard is never late. The bus is.', 'Hm? Oh. Hello. I was counting the clouds.', 'Greetings! You have the look of somebody who has never been a turkey.'];
const WHO = ['I am a wizard. It is mostly paperwork.', 'Four hundred years old in March. The beard is four hundred and two.', 'I studied under a great master. Then the ceiling gave way and I studied under that.', 'I keep the moon where it is. You are welcome.'], TEACH = ['Take this wand. Point the thin end away from yourself.', 'Here. Ten spells, no refunds. Right-click turns to the next one.'], AGAIN = ['You have a wand already. Practise!', 'One wand is plenty. Two is showing off.'], TRICK = ['Watch closely...', 'Nothing up my sleeve. Well, a rabbit.', 'This one took me sixty years.'], CROSS = ['You dare?', 'Now you have done it!', 'Have at you!', 'I was turning people into toads before you were born!'], BYE = ['May your socks always match.', 'Off you go. Beware of the third Tuesday.'];

export class Wizards {
  constructor(W, scene) {
    this.W = W; this.scene = scene; this.list = []; this.next = 1; const S = shapes(), map = cloth(), std = (o, d) => patch(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o }), 'plain', { WIZARD: d });
    const velvet = std({ map, roughness: .78, side: THREE.DoubleSide }, 1), gold = std({ color: '#d9a21c', roughness: .42 }, 2), hair = std({ color: '#f2efe6', roughness: .86, side: THREE.DoubleSide }, 3), wood = std({ roughness: .7 }, 4); gold.side = THREE.DoubleSide; this.gem = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 3, 3.4) }); this.gem.userData.keep = 1;
    const mk = (n, g, m, k = 1, sh = 1) => { const q = new THREE.InstancedMesh(g, m, MAX * k); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.count = 0; q.frustumCulled = false; q.castShadow = !!sh; q.receiveShadow = true; q.layers.mask = W.q.low ? 3 : 7; q.name = 'wizard ' + n; q.userData.later = 1; q.visible = false; scene.add(q); return q; };
    this.m = { robe: mk('robe', S.robe, velvet), trim: mk('trim', S.trim, gold, 1, 0), upper: mk('upper', S.upper, velvet, 2), lower: mk('lower', S.lower, velvet, 2), cuff: mk('cuff', S.cuff, gold, 2, 0), hat: mk('hat', S.hat, velvet), band: mk('band', S.band, gold, 1, 0), face: mk('face', S.face, hair), beard: mk('beard', S.beard, hair), staff: mk('staff', S.staff, wood), stone: mk('stone', S.stone, this.gem, 1, 0) };
  }
  // ---- from an ordinary person to a wizard
  robe(q) {
    const C = this.W.people.crowd, L = q.L; q.wiz = { t: R(4, 9), cast: 0, sway: new V3(), foe: null }; q.brave = 1; q.hp = 240; q.pace = R(.85, 1); L.voice = 78; L.warm = 1; L.hat = '#3b1070'; L.hair = '#e9e6de'; q.pose.big = 0; q.pose.apron = 0; L.heavy = 0;
    C.dress(q.slot, L); C.wear[q.slot] &= ~(BIT.tee | BIT.jacket | BIT.sweater | BIT.shirt | BIT.blouse | BIT.shorts | BIT.trousers | BIT.skirt * 0); C.d[(q.slot * C.tex.image.width + JOINT.length * 3 + 5) * 4 + 3] = C.wear[q.slot] & 0xffffff; C.grip(q.slot, 1); if (!this.list.includes(q)) this.list.push(q); return q;
  }
  spawn(x, z, o = {}) { return this.W.people.spawn(x, z, { ...o, wizard: 1 }); }
  get off() { const W = this.W; return !W.people || W.royale?.on || W.realm?.on || W.story?.on || W.flat?.on; }
  // where the point p of the resting body is, as part b carries it
  at(q, b, x, y, z, o) { const j = JOINT[b]; return o.set((x - j[0]) * q.s, (y - j[1]) * q.s, (z - j[2]) * q.s).applyQuaternion(q.pose.R[b]).add(q.pose.P[b]); }

  // ---- drawing
  draw() {
    const W = this.W, L = this.list, m = this.m, T = W.t; let n = 0; if (!L.length && !this.shown) return; const cam = W.cam.position, a = v[0], b = v[1], x = v[2], y = v[3], z = v[4], p = v[5];
    for (const q of L) {
      if (n >= MAX || q.gone || q.toad || q.slot < 0 || hypot(q.x - cam.x, q.z - cam.z) > 170 || (q.fade || 0) > .5) continue; const P = q.pose.P, Rq = q.pose.R, s = q.s, w = q.wiz, down = !!q.rag;
      // the robe hangs from the neck to the ground under the feet, and its hem comes a little late
      this.at(q, CHEST, 0, NECK, .004, a); if (down) b.copy(P[FTL]).add(P[FTR]).multiplyScalar(.5); else { b.set((P[HIPS].x * 2 + P[FTL].x + P[FTR].x) / 4, q.pos.y, (P[HIPS].z * 2 + P[FTL].z + P[FTR].z) / 4); w.sway.x += (cl(-q.vx * .075, -.22, .22) - w.sway.x) * .12; w.sway.z += (cl(-q.vz * .075, -.22, .22) - w.sway.z) * .12; b.add(w.sway); }
      y.subVectors(a, b); const len = max(.3, y.length()); y.multiplyScalar(1 / len); x.set(1, 0, 0).applyQuaternion(Rq[CHEST]); x.addScaledVector(y, -x.dot(y)).normalize(); z.crossVectors(x, y); const go = 1 + min(.28, q.v * .07), k = s * (down ? .86 : 1); E.makeBasis(x.multiplyScalar(k), y.multiplyScalar(len / NECK), z.multiplyScalar(k * go)).setPosition(b); m.robe.setMatrixAt(n, E); m.trim.setMatrixAt(n, E);
      // sleeves
      for (let i = 0; i < 2; i++) { E2.compose(P[UAL + i], Rq[UAL + i], S1.setScalar(s)); m.upper.setMatrixAt(n * 2 + i, E2); E2.compose(P[FAL + i], Rq[FAL + i], S1); m.lower.setMatrixAt(n * 2 + i, E2); m.cuff.setMatrixAt(n * 2 + i, E2); }
      // hat and whiskers sit on the head; heads are drawn a little smaller than they were made
      const f = carried(q.L.who); p.set(f ? -.012 : 0, 0, f ? -.036 : 0).multiplyScalar(s * .93).applyQuaternion(Rq[HEAD]).add(P[HEAD]); E2.compose(p, Rq[HEAD], S1.setScalar(s * .96)); m.hat.setMatrixAt(n, E2); m.band.setMatrixAt(n, E2); m.face.setMatrixAt(n, E2);
      // the beard is tied to the chin above and rests on the robe below
      p.set(0, .066, -.105).multiplyScalar(s * .96).applyQuaternion(Rq[HEAD]).add(E2.elements.length ? a.setFromMatrixPosition(E2) : a); b.set(0, .85, -(wide(.85) * .94 + .03)).applyMatrix4(E); { const ry = 1.561 - .85, rz = -.107 + wide(.85) * .94 + .03; y.subVectors(p, b); x.set(1, 0, 0).applyQuaternion(Rq[HEAD]).multiplyScalar(.5).add(z.set(1, 0, 0).applyQuaternion(Rq[CHEST]).multiplyScalar(.5)); z.copy(x); // rest frame: x across, y up, z back; chin minus tip is (0, ry, rz)
        x.addScaledVector(y, -x.dot(y) / y.lengthSq()).normalize(); const l = y.length(), u = z.copy(y).multiplyScalar(1 / l), rl = hypot(ry, rz), c = ry / rl, e = rz / rl, h = v[6].crossVectors(x, u); // u and h turned back by the slope the beard has at rest
        const up = v[7].copy(u).multiplyScalar(c * l / rl).addScaledVector(h, -e * s), bk = v[8].copy(u).multiplyScalar(e * l / rl).addScaledVector(h, c * s); E2.makeBasis(x.multiplyScalar(s), up, bk); p.addScaledVector(up, -1.561).addScaledVector(bk, .107); E2.setPosition(p); m.beard.setMatrixAt(n, E2); }
      // the staff stands upright in the right hand, and points where a spell goes
      p.set(.004, -.075, -.018).multiplyScalar(s).applyQuaternion(Rq[HAR]).add(P[HAR]); if (down) q1.copy(Rq[HAR]); else { const c = cl(w.cast * 2.5), g = sin(c * PI * .5) * .55; q1.setFromEuler(e1.set(-g - .06, q.yaw, -.05 * (1 - c), 'YXZ')); } (w.gem ||= new V3()).set(0, .755 * s, 0).applyQuaternion(q1).add(p); E2.compose(p, q1, S1.setScalar(s)); m.staff.setMatrixAt(n, E2); m.stone.setMatrixAt(n, E2); n++;
    }
    for (const k in m) { const q = m[k], c = n * (q.instanceMatrix.count / MAX); q.count = c; q.visible = n > 0; if (n) { q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, c * 16); q.instanceMatrix.needsUpdate = true; } } this.shown = n; const g = 1 + .25 * sin(T * 3); this.gem.color.setRGB(1.3 * g, 2.6 * g, 3.2 * g);
  }

  // ---- living
  update(dt) {
    const W = this.W, L = this.list; for (let i = L.length - 1; i >= 0; i--) if (L[i].gone || L[i].slot < 0) L.splice(i, 1);
    if (this.off) { if (W.royale?.on || W.realm?.on) return; } else if ((this.next -= dt) < 0) { this.next = 4; this.settle(); }
    for (const q of L) this.think(q, dt);
  }
  // one or two of them are always about in the neighbourhood
  settle() {
    const W = this.W, M_ = W.people, P = W.player.p, own = this.list.filter(q => !q.mine), want = M_.max != null || !M_.on ? 0 : W.q.low || W.q.lite ? 1 : 2; if (own.length >= want || !M_.around?.length || M_.crowd.free.length < 6) return; const first = !this.met; for (let k = 0; k < 14; k++) { const a = pick(M_.around), d = hypot(a.x - P.x, a.z - P.z); if (a.path && a.lot != null || d > (first ? 34 : 75) || d < (first ? 9 : 24) || !first && d < 60 && M_.seen(a.x, a.z, W.cam.position)) continue; const q = this.spawn(a.x, a.z, { mine: false }); if (q) { this.met = 1; q.to = a; q.next(); if (first) this.puff(q); } return; }
  }
  puff(q) { this.W.magic?.poof({ x: q.x, y: q.y + 1, z: q.z }, [.6, .3, 1], 1); }
  think(q, dt) {
    const W = this.W, w = q.wiz, P = W.player.p, T = W.t; w.cast = max(0, w.cast - dt); if (q.rag || q.hp <= 0 || q.ice || q.toad || q.gone) { w.to = null; return; } if (q.fear > 0) { q.fear = 0; if (/run|cower/.test(q.state)) q.state = q.still ? 'stand' : 'walk'; }
    if (w.hp != null && q.hp < w.hp - 1 && !W.royale?.on) { // struck: that is not forgotten for a quarter of a minute
      if (!w.foe && W.t - (w.said || -9) > 5) { w.said = T; W.people.say(q, pick(CROSS)); } w.foe = 'player'; w.till = T + 15; w.next = min(w.next ?? 9, .7); if (random() < .4) this.hop(q); } w.hp = q.hp;
    if ((w.look = (w.look || 0) - dt) < 0) { w.look = .6; if (!w.foe || w.foe !== 'player') { let b = null, m = 20; for (const c of W.creatures?.list || []) if (!c.dead && !c.K.animal && !c.sub && !c.ice) { const d = hypot(c.x - q.x, c.z - q.z); if (d < m) { m = d; b = c; } } if (b) { w.foe = b; w.till = T + 3; w.next ??= .5; } } }
    if (w.foe && (T > w.till || w.foe !== 'player' && (w.foe.dead || w.foe.gone) || w.foe === 'player' && (W.player.hp <= 0 || W.creative?.spec || hypot(P.x - q.x, P.z - q.z) > 45))) { w.foe = null; if (q.state === 'led') { q.state = q.still ? 'stand' : 'walk'; q.led = null; q.go(null); } }
    if (w.foe) { // face it, keep some way off, step aside, cast
      const F = w.foe === 'player' ? { x: P.x, y: P.y + 1.1, z: P.z } : { x: w.foe.pos.x, y: w.foe.pos.y, z: w.foe.pos.z }, dx = F.x - q.x, dz = F.z - q.z, d = hypot(dx, dz) || 1, yaw = atan2(-dx, -dz); if ((w.side = (w.side ?? 0) - dt) < 0) { w.side = R(1, 2.4); w.dir = pick([-1, 1, 0]); } const back = d < 5 ? -1 : d > 16 ? 1 : 0; q.state = 'led'; q.led = { v: w.cast > 0 ? 0 : back || w.dir ? 1.5 : 0, x: q.x + dx / d * back * 4 - dz / d * w.dir * 3, z: q.z + dz / d * back * 4 + dx / d * w.dir * 3, yaw };
      if ((w.next -= dt) < 0) { if (abs(wrap(yaw - q.yaw)) > .5) { w.next = .15; return; } w.next = R(1.7, 3.1); w.cast = .75; const k = random() < .62 ? 'fire' : random() < .6 ? 'frost' : 'bolt'; W.delay.push([.32, () => { if (q.gone || q.rag || q.ice || q.hp <= 0) return; const o = this.tip(q), l = max(1, hypot(F.x - o.x, F.y - o.y, F.z - o.z)), e = .05; W.magic.foe(k, q, o, new V3((F.x - o.x) / l + R(-e, e), (F.y - o.y) / l + R(-e * .5, e), (F.z - o.z) / l + R(-e, e)).normalize(), w.foe || 'player'); }]); } return;
    }
    // at peace: now and then a little magic for whoever is watching
    if ((w.t -= dt) < 0) { w.t = R(9, 20); if (hypot(P.x - q.x, P.z - q.z) < 34 && /walk|stand|greet/.test(q.state)) this.trick(q); }
  }
  tip(q) { return q.wiz.gem?.clone() || new V3(q.x, q.y + 1.8, q.z); }
  hop(q) { // gone in a cloud, and there again a few steps on
    const W = this.W, N = W.people.nav, a = N.near(q.x + R(-14, 14), q.z + R(-14, 14), 12, n => !n.off && hypot(n.x - q.x, n.z - q.z) > 5); if (!a) return false; this.puff(q); q.x = q.px = a.x; q.z = q.pz = a.z; q.y = W.people.floor(a.x, a.z); q.fy = q.y; q.vx = q.vz = 0; q.pos.set(q.x, q.y, q.z); if (q.state !== 'led') { q.to = a; q.next(); } this.puff(q); return true; }
  trick(q, k) {
    const W = this.W, w = q.wiz; k ||= pick(['stars', 'stars', 'rabbit', 'hop', 'rings']); w.cast = 1.1; if (q.state === 'walk') { q.led = { v: 0, x: q.x, z: q.z, yaw: q.yaw }; q.state = 'led'; W.delay.push([1.3, () => { if (q.state === 'led' && !w.foe && !q.rag) { q.state = q.still ? 'stand' : 'walk'; q.led = null; } }]); }
    W.delay.push([.45, () => { if (q.gone || q.rag || q.hp <= 0) return; const p = this.tip(q); if (k === 'hop') { if (this.hop(q)) return; k = 'stars'; } if (k === 'rabbit') { const a = q.yaw + R(-.5, .5), x = q.x - sin(a) * 1.5, z = q.z - cos(a) * 1.5, c = W.creatures?.spawn('rabbit', x, z, { mine: 0, one: 1 }); W.magic.poof({ x, y: q.y + .4, z }, [1, .85, .4], .6); if (c) return; } W.magic.stars(p, k === 'rings'); }]);
  }

  // ---- talking (talk.js asks here first)
  hello(q) { const T = this.W.talk; if (q.wiz.foe) return; q.greet = 2; T.tell(q, q.met ? pick(['You again! Good.', 'Back for more?', 'Yes?']) : pick(HELLO), 3400); q.met = 1; T.open(q); }
  opts() { return [['Teach me magic', 'wz_teach'], ['Show me a trick', 'wz_trick'], ['Who are you?', 'wz_who'], ['Can you make me invisible?', 'wz_no'], ['Goodbye', 'wz_bye']]; }
  say(q, k) {
    const W = this.W, T = W.talk; if (!q.wiz || !/^wz_/.test(k)) return false; if (k === 'wz_teach') { const it = W.items.find(i => i.id === 'wand'), have = W.ui.slots?.some?.(s => s?.id === 'wand'); T.tell(q, pick(have ? AGAIN : TEACH), 3600); if (!have && it) { this.trick(q, 'stars'); W.ui.tapItem(it); } } else if (k === 'wz_trick') { T.tell(q, pick(TRICK), 2600); this.trick(q); } else if (k === 'wz_who') T.tell(q, pick(WHO), 4600); else if (k === 'wz_no') T.tell(q, 'I did, a minute ago. Then you spoke and ruined it.', 4000); else { T.tell(q, pick(BYE), 3000); T.close(); } return true;
  }
}
const v = Array.from({ length: 9 }, () => new V3()), E = new M4(), E2 = new M4(), S1 = new V3(), q1 = new Q(), e1 = new THREE.Euler();
// the toolbox: one who walks about and one who stays
const FACE = `<svg viewBox="0 0 48 48" style="width:100%;height:100%"><path d="M27 1 14 19h21z" fill="#5a1f9c"/><path d="M9 20c8-3 22-3 30 0-8 3-22 3-30 0z" fill="#43147a"/><path d="M15 17.500h19l1 2.500H14z" fill="#f7c81e"/><path d="M17 22h14v7H17z" fill="#d9a07c"/><path d="M12 47 18 30h12l7 17z" fill="#5a1f9c"/><path d="M15 24c1 4 4 4 9 3 5 1 8 1 9-3 1 9-4 15-9 20-5-5-10-11-9-20z" fill="#f4f1e8"/><path d="m24 7 .9 2 2.100.2-1.600 1.400.5 2.100-1.900-1.100-1.900 1.100.5-2.100L21 9.200l2.100-.2zM17 39l.8 1.700 1.900.2-1.400 1.200.4 1.900-1.700-1-1.700 1 .4-1.900-1.400-1.200 1.900-.2zM32.500 38l.8 1.700 1.900.2-1.400 1.200.4 1.900-1.700-1-1.700 1 .4-1.900-1.400-1.200 1.900-.2z" fill="#f7c81e"/></svg>`;
export const WIZ = [{ id: 'wizard', name: 'Wizard', opt: { wizard: 1 }, icon: FACE }, { id: 'wizard_still', name: 'Wizard standing still', opt: { wizard: 1, still: 1 }, icon: FACE }];

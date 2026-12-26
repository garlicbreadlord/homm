// Fishing. A rod stands in a bucket at the end of every jetty, and whoever takes it can fish in any water of the town. Hold the button and let
// go to cast. The float dips once or twice before it goes under: that is the moment to pull. Then the line has to come in without breaking: reel
// while the fish rests, let go while it runs. How much the line can take is seen in the rod and heard, there is no bar for it.
//   W.fish = new Fish(W, scene)   update(dt) every frame, after the camera   uses(c)   click(): the button was pressed, true if it was for the rod
//   rod: it is in the player's hands   on: null | {step: 'wind' | 'fly' | 'wait' | 'fight' | 'show', ...}   save: {n, best, kind, old}
// On a map with SPEC.sea the open water has sea fish, and another giant (save.sea). wish(): a fish somebody may ask for, {n, lb}
// Deeper water (further from the shore) has larger fish. Rain makes them bite sooner. The water of the Shadow Realm has something else in it.
import * as THREE from 'three';
import { still } from './creatures.js';
import { SPEC } from './maps/index.js';
import { TOWN, waterD, waterTop, lagoonAt, creekAt } from './town.js';
const { hypot, sin, cos, atan2, min, max, abs, random, PI } = Math, V3 = THREE.Vector3, SAVE = 'homm-fish-1', LEN = 2.1, PTS = 18, FAR = 26, R = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0];
// n: name, lb: how heavy, d: metres from the shore it stays beyond, in: where, w: how common, k: how hard it pulls
const KINDS = [
  { n: 'Sunfish', lb: [.2, .8], d: 0, w: 4, k: .35, c: '#ffd890' }, { n: 'Yellow perch', lb: [.3, 1.4], d: 2, w: 3, k: .45, c: '#fff0a0' }, { n: 'Brook trout', lb: [.5, 3], d: 0, in: 'creek', w: 6, k: .6, c: '#d8b8a0' },
  { n: 'Largemouth bass', lb: [1.5, 7], d: 6, w: 3, k: .7, c: '#ffffff' }, { n: 'Northern pike', lb: [4, 16], d: 11, in: 'lake', w: 1.6, k: .85, m: 'fish_pike' }, { n: 'Channel catfish', lb: [3, 18], d: 9, w: 1.6, k: .8, m: 'fish_catfish' } ];
// the open sea has its own: only on a map with SPEC.sea
const SALT = [
  { n: 'Mackerel', lb: [.4, 2.2], d: 0, w: 5, k: .5, c: '#8fc4d4' }, { n: 'Pollock', lb: [.8, 6], d: 2, w: 3, k: .55, c: '#c4d2b4' }, { n: 'Striped bass', lb: [2, 14], d: 6, w: 2.4, k: .78, c: '#e6eef6' },
  { n: 'Ling', lb: [5, 24], d: 10, w: 1.5, k: .85, m: 'fish_pike', c: '#d8b88c' }, { n: 'Cod', lb: [3, 30], d: 8, w: 2, k: .8, m: 'fish_catfish', c: '#e2cc9a' } ];
// under the ice of a frozen lake: SPEC.ice. Nobody casts there, the line goes down through a hole
const COLD = [
  { n: 'Yellow perch', lb: [.3, 1.6], d: 0, w: 4, k: .45, c: '#fff0a0' }, { n: 'Lake trout', lb: [1.5, 17], d: 0, w: 3, k: .72, c: '#b4c2b4' }, { n: 'Burbot', lb: [1, 9], d: 0, w: 2, k: .65, m: 'fish_catfish', c: '#c0b494' }, { n: 'Northern pike', lb: [4, 18], d: 0, w: 1.4, k: .85, m: 'fish_pike' } ];
const JUNK = [['pan', 'A frying pan. The lake thinks ahead'], ['can', 'A can. Still closed. Still good, probably'], ['beer', 'A bottle. No letter in it'], ['watch', 'A watch. It says it is ten past four, and it is sure']];
const SEA = !!SPEC?.sea, ICE = !!SPEC?.ice, WET = SEA ? SALT : ICE ? COLD : KINDS, BOOT = SEA ? 'A frying pan. The sea thinks ahead' : '';
const OLD = { n: 'Old Walter', lb: [61, 61], k: .95, m: 'fish_cat', old: 1 }, BIG = { n: 'The Harbormaster', lb: [94, 94], k: .97, m: 'fish_cat', c: '#a9b4b0', old: 1 }, GRAN = { n: 'Grandmother', lb: [52, 52], k: .95, m: 'fish_pike', c: '#cfdcd6', old: 1 }, LOST = ['It is gone. So is the worm', 'Too late. It says thank you for the worm', 'Nothing. But it was there'];
const MODELS = ['fish_bass', 'fish_pike', 'fish_catfish', 'fish_cat'], items = lb => lb < 2 ? 1 : lb < 6 ? 2 : 3, v1 = new V3(), v2 = new V3(), v3 = new V3();

export class Fish {
  constructor(W, scene) {
    this.W = W; this.scene = scene; this.rod = null; this.on = null; this.t = 0; this.bend = 0; this.lift = 0; this.fm = {}; this.junk = {}; this.up = null; this.save = { n: 0, best: 0, kind: '', old: 0 }; try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); for (const k of ['n', 'best', 'old', 'sea', 'ice']) if (s[k] > 0) this.save[k] = +s[k]; if (typeof s.kind === 'string') this.save.kind = s.kind; } catch { /* storage may be blocked */ }
    const piers = (TOWN.props || []).filter(p => p.k === 'pier'); // a pier is several of them in a row: only its outer end counts
    this.spots = (TOWN.props || []).filter(p => p.k === 'jetty' || p.k === 'pier').map(p => { const l = p.l / 2 - .45, w = p.w / 2 - (p.k === 'pier' ? .5 : .24), s = sin(p.yaw), c = cos(p.yaw), e = [1, -1].map(q => ({ x: p.p[0] + s * l * q + c * w, z: p.p[2] + c * l * q - s * w })).sort((a, b) => waterD(a.x, a.z) - waterD(b.x, b.z))[0]; return { ...e, y: p.p[1] + (p.k === 'pier' ? 1.53 : .02), yaw: p.yaw, g: null, p }; }).filter(s => s.p.k === 'jetty' || !piers.some(o => o !== s.p && hypot(o.p[0] - s.x, o.p[2] - s.z) < o.l / 2 + 1.5));
    if (ICE) for (const a of [-1.75, -.5, 2.6]) { const L = TOWN.water.lake; let x = L.x, z = L.z; for (let k = 0; k < 400 && waterD(x + cos(a), z + sin(a)) < -15; k++) { x += cos(a); z += sin(a); } this.spots.push({ x, z, y: 0, yaw: PI / 2 - a, g: null, ice: 1 }); }
  }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on && !W.royale?.on; }
  get held() { const W = this.W; return !!this.rod && !W.drive && !W.player.swim && (!W.item || W.item.id === 'hands'); }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked */ } }

  // ---------- what it is made of
  mat(color, o = {}, out = 0) { return this.W.patch(new THREE.MeshStandardMaterial({ color, roughness: .55, ...o }), out ? {} : { TRACK: 1 }); } // out: it stands outside, and snow settles on it
  makeRod() {
    const g = new THREE.Group(), M = this.mats ||= { blank: this.mat('#3a2a1e'), cork: this.mat('#b98f5e', { roughness: .9 }), steel: this.mat('#a8abac', { roughness: .35, metalness: .7 }) };
    const geo = new THREE.CylinderGeometry(.0022, .0075, LEN, 6, 14).translate(0, LEN / 2, 0), rod = new THREE.Mesh(geo, M.blank), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    g.add(rod); add(new THREE.CylinderGeometry(.0125, .014, .34, 10), M.cork, 0, .17, 0); add(new THREE.CylinderGeometry(.027, .027, .03, 14), M.steel, 0, .3, -.045).rotation.z = PI / 2; const crank = add(new THREE.BoxGeometry(.006, .05, .008), M.steel, .024, .3, -.045); g.userData = { rod, crank, base: geo.attributes.position.array.slice() }; return g;
  }
  bow(g, k) { // the top gives way first
    const { rod, base } = g.userData, p = rod.geometry.attributes.position; if (abs((g.userData.k || 0) - k) < .002) return; g.userData.k = k; for (let i = 0; i < p.count; i++) { const h = base[i * 3 + 1] / LEN, u = k * h ** 2.4; p.array[i * 3 + 2] = base[i * 3 + 2] - u * .85; p.array[i * 3 + 1] = base[i * 3 + 1] - u * .5; } p.needsUpdate = true; rod.geometry.computeVertexNormals();
  }
  tip(out) { const g = this.g; if (g?.visible) return out.set(0, LEN - this.bend * .5, -this.bend * .85).applyMatrix4(g.matrixWorld); const P = this.W.player, s = sin(P.yaw), c = cos(P.yaw); return out.set(P.p.x - s * 1.4 + c * .3, P.p.y + 2.4, P.p.z - c * 1.4 - s * .3); }
  // a bucket with a rod in it, on the jetties close by
  stand() {
    const P = this.W.player.p, far = !this.free || this.W.realm?.on; for (const s of this.spots) {
      const near = !far && hypot(s.x - P.x, s.z - P.z) < 55; if (near && !s.g && s.ice) { this.hole(s); } else if (near && !s.g) { let h = null; for (const e of [0, .05, -.05]) h ||= this.W.phys.ray(new V3(s.x + sin(s.yaw) * e, s.y + 1, s.z + cos(s.yaw) * e), new V3(0, -1, 0), 1.4, null); /* there are gaps between the boards */ if (!h || h.e?.t === 'ground') continue; s.y = h.p.y; const g = s.g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(.13, .1, .24, 16, 1, true).translate(0, .12, 0), this.tin ||= this.mat('#7d8688', { side: THREE.DoubleSide, roughness: .45, metalness: .5 })); s.r = this.makeRod(); s.r.position.set(-.06, .02, 0); s.r.rotation.z = -.14; b.castShadow = true; g.add(b, s.r); g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; this.scene.add(g); }
      else if (!near && s.g) { this.scene.remove(s.g); s.g.traverse(o => o.geometry?.dispose()); s.g = null; } if (s.g) s.r.visible = this.rod !== s; }
  }
  // a hole in the ice with a rim of slush, a crate to sit on, a bucket with the rod, and a flag that is seen from the shore
  hole(s) {
    const g = s.g = new THREE.Group(), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; }, dark = this.deep ||= this.mat('#04090b', { roughness: .06 }), slush = this.slush ||= this.mat('#c9d6dc', { roughness: .8 }, 1), wood = this.crate ||= this.mat('#8a6844', { roughness: .85 }, 1), red = this.red ||= this.mat('#c22f26', { side: THREE.DoubleSide }), tin = this.tin ||= this.mat('#7d8688', { side: THREE.DoubleSide, roughness: .45, metalness: .5 });
    s.y = this.W.ter.h(s.x, s.z) + .03; add(new THREE.CircleGeometry(.2, 24).rotateX(-PI / 2), dark, 0, .012, 0).castShadow = false; const rim = new THREE.TorusGeometry(.235, .05, 8, 40).rotateX(PI / 2), p = rim.attributes.position; for (let i = 0; i < p.count; i++) { const a = atan2(p.getZ(i), p.getX(i)), k = 1 + .05 * sin(a * 3 + 1) + .04 * sin(a * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * (.7 + .5 * k), p.getZ(i) * k); } rim.computeVertexNormals(); add(rim, slush, 0, .008, 0);
    for (const [x, z, w, d] of [[0, -.17, .5, .02], [0, .17, .5, .02], [-.24, 0, .02, .34], [.24, 0, .02, .34]]) for (const y of [.07, .2, .33]) add(new THREE.BoxGeometry(w, .1, d), wood, x + .1, y, z + 1.05); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(.52, .02, .11), wood, .1, .39, .935 + i * .118);
    add(new THREE.CylinderGeometry(.13, .1, .24, 16, 1, true).translate(0, .12, 0), tin, .62, 0, .35); s.r = this.makeRod(); s.r.position.set(.56, .02, .35); s.r.rotation.z = -.14; g.add(s.r); add(new THREE.CylinderGeometry(.012, .012, 1.7, 6), wood, -.55, .85, -.2); add(new THREE.PlaneGeometry(.42, .26), red, -.33, 1.55, -.2); g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; this.scene.add(g);
  }
  uses(c) {
    if (!this.free || this.on) return; const P = this.W.player.p; for (const s of this.spots) if (s.g && hypot(s.x - P.x, s.z - P.z) < 2.6 && abs(s.y - P.y) < 2) { if (!this.rod) c({ x: s.x, y: s.y + .5, z: s.z }, 'Take the fishing rod', () => this.take(s), .5, -.2); else if (this.rod === s) c({ x: s.x, y: s.y + .3, z: s.z }, 'Put the rod back', () => this.back(), .35); }
  }
  take(s) {
    const W = this.W, u = W.ui; this.rod = s; s.r.visible = false; this.load(); if (W.item && W.item.id !== 'hands') { const i = u.slots?.findIndex(q => q?.id === 'hands') ?? -1; if (i >= 0) u.selectSlot?.(i); } W.sfxRaw?.play('pickup', {}); u.toast(s.ice ? 'Click beside the hole to let the line down. Click again when the float goes under' : 'Hold the left mouse button and let go to cast. Click when the float goes under', 6500); W.log.push(['rod']);
  }
  back() { this.stop(); if (this.rod.r) this.rod.r.visible = true; this.rod = null; if (this.g) this.g.visible = false; this.W.sfxRaw?.play('pickup', { v: .7 }); }
  stop() { const o = this.on; this.on = null; if (this.fl) this.fl.visible = false; if (this.ln) this.ln.visible = false; if (this.up) this.up.visible = false; this.up = null; this.lp?.stop(.1); this.lp = null; return o; }

  // ---------- what the button does
  click() {
    if (!this.held) return false; const W = this.W, o = this.on; if (!o) { if (ICE && !W.realm?.on) this.lower(); else this.on = { step: 'wind', p: 0 }; return true; }
    if (o.step === 'wait') { if (o.bite > 0) this.hook(); else { if (o.dips && o.near < 1.2) W.ui.toast('Too early. Wait until the float is gone', 2600); this.reelIn(); } } return true;
  }
  cast(p) {
    const W = this.W, y = W.player.yaw, up = max(.25, min(.9, W.player.pitch + .5)), v = 5.5 + p * 8; this.tip(v1); this.on = { step: 'fly', t: 0, x: v1.x, y: v1.y, z: v1.z, vx: -sin(y) * cos(up) * v, vy: sin(up) * v, vz: -cos(y) * cos(up) * v }; W.sfx.play('swing_light', { v: .8, rate: 1.25 }); this.sound('reel_out', .5);
  }
  sound(n, v, rate = 1) { if (this.lpn !== n || !this.lp) { this.lp?.stop(.08); this.lp = n ? this.W.sfxRaw?.loop?.(n, { v }) || null : null; this.lpn = n; } this.lp?.set?.({ v, rate }); }
  place(x, z) { const d = -waterD(x, z), l = lagoonAt(x, z), c = creekAt(x, z); return { d, in: c && c.d < .5 && !(l && l.d < .5) ? 'creek' : l && l.d < .5 ? 'lagoon' : SEA ? 'sea' : 'lake' }; }
  get met() { return this.save[SEA ? 'sea' : ICE ? 'ice' : 'old']; }
  // where the rods of this map stand, for whoever tells the player
  get where() { return SEA ? 'Rods stand at the end of the piers' : ICE ? 'There are holes in the ice of the lake, with a red flag and a rod at each' : 'Rods stand on the jetties at the lake and the lagoons. A jetty is a small pier'; }
  // a fish that somebody may ask for: common enough, and larger than most of its kind
  wish() { const k = pick(WET.filter(k => k.lb[1] > 5 && !(k.in && k.in !== 'lake'))); return { n: k.n, lb: Math.round(k.lb[0] + (k.lb[1] - k.lb[0]) * .22) }; }
  // what is down there
  choose(x, z) {
    const W = this.W, q = this.place(x, z); if (W.realm?.on) return { n: 'Something without a color', lb: 0, k: R(.6, .95), c: '#050508', dark: 1 }; if (!this.met && (q.in === 'lake' || q.in === 'sea') && q.d > (ICE ? 9 : 14) && this.save.n >= 5 && random() < .3) { const o = SEA ? BIG : ICE ? GRAN : OLD; return { ...o, lb: o.lb[0] }; } if (random() < .1) { const j = pick(JUNK); return { junk: j, n: j[0] === 'pan' && BOOT || j[1], lb: 1, k: .12, c: '#4c4438' }; }
    const ask = W.favors?.f?.fish?.n, L = WET.filter(k => q.d >= k.d && (!k.in || k.in === q.in)), much = k => k.n === ask ? k.w * 3 : k.w; /* what somebody bets on is about */ let s = random() * L.reduce((a, k) => a + much(k), 0), k = L[0]; for (const m of L) if ((s -= much(m)) <= 0) { k = m; break; } const u = min(1, random() ** 1.7 * (.55 + q.d / 24)); return { ...k, lb: k.lb[0] + (k.lb[1] - k.lb[0]) * u, k: k.k * (.75 + u * .35) };
  }
  hook() {
    const W = this.W, o = this.on, P = W.player.p, q = this.choose(o.x, o.z); Object.assign(o, { step: 'fight', q, out: hypot(o.x - P.x, o.z - P.z), ten: .2, run: 0, turn: R(.7, 1.1), t: 0, side: random() < .5 ? 1 : -1 }); if (o.hole) o.out = R(9, 13); /* how deep it is */ o.most = min(34, o.out + 11); W.splash({ x: o.x, y: o.y, z: o.z }, .3); W.shake?.(.02); W.log.push(['fish on', q.n]); if (!this.told) { this.told = 1; W.ui.toast('Hold the left mouse button to reel. Let go while it pulls, or the line breaks', 6000); }
  }
  lose(t, snap) { const W = this.W; this.stop(); if (snap) W.sfx.play('bow_shot', { v: .7, rate: 1.7 }); W.ui.toast(t, 3600); W.log.push(['fish lost', snap ? 'snap' : '']); }
  reelIn() { this.stop(); this.W.sfxRaw?.play('scope_click', { v: .8 }); }

  // ---------- out of the water
  land() {
    const W = this.W, S = W.store, q = this.on.q, o = this.on; W.splash({ x: o.x, y: o.y, z: o.z }, .35); this.sound(null); this.on = { step: 'show', t: q.old ? 5 : 2.4, q }; this.hang(q);
    if (q.dark) { S.add('essence', 1); S.list?.(5); W.ui.toast('Shadow essence. It was looking at you', 4200); W.log.push(['fish', 'dark']); if (random() < .3) W.delay.push([2.5, () => { if (W.realm?.on) W.creatures?.spawn('lurker', o.x, o.z, { one: 1 }); }]); return; }
    if (q.junk) { S.add(q.junk[0], 1); S.list?.(5); W.ui.toast(q.n, 4200); W.log.push(['fish', 'junk']); return; }
    const A = this.save, lb = Math.round(q.lb * 10) / 10, top = lb > A.best; A.n++; if (q.old) { A[SEA ? 'sea' : ICE ? 'ice' : 'old'] = 1; if (W.favors) { W.favors.save.rep = min(10, W.favors.save.rep + 1); W.favors.keep(); } } else { S.add('fish', items(lb)); S.list?.(5); } if (top) { A.best = lb; A.kind = q.n; } this.last = { n: q.n, lb }; this.keep(); W.log.push(['fish', q.n, lb]); W.home?.first('fish');
    if (q.old) { W.ui.card(q.n, SEA ? 'Ninety-four pounds, with four other people\'s hooks in the lip. You look at each other. You let it go' : ICE ? 'Fifty-two pounds, and the hole is too small. You look at each other through the ice. She goes back down' : 'Sixty-one pounds, and older than the jetty. You look at each other. You let him go', 7500); W.delay.push([4.6, () => W.splash({ x: o.x, y: o.y, z: o.z }, .9)]); } else W.ui.toast(`${q.n}, ${lb} lb${top && A.n > 1 ? '. Your biggest yet' : ''}`, 4200);
  }
  // The models come with the first rod: a bass that is also every smaller fish, in other colors, a pike and an old catfish
  async load() { for (const k of MODELS) if (!this.fm[k]) this.fm[k] = still(k).then(m => { m.visible = false; m.castShadow = false; this.scene.add(m); return this.fm[k] = m; }).catch(e => { this.fm[k] = null; console.warn('fish', k, e.message); }); }
  hang(q) {
    this.fs = q.junk ? .3 : .24 + min(1, (q.lb || 4) ** .5 * .125); let m = null; if (q.junk) m = this.thing(q.junk[0]); else { m = this.fm[q.m || 'fish_bass'] || this.fm.fish_bass; if (!m?.isMesh) m = null; else { m.material.color.set(q.c || '#ffffff'); m.scale.setScalar(this.fs); } } if (this.up) this.up.visible = false; this.up = m; if (m) m.visible = true;
  }
  // an ordinary thing from a drawer, made of the same shapes as in the drawer
  thing(id) {
    if (this.junk[id]) return this.junk[id]; const K = this.W.store.kind(id), g = new THREE.Group(), in_ = new THREE.Group(), G = { box: () => new THREE.BoxGeometry(1, 1, 1), wedge: () => new THREE.BoxGeometry(1, 1, 1), sph: () => new THREE.SphereGeometry(.5, 14, 10), cyl: () => new THREE.CylinderGeometry(.5, .5, 1, 16), cone: () => new THREE.CylinderGeometry(.25, .5, 1, 16) };
    for (const [k, , c, sx, sy, sz, x, y, z, o] of K.g(Math.random)) { const m = new THREE.Mesh((G[k] || G.box)(), this.mat(c)); m.scale.set(sx, sy, sz); m.position.set(x, y + sy / 2, z); if (o?.r) m.rotation.set(...o.r, 'YXZ'); in_.add(m); } if (K.s[1] > K.s[0]) in_.position.y = -K.s[1]; else { in_.rotation.z = PI / 2; in_.position.y = -K.s[0] / 2; } g.add(in_); this.scene.add(g); return this.junk[id] = g;
  }

  // on the ice: straight down through the nearest hole
  lower() {
    const W = this.W, P = W.player.p, s = this.spots.find(s => s.g && hypot(s.x - P.x, s.z - P.z) < 3.2); if (!s) { W.ui.toast('You need a hole for that. A red flag stands at each', 2800); return; }
    this.on = { x: s.x, y: s.y - .03, z: s.z, hole: s }; W.splash({ x: s.x, y: s.y, z: s.z }, .06); W.sfx.play('splash_s', { p: { x: s.x, y: s.y, z: s.z }, v: .5 }); this.rest(this.on);
  }

  // ---------- every frame
  update(dt) {
    const W = this.W; if ((this.t -= dt) <= 0) { this.t = .5; this.stand(); if (this.rod && !this.free) { this.stop(); this.rod = null; } } if (!this.rod) { if (this.g) this.g.visible = false; return; }
    if (!this.g) { this.g = this.makeRod(); this.g.traverse(o => { o.castShadow = false; }); W.arms.rig.add(this.g); } if (this.on && !this.held) this.stop(); const o = this.on, g = this.g, P = W.player; g.visible = this.held && !W.third?.shown;
    if (dt > 0 && o) this[o.step](o, dt); const wind = this.on?.step === 'wind' ? this.on.p : 0, sw = this.on?.step === 'fly' ? max(0, 1 - this.on.t * 4) : 0, f = this.on?.step === 'fight' ? this.on.ten : 0, want = this.on?.step === 'show' ? .22 + (this.fs || 0) * .3 : f * .62 + (this.on?.bite > 0 ? .12 : 0) - sw * .25; this.bend += (want - this.bend) * min(1, dt * 12);
    this.lift += (wind * .95 - sw * .35 + f * .2 + (this.on?.step === 'show' ? .28 : 0) - this.lift) * min(1, dt * 14); if (this.on?.step === 'fight' && W.held) g.userData.crank.rotation.x -= dt * 13; this.bow(g, this.bend); W.cam.updateMatrixWorld(true); this.line();
  }
  // the right hand of the view model holds it: called while the arms are placed, so that rod and hand move as one. sw: how the view sways
  grip(arm, sw) {
    const g = this.g; if (!g?.visible || !this.held) return; g.position.set(.2, -.4, -.44).add(sw); g.rotation.set(-.72 + this.lift, 0, .07); arm.pose('grip'); arm.rod(v3.set(0, .15, 0).applyQuaternion(g.quaternion).add(g.position), g.quaternion, .0135, 1, .12);
  }
  show(o, dt) { if ((o.t -= dt) <= 0) this.stop(); }
  wind(o, dt) { o.p = min(1, o.p + dt * 1.1); if (!this.W.held) this.cast(o.p); }
  fly(o, dt) {
    const W = this.W, P = W.player.p; o.t += dt; for (let n = Math.ceil(dt / .02), h = dt / n, i = 0; i < n; i++) { o.vy -= 9.8 * h; o.x += o.vx * h; o.y += o.vy * h; o.z += o.vz * h; if (hypot(o.x - P.x, o.z - P.z) > FAR) o.vx = o.vz = 0; const top = W.wet(o.x, o.y, o.z), y = W.ter.h(o.x, o.z); if (top > 0 && o.y + top > y + .25) { o.y += top; this.sound(null); W.splash({ x: o.x, y: o.y, z: o.z }, .08); this.rest(o); return; } if (o.y < y + .02 || W.phys.ray(v2.set(o.x, o.y, o.z), v3.set(o.vx, o.vy, o.vz).normalize(), max(.05, hypot(o.vx, o.vy, o.vz) * h), null)) { this.sound(null); this.stop(); W.sfx.play('rustle', { v: .4 }); W.ui.toast('That is not water', 2400); return; } }
  }
  rest(o) { const W = this.W, s = (W.rain > .1 ? .6 : 1) * (W.realm?.on ? .8 : 1), first = this.save.n ? 1 : .6; Object.assign(o, { step: 'wait', near: R(4, 13) * s * first, dips: 1 + (random() * 3 | 0), bite: 0, dip: 0, t: 0 }); o.dipAt = o.near * R(.3, .5); }
  wait(o, dt) {
    const W = this.W, P = W.player.p; o.t += dt; o.dip = max(0, o.dip - dt * 3); if (hypot(o.x - P.x, o.z - P.z) > (o.hole ? 4.5 : FAR + 4)) return this.reelIn();
    if (o.bite > 0) { if ((o.bite -= dt) <= 0) { W.ui.toast(pick(LOST), 2600); this.rest(o); } return; } o.near -= dt; if (o.near < 0) { o.bite = 1.15; W.splash({ x: o.x, y: o.y, z: o.z }, .16); W.sfx.play('splash_s', { p: { x: o.x, y: o.y, z: o.z }, v: 1.1 }); return; }
    if (o.dips > 0 && o.near < o.dipAt) { o.dips--; o.dip = 1; o.dipAt = o.near * R(.3, .7); if (o.near < 1) o.near += .8; W.sea?.ripple(o.x, o.z, .3); }
  }
  fight(o, dt) {
    const W = this.W, P = W.player.p, q = o.q, pull = !!W.held; o.t += dt; if ((o.turn -= dt) <= 0) { o.run = o.run ? 0 : 1; o.turn = o.run ? R(.7, 1.5) * (.6 + q.k * .6) : R(1, 2.1); if (random() < .5) o.side *= -1; if (o.run) { W.splash({ x: o.x, y: o.y, z: o.z }, .12 + q.k * .2); W.shake?.(.006 + q.k * .012); } }
    if (pull) { o.ten += (o.run ? .25 + q.k * .85 : -.32 + q.k * .22) * dt; o.out -= (o.run ? .4 : 3.5 - q.k * 1.4) * dt; } else { o.ten -= 1.15 * dt; o.out += (o.run ? .8 + q.k * 2 : .15) * dt; } o.ten = max(o.run ? .12 : .04, o.ten);
    this.sound(pull ? 'reel' : o.run ? 'reel_out' : null, pull ? .45 : .35, pull ? 1.15 - o.ten * .4 : .8 + q.k * .5); if (o.ten > .68 && W.t - (o.cr || 0) > .55) { o.cr = W.t; W.sfxRaw?.play('bow_draw', { v: .5 + o.ten * .7, rate: 1.1 + o.ten * .5 }); }
    if (o.ten >= 1) return this.lose(q.old ? 'The line is gone. That was ' + q.n.replace(/^The/, 'the') : 'The line broke', 1); if (o.out > o.most) return this.lose('It took all the line, and then itself'); if (o.out < 2.1) return this.land();
    if (o.hole) { if (hypot(o.x - P.x, o.z - P.z) > 4.5) this.lose('The line cut itself on the ice'); return; } let a = atan2(o.x - P.x, o.z - P.z) + o.side * (o.run ? .22 : .06) * dt * (q.junk ? 0 : 1), x = P.x + sin(a) * o.out, z = P.z + cos(a) * o.out; o.x += (x - o.x) * min(1, dt * 6); o.z += (z - o.z) * min(1, dt * 6); const top = waterTop(o.x, o.z), y = W.ter.h(o.x, o.z) + .03; o.y = max(y, top ?? y); if ((o.rp = (o.rp || 0) - dt) < 0) { o.rp = .3; W.sea?.ripple(o.x, o.z, .25 + (o.run ? .35 : 0)); }
  }
  line() {
    const o = this.on, show = !!o && o.step !== 'wind'; if (!this.ln) { const m = new THREE.LineBasicMaterial({ color: '#cfd4d2', transparent: true, opacity: .55 }); this.ln = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(PTS * 3), 3)), m); this.ln.frustumCulled = false; const f = this.fl = new THREE.Group(), ball = new THREE.SphereGeometry(.085, 12, 8); f.add(new THREE.Mesh(ball, this.mat('#d8301e', { roughness: .4 })), new THREE.Mesh(ball.clone().scale(1.02, .5, 1.02).translate(0, -.045, 0), this.mat('#f4f1e8'))); this.scene.add(this.ln, f); }
    this.ln.visible = show; this.fl.visible = show && o.step !== 'show' && o.step !== 'fight'; if (!show) return; this.tip(v1); if (o.step === 'show') { v2.copy(v1); v2.y -= .38; const m = this.up; if (m) { m.position.copy(v2); if (!o.q.junk) m.position.y -= this.fs * .05; m.rotation.set(0, this.W.player.yaw + PI + .4 + sin(this.W.t * 7) * .3 * min(1, o.t), sin(this.W.t * 9) * .12 * min(1, o.t)); } } else { const y = o.y + (o.step === 'wait' ? sin(this.W.t * 1.7) * .012 - o.dip * .05 - (o.bite > 0 ? .3 : 0) : o.step === 'fight' ? -.12 : 0); v2.set(o.x, y, o.z); this.fl.position.copy(v2); }
    const L = v1.distanceTo(v2), sag = o.step === 'show' ? 0 : o.step === 'fight' ? max(0, .3 - o.ten) * L * .12 : L * .07, A = this.ln.geometry.attributes.position; for (let i = 0; i < PTS; i++) { const u = i / (PTS - 1); A.setXYZ(i, v1.x + (v2.x - v1.x) * u, max(o.step === 'wait' ? v2.y - .3 : -1e3, v1.y + (v2.y - v1.y) * u - sag * 4 * u * (1 - u)), v1.z + (v2.z - v1.z) * u); } A.needsUpdate = true;
  }
}

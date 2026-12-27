// A home of one's own, and what the player keeps between visits. Some houses have a sign in the yard: F on it buys the house with
// what favors, hunting and shops bring in. The player wakes up there from then on, can sleep in the bed, and one wall fills up with
// things to remember: a present from everybody they helped, a trophy of everything they hunted or fought. Moving takes them along.
//   W.home = new Home(W)   before W.signs.build(): the signs are drawn with the others of the town
//   begin(api)  update(dt)  uses(c)  first(id)  present(name)  lot  spot()  buy(sale)
// Furniture and plants put down in the house or its yard are there again next time, and so is the car that was parked in front.
import { CROPS } from './garden.js';
import { SPEC, WORLD, mapKey, saveKey } from './maps/index.js';
import * as THREE from 'three';
import { lotAt } from './town.js';
import { still } from './creatures.js';
import { named, plain } from './names.js';
const V3 = THREE.Vector3, { hypot, sin, cos, min, max, round, abs } = Math, HOME = mapKey('homm-home-1'), PURSE = saveKey('homm-purse-1'), STUFF = mapKey('homm-stuff-1'), ROOM = 80;
const read = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage may be blocked */ } };
// Presents: one from each person of the town. [thing, what the player reads, looking at it]
const PRESENTS = named({
  Robin: ['candle', 'A candle from Robin. It smells of oranges'], Jules: ['mugs', 'A mug from Jules. It says "World\'s Best Neighbor"'], Sam: ['cards', 'A deck of cards from Sam. One queen is missing'], Marty: ['jar', 'Jam from Marty. Do not ask what kind'],
  Casey: ['watch', 'A watch from Casey. It is four minutes fast'], Alex: ['notebook', 'A notebook from Alex. The first page says "Your turn"'], Lou: ['pie', 'A pie from Lou. It has been here a while'], Frankie: ['photo', 'A photograph from Frankie. You are in it, a little out of focus'], Charlie: ['book', 'A book from Charlie. The last page is missing, on purpose'] });
// Trophies: the first of each. [thing, words, what is still out there, how much it is turned]
const HUNT = {
  deer: ['antler', 'Antlers from your first deer', 'a deer in the woods'], rabbit: ['hide', 'Your first rabbit. It nearly got away', 'a rabbit'], turkey: ['feather', 'Feathers of a wild turkey', 'a wild turkey'], fish: ['fish', 'Your first fish. It was bigger, of course', 'a fish'], boar: ['claw', 'A boar\'s tusk. You still have the bruise', 'a boar'],
  tree: ['wood', 'A log from the first tree you brought down', 'a tree brought down with an axe'], realm: ['essence', 'A piece of the other sky. It is still cold', 'the way back out of a black arch'] };
const FOES = {
  zombie: ['shoes', 'Somebody\'s shoes. Nobody came back for them', 'whoever stands in the street at dawn'], hound: ['keys', 'The collar tag of a Hound. There is an address on it', 'a Hound'], dragger: ['rope', 'What the Dragger was dragging itself along with', 'something that drags itself'], weaver: ['silk', 'A spool of Weaver silk', 'something that climbs walls'],
  walker: ['book', 'The Walker\'s diary. Every page says "stand still"', 'something that moves when you do not look'], wraith: ['cloth', 'A rag of a Wraith. It moves when there is no wind', 'something you can see through'], watcher: ['glasses', 'The Watcher\'s glasses. It had only one eye', 'something that only watches'], brute: ['scrap', 'What was left of the fence the Brute walked through', 'something that does not use doors'] };
const TALL = /^(antler|candle|feather)$/; // these stand on end
// The first of these also hangs on a wall as a whole head: [file, width, how high its middle is, words]
const HEADS = { deer: ['deer_mount', .62, 1.5, 'Your first buck. It looks a little surprised'], boar: ['boar_mount', .56, 1.72, 'The boar. Up here it cannot reach your legs'] };
const SHELVES = [PRESENTS, HUNT, FOES], ALL = Object.assign({}, ...SHELVES), TOTAL = Object.keys(ALL).length, SAME = { doe: 'deer' };
const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), e0 = new THREE.Euler(), H_ = .34, D_ = .2, WOOD = '#6b4a30';
// Houses for sale: the one across from where everybody wakes up, then what each kind of street has to offer
const OFFERS = SPEC?.homes || [[null, 150, 'The house on Maple'], [/lake\/(farm|cape|fam|cot)/, 320, 'The house by the lake'], [/log_cabin/, 380, 'The log cabin'], [/modern\/modern_box/, 480, 'The modern house'], [/vic_tower/, 650, 'The house with the tower']];

const canBuy = l => l.kind === 'house' || !!SPEC?.homes?.some(o => o[0].test(l.tag + '/' + l.plan)); // a city has no houses with a yard: there it is a row house or a whole walk-up

export class Home {
  constructor(W) {
    this.W = W; this.t = 0; this.st = 2; this.save = { at: null, paid: 0, got: {} }; const s = read(HOME); if (Array.isArray(s.at) && s.at.every(Number.isFinite)) this.save.at = s.at.slice(0, 2), this.save.paid = max(0, +s.paid || 0); for (const k in s.got || {}) { const n = named(k); if (ALL[n]) this.save.got[n] = 1; }
    const o = W.town.spawn, L = W.stream.lots.filter(l => canBuy(l.l)).sort((a, b) => hypot(a.x - o.x, a.z - o.z) - hypot(b.x - o.x, b.z - o.z)); this.sales = [];
    for (const [re, price, name] of OFFERS) { const l = L.find(l => (!re || re.test(l.l.tag + '/' + l.l.plan)) && !this.sales.some(s => s.L === l)); if (l) this.sales.push(this.sign(l, price, name, this.sales.length)); }
  }
  // the board in the front yard. Its words belong to the signs of the town, and fall with it
  sign(L, price, name, n) {
    const l = L.l, W = this.W, out = (x, z) => [L.x + x * cos(L.yaw) + z * sin(L.yaw), L.z - x * sin(L.yaw) + z * cos(L.yaw)], side = (l.drv ?? 0) > l.front ? -1 : 1, depth = l.pz?.z1 != null ? l.pz.z1 - l.e.z1 : 7, [x, z] = out(l.front + side * 4.4, l.e.z1 + max(2, depth - 1.3));
    const q = { L, price, name, rec: { x, y: W.ter.h(x, z), z, yaw: L.yaw, i: 'sale' + n } }, b = (m, c, s, p, e) => ({ k: 'box', m, c, s, p, snd: 'wood', hp: 30, b: .006, ...e });
    q.pieces = [b('painted_wood', '#f1ede2', [.09, 1.75, .09], [-.56, .875, 0], { hp: 60 }), b('painted_wood', '#f1ede2', [1.15, .06, .06], [0, 1.62, 0]), b('painted_wood', '#a8322a', [.92, .4, .035], [.03, 1.36, 0], { txt: 'FOR SALE', tc: '#fff6e4' }), b('painted_wood', '#f6f1e4', [.92, .26, .03], [.03, 1.02, 0], { txt: '$' + price, tc: '#2c2620' })];
    for (const p of q.pieces) { p.s = p.s.map(v => v * .72); p.p = p.p.map(v => v * .72); } // small enough to leave the front door in view
    const at = new THREE.Matrix4().makeRotationY(L.yaw).setPosition(q.rec.x, q.rec.y, q.rec.z); q.pieces.forEach((p, i) => { if (p.txt) W.signs.add('P' + q.rec.i + ':' + i, p, at.clone().multiply(new THREE.Matrix4().makeTranslation(...p.p))); }); return q;
  }
  begin(api) {
    this.api = api; const S = this.W.store, s = read(PURSE); if (Array.isArray(s.pocket)) { S.pocket = new Map(s.pocket.filter(e => Array.isArray(e) && S.kind(e[0]) && e[1] > 0).map(([k, n]) => [k, min(999, n | 0)])); S.cash = max(0, min(1e6, +s.cash | 0)); }
    this.purse = this.count(); this.settle(); if (this.lot) this.fetch();
  }
  // ---------- what is kept
  count() { const S = this.W.store; return JSON.stringify({ cash: S.cash, pocket: [...S.pocket] }); }
  keep() { write(HOME, JSON.stringify({ ...this.save, got: Object.fromEntries(Object.keys(this.save.got).map(k => [plain(k), 1])) })); }
  keepPurse() { write(PURSE, this.purse = this.count()); }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on && !W.royale?.on; }
  // for the map: [x, z, mine, words]
  get marks() { if (!this.free || this.W.realm?.on) return []; const L = this.lot; return [...(L ? [[L.x, L.z, 1, 'Home']] : []), ...this.sales.filter(q => q.L !== L).map(q => [q.L.x, q.L.z, 0, '$' + this.cost(q)])]; }
  get n() { return Object.keys(this.save.got).length; }

  // ---------- the house
  // finds the bought house again, and lets the player wake up in front of it
  settle() { const a = this.save.at, W = this.W; this.lot = a && W.stream.lots.filter(l => canBuy(l.l)).sort((p, q) => hypot(p.x - a[0], p.z - a[1]) - hypot(q.x - a[0], q.z - a[1]))[0] || null; this.signs(); if (!this.lot) return; Object.assign(W.town.spawn, this.spot()); W.console.places().set('home', () => { const s = this.spot(); return [s.x, s.z, s.yaw]; }); }
  signs() { for (const q of this.sales) { const own = q.L === this.lot; if (own && q.rec.B) this.W.stream.unprop(q.rec); this.W.signs.k && q.pieces.forEach((p, i) => { if (p.txt) this.W.signs.show('P' + q.rec.i + ':' + i, !own && !q.rec.B?.dead?.[i] && !q.rec.dead?.[i]); }); } }
  // on the path to the front door, looking at the street
  spot() { const L = this.lot, l = L.l, z = l.e.z1 + 2.6, x = L.x + l.front * cos(L.yaw) + z * sin(L.yaw), Z = L.z - l.front * sin(L.yaw) + z * cos(L.yaw); return { x, z: Z, y: this.W.ter.h(x, Z), yaw: L.yaw + Math.PI }; }
  cost(q) { return max(0, q.price - this.save.paid); } // the old house is taken back for what it cost
  buy(q) {
    const W = this.W, S = W.store, p = this.cost(q); if (S.cash < p) { W.sfx.play('ui_tick'); W.ui.toast(`You have $${S.cash} of $${p}. People pay for favors, and shops buy what you find or hunt`, 6500); return false; }
    S.cash -= p; const moved = !!this.lot; this.save.at = [round(q.L.x * 10) / 10, round(q.L.z * 10) / 10]; this.save.paid = max(this.save.paid, q.price); this.takeDown(); this.keep(); this.settle(); this.back = null; this.parked = null; W.sfx.play('register', {}); W.log.push(['bought', q.name, p]);
    W.ui.card(moved ? 'You moved' : 'This house is yours', moved ? q.name + ' is yours now. The furniture stays in the old one' : 'You will wake up here from now on', 5600); W.ui.tip?.('home', [['The bed', 'sleep until morning'], ['One wall', 'fills up with what you did in town'], W.ui.limited ? ['K', 'make things for it'] : ['E', 'put furniture in. It stays']]); return true;
  }

  // ---------- what the player put there
  // in the house or around it, up to the street
  mine(x, z) { const L = this.lot; if (!L) return false; const e = L.l.e, dx = x - L.x, dz = z - L.z, u = dx * cos(L.yaw) - dz * sin(L.yaw), v = dx * sin(L.yaw) + dz * cos(L.yaw), o = lotAt(x, z); return u > e.x0 - 7 && u < e.x1 + 7 && v > e.z0 - 9 && v < e.z1 + 14 && (!o || o === L.l); }
  // the list as text: [toolbox id, x, y, z, turn (4), size, loose]
  stuff() {
    const C = this.W.creative, r = v => round(v * 1000) / 1000, L = [];
    for (const T of C.things) { if (L.length >= ROOM) break; if (!T.it?.id || !(T.ps || T.plant) || T.gone || T.ghost || T.nid || !T.B && !T.d && !T.plant) continue; if (T.B) { let n = 0; for (let i = 0; i < T.B.n; i++) n += !!T.B.isDead(i); if (n > T.B.n / 2) continue; } C.pose(T); if (this.mine(T.x, T.z)) L.push([T.it.id, r(T.x), r(T.y), r(T.z), r(T.q.x), r(T.q.y), r(T.q.z), r(T.q.w), r(T.sc), T.d ? 1 : 0, ...(T.grow ? [Object.keys(CROPS).indexOf(T.grow.k), r(T.grow.g), r(T.grow.w)] : [])]); }
    return JSON.stringify({ at: this.save.at, L, car: this.parked });
  }
  // reads the list. The things are set down once the house around them is there, see unpack()
  fetch() { if (WORLD) return; /* a world keeps all of its things itself */ const s = read(STUFF), a = this.save.at; if (!Array.isArray(s.at) || s.at[0] !== a[0] || s.at[1] !== a[1]) return; const num = l => l.every(Number.isFinite); this.back = (Array.isArray(s.L) ? s.L : []).filter(l => Array.isArray(l) && (l.length === 10 || l.length === 13) && num(l.slice(1))).slice(0, ROOM); const c = s.car; if (Array.isArray(c) && c.length === 6 && num(c.slice(2))) { this.parked = c; const v = this.api.addCar(c[0], c[1], c[2], c[4], c[5], c[3]); this.car = v?.rec; if (this.W.favors) this.W.favors.gave = 1; } }
  unpack() {
    const W = this.W, C = W.creative, L = this.back; this.back = null; for (const [id, x, y, z, a, b, c, d, sc, loose, gk, gg, gw] of L) { const it = C.items.find(i => i.id === id); if (!it) continue; const T = C.fresh(it); Object.assign(T, { x, y, z, sc }); T.q.set(a, b, c, d).normalize(); const gr = Object.keys(CROPS)[gk]; if (gr) T.grow = { k: gr, g: gg, w: gw }; C.build(T); if (loose && T.ps) C.free(T, 1); } W.log.push(['unpacked', L.length]);
  }
  // The last car the player drove counts as theirs when it is left at the house, and no longer when it is left somewhere else
  park() { const v = this.W.drive; if (v) { this.car = v.rec; return; } const r = this.car; if (!r) return; const p = r.v?.pos || r, q = r.v?.q || r.q, w = r.v || r.v0; if (!this.W.fleet.recs.includes(r) || w?.wreck || !this.mine(p.x, p.z)) { this.parked = null; return; } const f = q && new V3(0, 0, -1).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w)), n = v => round(v * 100) / 100; this.parked = [r.kind, r.hex || null, n(p.x), n(p.y + .1), n(p.z), n(f ? Math.atan2(-f.x, -f.z) : r.yaw)]; }

  // ---------- things to remember
  first(k) { k = SAME[k] || k; const W = this.W; if (!ALL[k] || this.save.got[k] || !this.free) return; this.save.got[k] = 1; this.keep(); this.fresh = 1; W.log.push(['trophy', k]);
    W.delay.push([3.2, () => { if (this.free) W.ui.toast(this.lot ? `Something new on your wall at home. ${this.n} of ${TOTAL}` : `You kept something: ${ALL[k][1].split('.')[0].replace(/^./, c => c.toLowerCase())}`, 5000); if (this.n === TOTAL) W.ui.card('The wall is full', `Nobody knows ${W.town.name || 'this town'} like you do`, 6500); }]); }
  present(name) { this.first(name); }
  // A piece of bare wall in the house, wide enough. Looked for once the player is inside, since only then the walls are there
  wall(B) { for (const [w, rough] of [[1.7, .012], [1.35, .012], [1.35, .07], [1, .07]]) { const r = this.gap(B, w, rough); if (r) return r; } return null; }
  gap(B, W_, rough) {
    const W = this.W, R = B.b?.rooms || [], o = new V3(), d = new V3(), f = B.world([0, 0, 1]), ex = B.world([1, 0, 0]), dir = (x, z) => new V3((ex.x - B.x) * x + (f.x - B.x) * z, 0, (ex.z - B.z) * x + (f.z - B.z) * z), rank = ['living', 'dining', 'hall', 'study', 'bed', 'kid', 'kitchen'];
    for (const r of [...R].filter(r => rank.includes(r.k)).sort((a, b) => rank.indexOf(a.k) - rank.indexOf(b.k))) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const along = nx ? 2 : 0, across = nx ? 0 : 2, s = nx || nz, face = s > 0 ? r.min[across] : r.max[across], a0 = r.min[along] + W_ / 2 + .12, a1 = r.max[along] - W_ / 2 - .12;
      for (let k = 0, n = max(0, Math.floor((a1 - a0) / .25)); k <= n && a1 >= a0; k++) {
        const u = (a0 + a1) / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .25, p = [0, r.min[1], 0]; p[along] = u; p[across] = face + s * .75; let t0 = null, ok = 1;
        for (const v of [-.49, -.25, 0, .25, .49].map(v => v * W_)) { for (const y of [1.24, 1.75, 2.26]) { const q = [...p]; q[along] += v; q[1] += y; const w = B.world(q); o.set(w.x, w.y, w.z); d.copy(dir(-nx, -nz)); const h = W.phys.ray(o, d, 1.1, null); if (!h || h.e?.t !== 'piece' || h.e.B !== B || h.e.p.sup !== 'wall' || h.e.p.g || (t0 ??= h.t) - h.t > rough || h.t - t0 > rough) { ok = 0; break; } } if (!ok) break; }
        if (!ok) continue; const c = [...p]; c[across] -= s * t0; if (!this.bare(B, c, along, across, s, W_)) continue; const w = B.world([c[0], c[1] + 1.22, c[2]]), g = dir(nx, nz); if (this.taken().some(S => hypot(w.x - S.x, w.z - S.z) < (S.w + W_) / 2 + .08)) continue; // not where something else hangs
        return { x: w.x, y: w.y, z: w.z, yaw: Math.atan2(g.x, g.z), i: 'wall', w: W_ };
      }
    } return null;
  }
  taken() { return [this.rec, this.W.cookout?.wall, ...Object.values(this.heads || {})].filter(q => q?.w); }
  // The heads, after the shelf has its place. A head goes when its piece of wall goes
  trophies(B) {
    const W = this.W, H = this.heads ||= {}; for (const k in HEADS) {
      const [file, w, up] = HEADS[k], h = H[k]; if (!this.save.got[k]) continue;
      if (h) { if (!h.none && !h.off && h.m && !this.held(h)) { h.off = 1; h.m.visible = false; W.sfxRaw.play('body_fall', { p: { x: h.x, y: h.y, z: h.z } }); } continue; }
      const g = this.gap(B, w, .07); if (!g) { H[k] = { none: 1 }; continue; } g.y += up - 1.22; H[k] = g; still(file).then(m => { if (this.heads !== H) return; g.m = m; m.position.set(g.x, g.y, g.z); m.rotation.y = g.yaw + Math.PI; W.scene.add(m); }).catch(e => { g.none = 1; console.warn('trophy', k, e.message); });
    }
  }
  held(h) { const s = sin(h.yaw), c = cos(h.yaw), r = this.W.phys.ray(new V3(h.x + s * .06, h.y, h.z + c * .06), { x: -s, y: 0, z: -c }, .3, null); return r?.e?.t === 'piece'; }
  offWall() { for (const h of Object.values(this.heads || {})) if (h.m) this.W.scene.remove(h.m); this.heads = null; }
  // no picture, lamp or curtain hangs there
  bare(B, c, along, across, s, W_) { const y0 = c[1] + 1.18, y1 = c[1] + 1.22 + H_ * 3 + .06; for (const p of B.ps) { if (!p.p || p.sup) continue; const R = p.r ? hypot(...p.s) / 2 : 0, e = i => R || p.s[i] / 2; if (abs(p.p[along] - c[along]) < W_ / 2 + e(along) && p.p[1] + e(1) > y0 && p.p[1] - e(1) < y1 && (p.p[across] - c[across]) * s < D_ + min(.3, e(across)) && (p.p[across] - c[across]) * s > -.05) return false; } return true; }
  putUp() {
    const W_ = this.rec.w, S = this.W.store, ps = [], b = (s, p, m = 'wood_grain', c = WOOD) => ps.push({ k: 'box', m, c, s, p, snd: 'wood', hp: 40, b: .004, in: 1 }), H = H_ * 3; b([W_, H + .05, .016], [0, H / 2, .008]); for (const x of [-1, 1]) b([.022, H + .05, D_], [x * (W_ / 2 - .011), H / 2, D_ / 2]); for (let i = 0; i < 4; i++) b([W_ - .046, .022, D_], [0, i * H_, D_ / 2]);
    this.items = []; SHELVES.forEach((T, row) => { const K = Object.keys(T), w = (W_ - .1) / K.length; K.forEach((k, i) => { if (!this.save.got[k]) return; const id = T[k][0], s0 = S.kind(id).s, tall = TALL.test(id), s = tall ? [s0[2], s0[0], s0[1]] : s0, flat = !tall && s[1] < .4 * max(s[0], s[2]) && s[1] < .06, up = flat ? s[2] : s[1], f = min(1.9, (w - .03) / s[0], (H_ - .07) / up, flat ? 9 : (D_ - .03) / s[2]), x = -W_ / 2 + .05 + w * (i + .5), y = (2 - row) * H_ + .012;
      // what is flat leans against the back, so that it can be seen from the room
      const M = new THREE.Matrix4().makeTranslation(x, y, flat ? .1 : D_ / 2); if (tall) M.multiply(m0.makeRotationY(Math.PI / 2)).multiply(m0.makeRotationZ(Math.PI / 2)).multiply(m0.makeTranslation(s0[0] * f / 2, -s0[1] * f / 2, 0)); if (flat) M.multiply(m0.makeRotationX(1.2)).multiply(m0.makeTranslation(0, 0, -s[2] * f / 2));
      for (const [kk, m, c, sx, sy, sz, px, py, pz, e] of S.shapeOf({ id, r: i })) { m1.identity(); if (e?.r) m1.makeRotationFromEuler(e0.set(...e.r, 'YXZ')); m1.setPosition(px * f, (py + sy / 2) * f, pz * f).premultiply(M); e0.setFromRotationMatrix(m1, 'YXZ'); const q = m1.elements;
        ps.push({ k: kk, m: m === 'glass' ? 'metal_brushed' : m, c, snd: S.kind(id).snd || 'wood', hp: 8, ...e, s: [sx * f, sy * f, sz * f], p: [q[12], q[13], q[14]], r: [e0.x, e0.y, e0.z], b: min(.004, sx * f * .2, sy * f * .3, sz * f * .2), in: 1, grp: 'keep' + k }); }
      this.items.push({ k, x, y: y + up * f / 2 }); }); });
    this.fresh = 0; return this.W.stream.prop(this.rec, { pieces: ps }, 1);
  }
  takeDown() { this.offWall(); if (this.rec?.B) this.W.stream.unprop(this.rec); this.rec = null; this.none = 0; this.items = null; }

  // ---------- every frame
  update(dt) {
    const W = this.W, P = W.player; if (this.nap) { const a = this.nap; a.t += dt; P.black = min(1, a.t / .8); if (a.t > 1.5) { this.nap = null; P.hp = 1; W.shops?.shut.clear(); this.api.setWorld('time', 'morning'); W.ui.toast('You slept until morning', 4200); W.log.push(['slept']); } }
    if ((this.t -= dt) > 0) return; this.t = .5; if (!this.free) return;
    if ((this.st -= .5) <= 0) { this.st = 2; const s = this.count(); if (s !== this.purse) write(PURSE, this.purse = s); if (this.lot && !WORLD && !W.net?.on && !W.realm?.on) { this.park(); if (!this.back) { const t = this.stuff(); if (t !== this.had) write(STUFF, this.had = t); } } }
    const x = W.drive ? W.drive.pos.x : P.p.x, z = W.drive ? W.drive.pos.z : P.p.z; for (const q of this.sales) { const d = hypot(q.rec.x - x, q.rec.z - z), want = q.L !== this.lot && d < 130; if (want && !q.rec.B) W.stream.prop(q.rec, { pieces: q.pieces.map(p => ({ ...p, p: [...p.p], s: [...p.s] })) }, 1); else if (q.rec.B && (q.L === this.lot || d > 150)) W.stream.unprop(q.rec); }
    const L = this.lot, B = L?.B, near = B && B.inner === 2 && hypot(L.x - x, L.z - z) < 34; if (this.rec?.B && (!near || this.of !== B || this.fresh && !this.rec.B.dead)) { W.stream.unprop(this.rec); if (this.of !== B) this.rec = null; }
    if (near && this.back && !W.net?.on) this.unpack(); if (near && !this.rec && W.inB === B && !this.none) { this.of = B; this.rec = this.wall(B); if (!this.rec) this.none = 1; } if (near && this.rec && !this.rec.B && !this.rec.dead) this.putUp();
    if (this.heads && (!near || this.of !== B)) this.offWall(); if (near && W.inB === B && (this.rec?.B || this.none) && !W.realm?.on) this.trophies(B); if (this.heads) for (const h of Object.values(this.heads)) if (h.m) h.m.visible = !h.off && !W.realm?.on;
  }
  bed(B) { return B.bed_ ||= B.ps.filter(p => p.m === 'fabric' && /^(bed|cot)$/.test(p.fk) && p.s[2] > 1.8).map(p => B.world([p.p[0], p.p[1] + .2, p.p[2]])); }
  // what F does near all of it
  uses(c) {
    if (!this.free) return; const W = this.W, P = W.player.p; for (const q of this.sales) { const r = q.rec; if (!r.B || r.B.dead?.[2] || hypot(r.x - P.x, r.z - P.z) > 4) continue; const p = this.cost(q); c({ x: r.x, y: r.y + .9, z: r.z }, `Buy this house${p ? ', $' + p : ''}`, () => this.buy(q), .6, -.4); }
    const B = this.lot?.B; if (!B || W.inB !== B || W.realm?.on) return; if (!B.dead) for (const b of this.bed(B)) c(b, 'Sleep until morning', () => { if (!this.nap) { this.nap = { t: 0 }; W.sfxRaw.play('cloth', { v: 2 }); } }, .7, .1);
    for (const k in this.heads || {}) { const h = this.heads[k]; if (h.m?.visible) c({ x: h.x + sin(h.yaw) * .2, y: h.y + .1, z: h.z + cos(h.yaw) * .2 }, HEADS[k][3].split('.')[0], () => W.ui.toast(HEADS[k][3], 5000), .3, -.3); }
    const S = this.rec?.B; if (!S) return; for (const i of this.items) c(S.world([i.x, i.y, D_ / 2]), ALL[i.k][1].split('.')[0], () => W.ui.toast(ALL[i.k][1], 5000), .11, -.5); c(S.world([0, H_ * 1.5, D_ / 2]), 'What is still missing', () => this.missing(), .8, .3);
  }
  missing() { const L = SHELVES.flatMap(T => { const K = Object.keys(T).filter(k => !this.save.got[k]); return T === PRESENTS ? K.length ? [`a present from ${K.slice(0, 3).join(', ')}${K.length > 3 ? ' and others' : ''}`] : [] : K.map(k => T[k][2]); }); this.W.ui.toast(L.length ? `${this.n} of ${TOTAL}. Still missing: ${L.slice(0, 3).join('; ')}${L.length > 3 ? ' and more' : ''}` : 'Nothing is missing. Not one thing', 7500); }
}
export { TOTAL, ALL as KEEPSAKES };

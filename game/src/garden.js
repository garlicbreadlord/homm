// Growing things that make you feel strange, and the table where they are turned into something. All of it is invented: the plants
// Moonpetal, Snowleaf and Frostcap exist nowhere else, and cooking is a matter of watching a color.
// Wild plants stand where they like it; picking one gives the crop and seeds, and it is back ten minutes later. Seeds go into a grow box
// (K, or the toolbox): water it now and then, rain does that by itself. Each kind has a place it likes, indoors or out. The lab table has
// three places: a flask, a tray and a press. What is in them changes color. Taken off at the right moment it gives two, too early one,
// too late none, and the flask blows up.
//   W.garden = new Garden(W, scene)   update(dt)   uses(c)   T.grow = {k, g: 0..1, w: water 0..1} of a grow box, kept with the thing
//   CROPS: what there is to grow   wild: [{k, x, y, z, yaw, s, i}]   ripe(k): how good a moment t is, for cook()
import * as THREE from 'three';
import { plantGeo, makeMat } from './greens.js';
import { saveKey, SPEC } from './maps/index.js';
import { forestAt, waterD, desertD, SIZE } from './townapi.js';
import { lotAt, roadsAt } from './town.js';
import { NAME } from './storage.js';
const { hypot, sin, cos, min, max, PI, random, abs } = Math, V3 = THREE.Vector3, SAVE = saveKey('homm-garden-1'), BACK = 600, TIME = 270, DRY = 110, X1 = new V3(1, 0, 0), UP = new V3(0, 1, 0), v1 = new V3(), q1 = new THREE.Quaternion();
// got: what the harvest is, n: least and most, in: likes a roof over it, w: how many stand in the wild, ok(f, d): where. f: woods 0..1, d: metres to water
export const CROPS = {
  weed: { n: 'Weed', got: 'weed', c: [2, 4], w: 12, ok: (f, d) => f > .12 && f < .6 && d > 6 },
  shroom: { n: 'Shroom', got: 'shrooms', c: [2, 4], in: 1, w: 16, many: 4, ok: f => f > .45 },
  moon: { n: 'Moonpetal', got: 'petal', c: [2, 4], w: 12, ok: (f, d) => d > 2 && d < 16 },
  snow: { n: 'Snowleaf', got: 'snowleaf', c: [2, 4], w: 10, ok: (f, d) => f > .2 && d > 10 },
  frost: { n: 'Frostcap', got: 'frost', c: [2, 3], in: 1, w: 10, ok: (f, d, x, z) => f < .3 && d > 20 || desertD(x, z) < 30 } };
// what the lab makes. a, b: seconds in which it is right. at: place on the table
const COOK = {
  meth: { n: 'Cook meth', need: 'frost', have: 3, a: 13, b: 16.5, at: [-.52, 1.06, .02], from: '#8d9a94', to: '#38b8ff', boom: 1, tip: 'Watch the flask. Take it off when it turns bright blue, and not a moment later' },
  lsd: { n: 'Soak LSD tabs', need: 'petal', have: 3, a: 10, b: 15, at: [0, .93, .08], from: '#c8c0a8', to: '#a24cff', tip: 'Watch the tray. Take the paper out when it turns bright violet' },
  coke: { n: 'Press coke', need: 'snowleaf', have: 4, a: 9, b: 14, at: [.52, 1.0, .02], from: '#4f7a4a', to: '#f6fbff', tip: 'Watch the press. Take it out when it turns white' } };
const dice = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0; return ((s ^ s >>> 14) >>> 0) / 4294967296; }, R = (a, b) => a + random() * (b - a), few = ([a, b]) => a + (random() * (b - a + 1) | 0);
const SPOTS = [[0, 0], [.2, .13], [-.2, .11], [.13, -.2], [-.17, -.17]], stageOf = g => g >= 1 ? 3 : g > .55 ? 2 : g > .2 ? 1 : 0, SPAN = [[0, .2], [.2, .55], [.55, 1], [1, 2]];

// The two things to build, for the toolbox and for crafting
const p = (m, c, s, at, o) => ({ k: 'box', m, c, s, p: at, snd: 'wood', hp: 40, b: .006, ...o });
export const THINGS = [
  { id: 'growbox', name: 'Grow box', tab: 'props', still: 1, make: () => ({ ps: [...[1, -1].flatMap(s => [p('wood_worn', '#a89c8a', [.9, .15, .035], [0, .078, s * .43]), p('wood_worn', '#978b7a', [.9, .15, .035], [0, .234, s * .43]), p('wood_worn', '#a09482', [.035, .15, .83], [s * .43, .078, 0]), p('wood_worn', '#a89c8a', [.035, .15, .83], [s * .43, .234, 0]), ...[1, -1].map(q => p('wood_worn', '#83786a', [.06, .33, .06], [s * .4, .165, q * .39]))]), p('dirt', '#6a4a34', [.83, .22, .83], [0, .13, 0], { snd: 'dirt', b: 0 })] }) },
  { id: 'labtable', name: 'Lab table', tab: 'props', still: 1, make: () => ({ ps: [p('metal_brushed', '#b4b8ba', [1.7, .035, .72], [0, .88, 0], { snd: 'metal' }), p('metal_painted', '#59636a', [1.6, .025, .62], [0, .3, 0], { snd: 'metal' }), ...[-1, 1].flatMap(a => [-1, 1].map(b => p('metal_painted', '#59636a', [.045, .865, .045], [a * .8, .4325, b * .31], { snd: 'metal' }))), p('painted_wood', '#a89272', [.34, .24, .3], [-.45, .435, 0], { snd: 'paper', hp: 8 }), { k: 'cyl', m: 'plastic', c: '#3a6a94', s: [.24, .34, .24], p: [.4, .485, 0], snd: 'plastic', hp: 14 }] }) }];

export class Garden {
  constructor(W, scene) {
    this.W = W; this.scene = scene; this.t = 0; this.mat = makeMat(W); this.geo = {}; this.live = new Map(); this.pool = []; this.boxes = []; this.labs = []; this.save = { n: 0, off: {} };
    try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); if (s.n > 0) this.save.n = s.n | 0; for (const k in s.off || {}) if (s.off[k] > 0) this.save.off[k] = +s.off[k]; } catch { /* storage may be blocked */ }
    this.wild = []; for (const k in CROPS) { this.shape(k, 3); this.shape(k, 'far'); } this.warm = new THREE.Mesh(this.shape('weed', 3), this.mat); this.warm.visible = false; scene.add(this.warm);
  }
  keep() { const now = Date.now(); for (const i in this.save.off) if (now > this.save.off[i]) delete this.save.off[i]; try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked */ } }
  get free() { const W = this.W; return !W.flat?.on && !W.royale?.on && !W.realm?.on; }
  get easy() { return !!this.W.creative?.on; } // creative mode: seeds without end, and everything grows in seconds
  shape(k, stage) { return this.geo[k + stage] ||= plantGeo(k, stage, k === 'weed' ? 2 : 1); }

  // ---------- in the wild: always the same places
  sow() {
    const W = this.W, r = dice(4711), L = [], H = SIZE / 2 - 45, free = (x, z) => !lotAt(x, z, 2.5) && (roadsAt(x, z)[0]?.e ?? 99) > 2 && waterD(x, z) > 1.5 && /grass|leaves|dirt/.test(W.ter.surface(x, z)) && this.trees(x, z) > 1.5;
    for (const k in CROPS) { const K = CROPS[k]; let n = 0; for (let i = 0; i < 2600 && n < K.w; i++) { const loose = i > 1500, x = (r() * 2 - 1) * H, z = (r() * 2 - 1) * H; if (!loose && !K.ok(forestAt(x, z), waterD(x, z), x, z) || L.some(o => hypot(o.x - x, o.z - z) < 14) || !free(x, z)) continue; n++; L.push({ k, x, y: W.ter.h(x, z), z, yaw: r() * 6.28, s: .88 + r() * .24, i: L.length }); } } return L;
  }

  // nothing grows where a tree would hide it
  trees(x, z) { const g = this.W.solidGrid; let d = 99; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of g?.get(((x >> 4) + i) + ',' + ((z >> 4) + j)) || []) d = min(d, hypot(t.x - x, t.z - z) - (t.tree === undefined ? 0 : 1.6)); return d; }

  // ---------- drawing: one mesh for each plant close by
  show(key, k, stage, x, y, z, yaw, s, d) {
    let m = this.live.get(key); if (!m) { m = this.pool.pop() || new THREE.Mesh(this.shape(k, 'far'), this.mat); m.layers.mask = 15; this.live.set(key, m); this.scene.add(m); m.visible = true; }
    const g = this.shape(k, d > 15 && stage === 3 ? 'far' : stage); if (m.geometry !== g) m.geometry = g; m.position.set(x, y, z); m.rotation.set(0, yaw, 0); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; m.castShadow = d < 26; m.seen = this.n;
  }
  draw(T, d) { // what stands in a grow box
    const o = T.grow; if (!o?.k) return; const K = CROPS[o.k], st = stageOf(o.g), [a, b] = SPAN[st], u = st === 3 ? 1 : (o.g - a) / (b - a), s = st === 3 ? 1 : .78 + .34 * u, sad = o.w <= 0 && o.g < 1 ? .9 : 1;
    for (let i = 0; i < (K.many || 1); i++) { v1.set(SPOTS[i][0], .24, SPOTS[i][1]).applyQuaternion(T.q).multiplyScalar(T.sc); this.show(T.gid + ':' + i, o.k, st, T.x + v1.x, T.y + v1.y, T.z + v1.z, i * 2.1 + T.gid, s * T.sc * sad, d); }
  }

  update(dt) {
    const W = this.W, P = W.drive ? W.drive.pos : W.player.p; this.mat.userData.time.value = W.t; if (this.mat.userData.wind) this.mat.userData.wind.value = .8 + (W.rain || 0) * 1.4;
    for (const l of this.labs) this.boil(l, dt); if ((this.t -= dt) > 0) return; if (!this.wild.length && W.solidGrid?.size) this.wild = this.sow(); const step = .25 - this.t; this.t = .25; this.n = (this.n || 0) + 1;
    if (this.free) for (const o of this.wild) { const d = hypot(o.x - P.x, o.z - P.z); if (d < 62 && !(this.save.off[o.i] > Date.now()) && abs(P.x) < 2000) for (let i = 0; i < (CROPS[o.k].many || 1); i++) { const x = o.x + SPOTS[i][0] * 1.3, z = o.z + SPOTS[i][1] * 1.3; this.show('w' + o.i + (i ? ':' + i : ''), o.k, 3, x, i ? W.ter.h(x, z) - .01 : o.y - .01, z, o.yaw + i * 2, o.s * (CROPS[o.k].many ? 2 - i * .2 : 1), d); } }
    this.boxes.length = 0; const labs = []; for (const T of W.creative?.things || []) {
      const id = T.it?.id; if (id !== 'growbox' && id !== 'labtable' || T.ghost || T.gone) continue; T.gid ||= ++Garden.ids; if (T.d) W.creative.pose(T); const d = hypot(T.x - P.x, T.z - P.z), whole = T.d || T.B && !this.broken(T);
      if (id === 'growbox') { if (!whole) { T.grow = null; continue; } this.boxes.push(T); this.age(T, step); if (d < 62) this.draw(T, d); } else if (whole && T.B && d < 40) labs.push(this.labs.find(l => l.T === T) || this.setUp(T));
    }
    for (const l of this.labs) if (!labs.includes(l)) this.pack(l); this.labs = labs; for (const [k, m] of this.live) if (m.seen !== this.n) { this.scene.remove(m); this.live.delete(k); this.pool.push(m); }
  }
  broken(T) { let n = 0; for (let i = 0; i < T.B.n; i++) n += !!T.B.isDead(i); return n > T.B.n * .3; }
  roof(T) { return !!this.W.phys.ray(new V3(T.x, T.y + 1.6 * T.sc, T.z), UP, 14, null); }
  age(T, dt) {
    const o = T.grow; if (!o?.k || o.g >= 1) return; const W = this.W, K = CROPS[o.k]; if (!((T.rt = (T.rt || 0) - dt) > 0)) { T.rt = 6; T.under = this.roof(T); } if (this.easy) { o.w = 1; o.g = min(1, o.g + dt / 14); } else { if (W.rain > .3 && !T.under) o.w = 1; if (o.w <= 0) return; o.w = max(0, o.w - dt / DRY); o.g = min(1, o.g + dt / TIME * (!!T.under === !!K.in ? 1.35 : .75)); }
    if (o.g >= 1) W.log.push(['ripe', o.k]);
  }

  // ---------- what E does
  give(id, n) { this.W.store.add(id, n); return NAME(id) + (n > 1 ? ' ×' + n : ''); }
  reap(k, at, extra) {
    const W = this.W, K = CROPS[k], got = [this.give(K.got, few(K.c)), this.give('seed_' + k, extra ?? 1 + (random() < .5))]; this.save.n++; this.keep(); W.sfx.play(k === 'frost' ? 'mg_ice_break' : 'branch_snap', { p: at, v: .45, rate: 1.4 }); W.sfx.play('bush_brush', { p: at, v: .9 }); W.sfxRaw.play('pickup', {}); W.fx.dust(at, 3, .25, [.24, .18, .1], .5); W.ui.toast(got.join(', '), 3400); W.store.list(5); W.log.push(['harvest', k]);
    if (!this.told) { this.told = 1; W.ui.tip?.('garden', [['K', 'build a grow box or a lab table'], ['O', 'your stash']]); }
  }
  uses(c) {
    const W = this.W, P = W.player.p; if (this.free) for (const o of this.wild) if (hypot(o.x - P.x, o.z - P.z) < 2.6 && this.live.has('w' + o.i)) c({ x: o.x, y: o.y + (/shroom|frost/.test(o.k) ? .1 : .5), z: o.z }, 'Pick ' + this.word(o.k), () => { if (this.save.off[o.i] > Date.now()) return; this.save.off[o.i] = Date.now() + BACK * 1000; this.reap(o.k, new V3(o.x, o.y + .3, o.z)); this.t = 0; }, .5, -.1);
    for (const T of this.boxes) {
      if (hypot(T.x - P.x, T.z - P.z) > 2.8 || abs(T.y - P.y) > 2.4) continue; const at = (x, y, z) => v1.set(x, y, z).applyQuaternion(T.q).multiplyScalar(T.sc).add(T).clone(), o = T.grow, m = at(0, .36, 0);
      if (!o?.k) { const L = Object.keys(CROPS).filter(k => this.easy || W.store.pocket.get('seed_' + k)); if (!L.length) c(m, 'Empty. It needs seeds, from wild plants', () => W.sfxRaw.play('ui_deny', { v: .4 }), .45); const turn = (T.pick || 0) % max(1, L.length); if (L.length) { c(m, 'Plant ' + this.word(L[turn]) + (L.length > 1 ? ' (look at the edge for others)' : ''), () => this.plant(T, L[turn]), .3); if (L.length > 1) for (const [x, z] of [[0, .43], [0, -.43], [.43, 0], [-.43, 0]]) c(at(x, .3, z), 'Other seeds: ' + this.word(L[(turn + 1) % L.length]), () => { T.pick = turn + 1; W.sfxRaw.play('ui_tick', {}); }, .17, -.12); } }
      else if (o.g >= 1) c(m, 'Harvest ' + this.word(o.k), () => { T.grow = null; this.reap(o.k, at(0, .5, 0), 1 + (random() < .4)); this.t = 0; }, .5, -.1);
      else if (o.w < .6) c(m, o.w > 0 ? 'Water it' : 'Water it, it is dry', () => { o.w = 1; W.sfx.play('splash_s', { p: at(0, .3, 0), v: .5, rate: 1.3 }); W.sfx.play('tap', { p: at(0, .3, 0), v: .4 }); for (let i = 0; i < 10; i++) W.fx.p(at(R(-.3, .3), .8, R(-.3, .3)), { x: 0, y: -1, z: 0 }, { size: .03, grow: 1, life: .35, col: [.6, .7, .8], a: .6, g: 9 }); }, .5, -.1);
      else c(m, `${CROPS[o.k].n}, ${Math.round(o.g * 100)}% grown${!!T.under === !!CROPS[o.k].in ? '' : CROPS[o.k].in ? '. It would like a roof' : '. It would like the sun'}`, () => W.sfx.play('bush_brush', { p: at(0, .5, 0), v: .5 }), .45);
    }
    for (const l of this.labs) { const T = l.T; if (hypot(T.x - P.x, T.z - P.z) > 3) continue; for (const k in COOK) { const K = COOK[k], b = l.on[k], x = this.at(T, K.at); if (b) c(x, 'Take it off', () => this.off(l, k), .26, -.2); else { const n = W.store.pocket.get(K.need) || 0, ok = this.easy || n >= K.have; c(x, ok ? K.n : `${K.n}: ${NAME(K.need).toLowerCase()} ${n}/${K.have}`, () => ok ? this.cook(l, k) : W.sfxRaw.play('ui_deny', { v: .4 }), .26); } } }
  }
  word(k) { return CROPS[k].n.toLowerCase() + (k === 'shroom' ? 's' : ''); }
  plant(T, k) { const W = this.W; if (!this.easy) { if (!W.store.pocket.get('seed_' + k)) return; W.store.add('seed_' + k, -1); } T.grow = { k, g: .01, w: .75 }; const p = new V3(T.x, T.y + .3, T.z); W.sfx.play('dust_fall', { p, v: .8 }); W.sfx.play('rustle', { p, v: .4 }); W.fx.dust(p, 3, .2, [.2, .14, .09], .4); W.log.push(['plant', k]); this.t = 0; }

  // ---------- the lab
  at(T, a) { return new V3(...a).applyQuaternion(T.q).multiplyScalar(T.sc).add(T); }
  glass() { return this.gl ||= this.W.patch(new THREE.MeshStandardMaterial({ color: '#cfe4ea', roughness: .06, metalness: .1, transparent: true, opacity: .24, side: THREE.DoubleSide, depthWrite: false }), {}); }
  setUp(T) {
    const W = this.W, g = new THREE.Group(), std = (color, o = {}) => W.patch(new THREE.MeshStandardMaterial({ color, roughness: .5, ...o }), {}), steel = this.steel ||= std('#a9adaf', { roughness: .32, metalness: .75 }), dark = this.dark ||= std('#25282a'), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = m !== this.gl; o.receiveShadow = true; o.layers.mask = 15; g.add(o); return o; }, l = { T, g, on: {}, m: {} }, cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n), liquid = k => l.m[k] = std(COOK[k].from, { roughness: .15, emissive: '#000000' });
    const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36);
    // the flask on its burner, with a bent pipe into a jar
    add(cyl(.055, .065, .03), dark, -.52, .915, .02); add(cyl(.014, .014, .07), steel, -.52, .955, .02); const ring = add(new THREE.TorusGeometry(.06, .005, 8, 28).rotateX(PI / 2), steel, -.52, 1.005, .02); for (let i = 0; i < 3; i++) { const a = i * 2.09; add(cyl(.0045, .0045, .112, 8), steel, -.52 + sin(a) * .064, .951, .02 + cos(a) * .064); }
    add(lathe([[0, 0], [.05, .004], [.082, .035], [.09, .075], [.074, .118], [.03, .15], [.022, .165], [.022, .235], [.027, .24]]), this.glass(), -.52, 1.005, .02).renderOrder = 3; l.fl = add(lathe([[0, .006], [.047, .009], [.077, .038], [.084, .074], [.083, .08], [0, .08]]), liquid('meth'), -.52, 1.005, .02);
    const pipe = new THREE.CatmullRomCurve3([[-.52, 1.23, .02], [-.52, 1.31, .02], [-.46, 1.35, .02], [-.36, 1.3, .02], [-.31, 1.12, .02], [-.31, 1.03, .02]].map(a => new V3(...a))); add(new THREE.TubeGeometry(pipe, 32, .008, 8), this.glass(), 0, 0, 0).renderOrder = 3; add(cyl(.023, .019, .03), dark, -.52, 1.235, .02); add(lathe([[0, 0], [.05, 0], [.052, .11], [.042, .125], [.042, .14]]), this.glass(), -.31, .9, .02).renderOrder = 3; add(cyl(.047, .047, .03), l.m.meth, -.31, .92, .02);
    // the tray with a sheet of paper in it
    add(new THREE.BoxGeometry(.34, .008, .26), dark, 0, .902, .08); for (const [w, d, x, z] of [[.34, .008, 0, .13], [.34, .008, 0, -.13], [.008, .26, .17, 0], [.008, .26, -.17, 0]]) add(new THREE.BoxGeometry(w, .032, d), dark, x, .914, .08 + z); add(new THREE.BoxGeometry(.32, .004, .24), liquid('lsd'), 0, .916, .08); add(new THREE.BoxGeometry(.2, .002, .16), l.m.lsd, .01, .921, .08).rotation.y = .06; for (let i = 0; i < 4; i++) { const h = .06 + i * .012; add(cyl(.017, .017, h), this.glass(), -.1 + i * .062, .9 + h / 2, -.19).renderOrder = 3; add(cyl(.014, .014, h * .55), std(['#7a4cc8', '#c84c8a', '#4c8ac8', '#c8a24c'][i], { roughness: .2 }), -.1 + i * .062, .9 + h * .3, -.19); }
    // the press: two posts, a screw and a plate
    add(new THREE.BoxGeometry(.24, .03, .2), dark, .52, .915, .02); for (const s of [-1, 1]) add(cyl(.011, .011, .3), steel, .52 + s * .095, 1.06, .02); add(new THREE.BoxGeometry(.24, .035, .06), dark, .52, 1.215, .02); l.pl = new THREE.Group(); g.add(l.pl); const mv = (geo, m, y) => { const o = add(geo, m, .52, y, .02); l.pl.add(o); return o; }; mv(cyl(.012, .012, .28, 12), steel, 1.2); mv(cyl(.066, .066, .02), steel, 1.06); mv(cyl(.006, .006, .2, 8).rotateZ(PI / 2), steel, 1.33); l.cake = add(cyl(.06, .062, .05), liquid('coke'), .52, .955, .02);
    g.position.set(T.x, T.y, T.z); g.quaternion.copy(T.q); g.scale.setScalar(T.sc); this.scene.add(g); return l;
  }
  pack(l) { for (const k in l.on) l.on[k].lp?.stop(.2); l.on = {}; this.scene.remove(l.g); l.g.traverse(o => o.geometry?.dispose()); for (const k in l.m) l.m[k].dispose(); }
  cook(l, k) { const W = this.W, K = COOK[k]; if (l.on[k]) return; if (!this.easy) { if ((W.store.pocket.get(K.need) || 0) < K.have) return; W.store.add(K.need, -K.have); } const p = this.at(l.T, K.at); l.on[k] = { t: 0, lp: W.sfxRaw?.loop?.(k === 'meth' ? 'fire' : 'creek', { p: [p.x, p.y, p.z], v: .12, rate: 1.5 }) }; W.sfx.play(k === 'meth' ? 'stove_click' : k === 'lsd' ? 'splash_s' : 'lever', { p, v: .7 }); (this.tips ||= {})[k] ||= W.ui.toast(K.tip, 6000) || 1; W.log.push(['cook', k]); }
  // 0 too early, 1 right, 2 too late
  ripe(k, t) { return t < COOK[k].a ? 0 : t <= COOK[k].b ? 1 : 2; }
  off(l, k) {
    const W = this.W, o = l.on[k]; if (!o) return; const r = this.ripe(k, o.t), p = this.at(l.T, COOK[k].at); o.lp?.stop(.2); delete l.on[k]; W.sfx.play('bottle_clink', { p, v: .8 }); W.log.push(['cooked', k, r]);
    if (r === 0 && o.t < COOK[k].a * .55) { W.ui.toast('Far too early. That is nothing yet', 3200); return; } const n = r === 1 ? 2 : r === 0 ? 1 : 0; if (!n) { W.ui.toast('Too late. That goes in the bin', 3200); return; } W.sfxRaw.play('pickup', {}); W.ui.toast(this.give(k, n) + (r === 1 ? '. Perfect' : '. A little early, half of it is lost'), 3800); W.store.list(5);
  }
  boil(l, dt) {
    const W = this.W; for (const k in COOK) { const K = COOK[k], o = l.on[k], m = l.m[k]; if (!o) { if (!m.idle) { m.idle = 1; m.color.set(K.from); m.emissive.setScalar(0); if (k === 'coke') l.pl.position.y = 0; } continue; } m.idle = 0; o.t += dt; const u = min(1, o.t / K.a), late = max(0, (o.t - K.b) / 4), ok = o.t >= K.a && o.t <= K.b;
      m.color.set(K.from).lerp(C1.set(K.to), u ** 2.6 * .85 + (ok ? .15 : 0)).lerp(C1.set('#2a1408'), min(1, late * 1.6)); m.emissive.set(K.to).multiplyScalar(ok ? .5 : 0); if (k === 'coke') l.pl.position.y = -.075 * min(1, o.t / 3); o.lp?.set?.({ v: .12 + .16 * u, rate: 1.2 + u * .8 }); if (ok && !o.rang) { o.rang = 1; W.sfx.play('bottle_clink', { p: this.at(l.T, K.at), v: .35, rate: 1.6 }); }
      if ((o.s = (o.s || 0) - dt) < 0) { o.s = K.boom ? .16 : .4; const p = this.at(l.T, K.at); if (k !== 'coke') W.fx.puff(p.add(v1.set(R(-.02, .02), K.boom ? .2 : .03, R(-.02, .02))), { x: R(-.05, .05), y: R(.2, .4), z: R(-.05, .05) }, { size: .035 + late * .1, grow: 3, life: 1.3, a: .1 + late * .5, tone: late > .2 ? .2 : .8 }); }
      if (o.t > K.b + 4) { o.lp?.stop(.1); delete l.on[k]; if (K.boom) { const p = this.at(l.T, K.at); W.log.push(['lab', 'boom']); W.des.blast(p, 2.6, .5); W.fuel?.ignite(p, { s: .6, life: 5 }); W.ui.toast('It wanted to come off the flame', 3400); return; } W.ui.toast('Too late. It is ruined', 3000); W.log.push(['cooked', k, 2]); } }
  }
  reset() { for (const l of this.labs) this.pack(l); this.labs = []; }
}
Garden.ids = 0; const C1 = new THREE.Color();

// Worlds of one's own, survival or creative, each with its own save. A world is one map plus everything that was done to it: where
// the player stood, what they carry, the broken walls, felled trees, parked cars, and whatever was built. Free play, the story and the
// battle royale know nothing of them.
// index.html reads which world is open (homm-world) before app.js loads and leaves it in __WORLD; opening another one, or going back to
// the rest of the game, loads the page again. What other files keep between visits gets the world's id through saveKey (maps/index.js).
//   W.worlds = new Worlds(W, {addCar, setWorld, teleport})   before the stream raises anything: damage has to be there first
//   grown()  once the trees stand   begin()  once everything exists   enter()  the player goes in   update(dt)   keep()
import * as THREE from 'three';
import { WORLD } from './maps/index.js';
const LIST = 'homm-worlds', OPEN = 'homm-world', GO = 'homm-go', blob = id => 'homm-w-' + id, { round, min, max, hypot, atan2 } = Math, ROOM = 1500, CARS = 80;
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const drop = k => { try { localStorage.removeItem(k); } catch { /* storage may be blocked */ } };
const r2 = v => round(v * 100) / 100, r3 = v => round(v * 1000) / 1000, nums = l => Array.isArray(l) && l.every(Number.isFinite);
// which pieces of a building are gone, eight to a character code, as text
const pack = a => { let s = ''; for (let i = 0; i < a.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (a[i + k]) b |= 1 << k; s += String.fromCharCode(b); } return a.length + ':' + btoa(s); };
const unpack = t => { const i = t.indexOf(':'), n = +t.slice(0, i), s = atob(t.slice(i + 1)), a = new Uint8Array(n); for (let k = 0; k < n; k++) a[k] = s.charCodeAt(k >> 3) >> (k & 7) & 1; return a; };

// ---------- the list, for the menu
export const worldList = () => { const l = get(LIST, []); return Array.isArray(l) ? l.filter(w => w && typeof w.id === 'string') : []; };
const store = l => put(LIST, JSON.stringify(l));
export function makeWorld(name, mode, map) {
  const l = worldList(), w = { id: Date.now().toString(36) + (Math.random() * 1296 | 0).toString(36), name: free(name || (mode === 'creative' ? 'Creative world' : 'Survival world'), l), mode, map, made: Date.now(), played: 0 };
  return store([w, ...l]) ? w : null;
}
// two worlds never have the same name
const free = (name, l) => { let n = name, i = 2; while (l.some(w => w.name === n)) n = name + ' ' + i++; return n; };
export function renameWorld(id, name) { const l = worldList(), w = l.find(w => w.id === id); if (!w || !name || w.name === name) return; w.name = free(name, l.filter(q => q !== w)); store(l); if (WORLD?.id === id) WORLD.name = w.name; }
export function deleteWorld(id) {
  store(worldList().filter(w => w.id !== id)); drop(blob(id));
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k?.endsWith('#' + id)) localStorage.removeItem(k); } } catch { /* storage may be blocked */ }
}
// Loads the page with a world open, or with none, and says what to start once it is there. False where nothing can be kept
export function go(id, what) { if (id ? !put(OPEN, id) : (drop(OPEN), false)) return false; put(GO, JSON.stringify(what)); location.reload(); return true; }
// What was picked before the page loaded, once
export const waiting = () => { const g = get(GO, null); drop(GO); return g; };

export class Worlds {
  constructor(W, api) {
    this.W = W; this.api = api; this.id = WORLD.id; this.survival = WORLD.mode !== 'creative'; this.t = 0; this.in = 0; this.loose = []; const s = this.s = get(blob(this.id), {}) || {};
    const S = W.stream; this.town = S.lots.length; this.cars0 = null;
    for (const [i, d] of Object.entries(s.lots || {})) { // a building of the town
      const L = S.lots[i]; if (!L || d.k !== L.plan) continue; const v = L.sv; if (d.g) v.dead = unpack(d.g); Object.assign(v.doors, d.d); Object.assign(v.lt, d.l); if (d.b) v.box = d.b; if (d.t) v.tank = 1;
      if (v.dead) { v.v = 1; L.pend = 1; const n = max(-1, ...Object.keys(v.doors).map(Number)); S.w.postMessage({ t: 'mesh', id: L.i, key: L.plan, v: 1, dead: v.dead, doors: Array.from({ length: n + 1 }, (_, k) => (v.doors[k] ? 1 : 0)) }); }
    }
    for (const [i, d] of Object.entries(s.props || {})) { const p = S.props[i]; if (!p) continue; if (d.g) p.dead = unpack(d.g); if (d.b) p.box = d.b; if (d.h) S.hurtProp(p); }
  }
  // the letters on what is gone go too
  signs() { const S = this.W.stream, X = this.W.signs; for (const L of S.lots) if (L.sv.dead) for (const [i] of L.hd.sg) if (L.sv.dead[i]) X.show('L' + L.i + ':' + i, false); for (const p of S.props) if (p.dead) for (const [i] of p.sh?.sg || []) if (p.dead[i]) X.show('P' + p.i + ':' + i, false); }
  grown() {
    const W = this.W, cut = new Set((this.s.trees || []).filter(i => W.scat.T.list[i])); if (!cut.size) return; for (const a of W.solidGrid.values()) for (let i = a.length; i--;) if (cut.has(a[i].tree)) a.splice(i, 1); for (const i of cut) W.scat.remove(i);
  }
  begin() {
    const W = this.W, s = this.s, F = W.fleet; this.signs(); this.cars0 = F.recs.filter(r => !r.man).map(r => ({ r, x: r.x, z: r.z })); // the cars of the town as they are at the start
    const off = new Set(s.gone || []); for (const [i, x, y, z, a, b, c, d] of s.moved || []) { const r = this.cars0[i]?.r; if (r && !r.v && nums([x, y, z, a, b, c, d])) Object.assign(r, { x, y: y + .06, z, q: { x: a, y: b, z: c, w: d }, bl: 0 }); }
    for (const i of off) { const r = this.cars0[i]?.r; if (r) F.remove(r); }
    for (const c of s.cars || []) if (Array.isArray(c) && F.kinds[c[0]] && nums(c.slice(2, 6))) this.car(c);
    this.build((s.things || []).filter(o => !this.alive(o)));
  }
  car([kind, hex, x, y, z, yaw]) { const W = this.W, v = this.api.addCar(kind, hex, x, z, yaw, y + .08); if (v) v.rec.kept = 1; return v; }
  // people and creatures set down by hand come when the player does: until then the title screen's camera has the town
  alive(o) { const it = this.W.creative.items.find(i => i.id === o.i); return !!(it?.person || it?.creature); }
  build(list) {
    const W = this.W, C = W.creative; for (const o of list) {
      if (!nums(o.p) || o.p.length !== 8) continue; const it = o.i ? C.items.find(i => i.id === o.i) : null; if (o.i && !it) continue; const [x, y, z, a, b, c, d, sc] = o.p;
      try { const T = it ? C.fresh(it) : { it: null, name: o.n || 'Thing', ps: o.ps, lights: o.li || [], use: o.us || [], doors: [], q: new THREE.Quaternion() }; if (!it) T.bb = C.size(T.ps); Object.assign(T, { x, y, z, sc }); T.q.set(a, b, c, d).normalize(); if (o.b) T.box = o.b; if (o.g?.k) T.grow = { k: o.g.k, g: +o.g.g || 0, w: +o.g.w || 0 }; C.build(T); if (o.l && T.ps) this.loose.push(T); } catch (e) { console.warn('worlds', e); }
    }
    C.undo.length = 0;
  }

  // ---------- going in
  slots() { return this.s.slots || (this.survival ? ['hands'] : ['hands', 'hammer', 'axe', 'crowbar', 'pistol', 'shotgun', 'sport', 'crate']); }
  enter() {
    const W = this.W, s = this.s, u = W.ui, P = W.player, by = id => W.items.find(i => i.id === id) || null; this.in = 1; this.t = 0;
    u.limited = this.survival; const p = s.p; if (nums(p) && p.length === 5) { this.api.teleport(p[0], p[2], p[3], p[1]); P.pitch = p[4]; } else { const q = W.town.spawn; this.api.teleport(q.x, q.z, q.yaw, q.y); }
    if (!this.once) { // once for each load: what is carried stays in memory after that
      this.once = 1; W.am = {}; for (const [k, a] of Object.entries(s.am || {})) if (nums([a?.[0], a?.[1]])) W.am[k] = { c: a[0], s: a[1] }; W.bat = s.bat ?? 1; P.hp = s.hp > 0 ? min(1, s.hp) : 1; u.slots = Array.from({ length: 9 }, (_, i) => by(this.slots()[i])); u.sel = s.sel | 0;
      u.world.passing = s.sky?.passing ?? this.survival; for (const [k, v] of [['time', s.sky?.time || 'day'], ['weather', s.sky?.weather || 'clear'], ['fog', +s.sky?.fog || 0]]) { u.world[k] = v; this.api.setWorld(k, v); } u.syncControls?.();
    } else if (s.hp > 0) P.hp = s.hp;
    if (!this.lives) { this.lives = 1; this.build((s.things || []).filter(o => this.alive(o))); } W.creative.setMode(this.survival ? 'survival' : s.mode === 'survival' ? 'survival' : 'creative', 1); if (s.fly && W.creative.on) W.creative.toggleFly(true); u.drawSlots(); u.selectSlot(u.sel, true);
    if (!s.t) u.card(WORLD.name, this.survival ? 'Survival' : 'Creative', 4200);
    this.keep();
  }
  leave() { if (!this.in) return; this.keep(); this.in = 0; this.W.ui.limited = false; }
  // Commands that would make survival pointless. True when the line may run
  allows(cmd) { return !this.survival || /^(help|pos|view|face|people)$/.test(cmd); }

  // ---------- keeping it
  update(dt) {
    if (!this.in) return; const W = this.W; if (this.loose.length) { const P = W.player.p; for (let i = this.loose.length; i--;) { const T = this.loose[i]; if (T.gone || !T.B) this.loose.splice(i, 1); else if (hypot(T.x - P.x, T.z - P.z) < 25) { this.loose.splice(i, 1); W.creative.free(T, 1); return; } } } // these fall only where there is ground under them
    if ((this.t += dt) > 20) { this.t = 0; this.keep(); }
  }
  broken() {
    const S = this.W.stream, lots = {}, props = {}, full = o => o && Object.keys(o).length ? o : undefined;
    for (let i = 0; i < this.town; i++) { const L = S.lots[i]; if (!L || L.off) continue; const v = L.sv, g = L.B?.dead || v.dead, d = { d: full(v.doors), l: full(v.lt), b: full(v.box), t: v.tank ? 1 : undefined }; if (g?.some(q => q)) d.g = pack(g); if (Object.values(d).some(q => q !== undefined)) lots[i] = { k: L.plan, ...d }; }
    for (const p of S.props) { const g = p.B?.dead || p.dead, d = {}; if (typeof p.i !== 'number') continue; if (g?.some(q => q)) d.g = pack(g); if (p.hurt) d.h = 1; if (full(p.box)) d.b = p.box; if (Object.keys(d).length) props[p.i] = d; }
    return { lots, props };
  }
  parked() {
    const F = this.W.fleet, at = r => { const p = r.v?.pos || r, q = r.v?.q || r.q; return { p, q }; }, mine = new Set(this.cars0.map(c => c.r)), moved = [], gone = [], cars = [], own = r => !r.wreck && ((r.v || r.v0)?.wreck || (r.v || r.v0)?.flat);
    this.cars0.forEach(({ r, x, z }, i) => { if (/^waymo$/.test(r.kind)) return; if (!F.recs.includes(r) && !r.hid || own(r)) return gone.push(i); const { p, q } = at(r); if (q && hypot(p.x - x, p.z - z) > .6) moved.push([i, r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w)]); }); // a burnt out wreck is towed away
    const f = new THREE.Vector3(), t = new THREE.Quaternion(); for (const r of F.recs) { if (mine.has(r) || r.man || own(r) || r.kind === 'waymo' || cars.length >= CARS) continue; const { p, q } = at(r); let yaw = r.yaw || 0; if (q) { f.set(0, 0, -1).applyQuaternion(t.set(q.x, q.y, q.z, q.w)); yaw = atan2(-f.x, -f.z); } cars.push([r.kind, r.hex || null, r2(p.x), r2(p.y), r2(p.z), r2(yaw)]); }
    return { moved, gone, cars };
  }
  things() {
    const C = this.W.creative, L = []; for (const T of C.things) {
      if (L.length >= ROOM) break; if (T.gone || T.ghost || T.nid || T.v || T.car || !T.it?.id && !T.ps) continue; if (T.ps && !T.B && !T.d) continue; if (T.B) { let n = 0; for (let i = 0; i < T.B.n; i++) n += !!T.B.isDead(i); if (n > T.B.n / 2) continue; } if (T.o && (T.o.dead || T.o.gone)) continue;
      C.pose(T); const w = T.o?.pos || T, o = { p: [r3(w.x), r3(T.o ? T.y : w.y), r3(w.z), ...['x', 'y', 'z', 'w'].map(k => r3(T.q[k])), r3(T.sc)] }; if (!nums(o.p)) continue;
      if (T.it?.id && T.it.id !== 'copy' && C.items.some(i => i.id === T.it.id)) o.i = T.it.id; else if (T.ps) { o.n = T.name; o.ps = T.ps; if (T.lights?.length) o.li = T.lights; if (T.use?.length) o.us = T.use; } else continue;
      if (T.d || this.loose.includes(T)) o.l = 1; if (T.box) o.b = T.box; if (T.grow) o.g = { k: T.grow.k, g: r3(T.grow.g), w: r2(T.grow.w) }; L.push(o);
    } return L;
  }
  keep() {
    const W = this.W, u = W.ui, C = W.creative, P = W.player, st = W.store; if (!this.in || W.realm?.on || W.flat?.on || !W.ready) return; const c = W.metro?.below ? W.metro.home() : W.drive?.pos || P.p, y = max(c.y ?? -99, W.ter.h(c.x, c.z)); // the other side of an arch is not a place to come back to
    this.s = { t: Date.now(), p: [r2(c.x), r2(y), r2(c.z), r2(P.yaw), r2(P.pitch)], hp: r2(P.hp), mode: C.on ? 'creative' : C.spec ? C.back || 'creative' : 'survival', fly: C.flying ? 1 : 0, slots: u.slots.map(i => (i && i.id !== 'copy' ? i.id : null)), sel: u.sel, am: Object.fromEntries(Object.entries(W.am).map(([k, a]) => [k, [a.c, a.s]])), bat: r2(W.bat),
      sky: { time: W.time, weather: u.world.weather, fog: u.world.fog, passing: u.world.passing }, ...this.broken(), trees: [...W.scat.gone], ...this.parked(), things: this.things() };
    const l = worldList(), w = l.find(w => w.id === this.id); if (!w) return; const ok = put(blob(this.id), JSON.stringify(this.s)); W.home?.keepPurse(); w.played = Date.now(); store(l);
    if (!ok && !this.full) { this.full = 1; u.toast('This world could not be saved: the space for saves is full. Delete a world you no longer need', 8000); } if (ok) this.full = 0; return ok;
  }
}

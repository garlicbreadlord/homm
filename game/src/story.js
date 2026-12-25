// The Other Town: a story in six chapters played in the same town as free play. A chapter is a list of steps; each step says
// what to do, puts its people, things and creatures in place, and knows when it is over. Falling starts the step again.
import * as THREE from 'three';
import { roadsAt } from './town.js';
import { BIT } from './body.js';
const SAVE = 'homm-story-1', V3 = THREE.Vector3, { hypot, sin, cos, atan2, PI } = Math;

// places by name: x, z and which way a person there faces the street
const AT = {
  home: [-187.4, -133.8, 0], spawn: [-191.6, -132.6, -1.5], diner: [50.4, 9.1, -3.1], lagoon: [37.1, 403.3, -2.9], police: [37.2, -103.2, 0],
  hall: [0.1, -102.9, 0], church: [-70, -79.5, 1.6], grocery: [-40.5, 6.5, 3.1], library: [-37, -103.6, 0], main: [-194, -8.2],
};
export const CHAPTERS = ['An empty bed', 'Still water', 'What came through', 'The other town', 'Wren', 'Shut the door'];
const bits = (...n) => n.reduce((a, k) => a | (BIT[k] || 0), 0);
export const LOOK = {
  Mae: { who: 3, sex: 'woman', old: true, skin: '#e8b596', hair: '#c9c6c0', top: '#b8574a', bottom: '#2a2a2c', pattern: 0, heavy: .35, tall: .92, bits: bits('head7', 'bob', 'skirt', 'blouse', 'glasses') },
  Hale: { work: 'police', who: 5, sex: 'man', old: false, skin: '#87543a', hair: '#17120f', top: '#5f7fa3', bottom: '#1f2530', hat: '#24314a', shoe: '#1a1a1c', pattern: 0, tall: 1.03, heavy: .25, bits: bits('head1', 'beard', 'cap', 'shirt', 'trousers') },
  Wren: { who: 7, sex: 'woman', old: false, skin: '#d9a07e', hair: '#2a1c14', top: '#e9e6de', outer: '#d9a441', bottom: '#3a4a68', shoe: '#5a3b22', pattern: 0, tall: .95, heavy: 0, bits: bits('head6', 'bob', 'jacket', 'trousers') },
};

// A free place for a car at the side of the road by x, z
export function kerbSide(W, px, pz) {
  const o = roadsAt(px, pz)[0]; let x = px + 6, z = pz + 2, yaw = 0; if (o?.x === undefined) return { x, z, yaw }; const dx = px - o.x, dz = pz - o.z, l = hypot(dx, dz) || 1, X = o.x + dx / l * 1.6, Z = o.z + dz / l * 1.6; yaw = atan2(dx, dz) + PI / 2;
  for (const t of [0, 5, -5, 10, -10, 15, -15, 20, -20]) { x = X + dz / l * t; z = Z - dx / l * t; if (!W.fleet.recs.some(r => { const p = r.v?.pos || r; return hypot(p.x - x, p.z - z) < 6.2; })) break; } return { x, z, yaw };
}

export class Story {
  constructor(W, scene, api) {
    this.W = W; this.scene = scene; this.api = api; this.on = false; this.things = []; this.folk = {}; this.foes = []; this.lines = null; this.t = 0;
    this.save = { at: 0, open: 1, done: false };
    try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); if (s.open >= 1 && s.open <= 6) this.save = { at: Math.min(5, s.at | 0), open: s.open | 0, done: !!s.done }; } catch { /* storage may be blocked */ }
    document.addEventListener('mousedown', e => { if (this.on && (this.lines || this.reading) && e.button === 0) this.next(); });
    const de = W.des, bl = de.blast.bind(de); de.blast = (p, r, k = 1) => { const q = p.clone?.() || p; bl(p, r, k); if (this.on) for (const t of [...this.things]) if (t.hp > 0) { const d = hypot(t.x - q.x, t.y + 1 - q.y, t.z - q.z); if (d < r * 1.3) this.hurtStone(t, 230 * k * (1.2 - d / (r * 1.3)), t.g.position.clone().setY(t.y + 1)); } };
    this.show();
  }
  show() { this.W.ui.setStory({ chapters: CHAPTERS, ...this.save }); }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked */ } this.show(); }

  // ---------- starting and leaving
  async start(ch = 0) {
    const W = this.W, u = W.ui; if (this.on) this.stop();
    this.on = true; u.limited = true; u.keep = u.slots; this.am0 = W.am; W.am = {}; this.pocket0 = new Map(W.store.pocket); this.bat0 = W.bat; W.creative?.setMode?.('survival'); W.god = false;
    W.creatures.set(true); W.creatures.max = 0; W.creatures.clear(); W.creatures.preload(['hound', 'walker', 'weaver', 'dragger', 'warden']);
    await this.chapter(ch);
  }
  stop() {
    if (!this.on) return; const W = this.W, u = W.ui; this.on = false; this.run = (this.run || 0) + 1; this.clearAll(); this.step = this.steps = this.lines = this.reading = null; u.limited = false; u.over = null; u.setTalk(); u.setPaper(); u.setGoal(null);
    W.creatures.max = null; W.creatures.clear(); if (u.settings.creatures === false) W.creatures.set(false); for (const r of W.realm.rifts) r.shut = 0; if (W.realm.on) W.realm.die();
    W.am = this.am0; W.store.pocket = this.pocket0; W.bat = this.bat0; if (u.keep) { u.slots = u.keep; u.keep = null; u.selectSlot(0, true); } W.map.mark = null; W.torch = false;
    this.api.setWorld('time', u.world.time); this.api.setWorld('weather', u.world.weather); this.api.setWorld('fog', u.world.fog);
  }
  clearAll() { this.clearThings(); for (const k in this.folk) this.gone(k); this.clearFoes(); if (this.car) { try { this.W.drive === this.car.v && this.api.exitCar(); this.W.fleet.remove(this.car); } catch { /* already gone */ } this.car = null; } }
  // Everything a chapter needs, whether it is reached by playing or picked in the menu
  async chapter(i) {
    const W = this.W, id = this.run = (this.run || 0) + 1, C = this.script()[i]; this.ch = i; this.save.at = i; this.save.open = Math.max(this.save.open, i + 1); this.keep(); this.step = this.steps = this.lines = this.reading = null; W.ui.setTalk(); W.ui.setPaper(); // nothing of the last chapter goes on while the next one loads
    W.ui.setGoal(null); W.ui.card('Chapter ' + (i + 1), CHAPTERS[i]); this.play('rift_open', .25); this.clearAll();
    if (W.drive) this.api.exitCar(); if (W.realm.on && !C.realm) W.realm.die(); for (const r of W.realm.rifts) r.shut = 1; // a step opens the arch it needs. On the other side they stay shut too, or the story would go on in the wrong town
    for (const [k, v] of Object.entries(C.world || {})) this.api.setWorld(k, v);
    const [x, z, yaw] = C.start; this.api.teleport(x, z, yaw); W.player.hp = 1; this.loadout(C.kit);
    if (C.realm && !W.realm.on) { await W.realm.go(true); for (let n = 0; n < 200 && !W.realm.on && this.run === id; n++) await new Promise(r => setTimeout(r, 50)); if (this.run !== id) return; this.api.teleport(x, z, yaw); }
    if (this.run !== id) return; this.steps = C.steps; this.enter(0);
  }
  loadout(kit) {
    const W = this.W, u = W.ui; u.slots = Array(9).fill(null); W.am = {}; let n = 0;
    for (const [id, c, s] of [['hands'], ...kit]) { const it = W.items.find(q => q.id === id); if (!it) continue; u.slots[n++] = it; if (c != null) W.am[id] = { c, s }; }
    W.bat = 1; W.store.pocket = new Map([['battery', 2], ['bandage', 1]]); u.selectSlot(n > 1 ? n - 1 : 0, true);
  }
  give(id, c, s) {
    const W = this.W, u = W.ui, it = W.items.find(q => q.id === id), had = u.slots.findIndex(q => q?.id === id); this.play('pickup', 1);
    if (had >= 0) { const a = W.am[id]; if (a && s) { a.s += s + (c || 0); u.selectSlot(had, true); } return; }
    if (c != null) W.am[id] = { c, s }; const i = u.slots.indexOf(null); u.slots[i < 0 ? 8 : i] = it; u.selectSlot(i < 0 ? 8 : i, true); u.toast(it.name);
  }
  enter(i) { this.i = i; const s = this.steps[i]; this.step = s; this.took = 0; this.clearFoes(); for (const q of [...this.things]) if (q.step === s && !q.broken) this.dropThing(q); s.begin?.(); this.goal(s); const P = this.W.player.p; this.back = s.back || [P.x, P.z, this.W.player.yaw]; }
  goal(s) { this.W.ui.setGoal(typeof s.do === 'function' ? s.do() : s.do, s.hint || ''); this.W.map.mark = s.mark ? { x: s.mark[0], z: s.mark[1], story: 1 } : null; }
  aimAt(x, z) { const m = this.W.map.mark; if (m?.story) { m.x = x; m.z = z; } else this.W.map.mark = { x, z, story: 1 }; }
  advance() { const s = this.step; if (!s) return; s.end?.(); if (!this.on || this.step !== s) return; if (this.i + 1 < this.steps.length) { this.W.sfx.play('ui_place'); this.enter(this.i + 1); } else if (this.ch + 1 < CHAPTERS.length) { this.step = null; this.chapter(this.ch + 1); } else this.finish(); }
  finish() {
    const W = this.W, id = this.run; this.step = null; this.save = { at: 0, open: 6, done: true }; this.keep(); W.ui.setGoal(null); W.map.mark = null; W.log.push(['story end']); W.ui.card('The end', 'One small stone is still out there. It hums', 7000); setTimeout(() => { if (this.on && this.run === id) W.ui.toTitle(); }, 6600);
  }
  // Knocked out: the step begins again. True when the story took care of it
  fell(by) {
    if (!this.on || !this.back) return false; const W = this.W, P = W.player; if (W.drive) this.api.exitCar(); P.hp = 1; P.black = 1.4; W.creatures.calm = W.t + 3; this.api.teleport(...this.back);
    for (const k in W.am) W.am[k].s += W.am[k].s < 12 ? 12 : 0; const i = this.i; W.ui.card(by ? by + ' got you' : 'You were knocked out', 'Try again', 3000); setTimeout(() => { if (this.on && this.steps && this.i === i) this.enter(i); }, 0); return true;
  }

  // ---------- speech and paper: E, Space, Enter or a click goes on
  talk(lines, then) { this.lines = lines.map(l => (Array.isArray(l) ? l : ['', l])); this.then = then; this.W.ui.over = 'talk'; this.W.ui.releaseAll(); this.t0 = performance.now(); this.line(); }
  line() { const [who, t] = this.lines[0], q = this.folk[who]; this.W.ui.setTalk(who, t); if (q?.p) { q.talkT = 1.2 + t.length * .035; this.W.people.voice(q.p, 'voice_hello', .55); } }
  read(title, text, then) { this.reading = true; this.then = then; this.W.ui.over = 'talk'; this.W.ui.releaseAll(); this.t0 = performance.now(); this.W.ui.setPaper(title, text); this.play('book_touch', 1); }
  next() {
    if (performance.now() - this.t0 < 250) return; this.t0 = performance.now(); const u = this.W.ui;
    if (this.lines) { this.lines.shift(); if (this.lines.length) return this.line(); this.lines = null; u.setTalk(); } else { this.reading = null; u.setPaper(); }
    u.over = null; const f = this.then; this.then = null; if (u.playing && !u.paused && !document.pointerLockElement) u.lock(); f?.();
  }
  key(e) {
    if (!this.on) return false; if (this.lines || this.reading) { if (/^(KeyE|Space|Enter|NumpadEnter|Escape)$/.test(e.code) && !e.repeat) this.next(); return true; }
    if (/^(KeyG|KeyB|KeyT|Slash|Backquote)$/.test(e.code)) { if (!e.repeat) this.W.ui.toast('That is for free play'); return true; } return false;
  }
  play(n, v = 1, p) { const s = this.W.sfxRaw; if (s?.meta?.has(n)) s.play(n, p ? { v, p } : { v }); }

  // ---------- people, things and creatures of the story
  person(name, x, z, yaw = 0) {
    this.gone(name); const W = this.W, P = W.people, on = P.on; if (P.max === 0) P.max = null; const p = P.spawn(x, z, { ...LOOK[name], still: 1, yaw }); P.on = on; if (!p) return; p.story = name; p.pup = { x, y: p.y, z, yaw, v: 0 }; this.folk[name] = { p, name, talkT: 0 }; return p;
  }
  gone(name) { const q = this.folk[name]; if (!q) return; if (this.W.people.list.includes(q.p)) this.W.people.remove(q.p); delete this.folk[name]; }
  foe(kind, x, z, o = {}) { const c = this.W.creatures.spawn(kind, x, z, { mine: 1, one: 1, ...o }); if (c) { this.foes.push(c); if (o.hunt) { c.alert = this.W.t; c.lx = this.W.player.p.x; c.lz = this.W.player.p.z; } } return c; }
  clearFoes() { for (const c of this.foes) if (this.W.creatures.list.includes(c)) this.W.creatures.remove(c); this.foes = []; }
  get left() { return this.foes.filter(c => !c.dead && !c.gone).length; }
  // Something to pick up or look at. kind: note, pack, stone, heart
  thing(kind, x, z, o = {}) {
    const W = this.W, y = o.y ?? W.people.floor(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.yaw || 0; const q = { kind, g, x, y, z, r: .5, h: .15, step: this.step, ...o };
    const M = (c, r = .85, m = 0) => W.patch(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m })), add = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    if (kind === 'note') { add(new THREE.BoxGeometry(.22, .004, .3), M('#e9e1cc'), 0, .012, 0, .03, .3, .02); for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(i === 6 ? .07 : .15, .001, .005), M('#3a4660'), 0, .016 + i * .0001, -.09 + i * .028, .03, .3, .02); }
    if (kind === 'pack') { const c = M('#d9a02e', .85), d = M('#a8531f', .8); g.scale.setScalar(1.35); add(new THREE.CapsuleGeometry(.15, .2, 6, 16), c, 0, .22, 0, .12).scale.set(1.1, 1, .72); add(new THREE.CapsuleGeometry(.09, .1, 5, 12), d, 0, .16, -.11, 0, 0, PI / 2).scale.z = .6; add(new THREE.SphereGeometry(.16, 16, 8, 0, PI * 2, 0, PI / 2), d, 0, .32, .01).scale.set(1.12, .55, .8); for (const s of [-1, 1]) add(new THREE.TorusGeometry(.13, .016, 6, 14, PI), d, s * .09, .22, .1, 0, PI / 2, -PI / 2); q.h = .25; }
    if (kind === 'stone' || kind === 'heart') {
      const S = W.scenery?.sets?.standstone; if (kind === 'stone') { S ? add(S.near.geometry, S.mat, 0, -.05, 0) : add(new THREE.CylinderGeometry(.24, .42, 2.3, 7), M('#5a5752', .95), 0, 1.15, 0); q.h = 1.35; }
      q.core = add(new THREE.IcosahedronGeometry(kind === 'heart' ? .34 : .13, 0), new THREE.MeshBasicMaterial({ color: kind === 'heart' ? '#c56be0' : '#ff9a3c' }), 0, kind === 'heart' ? 1.05 : 2.62, 0); q.core.castShadow = false;
      if (kind === 'heart') { add(new THREE.CylinderGeometry(.3, .5, .6, 8), M('#4d4a46', .95), 0, .3, 0); q.h = 1; }
      q.l = this.api.light({ x, y: y + (kind === 'heart' ? 1.3 : 2.6), z, r: 13, i: 26, kind: 0, c: kind === 'heart' ? '#c56be0' : '#ff9a3c', prio: 6, on: 1 }); q.hp = o.hp || 90; q.max = q.hp;
      const e = { t: 'story', snd: 'concrete', hit: (d, p) => this.hurtStone(q, d, p) }; q.col = W.phys.fixed('box', [.9, kind === 'heart' ? 1.5 : 2.4, .6], [x, y + (kind === 'heart' ? .75 : 1.2), z], [0, o.yaw || 0, 0], e); q.ent = e;
    }
    this.scene.add(g); this.things.push(q); return q;
  }
  hurtStone(q, d, p) {
    if (q.broken) return; const W = this.W; q.hp -= d; W.sfx.play('break_concrete_s', { p }); W.fx.chips(p, 8, [.4, .38, .35], .05, 3, new V3(0, .4, 0)); W.ui.hitMarker(q.hp <= 0); q.flash = 1;
    if (q.hp <= 0) { q.broken = 1; q.fall = 0; if (q.l) { q.l.on = 0; } q.core.visible = false; this.play('break_concrete_l', 1, [q.x, q.y + 1, q.z]); this.play('thunder', .7); W.shake(.8, q.g.position); W.fx.dust(q.g.position.clone().setY(q.y + 1), 14, 1, [.45, .42, .4], 1.8); q.onBreak?.(); }
  }
  dropThing(q) { this.scene.remove(q.g); if (q.l) { q.l.on = 0; q.l.gone = 1; const L = this.W.lights, i = L.indexOf(q.l); if (i >= 0) L.splice(i, 1); } if (q.ent) for (const [h, e] of this.W.phys.map) if (e === q.ent) { this.W.phys.w.removeCollider(this.W.phys.w.getCollider(h), false); this.W.phys.map.delete(h); break; } this.things.splice(this.things.indexOf(q), 1); }
  clearThings() { for (const q of [...this.things]) this.dropThing(q); }

  // ---------- every frame
  uses(c, hit) { // what E does near story things
    if (!this.on) return null; if (hit?.e?.t === 'person' && hit.e.person.story) { const n = hit.e.person.story; return { label: 'Talk to ' + n, act: () => this.meet(n) }; }
    for (const q of this.things) if (q.act && !q.used) c({ x: q.x, y: q.y + q.h, z: q.z }, q.label, () => { q.used = 1; q.act(q); }, q.r + .15, -.6); return null;
  }
  meet(n) { const s = this.step, f = this.folk[n]; if (!f) return; if (s?.talk?.[0] === n && !this.took) { this.took = 1; this.talk(s.talk[1], () => this.advance()); } else this.talk([[n, f.small || (this.W.realm.on ? 'Stay close to me.' : 'Find Wren. Please.')]]); }
  update(dt) {
    if (!this.on) return; const W = this.W, P = W.drive ? W.drive.pos : W.player.p; this.t += dt; for (const q of this.things) {
      if (q.core?.visible) { q.core.rotation.y += dt * .8; q.core.rotation.x += dt * .3; const k = 1 + .08 * sin(this.t * 3) + (q.flash || 0) * .5; q.core.scale.setScalar(k); q.l.i = 26 * k; q.flash = Math.max(0, (q.flash || 0) - dt * 4); }
      if (q.broken && q.fall < 1) { q.fall = Math.min(1, q.fall + dt * 1.3); if (q.kind === 'stone') { q.g.rotation.z = q.fall * q.fall * 1.45; if (q.fall === 1) { this.play('break_concrete_m', 1, [q.x, q.y, q.z]); W.shake(.4, q.g.position); } } }
    }
    for (const k in this.folk) { const f = this.folk[k], p = f.p; if (p.gone || p.rag || p.hp <= 0) { const u = p.pup; if (!f.lost) { f.lost = 1; const id = this.run; setTimeout(() => { if (this.on && this.run === id && u && this.folk[k] === f) { this.person(k, u.x, u.z, u.yaw); const n = this.folk[k]; if (n) { n.follow = f.follow; n.small = f.small; } } }, 4000); } continue; } f.talkT = Math.max(0, f.talkT - dt); p.anim.talk = f.talkT > 0 ? .8 : 0; const u = p.pup, dx = P.x - u.x, dz = P.z - u.z, d = hypot(dx, dz);
      u.v = 0; const face = atan2(-dx, -dz); if (d < 7) { let a = face - u.yaw; a = atan2(sin(a), cos(a)); u.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, a)); }
      if (f.follow && !this.lines) { if (d > 45) { const y = W.player.yaw; u.x = P.x + sin(y) * 4; u.z = P.z + cos(y) * 4; } else if (d > 2.6) this.walk(u, dx / d, dz / d, Math.min(5.2, d > 6 ? 4.6 : 1.7), dt, face); } u.y = W.people.floor(u.x, u.z); }
    // a wagon that burns out is replaced where it stood, once nobody is near enough to see it come
    if (this.car?.v?.wreck) { const q = this.carAt; if (!this.lost) { this.lost = 1; W.ui.toast('The wagon is done for. Any car will do, or come back here for another', 6000); } if (hypot(P.x - q[0], P.z - q[1]) > 40) { this.lost = 0; this.car = null; this.wagon(q); } }
    if (this.lines || this.reading || !this.step) return; const s = this.step;
    // the arrow points at whatever hunts the player, or it bites out of the dark unseen
    { let n = null, b = 1e9; for (const c of this.foes) if (!c.dead && !c.gone) { const d = hypot(c.x - P.x, c.z - P.z); if (d < b) { b = d; n = c; } } if (n && b < 45) { this.aimAt(n.x, n.z); this.hunted = 1; } else if (this.hunted) { this.hunted = 0; this.goal(s); } }
    if (s.near && hypot(P.x - s.mark[0], P.z - s.mark[1]) < s.near && (!s.realmOnly || W.realm.on)) return this.advance(); if (s.done?.(dt)) this.advance();
  }
  // one step on foot that slides along whatever is in the way
  walk(u, dx, dz, v, dt, face) {
    const M = this.W.creatures; for (const a of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) { const x = dx * cos(a) + dz * sin(a), z = dz * cos(a) - dx * sin(a); if (M.hit(u.x, u.y + .7, u.z, x, 0, z, .75)) continue; u.x += x * v * dt; u.z += z * v * dt; u.v = v; u.yaw = a ? atan2(-x, -z) : face; return; }
  }

  // ---------- the story itself
  script() {
    const W = this.W, S = this, A = AT, rift = n => W.realm.rifts.find(r => r.name.startsWith(n)) || W.realm.rifts[0], maple = rift('Maple'), mainR = rift('Main'), at = (q, d = 2.4) => [q[0] + sin(q[2]) * -d, q[1] + cos(q[2]) * -d];
    const stones = [[A.hall, ['walker']], [A.church, ['weaver']], [A.grocery, ['dragger']]], open = () => { for (const r of W.realm.rifts) r.shut = 0; };
    const near = (r, d = 5) => { const y = r.yaw || 0; return [r.x + sin(y) * d, r.z + cos(y) * d]; }, nm = near(mainR, 7), np = near(maple, 9);
    const car = () => S.wagon(A.spawn);
    return [
      { start: A.spawn, world: { time: 'morning', weather: 'clear', fog: 0 }, kit: [], steps: [
        { do: 'Read the note on the front path', mark: A.home, begin: () => { car(); S.thing('note', A.home[0], A.home[1], { label: 'Read the note', act: q => S.read('Back by breakfast', 'You were asleep, so I took the map and left the wagon.\n\nI found the third stone. If I am right they are not graves at all. Mae knows where I am going.\n\nDo not follow me before it is light.\n\nWren', () => { S.dropThing(q); S.advance(); }) }); } },
        { do: 'Ask Mae at the diner', hint: 'It is a long way on foot. Take Wren\'s red wagon by your house: E gets in. M opens the map', mark: at(A.diner, 3), begin: () => { car(); S.person('Mae', ...at(A.diner, 3), A.diner[2] + PI); }, talk: ['Mae', [['Mae', 'You look like you slept in a hedge. Coffee?'], ['', 'Wren did not come home.'], ['Mae', 'Oh. They were in at five, soaked to the knee, with an old box under one arm. It had stones in it. Carved ones.'], ['Mae', 'They said the lagoon was humming. I laughed. I should not have laughed.'], ['Mae', 'Turquoise Lagoon, south of the school. Take the road past the gas pumps and keep the water in front of you.']]] },
      ] },
      { start: [A.diner[0] - 3, A.diner[1] - 5, 0], world: { time: 'day', weather: 'clear', fog: .1 }, kit: [], steps: [
        { do: 'Look for Wren at Turquoise Lagoon', hint: 'Take the red wagon outside the diner and follow the arrow', mark: A.lagoon, begin: () => { S.wagon(A.diner); S.pack(); } , done: () => { const P = W.player.p; if (!S.shore && hypot(P.x - A.lagoon[0], P.z - A.lagoon[1]) < 45) { S.shore = 1; W.ui.setGoal('Search the shore', 'Something yellow lies by the water'); } return S.packed; } },
        { do: 'Take what you found to Officer Hale', hint: 'Drive to the police station, across from the library', mark: at(A.police, 0), begin: () => { S.api.setWorld('time', 'dusk'); S.api.setWorld('fog', .25); S.person('Hale', ...at(A.police, 0), A.police[2] + PI); }, talk: ['Hale', [['Hale', 'We are closed. Go home and lock your door.'], ['', 'This is Wren\'s pack. It was by the water.'], ['Hale', 'Then that makes four this month. All of them left something wet behind, and nobody drowned.'], ['Hale', 'I have stood outside your place at night. On Maple. There is a place in the air there that gives off cold, like an open cellar.'], ['Hale', 'I never told anybody. Who would I tell? Here. It is loaded. Bring it back, and bring yourself back with it.']]], end: () => S.give('pistol', 12, 36) },
      ] },
      { start: [A.police[0], A.police[1] + 3, 0], world: { time: 'night', weather: 'clear', fog: .2 }, kit: [['flashlight'], ['pistol', 12, 36]], steps: [
        { do: 'Go home to Maple', hint: 'The red wagon is outside. F turns the flashlight on. The cold place is beside your house', mark: np, near: 16, begin: () => { S.wagon(A.police); S.home(); } },
        { do: () => 'Fight them off', hint: 'The arrow shows where they are. Aim for the head', mark: np, begin: () => { open(); maple.shut = 1; S.play('mon_hound_alert', 1, [maple.x, maple.y + 1, maple.z]); const p = near(maple, 2.5); for (let i = 0; i < 2; i++) S.foe('hound', p[0] + i * 1.6, p[1] + i, { hunt: 1 }); }, done: () => { const n = S.left; if (n !== S.n0) { S.n0 = n; if (n === 1) W.ui.setGoal('Fight them off', 'One left'); } return S.foes.length && !n; }, end: () => { S.n0 = null; } },
        { do: 'Look at what they came out of', mark: near(maple, 2), near: 4.5, begin: () => { maple.shut = 0; }, end: () => { S.talk([['', 'They walked out of the air.'], ['', 'On the other side there is a street. It is this street, bleached like old paper, with a black sun over it.'], ['', 'Somebody small is standing in the shade of the library. Wren always hides in libraries.']], () => {}); } },
        { do: 'Walk through the arch', mark: [maple.x, maple.z], begin: () => { maple.shut = 0; }, done: () => W.realm.on },
      ] },
      { realm: 1, start: [-36, -100, -1.57], // the streets are shorter on this side: it is only a few steps from the arch to the town hall
        kit: [['flashlight'], ['pistol', 12, 48], ['axe']], steps: [
        ...stones.map(([p, k], i) => ({ do: `Break the standing stones (${i} of 3)`, hint: ['Something guards them. Stay in the shadows with your flashlight off and it will not see you', 'It climbs walls. Your flashlight burns it, if you hold it there', 'Two of them. They rest between rushes'][i], mark: at(p, 0), begin: () => { for (const q of [...S.things]) if (!q.broken) S.dropThing(q); const a = at(p, 1.2); S.thing('stone', a[0], a[1], { yaw: p[2] }); S.lay = 0; if (i === 0) W.ui.toast('The arch closed behind you', 5000); }, done: () => { const P = W.player.p, a = at(p, 0), q = S.things.find(t => !t.broken); if (!S.lay && hypot(P.x - a[0], P.z - a[1]) < 30) { S.lay = 1; k.forEach((n, j) => S.foe(n, a[0] + 5 * (j ? -1 : 1) + p[2], a[1] + 4 * cos(p[2]) * -1, { hunt: i > 0 })); } return !q; }, end: () => { if (i === 0) { S.give('shotgun', 6, 18); W.ui.toast('Somebody left a shotgun by the stone', 4000); } if (i === 2) S.give('pistol', 0, 24); } })),
        { do: 'Find Wren in the library', hint: 'The stones are out. Something big heard it', mark: at(A.library, 0), begin: () => S.person('Wren', ...at(A.library, 0), A.library[2] + PI), talk: ['Wren', [['Wren', 'Do not shine that in my face. Is it you? Say something only you would say.'], ['', 'You left the wagon with no gas in it.'], ['Wren', 'It is you.'], ['Wren', 'I moved the stones, so the doors opened. I thought it was a map. It is a lock, and I took it apart.'], ['Wren', 'You broke the ones on this side. Good. That leaves one, in our own Main Street, and we have to get there first.'], ['Wren', 'The arch is by the shops. There is a thing with antlers that walks round it. It is slow. The fire in its chest is not armor, it is a mouth.']]] },
      ] },
      { realm: 1, start: [A.library[0], A.library[1] + 3, 0], kit: [['flashlight'], ['pistol', 12, 48], ['axe'], ['shotgun', 6, 24]], steps: [
        { do: 'Lead Wren to the arch on Main Street', mark: nm, near: 24, begin: () => S.lead() },
        { do: 'Bring down the Antlered Warden', hint: 'It holds the arch shut. It is slow to turn. Shoot the fire in its chest', mark: nm, begin: () => { S.lead(); mainR.shut = 1; const f = S.foe('warden', ...near(mainR, 4), { hunt: 1 }); if (f) f.hp = 420; S.give('shotgun', 0, 12); }, done: () => S.foes.length && !S.left, end: () => { mainR.shut = 0; S.talk([['Wren', 'It is getting up. They always get up. Go, go!']]); } },
        { do: 'Get out through the arch', mark: [mainR.x, mainR.z], begin: () => { S.lead(); mainR.shut = 0; }, done: () => !W.realm.on },
      ] },
      { start: [...near(mainR, 7), (mainR.yaw || 0)], world: { time: 'dawn', weather: 'clear', fog: .15 }, kit: [['pistol', 12, 36], ['axe'], ['shotgun', 6, 18], ['grenade', 1, 3]], steps: [
        { do: 'Destroy the last stone', hint: 'Grenades will do it. So will an axe, if you are quick', mark: near(mainR, 3), begin: () => { for (const q of [...S.things]) S.dropThing(q); mainR.shut = 0; const p = near(mainR, 3.2); W.realm.cool = 4; S.person('Wren', ...near(mainR, 11), 0); S.folk.Wren && (S.folk.Wren.small = 'Hit it! Hit it with anything!'); S.thing('heart', p[0], p[1], { hp: 320 }); S.wave = 0; S.wt = 6; }, done: dt => { const q = S.things.find(t => t.kind === 'heart'); S.wt -= dt; if (S.wt < 0 && S.wave < 4 && S.left < 2) { S.wt = 9; S.wave++; const p = near(mainR, 1.6); S.foe(S.wave === 3 ? 'walker' : 'hound', p[0], p[1], { hunt: 1 }); S.play('rift_open', .5); } return q?.broken; }, end: () => { for (const r of W.realm.rifts) r.shut = 1; W.realm.tr = null; if (W.realm.die()) W.player.black = 1; /* whoever is on the other side now would stay there */ for (const c of S.foes) if (!c.dead) c.hurt(9999, c.pos.clone(), new V3(0, 1, 0), { kind: 'blast' }); S.foes = []; } },
        { do: 'Talk to Wren', mark: near(mainR, 11), begin: () => { if (!S.folk.Wren) S.person('Wren', ...near(mainR, 11), 0); }, talk: ['Wren', [['Wren', 'Listen.'], ['', 'I do not hear anything.'], ['Wren', 'No. That is a sparrow. I have not heard a bird in three days.'], ['Wren', 'Officer Hale will want the pistol back. Mae will want to know everything, and she will not believe any of it.'], ['Wren', 'I put the small stones in the lagoon. All but one. I threw that one a long way, and I did not look where it went.'], ['', 'Let us go and have breakfast.']]] },
        { do: 'Go and have breakfast', hint: 'The diner is just across the street', mark: at(A.diner, 3), begin: () => { W.player.black = 1; S.api.setWorld('time', 'morning'); S.api.setWorld('fog', 0); S.lead(); if (S.folk.Wren) S.folk.Wren.small = 'I can smell the coffee from here.'; const [x, z] = at(A.diner, 3), y = A.diner[2] + PI; S.person('Mae', x, z, y); S.person('Hale', x + 1.7, z + .5, y); }, done: () => { const P = W.player.p, [x, z] = at(A.diner, 3); if (S.took || hypot(P.x - x, P.z - z) > 6) return false; S.took = 1; S.talk([['Mae', 'You are late. Look at you both. You look like you slept in a hedge.'], ['Wren', 'I said I would be back by breakfast.'], ['', 'You did not say which one.'], ['Hale', 'The other three walked into the station at dawn. Wet shoes, no idea what day it is. I wrote "found" four times. I have never written it four times.'], ['Hale', 'Keep the pistol for now. I will come for it when I sleep again.'], ['Mae', 'The soup is not ready. The soup is never ready. There is pie, and there is coffee, and there is a table in the sun.'], ['Wren', 'In the sun. Yes. Please.']], () => S.advance()); return false; } },
      ] },
    ];
  }
  // the red wagon at the side of the road by a place, clear of every other car
  wagon(q) {
    if (this.car) return; this.carAt = q; const { x, z, yaw } = kerbSide(this.W, q[0], q[1]);
    this.car = this.api.addCar('wagon', '#7a2620', x, z, yaw)?.rec;
  }
  home() { const r = this.W.realm.rifts[0]; if (r) r.shut = 1; }
  lead() { const u = this.W.player.p, q = this.folk.Wren; if (!q) { const y = this.W.player.yaw; this.person('Wren', u.x + sin(y) * 2.5, u.z + cos(y) * 2.5, y); } const f = this.folk.Wren; if (f) { f.follow = 1; f.small = 'I am right behind you.'; } }
  pack() {
    this.packed = this.shore = 0; const [x, z] = AT.lagoon; this.thing('pack', x, z, { label: 'Look in the pack', r: .7, act: q => { this.dropThing(q); this.give('flashlight'); this.read('From Wren\'s journal', 'The stones stand in a ring that is bigger than the town. There is another ring on the inside of it, and I do not mean the middle.\n\nI put my hand in the water and there was a street at the bottom, white as paper. People\'s shadows went up and down it, and no people.\n\nThey do not look for you in the shade. I do not think they can see into it.\n\nIt is easier to go in at night. It is easier to come out at dawn.', () => { this.packed = 1; }); } });
  }
}

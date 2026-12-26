// Battle royale: the player and 99 others jump out over the town with empty hands, look for something to shoot with, and a wall of dust closes in
// until one is left.
//   W.royale = new Royale(W, scene, {teleport, exitCar, makeWeapon, adopt, GUNS}); .on, enter(), leave(), update(dt)
//   step(dt): moves the player while in the air (true when it did)   fell(by): the player is down   uses(c)   map(g, X, Z, k), mini(dot)
// All 99 are always there. Those near the player have a body (people.js), see, aim and miss; the others are a point that walks the same
// pavements, finds guns and meets others, and their fights are settled by dice. Coming near turns one into the other and back.
import * as THREE from 'three';
import { TOWN, lotAt, waterD } from './town.js';
import { GunRack } from './gunrack.js';
import { loadPickups, pickup, loadCrate, crate } from './pickups.js';
import { CHEST, HEAD, HAR } from './body.js';
import { lay } from './holdgun.js';
import { Jumpers, canopy } from './jumpers.js';
import { Heights } from './heights.js';

const { hypot, sin, cos, min, max, abs, PI, random, atan2, floor, sqrt, exp } = Math, V3 = THREE.Vector3, cl = (v, a = 0, b = 1) => min(b, max(a, v)), R = (a, b) => a + random() * (b - a), pick = a => a[floor(random() * a.length)];
const COUNT = 99, HIGH = 270, NEAR = 95, KEEP = 118, SIGHT = 300, SEE = 95, AGGRO = 3;
// the rings: [seconds of rest, seconds it closes, radius it closes to, health a second outside]
const RINGS = [[70, 45, 235, .012], [45, 40, 135, .022], [38, 32, 70, .035], [28, 26, 30, .055], [20, 24, 9, .09], [15, 20, 0, .12]], R0 = 410;
// where a match takes place, unless the map says so itself (TOWN.match): the middle, how wide the first ring is and how high they jump from
const SITE = { x: 0, z: 0, r: R0, high: HIGH };
// how many are left after so many seconds, when things go as they should: the fights among those far away go faster or slower to keep to it
const LEFT = [[0, 100], [50, 95], [95, 78], [150, 60], [210, 42], [270, 27], [330, 15], [390, 6], [430, 1]], due = t => { for (let i = 1; i < LEFT.length; i++) if (t < LEFT[i][0]) { const [a, n] = LEFT[i - 1], [b, m] = LEFT[i]; return n + (m - n) * (t - a) / (b - a); } return 1; };
const FISTS = [6, .42]; // what a blow with bare hands takes, and how long it lasts
// how good each gun is in the hands of the others: [damage to the hip, reach, shots in a burst, seconds between bursts, two hands]
const ARMS = { pistol: [24, 34, 3, 1.0, 0], revolver: [44, 38, 1, .75, 0], smg: [16, 32, 6, .9, 1], shotgun: [70, 17, 1, 1.15, 1], double: [84, 14, 2, 2.0, 1], magnum: [56, 40, 1, .8, 0], rifle: [76, 72, 1, 1.7, 1], lever: [62, 60, 1, 1.0, 1], assault: [28, 56, 4, .85, 1], lmg: [30, 52, 9, 1.4, 1], sniper: [96, 95, 1, 2.6, 1] };
const TIERS = [['pistol', 'revolver', 'smg', 'shotgun', 'pistol', 'crowbar'], ['smg', 'shotgun', 'double', 'magnum', 'rifle', 'lever', 'axe'], ['assault', 'rifle', 'lever', 'bow', 'magnum', 'assault'], ['sniper', 'lmg', 'glauncher', 'assault']], RANK = { pistol: 1, revolver: 1, smg: 2, shotgun: 2, double: 2, magnum: 3, lever: 4, rifle: 4, assault: 6, lmg: 7, sniper: 7 };
const GEAR = ['#4d5138', '#5c4a35', '#2f3a46', '#6e6450', '#34383a', '#6a3b2e'], COLOR = ['#e8e4d8', '#7fc27a', '#6aa9e6', '#e6b04a'], RELOAD = { sniper: 3, rifle: 2.6, lmg: 3.8 };
const FIRST = 'Quiet Lucky Rusty Sleepy Grumpy Dusty Salty Sneaky Tiny Uncle Aunt Captain Doctor Professor Barefoot Midnight Sunday Angry Polite Slippery Muddy Velvet Crooked Honest Hungry Wobbly Second Last'.split(' '),
  LAST = 'Badger Pickle Muffin Otter Waffle Gravel Turnip Falcon Biscuit Moss Lantern Pancake Magpie Bucket Walnut Ferret Noodle Thunder Cobbler Sparrow Button Radish Possum Kettle Mustard Beaver'.split(' ');
// one thing to try for in each match, the next one as soon as it is done; every one brings a parachute of another colour
const GOALS = [['Beat somebody', (s, r) => r.kills > 0], ['Be among the last 50', (s, r) => r.last(50)], ['Open a supply crate before anybody else does', s => s.crates > 0], ['Beat somebody from more than 60 metres away', s => s.far > 60], ['Be among the last 25', (s, r) => r.last(25)], ['Beat three in one match', (s, r) => r.kills > 2],
  ['Beat somebody without firing a gun', s => s.blows > 0], ['Be among the last 10', (s, r) => r.last(10)], ['Beat somebody while you wear a bandage', s => s.patched > 0], ['Beat three with three different weapons', s => s.with.size > 2], ['Win a match', (s, r) => r.place === 1], ['Win a match and beat seven or more', (s, r) => r.place === 1 && r.kills > 6]];
const CHUTE = [['red', '#d8503a'], ['orange', '#e08a2e'], ['yellow', '#e2c13c'], ['lime', '#9dc33f'], ['green', '#3f8f56'], ['turquoise', '#35a6a0'], ['sky blue', '#5aa9e0'], ['navy blue', '#2f4f96'], ['violet', '#7a58b5'], ['pink', '#df7fae'], ['white', '#eeeae0'], ['black', '#2a2b2e'], ['golden', '#f0b429']];
const E = new THREE.Euler(), A = new V3(), B = new V3(), D = new V3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new V3(1, 1, 1), NIL = new THREE.Matrix4().makeScale(0, 0, 0);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), nth = n => '#' + n, clock = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`;

export class Royale {
  constructor(W, scene, api) { Object.assign(this, { W, scene, api, on: false, all: [], loot: [], rack: new GunRack(scene, api), best: null }); this.heights = new Heights(this); this.goal = 0; this.past = []; try { this.best = JSON.parse(localStorage.getItem('homm-royale-1') || 'null'); const q = JSON.parse(localStorage.getItem('homm-royale-2') || '{}'); this.goal = cl(q.goal | 0, 0, GOALS.length); if (Array.isArray(q.past)) this.past = q.past.filter(n => n > 0 && n <= 100).slice(-6); } catch { /* storage may be blocked */ } }
  keep() { try { localStorage.setItem('homm-royale-2', JSON.stringify({ goal: this.goal, past: this.past })); } catch { /* storage may be blocked */ } }
  last(n) { return !this.down && this.phase !== 'air' && this.alive <= n; }
  goals() { while (GOALS[this.goal]?.[1](this.stat, this)) { const t = GOALS[this.goal][0]; this.goal++; this.stat.done.push(t); this.keep(); this.said = this.t + 12; if (!this.over) this.W.ui.toast(`Goal reached: ${t.toLowerCase()}. You get a ${CHUTE[this.goal][0]} parachute`, 4200); this.W.sfxRaw.play('chimes', { v: .5 }); } }
  get alive() { let n = this.down ? 0 : 1; for (const f of this.all) if (!f.dead) n++; return n; }
  get site() { return TOWN.match || SITE; }
  radius(i) { const r = RINGS[i][2]; return i < 3 ? r * this.R0 / R0 : r; }
  get where() { const W = this.W; return W.drive ? W.drive.pos : W.player.p; }

  // ---------- starting and leaving
  enter() {
    const W = this.W, u = W.ui; if (this.on) this.leave(); if (W.net?.on || W.story?.on || W.realm?.on) return false; W.flat?.leave(); if (W.drive) this.api.exitCar();
    this.on = true; W.dl?.air_?.(.5); this.was = { slots: u.slots, am: W.am, pocket: new Map(W.store.pocket), bat: W.bat, people: W.people.on, tough: W.player.tough, swift: W.player.swift }; u.limited = true; u.over = null; W.creative?.setMode?.('survival', 1); W.god = false;
    W.pals?.clear(); W.favors?.drop(); W.people.clear(); W.people.on = false; W.creatures.max = 0; W.creatures.clear(); for (const r of W.realm?.rifts || []) r.shut = 1; W.map.mark = null; W.torch = false;
    const hands = W.items.find(q => q.id === 'hands'); u.slots = [hands, ...Array(8).fill(null)]; W.am = {}; W.bat = 1; W.store.pocket = new Map([['battery', 1]]); u.selectSlot(0, true);
    Object.assign(this, { t: 0, kills: 0, down: 0, over: 0, safe: 0, camp: 0, nade: 0, ahead: 0, calm: 0, vest: 0, place: 0, slow: 0, tick: 0, feed: [], ring: 0, crates: [], phase: 'air', shot: 0, said: 0, hurtBy: null, stat: { crates: 0, far: 0, blows: 0, patched: 0, with: new Set(), done: [] } }); W.player.hp = 1; W.player.tough = W.player.swift = 0;
    // the first ring lies round the middle of the town, each next one somewhere inside the last, its middle always on a pavement
    const N = this.nav = this.joined(), a = random() * 6.3; this.seen = new Int32Array(W.people.nav.N.length); this.mark = 0;
    const S = this.site; this.R0 = S.r; this.high = S.high; this.zone = { x: S.x + cos(a) * S.r * .1, z: S.z + sin(a) * S.r * .1, r: S.r }; this.next = this.after(this.zone, this.radius(0)); this.left = RINGS[0][0] + 25; this.shrink = 0; this.ringAt = 0;
    loadPickups().then(() => { this.models = 1; for (const l of this.loot) if (!this.api.GUNS[l.id]) this.lift(l); }).catch(e => console.error('pickups', e)); // what is already shown is made again with its model
    this.people(N); this.spread(N); this.look(); this.panel(true);
    const b = random() * 6.3, x = this.zone.x + cos(b) * S.r * .37, z = this.zone.z + sin(b) * S.r * .37; this.api.teleport(x, z, atan2(x - this.zone.x, z - this.zone.z), S.high); W.player.pitch = -.55; this.fall = { v: 4, open: 0, vx: 0, vz: 0 }; W.jumped = 1;
    W.log.push(['royale', 'start']); return true;
  }
  leave() {
    if (!this.on) return; const W = this.W, u = W.ui; this.on = false; W.dl?.air_?.(1); for (const f of this.all) this.bare(f); this.all.length = 0; for (const l of this.loot) this.lift(l); this.loot.length = 0; for (const c of this.crates) this.scene.remove(c.g); this.crates.length = 0; this.rack.clear(); this.wind?.stop(.3); this.wind = null;
    if (this.wall) this.scene.remove(this.wall); this.air?.remove(this.scene); W.people.clear(); W.people.on = this.was.people !== false; W.people.first = null; W.creatures.max = null; for (const r of W.realm?.rifts || []) r.shut = 0;
    W.am = this.was.am; W.store.pocket = this.was.pocket; W.bat = this.was.bat; u.slots = this.was.slots; u.limited = false; u.over = null; u.selectSlot(0, true); W.player.hp = 1; this.panel(false);
  }
  after(z, r) { const k = max(0, z.r - r), L = this.nav.filter(n => hypot(n.x - z.x, n.z - z.z) < k * .85 && waterD(n.x, n.z) > 4), n = L.length ? pick(L) : { x: z.x, z: z.z }; return { x: n.x, z: n.z, r }; }

  // ---------- a crate from the sky each time a ring has closed, somewhere in the next one: the best guns are in it
  async supply() {
    const g = new THREE.Group(), L = this.nav.filter(n => hypot(n.x - this.next.x, n.z - this.next.z) < max(6, this.next.r * .8) && waterD(n.x, n.z) > 3), n = L.length ? pick(L) : this.next, q = { x: n.x, z: n.z, g0: this.W.people.floor(n.x, n.z), y: 0, up: 0, g }; q.y = q.g0 + 120; this.crates.push(q); this.rush(q); this.W.ui.toast('A supply crate is coming down. The map shows where', 3500); this.W.log.push(['royale', 'crate']);
    try { await loadCrate(); } catch (e) { console.error('crate', e); return; } if (!this.on || !this.crates.includes(q)) return; q.box = crate(); q.box.rotation.y = random() * 6.3; q.sail = new THREE.Mesh(canopy(), this.mine.material); q.sail.position.y = .3; g.add(q.box, q.sail); g.position.set(q.x, q.y, q.z); this.scene.add(g);
  }
  fallen(dt) {
    for (const q of this.crates) {
      if (q.y > q.g0) { q.y = max(q.g0, q.y - 5.5 * dt); q.g.position.set(q.x + sin(this.t * .9) * .5 * cl((q.y - q.g0) / 20), q.y, q.z); if (q.sail) q.sail.rotation.z = sin(this.t * .9) * .1; if (q.y === q.g0) { if (q.sail) q.g.remove(q.sail); this.W.sfxRaw.play('tree_knock', { p: [q.x, q.y, q.z], v: 1.2 }); } }
      if (q.up && q.lid < 1) { q.lid = min(1, q.lid + dt * 2.4); q.box?.open(1 - (1 - q.lid) ** 2); }
    }
  }
  // those who are nearest run for it
  rush(q) { const d = f => hypot(f.x - q.x, f.z - q.z); for (const f of this.all.filter(f => !f.dead && !f.air && f.foe !== 'me' && d(f) < 230).sort((a, b) => d(a) - d(b)).slice(0, 5)) { f.crate = q; f.path = null; f.rest = 0; } }
  unpack(q, by) {
    if (q.up) return; if (!by) { this.stat.crates++; this.goals(); } else if (hypot(this.where.x - q.x, this.where.z - q.z) < 200) this.W.ui.toast('Somebody else has opened the supply crate', 2600); q.up = 1; q.lid = 0; this.W.sfxRaw.play('door_creak', { p: [q.x, q.y + .5, q.z], v: 1 }); const P = by || this.where, a = atan2(P.z - q.z, P.x - q.x), G = [...TIERS[3]].sort(() => random() - .5); // it is all put down in a bow on the side one stands on
    [[G[0], 3], [G[1], 3], ['vest', 2], ['bandage', 1], ['ammo', 0]].forEach(([id, t], i) => { const b = a + (i - 2) * .55, l = this.lay({ id, t }, q.x + cos(b) * 1.35, null, q.z + sin(b) * 1.35); this.show(l); }); if (this.models) for (const l of this.loot.slice(-5)) l.g.visible = true;
  }

  // ---------- who takes part
  people(N) {
    const names = new Set(); while (names.size < COUNT) names.add(pick(FIRST) + ' ' + pick(LAST)); const L = N.filter(n => hypot(n.x - this.zone.x, n.z - this.zone.z) < this.R0 * .9), sx = random() * 6.3;
    this.all = [...names].map((name, i) => {
      const n = pick(L), k = random(); // where they come down, and how good they are
      return { i, name, hp: 100, vest: 0, gun: null, rank: 0, kills: 0, skill: .35 + k * k * .65, node: n, x: n.x + cos(sx + i) * R(20, 90), z: n.z + sin(sx + i) * R(20, 90), y: this.high + R(-30, 60), air: 1, open: 0, tx: n.x, tz: n.z, find: R(9, 34), kit: i % 4 ? 0 : 1, goal: null, path: null, q: null, foe: null, think: random(), cd: 0, hit: 0, cap: new THREE.Color().setHSL(random(), .55, .5) };
    });
    const J = this.air ||= new Jumpers(this.W, COUNT); J.add(this.scene); this.mine = J.mine; this.mine.material.color.set(CHUTE[this.goal][1]);
  }

  // ---------- what lies about: along the pavements from the start, and in the rooms of every house one comes near
  spread(N) {
    const L = N.filter(n => hypot(n.x - this.zone.x, n.z - this.zone.z) < this.R0 && waterD(n.x, n.z) > 2), had = []; this.rooms = new Set(); let n = 0;
    for (let k = 0; k < 5000 && n < 170; k++) { const a = pick(L), gap = k < 3000 ? 13 : 7; /* a map with few ways lays the rest closer together */ if (had.some(h => hypot(h.x - a.x, h.z - a.z) < gap)) continue; had.push(a); this.lay(this.what(), a.x + R(-.4, .4), null, a.z + R(-.4, .4)); n++; }
  }
  what(k = random()) { const r = random(); if (r < .56) { const t = k < .5 ? 0 : k < .8 ? 1 : k < .95 ? 2 : 3; return { id: pick(TIERS[t]), t }; } return r < .74 ? { id: 'ammo', t: 0 } : r < .86 ? { id: 'bandage', t: 1 } : r < .96 ? { id: 'vest', t: 2 } : { id: 'grenade', t: 1 }; }
  lay(w, x, y, z, am) { const l = { ...w, x, y: y ?? this.W.people.floor(x, z), z, yaw: random() * 6.3, am, g: null }; this.loot.push(l); return l; }
  house(L) {
    if (this.rooms.has(L)) return; this.rooms.add(L); const b = L.B, W = this.W; let n = 0;
    for (const r of [...b.b.rooms].sort(() => random() - .5)) {
      if (n > 3 || /bath|cell|vestibule/.test(r.k)) continue; for (let i = 0; i < 6; i++) { const p = b.world([R(r.min[0] + .5, r.max[0] - .5), r.min[1] + 1.5, R(r.min[2] + .5, r.max[2] - .5)]), h = W.phys.ray(p, { x: 0, y: -1, z: 0 }, 1.9, null); if (!h || h.n.y < .9 || h.p.y > p.y - .5) continue; this.lay(this.what(random() * .85 + .15), h.p.x, h.p.y, h.p.z).in = 1; n++; break; }
    }
    // a flat roof with a way up is worth the climb: something better lies there
    if (L.l.kind === 'urban' && random() < .6) for (let i = 0; i < 8; i++) { const e = L.l.e, p = b.world([R(e.x0 + 2, e.x1 - 2), 60, R(e.z0 + 3, e.z1 - 3)]), h = W.phys.ray(p, { x: 0, y: -1, z: 0 }, 58, null); if (!h || h.n.y < .9 || h.p.y < p.y - 54) continue; const t = random() < .3 ? 3 : 2; this.lay({ id: pick(TIERS[t]), t }, h.p.x, h.p.y, h.p.z).in = 1; break; }
  }
  // the thing itself, made when the player comes near: it lies on a ring in the color of how rare it is
  show(l) {
    const g = l.g = new THREE.Group(), T = this.gold ||= {}; let y = .06;
    if (this.api.GUNS[l.id]) { const m = l.m = this.rack.take(l.id); const w = new THREE.Group(); w.add(m.group); m.group.position.set(0, 0, .15); w.rotation.set(0, 0, l.id === 'grenade' ? 0 : PI / 2); y = .05; w.position.y = y; g.add(w); }
    else if (this.models) g.add(pickup(l.id === 'bandage' ? 'medkit' : l.id, GEAR[floor(l.yaw * 7) % GEAR.length]));
    const R_ = T['r' + l.t] ||= { g: this.disc ||= new THREE.RingGeometry(.40, .46, 40).rotateX(-PI / 2), m: new THREE.MeshBasicMaterial({ color: COLOR[l.t], transparent: true, opacity: .75, depthWrite: false, toneMapped: false }) }, r = new THREE.Mesh(R_.g, R_.m); r.position.y = .03; r.renderOrder = 2; g.add(r);
    g.position.set(l.x, l.y, l.z); g.rotation.y = l.yaw; this.scene.add(g);
  }
  // a gun that somebody lets go of: it falls from where it was held to where it will lie
  slip(l, h) {
    this.show(l); const w = l.m?.group.parent, g = l.g; if (!w) return; Q.setFromAxisAngle(B.set(0, 1, 0), l.yaw).invert(); const q0 = h.quaternion.clone().premultiply(Q), p0 = h.position.clone().sub(g.position).applyQuaternion(Q).sub(A.set(0, 0, .15).applyQuaternion(q0));
    l.fly = { t: 0, T: max(.2, sqrt(2 * max(.1, p0.y) / 9.8)), w, p0, q0, p1: w.position.clone(), q1: w.quaternion.clone(), ring: g.children[g.children.length - 1] }; l.fly.ring.visible = false; w.position.copy(p0); w.quaternion.copy(q0);
  }
  slips(dt) { for (const l of this.loot) { const y = l.fly; if (!y) continue; if (!l.g) { l.fly = null; continue; } y.t += dt; const k = min(1, y.t / y.T), over = y.t - y.T; y.w.position.lerpVectors(y.p0, y.p1, k); y.w.position.y = y.p0.y + (y.p1.y - y.p0.y) * k * k + (over > 0 && over < .22 ? sin(over / .22 * PI) * .07 : 0); y.w.quaternion.slerpQuaternions(y.q0, y.q1, over > 0 ? min(1, .8 + over / .22 * .2) : k * .8); if (over > 0 && !y.hit) { y.hit = 1; this.W.sfxRaw.play?.('grenade_bounce', { p: l.g.position, v: .6, rate: .6 }); } if (over > .22) { y.ring.visible = true; l.fly = null; y.w.position.copy(y.p1); y.w.quaternion.copy(y.q1); } } }
  lift(l) { if (!l.g) return; l.m = null; this.scene.remove(l.g); l.g = null; }
  uses(c) { if (!this.on || this.down || this.phase === 'air') return; for (const q of this.crates) if (q.y === q.g0 && !q.up) c(A.set(q.x, q.y + .7, q.z).clone(), 'Open supply crate', () => this.unpack(q), .6); for (const l of this.loot) if (l.g) c(A.set(l.x, l.y + .1, l.z).clone(), 'Take ' + this.called(l), () => this.take(l)); }
  called(l) { return { ammo: 'ammunition', bandage: 'bandage', vest: 'armor vest' }[l.id] || (this.api.GUNS[l.id]?.n || l.id).toLowerCase(); }
  take(l) {
    const W = this.W, u = W.ui, G = this.api.GUNS[l.id], i = this.loot.indexOf(l); if (i < 0) return; if (l.id === 'vest' && this.vest >= 100) { u.toast('Your vest is as good as new'); return; }
    if (l.id === 'ammo' && !u.slots.some(s => s && this.api.GUNS[s.id]?.mag)) { u.toast('Nothing to load it into yet'); return; }
    this.loot.splice(i, 1); this.lift(l); W.sfxRaw.play('pickup', { v: 1 }); W.log.push(['royale', 'took', l.id]);
    if (l.id === 'vest') { this.vest = 100; u.toast('Armor vest: takes half of every hit'); } else if (l.id === 'bandage') W.store.add('bandage'), u.toast('Bandage: press H to put it on');
    else if (l.id === 'ammo') { for (const s of u.slots) { const g = s && this.api.GUNS[s.id]; if (g?.mag && W.am[s.id]) W.am[s.id].s += g.mag * (g.mag < 8 ? 3 : 2); } const a = W.am[W.item?.id]; if (a) u.setAmmo(a.c, a.s); u.toast('Ammunition for all your guns'); }
    else {
      const it = W.items.find(q => q.id === l.id), have = u.slots.findIndex(s => s?.id === l.id); if (have >= 0) { const a = W.am[l.id]; if (a) { a.s += (l.am?.c ?? G.mag) + (l.am?.s ?? G.mag); if (W.item?.id === l.id) u.setAmmo(a.c, a.s); } u.toast('More for your ' + it.name.toLowerCase()); return; }
      if (G.mag) W.am[l.id] = l.am || { c: G.mag, s: l.id === 'grenade' ? 2 : G.mag * (G.mag < 8 ? 3 : 2) }; let n = u.slots.indexOf(null); if (n < 0 || n > 5) { n = max(1, u.sel); const old = u.slots[n]; if (old) this.lay({ id: old.id, t: this.tier(old.id) }, W.player.p.x, W.player.p.y + .02, W.player.p.z, W.am[old.id]); } // six things are as much as one carries: the one in hand is left
      const better = !W.item || !G.mag === false && !(this.api.GUNS[W.item.id]?.mag) || n === u.sel; u.slots[n] = it; if (better && l.id !== 'grenade') u.selectSlot(n, true); else u.drawSlots(); u.toast(it.name);
    }
  }
  tier(id) { const t = TIERS.findIndex(L => L.includes(id)); return t < 0 ? 1 : t; }

  // ---------- the way down
  step(dt) {
    if (!this.on || this.phase !== 'air') return false; const W = this.W, P = W.player, I = W.in, F = this.fall, c = cos(P.yaw), s = sin(P.yaw), g = max(W.ter.h(P.p.x, P.p.z), -5), up = P.p.y - g; P.pp.copy(P.p); P.eye += (1.66 - P.eye) * min(1, 10 * dt);
    if (!F.open && (up < 85 || I.jump && up < this.high - 40)) { F.open = .01; W.sfxRaw.play('cloth', { v: 1.6 }); W.shake(.5); this.mine.visible = true; } if (F.open) F.open = min(1, F.open + dt * 1.6);
    const k = F.open ? 11 : 21, l = max(1, hypot(I.mx, I.my)), vx = (I.mx * c - I.my * s) / l * k, vz = (-I.mx * s - I.my * c) / l * k; F.vx += (vx - F.vx) * min(1, dt * 1.6); F.vz += (vz - F.vz) * min(1, dt * 1.6); F.v += ((F.open ? 6.5 - 1.5 * cl(1 - up / 12) : 40) - F.v) * min(1, dt * (F.open ? 2.6 : .55));
    let mx = F.vx * dt, mz = F.vz * dt; const h = hypot(mx, mz); if (h > 1e-4) { const q = W.phys.ray(A.set(P.p.x, P.p.y + .9, P.p.z), D.set(mx / h, 0, mz / h), h + .4, null); if (q) { mx = mz = 0; F.vx *= -.2; F.vz *= -.2; } }
    P.p.x = cl(P.p.x + mx, -W.size / 2 + 6, W.size / 2 - 6); P.p.z = cl(P.p.z + mz, -W.size / 2 + 6, W.size / 2 - 6); const dy = F.v * dt, q = W.phys.ray(A.set(P.p.x, P.p.y + 1, P.p.z), D.set(0, -1, 0), 1.05 + dy, null), gy = W.ter.h(P.p.x, P.p.z), y = P.p.y - dy, to = q && q.p.y > gy ? q.p.y : gy; P.p.y = max(y, to);
    P.body.setNextKinematicTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }); P.v.set(F.vx * .5, 0, F.vz * .5); P.sp = 0; P.gr = false; P.air = 0; P.swim = false; W.phys.ground([P.p], 1);
    this.mine.position.set(P.p.x, P.p.y + 2.62 - .62 * (.3 + .7 * F.open), P.p.z); /* its lines end above the eyes, also while it opens */ this.mine.rotation.set(-F.vz * .012, P.yaw, F.vx * .012); this.mine.scale.set(.25 + .75 * F.open, .3 + .7 * F.open, .25 + .75 * F.open); this.wind ||= W.sfxRaw.loop?.('amb_wind', { v: .8 }); this.wind?.set?.({ v: cl(F.v / 36, .15, 1) });
    if (y <= to + .01 || W.wet(P.p.x, P.p.y, P.p.z) > .2) { this.phase = 'ground'; this.mine.visible = false; this.wind?.stop(.4); this.wind = null; P.gr = true; W.sfx.step?.('grass', { run: 1 }); W.log.push(['royale', 'landed']); /* somebody who has just come down, above all with empty hands, is left alone for a moment */ this.said = this.t + 14; this.safe = this.t + 10; W.ui.toast('Find something to defend yourself with'); }
    return true;
  }

  // ---------- the player is hit, or down. Half of what comes goes into the vest
  soak(v) { if (!(this.vest > 0)) return v; const k = min(v * .5, this.vest / 100); this.vest -= k * 100; return v - k; }
  fell(by) {
    const W = this.W; if (this.down || this.over) return true; const place = this.alive; this.down = 1; this.low = W.player.eye; W.player.hp = .01; const f = this.hurtBy && W.t - this.hurtT < 8 ? this.hurtBy : null; if (f) { f.kills++; this.tell(f.name, 'You', this.hurtHow || 'Fists'); } else this.tell(null, 'You', by || 'The dust'); this.end(place, f ? f.name : (by || 'The dust'), f); return true;
  }
  end(place, by, f) {
    if (this.over) return; const W = this.W, u = W.ui, b = this.best; this.over = 1; this.place = place; this.goals(); this.past = [...this.past, place].slice(-6); this.keep(); this.turn = f ? { f, t: 0 } : null; const won = place === 1, s = this.stat, next = GOALS[this.goal], rec = { place, kills: this.kills, t: floor(this.t) }; if (!b || place < b.place || place === b.place && this.kills > b.kills) { this.best = rec; try { localStorage.setItem('homm-royale-1', JSON.stringify(rec)); } catch { /* storage may be blocked */ } }
    W.log.push(['royale', won ? 'won' : 'lost', place, this.kills]); W.trig = 0; if (W.drive) this.api.exitCar(); u.releaseAll?.(); u.over = 'royale'; const e = this.el.end; e.className = 'rend' + (won ? ' won' : '');
    if (won) this.champ = this.kills + 1;
    const how = f ? `${this.hurtHow || 'Bare hands'}, ${max(1, Math.round(this.hurtD || 1))} m away, ${Math.ceil(max(1, f.q ? f.q.hp : f.hp))} health left` : '';
    e.innerHTML = `<div><p>${won ? 'Last one standing' : 'Beaten by ' + esc(by)}</p>${how ? `<p class="rhow">${esc(how)}</p>` : ''}<h2>${won ? 'You won' : nth(place)}</h2><p class="of">${won ? 'out of 100' : 'of 100'}</p><dl><div><dt>Beaten</dt><dd>${this.kills}</dd></div><div><dt>Time</dt><dd>${clock(this.t)}</dd></div><div><dt>Best place</dt><dd>${nth(this.best.place)}</dd></div></dl>${s.done.map(t => `<p class="rgoal done">${t}</p>`).join('')}${s.done.length ? `<p class="rhow">Your next parachute is ${CHUTE[this.goal][0]}</p>` : ''}${next ? `<p class="rgoal"><span>Next goal</span>${next[0]}</p>` : ''}${this.past.length > 1 ? `<p class="rhow">Your last matches: ${this.past.map(nth).join(', ')}</p>` : ''}<nav><button class="btn main" data-k="again">Play again</button><button class="btn" data-k="quit">Main menu</button></nav></div>`;
    e.onclick = v => { const k = v.target?.dataset?.k; if (k === 'again') { this.leave(); this.enter(); u.lock(); } else if (k === 'quit') u.$.quit.click(); }; W.delay.push([won ? 1.4 : f ? 2.2 : 1, () => { if (!this.on || !this.over) return; e.hidden = false; if (document.pointerLockElement) document.exitPointerLock(); e.querySelector?.('button')?.focus(); }]); W.sfxRaw.play(won ? 'church_bell' : 'body_fall', { v: 1 });
  }
  // somebody else is down. by: a fighter, 'me', or a word for what did it
  out(f, by) {
    if (f.dead) return; f.dead = 1; f.foe = null; const mine = by === 'me', W = this.W; if (mine) { this.kills++; W.ui.toast('You beat ' + f.name, 1800); const id = W.item?.id, P = this.where, s = this.stat; if (!W.drive) { s.far = max(s.far, hypot((f.q || f).x - P.x, (f.q || f).z - P.z)); s.with.add(id); if (!this.api.GUNS[id]) s.blows++; } if (W.band?.worn > W.t) s.patched++; } else if (by?.name) { by.kills++; by.hp = min(100, by.hp + 25); if (f.rank > by.rank) { by.gun = f.gun; by.rank = f.rank; by.held = null; } }
    if (!by && hypot((f.q || f).x - this.zone.x, (f.q || f).z - this.zone.z) < this.zone.r - 1) by = 'An accident'; this.tell(mine ? 'You' : by?.name || null, f.name, mine ? W.item?.name : by?.name ? by.gun || 'Fists' : by || 'The dust'); const x = f.q ? f.q.x : f.x, z = f.q ? f.q.z : f.z, y = f.q ? f.q.pos.y : null; if (f.gun) { const l = this.lay({ id: f.gun, t: this.tier(f.gun) }, x + .5, y, z + .3), h = f.held?.m.group; if (h?.visible && f.q?.vis !== false) this.slip(l, h); } if (random() < .7) this.lay({ id: 'ammo', t: 0 }, x - .5, y, z + .4); if (random() < .4) this.lay({ id: random() < .5 ? 'vest' : 'bandage', t: 1 }, x, y, z - .6);
    f.held = null; if (f.q) f.q.arms = null; const n = this.alive; W.log.push(['royale', 'out', f.i, mine ? 'me' : by?.i ?? 'dust', n]); if (n === 1 && !this.down) this.end(1); else this.goals();
  }
  tell(a, b, how) { const g = this.api.GUNS[how]?.n || how || ''; this.feed.unshift({ t: this.t, h: `${a ? `<b${a === 'You' ? ' class="me"' : ''}>${esc(a)}</b>` : ''}<i>${esc(g)}</i><b${b === 'You' ? ' class="me"' : ''}>${esc(b)}</b>` }); this.feed.length = min(5, this.feed.length); this.fd = 1; }

  // ---------- the others: ways through the town
  // the largest part of the pavements that hangs together: nobody starts, or looks for the way, on a path that leads nowhere
  joined() {
    const N = this.W.people.nav.N, had = new Set(); let best = []; for (const n of N) { if (n.off || had.has(n)) continue; const L = [n]; had.add(n); for (let i = 0; i < L.length; i++) for (const l of L[i].adj) if (!l.n.off && !had.has(l.n)) { had.add(l.n); L.push(l.n); } if (L.length > best.length) best = L; }
    this.on_ = new Set(best); return best;
  }
  path(f, x, z) {
    const N = this.W.people.nav, a = f.node?.off ? null : f.node || N.near(f.x, f.z, 60, n => !n.off && this.on_.has(n)), b = N.near(x, z, 60, n => !n.off && this.on_.has(n)); if (!a || !b || a === b) { f.path = b ? [b] : null; return; }
    // straight for the goal, by way of what is linked: the nearest open end first
    const m = ++this.mark, H = [[hypot(a.x - b.x, a.z - b.z), 0, a, null]], push = e => { let i = H.push(e) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; }, pop = () => { const t = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return t; };
    let best = H[0], bd = 1e9, n = 0; while (H.length && n++ < 1600) { const e = pop(), p = e[2]; if (this.seen[p.i] === m) continue; this.seen[p.i] = m; const d = hypot(p.x - b.x, p.z - b.z); if (d < bd) { bd = d; best = e; } if (p === b) break; for (const l of p.adj) if (!l.n.off && this.seen[l.n.i] !== m) { const g = e[1] + l.d; push([g + hypot(l.n.x - b.x, l.n.z - b.z) * 1.15, g, l.n, e]); } }
    const L = []; for (let e = best; e; e = e[3]) L.push(e[2]); L.reverse(); if (L.length > 1 && hypot(L[1].x - f.x, L[1].z - f.z) < hypot(L[1].x - L[0].x, L[1].z - L[0].z)) L.shift(); /* not back to where they have just been */ f.path = L;
  }
  // across the gardens and round the houses, two metres at a time: as near to a place as one can get on foot
  cut(f, x, z) {
    const S = 2, x0 = f.x, z0 = f.z, n = Math.ceil((hypot(x - x0, z - z0) + 24) / S), w = n * 2 + 1, was = new Map(), O = [[0, 0]], key = (i, j) => (i + n) * w + j + n, dist = (i, j) => hypot(x0 + i * S - x, z0 + j * S - z), P = this.W.people; if (n > 48) return this.path(f, x, z);
    was.set(key(0, 0), null); let best = [0, 0], bd = dist(0, 0); const free = (i, j) => { const u = x0 + i * S, v = z0 + j * S; return !lotAt(u, v, .7) && !P.hitOb(u, v, .45) && waterD(u, v) > 1; };
    for (let k = 0; k < O.length && k < 2600; k++) { const [i, j] = O[k], d = dist(i, j); if (d < bd) { bd = d; best = O[k]; if (d < S) break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b, c = key(p, q); if (abs(p) > n || abs(q) > n || was.has(c)) continue; if (!free(p, q)) { was.set(c, 0); continue; } was.set(c, O[k]); O.push([p, q]); } }
    const L = []; for (let e = best; e; e = was.get(key(...e))) L.push({ x: x0 + e[0] * S, z: z0 + e[1] * S, cut: 1 }); L.reverse(); // only the corners are kept, where one cannot see any further
    const R_ = []; for (let i = 0; i < L.length - 1;) { let j = i + 1; while (j < L.length - 1 && j - i < 14 && this.open(L[i], L[j + 1])) j++; R_.push(L[j]); i = j; } f.path = R_; f.node = null; return bd;
  }
  open(a, b) { const d = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .8); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (lotAt(x, z, .5) || this.W.people.hitOb(x, z, .4) || waterD(x, z) < 1) return false; } return true; }
  // somebody who stays in a house for long gets a grenade against the wall, and there is no wall any more
  flush(f) {
    const W = this.W, q = f.q, P = W.player, d = hypot(P.p.x - q.x, P.p.z - q.z); if (!(this.camp > 16) || this.t < this.nade || d > 17 || d < 5 || !f.gun || !this.api.throwIt) return; this.nade = this.t + R(12, 20);
    const T = .55 + d * .035, o = new V3(q.x, q.y + 1.7, q.z), v = new V3((P.p.x - q.x) / T, (P.p.y + .6 - o.y) / T + 4.9 * T, (P.p.z - q.z) / T), u = v.clone().normalize(); o.addScaledVector(u, .3); this.api.throwIt('grenade', o, u, o, v); W.sfxRaw.play('swing_light', { p: [q.x, q.y + 1.5, q.z], v: .9 }); W.log.push(['royale', 'grenade', f.i]);
    W.delay.push([2.5, () => { if (this.on && !this.down && hypot(P.p.x - q.x, P.p.z - q.z) < 26) this.struck(f, d, 'Grenade'); }]); this.cut(f, q.x + (q.x - P.p.x) / d * 9, q.z + (q.z - P.p.z) / d * 9); f.rest = 0; f.asked = this.t + 1;
  }
  // where to next: into the coming ring if outside of it, otherwise somewhere near that may have something
  aim(f) { if (f.crate?.up) f.crate = null; if (f.crate) { if (hypot(f.crate.x - f.x, f.crate.z - f.z) < 6) { f.path = null; f.rest = 1.2; return; } this.path(f, f.crate.x, f.crate.z); f.rest = 0; return; } const Z = this.next, d = hypot(f.x - Z.x, f.z - Z.z), r = Z.r, a = random() * 6.3; let x, z; if (d > r * .8 || random() < .3) { const k = max(1, r * .75) * sqrt(random()); x = Z.x + cos(a) * k; z = Z.z + sin(a) * k; } else { x = f.x + cos(a) * R(18, 60); z = f.z + sin(a) * R(18, 60); } this.path(f, x, z); f.rest = random() < .4 && d < r ? R(2, 9) : 0; }
  walk(f, v, dt) { // one that has no body
    if (!f.path?.length) return; let go = v * dt; while (go > 0 && f.path.length) { const n = f.path[0], dx = n.x - f.x, dz = n.z - f.z, d = hypot(dx, dz); if (d <= go) { f.x = n.x; f.z = n.z; f.node = n.cut ? null : n; f.path.shift(); go -= d; } else { f.x += dx / d * go; f.z += dz / d * go; go = 0; } }
  }

  // ---------- they pick up what lies there, leave the worse gun in its place, and what is in a crate goes to whoever is first
  wants(f, l) { const k = RANK[l.id]; return k ? k > f.rank : l.id === 'vest' ? !(f.vest > 30) : l.id === 'bandage' && f.kit < 2; }
  spot(f, r) {
    let b = null, bd = r; for (const l of this.loot) { if (l.fly || l === f.no || l.in && !f.up || !f.q && l.g || abs(l.x - f.x) > bd || abs(l.z - f.z) > bd || !this.wants(f, l) || l.by && l.by !== f && !l.by.dead && l.by.goal === l) continue; const d = hypot(l.x - f.x, l.z - f.z) * (RANK[l.id] || !f.rank ? 1 : 1.6); if (d < bd && (!f.q || abs(l.y - f.q.y) < 1 && !this.W.people.wall(f.x, f.z, l.x, l.z))) { bd = d; b = l; } }
    return b;
  }
  grab(f, l) {
    const i = this.loot.indexOf(l); if (i < 0) return; this.loot.splice(i, 1); this.lift(l); if (f.q) this.W.sfxRaw.play('pickup', { p: [l.x, l.y + .3, l.z], v: .8 });
    if (RANK[l.id]) { if (f.gun) this.lay({ id: f.gun, t: this.tier(f.gun) }, l.x, l.y, l.z); f.gun = l.id; f.rank = RANK[l.id]; f.n = 0; f.load = 0; } else if (l.id === 'vest') f.vest = 100; else f.kit++;
  }
  // somebody with a body on the way to a thing or a crate; true while it takes them
  fetch(f, l, dt) {
    const q = f.q, g = f.goal; if (f.bow > 0) { f.bow -= dt; l.v = 0; q.duck = .45 * sin(cl(f.bow / .7) * PI); return true; } if (!g) return false; const crate = !g.id, d = hypot(g.x - q.x, g.z - q.z); f.gt = (f.gt || 0) + dt;
    if (f.gt > 9 || (crate ? g.up : !this.loot.includes(g))) { f.no = g; f.goal = null; f.gt = 0; f.node = null; f.path = null; return false; }
    if (d < (crate ? 1.6 : .8)) { l.v = 0; if (crate && g.y > g.g0) { f.gt = 0; return true; } f.goal = null; f.gt = 0; f.bow = .7; f.node = null; f.path = null; if (crate) { f.crate = null; this.unpack(g, q); } else this.grab(f, g); return true; }
    l.x = g.x; l.z = g.z; l.v = d < 1.6 ? 1.8 : 4; l.yaw = null; return true;
  }
  // without a gun: away from whoever has one, and with the fists at whoever has none, or is too close to run from
  fists(f, o, me, l, dt) {
    const W = this.W, q = f.q, dx = o.x - q.x, dz = o.z - q.z, d = hypot(dx, dz, ((me ? W.player.p.y : o.q?.y ?? q.y) - q.y) * 2) || 1, armed = me ? !!W.am[W.item?.id] || !!W.drive : !!o.gun; if (f.goal && RANK[f.goal.id] && hypot(f.goal.x - q.x, f.goal.z - q.z) < d) return false;
    if (armed && d > 3.5 || f.away > 0) { f.away = (f.away > 0 ? f.away : R(3, 5)) - dt; if (!f.path?.length || f.from !== o) { f.from = o; let b = null, bs = -1e9; for (let i = 0; i < 9; i++) { const a = random() * 6.3, x = q.x + cos(a) * 32, z = q.z + sin(a) * 32, s = hypot(x - o.x, z - o.z) - max(0, hypot(x - this.zone.x, z - this.zone.z) - this.zone.r) * 3; if (s > bs) { bs = s; b = [x, z]; } } f.goal = null; this.path(f, ...b); f.rest = 0; } return false; }
    l.yaw = atan2(-dx, -dz); l.x = o.x - dx / d * .85; l.z = o.z - dz / d * .85; l.v = d > 1.15 ? 4.4 : 0; const was = f.sw || 0; f.sw = max(0, was - dt); q.arms = { arm: 1, gun: 'hands', aim: 1, pitch: 0, sw: f.sw };
    if (was > FISTS[1] / 2 && f.sw <= FISTS[1] / 2 && d < 1.7) { W.sfxRaw.play('punch_light', { p: [q.x, q.y + 1.3, q.z], v: 1 }); if (me) { this.struck(f, d, 'Bare hands'); W.hurt(this.soak(FISTS[0] / 100), q.pos, f.name); } else if (o.q && !o.q.gone) o.q.hurt(FISTS[0] * 1.6, B.copy(o.q.pose.P[CHEST]).clone(), D.set(dx / d, 0, dz / d).clone(), CHEST, { kind: 'fist', by: f, dist: d }); else this.wound(o, FISTS[0] * 1.6, f); }
    else if (d < 1.4 && f.sw <= 0 && f.cd <= 0) { f.sw = FISTS[1]; f.cd = R(.75, 1.2); W.sfxRaw.play('swing_light', { p: [q.x, q.y + 1.3, q.z], v: .6 }); } return true;
  }
  // a bandage, when nobody is about
  bind(f, l, dt) {
    const q = f.q, C = this.W.people.crowd; if (!(f.wrap > 0)) { if (q.hp > 55 || !f.kit || this.W.t - f.hit < 3.5) return false; f.wrap = 2.8; this.W.sfxRaw.play('cloth', { p: [q.x, q.y + 1.2, q.z], v: 1.2 }); }
    f.wrap -= dt; l.v = 0; q.duck = .22; const k = cl(1 - f.wrap / 2.8); q.arms = { arm: 1, gun: f.gun, aim: 0, two: 1, pitch: -.7, sw: 0, load: k }; if (q.slot >= 0) C.wrap?.(q.slot, k); if (f.wrap <= 0) { f.kit--; q.hp = min(100, q.hp + 45); f.hp = q.hp; } return true;
  }

  // ---------- a body for those who are near
  dress(f) {
    const W = this.W, M = W.people, q = M.spawn(f.x, f.z, { mine: true, still: 1, ...this.gear(f) }); if (!q) return false; f.q = q; const me = this;
    Object.assign(q, { keep: 1, brave: 1, asked: 1, met: 1, fighter: f, nick: f.name, hp: f.hp, state: 'led', led: { x: f.x, z: f.z, v: 0, yaw: random() * 6.3 }, wronged: 1 }); q.scare = () => {}; // who has come to fight does not run
    const hurt = q.hurt; q.hurt = function (d, p, dir, part, o = {}) { if (f.dead) return hurt.call(this, d, p, dir, part, o); f.by = o.by || 'me'; f.byT = W.t; const v = f.vest > 0 && part !== HEAD ? .6 : 1; if (v < 1) f.vest -= d * .4; hurt.call(this, d * v, p, dir, part, o); f.hit = W.t; if (!o.by) me.wake(f); }; M.place(q); return true;
  }
  // what they wear shows what they found: a vest that still holds, a helmet with the good guns
  gear(f) { return { vest: f.vest > 0 ? 1 : 0, pack: f.i % 5 < 3 ? 1 : 0, helmet: f.rank > 3 || f.i % 7 === 0 ? 1 : 0, gear: GEAR[f.i % GEAR.length] }; }
  wear(f) { const L = f.q?.L, g = this.gear(f); if (!L || L.vest === g.vest && L.helmet === g.helmet) return; Object.assign(L, g); this.W.people.crowd.refit?.(f.q.slot, L); }
  wake(f) { f.foe = 'me'; f.seenT = this.W.t; f.on = (f.on || 0) + .3; }
  bare(f) { const q = f.q; f.held = null; f.climb = null; if (!q) return; if (!q.gone) { f.x = q.x; f.z = q.z; f.hp = max(1, q.hp); if (this.W.people.list.includes(q)) this.W.people.remove(q); } f.q = null; f.node = null; f.path = null; if (f.up) this.heights.drop(f); }
  hold(f) { // the gun lies in the right hand
    const q = f.q; if (f.held && f.held.id !== f.gun) f.held = null; if (!f.gun || q.rag) { if (f.held) f.held.m.group.visible = false; return; } if (!f.held) { f.held = { id: f.gun, m: this.rack.take(f.gun) }; }
    const g = f.held.m.group, P = q.pose.P[HAR]; g.visible = q.vis !== false; if (lay(q, g)) return; g.position.copy(P); E.set((q.arms?.pitch || 0) * .8, q.yaw, 0, 'YXZ'); g.quaternion.setFromEuler(E);
  }
  muzzle(f) { const m = f.held?.m, q = f.q; return m?.muzzle ? A.set(...m.muzzle).applyQuaternion(m.group.quaternion).add(m.group.position).clone() : new V3(q.x, q.y + 1.4, q.z); }

  // one near the player: five times a second, whom they go for
  mind(f) {
    const W = this.W, q = f.q, P = this.where, ex = q.x, ez = q.z, G = ARMS[f.gun], reach = G ? min(SEE, G[1] * 1.25) : 16; let b = null, bs = 1e9; if (f.foe && f.foe !== 'me' && (f.foe.dead || hypot(f.foe.x - ex, f.foe.z - ez) > SEE * 1.3)) f.foe = null;
    const dp = hypot(P.x - ex, P.z - ez), many = this.after_ || 0; if (!this.down && this.phase !== 'air' && (this.t > this.safe + (W.am[W.item?.id] ? 0 : 15) || f.foe === 'me') && dp < reach * (W.player.noise > .8 ? 1.3 : W.player.crouched || W.in.crouch ? .6 : 1) && (f.foe === 'me' || many < (this.t < 120 ? AGGRO - 1 : AGGRO) || dp < 12)) { const front = cos(atan2(-(P.x - ex), -(P.z - ez)) - q.yaw) > -.1 || W.player.noise > .8 || dp < 6 || f.foe === 'me'; if (front && this.clear(f)) { b = 'me'; bs = dp * (f.foe === 'me' ? .5 : .85); f.seenT = W.t; } }
    if (f.foe === 'me' && b !== 'me' && W.t - (f.seenT || 0) < 5) { b = 'me'; bs = dp * .9; } // lost from sight, not forgotten
    for (const o of this.all) { if (o === f || o.dead || o.air) continue; const d = hypot(o.x - ex, o.z - ez) * (o === f.foe ? .65 : 1); /* whoever is being aimed at stays the target unless somebody comes much closer */ if (d < (o === f.foe ? reach : min(reach, this.t < 80 ? 9 + this.t * .3 : 99, this.ahead < 0 && this.alive > 6 ? (this.ahead < -1 ? 10 : 16) : 99)) && d < bs && (f.up || o.up ? !this.heights.hid(this.at(f), this.at(o)) : !W.people.wall(ex, ez, o.x, o.z))) { bs = d; b = o; } } if (b !== f.foe) f.on = b && f.foe ? min(f.on || 0, .4) : 0; f.foe = b;
  }
  at(f) { return { x: f.x, y: f.q ? f.q.y : this.W.people.floor(f.x, f.z), z: f.z }; }
  clear(f) { const W = this.W, q = f.q, P = W.drive ? W.drive.pos : W.player.p, y = P.y + (W.drive ? 1 : W.player.eye - .15); A.set(q.x, q.y + 1.55, q.z); D.set(P.x - A.x, y - A.y, P.z - A.z); const d = D.length(); if (d < .8) return true; if (!W.inB && (f.up || this.heights.perch ? this.heights.hid(q, { x: P.x, y: P.y, z: P.z }) : W.people.wall(A.x, A.z, P.x, P.z))) return false; D.multiplyScalar(1 / d); const h = W.phys.ray(A.clone(), D.clone(), d - .4, q); return !h || h.e?.t === 'car' && h.e.v === W.drive || h.e?.p?.g; }
  body(f, dt) {
    const W = this.W, q = f.q, P = this.where, l = q.led, G = ARMS[f.gun]; if (q.gone || !W.people.list.includes(q)) { f.q = null; f.held = null; if (!f.dead) this.out(f, W.t - (f.byT || -9) < 12 ? f.by : null); return; } f.x = q.x; f.z = q.z; f.hp = q.hp;
    if (q.hp <= 0) { if (!f.dead) this.out(f, W.t - (f.byT ?? -99) < 30 ? f.by : W.t - (W.next || 0) < 5 ? 'me' : 'An accident'); return; }
    if (q.rag || q.state === 'rise' || q.state === 'crawl') { this.heights.floored(f); q.arms = null; this.hold(f); return; } q.state = 'led'; q.fear = 0; q.greet = 0; q.still = true; this.heights.again(f);
    if (this.heights.step(f, dt)) { q.duck = 0; q.arms = f.gun ? { arm: 1, gun: f.gun, aim: 0, two: G?.[4], pitch: -.45, sw: 0 } : null; this.hold(f); return; }
    if ((f.think -= dt) < 0) { f.think = R(.18, .32); this.mind(f); f.late = !f.up && this.late(f); } const me = f.foe === 'me', o = me ? P : f.foe, cd = f.cd -= dt; q.duck = 0;
    if (o && G && !(f.late && hypot(o.x - q.x, o.z - q.z) > 5)) {
      const dx = o.x - q.x, dz = o.z - q.z, d = hypot(dx, dz) || 1, yaw = atan2(-dx, -dz), ty = me ? P.y + (W.drive ? .9 : W.player.eye - .35) : (o.q ? o.q.y : q.y) + 1.2; f.on = (f.on || 0) + dt; q.arms = { arm: 1, gun: f.gun, aim: 1, two: G[4], pitch: atan2(ty - q.y - 1.35, d), sw: 0, kick: f.kick = max(0, (f.kick || 0) - dt * 7) }; l.yaw = yaw; if (d > 8 && f.crouch) q.duck = .2;
      // steps aside while shooting, goes nearer when the gun does not reach, behind something when hurt or loading
      if ((f.move = (f.move || 0) - dt) < 0) { f.move = R(.7, 1.8); f.crouch = !f.up && d > 22 && random() < .3; if (f.up) this.heights.place(f, me ? { x: P.x, y: P.y, z: P.z } : this.at(o)); let best = null, bs = -1e9; const want = G[1] * .55, hide = q.hp < 45 || f.load > 0; for (let i = f.up ? 9 : 0; i < 9; i++) { const a = random() * 6.3, k = i ? R(2, 7) : 0, x = q.x + cos(a) * k, z = q.z + sin(a) * k; if (lotAt(x, z, .5) || waterD(x, z) < 1 || W.people.hitOb(x, z, .4)) continue; const n = hypot(o.x - x, o.z - z), s = -abs(n - want) * .12 + random() * 1.2 + (hide && W.people.wall(x, z, o.x, o.z) ? 4 : 0) - (hypot(x - this.zone.x, z - this.zone.z) > this.zone.r - 2 ? 6 : 0) - (k ? 0 : .6); if (s > bs) { bs = s; best = [x, z]; } } if (best) { l.x = best[0]; l.z = best[1]; } }
      const m = hypot(l.x - q.x, l.z - q.z); l.v = m < .4 || f.crouch ? 0 : d > G[1] ? 4.2 : 2.6; if (!f.up && d > G[1] && !(W.people.wall(q.x, q.z, o.x, o.z))) { l.x = o.x; l.z = o.z; }
      if (f.load > 0) { f.load -= dt; q.arms.pitch = -.7; q.arms.aim = 0; q.arms.load = cl(1 - f.load / (RELOAD[f.gun] || 1.9)); } else if (cd <= 0 && d < G[1] * 1.15 && f.on > .7 + (1 - f.skill) * .9) { if (!me || W.t - f.seenT < .7) this.shoot(f, o, me, d, ty); else f.cd = .25; } this.hold(f); return;
    }
    if (o) { f.wrap = 0; if (!G && this.fists(f, o, me, l, dt)) { this.hold(f); return; } } else if (!f.late) { f.away = 0; f.from = null; if (this.bind(f, l, dt)) { this.hold(f); return; } }
    if (f.late) { if (f.goal) { if (f.goal.by === f) f.goal.by = null; f.goal = null; } f.wrap = 0; f.rest = 0; } else if (!f.goal && !(f.away > 0) && (f.look = (f.look || 0) - dt) < 0) { f.look = R(.5, 1); f.goal = f.crate && !f.crate.up && hypot(f.crate.x - q.x, f.crate.z - q.z) < 26 && !W.people.wall(q.x, q.z, f.crate.x, f.crate.z) ? f.crate : this.spot(f, f.gun ? 15 : 24); if (f.goal) { f.goal.by = f; f.gt = 0; } }
    q.arms = f.gun ? { arm: 1, gun: f.gun, aim: 0, two: G?.[4], pitch: -.45, sw: 0 } : null; if (f.late || !this.fetch(f, l, dt)) { if (!f.up) this.travel(f, l, dt); } this.hold(f);
  }
  // no time left for a fight, a bandage or a gun on the floor: the dust is here, or it will be before they are inside
  late(f) { const Z = this.zone, N = this.next; if (hypot(f.x - Z.x, f.z - Z.z) > Z.r - 3) return true; return !!this.shrink && (hypot(f.x - N.x, f.z - N.z) - N.r) * 1.5 / 4.6 > this.left; }
  // a new ring makes old ways wrong; one after the other, so that not everybody looks for a way in the same moment
  reroute(f) { if (f.ringed === this.ring || this.t < (this.ringAt || 0) + f.i * .04) return; f.ringed = this.ring; const e = f.path?.[f.path.length - 1], N = this.next; if (e && !f.crate && !(f.away > 0) && hypot(e.x - N.x, e.z - N.z) > N.r) { f.path = null; f.rest = 0; } }
  // out of the dust the short way, over the lawns instead of round by the road; one of them a step, for the search is not free
  dash(f) {
    const N = this.next, dx = f.x - N.x, dz = f.z - N.z, d = hypot(dx, dz), k = max(1, N.r) * .7 / (d || 1); if (this.dashed === this.t || this.t < (f.dash || 0) || d < N.r) return; this.dashed = this.t; f.dash = this.t + 4; f.stuck = 0;
    const was = f.path, node = f.node, to = d - N.r * .7, e = to > 60 ? 60 / to : 1, bd = this.cut(f, f.x + (N.x + dx * k - f.x) * e, f.z + (N.z + dz * k - f.z) * e); if (bd > min(to, 60) * .6) { f.path = was; f.node = node; }
  }
  travel(f, l, dt) {
    this.reroute(f); if (f.late) this.dash(f); const q = f.q; if (f.climb && this.heights.toFoot(f, l, dt)) return; if (f.rest > 0) { f.rest -= dt; l.v = 0; if (f.rest <= 0) f.path = null; return; } if (!f.path?.length && f.hunt > this.t) { this.flush(f); if (!f.path?.length) f.rest = .8; return; } if (!f.path?.length) { if (this.heights.look(f)) return; this.aim(f); if (f.path?.length && !f.node) while (f.path.length > 1 && hypot(f.path[1].x - q.x, f.path[1].z - q.z) < hypot(f.path[0].x - q.x, f.path[0].z - q.z)) f.path.shift(); return; }
    const n = f.path[0], d = hypot(n.x - q.x, n.z - q.z), out = hypot(q.x - this.zone.x, q.z - this.zone.z) > this.zone.r - 6; if (d < 1.1) { f.node = n.cut ? null : n; f.path.shift(); f.stuck = 0; return; } l.x = n.x; l.z = n.z; l.v = f.away > 0 || f.late ? 5 : out || this.shrink || f.crate || f.hunt > this.t ? 4.6 : 3.3; l.yaw = null; f.stuck = (f.stuck || 0) + dt; if (f.stuck > 6) { f.stuck = 0; f.node = null; f.path = null; }
  }
  shoot(f, o, me, d, ty) {
    const W = this.W, q = f.q, G = ARMS[f.gun], P = W.player, mz = this.muzzle(f); f.n = (f.n || 0) + 1; f.kick = 1; f.cd = f.n % G[2] ? (f.gun === 'double' ? .3 : .11) : G[3] * R(.8, 1.4); if (f.n >= (G[2] > 1 ? G[2] * 4 : 6)) { f.n = 0; f.load = RELOAD[f.gun] || 1.9; }
    W.sfxRaw.gun(f.gun, { p: [mz.x, mz.y, mz.z], occl: W.inB ? .35 : 0 }); q.pose.fx -= .05; D.set(o.x - mz.x, ty - mz.y, o.z - mz.z).normalize(); if (q.vis !== false && hypot(mz.x - W.cam.position.x, mz.z - W.cam.position.z) < 80) { W.flash(mz, [1, .78, .45], 30, 10, .05); W.fx.p(mz, { x: D.x * 2, y: D.y * 2, z: D.z * 2 }, { size: .15, grow: .6, life: .05, col: [1, .72, .35], a: .9, k: 1 }); }
    // the chance to hit: worse with the distance, at somebody who runs or ducks, and right after they were noticed
    let c = (.30 + .5 * f.skill) * exp(-d / (G[1] * 1.15)) * cl(.35 + f.on * .4); if (me) c *= (1 - .42 * cl((P.sp || 0) / 5)) * (P.crouched || W.in.crouch ? .75 : 1) * (W.drive ? .5 : 1) * .9; else c *= cl(this.ahead ?? 1, .15, 1) * exp(min(0, this.ahead ?? 0) * 1.1); /* a match that runs ahead of its plan slows down, the more the further: or nobody is left for the last rings */ const hit = random() < c;
    if (!hit) { const e = .02 + 1.1 / (d + 3); D.x += R(-e, e); D.y += R(-e, e) * .7; D.z += R(-e, e); D.normalize(); } W.fx.p(mz, { x: D.x * 170, y: D.y * 170, z: D.z * 170 }, { size: .04, grow: 0, life: min(.35, d / 170 + .02), col: [1.6, .9, .3], a: .8, k: 1, drag: 0 });
    if (me) {
      if (hit && this.clear(f)) { const k = G[0] / 100 * .40 * (f.gun === 'shotgun' || f.gun === 'double' ? cl(1.3 - d / 16, .2) : 1); this.struck(f, d); if (W.drive) { W.hurtCar(W.drive, G[0] * .5, new V3(P.p.x, P.p.y + 1, P.p.z), D.clone()); W.hurt(k * .5, q.pos, f.name); } else W.hurt(this.soak(k), q.pos, f.name); return; }
      if (d > 4 && random() < .6) W.sfxRaw.play('whiz', { p: [P.p.x + R(-1, 1), P.p.y + 1.6, P.p.z + R(-1, 1)], v: .8 });
    } else if (hit) { const dm = G[0] * (.7 + random() * .5); if (o.q && !o.q.gone) o.q.hurt(dm * .8, B.copy(o.q.pose.P[CHEST]).clone(), D.clone(), random() < .1 ? HEAD : CHEST, { kind: f.gun, by: f, dist: d, bleed: .7 }); else this.wound(o, dm, f); return; }
    const h = W.phys.ray(mz, D.clone(), 90, q); if (h && h.e && h.e.t !== 'person') { W.fx.dust(h.p, 2, .12, [.5, .47, .42], .6); if (hypot(h.p.x - P.p.x, h.p.z - P.p.z) < 30) W.sfx.play('bullet_' + ({ wood: 'wood', metal: 'metal', glass: 'glass' }[h.e.p?.snd || h.e.snd] || (h.e.t === 'car' ? 'metal' : 'dirt')), { p: h.p, v: .8 }); if (h.e.t === 'piece' && h.e.p?.g) W.des.hit(h.e, 20, h.p, D.clone(), 1); }
  }
  struck(f, d, how) { this.hurtHow = how || this.api.GUNS[f.gun]?.n || 'Bare hands'; this.hurtBy = f; this.hurtT = this.W.t; this.hurtD = d; }
  wound(o, d, by) { if (o.vest > 0) { o.vest -= d * .4; d *= .6; } o.hp -= d; if (o.hp <= 0) this.out(o, by); }

  // ---------- twice a second: those far away
  far(dt) {
    const L = this.all, W = this.W, P = this.where, Z = this.zone, n = this.alive, t = this.t, ahead = this.ahead = (n - due(t) + 1.5) / 4, pace = n < 6 ? 0 : cl(ahead, .01, 5) * .32; /* the last few are not settled by dice: they come and look for the player */ let me = 0;
    for (const f of L) {
      if (f.dead || f.air) continue; if (f.foe === 'me') me++; if (!f.q) { const l = random() < (f.gun ? .3 : .7) ? this.spot(f, f.gun ? 9 : 18) : null; if (l) this.grab(f, l); const q = f.crate; if (q && !q.up && q.y === q.g0 && hypot(q.x - f.x, q.z - f.z) < 7) { f.crate = null; this.unpack(q, f); } }
      // what they find in the houses, where nobody watches them
      if ((!f.gun || f.rank < 4) && (!f.q || !f.open && f.d > 40)) if ((f.find -= dt) < 0) { f.find = R(40, 110); const k = random(), g = pick(TIERS[k < .5 ? 0 : k < .85 ? 1 : k < .97 ? 2 : 3].filter(i => ARMS[i])); if (g && RANK[g] > f.rank) { f.gun = g; f.rank = RANK[g]; } if (random() < .35) f.vest = 100; } if (f.hp < 100 && W.t - (f.hit || 0) > 8 && !f.q) f.hp = min(100, f.hp + dt * 4);
      if (hypot(f.x - Z.x, f.z - Z.z) > Z.r) { const d = RINGS[min(this.ring, RINGS.length - 1)][3] * 100 * dt * .6; if (f.q) { f.q.hp -= d; if (f.q.hp <= 0) { f.by = null; f.byT = W.t; f.q.fall({ x: 0, y: 0, z: 0 }, null, null, 0, { tone: .4 }); } } else { f.hp -= d; if (f.hp <= 0) { this.out(f, null); continue; } } }
      if (f.q) { this.wear(f); continue; } this.reroute(f); if (f.rest > 0) { f.rest -= dt; if (f.rest <= 0) f.path = null; } else if (f.path?.length) this.walk(f, this.shrink || f.hunt > t || f.crate || hypot(f.x - this.next.x, f.z - this.next.z) > this.next.r ? 4.4 : 2.9, dt); else if ((this.paths = (this.paths || 0) + 1) < 7) this.aim(f);
    }
    this.paths = 0; this.after_ = me; this.heights.update(); this.draw_in(me, dt);
    for (let i = 0; i < L.length; i++) { const f = L[i]; if (f.dead || f.air || f.q || !f.gun) continue; for (let j = 0; j < L.length; j++) { const o = L[j]; if (i === j || o.dead || o.air || o.q) continue; const d = hypot(o.x - f.x, o.z - f.z); if (d > 48 || d > ARMS[f.gun][1]) continue; if (pace > .1 && !this.shrink && !f.crate && !(f.hunt > t) && hypot(f.x - this.next.x, f.z - this.next.z) < this.next.r) f.rest = max(f.rest || 0, .6); /* they stop to fight, but not for ever, and not where the dust is coming */ if (random() < .34 * pace * dt * (.5 + f.skill) * (.6 + f.rank * .1)) this.wound(o, R(28, 75), f); if (!f.dead) this.noise(f); break; } }
    this.bodies(P);
  }
  // Who has a body: those near the player, and those in sight a long way off, who cost little and are what a rifle is for.
  // Being in sight counts for more than being near, and whoever has a body keeps it unless somebody else needs it clearly more.
  bodies(P) {
    const W = this.W, C = W.cam.position, cap = W.q.lite ? 40 : W.q.dim ? 64 : 80, L = this.all, up = this.phase === 'air' && W.player.p.y >= 60; let have = 0;
    for (const f of L) {
      if (f.dead || f.air) continue; const d = f.d = hypot(f.x - P.x, f.z - P.z), dx = f.x - C.x, dz = f.z - C.z, l = hypot(dx, dz) || 1, on = d < SIGHT && (dx * W.fx_ + dz * W.fz_) / l > .5 && !(this.heights.perch || f.up ? this.heights.hid({ x: C.x, y: C.y - 1.5, z: C.z }, this.at(f)) : W.people.wall(C.x, C.z, f.x, f.z));
      if (on) f.sawT = this.t; f.open = on || this.t - (f.sawT ?? -99) < 6; f.score = d * (d < 34 ? .2 : f.open ? .35 : 1) * (f.q ? .7 : 1) * (f.foe === 'me' ? .3 : 1);
      if (f.q) { if (d > (f.open ? SIGHT + 25 : KEEP)) this.bare(f); else have++; }
    }
    if (up) return; const want = L.filter(f => !f.q && !f.dead && !f.air && (f.d < NEAR || f.open) && (f.d > 34 || this.t < 40 || !W.people.seen(f.x, f.z, C) || (f.bare_ = (f.bare_ || 0) + 1) > 1 || f.foe === 'me')).sort((a, b) => a.score - b.score).slice(0, 8);
    for (const f of want) {
      if (have >= cap) { const o = L.filter(o => o.q && !o.dead && o.d > (o.open ? 60 : 34) && o.foe !== 'me').sort((a, b) => b.score - a.score)[0]; if (!o || o.score < f.score) break; this.bare(o); have--; }
      if (this.dress(f)) { have++; f.bare_ = 0; } // nobody near stays unseen: better that they pop in than that nothing is there to shoot at
    }
  }
  // Shots bring others along, and when nothing has happened to the player for a while, somebody comes looking
  draw_in(me, dt) {
    const W = this.W, P = this.where, up = this.heights.perch, far = f => hypot(f.x - P.x, f.z - P.z), go = f => { const a = random() * 6.3, d = R(2, 9); f.node = f.q ? null : f.node; if (up && f.q && (f.up || f.climb || far(f) < 60 && this.heights.send(f, up))) { f.asked = this.t; return; } if (f.q && far(f) < 70) this.cut(f, P.x, P.z); else this.path(f, P.x + cos(a) * d, P.z + sin(a) * d); f.rest = 0; f.asked = this.t; }; if (this.phase === 'air' || this.down) return;
    this.camp = (W.inB || up) && !W.drive ? this.camp + dt : 0; const loud = W.player.noise > .9 && random() < .5; this.calm = me ? 0 : (this.calm || 0) + dt; let n = 0; for (const f of this.all) if (f.hunt > this.t && !f.dead) { if (f.foe) { f.hunt = 0; continue; } n++; if (this.t - f.asked > 4) go(f); } // they follow for a while, and give up when they do not find anybody
    const few = this.alive < 7; if (n > (few ? 5 : this.calm > 45 ? 3 : 2) || !few && !loud && !(this.calm > 22 && this.t > 60)) return; const f = this.all.filter(f => !f.dead && !f.air && f.gun && !f.foe && !(f.hunt > this.t) && far(f) > 16 && far(f) < (few ? 999 : loud ? 130 : this.calm > 45 ? 260 : 150)).sort((a, b) => far(a) - far(b))[0]; if (f) { f.hunt = this.t + 50; go(f); }
  }
  noise(f) { const W = this.W; if (W.t < this.shot || random() < .45) return; const d = hypot(f.x - W.cam.position.x, f.z - W.cam.position.z); if (d > 420) return; this.shot = W.t + R(.25, 1.2); const n = ARMS[f.gun][2]; for (let i = 0; i < min(4, n); i++) W.delay.push([i * .11, () => this.on && W.sfxRaw.gun(f.gun, { p: [f.x, 2, f.z], occl: .25 })]); }

  // ---------- the wall of dust
  look() {
    this.wall ||= (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, .5, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, toneMapped: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color('#c9a87c') }, uR: { value: 1 }, uB: { value: 1 } },
      vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec2 vU; varying vec3 vP; uniform float uT,uR,uB; uniform vec3 uC;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
        void main(){ float s=vU.x*floor(uR*.9+4.); vec2 p=vec2(s,vP.y*.11); float a=n(p*vec2(1.,1.)+vec2(uT*.35,-uT*.12))*.55+n(p*2.7+vec2(-uT*.5,uT*.1))*.3+n(p*7.+vec2(uT,0.))*.15;
          float d=distance(vP,cameraPosition),k=smoothstep(1.,0.,vU.y); float al=(.26+.62*a)*pow(k,.8)*smoothstep(.3,6.,d); al=max(al,.5*smoothstep(.9,0.,vP.y-cameraPosition.y+40.)*0.); gl_FragColor=vec4(uC*(.62+.6*a)*uB,clamp(al,0.,.9)); }` }); const w = new THREE.Mesh(g, m); w.frustumCulled = false; w.renderOrder = 8; return w; })(); this.scene.add(this.wall); this.dress_wall();
  }
  dress_wall() { const Z = this.zone, w = this.wall; w.position.set(Z.x, -12, Z.z); w.scale.set(max(.01, Z.r), 95, max(.01, Z.r)); w.material.uniforms.uR.value = this.R0 * .6; w.material.uniforms.uT.value = this.t; w.material.uniforms.uB.value = /night/.test(this.W.time) ? .12 : /dusk|dawn/.test(this.W.time) ? .5 : .95; }
  close(dt) {
    const Z = this.zone, S = RINGS[this.ring]; if (!S) return; this.left -= dt; if (!this.shrink) { if (this.left <= 0) { this.shrink = 1; this.left = S[1]; this.from = { ...Z }; this.W.ui.toast('The dust is closing in', 3000); this.W.sfxRaw.play('explosion_far', { v: .5 }); } }
    else { const k = cl(1 - this.left / S[1]), a = this.from, b = this.next; Z.x = a.x + (b.x - a.x) * k; Z.z = a.z + (b.z - a.z) * k; Z.r = a.r + (b.r - a.r) * k; if (k >= 1) { this.shrink = 0; this.ring++; this.ringAt = this.t; const n = RINGS[this.ring]; if (n) { this.next = this.after(Z, this.radius(this.ring)); this.left = n[0]; if (n[2] > 0) this.supply(); } else this.left = 0; } }
    const P = this.where; this.outside = hypot(P.x - Z.x, P.z - Z.z) > Z.r; if (this.outside && !this.down && !this.over && this.phase !== 'air') { this.ouch = (this.ouch || 0) + dt; if (this.ouch > 1) { this.ouch = 0; this.hurtBy = null; this.W.hurt(RINGS[min(this.ring, RINGS.length - 1)][3], null, 'The dust'); if (random() < .4) this.W.fx.dust(new V3(P.x, P.y + 1.4, P.z), 8, 2, [.6, .5, .38], 2); } } else this.ouch = 0;
  }

  // ---------- every step
  update(dt) {
    if (!this.on) return; const W = this.W, P = this.where; this.t += dt; if (this.over) W.player.v.set(0, W.player.v.y, 0); if (this.down) this.sink(dt);
    let up = 0; for (const f of this.all) { if (!f.air) continue; up++; const d = max(.01, hypot(f.tx - f.x, f.tz - f.z)), g = f.node.x === f.tx ? this.gy(f) : 0, h = f.y - g; if (!f.open && h < 90) f.open = 1; if (f.open) f.sail = min(1, (f.sail || 0) + dt * .8); f.v = (f.v || 4) + ((f.open ? 6 : 38) - (f.v || 4)) * min(1, dt * (f.open ? 2 : .5)); const k = min(1, (f.open ? 9 : 17) * dt / d); f.x += (f.tx - f.x) * k; f.z += (f.tz - f.z) * k; f.y -= f.v * dt; if (f.y <= g) { f.air = 0; f.y = g; f.x = f.tx; f.z = f.tz; } }
    if (up) this.air.draw(this.all, this.t, W.cam.position); else if (this.up) this.air.hide(); this.up = up;
    this.close(dt); this.fallen(dt); this.dress_wall(); for (const f of this.all) if (f.q) { this.body(f, dt); if (f.up) this.heights.move(f, dt); } this.slips(dt); this.guns(); if ((this.slow -= dt) < 0) { this.slow = .5; this.far(.5); this.near(P); } if ((this.tick -= dt) < 0) { this.tick = .1; this.draw(); }
  }
  // down: the eyes sink to the ground and turn to whoever it was
  sink(dt) {
    const p = this.W.player, o = this.turn; p.eye = this.low += (.42 - this.low) * min(1, dt * 5); if (!o || (o.t += dt) > 2.4) return; const q = o.f.q || o.f, dx = q.x - p.p.x, dz = q.z - p.p.z, d = hypot(dx, dz) || 1, y = (o.f.q ? o.f.q.y : p.p.y) + 1.3 - p.p.y - p.eye, a = atan2(-dx, -dz) - p.yaw, k = 1 - exp(-dt * 5);
    p.yaw += atan2(sin(a), cos(a)) * k; p.pitch += (cl(atan2(y, d), -1, 1) - p.pitch) * k;
  }
  guns() { const R = this.rack; R.begin(); for (const f of this.all) if (f.held?.m.group.visible) R.put(f.held.m); for (const l of this.loot) if (l.g && l.m) R.put(l.m); R.end(); }
  gy(f) { return f.g ??= this.W.people.floor(f.tx, f.tz); }
  near(P) { const W = this.W; for (const l of this.loot) { const d = hypot(l.x - P.x, l.z - P.z), r = l.in ? 16 : 55; if (d < r && !l.g) this.show(l); else if (d > r + 6 && l.g) this.lift(l); } if (this.phase !== 'air') for (const L of W.stream.lots) if (L.B?.inner === 2 && L.B.b?.rooms && hypot(L.x - P.x, L.z - P.z) - L.r < 6) this.house(L); }

  // ---------- on the screen and on the map
  panel(on) {
    if (!this.el) { const u = this.W.ui, m = (c, root = u.$?.hud) => { const e = document.createElement('div'); e.className = c; e.hidden = true; root?.append?.(e); return e; }; this.el = { top: m('rtop'), feed: m('rfeed'), end: m('rend', u.root) }; } for (const k of ['top', 'feed']) this.el[k].hidden = !on; this.el.end.hidden = true; this.html = ''; this.W.ui.root?.classList?.toggle('in-royale', on); this.fd = 1;
  }
  draw() {
    const e = this.el, n = this.alive, P = this.where, Z = this.next, d = max(0, hypot(P.x - Z.x, P.z - Z.z) - Z.r), last = !RINGS[this.ring], way = this.phase === 'air' ? `<em>${this.fall.open ? 'W A S D to steer' : 'W A S D to steer, Space opens the parachute'}</em>` : this.outside ? '<em class="bad">You are in the dust. Get out of it</em>' : d > 0 ? `<em>${this.shrink ? 'Run' : 'Next circle'} ${Math.round(d / 5) * 5} m</em>` : '<em class="ok">Inside the next circle</em>';
    const h = `<span><b>${n}</b> left</span><span><b>${this.kills}</b> beaten</span><span class="${this.shrink ? 'on' : ''}"><b>${last ? '0:00' : clock(max(0, this.left))}</b> ${this.shrink ? 'closing' : 'until it closes'}</span>${this.vest > 0 ? `<span><b>${Math.ceil(this.vest)}</b> vest</span>` : ''}${way}${!this.over && (this.phase === 'air' || this.t < this.said) && GOALS[this.goal] ? `<em class="rgoal">Goal: ${GOALS[this.goal][0].toLowerCase()}</em>` : ''}`; if (h !== this.html) { this.html = h; e.top.innerHTML = h; this.W.ui.root?.style?.setProperty?.('--rt', (e.top.offsetTop + e.top.offsetHeight + 8 || 96) + 'px'); /* the arrow to the circle stands below it */ }
    const k = this.feed.length; while (this.feed.length && this.t - this.feed.at(-1).t > 9) this.feed.pop(); if (this.fd || k !== this.feed.length) { this.fd = 0; e.feed.innerHTML = this.feed.map(q => `<p>${q.h}</p>`).join(''); }
    const M = this.W.map; if (d > 0 && !this.down) { const a = atan2(P.z - Z.z, P.x - Z.x), r = Z.r * .97; M.mark = { x: Z.x + cos(a) * r, z: Z.z + sin(a) * r, story: 1 }; } else M.mark = null;
  }
  // circles on both maps. X, Z: from metres to the picture, k: pixels to a metre
  rings(g, X, Z, k, big) { const c = (o, w, col, dash) => { g.beginPath(); g.arc(X(o.x, o.z), Z(o.x, o.z), max(0, o.r * k), 0, 7); g.setLineDash(dash || []); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.setLineDash([]); }; c(this.next, 2.5, '#fff'); c(this.next, 1.5, '#1e5caa', [6, 5]); c(this.zone, 4, 'rgba(255,255,255,.8)'); c(this.zone, 2.6, '#b5702a'); if (big) for (const q of this.crates) if (!q.up) { const a = X(q.x, q.z), b = Z(q.x, q.z); g.fillStyle = '#e8862a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.rect(a - 7, b - 6, 14, 12); g.fill(); g.stroke(); g.beginPath(); g.moveTo(a - 7, b - 1); g.lineTo(a + 7, b - 1); g.stroke(); } }
  things(dot) { for (const q of this.crates) if (!q.up) { dot(q.x, q.z, 5, '#fff'); dot(q.x, q.z, 3.9, '#e8862a'); } for (const l of this.loot) if (l.g) { dot(l.x, l.z, 2.6, '#fff'); dot(l.x, l.z, 1.9, COLOR[l.t] === '#e8e4d8' ? '#8a8578' : COLOR[l.t]); } }
}


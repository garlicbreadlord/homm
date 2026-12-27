// Ordinary cars with a person at the wheel, in the same streets and by the same rules as the robotaxis (robotaxi.js). What is different is the
// driver: everybody has a pace of their own, honks sooner, is frightened by shots and crashes, and gets out when somebody takes the car.
// Only a car near the player has a driver one can see. A car that was taken, wrecked or left is an ordinary car from then on, and after a
// while another one drives in its place. Away from the free game (realm, story, battle royale, flat world, friends) they are not there at all.
//   start(W), step(dt): see Taxis   cars: [T]   T.q the driver, T.man 1, T.flee seconds of fright, T.away 1 not on the map now
import * as THREE from 'three';
import { Taxis, ROADS, usable, good, place } from './robotaxi.js';
import { TOWN, lotAt } from './town.js';
import { RAPIER } from './physics.js';
const { hypot, abs, min, max, atan2, ceil, floor, random } = Math, V3 = THREE.Vector3, S = new V3(), F = new V3(), pick = a => a[floor(random() * a.length)];
const KINDS = { snow: ['offroader', 'van', 'pickup', 'offroader', 'van'] }, USUAL = ['sedan', 'wagon', 'hatchback', 'pickup', 'van', 'sedan', 'hatchback', 'wagon'], ORDINARY = /^(sedan|wagon|hatchback|pickup|van|offroader)$/;
const HUES = ['#5d7386', '#8b3a2b', '#24382c', '#c9c4b5', '#2c2c30', '#a0714a', '#3c4d63', '#d8d4c8', '#6b4636', '#9aa0a4', '#7a1f1f', '#b8b4a8'];
const NEAR = 45, SPARE = 8; // metres at which one sees who drives; how many new cars may come for lost ones
const WAITING = ['Hello? It is a road!', 'Would you mind? I have ice cream in the back!', 'You are standing in the road, you know.', 'I can wait. No, I cannot. Move!'], ROUND = ['Fine. I will go round you.', 'I am late, and you are a traffic cone. Bye!'];
const ROBBED = ['My car! That is my car!', 'All right, all right! Take it!', 'Do not hurt me! The brakes are soft!', 'Help! Somebody took my car!'], CROSS = ['Hey! I was sitting there!', 'I have only paid half of that car!', 'My lunch is in there!'];
const FRIGHT = ['What was that?!', 'Drive, drive, drive!', 'They are shooting at me!'], CRASH = ['Are you blind?!', 'My poor car!', 'Did you see that? You did that!'], LEAVE = ['I am out of here!', 'Keep the car!', 'It is going to blow!'];
const amount = W => (TOWN.old ? 0 : W.q.low ? 2 : { city: 8, harbor: 4, snow: 3 }[TOWN.id] || 6);
// a place in a street, far from all of L
function spot(L, gap) { const R = ROADS.filter(r => usable(r) && r.len > 50); if (!R.length) return null; for (let k = 0; k < 30; k++) { const r = pick(R), s = r.len * (.12 + random() * .76), dir = random() < .5 ? 1 : -1; if (!good(r, dir, s)) continue; const p = place(r, dir, s); if (L.every(o => hypot(o.x - p.x, o.z - p.z) > (o.gap || gap))) return { x: p.x, z: p.z, yaw: atan2(-p.dx, -p.dz), taxi: { r, dir, s } }; } return null; }

export class Traffic extends Taxis {
  static start(W) {
    const out = super.start(W), K = KINDS[TOWN.id] || USUAL, a = floor(random() * K.length), b = floor(random() * HUES.length); if (!out.length) return out;
    for (let i = 0; i < amount(W); i++) { const p = spot(out, 45) || spot(out, 20); if (p) out.push({ ...p, kind: K[(a + i) % K.length], color: HUES[(b + i * 5) % HUES.length], y: null, man: 1 }); } return out;
  }
  constructor(W) { super(W); this.cars = this.every.filter(T => T.man); this.full = this.cars.length; this.spare = SPARE; this.due = []; for (const T of this.cars) this.nature(T); }
  nature(T) { T.pace = .84 + random() * .28; T.f = T.pace; T.flee = T.halt = T.mad = 0; }
  get open() { const W = this.W; return this.on && !W.net?.on && W.people?.max !== 0; }
  get most() { return this.W.q.dim ? ceil(this.full * .6) : this.full; } // on Low there are fewer
  step(dt) {
    super.step(dt); const W = this.W; if (this.n % 15) return;
    // who is near enough to be seen at the wheel, the nearest first
    const P = W.drive ? W.drive.pos : W.player.p, L = this.cars.filter(T => (T.d = T.rec.v && !T.away ? hypot(T.rec.v.pos.x - P.x, T.rec.v.pos.z - P.z) : 999) < NEAR + 9).sort((a, b) => a.d - b.d), n = W.q.low ? 2 : W.q.dim ? 4 : 99; for (const T of this.cars) T.show = 0; L.slice(0, n).forEach(T => { T.show = T.d < NEAR || T.q ? 1 : 0; });
    if (this.due[0] < W.t && this.open) { this.due.shift(); this.another(); }
  }

  // ---------- before one of them drives on. true: nothing more to do for it now
  person(T, dt) {
    const W = this.W, r = T.rec, v = r.v, over = this.cars.indexOf(T) >= this.most;
    if (T.away) { if (over || !this.open || (this.n + T.id) % 20) return true; const P = W.player.p, p = spot([{ x: P.x, z: P.z, gap: 100 }, ...this.every.filter(o => !o.away).map(o => o.rec)], 30); if (!p) return true; const { taxi, ...at } = p; Object.assign(r, at, { y: this.high(p.x, p.z) + .12, q: null, v0: null, bl: r.hue }); W.fleet.recs.push(r); T.away = T.off = 0; T.body = null; this.nature(T); this.way(T, taxi); return true; }
    if (!W.fleet.recs.includes(r)) { this.lose(T, v); return true; } // somebody took it out of the world
    if (v && v === W.drive) { this.taken(T, v); return true; }
    if (!this.open || (over || T.off) && this.unseen(v?.pos || r)) { this.hide(T); return true; }
    if (T.off) { if (v) v.auto = { st: 0, th: 0, br: 1 }; if (T.q && v) this.sit(T, v); return true; } // lost: waits until nobody looks
    if (!v) { if (T.q) this.empty(T); this.quiet(T); T.f = T.pace; T.flee = 0; const P = W.drive ? W.drive.pos : W.player.p; if ((this.n + T.id) % 3 && hypot(r.x - P.x, r.z - P.z) > 110 && T.body === v) { T.lag = (T.lag || 0) + dt; return true; } return false; } // far away every third step will do
    const q = T.q; if (v !== T.body) { T.hp = v.hp; T.tip = 0; } if (q?.gone) T.q = null; else if (q && (q.rag || q.hp <= 0 || q.toad || q.ice)) { this.free(T, v); this.lose(T, v); return true; } // the driver was hit: it rolls to a stop
    if (v.wreck || v.flood || v.fire > 0 || v.leak || v.hp < 90) { this.leave(T, v, LEAVE); return true; }
    T.tip = 1 - 2 * (v.q.x * v.q.x + v.q.z * v.q.z) < .5 ? T.tip + dt : 0; if (T.tip > 2) { this.leave(T, v, CRASH); return true; }
    const lost = T.hp - v.hp, P = W.drive ? W.drive.pos : W.player.p, d = hypot(P.x - v.pos.x, P.z - v.pos.z); T.hp = v.hp;
    if (q && d < 6 && v.doors?.some(D => D.to > 0 && !D.off)) { this.leave(T, v, ROBBED); return true; } // somebody opens a door
    if (lost > 2) { // shot at or run into by the player; a bump of their own only makes them stop for a moment
      const crash = W.drive && d < 9, shot = !W.drive && d < 90 && W.t - (W.next || -9) < 1.5; if (crash || shot) { T.mad++; if (T.mad > 2 || v.hp < 170 || random() < .3) { this.leave(T, v, crash ? CRASH : LEAVE); return true; } this.fright(T, 10 + random() * 6, crash ? CRASH : FRIGHT); } else if (lost > 6) { T.halt = 1.6; this.horn(v); } }
    if (q?.threat) { q.threat = null; if (!(T.flee > 0)) this.fright(T, 7 + random() * 4); } // heard a shot
    if (T.flee > 0) { T.flee -= dt; T.jam = T.b && (v.fs || 0) < .6 ? (T.jam || 0) + dt : 0; if (T.jam > 2.5 && q) { T.jam = 0; this.leave(T, v, LEAVE); return true; } } // no way out: on foot, then
    if (T.halt > 0) T.halt -= dt; T.f = T.halt > 0 ? 0 : T.pace * (T.flee > 0 ? 1.55 : 1); if ((this.n + T.id) % 90 === 0) v.on = !!W.dark?.();
    if (T.show && !T.q && !W.realm?.on) this.enter(T, v); else if (!T.show && T.q) this.empty(T); if (T.q) this.sit(T, v); v.who = T.q; return false;
  }
  unseen(p) { const W = this.W, P = W.drive ? W.drive.pos : W.player.p, d = hypot(p.x - P.x, p.z - P.z); return d > 60 && !W.people?.seen(p.x, p.z, W.cam.position) || d > 150; }
  // where streets meet, one of the two goes first; robotaxis always do
  yields(T, p) { const r = T.rec; return this.every.some(o => { if (o === T || o.off || o.away || o.man && o.id > T.id) return false; const x = o.rec.x - r.x, z = o.rec.z - r.z; return x * x + z * z < 90 && x * p.dx + z * p.dz > 1 && abs(Math.cos(o.rec.yaw - r.yaw)) < .7; }); }

  ghost(T, dt) { super.ghost(T, dt + (T.lag || 0)); T.lag = 0; }
  // Only for what can stand on the road, barriers and crates: to look at all the houses for every ray costs more than the rest of the car
  feel(T, v) { if (T.man) { const x = v.pos.x, z = v.pos.z, S = this.near_ ||= Object.create(this.W.stream, { W: { value: { buildings: [] } } }); S.W.buildings = this.W.buildings.filter(B => B.isProp && hypot(B.x - x, B.z - z) < B.r + 32); } return super.feel(T, v); }
  probe(T, o, d, l, v) {
    if (!T.man) return super.probe(T, o, d, l, v); const R = this.R_ ||= new RAPIER.Ray(o, d), M = this.W.phys; R.origin = o; R.dir = d; const h = M.w.castRay(R, l, true, undefined, undefined, undefined, v.body3); const e = h && M.map.get(h.collider.handle); const f = this.near_.ray(o, d, h ? h.timeOfImpact : l); return f || (e && e.t !== 'player' ? { t: h.timeOfImpact, e } : null);
  }

  // ---------- the driver
  enter(T, v) { const W = this.W; if (!v.seat || v.wreck) return null; const q = W.people?.spawn(v.pos.x, v.pos.z, { yaw: T.rec.yaw }); if (!q) return null; q.asked = 1; q.pup = { x: q.x, y: q.y, z: q.z, yaw: T.rec.yaw, v: 0, car: v, turn: 0 }; T.q = q; this.sit(T, v); return q; }
  // rider.js makes the pose; here only where they are
  sit(T, v) { const u = T.q.pup; if (!u) return; const p = v.pos, y = T.rec.yaw; S.fromArray(v.seat).applyQuaternion(v.q); u.car = v; u.x = p.x + S.x; u.y = p.y + S.y - 1.2; u.z = p.z + S.z; u.yaw = y; u.turn = max(-1.1, min(1.1, (v.steer || 0) * 1.9)); }
  empty(T) { const q = T.q; T.q = null; if (T.rec.v) T.rec.v.who = null; if (T.body) T.body.who = null; if (q && !q.gone) this.W.people.remove(q); }
  // no longer held by the car
  free(T, v) { const q = T.q, C = this.W.people.crowd; T.q = null; v.who = null; q.pup = null; q.nohead = 0; if (C.cut && q.slot >= 0) C.cut[q.slot] = 0; q.still = q.mine = false; q.duck = 0; return q; }
  tell(q, L) { const W = this.W, P = W.drive ? W.drive.pos : W.player.p; if (q && hypot(q.x - P.x, q.z - P.z) < 24 && !W.talk?.q) W.talk?.tell(q, pick(L), 2600); }
  // out on the driver's side, or on the other when a wall or the player is there
  out(T, v) {
    const W = this.W, q = this.free(T, v), P = W.player.p, w = v.size[0] / 2 + .6, l = v.body3.linvel(); let x, z; S.set(1, 0, 0).applyQuaternion(v.q);
    for (const k of [-1, 1]) { x = v.pos.x + S.x * w * k; z = v.pos.z + S.z * w * k; q.yaw = atan2(-S.x * k, -S.z * k); if (!lotAt(x, z, .3) && (W.drive || hypot(P.x - x, P.z - z) > .8)) break; }
    q.x = q.px = x; q.z = q.pz = z; q.y = q.fy = W.people.floor(x, z); q.vx = q.vz = q.v = 0; q.state = 'walk'; q.afar = 1; q.go(null); W.people.place(q); if (hypot(l.x, l.z) > 6) q.fall({ x: l.x * .5, y: .3, z: l.z * .5 }, null, null, 0, { tone: .6 }); return q;
  }
  runs(q, from) { if (!q.rag) q.scare({ x: from.x, z: from.z }, 11 + random() * 5, 1); this.W.people.voice(q, random() < .5 ? 'voice_scream' : 'voice_fright'); }
  // gets out by themselves and runs; the car stays where it is
  leave(T, v, L) {
    const W = this.W, P = W.drive ? W.drive.pos : W.player.p, wreck = v.wreck; if (T.q) { const q = this.out(T, v); v.swing?.(0, 1.2); W.sfx.play('cardoor_open', { p: [v.pos.x, v.pos.y + .8, v.pos.z], v: .9 }); if (wreck && !q.rag) { q.hp = min(q.hp, 60); q.fall({ x: S.x * -1.5, y: .8, z: S.z * -1.5 }, null, null, 0, { tone: .6 }); } this.runs(q, hypot(P.x - q.x, P.z - q.z) < 40 ? P : v.pos); this.tell(q, L); } W.log.push(['driver', 'left']); this.lose(T, v);
  }
  // the player sits in it now: that is stealing, and Officer Hale hears of it as he does of an emptied till
  taken(T, v) {
    const W = this.W; if (!T.q) this.enter(T, v); if (T.q) { const q = this.out(T, v); if (random() < .65 || q.rag) { this.runs(q, v.pos); this.tell(q, ROBBED); } else { q.state = 'greet'; q.greet = 3.4; q.face = atan2(-(v.pos.x - q.x), -(v.pos.z - q.z)); W.people.voice(q, 'voice_ouch', .8); this.tell(q, CROSS); } }
    W.log.push(['driver', 'robbed']); W.law?.write('stole', 2); v.si = 0; this.lose(T, v);
  }
  fright(T, t, L) { const q = T.q; T.flee = max(T.flee, t); T.halt = 0; T.hush = this.W.t + 6; if (q && L) { this.W.people.voice(q, 'voice_fright'); this.tell(q, L); } }
  // the player stands in the way and does not move
  angry(T, b) { T.honks = this.W.t - (T.honkT || 0) < 12 ? T.honks + 1 : 1; T.honkT = this.W.t; if (T.honks < 2) return; this.tell(T.q, T.honks > 3 ? ROUND : WAITING); if (T.honks > 3) T.avoid = [...T.avoid.slice(-3), { x: b.x, z: b.z, w: .7, l: .7, till: this.W.t + 15 }]; }

  // ---------- coming and going
  quiet(T) { T.hum?.stop(.3); T.mot?.stop(.3); T.hum = T.mot = null; }
  hide(T) { const r = T.rec, F = this.W.fleet; this.empty(T); this.quiet(T); if (r.v) r.v.auto = null; if (F.recs.includes(r)) F.remove(r.v || r); T.body = null; T.away = 1; T.v = 0; }
  // an ordinary car from now on
  lose(T, v) { const r = T.rec; if (T.q) this.empty(T); this.quiet(T); if (v) { v.auto = v.who = null; } r.man = r.taxi = 0; T.off = 1; for (const k of ['every', 'cars']) this[k] = this[k].filter(o => o !== T); if (this.spare-- > 0) this.due.push(this.W.t + 60 + random() * 60); }
  // painted like one that is parked somewhere. There is room for only so many of a kind (Cars.warm)
  another() {
    const W = this.W, R = W.fleet.recs, o = pick(R.filter(r => ORDINARY.test(r.kind) && !r.own && !r.wreck)), K = o && W.fleet.kinds[o.kind]; if (!K || R.filter(r => r.kind === o.kind).length > K.m[0].instanceMatrix.count - 4) return; const id = this.id = (this.id || 1000) + 1;
    const T = { rec: { kind: o.kind, hex: o.hex, tint: o.tint, hue: o.hue, i: 't' + id, x: 0, y: 0, z: 0, yaw: 0, v: null, man: 1, taxi: 1 }, id, v: 0, body: null, avoid: [], wait: 0, stuck: 0, hail: 0, rest: 0, seen: 0, man: 1, off: 0, away: 1 }; this.nature(T); this.every = [...this.every, T]; this.cars.push(T);
  }
  // the engine, too, under the sound of the tyres
  sound(T, v, s, me) { super.sound(T, v, s, me); const R = this.W.sfxRaw; if (!T.man || !R?.ready) return; T.mot ||= R.loop(/van|pickup|offroader/.test(v.kind) ? 'eng_van_0' : 'eng_sedan_0', { p: [v.pos.x, v.pos.y, v.pos.z], v: 0 }); T.mot.set({ p: [v.pos.x, v.pos.y + .5, v.pos.z], v: .3 + (v.th || 0) * .35, rate: 1 + max(0, s) * .1 }); }
}

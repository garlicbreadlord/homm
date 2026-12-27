// Samurai, ninjas and the clay army of the Japanese map (SPEC.era 'japan'). Samurai guard castle, temple and streets; ninjas come out of a
// puff of smoke and go for them; the soldiers of clay stand in their tomb until somebody comes too near, and some nights' work brings
// a few of them down into the town, where everybody living is their enemy. Samurai and ninjas leave the player alone unless struck.
//   W.warriors = new Warriors(W, scene, {adopt})   update(dt) in the fixed step, after the people   draw()   n: how many it has called up
//   enlist(q, side, {asleep}) makes a fighter of a person: side 'samurai' | 'ninja' | 'clay'
//   raid(side) sends a band; the tests use it. Everything rests in matches, in the story and beyond the arches.
import { Vector3 as V3 } from 'three';
import { SPEC } from './maps/index.js';
import { CHEST, HAR } from './figure.js';
import { lay } from './holdgun.js';
import { GunRack } from './gunrack.js';
import { makeWeapon } from './weapons.js';
import { lotAt } from './town.js';
const { hypot, sin, cos, atan2, min, max, abs, random, PI } = Math, R = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0], wrap = a => atan2(sin(a), cos(a));
const SW = .42, HIT = .17, REACH = 1.75; // a blow: how long it takes, how long before its end it lands, how far it reaches
const KIND = { samurai: { hp: 150, v: 3.7, dmg: 46, me: .15, every: 1.25, parry: .42, see: 24, name: 'A samurai' }, ninja: { hp: 95, v: 4.7, dmg: 36, me: .11, every: .95, parry: .28, see: 26, name: 'A ninja', stars: 1 }, clay: { hp: 185, v: 3, dmg: 52, me: .17, every: 1.6, parry: .16, see: 24, name: 'A soldier of clay' } };
const SIDE = { samurai: 'samurai', ninja: 'ninja', terracotta: 'clay' };
const CRY = { samurai: ['For the castle!', 'Stand and fight!', 'You will not pass!', 'To me! To me!'], ninja: ['...', 'Now.', 'Too slow.'], mad: ['You dare?', 'So be it!', 'Then draw!'], over: ['It is done.', 'Quiet again. Good.', 'Back to your posts.'] };
export class Warriors {
  constructor(W, scene, api) { this.W = W; this.rack = new GunRack(scene, { makeWeapon, ...api }); this.list = []; this.stars = []; this.wait = R(35, 60); this.turn = 0; this.on = SPEC?.era === 'japan'; }
  get off() { const W = this.W; return !this.on || !W.people?.on || W.people.max === 0 || W.royale?.on || W.realm?.on || W.story?.on || W.flat?.on || W.net?.on; }
  get most() { const q = this.W.q; return q.low || q.lite ? 4 : q.dim ? 6 : 9; }
  get n() { return this.list.filter(q => q.war.raid && !q.war.dead).length; }

  // ---------- who fights
  enlist(q, side, o = {}) {
    if (q.war || !KIND[side]) return q; const K = KIND[side], me = this, w = q.war = { side, K, foe: null, cd: R(.2, .8), sw: 0, think: R(0, .3), mad: 0, home: { x: q.x, z: q.z, yaw: q.yaw }, gun: 'katana', ...o }; q.hp = K.hp; q.brave = 1; q.pace = max(q.pace, 1.2); this.list.push(q); if (side === 'clay') { q.asked = 1; q.met = 1; q.mute = 1; }
    const hurt = q.hurt; q.hurt = function (d, p, dir, part, h = {}) { const by = h.by; if (me.mine(h)) me.struck(this, by); else if (w.asleep) me.wake(this); if (side === 'clay' && p) me.dust(p, 5); return hurt.call(this, d, p, dir, part, h); }; const scare = q.scare; q.scare = function (p, t, h) { if (w.foe || side === 'clay') return; return scare.call(this, p, t, h); }; return q;
  }
  // did a warrior or the player do it? Things that fall on them, fires, wizards and cars that drive themselves are nobody's insult
  mine(h) { const W = this.W; if (h.by) return true; if (h.kind === 'thrown') return false; if (h.kind === 'car') return !!W.drive; if (/^(fire|frost|gust)$/.test(h.kind || '')) return W.item?.id === 'wand'; return true; }
  struck(q, by) { const w = q.war, T = this.W.t; if (w.asleep) { q.stone = 0; this.wake(q); } if (by && by.war) { if (!w.foe || w.foe === 'me') w.foe = by; return; } if (w.mad < T && w.side !== 'clay' && q.hp > 0) this.W.people.say(q, pick(CRY.mad)); w.mad = T + 18; w.foe = 'me'; for (const o of this.list) if (o !== q && o.war.side === w.side && !o.war.asleep && hypot(o.x - q.x, o.z - q.z) < 14) o.war.mad = T + 12; }
  // everybody dressed for it who walks into the neighbourhood
  scan() { for (const q of this.W.people.list) { const side = SIDE[q.L?.costume]; if (side && !q.war && !q.net && !q.fighter && !q.job) this.enlist(q, side, q.post?.clay ? { asleep: 1 } : {}); } }
  dust(p, n = 10, k = 1) { const W = this.W; W.fx.dust(p, n, .22 * k, [.62, .42, .28], .7); }
  wake(q, d = 0) {
    const w = q.war, W = this.W; if (!w.asleep || w.waking) return; w.waking = 1; W.delay.push([d, () => { if (q.gone) return; w.asleep = 0; q.stone = 0; w.woke = W.t; q.hp = w.K.hp; const p = new V3(q.x, q.pos.y + 1.2, q.z); this.dust(p, W.q.low ? 6 : 16, 1.3); W.sfx.play('crash_stone_m', { p, v: .9 }); W.sfx.play('crash_stone_m', { p, v: .6 }); }]);
    for (const o of this.list) if (o !== q && o.war.asleep && !o.war.waking && hypot(o.x - q.x, o.z - q.z) < 6.5) this.wake(o, d + R(.35, 1.3));
  }

  // ---------- bands that come by themselves
  raid(side, near) {
    const W = this.W, M = W.people, P = W.player.p; if (!M.around?.length) return 0; const far = near || side === 'ninja' ? [14, 30] : [34, 62], L = M.around.filter(a => !(a.path && a.lot != null) && hypot(a.x - P.x, a.z - P.z) > far[0] && hypot(a.x - P.x, a.z - P.z) < far[1] && (near || side === 'ninja' || !M.seen(a.x, a.z, W.cam.position))); if (!L.length) return 0;
    let a = pick(L); if (side === 'ninja') { const S = this.list.filter(q => q.war.side === 'samurai' && !q.rag && q.hp > 0 && hypot(q.x - P.x, q.z - P.z) < 45); if (S.length) { const s = pick(S); a = L.sort((u, v) => abs(hypot(u.x - s.x, u.z - s.z) - 9) - abs(hypot(v.x - s.x, v.z - s.z) - 9))[0]; } }
    const n = min(this.most - this.n, side === 'ninja' ? 2 + (random() < .5) : 3 + (random() < .4)); let k = 0; for (let i = 0; i < n; i++) { if (M.crowd.free.length < 3) break; const x = a.x + sin(i * 2.4) * 1.3 * (i > 0), z = a.z + cos(i * 2.4) * 1.3 * (i > 0); if (lotAt(x, z, .3)) continue; const q = M.spawn(x, z, { mine: true, costume: side === 'clay' ? 'terracotta' : side, yaw: atan2(-(P.x - x), -(P.z - z)) }); if (!q) break; k++; this.enlist(q, side, { raid: 1, till: W.t + 150 }); if (side === 'ninja') this.smoke(q); } return k;
  }
  smoke(q) { const W = this.W, p = { x: q.x, y: q.y + .9, z: q.z }; W.magic?.poof(p, [.55, .55, .6], 1); W.fx.dust(new V3(p.x, p.y, p.z), W.q.low ? 6 : 14, .4, [.45, .45, .48], 1.2); }
  // a band of samurai comes when clay walks in the streets and nobody is there to meet it
  help() { const c = this.list.find(q => q.war.side === 'clay' && q.war.raid); if (c && this.list.filter(q => q.war.side === 'samurai').length < 2) this.raid('samurai'); }

  // ---------- the fight
  pos(f) { const P = this.W.player.p; return f === 'me' ? P : f; }
  alive(f) { return f === 'me' ? this.W.player.hp > 0 && !this.W.creative?.spec : f && !f.gone && f.hp > 0 && !f.rag; }
  foe(q) {
    const w = q.war, W = this.W, P = W.player.p; let b = null, bd = w.K.see; const try_ = (f, k = 1) => { const p = this.pos(f), d = hypot(p.x - q.x, p.z - q.z) * k * (f === w.foe ? .7 : 1) * (f === 'me' && w.mad > W.t ? .4 : 1); if (d < bd && this.alive(f) && abs((p.y ?? q.y) - q.y) < 4) { bd = d; b = f; } };
    if (w.side === 'clay' || w.mad > W.t) try_('me'); for (const o of this.list) if (o !== q && o.war.side !== w.side && !o.war.asleep) { let c = 0; for (const x of this.list) if (x !== q && x.war.foe === o) c++; try_(o, 1 + c * .35); } return b;
  }
  think(q, dt) {
    const W = this.W, T = W.t, w = q.war, K = w.K; w.cd -= dt; if (q.gone || q.slot < 0) return; if (q.hp <= 0 || q.rag || q.state === 'rise' || q.state === 'crawl' || q.ice || q.toad) { q.arms = null; w.sw = 0; if (q.hp <= 0 && !w.dead) { w.dead = 1; if (w.side === 'clay') { const p = new V3(q.x, q.pos.y + .8, q.z); this.dust(p, W.q.low ? 8 : 20, 1.6); W.sfx.play('crash_stone_m', { p, v: .8 }); } } return; }
    if (w.asleep) { q.stone ||= 1; q.arms ||= { arm: 1, gun: 'katana', aim: 0, pitch: 0, sw: 0 }; q.greet = 0; q.fear = 0; q.look && (q.look[0] = q.look[1] = 0); const P = W.player.p, d = hypot(P.x - q.x, P.z - q.z); if (d < (W.player.crouched || W.in.crouch ? 2.6 : 5.2) && abs(P.y - q.y) < 2.5 && this.alive('me') && !this.off) this.wake(q, .15); return; }
    if (w.woke && T - w.woke < .7) return; if ((w.think -= dt) < 0) { w.think = R(.22, .4); const f = this.off ? null : this.foe(q); if (f && !w.foe) { if (T - (this.cry || -9) > 4 && w.side !== 'clay') { this.cry = T; W.people.say(q, pick(CRY[w.side])); } w.cd = max(w.cd, .35); } w.foe = f; }
    const f = w.foe; if (!f || !this.alive(f)) { w.foe = null; this.rest(q, dt); return; }
    const p = this.pos(f), dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1, yaw = atan2(-dx, -dz), l = q.led || (q.led = {}); if (q.state !== 'led') { q.leave?.(); q.state = 'led'; } q.fear = 0; q.duck = 0; q.greet = 0; q.arms ||= { arm: 1, pitch: 0 }; q.arms.gun = w.gun; q.arms.aim = 1; w.peace = 0;
    if ((w.side_ = (w.side_ ?? 0) - dt) < 0) { w.side_ = R(.7, 1.6); w.dir = pick([-1, 1, 0]); w.back = random() < .3 ? 1 : 0; }
    const near = REACH * .82, blocked = d > 3 && (w.see_ = (w.see_ || 0) - dt) < 0 ? (w.see_ = .5, w.wall = W.people.wall(q.x, q.z, p.x, p.z)) : w.wall; l.yaw = yaw;
    if (d > near + .35) { if (blocked && d > 3) { const c = W.people.follow(q, p, d); l.x = c.x; l.z = c.z; l.yaw = null; } else { const s = d > 5 ? 0 : w.dir * .9; l.x = p.x - dx / d * near - dz / d * s; l.z = p.z - dz / d * near + dx / d * s; } l.v = d > 4 ? K.v : 2.2; if (w.cd > .5 && d < 4.2) { l.v = 1.4; l.x = q.x - dz / d * (w.dir || 1) * 2; l.z = q.z + dx / d * (w.dir || 1) * 2; } }
    else if (d < 1 || w.back && w.cd > .4) { l.x = q.x - dx / d * 2; l.z = q.z - dz / d * 2; l.v = 1.5; } else if (w.dir && w.cd > .25) { l.x = q.x - dz / d * w.dir * 2; l.z = q.z + dx / d * w.dir * 2; l.v = 1.1; } else l.v = 0;
    if (w.sw > 0) { const was = w.sw; w.sw -= dt; if (d < 2.4) l.v = d > 1.3 ? 1.6 : 0; if (was > HIT && w.sw <= HIT) this.blow(q, f, d, dx / d, dz / d); }
    else if (d < REACH + .25 && w.cd <= 0 && abs(wrap(yaw - q.yaw)) < .6) { w.sw = SW; w.cd = K.every * R(.8, 1.5); W.sfx.play('katana_swing', { p: q.pos, v: .6, rate: w.side === 'clay' ? .82 : 1 }); }
    else if (K.stars && d > 5 && d < 17 && !blocked && w.cd <= 0 && random() < dt * 1.3 && abs(wrap(yaw - q.yaw)) < .4) { w.cd = R(1.1, 2); w.throw = SW; w.gun = 'star'; w.sw = 0; W.delay.push([.2, () => { if (!q.gone && !q.rag && q.hp > 0 && this.alive(f)) this.throw(q, f); }]); W.delay.push([.55, () => { w.gun = 'katana'; }]); }
    q.arms.sw = max(0, w.sw, w.throw = max(0, (w.throw || 0) - dt)); if (w.side === 'ninja' && q.hp < 38 && !w.fled && random() < dt * .8) { w.fled = 1; this.smoke(q); this.drop(q); W.people.remove(q); }
  }
  blow(q, f, d, ux, uz) {
    const W = this.W, w = q.war, K = w.K; if (d > REACH + .45) return; const p = this.pos(f), y = (f === 'me' ? p.y : f.pos.y) + 1.15, at = new V3(p.x - ux * .22, y, p.z - uz * .22);
    if (f === 'me') { if (W.drive) { W.hurtCar?.(W.drive, 14, at, new V3(ux, 0, uz)); W.sfx.play('sword_clang', { p: at, v: .7 }); return; } const it = W.item?.id, up = /katana|sword|rapier|saber|axe|crowbar/.test(it || '') && W.t < (W.next || 0) + .12, s = sin(W.player.yaw), c = cos(W.player.yaw), front = ux * s + uz * c > .35; if (up && front) { this.clang(at); w.cd += .5; W.ui.subtitle?.('Parried!', 700); return; } W.hurt(K.me * R(.85, 1.15), { x: q.x, y: q.y + 1.2, z: q.z }, K.name); W.sfx.play('flesh_hit', { p: at, v: .8 }); return; }
    const o = f.war, facing = o && sin(f.yaw) * ux + cos(f.yaw) * uz > .3; if (o && facing && !(o.sw > 0) && random() < o.K.parry) { this.clang(at); w.cd += .35; q.vx -= ux * 1.6; q.vz -= uz * 1.6; f.vx += ux * 1.2; f.vz += uz * 1.2; return; }
    f.hurt(K.dmg * R(.8, 1.2), at, new V3(ux, .05, uz), CHEST, { kind: 'katana', by: q, force: f.hp - K.dmg < 0 ? 95 : 30 }); if (f.hp <= 0) w.won = (w.won || 0) + 1;
  }
  clang(p) { const W = this.W; W.sfx.play('sword_clang', { p, v: .9, rate: R(.92, 1.1) }); for (let i = 0; i < (W.q.low ? 4 : 9); i++) W.fx.p(p, { x: R(-2.4, 2.4), y: R(-.4, 2.6), z: R(-2.4, 2.4) }, { size: .018, grow: 0, life: R(.12, .3), col: [2.2, 1.5, .6], a: 1, k: 1 }); }
  throw(q, f) {
    const W = this.W, p = this.pos(f), o = new V3().copy(q.pose.P[HAR]); o.y += .1; const T = new V3(p.x, (f === 'me' ? p.y : f.pos.y) + 1.15, p.z), d = o.distanceTo(T), e = .035, v = T.sub(o).normalize(); v.x += R(-e, e); v.y += R(-e, e) + d * .0035; v.z += R(-e, e); const t_ = this.rack.take('star'), m = t_.group; m.position.copy(o); this.stars.push({ t_, m, v: v.multiplyScalar(24), t: 1.6, q, f }); W.sfx.play('star_throw', { p: o, v: .7 });
  }
  fly(dt) {
    const W = this.W; for (let i = this.stars.length; i--;) {
      const s = this.stars[i]; if (s.stuck != null) { if ((s.stuck -= dt) < 0) { this.stars.splice(i, 1); } continue; } s.t -= dt; s.v.y -= 2.5 * dt; const o = s.m.position, l = s.v.length() * dt, n = s.v.clone().normalize(), h = W.phys.ray(o.clone(), n.clone(), l + .05, s.q); s.m.rotation.y += dt * 38; let hit = 0;
      for (const f of ['me', ...this.list]) { if (f === s.q || f !== 'me' && (f.war.side === s.q.war.side || f.hp <= 0 || f.rag)) continue; if (f === 'me' && s.f !== 'me') continue; const p = this.pos(f), y = f === 'me' ? p.y : f.pos.y; if (hypot(o.x - p.x, o.z - p.z) < .42 && o.y > y && o.y < y + 1.85) { if (f === 'me') W.hurt(.07, { x: s.q.x, y: s.q.y + 1.2, z: s.q.z }, 'A ninja'); else f.hurt(20, o.clone(), n, CHEST, { kind: 'star', by: s.q }); hit = 1; break; } }
      if (hit || s.t < 0) { this.stars.splice(i, 1); continue; } if (h && h.e?.t !== 'person') { o.copy(h.p); s.stuck = 12; W.sfx.play('arrow_hit', { p: o, v: .4 }); continue; } o.addScaledVector(s.v, dt);
    }
  }
  // nobody left to fight: sheathe, go back
  rest(q, dt) {
    const W = this.W, w = q.war, P = W.player.p, l = q.led; if (w.raid) { if (w.side === 'clay') { const d = hypot(P.x - q.x, P.z - q.z); w.peace = 0; if (d < 80 && !this.off) { if (q.state !== 'led') { q.leave?.(); q.state = 'led'; q.led = {}; } const c = W.people.follow(q, P, d); q.led.x = c.x; q.led.z = c.z; q.led.v = 1.7; q.led.yaw = null; q.arms = { arm: 1, gun: 'katana', aim: 0, pitch: 0, sw: 0 }; } } if (W.t > w.till && hypot(P.x - q.x, P.z - q.z) > 22 || this.off || hypot(P.x - q.x, P.z - q.z) > 95) { if (w.side === 'ninja' && !this.off) this.smoke(q); this.drop(q); W.people.remove(q); return; } if (w.side === 'clay') return; }
    if (q.state !== 'led') return; w.peace = (w.peace || 0) + dt; if (w.peace < 1.2) { l.v = 0; return; } q.arms = null; if (w.won && w.side === 'samurai' && random() < .6 && W.t - (this.cry || -9) > 6) { this.cry = W.t; W.people.say(q, pick(CRY.over)); } w.won = 0;
    if (w.side === 'ninja' && w.raid) { this.smoke(q); this.drop(q); W.people.remove(q); return; }
    if (q.post || w.side === 'clay' && !w.raid) { const h = w.home, d = hypot(h.x - q.x, h.z - q.z); w.back_ = (w.back_ || 0) + dt; if (d < .5 || w.back_ > 40) { if (w.back_ > 40) { q.x = h.x; q.z = h.z; } w.back_ = 0; q.state = 'stand'; q.led = null; q.yaw = w.side === 'clay' ? h.yaw : q.yaw; if (w.side === 'clay') { w.asleep = 1; w.waking = 0; w.woke = 0; } return; } const c = d > 6 && W.people.wall(q.x, q.z, h.x, h.z) ? W.people.follow(q, h, d) : h; l.x = c.x; l.z = c.z; l.v = d > 4 ? 2 : min(1.3, d * 1.2 + .2); l.yaw = null; return; }
    q.led = null; q.state = q.still ? 'stand' : 'walk'; if (!q.still) q.go(null);
  }
  drop(q) { q.arms = null; }

  update(dt) {
    if (!this.on) return; const W = this.W; for (let i = this.list.length; i--;) { const q = this.list[i]; if (q.gone || q.slot < 0) { this.drop(q); this.list.splice(i, 1); } } if ((this.t = (this.t || 0) - dt) < 0) { this.t = .4; if (!this.off) this.scan(); }
    for (const q of [...this.list]) this.think(q, dt); this.fly(dt); if (this.off || !W.play || W.player.hp <= 0) return;
    // who lives here runs from the clay
    if ((this.fright = (this.fright ?? 1) - dt) < 0) { this.fright = 1.3; for (const c of this.list) if (c.war.side === 'clay' && !c.war.asleep && c.hp > 0 && !c.rag) for (const q of W.people.list) if (!q.war && !q.fear && !q.rag && hypot(q.x - c.x, q.z - c.z) < 11) q.scare({ x: c.x, z: c.z }, R(6, 10)); }
    // ninjas and clay in turn, the first of them soon
    if (this.list.some(q => q.war.raid && !q.war.dead)) { this.wait = max(this.wait, 25); if ((this.aid = (this.aid ?? 6) - dt) < 0) { this.aid = 14; this.help(); } return; } if (W.guide?.on || W.drive && abs(W.drive.fs || 0) > 8) return; if ((this.wait -= dt) > 0) return; this.wait = R(70, 130); if (this.raid(this.turn++ % 2 ? 'clay' : 'ninja')) W.log.push(['raid', this.turn]); else this.wait = 12;
  }
  draw() {
    if (!this.on) return; const K = this.rack; K.begin(); for (const q of this.list) { const w = q.war, id = q.arms?.gun; if (!id || q.rag || q.hp <= 0 || q.gone || q.vis === false) continue; const t = (w.g ||= {})[id] ||= K.take(id); if (lay(q, t.group)) K.put(t); } for (const s of this.stars) K.put(s.t_); K.end();
  }
}

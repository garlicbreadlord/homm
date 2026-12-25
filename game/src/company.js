// Company: somebody the player has helped comes along when asked, gets into the car beside them, and does not run when a monster comes.
// They fetch what they have at hand, a bat or a pan, and hit it. It can turn on them; then they go down, get up, and have had enough after
// two such blows. Nobody dies of it. The large ones they leave to the player, and an arch is where they wait.
//   W.pals = new Company(W, scene)   join(q), leave(q): Talk calls these   friend(q)   update(dt)
//   struck(q, k, c): a creature that goes for q lands a blow   list: [{q, step, foe, hurt}]
import * as THREE from 'three';
import { seats } from './rider.js';
import { BUMP, FAST, CHAT } from './favors.js';
import { HAR } from './figure.js';
import { lay } from './holdgun.js';
const { hypot, sin, cos, min, max, abs, PI, random, atan2 } = Math, V3 = THREE.Vector3, S = new V3(), F = new V3(), E = new THREE.Euler(), pick = a => a[random() * a.length | 0];
const DARES = /^(walker|hound|zombie|dragger|watcher|weaver|boar)$/, MOST = 2, SWING = .38, EVERY = 1.15, BLOW = 15, REACH = 1.15;
const GO = ['Leave them alone!', 'Not on my street!', 'Get away from there!', 'I have got this side!'], BIG = ['No. No, no, no. That one is yours.', 'I am right behind you. Well behind you.'], WON = ['Did you see that? Did you SEE that?', 'And stay down!', 'I am going to feel that tomorrow.', 'We are good at this. Why are we good at this?'],
  OUCH = ['It bit me! It actually bit me!', 'Ow! Hey!', 'I am fine! I am not fine!'], DONE = ['That is enough for me. I am going home to sit down.', 'Sorry. I need a doctor and a sandwich.'], ARCH = ['I am not going in there. I will wait here.', 'You go. I will hold your coat.'], BACK = ['You were gone for a minute. Or a week. It did not feel right.', 'You came back! I had started to plan the speech.'],
  ONE = 'There is only one seat in that.', FULL = 'I think you have enough company.';

export class Company {
  constructor(W, scene) { this.W = W; this.scene = scene; this.list = []; this.kept = []; this.t = 0; }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on && !W.royale?.on && !W.net?.on; }
  friend(q) { const F_ = this.W.favors, k = F_?.key(q), w = k == null ? null : F_.save.who[k]; return !!w && w !== 'hurt' && !q.wronged; }
  of(q) { return this.list.find(o => o.q === q); }

  // ---------- comes along, stays
  join(q) {
    if (this.of(q)) return true; if (!this.free || this.W.realm?.on) return false; if (this.list.length >= MOST) { this.W.talk.tell(q, FULL); return false; }
    q.leave?.(); Object.assign(q, { tail: 1, state: 'tail', mine: true, still: false, fear: 0 }); const o = { q, pal: this.friend(q), step: 'walk', foe: null, hurt: 0, cd: 0, wait: 0, said: this.W.t + 20, full: q.hp }; if (o.pal) q.pal = 1; this.list.push(o); this.W.log.push(['company', o.pal ? 'friend' : 'other']); return true;
  }
  leave(q) {
    const i = this.list.findIndex(o => o.q === q), o = this.list[i]; if (!o) return; this.list.splice(i, 1); if (q.pup?.car && !q.gone) this.W.favors.out(q); this.drop(o); q.pal = 0; q.arms = null; if (o.g) this.scene.remove(o.g);
    if (!q.gone && this.W.favors.f?.q !== q) { q.mine = false; q.tail = 0; if (q.state === 'tail' || q.state === 'led' || q.state === 'stand') { q.state = 'walk'; q.go?.(null); } }
  }
  clear() { for (const o of [...this.list]) this.leave(o.q); }

  // ---------- what they hit with
  thing(o) {
    if (o.g) return o.g; const W = this.W, g = o.g = new THREE.Group(), pan = (o.q.L.who || 0) % 2, add = (geo, m) => { const e = new THREE.Mesh(geo, W.patch(new THREE.MeshStandardMaterial(m), {})); e.castShadow = true; g.add(e); return e; };
    if (pan) { const p = add(new THREE.LatheGeometry([[0, 0], [.115, 0], [.135, .045], [.128, .045], [.11, .008], [0, .008]].map(a => new THREE.Vector2(...a)), 20), { color: '#3a3c40', roughness: .42, metalness: .35, side: 2 }); p.rotation.z = PI / 2; p.position.set(0, 0, -.36); const h = add(new THREE.CylinderGeometry(.012, .015, .3, 8), { color: '#141414', roughness: .7 }); h.rotation.x = PI / 2; h.position.z = -.1; }
    else { const b = add(new THREE.LatheGeometry([[0, -.12], [.026, -.12], [.026, -.1], [.014, -.085], [.0145, .15], [.024, .38], [.033, .55], [.033, .68], [.022, .705], [0, .71]].map(a => new THREE.Vector2(...a)), 12), { color: '#b98a54', roughness: .55 }); b.rotation.x = -PI / 2; }
    this.scene.add(g); return g;
  }
  drop(o) { o.foe = null; o.step = 'walk'; o.sw = 0; o.q.arms = null; if (o.g) o.g.visible = false; }

  // ---------- fighting
  after(c, P) { return !c.dead && !c.gone && !c.sub && !(c.lull > this.W.t) && (c.K.animal ? c.state === 'fight' || c.state === 'attack' : c.alert != null && !c.passive && !c.K.mute && !c.tame) && hypot(c.x - P.x, c.z - P.z) < 22; }
  // who is after the player and close enough to matter; what is large only frightens
  foe(o) {
    const P = this.W.player.p, q = o.q; let b = null, bd = 15; o.big = null; for (const c of this.W.creatures?.list || []) { if (!this.after(c, P)) continue; const d = min(hypot(c.x - P.x, c.z - P.z), hypot(c.x - q.x, c.z - q.z)); if (!DARES.test(c.kind)) { if (d < 22) o.big = c; continue; } if (d < bd) { bd = d; b = c; } } return b;
  }
  say(o, L, gap = 5) { const W = this.W; if (W.t < (o.quiet || 0) || hypot(o.q.x - W.player.p.x, o.q.z - W.player.p.z) > 24) return; o.quiet = W.t + gap; const t = pick(L); W.ui.subtitle?.(t, 1900 + t.length * 45); W.log.push(['say', t]); o.q.anim.talk = 1; W.people.voice(o.q, 'voice_hello', .7); }
  fight(o, dt) {
    const W = this.W, q = o.q, c = o.foe, dx = c.x - q.x, dz = c.z - q.z, d = hypot(dx, dz), near = REACH + c.K.r, yaw = atan2(-dx, -dz), l = q.led || (q.led = {}); if (q.state !== 'led') { q.leave?.(); q.state = 'led'; } q.fear = 0; q.duck = 0; q.greet = 0;
    // walks round to where the player is not in the way of it, and stops within reach
    l.x = c.x - dx / (d || 1) * near * .8; l.z = c.z - dz / (d || 1) * near * .8; l.v = d > near ? d > 4 ? 4.1 : 2.6 : 0; l.yaw = yaw; this.thing(o).visible = true; q.arms ||= { arm: 1, gun: (q.L.who || 0) % 2 ? 'pan' : 'bat', pitch: 0, sw: 0 }; o.cd -= dt;
    if (o.sw > 0) { const was = o.sw; o.sw -= dt; if (was > SWING * .5 && o.sw <= SWING * .5 && d < near + .45) { const u = { x: -sin(q.yaw), y: .1, z: -cos(q.yaw) }, p = new V3(c.x - dx / (d || 1) * c.K.r * .8, c.y + min(1.35, (c.L?.H.height || 1.4) * .7), c.z - dz / (d || 1) * c.K.r * .8); c.hurt(BLOW * (.8 + random() * .4), p, u, { kind: 'club' }); W.sfx.play('flesh_hit', { p, v: .8, rate: 1.1 }); o.hits = (o.hits || 0) + 1; if (random() < .45) { c.rival = q; c.rivalT = W.t + 3.5; } } }
    else if (d < near + .1 && o.cd <= 0) { o.sw = SWING; o.cd = EVERY * (.85 + random() * .4); W.sfx.play('swing_light', { p: q.pos, v: .5 }); } q.arms.sw = max(0, o.sw || 0);
  }
  struck(q, k, c) {
    const o = this.of(q), W = this.W; if (!o || q.rag || q.hp <= 0) return; const l = hypot(q.x - c.x, q.z - c.z) || 1, x = (q.x - c.x) / l, z = (q.z - c.z) / l; q.hp = max(35, q.hp - k * 60); q.vx += x * 2; q.vz += z * 2; W.sfx.play('flesh_hit', { p: q.pos, v: .7 }); W.people.voice(q, 'voice_ouch', 1); c.rival = null; o.hurt += k;
    if (k > .2 || random() < .3) { this.drop(o); q.fall({ x: x * 2.4, y: .4, z: z * 2.4 }, null, null, 0, { tone: .6 }); } if (o.hurt >= .4) o.out = 1; else this.say(o, OUCH, 3);
  }

  // ---------- by car
  ride(o, dt) {
    const W = this.W, q = o.q, v = W.drive, u = q.pup;
    if (!u) { const l = v ? hypot(v.pos.x - q.x, v.pos.z - q.z) : 99; if (l > 14 || abs(v.fs || 0) > 1.6) { o.wait = 0; return; } if (!seats(v) || abs(v.seat[0]) < .2) { if (o.no !== v) { o.no = v; this.say(o, [ONE], 1); } return; }
      if (W.people.list.some(p => p !== q && p.pup?.car === v && !p.me)) return; o.wait += dt; if (l > 3.4 && o.wait < 5 || o.wait < .8) return; q.leave?.(); q.state = 'stand'; q.pup = { x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: 0, car: v, side: 1 }; W.sfx.play('cardoor_open', { p: q.pos.clone(), v: .8 }); W.delay.push([.45, () => W.sfx.play('cardoor_close', { p: v.pos, v: .9 })]); v.nudge = 0; o.log = W.t; o.said = W.t + 12 + random() * 10; o.lv = null; W.log.push(['company', 'car']); return; }
    const c = u.car, g = c.group; if (c.wreck || !W.fleet.recs.some(r => r.v === c) || v !== c && abs(c.fs || 0) < 2) { W.favors.out(q); q.state = 'tail'; o.wait = 0; return; }
    S.fromArray(c.seat); S.x *= -1; S.applyMatrix4(g.matrixWorld); F.set(0, 0, -1).applyQuaternion(g.quaternion); u.x = S.x; u.y = S.y - 1.2; u.z = S.z; u.yaw = atan2(-F.x, -F.z); u.v = 0; const lv = v === c && c.body3?.linvel(); if (!lv) return;
    const a = o.lv || lv, j = hypot(lv.x - a.x, lv.y - a.y, lv.z - a.z); o.lv = { x: lv.x, y: lv.y, z: lv.z }; if (j > 3.2 && W.t - o.log > 1.6) { o.log = W.t; o.said = W.t + 9; W.people.voice(q, 'voice_ouch', .8); this.say(o, BUMP, 1); }
    if (W.t > o.said) { const f = abs(c.fs || 0) > 24; o.said = W.t + (f ? 14 : 45 + random() * 40); this.say(o, f ? FAST : CHAT, 1); }
  }

  // ---------- every step, after the people have moved
  update(dt) {
    const W = this.W; if ((this.t -= dt) <= 0) { this.t = .25; this.slow(); } const P = W.player.p, away = W.realm?.on; if (this.kept.length && !away && !W.realm?.tr) this.again(); if (!this.list.length) return;
    for (const o of [...this.list]) {
      const q = o.q; if (q.gone && away && o.pal && this.free) { this.list.splice(this.list.indexOf(o), 1); if (o.at) this.kept.push(o.at); if (o.g) this.scene.remove(o.g); continue; } if (q.gone || q.hp <= 0 || !this.free || W.favors.f?.q === q || q.wronged || q.law) { this.leave(q); continue; } if (away) continue; o.at = Object.assign(o.at || { L: { ...q.L }, called: q.called, mood: q.mood }, { x: q.x, z: q.z, yaw: q.yaw });
      if (q.rag || q.state === 'rise' || q.state === 'crawl' || q.state === 'down') { if (q.pup) q.pup = null; if (o.foe) this.drop(o); continue; } if (o.out) { o.quiet = 0; this.say(o, DONE); this.leave(q); q.scare({ x: P.x, z: P.z }, 5, 1); continue; }
      if (q.pup || W.drive) { if (o.foe) { this.drop(o); q.state = 'tail'; } if (!q.pup) q.state = 'tail'; this.ride(o, dt); continue; } if (hypot(q.x - P.x, q.z - P.z) > (q.vis ? 90 : 60)) { this.leave(q); continue; }
      if (o.foe) { if (!this.after(o.foe, P)) { const won = o.foe.dead && o.hits; this.drop(o); o.look = 0; if (won && !this.foe(o)) this.won(o); else if (!won) o.hits = 0; q.state = 'tail'; } else this.fight(o, dt); }
      else if (o.big && o.pal && this.after(o.big, P)) { // keeps the player between the two of them
        const c = o.big, d = hypot(P.x - c.x, P.z - c.z) || 1, l = q.led || (q.led = {}); l.x = P.x + (P.x - c.x) / d * 5; l.z = P.z + (P.z - c.z) / d * 5; l.v = hypot(l.x - q.x, l.z - q.z) > .8 ? 3.9 : 0; l.yaw = atan2(-(c.x - q.x), -(c.z - q.z)); if (q.state !== 'led') { q.leave?.(); q.state = 'led'; this.say(o, BIG, 12); }
      } else if (q.state === 'led' || q.state === 'walk' || q.state === 'stand') { q.state = 'tail'; q.tail = 1; }
      if (!o.foe) { q.hp = min(max(q.hp, o.full), q.hp + dt * 3); o.hurt = max(0, o.hurt - dt * .01); }
    }
  }
  // the town's people go when the player goes over to the other side; whoever waited at the arch is there again
  again() {
    const W = this.W, P = W.player.p, L = this.kept; this.kept = []; if (!this.free) return; for (const a of L) { if (hypot(a.x - P.x, a.z - P.z) > 45) continue; const q = W.people.spawn(a.x, a.z, { ...a.L, yaw: a.yaw }); if (!q) continue; Object.assign(q, { called: a.called, mood: a.mood, met: 1, asked: 1 }); if (!this.join(q)) continue; const o = this.of(q); o.pal = 1; q.pal = 1; o.arch = 1; W.delay.push([1.6, () => { if (this.of(q)) { o.quiet = 0; this.say(o, BACK, 8); } }]); }
  }
  won(o) { const W = this.W; o.hits = 0; W.log.push(['company', 'won']); W.paper?.note('company', W.favors.name(o.q)); W.delay.push([.9, () => { if (this.of(o.q)) { o.quiet = 0; this.say(o, WON); } }]); }
  slow() {
    const W = this.W, P = W.player.p; for (const o of this.list) { if (!o.pal || W.realm?.on || o.q.rag || o.q.pup) continue; if (!o.foe) { const c = this.foe(o); if (c) { o.foe = c; o.cd = .2; this.say(o, GO, 8); } } const n = !W.drive && !o.arch && W.realm?.nearest(P.x, P.z); if (n && n.d < 9 && !o.foe) { o.arch = 1; this.say(o, ARCH, 1); } }
    if (!this.list.length && this.free && W.play && !W.drive && !W.favors?.f && W.favors?.save.n > 0 && !W.ui.seen?.company) { for (const q of W.people?.list || []) if (!q.job && !q.net && !q.me && !q.rag && this.friend(q) && hypot(q.x - P.x, q.z - P.z) < 5) { W.ui.tip?.('company', [['Come with me', 'say it to somebody you helped, and they will stand by you']]); break; } }
  }
  // the thing in the hand goes where the hand is, right before the picture
  draw() { for (const o of this.list) { const g = o.g; if (!g?.visible) continue; const P = o.q.pose.P[HAR]; g.visible = !!o.foe; if (lay(o.q, g, 1)) continue; g.position.set(P.x, P.y, P.z); const k = o.sw > 0 ? sin((1 - o.sw / SWING) * PI) : 0; E.set(1.05 - k * 1.75, o.q.yaw, 0, 'YXZ'); g.quaternion.setFromEuler(E); } }
}

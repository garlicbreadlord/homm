// Officer Hale. He does not mind what happens to walls. He minds what happens to people, and to tills. Hurt enough of them, or steal, and
// he parks round the corner and walks up. Then it is the player's choice: pay, go along and sit in a cell, or run. The cell has a lock,
// and walls like all the others in town. He gives up on somebody he cannot see, and he does not follow anybody through an arch.
// What was not paid stays on his list until next time; the desk at the police station takes money, too. Settings, Officer Hale: off.
//   W.law = new Law(W, {addCar, exitCar, teleport})   wrong(q, killed)   update(dt)   hello(q)   opts(q)   say(q, k)
//   on: {step: 'come' | 'talk' | 'way' | 'cell', q, car, t}   save: {hurt, dead, stole, broke}, what he has written down
import { LOOK, kerbSide } from './story.js';
const { hypot, min, max, random, round, sin, cos } = Math, pick = a => a[random() * a.length | 0], SAVE = 'homm-law-1', NONE = { hurt: 0, dead: 0, stole: 0, broke: 0 };
const FINE = { hurt: 15, dead: 60, stole: 20, broke: 40 }, ENOUGH = 2.6, FAR = 78, SENTENCE = 45, FAST = 5.1;
const CALL = ['You there! A word, please!', 'Stop right there! I mean it kindly!', 'Hold on! I only have the one pair of knees!'], AGAIN = ['Hey! We are not finished!', 'Do not make me run. I had soup!', 'Come back here! I know what you look like!'];
const LATER = ['He wrote it down. He writes everything down.', 'You lost Officer Hale. He still has your name'], ARCH = 'I saw where you went. I am not writing that down. We never talked.';
const WAIT = [[7, 'Comfortable? The last one said the bed was fine. He was a dog.'], [19, 'There is soup. I would not.'], [31, 'You can see the garden from the window. If you jump.']];

export class Law {
  constructor(W, api) {
    this.W = W; this.api = api; this.on = null; this.heat = 0; this.wait = 0; this.down = 0; this.save = { ...NONE };
    try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); for (const k in NONE) this.save[k] = max(0, min(99, s[k] | 0)); } catch { /* storage may be blocked */ }
    const F = W.favors, was = F.wrong.bind(F); F.wrong = (q, killed) => { const a = q.wronged, b = q.wrongDead; was(q, killed); if (killed ? q.wrongDead && !b : q.wronged && !a) this.wrong(q, killed, a); };
    const L = W.log, push = L.push; L.push = (...a) => { for (const e of a) if (e?.[0] === 'theft') this.theft = 1; else if (e?.[0] === 'thief kept') this.write('stole', 2); return push.apply(L, a); };
  }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked */ } }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on && !W.royale?.on && !W.net?.on && !W.creative?.on && !W.creative?.spec && !W.god && W.ui?.settings?.law !== false && !!W.people?.on && W.people.max !== 0; }
  get owed() { let n = 0; for (const k in FINE) n += this.save[k] * FINE[k]; return n && min(300, max(20, n)); }
  what() { const s = this.save, n = (k, a, b) => (s[k] ? [s[k] === 1 ? a : b.replace('#', s[k])] : []), L = [...n('dead', 'one person dead', '# people dead'), ...n('hurt', 'one person hurt', '# people hurt'), ...n('stole', 'something stolen', '# things stolen'), ...n('broke', 'one hole in my cell', '# holes in my cells')]; return L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0] || 'nothing at all'; }

  // ---------- what he hears about
  write(k, heat) { if (!this.free || this.W.realm?.on) return; this.save[k]++; this.heat += heat; this.keep(); if (this.heat >= ENOUGH && !(this.wait > 0)) this.wait = 8 + random() * 7; }
  wrong(q, killed, before) { if (!killed && q.job?.angry === 240) return; /* that was the till, not a blow */ if (killed) { if (before && this.save.hurt > 0) this.save.hurt--; this.write('dead', 3); } else this.write('hurt', q.law ? 3 : 1); }
  clear() { this.save = { ...NONE }; this.heat = this.wait = 0; this.keep(); const F = this.W.favors; if (F.save.rep < 0) { F.save.rep = min(0, F.save.rep + 3); F.keep(); } } // settled: people think a little better of it, too

  // ---------- he comes
  get where() { const W = this.W; return W.drive ? W.drive.pos : W.player.p; }
  start() {
    const W = this.W, P = this.where, C = W.cam.position; let b = null, bs = 1e9;
    for (const n of W.people.nav.N) { if (n.off) continue; const d = hypot(n.x - P.x, n.z - P.z); if (d < 26 || d > 62 || W.people.seen(n.x, n.z, C)) continue; const s = Math.abs(d - 38) + random() * 6; if (s < bs) { bs = s; b = n; } } if (!b) return false;
    const q = W.people.spawn(b.x, b.z, { ...LOOK.Hale, still: 1, mine: 1 }); if (!q) return false; Object.assign(q, { law: 1, brave: 1, asked: 1, read: 1, met: 1, called: 'Officer Hale' });
    const e = this.on = { q, step: 'come', t: 0, n: 0, lost: 0, in: 0 }, k = kerbSide(W, b.x, b.z); if (!W.people.seen(k.x, k.z, C)) e.car = this.api.addCar('police', null, k.x, k.z, k.yaw)?.rec;
    e.snd = W.sfxRaw?.loop?.('siren', { p: [k.x, 1.5, k.z], v: .5 }); this.chase(q); W.log.push(['law', 'comes']); this.goal('Officer Hale is looking for you', 'Hear what he has to say. Or do not be here'); return true;
  }
  chase(q) { q.fear = 0; q.still = false; q.tail = 1; q.haste = FAST; q.state = 'tail'; }
  goal(t, h, x, z) { const W = this.W; if (this.on?.step !== 'cell' && (W.favors?.f || W.guide?.up)) { W.ui.toast(t, 4500); return; } this.box = 1; W.ui.setGoal(t, h); }
  end(say, ms = 4500) {
    const W = this.W, e = this.on; this.on = null; if (!e) return; e.snd?.stop(1.2); if (W.talk.q === e.q) W.talk.close(); if (this.box) { this.box = 0; W.ui.setGoal(null); }
    const q = e.q; if (q && !q.gone) { q.mine = false; q.tail = 0; q.haste = 0; q.brave = 0; if (!q.rag && q.hp > 0) { q.still = false; q.state = 'walk'; q.go(null); } }
    if (e.car) this.cars = [...(this.cars || []), e.car]; if (e.door) e.door.locked = 0; if (say) W.ui.toast(say, ms);
  }
  // his car goes when nobody looks. A player who takes it has a police car
  tidy() { const W = this.W, P = this.where; this.cars = this.cars.filter(r => { const p = r.v?.pos || r; if (!W.fleet.recs.includes(r) || W.drive && W.drive === r.v) return false; if (hypot(p.x - P.x, p.z - P.z) < 70 && !(hypot(p.x - P.x, p.z - P.z) > 30 && !W.people.seen(p.x, p.z, W.cam.position))) return true; W.fleet.remove(r); return false; }); }

  // ---------- what is said
  hello(q) {
    const W = this.W, T = W.talk, e = this.on; if (!e || e.q !== q) { T.tell(q, pick(['Go home. Have a sandwich.', 'We are done, you and I. Keep it that way.']), 3000); return; } if (e.step !== 'come' && e.step !== 'talk') return; const f = this.owed; e.step = 'talk'; e.t = 0; q.tail = 0; q.haste = 0;
    T.tell(q, `${e.n++ ? 'Now, where were we.' : 'Afternoon.'} I have ${this.what()} on my list. That is $${f}${W.store.cash < f ? ', which you do not have' : ''}, or you come along.`, 7000); T.open(q);
  }
  opts(q) {
    const f = this.owed, W = this.W, pay = f && W.store.cash >= f; if (q.job) return q.job.L.l.plan === 'police' && f ? [[pay ? `I would like to pay what I owe, $${f}` : `What do I owe? ($${f}, you have $${W.store.cash})`, 'law:desk']] : [];
    return q === this.on?.q ? [...(pay ? [[`Here is $${f}`, 'law:pay']] : []), ['All right, I will come along', 'law:cell'], ['It was like that when I got here', 'law:no'], ['Look, a cow on that roof! (run)', 'law:run']] : [['Goodbye', 'bye']];
  }
  say(q, k) {
    if (!/^law:/.test(k)) return false; const W = this.W, T = W.talk, e = this.on, f = this.owed;
    if (k === 'law:desk') { if (f && W.store.cash >= f) { W.store.cash -= f; this.clear(); W.sfxRaw?.coins?.(); T.tell(q, 'Paid in full, and nobody had to run. I will tell Hale. He will want to frame it.', 5000); W.log.push(['law', 'paid']); } else T.tell(q, 'It is all on the list. Come back when you have it. Hale will not mind waiting. His knees like it.', 5200); T.open(q); return true; }
    if (!e) return true; if (k === 'law:pay') { if (W.store.cash < f) return true; W.store.cash -= f; W.sfxRaw?.coins?.(); T.close(); T.tell(q, 'Thank you. I will write you a receipt. No, I will not, I have no more receipts. Be nice to people.', 5500); this.clear(); W.log.push(['law', 'paid']); this.end(); q.greet = 4; W.delay.push([1.2, () => W.ui.toast(`You paid $${f}. You have $${W.store.cash}`, 4000)]); return true; }
    if (k === 'law:cell') { this.take(); return true; }
    if (k === 'law:no') { T.tell(q, pick(['It always is. That is why I have a list.', 'Then it will still be like that when you have paid.']), 3600); e.t = max(e.t, 4); T.open(q); return true; }
    T.close(); T.tell(q, 'Where? ... There is no', 1800); q.greet = 2.6; q.face = q.yaw + 2.6; e.step = 'come'; e.t = 0; e.fooled = 2.6; e.n = max(1, e.n); W.log.push(['law', 'ran']); this.goal('Get away from Officer Hale', 'Out of sight, or far away. He will not go near an arch'); return true;
  }

  // ---------- the cell
  lot() { return this.L ||= this.W.stream.lots.find(l => l.l.plan === 'police'); }
  room(B) { return B?.b?.rooms?.find(r => r.k === 'cell'); }
  take() {
    const W = this.W, e = this.on, L = this.lot(); W.talk.close(); W.talk.tell(e.q, 'Good. Mind your head.', 1900); if (!L) return this.end('He could not find his keys. You may go'); if (W.drive) this.api.exitCar(); e.step = 'way'; e.t = 0; W.player.black = 1.6; e.snd?.stop(.4); e.snd = null; W.ui.setGoal(null); this.box = 0;
    if (e.car) { (this.cars ||= []).push(e.car); e.car = null; } if (!e.q.gone) W.people.remove(e.q); this.api.teleport(L.x, L.z, L.yaw, L.y + .5);
  }
  way(dt) { // dark, until the station stands round the player
    const W = this.W, e = this.on, L = this.lot(), B = L.B, r = this.room(B), P = W.player; P.black = max(P.black || 0, 1.2); P.v.set(0, 0, 0);
    if (!r || B.inner !== 2) { if (e.t > 14) { const s = L.yaw, d = 11; this.api.teleport(L.x + sin(s) * d, L.z + cos(s) * d, s); this.end('The key would not turn. He let you go'); this.clear(); return; } P.p.y = L.y + .5; P.body.setTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }, true); return; }
    const c = B.world([(r.min[0] + r.max[0]) / 2, r.min[1] + .06, (r.min[2] + r.max[2]) / 2]); W.stream.solid([{ x: c.x, y: c.y + 1, z: c.z, r: 9 }], 60); this.api.teleport(c.x, c.z, B.yaw, c.y);
    let b = 9; for (const D of B.doors) { if (D.dead) continue; const w = B.local({ x: D.wp[0], y: D.wp[1], z: D.wp[2] }), d = hypot(max(r.min[0] - w[0], 0, w[0] - r.max[0]), max(r.min[2] - w[2], 0, w[2] - r.max[2])); if (d < min(b, .5)) { b = d; e.door = D; } }
    if (e.door) { W.setDoor(e.door, 0, true); e.door.locked = 1; } W.sfx.play('cardoor_close', { v: .8 }); e.step = 'cell'; e.t = 0; e.said = 0; e.B = B; e.r = r; W.ui.selectSlot?.(0, true); W.log.push(['law', 'cell']); W.ui.card('Locked up', this.what().replace(/^./, c => c.toUpperCase()), 3600); this.goal('Sit it out', `${SENTENCE} seconds. Or find another way. The walls are like all the walls in town`);
  }
  cell(dt) {
    const W = this.W, e = this.on, l = e.B.local(this.where), r = e.r, m = .35;
    if (l[0] < r.min[0] - m || l[0] > r.max[0] + m || l[2] < r.min[2] - m || l[2] > r.max[2] + m || W.drive) { this.save.broke++; this.keep(); this.heat = ENOUGH; this.wait = 16 + random() * 8; W.log.push(['law', 'broke']); e.q = null; this.end('You are out. He is still looking for his other shoe', 5000); return; }
    const s = Math.ceil(SENTENCE - e.t); if (s !== e.s && s >= 0 && s % 5 === 0) { e.s = s; if (s) this.goal('Sit it out', `${s} seconds. Or find another way. The walls are like all the walls in town`); }
    const w = WAIT[e.said]; if (w && e.t > w[0]) { e.said++; W.ui.subtitle?.(w[1], 4800); W.log.push(['say', w[1]]); }
    if (e.t > SENTENCE) { const D = e.door; if (D) { D.locked = 0; W.setDoor(D, 1); } this.clear(); W.log.push(['law', 'served']); W.ui.subtitle?.('That is that. Mind the step. Try a hobby.', 4500); e.q = null; this.end('Your name is off the list', 4500); }
  }

  // ---------- every frame
  update(dt) {
    const W = this.W, e = this.on; if (this.theft) { this.theft = 0; this.write('stole', 2); } if (this.cars?.length && (this.tt = (this.tt || 0) - dt) < 0) { this.tt = 2; this.tidy(); }
    if (!e) { if (this.wait > 0 && this.free && !W.realm?.on && W.player.hp > 0 && !(this.down > W.t)) { this.wait -= dt; if (this.wait <= 0) { if (this.heat < 1) { this.wait = 0; return; } if (W.talk.q || W.cookout?.on || W.inB && this.lot()?.B === W.inB || !this.start()) this.wait = 3; } } else if (this.heat > 0) this.heat = max(0, this.heat - dt / 90); return; }
    e.t += dt; const q = e.q; if (e.step === 'way') { if (W.story?.on || W.flat?.on || W.royale?.on || W.player.hp <= 0) this.end(); else this.way(dt); return; } if (e.step === 'cell') { if (!this.free || W.realm?.on || W.player.hp <= 0) { e.q = null; this.end(); } else this.cell(dt); return; }
    if (W.realm?.on) { if (!q.gone) W.people.remove(q); this.clear(); this.end(); W.log.push(['law', 'arch']); W.delay.push([5, () => W.ui.toast(`Officer Hale looked at the arch for a while. Then he went home`, 6000)]); return; }
    if (!this.free || W.player.hp <= 0 || q.gone) { this.end(); return; }
    if (q.hp <= 0) { this.down = W.t + 240; this.heat = this.wait = 0; this.end('There is nobody left to arrest you. It is not a good feeling', 5500); return; }
    if (e.car?.v && e.t < 60) e.car.v.setSiren?.(W.t); if (e.snd && e.t > 5) { e.snd.stop(1.5); e.snd = null; }
    if (q.rag || q.state === 'rise' || q.state === 'crawl') { if (W.talk.q === q) W.talk.close(); if (e.step === 'talk') { e.step = 'come'; e.t = 0; } if ((e.hurt = (e.hurt || 0) + dt) > 25) { this.down = W.t + 120; this.heat = this.wait = 0; W.log.push(['law', 'fled']); this.end('He is not getting up again today. It is all on the list'); } return; }
    const P = this.where, d = hypot(q.x - P.x, q.z - P.z), fast = W.drive ? (v => hypot(v.x, v.z))(W.drive.body3.linvel()) : hypot(W.player.v.x, W.player.v.z);
    if (e.step === 'talk') {
      if (d > 5.2 || W.talk.q !== q) { if (W.talk.q === q) W.talk.close(); e.step = 'come'; e.t = 0; W.talk.tell(q, pick(AGAIN), 2600); this.chase(q); W.log.push(['law', 'ran']); this.goal('Get away from Officer Hale', 'Out of sight, or far away. He will not go near an arch'); return; }
      if (e.t > 22) { W.talk.tell(q, 'I will take that as a yes.', 2400); this.take(); } return;
    }
    if (e.fooled > 0) { if ((e.fooled -= dt) <= 0) { W.talk.tell(q, pick(AGAIN), 2600); this.chase(q); } return; }
    if (q.state !== 'tail') this.chase(q); q.haste = max(3.4, FAST - e.t * .06); /* he tires */ if (!e.called && d < 24) { e.called = 1; W.talk.tell(q, pick(CALL), 3000); q.greet = 0; q.state = 'tail'; }
    const seen = d < 60 && !W.inB && !W.people.wall(q.x, q.z, P.x, P.z); e.lost = seen ? max(0, e.lost - dt * 2) : e.lost + dt;
    if (d > FAR || e.lost > 16) { W.log.push(['law', 'fled']); this.heat = 1; this.wait = 0; this.end(pick(LATER)); return; } if (e.t > 50 && d > 9) { W.log.push(['law', 'fled']); this.heat = 1; this.end('Officer Hale has to sit down for a while'); return; }
    if (d < 2.5 && Math.abs(P.y - q.y) < 2 && !(fast > 6.5)) { if (W.drive) { if (!e.car_) { e.car_ = 1; W.talk.tell(q, 'Out of the car, please. Slowly. It is a nice car.', 3600); q.state = 'tail'; } } else if (!W.talk.q && !W.paused) this.hello(q); }
  }
}

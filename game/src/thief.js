// Now and then somebody runs out of a shop with the money from the till. The player can catch them: run into them, hit them, or use a car.
// Then the money is in the player's hands, and what becomes of it is up to them. Back at the counter it brings a reward and a good name;
// kept, it is more money, and people hear about it.
//   W.thief = new Thief(W)   update(dt)   start(lot)   opts(q)   say(q, k)   on: {q, L, step: 'run' | 'mine', sum}
import * as THREE from 'three';
const { hypot, sin, cos, min, max, random, round } = Math, V3 = THREE.Vector3, pick = a => a[random() * a.length | 0];
const TILL = { grocery: 60, hardware: 60, bakery: 40, cafe: 45, diner: 55, bar: 60, pharmacy: 55, gas: 70, books: 35, thrift: 35, barber: 30, laundry: 30, bank: 120, postoffice: 40 };
const NAMED = { grocery: 'grocery store', hardware: 'hardware store', books: 'bookshop', thrift: 'thrift store', gas: 'gas station', barber: 'barber shop', postoffice: 'post office' }, FIRST = 260, GAP = [300, 520], CHASE = 80, KEEP = 170;

export class Thief {
  constructor(W) { this.W = W; this.t = FIRST; this.on = null; }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on && !W.royale?.on && !W.realm?.on && !W.realm?.tr && !W.net?.on && W.people?.on && W.people.max !== 0; }
  called(L) { return 'the ' + (NAMED[L.l.plan] || L.l.plan); }
  front(L) { const l = L.l, d = (l.e?.z1 || 6) + 1.4, x = l.front || 0; return [L.x + x * cos(L.yaw) + sin(L.yaw) * d, L.z - x * sin(L.yaw) + cos(L.yaw) * d]; }
  // a shop that is open, close enough to be heard and far enough for a start
  shop() {
    const W = this.W, P = W.drive ? W.drive.pos : W.player.p, S = W.shops, A = S?.constructor.ALL || {}, L = W.stream.lots.filter(L => TILL[L.l.plan] && L.B?.ready && !L.gone && S.open(A[L.l.plan]) && !((S.shut.get(L) || 0) > W.t) && W.inB !== L.B).filter(L => { const [x, z] = this.front(L), d = hypot(x - P.x, z - P.z); return d > 16 && d < 60; }); return L.length ? pick(L) : null;
  }
  start(L) {
    const W = this.W, [x, z] = this.front(L), q = W.people.spawn(x, z, { top: '#23262b', yaw: L.yaw + Math.PI }); if (!q) return null; q.thief = 1; q.asked = 1; q.read = 1; q.scare({ x: L.x, z: L.z }, CHASE, 1); const e = this.on = { q, L, step: 'run', t: 0, sum: TILL[L.l.plan] };
    W.ui.subtitle?.(pick(['Stop! Thief! Somebody stop them!', 'My money! They took the money!', 'Hey! HEY! Come back with that!']), 4200); W.people.voice(q, 'voice_scream', 1); W.sfx.play('shop_bell', { p: q.pos.clone(), v: 1 }); W.log.push(['thief', L.l.plan]);
    if (!this.busy) this.goal(`Catch the thief from ${this.called(L)}`, 'Run them down. They are fast, but you are faster', q.x, q.z); else W.ui.toast(`Somebody is running from ${this.called(L)} with the money`, 5000); return e;
  }
  get busy() { const W = this.W; return !!(W.favors?.f || W.guide?.up); } // somebody else has the box
  goal(t, h, x, z) { const W = this.W; this.box = 1; W.ui.setGoal(t, h); if (!W.map.mark || W.map.mark.thief) W.map.mark = { x, z, story: 1, thief: 1 }; }
  clear() { const W = this.W; if (this.box && !this.busy) W.ui.setGoal(null); this.box = 0; if (W.map.mark?.thief) W.map.mark = null; const q = this.on?.q; if (q && !q.gone) q.mine = false; this.on = null; this.t = GAP[0] + random() * (GAP[1] - GAP[0]); }
  caught() {
    const W = this.W, e = this.on, q = e.q; e.step = 'mine'; e.t = 0; q.mine = false; W.sfxRaw?.coins?.(); W.log.push(['thief caught']); if (W.map.mark?.thief) W.map.mark = null; if (q.hp > 0) W.ui.subtitle?.(pick(['All right! All right! Take it!', 'It was only a loan!', 'You run too fast for a person with a job!']), 3000);
    const [x, z] = this.front(e.L), t = `You have the $${e.sum} from ${this.called(e.L)}`, h = 'Take it back to the counter. Or walk away with it, and hope that nobody saw'; if (!this.busy) this.goal(t, h, x, z); else W.ui.toast(t + '. Take it back, or keep it', 6000);
  }

  // ---------- at the counter
  opts(q) { const e = this.on; return e?.step === 'mine' && q.job?.L === e.L ? [[`Here is your money, all $${e.sum} of it`, 'thief:back']] : []; }
  say(q, k) {
    if (k !== 'thief:back') return false; const W = this.W, e = this.on, F = W.favors; if (!e) return true; const pay = max(10, round(e.sum * .4)); this.clear(); W.store.cash += pay; F.save.rep = min(10, F.save.rep + 2); F.keep(); q.job.angry = 0; W.talk.close();
    W.talk.tell(q, pick(['All of it? You counted it, and you still came back? Here. That is for you.', 'I had already said goodbye to that money. Thank you. Take this, please.']), 5200); W.sfxRaw?.coins?.(); W.log.push(['thief back', e.L.l.plan]); W.delay.push([1.4, () => W.ui.toast(`They gave you $${pay}. People will hear about this`, 4500)]); return true;
  }
  kept() { const W = this.W, e = this.on, F = W.favors; this.clear(); W.store.cash += e.sum; F.save.rep = max(-10, F.save.rep - 2); F.keep(); W.log.push(['thief kept', e.L.l.plan]); W.ui.toast(`You kept the $${e.sum}. Somebody saw it`, 5000); }

  // ---------- every frame
  update(dt) {
    const W = this.W, e = this.on; if (!e) { if (!this.free || W.paused || (this.t -= dt) > 0) return; this.t = 12; if (this.busy || W.talk?.q || (W.ui.seen?.guide | 0) < 5 && !W.ui.touch) return; const L = this.shop(); if (L) this.start(L); return; }
    if (!this.free) { if (e.step === 'mine' && W.realm?.on) return; if (!e.q.gone) W.people.remove(e.q); this.clear(); return; } e.t += dt; const q = e.q, P = W.drive ? W.drive.pos : W.player.p;
    if (e.step === 'run') {
      const d = hypot(q.x - P.x, q.z - P.z); if (q.gone || d > 115 || e.t > CHASE) { if (!q.gone) q.fear = 4; W.ui.toast(q.gone || d > 60 ? 'The thief got away' : 'You lost the thief', 4000); W.log.push(['thief gone']); this.clear(); return; }
      if (q.rag || q.hp < 100) { this.caught(); return; } q.fear = max(q.fear, 9); if (d < 24) { q.threat.x = P.x; q.threat.z = P.z; } if (W.map.mark?.thief) { W.map.mark.x = q.x; W.map.mark.z = q.z; }
      const v = W.player.v; if (!W.drive && d < .95 && Math.abs(P.y - q.y) < 1.2 && hypot(v.x, v.z) > 2.4) { const D = new V3(q.x - P.x, .15, q.z - P.z).normalize(); q.hurt(5, q.pos.clone().setY(q.y + 1.2), D, 1, { kind: 'fist', force: 240 }); W.shake?.(.35); } // into them
      return;
    }
    const [x, z] = this.front(e.L); if (e.t > KEEP || hypot(x - P.x, z - P.z) > 230) { this.kept(); return; } if (W.shops.shut.get(e.L) > W.t && hypot(x - P.x, z - P.z) < 12) { W.ui.toast('Nobody is left there to give it to', 4000); this.kept(); }
  }
}

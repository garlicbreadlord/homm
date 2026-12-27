// Bandages are put on by hand: H on foot. It takes a moment with both hands, and shooting, running or taking something else in hand
// stops it, and then the bandage is kept. Wounds close by themselves only up to half; the rest takes a bandage, food or a doctor.
//   start(): begins (or says why not)   stop(): breaks off   update(dt): the time it takes, the hint and the line by the health bar
export const HEAL = .6, TIME = 2.8;
export class FirstAid {
  constructor(W, api) { this.W = W; this.api = api; this.t = -1; this.hint = 0; this.line = ''; }
  get on() { return this.t >= 0; }
  get count() { return this.W.store?.pocket.get('bandage') || 0; }
  start() {
    const W = this.W, P = W.player, say = t => (W.ui.toast(t), false); if (this.on || !W.play || W.paused || P.hp <= 0 || W.drive || W.royale?.on && (W.royale.phase === 'air' || W.royale.down)) return false;
    if (!this.count) return say('No bandages. Look in bathrooms, or make one from cloth (K)'); if (P.hp > .985) return say('You are not hurt'); if (P.swim) return say('Not while swimming');
    this.t = 0; this.item = W.item; this.turn = 0; W.reload = 0; W.rtk = null; W.trig = 0; W.held = false; W.sfxRaw.play('cloth', { v: 1.6 }); return true;
  }
  stop(why) { if (!this.on) return; this.t = -1; if (why) this.W.ui.toast(why); }
  update(dt) {
    const W = this.W, P = W.player, I = W.in;
    if (this.on) {
      if (P.hp <= 0 || !W.store) this.stop(); else if (W.drive || P.swim || W.item !== this.item) this.stop('Bandage put away'); else if (W.trig || I.sprint && I.my > .2 && !W.horses?.on) this.stop('Bandage put away');
      else {
        this.t += dt; const n = Math.floor((this.t - .55) / .6); if (n >= 0 && n >= this.turn && n < 3) { this.turn = n + 1; W.sfxRaw.play('cloth', { v: 1.1, rate: 1.15 + n * .06 }); }
        if (this.t >= TIME) { this.t = -1; W.store.add('bandage', -1); P.hp = Math.min(1, P.hp + HEAL); this.worn = W.t + 40; W.log.push(['bandage']); W.sfxRaw.play('cloth', { v: 1.4, rate: .9 }); W.ui.toast(this.count ? `Bandaged. ${this.count} left` : 'Bandaged. That was the last one'); }
      }
    } else if (P.hp < .5 && P.hp > 0 && this.count && !W.drive && W.t > this.hint) { this.hint = W.t + 45; W.ui.toast('You are hurt. Press H to put on a bandage'); }
    const n = this.count, s = this.on ? 'Bandaging' : n && P.hp < .985 && !W.drive ? `H  bandage (${n})` : ''; if (s !== this.line) { this.line = s; W.bars?.note?.(s); }
  }
}

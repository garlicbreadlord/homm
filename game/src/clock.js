// The day goes by: a long day, a golden evening, a short night, and a morning again. Most of it is daylight, since this is a daytime
// town. Off with World > "Time passes", which leaves the time that was picked there. Picking a time goes on from it.
// After dark the shops that close are closed (shops.js), lamps and windows are lit (relight), few people are out (people.js), and now
// and then something comes out of an arch. It goes back at dawn. Sleeping in one's own bed skips all of that (home.js).
//   W.clock = new Clock(W, {night, relight})   update(dt)
import * as THREE from 'three';
import { lotAt } from './town.js';
const { hypot, sin, cos, min, random, PI } = Math, pick = a => a[random() * a.length | 0];
// [time, seconds it stays, seconds it takes to turn into the next, how far into that the town counts as being there]
const DAY = [['morning', 180, 200, .5], ['day', 540, 150, .8], ['dusk', 170, 40, 0], ['night', 230, 45, 0], ['dawn', 45, 60, .5]];
const OUT = ['hound', 'hound', 'zombie', 'walker', 'watcher', 'dragger'], MOST = 2;

export class Clock {
  constructor(W, h) { this.W = W; this.h = h; this.i = -1; this.t = 0; this.next = null; this.out = []; this.wait = 20; this.ms = 0; }
  // the story, the realm, the flat world and other players have their own time
  get on() { const W = this.W; return W.ui?.world?.passing !== false && !W.story?.on && !W.realm?.on && !W.flat?.on && !W.royale?.on && !W.net?.on && !W.realm?.tr; }
  update(dt) {
    const W = this.W, D = W.dl, now = performance.now(), ms = now - (this.at || now); this.at = now; if (ms < 400) this.ms += (ms - this.ms) * .004; this.visitors(dt);
    if (!this.on) { if (this.next) { this.next = null; if (!W.realm?.on) D.set(W.time, W.weather); } return; }
    if (this.next && (D.time !== this.next || !D.dr && W.time !== this.next)) this.next = null; // somebody else changed the time
    if (this.next) { const [, , , at] = DAY[this.i], S = D.now, there = at ? D.dr ? D.dr.u >= at : 1 : this.next === 'night' ? S.moon > .5 : S.moon < .5; if (W.time !== this.next && there) { W.time = this.next; this.h.relight(); W.log.push(['hour', this.next]); } if (!D.dr) { this.next = null; this.i = DAY.findIndex(d => d[0] === W.time); this.t = 0; } return; }
    const i = DAY.findIndex(d => d[0] === W.time); if (i < 0) return; if (i !== this.i) { this.i = i; this.t = 0; } this.t += dt; const [k, stay, turn] = DAY[i];
    if (k === 'dusk' && this.t > 5 && !this.asked) { this.asked = 1; this.h.night(true).then(() => { this.ready = 1; }).catch(() => { this.asked = 0; }); W.ui.tip?.('evening', [['Evening', W.home?.lot ? 'some shops close at night. Your bed skips to the morning' : 'some shops close at night'], ['Q, Weather', 'stop the time']]); }
    if (k === 'dusk') this.eve = this.ms; const slow = k === 'night' && this.t > 25 && this.eve && this.ms > 38 && this.ms > this.eve * 1.4; if (slow) this.dim = 1; // a card that night is too much for gets a very short one
    if (this.t < stay && !slow || k === 'dusk' && !this.ready) return;
    this.next = DAY[(i + 1) % DAY.length][0]; if (k === 'dusk' && this.dim) this.next = 'dawn'; D.drift(this.next, k === 'dusk' && this.next === 'dawn' ? 60 : turn);
  }

  // another quality needs other night shaders: prepare them again before the next night
  again() { this.asked = this.ready = this.dim = 0; }

  // ---------- who comes out of the arches at night
  visitors(dt) {
    const W = this.W, M = W.creatures; if (!M || (this.wait -= dt) > 0) return; this.wait = 2; this.out = this.out.filter(c => !c.gone && !c.dead); const night = W.time === 'night' && !W.story?.on && !W.flat?.on && !W.royale?.on && !W.realm?.on;
    if (!night) { for (const c of this.out) { if (!W.realm?.on) { M.ichor(c.pos, { x: 0, y: 1, z: 0 }, 1.5, c); W.sfx.play('cloth', { p: c.pos.clone(), v: 1 }); } M.remove(c); } this.out = []; return; }
    if (!this.on || !M.enabled || M.max === 0 || this.out.length >= MOST || W.creative?.on) return; const P = W.drive ? W.drive.pos : W.player.p, n = W.realm?.nearest(P.x, P.z); if (!n || n.d < 28 || n.d > 170) return; if (random() > .06) return;
    const r = n.r, a = (r.yaw || 0) + (random() < .5 ? 0 : PI), x = r.x + sin(a) * 2.4, z = r.z + cos(a) * 2.4; if (lotAt(x, z, .3)) return; const c = M.spawn(pick(OUT), x, z, { mine: 1, one: 1, yaw: a + PI }); if (!c) return; this.out.push(c); c.alert = W.t; const l = hypot(P.x - x, P.z - z), k = min(1, 25 / l); c.lx = P.x + (random() - .5) * 30 * (1 - k * .5); c.lz = P.z + (random() - .5) * 30 * (1 - k * .5);
    W.sfxRaw?.meta?.has('rift_open') && W.sfxRaw.play('rift_open', { p: [r.x, r.y + 1.6, r.z], v: .8 }); W.log.push(['visitor', c.kind]); if (!W.ui.seen?.visitor) { (W.ui.seen ||= {}).visitor = 1; W.ui.save?.(); W.ui.toast('Something came out of the black arch. They go back when it gets light', 6000); }
  }
}
export { DAY };

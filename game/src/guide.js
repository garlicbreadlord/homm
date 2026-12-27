// A first visit to free play: a few small things to do, the best one first, one after another, in the box where the story puts its goals. Each goes on when it is
// done, or by itself after a while, and never comes back once seen. Also says what a rift is to whoever comes near one.
// W.guide = new Guide(W); update(dt)
import { SPEC, WORLD } from './maps/index.js';
// In a survival world there is no toolbox: how to come by things instead
const ALONE = [
  { t: 'Find something useful', h: 'Go into any house and press F on drawers, cupboards and fridges. What you take goes in your pockets', done: W => W.store.pocket.size > 3, wait: 240 },
  { t: 'Make your first tool', h: 'Press K. Metal is in kitchens and tool chests. A crowbar needs four pieces', done: W => W.ui.slots.some(i => i && i.id !== 'hands'), wait: 300 },
  { t: 'Get a place of your own', h: 'The house with the sign is for sale. People pay for favors: walk up to anybody and press F. Shops buy what you find and hunt', wait: 40, done: W => W.home?.lot, sale: 1 },
  { t: 'This world is yours', h: 'It is saved as you go. M is the map, I shows your pockets, J is your notebook', wait: 14 },
];
const OWN = WORLD && WORLD.mode !== 'creative', AT = OWN ? 'alone' : 'guide';
const STEPS = OWN ? ALONE : [
  { t: 'Break something', h: W => { const n = W.ui.slots.findIndex(q => /^(hammer|axe|crowbar)$/.test(q?.id)); return `${n < 0 ? 'Anything' : `Press ${n + 1} for the ${W.ui.slots[n].name.toLowerCase()} and hit anything. The fence`} will do. Every wall, window and tree in this town can come down`; }, done: (W, g) => g.broken > 2, wait: 100 },
  { t: 'Go for a drive', h: 'Walk up to any car and press F to get in', done: W => W.drive, wait: 150 },
  { t: 'Open the toolbox', h: 'Press E. Cars, guns, furniture, people and monsters are all in there', done: W => W.ui.menuOpen, wait: 45 },
  { t: 'Have a look at the black arch', h: 'It leads to the Shadow Realm. Walk in when you feel brave, and walk through another one to get back', done: W => W.realm?.on, wait: 45, arch: 1 },
  { t: 'Get a place of your own', h: 'The house with the sign is for sale. People pay for favors: walk up to anybody and press F. Shops buy what you find and hunt', wait: 40, done: W => W.home?.lot, sale: 1 },
  { t: 'The town is yours', h: 'J is your notebook, with everything there is to do. M is the map, K makes things, I shows your pockets', wait: 14 },
];
if (SPEC?.old && !OWN) STEPS.splice(1, 1); // no cars stand about on the maps of long ago
export class Guide {
  constructor(W) { this.W = W; this.t = 0; this.up = null; this.broken = 0; const de = W.des, gone = de.gone.bind(de); de.gone = (e, how) => { gone(e, how); this.broken++; }; }
  at() { return this.W.ui.seen?.[AT] | 0; }
  set(i) { const u = this.W.ui; (u.seen ||= {})[AT] = i; u.save(); this.t = 0; this.broken = 0; if (i >= STEPS.length) this.hide(); }
  hide() { if (this.up) { this.up = null; this.W.ui.setGoal(null); if (this.W.map.mark?.guide) this.W.map.mark = null; } }
  update(dt) {
    const W = this.W, u = W.ui; if (u.touch || W.story?.on || !u.playing) { if (W.story?.on) this.up = null; else this.hide(); return; }
    if (!W.realm?.on && W.play) { const r = W.realm?.nearest(W.player.p.x, W.player.p.z); if (r && r.d < 9 && !W.drive && u.tip('rift', [['Walk in', 'the arch leads to the Shadow Realm']])) this.t = 0; }
    if (W.favors?.f) { this.up = null; if (W.map.mark?.guide) W.map.mark = null; return; } // a favor has the box; go on afterwards
    const i = this.at(), s = STEPS[i]; if (!s) return; if (this.up !== s) { this.up = s; u.setGoal(s.t, typeof s.h === 'function' ? s.h(W) : s.h);
      if (s.sale) { const q = W.home?.sales[0]?.rec; if (q) W.map.mark = { x: q.x, z: q.z, story: 1, guide: 1 }; }
      if (s.arch) { const r = W.realm?.nearest(W.player.p.x, W.player.p.z)?.r; if (r) W.map.mark = { x: r.x, z: r.z, story: 1, guide: 1 }; } }
    this.t += dt; if (s.done?.(W, this) || s.wait && this.t > s.wait) { if (s.done && !W.ui.menuOpen) W.sfx.play('ui_place'); if (W.map.mark?.guide) W.map.mark = null; this.set(i + 1); }
  }
}

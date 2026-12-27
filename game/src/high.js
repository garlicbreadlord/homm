// The stash (O) and what happens after something out of it was used: how the world looks is trip.js, how the player moves, falls, heals and is
// hurt is here. Everything has a price: what lifts one up lets one down afterwards, and too much of it ends in the dark.
//   W.high = new High(W, {teleport, mats})   update(dt)   key(e)   use(id, sure)   clear()   hand(viewmodel, dt)
//   run: how fast the legs are, fall: how strong gravity feels, punch: how hard a blow is   on: {id: seconds left}   load: how much is in the blood
import * as THREE from 'three';
import { itemGeo, makeMat } from './greens.js';
import { pic } from './pics.js';
const { min, max, sin, PI } = Math, V3 = THREE.Vector3, clamp = v => min(1, max(0, v)), io = t => t * t * (3 - 2 * t), LIMIT = 6.5;
// t: seconds it lasts, eff: which look, load: how much of it is too much, after: [seconds of coming down, how bad]
export const STUFF = {
  joint: { n: 'Joint', d: 'Slow, soft and golden. Wounds close by themselves', t: 120, eff: 'weed', load: 1, at: [.012, 0], run: .86, heal: .008, say: 'Everything is all right', end: 'You could eat a whole pie' },
  shrooms: { n: 'Shrooms', d: 'The ground breathes, and you weigh next to nothing', t: 150, eff: 'shroom', load: 1.6, at: [.014, 0], fall: .42, say: 'The grass says hello', end: 'The ground is only ground again' },
  lsd: { n: 'LSD', d: 'Time slows down whenever you stand still', t: 180, eff: 'lsd', load: 1.6, at: [.004, 0], slow: 1, say: 'You can hear the colors', end: 'The colors go back to where they belong' },
  meth: { n: 'Meth', d: 'Half as fast again, twice as strong, never out of breath. Then you pay', t: 70, eff: 'meth', load: 3, at: [.012, 0], run: 1.5, punch: 2, tire: 1, after: [65, 1], say: 'Go. Go. Go', end: 'It is over, and it wants something back' },
  coke: { n: 'Coke', d: 'Blows hurt half as much and you run faster. It does not last', t: 45, eff: 'coke', load: 2.4, at: [.012, 0], run: 1.22, tough: 1, tire: 1, after: [28, .6], say: 'You have never had a better idea than this one', end: 'It was not such a good idea' },
  dust: { n: 'Realm dust', d: 'One foot on the other side. Its creatures take you for one of them', t: 75, eff: 'dust', load: 1.8, at: [.012, 0], hide: 1, say: 'Something over there nods at you', end: 'You are all here again' } };

/** The same six as things of the toolbox. One lies in the hand like a tool, a click takes it, and there is always another */
export const drugItems = () => Object.entries(STUFF).map(([id, S]) => ({ id: 'd_' + id, name: S.n, tab: 'drugs', drug: id, photo: 'i_' + id, d: S.d, aka: 'drug' }));

export class High {
  constructor(W, api) {
    this.W = W; this.api = api; this.on = {}; this.load = 0; this.low = null; this.act = null; this.k = 0; this.out = 0; this.run = this.fall = this.punch = 1; const root = W.ui?.root; if (!root?.nodeType) return;
    const e = this.el = document.createElement('div'); e.className = 'craft stash'; e.hidden = true; e.innerHTML = '<header><h2>Stash</h2><button type="button">Close</button></header><p></p><div class="cards"><div class="set"></div></div>'; root.append(e); e.querySelector('button').onclick = () => this.close(); e.onclick = x => { const b = x.target.closest?.('[data-id]'); if (b) { this.close(); this.use(b.dataset.id); } };
  }
  get endless() { return !!this.W.creative?.on; }
  get free() { const W = this.W; return !W.story?.on && !W.royale?.on; }
  has(id) { return this.endless ? 1 : this.W.store.pocket.get(id) || 0; }

  // ---------- the stash
  key(e) { if (e.code !== 'KeyO' || e.repeat || !this.W.ui.live || !this.free) return false; this.open(); return true; }
  open() { const W = this.W, u = W.ui; if (!this.el || u.sheet) return; if (W.drive) { u.toast('Not while driving', 2000); return; } this.draw(); this.el.hidden = false; u.sheet = this; u.releaseAll(); u.root.classList.toggle('in-map', true); W.sfxRaw?.play('cloth', {}); document.exitPointerLock?.(); }
  close() { const u = this.W.ui; if (u.sheet !== this) return; u.sheet = null; this.el.hidden = true; u.root.classList.toggle('in-map', false); u.lock?.(); }
  draw() {
    const L = Object.keys(STUFF), any = L.some(id => this.has(id)), full = this.load > 3.2; this.el.querySelector('p').textContent = full ? 'You already have a lot in you. More of it may be too much.' : any ? 'What will it be?' : 'Nothing yet. Pick wild plants, grow your own in a grow box, and turn them into something with K or on a lab table.';
    this.el.querySelector('.set').replaceChildren(...L.map(id => { const S = STUFF[id], n = this.has(id), b = mk('button'), f = mk('span', 'ph'), t = mk('span', 't'), q = mk('span', 'need'), i = pic('i_' + id); b.type = 'button'; b.dataset.id = id; b.disabled = !n; if (i) f.append(i); else b.classList.add('bare'); q.append(mk('em', n ? 'ok' : '', this.endless ? 'As much as you like' : n ? `You have ${n}` : 'None')); if (this.on[id]) q.append(mk('em', 'ok', `${Math.ceil(this.on[id])} s left`)); t.append(mk('strong', '', S.n), mk('small', '', S.d), q); b.append(f, t); return b; }));
  }

  // ---------- using it
  // free: it came from the toolbox, not from the stash
  use(id, free) {
    const W = this.W, S = STUFF[id]; if (!S || this.act || this.out || !free && !this.has(id) || !this.free || W.drive || W.player.swim || W.band?.on || W.climb?.on) return false; if (!free && !this.endless) W.store.add(id, -1); this.act = { id, t: 0, n: 0, len: id === 'joint' ? 4.4 : 2.2 }; W.log.push(['use', id]); W.sfxRaw?.play('cloth', { v: .8 }); this.shape(id); return true;
  }
  shape(id) { const A = this.W.arms; this.mat ||= makeMat(this.W, { VIEWMODEL: 1 }); (this.geo ||= {})[id] ||= itemGeo(id); if (!this.m) { this.m = new THREE.Mesh(this.geo[id], this.mat); this.m.frustumCulled = false; A.rig.add(this.m); } this.m.geometry = this.geo[id]; }
  // up to the mouth, there for a moment, and down again. Whatever was in the hands is put away meanwhile
  hand(V, dt) {
    const it = this.act || this.out ? null : this.W.ui.held_?.drug, idle = it && this.free && !this.W.drive && !this.W.player.swim && !this.W.band?.on && !this.W.climb?.on; if (idle && this.was !== it) { this.was = it; this.shape(it); }
    const a = this.act, k = this.k += ((a || idle ? 1 : 0) - this.k) * (1 - Math.exp(-11 * dt)); if (this.m) this.m.visible = (a ? !a.gone : !!idle) && k > .15; if (k < .02) return; if (V.cur) V.cur.g.visible = k < .35; const id = a?.id || this.was, S = STUFF[id]; if (!S || !this.m) return; this.was = id;
    const smoke = id === 'joint', t = a ? a.t : 9, up = smoke ? max(bump(t, .7, 1.1, 1.75, 2.1), bump(t, 2.5, 2.8, 3.45, 3.8)) : bump(t, .85, 1.25, 1.6, 2), { R, L } = V, p = v0.set(.115, -.115, -.37).lerp(v1.set(.018, -.115, -.2), up); p.y -= (1 - k) * .32; const q = q0.setFromEuler(e0.set(-.35 - up * (smoke ? 1.05 : .2), .25 - up * .15, .35 + up * .25)); this.m.position.copy(p); this.m.quaternion.copy(q);
    R.pose('pinch'); R.rod(p, q, S.at[0] / 2, 1, .1); R.solve(); if (V.cur) { L.wp.y -= k * .4; L.solve(); } if (this.mat.userData.glow) this.mat.userData.glow.value = smoke ? .3 + up * 2.4 : 1;
  }
  step(a, dt) {
    const W = this.W, t0 = a.t, at = s => t0 < s && a.t >= s; a.t += dt; const mouth = () => W.cam.localToWorld(new V3(.0, -.1, -.28));
    if (a.id === 'joint') { if (at(.25)) W.sfxRaw?.play('stove_click', { v: .6, rate: 1.5 }); if (at(1) || at(2.75)) W.sfxRaw?.play('breath_in', { v: 1.1, rate: .7 }); if (at(2.05) || at(3.8)) { W.sfxRaw?.play('breath_out', { v: 1, rate: .7 }); const d = W.cam.getWorldDirection(new V3()); for (let i = 0; i < 12; i++) W.delay.push([i * .05, () => W.fx.puff(mouth(), { x: d.x * 1.1 + rnd(.2), y: d.y * 1.1 + .1 + rnd(.12), z: d.z * 1.1 + rnd(.2) }, { size: .05, grow: 5, life: 2.2, a: .2, tone: .85, drag: 1.6 })]); } if (at(1.6)) this.take(a.id); }
    else if (at(1.45)) { a.gone = 1; W.sfxRaw?.play(a.id === 'shrooms' ? 'bush_brush' : a.id === 'lsd' ? 'cloth' : 'breath_in', { v: .8, rate: a.id === 'shrooms' ? 1.6 : 1.3 }); this.take(a.id); } if (a.t >= a.len) this.act = null;
  }
  take(id) {
    const W = this.W, S = STUFF[id]; this.on[id] = min(S.t * 1.6, (this.on[id] || 0) + S.t); this.load += S.load; if (this.low?.id === id) this.low = null; W.log.push(['high', id]); W.ui.toast(S.say, 3400); if (id === 'joint') W.player.hp = min(1, W.player.hp + .05); if (this.load > LIMIT) { W.delay.push([3, () => this.pass()]); } else if (this.load > LIMIT * .62) W.ui.toast('Your heart is very loud. That should be enough', 4200);
  }
  // too much: the lights go out, and one wakes up somewhere safe
  pass() { const W = this.W; if (this.out || !this.load) return; this.out = .001; this.act = null; W.log.push(['passed out']); W.sfxRaw?.play('breath_out', { v: 1.3, rate: .6 }); W.sfx?.play('body_fall', { v: .7 }); }
  wake() {
    const W = this.W, s = W.town.spawn; this.clear(); if (!W.story?.on && !W.flat?.on && !W.realm?.on && !this.endless) this.api.teleport(s.x, s.z, s.yaw, s.y); if (!W.god) W.player.hp = min(W.player.hp, .45); W.trip.now.out = 1; this.low = { id: 'out', t: 40, len: 40, bad: .7 }; W.ui.card('You took too much', 'Somebody carried you home. They did not say who', 5200);
  }
  clear() { this.on = {}; this.load = this.out = 0; this.low = this.act = null; this.time(1); const w = this.W.trip?.want; if (w) for (const k in w) w[k] = 0; this.run = this.fall = this.punch = 1; }
  // slow time belongs to LSD only as long as nobody else has changed it
  time(v) { const W = this.W; if (this.set !== undefined && W.slow === this.set) W.slow = v; else if (v !== 1 && W.slow === 1) W.slow = v; else { this.set = undefined; return; } this.set = v === 1 ? undefined : v; }

  update(dt) {
    const W = this.W, w = W.trip?.want, P = W.player; if (!w) return; if (this.act) { this.step(this.act, dt); if (W.drive || P.swim) this.act = null; } const ids = Object.keys(this.on); this.load = max(0, this.load - dt / 42); if (!ids.length && !this.low && !this.out && !this.busy) return; this.busy = 1; for (const k in w) w[k] = 0; let run = 1, fall = 1, punch = 1, slow = 1;
    if (this.out) { this.out += dt; w.out = 1; run = .3; if (this.out > 4.6) { this.wake(); return; } }
    for (const id of ids) {
      const S = STUFF[id], left = this.on[id] -= dt; if (left <= 0) { delete this.on[id]; W.ui.toast(S.end, 3600); if (S.after) this.low = { id, t: S.after[0], len: S.after[0], bad: S.after[1] }; continue; } w[S.eff] = clamp(left / 14) * .95; if (S.run) run *= S.run; if (S.fall) fall = S.fall; if (S.punch) punch = S.punch; if (S.heal && P.hp > 0) P.hp = min(1, P.hp + S.heal * dt); if (S.tire) P.tired = 0; if (S.tough) P.tough = max(P.tough || 0, W.t + .2); if (S.hide && W.creatures) W.creatures.calm = max(W.creatures.calm || 0, W.t + .3); if (S.slow && !W.net?.on) slow = P.sp < .5 && !W.drive ? .4 : 1;
    }
    if (this.low) { const l = this.low; l.t -= dt; w.down = clamp(l.t / 8) * l.bad; run *= 1 - .25 * l.bad; if (!W.god && P.hp > .3) P.hp = max(.3, P.hp - dt * .006 * l.bad); if (l.t <= 0) { this.low = null; W.ui.toast('You feel like yourself again', 2600); } }
    if ((this.on.meth || this.on.coke || this.load > 4) && (this.beat = (this.beat || 0) - dt) < 0) { this.beat = .82; W.sfxRaw?.play('heart_beat', { v: this.load > 4 ? .8 : .4 }); }
    this.sl = (this.sl ?? 1) + (slow - (this.sl ?? 1)) * min(1, dt * 3); if (this.on.lsd || this.set !== undefined) this.time(this.sl > .985 ? 1 : this.sl); this.run = run; this.fall = fall; this.punch = punch; if (!Object.keys(this.on).length && !this.low && !this.out) this.busy = 0;
  }
}
const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const v0 = new V3(), v1 = new V3(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), rnd = k => (Math.random() - .5) * 2 * k, bump = (t, a, b, c, d) => t < a || t > d ? 0 : t < b ? io((t - a) / (b - a)) : t < c ? 1 : 1 - io((t - c) / (d - c));

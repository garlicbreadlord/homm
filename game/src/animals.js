// Animals of the woods and yards: they graze, notice whoever comes too fast or too loud, stare, and run. A hit that does not
// kill leaves a trail to follow. The body stays until somebody takes the meat, the hide and what else there is.
// Bodies, clips, shots and cars are those of creatures.js; an animal is a kind there with `animal` set, and step() is its mind.
//   W.animals = new Animals(W)   update(dt)   uses(c)   put(kind, x, z)   list   on
import * as THREE from 'three';
import { forestAt, desertD, waterD, SIZE } from './townapi.js';
import { lotAt, roadsAt, lawnAt } from './town.js';
import { NAME } from './storage.js';
const { hypot, sin, cos, atan2, abs, min, max, random, exp, PI } = Math, V3 = THREE.Vector3, R = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0], UP = new V3(0, 1, 0), v1 = new V3();
// see: how far off a walking player is noticed. run: m/s. herd: who comes along. loot: thing, least, most
export const ANIMALS = {
  deer: { name: 'Buck', hp: 85, r: .42, m: 1.4, see: 36, run: 9, herd: ['doe', 'doe'], loot: [['meat', 3, 4], ['hide', 1, 2], ['antler', 2, 2]], size: [.98, 1.08], w: 3 },
  doe: { name: 'Doe', hp: 70, r: .4, m: 1.2, see: 38, run: 9, herd: ['doe'], loot: [['meat', 2, 3], ['hide', 1, 1]], size: [.93, 1.02], w: 2 },
  rabbit: { name: 'Rabbit', hp: 14, r: .16, m: .2, see: 16, run: 7.4, herd: ['rabbit'], loot: [['meat', 1, 1]], size: [.95, 1.15], yard: 1, w: 3 },
  turkey: { name: 'Wild turkey', hp: 26, r: .26, m: .4, see: 24, run: 5.4, herd: ['turkey', 'turkey'], loot: [['meat', 1, 2], ['feather', 2, 4]], size: [.95, 1.1], w: 2 },
  boar: { name: 'Wild boar', hp: 150, r: .42, m: 1.8, see: 20, run: 6.6, herd: [], loot: [['meat', 3, 5], ['hide', 1, 1], ['claw', 1, 2]], size: [.95, 1.1], dmg: .22, reach: 1.7, fights: 1, w: 1.4 },
};
for (const k in ANIMALS) Object.assign(ANIMALS[k], { animal: 1, red: 1, place: 'forest', bash: 0, weak: 'head', dmg: ANIMALS[k].dmg || 0, reach: ANIMALS[k].reach || 1, hint: '' });
const BODY = 150; // seconds a body stays

// ---------- one animal, sixty times a second. c is a Creature
export function step(c, dt) {
  const W = c.W, K = c.K, C = W.cam.position, D = W.drive, P = D ? D.pos : W.player.p; c.age += dt; c.st += dt; c.cd -= dt; c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; c.dn = hypot(c.x - C.x, c.z - C.z);
  if (c.state === 'die') { c.stop(dt, 3); if (c.st < 1.5) c.move(dt); if (c.st > BODY && (c.dn > 40 || !c.inView)) c.gone = 1; return; }
  if (c.burn) { c.hp -= dt * K.hp / 4; if (c.hp <= 0) { c.die(null); return; } }
  if (c.trail > 0) { c.trail -= dt; if ((c.dripT = (c.dripT || 0) - dt) < 0 && c.dn < 70) { c.dripT = .28; W.blood?.drip?.(c.pos.x, c.pos.y, c.pos.z, .06); } if (K.m < 3) c.hp -= dt * K.hp * .012; if (c.hp <= 0) { c.die(null); return; } }
  const dp = c.dp = hypot(P.x - c.x, P.z - c.z);
  if (c.state === 'hurt') { c.stop(dt, 5); if (c.st > c.dur('hurt') * .7) wounded(c); c.move(dt); return; }
  if (c.state === 'attack') { c.struck(dt, P, dp, P.y - c.y); return; }
  if (c.lead && W.horses?.walk(c, dt)) return;
  if (dp > 90 && c.state === 'idle') { if ((c.id + (c.fr || 0)) % 4) return; }
  // how much of the player there is to notice: a slow or crouching one is let much closer
  if ((c.look_ = (c.look_ || 0) - dt) < 0) {
    c.look_ = .22; const sp = W.player.sp || 0, k = W.creative?.spec ? 0 : D ? 1.5 : (W.in.crouch ? .32 : sp < .4 ? .5 : sp < 2.6 ? .85 : 1.3) * (c.head_ ? .8 : 1) * (/night/.test(W.time) ? .8 : 1), loud = W.t - W.animals.bang < .4 && dp < 95, r = K.tame ? 0 : K.see * k;
    if (loud || dp < r * (K.wild ? .11 : .55) || !K.tame && dp < (K.wild ? .9 : 3.2) && k) { if (K.fights && !loud && dp < 7 && !D && !W.god) fight(c); else if (c.state !== 'flee' && c.state !== 'fight') flee(c, P); else if (c.state === 'flee') c.till = max(c.till, W.t + 2); }
    else if (dp < r && c.state !== 'flee' && c.state !== 'fight') { if (c.state !== 'alert') { c.set('alert'); c.wary = R(2.2, 5); for (const q of c.pack || []) if (q !== c && !q.dead && q.state === 'idle') { q.set('alert'); q.wary = R(1.5, 4); } } c.alert = W.t; }
  }
  const s = c.state;
  if (s === 'alert') { c.stop(dt, 9); c.face(P, dt, 1.6); c.play('alert', .25); if (dp > K.see * 1.2 || c.st > c.wary + 4) { c.set('idle'); c.alert = null; } else if (c.st > c.wary && dp < K.see * .7 && !(K.wild && W.in.crouch)) flee(c, P); c.move(dt); return; }
  if (s === 'flee') {
    if (W.t > c.till && dp > 48 || W.t > c.till + 14) { c.set('idle'); c.alert = null; c.home.x = c.x; c.home.z = c.z; c.to = null; } const a = atan2(c.x - c.from.x, c.z - c.from.z) + c.bolt * sin(c.age * 1.3 + c.wob);
    c.steer(c.x + sin(a) * 12, c.z + cos(a) * 12, K.run * (c.trail > 0 ? .72 : 1), dt, 5.5); if (c.block && (c.stuck = (c.stuck || 0) + dt) > .5) { c.stuck = 0; c.bolt = -c.bolt * 1.6 || 1; c.from = { x: c.x - sin(a + 1.4) * 6, z: c.z - cos(a + 1.4) * 6 }; } c.move(dt); c.gait(dt); return;
  }
  if (s === 'fight') { if (dp > 26 || c.hits > 1 || D) { flee(c, P); return; } if (dp < K.reach * .95 && c.cd < 0 && abs(P.y - c.y) < 1.4) { c.hits++; c.play('attack', .08); c.set('attack'); c.hitAt = c.L?.clips.attack?.hit ?? .34; c.then = () => { c.set('fight'); c.cd = 1.1; }; return; } c.steer(P.x, P.z, dp < 1.6 ? 1 : K.run, dt, 4); c.move(dt); c.gait(dt); return; }
  // nothing going on: a few steps, then down to the grass again
  if (c.wait > 0) { c.wait -= dt; c.stop(dt); c.head_ = c.eats; c.play(c.eats ? 'graze' : 'idle', .5); if (c.wait <= 0) { const a = R(-PI, PI), d = R(2, 9) * (K.r < .3 ? .5 : 1); c.to = { x: c.home.x + sin(a) * d, z: c.home.z + cos(a) * d }; c.st = 0; } }
  else { c.head_ = 0; if (!c.to || c.dist(c.to) < .9 || c.st > 9) { c.to = null; c.wait = R(4, 13); c.eats = random() < .75; } else { const w = c.L?.clips.walk; c.steer(c.to.x, c.to.z, (w ? w.stride / w.duration : 1) * c.s, dt, 2); if (c.block) c.to = null; } }
  c.move(dt); if (!(c.wait > 0)) c.gait(dt);
}
function flee(c, P) { const W = c.W; for (const q of c.pack || [c]) { if (q.dead || q.state === 'flee' || q.state === 'hurt' && q !== c || q.dist(c) > 45) continue; q.set('flee'); q.from = { x: P.x, z: P.z }; q.till = W.t + R(5, 8); q.bolt = R(-.5, .5); q.alert = W.t; q.head_ = 0; q.wait = 0; q.think = q === c ? 0 : R(0, .3); } if (c.dn < 30) W.sfx.play('rustle', { p: c.pos.clone(), v: .9, rate: c.K.m > 1 ? .8 : 1.2 }); }
function fight(c) { if (c.state === 'fight') return; c.set('fight'); c.hits = 0; c.cd = .2; c.alert = c.W.t; }
// called when it was hit and is still alive
export function wounded(c) { const W = c.W, P = W.drive ? W.drive.pos : W.player.p; c.trail = max(c.trail || 0, 14); if (c.K.fights && !W.god && !W.drive && hypot(P.x - c.x, P.z - c.z) < 22) { fight(c); c.hits = 0; } else flee(c, P); }

// ---------- where they are
export class Animals {
  constructor(W) { this.bang = -9; this.W = W; this.list = []; this.t = 3; this.on = true; this.hold = 0; }
  get most() { const q = this.W.q; return q.low || q.lite ? 3 : 6; }
  fits(k, x, z) {
    if (abs(x) > SIZE / 2 - 30 || abs(z) > SIZE / 2 - 30 || desertD(x, z) < 12 || waterD(x, z) < 3 || lotAt(x, z, 4) || (roadsAt(x, z)[0]?.e ?? 99) < 4) return false; const f = forestAt(x, z); return ANIMALS[k].yard ? f > .15 || lawnAt(x, z) > .5 && random() < .5 : f > .22;
  }
  put(k, x, z, o = {}) { const c = this.W.creatures.spawn(k, x, z, { mine: 1, one: 1, ...o }); if (c) { c.wait = R(1, 9); c.eats = random() < .8; this.list.push(c); } return c; }
  update(dt) {
    if (this.W.player.noise > .9) this.bang = this.W.t; // a shot fades faster than they listen
   
    if ((this.t -= dt) > 0) return; this.t = .8; const W = this.W, M = W.creatures, L = this.list, P = W.drive ? W.drive.pos : W.player.p; if (!M) return;
    const off = !this.on || W.realm?.on || W.story?.on; for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c.gone || !M.list.includes(c)) L.splice(i, 1); else if (off || hypot(c.x - P.x, c.z - P.z) > (c.dead ? 170 : 125)) { M.remove(c); L.splice(i, 1); } }
    if (off || L.filter(c => !c.dead).length >= this.most || (this.hold -= .8) > 0) return;
    // a few tries now and then, out of sight or far off between the trees
    const ks = Object.keys(ANIMALS); let n = random() * ks.reduce((s, k) => s + ANIMALS[k].w, 0), k = ks.find(k => (n -= ANIMALS[k].w) < 0) || 'doe';
    for (let i = 0; i < 6; i++) { const a = R(-PI, PI), small = ANIMALS[k].r < .3, d = small ? R(26, 48) : R(52, 95), x = P.x + sin(a) * d, z = P.z + cos(a) * d; if (!this.fits(k, x, z)) continue; if (W.people?.seen(x, z, W.cam.position) && d < (small ? 40 : 70)) continue;
      const pack = [], c = this.put(k, x, z, { pack }); if (!c) return; pack.push(c); for (const h of ANIMALS[k].herd) { if (random() < .35 || L.filter(c => !c.dead).length >= this.most) continue; const hx = x + R(-5, 5), hz = z + R(-5, 5); if (!this.fits(h, hx, hz)) continue; const q = this.put(h, hx, hz, { pack }); if (q) pack.push(q); } this.hold = R(12, 30); return; }
  }
  // F on a body
  uses(add) { const P = this.W.player.p; for (const c of this.W.creatures?.list || []) if (c.K.animal && !c.K.hoof && c.dead && !c.gone && c.st > .8 && hypot(c.x - P.x, c.z - P.z) < 3) add(c.pos, `Take the ${/rabbit|turkey/.test(c.kind) ? c.K.name.toLowerCase().replace('wild ', '') : 'meat and hide'}`, () => this.take(c), .6); }
  take(c) {
    if (c.gone || c.taken) return; c.taken = 1; const W = this.W, got = []; for (const [id, a, b] of c.K.loot) { const n = a + (random() * (b - a + 1) | 0); if (n) { W.store.add(id, n); got.push(NAME(id) + (n > 1 ? ' ×' + n : '')); } }
    W.sfx.play('cloth', { p: c.pos.clone(), v: 2 }); W.sfx.play('rustle', { p: c.pos.clone(), v: .9, rate: .7 }); W.fx.dust(c.pos.clone(), 3, .5, [.3, .28, .22], .5); W.ui.toast(got.join(', '), 3600); W.store.list(5); W.log.push(['hunt', c.kind, ...got]); W.home?.first(c.kind); W.creatures.remove(c);
  }
}

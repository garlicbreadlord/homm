// Horses to ride. They stand by the barns and wherever a map says so, graze, and let anybody up. W goes, Shift gallops, A and D turn, S holds back,
// Space jumps a fence; the horse also goes where the rider looks, except while they aim. Wild ones shy away and bolt before they give in.
// The body, the clips and the shots are those of creatures.js; a horse is a kind there with `tame` or `wild` set, and animals.js is its mind while
// nobody sits on it.
//   W.horses = new Horses(W)   step(dt): moves the rider (true when it did)   draw(a): before the view   update(dt)   uses(c)   key(e): X calls it
//   on: the ride, or null      off(): get down      put(x, z, {yaw, coat, wild})  one more horse that belongs there; maps name theirs in SPEC.horses
import { across, open } from './across.js';
import * as THREE from 'three';
import { SPEC } from './maps/index.js';
import { TOWN, lotAt, roadsAt, areaAt, desertD } from './town.js';
import { waterD, waterY, forestAt } from './townapi.js';
const { hypot, sin, cos, atan2, abs, min, max, random, PI } = Math, V3 = THREE.Vector3, cl = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = a => atan2(sin(a), cos(a)), R = (a, b) => a + random() * (b - a), A = new V3();
const OF = ['bay', 'chestnut', 'grey', 'black', 'brown', 'palomino'], KIND = { hp: 260, r: .52, m: 3, animal: 1, red: 1, place: 'forest', bash: 0, weak: 'head', dmg: 0, reach: 1, hint: '', see: 30, run: 9.5, voice: 'horse', hoof: 1, herd: [], loot: [], size: [.98, 1.04], feel: [.55, 1.15, 2.1] };
export const HORSES = { horse: { ...KIND, name: 'Horse', tame: 1 }, horse_wild: { ...KIND, name: 'Wild horse', wild: 1, looks: ['horse'], icon: 'horse' } };
const WALK = 1.7, TROT = 4.3, GALLOP = 11, SIT = .80, AHEAD = .16, STAND = .80, SEAT = 1.555, HIGH = 5.5, DEEP = 1.05, NEAR = 115;
const SOFT = /grass|leaves|dirt|sand|snow|mud|field|soil|straw/;

export class Horses {
  constructor(W) { this.W = W; this.on = null; this.all = []; this.mine = null; this.t = 0; this.bob = this.lean = 0; this.settle(); }
  get free() { const W = this.W; return !W.realm?.on && !W.royale?.on && !W.story?.on && !W.creative?.fly && !W.creative?.spec; }
  get most() { const q = this.W.q; return q.low || q.lite ? 3 : 6; }

  // ---------- where they are
  settle() {
    let n = 0; const add = (x, z, yaw, o) => this.put(x, z, { yaw, coat: OF[n++ % OF.length], ...o });
    for (const [x, z, yaw, o] of SPEC?.horses || []) add(x, z, yaw, o);
    // two beside every barn, where there is room for them
    for (const l of TOWN.lots) { if (l.kind !== 'barn') continue; let k = 0; for (const [a, b] of [[l.e.x0 - 4.5, 3], [l.e.x0 - 5, -4], [l.e.x1 + 5.5, -4], [-3, l.e.z0 - 5], [4, l.e.z0 - 5.5], [l.e.x1 + 5, -9]]) { const s = sin(l.yaw), e = cos(l.yaw), x = l.x + a * e + b * s, z = l.z - a * s + b * e; if (k < 2 && this.fits(x, z)) { k++; add(x, z, l.yaw + a * .7 + b, {}); } } }
    // and three wild ones out in the open, as far from the houses as the map allows
    if (!SPEC || SPEC.wild) { let best = null, bs = 0; for (let i = 0; i < 700; i++) { const x = (i * 137.51) % 900 - 450, z = (i * 61.73) % 900 - 450; if (forestAt(x, z) > .14 || waterD(x, z) < 14 || lotAt(x, z, 34) || !this.fits(x, z) || !this.fits(x + 7, z + 2) || !this.fits(x - 5, z + 6)) continue; const s = min(120, roadsAt(x, z)[0]?.e ?? 120); if (s > bs) { bs = s; best = [x, z]; } } if (best) for (const [a, b] of [[0, 0], [7, 2], [-5, 6]]) add(best[0] + a, best[1] + b, a, { wild: 1 }); this.wilds = best; }
  }
  fits(x, z) { const T = this.W.ter, y = T.h(x, z); return !lotAt(x, z, 1.5) && areaAt(x, z)?.crop !== 'corn' && desertD(x, z) > 4 && (roadsAt(x, z)[0]?.e ?? 99) > 2.5 && waterD(x, z) > 4 && !this.W.people?.hitOb(x, z, 1.3) && max(abs(T.h(x + 2, z) - y), abs(T.h(x, z + 2) - y), abs(T.h(x - 2, z) - y), abs(T.h(x, z - 2) - y)) < .8; }
  put(x, z, o = {}) { const h = { x, z, x0: x, z0: z, yaw: o.yaw ?? R(-PI, PI), coat: o.coat || 'bay', wild: o.wild ? 1 : 0, c: null, back: 0 }; this.all.push(h); return h; }
  show(h) { const c = h.c = this.W.creatures.spawn(h.wild ? 'horse_wild' : 'horse', h.x, h.z, { mine: 1, one: 1, yaw: h.yaw, coat: h.coat, bare: h.wild }); if (c) { c.wait = R(2, 9); c.eats = random() < .7; if (h.hp) c.hp = h.hp; } return c; }
  hide(h) { const c = h.c; h.c = null; if (!c || c.gone) return; h.x = c.x; h.z = c.z; h.yaw = c.yaw; h.hp = c.hp; this.W.creatures.remove(c); }
  // the record of a horse; one from the toolbox gets its own when it is first ridden
  of(c) { let h = this.all.find(h => h.c === c); if (!h) { h = this.put(c.x, c.z, { yaw: c.yaw, wild: c.K.wild }); h.c = c; } return h; }
  update(dt) {
    const W = this.W; if (this.call) this.come(dt); if ((this.t -= dt) > 0) return; this.t = .5; const M = W.creatures, P = W.player.p; if (!M) return; const off = !this.free || W.flat?.on; let n = 0;
    for (const h of this.all) {
      const c = h.c; if (c && (c.gone || !M.list.includes(c))) { h.c = null; if (c.dead) this.lose(h); continue; } if (this.on?.h === h) { n++; continue; }
      const d = c ? hypot(c.x - P.x, c.z - P.z) : hypot(h.x - P.x, h.z - P.z); if (c) { if (c.dead) { if (off || d > 150) { M.remove(c); h.c = null; this.lose(h); } } else if (off || d > NEAR + 30) this.hide(h); else n++; if (c.hp < c.K.hp && !c.dead) c.hp = min(c.K.hp, c.hp + .5); }
    }
    if (off || n >= this.most) return; let b = null, bd = NEAR; for (const h of this.all) { if (h.c || h.back > W.t) continue; const d = hypot(h.x - P.x, h.z - P.z); if (d < bd) { bd = d; b = h; } } if (b) this.show(b);
  }
  // a dead one is not replaced before a good while, and then at home
  lose(h) { h.x = h.x0; h.z = h.z0; h.hp = 0; h.back = this.W.t + 420; if (this.mine === h) this.mine = null; }

  // ---------- X: the one ridden last comes, from wherever it is
  key(e) { if (e.code !== 'KeyX' || e.repeat || this.on || !this.free || this.W.drive || this.W.flat?.on) return false; const W = this.W, h = this.mine; W.sfx.play('whistle', { v: 1 }); W.player.noise = max(W.player.noise, .5); if (!h) { W.ui.toast('No horse knows your whistle yet. Ride one first', 2600); return true; } if (W.inB) { W.ui.toast('It cannot hear you in here', 2200); return true; } this.call = { h, t: 0 }; return true; }
  come(dt) {
    const W = this.W, k = this.call, h = k.h, P = W.player.p; k.t += dt; if (this.on || !this.free || k.t > 24 || h.back > W.t) { this.call = null; if (h.c) this.rest(h.c); return; }
    if (!h.c || h.c.gone || hypot(h.c.x - P.x, h.c.z - P.z) > 90) { // from far away it is brought nearer, out of sight
      for (let i = 0; i < 12; i++) { const a = atan2(W.fx_, W.fz_) + PI + R(-1.5, 1.5), d = R(38, 60), x = P.x + sin(a) * d, z = P.z + cos(a) * d; if (!this.fits(x, z) || W.people?.seen(x, z, W.cam.position)) continue; if (W.people && i < 9 && !open(W, { x, z }, P) && !(across(W, { x, z }, P)?.left < 4)) continue; /* a place from which there is a way */ if (h.c) this.hide(h); h.x = x; h.z = z; h.yaw = atan2(x - P.x, z - P.z); this.show(h); break; } if (!h.c) return;
    }
    const c = h.c; if (c.dead) { this.call = null; return; } if (!k.said && k.t > .7) { k.said = 1; c.say('alert'); } c.lead = 1; const d = hypot(P.x - c.x, P.z - c.z); if (d < 3.2) { this.call = null; this.rest(c); W.log.push(['horse', 'came']); return; }
    // round houses and fences where the straight way is closed
    if (W.people && (k.look = (k.look ?? 0) - dt) < 0) { k.look = 1.2; k.way = d < 5 || open(W, c, P) ? null : across(W, c, P)?.path; } while (k.way?.length && hypot(k.way[0].x - c.x, k.way[0].z - c.z) < 2.6) k.way.shift(); const w = k.way?.[0];
    c.led = { x: (w || P).x, z: (w || P).z, v: w ? min(d > 14 ? GALLOP * .55 : TROT, 2 + hypot(w.x - c.x, w.z - c.z)) : d > 14 ? GALLOP * .8 : d > 6 ? TROT : WALK };
  }
  rest(c) { c.lead = 0; c.led = null; c.home.x = c.x; c.home.z = c.z; c.to = null; c.wait = R(6, 14); c.eats = 0; if (!c.dead) c.set('idle'); }

  // ---------- on and off
  uses(add) {
    if (this.on || !this.free || this.W.drive) return; const P = this.W.player.p; for (const c of this.W.creatures?.list || []) {
      if (!c.K.hoof || c.dead || c.gone || c.air || abs(c.y - P.y) > 1.4) continue; const s = -sin(c.yaw), k = -cos(c.yaw), u = cl((P.x - c.x) * s + (P.z - c.z) * k, -.6, .8); if (hypot(P.x - c.x - s * u, P.z - c.z - k * u) > (c.K.wild ? 2.5 : 2)) continue;
      for (const y of [.75, 1.35]) add({ x: c.x + s * u, y: c.y + y * c.s, z: c.z + k * u }, c.K.wild && !this.of(c).broke ? 'Climb on the wild horse' : 'Ride the horse', () => this.sit(c), .7);
    }
  }
  sit(c) {
    const W = this.W, P = W.player, h = this.of(c); if (this.on || W.drive) return; this.call = null; c.lead = 0; c.led = null; c.trail = 0; c.rider = 1; c.set('ride'); c.vx = c.vz = 0; h.c = c; this.mine = h; this.on = { h, c, v: 0, st: 0, up: 0, from: P.p.clone(), eye: P.eye, d: 0, wild: c.K.wild && !h.broke ? R(5, 7) : 0, was: P.p.clone() };
    W.band?.on && W.band.stop('Bandage put away'); W.fish?.on && W.fish.stop?.(); W.sfx.play('cloth', { v: 2 }); W.sfx.play('settle_fabric', { v: 1 }); W.log.push(['horse', 'on', c.kind]);
    if (this.on.wild) { c.play('rear', .12); c.say('alert'); W.ui.toast('Hold on', 1800); } else if (!this.told) { this.told = 1; W.ui.toast('W goes, Shift gallops, S holds back, Space jumps. E gets you down, X calls it back', 5200); }
  }
  // hard: thrown off
  off(hard) {
    const W = this.W, P = W.player, r = this.on; if (!r) return; const c = r.c; if (!hard && (c.air || r.v > 6)) { r.halt = 1; return; } this.on = null; this.bob = this.lean = 0; c.rider = 0; c.hold = 0; if (!c.dead) this.rest(c); else c.vx = c.vz = 0;
    // to the left, as one does, unless something stands there
    let k = -1; for (const s of [-1, 1]) if (!W.creatures.hit(c.x, c.y + .8, c.z, cos(c.yaw) * s, 0, -sin(c.yaw) * s, 1.4)) { k = s; break; } const s = (hard ? 1.15 : .95) * k, x = c.x + cos(c.yaw) * s, z = c.z - sin(c.yaw) * s;
    P.p.set(x, max(c.y, W.creatures.floor(x, z)) + .05, z); P.pp.copy(P.p); P.ey = P.p.y; P.eye = hard ? .7 : 1.9; P.v.set(-sin(c.yaw) * r.v * .4, 0, -cos(c.yaw) * r.v * .4); P.body.setTranslation({ x, y: P.p.y + .9, z }, true); W.sfx.play(hard ? 'body_fall' : 'land_' + (this.soft(c) ? 'grass' : 'asphalt'), { v: hard ? 1 : .7 }); if (hard) { P.dip = .3; W.shake(.4); } W.log.push(['horse', 'off', hard ? 1 : 0]);
  }

  // ---------- sixty times a second with somebody up
  step(dt) {
    const r = this.on, W = this.W; if (!r) return false; const { c, h } = r, P = W.player, I = W.in;
    if (!c.dead && !c.gone && hypot(P.p.x - r.was.x, P.p.z - r.was.z) > 2.5) { this.on = null; this.bob = this.lean = 0; c.rider = 0; this.rest(c); return false; } // somebody else has put the player down
    if (c.dead || c.gone) { this.off(1); W.hurt(.12, { x: c.x, y: c.y, z: c.z }, 'The fall'); return true; } if (!this.free || W.drive || P.hp <= 0) { this.off(); if (this.on) this.off(1); return false; }
    c.age += dt; c.st += dt; c.alert = null; c.px = c.x; c.py = c.y; c.pz = c.z; c.pyaw = c.yaw; c.dn = 0; P.pp.copy(P.p); c.trail = 0; const T = W.ter, fx = -sin(c.yaw), fz = -cos(c.yaw), slow = W.creatures.hex ?? 1;
    if (c.state === 'hurt' || c.state === 'flee') { c.state = 'ride'; if (r.v < 1) c.play('hurt', .1); r.stop = .35; }
    r.up = min(1, r.up + dt / .5); let my = I.my, mx = I.mx, run = I.sprint, aim = I.aim || W.held;
    if (r.wild > 0) { r.wild -= dt; if ((r.rear = (r.rear ?? .9) - dt) > 0) { my = 0; run = 0; } else { my = 1; run = 1; r.sw = (r.sw || 0) - dt; if (r.sw < 0) { r.sw = R(.5, 1.1); r.tw = R(-1, 1); if (random() < .3 && !c.air && r.v > 3) this.leap(r); } mx = r.tw; } aim = 1; if (r.wild <= 0) { h.broke = 1; W.ui.toast('It has got used to you', 2600); W.log.push(['horse', 'broke']); } }
    if (r.halt) { my = -1; if (r.v < 3 && !c.air) { r.halt = 0; this.off(); return true; } }
    // what lies ahead: a wall is not run into, deep water not entered
    const look = .9 + r.v * .32, wall = r.v > .4 && !c.air && W.creatures.hit(c.x, c.y + 1.45, c.z, fx, 0, fz, look + .5), depth = (x, z) => T.ice?.at(x, z) ? 0 : waterD(x, z) < 1 ? (waterY(x, z) ?? -99) - T.h(x, z) : 0, wet = depth(c.x, c.z), deep = depth(c.x + fx * look, c.z + fz * look) > DEEP; r.wet = wet;
    const top = GALLOP * (1 - .55 * cl(wet / .9)); let want = my > .2 ? run ? top : (I.crouch ? WALK : min(top, TROT)) * min(1, my + .2) : my < -.2 && r.v < .3 ? -1.1 : 0; want *= slow; if ((r.stop = (r.stop || 0) - dt) > 0) want = min(want, TROT);
    if (wall && want > 0) want = min(want, wall.t < 1.5 ? 0 : WALK); if (deep && want > 0) want = 0;
    if (!c.air) { const e = 1.1, rise = (T.h(c.x + fx * e, c.z + fz * e) - T.h(c.x - fx * e, c.z - fz * e)) / (2 * e); if (want > TROT) want *= cl(1 - max(0, rise) * .7, .45, 1); const k = want > r.v ? r.v < TROT ? 5.5 : 4.2 : my < -.2 || wall || deep ? 11 : 4.5; r.v += cl(want - r.v, -k * dt, k * dt); }
    // the rein, or the rider's eyes
    r.st += (cl(-mx, -1, 1) - r.st) * min(1, dt * 7); const rate = r.v < 1 ? 1.7 : 2.3 - 1.15 * cl(r.v / GALLOP), k = c.air ? .3 : 1; let turn = r.st * rate * dt * k; P.yaw += turn; if (abs(mx) < .15 && my > .2 && !aim) { const d = wrap(P.yaw - c.yaw); turn += cl(d * 3.2 * dt, -rate * dt, rate * dt) * k; } c.yaw = wrap(c.yaw + turn); r.turn = turn / dt;
    if (I.jump && !r.jl) { r.jl = 1; if (!c.air) { if (r.v > 2.6) this.leap(r); else if (r.v < .6 && !(r.pose > W.t) && c.act?.rear) { c.play('rear', .12); r.pose = W.t + c.dur('rear') * .95; if (random() < .6) c.say('alert'); } } } if (!I.jump) r.jl = 0;
    if (r.pose > W.t) r.v = min(r.v, .3); c.vx = -sin(c.yaw) * r.v; c.vz = -cos(c.yaw) * r.v; const air = c.air, vy = c.vy; c.move(dt); const go = ((c.x - c.px) * -sin(c.yaw) + (c.z - c.pz) * -cos(c.yaw)) / dt; if (!c.air && r.v > .5 && go < r.v * .55) r.v = max(0, go); if (r.v < 0 && go > r.v * .5) r.v = min(0, go);
    if (air && !c.air) { P.dip = cl(-vy * .016, .02, .16); this.hoof(c, c.x, c.z, 1.3); r.jump = 0; W.log.push(['horse', 'land', +(r.far ? hypot(c.x - r.far[0], c.z - r.far[1]) : 0).toFixed(1)]); }
    this.crowd(r); this.gait(c, r.v); r.d += abs(r.v) * dt;
    // the rider
    const seat = this.high(c.L) * c.s, u = r.up * r.up * (3 - 2 * r.up), y = c.y + seat - STAND; P.p.set(c.x - sin(c.yaw) * AHEAD, y, c.z - cos(c.yaw) * AHEAD); if (r.up < 1) P.p.lerpVectors(r.from, P.p.clone(), u); r.was.copy(P.p); P.eye = r.eye + (SIT + STAND - r.eye) * u; P.v.set(0, 0, 0); P.sp = 0; P.gr = true; P.air = 0; P.swim = false; P.dist = 0; P.noise = max(P.noise, cl(r.v * .06, 0, .7)); P.body.setNextKinematicTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z });
    return true;
  }
  leap(r) { const c = r.c; c.vy = HIGH; c.air = 1; r.jump = 1; r.far = [c.x, c.z]; c.play('jump', .1); this.hoof(c, c.x, c.z, 1.2); this.W.log.push(['horse', 'jump']); }
  // whoever stands in the way of a gallop is knocked over
  crowd(r) { const W = this.W, c = r.c; if (r.v < 4.5 || c.y > this.W.creatures.floor(c.x, c.z) + .8) return; const fx = -sin(c.yaw), fz = -cos(c.yaw); for (const q of W.people?.list || []) { if (q.rag || q.gone || q.me || abs(q.y - c.y) > 1.5) continue; const x = q.x - c.x, z = q.z - c.z, f = x * fx + z * fz; if (f < 0 || f > 1.7 || abs(x * fz - z * fx) > .6) continue; q.fall?.({ x: fx * r.v * .45, y: 1.6, z: fz * r.v * .45 }, null, null, 0, { tone: .5 }); r.v *= .8; W.sfx.play('body_fall', { p: { x: q.x, y: q.y + 1, z: q.z }, v: 1 }); } }

  // ---------- how it moves: which clip, and each one as fast as the ground goes by
  gait(c, v) {
    const L = c.L?.clips; if (!L) return; const r = this.on?.c === c ? this.on : null; if (c.air && r?.jump) { c.play('jump', .1); return; } if (r?.pose > this.W.t || r?.wild > 0 && r.rear > 0) return; if (c.an === 'hurt' && c.act.hurt?.isRunning() && abs(v) < 1) return;
    const spin = abs(wrap(c.yaw - c.pyaw)) * 60 * .7, u = max(abs(v), spin > .3 ? spin : 0) / c.s; if (u < .15) { c.play('idle', .3); return; }
    const sp = n => L[n].stride / L[n].duration, has = n => L[n] ? n : n === 'trot' ? 'walk' : 'run', now = c.an; let g = u > (now === 'gallop' || now === 'run' ? 5.6 : 6.4) ? 'gallop' : u > (now === 'trot' ? 2.3 : 2.8) ? 'trot' : 'walk'; g = has(g); const ph = /walk|trot|gallop|run/.test(now) && now !== g ? c.anim.time / c.anim.getClip().duration : -1; c.play(g, .22, cl(u / sp(g), .4, 1.9) * (v < 0 ? -1 : 1)); if (ph >= 0) c.anim.time = ph * c.anim.getClip().duration;
  }
  soft(c) { const W = this.W, h = W.creatures.hit(c.x, c.y + .5, c.z, 0, -1, 0, 1.1, 1), e = h?.e; if (e?.t === 'piece') return false; return SOFT.test(W.ter.surface(c.x, c.z, W.snow) || ''); }
  hoof(c, x, z, k = 1) {
    const W = this.W; if (c.dn > 45) return; const fast = c.an === 'gallop' || c.an === 'run'; if ((c.sf_ = (c.sf_ || 0) - 1) < 0) { c.sf_ = 3; c.soft = this.soft(c); } const p = { x, y: c.y + .1, z }, v = (fast ? 1 : c.an === 'trot' ? .75 : .5) * k; if (this.on?.c === c && this.on.wet > .06) { W.sfx.play('step_water', { p, v: v * 1.2, rate: .85 }); W.sea?.ripple(x, z, .4); return; }
    W.sfx.play(c.soft ? 'hoof_soft' : 'hoof_hard', { p, v, rate: R(.93, 1.07) }); if (W.snow > .5) W.sfx.play('step_snow', { p, v: v * .8, rate: .8 }); if (fast && c.soft && c.dn < 30) W.fx.dust(A.set(x, c.y + .06, z), 2, .35, W.snow > .5 ? [.93, .95, 1] : [.34, .29, .22], .5);
  }
  // what it does by itself for whoever called: animals.js asks
  walk(c, dt) { const l = c.led; if (!l) return false; c.steer(l.x, l.z, l.v, dt, 3.4); c.move(dt); this.gait(c, hypot(c.vx, c.vz)); return true; }

  // ---------- once a picture, before the view: the horse stands where it is drawn, and the rider's eyes go with its back
  draw(a, dt) {
    const r = this.on; if (!r) return; const c = r.c, W = this.W, M = W.creatures; if (!c.L || c.gone) return; M.a = a; c.drawn = 0; c.pose(dt); c.drawn = 1; const t = c.anim ? c.anim.time / c.anim.getClip().duration * 2 * PI : 0, g = c.an, amp = c.air ? 0 : g === 'gallop' || g === 'run' ? .045 : g === 'trot' ? .026 : g === 'walk' ? .012 : 0, n = g === 'gallop' || g === 'run' ? 1 : 2; this.amp = (this.amp || 0) + (amp - (this.amp || 0)) * .1; this.bob = -abs(cos(t * n / 2)) * this.amp * 1.6; this.lean += (cl(r.turn || 0, -1.4, 1.4) * -.02 * cl(r.v / 7) - this.lean) * .1;
  }
  // how high the saddle is, from its bone at rest
  high(L) { if (!L) return SEAT; if (L.seat) return L.seat; const B = L.H.bones; let y = 0, b = B.find(b => b.name === 'seat'); for (; b; b = B.find(q => q.name === b.parent)) y += b.offset[1]; return L.seat = y || (L.H.height || 1.9) * .8; }
  // for rider.js: where to sit, and which way the horse looks
  get seat() { const r = this.on, c = r?.c; if (!c?.g) return null; const S = this.s_ || (this.s_ = { saddle: 1, group: c.g, p: new V3(), q: new THREE.Quaternion(), seat: [0, 0, 0] }); S.group = c.g; S.yaw = c.pyaw + wrap(c.yaw - c.pyaw) * this.W.creatures.a; S.s = c.s; S.up = r.up; const b = c.B.seat; if (b) S.p.setFromMatrixPosition(b.matrixWorld); else S.p.set(0, this.high(c.L), 0).applyMatrix4(c.g.matrixWorld); S.q.copy(c.g.quaternion); S.gait = this.bob; S.head = c.hd; return S; }
}

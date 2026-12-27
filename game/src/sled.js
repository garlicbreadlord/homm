// The sled of Stillwater Pass. One stands at the top of the piste, one at the lodge, one by the lake. It runs by itself where it goes down, and far
// over the ice. From the top to the lodge there are gates to go through, a clock, and five times to beat.
//   W.sled = new Sled(W, scene, {line: SPEC.piste, end: name, hit(h, dmg, dir)})   step(dt): moves the player while they ride (true when it did)
//   update(dt)   draw(a)   uses(c)   on: the ride, or null   off(): get up
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mapKey } from './maps/index.js';
import { named } from './names.js';
const { hypot, sin, cos, min, max, abs, PI, atan2, sqrt, floor, exp } = Math, V3 = THREE.Vector3, A = new V3(), B = new V3(), N = new V3(), X = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), cl = (v, a, b) => min(b, max(a, v)), wrap = a => atan2(sin(a), cos(a));
const TIMES = named([['Sam', 44], ['Lou', 36], ['Marty', 31], ['Robin', 28], ['Frankie', 26]]), MISS = 2, GATE = 3.1, SEAT = .74, SAVE = 'homm-sled-1';
// the run is groomed: no grass on it. w: the loaded world, before the ground is made from it
export function groom(w, line, size, wide = 11) {
  const T = w.tA.image, n = T.width, k = size / n; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], vx = b[0] - a[0], vz = b[1] - a[1], q = vx * vx + vz * vz, at = v => floor((v / size + .5) * n);
    for (let z = at(min(a[1], b[1]) - wide); z <= at(max(a[1], b[1]) + wide); z++) for (let x = at(min(a[0], b[0]) - wide); x <= at(max(a[0], b[0]) + wide); x++) { const X = (x + .5) * k - size / 2 - a[0], Z = (z + .5) * k - size / 2 - a[1], t = cl((X * vx + Z * vz) / q, 0, 1); if (hypot(X - vx * t, Z - vz * t) < wide) T.data[(z * n + x) * 4 + 3] = 0; } }
}
const clock = s => `${floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

export class Sled {
  constructor(W, scene, api) {
    this.W = W; this.scene = scene; this.api = api; this.on = null; this.run = null; this.roll = 0; this.best = 0; try { this.best = +localStorage.getItem(mapKey(SAVE)) || 0; } catch { /* storage may be blocked */ }
    // the line of the run, and how far along each of its corners is
    const L = this.line = api.line, S = this.S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); this.len = S[S.length - 1];
    this.gates = []; for (let s = 38, k = 1; s < this.len - 26; s += 31, k = -k) { const p = this.at(s); this.gates.push({ s, x: p.x + p.nx * 5.5 * k, z: p.z + p.nz * 5.5 * k, nx: p.nx, nz: p.nz, k }); }
    const top = this.at(5), low = this.at(this.len + 9), g = this.wood(); this.all = [[top.x + top.nx * 2.2, top.z + top.nz * 2.2, top.yaw], [low.x + low.nx * 4, low.z + low.nz * 4, low.yaw + 1.2], ...(api.also || [])].map(([x, z, yaw]) => { const m = new THREE.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; scene.add(m); const o = { x, z, y: 0, yaw, m }; this.lay(o); return o; }); this.flags();
  }
  // a place on the run: s metres from the top; nx, nz points to the right of whoever comes down
  at(s) { const L = this.line, S = this.S; let i = 1; while (i < L.length - 1 && s > S[i]) i++; const a = L[i - 1], b = L[i], l = S[i] - S[i - 1], u = (s - S[i - 1]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, nx: -dz, nz: dx, yaw: atan2(-dx, -dz) }; }
  // how far along the run a place is, and how far beside it
  where(x, z) { let b = null; for (let i = 1; i < this.line.length; i++) { const a = this.line[i - 1], c = this.line[i], l = this.S[i] - this.S[i - 1], dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, t = (x - a[0]) * dx + (z - a[1]) * dz, u = cl(t, 0, l), d = hypot(x - a[0] - dx * u, z - a[1] - dz * u); if (!b || d < b.d) b = { s: this.S[i - 1] + (i === this.line.length - 1 ? max(0, t) : u), d }; } return b; }

  // two runners that curl up in front, slats across, a rope. It looks to -z
  wood() {
    const W = this.W, P = [], C = new THREE.Color(), add = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); C.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); P.push(g); }, box = (w, h, d, x, y, z, c) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
    for (const s of [-1, 1]) {
      const x = s * .2, curl = new THREE.CatmullRomCurve3([[x, .02, .52], [x, .012, .2], [x, .012, -.3], [x, .05, -.52], [x, .17, -.66], [x, .29, -.62], [x * .96, .31, -.52]].map(a => new V3(...a))); add(new THREE.TubeGeometry(curl, 28, .017, 6), '#8a5a30'); box(.012, .008, .9, x, .003, .06, '#8d9296'); // the iron under it
      for (const z of [-.3, .1, .42]) box(.028, .2, .05, x, .12, z, '#8a5a30');
    }
    for (const z of [-.3, .1, .42]) box(.44, .03, .045, 0, .215, z, '#7d4f29'); for (let i = 0; i < 5; i++) box(.066, .016, .96, -.17 + i * .085, .238, .03, i % 2 ? '#a8733f' : '#b27c46'); box(.42, .02, .028, 0, .31, -.52, '#8a5a30');
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.19, .31, -.53], [-.16, .27, -.4], [0, .262, -.2], [.16, .27, -.4], [.19, .31, -.53]].map(a => new V3(...a))), 20, .007, 5), '#b8342a');
    /* TRACK: no snow settles on it */ this.mat = W.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), { TRACK: 1 }); return mergeGeometries(P);
  }
  // two poles to a gate with a flag on each, red and blue in turn; the start and the end have a banner
  flags() {
    const P = [], C = new THREE.Color(), H = (x, z) => this.W.ter.h(x, z), add = (g, c) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); C.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); P.push(g); };
    const pole = (x, z, h, r, c) => add(new THREE.CylinderGeometry(r, r, h, 6).translate(x, H(x, z) + h / 2 - .15, z), c), yawOf = (nx, nz) => atan2(-nz, nx);
    for (const g of this.gates) { const c = g.k > 0 ? '#c22f26' : '#2a57a8'; for (const s of [-1, 1]) { const x = g.x + g.nx * GATE * s, z = g.z + g.nz * GATE * s; pole(x, z, 2.5, .034, c); add(new THREE.BoxGeometry(.86, .62, .014).translate(-.44 * s, 0, 0).rotateY(yawOf(g.nx, g.nz)).translate(x, H(x, z) + 1.98, z), c); } }
    for (const [s, c] of [[9, '#2f7d4a'], [this.len - 6, '#c22f26']]) { // a line of pennants between two posts
      const p = this.at(s), w = 5.2, a = yawOf(p.nx, p.nz), y = max(H(p.x + p.nx * w, p.z + p.nz * w), H(p.x - p.nx * w, p.z - p.nz * w)) + 3.4, at = u => [p.x + p.nx * u, y - .42 * (1 - (u / w) ** 2), p.z + p.nz * u]; for (const k of [-1, 1]) { const q = at(w * k), h = q[1] - H(q[0], q[2]) + .3; pole(q[0], q[2], h, .05, '#6a4a30'); }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, -.5, 0, .5, 1].map(k => new V3(...at(w * k)))), 24, .009, 4), '#e8e4da'); for (let i = 0; i < 17; i++) { const q = at(-w + (i + .5) * w * 2 / 17), t = new THREE.CylinderGeometry(.27, .02, .5, 3).scale(1, 1, .05); add(t.translate(0, -.25, 0).rotateY(a).translate(...q), i % 2 ? '#f1efe8' : c); }
    }
    const m = new THREE.Mesh(mergeGeometries(P), this.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m);
  }
  lay(o, lean = 0) { const y = o.y = this.ground(o.x, o.z); this.pose(o.m, o.x, y, o.z, o.yaw, lean); }
  ground(x, z) { return this.W.ter.h(x, z) + .012; }
  // along the slope, the front where it is headed
  pose(m, x, y, z, yaw, lean, air = 0) { const T = this.W.ter, e = .45; N.set(T.h(x - e, z) - T.h(x + e, z), 2 * e, T.h(x, z - e) - T.h(x, z + e)).normalize(); if (air) N.lerp(B.set(0, 1, 0), .5).normalize(); A.set(sin(yaw), 0, cos(yaw)); X.crossVectors(N, A).normalize(); A.crossVectors(X, N); M.makeBasis(X, N, A); m.quaternion.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(B.set(0, 0, 1), lean)); m.position.set(x, y, z); }

  get first() { return this.best > 0 && this.best < TIMES.at(-1)[1]; }
  get standing() { const n = TIMES.filter(q => !this.best || q[1] <= this.best).at(-1); return this.first ? clock(this.best) : `${n[0]} has ${clock(n[1])}`; }
  get free() { const W = this.W; return !W.realm?.on && !W.flat?.on && !W.royale?.on && !W.creative?.fly; }
  uses(c) {
    if (this.on || !this.free) return; const P = this.W.player.p; for (const o of this.all) { if (abs(o.x - P.x) > 4 || abs(o.z - P.z) > 4) continue; const low = this.where(o.x, o.z), home = this.done && low.s > this.len - 12 && low.d < 45; c({ x: o.x, y: o.y + .3, z: o.z }, home ? 'Get a lift to the top' : 'Ride the sled', () => home ? this.lift(o) : this.sit(o), .6); }
  }
  // somebody drives up anyway: the walk back is not the fun part
  lift(o) { const W = this.W, p = this.at(3); this.done = 0; o.x = p.x; o.z = p.z; o.yaw = p.yaw; this.lay(o); this.api.teleport(p.x - p.nx * 1.1, p.z - p.nz * 1.1, p.yaw); W.ui.toast('Somebody with a snowmobile took you up. They did not say a word', 3600); W.log.push(['sled', 'lift']); }
  sit(o) {
    const W = this.W, P = W.player, w = this.where(o.x, o.z); if (W.drive) return; W.ui.selectSlot?.(0, true); this.on = { o, group: o.m, seat: [0, 0, .16, .15, .37], /* for rider.js: how to sit on it */ v: .8, yaw: o.yaw, y: o.y, vy: 0, air: 0, t: 0, px: o.x, py: o.y, pz: o.z, pyaw: o.yaw }; P.yaw = o.yaw; P.pitch = min(P.pitch, -.06); this.run = w.s < 22 && w.d < 14 ? { t: 0, s: w.s, miss: 0, n: 0 } : null; this.done = 0;
    this.snd = W.sfxRaw.loop('roll_gravel', { v: 0 }); this.wind = W.sfxRaw.loop('road', { v: 0 }); W.sfx.play('cloth', { v: 1 }); W.log.push(['sled', 'on']); W.ui.toast('W pushes, A and D steer, S brakes with the heels. F gets you up', 4200);
  }
  off(hard) {
    const W = this.W, P = W.player, r = this.on; if (!r) return; const o = r.o; this.on = null; this.run = null; this.snd?.stop(.2); this.wind?.stop(.4); if (!this.fav) W.ui.setGoal(null); this.lay(o); const s = hard ? .4 : .75; P.p.set(o.x + cos(r.yaw) * s, this.ground(o.x + cos(r.yaw) * s, o.z - sin(r.yaw) * s) + .05, o.z - sin(r.yaw) * s); P.pp.copy(P.p); P.v.set(-sin(r.yaw) * r.v * .3, 0, -cos(r.yaw) * r.v * .3); P.body.setTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }, true); W.log.push(['sled', 'off']);
  }
  get fav() { return !!this.W.favors?.f || !!this.W.story?.on; }

  step(dt) {
    const r = this.on, W = this.W; if (!r) return false; const P = W.player, I = W.in, o = r.o, T = W.ter; if (!this.free || P.hp <= 0 || W.drive) { this.off(1); return false; }
    r.px = o.x; r.py = r.y; r.pz = o.z; r.pyaw = r.yaw; r.t += dt; P.pp.copy(P.p); const dx = -sin(r.yaw), dz = -cos(r.yaw), e = .7, ice = T.ice?.at(o.x, o.z), fall = (T.h(o.x - dx * e, o.z - dz * e) - T.h(o.x + dx * e, o.z + dz * e)) / (2 * e), side = (T.h(o.x - cos(r.yaw) * e, o.z + sin(r.yaw) * e) - T.h(o.x + cos(r.yaw) * e, o.z - sin(r.yaw) * e)) / (2 * e), hard = T.hard(o.x, o.z), rub = ice ? .012 : hard <= 2 ? .3 : .025;
    // runs down by its weight; snow, bends and the wind hold it back
    const st = cl(-I.mx, -1, 1); r.st = (r.st || 0) + (st - (r.st || 0)) * min(1, dt * 7); if (!r.air) { const push = I.my > .2 && r.v < 3.4 ? 3.2 : 0; r.v += (9.8 * fall / sqrt(1 + fall * fall) + push - (r.v > 0 ? rub * 9.8 : 0) - .0042 * r.v * r.v - abs(r.st) * .055 * r.v - (I.my < -.2 ? 5.5 : 0)) * dt; r.v = cl(r.v, 0, 29); const w = r.st * (ice ? .8 : 1.75) * min(1, r.v / 2.5) / (1 + r.v * .045) + -side * .5 * min(1, r.v / 4); r.yaw += w * dt; P.yaw += w * dt; }
    if (push_(I, r)) { r.kick = (r.kick || 0) - dt; if (r.kick < 0) { r.kick = .55; W.sfx.step?.(ice ? 'ice' : 'snow', {}); } }
    const nx = o.x - sin(r.yaw) * r.v * dt, nz = o.z - cos(r.yaw) * r.v * dt; if (this.bump(r, nx, nz, dt)) return true; o.x = nx; o.z = nz;
    // over a hump it leaves the ground
    const g = this.ground(nx, nz), was = r.y; if (!r.air) { const vy = (g - was) / dt; if (r.v > 7 && vy < r.vy - 1.7 && r.vy > -9) { r.air = .001; r.y = max(g, was + r.vy * dt); } else { r.y = g; r.vy = cl(vy, -14, 9); } } if (r.air) { r.vy -= 9.8 * dt; r.y = was + r.vy * dt; r.air += dt; if (r.y <= g) { const hit = -(r.vy - (g - this.ground(r.px, r.pz)) / dt); r.y = g; if (r.air > .16) { P.dip = cl(hit * .03, .03, .2); W.sfx.step?.('snow', { land: cl(hit / 7, .2, 1) }); W.log.push(['sled', 'jump', +r.air.toFixed(2)]); } r.air = 0; r.vy = 0; } }
    P.p.set(o.x + sin(r.yaw) * .16, r.y + .22, o.z + cos(r.yaw) * .16); P.eye += (SEAT - P.eye) * min(1, dt * 8); P.v.set(0, 0, 0); P.sp = 0; P.gr = true; P.air = 0; P.noise = max(P.noise, min(.8, r.v * .06)); P.body.setNextKinematicTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z });
    this.snd?.set({ p: [o.x, r.y, o.z], v: r.air ? 0 : min(1, r.v * .07) * (ice ? .45 : 1), rate: .7 + r.v * .035, lp: ice ? 5000 : 2600 }); this.wind?.set({ p: [P.p.x, P.p.y + 1, P.p.z], v: min(.9, r.v * r.v * .0022), rate: 1.1 });
    if (r.v > 3 && !r.air && !ice && (r.fx = (r.fx || 0) - dt) < 0) { r.fx = .05; const k = min(1, r.v / 14); W.fx.p({ x: o.x + sin(r.yaw) * .5, y: r.y + .08, z: o.z + cos(r.yaw) * .5 }, { x: cos(r.yaw) * r.st * 3 * k, y: .5 + k * (1 + abs(r.st)), z: -sin(r.yaw) * r.st * 3 * k }, { size: .12 + .2 * k, grow: .9, life: .5, col: [.93, .95, 1], a: .3 + .3 * k, k: 0 }); }
    r.rut = (r.rut || 0) + r.v * dt; if (r.air || ice) r.rut = 0; else if (r.rut > .9) { for (const k of [-.2, .2]) W.tracks?.put(o.x + cos(r.yaw) * k + sin(r.yaw) * .5, o.z - sin(r.yaw) * k + cos(r.yaw) * .5, r.yaw, .1, r.rut * 1.04, 1); r.rut = 0; }
    this.course(r, dt); return true;
  }
  // what stands in the way: light things break, trees and walls do not
  bump(r, nx, nz, dt) {
    const W = this.W, o = r.o, dx = -sin(r.yaw), dz = -cos(r.yaw); if (r.v < .3) return false; for (const s of [0, -.2, .2]) {
      const h = W.phys.ray({ x: o.x + dz * -s, y: r.y + .42, z: o.z + dx * s }, { x: dx, y: 0, z: dz }, .62 + r.v * dt, null), e = h?.e; if (!e || e.t === 'ground' || h.n.y > .6) continue;
      if (e.t === 'person' && r.v > 2.5) { const q = e.person; if (!q.rag) q.fall?.({ x: dx * r.v * .5, y: 1.6, z: dz * r.v * .5 }, null, null, 0, { tone: .5 }); r.v *= .8; W.sfx.play('body_fall', { v: 1 }); continue; }
      if (e.t === 'debris') continue; if (r.v > 7 && (e.t === 'piece' && (e.p?.hp || 99) < 70 || e.t === 'prop')) { this.api.hit(h, 60 + r.v * 6, { x: dx, y: .1, z: dz }); r.v *= .7; P_(W, .1); continue; }
      const v = r.v; W.sfx.play(v > 5 ? 'crash_wood_m' : 'impact_wood_m', { p: h.p, v: min(1, v / 9) }); W.bump(e, h.p, min(4, v)); if (v > 5.5) { W.player.dip = .3; W.hurt((v - 4) * .022, { x: h.p.x, y: h.p.y, z: h.p.z }, e.t === 'tree' ? 'A tree' : 'The sled'); W.fx.dust(h.p, 10, .3, [.93, .95, 1], 1.2); if (this.run) W.ui.toast('That is one way to stop', 2600); W.log.push(['sled', 'crash', +v.toFixed(1)]); r.v = 0; this.off(1); } else { r.v = 0; r.yaw += s > 0 ? .25 : -.25; W.player.yaw += s > 0 ? .25 : -.25; } return true;
    } return false;
  }
  course(r, dt) {
    const c = this.run, W = this.W; if (!c) return; const w = this.where(r.o.x, r.o.z); if (!c.go) { if (w.s > 9 && r.v > .6) { c.go = 1; W.sfx.play('shop_bell', { v: .6 }); } return; } c.t += dt; if (w.d > 34 || r.v < .2 && (c.stop = (c.stop || 0) + dt) > 6) { this.run = null; if (!this.fav) W.ui.setGoal(null); return; } if (r.v > .5) c.stop = 0;
    const g = this.gates[c.n]; if (g && w.s >= g.s) { const u = (r.o.x - g.x) * g.nx + (r.o.z - g.z) * g.nz; if (abs(u) > GATE) { c.miss++; W.sfx.play('ui_tick', { v: 1, rate: .6 }); } else W.sfx.play('bike_bell', { v: .35, rate: 1 + c.n * .04 }); c.n++; }
    if ((c.hud = (c.hud || 0) - dt) < 0 && !this.fav) { c.hud = .1; W.ui.setGoal('Down to ' + this.api.end, `${clock(c.t)}${c.miss ? `, ${c.miss} ${c.miss > 1 ? 'gates' : 'gate'} missed` : ''}`); }
    if (w.s > this.len - 6) this.finish(c);
  }
  finish(c) {
    const W = this.W, t = c.t + c.miss * MISS, was = this.best; this.run = null; this.done = 1; if (!this.fav) W.ui.setGoal(null); const record = !was || t < was; if (record) { this.best = t; try { localStorage.setItem(mapKey(SAVE), String(+t.toFixed(2))); } catch { /* storage may be blocked */ } }
    const beat = TIMES.filter(q => t < q[1]).at(-1), next = TIMES.find(q => q[1] <= this.best), old = TIMES.filter(q => was && was < q[1]).at(-1), say = record && beat && beat !== old ? `You are faster than ${beat[0]}` : record ? (was ? `${(was - t).toFixed(1)} s faster than before` : 'Your first time') : `Your best is ${clock(was)}`;
    W.ui.card(clock(t) + (c.miss ? ` with ${c.miss} missed` : ''), say, 4800); W.delay.push([2.4, () => W.ui.toast(next ? `Next is ${next[0]}, with ${clock(next[1])}. The sled gets a lift to the top` : `Nobody in the valley is faster. Not even ${TIMES.at(-1)[0]}`, 4600)]); W.sfx.play('shop_bell', { v: .8 }); W.log.push(['sled', 'time', +t.toFixed(2), c.miss]); this.last = t;
  }
  draw(a) { const r = this.on; if (!r) { this.roll *= .8; return; } const o = r.o, k = a, y = r.pyaw + wrap(r.yaw - r.pyaw) * k; this.pose(o.m, r.px + (o.x - r.px) * k, r.py + (r.y - r.py) * k, r.pz + (o.z - r.pz) * k, y, r.st * .07 * min(1, r.v / 6), r.air); this.roll += (r.st * .075 * min(1, r.v / 8) - this.roll) * .12; }
}
const push_ = (I, r) => I.my > .2 && r.v < 3.4 && !r.air, P_ = (W, d) => { W.player.dip = max(W.player.dip || 0, d); };

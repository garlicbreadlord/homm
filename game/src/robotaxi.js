// Cars without a driver that go round the streets by themselves. Far from the player they are only a place on their way; near by
// they are real cars that steer, brake and can be crashed. They stop for people and cars in front, go round what is parked, and pull up
// for somebody who stands at the kerb looking at them. One can get in and be driven about; any driving key takes the wheel.
//   Taxis.start(W)          the cars for this map, to go into the fleet's list before it is built
//   W.taxis = new Taxis(W)  step(dt) before the cars are stepped: sets v.auto = {st, th, br} for main.js stepCar()
// The game makes a Traffic (traffic.js) of it, which adds cars with a person at the wheel (T.man). all: the robotaxis, every: those too
import { along, TOWN } from './town.js';
import { SPEC } from './maps/index.js';
import { VEHICLE_KINDS } from './vehicles.js';
import { roomOf } from './planes.js';
const { hypot, abs, min, max, atan2, atan, sin, cos, sqrt, floor, random, PI } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = a => atan2(sin(a), cos(a));
export const ROADS = TOWN.roads;
const STEP = 2, HALF = .97, KEEP = 1.25; // metres between points of a way, half a car, half a car and some air
const LIMIT = { main: 11, avenue: 10.5, av: 10.5, st: 9, street: 8.5, drive: 7.5, lane: 8, road: 13, dock: 8, hill: 7 };
// barriers, pallets, dumpsters and wrecks that a map puts on its streets (maps/cover.js): half as wide and half as long as the room they need
const COVER = { cov_barrier: [1.2, 2.1], cov_pallets: [1.1, 1.1], cov_dumpster: [1.3, 1.5], cov_wreck: [1.4, 2.7] }, STANDS = (SPEC?.stands || []).filter(s => COVER[s.k]).map(s => ({ x: s.x, z: s.z, w: COVER[s.k][0], l: COVER[s.k][1], yaw: s.yaw || 0 }));
const SHUT = { harbor: /^(quay|freight|light)$/ }[TOWN.id]; // the docks with their barriers and the narrow way to the lighthouse
export const usable = r => LIMIT[r.kind] && !r.disc && r.w > 5.5 && !SHUT?.test(r.id);
// Every place where a road can be left or joined: on road r at s, onto road to at ts; end: r ends here
const joins = new Map();
for (const r of ROADS) joins.set(r, []);
for (const r of ROADS) if (usable(r)) for (const n of r.nodes) if (n.to != null) { const t = ROADS.find(q => q.id === n.to), s = n.s ? r.len : 0; if (t && t.kind === 'walkst') for (const q of ROADS) if (q !== r && usable(q)) for (const m of q.nodes) if (m.to === n.to && abs(m.ts - n.ts) < 5) joins.get(r).push({ s, to: q, ts: m.s ? q.len : 0, end: 1 }); /* straight on across a street without cars */ if (!t || !usable(t)) continue; joins.get(r).push({ s, to: t, ts: n.ts, end: 1 }); joins.get(t).push({ s: n.ts, to: r, ts: s, dir: n.s ? -1 : 1 }); }
// can one go on from s in this direction without having to turn round?
const ahead = (r, dir, s) => joins.get(r).filter(j => (j.s - s) * dir > 14).sort((a, b) => (a.s - b.s) * dir);
export const good = (r, dir, s, deep = 2) => ahead(r, dir, s).some(j => !deep || exits(r, dir, j, deep - 1).length);
function exits(r, dir, j, deep) {
  const o = []; if (j.end) { for (const d of [1, -1]) if (good(j.to, d, j.ts, deep)) o.push({ r: j.to, dir: d, s: j.ts });
    for (const k of joins.get(j.to)) if (k.to !== r && abs(k.s - j.ts) < 5 && good(k.to, k.dir, k.ts, deep)) o.push({ r: k.to, dir: k.dir, s: k.ts, over: j.to }); }
  else { if (good(j.to, j.dir, j.ts, deep)) o.push({ r: j.to, dir: j.dir, s: j.ts }); if (good(r, dir, j.s, deep)) o.push({ r, dir, s: j.s, on: 1 }); }
  return o;
}
const lane = r => r.mark === 'bike' ? 1.95 : r.mark === 'double' ? (r.w / 2 - 2.25) / 2 : min(r.w / 4, 2.1);
export const place = (r, dir, s) => { const p = along(r, s), dx = p.dx * dir, dz = p.dz * dir, o = lane(r); return { x: p.x - dz * o, z: p.z + dx * o, dx, dz, o, w: r.w, lim: LIMIT[r.kind] }; };

class Way {
  constructor(r, dir, s) { this.r = r; this.dir = dir; this.s = s; this.P = []; this.i = 0; this.t = 0; }
  // the road up to the next turning, then the turn
  grow() {
    const { r, dir, s } = this, J = ahead(r, dir, s); let pick = null, at = null;
    for (const j of J) { const E = exits(r, dir, j, 2); if (!E.length) continue; const on = E.find(e => e.on), turns = E.filter(e => !e.on); if (on && (!turns.length || random() < .62)) continue; if (!turns.length) continue; at = j; pick = turns[floor(random() * turns.length)]; break; }
    if (!pick) for (const j of [...J].reverse()) { const E = exits(r, dir, j, 2).filter(e => !e.on); if (E.length) { at = j; pick = E[floor(random() * E.length)]; break; } }
    if (!pick) return false;
    const q = pick.r, a0 = (pick.over || q).w / 2 + 4.5, b0 = r.w / 2 + 4.5, e = at.s - dir * a0, P = this.P;
    for (let u = s; (e - u) * dir > 0; u += dir * STEP) P.push(place(r, dir, u));
    const A = place(r, dir, e), B = place(q, pick.dir, pick.s + pick.dir * (pick.over ? a0 : b0)), D = A.dx * B.dz - A.dz * B.dx, l = hypot(B.x - A.x, B.z - A.z);
    let cx = (A.x + B.x) / 2, cz = (A.z + B.z) / 2; if (abs(D) > .25) { const k = ((B.x - A.x) * B.dz - (B.z - A.z) * B.dx) / D; if (k > 0 && k < l * 1.5) { cx = A.x + A.dx * k; cz = A.z + A.dz * k; } }
    const n = max(3, Math.ceil(l * 1.15 / STEP)), stop = at.end && !pick.over; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, dx = u * (cx - A.x) + t * (B.x - cx), dz = u * (cz - A.z) + t * (B.z - cz), L = hypot(dx, dz) || 1; P.push({ x: u * u * A.x + 2 * u * t * cx + t * t * B.x, z: u * u * A.z + 2 * u * t * cz + t * t * B.z, dx: dx / L, dz: dz / L, o: A.o, w: r.w, lim: min(A.lim, B.lim), turn: 1, stop: stop && i === 0 }); }
    this.r = q; this.dir = pick.dir; this.s = pick.s + pick.dir * ((pick.over ? a0 : b0) + STEP); return true;
  }
}

export class Taxis {
  // Where they begin: spread over the map, never two near each other
  static start(W) {
    const kind = VEHICLE_KINDS.includes('waymo') ? 'waymo' : 'taxi', L = ROADS.filter(r => usable(r) && r.len > 60 && (good(r, 1, r.len * .4) || good(r, -1, r.len * .6))), n = L.length && !TOWN.old ? { city: 9, harbor: 4, snow: 3 }[TOWN.id] || 6 : 0, out = [];
    for (let k = 0; k < 400 && out.length < n; k++) { const r = L[floor(random() * L.length)], s = r.len * (.15 + random() * .7), dir = random() < .5 ? 1 : -1; if (!good(r, dir, s)) continue; const p = place(r, dir, s); if (out.some(o => hypot(o.x - p.x, o.z - p.z) < 120)) continue; out.push({ kind, x: p.x, z: p.z, y: null, yaw: atan2(-p.dx, -p.dz), taxi: { r, dir, s }, own: 1, color: kind === 'taxi' ? '#f0b01e' : '#eceeed' }); }
    return out;
  }
  constructor(W) { this.W = W; this.n = 0; this.every = W.fleet.recs.filter(r => r.taxi).map((rec, i) => { const T = { rec, id: i, v: 6 + random() * 3, body: null, avoid: [], wait: 0, stuck: 0, hail: 0, rest: 0, seen: 0, man: rec.man }; return T; }); this.all = this.every.filter(T => !T.man); for (const T of this.every) this.way(T, T.rec.taxi); }
  get on() { const W = this.W; return !W.royale?.on && !W.story?.on && !W.realm?.on && !W.flat?.on; }
  way(T, { r, dir, s }) { T.way = new Way(r, dir, s); T.i = 0; T.held = 0; this.fill(T); }
  // enough way in front, with the way round what stands in it and the speed for every bend
  fill(T) {
    const w = T.way, P = w.P; if (T.i > 40) { P.splice(0, T.i - 8); T.i = 8; } if (P.length - T.i > 60) return; let n = 0; while (P.length - T.i < 70 && n++ < 6) if (!w.grow()) break; this.shape(T);
  }
  shape(T, from = 0) {
    const P = T.way.P, N = P.length, sh = new Float32Array(N), i0 = max(from, T.i + (from ? 0 : 0)), a = P[i0], b = P[N - 1]; if (!a || !b) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = i0; i < N; i++) { const p = P[i]; x0 = min(x0, p.x); x1 = max(x1, p.x); z0 = min(z0, p.z); z1 = max(z1, p.z); }
    const O = []; for (const r of this.W.fleet.recs) { if (r.taxi && (r !== T.rec ? this.every.find(t => t.rec === r)?.off !== 1 : true) || r.v && r.v === this.W.drive) continue; const p = r.v?.pos || r; if (p.x > x0 - 6 && p.x < x1 + 6 && p.z > z0 - 6 && p.z < z1 + 6) { const S = roomOf(r.kind) || r.v?.size || (r.kind === 'bus' ? [2.55, 3, 11] : 0) || (/bus|truck|cargo|plow/.test(r.kind) ? [2.4, 3, 8] : [1.9, 1.5, 4.7]); O.push({ x: p.x, z: p.z, w: S[0] / 2, l: S[2] / 2, yaw: r.yaw || 0 }); } } for (const q of T.avoid) O.push({ w: .5, l: .5, yaw: 0, ...q }); for (const o of STANDS) if (o.x > x0 - 6 && o.x < x1 + 6 && o.z > z0 - 6 && o.z < z1 + 6) O.push(o);
    for (let i = i0; i < N; i++) { const p = P[i]; p.bx ??= p.x; p.bz ??= p.z; let s = 0; for (const o of O) { const ex = o.x - p.bx, ez = o.z - p.bz, f = ex * p.dx + ez * p.dz; if (abs(f) > 8 + o.l) continue; const t = -ex * p.dz + ez * p.dx, c = abs(-sin(o.yaw) * p.dx - cos(o.yaw) * p.dz), wide = o.w * c + o.l * sqrt(max(0, 1 - c * c)), long = o.l * c + o.w * sqrt(max(0, 1 - c * c)); if (abs(f) > long + 4.2 || t > wide + KEEP || t < -wide - KEEP) continue; s = min(s, t - wide - KEEP); } sh[i] = max(s, -(p.o + p.w / 2 - 1.15)); }
    for (let k = 0; k < 3; k++) { let q = sh[i0]; for (let i = i0 + 1; i < N - 1; i++) { const v = (q + sh[i] * 2 + sh[i + 1]) / 4; q = sh[i]; sh[i] = v; } }
    for (let i = i0; i < N; i++) { const p = P[i], h = T.i && i < T.i + 3 && p.off != null ? p.off : sh[i]; p.off = h; p.x = p.bx - p.dz * h; p.z = p.bz + p.dx * h; }
    for (let i = i0; i < N; i++) { const a = P[max(0, i - 2)], p = P[i], b = P[min(N - 1, i + 2)], t = abs(wrap(atan2(b.x - p.x, b.z - p.z) - atan2(p.x - a.x, p.z - a.z))), R = t > .02 && b !== p && a !== p ? hypot(b.x - a.x, b.z - a.z) / 2 / t : 999; p.v = min(p.lim * (p.off < -.5 ? .7 : 1), max(3.2, sqrt(2.3 * R))); if (p.stop && !p.done) p.v = 0; }
    for (let i = N - 2; i >= i0; i--) P[i].v = min(P[i].v, sqrt(P[i + 1].v ** 2 + 2 * 1.9 * max(.2, hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z))));
  }
  // back to the street nearest to where the car stands
  join(T, x, z, yaw) { let b = 60, o = null; for (const r of ROADS) { if (!usable(r)) continue; for (let s = 4; s < r.len - 4; s += 6) for (const dir of [1, -1]) { const p = place(r, dir, s), d = hypot(p.x - x, p.z - z) + abs(wrap(atan2(-p.dx, -p.dz) - yaw)) * 4; if (d < b && good(r, dir, s)) { b = d; o = { r, dir, s }; } } } if (o) this.way(T, o); return !!o; }
  // the first thing in the way: metres to it
  blocked(T, v, far) {
    const W = this.W, P = T.way.P, L = [], x = v.pos.x, z = v.pos.z, R = far + 6, add = (o, r, k) => { if (abs(o.x - x) < R && abs(o.z - z) < R) L.push([o.x, o.z, r, k]); };
    for (const q of W.people?.list || []) if (!q.gone && (!q.pup?.car || q.rides) && abs(q.y - v.pos.y) < 2.5 && !(W.drive === v && hypot(q.x - x, q.z - z) < 1.7)) add(q, .45, q); for (const c of W.creatures?.list || []) if (abs(c.y - v.pos.y) < 3) add(c, .7, c); for (const c of W.animals?.list || []) add(c, .5, c);
    if (!W.drive && abs(W.player.p.y - v.pos.y) < 2.5) add(W.player.p, .5, 'you'); for (const c of W.cars) if (c.own === 'air' && c.pos) { if (abs(c.pos.x - x) > 60 || abs(c.pos.z - z) > 60 || c.pos.y - v.pos.y > 4) continue; const m = c.group.matrixWorld.elements, l = c.size[2] / 2; for (let k = -l + 1; k < l; k += 2.4) add({ x: c.pos.x + m[8] * k, z: c.pos.z + m[10] * k }, c.size[0] / 2, c); for (let k = 2; k < c.span / 2; k += 2) for (const s of [-k, k]) add({ x: c.pos.x + m[0] * s, z: c.pos.z + m[2] * s }, 1.2, c); } else if (c !== v && c.pos) { const s = sin(c.rec?.yaw || 0), f = c.size[2] / 2 - c.size[0] / 2, q = c.q, dx = -2 * (q.x * q.z + q.w * q.y), dz = -(1 - 2 * (q.x * q.x + q.y * q.y)); for (const k of [-1, 0, 1]) add({ x: c.pos.x + dx * f * k, z: c.pos.z + dz * f * k }, c.size[0] / 2, c); }
    let d = 0, best = null; const nose = v.size[2] / 2; if (!L.length) return null; for (let i = T.i; i < P.length - 1 && d < far + nose; i++) { const p = P[i], q = P[i + 1]; d += hypot(q.x - p.x, q.z - p.z); for (const o of L) if (hypot(o[0] - q.x, o[1] - q.z) < HALF + o[2] + (o[3] === 'you' || o[3].pos && !o[3].size ? .35 : .12) && d > nose * .6) return { d: d - nose, o: o[3], x: o[0], z: o[1], r: o[2] }; } return best;
  }
  // things that stand on the road itself (barriers, crates, a fallen tree): felt for along the way, as wide as the car
  feel(T, v) {
    const W = this.W, P = T.way.P, n = min(P.length - 1, T.i + 6 + floor(max(0, v.fs || 0) * .7)); let found = 0;
    for (let i = T.i + 1; i < n; i++) { const a = P[i], b = P[i + 1], l = hypot(b.x - a.x, b.z - a.z); if (l < .3) continue; const dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, ya = this.high(a.x, a.z) + .6, yb = this.high(b.x, b.z) + .6;
      for (const o of [-.85, 0, .85]) { const h = this.probe(T, { x: a.x - dz * o, y: ya, z: a.z + dx * o }, { x: dx, y: (yb - ya) / l, z: dz }, l, v); if (!h || !h.e || /car|person|npc|creature|animal/.test(h.e.t || '')) continue; const x = a.x - dz * o + dx * h.t, z = a.z + dx * o + dz * h.t; if (T.avoid.some(q => hypot(q.x - x, q.z - z) < .7 && q.till > W.t + 2)) continue; T.avoid.push({ x, z, w: .6, l: .5, yaw: atan2(-dx, -dz), till: W.t + 25 }); found = 1; } }
    if (T.avoid.length > 24) T.avoid.splice(0, T.avoid.length - 24); if (found) this.shape(T, T.i); return found;
  }
  step(dt) {
    if (!this.every.length) return; this.n++; const W = this.W, on = this.on, D = W.drive;
    for (const T of this.every) {
      if (T.man && this.person(T, dt)) continue; const r = T.rec, v = r.v; if (v !== T.body) { if (T.body?.auto) T.body.auto = null; T.body = v; if (v && !T.off) this.wake(T, v); else if (!v) { r.q = null; r.bl = 1; } }
      if (T.hum && (!v || v.wreck)) { T.hum.stop(.4); T.hum = null; }
      if (v && (v.wreck || v.flood)) { T.off = 1; v.auto = null; continue; }
      if (!on) { if (v) v.auto = v === D ? null : { st: 0, th: 0, br: 1 }; continue; }
      if (T.off) { // somebody took the wheel; when they have left it standing it finds its own way again
        if (v === D && D || !W.fleet.recs.includes(r)) { T.idle = 0; continue; } T.idle = (T.idle || 0) + dt; const p = v?.pos || r; if (T.idle < 9 || v && hypot(p.x - W.player.p.x, p.z - W.player.p.z) < 5) continue; if (v && (1 - 2 * (v.q.x ** 2 + v.q.z ** 2) < .8 || v.hp < 120)) continue; T.idle = 0; if (!this.join(T, p.x, p.z, r.yaw)) continue; T.off = 0; T.v = 0; if (v) this.wake(T, v); }
      if (v) this.drive(T, v, dt); else this.ghost(T, dt); if (T.i > T.way.P.length - 40) this.fill(T);
    }
  }
  wake(T, v) { v.auto = { st: 0, th: 0, br: 0 }; v.on = this.W.dark?.() ? true : v.on; this.W.wakeCar?.(v); if (v !== this.W.drive && T.v > 1 && !T.off) v.body3.setLinvel({ x: -sin(T.rec.yaw) * T.v, y: 0, z: -cos(T.rec.yaw) * T.v }, true); T.stuck = 0; if (T.way.P.length) { this.shape(T, T.i); this.feel(T, v); } }
  // out of sight: along the way at the speed for it
  ghost(T, dt) {
    const P = T.way.P, r = T.rec; let p = P[T.i], q = P[T.i + 1]; if (!q) { if (!this.join(T, r.x, r.z, r.yaw)) T.off = 1; return; } for (const o of P.slice(T.i, T.i + 2)) if (o.stop) o.done = 1; let go = 0; const near = T.man && this.yields(T, p) || this.every.some(o => o !== T && !o.off && !o.away && (o.rec.x - r.x) * p.dx + (o.rec.z - r.z) * p.dz > 0 && hypot(o.rec.x - r.x, o.rec.z - r.z) < 11 && cos(o.rec.yaw - r.yaw) > .3);
    T.v += cl((near ? 0 : max(3, p.v)) - T.v, -4 * dt, 1.6 * dt); go = (T.u || 0) + T.v * dt; let l = hypot(q.x - p.x, q.z - p.z); while (go > l && P[T.i + 2]) { go -= l; T.i++; p = P[T.i]; q = P[T.i + 1]; l = hypot(q.x - p.x, q.z - p.z); } T.u = go = min(go, l); const k = l > .01 ? go / l : 0; r.x = p.x + (q.x - p.x) * k; r.z = p.z + (q.z - p.z) * k; if (l > .05) r.yaw += wrap(atan2(p.x - q.x, p.z - q.z) - r.yaw) * min(1, dt * 6);
    if ((this.n + T.id) % 6 === 0) { r.y = this.high(r.x, r.z) + .12; r.tick = (r.tick || 0) + 1; }
  }
  probe(T, o, d, l, v) { return this.W.phys.ray(o, d, l, v.body3); }
  high(x, z) { return max(this.W.ter.h(x, z), this.W.town?.deckY?.(x, z) ?? -1e9); }
  put(v, p) { const a = atan2(-p.dx, -p.dz) / 2; v.body3.setTranslation({ x: p.x, y: this.high(p.x, p.z) + .25, z: p.z }, true); v.body3.setRotation({ x: 0, y: sin(a), z: 0, w: cos(a) }, true); }
  drive(T, v, dt) {
    const W = this.W, A = v.auto || (v.auto = { st: 0, th: 0, br: 0 }), P = T.way.P, me = W.drive === v, I = W.in; if (me && (abs(I.mx) > .1 || abs(I.my) > .1 || I.handbrake)) { v.auto = null; v.si = 0; T.off = 1; T.idle = 0; W.ui?.toast('You are driving now', 2200); return; }
    const x = v.pos.x, z = v.pos.z, q = v.q, fx = -2 * (q.x * q.z + q.w * q.y), fz = -(1 - 2 * (q.x * q.x + q.y * q.y)), s = v.fs || 0; T.rec.x = x; T.rec.z = z; T.rec.yaw = atan2(-fx, -fz); T.v = max(0, s);
    let bi = T.i, bd = 1e9; for (let i = T.i; i < min(P.length, T.i + 9); i++) { const d = hypot(P[i].x - x, P[i].z - z); if (d < bd) { bd = d; bi = i; } } T.i = bi; T.u = 0; if (!P[bi + 4]) { this.fill(T); if (!P[bi + 4]) { A.th = 0; A.br = 1; if (!this.join(T, x, z, T.rec.yaw)) T.off = 1; return; } }
    // steer for a point on the way in front
    const look = 3.4 + max(0, s) * .5; let j = bi, d = 0; while (P[j + 1] && d < look) { d += hypot(P[j + 1].x - P[j].x, P[j + 1].z - P[j].z); j++; } const tx = P[j].x - x, tz = P[j].z - z, L = max(2, hypot(tx, tz)), al = wrap(atan2(-tx, -tz) - atan2(-fx, -fz)), wb = v.wb_ || 2.8; A.st = cl(atan(2 * wb * sin(al) / L) * 1.08, -.6, .6);
    let want = min(P[bi].v, P[bi + 1].v, P[bi + 2].v) * (T.man ? T.f : 1);
    // a short halt where the street ends
    for (let i = bi; i < bi + 3; i++) if (P[i].stop && !P[i].done && s < .5) { T.held += dt; if (T.held > .9) { P[i].done = 1; T.held = 0; this.shape(T, bi); } }
    if ((this.n + T.id * 5) % 14 === 0) this.feel(T, v);
    if ((this.n + T.id) % 5 === 0) T.b = this.blocked(T, v, 7 + s * s / 5 + s * .8); const b = T.b; if (b) { want = min(want, b.d < 2.2 ? 0 : sqrt(2 * 2.6 * (b.d - 2.2))); T.wait += s < .6 ? dt : 0;
      if (T.wait > (b.o === 'you' && !T.man ? 6 : 3.5) && s < .4) { T.wait = 0; if (b.o === 'you') { this.horn(v); if (T.man) this.angry(T, b); } else if (b.o.auto) { const first = T.id < (this.every.find(t => t.body === b.o)?.id ?? 99); if (b.d < 1.6 && (first || random() < .3)) T.rev = 2.2; if (first) T.avoid = [{ x: b.x, z: b.z, w: 1, l: 2.4, yaw: b.o.rec.yaw, till: W.t + 12 }]; } else { if (!b.o.rag && !b.o.size && !b.o.dead) this.horn(v); T.avoid = [...T.avoid.slice(-3), { x: b.x, z: b.z, w: b.r, l: b.r, till: W.t + 15 }]; } this.shape(T, bi); } } else T.wait = max(0, T.wait - dt * 2);
    if (T.avoid.length && T.avoid.some(o => o.till < W.t)) { T.avoid = T.avoid.filter(o => o.till >= W.t); }
    // somebody at the kerb who looks at it: pull up and wait for them a while
    if (T.man) T.hail = 0; else if (!W.drive) { const p = W.player.p, ex = p.x - x, ez = p.z - z, e = hypot(ex, ez), f = ex * fx + ez * fz, c = -sin(W.player.yaw) * -ex - cos(W.player.yaw) * -ez; if (T.hail > 0) { T.hail -= dt; want = 0; if (T.hail <= 0 || e > 16) { T.hail = 0; T.rest = 25; } } else if ((T.rest -= dt) < 0 && e < 13 && f > -1 && f < 12 && c / max(.1, e) > .86 && hypot(W.player.v?.x || 0, W.player.v?.z || 0) < .6) { T.look = (T.look || 0) + dt; if (T.look > .45) { T.look = 0; T.hail = 9; if (!this.told) { this.told = 1; W.ui?.toast('It stops for you. Press F at the car to get in', 4200); } } } else T.look = 0; } else T.hail = 0;
    if (me && !T.go) { T.go = 1; T.sit = 2.2; W.ui?.toast('Sit back, it drives itself. Any driving key takes the wheel', 4600); } if (!me && T.go) { T.go = 0; T.rest = 20; } if (T.sit > 0) { T.sit -= dt; want = 0; }
    const e = want - s; A.th = e > 0 ? cl(e * .35, .06, T.flee > 0 ? 1 : .62) : 0; A.br = e < -.35 ? cl(-e * .4, .12, 1) : want < .1 ? 1 : 0; if (v.body3.isSleeping() && want > .1) v.body3.wakeUp();
    if (T.rev > 0) { T.rev -= dt; A.th = s > -2.2 ? -.4 : 0; A.br = 0; A.st *= -.6; } // two that stand nose to nose: one makes room
    // two that wait for each other for good: this one goes on further down the street when nobody looks, or else makes room
    T.jam = b && b.o !== 'you' && s < .4 && !(T.hail > 0) && !(T.sit > 0) ? (T.jam || 0) + dt : max(0, (T.jam || 0) - dt * 4); if (T.jam > 12 && !me) { const to = P.slice(bi + 6, bi + 24).find(p => !this.every.some(o => o !== T && hypot((o.rec.v?.pos || o.rec).x - p.x, (o.rec.v?.pos || o.rec).z - p.z) < 9)); if (to && hypot(x - W.player.p.x, z - W.player.p.z) > 22 && hypot(to.x - W.player.p.x, to.z - W.player.p.z) > 16 && !W.people?.seen(x, z, W.cam.position) && !W.people?.seen(to.x, to.z, W.cam.position)) { T.jam = 0; this.put(v, to); } else if (T.jam > 15) { T.jam = 6; T.rev = 2.2; T.avoid = [{ x: b.x, z: b.z, w: 1.2, l: 2.6, yaw: b.o.rec?.yaw || 0, till: W.t + 12 }]; this.shape(T, bi); } }
    // cannot get on: back to the street when nobody looks
    // backed up or pushed so far that its line is out of reach: it takes up the street again from where it stands
    T.lost = bd > 4 && !(T.rev > 0) ? (T.lost || 0) + dt : 0; if (T.lost > .8 && !me) { T.lost = 0; if (this.join(T, x, z, T.rec.yaw)) { T.stuck = 0; return; } }
    T.stuck = want > 1 && s < .35 ? T.stuck + dt : bd > 5 ? T.stuck + dt : max(0, T.stuck - dt * 2); if (T.stuck > 3 && !me) { if (hypot(x - W.player.p.x, z - W.player.p.z) > 22 && !W.people?.seen(x, z, W.cam.position)) { T.stuck = 0; this.put(v, P[min(P.length - 1, bi + 6)]); } else if (T.stuck > 3.2) { A.th = -.45; A.br = 0; A.st *= -1; if (T.stuck > 5.6) { T.stuck = 0; T.avoid.push({ x: x + fx * 3.4, z: z + fz * 3.4, w: .8, l: .8, till: W.t + 14 }); this.shape(T, bi); } } }
    this.sound(T, v, s, me);
  }
  horn(v) { this.W.sfx.play('horn', { p: [v.pos.x, v.pos.y + .7, v.pos.z], v: .7 }); }
  // tyres on the road and a quiet electric hum
  sound(T, v, s, me) { const S = this.W.sfxRaw; if (!S?.ready || me) { if (T.hum) { T.hum.stop(.3); T.hum = null; } return; } T.hum ||= S.loop('road', { p: [v.pos.x, v.pos.y, v.pos.z], v: 0 }); T.hum.set({ p: [v.pos.x, v.pos.y + .4, v.pos.z], v: cl(s / 14) * .8, rate: .75 + s * .03 }); }
}

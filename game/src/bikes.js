// Bicycles. Every one that stands about (the prop `bike` of world.js) can be ridden: it leaves the street, a rolling one with turning wheels
// takes its place, and where one gets off it stands as a prop again, so it can be broken like anything else. On maps that name rounds
// (SPEC.rounds: closed ways of [road, from s, to s] legs) people ride along the bicycle lanes too, on the right, and brake for whoever is in the way.
//   W.bikes = new Bikes(W, scene)   step(dt): moves the player while they ride (true when it did)   draw(a): before the view   update(dt)
//   uses(c)   on: the ride, or null   off(hard): get down   seat: how rider.js poses whoever sits on it
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TOWN, along } from './town.js';
import { SPEC } from './maps/index.js';
import { propPieces } from './world.js';
const { hypot, sin, cos, atan2, abs, min, max, random, PI, floor, exp } = Math, V3 = THREE.Vector3, cl = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = a => atan2(sin(a), cos(a)), R = (a, b) => a + random() * (b - a), pick = a => a[floor(random() * a.length)];
const COLORS = ['#8a2a24', '#2c4a6e', '#3a5a3c', '#1f2124', '#b08a3a', '#c9c4b5'], WHEEL = .33, BASE = 1.04, CRANK = [0, .3, .08], EYE = 1.64, CRUISE = 5.6, FAST = 10, UP = new V3(0, 1, 0);
const A = new V3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), byId = Object.fromEntries(TOWN.roads.map(r => [r.id, r]));

// ---------------------------------------------------------------- the machine. It looks to -z and stands on y 0; the same measures as the prop
let parts = null; const frames = new Map();
function make(col, basket) {
  const C = new THREE.Color(), list = [], add = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); C.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); };
  const tube = (a, b, r, c, n = 8) => { const p = new V3(...a), d = new V3(...b).sub(p), l = d.length(); add(new THREE.CylinderGeometry(r, r, l, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate(...p.addScaledVector(d, l / 2)), c); }, box = (s, p, c, rx = 0) => add(new THREE.BoxGeometry(...s).rotateX(rx).translate(...p), c), done = () => mergeGeometries(list.splice(0)), st = '#9a9ea1', bk = '#18181a';
  if (!parts) {
    parts = {}; add(new THREE.TorusGeometry(.315, .021, 8, 36).rotateY(PI / 2), bk); add(new THREE.TorusGeometry(.292, .011, 6, 36).rotateY(PI / 2), st); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; tube([(i % 2 ? .02 : -.02), 0, 0], [0, sin(a) * .29, cos(a) * .29], .0016, st, 3); } tube([-.045, 0, 0], [.045, 0, 0], .018, st); parts.wheel = done();
    add(new THREE.TorusGeometry(.085, .007, 5, 28).rotateY(PI / 2).translate(.045, 0, 0), st); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; tube([.045, 0, 0], [.045, sin(a) * .085, cos(a) * .085], .006, st, 4); } for (const s of [-1, 1]) tube([s * .06, 0, 0], [s * .075, s * .17, 0], .011, st); tube([-.07, 0, 0], [.07, 0, 0], .02, st); parts.crank = done(); // one arm up, the other down
    box([.095, .02, .07], [0, 0, 0], bk); parts.pedal = done();
  }
  const key = col + (basket ? 1 : 0); if (frames.has(key)) return frames.get(key);
  const F = {}; tube([0, .3, .08], [0, .82, .22], .017, col); tube([0, .76, .2], [0, .8, -.35], .017, col); tube([0, .3, .08], [0, .7, -.37], .019, col); for (const s of [-1, 1]) { tube([s * .02, .3, .08], [s * .05, .33, .52], .010, col); tube([s * .015, .76, .2], [s * .05, .33, .52], .009, col); }
  tube([0, .8, .215], [0, .92, .245], .013, st); add(new THREE.SphereGeometry(.5, 12, 8).scale(.17, .065, .16).translate(0, .945, .3), '#2a1d16'); add(new THREE.SphereGeometry(.5, 10, 6).scale(.07, .05, .24).translate(0, .945, .19), '#2a1d16');
  tube([.05, .385, .52], [.05, .385, .08], .003, '#3a3a3c', 4); tube([.05, .235, .08], [.05, .285, .52], .003, '#3a3a3c', 4); // the chain
  add(new THREE.TorusGeometry(.36, .02, 5, 18, PI * .75).scale(1, 1, 1.6).rotateY(PI / 2).rotateX(-.35).translate(0, .33, .52), col); box([.16, .012, .32], [0, .79, .5], bk); for (const s of [-1, 1]) tube([s * .06, .79, .6], [s * .05, .34, .53], .006, bk); box([.05, .04, .015], [0, .74, .69], '#8a1510'); F.body = done();
  // what turns with the bars: fork, stem, bars, lamp and basket, round the axis of the head tube
  const H = [0, .8, -.35]; for (const s of [-1, 1]) tube([s * .045, .66 - H[1], -.385 - H[2]], [s * .05, .33 - H[1], -.52 - H[2]], .011, col); tube([-.05, .66 - H[1], -.385 - H[2]], [.05, .66 - H[1], -.385 - H[2]], .013, col); tube([0, .64 - H[1], -.39 - H[2]], [0, 1.0 - H[1], -.33 - H[2]], .015, st);
  tube([-.13, 1.02 - H[1], -.36 - H[2]], [.13, 1.02 - H[1], -.36 - H[2]], .012, st); for (const s of [-1, 1]) { tube([s * .13, 1.02 - H[1], -.36 - H[2]], [s * .27, 1.04 - H[1], -.2 - H[2]], .012, st); tube([s * .245, 1.036 - H[1], -.228 - H[2]], [s * .285, 1.043 - H[1], -.183 - H[2] + .06], .018, bk); } add(new THREE.SphereGeometry(.5, 10, 8).scale(.045, .03, .045).translate(.14, 1.055 - H[1], -.33 - H[2]), st); add(new THREE.CylinderGeometry(.04, .03, .05, 12).rotateX(-PI / 2).translate(0, .9 - H[1], -.42 - H[2]), st);
  if (basket) { // woven: uprights with three bands round them
    const y = .86 - H[1], z = -.55 - H[2], shades = ['#8a6a42', '#9a7a50', '#7d5f3a']; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { box([.009, .22, .009], [-.16 + i * .04, y, z + s * .13], shades[i % 3]); if (i < 7) box([.009, .22, .009], [s * .17, y, z - .12 + i * .04], shades[i % 3]); }
    for (let k = 0; k < 7; k++) { const h = y - .1 + k * .032, c = shades[k % 3], t = k === 6 ? .026 : .013; for (const s of [-1, 1]) { box([.35, t, t * .7], [0, h, z + s * (.134 + (k % 2) * .004)], c); box([t * .7, t, .27], [s * (.174 + (k % 2) * .004), h, z], c); } } for (let i = 0; i < 7; i++) box([.34, .008, .02], [0, y - .108, z - .12 + i * .04], shades[i % 3]);
  }
  F.bars = done(); frames.set(key, F); return F;
}

export class Bikes {
  constructor(W, scene) { this.W = W; this.scene = scene; this.on = null; this.list = []; this.bob = 0; this.roll = 0; this.t = 0; this.mat = W.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .25 }), {}); this.rounds = this.ways(); }
  get free() { const W = this.W; return !W.realm?.on && !W.royale?.on && !W.creative?.fly && !W.creative?.spec; }
  mesh(col, basket) {
    const F = make(col, basket), g = new THREE.Group(), m = (geo, o = g) => { const q = new THREE.Mesh(geo, this.mat); q.castShadow = q.receiveShadow = true; o.add(q); return q; }, bars = new THREE.Group(); bars.position.set(0, .8, -.35); m(F.body); m(F.bars, bars); g.add(bars); g.bars = bars; g.front = m(parts.wheel, bars); g.front.position.set(0, .33 - .8, -.52 + .35); g.back = m(parts.wheel); g.back.position.set(0, .33, .52);
    g.crank = m(parts.crank); g.crank.position.set(...CRANK); g.ped = [-1, 1].map(() => m(parts.pedal)); g.look = [col, basket]; this.scene.add(g); return g;
  }
  // everything that turns, for the way it has rolled and where the pedals are
  spin(g, roll, ph, st) { g.front.rotation.x = g.back.rotation.x = -roll / WHEEL; g.bars.rotation.y = st; g.crank.rotation.x = -ph; for (let i = 0; i < 2; i++) { const k = i ? 1 : -1; g.ped[i].position.set(k * .125, CRANK[1] + k * cos(ph) * .17, CRANK[2] - k * sin(ph) * .17); } }
  floor(x, z, y) { const W = this.W, h = W.phys.ray({ x, y: y + .75, z }, { x: 0, y: -1, z: 0 }, 2.2, null), e = h?.e; if (h && h.n.y > .6 && (!e || !/person|car|debris|creature/.test(e.t))) return h.p.y; return W.people ? W.people.floor(x, z) : W.ter.h(x, z); }

  // ---------- on and off
  // the site of a parked one, if it still stands
  site(x, z) { for (const B of this.W.buildings) if (B.isProp && !B.gone && abs(B.x - x) < .3 && abs(B.z - z) < .3 && B.ps[0]?.mk?.k === 'bike') return B; return null; }
  uses(add) {
    if (this.on || !this.free || this.W.drive || this.W.story?.on) return; const P = this.W.player.p;
    for (const B of this.W.buildings) { if (!B.isProp || abs(B.x - P.x) > 2.6 || abs(B.z - P.z) > 2.6 || B.ps[0]?.mk?.k !== 'bike' || abs(B.y - P.y) > 1.3) continue; let left = 0; for (let i = 0; i < B.n; i++) if (!B.isDead(i)) left++; if (left < B.n * .8) continue; for (const y of [.5, .95]) add({ x: B.x, y: B.y + y, z: B.z }, 'Ride the bicycle', () => this.take(B), .6); }
    for (const r of this.list) if (r.q && r.v < 1.2 && abs(r.x - P.x) < 2.6 && abs(r.z - P.z) < 2.6) add({ x: r.x, y: r.y + .9, z: r.z }, 'Take the bicycle', () => { const q = r.q; this.leave(r); q.scare?.({ x: P.x, z: P.z }, 6, 1); this.sit({ x: r.x, y: r.y, z: r.z, yaw: r.yaw, look: r.g.look }); this.drop(r); }, .55);
  }
  take(B) { const W = this.W, mk = B.ps[0].mk, ps = B.ps, basket = ps.some(p => p.m === 'wicker'), w = { x: B.x, y: B.y, z: B.z, yaw: wrap(B.yaw - PI / 2), look: [mk.c && ps.find(p => p.m === 'metal_painted')?.c || COLORS[0], basket] }; const rec = B.rec; if (B.stood) { W.stream.unprop(B.stood); } else for (let i = 0; i < B.n; i++) if (!B.isDead(i)) W.des.remove(B.ent(i)); if (rec) rec.gone = 1; this.sit(w); }
  sit(o) {
    const W = this.W, P = W.player; W.ui.selectSlot?.(0, true); W.band?.on && W.band.stop('Bandage put away'); const g = this.mesh(...o.look); this.on = { g, x: o.x, y: o.y, z: o.z, yaw: o.yaw, px: o.x, py: o.y, pz: o.z, pyaw: o.yaw, v: 0, st: 0, lean: 0, plean: 0, roll: 0, ph: 0, vy: 0, air: 0, from: P.p.clone(), eye: P.eye, up: 0, wait: .3 }; P.yaw += wrap(o.yaw - P.yaw); P.pitch = max(P.pitch, -.25); this.snd = W.sfxRaw.loop('road', { v: 0 });
    W.sfx.play('cloth', { v: 1 }); W.log.push(['bike', 'on']); if (!this.told) { this.told = 1; W.ui.toast('W pedals, Shift goes faster, A and D steer, S brakes, Space hops, a click rings the bell. F gets you off', 5200); }
  }
  off(hard) {
    const W = this.W, P = W.player, r = this.on; if (!r) return; if (!hard && r.v > 4) { r.halt = 1; return; } this.on = null; this.bob = this.roll = 0; this.snd?.stop(.2); this.scene.remove(r.g); this.stand(r); const c = cos(r.yaw), s = sin(r.yaw); let k = -1; for (const q of [-1, 1]) if (!W.phys.ray({ x: r.x, y: r.y + .9, z: r.z }, { x: c * q, y: 0, z: -s * q }, 1.1, null)) { k = q; break; }
    const x = r.x + c * .8 * k, z = r.z - s * .8 * k; P.p.set(x, this.floor(x, z, r.y) + .05, z); P.pp.copy(P.p); P.ey = P.p.y; P.eye = hard ? .8 : EYE; P.v.set(-s * r.v * .4, 0, -c * r.v * .4); P.body.setTranslation({ x, y: P.p.y + .9, z }, true); W.log.push(['bike', 'off', hard ? 1 : 0]);
  }
  // a parked one again, made of pieces like the others
  stand(r) { const W = this.W, rec = { x: r.x, y: this.floor(r.x, r.z, r.y) - .005, z: r.z, yaw: r.yaw + PI / 2, i: 'ridden' + (this.n = (this.n || 0) + 1) }; const o = propPieces({ k: 'bike', c: r.g.look[0], v: r.g.look[1] ? 1 : 0 }, rec.i), B = W.stream.prop(rec, o, 1); if (B) B.stood = rec; W.stream.solid?.([{ x: rec.x, y: rec.y + 1, z: rec.z, r: 4 }], 2000); }

  step(dt) {
    const r = this.on, W = this.W; if (!r) return false; const P = W.player, I = W.in;
    if (hypot(P.p.x - r.x, P.p.z - r.z) > 3 && r.up >= 1) { this.on = null; this.bob = this.roll = 0; this.snd?.stop(.1); this.scene.remove(r.g); this.stand(r); return false; } if (!this.free || W.drive || P.hp <= 0) { this.off(1); return false; }
    r.px = r.x; r.py = r.y; r.pz = r.z; r.pyaw = r.yaw; r.plean = r.lean; r.proll = r.roll; r.pph = r.ph; P.pp.copy(P.p); r.up = min(1, r.up + dt / .35);
    let my = I.my, mx = I.mx; if (r.halt) { my = -1; mx = 0; if (r.v < 1.2) { this.off(); return true; } }
    if (W.trig) { if (!r.rang) { r.rang = 1; W.sfx.play('bike_bell', { v: 1 }); P.noise = max(P.noise, .5); } W.trig = 0; } else if (!W.held) r.rang = 0;
    // legs, brakes, the slope, the air
    const fx = -sin(r.yaw), fz = -cos(r.yaw), e = .5, rise = r.air ? 0 : ((r.gf ?? r.y) - r.y) / .9, top = I.sprint ? FAST : CRUISE, soft = W.ter.hard(r.x, r.z) > 2 ? .72 : 1;
    if (!r.air) { let a = -9.8 * cl(rise, -.35, .5) * .55 - .035 * r.v - .0045 * r.v * r.v; if (my > .1 && r.v < top * soft) a += (I.sprint ? 4.2 : 3.4) * cl(1.25 - r.v / (top * soft)); r.back = my < -.1 && r.v < .1 ? (r.back || 0) + dt : 0; if (my < -.1 && r.v > 0) a -= 7.5; r.v = r.back > .35 ? max(-.9, r.v - 2 * dt) : max(0, min(17, (r.v < 0 ? 0 : r.v) + a * dt)); }
    r.go = my > .1 && !r.air; r.ph += dt * (r.go ? cl(r.v / (I.sprint ? 1.25 : 1), 1.2, 8.8) : 0);
    // the bars, or the rider's eyes; it leans into the bend
    let st = cl(-mx, -1, 1); r.st += (st - r.st) * min(1, dt * 6); const rate = 2.1 / (1 + max(0, r.v) * .13) * min(1, abs(r.v) / 1.4); let turn = r.st * rate * dt * (r.v < 0 ? -1 : 1) * (r.air ? .15 : 1); P.yaw += turn; if (abs(mx) < .15 && r.v > .8) turn += cl(wrap(P.yaw - r.yaw) * 2.6 * dt, -rate * dt, rate * dt) * (r.air ? .1 : 1); r.yaw = wrap(r.yaw + turn); r.turn = turn / dt; r.lean += (cl(r.turn * r.v * .085, -.5, .5) - r.lean) * min(1, dt * 8);
    if (I.jump && !r.jl) { r.jl = 1; if (!r.air && r.v > 1) { r.vy = 3.5; r.air = .001; W.sfx.play('cloth', { v: .8 }); } } if (!I.jump) r.jl = 0;
    if (this.bump(r, dt)) return true; const nx = r.x - sin(r.yaw) * r.v * dt, nz = r.z - cos(r.yaw) * r.v * dt, g = this.floor(nx, nz, r.y); r.gf = this.floor(nx + fx * .9, nz + fz * .9, r.y);
    if (!r.air && g > r.y + .34) { r.v *= -.15; return this.place(r, dt); } r.x = nx; r.z = nz; const H = W.size / 2 + 20; r.x = cl(r.x, -H, H); r.z = cl(r.z, -H, H);
    if (!r.air) { if (g < r.y - .12 - r.v * .03) { r.air = .001; r.vy = min(0, (r.gs || 0)); } else { r.gs = (g - r.y) / dt; r.y += (g - r.y) * min(1, dt * 24); } } if (r.air) { r.air += dt; r.vy -= 9.8 * dt; r.y += r.vy * dt; if (r.y <= g) { P.dip = cl(-r.vy * .02, .02, .2); W.sfx.play('land_asphalt', { v: cl(-r.vy / 7, .3, 1) }); r.y = g; const hard = -r.vy; r.air = 0; r.vy = 0; if (hard > 10) { W.hurt((hard - 9) * .06, null, 'The fall'); this.off(1); return true; } } }
    if (W.wet(r.x, r.y, r.z) > .7) { this.off(1); return true; } r.roll += r.v * dt; return this.place(r, dt);
  }
  place(r) { const W = this.W, P = W.player, u = r.up * r.up * (3 - 2 * r.up); P.p.set(r.x + sin(r.yaw) * .3, r.y, r.z + cos(r.yaw) * .3); if (r.up < 1) P.p.lerpVectors(r.from, P.p.clone(), u); P.eye = r.eye + (EYE - r.eye) * u; P.v.set(0, 0, 0); P.sp = 0; P.gr = true; P.air = 0; P.swim = false; P.noise = max(P.noise, cl(r.v * .03, 0, .4)); P.body.setNextKinematicTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }); this.snd?.set({ p: [r.x, r.y, r.z], v: r.air ? 0 : cl(r.v * .035, 0, .4), rate: .7 + r.v * .05 }); if (!r.go && r.v > 1.5 && !r.air && (r.tick = (r.tick || 0) - r.v / 60) < 0) { r.tick = .62; W.sfx.play('ui_tick', { v: .12, rate: 1.7 }); } return true; }
  // walls stop it, light things and people give way
  bump(r, dt) {
    const W = this.W, k = r.v < 0 ? -1 : 1, dx = -sin(r.yaw) * k, dz = -cos(r.yaw) * k; if (abs(r.v) < .15) return false;
    for (const [s, y] of [[0, .55], [.2, .95], [-.2, .95], [0, 1.45]]) {
      const h = W.phys.ray({ x: r.x - dz * s, y: r.y + y, z: r.z + dx * s }, { x: dx, y: 0, z: dz }, .78 + abs(r.v) * dt, null), e = h?.e; if (!e || h.n.y > .6 || e.t === 'debris' || e.t === 'player') continue;
      if (e.t === 'person') { const q = e.person; if (q.me) continue; if (r.v > 3.2 && !q.rag) { q.fall?.({ x: dx * r.v * .4, y: 1.2, z: dz * r.v * .4 }, null, null, 0, { tone: .5 }); W.sfx.play('body_fall', { p: { x: q.x, y: q.y + 1, z: q.z }, v: 1 }); r.v *= .55; } else r.v = min(r.v, .4); continue; }
      const v = abs(r.v), side = (h.n.x * cos(r.yaw) - h.n.z * sin(r.yaw)), face = abs(h.n.x * dx + h.n.z * dz); if (v > 1) W.sfx.play(v > 5 ? 'crash_wood_m' : 'impact_wood_m', { p: h.p, v: min(1, v / 9) });
      if (face < .5) { r.yaw += (side > 0 ? -1 : 1) * .06; r.v *= .94; const t = .03; r.x += h.n.x * t; r.z += h.n.z * t; return false; } // along a wall it scrapes
      if (v > 6.5) { W.player.dip = .3; W.hurt((v - 5) * .02, { x: h.p.x, y: h.p.y, z: h.p.z }, 'The bicycle'); W.shake?.(.3); W.log.push(['bike', 'crash', +v.toFixed(1)]); r.v = 0; r.x -= dx * .15; r.z -= dz * .15; this.off(1); return true; } r.v = -r.v * .12; r.x += h.n.x * .02; r.z += h.n.z * .02; return this.place(r, dt);
    } return false;
  }

  // ---------- the people who ride
  // each round as points a metre and a half apart, on the right-hand side of every street it follows
  ways() {
    return (SPEC?.rounds || []).map(L => {
      const legs = L.map(([id, a, b]) => { const q = byId[id], k = b > a ? 1 : -1, o = q.mark === 'bike' ? q.w / 2 - 1.07 : q.walk ? q.w / 2 - .75 : .55, out = []; for (let s = a; k > 0 ? s < b : s > b; s += 1.5 * k) { const p = along(q, s), dx = p.dx * k, dz = p.dz * k; out.push([p.x - dz * o, p.z + dx * o]); } return out; }).filter(l => l.length > 1), W_ = [];
      legs.forEach((l, i) => { W_.push(...l); const n = legs[(i + 1) % legs.length], a = l.at(-1), b = n[0], A0 = l.at(-2), B1 = n[1], d = hypot(b[0] - a[0], b[1] - a[1]); if (d < 1.6) return; const la = hypot(a[0] - A0[0], a[1] - A0[1]) || 1, lb = hypot(B1[0] - b[0], B1[1] - b[1]) || 1, k = d * .42, c1 = [a[0] + (a[0] - A0[0]) / la * k, a[1] + (a[1] - A0[1]) / la * k], c2 = [b[0] - (B1[0] - b[0]) / lb * k, b[1] - (B1[1] - b[1]) / lb * k], m = max(2, Math.round(d * 1.25 / 1.5)); for (let j = 1; j < m; j++) { const t = j / m, u = 1 - t; W_.push([0, 1].map(x => u * u * u * a[x] + 3 * u * u * t * c1[x] + 3 * u * t * t * c2[x] + t * t * t * b[x])); } });
      return W_;
    }).filter(w => w.length > 20);
  }
  get most() { const q = this.W.q; return q.lite ? 2 : q.low ? 4 : 8; }
  begin() {
    const W = this.W, P = W.player.p, w = pick(this.rounds); if (!w) return; const i = floor(random() * w.length), [x, z] = w[i], d = hypot(x - P.x, z - P.z); if (d < 32 || d > 120 || W.people.seen(x, z, W.cam.position) || this.list.some(r => hypot(r.x - x, r.z - z) < 9)) return; const n = w[(i + 1) % w.length], yaw = atan2(x - n[0], z - n[1]), q = W.people.spawn(x, z, { yaw }); if (!q) return;
    q.asked = 1; const y = W.people.floor(x, z), g = this.mesh(pick(COLORS), random() < .4), r = { w, i, x, y, z, yaw, v: 3, g, q, roll: 0, ph: random() * 6, st: 0, lean: 0, top: R(3.6, 5.4), S: { saddle: 1, pedal: 1, group: g, seat: [0, 0, 0], p: new V3(), q: new THREE.Quaternion(), yaw, up: 1 } }; q.pup = { x, y, z, yaw, v: 0, car: r.S, turn: 0 }; q.rides = 1; this.list.push(r);
  }
  // the rider gets down and is anybody again
  leave(r) { const q = r.q, C = this.W.people.crowd; r.q = null; if (!q || q.gone) return null; q.pup = null; q.rides = 0; q.nohead = 0; if (C?.cut && q.slot >= 0) C.cut[q.slot] = 0; q.still = q.mine = false; q.duck = 0; return q; }
  drop(r) { const i = this.list.indexOf(r); if (i >= 0) this.list.splice(i, 1); this.scene.remove(r.g); if (r.q && !r.q.gone) this.W.people.remove(r.q); r.q = null; }
  clear() { while (this.list.length) this.drop(this.list[0]); }
  // how many metres are free along the way, up to n points ahead
  ahead(r, n) {
    const W = this.W, P = W.player.p; let best = 99; const see = (x, z, y, R_) => { if (abs(y - r.y) > 2 || abs(x - r.x) > 14 || abs(z - r.z) > 14) return; for (let k = 1; k <= n; k++) { const p = r.w[(r.i + k) % r.w.length]; if (hypot(p[0] - x, p[1] - z) < R_) { best = min(best, max(0, (k - 1) * 1.5 - R_ * .4)); return; } } };
    if (!W.drive) see(P.x, P.z, P.y, .95); for (const q of W.people.list) if (q !== r.q && !q.gone && !q.me && !q.pup?.car) see(q.x, q.z, q.y, .8); for (const o of this.list) if (o !== r && (o.x - r.x) * -sin(r.yaw) + (o.z - r.z) * -cos(r.yaw) > 0) see(o.x, o.z, o.y, 1.1); for (const v of W.cars || []) if (v.pos) see(v.pos.x, v.pos.z, v.pos.y, 1.9); return best;
  }
  update(dt) {
    const W = this.W; if (!this.rounds.length || !W.people?.crowd) return; const off = !this.free || W.story?.on || W.flat?.on || !W.people.on; if (off) { if (this.list.length) this.clear(); return; } const P = W.player.p; if ((this.t -= dt) < 0) { this.t = .35; if (this.list.length < this.most) this.begin(); }
    for (const r of [...this.list]) {
      const q = r.q, d = hypot(r.x - P.x, r.z - P.z); if (!q || q.gone || d > 150) { this.drop(r); continue; } if (q.rag || q.hp < 60 || q.fear > 0 || q.state === 'down') { const u = this.leave(r); if (u && !u.rag) u.scare?.({ x: P.x, z: P.z }, 5, 1); if (d < 60) this.stand(r); this.drop(r); continue; }
      const n = r.w.length, t = r.w[(r.i + 1) % n], f = r.w[(r.i + 4) % n]; if ((r.look = (r.look || 0) - dt) < 0) { r.look = .15; r.free = this.ahead(r, 7); const to = atan2(r.x - f[0], r.z - f[1]); r.want = min(r.top * cl(1.15 - abs(wrap(to - r.yaw)) * .9, .42, 1), max(0, r.free - 1.4) * 1.5); if (r.want < .5 && r.v < .6) { r.held = (r.held || 0) + .15; if (r.held > 1.2 && !r.rang && d < 30) { r.rang = 1; W.sfx.play('bike_bell', { p: { x: r.x, y: r.y + 1, z: r.z }, v: 1 }); } if (r.held > 14 && (d > 25 || !W.people.seen(r.x, r.z, W.cam.position))) { this.drop(r); continue; } if (r.held > 9) r.want = 1.1; } else if (r.v > 1.5) { r.held = 0; r.rang = 0; } }
      r.v += cl((r.want || 0) - r.v, -7 * dt, 1.8 * dt); const to = atan2(r.x - t[0], r.z - t[1]), dy = cl(wrap(to - r.yaw), -2.6 * dt, 2.6 * dt); r.yaw = wrap(r.yaw + dy); r.lean += (cl(dy / dt * r.v * .07, -.3, .3) - r.lean) * min(1, dt * 5); r.st += (cl(dy / dt * .4, -.5, .5) - r.st) * min(1, dt * 6); r.x -= sin(r.yaw) * r.v * dt; r.z -= cos(r.yaw) * r.v * dt; const l = hypot(t[0] - r.x, t[1] - r.z); if (l < .9 || (t[0] - r.x) * -sin(r.yaw) + (t[1] - r.z) * -cos(r.yaw) < 0) r.i = (r.i + 1) % n;
      r.y += (W.people.floor(r.x, r.z) - r.y) * min(1, dt * 14); r.roll += r.v * dt; if (r.v > .3) r.ph += dt * cl(r.v * 1.15, 1.5, 6.5); const u = q.pup; u.x = q.x = r.x; u.y = q.y = r.y; u.z = q.z = r.z; u.yaw = q.yaw = r.yaw; this.set(r.g, r.x, r.y, r.z, r.yaw, r.lean, r.roll, r.ph, r.st * .6); this.pose(r.S, r.g, r.yaw, r.ph, r.st * .6, r.v < .35);
    }
  }
  set(g, x, y, z, yaw, lean, roll, ph, st) { g.position.set(x, y, z); g.quaternion.setFromEuler(E.set(0, yaw, lean, 'YXZ')); this.spin(g, roll, ph, st); g.updateMatrixWorld(true); }
  pose(S, g, yaw, ph, st, stop) { S.p.copy(g.position); S.q.copy(g.quaternion); S.yaw = yaw; S.ph = ph; S.st = st; S.stop = stop ? 1 : 0; }
  draw(a) {
    const r = this.on; if (!r) return; const k = (p, q) => p + (q - p) * a, yaw = r.pyaw + wrap(r.yaw - r.pyaw) * a, lean = k(r.plean, r.lean); this.set(r.g, k(r.px, r.x), k(r.py, r.y), k(r.pz, r.z), yaw, lean, k(r.proll ?? r.roll, r.roll), k(r.pph ?? r.ph, r.ph), r.st * .5 / (1 + max(0, r.v) * .16)); this.roll = lean * .35; this.bob = r.go ? abs(sin(r.ph)) * .012 : 0;
    const S = this.s_ ||= { saddle: 1, pedal: 1, seat: [0, 0, 0], p: new V3(), q: new THREE.Quaternion(), up: 1 }; S.group = r.g; S.up = r.up; this.pose(S, r.g, yaw, k(r.pph ?? r.ph, r.ph), r.g.bars.rotation.y, r.v < .3 && !r.air);
  }
  get seat() { return this.on && this.s_?.group === this.on.g ? this.s_ : null; }
}

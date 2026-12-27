// The audience of the Roxy: the house is sold out, but for one chair in the very middle, and that one is the player's.
// They are people like all others (they can be talked to, frightened and hurt), only cheaper while nothing happens: they move at an
// eighth of the pace, throw no shadow, and are drawn from close by only next to the player. `extra` marks them in people.js.
//   W.audience = new Audience(W, scene)   update(dt)   step(dt): the player sits (true)   uses(c)   seat: the chair one sits in, as rider.js wants it
//   list: [{q, s}]   chairs(B): [{x, y, z, yaw, lx, lz, i}]   open: the free chair
import * as THREE from 'three';
import { BIT } from './figure.js';
const { hypot, atan2, sin, cos, min, max, abs, random } = Math, pick = a => a[random() * a.length | 0], cl = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = a => atan2(sin(a), cos(a));
const TOP = .525, EYE = 1.28, AISLE = 3.2, FULL = 170, BATCH = 4;
const ABOUT = ['Shh. It is starting.', 'I have seen it four times. The wall falls over every time.', 'Is that seat taken? No, that one is yours. We kept it.', 'I am only here because it is warm.', 'My cousin is in this one. In the background. As a hedge.', 'You are blocking the best part.', 'I paid for one seat and I use one seat. Unlike some.', 'They say it is about somebody from this town.', 'Quiet, please. I am trying to sleep.'];
const SAT = ['There you are. We kept it for you.', 'Finally. Now we can start.', 'Mind my popcorn.', 'Every seat sold, and this one stayed free. Funny.', 'You look like somebody. Were you in this?'], HUSH = ['Shh!', 'Shhh!', 'Some of us are watching!', 'Down in front!', 'Quiet back there!'];

export class Audience {
  constructor(W, scene) { this.W = W; this.scene = scene; this.list = []; this.t = 0; this.queue = null; this.open = null; this.on = null; this.hush = 0; this.fid = 3; }
  // every whole chair of the hall; lx and lz are its place in the building
  chairs(B) {
    const out = []; for (const g in B.grp) {
      const I = B.grp[g]; if (B.ps[I[0]].fk !== 'seats') continue; for (let n = 0; n < I.length; n++) {
        const i = I[n], j = I[n + 1], s = B.ps[i], b = B.ps[j]; if (s.k !== 'box' || s.m !== 'fabric' || s.s[1] > .2 || !b || B.isDead(i) || B.isDead(j)) continue;
        const a = B.world(s.p), c = B.world([b.p[0], s.p[1], b.p[2]]), l = hypot(a.x - c.x, a.z - c.z) || 1, dx = (a.x - c.x) / l, dz = (a.z - c.z) / l; out.push({ x: a.x, y: a.y + s.s[1] / 2 - TOP, z: a.z, dx, dz, yaw: atan2(-dx, -dz), lx: s.p[0], lz: s.p[2], i });
      } } return out;
  }
  // the middle of the middle row
  middle(S) { const Z = [...new Set(S.map(s => s.lz.toFixed(2)))].map(Number).sort((a, b) => a - b), z = Z[Z.length >> 1]; return S.filter(s => abs(s.lz - z) < .1).sort((a, b) => abs(a.lx) - abs(b.lx))[0] || null; }
  fill(B) {
    const M = this.W.people, S = this.chairs(B); this.B = B; if (!S.length) { this.queue = []; return; } this.open = this.middle(S); M.crowd.grow?.(FULL); const rows = new Map(), o = this.open;
    // no two of the same face next to each other, or right behind
    S.sort((a, b) => a.lz - b.lz || a.lx - b.lx); for (const s of S) { const k = s.lz.toFixed(2); if (!rows.has(k)) rows.set(k, { r: rows.size, n: 0 }); const w = rows.get(k); s.who = w.n++ * 2 + w.r * 5; }
    this.queue = S.filter(s => s !== o).sort((a, b) => hypot(b.x - o.x, b.z - o.z) - hypot(a.x - o.x, a.z - o.z));
  }
  bring(s) {
    const M = this.W.people, x = s.x + s.dx * .47, z = s.z + s.dz * .47, y = s.y + TOP - .46; let q; for (let k = 0; k < 5; k++) { if (!M.crowd.free.length) return; q = M.spawn(x, z, { still: 1, y, yaw: s.yaw, who: s.who, ...(abs(s.lx) < .7 && s.lz < this.open.lz ? { tall: .9 } : {}), /* nobody tall in front of the player */ sex: random() < .5 ? 'woman' : 'man' }); if (!q) return; if (!(q.L.bits & 16)) break; M.remove(q); q = null; } if (!q) { this.queue.unshift(s); return; } // skirts do not fold well
    if (q.L.bits & BIT.sunhat) { q.L.bits &= ~BIT.sunhat; M.crowd.dress(q.slot, q.L); } // hats off, please
    const e = this.eyes ||= [0, 0]; Object.assign(q, { y0: y, y, fy: y, guest: 1, extra: 1, state: 'sit', sy: s.yaw, sx: x, sz: z, till: 1e9, gf: () => y, about: pick(ABOUT), inT: 1e9, inR: 1, scr: wrap(atan2(-(e[0] - x), -(e[1] - z)) - s.yaw) }); q.pose.sit = 1; q.pose.t = random() * 50; M.place(q); this.list.push({ q, s });
  }
  empty() { const M = this.W.people; for (const { q } of this.list) if (!q.gone) M.remove(q); this.list.length = 0; this.queue = this.B = this.open = null; }

  update(dt) {
    const W = this.W, M = W.people, X = W.roxy; if (!M || !X) return; const P = W.player.p; if (this.queue?.length) for (let i = 0; i < BATCH && this.queue.length; i++) this.bring(this.queue.pop());
    this.mind(dt); if ((this.t -= dt) > 0) return; this.t = .3;
    const off = W.story?.on || W.realm?.on || W.flat?.on || W.royale?.on || !M.on || M.max === 0, scr = off ? null : X.find(), B = scr || X.B?.inner === 2 ? X.B : null, L = X.L, d = L ? hypot(L.x - P.x, L.z - P.z) : 1e9;
    if (off || !B || this.B && this.B !== B || d > 46) { if (this.B) this.empty(); M.extras = false; return; }
    const l = B.local(P); M.extras = abs(l[0]) < 9 && l[2] > -12.5 && l[2] < 17;
    if (!this.B && d < 34) { if (scr) { const e = scr.wm.elements; this.eyes = [e[12], e[14]]; } this.fill(B); }
    for (let i = this.list.length - 1; i >= 0; i--) { const o = this.list[i], q = o.q; if (q.gone) { this.list.splice(i, 1); continue; } if (q.rag || q.hp <= 0) { q.extra = 0; continue; } if (q.state === 'sit' && B.isDead(o.s.i)) { q.state = 'stand'; q.extra = 0; q.guest = 0; } else if (q.state === 'stand' && !(q.fear > 0) && hypot(q.x - q.sx, q.z - q.sz) < .5) { q.state = 'sit'; q.extra = 1; q.x = q.sx; q.z = q.sz; } }
    if (X.inside() && this.list.length > 40 && !this.told) { this.told = 1; W.ui.toast('Sold out. One seat is left, right in the middle', 4200); }
  }
  // somebody shifts in a chair; and whoever is loud hears about it
  mind(dt) {
    const W = this.W, n = this.list.length; if (!n || !W.people.extras) return; if ((this.fid -= dt) < 0) { this.fid = 1.2 + random() * 3.5; const q = pick(this.list).q; if (q.state === 'sit' && !q.gone) W.sfx.play(random() < .6 ? 'settle_fabric' : 'rustle', { p: q.pos, v: .5 }); }
    this.hush -= dt; const loud = W.player.noise > .6 && W.player.noise < .93; if (loud && this.hush < 0 && W.roxy.on && W.roxy.inside()) { const P = W.player.p, b = this.list.filter(o => o.q.state === 'sit' && !(o.q.fear > 0)).sort((a, b) => hypot(a.q.x - P.x, a.q.z - P.z) - hypot(b.q.x - P.x, b.q.z - P.z))[min(n - 1, 1 + random() * 4 | 0)]; if (b) { this.hush = 14; W.talk.tell(b.q, pick(HUSH)); W.log.push(['roxy', 'hush']); } }
  }

  // ---------- the player's chair
  get seat() { return this.on?.sat ? this.on.v : null; }
  // from the end of its row, or right before it
  near() { const s = this.open, W = this.W; if (!s || this.on || W.drive || !this.B || this.B.isDead(s.i)) return false; const P = W.player.p, l = this.B.local(P), d = hypot(s.x - P.x, s.z - P.z); return abs(P.y - s.y) < .8 && (d < 1.4 || abs(l[0]) > 2.5 && abs(l[0]) < 4.3 && abs(l[2] - s.lz + .5) < 1.1); }
  uses(c) { if (!this.near()) return; const s = this.open, P = this.W.player.p, dx = s.x - P.x, dz = s.z - P.z, k = min(1, 1.3 / (hypot(dx, dz) || 1)); c({ x: P.x + dx * k, y: s.y + .9, z: P.z + dz * k }, 'Take your seat', () => this.sit(), .8); }
  // whoever sits at the end of the row is in the line of sight: looking at the free chair past them means the chair
  past() { if (!this.near()) return null; const W = this.W, s = this.open, P = W.player.p; return abs(wrap(atan2(-(s.x - P.x), -(s.z - P.z)) - P.yaw)) < .3 ? { label: 'Take your seat', act: () => this.sit() } : null; }
  sit() {
    const W = this.W, P = W.player, s = this.open, l = this.B.local(P.p); if (!s || this.on) return; const side = l[0] < s.lx ? -1 : 1, g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; g.updateMatrixWorld(); this.scene.add(g);
    // along the row, before everybody's knees, and down
    const w = (x, z) => { const q = this.B.world([x, 0, z]); return [q.x, q.z]; }, f = .52, z = s.lz - f, row = abs(l[0]) > 2.5 ? [w(l[0], z)] : [], down = [s.x + s.dx * .06, s.z + s.dz * .06];
    this.on = { t: 0, sat: 0, v: { chair: 1, group: g, yaw: s.yaw, seat: [0, 0, .02, 0, TOP + .09, 0, .46] }, way: [[P.p.x, P.p.z, P.eye], ...row.map(p => [...p, 1.6]), [...w(s.lx, z), 1.55], [...down, EYE]], out: [[...down, EYE], [...w(s.lx, z), 1.55], [...w(side * AISLE, z), 1.66]], y: P.p.y, up: 0 };
    W.sfx.play('cloth', { v: 1.5 }); W.log.push(['roxy', 'sit']);
  }
  off() { const r = this.on; if (!r || r.up || !r.sat) return; r.up = 1; r.sat = 0; r.t = 0; r.way = r.out; this.W.sfx.play('settle_fabric', { v: 1 }); }
  gone() { const r = this.on; if (!r) return; this.on = null; this.scene.remove(r.v.group); }
  step(dt) {
    const r = this.on; if (!r) return false; const W = this.W, P = W.player, I = W.in, s = this.open; if (W.drive || !s || r.was && hypot(P.p.x - r.was[0], P.p.z - r.was[1]) > 1) { this.gone(); return false; } P.pp.copy(P.p);
    if (r.sat) { if (hypot(I.mx || 0, I.my || 0) > .4 || I.jump || this.B.isDead(s.i)) this.off(); }
    else {
      const L = r.way; let len = 0; const D = L.slice(1).map((b, i) => max(.35, hypot(b[0] - L[i][0], b[1] - L[i][1]))); for (const d of D) len += d; r.t += dt * 2.3; let t = r.t, i = 0; while (i < D.length - 1 && t > D[i]) t -= D[i++]; const u = cl(t / D[i]), k = u * u * (3 - 2 * u), a = L[i], b = L[i + 1];
      P.p.set(a[0] + (b[0] - a[0]) * u, r.up || !s ? r.y : r.y + (s.y - r.y) * cl(r.t / len), a[1] + (b[1] - a[1]) * u); P.eye = a[2] + (b[2] - a[2]) * k; if (!r.up) P.yaw += wrap(s.yaw - P.yaw) * min(1, dt * 3.2);
      if (r.t >= len) { if (r.up) { P.eye = 1.66; P.v.set(0, 0, 0); P.body.setTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }, true); this.gone(); return true; } r.sat = 1; W.sfx.play('settle_fabric', { v: 1.4 }); const n = this.list.filter(o => o.q.state === 'sit' && !(o.q.fear > 0) && hypot(o.s.x - s.x, o.s.z - s.z) < .7)[0]; if (n) W.talk.tell(n.q, pick(SAT)); if (!this.said) { this.said = 1; W.ui.toast('Walk to get up', 2600); } }
    }
    r.was = [P.p.x, P.p.z]; P.v.set(0, 0, 0); P.sp = 0; P.gr = true; P.air = 0; P.swim = false; P.noise = 0; P.body.setNextKinematicTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }); return true;
  }
}

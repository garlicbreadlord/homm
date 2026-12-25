// Customers: a shop with chairs has somebody sitting in it while the player is close. They are met like anybody in town, only that they
// stay where they are, and what they say first is about the place.
//   W.guests = new Guests(W)   update(dt)   list: [{q, B, L, g}]   seats(B): where one can sit, {x, y, z, yaw, g}
import * as THREE from 'three';
const { hypot, atan2, sin, cos, min, random } = Math, V3 = THREE.Vector3, NEAR = 30, FAR = 40, pick = a => a[random() * a.length | 0];
const SAY = {
  diner: ['The burger is good. The burger is always good. That is what worries me.', 'I order the soup every day. One day there will be soup.', 'Sit down, sit down! The jukebox only knows four songs, but they are good ones.'],
  cafe: ['I have been writing the same letter since breakfast.', 'They make a face in the foam if you are nice. I got a frown.', 'Second cup. Do not tell my doctor.'],
  bar: ['I am not here. If anybody asks.', 'One more and then I go home. I said that an hour ago.', 'The piano is out of tune. So is the one who plays it. That is me.'],
  library: ['Shh. I am at the good part.', 'This book is due back in 1974. I am a slow reader.', 'Somebody has written notes in this one. They are very rude about the author.'],
  bakery: ['I came for one roll. That was four rolls ago.', 'Smell that? I moved here for that smell.'],
  barber: ['I am next. After that you are next. That is how it works.', 'I only want a little off the sides. I have only got sides.'],
  clinic: ['It only hurts when I laugh. So please do not be funny.', 'I have been waiting since Tuesday. It is quite nice here, really.', 'They called my name twice. I pretended to be somebody else.'],
  pharmacy: ['I am waiting for my drops. The drops are waiting for the truck.', 'Do not sneeze in here. They charge you.'],
  police: ['I am reporting a stolen ladder. Again.', 'I came to confess, but there is a queue.'],
};

export class Guests {
  constructor(W) { this.W = W; this.list = []; this.t = 0; }
  get most() { return this.W.q.dim ? 1 : 3; }
  // Every whole chair and booth: the seat, and the way its back is not
  seats(B) {
    const out = []; for (const g in B.grp) {
      const I = B.grp[g], k = B.ps[I[0]].fk; if (k !== 'chair' && k !== 'booth' || I.some(i => B.isDead(i))) continue; const P = I.map(i => B.ps[i]), s = P.find(p => p.k === 'box' && p.s[0] > .4 && p.s[2] > .38 && p.p[1] < 2 && p.s[1] < .2); if (!s) continue;
      let bx = 0, bz = 0, n = 0; for (const p of P) if (p.p[1] - s.p[1] > .12 && p !== s) { bx += p.p[0]; bz += p.p[2]; n++; } if (!n) continue; const a = B.world(s.p), b = B.world([bx / n, s.p[1], bz / n]), l = hypot(a.x - b.x, a.z - b.z); if (l < .03) continue;
      const dx = (a.x - b.x) / l, dz = (a.z - b.z) / l; out.push({ x: a.x + dx * .47, y: a.y + s.s[1] / 2 - .46, z: a.z + dz * .47, yaw: atan2(-dx, -dz), g, i: I[0] });
    } return out;
  }
  // nothing where the chest and the head would be
  free(s) { const W = this.W, d = new V3(-sin(s.yaw), 0, -cos(s.yaw)), o = new V3(); for (const y of [.95, 1.2]) { o.set(s.x - d.x * .45, s.y + y, s.z - d.z * .45); const h = W.phys.ray(o, d, .42, null); if (h) return false; } return !W.people.list.some(q => hypot(q.x - s.x, q.z - s.z) < .7); }
  // how high the table is where the wrists would lie, or 0: no table, or something stands there
  table(s) { const W = this.W, d = new V3(0, -1, 0), o = new V3(), c = cos(s.yaw), n = sin(s.yaw); let y = 9, t = 0; for (const x of [-.14, .14]) for (const z of [.25, .13]) { o.set(s.x + x * c + z * n, s.y + 1.05, s.z - x * n + z * c); const h = W.phys.ray(o, d, .5, null); if (!h) return 0; y = min(y, h.p.y); t = Math.max(t, h.p.y); } return t - y > .05 ? 0 : t - s.y; }
  bring(L, B) {
    const W = this.W, S = this.seats(B); let n = 0; for (let k = 0; k < 24 && S.length && n < this.most; k++) {
      const s = S.splice(random() * S.length | 0, 1)[0]; if (!this.free(s)) continue; const q = W.people.spawn(s.x, s.z, { still: 1, y: s.y, yaw: s.yaw, sex: random() < .5 ? 'woman' : 'man' }); if (!q) return; if (q.L.bits & 16) { W.people.remove(q); S.push(s); continue; } // skirts do not fold well
      Object.assign(q, { y0: s.y, y: s.y, fy: s.y, brave: 1, guest: 1, state: 'sit', sy: s.yaw, sx: s.x, sz: s.z, till: 1e9, gf: () => s.y }); q.anim.table = this.table(s); q.about = pick(SAY[L.l.plan]); q.pose.sit = 1; W.people.place(q); this.list.push({ q, B, L, s }); n++;
    }
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .5; const W = this.W, P = W.drive ? W.drive.pos : W.player.p, off = W.story?.on || W.realm?.on || W.flat?.on || W.royale?.on || !W.people?.on || W.people.max === 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i], q = o.q; if (q.gone || q.hp <= 0) { q.mine = false; this.list.splice(i, 1); this.had = o.L; continue; }
      if (off || o.L.B !== o.B || o.B.inner !== 2 || hypot(o.L.x - P.x, o.L.z - P.z) > FAR) { W.people.remove(q); this.list.splice(i, 1); this.had = null; } else if (q.state === 'sit' && o.B.isDead(o.s.i)) { q.state = 'stand'; q.guest = 0; } else if (q.state === 'sit' && q.anim.table) q.anim.table = this.table(o.s); // the chair is gone, or the table
    }
    // the nearest shop has them, and not the first one
    if (off) return; const now = this.list[0]?.L; let b = null, bd = now ? min(NEAR, hypot(now.x - P.x, now.z - P.z) - 6) : NEAR;
    for (const B of W.near || []) { const L = B.L, S = W.shops?.constructor.ALL[L?.l.plan]; if (!S || !SAY[L.l.plan] || B.inner !== 2 || L === this.had || L === now || !W.shops.open(S)) continue; const d = hypot(L.x - P.x, L.z - P.z); if (d < bd) { bd = d; b = B; } } if (!b || this.list.some(o => W.talk?.q === o.q || o.q.rag)) return; while (this.list.length) W.people.remove(this.list.pop().q); this.bring(b.L, b);
  }
}

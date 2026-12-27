// People who stand at a post of their own: the watch at a castle gate, on its walls. A map lists them (SPEC.posts: {x, z, y, yaw, costume});
// each is there while the player is near and nothing else is going on. Whoever is knocked down is not replaced for a while.
//   W.posts = new Posts(W)   update(dt)   n: how many are out
import { SPEC, MAP_ID } from './maps/index.js';
const { hypot, sin, cos, atan2, min, random } = Math, NEAR = 75, FAR = 95;
const SAY = SPEC?.era === 'japan' ? ['Keep to the road. It is the only thing here that does.', 'The keep is open. Mind your head on the third stair.', 'If you see a man all in black: you did not see him.', 'The blossoms fall for ten days. I have swept for nine.', 'Do not go to the tomb. Or go, and run well.'] : ['Move along.', 'The gate is open until dusk.', 'Nothing to see up here but the view.', 'I have been standing here since sunrise. My feet say longer.', 'Halt! No, go on. I just like saying it.'];
// Hollow Pine: travellers on the platforms of the three stations [height, way they look, places]
const PLATFORMS = MAP_ID !== 'town' ? [] : [
  [11.256, 0, [[23.9, -721.2], [27.4, -720.6], [43.4, -721.1], [46.6, -720.1], [57.9, -721.2], [61.3, -720.4], [75.4, -721.1], [82.9, -720.7]]],
  [6.242, -1.571, [[721.2, 40.4], [720.6, 43.9], [721.1, 59.9], [720.1, 63.1], [721.2, 74.4], [720.4, 77.8], [721.1, 91.9], [720.7, 99.4]]],
  [10.082, 3.142, [[25.4, 721.2], [21.9, 720.6], [5.9, 721.1], [2.7, 720.1], [-8.6, 721.2], [-12.0, 720.4], [-26.1, 721.1], [-33.6, 720.7]]]].flatMap(([y, yaw, L]) => L.map(([x, z]) => ({ x, z, y, yaw: yaw + (random() - .5) * 1.1, rail: 1 })));
const WAIT = ['Next one is due any minute. It has been due any minute for a while.', 'Stand back when it comes in. It does not look out for anybody.', 'I only came to watch the trains.', 'You can ride right round the town and get off where you got on. I do it on Sundays.', 'My sister is on this one. Or the next.', 'If you miss it, wait. It goes in a ring.'];
export class Posts {
  constructor(W) { this.W = W; this.t = 1; this.n = 0; this.list = [...(SPEC?.posts?.() || []), ...PLATFORMS].map(p => ({ ...p, q: null, wait: 0 })); }
  get most() { const q = this.W.q, k = (SPEC?.postsMost || 10) / 10; return Math.round((q.low || q.lite ? 4 : q.dim ? 6 : 10) * k); }
  update(dt) {
    const W = this.W; if (!this.list.length) return;
    for (const p of this.list) if (p.q) this.tend(p, dt);
    if ((this.t -= dt) > 0) return; this.t = .5;
    const P = W.drive ? W.drive.pos : W.player.p, off = W.story?.on || W.realm?.on || W.royale?.on || W.flat?.on || !W.people?.on || W.people.max === 0;
    for (const p of this.list) { p.d = hypot(p.x - P.x, p.z - P.z); const q = p.q; if (!q) continue; if (q.hp <= 0) { p.wait = W.t + 240; p.q = null; q.mine = false; } else if (q.gone) p.q = null; else if (off || p.d > FAR) { W.people.remove(q); p.q = null; } }
    this.n = this.list.filter(p => p.q).length; if (off || this.n >= this.most) return;
    const p = this.list.filter(p => !p.q && p.d < NEAR && p.wait < W.t && !(p.rail && W.time === 'night')).sort((a, b) => a.d - b.d)[0]; if (!p) return;
    const q = W.people.spawn(p.x, p.z, { still: 1, mine: 1, y: p.y, yaw: p.yaw, costume: p.costume, ...(p.wizard ? { wizard: 1 } : {}) }); if (!q) return;
    Object.assign(q, { brave: 1, post: p, asked: 1, about: p.clay ? '' : p.say || (p.rail ? WAIT : SAY)[random() * 5.99 % (p.rail ? 6 : SAY.length) | 0] }); if (p.y != null) Object.assign(q, { y0: p.y, y: p.y, fy: p.y, gf: () => p.y }); W.people.place(q); p.q = q; this.n++;
  }
  // back to the post after a shove
  tend(p, dt) {
    const q = p.q; if (q.gone || q.rag || q.hp <= 0 || q.fear > 0 || q.duck > 0 || q.state !== 'stand') return; const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz);
    if (d > .06) { const k = min(1, dt * .9 / d); q.x += dx * k; q.z += dz * k; } else q.yaw += atan2(sin(p.yaw - q.yaw), cos(p.yaw - q.yaw)) * min(1, dt * 3);
  }
}

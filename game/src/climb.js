// Climbing. Space in front of something up to a good two metres high goes over it, or up on it: fences, walls, cars, crates, porch roofs,
// and in through windows. Glass that is still in the frame breaks on the way. In the air it catches what a jump just reaches.
//   W.climb = new Climb(W, {hit, floor})   step(dt): moves the player while it lasts (true when it did)   look(): what could be climbed from here
//   on: {t, T, h, ...} while it lasts, k: how far along, 0..1, for the hands (viewmodel.js)
import * as THREE from 'three';
const { hypot, sin, cos, min, max, abs, PI } = Math, V3 = THREE.Vector3, O = new V3(), D = new V3(), DOWN = new V3(0, -1, 0), ease = x => x * x * (3 - 2 * x), cl = (x, a = 0, b = 1) => min(b, max(a, x));
const LOW = .55, HIGH = 2.15, NEAR = .62, BODY = 1.42; // what a step takes care of; as high as one can reach; how close; how tall the player is, a little bent

export class Climb {
  constructor(W, api) { this.W = W; this.api = api; this.on = null; this.held = 0; this.glass = []; }
  get k() { return this.on ? cl(this.on.t / this.on.T) : 0; }
  // a level look ahead; panes do not count, but are remembered
  free(y, dx, dz, len, keep) {
    const P = this.W.player.p; O.set(P.x, y, P.z); D.set(dx, 0, dz); let h = this.W.phys.ray(O, D, len, null), n = 0; while (h && this.pane(h.e) && n++ < 3) { if (keep && !this.glass.some(g => g.h.e === h.e)) this.glass.push({ h, d: D.clone() }); const t = h.t; h = this.W.phys.ray(O, D, len, h.e); if (h && h.t < t) break; } return h;
  }
  pane(e) { return !!(e?.p && (e.p.g || e.p.snd === 'glass')); }
  solid(e) { return e && !e.dead && !/^(person|creature|limb|nade|ball|desert)$/.test(e.t) && !(e.t === 'car' && e.v?.body3 && hypot(e.v.body3.linvel().x, e.v.body3.linvel().z) > 2) && !(e.t === 'debris' && (e.size || 0) < .4); }
  // {h: how high the edge is above the feet, to: where one ends up, over: whether that is the ground on the other side}
  look() {
    const W = this.W, P = W.player, p = P.p, dx = -sin(P.yaw), dz = -cos(P.yaw); this.glass.length = 0; let first = null, top = 0;
    for (let y = .35; y < HIGH + .1; y += .15) { const h = this.free(p.y + y, dx, dz, NEAR + .3); if (h && h.t < NEAR + (first ? .25 : 0) && this.solid(h.e)) { if (!first || h.t < first.t) first = h; top = y; } else if (h && !this.solid(h.e)) return null; else if (top) break; }
    if (!first || top < LOW - .15 || top > HIGH - .05 || abs(first.n.y) > .5) return null;
    // the edge itself, from above, and what lies behind it
    const t = first.t, down = (d, y, len) => { O.set(p.x + dx * d, p.y + y, p.z + dz * d); return W.phys.ray(O, DOWN, len, null); }; let edge = 0; for (const d of [t + .02, t + .06, t + .14, t + .25]) { const h = down(d, top + .32, .45); if (h && h.n.y > .4 && !this.pane(h.e)) edge = max(edge, h.p.y - p.y); } if (!edge) edge = top + .1; if (edge < LOW || edge > HIGH) return null;
    this.glass.length = 0; for (const y of [.12, .5, .95]) { const h = this.free(p.y + edge + y, dx, dz, t + .95, 1); if (h && h.t < t + .75) return null; } // room to get through
    O.set(p.x, p.y + 1.2, p.z); const over = W.phys.ray(O, new V3(0, 1, 0), max(.1, edge + .5), null); if (over && over.t < edge - .2) return null; // nothing right above the head
    let to = null, flat = 0; for (const d of [t + .42, t + .62, t + .85]) { const h = down(d, edge + .5, 4.2); if (!h) continue; const y = h.p.y - p.y; if (h.n.y < .6 || !this.stand(h.p)) continue; to = { x: h.p.x, y: h.p.y + .03, z: h.p.z }; flat = y > edge - .35; if (flat || d > t + .5) break; } if (!to) return null;
    return { h: edge, t, to, over: !flat, e: first.e, n: first.n, at: first.p.clone(), dx, dz, glass: this.glass.slice() };
  }
  // room for a bent body where one ends up: nothing between the knees and the neck
  stand(q) { const W = this.W; for (const y of [.55, 1.05]) for (const a of [0, PI / 2, PI, PI * 1.5]) { O.set(q.x, q.y + y, q.z); D.set(cos(a), 0, sin(a)); const h = W.phys.ray(O, D, .26, null); if (h && !this.pane(h.e)) return false; } O.set(q.x, q.y + .3, q.z); const h = W.phys.ray(O, new V3(0, 1, 0), BODY - .3, null); return !h || this.pane(h.e); }

  step(dt) {
    const W = this.W, P = W.player, I = W.in, o = this.on; if (!o) {
      const go = I.jump && I.my > .2 && !this.held; if (!I.jump) this.held = 0; this.wait = max(0, (this.wait || 0) - dt); if (!go || this.wait > 0 || P.swim && P.wet > 1.6 || W.shade?.slip || W.drive || P.hp <= 0 || W.royale?.down || W.creative?.fly) return false;
      this.wait = .08; const q = this.look(); if (!q || W.hop && !W.hop.into(q.n)) return false; this.begin(q); return true;
    }
    o.t += dt; const k = cl(o.t / o.T), up = ease(cl(k / o.u)), on = ease(cl((k - o.u * .62) / (1 - o.u * .62))), a = o.from, b = o.to, top = a.y + o.h + .06; P.pp.copy(P.p);
    // first up along the edge, then across, and down on the other side when there is one
    P.p.x = a.x + (b.x - a.x) * on; P.p.z = a.z + (b.z - a.z) * on; P.p.y = o.over ? k < .72 ? a.y + (top - a.y) * up : top + (max(b.y, top - .75) - top) * ease((k - .72) / .28) : a.y + (b.y - a.y) * up;
    if (!o.cut && on > .12) { o.cut = 1; for (const g of o.glass) if (!g.h.e.dead) this.api.hit(g.h, g.d); }
    P.eye += (.78 + 1.1 * max(0, abs(k - .5) - .2) - P.eye) * min(1, dt * 11); /* one goes over low, with the chest to the edge */ P.v.set(0, 0, 0); P.sp = 0; P.gr = false; P.air = 0; P.noise = max(P.noise, .45); P.body.setNextKinematicTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z });
    if (k >= 1) { this.on = null; this.wait = .15; P.gr = !o.over; const f = o.over ? 2.2 : 1.2; P.v.set(o.dx * f, o.over ? -.6 : 0, o.dz * f); if (!o.over) W.sfx.step?.(this.api.floor(), { land: .15 }); W.log.push(['climbed', o.over ? 'over' : 'up', +o.h.toFixed(2)]); }
    return true;
  }
  begin(q) {
    const W = this.W, P = W.player; this.on = { ...q, from: P.p.clone(), t: 0, T: .34 + q.h * .2 + (q.over ? .16 : 0), u: .55 }; this.held = 1; P.jl = 1; P.dip = 0; W.reload = 0; W.rtk = null; W.trig = 0;
    W.sfx.play('cloth', { v: 1.2 }); W.bump(q.e, q.at, 2.2); if (q.h > 1.3) W.sfx.play('jump', { v: .7 }); W.log.push(['climb', q.e.t]);
  }
}

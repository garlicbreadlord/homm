// Battle royale: roofs. Whoever hunts somebody on a roof comes up the fire escape after them, and now and then one with a rifle goes up to look down.
//   royale.heights = new Heights(royale)
//   perch          the lot the player stands on top of, or null
//   hid(a, b)      is there a building between two people? {x, y, z} at their feet. Unlike people.wall it knows about heights
//   send(f, L)     go to the foot of that building and up; false when there is no way up
//   step(f, dt)    on the way up or down: true while it lasts        move(f, dt)  on the roof: goes where f.q.led says
//   place(f, o)    where to stand on the roof to see o               down(f)  back to the street      drop(f)  forget it, back on the ground
// Only walk-ups have a way (urban.js): the stairs of the fire escape, the door of the top floor, the last flight inside, the hut on the roof.
import { TOWN, lotAt } from './town.js';

const { hypot, min, max, abs, sin, cos, atan2, random, ceil } = Math, R = (a, b) => a + random() * (b - a), EYE = 1.55;

export class Heights {
  constructor(Y) { this.Y = Y; this.W = Y.W; this.perch = null; this.ways = new WeakMap(); }
  site(l) { this.by ||= new Map(this.W.stream.lots.map(L => [L.l, L])); return this.by.get(l); }
  update() { const W = this.W, P = W.player.p, l = !W.drive && !W.inB && lotAt(P.x, P.z, .3); this.perch = l && P.y > W.people.floor(P.x, P.z) + 2.4 ? this.site(l) : null; }

  hid(a, b) {
    const d = hypot(b.x - a.x, b.z - a.z), n = min(60, ceil(d / 1.6)); for (let i = 1; i < n; i++) {
      const k = i / n, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, l = lotAt(x, z, -.3); if (!l) continue; const y = a.y + (b.y - a.y) * k + EYE, L = this.site(l); if (!L) return true;
      // the building somebody stands on ends at their feet, but for the wall round the roof; any other is as high as it is
      const own = p => p.y > L.y + 2.4 && lotAt(p.x, p.z, .3) === l, up = own(a) ? a.y : own(b) ? b.y : null; /* close to the edge one leans over that wall */ if (y < (up == null ? L.y + L.h : up + (lotAt(x, z, -1.9) === l ? .9 : -3))) return true;
    } return false;
  }

  // the way up as a line of points, from the yard to the roof, in the building's own frame first
  way(L) {
    const B = L?.B; if (!B?.ready || !/^wu_/.test(L.plan)) return null; let w = this.ways.get(B); if (w !== undefined) return w;
    const S = B.ramps.filter(r => abs(r.s.r?.[0] || 0) > .5 && r.s.s[2] > 4).map(r => r.s).sort((a, b) => a.p[1] - b.p[1]), F = B.ramps.filter(r => abs(r.s.r?.[2] || 0) > .5 && r.s.s[0] > 4).map(r => r.s).sort((a, b) => a.p[1] - b.p[1]);
    if (S.length < 2 || F.length !== S.length - 1) { this.ways.set(B, null); return null; }
    const H = S[1].p[1] - S[0].p[1], n = S.length, y = i => S[0].p[1] + .05 - H / 2 + H * i, w2 = B.box[0] - .2, d = B.box[2] - .2, sx = S[0].p[0], o = sx < 0 ? 1 : -1, dir = F[0].r[2] > 0 ? 1 : -1, run = 2.25, x0 = F[0].p[0] - dir * run, x1 = F[0].p[0] + dir * run, zo = F[0].p[2], zw = -d - .46, P = [], add = (x, yy, z) => P.push([x, yy, z]);
    add(x0 - dir * .9, null, zo - 2.2); add(x0 - dir * .7, null, zo);
    for (let i = 0; i < n - 1; i++) { add(x0, i ? y(i) : null, zo); add(x1, y(i + 1), zo); add(x1 + dir * .45, y(i + 1), zo); add(x1 + dir * .45, y(i + 1), zw); if (i < n - 2) { add(x0 - dir * .35, y(i + 1), zw); add(x0 - dir * .35, y(i + 1), zo); } }
    const q = S[n - 1], lz = q.p[2] + cos(q.r[0]) * q.s[2] / 2, hz = q.p[2] - cos(q.r[0]) * q.s[2] / 2, a = y(n - 1), t = y(n) + .06, ox = sx + o * 1.25, dz = 1.9 - 1.07;
    add(x0 + dir * .1, a, zw); add(x0 + dir * .1, a, -d + 1); add(ox, a, -d + 1.5); add(ox, a, lz + .5); add(sx, a, lz + .5); add(sx, a, lz); add(sx, t, hz); add(sx, t, hz - .5); add(ox, t, hz - .5); add(ox, t, dz); add(sx + o * 2.9, t, dz);
    const W = P.map(([x, yy, z]) => { const v = B.world([x, yy ?? 0, z]); if (yy == null) v.y = this.W.people.floor(v.x, v.z); return { x: v.x, y: v.y, z: v.z }; }); // open roof beside the hut: that far in x and z
    const e = [sx + o * 3, o * (w2 - .7)]; w = { P: W, y: W[W.length - 1].y, x: [min(...e), max(...e)], z: [-d + .7, d - .7], foot: W[0] }; this.ways.set(B, w); return w;
  }
  crowd(L) { let n = 0; for (const f of this.Y.all) if (!f.dead && (f.up?.L === L || f.climb === L)) n++; return n; }
  send(f, L) { if (!f.q || f.up || !this.way(L) || this.crowd(L) > 2) return false; f.climb = L; f.tries = 0; f.goal = null; f.path = null; f.rest = 0; return true; }
  // somewhere worth going up to, for one with a gun that reaches
  look(f) {
    const Z = this.Y.next; if (f.rank < 4 || !f.q || random() > .7) return false; let b = null, bd = 45; for (const l of this.W.stream.lots) { if (!l.B?.ready || !/^wu_/.test(l.plan)) continue; const d = hypot(l.x - f.x, l.z - f.z); if (d < bd && hypot(l.x - Z.x, l.z - Z.z) < Z.r * .8 && !this.crowd(l)) { bd = d; b = l; } } return !!b && this.send(f, b);
  }
  // on the ground, on the way to the foot of it: true while this decides where they go
  toFoot(f, l, dt) {
    const L = f.climb, w = this.way(L), q = f.q; if (!w) { f.climb = null; return false; } const d = hypot(w.foot.x - q.x, w.foot.z - q.z);
    if (d < 1.6) { f.climb = null; f.path = null; f.up = { L, w, i: 1, go: 1, till: 0 }; q.pup = { x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: 0 }; return true; }
    if (d < 9 && !lotAt((w.foot.x + q.x) / 2, (w.foot.z + q.z) / 2, .2)) { l.x = w.foot.x; l.z = w.foot.z; l.v = 4; l.yaw = null; f.gt = (f.gt || 0) + dt; if (f.gt > 6) { f.gt = 0; f.climb = null; } return true; }
    if (!f.path?.length) { if (f.tries++ > 2) { f.climb = null; return false; } this.Y.cut(f, w.foot.x, w.foot.z); if (!f.path?.length) f.climb = null; } return false;
  }

  // up or down, point by point
  step(f, dt) {
    const u = f.up, q = f.q, p = q.pup, W = this.W; if (!u?.go || !p) return false; if (!u.L.B?.ready || this.way(u.L) !== u.w) { this.drop(f); return false; }
    let go = dt * (f.hunt > this.Y.t || this.Y.shrink ? 3 : 2.2), to = null; while (go > 0) { to = u.w.P[u.i]; if (!to) break; const dx = to.x - p.x, dy = to.y - p.y, dz = to.z - p.z, d = hypot(dx, dy, dz); if (d > go) { p.x += dx / d * go; p.y += dy / d * go; p.z += dz / d * go; break; } p.x = to.x; p.y = to.y; p.z = to.z; go -= d; u.i += u.go; }
    if (!to) { if (u.go > 0) { u.go = 0; u.i = u.w.P.length - 1; u.till = this.Y.t + R(45, 100); q.led.x = p.x; q.led.z = p.z; q.led.v = 0; const g = this.Y.loot.find(l => abs(l.y - p.y) < .6 && this.on(u, l) && this.Y.wants(f, l)); if (g) { f.goal = g; f.gt = 0; } } else this.drop(f); return true; }
    p.v = 2.6; const a = atan2(-(to.x - p.x), -(to.z - p.z)), s = atan2(sin(a - p.yaw), cos(a - p.yaw)); if (hypot(to.x - p.x, to.z - p.z) > .05) p.yaw += s * min(1, dt * 9);
    if ((u.look = (u.look || 0) - dt) < 0) { u.look = .15; for (const D of u.L.B.doors) if (!D.dead && !D.to && abs(D.wp[1] - p.y) < 1 && hypot(D.wc().x - p.x, D.wp[2] - p.z) < 1.5) W.setDoor(D, 1); this.steps(f, p); }
    return true;
  }
  steps(f, p) { const u = f.up; if ((u.foot = (u.foot || 0) + 1) % 3 === 0) this.W.sfxRaw.play('step_metal', { p: [p.x, p.y, p.z], v: .7 }); }
  on(u, p) { const c = u.L.B.local(p), w = u.w; return c[0] > w.x[0] - .3 && c[0] < w.x[1] + .3 && c[2] > w.z[0] - .3 && c[2] < w.z[1] + .3; }
  // on the roof: the led body of people.js would walk off through the wall, so it is carried
  move(f, dt) {
    const u = f.up, q = f.q, p = q?.pup, l = q?.led, Y = this.Y; if (!u || u.go || !p) return; const B = u.L.B; if (!B) { this.drop(f); return; }
    if ((u.chk = (u.chk || 0) - dt) < 0) { u.chk = .5; if (!this.W.phys.ray({ x: p.x, y: p.y + .6, z: p.z }, { x: 0, y: -1, z: 0 }, 1.6, q)) { this.drop(f, 1); q.fall({ x: 0, y: -1, z: 0 }, null, null, 0, { tone: .5 }); return; } }
    const c = B.local({ x: l.x, y: p.y, z: l.z }), w = u.w, v = B.world([min(w.x[1], max(w.x[0], c[0])), 0, min(w.z[1], max(w.z[0], c[2]))]), dx = v.x - p.x, dz = v.z - p.z, d = hypot(dx, dz), s = min(l.v || 0, d / max(dt, .001)); p.y = w.y; if (d > .05 && s > 0) { p.x += dx / d * s * dt; p.z += dz / d * s * dt; } else if (d <= .05) l.v = 0; p.v = d > .05 ? s : 0;
    const a = l.yaw ?? (d > .1 ? atan2(-dx, -dz) : p.yaw); p.yaw += atan2(sin(a - p.yaw), cos(a - p.yaw)) * min(1, dt * 7);
    const Z = Y.next; if (!f.foe && Y.t > u.till || Y.shrink && hypot(p.x - Z.x, p.z - Z.z) > Z.r - 3) this.down(f);
    else if (!f.foe && !f.goal && (u.walk = (u.walk || 0) - dt) < 0) { u.walk = R(4, 9); this.place(f, null); l.v = 1.5; l.yaw = null; }
    else if (!f.foe && !f.goal && d < .1) { const m = B.world([0, 0, 0]); l.yaw = atan2(-(p.x - m.x), -(p.z - m.z)) + sin(this.W.t * .5 + f.i) * .5; } // looks out over the street
  }
  // near the edge, where the wall round the roof does not hide the street
  place(f, o) {
    const u = f.up, l = f.q.led, w = u.w, B = u.L.B; let b = null, bs = -1e9; for (let i = 0; i < 10; i++) {
      const k = random(), e = random() * 4 | 0, x = e < 2 ? w.x[0] + (w.x[1] - w.x[0]) * k : w.x[e - 2], z = e < 2 ? w.z[e] : w.z[0] + (w.z[1] - w.z[0]) * k; if (e > 1 && abs(w.x[e - 2]) < min(...w.x.map(abs)) + .01) continue; /* the side of the hut */ const v = B.world([x, 0, z]), c = { x: v.x, y: w.y, z: v.z }, s = random() - hypot(v.x - f.x, v.z - f.z) * .08 + (o && !this.hid(c, o) ? 4 : 0); if (s > bs) { bs = s; b = v; }
    } if (b) { l.x = b.x; l.z = b.z; }
  }
  down(f) { const u = f.up; if (!u || u.go) return; u.go = -1; u.i = u.w.P.length - 1; f.goal = null; }
  drop(f, stay) { const u = f.up, q = f.q; f.up = null; f.climb = null; f.node = null; f.path = null; if (!q) { if (u) { f.x = u.w.foot.x; f.z = u.w.foot.z; } return; } q.pup = null; q.y0 = null; q.state = 'led'; if (!stay && u && q.y > this.W.people.floor(q.x, q.z) + 1) { q.x = u.w.foot.x; q.z = u.w.foot.z; } }
  // knocked over up there: they get up where they lie, unless they went over the edge
  floored(f) { const u = f.up, q = f.q; if (!u) return; q.pup = null; if (q.pos.y < (u.go ? u.w.foot.y : u.w.y) - 1.5) this.drop(f, 1); else if (!q.rag) q.y0 = u.go ? (u.h ??= q.pos.y) : u.w.y; }
  again(f) { const u = f.up, q = f.q; if (!u || q.pup) return; u.h = null; q.pup = { x: q.x, y: q.y0 ?? q.y, z: q.z, yaw: q.yaw, v: 0 }; q.y0 = null; q.led.x = q.x; q.led.z = q.z; }
}

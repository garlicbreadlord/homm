// Third person: the player's own body, seen from behind or from the front. The game goes on aiming and reaching from the
// eyes; only the picture is taken from further back. eyes() puts the camera back where the player looks from.
import * as THREE from 'three';
import { seats } from './rider.js';
const V3 = THREE.Vector3, { min, max, sin, cos, atan2, abs, hypot, PI } = Math, wrap = a => atan2(sin(a), cos(a));
const E = new V3(), D = new V3(), R = new V3(), G = new V3(), T = new V3(), S = new V3(), MODES = ['Through your eyes', 'Behind you', 'Facing you'];
export class Third {
  constructor(W, cam, api) { this.W = W; this.cam = cam; this.api = api; this.mode = 0; this.who = 0; this.d = 0; this.side = 0; this.far = 12; this.me = { body: null, item: '', pitch: 0, sw: 0 }; this.p = new V3(); this.q = new THREE.Quaternion(); this.em = new THREE.Matrix4(); this.shown = false; this.yaw = 0; this.n = 0; }
  next() { this.set((this.mode + 1) % 3); }
  set(m) { this.mode = m; this.d = 0; this.W.ui?.toast(MODES[m], 1200); }
  face(i) { this.who = i; if (this.me.body) { this.W.people.remove(this.me.body); this.me.body = null; } }
  // Is the player drawn from outside in this frame?
  get on() { const W = this.W; return this.mode > 0 && W.play && !W.tour && !W.drive && !W.scope?.on && !W.creative?.spec && !!W.people?.crowd; }
  body(dt, a) {
    const W = this.W, P = W.player, M = W.people, m = this.me; if (m.body && (!M.list.includes(m.body) || m.body.rag)) m.body = null;
    const x = P.pp.x + (P.p.x - P.pp.x) * a, z = P.pp.z + (P.p.z - P.pp.z) * a, y = P.ey ?? P.p.y;
    if (!m.body) { const on = M.on, q = M.spawn(P.p.x, P.p.z, { ...this.look, who: this.who, still: 1, yaw: P.yaw, y: P.p.y, tall: 1, plaid: 1 }); M.on = on; if (!q) return null; q.me = 1; this.look = q.L; /* the same clothes every time */ q.net = 'me'; q.pup = { x, y: P.p.y, z, yaw: P.yaw, v: 0 }; m.body = q; this.yaw = P.yaw; }
    // with a tool in the hands the body faces where the player looks, otherwise where it walks
    const q = m.body, u = q.pup, sp = P.sp || 0, vx = P.p.x - P.pp.x, vz = P.p.z - P.pp.z, id = W.item?.id, arm = id && id !== 'hands' || m.sw > 0 || W.in.aim && !W.horses?.on; let to = this.yaw;
    if (arm || this.mode === 2 && sp < .3) to = P.yaw; else if (sp > .4 && hypot(vx, vz) > .002) to = atan2(-vx, -vz); else if (abs(wrap(P.yaw - this.yaw)) > 1.1) to = P.yaw;
    if (W.sled?.on) to = W.sled.on.yaw; const H = W.horses?.seat || W.bikes?.seat; if (H) to = arm ? P.yaw : H.yaw; this.yaw += wrap(to - this.yaw) * (1 - Math.exp(-(arm ? 18 : 10) * dt));
    if (W.net && W.net.swings !== this.n) { this.n = W.net.swings; m.sw = .42; } m.sw = max(0, m.sw - dt);
    u.x = P.p.x; u.y = P.p.y - (P.swim ? 1.1 : 0); u.z = P.p.z; u.yaw = this.yaw; u.v = min(6, sp); u.arm = arm ? 1 : 0; u.gun = id; u.aim = W.in.aim || W.held || W.t < (W.next || 0) + .6 || sp < 3.6 ? 1 : 0; m.rm = W.reload > 0 ? max(m.rm || 0, W.reload) : 0; u.load = m.rm ? 1 - W.reload / m.rm : W.band?.on ? Math.min(1, W.band.t / 2.8) : 0; if (u.load) u.aim = 0; u.pitch = m.pitch = P.pitch; u.sw = m.sw; m.item = id || ''; q.duck = P.crouched || W.in.crouch || W.sled?.on ? .2 : 0; q.hp = 100;
    if (H) { u.car = H; H.look = P.yaw; u.v = 0; q.duck = 0; }
    const seat = W.rail?.sat || W.metro?.sat; if (seat) { u.car = seat; u.turn = 0; u.v = 0; u.yaw = this.yaw = seat.yaw; q.duck = 0; } else if (u.car === this.seat) u.car = null; this.seat = seat;
    if (W.sled?.on) { u.car = W.sled.on; u.turn = (W.sled.on.st || 0) * .5; } const A = W.audience?.seat; if (A) { u.car = A; u.turn = 0; u.v = 0; u.yaw = A.yaw; q.duck = 0; }
    // the body moves with the steps of the game, the picture in between
    const dx = x - q.x, dy = y - (P.swim ? 1.1 : 0) - q.y, dz = z - q.z, B = q.pose.P; if (q.slot >= 0 && abs(dx) < 2 && abs(dz) < 2 && abs(dy) < 2) { for (const p of B) { p.x += dx; p.y += dy; p.z += dz; } q.pose.write(M.crowd.d, q.slot, q.s); }
    W.net?.tool(m); for (const p of B) if (abs(dx) < 2 && abs(dz) < 2 && abs(dy) < 2) { p.x -= dx; p.y -= dy; p.z -= dz; } return q;
  }
  // At the wheel: the body sits in the car, whichever way the camera looks
  sit(v) {
    const W = this.W, M = W.people, m = this.me; if (m.body && (!M.list.includes(m.body) || m.body.rag)) m.body = null; S.fromArray(v.seat).applyMatrix4(v.group.matrixWorld);
    if (!m.body) { const on = M.on, q = M.spawn(S.x, S.z, { ...this.look, who: this.who, still: 1, y: S.y - 1.2, tall: 1, plaid: 1 }); M.on = on; if (!q) return; q.me = 1; this.look = q.L; /* the same clothes every time */ q.net = 'me'; q.pup = { v: 0 }; m.body = q; }
    const q = m.body, u = q.pup, f = D.set(0, 0, -1).applyQuaternion(v.group.quaternion); u.car = v; u.turn = W.views.turn; u.x = S.x; u.y = S.y - 1.2; u.z = S.z; u.yaw = atan2(-f.x, -f.z); u.v = u.arm = 0; q.duck = 0; q.hp = 100; m.item = ''; W.net?.tool(m);
  }
  // After the view through the eyes is made: step back from it
  view(dt, a) {
    const c = this.cam, W = this.W, on = this.shown = this.on; this.p.copy(c.position); this.q.copy(c.quaternion); this.em.copy(c.matrixWorld);
    if (W.drive && W.play && !W.tour && W.people?.crowd && seats(W.drive)) { this.shown = false; this.sit(W.drive); return; } if (this.me.body?.pup) this.me.body.pup.car = null; if (this.me.body?.nohead) { W.people.crowd.cut[this.me.body.slot] = 0; this.me.body.nohead = 0; }
    if (!on && this.mode === 0 && (W.horses?.on && W.horses.seat || W.bikes?.seat) && W.play && !W.tour && !W.scope?.on && W.people?.crowd) { if (this.body(dt, a)) this.me.body.nohead = 1; return; } // through the eyes: one's own legs, hands and the reins
    if (!on || !this.body(dt, a)) { this.shown = false; if (this.me.body) { W.people.remove(this.me.body); this.me.body = null; W.net?.tool(this.me); } return; }
    W.arms.rig.visible = false; W.arms.body.visible = false; const e = c.matrixWorld.elements, front = this.mode === 2, aim = W.in.aim && !front;
    E.copy(c.position); R.set(e[0], e[1], e[2]); D.set(-e[8], -e[9], -e[10]); const h = W.phys.ray(E, D, 45, null), far = max(3.2, h ? h.t : 45); this.far += (far - this.far) * (1 - Math.exp(-(far < this.far ? 14 : 6) * dt));
    const cab = W.rail?.sat?.cab /* whoever drives a train sees it from outside */, L = (cab ? 13 : 0) + (front ? 2.5 : aim ? 1.35 : 2.7) + (W.horses?.on ? aim ? 1.2 : 2.5 : W.bikes?.on ? .9 : 0), s = front ? 0 : aim ? .46 : .5; this.side += (s - this.side) * (1 - Math.exp(-9 * dt)); G.copy(D).multiplyScalar(front ? L : -L).addScaledVector(R, this.side); G.y += cab ? 3.4 : front ? -.1 : aim ? .06 : .16; const len = G.length(), d = cab ? (G.multiplyScalar(1 / len), len) : W.views.free(E, G.multiplyScalar(1 / len), len, P0(W)); this.d = !this.d || d < this.d ? d : this.d + (d - this.d) * (1 - Math.exp(-5 * dt));
    c.position.copy(E).addScaledVector(G, this.d); T.copy(E); if (front) T.y -= .12; else T.addScaledVector(D, this.far); c.up.set(0, 1, 0); if (abs(D.y) < .995) c.lookAt(T); c.position.y = max(c.position.y, W.ter.h(c.position.x, c.position.z) + .2); c.updateMatrixWorld();
    // too close behind a wall to show a body
    this.me.body.slot >= 0 && (this.near = this.d < .75);
    if (this.me.body.slot >= 0) { const b = W.band, k = b?.on ? Math.min(1, Math.max(0, (b.t - .5) / 1.9)) : b?.worn > W.t ? 1 : 0; W.people.crowd.wrap(this.me.body.slot, k); }
  }
  eyes() { if (!this.shown) return; const c = this.cam; c.position.copy(this.p); c.quaternion.copy(this.q); c.updateMatrixWorld(); }
  // run something that looks from the eyes in the middle of a frame
  as(f) { if (!this.shown) return f(); const c = this.cam, p = c.position.clone(), q = c.quaternion.clone(); this.eyes(); try { return f(); } finally { c.position.copy(p); c.quaternion.copy(q); c.updateMatrixWorld(); } }
  muzzle(o, d) { const m = this.me; if (!this.shown || !m.gun || !m.mz) return null; m.gun.updateMatrixWorld(true); return m.gun.localToWorld(new V3(...m.mz)); }
}
const P0 = W => W.player.body;

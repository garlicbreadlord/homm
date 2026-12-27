// A basketball at every hoop. F picks it up, and it is dribbled while its owner walks. A click throws it: who looks at the ring scores,
// who looks past it hits the ring or the board. Whoever stands near has something to say about it.
//   W.ball = new Ball(W, scene, hoops)   update(dt) every step   draw() every picture   uses(c)   throw() true: the click was the ball's
import { saveKey } from './maps/index.js';
import * as THREE from 'three';
import { RAPIER, G } from './physics.js';
const { hypot, sin, cos, min, max, abs, PI, random, sqrt, atan2 } = Math, V3 = THREE.Vector3, v = new V3(), w = new V3(), R = .12, RING = .23, SAVE = saveKey('homm-ball-1'), GRAV = 9.81, LOFT = 52 * PI / 180;
const YES = ['Nice shot!', 'Nothing but net!', 'Do that again!', 'You should go pro.'], NO = ['So close!', 'My turn next.', 'The ring is up there.'];

export class Ball {
  constructor(W, scene, hoops) {
    this.W = W; this.scene = scene; this.row = 0; this.t = 0; this.best = 0; try { this.best = +localStorage.getItem(SAVE) || 0; } catch { /* storage may be blocked */ }
    // the middle of the ring, and the spot in front of it where the ball waits
    this.hoops = hoops.map(h => { const [x, y, z] = h.p, s = sin(h.yaw), c = cos(h.yaw); return { x: x + s * .94, y: y + 3.05, z: z + c * .94, px: x, pz: z, bx: x + s * 3.4 + c * .8, bz: z + c * 3.4 - s * .8 }; });
  }
  make() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#b8571f'; x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 2600; i++) { x.fillStyle = i & 1 ? 'rgba(70,26,6,.22)' : 'rgba(235,150,90,.16)'; x.fillRect(random() * 256, random() * 128, 1.4, 1.4); }
    x.strokeStyle = '#1b1310'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 64); x.lineTo(256, 64); for (const u of [0, 128, 256]) { x.moveTo(u, 0); x.lineTo(u, 128); } for (const u of [64, 192]) { x.moveTo(u - 30, 0); x.quadraticCurveTo(u + 24, 64, u - 30, 128); } x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = this.mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), this.W.patch(new THREE.MeshStandardMaterial({ map: t, roughness: .72 }), {})); m.castShadow = m.receiveShadow = true; m.visible = false; this.scene.add(m);
  }
  put(x, y, z, vel) {
    const W = this.W; this.gone(); this.ent = { t: 'ball', p: null }; const b = this.b = W.phys.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(.06).setAngularDamping(.7).setCcdEnabled(true));
    const c = W.phys.w.createCollider(RAPIER.ColliderDesc.ball(R).setMass(.6).setFriction(.7).setRestitution(.76).setCollisionGroups(((G.DEBRIS << 16) | (G.ALL & ~G.CAR)) >>> 0), b); this.h = c.handle; W.phys.map.set(c.handle, this.ent);
    if (vel) { b.setLinvel(vel, true); b.setAngvel({ x: (random() - .5) * 8, y: 0, z: (random() - .5) * 8 }, true); } this.ov = null; this.oy = y;
  }
  gone() { if (!this.b) return; this.W.phys.map.delete(this.h); this.W.phys.w.removeRigidBody(this.b); this.b = null; }
  get free() { const W = this.W; return !W.story?.on && !W.realm?.on && !W.flat?.on && !W.royale?.on; }
  uses(c) { if (this.b && !this.held) c(this.b.translation(), 'Take the ball', () => this.take(), .3, -.2); }
  take() {
    const W = this.W; this.gone(); this.held = 1; this.ph = 0; W.ui.selectSlot?.(0, true); this.item = W.item; W.sfx.play('ball_bounce', { v: .3 }); W.log.push(['ball', 'take']);
    W.ui.tip?.('ball', [['Click', 'throws the ball. Look right at the ring'], ['F', 'puts it down']]);
  }
  // the ring that the player looks at, if there is one
  aim(o, d) {
    let b = null, bs = .2; for (const h of this.hoops) { const x = h.x - o.x, z = h.z - o.z, D = hypot(x, z); if (D < 1.2 || D > 16) continue; const a = abs(atan2(sin(atan2(x, z) - atan2(d.x, d.z)), cos(atan2(x, z) - atan2(d.x, d.z)))); if (a < bs) { bs = a; b = { h, D }; } } return b;
  }
  throw() {
    if (!this.held) return false; const W = this.W, o = W.cam.getWorldPosition(v), d = W.cam.getWorldDirection(w), at = this.aim(o, d), l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l, x = o.x + dx * .4, y = o.y + .08, z = o.z + dz * .4; let s, up;
    if (at) { // thrown in a high arc that comes down at the ring; looking too high or too low makes it long or short
      const D = max(.6, at.D - .4), H = at.h.y - y, e = max(LOFT, atan2(H, D) + .35), q = 2 * cos(e) ** 2 * (D * Math.tan(e) - H), k = sqrt(GRAV * D * D / max(.05, q)) * (1 + .7 * (Math.asin(max(-1, min(1, d.y))) - atan2(at.h.y - o.y, at.D))); s = k * cos(e); up = k * sin(e) + GRAV / 120; this.from = at.D;
    } else { s = 8.5 * l; up = 8.5 * d.y + 2.6; this.from = 0; }
    this.held = 0; this.put(x, y, z, { x: dx * s, y: up, z: dz * s }); this.b.setLinearDamping(0); this.fly = this.from ? 1 : 0; this.air = 0; W.arms?.swing?.(false); W.sfx.play('whoosh', { v: .2, rate: 1.5 }); W.log.push(['ball', 'throw']); return true;
  }
  push(d, k) { const b = this.b; if (b) b.applyImpulse({ x: d.x * k * .6, y: (max(.1, d.y) + .25) * k * .6, z: d.z * k * .6 }, true); }
  drop() { const P = this.W.player; this.held = 0; this.put(P.p.x - sin(P.yaw) * .5, P.p.y + .9, P.p.z - cos(P.yaw) * .5); }
  update(dt) {
    const W = this.W, P = W.player; if ((this.t -= dt) < 0) {
      this.t = .4; const at = this.b ? this.b.translation() : this.mesh?.position, far = at && hypot(at.x - P.p.x, at.z - P.p.z) > 60; if (this.held && (!this.free || P.hp <= 0)) { this.held = 0; } if ((!this.free || far) && this.b) this.gone(); if (this.free && !this.b && !this.held) { let b = null, bd = 38; for (const h of this.hoops) { const d = hypot(h.x - P.p.x, h.z - P.p.z); if (d < bd) { bd = d; b = h; } } if (b) { if (!this.mesh) this.make(); this.put(b.bx, W.ter.h(b.bx, b.bz) + R + .03, b.bz); } }
      if (this.b && !this.b.isSleeping()) { const p = this.b.translation(); W.stream.solid([{ x: P.p.x, y: P.p.y + 1, z: P.p.z, r: 6 }, { x: p.x, y: p.y, z: p.z, r: 4 }], 30); }
    }
    if (this.held) { if (W.drive || P.swim || W.item !== this.item) this.drop(); return; } const b = this.b; if (!b) return; const p = b.translation(), q = b.linvel(), a = this.ov;
    if (p.y < -60) { this.gone(); return; }
    if (a) { const k = hypot(q.x - a.x, q.y - a.y + GRAV * dt, q.z - a.z); if (k > 1.1) { b.setLinearDamping(.06); W.sfx.play('ball_bounce', { p: [p.x, p.y, p.z], v: min(1, k / 7) }); } } this.ov = { x: q.x, y: q.y, z: q.z };
    if (q.y < 0) for (const h of this.hoops) { // coming down through the height of a ring
      if (this.oy < h.y || p.y > h.y) continue; const d = hypot(p.x - h.x, p.z - h.z); if (d > RING + R) continue; const at = [h.x, h.y, h.z];
      if (d < RING - .05) { if (d > .09) W.sfx.play('rim', { p: at, v: .4 }); b.setLinvel({ x: q.x * .25 + (h.x - p.x) * 2, y: q.y * .6, z: q.z * .25 + (h.z - p.z) * 2 }, true); this.ov = null; this.score(h); } else { const nx = (p.x - h.x) / d, nz = (p.z - h.z) / d; W.sfx.play('rim', { p: at, v: .8 }); b.setTranslation({ x: p.x, y: h.y + .02, z: p.z }, true); b.setLinvel({ x: nx * 1.5 + q.x * .3, y: -q.y * .45, z: nz * 1.5 + q.z * .3 }, true); this.ov = null; }
    } this.oy = p.y;
    if (this.fly && (this.air += dt) > .5 && p.y < W.ter.h(p.x, p.z) + .5) { this.fly = 0; if (this.row > 1) W.ui.toast(`${this.row} in a row. Best: ${this.best}`, 3000); this.row = 0; if (random() < .4) this.crowd(NO); }
  }
  score() {
    const W = this.W; W.sfx.play('cloth', { v: .5 }); W.log.push(['ball', 'score', +(this.from || 0).toFixed(1)]); if (!this.fly) return; this.fly = 0; this.row++; const n = this.from > 6.7 ? 3 : 2, top = this.row > this.best; if (top) { this.best = this.row; try { localStorage.setItem(SAVE, this.best); } catch { /* storage may be blocked */ } }
    W.ui.toast(`${n === 3 ? 'Three points!' : 'Two points!'}${this.row > 1 ? ` ${this.row} in a row${top ? ', your best' : ''}` : ''}`, 2600); if (this.row === 1 || random() < .4) this.crowd(YES);
  }
  crowd(L) { const W = this.W, P = W.player.p; let b = null, bd = 14; for (const q of W.people?.list || []) { const d = hypot(q.x - P.x, q.z - P.z); if (d < bd && q.hp > 0 && !q.rag && !q.net && W.talk.q !== q) { bd = d; b = q; } } if (b) W.talk.tell(b, L[random() * L.length | 0]); }
  draw(dt) {
    const m = this.mesh; if (!m) return; const W = this.W, P = W.player; m.visible = !!(this.b || this.held); if (!m.visible) return; if (this.b) { m.position.copy(this.b.translation()); m.quaternion.copy(this.b.rotation()); return; }
    const s = hypot(P.v.x, P.v.z), g = P.p.y + R, hand = P.p.y + .98, fx = -sin(P.yaw), fz = -cos(P.yaw), k = abs(P.v.y) > 1 ? 0 : min(1, s / 1.2); this.ph += dt * (k > .2 ? 1.75 : 0); if (k <= .2) this.ph = 0; const a = this.ph % 1, h = abs(2 * a - 1); // down, up again
    if (k > .2 && a >= .5 && (this.oa || 0) < .5) W.sfx.play('ball_bounce', { p: [P.p.x + fx * .5, g, P.p.z + fz * .5], v: .35 }); this.oa = a; const y = k > .2 ? g + (hand - g) * (1 - (1 - h) ** 2) : hand + .22;
    m.position.set(P.p.x + fx * .55 - fz * .17, y, P.p.z + fz * .55 + fx * .17); m.rotation.x += dt * s * 1.5;
  }
}

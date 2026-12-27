// Lens and car cameras: hold-to-zoom for any view, and the views V steps through while driving.
import * as THREE from 'three';
import { RAPIER, G } from './physics.js';
const V3 = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const tan = d => Math.tan(d * Math.PI / 360), te = new THREE.Euler(), tq = new THREE.Quaternion(), a = new V3(), b = new V3(), r = new V3(), u = new V3();
export const CAR_VIEWS = [['near', 'Behind the car'], ['far', 'Far behind'], ['driver', 'Driver'], ['hood', 'Hood'], ['bumper', 'Bumper'], ['orbit', 'Around the car']];
const GROUPS = ((G.PLAYER << 16) | (G.STATIC | G.LOW | G.DOOR | G.CAR)) >>> 0;

export class Views {
  constructor(W, cam) { this.W = W; this.cam = cam; this.i = 0; this.mag = 4; this.k = 0; this.z = 1; this.f = 75; this.yaw = this.pitch = 0; this.idle = 9; this.cy = null; this.turn = 0; this.orb = .7; }
  get mode() { return CAR_VIEWS[this.i][0]; }
  next(n = 1) { if (this.W.army?.next(n) || this.W.planes?.next(n)) return; this.i = (this.i + n + CAR_VIEWS.length) % CAR_VIEWS.length; this.yaw = this.pitch = 0; this.cy = null; this.D = null; this.idle = 9; this.W.camMode = this.mode === 'driver'; if (this.W.drive) this.W.ui?.toast(CAR_VIEWS[this.i][1], 1200); }
  wheel(s) { this.mag = clamp(this.mag * (s > 0 ? 1.25 : .8), 1.5, 14); }
  sens() { return Math.pow(this.z * tan(this.W.fov || 75) / tan(this.f || 75), -.9); }
  // target: the view angle without zoom
  lens(dt, target, k) { const c = this.cam; this.f = damp(this.f, target, k, dt); this.k = damp(this.k, this.W.in.zoom ? 1 : 0, 13, dt); if (this.k < .002 && !this.W.in.zoom) { this.k = 0; } this.zm = damp(this.zm ?? this.mag, this.mag, 14, dt); this.z = Math.pow(this.zm, this.k); if (!this.k) this.mag = 4; c.fov = Math.atan(tan(this.f) / this.z) * 360 / Math.PI; }
  kfov() { return tan(this.cam.fov) / tan(75); }
  // How far a camera can go from o along dir: walls, other cars and the ground stop it a little early
  free(o, dir, L, body) {
    r.set(dir.z, 0, -dir.x).normalize(); u.crossVectors(dir, r); let d = L; for (const [x, y] of [[0, 0], [.24, 0], [-.24, 0], [0, .2], [0, -.2]]) { b.copy(o).addScaledVector(r, x).addScaledVector(u, y); const h = this.W.phys.w.castRay(new RAPIER.Ray(b, dir), L + .3, true, undefined, GROUPS, undefined, body); if (h) d = Math.min(d, h.timeOfImpact - .25); }
    for (let t = .6; t < d; t += .4) if (o.y + dir.y * t < this.W.ter.h(o.x + dir.x * t, o.z + dir.z * t) + .28) { d = t - .3; break; } return Math.max(.7, d); }
  car(dt, al) {
    if (this.W.army?.camera(this, dt, al) || this.W.planes?.camera(this, dt, al)) return;
    const W = this.W, v = W.drive, g = v.group, I = W.in, cam = this.cam, m = this.mode; if (v !== this.v) { this.v = v; this.cy = null; this.D = null; this.yaw = this.pitch = 0; }
    g.position.lerpVectors(v.pp, v.pos, al); g.quaternion.slerpQuaternions(v.pq, v.q, al); g.updateMatrixWorld(); // the camera and the car it rides on must be drawn from the same moment
    const inside = m === 'driver' || m === 'hood' || m === 'bumper', orbit = m === 'orbit', moved = I.lx || I.ly; this.yaw += I.lx; this.pitch = clamp(this.pitch + I.ly, inside ? -1.1 : -1.15, inside ? .9 : .35); I.lx = I.ly = 0; if (moved) this.idle = 0; else this.idle += dt;
    if (this.idle > 1.4 && !orbit && !W.in.zoom) { this.yaw = damp(this.yaw, 0, 2.2, dt); this.pitch = damp(this.pitch, 0, 2.2, dt); } if (inside) this.yaw = clamp(this.yaw, -2.6, 2.6); this.turn = damp(this.turn, clamp((v.steer || 0) * 1.9, -1.1, 1.1) * (v.turnK || 1), 16, dt);
    if (v.steerMesh) { v.steerMesh.matrix.copy(v.steerM).multiply(tm.makeRotationZ(this.turn)); v.steerMesh.matrixWorldNeedsUpdate = true; }
    const [w, h, L] = v.size, s = v.seat, f = a.set(0, 0, -1).applyQuaternion(g.quaternion), y0 = Math.atan2(-f.x, -f.z);
    if (inside) { const p = m === 'driver' ? b.set(s[0], s[1], s[2]) : m === 'hood' ? v.rotor ? b.set(0, 1.2, -3) : b.set(0, s[1] + .12, Math.max(-L / 2 + .25, s[2] - 1.42)) : b.set(0, Math.max(.52, h * .33), -L / 2 - .14); if (m === 'driver') { p.x += Math.sin(this.yaw) * -.05; p.z -= Math.abs(Math.sin(this.yaw)) * .04; }
      cam.position.copy(p).applyQuaternion(g.quaternion).add(g.position); cam.quaternion.copy(g.quaternion).multiply(tq.setFromEuler(te.set(this.pitch, this.yaw, 0, 'YXZ'))); }
    else {
      if (orbit) { if (this.idle > 2.5) this.orb += dt * .16; } this.cy = this.cy == null ? y0 : this.cy + Math.atan2(Math.sin(y0 - this.cy), Math.cos(y0 - this.cy)) * (1 - Math.exp(-(orbit ? 1.5 : 5) * dt));
      // going forwards the view swings a little ahead of the car, to where the turn leads; without this it trails behind and shows the outside of the bend
      const av = v.body3.angvel?.().y || 0; this.lead = damp(this.lead || 0, orbit || (v.fs || 0) < 2 ? 0 : clamp(av * .3, -.32, .32), 5, dt);
      const yy = this.cy + this.lead + this.yaw + (orbit ? this.orb : 0), far = m === 'far', dist = L * .5 + (far ? 6.8 : orbit ? 3.6 : 3.1), el = clamp((far ? .3 : orbit ? .16 : .2) - this.pitch, -.12, 1.35), o = g.position.clone(); o.y += h * (orbit ? .6 : .92); const dir = new V3(Math.sin(yy) * Math.cos(el), Math.sin(el), Math.cos(yy) * Math.cos(el)), d = this.free(o, dir, dist, v.body3); this.D = this.D == null || d < this.D ? d : damp(this.D, d, 4, dt); // in at once, out slowly
      cam.position.copy(o).addScaledVector(dir, this.D); cam.position.y = Math.max(cam.position.y, W.ter.h(cam.position.x, cam.position.z) + .28); o.y += orbit ? 0 : far ? .5 : .25; cam.up.set(0, 1, 0); cam.lookAt(o); }
    this.lens(dt, (W.fov || 75) - (orbit ? 18 : 0) + clamp(Math.abs(v.fs || 0) / 40) * 14, 3); }
}
const tm = new THREE.Matrix4();

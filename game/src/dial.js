// Turning a sundial of the Shadow Realm. The black sun goes with it, a quarter of the sky at a time, and so does every shadow: what was a
// hiding place lies in the light, and a path leads somewhere else. All the dials of the realm turn together, or their shadows would be
// wrong. While the sun is on the move nothing over there knows where to look, and whoever was after the player has lost them.
//   W.dial = new Dial(W)   update(dt)   uses(c, h)   turn(q)   .on while it turns   .at how many quarters it stands from the start
// The place of the sun is REALM_SUN (sky.js). shade.js, the sky and the shadow maps all follow it by themselves.
import * as THREE from 'three';
import { U } from './shaders.js';
import { REALM_SUN } from './sky.js';
const { hypot, abs, sin, cos, PI } = Math, V3 = THREE.Vector3, UP = new V3(0, 1, 0), ONE = new V3(1, 1, 1), v1 = new V3(), v2 = new V3(), q1 = new THREE.Quaternion(), FROM = REALM_SUN[1], TIME = 6, REST = 14, WIDE = .36;

export class Dial {
  constructor(W) { this.W = W; this.at = 0; this.on = false; this.t = 0; this.rest = 0; }
  // the dials that are still whole
  get all() { return (this.list ||= this.W.scenery.recs.filter(q => q.k === 'sundial')).filter(q => !this.hurt(q)); }
  hurt(q) { return !!(q.dead?.some(v => v) || q.B?.dead?.some(v => v)); }
  uses(c, h) {
    const W = this.W; if (!h || !W.realm?.on || W.realm.tr || this.on || this.rest > 0) return; const p = h.p;
    for (const q of this.all) if (hypot(q.x - p.x, q.z - p.z) < 3.2 && p.y > q.y + .3) return c(p, 'Turn the sundial', () => this.turn(q), .5, -.3);
  }
  turn(q, far) {
    const W = this.W; if (this.on) return false; this.at = (this.at + 1) % 4; if (!W.realm?.on) { this.aim(FROM + this.at * 90); this.settle(); return true; } // a friend turned it while we were in the town
    this.on = true; this.t = 0; this.grind = 0; this.q = q; if (!far) { W.net?.say?.('z', this.at); W.log.push(['dial', this.at]); }
    for (const c of W.creatures?.list || []) if (!c.dead && !c.K.animal) { c.lull = W.t + TIME + 1.5; c.alert = null; c.lx = c.lz = null; }
    return true;
  }
  // The black sun at this place, and every dial turned to it
  aim(az) {
    REALM_SUN[1] = az; const a = az * PI / 180, el = REALM_SUN[0] * PI / 180; if (this.W.realm?.on) U.uSunD.value.set(-sin(a) * cos(el), sin(el), cos(a) * cos(el));
    q1.setFromAxisAngle(UP, PI - a); for (const q of this.all) { q.yaw = PI - a; q.m.compose(v1.set(q.x, q.y, q.z), q1, ONE); if (q.B?.mm) q.B.mm.copy(q.m); } this.W.scenery.key = '';
  }
  // What one can walk into turns at the end, all at once; whoever stands where the blade is now is moved aside
  settle() {
    const W = this.W, S = W.scenery, P = W.player; for (const q of this.all) if (q.B) { S.drop(q); S.make(q); if (hypot(q.x - P.p.x, q.z - P.p.z) < 4 && !W.drive) this.aside(q); }
  }
  aside(q) {
    const W = this.W, P = W.player, b = W.shade.blocks('sundial'); for (const k of b.slice(1)) {
      const o = v1.set(P.p.x, P.p.y + .9, P.p.z).applyMatrix4(v2m.multiplyMatrices(k.m, v3m.copy(q.m).invert())), x = k.h[0] + WIDE - abs(o.x), z = k.h[2] + WIDE - abs(o.z); if (x <= 0 || z <= 0 || abs(o.y) > k.h[1] + .9) continue;
      const d = v2.set(x < z ? (o.x < 0 ? -x : x) : 0, 0, x < z ? 0 : (o.z < 0 ? -z : z)).applyQuaternion(q1.setFromRotationMatrix(v2m.invert())); P.p.x += d.x * 1.1; P.p.z += d.z * 1.1; P.pp.copy(P.p); P.body.setTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }, true); P.body.setNextKinematicTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z });
    }
  }
  update(dt) {
    const W = this.W; this.rest -= dt; if (!this.on) return; if (!W.realm?.on) { this.end(); return; } // carried off in the middle of it
    this.t += dt; const u = Math.min(1, this.t / TIME), k = u * u * (3 - 2 * u); this.aim(FROM + (this.at - 1 + k) * 90);
    const q = this.q; if (q && (this.grind -= dt) < 0 && u < .92) { this.grind = .42; const v = .35 + sin(u * PI) * .65, p = [q.x, q.y + .4, q.z]; W.sfxRaw?.play?.('scrape_concrete', { p, v, rate: .42 + .12 * sin(u * PI) }); W.shake?.(.05 * v, q); W.fx?.dust?.(v1.set(q.x + sin(this.t * 9) * 2.6, q.y + .35, q.z + cos(this.t * 9) * 2.6), 2, .16, [.80, .72, .58], .5); }
    if (u >= 1) this.end();
  }
  end() {
    this.on = false; this.rest = REST; this.aim(FROM + this.at * 90); this.settle(); const W = this.W, q = this.q; if (!W.realm?.on) return;
    if (q) W.sfxRaw?.play?.('crash_stone_m', { p: [q.x, q.y + .4, q.z], v: .7, rate: .6 }); W.sfxRaw?.play?.('church_bell', { v: .3, rate: .45 }); W.shake?.(.2, q);
  }
}
const v2m = new THREE.Matrix4(), v3m = new THREE.Matrix4();

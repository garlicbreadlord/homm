// Bunny hopping, the way Quake does it. A jump keeps the speed one has. In the air, A or D while turning the same way adds to it, because only the
// part of the speed that points where one pushes is limited, not the whole. Space may be pressed again before landing; pressed late, the ground brakes.
//   W.hop = new Hop(W)   air(dt, x, z, ahead): x, z = where the keys point (length up to 1); true when it took care of the motion
//   ground(top, go): how firmly the feet hold, null for the plain walk   land(): feet down after a jump   wall(x, z): what a wall leaves of the speed
const { hypot, min, max, atan2, sin, cos } = Math;
const FAST = 3.2, // slower than this, the plain steering in the air is used
  PUSH = .6, FORCE = 52, // m/s along the push that air can give, and how hard it pushes, m/s²
  TOP = 14, TURN = 13, // nobody hops faster than this; with W alone the way bends towards the view, less at speed
  RUN = 5.2, LATE = .07; // s after landing in which Space still keeps it all

export class Hop {
  constructor(W) { this.W = W; this.t = this.n = 0; this.yaw = null; }
  get v() { const v = this.W.player.v; return hypot(v.x, v.z); }
  get flying() { return !this.W.player.gr && this.v > FAST; }
  // After a slow picture several steps are made at once: the turn of the view is shared out among them, or hopping would be worse on a slow computer
  look() { const y = this.W.player.yaw; let d = y - (this.yaw ?? y); d = atan2(sin(d), cos(d)); return this.yaw = y - d + d / max(1, this.W.left || 1); }
  air(dt, x, z, ahead) {
    const v = this.W.player.v, s = this.v; if (s < FAST || this.W.bonk?.holes.length) return false; // a black hole pulls against the air
    const l = hypot(x, z); if (l < .1) return true; x /= l; z /= l; const along = v.x * x + v.z * z;
    if (ahead && along > 0) { let d = atan2(v.x * z - v.z * x, along); const m = min(1, TURN / s * dt / max(1e-6, Math.abs(d))); d *= m; const c = cos(d), q = sin(d), a = v.x; v.x = a * c - v.z * q; v.z = a * q + v.z * c; return true; }
    const a = min(FORCE * dt, PUSH - along); if (a <= 0) return true; v.x += x * a; v.z += z * a;
    const n = this.v, most = max(TOP, s); if (n > most) { v.x *= most / n; v.z *= most / n; } return true;
  }
  ground(top, go) { const s = this.v; if (s > FAST && (go || this.t > 0)) return 0; return s > max(RUN, top) * 1.15 ? 6 : null; }
  step(dt) { this.t = max(0, this.t - dt); if (this.W.player.gr && !this.t) this.n = 0; }
  land() { this.t = LATE; }
  jump() {
    const W = this.W; if (this.t > 0 && this.v > FAST) { this.n++; W.log.push(['hop', +this.v.toFixed(1)]); if (this.n === 2) W.ui.tip?.('hop', [['A or D', 'and turn that way in the air to go faster'], ['Space', 'again just before landing keeps the speed']]); } this.t = 0;
  }
  wall(x, z) { const v = this.W.player.v; v.x = x; v.z = z; }
  // Along a wall one hops past; what is straight ahead can be climbed
  into(n) { const v = this.W.player.v; return !this.flying || this.v <= RUN * 1.1 || -(v.x * n.x + v.z * n.z) > this.v * .5; }
}

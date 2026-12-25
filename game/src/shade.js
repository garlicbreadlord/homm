// The rules of the Shadow Realm. A shadow there is deep: whoever stands in one is hidden, and with Shift while crouching slips
// along inside it, fast and without a sound, as far as the shadow goes. Light is what hurts the creatures, so the flashlight burns
// them, and gives the player away.
//   W.shade = new Shade(W)   update(dt)   at(x,y,z): 0 in the light of the black sun, 1 in shadow
//   .k how deep the player stands in one, .hid nobody sees them, .slip on the move inside it, reach(c) how far creature c sees them
// The shadow on screen is the graphics card's. This one is worked out from the same houses and trees, a few times a second.
import * as THREE from 'three';
import { U } from './shaders.js';
import { lotsNear } from './town.js';
import { propPieces } from './world.js';
const { hypot, abs, min, max, sin, cos, random } = Math, V3 = THREE.Vector3, v1 = new V3(), v2 = new V3(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), STONES = /^(standstone|sundialf?|riftarch)$/, cl = (v, a = 0, b = 1) => min(b, max(a, v));

export class Shade {
  constructor(W) { this.W = W; this.k = 0; this.to = 0; this.t = 0; this.hid = false; this.slip = false; this.was = false; this.gone = 0; }
  // how tall and wide the trees of each kind are
  tree(i) {
    const S = this.W.scat, c = this.kinds ||= []; if (c[i]) return c[i]; const T = S.fk.trees[i]; let h = 0, r = T.spread || 3;
    for (const p of T.parts || []) { p.geo.boundingBox || p.geo.computeBoundingBox(); h = max(h, p.geo.boundingBox.max.y); } return c[i] = { h: h || T.h || 9, r: r * .86 };
  }
  at(x, y, z) {
    const W = this.W, S = U.uSunD.value, l = hypot(S.x, S.z) || 1, ux = S.x / l, uz = S.z / l, rise = S.y / l, reach = min(60, 16 / max(.05, rise));
    if (W.ter.h(x + ux * 9, z + uz * 9) > y + rise * 9 || W.ter.h(x + ux * 24, z + uz * 24) > y + rise * 24) return 1;
    for (const L of lotsNear(x + ux * reach / 2, z + uz * reach / 2, reach / 2 + 14)) { // the ray through each house, in the house's own directions
      const e = L.e, c = cos(L.yaw), s = sin(L.yaw), px = (x - L.x) * c - (z - L.z) * s, pz = (x - L.x) * s + (z - L.z) * c, dx = ux * c - uz * s, dz = ux * s + uz * c; let a = 0, b = reach;
      for (const [p, d, lo, hi] of [[px, dx, e.x0, e.x1], [pz, dz, e.z0, e.z1]]) { if (abs(d) < 1e-5) { if (p < lo || p > hi) b = -1; continue; } const q = (lo - p) / d, w = (hi - p) / d; a = max(a, min(q, w)); b = min(b, max(q, w)); }
      if (b <= a) continue; const top = L.y + this.high(L); if (y + rise * (a + min(2.5, (b - a) / 2)) < top) return 1; }
    const G = W.solidGrid; if (G) { const seen = new Set(); for (let d = 0; d < min(reach, 44); d += 8) { const cx = x + ux * d >> 4, cz = z + uz * d >> 4; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = cx + i + ',' + (cz + j); if (seen.has(k)) continue; seen.add(k);
      for (const t of G.get(k) || []) { if (t.tree === undefined) continue; const q = W.scat.T.list[t.tree]; if (!q) continue; const T = this.tree(q.k), ax = q.x - x, az = q.z - z, m = ax * ux + az * uz, off = abs(ax * uz - az * ux), r = T.r * q.s; if (m < -r || m > 48 || off > r) continue; const h = y + rise * max(0, m) - q.y; if (h < T.h * q.s * .95 && (h > T.h * q.s * .3 || off < .35)) return 1; } } } }
    // standing stones, sundials and arches: the ray through each of their blocks
    let hit = 0; const Y = W.scenery; if (Y?.grid) { const far = min(reach, 30), o = v1, d = v2; Y.each(x + ux * far / 2, z + uz * far / 2, far / 2 + 4, (q, e) => {
      if (hit || !STONES.test(q.k) || q.dead?.some(v => v) || q.B?.dead?.some(v => v) || e > far / 2 + 6) return; const mx = q.x - x, mz = q.z - z; if (abs(mx * uz - mz * ux) > 4) return;
      for (const b of this.blocks(q.k)) { o.set(x, y, z).applyMatrix4(m0.multiplyMatrices(b.m, m1.copy(q.m).invert())); d.set(S.x, S.y, S.z).transformDirection(m0); let a = 0, c = 60; for (let i = 0; i < 3; i++) { const p = o.getComponent(i), v = d.getComponent(i), h = b.h[i]; if (abs(v) < 1e-5) { if (abs(p) > h) c = -1; continue; } const s = (-h - p) / v, t = (h - p) / v; a = max(a, min(s, t)); c = min(c, max(s, t)); } if (c > a) { hit = 1; return; } } }); }
    return hit;
  }
  // the blocks a stone is made of: into the block's own directions, and half its size
  blocks(k) { const c = this.stones ||= {}; return c[k] ||= propPieces({ k }).pieces.map(p => ({ h: p.s.map(v => v / 2), m: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(p.r || [0, 0, 0]), 'YXZ')).setPosition(...p.p).invert() })); }
  // the ridge of a house, once it has been built; a guess by its kind before that
  high(L) { const B = this.W.stream.lots?.[L.i]?.B, h = B?.h || this.W.stream.lots?.[L.i]?.h || L.h; return h > 2 ? h : /house|row/.test(L.kind) ? 6.5 : 7; }
  get dir() { const S = U.uSunD.value, l = hypot(S.x, S.z) || 1; return { x: S.x / l, y: S.y / l, z: S.z / l }; }
  get on() { const W = this.W; return !!W.realm?.on && !W.realm.tr; }
  update(dt) {
    const W = this.W, P = W.player, u = U.uRealm.value; if (!W.realm?.on) { if (this.k) { this.k = this.to = 0; this.hid = this.slip = false; u.z = 0; } return; }
    if ((this.t -= dt) < 0) { this.t = .1; this.to = W.indoor > .5 ? 1 : W.drive ? 0 : this.at(P.p.x, P.p.y + .5, P.p.z); } this.k += (this.to - this.k) * min(1, dt * 7); u.z = this.k;
    const deep = this.to > .5 && !W.drive, loud = P.noise > .9; if (loud) this.loud = W.t; this.hid = deep && (!W.torch || W.lost?.all) && W.t - (this.loud ?? -9) > 1.6;
    const I = W.in, go = deep && W.indoor < .5 && I.crouch && I.sprint && hypot(I.mx, I.my) > .2 && P.gr && !P.swim; if (go !== this.slip) { this.slip = go; W.sfxRaw?.play?.('swing_heavy', { v: go ? .6 : .3, rate: go ? .55 : .8 }); }
    if (deep !== this.was) { this.was = deep; if (deep && W.play) W.ui?.tip?.('shade', [['Shadow', 'hides you while your flashlight is off'], ['Z + Shift', 'slip along inside it']]); }
    // the other side is heard through a shadow: the town, as it is right now where the sun shines
    if (abs(this.k - (this.heard ?? -1)) > .12) { this.heard = this.k; const n = this.k * (W.indoor > .5 ? .35 : 1); W.sfxRaw?.ambience?.({ day: .16 * n, night: .5 * n, dusk: 0, wind: .04 + .10 * (1 - this.k), trees: .3 * n, meadow: 0, town: .22 * n, shop: 0, indoors: .75 }); }
  }
  // Hidden people are only noticed close by, closer still when they crouch
  reach(c) { if (!this.hid || c.K.mute) return c.K.see; return min(c.K.see, this.slip ? 1.5 : this.W.in.crouch ? 3 : 6.5); }
  // the flashlight on a creature: it smokes away. True while it burns, and it is slower then
  burn(c, dt, T) {
    if (!this.on || !T?.torch || c.dead || c.sub || c.K.animal || c.dp > 15 || !c.sees || !T.look(c)) return false; const W = this.W;
    c.hp -= dt * (c.kind === 'wraith' ? 26 : 13); c.scorch = W.t; if (random() < dt * 22 && c.caps?.length) { const b = c.caps[random() * c.caps.length | 0]; W.fx.p(v1.copy(b.A).lerp(b.Z, random()), { x: random() - .5, y: .5 + random(), z: random() - .5 }, { size: .05 + random() * .08, grow: 1.6, life: .9, col: [.05, .02, .09], a: .75, g: -.4 }); }
    if (c.hp <= 0) c.die(v2.set(W.fx_, 0, W.fz_)); return true;
  }
}

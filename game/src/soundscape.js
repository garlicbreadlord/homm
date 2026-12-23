// The living town: birds that hold their own trees and answer each other, wind that moves through leaves,
// and the everyday sounds of a neighbourhood on a summer afternoon. Nothing repeats on a timer: every
// source has a place, a mood and long silences, and the whole thing goes quiet when something loud happens.
//
//   const scape = new Soundscape(sfx, world);
//   scape.update(dt, {pos:[x,y,z], indoors:0..1, time:'day'|'morning'|'dusk'|'night'|'dawn', hour?, weather:'clear'|'rain'|'snow', wind?, near})
// near: each value is a density 0..1, or a place [x,y,z] / {p:[x,y,z], r: radius}, or null.
//   trees water road shop school church park farm flowers  (also: porch, court, lawn, pole, home)
// world (optional): {h(x,z) ground height, speed: seconds of town clock per real second}
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const hash = (x, z, s) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// n sound, h perch height, w how common, tr tree density it likes, gap seconds between songs in a bout, len songs per bout, rest seconds between bouts, ans chance that a neighbour answers
const BIRDS = [
  { n: 'bird_robin', h: 7, w: 1.1, tr: .5, gap: [.6, 1.25], len: [4, 10], rest: [25, 80], ans: .3 },
  { n: 'bird_chickadee', h: 8, w: .8, tr: .7, gap: [3, 7], len: [2, 6], rest: [22, 70], ans: .75, alt: 'bird_dee' },
  { n: 'bird_sparrow', h: 3, w: .9, tr: .2, gap: [.35, 1.5], len: [3, 9], rest: [22, 75], ans: .3 },
  { n: 'bird_cardinal', h: 10, w: .7, tr: .6, gap: [4, 8], len: [2, 6], rest: [25, 80], ans: .6 },
  { n: 'bird_dove', h: 8, w: .6, tr: .3, gap: [6, 13], len: [2, 5], rest: [35, 100], ans: .4 },
  { n: 'bird_crow', h: 15, w: .35, tr: .5, gap: [1.2, 4], len: [1, 4], rest: [50, 150], ans: .5 },
  { n: 'bird_woodpecker', h: 9, w: .3, tr: .9, gap: [7, 15], len: [1, 4], rest: [50, 140], ans: .15 }
];
const CELL = 26;

export class Soundscape {
  constructor(sfx, world = {}) {
    this.s = sfx; this.w = world || {}; this.t = 0; this.birds = new Map(); this.next = {}; this.loops = new Map(); this.queue = []; this.gust = .3; this.gustTo = .3; this.gustT = 0; this.moving = new Map(); this.hour = null; this.scan = 0; this.off = false; this.log = null;
  }
  // ---- helpers ----
  _h(x, z) { return this.w.h ? this.w.h(x, z) : this.o.pos[1] - 1.6; }
  _around(r1, r2, up = 1) { const a = Math.random() * TAU, r = R(r1, r2), p = this.o.pos, x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r; return [x, this._h(x, z) + up, z]; }
  _d(p) { const q = this.o.pos; return Math.hypot(p[0] - q[0], p[2] - q[2]); }
  _place(k, r1, r2, up = 1) { const v = this.o.near[k]; const p = Array.isArray(v) ? v : v && v.p; return p ? [p[0], p[1] + (up > 3 ? up : 0), p[2]] : this._around(r1, r2, up); }
  _n(k) {      // how close or dense something is, 0..1
    const v = this.o.near[k]; if (!v) return 0; if (typeof v === 'number') return clamp(v); if (v === true) return 1;
    const p = Array.isArray(v) ? v : v.p; if (!p) return clamp(v.v || 0); return clamp(1.15 - this._d(p) / (v.r || 70));
  }
  _play(n, p, v = 1, more) { if (this.log) this.log.push([+this.t.toFixed(1), n, +this._d(p).toFixed(0)]); return this.s.play(n, { p, v, occl: this.o.indoors * .62, ...more }); }
  _at(t, fn) { this.queue.push([this.t + t, fn]); }
  _every(k, lo, hi, on, fn) {   // on 0..1 also stretches the wait
    if (on <= .02) { if (this.next[k] != null && this.next[k] < this.t) this.next[k] = this.t + R(lo, hi) * .5; return; }
    if (this.next[k] == null) { this.next[k] = this.t + R(.1, .7) * hi; return; } if (this.t < this.next[k]) return; this.next[k] = this.t + R(lo, hi) / Math.sqrt(on); fn();
  }
  _loop(k, name, p, v, rate = 1, lp) {
    let L = this.loops.get(k); if (v <= .01) { if (L) { L.stop(1.2); this.loops.delete(k); } return; }
    const o = { p, v, rate, lp, occl: this.o.indoors * .62 }; if (!L) this.loops.set(k, L = this.s.loop(name, { ...o, v: .001 })); L.set(o);
  }
  stop() { for (const L of this.loops.values()) L.stop(.4); this.loops.clear(); this.moving.clear(); this.queue.length = 0; this.off = true; }

  update(dt, o) {
    const s = this.s; if (!s.ready) return; this.off = false; this.o = { indoors: 0, time: 'day', weather: 'clear', ...o, near: o.near || {} }; this.t += dt;
    for (let i = this.queue.length - 1; i >= 0; i--) if (this.queue[i][0] <= this.t) { const f = this.queue[i][1]; this.queue.splice(i, 1); f(); }
    this._wind(dt); this._move(dt); this.scan -= dt; if (this.scan > 0) return; this.scan = .15;

    const tm = this.o.time, rain = this.o.weather === 'rain' ? 1 : 0, snow = this.o.weather === 'snow' ? 1 : 0, dry = 1 - Math.max(rain, snow), night = tm === 'night' ? 1 : 0, dusk = tm === 'dusk' ? 1 : 0, early = tm === 'dawn' || tm === 'morning' ? 1 : 0, day = 1 - Math.max(night, dusk * .55), out = 1 - this.o.indoors, N = k => this._n(k);
    const trees = N('trees'), water = N('water'), road = N('road'), shop = N('shop'), park = N('park'), farm = N('farm'), fl = N('flowers'), hush = clamp(1 - s.quiet * 1.8);
    s.ambience({ day, night, dusk, rain, snow, wind: this.gust, trees, meadow: clamp(.25 + farm * .7 + park * .3 - road * .3) * (tm === 'day' ? 1 : .35), town: .35 + road * .45 - farm * .25, shop: this.o.indoors > .5 && shop > .6 ? 1 : 0, indoors: this.o.indoors });

    // birds
    this._birds((night ? 0 : dusk ? .45 : early ? 1.5 : 1) * (rain ? .15 : snow ? .3 : 1) * hush, trees);
    if (tm === 'day') this._every('cicada', 16, 55, dry * clamp(trees * 1.3) * hush, () => { const p = this._around(12, 34, 8); this._play('cicada', p, R(.5, 1)); if (Math.random() < .45) this._at(R(5, 9), () => this._play('cicada', this._around(18, 40, 8), R(.4, .8))); });
    this._loop('bees', 'bees', this._place('flowers', 1, 3, .6), dry * day * (night ? 0 : 1) * clamp((fl - .35) * 1.6) * (.7 + .3 * Math.sin(this.t * .7)));

    // water
    const wp = this.o.near.water, kind = wp && wp.kind; this._loop('water', kind === 'creek' || kind === 'fountain' ? kind : 'lapping', this._place('water', 4, 8, 0), water * (1 - snow));
    if (dusk || night) { this._loop('frogs', 'amb_frogs', this._place('water', 10, 20, 0), water * dry * hush); this._every('frog', 5, 22, water * dry * hush, () => { const q = this._place('water', 8, 20, 0); this._play('frog', [q[0] + R(-7, 7), q[1], q[2] + R(-7, 7)], R(.5, 1)); }); } else this._loop('frogs', 'amb_frogs', null, 0);

    // people going about their day
    const busy = day * dry * (night ? 0 : 1);
    this._every('carpass', 14, 60, clamp(.15 + road * .9) * (night ? .15 : 1), () => { const p = this._place('road', 45, 110, .8); this._play('car_pass', this._d(p) < 14 ? this._around(30, 60, .8) : p, R(.5, 1)); });
    this._every('mower', 70, 220, busy * (tm === 'day' ? 1 : .1) * clamp(1 - farm), () => this._start('mower', { life: R(35, 90), loop: 'mower', p: this._around(70, 130, .5), v: R(.6, 1), sway: 7, f: .06, wob: .05, fade: 3 }));
    this._every('sprinkler', 25, 90, busy * clamp(1 - shop) * .8, () => this._start('sprinkler', { life: R(40, 120), loop: 'sprinkler', p: this._place('lawn', 14, 34, .3), v: R(.6, 1), sway: 0, fade: 2 }));
    this._every('dog', 45, 170, (1 - rain * .7) * (night ? .3 : 1), () => { const p = this._around(45, 120, .6); this._play('dog', p, R(.6, 1)); if (Math.random() < .3) this._at(R(1.5, 4), () => this._play('dog', this._around(80, 150, .6), .7, { rate: R(.75, 1.25) })); });
    this._every('ball', 60, 190, busy * clamp(.35 + N('court') + N('school') * .5) * (1 - farm), () => { const p = this._place('court', 32, 70, .2); let t = 0; const n = R(6, 20) | 0; let g = R(.42, .62); for (let i = 0; i < n; i++) { t += g * R(.88, 1.12); if (Math.random() < .12) t += R(.4, 1.4); this._at(t, () => this._play('ball_bounce', [p[0] + R(-1, 1), p[1], p[2] + R(-1, 1)], R(.6, 1))); } this._at(t + .9, () => this._play('rim', [p[0], p[1] + 3, p[2]], 1)); });
    this._every('hammer', 90, 300, busy * .8, () => { const p = this._around(70, 140, 2); let t = 0; for (let i = 0, n = R(2, 5) | 0; i < n; i++) { this._at(t, () => this._play('hammering', p, R(.7, 1))); t += R(4.5, 10); } });
    this._every('screen', 60, 200, busy * clamp(1 - shop), () => this._play('screen_door', this._around(22, 60, 1.2), R(.6, 1)));
    this._every('cardoor', 50, 180, busy, () => { const p = this._around(28, 75, .8); this._play('cardoor_open', p, .8); this._at(R(1.6, 4), () => this._play('cardoor_close', p, 1)); });
    this._every('bike', 120, 380, busy * clamp(.3 + road), () => this._play('bike_bell', this._around(22, 50, 1), R(.6, 1)));
    this._every('chimes', 5, 24, clamp((this.gust - .22) * 1.8) * dry * clamp(.5 + N('porch') - shop * .4 - farm * .3), () => { if (!this.chime || this._d(this.chime) > 45) this.chime = this._place('porch', 9, 24, 2.4); this._play('chimes', this.chime, clamp(this.gust * 1.6, .3, 1)); });
    this._every('halyard', 1.4, 7, clamp(N('school') + N('pole')) * clamp((this.gust - .15) * 1.8), () => this._play('halyard', this._place(this.o.near.pole ? 'pole' : 'school', 25, 40, 7), clamp(this.gust * 1.5, .3, 1)));
    this._every('schoolbell', 240, 600, busy * N('school'), () => this._play('school_bell', this._place('school', 60, 90, 5), .9));
    this._every('icecream', 420, 1100, tm === 'day' ? busy * clamp(1 - farm) : 0, () => { const a = R(0, TAU), c = Math.cos(a), z = Math.sin(a), q = this.o.pos, off = R(45, 75); this._start('icecream', { life: 55, loop: 'icecream', p: [q[0] - c * 150 - z * off, q[1] + 1, q[2] - z * 150 + c * off], vel: [c * 5.4, 0, z * 5.4], v: .8, fade: 4 }); });
    this._every('plane', 170, 480, (1 - rain) * (night ? .4 : 1), () => { const a = R(0, TAU), c = Math.cos(a), z = Math.sin(a), q = this.o.pos, off = R(-250, 250), v = R(52, 66); this._start('plane', { life: 30, loop: 'plane', p: [q[0] - c * v * 15 - z * off, q[1] + R(260, 420), q[2] - z * v * 15 + c * off], vel: [c * v, 0, z * v], v: 1, fade: 7, dop: 1 }); });
    this._every('wings', 25, 90, out * clamp(trees + park) * busy, () => this._play('wing_flap', this._around(5, 13, 3), R(.5, 1)));
    this._every('rustle', 9, 40, out * dry * clamp(trees * .8) * clamp(this.gust * 1.6), () => this._play('rustle', this._around(6, 16, 1), R(.5, .9)));
    this._every('crow2', 40, 140, farm * busy, () => this._play('bird_crow', this._around(30, 80, 12), 1));

    // church bell strikes the hour
    const hr = this.o.hour != null ? Math.floor(this.o.hour) % 24 : null; if (hr != null) { if (this.hour != null && hr !== this.hour) this.ring(hr % 12 || 12); this.hour = hr; } else this._every('hour', 420, 900, night ? 0 : 1, () => this.ring({ dawn: 6, morning: 9, day: 3, dusk: 7 }[tm] || 3));

    // rooms: a clock and a fridge if the building has none of its own playing
    const home = this.o.indoors > .6 && shop < .6 ? 1 : 0; if (home && !this.room) { this.room = { c: this._around(2.5, 4.5, 1.8), f: this._around(4, 7, .8) }; } if (!home || this.room && this._d(this.room.c) > 14) { if (!home) this.room = null; else this.room = { c: this._around(2.5, 4.5, 1.8), f: this._around(4, 7, .8) }; }
    const own = this.o.ownRoom; this._loop('clock', 'clock_tick', this.room && this.room.c, home && !own ? 1 : 0); this._loop('fridge', 'fridge_hum', this.room && this.room.f, home && !own ? 1 : 0);
    if (this.o.indoors > .6 && shop > .6) { if (!this.shopR) this.shopR = this._around(4, 7, 2.6); } else this.shopR = null; this._loop('shopradio', 'radio', this.shopR, this.shopR && !own ? .55 : 0, 1, 3600);
  }

  ring(n) { const p = this._place('church', 160, 230, 18); for (let i = 0; i < Math.min(12, n); i++) this._at(i * 2.3, () => this._play('church_bell', p, 1, { exact: true })); }

  // slow swells with a sharper front than back
  _wind(dt) {
    this.gustT -= dt; const base = this.o.wind != null ? this.o.wind : { rain: .55, snow: .5 }[this.o.weather] || .26;
    if (this.gustT <= 0) { const g = Math.random() < .38; this.gustTo = clamp(base * (g ? R(1.5, 2.6) : R(.35, 1))); this.gustT = g ? R(2.5, 6) : R(5, 13); }
    this.gust += (this.gustTo - this.gust) * (1 - Math.exp(-dt * (this.gustTo > this.gust ? .8 : .35)));
  }

  // sources that last a while: a mower two streets away, a plane, the ice cream van
  _start(k, m) { if (this.moving.has(k)) return; m.t = 0; m.p0 = [...m.p]; this.moving.set(k, m); }
  _move(dt) {
    for (const [k, m] of this.moving) {
      m.t += dt; if (m.t > m.life) { this._loop(k, m.loop, m.p, 0); this.moving.delete(k); continue; }
      let rate = 1; if (m.vel) { for (let i = 0; i < 3; i++) m.p[i] = m.p0[i] + m.vel[i] * m.t; if (m.dop) { const q = this.o.pos, dx = q[0] - m.p[0], dy = q[1] - m.p[1], dz = q[2] - m.p[2], d = Math.hypot(dx, dy, dz) || 1; rate = 1 / (1 - (dx * m.vel[0] + dz * m.vel[2]) / d / 343); } }
      else if (m.sway) { m.p[0] = m.p0[0] + Math.sin(m.t * m.f * TAU) * m.sway; m.p[2] = m.p0[2] + Math.sin(m.t * m.f * TAU * .31) * m.sway * .6; }
      if (m.wob) rate *= 1 + m.wob * Math.sin(m.t * .9) * Math.sin(m.t * .37);
      this._loop(k, m.loop, m.p, m.v * clamp(Math.min(m.t, m.life - m.t) / m.fade), rate);
    }
  }

  // Every patch of ground may be home to one bird. Patch, perch and species never change, so a robin stays in its tree.
  _birds(mood, trees) {
    const q = this.o.pos, ci = Math.floor(q[0] / CELL), cj = Math.floor(q[2] / CELL), seen = new Set();
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
      const k = i + ',' + j; seen.add(k); if (this.birds.has(k)) continue; const x = (i + .15 + .7 * hash(i, j, 1)) * CELL, z = (j + .15 + .7 * hash(i, j, 2)) * CELL, tr = this.w.trees ? this.w.trees(x, z) : trees;
      if (hash(i, j, 3) > .28 + tr * .5) { this.birds.set(k, null); continue; } let sum = 0; const W = BIRDS.map(b => sum += b.w * Math.max(.04, 1 - Math.abs(b.tr - tr) * 1.5)); const r = hash(i, j, 4) * sum, b = BIRDS[W.findIndex(v => v >= r)];
      this.birds.set(k, { b, p: [x, this._h(x, z) + b.h * (.7 + .6 * hash(i, j, 5)), z], rate: .95 + .1 * hash(i, j, 6), left: 0, at: this.t + R(0, b.rest[0]) * .8, alt: hash(i, j, 7) });
    }
    for (const k of this.birds.keys()) if (!seen.has(k)) this.birds.delete(k);
    if (mood < .05) return; const same = b => { for (const c of this.birds.values()) if (c && c.b === b && c.left > 0) return true; return false; }; let singing = 0; for (const c of this.birds.values()) if (c && c.left > 0) singing++;
    for (const c of this.birds.values()) {
      if (!c || this.t < c.at) continue; const b = c.b; if (this.t - c.at > 4) { c.at = this.t + R(1, 12); continue; }
      if (c.left <= 0) { if (singing >= 2 || same(b) || Math.random() > .4 * mood) { c.at = this.t + R(3, 14); continue; } c.left = R(...b.len) | 0; singing++; c.say = b.alt && Math.random() < .45 ? b.alt : b.n; }
      this._play(c.say, c.p, R(.65, 1), { rate: c.rate, exact: false }); c.left--; c.at = this.t + (c.left > 0 ? R(...b.gap) : R(...b.rest) / Math.min(1.4, mood));
      if (Math.random() < b.ans * .5) for (const d of this.birds.values()) if (d && d !== c && d.b === b && d.left <= 0) { d.left = 1 + Math.random() * 2 | 0; d.say = c.say; d.at = this.t + R(1.1, 2.6); break; }
    }
  }
}

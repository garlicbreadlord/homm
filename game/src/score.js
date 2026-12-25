// The town's tune. A few notes on a piano, seldom: when the player has a quiet minute, or when something good just happened. Danger, a
// shot or a crash cuts it off in the middle. The Shadow Realm has a music of its own, a choir under the black sun (tools/music/black_sun.py): a
// moment after one has arrived, and later for somebody who hides and waits. It fades instead of breaking off. Whoever sits down at a real piano finds it under their own fingers, a note for every E.
//   W.score = new Score(W)   update(dt)   play(piece)   stop()   key(p): the next note of the tune, at the piano that stands at p
// Settings, Music: off leaves the piano in the houses alone.
const { min, max, hypot, random } = Math, near = (a, b, l) => hypot(a.x - b.x, a.z - b.z) < l;
// [beat, note (60 is the middle C), how hard]. Three beats to a bar, in D
const TUNE = [[0, 69, .7], [1.5, 74, .75], [3, 78, .9], [4.5, 76, .7], [6, 74, .75], [7.5, 71, .6], [9, 69, .7], [12, 67, .6], [13, 71, .65], [14, 74, .75], [15, 76, .8], [16.5, 73, .65], [18, 74, .8]];
const LEFT = [[0, 50, .5], [1, 57, .35], [3, 47, .5], [4, 54, .35], [6, 43, .5], [7, 50, .35], [9, 45, .5], [10, 52, .35], [12, 43, .5], [13, 50, .3], [15, 45, .5], [16, 55, .3], [18, 38, .55], [19, 45, .35], [20, 54, .35]];
// the second time around it goes up instead of coming home, and then comes home after all
const AGAIN = [[0, 69, .7], [1.5, 74, .75], [3, 78, .9], [4, 81, .95], [5, 78, .7], [6, 79, .85], [7.5, 78, .7], [9, 76, .8], [12, 74, .75], [13, 71, .6], [14, 74, .7], [15, 76, .7], [16.5, 73, .6], [18, 74, .75], [20, 81, .4]];
const at = (L, b, up = 0) => L.map(([t, n, v]) => [t + b, n + up, v]);
// for the cinema: bass and chord by turns under something that is in a hurry, sixteen bars of two
const BASS = [[38, 57, 62], [38, 57, 62], [45, 57, 61], [45, 57, 61], [45, 55, 61], [45, 55, 61], [38, 57, 62], [38, 57, 62], [43, 59, 62], [43, 59, 62], [38, 57, 62], [47, 57, 62], [40, 56, 62], [45, 55, 61], [38, 57, 62], [38, 57, 62]];
const RUN = [[0, 78], [.5, 79], [1, 80], [1.5, 81], [3, 86], [4, 81], [4.5, 80], [5, 81], [5.5, 78], [7, 76], [8, 79], [8.5, 80], [9, 81], [9.5, 79], [11, 76], [12, 78], [13, 74], [14, 69], [16, 83], [16.5, 82], [17, 83], [17.5, 86], [19, 83], [20, 81], [21, 78], [22, 74], [23, 76], [24, 78], [24.5, 76], [25, 74], [26, 73], [26.5, 74], [27, 76], [28, 74], [29, 78], [30, 74]];
const VAMP = [...BASS.flatMap(([a, b, c], i) => [[i * 2, a, .5], [i * 2 + 1, b, .3], [i * 2 + 1, c, .3]]), ...RUN.map(([t, n]) => [t, n, t % 1 ? .5 : .68])], FILM = [...VAMP, ...at(VAMP, 32), ...at(VAMP, 64)];
const PIECES = {
  tune: { L: [...TUNE, ...LEFT], bpm: 76 }, long: { L: [...TUNE, ...LEFT, ...at(AGAIN, 24), ...at(LEFT, 24)], bpm: 74 },
  thanks: { L: [[0, 69, .6], [.75, 74, .65], [1.5, 78, .8], [1.5, 62, .4], [3, 76, .5]], bpm: 88 },
  found: { L: [[0, 62, .4], [0, 69, .5], [.75, 74, .6], [1.5, 78, .65], [3, 81, .4]], bpm: 80 },
  film: { L: FILM, bpm: 168, v: .75 },
  dark: { clip: 'black_sun', sec: 41, L: [] } };
// Written in D to be read easily, heard a fifth lower: a warm piano in the next room, never a plink
const DOWN = -7;
for (const k in PIECES) PIECES[k].L.sort((a, b) => a[0] - b[0]);
// what is worth a few notes: [piece, seconds until it begins]
const EVENTS = { bought: ['long', 2.5], slept: ['tune', 2], 'cookout all here': ['long', 1.5], 'story end': ['long', 1], 'favor done': ['thanks', 1.2], stone: ['found', 1], lost: ['found', 1] };
const LOUD = .3, SMALL = /^(thanks|found)$/;

export class Score {
  constructor(W) {
    this.W = W; this.on = null; this.next = 200 + random() * 160; this.rest = 0; this.calm = 0; this.still = 0; this.i = 0; this.kt = -99; this.t = 0;
    const L = W.log, push = L.push; L.push = (...a) => { for (const e of a) this.hear(e); return push.apply(L, a); };
  }
  get sfx() { return this.W.sfxRaw; }
  get off() { return this.W.ui?.settings?.music === false; }
  hear(e) { const p = EVENTS[e?.[0]]; if (!p || this.off || SMALL.test(p[0]) && (this.on || this.rest > 0)) return; this.W.delay.push([p[1], () => { if (!this.danger()) this.play(p[0]); }]); }
  // anything that comes for the player, or did a moment ago
  danger() { const W = this.W, P = W.player; if (P.hp <= .25 || P.hurtT < 6 || W.thief?.on || W.favors?.f?.kind === 'guard') return true; return (W.creatures?.list || []).some(c => !c.dead && !c.gone && !c.K.animal && (c.alert && W.t - c.alert < 9 || !W.realm?.on) && near(c, P.p, W.realm?.on ? 22 : 45)); }
  play(k) {
    const p = PIECES[k]; if (!p || this.off || !this.sfx?.ready || this.on && SMALL.test(k)) return false; this.stop();
    if (p.clip) { if (!this.sfx._get(p.clip, 0)) return false; /* it is being unpacked, ask again */ const voice = this.sfx.play(p.clip, { variant: 0, exact: true }); if (!voice) return false; this.on = { k, p, t: 0, i: 0, voice }; this.W.log.push(['score', k]); return true; }
    this.on = { k, p, t: -.4, i: 0 }; for (let i = 0; i < 4; i++) this.sfx._get('felt', i); this.W.log.push(['score', k]); return true; }
  stop() { const s = this.on; if (s) { if (s.voice && !s.voice.dead) this.sfx._kill(s.voice, 2.4); this.on = null; this.rest = max(this.rest, 40); } }
  // which of the four recorded strings, and how much faster it plays
  string(n) { n += DOWN; const i = max(0, min(3, Math.round((n - 31) / 12))); return [i, 2 ** ((n - 31 - i * 12) / 12)]; }
  note(n, v, delay, p) { const [i, r] = this.string(n); return this.sfx.play('felt', { v: .2 * v * (p.v || 1), variant: i, rate: r * (p.off || 1), exact: true, delay, wet: p.wet ?? 1.6, lp: p.lp ?? 900 + 1500 * v }); }
  update(dt) {
    const W = this.W; this.rest -= dt; const s = this.on;
    if ((this.t -= dt) <= 0) { this.t = .5; if (this.off) { this.stop(); return; } this.mood(.5); if (this.on && (this.sfx.quiet > LOUD || this.danger() || this.on.k === 'dark' !== !!W.realm?.on)) this.stop(); } if (!s || this.on !== s) return;
    // notes are handed over a little ahead of time, so that a slow frame does not make them limp
    s.t += dt; if (s.p.clip) { if (s.voice.dead || s.t > s.p.sec) { this.on = null; this.rest = 100; } return; } const b = 60 / s.p.bpm; while (s.i < s.p.L.length) { const [t, n, v] = s.p.L[s.i], d = t * b * (1 + .012 * Math.sin(t)) - s.t; if (d > .15) break; s.i++; if (d < -.4) continue; this.note(n, v * (.92 + random() * .16), max(0, d + random() * .018), s.p); }
    if (s.i >= s.p.L.length) { this.on = null; this.rest = SMALL.test(s.k) ? 25 : 100; }
  }
  // Nobody asked for music. It comes by itself after some quiet minutes, never twice in a row, and never while somebody talks
  mood(dt) {
    const W = this.W, P = W.player, busy = this.on || this.danger() || this.sfx.quiet > LOUD || W.talk?.q || W.ui?.menuOpen || W.flat?.on || W.royale?.on;
    if (W.realm?.on) {
      this.calm = 0; if (!this.there) { this.there = 1; this.wait = 7; this.rest = min(this.rest, 0); this.sfx.preload?.(['black_sun']); } this.wait -= dt; this.still = !busy && W.shade?.hid && P.sp < .3 ? this.still + dt : 0;
      if (!busy && this.rest <= 0 && (this.wait < 0 && this.there === 1 || this.still > 5) && this.play('dark')) { this.there = 2; this.still = 0; this.rest = 170; } return;
    } this.there = 0;
    this.still = 0; if (W.story?.on) return; this.calm = busy ? 0 : this.calm + dt; this.next -= dt; if (this.next < 0 && this.calm > 18 && this.rest <= 0) { this.play(random() < .35 ? 'long' : 'tune'); this.next = 420 + random() * 300; }
  }
  // At a piano: note by note. Left alone for a while, the tune begins again
  key(p) {
    const W = this.W; if (W.t - this.kt > 9) this.i = 0; this.kt = W.t; this.stop(); const [t, n, v] = TUNE[this.i], l = LEFT.find(a => a[0] === t); const hit = (n, v) => { const [i, r] = this.string(n); this.sfx.play('felt', { p, v, variant: i, rate: r, exact: true }); }; hit(n, 1.1 + v * .5); if (l) hit(l[1], .8);
    if (++this.i < TUNE.length) return; this.i = 0; W.log.push(['tune']); const q = W.people?.list.filter(q => q.hp > 0 && !q.rag && near(q, { x: p[0], z: p[2] }, 9)).sort((a, b) => hypot(a.x - p[0], a.z - p[2]) - hypot(b.x - p[0], b.z - p[2]))[0]; if (q) W.delay.push([1.2, () => { if (!q.gone && q.hp > 0) W.people.say(q, ['I know that one! Everybody here knows that one.', 'My mother used to hum that. Hers was slower.', 'Again! From the beginning!'][random() * 3 | 0]); }]); else W.delay.push([1.4, () => W.ui.subtitle?.('You have heard this somewhere before', 3200)]);
  }
}

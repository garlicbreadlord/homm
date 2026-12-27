// Procedural sound engine. Every sound is synthesised at load: there are no audio files.
//
// SYNTH is one self-contained function (it may not use anything outside itself) because its source
// text is also run inside a Web Worker, so rendering never blocks a frame. If workers are not
// available the same code runs on the main thread in slices of a few milliseconds.
import { KNOWN } from './known.js';
import { REC, NEW } from './recorded.js';
import { loadBytes } from './blob.js';
function SYNTH() {
  const TAU = Math.PI * 2;
  const RECIPES = new Map();
  // name, variations, recipe(ctx) -> Float32Array, options {sr, g mix gain, ref distance, loop, core, peak}
  const def = (name, n, fn, o = {}) => RECIPES.set(name, { name, n, fn, sr: 32000, g: .5, ref: 3, ...o });

  let SR = 32000, rnd = Math.random;
  const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h; };
  const R = (a, b) => a + (b - a) * rnd();
  const RL = (a, b) => a * Math.pow(b / a, rnd());           // log-uniform, for frequencies
  const J = (x, p = .06) => x * (1 + (rnd() * 2 - 1) * p);   // jitter
  const pick = a => a[rnd() * a.length | 0];
  const mk = d => new Float32Array(Math.max(8, d * SR | 0));

  // white noise table, read from random offsets
  const NZ = new Float32Array(1 << 17); { const r = seeded(77); for (let i = 0; i < NZ.length; i++) NZ[i] = r() * 2 - 1; }
  const NM = NZ.length - 1;

  // ---- building blocks ----
  // sum of decaying sinusoids. modes: [freq, amp, t60]
  function modal(o, t, modes, g = 1) {
    const s0 = t * SR | 0;
    for (const [f, a, t60] of modes) {
      if (f > SR * .46 || f < 15) continue;
      const w = TAU * f / SR, r = Math.exp(-6.91 / (t60 * SR)), c1 = 2 * r * Math.cos(w), c2 = r * r;
      const n = Math.min(o.length, s0 + (t60 * 1.35 * SR | 0) + 4);
      let y2 = 0, y1 = a * g * r * Math.sin(w);
      for (let i = s0 + 1; i < n; i++) { o[i] += y1; const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; }
    }
  }
  // filtered noise with a sweeping state-variable filter. ty: 'l' 'b' 'h'
  function noise(o, t, d, { ty = 'b', f = 1000, f2 = f, q = .8, g = 1, a = .001, c = 5, am = null }) {
    const s0 = t * SR | 0, n = Math.min(d * SR | 0, o.length - s0); if (n <= 0) return;
    let off = rnd() * NM | 0, ic1 = 0, ic2 = 0, a1, a2, a3; const k = 1 / q, na = Math.max(1, a * SR);
    const dec = Math.exp(-c / n), rise = 1 / na; let env = 0, e = 1; const fr = Math.log(f2 / f);
    const gn = ty === 'b' ? g * Math.sqrt(1 + q) : g;
    for (let i = 0; i < n; i++) {
      if (!(i & 31)) { const ff = Math.min(SR * .46, f * Math.exp(fr * i / n)), gg = Math.tan(Math.PI * ff / SR); a1 = 1 / (1 + gg * (gg + k)); a2 = gg * a1; a3 = gg * a2; }
      if (i < na) env = i * rise; else { e *= dec; env = e; }
      const x = NZ[(off + i) & NM], v3 = x - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
      ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
      let y = ty === 'l' ? v2 : ty === 'b' ? v1 * k : x - k * v1 - v2;
      if (am) y *= am(i / SR);
      const u = i / n, tail = n - i, win = c > .1 ? 1 - u * u * u * u : tail < 64 ? tail / 64 : 1;   // always reaches silence
      o[s0 + i] += y * env * gn * win;
    }
  }
  // swept sine with exponential decay
  function chirp(o, t, d, f, f2, g, { a = .001, c = 5, k = 3, ph = 0 } = {}) {
    const s0 = t * SR | 0, n = Math.min(d * SR | 0, o.length - s0), na = Math.max(1, a * SR); let p = ph;
    for (let i = 0; i < n; i++) {
      const u = i / n; p += TAU * (f2 + (f - f2) * Math.exp(-k * u * 3)) / SR;
      let e = (i < na ? i / na : 1) * Math.exp(-c * u); if (n - i < 64) e *= (n - i) / 64;
      o[s0 + i] += Math.sin(p) * e * g;
    }
  }
  // resonator bank driven by an excitation signal
  function bank(x, modes, mix = 0) {
    const o = new Float32Array(x.length); if (mix) for (let i = 0; i < x.length; i++) o[i] = x[i] * mix;
    for (const [f, a, t60] of modes) {
      if (f > SR * .46) continue;
      const r = Math.exp(-6.91 / (t60 * SR)), c1 = 2 * r * Math.cos(TAU * f / SR), c2 = r * r, g = a * (1 - r) * 2; let y1 = 0, y2 = 0;
      for (let i = 0; i < x.length; i++) { const y = x[i] * g + c1 * y1 - c2 * y2; y2 = y1; y1 = y; o[i] += y; }
    }
    return o;
  }
  function biq(o, ty, f, q = .707) {
    const w = TAU * Math.min(f, SR * .46) / SR, c = Math.cos(w), al = Math.sin(w) / 2 / q; let b0, b1, b2;
    if (ty === 'l') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (ty === 'h') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al, a1 = -2 * c / a0, a2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < o.length; i++) { const x = o[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; }
    return o;
  }
  const sat = (o, d) => { for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * d); return o; };
  const add = (o, x, t = 0, g = 1) => { const s = t * SR | 0, n = Math.min(x.length, o.length - s); for (let i = 0; i < n; i++) o[s + i] += x[i] * g; return o; };
  function finish(o, peak = .9, loop = 0) {
    let m = 0; if (!loop) biq(o, 'h', 24); else { let dc = 0; for (let i = 0; i < o.length; i++) dc += o[i]; dc /= o.length; for (let i = 0; i < o.length; i++) o[i] -= dc; }
    if (!loop) { const a = Math.min(8, o.length >> 2), b = Math.min(SR * .012 | 0, o.length >> 2); for (let i = 0; i < a; i++) o[i] *= i / a; for (let i = 0; i < b; i++) o[o.length - 1 - i] *= i / b; }
    for (let i = 0; i < o.length; i++) { const v = Math.abs(o[i]); if (v > m) m = v; }
    const g = m > 1e-9 ? peak / m : 0; for (let i = 0; i < o.length; i++) o[i] *= g;
    return o;
  }
  // make a seamless loop: the tail is cross-faded into the head
  function loopify(o, xf) {
    const n = xf * SR | 0, L = o.length - n, r = o.slice(0, L);
    for (let i = 0; i < n; i++) { const u = i / n; r[i] = o[i] * Math.sin(u * Math.PI / 2) + o[L + i] * Math.cos(u * Math.PI / 2); }
    return r;
  }
  // grain clouds: n events whose density falls off over d seconds
  const cloud = (n, d, pow, fn) => { for (let i = 0; i < n; i++) { const u = Math.pow(rnd(), pow); fn(u * d, 1 - u * .8); } };

  // ---- materials ----
  // f: fundamental for small / medium / large, rt: mode ratios, t: ring time per size, hd: how fast high modes die,
  // nf: contact noise frequency, nd: its length, ng: its level, th: low thump level
  const BAR = [1, 2.76, 5.4, 8.93, 13.34], PLATE = [1, 1.52, 2.03, 2.76, 3.24, 4.07, 5.12, 6.35, 7.9, 9.7, 12.1];
  const MAT = {
    wood: { f: [820, 390, 165], rt: [1, 1.62, 2.31, 2.76, 3.9, 5.4, 7.2, 8.93], t: [.075, .12, .2], hd: .5, tilt: .74, nf: 2400, nd: .014, ng: .55, th: .5 },
    glass: { f: [2900, 1650, 820], rt: [1, 1.71, 2.32, 3.1, 4.25, 5.6, 6.63], t: [.28, .42, .5], hd: .22, tilt: .8, nf: 7500, nd: .006, ng: .35, th: .08 },
    metal: { f: [1350, 520, 190], rt: [1, 1.48, 2.09, 2.76, 3.37, 4.18, 5.4, 6.5, 8.1, 9.9], t: [.5, .8, 1.15], hd: .2, tilt: .86, nf: 5200, nd: .008, ng: .5, th: .25 },
    concrete: { f: [1500, 820, 380], rt: [1, 1.4, 2.2, 3.3], t: [.025, .035, .05], hd: .4, tilt: .7, nf: 1700, nd: .03, ng: 1.1, th: .9 },
    brick: { f: [1900, 1080, 560], rt: [1, 1.53, 2.4, 3.6], t: [.03, .045, .06], hd: .4, tilt: .72, nf: 2300, nd: .024, ng: .9, th: .6 },
    fabric: { f: [190, 120, 72], rt: [1, 1.7], t: [.05, .07, .1], hd: .8, tilt: .4, nf: 480, nd: .07, ng: 1.2, th: .8 },
    ceramic: { f: [2300, 1250, 700], rt: [1, 1.63, 2.5, 3.4, 4.8, 6.1], t: [.1, .16, .24], hd: .3, tilt: .78, nf: 5200, nd: .007, ng: .5, th: .15 },
    plastic: { f: [980, 480, 240], rt: [1, 1.9, 2.7, 4.1, 5.8], t: [.035, .055, .09], hd: .5, tilt: .7, nf: 2900, nd: .01, ng: .7, th: .35 },
    paper: { f: [420, 260, 160], rt: [1, 2.1], t: [.02, .03, .04], hd: .8, tilt: .4, nf: 3200, nd: .035, ng: 1.6, th: .25 },
    foliage: { f: [600, 380, 220], rt: [1, 2.2], t: [.02, .03, .04], hd: .9, tilt: .4, nf: 4200, nd: .12, ng: 1.6, th: .12 },
    plaster: { f: [1100, 560, 250], rt: [1, 1.6, 2.5, 3.7], t: [.03, .045, .07], hd: .5, tilt: .65, nf: 1500, nd: .025, ng: .9, th: .7 },
    rubber: { f: [230, 130, 78], rt: [1, 1.8, 2.9], t: [.06, .09, .13], hd: .9, tilt: .5, nf: 700, nd: .02, ng: .5, th: 1 },
    dirt: { f: [260, 160, 90], rt: [1, 1.7], t: [.03, .04, .06], hd: .8, tilt: .4, nf: 900, nd: .06, ng: 1.5, th: 1 }
  };
  function modes(m, si, br = 1, fs = 1) {
    const f0 = J(m.f[si], .15) * fs, T = m.t[si];
    return m.rt.map((r, i) => { const f = f0 * J(r, .035); return [f, Math.pow(m.tilt * br, i) * (.35 + .65 * Math.abs(Math.sin((i + 1) * R(.5, 2.6)))), J(T, .2) / (1 + m.hd * i)]; });
  }
  function hit(o, t, mat, si, g = 1, br = 1, fs = 1) {
    const m = MAT[mat];
    modal(o, t, modes(m, si, br, fs), g * .5);
    noise(o, t, m.nd * (1 + si * .6) * R(2.2, 4), { f: J(m.nf, .3) / (1 + si * .35), q: R(.55, .95), g: g * m.ng * br * R(.75, 1.2), c: R(5, 7), a: .0004 });
    if (m.th) chirp(o, t, (.05 + si * .05) * R(.8, 1.3), [170, 120, 82][si] * J(1, .16), [95, 68, 46][si] * J(1, .1), g * m.th * R(.4, .75), { c: 5 });
  }
  const crackle = (o, t, d, n, f1, f2, g) => cloud(n, d, 1.6, (u, a) => noise(o, t + u, R(.002, .009), { f: RL(f1, f2), q: 1.4, g: g * a * R(.3, 1), a: .0002, c: 4 }));
  const snap = (o, t, g, f = 1) => { noise(o, t, .012, { ty: 'h', f: 1800 * f, g: g * 1.1, a: .0002, c: 7 }); modal(o, t, [[J(1250, .3) * f, g * .7, .02], [J(2900, .3) * f, g * .6, .014], [J(520, .2) * f, g * .5, .035]]); noise(o, t, .05, { f: 900 * f, q: .8, g: g * .6, c: 6 }); };

  // what follows the blow: the panel or frame it is part of answers, and loose bits trickle down
  const GRIT = { brick: [1500, 6000, 1], concrete: [1100, 5200, 1], plaster: [1300, 5600, .9], ceramic: [2800, 9000, .5], dirt: [900, 4200, .9] };
  function after(o, mat, si, g = 1) {
    if (mat === 'wood') { noise(o, .002, .07 + si * .07, { f: J(620, .25) / (1 + si * .45), q: 1.6, g: g * (.3 + si * .16), a: .002, c: 5 }); if (si) for (let i = 0, n = 1 + rnd() * (1 + si) | 0; i < n; i++) hit(o, R(.03, .11 + si * .05), 'wood', si - 1, g * R(.07, .24), .8, R(.8, 1.4)); }
    else if (mat === 'metal') { noise(o, .001, .05 + si * .05, { f: J(1500, .3) / (1 + si * .5), q: .9, g: g * .35, c: 5 }); if (si) for (let i = 0, t = R(.035, .06); i < 3; i++) { hit(o, t, 'metal', 0, g * R(.04, .13) / (1 + i), .8, R(.7, 1.3)); t += R(.02, .05); } }
    else if (GRIT[mat]) { const [a, b, k] = GRIT[mat]; noise(o, .003, .09 + si * .07, { f: J(900, .25) / (1 + si * .3), q: .6, g: g * .4 * k, c: 5 }); crackle(o, .02, .1 + si * .12, 10 + si * 12, a, b, g * .4 * k); if (si) for (let i = 0; i < 2 + si * 2; i++) hit(o, R(.06, .16 + si * .1), mat, 0, g * R(.04, .16), 1, R(.9, 1.7)); }
    else if (mat === 'glass') { modal(o, R(.012, .03), [[J(4200, .3), g * .16, .1], [J(6400, .3), g * .12, .07]]); noise(o, 0, .05, { f: J(2600, .3), q: .8, g: g * .22, c: 5 }); }
    else if (mat === 'plastic' || mat === 'rubber') { noise(o, .001, .05 + si * .05, { f: J(mat === 'rubber' ? 420 : 1300, .35) / (1 + si * .4), q: 1.1, g: g * R(.25, .55), c: 5 }); if (mat === 'plastic' && rnd() < .7) hit(o, R(.025, .08), mat, 0, g * R(.1, .3), .9, R(.8, 1.4)); }
    else if (mat === 'fabric' || mat === 'paper') { noise(o, R(.005, .03), .1 + si * .07, { f: J(mat === 'paper' ? 3400 : 1300, .3), q: .6, g: g * R(.15, .4), a: .02, c: 4 }); if (mat === 'paper') crackle(o, .01, .1 + si * .06, 12 + si * 8, 1800, 7500, g * .5); }
  }
  const SZ = ['s', 'm', 'l'], MATS = Object.keys(MAT);
  const brkLen = [.7, 1.1, 1.7];
  const BREAK = {
    wood(o, si) {
      const k = 1 + si; chirp(o, 0, .1 + si * .06, 150, 62, .5 + si * .25); snap(o, 0, 1.1, 1.15 - si * .2);
      cloud(4 + si * 5, .12 + si * .16, 1.3, (u, a) => snap(o, u, a * R(.4, .95), R(.6, 1.3)));
      crackle(o, .01, .22 + si * .25, 25 * k, 1500, 7000, .45); noise(o, 0, .2 + si * .15, { f: 2200, f2: 700, q: .6, g: .5, c: 6 });
      cloud(4 + si * 4, brkLen[si] * .75, .8, (u, a) => hit(o, .12 + u * .8, 'wood', Math.max(0, si - (rnd() * 2 | 0)), a * R(.1, .34), .9, R(.8, 1.5)));
    },
    glass(o, si) {
      noise(o, 0, .035, { ty: 'h', f: 2600, g: 1, a: .0002, c: 5 }); noise(o, .004, .22 + si * .12, { f: 6800, f2: 4800, q: .6, g: .75, c: 5 });
      chirp(o, 0, .05 + si * .03, 240, 110, .35 + si * .15);
      const ping = (t, g) => { const f = RL(1900, 8200), T = R(.03, .26); modal(o, t, [[f, g, T], [f * J(1.63, .1), g * .6, T * .7], [f * J(2.41, .1), g * .4, T * .5]]); noise(o, t, .004, { ty: 'h', f: 5000, g: g * .7, a: .0002 }); };
      cloud(28 + si * 30, .3 + si * .2, 2.2, (u, a) => ping(u, a * R(.06, .3)));
      cloud(12 + si * 20, brkLen[si] * .85, 1.1, (u, a) => ping(.1 + u * .85, a * R(.03, .17)));
    },
    metal(o, si) {
      hit(o, 0, 'metal', si, 1); noise(o, 0, .1 + si * .06, { f: 1800, f2: 600, q: .6, g: .9, c: 5 }); chirp(o, 0, .14 + si * .1, 180, 55, .6);
      const x = mk(.35 + si * .25); let t = 0; while (t < x.length / SR) { x[t * SR | 0] = R(.5, 1); t += 1 / R(60, 190); }   // tearing groan
      add(o, bank(x, modes(MAT.metal, si, 1, 1.4).map(([f, a, T]) => [f, a, T * .2])), .02, 3);
      cloud(4 + si * 4, brkLen[si] * .75, 1, (u, a) => hit(o, .06 + u, 'metal', Math.max(0, si - 1), a * R(.08, .3), .9, R(.7, 1.6)));
    },
    concrete(o, si) { rubble(o, si, 'concrete', 1); }, brick(o, si) { rubble(o, si, 'brick', 1.25); }, plaster(o, si) { rubble(o, si, 'plaster', .9); snap(o, 0, .7, .8); },
    dirt(o, si) { hit(o, 0, 'dirt', si, 1); noise(o, 0, .3 + si * .2, { ty: 'l', f: 1600, f2: 300, g: .9, c: 5 }); crackle(o, .02, .55 + si * .3, 70, 900, 4200, .4); cloud(5 + si * 4, .4 + si * .2, 1, (u, a) => hit(o, .06 + u, 'dirt', 0, a * R(.15, .5), 1, R(.8, 1.6))); },
    ceramic(o, si) {
      snap(o, 0, .9, 1.6); cloud(9 + si * 9, .16 + si * .1, 1.6, (u, a) => hit(o, u, 'ceramic', rnd() * 2 | 0, a * R(.15, .6), 1, R(.8, 1.9)));
      cloud(8 + si * 8, brkLen[si] * .8, 1, (u, a) => hit(o, .1 + u * .8, 'ceramic', 0, a * R(.05, .22), 1, R(1, 2))); crackle(o, 0, .3, 24, 3000, 9000, .3);
    },
    plastic(o, si) { snap(o, 0, 1, 1.1); cloud(4 + si * 3, .12, 1, (u, a) => snap(o, u, a * R(.3, .8), R(.8, 1.7))); cloud(5 + si * 4, brkLen[si] * .6, 1, (u, a) => hit(o, .08 + u, 'plastic', rnd() * 2 | 0, a * R(.1, .35), 1, R(.8, 1.6))); },
    fabric(o, si) { const d = .4 + si * .16, r = R(60, 90); noise(o, .01, d, { f: 1900, f2: 3400, q: .7, g: 1, a: .02, c: 2, am: t => .25 + .75 * Math.pow(Math.abs(Math.sin(t * r * (1 + t * 2) * 3)), 3) }); hit(o, d * .8, 'fabric', si, .7); },
    paper(o, si) { crackle(o, 0, .45 + si * .2, 80 + si * 40, 1800, 8500, .8); hit(o, R(.1, .2), 'paper', si, .5); noise(o, 0, .3 + si * .1, { f: 4200, q: .6, g: .5, a: .01, c: 4 }); },
    foliage(o, si) { rustle(o, 0, .45 + si * .3, .8); for (let i = 0; i < 2 + si * 3; i++) snap(o, R(0, .18 + si * .15), R(.4, 1), R(.8, 1.5)); },
    rubber(o, si) { noise(o, 0, R(.03, .07), { ty: 'l', f: J(2600, .3), g: R(.8, 1.3), c: 5 }); chirp(o, 0, R(.1, .2), J(210, .2), J(75, .15), R(.5, .9)); noise(o, .02, .4 + si * .2, { f: J(2700, .25), f2: J(1300, .3), q: .5, g: R(.5, .9), c: R(2.5, 4) }); cloud(4 + si * 2, .35, 1, (u, a) => hit(o, .1 + u, 'rubber', rnd() * (si + 1) | 0, a * R(.25, .7), 1, R(.8, 1.5))); }
  };
  function rubble(o, si, mat, fs) {
    hit(o, 0, mat, si, 1, 1, 1); noise(o, 0, .07 + si * .03, { f: J(1500, .2) * fs, q: .5, g: 1.5, a: .0004, c: 5 }); chirp(o, 0, .14 + si * .08, J(125, .12), 46, .5 + si * .1, { c: 5 });
    { const r = R(28, 46); noise(o, .01, .3 + si * .22, { f: J(1000, .2) * fs, f2: 560 * fs, q: .6, g: 1.3 + si * .35, a: .006, c: 4, am: t => .35 + .65 * Math.abs(Math.sin(t * r * (1 + t)) * Math.sin(t * r * 2.7 + 1)) }); }
    noise(o, .01, brkLen[si] * .8, { ty: 'l', f: 2600 * fs, f2: 520, g: .5, a: .01, c: 5 });
    cloud(12 + si * 16, brkLen[si] * .7, 1.5, (u, a) => hit(o, .02 + u, mat, rnd() * Math.min(2, 1 + si) | 0, a * R(.12, .55), 1, R(.6, 1.5) * fs));
    crackle(o, .05, brkLen[si] * .9, 80 + si * 60, 1300, 6000, .34);
  }
  function rustle(o, t, d, g, f = 4600) {
    const p = Array.from({ length: 4 }, () => [R(5, 17), R(0, 6)]);
    noise(o, t, d, { f, f2: f * .75, q: .55, g: g * .8, a: d * .25, c: 2.6, am: s => { let v = 0; for (const [w, h] of p) v += Math.sin(s * w * 2 + h); return .25 + .75 * Math.max(0, v * .4); } });
    crackle(o, t, d * .9, d * 90 | 0, 2500, 9500, g * .5);
  }
  for (const mat of MATS) SZ.forEach((s, si) => {
    const len = Math.max(.12, MAT[mat].t[si] * 1.4 + .1 + (mat === 'foliage' ? .3 : GRIT[mat] ? .14 + si * .16 : .06 + si * .06));
    def(`impact_${mat}_${s}`, 4, () => { const o = mk(len); if (mat === 'foliage') { rustle(o, 0, .26 + si * .1, 1); hit(o, 0, mat, si, .3); } else { hit(o, 0, mat, si, 1, R(.85, 1.1)); after(o, mat, si, R(.7, 1.2)); if (rnd() < .4 && si < 2) hit(o, R(.03, .07), mat, si, R(.15, .35), .9, 1.05); } return o; }, { g: .55, ref: 3 + si * 1.5, core: 1 });
    def(`break_${mat}_${s}`, 4, () => { const o = mk(brkLen[si] + .25); BREAK[mat](o, si); return sat(finish(o, 1), 1.5); }, { g: .75 + si * .1, ref: 4 + si * 3, core: si < 2 });
  });
  for (const mat of MATS) {
    def(`touch_${mat}`, 4, () => { const o = mk(mat === 'foliage' ? .45 : MAT[mat].t[1] * .8 + .16); if (mat === 'foliage') rustle(o, 0, .4, 1, 5200); else { const z = rnd() < .5 ? 1 : 0; hit(o, 0, mat, z, .7, R(.6, .85), z ? 1 : .62); if (rnd() < .5) hit(o, R(.03, .09), mat, 1, R(.15, .4), .6, R(.9, 1.2)); noise(o, R(.005, .04), R(.08, .2), { f: J(MAT[mat].nf * .8, .3), q: .8, g: R(.2, .5), a: R(.015, .05), c: 3 }); biq(o, 'l', Math.min(9000, 1500 + MAT[mat].nf)); } return o; }, { g: .16, ref: 1.4, core: 1 });
    def(`settle_${mat}`, 3, () => {
      const o = mk(1.5);
      if (mat === 'fabric' || mat === 'paper' || mat === 'foliage') { rustle(o, 0, 1.2, .7, mat === 'fabric' ? 1100 : 4300); return o; }
      cloud(15, 1.2, 1.4, (u, a) => hit(o, u, mat, rnd() * 2 | 0, a * a * R(.1, .8), .95, R(.9, 1.8)));
      crackle(o, 0, 1.3, 55, 1400, mat === 'glass' ? 9500 : 4800, .16); return o;
    }, { g: .3, ref: 2.5 });
    def(`scrape_${mat}`, 1, () => {   // stick-slip pulses through the body of the object
      const x = mk(1.7), stick = { wood: 95, metal: 210, glass: 340, ceramic: 260, plastic: 150, rubber: 120, concrete: 0, brick: 0, plaster: 0 }[mat] || 0;
      noise(x, 0, 1.7, { f: MAT[mat].nf, q: .6, g: .6, a: .001, c: .01 });
      const wob = R(3, 6); for (let i = 0; i < x.length; i++) x[i] *= .55 + .45 * NZ[(i * .02 | 0) & NM] * Math.sin(i / SR * wob) ** 2;
      if (stick) { let t = 0; while (t < 1.69) { x[t * SR | 0] += R(.6, 1.6); t += 1 / (stick * R(.72, 1.3)); } } else crackle(x, 0, 1.65, 220, 900, 5200, .9);
      return loopify(add(bank(x, modes(MAT[mat], 1).map(([f, a, T]) => [f, a, Math.min(T, .12)])), x, 0, .16), .2);
    }, { g: .2, ref: 2, loop: 1 });
  }

  // ---- footsteps: heel then toe ----
  const FOOT = {
    grass(o, t, g) { noise(o, t, R(.09, .17), { f: J(3200, .25), f2: J(2200, .25), q: R(.5, .8), g: g * R(.4, .65), a: R(.008, .025), c: 4 }); chirp(o, t, .06, J(95, .15), 55, g * R(.35, .7)); crackle(o, t, .13, 10 + rnd() * 16, 2500, 8000, g * R(.25, .55)); },
    leaves(o, t, g) { noise(o, t, .16, { f: 3800, q: .5, g: g * .45, a: .01, c: 4 }); crackle(o, t, .2, 60, 1700, 8500, g * .9); chirp(o, t, .06, 100, 60, g * .4); },
    dirt(o, t, g) { noise(o, t, .08, { ty: 'l', f: 1300, f2: 500, g, a: .002, c: 5 }); chirp(o, t, .07, 110, 58, g * .9); crackle(o, t, .1, 12, 1200, 4200, g * .25); },
    gravel(o, t, g) { cloud(22, .15, 1.3, (u, a) => { const f = RL(1300, 5200); modal(o, t + u, [[f, g * a * R(.15, .6), .012], [f * 1.7, g * a * .3, .008]]); noise(o, t + u, R(.004, .012), { f: f * .8, q: 1, g: g * a * R(.3, .9), a: .0003 }); }); noise(o, t, .14, { f: 1900, q: .5, g: g * .4, a: .008, c: 4 }); chirp(o, t, .06, 105, 60, g * .5); },
    asphalt(o, t, g) { noise(o, t, .035, { f: 1150, q: .7, g, a: .0006, c: 6 }); chirp(o, t, .05, 150, 80, g * .7); noise(o, t + .012, .06, { f: 3600, q: .6, g: g * .22, a: .01, c: 4 }); },
    concrete(o, t, g) { noise(o, t, .025, { f: 1700, q: .8, g, a: .0004, c: 6 }); modal(o, t, [[J(980), g * .35, .03], [J(2100), g * .25, .018]]); chirp(o, t, .045, 170, 90, g * .6); },
    tile(o, t, g) { noise(o, t, .012, { f: 3100, q: .9, g, a: .0003, c: 6 }); modal(o, t, [[J(1500), g * .4, .045], [J(2700), g * .3, .03], [J(4300), g * .15, .02]]); chirp(o, t, .04, 190, 100, g * .5); },
    wood(o, t, g) { modal(o, t, [[J(118), g * .9, .13], [J(196), g * .6, .1], [J(335), g * .4, .07], [J(560), g * .25, .05], [J(910), g * .14, .03]]); noise(o, t, .02, { f: 1500, q: .7, g: g * .6, a: .0006, c: 6 }); },
    carpet(o, t, g) { noise(o, t, .09, { ty: 'l', f: 720, f2: 300, g, a: .006, c: 4 }); chirp(o, t, .07, 95, 55, g * .7); noise(o, t, .07, { f: 2600, q: .6, g: g * .1, a: .02 }); },
    snow(o, t, g) { const r = R(150, 230); noise(o, t, .24, { f: 1500, f2: 2500, q: .9, g, a: .03, c: 2.6, am: s => .3 + .7 * Math.pow(Math.abs(Math.sin(s * r * (1 + s))), 2) }); crackle(o, t, .22, 45, 1200, 5200, g * .5); chirp(o, t, .07, 90, 50, g * .3); },
    metal(o, t, g) { modal(o, t, [[J(210), g * .5, .3], [J(455), g * .45, .34], [J(790), g * .3, .26], [J(1330), g * .22, .2], [J(2240), g * .15, .14]]); noise(o, t, .015, { f: 2600, q: .8, g: g * .8, a: .0004 }); },
    water(o, t, g) { noise(o, t, .26, { f: 1500, f2: 700, q: .5, g: g * .9, a: .008, c: 4 }); noise(o, t + .03, .22, { f: 4600, q: .5, g: g * .35, a: .02, c: 4 }); for (let i = 0; i < 9; i++) { const f = R(420, 1300); chirp(o, t + R(.03, .24), R(.02, .05), f, f * 1.7, g * R(.08, .3), { a: .004, c: 3 }); } }
  };
  for (const s in FOOT) {
    def(`step_${s}`, 6, () => { const o = mk(.42); FOOT[s](o, 0, 1); FOOT[s](o, R(.05, .085), R(.35, .6)); return o; }, { g: { gravel: .3, leaves: .3, snow: .3, metal: .28, water: .34, wood: .28, carpet: .15 }[s] || .23, ref: 2, core: 1 });
    def(`land_${s}`, 4, () => { const o = mk(.7), b = R(.01, .06), k = s === 'metal' || s === 'wood' ? 1 : 1.25; FOOT[s](o, 0, R(.9, 1.2) * k); FOOT[s](o, b, R(.6, 1.1) * k); FOOT[s](o, b + R(.06, .13), R(.2, .5) * k); chirp(o, 0, R(.1, .17), J(96, .15), J(46, .1), R(.35, .65)); noise(o, R(.02, .06), .22, { f: J(1200, .3), q: .5, g: .16, a: .05, c: 3 }); return o; }, { g: .5, ref: 3, core: 1 });
  }

  // ---- doors, switches, household ----
  const latch = (o, t, g, f = 1) => { modal(o, t, [[J(2300) * f, g * .5, .03], [J(3700) * f, g * .4, .022], [J(1150) * f, g * .5, .04]]); noise(o, t, .008, { f: 3200 * f, q: .9, g, a: .0003 }); };
  function creak(o, t, d, f, g, body) {     // hinge stick-slip: a pulse train whose rate follows the speed of the door
    const x = mk(d); let s = 0; const a = R(2, 5), b = R(0, 6);
    while (s < d) { const u = s / d, rate = f * (.55 + .9 * Math.sin(Math.PI * Math.min(1, u * 1.05)) + .22 * Math.sin(u * a * 6 + b)); const i = s * SR | 0; if (i < x.length - 2) { const e = Math.sin(Math.PI * u) ** .6 * R(.55, 1); x[i] = e; x[i + 1] = -e * .6; } s += 1 / Math.max(14, rate * R(.93, 1.07)); }
    add(o, bank(x, body, .12), t, g);
  }
  const HB = () => [[J(640), 1, .03], [J(1180), .9, .025], [J(1890), .8, .02], [J(2950), .5, .015], [J(270), .7, .05]];
  def('door_creak', 6, () => { const d = R(.6, 1.35), o = mk(d + .1); creak(o, 0, d, RL(48, 170), 4, HB()); noise(o, 0, d, { f: 900, q: .5, g: .015, a: .1, c: 1 }); return o; }, { g: .3, ref: 2.5, core: 1 });
  def('door_creak_metal', 4, () => { const d = R(.7, 1.3), o = mk(d + .3); creak(o, 0, d, RL(110, 300), 4, modes(MAT.metal, 1, 1, 1.3).map(([f, a, T]) => [f, a, T * .3])); return o; }, { g: .28, ref: 3 });
  def('door_latch', 4, () => { const o = mk(.3); latch(o, 0, .6); latch(o, R(.06, .1), 1, .85); hit(o, .09, 'wood', 1, .3); return o; }, { g: .3, ref: 2, core: 1 });
  def('door_close', 4, () => { const o = mk(.6); hit(o, 0, 'wood', 2, 1, .9); noise(o, 0, .12, { ty: 'l', f: 700, g: .7, c: 5 }); latch(o, .012, .55); latch(o, .05, .3); return o; }, { g: .45, ref: 3, core: 1 });
  def('door_slam', 4, () => { const o = mk(1); hit(o, 0, 'wood', 2, 1.4); chirp(o, 0, .22, 105, 40, 1.3); noise(o, 0, .16, { ty: 'l', f: 1500, f2: 300, g: 1.2, c: 5 }); latch(o, .008, .8); for (let i = 1; i < 5; i++) hit(o, .05 + i * R(.03, .05), 'wood', 1, .25 / i, .8); crackle(o, .05, .4, 16, 1500, 5000, .12); return sat(finish(o, 1), 1.6); }, { g: .8, ref: 5, core: 1 });
  def('door_locked', 3, () => { const o = mk(.5); for (let i = 0; i < 3; i++) { latch(o, i * .11 + R(0, .02), .8, .8); hit(o, i * .11 + .01, 'wood', 1, .4); } return o; }, { g: .35, ref: 2.5 });
  def('door_metal_close', 3, () => { const o = mk(1.5); hit(o, 0, 'metal', 2, 1); hit(o, 0, 'rubber', 2, .6); latch(o, .015, .8, .7); return o; }, { g: .55, ref: 4 });
  def('door_glass_open', 3, () => { const o = mk(1.1); noise(o, 0, .8, { f: 900, f2: 1500, q: .6, g: .2, a: .15, c: 2 }); hit(o, 0, 'metal', 0, .12); hit(o, 0, 'rubber', 1, .3); return o; }, { g: .3, ref: 2.5 });
  def('door_glass_close', 3, () => { const o = mk(.9); hit(o, 0, 'rubber', 2, .9); hit(o, .004, 'glass', 2, .2, .7); hit(o, .01, 'metal', 1, .18); return o; }, { g: .4, ref: 3 });
  def('shop_bell', 3, () => { const o = mk(2); for (const [t, g] of [[0, 1], [R(.09, .13), .7], [R(.24, .3), .4], [R(.42, .5), .2]]) for (const f of [2150, 2790]) modal(o, t, [[J(f, .004), g, 1.1], [f * 2.76, g * .5, .5], [f * 5.4, g * .25, .2]]); return o; }, { g: .3, ref: 4 });
  def('light_switch', 4, () => { const o = mk(.12); modal(o, 0, [[J(1700), .8, .02], [J(3400), .7, .012], [J(620), .5, .03]]); noise(o, 0, .006, { f: 3600, g: 1, a: .0002 }); noise(o, .018, .005, { f: 2400, g: .4, a: .0002 }); return o; }, { g: .28, ref: 1.8, core: 1 });
  def('flashlight', 4, () => { const o = mk(.12); modal(o, 0, [[J(2500), .7, .018], [J(4400), .5, .012], [J(900), .5, .022]]); noise(o, 0, .005, { f: 4200, g: 1, a: .0002 }); modal(o, .026, [[J(2100), .4, .015]]); return o; }, { g: .22, ref: 1.5, core: 1 });
  def('drawer_open', 4, () => { const o = mk(.7); noise(o, 0, .42, { f: 780, f2: 1250, q: .7, g: .7, a: .06, c: 1.8, am: s => .6 + .4 * Math.sin(s * 120) }); hit(o, .4, 'wood', 1, .8); cloud(5, .4, 1, u => hit(o, u, 'wood', 0, .1)); return o; }, { g: .32, ref: 2 });
  def('drawer_close', 4, () => { const o = mk(.6); noise(o, 0, .24, { f: 1200, f2: 800, q: .7, g: .6, a: .03, c: 1.5 }); hit(o, .22, 'wood', 1, 1); hit(o, .225, 'wood', 2, .4); cloud(4, .16, 1, u => hit(o, .24 + u, 'metal', 0, .05, .8, 1.6)); return o; }, { g: .36, ref: 2 });
  def('fridge_open', 3, () => { const o = mk(.8); noise(o, 0, .07, { f: 700, q: .6, g: 1, a: .004, c: 4 }); chirp(o, 0, .07, 130, 85, .8); cloud(6, .4, 1, u => hit(o, .12 + u, 'glass', 0, .09, .8)); return o; }, { g: .34, ref: 2 });
  def('fridge_close', 3, () => { const o = mk(.7); hit(o, 0, 'rubber', 2, 1); noise(o, 0, .06, { ty: 'l', f: 900, g: .6 }); cloud(8, .3, 1.5, (u, a) => hit(o, .01 + u, 'glass', 0, a * .16, .8)); return o; }, { g: .42, ref: 2.5 });
  const hum = (d, hs, nf, ng) => { const o = mk(d); for (const [f, a] of hs) { const w = TAU * f / SR, p = R(0, 6); for (let i = 0; i < o.length; i++) o[i] += Math.sin(i * w + p) * a; } if (ng) { const n = mk(d + .3); noise(n, 0, d + .3, { f: nf, q: .6, g: ng, a: .001, c: .01 }); add(o, loopify(n, .3)); } return o; };
  def('fridge_hum', 1, () => hum(2, [[60, 1], [120, .8], [180, .35], [240, .3], [360, .12], [419, .05]], 300, .3), { g: .06, ref: 1, loop: 1 });
  def('lamp_buzz', 1, () => hum(1, [[120, 1], [240, .7], [360, .6], [480, .35], [720, .35], [960, .2], [1440, .16], [2160, .1]], 4200, .12), { g: .05, ref: 1.6, loop: 1 });
  def('washer', 1, () => { const o = hum(1.8, [[60, .5], [120, .5], [145, .2]], 500, .5); for (let i = 0; i < 2; i++) { const t = i * .9; noise(o, t + .1, .6, { f: 700, f2: 1500, q: .5, g: .8, a: .2, c: 3 }); chirp(o, t + .22, .2, 80, 50, 1.4, { a: .02 }); } return o; }, { g: .22, ref: 2, loop: 1 });
  def('tap', 1, () => { const o = mk(2.2); noise(o, 0, 2.2, { f: 2600, q: .4, g: .5, c: .01 }); noise(o, 0, 2.2, { f: 700, q: .8, g: .35, c: .01 }); for (let i = 0; i < 120; i++) { const f = RL(500, 2600); chirp(o, R(0, 2.1), R(.01, .035), f, f * 1.5, R(.05, .22), { a: .003, c: 3 }); } return loopify(o, .25); }, { g: .2, ref: 1.8, loop: 1 });
  def('tap_squeak', 3, () => { const o = mk(.4); creak(o, 0, .26, 480, 4, [[J(1500), 1, .04], [J(2900), .8, .03]]); return o; }, { g: .16, ref: 1.5 });
  def('toilet', 2, () => { const o = mk(5); latch(o, 0, .6, .6); noise(o, .12, 4.3, { f: 900, f2: 1500, q: .45, g: 1, a: .3, c: 2.6 }); noise(o, .12, 2.6, { ty: 'l', f: 420, g: 1, a: .35, c: 3 }); noise(o, 1.6, 3.2, { f: 4300, q: .6, g: .28, a: .8, c: 2 }); for (let i = 0; i < 70; i++) { const f = R(150, 620); chirp(o, R(.4, 3), R(.03, .09), f, f * 1.5, R(.1, .4), { a: .008, c: 3 }); } return o; }, { g: .42, ref: 2.5, sr: 24000 });
  def('stove_click', 2, () => { const o = mk(1.1); for (let i = 0; i < 6; i++) { noise(o, i * .15, .004, { ty: 'h', f: 3600, g: 1, a: .0002 }); modal(o, i * .15, [[3200, .4, .01], [1400, .3, .015]]); } noise(o, .78, .3, { ty: 'l', f: 700, g: 1.4, a: .04, c: 4 }); return o; }, { g: .3, ref: 1.8 });
  // a film projector: the claw that pulls the film down, 16 times a second, over a small motor
  def('projector', 1, () => { const o = hum(1, [[96, .5], [192, .3], [384, .12]], 1400, .12); for (let i = 0; i < 16; i++) { const t = i / 16; noise(o, t, .012, { f: J(1900, .05), q: .7, g: R(.7, .95), a: .0006 }); modal(o, t, [[J(760, .03), .35, .014], [J(1500, .03), .22, .01]]); noise(o, t + .031, .008, { f: 3100, q: .8, g: .3, a: .0004 }); } return o; }, { g: .16, ref: 3, loop: 1 });
  // a fishing reel: a pawl over a small wheel, wound in or running out
  for (const [n, rate, g] of [['reel', 24, .8], ['reel_out', 46, .6]]) def(n, 1, () => { const o = mk(1); for (let i = 0; i < rate; i++) { const t = i / rate + R(0, .004); noise(o, t, .004, { f: J(3300, .06), q: .9, g: g * R(.7, 1), a: .0002 }); modal(o, t, [[J(2150, .03), g * .35, .012], [J(4300, .03), g * .2, .007]]); } return o; }, { g: .2, ref: 1.5, loop: 1 });
  def('stone_hum', 1, () => hum(4, [[82.5, 1], [123.75, .8], [165, .5], [165.25, .5], [247.5, .3], [248, .25], [330.5, .22], [495.25, .1]], 900, 0), { g: .4, ref: 9, loop: 1 });
  def('stove_gas', 1, () => { const o = mk(1.8); noise(o, 0, 1.8, { f: 1100, q: .4, g: .5, c: .01 }); noise(o, 0, 1.8, { ty: 'l', f: 160, g: 1, c: .01, am: s => .7 + .3 * Math.sin(s * 71) }); return loopify(o, .3); }, { g: .1, ref: 1.4, loop: 1 });
  def('clock_tick', 2, () => { const o = mk(2); for (let i = 0; i < 2; i++) modal(o, i, [[2600 + i * 300, .8, .012], [4100, .5, .008], [980, .4, .02]]); return o; }, { g: .09, ref: 1.2, loop: 1 });
  def('phone_ring', 1, () => { const o = mk(6); for (let t = 0; t < 2; t += .05) for (const f of [1270, 1530]) modal(o, t, [[f, .5, .16], [f * 2.71, .3, .08], [f * 4.9, .12, .04]]); return o; }, { g: .35, ref: 3.5, loop: 1 });
  def('phone_pickup', 2, () => { const o = mk(.4); hit(o, 0, 'plastic', 1, .8); hit(o, .09, 'plastic', 0, .4); modal(o, .03, [[1900, .15, .25]]); return o; }, { g: .3, ref: 1.8 });
  def('register', 2, () => { const o = mk(1.6); for (let i = 0; i < 4; i++) { hit(o, i * .07, 'plastic', 0, .5); latch(o, i * .07 + .01, .3); } modal(o, .34, [[2480, 1, 1], [2480 * 2.76, .5, .4], [6600, .2, .2]]); noise(o, .36, .22, { f: 1100, q: .7, g: .4, a: .02 }); hit(o, .56, 'metal', 1, .5); cloud(8, .3, 1, (u, a) => modal(o, .57 + u, [[RL(3500, 7800), a * .14, .07]])); return o; }, { g: .4, ref: 2.5 });
  def('bell', 2, () => { const o = mk(2.2); modal(o, 0, [[J(1960, .003), 1, 1.5], [1960 * 2.76, .5, .6], [1960 * 5.4, .25, .25], [1975, .5, 1.3]]); noise(o, 0, .004, { ty: 'h', f: 4000, g: .5 }); return o; }, { g: .35, ref: 3 });
  def('piano', 5, i => {      // C2 C3 C4 C5 C6, pitched by playback rate for the notes between
    const f0 = 65.406 * 2 ** i, o = mk(3.4 - i * .4), B = .00035 * 2 ** i, m = [];
    for (let n = 1; n < 26 - i * 4; n++) { const f = n * f0 * Math.sqrt(1 + B * n * n), a = Math.pow(n, -1.05 - i * .16) * Math.abs(Math.sin(Math.PI * n / 8.2)) + .01; m.push([f * .9996, a, (3.6 - i * .5) / (1 + n * .16)], [f * 1.0005, a * .7, (1.6 - i * .2) / (1 + n * .2)]); }
    modal(o, 0, m, .5); noise(o, 0, .05, { ty: 'l', f: 1400, g: .12, c: 5 }); hit(o, 0, 'wood', 2, .06); return o;
  }, { g: .4, ref: 3 });

  // The piano of src/score.js, felt on its hammers: G1 G2 G3 G4. It rings for many seconds, first fast and then slowly, like two strings that
  // drift apart, and it has no knock at its start. A short ring makes a marimba of it.
  def('felt', 4, i => {
    const f0 = 48.999 * 2 ** i, o = mk(7 - i * .8), B = .00012 * 2.1 ** i, m = [], N = Math.min(22, 3600 / f0 | 0);
    for (let n = 1; n <= N; n++) { const f = n * f0 * Math.sqrt(1 + B * n * n), a = Math.pow(n, -1.15 - i * .22) * (Math.abs(Math.sin(Math.PI * n / 7.6)) + .04) * (n < 2 && i < 1 ? .5 : 1), k = 1 + n * .13; m.push([f * .9998, a * .62, (5.5 - i * .7) / k], [f * 1.0004, a * .38, (17 - i * 2.4) / k]); }
    modal(o, 0, m, .5); noise(o, 0, .09, { ty: 'l', f: 320, g: .05, a: .012, c: 4 }); const up = .013 * SR; for (let k = 0; k < up; k++) o[k] *= .5 - .5 * Math.cos(Math.PI * k / up); const end = 1.2 * SR; for (let k = 0; k < end; k++) o[o.length - 1 - k] *= k / end; return o;
  }, { g: .4, ref: 3 });

  // ---- voices, music, television ----
  function pluck(o, t, f, d, g, br = .5) {
    const n = SR / f, N = n | 0, fr = n - N, b = new Float32Array(N + 1); for (let i = 0; i <= N; i++) b[i] = NZ[(i * 7 + (f * 13 | 0)) & NM]; for (let k = 0; k < 2; k++) for (let i = 1; i <= N; i++) b[i] = b[i] * br + b[i - 1] * (1 - br);
    const s = t * SR | 0, L = Math.min(d * SR | 0, o.length - s), dm = Math.pow(.001, 1 / (f * d * 1.1)); let p = 0, l = 0;
    for (let i = 0; i < L; i++) { const q = p + 1 > N ? 0 : p + 1, y = b[p] * (1 - fr) + b[q] * fr, z = (y * .6 + l * .4) * dm; l = y; o[s + i] += y * g * (L - i < 200 ? (L - i) / 200 : 1); b[p] = z; p = q; }
  }
  const mf = m => 440 * 2 ** ((m - 69) / 12);
  // street musicians (src/scenes.js): a string of a guitar or lute with its wooden body, one for each octave and pitched between; a silk string with a
  // buzz; a wooden flute whose breath is heard; a big skin drum, its rim, and a small drum under the flat hand
  const wood = (o, m) => { const r = bank(o, m, 1); for (let i = 0; i < o.length; i++) o[i] = r[i]; return o; };
  def('strum', 4, i => { const o = mk(3.2 - i * .4); pluck(o, 0, mf(40 + i * 12), 3 - i * .4, .8, .42 + i * .05); noise(o, 0, .012, { f: 2300, q: .7, g: .10, c: 5 }); return wood(o, [[102, .5, .16], [204, .4, .10], [398, .18, .06]]); }, { g: .3, ref: 4 });
  def('silk', 3, i => { const o = mk(1.7 - i * .2); pluck(o, 0, mf(48 + i * 12), 1.5 - i * .2, .8, .8); pluck(o, .003, mf(48 + i * 12) * 1.003, .8, .25, .95); noise(o, 0, .03, { f: 1500, q: .8, g: .5, c: 6 }); noise(o, 0, .06, { ty: 'l', f: 380, g: .5, c: 5 }); return wood(o, [[310, .5, .06], [640, .35, .05]]); }, { g: .3, ref: 4 });
  def('pipe', 3, i => { const o = mk(1.6), f = mf(62 + i * 7), n = o.length; let p = 0; for (let k = 0; k < n; k++) { const u = k / SR, v = 1 + .006 * Math.sin(u * 32) * Math.min(1, Math.max(0, u - .25) * 3), e = Math.min(1, u / .06) * Math.min(1, (n - k) / SR / .22) * (1 + .10 * Math.sin(u * 32)); p += TAU * f * v / SR; o[k] = e * (Math.sin(p) + .22 * Math.sin(p * 2 + .4) + .10 * Math.sin(p * 3 + 1) + .03 * Math.sin(p * 4)) * .6; } noise(o, 0, 1.5, { f: f * 2, f2: f * 2.1, q: 1.4, g: .10, a: .05, c: .4 }); noise(o, 0, .07, { f: 2600, q: .6, g: .14, a: .01, c: 4 }); return o; }, { g: .17, ref: 5 });
  def('skin_big', 3, i => { const o = mk(2.4), f = J(58, .02); chirp(o, 0, 1.9, f * 1.35, f, 1.0, { c: 4.2, k: 5 }); modal(o, 0, [[f * 1.59, .5, .55], [f * 2.14, .34, .38], [f * 2.65, .22, .28], [f * 3.6, .12, .16]]); noise(o, 0, .05, { ty: 'l', f: 900, g: .8, c: 6 }); noise(o, 0, .012, { f: 2600, q: .7, g: .25 }); return o; }, { g: .75, ref: 9 });
  def('skin_rim', 2, () => { const o = mk(.35); modal(o, 0, [[J(930, .02), .8, .06], [1510, .6, .045], [2380, .4, .03], [420, .4, .07]]); noise(o, 0, .02, { f: 3000, q: .7, g: .4 }); return o; }, { g: .32, ref: 6 });
  def('skin_low', 2, () => { const o = mk(.8), f = J(98, .02); chirp(o, 0, .6, f * 1.3, f, 1, { c: 5, k: 6 }); modal(o, 0, [[f * 1.9, .25, .2], [f * 2.8, .12, .12]]); noise(o, 0, .03, { ty: 'l', f: 1300, g: .5, c: 5 }); return o; }, { g: .5, ref: 5 });
  def('skin_slap', 2, () => { const o = mk(.4); modal(o, 0, [[J(330, .03), .5, .12], [560, .4, .10], [820, .35, .08], [1260, .25, .05]]); noise(o, 0, .05, { f: 2400, q: .6, g: .7, c: 6 }); return o; }, { g: .34, ref: 5 });
  def('clap', 4, () => { const o = mk(.3); for (const t of [0, R(.004, .010)]) noise(o, t, .045, { f: R(1000, 1500), q: 1.1, g: .8, c: 6 }); noise(o, .01, .14, { f: 1700, q: .5, g: .12, c: 5 }); return o; }, { g: .22, ref: 4 });
  def('sweep', 3, () => { const o = mk(.8); noise(o, 0, .62, { f: 2600, f2: 3900, q: .6, g: .35, a: .2, c: 1.4, am: t => .7 + .3 * Math.sin(t * 190) }); return o; }, { g: .13, ref: 2.5 });
  def('wings', 3, () => { const o = mk(1.3); let t = 0; for (let i = 0; i < 15; i++) { noise(o, t, .05, { f: R(700, 1100), q: .7, g: .9 * (1 - i / 17), a: .008, c: 3 }); noise(o, t, .03, { ty: 'h', f: 3600, g: .12 * (1 - i / 17), a: .006, c: 3 }); t += R(.055, .075) + i * .001; } return o; }, { g: .32, ref: 5 });
  function lead(o, t, d, m, g) { const s = t * SR | 0, L = Math.min(d * SR | 0, o.length - s); let p = 0, y = 0; const f = mf(m); for (let i = 0; i < L; i++) { const u = i / SR; p += f * (1 + .006 * Math.sin(u * 33) * Math.min(1, u * 4)) / SR; const x = (p % 1) * 2 - 1, e = Math.min(1, u * 40) * Math.min(1, (L - i) / (SR * .04)) * (.7 + .3 * Math.exp(-u * 4)); y += (Math.tanh(x * 1.6) - y) * .22; o[s + i] += y * g * e; } }
  const speaker = (o, lo, hi, d = 1.6) => { biq(o, 'h', lo); biq(o, 'h', lo); biq(o, 'l', hi); finish(o, 1, 1); sat(o, d); return o; };
  def('radio', 1, () => {     // slow original tune in F, 72 bpm, 8 bars, as heard from a small kitchen radio
    const b = 60 / 72, o = mk(b * 32), C = [[53, 57, 60, 64], [50, 57, 60, 65], [55, 58, 62, 65], [48, 58, 60, 64], [53, 57, 60, 64], [57, 60, 64, 67], [46, 57, 62, 65], [48, 55, 58, 64]];
    C.forEach((c, k) => { const t = k * 4 * b; pluck(o, t, mf(c[0] - 12), b * 1.9, .8, .35); pluck(o, t + b * 2, mf(c[0] - 5), b * 1.8, .6, .35); for (const x of [.98, 2, 3.02]) c.slice(1).forEach((n, i) => pluck(o, t + x * b + i * .018, mf(n), b * 1.1, .26, .5)); for (let i = 0; i < 8; i++) noise(o, t + (i + (i & 1 ? .16 : 0)) * b / 2, .09, { ty: 'h', f: 4200, g: i & 1 ? .035 : .06, a: .012, c: 4 }); });
    for (const [x, m, d] of [[1, 72, 1.4], [2.5, 69, .5], [3, 67, 1], [4.5, 65, 1.4], [6, 69, 1.8], [9, 70, 1], [10, 74, 1], [11, 72, .9], [12, 67, 2.6], [17, 72, 1.4], [18.5, 74, .5], [19, 76, 1], [20.5, 72, 2.4], [25, 74, 1], [26, 70, 1], [27, 69, .9], [28, 67, 1.4], [29.6, 64, .5], [30.2, 65, 1.6]]) lead(o, x * b + R(-.01, .015), d * b, m, .22);
    speaker(o, 260, 3400, 1.5); noise(o, 0, b * 32, { f: 2600, q: .4, g: .012, c: .01 }); crackle(o, 0, b * 31.9, 160, 1500, 5000, .05); return o;
  }, { g: .11, ref: 1.8, loop: 1, sr: 16000 });
  def('jukebox', 1, () => {   // original shuffle in A, 126 bpm, 8 bars
    const b = 60 / 126, o = mk(b * 32), root = [45, 45, 50, 45, 52, 50, 45, 52];
    root.forEach((r, k) => {
      const t = k * 4 * b, sw = [0, .66, 1, 1.66, 2, 2.66, 3, 3.66];
      sw.forEach((s, i) => pluck(o, t + s * b, mf(r - 12 + [0, 0, 4, 4, 7, 7, 9, 7][i]), b * .6, .9, .3));
      for (let q = 0; q < 4; q++) { if (!(q & 1)) chirp(o, t + q * b, .16, 130, 48, 1.1, { c: 5 }); else { noise(o, t + q * b, .13, { f: 1900, q: .5, g: .8, c: 6 }); modal(o, t + q * b, [[190, .6, .09], [330, .4, .06]]); } noise(o, t + q * b, .07, { ty: 'h', f: 5200, g: .22, c: 5 }); noise(o, t + (q + .66) * b, .05, { ty: 'h', f: 5200, g: .16, c: 5 }); [r + 12, r + 16, r + 19, r + 22].forEach(n => pluck(o, t + (q + .66) * b, mf(n), b * .3, .22, .8)); }
    });
    for (const [x, m, d] of [[0, 69, .6], [.66, 72, .3], [1, 73, .9], [2.66, 76, .5], [3.3, 73, .6], [5, 69, .5], [5.66, 67, .3], [6, 69, 1.6], [8.6, 74, .6], [9.3, 78, .6], [10, 76, 1.5], [13, 73, .5], [13.66, 72, .3], [14, 69, 1.5], [16, 76, .9], [17, 74, .6], [17.66, 71, 1.1], [20, 74, .6], [20.66, 72, .5], [21.3, 69, 1.3], [24, 73, .3], [24.66, 76, .6], [25.3, 79, .5], [26, 78, .5], [26.66, 76, 1.3], [29, 71, .5], [29.66, 74, .5], [30.3, 76, 1.3]]) lead(o, x * b, d * b, m, .34);
    speaker(o, 90, 6200, 1.7); return o;
  }, { g: .18, ref: 3, loop: 1, sr: 22050 });
  const VOW = [[730, 1090, 2440], [270, 2290, 3010], [300, 870, 2240], [530, 1840, 2480], [570, 840, 2410], [440, 1020, 2240], [660, 1720, 2410]];
  def('tv_snow', 1, () => { const o = mk(3); noise(o, 0, 3, { ty: 'h', f: 2600, q: .5, g: .7, a: .001, c: .001 }); noise(o, 0, 3, { f: 900, q: .4, g: .25, a: .001, c: .001 }); crackle(o, 0, 3, 40, 2500, 7000, .5); return o; }, { g: .1, ref: 3, loop: .3 }); // a television without a picture
  def('tv', 1, () => {        // two muffled voices with no real words, plus a little hiss
    const o = mk(9); let t = .1;
    for (let who = 0; t < 8.4;) {
      const f0 = who ? 196 : 112, n = 3 + rnd() * 7 | 0;
      for (let i = 0; i < n && t < 8.4; i++) {
        const d = R(.09, .24), x = mk(d); let s = 0; const b = f0 * R(.86, 1.25) * (1 - i / n * .16);
        while (s < d) { x[s * SR | 0] = Math.sin(Math.PI * s / d) ** .5; s += 1 / (b * (1 + .03 * Math.sin(s * 30))); }
        const v = pick(VOW), k = who ? 1.14 : 1; add(o, bank(x, [[v[0] * k, 1, .025], [v[1] * k, .55, .016], [v[2] * k, .3, .012]]), t, 5); if (rnd() < .4) noise(o, t - .03, .06, { ty: 'h', f: 3600, g: .12, a: .015, c: 3 }); t += d * R(.85, 1.1);
      }
      t += R(.12, .6); if (rnd() < .6) who ^= 1;
    }
    speaker(o, 200, 4200, 1.5); noise(o, 0, 9, { f: 2400, q: .4, g: .014, c: .01 }); return o;
  }, { g: .08, ref: 1.8, loop: 1, sr: 16000 });
  // people in the street: short voices without words. Pitched to the speaker by playback rate
  const say = (syl, o = mk(syl.reduce((a, s) => a + s[0], .25))) => { let t = .01; for (const [d, f0, f1, v0, v1, g = 1, br = .15] of syl) { const x = mk(d + .02); let s = 0; while (s < d) { const u = s / d; x[s * SR | 0] += Math.min(1, u * 9) * Math.min(1, (1 - u) * 4) ** .8; s += 1 / ((f0 + (f1 - f0) * u) * (1 + .018 * Math.sin(s * 36) + R(-.012, .012))); }
      const A = VOW[v0], B = VOW[v1], a = bank(x, [[A[0], 1, .02], [A[1], .55, .014], [A[2], .32, .01], [3500, .14, .006]]), b = bank(x, [[B[0], 1, .02], [B[1], .55, .014], [B[2], .32, .01], [3500, .14, .006]]), m = mk(d + .02); for (let i = 0; i < m.length; i++) { const u = Math.min(1, i / m.length * 1.4); m[i] = (a[i] || 0) * (1 - u) + (b[i] || 0) * u; } add(o, m, t, g); noise(o, t, d, { f: 2300, q: .5, g: br * g * .5, a: .02, c: 2 }); t += d * .92; } return o; };
  def('voice_hello', 5, () => say(pick([[[.10, 165, 172, 3, 3], [.24, 190, 135, 3, 4]], [[.30, 200, 140, 0, 1]], [[.13, 150, 175, 5, 1], [.22, 185, 130, 0, 5]]])), { g: .30, ref: 2.4 });
  def('voice_fright', 6, () => { const p = R(1.45, 1.9); return say([[R(.26, .42), 170 * p, 150 * p * R(1, 1.25), pick([0, 3, 6]), pick([0, 6]), 1, .5]]); }, { g: .42, ref: 4 });
  def('voice_ouch', 6, () => { const p = R(1.0, 1.35); return say([[R(.13, .24), 175 * p, 118 * p, pick([0, 5, 6]), pick([4, 5]), 1, .4]]); }, { g: .40, ref: 3 });
  def('voice_pain', 6, () => { const p = R(1.15, 1.5), a = pick([0, 5]); return say([[R(.05, .09), 150 * p, 215 * p, a, a, .8, .5], [R(.32, .6), 215 * p, 105 * p, a, pick([4, 5, 6]), 1, .55]]); }, { g: .46, ref: 4 });
  def('voice_scream', 6, () => { const p = R(2.1, 2.7), a = pick([0, 6]); return say([[R(.06, .1), 150 * p, 195 * p, 3, a, .7, .5], [R(.5, .95), 198 * p, 160 * p, a, a, 1, .7]]); }, { g: .46, ref: 6 });
  def('voice_groan', 5, () => { const p = R(.72, .95); return say([[R(.5, .95), 132 * p, 88 * p, pick([4, 5]), pick([2, 4]), .8, 1.1]]); }, { g: .34, ref: 2.2 });
  // a bullet or blade in cloth and flesh: a dull smack with something wet in it; a blunt blow: lower, and air leaving
  def('flesh_hit', 6, () => { const o = mk(.34); chirp(o, 0, R(.05, .08), J(190, .2), 70, 1); noise(o, 0, R(.02, .035), { ty: 'l', f: 2600, f2: 500, g: 1.1, c: 5 }); noise(o, R(.012, .03), R(.07, .12), { f: J(900, .25), f2: 420, q: 1.1, g: .55, a: .004, c: 4 }); for (let i = 0; i < 4; i++) noise(o, R(.03, .16), R(.008, .02), { f: R(700, 1900), q: 2.2, g: R(.12, .35), a: .002, c: 5 }); return o; }, { g: .5, ref: 2.6 });
  def('flesh_thud', 6, () => { const o = mk(.42); chirp(o, 0, R(.09, .14), J(120, .2), 46, 1.2); hit(o, 0, 'fabric', 2, .9); noise(o, 0, .05, { ty: 'l', f: 1500, f2: 260, g: .9, c: 5 }); noise(o, R(.02, .05), R(.1, .18), { f: J(620, .25), f2: 300, q: .8, g: .4, a: .01, c: 4 }); if (rnd() < .5) modal(o, .004, [[J(310, .2), .22, .03], [J(560, .2), .12, .02]]); return o; }, { g: .5, ref: 2.6 });
  // a fist on a body, stood in for until the recordings are there: a dry slap over a short low thump
  for (const [k, f, l, g] of [['punch_light', 150, .2, .55], ['punch_heavy', 105, .28, .62]]) def(k, 6, () => { const o = mk(l); chirp(o, 0, R(.06, .09), J(f, .12), f * .45, 1.1); noise(o, 0, R(.02, .03), { ty: 'l', f: 2400, f2: 500, g: .9, c: 5 }); noise(o, .008, .07, { f: J(520, .2), q: .9, g: .4, a: .003, c: 5 }); return o; }, { g, ref: 3 });
  def('tv_static', 1, () => { const o = mk(1.6); noise(o, 0, 1.6, { f: 4200, q: .3, g: .8, c: .01 }); const l = loopify(o, .2), w = TAU * 60 / SR; for (let i = 0; i < l.length; i++) l[i] *= .85 + .15 * Math.sin(i * w); return l; }, { g: .1, ref: 1.6, loop: 1 });
  def('tv_on', 2, () => { const o = mk(.6); latch(o, 0, .7, .8); chirp(o, .02, .4, 60, 118, .5, { a: .05, c: 3 }); noise(o, .03, .25, { ty: 'h', f: 5000, g: .25, a: .02 }); return o; }, { g: .28, ref: 1.8 });

  // ---- vehicles: engine loops at four speeds, cross-faded and pitched while driving ----
  // Each cylinder sends a pressure pulse down its own pipe into a shared exhaust that reflects from its open end.
  // deg: crank angle of every firing in a 720 degree cycle. A cross-plane V8 fires unevenly on each side, hence the burble.
  const EV = n => Array.from({ length: n }, (_, i) => i * 720 / n);
  const ENG = {
    sedan: { deg: EV(4), prim: [0, .0006, .0004, .0011], pipe: .0148, fb: .62, res: [92, 188, 410], cut: 1500, rough: .07, noise: .35, tick: .1, gr: .7 },
    sport: { deg: EV(6), prim: [0, .0003, .0007, .0002, .0005, .0008], pipe: .0105, fb: .7, res: [128, 285, 640], cut: 3000, rough: .04, noise: .3, tick: .06, gr: 1.2 },
    v12: { deg: EV(12), prim: [0, .0005, .0002, .0008, .0003, .0006, .0001, .0009, .0004, .0007, .0002, .0005], pipe: .0118, fb: .68, res: [112, 248, 560], cut: 3300, rough: .04, noise: .34, tick: .07, gr: 1.25 }, // two banks of six
    van: { deg: EV(8), prim: [0, .0042, .0004, .0003, .0046, .0006, .0044, .0002], pipe: .0172, fb: .66, res: [68, 142, 330], cut: 1250, rough: .08, noise: .35, tick: .07, gr: .8 },
    diesel: { deg: EV(6), prim: [0, .0008, .0003, .0011, .0005, .0014], pipe: .0125, fb: .6, res: [54, 112, 260], cut: 1300, rough: .13, noise: .55, tick: .34, gr: 1.1 },
    tank: { deg: EV(12), prim: [0, .0014, .0003, .0021, .0008, .0017, .0005, .0024, .0002, .0012, .0019, .0007], pipe: .0205, fb: .66, res: [41, 86, 205], cut: 1050, rough: .15, noise: .6, tick: .22, gr: 1.4 },
    tractor: { deg: EV(3), prim: [0, .0005, .0011], pipe: .0085, fb: .5, res: [58, 124, 300], cut: 1700, rough: .16, noise: .5, tick: .45, gr: 1.1 }
  };
  const RPM = { diesel: [620, 1150, 1800, 2500], tank: [560, 1050, 1700, 2400], sedan: [780, 1900, 3600, 5800], sport: [900, 2400, 4600, 7600], v12: [880, 2300, 4400, 7300], van: [680, 1600, 2900, 4600], tractor: [520, 1000, 1600, 2300] };
  for (const k in ENG) RPM[k].forEach((rpm, ri) => def(`eng_${k}_${ri}`, 1, () => {
    const E = ENG[k], cyc = 120 / rpm, N = Math.max(8, Math.round(2 / cyc)), L = Math.round(N * cyc * SR), T = L * 2, x = new Float32Array(T), flow = new Float32Array(T), n = E.deg.length, str = E.deg.map(() => R(1 - E.rough, 1 + E.rough));
    const w = Math.min(.0085, .34 * cyc / n + .0022), wn = w * SR | 0, tk = .0014 * SR | 0; let drift = 0;
    for (let c = 0; c < N; c++) {
      drift = drift * .8 + R(-1, 1) * E.rough * .25;
      for (let j = 0; j < n; j++) {
        const t = (c + E.deg[j] / 720) * cyc + E.prim[j] + R(-1, 1) * E.rough * .012 * cyc, g = str[j] * (1 + drift) * R(1 - E.rough, 1 + E.rough), i0 = ((t * SR | 0) % L + L) % L;
        for (let r = 0; r < 2; r++) {
          for (let i = 0; i < wn; i++) { const q = i0 + r * L + i; if (q >= T) break; const u = i / wn, v = g * (Math.exp(-7 * u) * Math.min(1, i / 5) - .22 * Math.sin(Math.PI * u) * u); x[q] += v; flow[q] += g * (1 - u); }
          const m = i0 + r * L + (cyc / n * .55 * SR | 0); for (let i = 0; i < tk * 3 && m + i < T; i++) x[m + i] += NZ[(m * 5 + i) & NM] * E.tick * Math.exp(-i / tk) * (ri < 2 ? 1 : .5);
        }
      }
    }
    for (let i = 0; i < T; i++) x[i] += flow[i] * NZ[(i * 3 + 11) & NM] * E.noise * (.35 + ri * .15);
    const D = E.pipe * SR, d0 = D | 0, df = D - d0, y = new Float32Array(T); let lp = 0;
    for (let i = 0; i < T; i++) { let b = 0; if (i > d0 + 1) b = y[i - d0] * (1 - df) + y[i - d0 - 1] * df; lp += (b - lp) * .42; y[i] = x[i] - E.fb * lp; }
    const z0 = bank(y, E.res.map((f, i) => [f * (1 + ri * .04), [1.1, 1, .9][i], [.03, .02, .012][i]]).concat([[E.res[2] * 2.3, .7, .006], [E.res[2] * 4.1, .45, .004]]), .5);
    biq(z0, 'l', E.cut * (1.5 + ri * .5), .6); biq(z0, 'h', 62); for (let i = T - 1; i > 0; i--) z0[i] = z0[i] * .16 + (z0[i] - z0[i - 1]) * 5; finish(z0, 1, 1); sat(z0, .8 + E.gr * .7); const z = z0.slice(L), e = Math.min(160, L >> 3);
    for (let i = 0; i < e; i++) z[L - e + i] = z[L - e + i] * (1 - i / e) + z0[L - e + i] * (i / e); return z;
  }, { g: .25, ref: 4, loop: 1, sr: 24000 }));
  RPM.ev = [700, 2300, 5200, 9000]; RPM.ev.forEach((rpm, ri) => def(`eng_ev_${ri}`, 1, () => { // an electric motor: a thin whine, and the hum a slow electric car makes for people on foot
    const o = mk(2), f = Math.round(rpm / 60 * 6) , A = [[1, 1], [2, .35], [4, .5], [8, .22 - ri * .04]]; for (const [m, a] of A) { const w = TAU * f * m / SR, b = TAU * (f * m + 1) / SR; for (let i = 0; i < o.length; i++) o[i] += (Math.sin(i * w) + .6 * Math.sin(i * b)) * a * .5; }
    if (!ri) for (const [q, a] of [[220, 1], [277, .7], [330, .6]]) for (let i = 0; i < o.length; i++) o[i] += Math.sin(i * TAU * q / SR) * a * (.8 + .2 * Math.sin(i * TAU / SR)); return o; }, { g: .055, ref: 3, loop: 1, sr: 24000 }));
  def('eng_intake', 1, () => { const o = mk(1.5); noise(o, 0, 1.5, { f: 420, q: .7, g: .7, c: .01 }); noise(o, 0, 1.5, { f: 1500, q: .5, g: .3, c: .01 }); return loopify(o, .25); }, { g: .2, ref: 4, loop: 1, sr: 24000 });
  def('road', 1, () => { const o = mk(2.2); noise(o, 0, 2.2, { f: 210, q: .6, g: 1, c: .01 }); noise(o, 0, 2.2, { f: 950, q: .5, g: .35, c: .01 }); return loopify(o, .3); }, { g: .25, ref: 3, loop: 1, sr: 24000 });
  def('skid', 1, () => { const x = mk(1.9), a = R(0, 6); let s = 0; while (s < 1.89) { x[s * SR | 0] += R(.6, 1); s += 1 / (560 * (1 + .06 * Math.sin(s * 11 + a) + R(-.05, .05))); } noise(x, 0, 1.9, { f: 1700, q: .8, g: .14, c: .01 }); return loopify(bank(x, [[J(1080), 1, .02], [J(1690), .8, .016], [J(2550), .5, .012], [J(560), .6, .02]], .06), .3); }, { g: .3, ref: 5, loop: 1 });
  def('starter', 2, () => { const o = mk(1.3); const x = mk(1); for (let t = 0; t < 1;) { x[t * SR | 0] = .6 + .4 * Math.sin(t * TAU * 5.2); t += 1 / (190 + 45 * Math.sin(t * TAU * 5.2)); } add(o, bank(x, [[390, 1, .03], [870, .9, .02], [1650, .6, .015], [2700, .3, .01]], .1), 0, 4); for (let i = 0; i < 6; i++) chirp(o, i * .175, .12, 95, 60, .7); noise(o, .95, .35, { ty: 'l', f: 900, f2: 200, g: 1.4, a: .02, c: 4 }); return o; }, { g: .42, ref: 4 });
  def('engine_off', 2, () => { const o = mk(1.4); for (let i = 0, t = 0; i < 7; i++) { chirp(o, t, .09, 88 - i * 5, 48, 1 - i * .12); t += .05 + i * .012; } hit(o, .42, 'metal', 1, .12); cloud(5, .8, .8, u => modal(o, .5 + u, [[RL(2400, 5200), .07, .03]])); return o; }, { g: .35, ref: 3 });
  def('horn', 1, () => { const o = mk(1); for (const f of [420, 504]) for (let h = 1; h < 14; h++) { const w = TAU * f * h / SR, a = 1 / (1 + Math.abs(h - 5) * .55); for (let i = 0; i < o.length; i++) o[i] += Math.sin(i * w + h * h) * a; } return o; }, { g: .5, ref: 9, loop: 1 });
  def('siren', 1, () => { const o = mk(6); let p = 0, y = 0; for (let i = 0; i < o.length; i++) { const u = (i / o.length), f = 620 + 780 * (.5 - .5 * Math.cos(u * TAU)); p += f / SR; const x = (p % 1) * 2 - 1; y += (Math.tanh(x * 3) - y) * .4; o[i] = y; } biq(o, 'h', 480); return o; }, { g: .5, ref: 14, loop: 1, sr: 16000 });
  def('cardoor_open', 3, () => { const o = mk(.7); latch(o, 0, 1, .7); hit(o, .01, 'metal', 1, .25, .8); creak(o, .06, .35, 120, 1.2, HB()); return o; }, { g: .36, ref: 2.5 });
  def('cardoor_close', 3, () => { const o = mk(.8); chirp(o, 0, .14, 118, 52, 1.2); noise(o, 0, .06, { ty: 'l', f: 1300, g: 1, c: 5 }); hit(o, 0, 'metal', 2, .22, .7); latch(o, .012, .7, .6); hit(o, .02, 'glass', 2, .06); return o; }, { g: .5, ref: 3.5 });
  SZ.forEach((s, si) => def(`crash_${s}`, 4, () => {
    const o = mk([1.1, 1.9, 3][si]); chirp(o, 0, .14 + si * .1, J(130, .12), 42, .75 + si * .15, { c: 5 }); noise(o, 0, .1 + si * .12, { f: J(1700, .2), f2: 620, q: .5, g: 2.4, a: .0008, c: 4 }); hit(o, 0, 'metal', Math.min(2, si + 1), .9);
    const x = mk(.2 + si * .35); let t = 0; while (t < x.length / SR) { x[t * SR | 0] = R(.4, 1) * (1 - t * SR / x.length); t += 1 / R(80, 420); }       // crumpling sheet
    add(o, bank(x, modes(MAT.metal, 1, 1, .8).map(([f, a, T]) => [f, a, T * .12]), .3), .008, 6); if (!si) cloud(7, .6, 1, (u, a) => hit(o, .12 + u, pick(['metal', 'plastic']), 0, a * R(.12, .4), 1, R(.7, 1.4))); cloud(6 + si * 9, .15 + si * .35, 1.4, (u, a) => hit(o, u, pick(['metal', 'metal', 'plastic']), rnd() * 3 | 0, a * R(.15, .6), .95, R(.7, 1.4)));
    if (si) { const g = mk(brkLen[si] + .25); BREAK.glass(g, si); finish(g, 1); add(o, g, .03, .4 + si * .12); } if (si > 1) cloud(16, 2, 1, (u, a) => hit(o, .5 + u, pick(['metal', 'plastic', 'glass']), rnd() * 2 | 0, a * R(.05, .22), 1, R(.8, 1.6)));
    return sat(finish(o, 1), 1.9);
  }, { g: [.65, .9, 1][si], ref: [5, 9, 14][si], core: si < 2 }));

  // ---- what the tool adds to the material: the bite of an axe, the weight of a sledge, the ring of a crowbar ----
  const TOOL = {
    sledge: {
      wood(o) { chirp(o, 0, R(.1, .16), J(135, .15), 58, 1); noise(o, 0, .06, { f: J(1100, .2), q: .6, g: 1.4, a: .0004, c: 5 }); snap(o, R(.002, .008), R(.6, 1), R(.55, .85)); noise(o, .004, .22, { f: J(330, .2), q: 2, g: .9, a: .003, c: 5 }); cloud(5, .3, 1, (u, a) => hit(o, .05 + u, 'wood', rnd() * 2 | 0, a * R(.1, .3), .9, R(.7, 1.3))); },
      stone(o) { chirp(o, 0, .1, J(150, .15), 62, .8); noise(o, 0, .03, { f: J(2400, .2), q: .7, g: 1.8, a: .0003, c: 5 }); modal(o, 0, [[J(1750, .12), .5, .06], [J(3300, .12), .35, .04], [J(740), .5, .05]]); const r = R(34, 52); noise(o, .008, .26, { f: J(1200, .2), f2: 700, q: .6, g: 1.1, a: .004, c: 4, am: t => .3 + .7 * Math.abs(Math.sin(t * r) * Math.sin(t * r * 2.3)) }); crackle(o, .03, .5, 55, 1300, 6000, .5); cloud(9, .5, 1.2, (u, a) => hit(o, .08 + u, 'brick', 0, a * R(.1, .35), 1, R(.7, 1.5))); },
      metal(o) { chirp(o, 0, .1, 150, 60, .7); noise(o, 0, .04, { f: J(2000, .2), q: .7, g: 1.6, a: .0003, c: 5 }); modal(o, 0, modes(MAT.metal, 2, 1, .85).map(([f, a, T]) => [f, a * .8, T])); cloud(5, .2, 1, (u, a) => hit(o, .03 + u, 'metal', 0, a * R(.1, .25), 1, R(.7, 1.3))); },
      soft(o) { chirp(o, 0, R(.1, .16), J(120, .15), 55, .8); noise(o, 0, .09, { ty: 'l', f: J(1100, .25), g: 1.4, c: 5 }); noise(o, .02, .2, { f: J(1500, .3), q: .5, g: .4, a: .02, c: 4 }); } },
    axe: {
      wood(o) { noise(o, 0, .012, { ty: 'h', f: J(2600, .2), g: 1.5, a: .0002, c: 5 }); modal(o, 0, [[J(690, .15), 1, .05], [J(1280, .15), .7, .035], [J(2350, .15), .4, .02], [J(260, .1), .8, .08]]); noise(o, .002, R(.05, .09), { f: J(1500, .2), f2: 800, q: 1, g: 1.1, c: 5 }); chirp(o, 0, .07, J(190, .15), 95, .6); for (let i = 0; i < 3; i++) snap(o, R(.012, .08), R(.15, .5), R(1, 1.7)); creak(o, R(.06, .1), .12, R(150, 260), .5, [[J(900), 1, .02], [J(1700), .7, .015]]); },
      stone(o) { noise(o, 0, .008, { ty: 'h', f: 3400, g: 1.4, a: .0002 }); modal(o, 0, [[J(2900, .15), .8, .13], [J(4700, .15), .5, .09], [J(1650, .15), .4, .06]]); noise(o, 0, .05, { f: J(2200, .2), q: .7, g: .9, c: 5 }); crackle(o, .015, .25, 22, 1700, 7000, .5); },
      metal(o) { noise(o, 0, .008, { ty: 'h', f: 3200, g: 1.3, a: .0002 }); modal(o, 0, [[J(2350, .15), .9, .3], [J(3900, .15), .6, .22], [J(5600, .15), .3, .13], [J(1150, .15), .6, .16]]); noise(o, 0, .04, { f: 2000, q: .7, g: .8, c: 5 }); noise(o, 0, .1, { f: J(620, .25), q: .8, g: .9, c: 5 }); chirp(o, 0, .06, J(170, .15), 90, .5); if (rnd() < .6) noise(o, .02, .09, { f: J(3000, .2), f2: 2000, q: 3, g: .4, a: .01, c: 4 }); },
      soft(o) { noise(o, 0, .02, { f: J(2600, .25), q: .7, g: 1, a: .0004, c: 5 }); noise(o, .004, R(.07, .14), { f: J(1300, .3), f2: 700, q: .8, g: .9, c: 4 }); chirp(o, 0, .07, J(140, .2), 75, .7); } },
    crow: {
      wood(o) { modal(o, 0, [[J(2100, .12), .35, .2], [J(3650, .12), .25, .14], [J(840, .15), .8, .04]]); noise(o, 0, .03, { f: J(1900, .2), q: .7, g: 1, a: .0003, c: 5 }); snap(o, R(.005, .03), R(.4, .8), R(.9, 1.4)); chirp(o, 0, .06, J(175, .15), 90, .5); },
      stone(o) { modal(o, 0, [[J(2100, .12), .7, .28], [J(3650, .12), .5, .2], [J(5900, .12), .3, .12]]); noise(o, 0, .025, { f: J(2700, .2), q: .7, g: 1.1, a: .0003, c: 5 }); crackle(o, .012, .2, 22, 1500, 6500, .6); noise(o, 0, .08, { f: J(900, .25), q: .6, g: 1.1, c: 5 }); chirp(o, 0, .05, J(180, .15), 95, .5); if (rnd() < .5) modal(o, R(.05, .09), [[J(2150, .1), .3, .2], [J(3700, .1), .2, .12]]); },
      metal(o) { modal(o, 0, [[J(1980, .12), .9, .42], [J(3400, .12), .7, .3], [J(5500, .12), .4, .18], [J(960, .15), .5, .2]]); noise(o, 0, R(.012, .03), { f: J(3000, .2), q: .6, g: 1.2, a: .0002 }); noise(o, 0, .09, { f: J(700, .3), q: .8, g: R(.6, 1), c: 5 }); if (rnd() < .6) modal(o, R(.04, .08), [[J(2000, .12), .4, .3], [J(3450, .12), .3, .2]]); },
      soft(o) { noise(o, 0, .05, { f: J(1300, .3), q: .7, g: 1, a: .001, c: 5 }); chirp(o, 0, .06, J(150, .2), 80, .6); modal(o, 0, [[J(2100), .08, .15]]); } },
    blade: { // thin steel: a bite, and a short rough ring that is never a clean note
      wood(o) { noise(o, 0, .01, { ty: 'h', f: J(3000, .2), g: 1.4, a: .0002, c: 5 }); noise(o, .001, R(.05, .08), { f: J(1300, .2), f2: 620, q: .8, g: 1.3, c: 5 }); snap(o, R(.004, .02), R(.4, .8), R(1, 1.5)); chirp(o, 0, .06, J(180, .15), 90, .6); noise(o, .005, .16, { f: J(5200, .1), q: 5, g: .22, a: .002, c: 4 }); },
      stone(o) { noise(o, 0, .006, { ty: 'h', f: 3600, g: 1.7, a: .0002 }); noise(o, 0, .22, { f: J(4300, .15), f2: 3600, q: 4, g: .8, a: .0004, c: 4 }); noise(o, 0, .3, { f: J(6700, .15), q: 6, g: .5, a: .0004, c: 4 }); crackle(o, .008, .2, 22, 1800, 7500, .5); noise(o, 0, .05, { f: J(1500, .2), q: .6, g: .9, c: 5 }); },
      metal(o) { noise(o, 0, .006, { ty: 'h', f: 3400, g: 1.7, a: .0002 }); for (const f of [2900, 4700, 6900]) noise(o, 0, R(.3, .5), { f: J(f, .1), q: 9, g: .9, a: .0004, c: 4 }); noise(o, 0, .06, { f: J(1200, .2), q: .7, g: 1, c: 5 }); if (rnd() < .6) noise(o, .02, .14, { f: 3200, f2: 5200, q: 2, g: .5, a: .03, c: 3 }); },
      soft(o) { noise(o, 0, R(.05, .09), { f: J(2300, .25), f2: 900, q: .7, g: 1.1, a: .002, c: 4 }); noise(o, .01, .1, { ty: 'l', f: 800, g: .9, a: .003, c: 5 }); chirp(o, 0, .06, J(130, .2), 70, .7); } },
    torch: {
      wood(o) { hit(o, 0, 'plastic', 0, .9, 1, .8); hit(o, 0, 'wood', 0, .7); modal(o, R(.015, .03), [[J(3300, .1), .25, .04]]); },
      stone(o) { hit(o, 0, 'plastic', 0, 1, 1, .9); noise(o, 0, .05, { f: J(2200, .25), q: .6, g: 1 }); crackle(o, .01, .1, 9, 1500, 6000, .4); modal(o, R(.015, .03), [[J(3300, .1), .3, .05], [J(5200, .1), .2, .03]]); },
      metal(o) { hit(o, 0, 'plastic', 0, .8); hit(o, 0, 'metal', 1, .5, .9, 1.1); noise(o, 0, .05, { f: J(1500, .3), q: .6, g: .8 }); modal(o, R(.015, .03), [[J(3300, .1), .3, .06]]); },
      soft(o) { hit(o, 0, 'fabric', 0, 1); hit(o, 0, 'plastic', 0, .35); modal(o, R(.015, .03), [[J(3300, .1), .15, .04]]); } }
  };
  const TL = { sledge: .8, axe: .5, crow: .55, torch: .22, blade: .4 }, TG = { sledge: .62, axe: .5, crow: .42, torch: .3, blade: .46 };
  for (const t in TOOL) for (const k in TOOL[t]) def(`tool_${t}_${k}`, 5, () => { const o = mk(TL[t] + (k === 'metal' ? .5 : 0)); TOOL[t][k](o); return t === 'sledge' ? sat(finish(o, 1), 1.4) : o; }, { g: TG[t], ref: t === 'sledge' ? 5 : 3.5 });
  // a car going through boards, into masonry, into a trunk, over a kerb
  for (const [s, si] of [['m', 1], ['l', 2]]) {
    def('crash_wood_' + s, 3, () => { const o = mk(1.6 + si * .6); chirp(o, 0, .16, J(120, .12), 48, .6, { c: 5 }); noise(o, 0, .1 + si * .05, { f: J(1500, .2), f2: 600, q: .5, g: 1.6, a: .0006, c: 4 }); cloud(12 + si * 9, .22 + si * .2, 1.3, (u, a) => snap(o, u, a * R(.5, 1.3), R(.5, 1.25))); creak(o, .03, .35 + si * .15, R(70, 120), 3, [[J(420), 1, .04], [J(880), .9, .03], [J(1700), .6, .02]]); noise(o, .01, .4 + si * .2, { f: 900, f2: 500, q: .7, g: .9, a: .01, c: 4 }); cloud(12 + si * 10, 1 + si * .5, .9, (u, a) => hit(o, .15 + u * .9, 'wood', rnd() * 3 | 0, a * R(.15, .55), .95, R(.7, 1.4))); crackle(o, .05, 1.2, 80, 1500, 6500, .35); return sat(finish(o, 1), 1.6); }, { g: .75 + si * .12, ref: 6 + si * 4 });
    def('crash_stone_' + s, 3, () => { const o = mk(1.8 + si * .7); BREAK.brick(o, si); BREAK.concrete(o, si); noise(o, 0, .06, { f: 2200, q: .5, g: 2, a: .0005, c: 5 }); cloud(8 + si * 8, .9 + si * .5, .8, (u, a) => hit(o, .2 + u, 'brick', rnd() * 3 | 0, a * R(.3, .9), 1, R(.6, 1.3))); return sat(finish(o, 1), 1.7); }, { g: .8 + si * .12, ref: 6 + si * 4 });
  }
  def('crash_tree', 3, () => { const o = mk(1.9); hit(o, 0, 'wood', 2, 1.2, 1, .8); chirp(o, 0, .16, J(110, .1), 48, .8); noise(o, 0, .08, { f: J(1200, .2), q: .6, g: 1.4, c: 5 }); for (let i = 0; i < 5; i++) snap(o, R(.01, .3), R(.3, .9), R(.5, 1)); rustle(o, .06, 1.5, .8, 4200); return sat(finish(o, 1), 1.4); }, { g: .8, ref: 8 });
  def('car_thump', 4, () => { const o = mk(.6); chirp(o, 0, .13, J(105, .15), 52, .9); noise(o, 0, .06, { ty: 'l', f: J(1500, .25), g: 1.1, c: 5 }); hit(o, .012, 'rubber', 2, .8); const t = R(.05, .12); hit(o, t, 'metal', 1, .16, .7, .8); chirp(o, t, .08, 90, 55, .4); for (let i = 0; i < 4; i++) hit(o, t + R(.02, .25), pick(['plastic', 'metal']), 0, R(.03, .12), .8); return o; }, { g: .5, ref: 3.5 });
  // tyres on loose ground: stones thrown about, or the hush of grass
  def('roll_gravel', 1, () => { const o = mk(3.4); noise(o, 0, 3.4, { f: 750, q: .5, g: .5, c: .01 }); crackle(o, 0, 3.35, 900, 900, 5200, .9); cloud(60, 3.2, 1, u => hit(o, u, 'concrete', 0, R(.1, .5), .9, R(.8, 1.8))); return loopify(o, .4); }, { g: .3, ref: 3.5, loop: 1, sr: 16000 });
  def('roll_grass', 1, () => { const o = mk(3.4); noise(o, 0, 3.4, { f: 2700, q: .45, g: .7, c: .01, am: s => .75 + .25 * Math.sin(s * 14.8) }); noise(o, 0, 3.4, { ty: 'l', f: 260, g: .8, c: .01 }); crackle(o, 0, 3.35, 260, 2200, 7000, .5); return loopify(o, .4); }, { g: .22, ref: 3, loop: 1, sr: 16000 });
  // ivy: flat dry leaves that slap a wall, over a scratch of stems
  def('ivy_brush', 6, () => { const o = mk(.7); rustle(o, 0, R(.35, .6), 1, R(3000, 4300)); cloud(10 + rnd() * 8, .4, 1, (u, a) => noise(o, u, R(.008, .02), { f: RL(1200, 3000), q: 1.4, g: a * R(.2, .8), a: .001, c: 5 })); for (let i = 0; i < 2; i++) modal(o, R(.02, .4), [[RL(700, 1500), R(.1, .3), .02]]); return o; }, { g: .24, ref: 1.8 });
  const out = (n, len, fn, g = .26) => def('draw_' + n, 4, () => { const o = mk(len); noise(o, 0, R(.14, .22), { f: J(1500, .25), f2: 900, q: .5, g: .5, a: .05, c: 3 }); fn(o); return o; }, { g, ref: 2 });
  out('pistol', .45, o => { noise(o, .05, .09, { f: 2300, q: .7, g: .5, a: .03 }); latch(o, R(.14, .18), .7, 1.05); }); out('long', .6, o => { hit(o, R(.08, .12), 'wood', 0, .5, .8, .8); latch(o, R(.2, .26), .8, .7); hit(o, R(.24, .3), 'metal', 0, .15, .8, .8); }); out('launcher', .7, o => { hit(o, .1, 'metal', 1, .35, .7, .6); hit(o, R(.24, .3), 'plastic', 1, .7); latch(o, .33, .6, .6); });
  out('grenade', .4, o => { hit(o, R(.08, .12), 'metal', 0, .35, .9, .9); modal(o, .15, [[J(4200), .3, .12]]); }); out('tool', .5, o => { hit(o, R(.1, .15), 'wood', 0, .7, .8, .7); hit(o, R(.11, .17), 'metal', 1, .12, .8, 1.2); noise(o, .16, .1, { f: 700, q: .8, g: .4, a: .02 }); }); out('crowbar', .7, o => { modal(o, R(.1, .15), [[J(2100), .5, .3], [J(3650), .35, .2], [J(980), .3, .1]]); noise(o, .12, .05, { f: 2200, q: .8, g: .4 }); }); out('torch', .35, o => { hit(o, R(.08, .12), 'plastic', 0, .8); });
  def('battery_in', 3, () => { const o = mk(.75); latch(o, 0, .4, 1.2); for (const t of [R(.14, .18), R(.28, .33)]) { noise(o, t - .05, .05, { f: 2600, q: .9, g: .3, a: .02 }); hit(o, t, 'metal', 0, .3, .8, 1.5); hit(o, t, 'plastic', 0, .6); } creak(o, .42, .1, 260, .8, [[J(2100), 1, .015]]); latch(o, .54, .8, 1.1); return o; }, { g: .28, ref: 1.6 });

  // ---- guns ----
  // cr crack brightness, lo body frequency, d body length, dr drive, tl tail length, th tail level
  const ARMYGUN = { cannon: 1, autocannon: 1, heavy: 1 };
  const GUN = { pistol: { cr: 2600, lo: 150, d: .16, dr: 3, tl: 1.3 }, revolver: { cr: 2100, lo: 115, d: .24, dr: 4, tl: 1.8 }, rifle: { cr: 3000, lo: 92, d: .26, dr: 4.5, tl: 2.5 }, shotgun: { cr: 1500, lo: 74, d: .34, dr: 5, tl: 2.1 }, smg: { cr: 3100, lo: 175, d: .1, dr: 2.6, tl: .9 },
    sniper: { cr: 3500, lo: 66, d: .42, dr: 5.6, tl: 3.4 }, magnum: { cr: 2200, lo: 98, d: .28, dr: 4.6, tl: 2 }, assault: { cr: 3300, lo: 128, d: .13, dr: 3.6, tl: 1.3 }, lmg: { cr: 2700, lo: 104, d: .15, dr: 4, tl: 1.4 }, double: { cr: 1350, lo: 62, d: .42, dr: 5.4, tl: 2.4 }, lever: { cr: 2500, lo: 100, d: .25, dr: 4.4, tl: 2.1 }, minigun: { cr: 3400, lo: 140, d: .07, dr: 3.6, tl: .8 }, heavy: { cr: 1900, lo: 88, d: .17, dr: 4.6, tl: 1.6 }, autocannon: { cr: 1300, lo: 62, d: .3, dr: 5.5, tl: 2.4 }, cannon: { cr: 800, lo: 36, d: .95, dr: 7, tl: 5.2 } };
  for (const k in GUN) {
    const G = GUN[k];
    def(`gun_${k}`, 4, () => {
      const o = mk(G.d * 2.6 + .1), a = J(.0009, .2) * SR | 0; for (let i = 0; i < a * 2; i++) o[i] += 1.6 * (1 - i / a);          // muzzle N-wave
      noise(o, .0004, R(.035, .065), { ty: 'h', f: J(G.cr, .15), g: R(2.1, 3), a: .0002, c: 5 }); noise(o, .0006, G.d * R(.85, 1.2), { f: J(G.cr * .55, .15), f2: J(480, .15), q: .35, g: R(2.6, 3.4), a: .0004, c: 6 }); noise(o, .002, G.d * 2.2, { ty: 'l', f: 900, f2: 160, g: 1.2, a: .002, c: 6 });
      chirp(o, 0, G.d * 1.1, G.lo * 1.9, G.lo * .55, 1.25, { c: 6, k: 2 }); finish(o, 1); sat(o, G.dr);
      modal(o, R(.03, .05), [[J(2700), .09, .05], [J(4100), .07, .035], [J(1350), .08, .05]]); return o;                             // action cycling
    }, { g: { smg: .95, pistol: 1.1, assault: 1, lmg: 1.05, minigun: .62, sniper: 1.55, heavy: 1.05, cannon: 1.5 }[k] || 1.3, ref: { cannon: 45, autocannon: 26, heavy: 20 }[k] || 16, core: ARMYGUN[k] ? 0 : 1, peak: .97 });
    def(`tail_${k}`, 2, () => {       // the shot coming back from the trees
      const o = mk(G.tl); noise(o, .01, G.tl, { ty: 'l', f: 1500, f2: 190, g: .7, a: .03, c: 6 }); for (let i = 0; i < 9; i++) { const t = R(.05, G.tl * .5); noise(o, t, R(.08, .25), { f: R(350, 1500), q: .5, g: .6 * Math.exp(-t * 3), a: .012, c: 5 }); } chirp(o, 0, .6, G.lo, 40, .3); return o;
    }, { g: k === 'cannon' ? .8 : .42, ref: k === 'cannon' ? 60 : 22, sr: 24000 });
  }
  // ---- the far-out weapons (bonkers.js) ----
  // a sweeping tone whose colour comes from a second one that bends it: m how much faster that one runs, i how far it bends
  const fm = (o, t, d, f, f2, g, { m = 1.5, i = 2, i2 = 0, a = .002, c = 5, k = 3, vib = 0, vf = 30 } = {}) => { const s0 = t * SR | 0, n = Math.min(d * SR | 0, o.length - s0), na = Math.max(1, a * SR); let p = 0, q = 0; for (let j = 0; j < n; j++) { const u = j / n, w = (f2 + (f - f2) * Math.exp(-k * u * 3)) * (1 + vib * Math.sin(TAU * vf * j / SR)); p += TAU * w / SR; q += TAU * w * m / SR; let e = (j < na ? j / na : 1) * Math.exp(-c * u); if (n - j < 64) e *= (n - j) / 64; o[s0 + j] += Math.sin(p + (i + (i2 - i) * u) * Math.sin(q)) * e * g; } };
  const zapS = (o, t, d, n, g) => { for (let j = 0; j < n; j++) { const u = t + d * Math.pow(rnd(), 1.4); noise(o, u, R(.003, .014), { ty: 'h', f: RL(1800, 5200), g: g * R(.4, 1.3), a: .0002, c: 5 }); noise(o, u, R(.01, .03), { f: RL(500, 1800), q: 1.2, g: g * .6, a: .0003 }); } };
  const boom = (o, t, d, f, g) => { chirp(o, t, d, f * 2.2, f * .6, g, { c: 5 }); noise(o, t, d * .7, { ty: 'l', f: 1300, f2: 110, g: g * 1.6, a: .001, c: 5 }); };
  def('ray_shot', 4, () => { const o = mk(.55); fm(o, 0, .3, J(2300), 260, 1, { m: .5, i: 1.6, vib: .1, vf: J(46), c: 3.4, k: 1.6 }); fm(o, .02, .4, J(1500), 180, .5, { m: 2.01, i: 1, vib: .14, vf: 38, c: 4, k: 1.4 }); noise(o, 0, .05, { f: 2600, q: .6, g: .8 }); chirp(o, 0, .1, 210, 70, .7); return sat(finish(o, 1), 1.3); }, { g: .42, ref: 10, core: 1 });
  def('ray_dust', 3, () => { const o = mk(1.3); noise(o, 0, 1.1, { f: 900, f2: 5200, q: .7, g: .8, a: .05, c: 3 }); crackle(o, .02, 1, 120, 2500, 9000, .7); fm(o, 0, .7, 300, 1500, .25, { m: 1.01, i: 3, vib: .2, vf: 24, a: .05, c: 3 }); return o; }, { g: .42, ref: 6 });
  def('plasma_shot', 5, () => { const o = mk(.34); fm(o, 0, .16, J(880), 150, 1, { m: 1.41, i: 3, i2: .5, c: 4 }); noise(o, 0, .12, { f: J(2300), f2: 500, q: .7, g: 1.3, c: 5 }); chirp(o, 0, .1, 190, 62, 1); return sat(finish(o, 1), 1.8); }, { g: .4, ref: 10, core: 1 });
  def('plasma_hit', 4, () => { const o = mk(.6); noise(o, 0, .07, { ty: 'l', f: 1800, f2: 300, g: 1.6, a: .0005 }); noise(o, .01, .5, { ty: 'h', f: 3200, f2: 5600, g: .55, a: .01, c: 4 }); crackle(o, .02, .35, 22, 2000, 7000, .5); chirp(o, 0, .1, 150, 60, .7); return o; }, { g: .34, ref: 5 });
  def('plasma_vent', 2, () => { const o = mk(1.1); noise(o, 0, 1.05, { ty: 'h', f: 2600, f2: 1500, g: 1, a: .04, c: 3 }); noise(o, 0, .8, { f: 900, q: .5, g: .5, a: .03, c: 4 }); latch(o, .02, .5, .8); return o; }, { g: .22, ref: 2 });
  def('portal_shot', 3, () => { const o = mk(.6); fm(o, 0, .36, 240, 900, 1, { m: 1.005, i: 2.5, a: .01, c: 3.4, k: 1 }); noise(o, 0, .3, { f: 600, f2: 3000, q: 1, g: .8, a: .01, c: 4 }); chirp(o, 0, .12, 170, 58, 1); return o; }, { g: .4, ref: 8, core: 1 });
  def('portal_open', 3, () => { const o = mk(1.4); noise(o, 0, 1.2, { f: 300, f2: 2400, q: 1.4, g: 1, a: .12, c: 3, am: s => .6 + .4 * Math.sin(s * 60) }); fm(o, 0, 1.2, 110, 220, .8, { m: 1.5, i: 3, i2: .3, a: .06, c: 2.6, k: 1, vib: .02, vf: 7 }); chirp(o, .02, .3, 90, 44, 1); return o; }, { g: .42, ref: 6 });
  def('portal_fizz', 3, () => { const o = mk(.8); noise(o, 0, .5, { f: 3000, f2: 420, q: 1, g: 1, c: 4 }); zapS(o, 0, .5, 16, .7); fm(o, 0, .4, 700, 90, .5, { m: 1.5, i: 3, c: 4 }); return o; }, { g: .34, ref: 5 });
  def('portal_pass', 4, () => { const o = mk(.9); noise(o, 0, .7, { f: 420, f2: 2600, q: 1.1, g: 1.3, a: .1, c: 4 }); noise(o, .1, .6, { ty: 'l', f: 500, f2: 120, g: 1.2, a: .05, c: 4 }); fm(o, .02, .55, 180, 420, .5, { m: 1.01, i: 2, a: .05, c: 4 }); return o; }, { g: .5, ref: 5, core: 1 });
  def('portal_hum', 1, () => { const o = mk(3.4); for (const [f, g] of [[82, .8], [123.4, .5], [165.2, .3]]) fm(o, 0, 3.4, f, f, g, { m: 2.003, i: .8, a: .01, c: 0, vib: .004, vf: .9 }); noise(o, 0, 3.4, { f: 1100, q: 1.2, g: .28, c: .01, am: s => .6 + .4 * Math.sin(s * 5.5) }); return loopify(o, .4); }, { g: .13, ref: 2.2, loop: 1 });
  def('rail_charge', 1, () => { const o = mk(1.4); fm(o, 0, 1.4, 640, 640, .6, { m: .5, i: 1.4, a: .001, c: 0 }); fm(o, 0, 1.4, 1284, 1284, .22, { m: 1.003, i: .8, a: .001, c: 0 }); noise(o, 0, 1.4, { f: 2400, q: 1.5, g: .3, c: .01, am: s => .5 + .5 * Math.sin(s * 314) }); noise(o, 0, 1.4, { ty: 'l', f: 160, g: .8, c: .01 }); return loopify(o, .25); }, { g: .2, ref: 4, loop: 1 });
  def('rail_shot', 3, () => { const o = mk(2.6); for (let j = 0; j < 40; j++) o[j] += 1.8 * (1 - j / 20); noise(o, .0003, .06, { ty: 'h', f: 3000, g: 3, a: .0002 }); boom(o, 0, .6, 62, 1.8); fm(o, 0, .7, 3400, 130, .8, { m: .5, i: 2, c: 5, k: 2 }); finish(o, 1); sat(o, 3.2); noise(o, .05, 2.4, { ty: 'l', f: 1500, f2: 180, g: .34, a: .03, c: 5 }); zapS(o, .05, 1, 26, .16); return o; }, { g: 1.15, ref: 24, core: 1, peak: .97 });
  def('rail_hit', 4, () => { const o = mk(.9); noise(o, 0, .03, { ty: 'h', f: 2600, g: 2, a: .0002 }); boom(o, 0, .22, 80, 1.1); crackle(o, .01, .6, 40, 1200, 7000, .6); return sat(finish(o, 1), 1.8); }, { g: .6, ref: 9 });
  // the sword: mains hum with a rough edge, pitched up by how fast it moves
  def('saber_hum', 1, () => { const o = mk(3.2); for (const [f, g, i] of [[92, 1, 1.4], [92.7, .7, 1.1], [184.6, .3, .8]]) fm(o, 0, 3.2, f, f, g, { m: 2, i, a: .001, c: 0 }); noise(o, 0, 3.2, { f: 460, q: 1.4, g: .3, c: .01, am: s => .5 + .5 * Math.sin(s * TAU * 92) }); return loopify(o, .4); }, { g: .15, ref: 2.5, loop: 1, core: 1 });
  def('saber_on', 2, () => { const o = mk(.85); noise(o, 0, .06, { f: 2600, q: .7, g: 1.2, a: .0005 }); fm(o, .01, .75, 40, 92, 1.1, { m: 2, i: 3.4, i2: 1.2, a: .03, c: 2, k: 1.2 }); noise(o, .01, .4, { f: 500, f2: 3400, q: 1, g: .9, a: .08, c: 3 }); zapS(o, 0, .3, 8, .4); return o; }, { g: .42, ref: 4, core: 1 });
  def('saber_off', 2, () => { const o = mk(.6); fm(o, 0, .5, 96, 34, 1, { m: 2, i: 1.4, i2: 3, c: 3, k: .8 }); noise(o, 0, .4, { f: 2600, f2: 300, q: 1, g: .8, a: .01, c: 4 }); return o; }, { g: .34, ref: 3 });
  def('saber_swing', 5, () => { const o = mk(.46), f = J(96, .05); fm(o, 0, .42, f, f * 1.05, 1, { m: 2, i: 2.4, a: .11, c: 2.6, k: 1, vib: .16, vf: 4.6 }); noise(o, 0, .4, { f: J(520), f2: 1500, q: 1.2, g: .9, a: .13, c: 4 }); return o; }, { g: .42, ref: 3, core: 1 });
  def('saber_hit', 5, () => { const o = mk(.8); noise(o, 0, .03, { ty: 'h', f: 2400, g: 1.6, a: .0003 }); zapS(o, 0, .3, 14, 1); noise(o, .01, .6, { ty: 'h', f: 3400, f2: 5200, g: .5, a: .01, c: 4 }); fm(o, 0, .22, J(210), 88, 1, { m: 2, i: 4, i2: 1, c: 3 }); chirp(o, 0, .1, 150, 60, .7); return sat(finish(o, 1), 1.4); }, { g: .5, ref: 5 });
  def('saber_block', 4, () => { const o = mk(.6); noise(o, 0, .025, { ty: 'h', f: 3000, g: 1.8, a: .0002 }); fm(o, 0, .4, J(420), 100, 1, { m: 1.41, i: 5, i2: 1, c: 4, k: 2 }); zapS(o, 0, .25, 12, .9); return sat(finish(o, 1), 1.4); }, { g: .5, ref: 5 });
  def('grav_loop', 1, () => { const o = mk(3.2); fm(o, 0, 3.2, 58, 58, 1, { m: 3.01, i: 1.2, a: .001, c: 0, vib: .03, vf: 6.25 }); fm(o, 0, 3.2, 116.5, 116.5, .45, { m: 1.5, i: 1.6, a: .001, c: 0, vib: .02, vf: 5 }); noise(o, 0, 3.2, { f: 700, q: 2, g: .4, c: .01, am: s => .5 + .5 * Math.sin(s * TAU * 6.25) }); return loopify(o, .4); }, { g: .26, ref: 4, loop: 1 });
  def('grav_grab', 3, () => { const o = mk(.5); fm(o, 0, .4, 70, 190, 1, { m: 1.5, i: 3, i2: .5, a: .02, c: 3, k: 1 }); noise(o, 0, .3, { f: 1800, f2: 500, q: 1, g: .8, a: .06, c: 4 }); hit(o, .02, 'metal', 0, .2, .6, .8); return o; }, { g: .42, ref: 4 });
  def('grav_drop', 2, () => { const o = mk(.4); fm(o, 0, .35, 170, 60, 1, { m: 1.5, i: 2, c: 4, k: 1 }); return o; }, { g: .28, ref: 3 });
  def('grav_throw', 3, () => { const o = mk(.8); boom(o, 0, .3, 66, 1.4); fm(o, 0, .3, 520, 70, .8, { m: 1.5, i: 3, c: 4 }); noise(o, 0, .5, { f: 900, f2: 260, q: .6, g: 1, a: .01, c: 4 }); return sat(finish(o, 1), 1.6); }, { g: .6, ref: 8, core: 1 });
  def('hole_shot', 2, () => { const o = mk(1.2); boom(o, 0, .45, 46, 1.6); fm(o, 0, .9, 340, 38, 1, { m: 1.01, i: 4, i2: 1, c: 3.5, k: 1.4 }); noise(o, 0, .5, { f: 1200, f2: 200, q: .6, g: .9, a: .003 }); return sat(finish(o, 1), 1.8); }, { g: .7, ref: 12, core: 1 });
  def('hole_open', 2, () => { const o = mk(1.4); noise(o, 0, 1.2, { f: 3600, f2: 120, q: .7, g: 1.4, a: .2, c: 3 }); fm(o, 0, 1.3, 200, 30, 1.1, { m: 1.5, i: 3, a: .04, c: 2.4, k: 1 }); return o; }, { g: .7, ref: 12 });
  def('hole_loop', 1, () => { const o = mk(3); fm(o, 0, 3, 41, 41, 1.3, { m: 1.503, i: 2.2, a: .001, c: 0, vib: .05, vf: 3 }); noise(o, 0, 3, { ty: 'l', f: 300, g: 1.6, c: .01, am: s => .7 + .3 * Math.sin(s * TAU * 3) }); noise(o, 0, 3, { f: 1500, q: .8, g: .5, c: .01, am: s => .5 + .5 * Math.sin(s * TAU * 5.33) }); crackle(o, 0, 2.9, 60, 900, 4000, .4); return loopify(o, .4); }, { g: .7, ref: 10, loop: 1 });
  def('hole_end', 2, () => { const o = mk(2.6); noise(o, 0, .3, { f: 300, f2: 5000, q: .8, g: 1, a: .24, c: 1 }); boom(o, .28, 1.4, 34, 2.4); noise(o, .28, 2.2, { ty: 'l', f: 900, f2: 90, g: 1.2, a: .004, c: 4 }); return sat(finish(o, 1), 2); }, { g: 1, ref: 20 });
  def('tesla_arc', 7, () => { const o = mk(.3); zapS(o, 0, .14, 9, 1.1); noise(o, 0, .2, { f: J(1500, .3), q: .6, g: 1.1, a: .0004, c: 4, am: s => Math.sin(s * TAU * 120) > -.2 ? 1 : .2 }); noise(o, 0, .02, { ty: 'h', f: 3400, g: 1.7, a: .0002 }); chirp(o, 0, .08, J(130), 60, .8); return sat(finish(o, 1), 1.7); }, { g: .42, ref: 9, core: 1 });
  def('sofa_shot', 4, () => { const o = mk(1.1); chirp(o, 0, .3, J(190), 48, 1.6, { c: 4 }); noise(o, 0, .1, { ty: 'l', f: 1100, g: 1.6, a: .0008 }); noise(o, .02, .7, { f: 700, f2: 240, q: .6, g: .8, a: .02, c: 4 }); hit(o, .03, 'fabric', 2, .9); creak(o, .12, .2, 210, .3, HB()); return sat(finish(o, 1), 1.8); }, { g: .85, ref: 14, core: 1 });
  def('sofa_load', 2, () => { const o = mk(.6); hit(o, .02, 'fabric', 2, 1); hit(o, .1, 'wood', 1, .6); creak(o, .1, .18, 240, .5, HB()); latch(o, .34, .6, .7); return o; }, { g: .34, ref: 2 });
  def('sofa_hit', 5, () => { const o = mk(1.1); hit(o, 0, 'fabric', 2, 1.3); hit(o, .004, 'wood', 2, 1); chirp(o, 0, .14, 120, 46, 1); for (let i = 0; i < 4; i++) snap(o, R(.01, .2), R(.2, .7), R(.6, 1.2)); noise(o, .03, .8, { f: 1500, q: .6, g: .2, a: .02 }); return sat(finish(o, 1), 1.4); }, { g: .75, ref: 9 });
  def('sky_call', 2, () => { const o = mk(.9); for (let i = 0; i < 3; i++) { fm(o, i * .13, .08, 1250 + i * 180, 1250 + i * 180, .5, { m: 1, i: .4, c: 1 }); noise(o, i * .13, .09, { f: 2400, q: 1, g: .5, c: 2 }); } noise(o, .4, .4, { f: 1800, q: .8, g: .5, a: .004, c: 3, am: s => rnd() }); return o; }, { g: .24, ref: 3, core: 1 });
  def('sky_rise', 1, () => { const o = mk(2.1); fm(o, 0, 2.05, 60, 60, .7, { m: 1.5, i: .5, i2: 5, a: 1.2, c: 0 }); const n = 2.05 * SR | 0; let p = 0; for (let i = 0; i < n; i++) { const u = i / n; p += TAU * (120 + 780 * u * u) / SR; o[i] += Math.sin(p + 1.5 * Math.sin(p * .5)) * u * u * .6 * (n - i < 200 ? (n - i) / 200 : 1); } noise(o, 0, 2.05, { f: 400, f2: 5000, q: .8, g: .8, a: 1.7, c: .3 }); return o; }, { g: .6, ref: 16 });
  def('sky_beam', 2, () => { const o = mk(3); noise(o, 0, .05, { ty: 'h', f: 2600, g: 2.4, a: .0004 }); boom(o, 0, 1.3, 40, 2.4); noise(o, 0, 1.5, { f: 1400, f2: 700, q: .4, g: 1.6, a: .01, c: 1.2, am: s => .75 + .25 * Math.sin(s * TAU * 55) }); fm(o, 0, 1.6, 55, 55, 1.2, { m: 2, i: 4, c: 1.4 }); finish(o, 1); sat(o, 2.2); noise(o, .9, 2, { ty: 'l', f: 800, f2: 120, g: .4, a: .3, c: 4 }); return o; }, { g: 1.2, ref: 30, peak: .97 });
  // ---- swords and throwing stars ----
  def('sword_swing', 5, () => { const o = mk(.4); noise(o, 0, .36, { f: J(620), f2: 2300, q: 1.5, g: 1.1, a: .13, c: 4.4 }); noise(o, .05, .24, { f: J(4200), q: 3, g: .16, a: .08, c: 4 }); return o; }, { g: .3, ref: 2.4, core: 1 });
  def('sword_heavy', 4, () => { const o = mk(.6); noise(o, 0, .55, { f: J(300), f2: 1100, q: 1.3, g: 1.2, a: .22, c: 4.5 }); noise(o, .08, .36, { f: J(3300), q: 3, g: .13, a: .12, c: 4 }); return o; }, { g: .38, ref: 2.6, core: 1 });
  def('katana_swing', 5, () => { const o = mk(.3); noise(o, 0, .27, { f: J(1100), f2: 4200, q: 1.9, g: 1.1, a: .1, c: 5 }); noise(o, .03, .16, { ty: 'h', f: 5200, g: .16, a: .05, c: 4 }); return o; }, { g: .28, ref: 2.4, core: 1 });
  def('sword_clang', 5, () => { const o = mk(.8); TOOL.blade.metal(o); noise(o, .02, .3, { f: J(3000), f2: 4600, q: 2.5, g: .6, a: .02, c: 4 }); chirp(o, 0, .06, 190, 90, .5); return o; }, { g: .5, ref: 5 });
  def('draw_sword', 3, () => { const o = mk(.6); noise(o, 0, .34, { f: 2400, f2: 5400, q: 2.2, g: 1, a: .12, c: 2.6, am: s => .75 + .25 * rnd() }); noise(o, .3, .22, { f: J(5600), q: 8, g: .5, a: .004, c: 4 }); return o; }, { g: .26, ref: 2, core: 1 });
  def('star_throw', 4, () => { const o = mk(.3); noise(o, 0, .22, { f: J(1700), f2: 3600, q: 1.8, g: 1, a: .05, c: 4, am: s => .55 + .45 * Math.sin(s * TAU * 44) }); return o; }, { g: .28, ref: 2, core: 1 });
  def('star_draw', 3, () => { const o = mk(.3); for (let i = 0; i < 3; i++) noise(o, .02 + i * R(.03, .06), .05, { f: J(4800, .15), q: 5, g: .8, a: .0006, c: 5 }); noise(o, 0, .14, { f: 1500, q: .7, g: .4, a: .03, c: 3 }); return o; }, { g: .22, ref: 1.8 });
  // ---- spells (magic.js) and wizards ----
  const dustS = (o, t, d, n, g, lo = 4200, hi = 9500) => { for (let j = 0; j < n; j++) noise(o, t + d * Math.pow(rnd(), 1.3), R(.012, .05), { f: R(lo, hi), q: 7, g: g * R(.3, 1), a: .001, c: 4 }); };
  def('mg_pick', 3, () => { const o = mk(.22); noise(o, 0, .12, { f: 1500, f2: 3800, q: 2, g: .8, a: .02, c: 4 }); dustS(o, .02, .12, 6, .5); return o; }, { g: .2, ref: 2, core: 1 });
  def('mg_fizz', 3, () => { const o = mk(.5); noise(o, 0, .4, { f: 2600, f2: 600, q: .9, g: 1, a: .004, c: 4 }); crackle(o, 0, .35, 40, 2200, 7000, .5); return o; }, { g: .26, ref: 4 });
  def('mg_fire', 4, () => { const o = mk(.9); noise(o, 0, .7, { ty: 'l', f: J(700), f2: 200, g: 1.5, a: .03, c: 4 }); noise(o, 0, .45, { f: J(900), f2: 2400, q: .7, g: 1, a: .06, c: 4 }); chirp(o, 0, .22, 150, 62, .8); crackle(o, .05, .5, 26, 900, 4000, .5); return sat(finish(o, 1), 1.3); }, { g: .46, ref: 7 });
  def('mg_fire_hit', 4, () => { const o = mk(1.4); boom(o, 0, .5, 64, 1.2); noise(o, 0, 1.1, { ty: 'l', f: 1100, f2: 220, g: 1.1, a: .01, c: 4 }); crackle(o, .05, 1, 60, 700, 4200, .6); return sat(finish(o, 1), 1.6); }, { g: .6, ref: 10 });
  def('mg_bolt', 4, () => { const o = mk(.5); zapS(o, 0, .3, 18, 1); noise(o, 0, .3, { f: 900, f2: 3800, q: 1, g: .8, a: .1, c: 3, am: s => Math.sin(s * TAU * 100) > -.2 ? 1 : .25 }); return o; }, { g: .4, ref: 5 });
  def('mg_strike', 4, () => { const o = mk(1.3); noise(o, 0, .03, { ty: 'h', f: 2200, g: 3, a: .0002 }); zapS(o, 0, .35, 26, 1.4); boom(o, 0, .8, 58, 2); noise(o, .01, .9, { f: 1700, f2: 300, q: .4, g: 1.3, a: .001, c: 4 }); return sat(finish(o, 1), 2.4); }, { g: 1, ref: 18 });
  def('mg_frost', 4, () => { const o = mk(.6); noise(o, 0, .45, { ty: 'h', f: 3600, f2: 6400, g: .8, a: .03, c: 4 }); noise(o, 0, .3, { f: J(1200), f2: 2800, q: 1.2, g: .9, a: .03, c: 4 }); dustS(o, .05, .4, 14, .5); return o; }, { g: .34, ref: 5 });
  def('mg_frost_hit', 4, () => { const o = mk(.7); noise(o, 0, .04, { ty: 'h', f: 3000, g: 1.4, a: .0003 }); crackle(o, 0, .45, 60, 2600, 9000, .8); noise(o, 0, .1, { ty: 'l', f: 900, g: .9, c: 5 }); return o; }, { g: .42, ref: 6 });
  def('mg_freeze', 3, () => { const o = mk(1.3); noise(o, 0, .9, { ty: 'h', f: 2400, f2: 5600, g: .5, a: .2, c: 3 }); for (let i = 0; i < 12; i++) snap(o, .02 + .9 * (i / 12) ** 1.6 + R(0, .03), R(.2, .6), R(1.6, 2.8)); crackle(o, 0, 1.1, 70, 2200, 8000, .5); return o; }, { g: .44, ref: 6 });
  def('mg_ice_break', 4, () => { const o = mk(1.4); BREAK.glass(o, 1); for (let i = 0; i < 7; i++) snap(o, R(0, .12), R(.5, 1), R(1, 2)); noise(o, 0, .1, { ty: 'l', f: 1000, g: 1.3, a: .0006, c: 5 }); return sat(finish(o, 1), 1.3); }, { g: .6, ref: 8 });
  def('mg_lift', 3, () => { const o = mk(1.1); noise(o, 0, 1, { f: 500, f2: 2600, q: 1.6, g: 1, a: .3, c: 2.4, am: s => .7 + .3 * Math.sin(s * TAU * 9) }); fm(o, 0, 1, 90, 210, .5, { m: 1.5, i: 2, a: .2, c: 2, k: 1, vib: .02, vf: 6 }); dustS(o, .1, .8, 22, .4); return o; }, { g: .36, ref: 6 });
  def('mg_hex', 3, () => { const o = mk(.6); noise(o, 0, .45, { f: 800, f2: 3600, q: 1.6, g: 1, a: .06, c: 4, am: s => .55 + .45 * Math.sin(s * TAU * 27) }); fm(o, 0, .35, 260, 620, .35, { m: 1.41, i: 3, a: .03, c: 4, k: 1 }); dustS(o, .05, .4, 12, .4); return o; }, { g: .34, ref: 5 });
  def('mg_poof', 4, () => { const o = mk(.9); noise(o, 0, .5, { ty: 'l', f: J(1300), f2: 240, g: 1.6, a: .006, c: 4 }); chirp(o, 0, .14, 170, 60, .9); noise(o, .02, .7, { f: 2600, f2: 1200, q: .6, g: .35, a: .05, c: 3 }); dustS(o, .1, .6, 16, .3); return o; }, { g: .46, ref: 6 });
  def('mg_blink', 3, () => { const o = mk(.6); noise(o, 0, .22, { f: 600, f2: 5200, q: 1.1, g: 1.2, a: .14, c: 2 }); noise(o, .2, .3, { ty: 'l', f: 1500, f2: 200, g: 1.3, a: .002, c: 5 }); chirp(o, .2, .12, 160, 55, .8); return o; }, { g: .42, ref: 4, core: 1 });
  def('mg_ward', 2, () => { const o = mk(1.2); fm(o, 0, 1.1, 70, 140, .8, { m: 1.5, i: 2.4, i2: .4, a: .12, c: 2.6, k: 1, vib: .01, vf: 6 }); noise(o, 0, 1, { f: 900, f2: 3000, q: 1.4, g: .8, a: .2, c: 3 }); return o; }, { g: .36, ref: 4 });
  def('mg_ward_hit', 4, () => { const o = mk(.6); fm(o, 0, .4, J(210), 90, 1, { m: 1.41, i: 4, i2: .5, c: 4 }); noise(o, 0, .3, { f: 2200, f2: 900, q: .9, g: .9, a: .001, c: 4 }); zapS(o, 0, .2, 8, .6); return o; }, { g: .44, ref: 5 });
  def('mg_ward_off', 2, () => { const o = mk(.8); noise(o, 0, .7, { f: 3000, f2: 500, q: 1.2, g: .9, a: .02, c: 3 }); fm(o, 0, .6, 140, 60, .5, { m: 1.5, i: 1.5, c: 3 }); return o; }, { g: .26, ref: 4 });
  def('mg_gust', 4, () => { const o = mk(1.5); noise(o, 0, 1.4, { f: J(380), f2: 900, q: .7, g: 1.6, a: .08, c: 3.4 }); noise(o, 0, 1.1, { f: 1700, f2: 700, q: .8, g: .8, a: .06, c: 3, am: s => .7 + .3 * Math.sin(s * 37) }); chirp(o, 0, .2, 120, 45, 1); return o; }, { g: .66, ref: 8 });
  def('mg_meteor', 2, () => { const o = mk(1); noise(o, 0, .9, { ty: 'l', f: 260, f2: 900, g: 1.3, a: .4, c: 2 }); fm(o, 0, .9, 48, 80, .8, { m: 1.5, i: 3, a: .3, c: 2, k: 1 }); return o; }, { g: .46, ref: 6 });
  def('mg_meteor_fall', 2, () => { const o = mk(1.5), n = 1.38 * SR | 0; noise(o, 0, 1.4, { f: 500, f2: 1700, q: .8, g: 1.4, a: 1.1, c: .4 }); noise(o, 0, 1.4, { ty: 'l', f: 300, g: 1.6, a: 1, c: .4 }); for (let i = n; i < o.length; i++) o[i] *= Math.max(0, 1 - (i - n) / 900); return o; }, { g: .9, ref: 22 });
  def('mg_meteor_hit', 2, () => { const o = mk(3); noise(o, 0, .05, { ty: 'h', f: 1800, g: 2, a: .0003 }); boom(o, 0, 1.6, 34, 2.6); noise(o, .02, 2.8, { ty: 'l', f: 700, f2: 90, g: 1.6, a: .01, c: 3.4 }); cloud(18, 1.8, 1, (u, a) => hit(o, .2 + u, 'brick', rnd() * 3 | 0, a * R(.15, .5))); return sat(finish(o, 1), 2.4); }, { g: 1.2, ref: 28 });
  def('giant_step', 4, () => { const o = mk(1); chirp(o, 0, .3, 74, 30, 1.1); noise(o, 0, .5, { ty: 'l', f: J(190), f2: 60, g: 2.4, a: .008, c: 4 }); noise(o, .03, .7, { f: 900, f2: 300, q: .6, g: .3, a: .03, c: 4 }); dustS(o, .12, .7, 22, .3); return o; }, { g: .8, ref: 14 });
  def('mg_grow', 3, () => { const o = mk(.8); fm(o, 0, .65, 70, 230, 1, { m: 1.01, i: 2.4, a: .04, c: 2.6, k: .8, vib: .03, vf: 14 }); noise(o, 0, .6, { f: 400, f2: 1900, q: 1.2, g: .8, a: .1, c: 3 }); return o; }, { g: .36, ref: 5 });
  def('mg_shrink', 3, () => { const o = mk(.7); fm(o, 0, .55, 420, 80, 1, { m: 1.01, i: 2.4, a: .02, c: 3, k: .8, vib: .04, vf: 17 }); noise(o, 0, .5, { f: 2400, f2: 500, q: 1.2, g: .8, a: .03, c: 3 }); return o; }, { g: .34, ref: 5 });
  def('mg_stars', 4, () => { const o = mk(1.5); noise(o, 0, .3, { f: 700, f2: 2600, q: 1, g: .9, a: .05, c: 4 }); dustS(o, .04, 1.3, 70, .7, 3400, 9800); crackle(o, .05, 1.1, 60, 3000, 9000, .4); return o; }, { g: .36, ref: 6 });
  def('cell_out', 3, () => { const o = mk(.5); latch(o, 0, .7, 1); noise(o, .03, .35, { ty: 'h', f: 2200, f2: 3600, g: .5, a: .01, c: 4 }); fm(o, .02, .3, 480, 90, .35, { m: 1, i: 1, c: 3 }); hit(o, .05, 'metal', 0, .2, .7, .7); return o; }, { g: .3, ref: 2 });
  def('cell_in', 3, () => { const o = mk(.65); hit(o, 0, 'metal', 1, .35, .6, .8); latch(o, .06, .9, .8); fm(o, .12, .45, 90, 520, .4, { m: 1, i: 1.4, a: .1, c: 2.5, k: .8 }); return o; }, { g: .32, ref: 2 });
  out('cell', .7, o => { latch(o, R(.12, .16), .7, .8); fm(o, .16, .45, 80, 340, .4, { m: 1, i: 1.6, a: .12, c: 2.4, k: .8 }); });
  def('gun_glauncher', 4, () => { const o = mk(.9); chirp(o, 0, .16, 240, 70, 1.4); noise(o, 0, .06, { ty: 'l', f: J(1300), g: 1.3, c: 5 }); noise(o, .02, .5, { f: 900, f2: 300, q: .6, g: .5, a: .02, c: 5 }); hit(o, .03, 'metal', 1, .2); return sat(finish(o, 1), 1.8); }, { g: .75, ref: 12 });
  def('bow_draw', 3, () => { const o = mk(.8); creak(o, .02, .55, 190, .6, [[J(900), 1, .02], [J(1700), .5, .015]]); noise(o, 0, .6, { f: 1500, f2: 2300, q: 1, g: .16, a: .2, c: 2 }); return o; }, { g: .22, ref: 1.8 });
  def('bow_shot', 4, () => { const o = mk(.6); noise(o, 0, .03, { f: 2400, q: .6, g: 1, a: .0004 }); modal(o, 0, [[J(172), 1, .16], [J(341), .6, .1], [J(640), .3, .06]]); noise(o, .01, .22, { f: 3200, f2: 1100, q: .7, g: .55, a: .01, c: 5 }); return o; }, { g: .5, ref: 4 });
  def('arrow_hit', 4, () => { const o = mk(.6); hit(o, 0, 'wood', 0, 1); noise(o, 0, .012, { f: 2600, g: .8, a: .0003 }); const f = J(74, .1); for (let i = 0; i < 9; i++) modal(o, .02 + i / f, [[J(420, .03), .35 * .72 ** i, .02]]); return o; }, { g: .5, ref: 3 });
  def('nock', 3, () => { const o = mk(.2); latch(o, .01, .5, 1.6); hit(o, .01, 'plastic', 0, .5, 1, 1.5); return o; }, { g: .24, ref: 1.6 });
  def('lever', 3, () => { const o = mk(.55); latch(o, 0, .8, .8); noise(o, .03, .1, { f: 1900, q: .8, g: .4, a: .03 }); latch(o, .14, 1, .7); noise(o, .22, .1, { f: 2300, q: .8, g: .4, a: .03 }); latch(o, .33, 1.2, .6); return o; }, { g: .36, ref: 2 });
  def('latch_gun', 3, () => { const o = mk(.35); latch(o, 0, 1.1, .6); hit(o, .015, 'metal', 0, .3, .8, .7); hit(o, .02, 'wood', 0, .4); return o; }, { g: .36, ref: 2 });
  def('gas_twist', 3, () => { const o = mk(.6); for (let i = 0; i < 4; i++) creak(o, i * .1, .07, 420, .5, [[J(2300), 1, .012]]); noise(o, .3, .22, { ty: 'h', f: 4200, g: .5, a: .01, c: 4 }); return o; }, { g: .24, ref: 1.8 });
  def('scope_click', 3, () => { const o = mk(.08); latch(o, 0, .8, 1.7); return o; }, { g: .16, ref: 1.4 });
  def('flame_jet', 1, () => { const o = mk(2.6); noise(o, 0, 2.6, { ty: 'l', f: 420, g: 1, c: .01, am: s => .8 + .2 * Math.sin(s * 31) }); noise(o, 0, 2.6, { f: 1900, q: .4, g: .7, c: .01, am: s => .8 + .2 * Math.sin(s * 47 + 2) }); return loopify(o, .4); }, { g: .42, ref: 6, loop: 1 });
  def('flame_out', 3, () => { const o = mk(.5); noise(o, 0, .4, { ty: 'l', f: 900, f2: 160, g: 1, a: .01, c: 5 }); latch(o, .05, .4, .8); return o; }, { g: .3, ref: 4 });
  def('minigun_spin', 1, () => { const o = mk(1.6); for (let i = 0; i < 1.6 * 58; i++) modal(o, i / 58, [[J(900, .02), .22, .008], [J(2100, .02), .1, .005]]); noise(o, 0, 1.6, { f: 420, q: 1.4, g: .5, c: .01 }); return loopify(o, .2); }, { g: .3, ref: 5, loop: 1 });
  def('gun_launcher', 3, () => { const o = mk(1.4); chirp(o, 0, .3, 160, 46, 1.4); noise(o, 0, .09, { ty: 'l', f: 1900, g: 1.4, c: 5 }); noise(o, .03, 1.1, { f: 2600, f2: 800, q: .5, g: .7, a: .05, c: 4 }); hit(o, .02, 'metal', 1, .16); return sat(finish(o, 1), 2); }, { g: .85, ref: 12 });
  def('rocket', 1, () => { const o = mk(1.4); noise(o, 0, 1.4, { f: 1300, q: .4, g: 1, c: .01 }); noise(o, 0, 1.4, { ty: 'l', f: 260, g: 1, c: .01 }); return loopify(o, .3); }, { g: .4, ref: 7, loop: 1 });
  def('gun_dry', 3, () => { const o = mk(.15); modal(o, 0, [[J(3100), .8, .02], [J(1500), .6, .03]]); noise(o, 0, .005, { f: 3600, g: 1, a: .0002 }); return o; }, { g: .28, ref: 1.8, core: 1 });
  const mech = (n, fn, g = .32) => [n, 3, fn, { g, ref: 2, core: 1 }];
  for (const a of [
    mech('mag_out', () => { const o = mk(.4); latch(o, 0, .7); noise(o, .03, .14, { f: 2100, q: .7, g: .35, a: .04, c: 3 }); hit(o, .15, 'metal', 0, .12, .8, .8); return o; }),
    mech('mag_in', () => { const o = mk(.4); noise(o, 0, .09, { f: 1800, q: .7, g: .35, a: .04, c: 2 }); hit(o, .09, 'plastic', 1, .8); latch(o, .095, .9, .8); return o; }),
    mech('slide', () => { const o = mk(.45); noise(o, 0, .07, { f: 2700, q: .8, g: .5, a: .01 }); latch(o, .06, .8, .9); noise(o, .13, .05, { f: 3200, q: .8, g: .4, a: .01 }); latch(o, .17, 1.2, .75); modal(o, .17, [[1750, .2, .1]]); return o; }, .36),
    mech('bolt', () => { const o = mk(.8); latch(o, 0, .8, .8); noise(o, .05, .12, { f: 2000, q: .8, g: .45, a: .03 }); latch(o, .17, .9, .7); noise(o, .3, .12, { f: 2300, q: .8, g: .45, a: .03 }); latch(o, .43, 1.1, .65); latch(o, .52, .7, .9); return o; }, .36),
    mech('pump', () => { const o = mk(.6); noise(o, 0, .08, { f: 1500, q: .7, g: .7, a: .01 }); latch(o, .08, 1.1, .55); hit(o, .08, 'plastic', 1, .5); noise(o, .19, .08, { f: 1800, q: .7, g: .7, a: .01 }); latch(o, .28, 1.3, .5); hit(o, .28, 'plastic', 1, .5); return o; }, .42),
    mech('shell_in', () => { const o = mk(.3); hit(o, 0, 'plastic', 0, .8); noise(o, .02, .07, { f: 1900, q: .8, g: .4, a: .02 }); latch(o, .09, .7, .8); return o; }),
    mech('cylinder', () => { const o = mk(.6); latch(o, 0, .7); for (let i = 0; i < 8; i++) latch(o, .08 + i * .028 + i * i * .002, .35, 1.3); latch(o, .42, 1, .8); return o; }),
    mech('pin', () => { const o = mk(.5); latch(o, 0, .5, 1.4); modal(o, .02, [[J(4200), .5, .22], [J(6900), .3, .12]]); latch(o, .16, .6, 1.1); return o; })
  ]) def(...a);
  def('shell_casing', 6, () => { const o = mk(.8), f = RL(3300, 4800); let t = 0, g = 1, d = R(.13, .19); while (t < .65 && g > .05) { modal(o, t, [[f * J(1, .01), g, .11], [f * 1.68, g * .6, .07], [f * 2.5, g * .35, .04]]); noise(o, t, .003, { ty: 'h', f: 4500, g: g * .5, a: .0002 }); t += d; d *= .62; g *= .6; if (d < .012) break; } return o; }, { g: .16, ref: 1.6, core: 1 });
  def('shotshell', 4, () => { const o = mk(.5); let t = 0, g = 1; for (let i = 0; i < 4; i++) { hit(o, t, 'plastic', 0, g, 1, 1.4); t += .13 * .65 ** i; g *= .5; } return o; }, { g: .18, ref: 1.6 });
  for (const mat of MATS) def(`bullet_${mat}`, 3, () => { const o = mk(.55); noise(o, 0, .02, { ty: 'h', f: 2300, g: 1.1, a: .0002, c: 6 }); hit(o, 0, mat, 1, 1.1, 1.1, 1.2); if (mat === 'glass' || mat === 'ceramic') cloud(16, .35, 1.5, (u, a) => hit(o, u, mat, 0, a * R(.06, .26), 1, R(.9, 2))); else if (mat !== 'metal') crackle(o, .01, .3, 26, 1200, 6000, .32); return sat(finish(o, 1), 1.7); }, { g: .55, ref: 4, core: 1 });
  def('ricochet', 5, () => { const o = mk(.75), f = RL(2300, 4200), d = R(.35, .65); noise(o, 0, .012, { ty: 'h', f: 2600, g: 1, a: .0002 }); chirp(o, .002, d, f, f * R(.35, .6), .5, { c: 3.5, k: .7 }); chirp(o, .002, d, f * 1.51, f * .7, .22, { c: 4, k: .7 }); noise(o, .002, d, { f, f2: f * .5, q: 9, g: .5, c: 4 }); return o; }, { g: .34, ref: 5 });
  def('whiz', 4, () => { const o = mk(.3); noise(o, 0, .012, { ty: 'h', f: 3200, g: 1, a: .0002 }); noise(o, .004, .24, { f: 4200, f2: 1300, q: 2.4, g: .6, a: .02, c: 5 }); return o; }, { g: .3, ref: 2.5 });
  def('swing_light', 4, () => { const o = mk(.32); noise(o, 0, .3, { f: 700, f2: 1900, q: 1.6, g: 1, a: .13, c: 5 }); return o; }, { g: .22, ref: 2, core: 1 });
  def('swing_heavy', 4, () => { const o = mk(.48); noise(o, 0, .45, { f: 330, f2: 950, q: 1.4, g: 1, a: .2, c: 5 }); noise(o, .05, .35, { f: 1500, q: .6, g: .12, a: .15 }); return o; }, { g: .3, ref: 2, core: 1 });
  def('grenade_bounce', 4, () => { const o = mk(.5); hit(o, 0, 'metal', 0, .7, .7, .8); hit(o, 0, 'concrete', 0, .8); return o; }, { g: .38, ref: 3 });
  // Fuel and fire (fuel.js): what leaks, what warns, what goes off
  def('explosion_fuel', 3, () => { const o = mk(4.2); chirp(o, 0, 1.1, J(74, .1), 24, 2, { a: .012, c: 4 }); noise(o, 0, .5, { ty: 'l', f: 1500, f2: 240, g: 1.5, a: .006, c: 4 }); noise(o, .03, 3.6, { ty: 'l', f: 520, f2: 70, g: 1.5, a: .09, c: 4.5, am: t => .75 + .25 * Math.sin(t * 31 + Math.sin(t * 13) * 2) }); noise(o, .1, 2.4, { f: 900, f2: 260, q: .4, g: .35, a: .2, c: 4 }); crackle(o, .5, 2.8, 40, 700, 4200, .35); return sat(finish(o, 1), 1.7); }, { g: 1, ref: 14 });
  def('explosion_propane', 3, () => { const o = mk(3); noise(o, 0, .05, { ty: 'h', f: 1500, g: 2.2, a: .0003, c: 5 }); chirp(o, 0, .5, J(150, .1), 34, 2, { c: 5 }); noise(o, .004, .8, { ty: 'l', f: 3800, f2: 200, g: 1.5, a: .002, c: 6 }); modal(o, .01, [[J(410), .4, .5], [J(873), .3, .38], [J(1490), .2, .3], [J(2310), .12, .2]], .8); noise(o, .05, 1.1, { f: 2100, f2: 500, q: .6, g: .5, a: .03, c: 4 }); noise(o, .2, 2.4, { ty: 'l', f: 260, f2: 70, g: .5, a: .1, c: 4 }); return sat(finish(o, 1), 2); }, { g: 1, ref: 13 });
  def('explosion_gas', 3, () => { const o = mk(3.4); chirp(o, 0, .8, J(96, .1), 30, 2.1, { a: .008, c: 4 }); noise(o, 0, 1.2, { ty: 'l', f: 1300, f2: 130, g: 1.7, a: .012, c: 5 }); noise(o, .12, 2.6, { ty: 'l', f: 300, f2: 70, g: .8, a: .1, c: 4 }); for (let i = 0; i < 5; i++) hit(o, R(.08, .9), pick(['wood', 'glass', 'metal']), 1, R(.12, .3)); return sat(finish(o, 1), 1.7); }, { g: 1, ref: 13 });
  def('can_pop', 4, () => { const o = mk(1.1); noise(o, 0, .03, { ty: 'h', f: 1200, g: 1.6, a: .0003, c: 5 }); chirp(o, 0, .16, J(240, .15), 70, 1.5, { c: 5 }); hit(o, .003, 'metal', 0, .5); noise(o, .01, .7, { f: J(1500, .2), f2: 400, q: .5, g: .5, a: .01, c: 5 }); return sat(finish(o, 1), 1.6); }, { g: .7, ref: 7 });
  def('gas_hiss', 1, () => { const o = mk(1.6); noise(o, 0, 1.6, { ty: 'h', f: 3600, g: .8, c: .01 }); noise(o, 0, 1.6, { f: 6200, q: 1.6, g: .5, c: .01, am: t => .8 + .2 * Math.sin(t * 19) }); return loopify(o, .25); }, { g: .34, ref: 3, loop: 1 });
  def('gas_jet', 1, () => { const o = mk(2.1); noise(o, 0, 2.1, { ty: 'l', f: 700, g: 1, c: .01, am: t => .8 + .2 * Math.sin(t * 47 + 2 * Math.sin(t * 11)) }); noise(o, 0, 2.1, { f: 2400, q: .5, g: .4, c: .01 }); return loopify(o, .3); }, { g: .5, ref: 4, loop: 1 });
  def('fuel_spray', 1, () => { const o = mk(1.8); noise(o, 0, 1.8, { f: 2100, q: .5, g: .5, c: .01 }); cloud(60, 1.7, 1, (u, a) => chirp(o, u, R(.01, .03), RL(700, 2600), RL(1100, 3400), a * R(.1, .35), { c: 5 })); return loopify(o, .25); }, { g: .3, ref: 2.5, loop: 1 });
  def('water_jet', 1, () => { const o = mk(2.4); noise(o, 0, 2.4, { f: 900, q: .35, g: 1, c: .01 }); noise(o, 0, 2.4, { ty: 'h', f: 3400, g: .3, c: .01, am: t => .8 + .2 * Math.sin(t * 8) }); noise(o, 0, 2.4, { ty: 'l', f: 170, g: .5, c: .01 }); return loopify(o, .3); }, { g: .5, ref: 5, loop: 1 });
  def('gas_burst', 3, () => { const o = mk(1.3); noise(o, 0, 1.2, { f: J(4200, .15), f2: 1500, q: .5, g: 1.2, a: .004, c: 4 }); hit(o, 0, 'metal', 0, .3); return finish(o, 1); }, { g: .55, ref: 5 });
  def('whoosh', 3, () => { const o = mk(1.4); noise(o, 0, .9, { ty: 'l', f: 260, f2: 900, g: 1.3, a: .11, c: 4 }); chirp(o, .02, .4, 62, 38, 1, { a: .05, c: 4 }); noise(o, .08, 1, { f: 700, f2: 300, q: .5, g: .4, a: .08, c: 4 }); crackle(o, .3, 1, 16, 900, 4000, .4); return finish(o, 1); }, { g: .6, ref: 5 });
  def('arc', 4, () => { const o = mk(.35), n = 3 + rnd() * 5 | 0; for (let i = 0; i < n; i++) noise(o, R(0, .2), R(.004, .02), { f: RL(2200, 7000), q: .7, g: R(.4, 1.2), a: .0002, c: 4 }); chirp(o, 0, .12, 120, 120, .6, { c: 3 }); return sat(finish(o, 1), 2); }, { g: .5, ref: 5 });
  def('arc_loop', 1, () => { const o = mk(1.8); for (let i = 0; i < o.length; i++) { const t = i / SR, b = Math.sin(TAU * 120 * t); o[i] = Math.tanh(b * 4) * .16 * (.6 + .4 * Math.sin(t * 17)); } cloud(70, 1.7, 1, (u, a) => noise(o, u, R(.002, .012), { f: RL(1800, 7500), q: .8, g: a * R(.4, 1.4), a: .0002, c: 4 })); return loopify(o, .2); }, { g: .4, ref: 5, loop: 1 });
  def('transformer_blow', 3, () => { const o = mk(2.4); noise(o, 0, .06, { ty: 'h', f: 900, g: 2.2, a: .0003, c: 4 }); chirp(o, 0, .45, J(170, .1), 48, 1.9, { c: 5 }); for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += Math.tanh(Math.sin(TAU * 60 * t) * 6) * .7 * Math.exp(-t * 3.4); } noise(o, .02, 1.4, { ty: 'l', f: 1600, f2: 180, g: .9, a: .01, c: 5 }); crackle(o, .15, 1.6, 30, 1500, 6500, .7); return sat(finish(o, 1), 1.9); }, { g: 1, ref: 12 });
  def('power_down', 2, () => { const o = mk(1.6); chirp(o, 0, 1.2, 118, 40, .8, { a: .01, c: 3 }); chirp(o, 0, 1.2, 236, 82, .3, { a: .01, c: 3 }); hit(o, .05, 'metal', 1, .25); return finish(o, 1); }, { g: .4, ref: 9 });
  def('firework', 4, () => { const o = mk(1.3); chirp(o, 0, .14, J(330, .2), 80, 1.4, { c: 5 }); noise(o, 0, .22, { f: J(1700, .2), f2: 500, q: .4, g: 1.2, a: .0004, c: 5 }); crackle(o, .12, .9, 26, 2000, 8000, .5); return finish(o, 1); }, { g: .7, ref: 9 });
  def('explosion', 3, () => {
    const o = mk(3.8), a = .0025 * SR | 0; for (let i = 0; i < a * 2; i++) o[i] += 2 * (1 - i / a);
    noise(o, 0, .22, { f: 2300, f2: 600, q: .4, g: 1.6, a: .0004, c: 4 }); noise(o, 0, 2.6, { ty: 'l', f: 3800, f2: 90, g: 1.8, a: .001, c: 6 }); chirp(o, 0, 1.1, 98, 26, 2.2, { c: 4, k: 1.6 }); noise(o, .15, 3.4, { ty: 'l', f: 210, f2: 60, g: 1.2, a: .2, c: 4 }); finish(o, 1); sat(o, 3.2);
    cloud(46, 2.4, 1, (u, g) => hit(o, .35 + u, pick(['concrete', 'wood', 'dirt', 'metal']), rnd() * 2 | 0, g * R(.02, .11), 1, R(.7, 1.6))); return o;
  }, { g: 1, ref: 26, core: 1, peak: .97 });
  def('explosion_far', 2, () => { const o = mk(4.5); noise(o, 0, 4.2, { ty: 'l', f: 420, f2: 70, g: 1.5, a: .03, c: 5 }); chirp(o, 0, 1.4, 70, 27, 1, { a: .02, c: 4 }); for (let i = 0; i < 7; i++) noise(o, R(.3, 2.4), .7, { ty: 'l', f: 240, g: R(.15, .5), a: .1, c: 4 }); return o; }, { g: .8, ref: 60, sr: 16000 });
  // ---- army: loading a cannon (open, shell in, closed), the turret's drive, steel tracks, hatches, rotor ----
  const breech = (n, fn) => def('breech_' + n, 2, () => { const o = mk(1.3); fn(o); return sat(finish(o, 1), 1.4); }, { g: .55, ref: 5 });
  breech('open', o => { latch(o, 0, 1.2, .5); noise(o, .02, .22, { f: 1100, q: .7, g: .7, a: .02 }); hit(o, .2, 'metal', 2, 1, .5, .6); noise(o, .25, .7, { f: 2600, f2: 900, q: .5, g: .22, a: .05, c: 4 }); });
  breech('shell', o => { hit(o, .02, 'metal', 1, .5, .7, .7); noise(o, .1, .5, { f: 650, q: 1.1, g: .8, a: .3, c: 2 }); modal(o, .55, [[J(510), 1, .16], [J(1180), .6, .1], [J(2300), .3, .06]]); hit(o, .56, 'metal', 2, .9, .5, .6); chirp(o, .56, .12, 130, 60, .8); });
  breech('close', o => { noise(o, 0, .2, { f: 900, q: .8, g: .6, a: .12 }); hit(o, .2, 'metal', 2, 1.4, .45, .55); chirp(o, .2, .16, 115, 48, 1.3); latch(o, .24, 1.2, .45); latch(o, .42, .7, .7); });
  def('tank_hatch', 3, () => { const o = mk(1.2); latch(o, 0, .8, .6); creak(o, .08, .4, 70, 1.6, [[260, 1, .05], [640, .7, .03], [1500, .3, .02]]); hit(o, .52, 'metal', 2, 1.3, .5, .6); modal(o, .52, [[J(330), .8, .3], [J(790), .5, .2], [J(1420), .25, .12]]); chirp(o, .52, .12, 120, 55, .9); return sat(finish(o, 1), 1.4); }, { g: .5, ref: 4 });
  def('turret_motor', 1, () => { const o = mk(1.6); for (const [f, a] of [[196, .5], [392, .45], [588, .3], [1176, .22], [1764, .1]]) { const w = TAU * f / SR; for (let i = 0; i < o.length; i++) o[i] += Math.sin(i * w + .4 * Math.sin(i * TAU * 22 / SR)) * a; } noise(o, 0, 1.6, { f: 1500, q: .7, g: .35, c: .01 }); crackle(o, 0, 1.55, 90, 1200, 3600, .3); return loopify(o, .2); }, { g: .2, ref: 3.5, loop: 1, sr: 24000 });
  def('track_run', 1, () => { const o = mk(3.2), n = 36; for (let i = 0; i < n; i++) { const t = i / n * 3.15 + R(0, .012); modal(o, t, [[J(540, .16), R(.5, 1), .05], [J(1240, .16), R(.3, .7), .035], [J(2650, .2), R(.15, .45), .02]]); noise(o, t, .03, { f: J(1700, .3), q: .6, g: R(.4, .9), a: .001, c: 5 }); if (i % 3 === 0) hit(o, t + .02, 'metal', 1, R(.15, .4), .6, R(.6, .9)); } noise(o, 0, 3.2, { ty: 'l', f: 190, g: .9, c: .01 }); for (let i = 0; i < 10; i++) creak(o, R(0, 2.8), R(.08, .25), RL(300, 700), R(.15, .4), [[J(1900), 1, .02], [J(3100), .6, .012]]); return loopify(sat(finish(o, 1), 1.2), .25); }, { g: .42, ref: 7, loop: 1, sr: 24000 });
  def('rotor', 1, () => { const T = 2.4, n = 26, o = mk(T + .3); for (let i = 0; i <= n; i++) { const t = i / n * T; chirp(o, t, .075, 92, 38, 1.5, { c: 5 }); noise(o, t, .07, { ty: 'l', f: 620, f2: 180, g: 1.1, a: .012, c: 4 }); noise(o, t + .01, .06, { f: 1500, q: .5, g: .3, a: .02, c: 3 }); } noise(o, 0, T + .3, { ty: 'l', f: 330, g: .3, c: .01 }); const z = o.slice(0, T * SR | 0), x = T * SR | 0; for (let i = 0; i < 2000; i++) z[i] = z[i] * (i / 2000) + o[x + i] * (1 - i / 2000); return sat(finish(z, 1), 1.6); }, { g: .75, ref: 13, loop: 1, sr: 24000 });
  def('turbine', 1, () => { const o = mk(2); for (const [f, a] of [[1740, .3], [3480, .2], [2610, .12], [870, .25]]) { const w = TAU * f / SR; for (let i = 0; i < o.length; i++) o[i] += Math.sin(i * w + .3 * Math.sin(i * TAU * 7 / SR)) * a; } noise(o, 0, 2, { f: 2400, q: .5, g: .8, c: .01 }); noise(o, 0, 2, { f: 700, q: .6, g: .5, c: .01 }); return loopify(o, .3); }, { g: .17, ref: 7, loop: 1 });
  def('fire', 1, () => { const o = mk(3.4); noise(o, 0, 3.4, { ty: 'l', f: 240, g: .55, c: .01, am: s => .6 + .25 * Math.sin(s * 9) + .15 * Math.sin(s * 23 + 1) }); noise(o, 0, 3.4, { f: 1500, q: .4, g: .03, c: .01 }); crackle(o, .02, 3.3, 130, 900, 6500, 1); for (let i = 0; i < 9; i++) snap(o, R(.1, 3.2), R(.2, .7), R(.7, 1.4)); return loopify(o, .3); }, { g: .3, ref: 2.5, loop: 1 });

  // ---- plants ----
  def('rustle', 6, () => { const o = mk(.6); rustle(o, 0, R(.35, .55), 1, R(3600, 5400)); return o; }, { g: .17, ref: 1.8, core: 1 });
  def('branch_snap', 5, () => { const o = mk(.35); snap(o, 0, 1, R(.8, 1.3)); snap(o, R(.02, .06), .5, R(.9, 1.5)); crackle(o, .01, .15, 14, 1800, 7000, .4); return o; }, { g: .4, ref: 4 });
  def('tree_fall', 2, () => { const o = mk(5); creak(o, 0, 1.9, 42, 5, [[180, 1, .06], [420, .9, .04], [900, .6, .03], [1700, .35, .02]]); cloud(14, 1.9, .6, u => snap(o, u, R(.2, .9), R(.5, 1))); noise(o, 1.3, 1.5, { f: 1200, f2: 2600, q: .4, g: .9, a: 1.1, c: 3 }); chirp(o, 2.55, .7, 85, 30, 2.4, { c: 4 }); noise(o, 2.55, .6, { ty: 'l', f: 1200, f2: 200, g: 1.6, c: 5 }); cloud(20, .7, 1.4, (u, a) => snap(o, 2.55 + u, a * R(.2, .7), R(.6, 1.3))); rustle(o, 2.6, 2.1, .8, 3400); return sat(finish(o, 1), 1.5); }, { g: .9, ref: 12, sr: 24000 });

  // ---- ambience ----
  const gust = (d, fs, g) => { const o = mk(d); for (const [f, q, a, w] of fs) { const p = R(0, 6), p2 = R(0, 6); noise(o, 0, d, { f, q, g: a * g, c: .01, am: s => { const v = .5 + .3 * Math.sin(s * w + p) + .2 * Math.sin(s * w * 2.3 + p2); return v * v + .12; } }); } return o; };
  def('amb_wind', 1, () => loopify(gust(12.5, [[260, .6, 1, .7], [620, .5, .7, 1], [1900, .4, .32, 1.3], [3900, .4, .16, 1.7]], 1), 1.5), { g: .1, loop: 1, sr: 16000 });
  def('amb_winter', 1, () => { const o = gust(12.5, [[190, .6, .9, .5], [520, 5, 1.1, .8], [780, 8, .8, 1.1], [1500, .5, .2, 1.4]], 1); return loopify(o, 1.5); }, { g: .13, loop: 1, sr: 16000 });
  def('amb_crickets', 1, () => {
    const o = mk(9.6); for (let k = 0; k < 9; k++) { const f = R(3900, 5100), far = R(.12, 1) ** 2, per = R(.5, 1.05), n = 3 + rnd() * 2 | 0; for (let t = R(0, per); t < 9.2; t += per * R(.96, 1.05)) { if (rnd() < .07) t += per * 2; for (let i = 0; i < n; i++) { const s = (t + i * .034) * SR | 0, L = .021 * SR | 0, w = TAU * f / SR; for (let j = 0; j < L && s + j < o.length; j++) o[s + j] += Math.sin(j * w) * Math.sin(Math.PI * j / L) * far * (.6 + .4 * i / n); } } }
    return loopify(o, .4);
  }, { g: .045, loop: 1, sr: 24000 });
  def('amb_rain', 1, () => { const o = mk(6.5); noise(o, 0, 6.5, { f: 4300, q: .35, g: .45, c: .01 }); noise(o, 0, 6.5, { f: 1100, q: .4, g: .3, c: .01 }); cloud(700, 6.4, 1, u => noise(o, u, R(.002, .008), { f: RL(1200, 8500), q: 1.2, g: R(.1, .9) ** 2, a: .0003 })); return loopify(o, .8); }, { g: .15, loop: 1, sr: 24000 });
  def('amb_rain_roof', 1, () => { const o = mk(6.5); noise(o, 0, 6.5, { ty: 'l', f: 620, g: .7, c: .01 }); cloud(520, 6.4, 1, u => { const g = R(.15, 1) ** 2; modal(o, u, [[RL(170, 520), g * .5, .035], [RL(600, 1500), g * .2, .015]]); }); return loopify(o, .8); }, { g: .17, loop: 1, sr: 16000 });
  def('amb_room', 1, () => { const o = mk(5); noise(o, 0, 5, { ty: 'l', f: 170, g: 1, c: .01 }); noise(o, 0, 5, { f: 420, q: .5, g: .07, c: .01 }); return loopify(o, .8); }, { g: .02, loop: 1, sr: 16000 });
  def('thunder', 3, i => { const o = mk(7); if (i === 0) { noise(o, 0, .25, { f: 1700, f2: 500, q: .4, g: 1.3, a: .002 }); crackle(o, 0, .5, 40, 500, 2600, .8); } noise(o, 0, 6.6, { ty: 'l', f: i ? 260 : 700, f2: 65, g: 1.6, a: i ? .4 : .02, c: 4 }); for (let k = 0; k < 12; k++) noise(o, R(.1, 4.5), R(.5, 1.4), { ty: 'l', f: R(90, 340), g: R(.3, 1), a: .12, c: 4 }); return o; }, { g: .6, ref: 200, sr: 12000 });
  def('owl', 3, () => { const o = mk(3.4), f = J(355, .08); for (const [t, d, g] of [[0, .22, .6], [.42, .18, .7], [.68, .2, .6], [1.25, .62, 1], [2.15, .55, .8]]) { const s = t * SR | 0, L = d * SR | 0; let p = 0; for (let i = 0; i < L; i++) { const u = i / L; p += TAU * f * (1 + .05 * Math.sin(Math.PI * u) - .05 * u) / SR; o[s + i] += (Math.sin(p) + .13 * Math.sin(2 * p) + .06 * Math.sin(3 * p)) * Math.sin(Math.PI * u) ** .7 * g; } noise(o, t, d, { f: f * 2, q: 1, g: .03, a: d * .3, c: 3 }); } return o; }, { g: .09, ref: 30, sr: 16000 });
  def('dog', 4, () => { const o = mk(2.2); let t = 0; const n = 2 + rnd() * 3 | 0, b = R(320, 480); for (let k = 0; k < n; k++) { const d = R(.13, .19), x = mk(d + .06); for (let s = 0; s < d;) { const u = s / d; x[s * SR | 0] = Math.sin(Math.PI * u) ** .6 * R(.75, 1); s += 1 / (b * (.75 + .5 * Math.sin(Math.PI * Math.min(1, u * 1.3)))); } noise(x, 0, d, { f: 1500, q: .5, g: .07, a: .02 }); add(o, bank(x, [[J(720), 1, .016], [J(1250), .9, .013], [J(2400), .4, .009]], .1), t, 4); t += R(.32, .5); } return o; }, { g: .11, ref: 30, sr: 16000 });
  def('house_creak', 5, () => { const o = mk(1.3); creak(o, 0, R(.5, 1.1), RL(24, 60), 4, [[J(240), 1, .06], [J(520), .8, .04], [J(1050), .5, .025]]); return o; }, { g: .14, ref: 3 });

  // ---- interface and body ----
  def('ui_tick', 3, () => { const o = mk(.06); modal(o, 0, [[J(2100), .7, .014], [J(3800), .4, .009]]); noise(o, 0, .003, { f: 3500, g: .4, a: .0002 }); return o; }, { g: .12, core: 1 });
  def('ui_open', 2, () => { const o = mk(.3); noise(o, 0, .2, { f: 700, f2: 2600, q: .9, g: .7, a: .05 }); modal(o, .07, [[1300, .4, .03]]); return o; }, { g: .13, core: 1 });
  def('ui_close', 2, () => { const o = mk(.3); noise(o, 0, .18, { f: 2400, f2: 600, q: .9, g: .7, a: .03 }); modal(o, .09, [[900, .4, .03]]); return o; }, { g: .13, core: 1 });
  def('ui_place', 3, () => { const o = mk(.3); hit(o, 0, 'wood', 1, .7); chirp(o, 0, .1, 140, 75, .8); modal(o, .02, [[1650, .2, .05]]); return o; }, { g: .28, core: 1 });
  def('ui_deny', 2, () => { const o = mk(.25); for (const t of [0, .09]) { hit(o, t, 'plastic', 2, .8, .7); } return o; }, { g: .2 });
  def('pickup', 4, () => { const o = mk(.3); noise(o, 0, .13, { f: 1700, q: .5, g: .7, a: .03 }); hit(o, .05, 'fabric', 0, .5); latch(o, .08, .2, .8); return o; }, { g: .24, core: 1 });
  def('cloth', 6, () => { const o = mk(.3); noise(o, 0, R(.15, .26), { f: R(1200, 2100), f2: 900, q: .5, g: 1, a: .06, c: 3 }); return o; }, { g: .045, ref: 1.5, core: 1 });
  // two fingers between the lips: up, and a long one down
  def('whistle', 2, i => { const o = mk(.95), f = 1850 + i * 90; tone(o, .01, [[0, f * .8, 0], [.03, f, .9], [.16, f * 1.32, 1], [.2, f * 1.3, 0]], .8, { h: [1, .05], br: .05 }); tone(o, .27, [[0, f * 1.02, 0], [.03, f * 1.4, 1], [.2, f * 1.36, .95], [.52, f * .86, .7], [.6, f * .8, 0]], .9, { h: [1, .06], br: .06, fm: [6, .006] }); return o; }, { g: .22, ref: 9, sr: 24000 });
  def('jump', 3, () => { const o = mk(.35); noise(o, 0, .2, { f: 900, f2: 1700, q: .5, g: .7, a: .05 }); chirp(o, 0, .05, 95, 60, .4); return o; }, { g: .16, ref: 1.5, core: 1 });
  def('breath_in', 4, () => { const o = mk(.62); noise(o, 0, .55, { f: 1150, f2: 2100, q: 1.4, g: .8, a: .24, c: 4 }); noise(o, 0, .55, { f: 3300, q: 1.2, g: .3, a: .22, c: 4 }); return o; }, { g: .03, ref: 1.5 });
  def('breath_out', 4, () => { const o = mk(.75); noise(o, 0, .68, { f: 950, f2: 620, q: 1.2, g: 1, a: .12, c: 4 }); noise(o, 0, .6, { f: 2500, q: 1, g: .2, a: .1, c: 4 }); return o; }, { g: .035, ref: 1.5 });
  def('body_fall', 5, () => { const o = mk(.6); hit(o, 0, 'fabric', 2, 1); chirp(o, 0, R(.12, .2), J(92, .15), 42, R(.6, 1)); noise(o, .01, .3, { f: J(1100, .3), q: .5, g: R(.25, .5), a: .03, c: 4 }); const t = R(.07, .16); hit(o, t, 'fabric', 1, R(.4, .9)); chirp(o, t, .1, J(110, .2), 60, R(.2, .5)); if (rnd() < .5) hit(o, t + R(.08, .16), 'fabric', 1, R(.2, .5)); return o; }, { g: .5, ref: 2.5 });
  def('thud', 4, () => { const o = mk(.4); chirp(o, 0, R(.14, .24), J(100, .18), J(44, .15), R(.7, 1.1)); noise(o, 0, R(.06, .13), { ty: 'l', f: J(800, .35), g: R(.8, 1.2), c: 5 }); noise(o, .004, .1, { f: J(380, .3), q: 1, g: R(.2, .6), c: 5 }); return o; }, { g: .5, ref: 4, core: 1 });
  def('dust_fall', 3, () => { const o = mk(2.4); noise(o, 0, 2.3, { f: 2900, f2: 1700, q: .4, g: .5, a: .25, c: 4 }); crackle(o, .05, 2, 110, 1200, 6000, .4); return o; }, { g: .22, ref: 4, sr: 24000 });
  def('collapse', 2, () => { const o = mk(4.6); chirp(o, 0, 1.4, 70, 28, 1.8, { a: .05, c: 3 }); noise(o, 0, 3.6, { ty: 'l', f: 900, f2: 130, g: 1.5, a: .15, c: 4 }); cloud(70, 2.6, 1.3, (u, a) => { const m = pick(['wood', 'wood', 'plaster', 'brick', 'concrete', 'glass']); hit(o, u, m, rnd() * 3 | 0, a * R(.12, .6), 1, R(.6, 1.3)); }); cloud(14, 1.6, 1, (u, a) => snap(o, u, a * R(.4, 1), R(.5, 1))); crackle(o, .5, 3.6, 160, 1300, 5600, .14); return sat(finish(o, 1), 2); }, { g: 1, ref: 14, sr: 24000 });

  // ---- birds, insects, frogs ----
  // a whistled or voiced line through [time, frequency, level] points. h: harmonic levels, fm/am: [rate, depth]
  function tone(o, t, pts, g, { h = [1], fm = 0, am = 0, br = 0 } = {}) {
    const s0 = t * SR | 0, L = Math.min(o.length - s0, pts[pts.length - 1][0] * SR | 0); let p = 0, k = 0;
    for (let i = 0; i < L; i++) {
      const u = i / SR; while (k < pts.length - 2 && u > pts[k + 1][0]) k++; const a = pts[k], b = pts[k + 1], x = Math.min(1, (u - a[0]) / (b[0] - a[0] || 1)), y = x * x * (3 - 2 * x);
      let f = a[1] * Math.pow(b[1] / a[1], x), e = a[2] + (b[2] - a[2]) * y; if (fm) f *= 1 + fm[1] * Math.sin(u * TAU * fm[0]); if (am) e *= 1 - am[1] * (.5 + .5 * Math.sin(u * TAU * am[0]));
      p += TAU * f / SR; let v = 0; for (let n = 0; n < h.length; n++) if (f * (n + 1) < SR * .46) v += h[n] * Math.sin(p * (n + 1)); if (br) v += br * NZ[(s0 + i) & NM]; o[s0 + i] += v * e * g;
    }
  }
  const NOTE = (o, t, d, f1, f2, f3, g, x) => tone(o, t, [[0, f1, 0], [d * .18, f1 * Math.pow(f2 / f1, .4), 1], [d * .5, f2, .9], [d * .85, f3, .6], [d, f3, 0]], g, x);
  // robin: rolling two and three note phrases, up and down, a breath between them
  def('bird_robin', 7, () => { const o = mk(1.05), n = 2 + (rnd() < .6), c = R(2150, 2650); let t = .01, up = rnd() < .5; for (let i = 0; i < n; i++) { const d = R(.14, .24), a = c * R(.82, 1.12), b = a * (up ? R(1.12, 1.4) : R(.7, .88)); NOTE(o, t, d, a, b, b * R(.84, 1.1), R(.7, 1), { h: [1, .06, .02], fm: [R(26, 40), rnd() < .4 ? .03 : .008] }); t += d * R(.95, 1.25); up = !up; } return o; }, { g: 0.182, ref: 9, sr: 22050 });
  def('bird_chickadee', 4, () => { const o = mk(1.15), f = J(3950, .04); tone(o, 0, [[0, f * 1.02, 0], [.05, f, 1], [.36, f * .985, .9], [.42, f * .98, 0]], 1, { h: [1, .02] }); const b = f * .855; tone(o, .52, [[0, b, 0], [.04, b, .95], [.19, b, .9], [.215, b * .995, .25], [.24, b, .85], [.43, b * .99, .7], [.5, b * .985, 0]], 1, { h: [1, .02] }); return o; }, { g: 0.14, ref: 9, sr: 22050 });
  def('bird_dee', 4, () => { const o = mk(1.5); for (const t of [0, .085]) tone(o, t, [[0, 7600, 0], [.008, 7200, .7], [.035, 5200, .6], [.05, 4300, 0]], .7); const n = 2 + rnd() * 4 | 0, f = J(430, .05); for (let i = 0; i < n; i++) tone(o, .22 + i * .205, [[0, f * .96, 0], [.02, f, 1], [.13, f * .98, .85], [.17, f * .95, 0]], .22, { h: [.02, .03, .05, .1, .25, .7, .95, 1, .85, .5, .25, .1], am: [R(38, 46), .35] }); return o; }, { g: 0.126, ref: 8, sr: 22050 });
  def('bird_sparrow', 8, () => { const o = mk(.2), f = R(2900, 4100), d = R(.07, .13); tone(o, .005, [[0, f * .75, 0], [d * .2, f * 1.15, 1], [d * .55, f, .8], [d, f * .62, 0]], 1, { h: [1, .28, .1], fm: [R(60, 120), R(0, .05)] }); return o; }, { g: 0.119, ref: 6, sr: 22050 });
  def('bird_cardinal', 4, i => { const o = mk(2.6); let t = .01; const dn = i & 1, n = 4 + rnd() * 3 | 0, a = R(3300, 4100), b = R(1750, 2150); for (let k = 0; k < n && t < 1.9; k++) { const d = R(.24, .28); if (dn) tone(o, t, [[0, a, 0], [.02, a * .97, 1], [d * .6, b * 1.15, .9], [d, b, 0]], 1, { h: [1, .04] }); else tone(o, t, [[0, b, 0], [.04, b * 1.05, .7], [d * .7, a * .8, 1], [d, a * .86, 0]], 1, { h: [1, .04] }); t += d * 1.22; } for (let k = 0; k < 5 && t < 2.45; k++) { NOTE(o, t, .07, 2600, 2100, 1800, .8, { h: [1, .04] }); t += .095; } return o; }, { g: 0.154, ref: 10, sr: 22050 });
  // mourning dove: ooAH, then three low coos
  def('bird_dove', 3, () => { const o = mk(3.4), f = J(470, .05), x = { h: [1, .07, .03], br: .012 }; tone(o, 0, [[0, f * .94, 0], [.12, f, .5], [.34, f * 1.02, .5], [.46, f * 1.42, .95], [.62, f * 1.3, .5], [.75, f * 1.02, 0]], 1, x); for (const [t, d, g] of [[.98, .5, 1], [1.72, .55, .85], [2.5, .62, .75]]) tone(o, t, [[0, f * .98, 0], [.09, f * 1.05, .9], [d * .6, f * 1.02, .8], [d, f * .95, 0]], g, x); return o; }, { g: .12, ref: 11, sr: 12000 });
  // herring gull: a loud, hoarse 'kyow' that jumps up and slides down; one of them is the long laugh, short calls that sink and hurry
  def('bird_gull', 4, i => { const o = mk(i === 3 ? 2.9 : 1.9), kyow = (t, d, f, g) => tone(o, t, [[0, f * .62, 0], [d * .10, f, .8], [d * .26, f * 1.16, 1], [d * .58, f * 1.02, .85], [d * .86, f * .72, .4], [d, f * .62, 0]], g, { h: [.42, 1, .74, .52, .3, .2, .11, .06], am: [R(58, 74), .28], br: .05 }); let t = .01; if (i === 3) { kyow(t, .5, 760, .8); t += .58; for (let k = 0; k < 9; k++) { kyow(t, .19, 930 - k * 22, .95 - k * .06); t += .235 - k * .004; } } else for (let k = 0; k < 2 + i % 2; k++) { const d = R(.42, .56); kyow(t, d, J(800, .06), 1 - k * .15); t += d + R(.06, .14); } return o; }, { g: .13, ref: 18, sr: 22050 });
  def('bird_crow', 4, () => { const n = 1 + rnd() * 3 | 0, o = mk(.1 + n * .52), b = R(480, 560); for (let k = 0; k < n; k++) { const d = R(.24, .33), x = mk(d + .05); let s = 0; while (s < d) { const u = s / d; x[s * SR | 0] = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .5 * R(.5, 1); s += 1 / (b * (.8 + .3 * Math.sin(Math.PI * u)) * R(.94, 1.06)); } noise(x, 0, d, { f: 1700, q: .6, g: .16, a: .03, c: 1.5 }); add(o, bank(x, [[J(1250), 1, .009], [J(1750), .9, .008], [J(2700), .45, .006], [560, .25, .012]], .06), k * R(.47, .53), 4); } return o; }, { g: .13, ref: 18, sr: 16000 });
  def('bird_woodpecker', 3, () => { const o = mk(1.35), f = R(900, 1350), n = 13 + rnd() * 6 | 0; let t = .005; for (let i = 0; i < n; i++) { const g = .5 + .5 * Math.sin(Math.PI * (i + 1) / (n + 1)); modal(o, t, [[f, g, .035], [f * 1.7, g * .55, .022], [f * 2.63, g * .3, .014], [f * .52, g * .4, .04]]); noise(o, t, .004, { f: 3200, g: g * .5, a: .0002 }); t += .062 * (1 - i * .008) * R(.98, 1.02); } return o; }, { g: .2, ref: 14, sr: 22050 });
  def('wing_flap', 3, () => { const o = mk(1); let t = 0; for (let i = 0; i < 9 && t < .85; i++) { noise(o, t, .06, { f: 1100, f2: 700, q: .7, g: 1 - i * .08, a: .012, c: 4 }); t += .085 + i * .003; } return o; }, { g: .13, ref: 3, sr: 16000 });
  def('cicada', 2, () => { const D = 10, o = mk(D), f = R(5100, 6000), r = R(135, 170), e = s => { const u = s / D; return Math.min(1, u * 3.2) ** 1.6 * Math.min(1, (1 - u) * 5) ** 1.3 * (.82 + .18 * Math.sin(s * 1.9)); }, rat = s => Math.max(0, Math.sin(TAU * r * s)) ** 2; for (const [k, q, g] of [[1, 6, 1], [1.17, 7, .6], [.86, 7, .4]]) noise(o, 0, D, { f: f * k, f2: f * k * .97, q, g, c: .11, am: s => e(s) * (.2 + .8 * rat(s)) }); return o; }, { g: .055, ref: 14, sr: 16000 });
  def('bees', 1, () => { const o = mk(4.4); for (let k = 0; k < 4; k++) { const f = R(195, 250), p1 = R(0, 6), p2 = R(0, 6); let p = 0, y = 0; for (let i = 0; i < o.length; i++) { const u = i / SR; p += f * (1 + .035 * Math.sin(u * 2.1 + p1) + .02 * Math.sin(u * 7.3 + p2)) / SR; const x = (p % 1) * 2 - 1; y += (x - y) * .3; o[i] += y * Math.max(0, .35 + .65 * Math.sin(u * R(.99, 1.01) * (1.1 + k * .37) + p1)) * (k ? .7 : 1); } } biq(o, 'h', 160); return loopify(o, .4); }, { g: .035, ref: 1.4, loop: 1, sr: 12000 });
  def('frog', 4, i => { const o = mk(i < 2 ? .5 : 1); if (i < 2) { const f = R(150, 190); const x = mk(.5); modal(x, 0, [[f, 1, .22], [f * 2, .8, .16], [f * 3.02, .6, .12], [f * 4.1, .5, .09], [f * 6.2, .25, .05]]); add(o, x); } else { const b = R(95, 115), x = mk(.75); for (let s = 0; s < .72;) { x[s * SR | 0] = Math.sin(Math.PI * s / .74) ** .6; s += 1 / (b * R(.99, 1.01)); } add(o, bank(x, [[220, 1, .03], [440, .5, .02], [1250, .28, .012]], 0), 0, 5); } return o; }, { g: .13, ref: 7, sr: 12000 });
  def('amb_frogs', 1, () => { const o = mk(6.4); for (let k = 0; k < 11; k++) { const f = R(2700, 3150), far = R(.15, 1) ** 2; for (let t = R(0, .8); t < 6; t += R(.7, 1.1)) tone(o, t, [[0, f * .97, 0], [.02, f, far], [.07, f * 1.05, far], [.1, f * 1.06, 0]], 1); } return loopify(o, .4); }, { g: .05, ref: 9, loop: 1, sr: 12000 });
  def('amb_meadow', 1, () => { const o = mk(7.4); for (let k = 0; k < 7; k++) { const f = R(4300, 6200), r = R(16, 26), a = R(.08, .5) ** 1.5; noise(o, 0, 7.4, { f, q: 14, g: a, c: .01, am: s => Math.max(0, Math.sin(s * TAU * r / 2 + k)) ** 4 * (Math.sin(s * (.5 + k * .13) + k * 2) > -.2 ? 1 : .15) }); } return loopify(o, .5); }, { g: .018, loop: 1, sr: 16000 });

  // ---- wind in leaves, water ----
  def('amb_leaves', 1, () => { const o = mk(11.4), P = Array.from({ length: 7 }, () => [R(2, 9), R(0, 6)]); noise(o, 0, 11.4, { f: 2900, q: .42, g: .5, c: .01, am: s => { let v = 0; for (const [w, h] of P) v += Math.sin(s * w + h + Math.sin(s * w * .31)); return .55 + .11 * v; } }); noise(o, 0, 11.4, { f: 5200, q: .5, g: .32, c: .01, am: s => .5 + .5 * Math.sin(s * 5.1 + 2 * Math.sin(s * 1.3)) }); cloud(1500, 11.3, 1, u => noise(o, u, R(.002, .008), { f: RL(2200, 7200), q: 1.2, g: R(.05, .5) ** 1.5, a: .0005 })); return loopify(o, 1.2); }, { g: .13, loop: 1, sr: 16000 });
  const bubbles = (o, D, n, f1, f2, g) => { for (let i = 0; i < n; i++) { const f = RL(f1, f2), d = Math.min(.12, 16 / f); chirp(o, R(0, D - .15), d, f, f * R(1.1, 1.7), g * R(.1, 1) ** 2, { a: .0015, c: 4, k: 1 }); } };
  def('creek', 1, () => { const D = 6.4, o = mk(D); noise(o, 0, D, { f: 850, q: .4, g: .12, c: .01 }); noise(o, 0, D, { f: 3000, q: .4, g: .05, c: .01 }); bubbles(o, D, 1500, 380, 3000, .55); return loopify(o, .5); }, { g: .16, ref: 4, loop: 1, sr: 16000 });
  def('lapping', 1, () => { const D = 11, o = mk(D); for (let t = .2; t < D - 2; t += R(1.3, 2.4)) { const g = R(.5, 1); noise(o, t, 1.5, { f: 620, f2: 380, q: .6, g, a: .4, c: 4 }); noise(o, t + .25, 1, { f: 2100, f2: 1200, q: .5, g: g * .22, a: .2, c: 4 }); for (let i = 0; i < 14; i++) { const f = RL(280, 1100); chirp(o, t + R(.2, 1.1), 14 / f, f, f * 1.4, g * R(.1, .5), { a: .002, c: 4, k: 1 }); } } noise(o, 0, D, { f: 420, q: .5, g: .05, c: .01 }); return loopify(o, .8); }, { g: .13, ref: 6, loop: 1, sr: 12000 });
  def('fountain', 1, () => { const D = 5, o = mk(D); noise(o, 0, D, { f: 2300, q: .35, g: .5, c: .01 }); noise(o, 0, D, { f: 700, q: .5, g: .25, c: .01 }); bubbles(o, D, 700, 600, 3400, .3); return loopify(o, .4); }, { g: .17, ref: 3.5, loop: 1, sr: 16000 });
  def('sprinkler', 1, () => { const o = mk(6.2); let t = 0; const go = 4.6; while (t < go) { noise(o, t, .1, { f: 4200, f2: 3000, q: .5, g: .8, a: .004, c: 4 }); modal(o, t, [[2650, .25, .02], [1450, .2, .025]]); t += .235; } while (t < 6.1) { noise(o, t, .05, { f: 3600, q: .6, g: .55, a: .002, c: 3 }); modal(o, t, [[2650, .12, .015]]); t += .062; } noise(o, 0, 6.2, { f: 5200, q: .4, g: .1, c: .01 }); return loopify(o, .1); }, { g: .1, ref: 5, loop: 1, sr: 16000 });
  for (const [n, sz] of [['s', 0], ['l', 1]]) def('splash_' + n, 4, () => { const o = mk(.7 + sz * .9); noise(o, 0, .12 + sz * .1, { f: 1300, f2: 700, q: .45, g: 1, a: .002, c: 4 }); noise(o, .03, .45 + sz * .6, { f: 4200, f2: 2600, q: .45, g: .45, a: .03, c: 5 }); if (sz) chirp(o, 0, .2, 150, 60, 1); chirp(o, .05, .09, 330 - sz * 130, 900 - sz * 350, .7, { a: .005, c: 3, k: 1 }); for (let i = 0; i < 16 + sz * 30; i++) { const f = RL(420, 2600); chirp(o, .08 + R(0, .5 + sz * .7), 14 / f, f, f * 1.6, R(.06, .3), { a: .002, c: 4, k: 1 }); } return o; }, { g: .3 + sz * .2, ref: 3 + sz * 2 });

  // ---- the neighbourhood ----
  def('amb_town', 1, () => { const o = mk(11.5); noise(o, 0, 11.5, { ty: 'l', f: 190, g: 1, c: .01, am: s => .75 + .25 * Math.sin(s * .9) }); noise(o, 0, 11.5, { f: 480, q: .4, g: .2, c: .01, am: s => .6 + .4 * Math.sin(s * .55 + 1) }); noise(o, 0, 11.5, { f: 900, q: .4, g: .05, c: .01 }); return loopify(o, 1.4); }, { g: .034, loop: 1, sr: 8000 });
  def('car_pass', 4, () => { const D = R(6.5, 9), o = mk(D), c = D * .5, w = R(.75, 1.15), e = s => 1 / (1 + ((s - c) / w) ** 2); noise(o, 0, D, { f: 950, f2: 760, q: .4, g: 1, c: .11, am: e }); noise(o, 0, D, { ty: 'l', f: 260, g: .8, c: .11, am: s => e(s) ** .8 }); let p = 0; const f0 = R(62, 84); for (let i = 0; i < o.length; i++) { const s = i / SR, d = 1 - .055 * Math.tanh((s - c) / w); p += TAU * f0 * d / SR; o[i] += (Math.sin(p) + .6 * Math.sin(2 * p) + .3 * Math.sin(3 * p) + .2 * Math.sin(5 * p)) * .09 * e(s) * Math.min(1, s * 2, (D - s) * 2); } return o; }, { g: .22, ref: 12, sr: 12000 });
  def('mower', 1, () => { const f = 25, N = 60, L = Math.round(N / f * SR), x = new Float32Array(L * 2); for (let c = 0; c < N; c++) { const g = R(.8, 1.05), s = (c + R(-.03, .03)) / f * SR | 0; for (let r = 0; r < 2; r++) for (let i = 0, n = .012 * SR | 0; i < n; i++) { const q = (s + L) % L + r * L + i; if (q < x.length) x[q] += g * Math.exp(-5 * i / n) * (1 - i / n) * (1 + .5 * NZ[(q * 3) & NM]); } } const y = bank(x, [[115, 1, .03], [260, .9, .02], [610, .6, .012], [1400, .35, .008]], .3); for (let i = 0; i < y.length; i++) y[i] += (.05 * Math.sin(TAU * 100 * i / SR) + .03 * Math.sin(TAU * 200 * i / SR)); const nz = mk(y.length / SR); noise(nz, 0, y.length / SR, { f: 1500, q: .5, g: .1, c: .01 }); for (let i = y.length - 1; i > 0; i--) y[i] = y[i] * .4 + (y[i] - y[i - 1]) * 3; finish(y, 1, 1); add(y, nz); sat(y, 2); const z = y.slice(L); for (let i = 0; i < 200; i++) z[L - 200 + i] = z[L - 200 + i] * (1 - i / 200) + y[L - 200 + i] * i / 200; return z; }, { g: .2, ref: 5, loop: 1, sr: 12000 });
  def('chimes', 6, () => { const o = mk(4.4), K = [523.25, 587.33, 659.26, 783.99, 880, 1046.5].map(f => f * 1.004); let t = 0; const n = 2 + rnd() * 5 | 0; for (let i = 0; i < n; i++) { const f = pick(K), g = R(.25, 1); BAR.slice(0, 4).forEach((r, j) => modal(o, t, [[f * r, g * [1, .5, .22, .08][j], 3.2 / (1 + j * 1.2)], [f * r * 1.0016, g * [.5, .3, .1, .04][j], 2.8 / (1 + j * 1.2)]])); noise(o, t, .003, { f: 3800, g: g * .15, a: .0002 }); t += R(.07, .5); } return o; }, { g: .07, ref: 3, sr: 22050 });
  const BP = [[.5, .6, 7], [.502, .3, 6], [1, .55, 4.5], [1.2, .75, 4], [1.5, .25, 2.4], [2, 1, 3], [2.51, .35, 1.6], [2.66, .3, 1.4], [3.01, .4, 1.1], [4.17, .3, .7], [5.43, .2, .45], [6.8, .12, .3]];
  def('church_bell', 1, () => { const o = mk(7.5), f = 392; modal(o, 0, BP.map(([r, a, T]) => [f * r, a, T])); modal(o, 0, BP.slice(2, 6).map(([r, a, T]) => [f * r * 1.0022, a * .5, T * .9])); noise(o, 0, .03, { f: 2400, q: .6, g: .35, a: .0004 }); return o; }, { g: .32, ref: 26, sr: 16000 });
  def('school_bell', 1, () => { const o = mk(4.2); for (let t = 0; t < 3; t += .057 * R(.97, 1.03)) modal(o, t, [[1480, .5, .5], [1490, .3, .5], [2480, .4, .3], [3890, .35, .2], [5650, .15, .1]], R(.8, 1)); return o; }, { g: .13, ref: 22, sr: 16000 });
  def('plane', 1, () => { const o = mk(6), f = 74, ph = []; for (let h = 1; h < 16; h++) ph.push(R(0, 6)); const wb = f => Math.round(f * 5.2) / 5.2; for (let h = 1; h < 16; h++) { const a = 1 / (1 + h * .3) * (h % 3 ? .6 : 1); for (let i = 0; i < o.length; i++) o[i] += a * Math.sin(TAU * wb(f * h) * i / SR + ph[h - 1]) * (1 + .15 * Math.sin(TAU * i / SR / 2.6)); } noise(o, 0, 6, { f: 420, q: .4, g: 1.4, c: .01 }); return loopify(o, .8); }, { g: .2, ref: 60, loop: 1, sr: 8000 });
  def('halyard', 5, () => { const o = mk(1.1), n = 1 + rnd() * 3 | 0, f = J(870, .02); let t = 0; for (let i = 0; i < n; i++) { const g = R(.4, 1); modal(o, t, [[f, g, .5], [f * 2.76, g * .6, .28], [f * 5.4, g * .3, .12], [f * .37, g * .3, .2]]); noise(o, t, .004, { f: 4200, g: g * .4, a: .0002 }); t += R(.09, .3); } return o; }, { g: .09, ref: 5, sr: 22050 });
  def('ball_bounce', 4, () => { const o = mk(.35); noise(o, 0, .02, { f: 1400, q: .7, g: 1, a: .0005, c: 5 }); chirp(o, 0, .1, 135, 82, 1.2, { c: 4 }); modal(o, 0, [[J(185), .6, .09], [J(410), .35, .07], [J(935, .02), .28, .13], [J(1480, .02), .12, .09]]); return o; }, { g: .26, ref: 5, sr: 22050 });
  def('rim', 3, () => { const o = mk(.9); modal(o, 0, [[J(430), 1, .28], [J(1010), .6, .3], [J(1730), .4, .2], [96, .9, .16]]); chirp(o, 0, .1, 130, 80, .7); if (rnd() < .6) noise(o, .22, .25, { f: 3200, q: .6, g: .3, a: .05, c: 4 }); return o; }, { g: .24, ref: 6, sr: 22050 });
  def('hammering', 3, () => { const o = mk(3.4); let t = 0; const n = 4 + rnd() * 4 | 0; for (let i = 0; i < n; i++) { hit(o, t, 'wood', 1, 1, 1.1); modal(o, t, [[2900 + i * 90, .5, .05], [4700 + i * 120, .25, .03]]); t += R(.36, .46); } return o; }, { g: .3, ref: 11, sr: 16000 });
  def('screen_door', 3, () => { const o = mk(1.5); creak(o, 0, .7, R(150, 220), 1.6, HB()); hit(o, .8, 'wood', 1, 1); hit(o, .92, 'wood', 1, .4); hit(o, 1.01, 'wood', 1, .15); modal(o, .8, [[640, .15, .3], [905, .1, .25]]); return o; }, { g: .28, ref: 6, sr: 16000 });
  def('bike_bell', 2, () => { const o = mk(1.3); for (let i = 0; i < 9; i++) modal(o, i * .028 + (i > 4 ? .16 : 0), [[J(2350, .003), .6, .6], [J(3980, .003), .4, .35], [6300, .2, .15]]); return o; }, { g: .13, ref: 7 });
  def('icecream', 1, () => { const o = mk(18.3), b = .3, T = [[0, 76], [1, 79], [2, 84], [4, 81], [5, 84], [6, 79], [8, 77], [9, 81], [10, 79], [12, 76], [13, 74], [14, 72], [16, 74], [17, 76], [18, 77], [20, 79], [21, 77], [22, 74], [24, 76], [25, 79], [26, 83], [28, 84], [32, 76], [33, 79], [34, 84], [36, 86], [37, 84], [38, 81], [40, 79], [41, 81], [42, 79], [44, 77], [45, 76], [46, 74], [48, 76], [49, 72], [50, 74], [52, 71], [53, 74], [54, 72]], C = [48, 53, 55, 48, 50, 55, 48, 48, 48, 53, 48, 55, 48, 55]; const box = (t, m, g) => { const f = mf(m); modal(o, t, [[f, g, .9], [f * 2.76, g * .22, .3], [f * 5.4, g * .08, .1]]); }; for (const [x, m] of T) box(x * b, m, 1); C.forEach((r, i) => { const t = i * 4 * b; box(t, r + 12, .5); box(t + 2 * b, r + 19, .35); box(t + 3 * b, r + 16, .3); }); biq(o, 'h', 500); biq(o, 'l', 4200); finish(o, 1); return sat(o, 1.8); }, { g: .16, ref: 16, loop: 1, sr: 12000 });
  def('amb_shop', 1, () => { const o = hum(5, [[60, .5], [120, 1], [180, .3], [240, .4], [360, .16], [58.6, .4], [480, .1]], 500, .5); noise(o, 0, 5, { f: 1900, q: .4, g: .05, c: .01 }); const e = SR * .3 | 0; for (let i = 0; i < e; i++) o[o.length - e + i] *= 1; return loopify(o, .6); }, { g: .04, loop: 1, sr: 12000 });

  // ---- touching particular things ----
  const T1 = (n, k, len, fn, o = {}) => def(n, k, () => { const x = mk(len); fn(x); return x; }, { g: .24, ref: 1.8, ...o });
  T1('curtain', 5, .75, o => { noise(o, 0, .6, { f: 1500, f2: 1000, q: .5, g: .8, a: .16, c: 3, am: s => .6 + .4 * Math.sin(s * 34) }); cloud(7, .4, 1, (u, a) => modal(o, .04 + u, [[RL(2300, 4300), a * .13, .05]])); });
  T1('blinds', 4, .85, o => cloud(26, .55, 1, (u, a) => { modal(o, u, [[RL(1700, 4200), a * R(.2, .8), .03], [RL(700, 1300), a * .3, .025]]); }));
  T1('book_touch', 5, .45, o => { noise(o, 0, .2, { f: 2600, q: .7, g: .5, a: .06, c: 3 }); hit(o, .16, 'paper', 1, .7); chirp(o, .16, .05, 140, 90, .4); });
  T1('book_fall', 5, .9, o => { crackle(o, 0, .18, 26, 1800, 6500, .35); chirp(o, .14, .09, 135, 72, 1.2); noise(o, .14, .05, { f: 900, q: .6, g: 1, c: 5 }); hit(o, .2, 'paper', 2, .5); if (rnd() < .5) chirp(o, .31, .06, 120, 80, .35); }, { g: .36, ref: 2.5 });
  T1('cutlery', 5, .9, o => { for (let i = 0; i < 7; i++) { const t = R(0, .25), f = RL(2300, 5200), g = R(.2, .9); modal(o, t, [[f, g, .16], [f * 1.51, g * .6, .11], [f * 2.33, g * .35, .06]]); noise(o, t, .003, { f: 5200, g: g * .4, a: .0002 }); } }, { g: .16 });
  T1('dish_clink', 5, .7, o => { const f = RL(1500, 2600); for (const [t, g] of [[0, 1], [R(.05, .1), .5], [R(.13, .2), .22]]) modal(o, t, [[f * J(1, .01), g, .16], [f * 1.63, g * .7, .12], [f * 2.5, g * .45, .08], [f * 3.4, g * .25, .05]]); }, { g: .17 });
  T1('dish_stack', 4, 1.3, o => { let t = 0, d = .1; for (let i = 0; i < 12 && d > .008; i++) { hit(o, t, 'ceramic', 1, 1 - i * .07, .9, R(.8, 1.3)); t += d; d *= .86; } }, { g: .3, ref: 2.5 });
  T1('bottle_clink', 5, .8, o => { const f = RL(1700, 2700); for (const [t, g] of [[0, 1], [R(.06, .12), .4]]) modal(o, t, [[f, g, .22], [f * 1.74, g * .5, .15], [f * 2.9, g * .4, .1], [f * .31, g * .25, .05]]); }, { g: .16 });
  T1('glass_rattle', 4, .6, o => { chirp(o, 0, .06, 190, 120, .8); let t = 0; for (let i = 0; i < 7; i++) { modal(o, t, [[J(410), .5 / (1 + i * .5), .05], [J(1280), .35 / (1 + i * .5), .06], [J(2350), .2 / (1 + i * .5), .05]]); t += R(.02, .04); } }, { g: .24, ref: 2 });
  T1('pan', 4, 1.5, o => { const f = RL(480, 820); modal(o, 0, [[f, 1, .7], [f * 1.51, .8, .8], [f * 2.27, .55, .6], [f * 3.6, .4, .4], [f * 5.1, .22, .22]]); noise(o, 0, .006, { f: 3600, g: .7, a: .0002 }); if (rnd() < .5) modal(o, .11, [[f * 1.01, .3, .4], [f * 1.5, .25, .4]]); }, { g: .24, ref: 2.5 });
  T1('toy_rattle', 4, .5, o => cloud(14 + rnd() * 10, .3, 1.2, (u, a) => hit(o, u, 'plastic', 0, a * R(.2, .8), 1, R(1.3, 2.4))));
  T1('carton', 5, .4, o => { modal(o, 0, [[J(165), 1, .06], [J(290), .5, .04]]); noise(o, 0, .1, { f: 900, q: .6, g: .9, a: .004, c: 5 }); noise(o, .05, .22, { f: 2300, q: .6, g: .25, a: .06, c: 3 }); });
  T1('frame_wobble', 4, .8, o => { let t = 0, d = .13; for (let i = 0; i < 6; i++) { hit(o, t, 'wood', 0, .8 / (1 + i), .8); noise(o, t - (i ? .04 : 0), .05, { f: 1900, q: .7, g: .16, a: .02 }); t += d; d *= .8; } }, { g: .2 });
  T1('cushion', 5, .5, o => { chirp(o, 0, R(.09, .15), J(84, .15), 48, R(.6, 1)); noise(o, 0, R(.18, .32), { ty: 'l', f: J(750, .3), f2: 260, g: R(.7, 1.1), a: R(.006, .025), c: 4 }); noise(o, R(.02, .08), .3, { f: J(1800, .25), q: .5, g: R(.15, .35), a: .08, c: 3 }); if (rnd() < .4) creak(o, .08, .22, 90, .5, [[420, 1, .03], [980, .6, .02]]); }, { g: .3 });
  T1('tree_knock', 5, .4, o => { modal(o, 0, [[J(215), 1, .06], [J(380), .6, .045], [J(720), .3, .03]]); noise(o, 0, .03, { f: 1100, q: .6, g: 1.1, a: .0006, c: 5 }); crackle(o, .01, .22, 12, 1500, 5200, .35); }, { g: .32, ref: 2.5 });
  T1('bush_brush', 6, .9, o => { rustle(o, 0, .8, 1, R(3000, 4200)); rustle(o, .12, .5, .6, 5600); if (rnd() < .4) snap(o, R(.1, .4), .4, 1.5); }, { g: .22, core: 1 });
  T1('fence_rattle', 4, .9, o => { hit(o, 0, 'wood', 1, 1); for (let i = 0; i < 8; i++) { const t = .03 + i * R(.028, .05); hit(o, t, 'wood', 1, .5 / (1 + i * .45), .9, R(.8, 1.4)); } modal(o, .02, [[J(1900), .1, .08]]); }, { g: .36, ref: 3.5 });
  T1('gate_latch', 3, 1.1, o => { latch(o, 0, .9, .75); modal(o, 0, [[J(980), .35, .16], [J(2150), .25, .12]]); creak(o, .1, .7, R(95, 150), 2, modes(MAT.metal, 1, 1, 1.2).map(([f, a, T]) => [f, a, T * .18])); hit(o, .86, 'wood', 1, .5); }, { g: .3, ref: 3 });
  T1('mailbox_flap', 4, .8, o => { creak(o, 0, .18, 260, .8, [[1100, 1, .03], [2300, .7, .02]]); hit(o, .22, 'metal', 1, 1, .9, 1.15); modal(o, .22, [[J(390), .7, .16], [J(720), .5, .14]]); hit(o, .31, 'metal', 1, .25, .9, 1.15); }, { g: .3, ref: 2.5 });
  T1('sign_wobble', 4, 1.7, o => { const f = J(150, .15), M = [[1, 1], [1.7, .8], [2.6, .6], [3.9, .45], [5.6, .28], [8.1, .14]], w = R(6, 8), x = mk(1.7); modal(x, 0, M.map(([r, a]) => [f * r * J(1, .02), a, 1.1 / (1 + r * .12)])); for (let i = 0; i < x.length; i++) o[i] += x[i] * (.55 + .45 * Math.sin(TAU * w * i / SR)); noise(o, 0, .01, { f: 2600, g: .6, a: .0003 }); }, { g: .26, ref: 3.5, sr: 22050 });
  T1('car_tap', 5, .6, o => { const f = J(118, .12); modal(o, 0, [[f, 1, .12], [f * 1.68, .7, .1], [f * 2.4, .5, .08], [f * 4.3, .3, .06], [f * 7.2, .16, .04]]); noise(o, 0, .012, { f: 1700, q: .7, g: .9, a: .0004 }); cloud(3, .1, 1, u => hit(o, .02 + u, 'plastic', 0, .08)); }, { g: .36, ref: 3 });
  T1('tyre_kick', 4, .4, o => { chirp(o, 0, R(.12, .19), J(118, .15), J(72, .1), R(.7, 1.1), { c: 4 }); modal(o, 0, [[J(205, .15), R(.3, .6), .09], [J(330, .15), R(.15, .4), .06], [J(640, .2), R(.08, .25), .04]]); noise(o, 0, R(.02, .05), { f: J(1000, .3), q: .6, g: R(.8, 1.4), c: 5 }); }, { g: .4, ref: 3 });
  T1('swing_squeak', 4, 1.7, o => { creak(o, 0, .5, R(330, 420), 1.5, [[J(1450), 1, .04], [J(2300), .8, .03], [3700, .3, .02]]); creak(o, .85, .42, R(270, 340), 1.2, [[J(1300), 1, .04], [J(2150), .8, .03]]); cloud(8, 1.2, 1, u => modal(o, u, [[RL(2600, 4600), .05, .04]])); biq(o, 'l', 3800); biq(o, 'l', 4500); }, { g: .15, ref: 4 });
  T1('keyboard', 4, 1.1, o => { let t = 0; while (t < 1) { const g = R(.5, 1), f = R(.85, 1.2); modal(o, t, [[2300 * f, .5 * g, .012], [900 * f, .4 * g, .02], [340, .3 * g, .025]]); noise(o, t, .006, { f: 3300, q: .7, g: g * .7, a: .0003 }); noise(o, t + .06, .004, { f: 4200, g: g * .25, a: .0003 }); t += RL(.07, .2); } }, { g: .15 });
  T1('hangers', 4, .9, o => { noise(o, 0, .4, { f: 1300, f2: 900, q: .6, g: .3, a: .12, c: 3 }); for (let i = 0; i < 6; i++) modal(o, R(0, .5), [[RL(1900, 3600), R(.1, .5), .07], [RL(4200, 6000), .1, .04]]); }, { g: .2 });
  T1('pool_balls', 3, 1.6, o => { noise(o, 0, .01, { f: 2600, g: 1, a: .0002 }); cloud(13, .5, 2.2, (u, a) => modal(o, u, [[J(2750), a * R(.4, 1), .022], [J(4650), a * .5, .015], [J(6200), a * .3, .01]])); for (const t of [.35, .7]) chirp(o, t + R(0, .2), .08, 110, 70, .5); noise(o, .05, 1.4, { f: 520, q: .7, g: .1, a: .05, c: 3 }); }, { g: .3, ref: 2.5 });
  T1('chair_scrape', 4, .8, o => { const x = mk(.45); for (let s = 0; s < .44;) { x[s * SR | 0] = R(.4, 1); s += 1 / (R(150, 210) * (1 + s)); } add(o, bank(x, [[330, 1, .03], [760, .8, .02], [1480, .5, .014], [2600, .25, .01]], .1), 0, 2.5); hit(o, .46, 'wood', 1, .5); }, { g: .26, ref: 2.5 });
  T1('bin_lid', 4, .9, o => { hit(o, 0, 'plastic', 2, .7); noise(o, .05, .2, { f: 700, q: .6, g: .3, a: .08 }); hit(o, .3, 'plastic', 2, 1); chirp(o, .3, .12, 125, 75, .9); hit(o, .38, 'plastic', 1, .25); }, { g: .32, ref: 3 });
  T1('metal_can', 4, 1.3, o => { const f = J(240, .15); modal(o, 0, [[f, 1, .4], [f * 1.9, .8, .5], [f * 2.8, .55, .4], [f * 4.4, .4, .3], [f * 6.7, .2, .18]]); noise(o, 0, .01, { f: 2900, g: .8, a: .0003 }); modal(o, .16, [[f * 1.02, .3, .25], [f * 1.92, .25, .25]]); }, { g: .28, ref: 3 });
  T1('cooler_door', 3, 1, o => { noise(o, 0, .06, { f: 600, q: .6, g: 1, a: .005, c: 4 }); noise(o, .06, .4, { f: 420, q: .5, g: .35, a: .1, c: 3 }); cloud(8, .3, 1, u => hit(o, .1 + u, 'glass', 1, .1, .7)); hit(o, .72, 'rubber', 2, .9); hit(o, .725, 'glass', 2, .18, .6); }, { g: .32, ref: 2.5 });
  T1('pump_nozzle', 3, 1.7, o => { latch(o, 0, .9, .6); hit(o, .02, 'metal', 1, .35); hit(o, .2, 'plastic', 1, .4); chirp(o, .5, .3, 60, 118, .5, { a: .08, c: 2 }); noise(o, .55, 1.1, { f: 900, q: .5, g: .35, a: .1, c: 1.5 }); for (let i = 0; i < 20; i++) modal(o, .7 + i * .045, [[1900, .09, .01]]); }, { g: .32, ref: 3 });
  T1('file_cabinet', 4, 1.1, o => { latch(o, 0, .5, .6); noise(o, .03, .55, { f: 520, f2: 860, q: .6, g: .6, a: .08, c: 1.6, am: s => .6 + .4 * Math.sin(s * 170) }); modal(o, .03, [[J(260), .25, .5], [J(610), .15, .4]]); hit(o, .6, 'metal', 2, .8, .7); }, { g: .34, ref: 2.5 });
  T1('wardrobe_open', 4, 1.3, o => { latch(o, 0, .4, .8); creak(o, .06, .7, R(60, 95), 2.6, HB()); for (let i = 0; i < 4; i++) modal(o, .7 + R(0, .35), [[RL(1900, 3300), .14, .07]]); }, { g: .28 });
  T1('dryer', 1, 2.6, o => { noise(o, 0, 2.6, { f: 420, q: .5, g: .5, c: .01 }); for (let i = 0; i < 3; i++) { chirp(o, i * .82 + .1, .15, 92, 55, .9, { a: .01 }); hit(o, i * .82 + .34, 'metal', 0, .12, .7); } for (let i = 0; i < o.length; i++) o[i] += .12 * Math.sin(TAU * 60 * i / SR); }, { g: .15, ref: 2 });
  T1('toy_squeak', 3, .6, o => { tone(o, 0, [[0, 900, 0], [.04, 1500, 1], [.16, 1750, .8], [.24, 1200, 0]], 1, { h: [1, .5, .3, .15], am: [90, .3] }); tone(o, .3, [[0, 1100, 0], [.05, 900, .4], [.18, 700, 0]], 1, { h: [1, .3], br: .3 }); }, { g: .13 });
  T1('tent_flap', 3, .7, o => { for (const t of [0, .12, .27]) { noise(o, t, .09, { f: 950, f2: 600, q: .6, g: .9 - t * 2, a: .008, c: 4 }); chirp(o, t, .05, 120, 80, .4); } noise(o, 0, .5, { f: 3800, q: .5, g: .16, a: .1 }); }, { g: .28, ref: 3 });
  T1('chain', 4, .9, o => cloud(18, .6, 1.2, (u, a) => modal(o, u, [[RL(2200, 5600), a * R(.2, .8), .05], [RL(1100, 1900), a * .3, .04]])), { g: .18, ref: 2.5 });
  T1('floorboard', 7, .7, o => { const d = R(.16, .4); creak(o, .01, d, RL(38, 80), 2, [[J(210), 1, .05], [J(430), .8, .035], [J(880), .4, .02]]); chirp(o, 0, .06, 100, 65, .3); }, { g: .1, ref: 2, core: 1 });
  T1('piano_smash', 2, 3.2, o => { for (let i = 0; i < 9; i++) { const f = 65.4 * 2 ** (R(0, 48) / 12); for (let n = 1; n < 9; n++) modal(o, R(0, .05), [[f * n * (1 + .0004 * n * n), .3 / n, 2.4 / (1 + n * .2)]]); } BREAK.wood(o, 2); }, { g: .7, ref: 5 });
  T1('book_rain', 3, 1.8, o => cloud(9, 1.3, 1, (u, a) => { chirp(o, u, .08, 130, 74, a); noise(o, u, .05, { f: 1000, q: .6, g: a, c: 5 }); crackle(o, u, .1, 9, 2000, 6500, a * .3); }), { g: .4, ref: 3 });
  T1('groceries_fall', 3, 1.7, o => cloud(14, 1.2, 1.2, (u, a) => hit(o, u, pick(['metal', 'plastic', 'paper', 'glass']), rnd() * 2 | 0, a * R(.3, .9), .9, R(.8, 1.4))), { g: .4, ref: 3 });

  // ---- impulse responses, two channels ----
  function impulse(kind, rate) {     // convolvers need the rate of the audio context
    SR = rate; rnd = seeded({ out: 5, hall: 13 }[kind] || 9); const out = [];
    for (let c = 0; c < 2; c++) {
      let o;
      if (kind === 'out') { o = mk(1.9); for (let i = 0; i < 46; i++) { const t = .035 + rnd() ** 1.5 * .7; noise(o, t, R(.01, .05), { f: RL(450, 2400), q: .5, g: Math.exp(-t * 4.2) * R(.3, 1), a: .003 }); } noise(o, .03, 1.85, { ty: 'l', f: 1700, f2: 260, g: .22, a: .09, c: 6.5 }); }
      else if (kind === 'hall') { o = mk(1.7); for (let i = 0; i < 26; i++) { const t = .012 + rnd() * .11; o[t * SR | 0] += R(-1, 1) * Math.exp(-t * 11); } noise(o, .015, 1.65, { ty: 'l', f: 4200, f2: 500, g: .42, a: .012, c: 6.9 }); biq(o, 'h', 100); }
      else { o = mk(.55); for (let i = 0; i < 16; i++) { const t = .003 + rnd() * .04; o[t * SR | 0] += R(-1, 1) * Math.exp(-t * 26); } noise(o, .004, .52, { ty: 'l', f: 5200, f2: 900, g: .5, a: .004, c: 6.9 }); biq(o, 'h', 110); }
      let e = 0; for (const v of o) e += v * v; const g = 1 / Math.sqrt(e); for (let i = 0; i < o.length; i++) o[i] *= g;
      const b = 400; for (let i = 0; i < b; i++) o[o.length - 1 - i] *= i / b; out.push(o);
    }
    return { sr: SR, ch: out };
  }

  function render(name, i, cap = 1e9) {      // cap: highest sample rate, phones use a lower one
    const r = RECIPES.get(name); if (!r) return null;
    SR = Math.min(r.sr, cap); rnd = seeded(hash(name) + i * 7919);
    return finish(r.fn(i), r.peak || .9, r.loop);
  }
  const meta = [...RECIPES.values()].map(({ name, n, sr, g, ref, loop, core }) => ({ name, n, sr, g, ref, loop: !!loop, core: !!core }));
  return { render, impulse, meta };
}

function workerMain(makeSynth) {
  const S = makeSynth(); let queue = [];
  const ch = new MessageChannel(); let busy = false;
  let cap = 1e9; const send = (name, i) => { const d = S.render(name, i, cap); self.postMessage({ name, i, d }, [d.buffer]); };
  ch.port1.onmessage = () => { const t = performance.now(); while (queue.length && performance.now() - t < 12) { const [n, i] = queue.shift(); send(n, i); } if (queue.length) ch.port2.postMessage(0); else busy = false; };
  self.onmessage = e => {
    if (e.data.cap) cap = e.data.cap;
    if (e.data.ir) { for (const k of ['out', 'hall', 'in']) { const r = S.impulse(k, e.data.rate); self.postMessage({ ir: k, sr: r.sr, ch: r.ch }, r.ch.map(c => c.buffer)); } return; }
    if (e.data.need) queue.unshift(...e.data.need); else queue.push(...e.data.queue);
    if (!busy && queue.length) { busy = true; ch.port2.postMessage(0); }
  };
}

const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const SIZE = s => typeof s === 'string' ? s : s == null ? 'm' : s < .35 ? 's' : s < 1.1 ? 'm' : 'l';   // metres or 's' 'm' 'l'
// Within a size class the pitch still follows the size: a stick sounds higher than a beam
const PITCH = (size, s = SIZE(size)) => typeof size === 'number' ? clamp(Math.pow({ s: .2, m: .65, l: 1.9 }[s] / Math.max(.03, size), .22), .78, 1.32) : 1;
const TOOLS = { hammer: 'sledge', axe: 'axe', crowbar: 'crow', flashlight: 'torch', sword: 'blade', greatsword: 'blade', katana: 'blade', rapier: 'blade' }, TMAT = { wood: 'wood', metal: 'metal', concrete: 'stone', brick: 'stone', plaster: 'stone', ceramic: 'stone', fabric: 'soft', rubber: 'soft', dirt: 'soft', plastic: 'soft' };
const MATERIALS = ['wood', 'glass', 'metal', 'concrete', 'brick', 'fabric', 'ceramic', 'plastic', 'paper', 'foliage', 'plaster', 'rubber', 'dirt'];
const SURFACE = { ice: 'concrete', grass_ground: 'grass', forest_floor: 'leaves', sidewalk: 'concrete', floor_wood: 'wood', tile_white: 'tile', tile_checker: 'tile', rug: 'carpet', brick: 'concrete', stone: 'concrete', barnwood: 'wood', corrugated: 'metal', fabric: 'carpet', plaster: 'wood', ceramic: 'tile', plastic: 'tile', glass: 'tile', foliage: 'leaves', rubber: 'asphalt', paper: 'leaves',
  clapboard: 'wood', shingle_wall: 'wood', board_batten: 'wood', log: 'wood', cedar: 'wood', wood_grain: 'wood', wood_worn: 'wood', painted_wood: 'wood', painted_worn: 'wood', broken_wood: 'wood', butcher: 'wood', bark_pine: 'wood', bark_birch: 'wood', roof_shake: 'wood', cardboard: 'carpet', books: 'carpet', leather: 'carpet', linen: 'carpet', wicker: 'wood',
  roof_asphalt: 'asphalt', roof_tile: 'tile', slate: 'tile', vinyl: 'tile', marble: 'tile', granite: 'tile', ceiling: 'wood', ceiling_tile: 'wood', wallpaper: 'wood', roof_metal: 'metal', metal_brushed: 'metal', metal_painted: 'metal', stainless: 'metal', rust: 'metal', stucco: 'concrete', cinder: 'concrete', rock: 'concrete', road_paint: 'asphalt', moss: 'grass', litter: 'leaves' };
const MAXV = 32, HRTF = 10, NATURAL = /^(punch|impact|break|tool|touch|step|land|settle|crash|body|thud|bullet)_?/;

const THINGS = {
  curtain: 'curtain', blinds: 'blinds', book: 'book_touch', carton: 'carton', dish: 'dish_clink', dishes: 'dish_stack', bottle: 'bottle_clink', window: 'glass_rattle', mirror: 'glass_rattle', frame: 'frame_wobble', pan: 'pan', cutlery: 'cutlery',
  cushion: 'cushion', sofa: 'cushion', bed: 'cushion', plant: 'bush_brush', keyboard: 'keyboard', drum: 'metal_can', barrel: 'metal_can', chair: 'chair_scrape', hangers: 'hangers', clothes: (s, o) => { s.touch('fabric', { ...o, v: 1.3 * (o.v || 1) }); s.play('cloth', { ...o, v: 2 }); }, rackclothes: (s, o) => { s.touch('fabric', o); s.play('hangers', { ...o, v: .5 * (o.v || 1) }); }, pool: 'pool_balls', toy: 'toy_squeak',
  tree: 'tree_knock', bush: 'bush_brush', shrub: 'bush_brush', reeds: 'bush_brush', corn: 'bush_brush', hedge: 'bush_brush', fence: 'fence_rattle', gate: 'gate_latch', chainlink: 'chain', mailbox: 'mailbox_flap', postbox: 'mailbox_flap', newsbox: 'mailbox_flap',
  roadsign: 'sign_wobble', stopsign: 'sign_wobble', speedsign: 'sign_wobble', sign: 'sign_wobble', car: 'car_tap', tyre: 'tyre_kick', tyres: 'tyre_kick', swing: 'swing_squeak', bin: 'bin_lid', tent: 'tent_flap', ball: 'ball_bounce', hoop: 'rim',
  bench: (s, o) => s.impact('wood', .3, { p: o.p, size: 'm' }), picnic: (s, o) => s.impact('wood', .35, { p: o.p, size: 'l' }), pole: 'tree_knock', logseat: 'tree_knock', jetty: 'floorboard', lamp: (s, o) => { s.play('halyard', { ...o, v: .8 }); s.touch('metal', o); }, flagpole: 'halyard',
  hydrant: (s, o) => s.impact('metal', .35, { p: o.p, size: 'm' }), silo: 'sign_wobble', windmill: 'sign_wobble', birdbath: 'splash_s', water: 'splash_s', fountain: 'splash_s', haybale: 'bush_brush', campfire: 'dust_fall',
  // more of the street and the yards. 'pool' is the billiard table indoors, so the swimming pool goes by pooltub
  lamppost: (s, o) => { s.play('halyard', { ...o, v: .8 }); s.touch('metal', o); }, trafficlight: (s, o) => { s.play('halyard', { ...o, v: .7 }); s.touch('metal', o); }, hoopstand: 'rim', backstop: 'chain', scoreboard: 'sign_wobble', bleachers: 'sign_wobble', bikerack: (s, o) => { s.touch('metal', o); s.play('halyard', { ...o, v: .6, rate: 1.2 }); }, bike: ['bike_bell', 'chain'],
  phonebox: (s, o) => { s.touch('metal', o); s.play('glass_rattle', { ...o, v: .7 }); }, busstop: (s, o) => { s.touch('metal', o); s.play('glass_rattle', { ...o, v: .6 }); }, townsign: 'tree_knock', forsale: 'sign_wobble', pricesign: 'sign_wobble', aframe: (s, o) => { s.touch('wood', o); s.play('chair_scrape', { ...o, v: .5 }); }, yardflag: (s, o) => { if (o.snd === 'metal') s.touch('metal', o); s.play('cloth', { ...o, v: 1.3 * (o.v || 1) }); }, meter: (s, o) => { s.touch('metal', o); s.play('register', { ...o, v: .12, rate: 1.5 }); },
  tallGrass: 'bush_brush', beanrow: 'bush_brush', compost: ['tree_knock', 'scrape_dirt'], tarp: 'tent_flap', hose: 'touch_rubber', tools: (s, o) => { s.touch(o.snd || 'metal', o); s.play('sign_wobble', { ...o, v: .4 * (o.v || 1), rate: 1.3 }); }, toys: 'toy_squeak', planks: ['tree_knock', 'scrape_wood'], waterbutt: (s, o) => { s.touch('plastic', o); s.play('splash_s', { ...o, v: .5 }); }, pots: 'dish_clink', basket: 'cloth',
  doghouse: 'tree_knock', shed: 'tree_knock', woodpile: ['tree_knock', 'scrape_wood'], pallets: 'fence_rattle', crates: 'tree_knock', gazebo: 'tree_knock', bandstand: 'floorboard', playset: 'floorboard', seesaw: 'swing_squeak', sandbox: 'scrape_dirt', gardenbed: 'bush_brush', planter: 'bush_brush', hayroll: 'bush_brush', trampoline: 'cushion', hammock: 'swing_squeak', lawnchair: 'chair_scrape', cafetable: 'chair_scrape', patioset: 'chair_scrape',
  clothesline: 'cloth', grill: (s, o) => { s.touch('metal', o); s.play('pan', { ...o, v: .7 }); }, firepit: ['touch_concrete', 'scrape_concrete'], propane: 'metal_can', trough: (s, o) => { s.touch('metal', o); s.play('splash_s', { ...o, v: .5 }); }, wheelbarrow: ['bin_lid', 'sign_wobble'], mower: (s, o) => { s.touch('metal', o); s.play('bin_lid', { ...o, v: .35, rate: 1.35 }); }, ladder: (s, o) => { s.touch('metal', o); s.play('halyard', { ...o, v: .8, rate: .9 }); }, iron: (s, o) => { s.touch('metal', o); s.play('halyard', { ...o, v: .5, rate: .75 }); }, dumpster: 'bin_lid', cone: 'touch_rubber', barrier: 'sign_wobble', flamingo: 'touch_plastic', kidpool: 'splash_s', pooltub: (s, o) => { s.touch(o.snd || 'plastic', o); s.play('splash_s', { ...o, v: .8 }); },
  rowboat: 'tree_knock', trailerboat: 'touch_plastic', bridge: 'touch_concrete', grave: 'touch_concrete', standstone: 'touch_concrete', sundial: 'touch_concrete', sundialf: 'touch_concrete', riftarch: 'touch_concrete', deadtree: ['tree_knock', 'branch_snap'], swamptree: 'tree_knock', cattails: 'bush_brush', bonepile: (s, o) => { s.play('branch_snap', { ...o, v: .55 * (o.v || 1), rate: 1.35 }); s.touch('ceramic', { ...o, v: .5 }); }, eggsacs: (s, o) => { s.play('cushion', o); s.play('flesh_hit', { ...o, v: .35 * (o.v || 1), rate: .8 }); }, statue: 'touch_concrete', fencepost: 'fence_rattle',
  rock: 'touch_concrete', stump: 'tree_knock', log: 'tree_knock', reed: 'bush_brush', flower: 'rustle', fern: 'bush_brush', person: (s, o) => { s.touch('fabric', o); s.play('cloth', { ...o, v: 3 }); }, deadBranch: (s, o) => s.play('branch_snap', { ...o, v: .6 * (o.v || 1) }), mushroom: 'rustle', wheat: 'bush_brush', grass: 'rustle',
  // furniture, by the object it is part of (see furn)
  door: (s, o) => { if (o.snd === 'glass') return s.play('glass_rattle', o); s.touch(o.snd, o); s.play('door_latch', { ...o, v: .45 * (o.v || 1) }); },
  pianokey: (s, o) => s.piano(48 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][Math.random() * 12 | 0], { p: o.p, v: .8 }), pianobody: (s, o) => { s.touch('wood', o); s.play('piano', { ...o, v: .12, rate: .5 }); },
  sheet: (s, o) => { s.touch('metal', o); s.play('sign_wobble', { ...o, v: .5 * (o.v || 1), rate: 1.15 }); }, fridge: (s, o) => { s.touch('metal', o); s.play('bottle_clink', { ...o, v: .5 }); }, stove: (s, o) => { s.touch('metal', o); s.play('pan', { ...o, v: .5 }); }, drawers: (s, o) => { s.touch('wood', o); s.play('cutlery', { ...o, v: .22, rate: .8 }); }, dishes2: (s, o) => { s.touch('wood', o); s.play('dish_clink', { ...o, v: .6 }); },
  gascan: (s, o) => { s.touch('plastic', o); s.play('splash_s', { ...o, v: .2, rate: .7 }); }, bulb: (s, o) => s.play('touch_glass', { ...o, rate: 1.35 }), knob: (s, o) => s.play('door_latch', { ...o, v: .5 }), blackboard: (s, o) => s.play('touch_concrete', { ...o, rate: 1.4 }), tank: (s, o) => { s.touch('ceramic', o); s.play('splash_s', { ...o, v: .25 }); }, hangers2: (s, o) => { s.touch('wood', o); s.play('hangers', { ...o, v: .5 }); }, screen_: 'touch_glass', shade: 'touch_paper', watertop: 'splash_s', awning: 'tent_flap', shelfgoods: ['touch_paper', 'metal_can'], tin: 'metal_can', bell: 'bell', antenna: 'halyard',
  sheets: (s, o) => { s.touch('paper', o); s.play('book_touch', { ...o, v: .5 * (o.v || 1), rate: 1.3 }); }, swinging: (s, o) => { s.touch(o.snd || 'metal', o); s.play('swing_squeak', { ...o, v: .35, rate: 1.3 }); }, pills: (s, o) => { s.touch('wood', o); s.play('toy_rattle', { ...o, v: .5 }); }, rail: (s, o) => { s.touch('metal', o); s.play('hangers', { ...o, v: .6 }); },
  // use entries, by label or type
  'Fuel pump': 'pump_nozzle', Cooler: 'cooler_door', 'Filing cabinet': 'file_cabinet', 'Tool chest': 'file_cabinet', Wardrobe: 'wardrobe_open', 'Bell rope': 'church_bell', Dryer: 'dryer'
};
const HITS = new Set(['tallGrass', 'beanrow', 'tarp', 'tools', 'toys', 'waterbutt', 'pots', 'basket', 'deadtree', 'swamptree', 'cattails', 'bonepile', 'eggsacs', 'window', 'mirror', 'frame', 'fence', 'mailbox', 'postbox', 'roadsign', 'stopsign', 'speedsign', 'sign', 'car', 'pan', 'drum', 'bush', 'shrub', 'plant', 'book', 'bin', 'chainlink', 'lamp', 'silo', 'hedge', 'corn', 'reed', 'flower', 'fern', 'dish', 'dishes', 'bottle', 'cutlery', 'curtain', 'blinds', 'carton', 'pianobody', 'pianokey', 'sheet', 'fridge', 'stove', 'dishes2', 'drawers', 'keyboard', 'toy', 'hangers', 'swing', 'seesaw', 'hoop', 'backstop', 'bleachers', 'scoreboard', 'lamppost', 'trafficlight', 'flagpole', 'windmill', 'phonebox', 'busstop', 'forsale', 'pricesign', 'aframe', 'meter', 'bike', 'bikerack', 'grill', 'propane', 'trough', 'wheelbarrow', 'mower', 'ladder', 'iron', 'pallets', 'yardflag', 'firepit', 'patioset', 'cafetable', 'lawnchair', 'hammock', 'dumpster', 'barrier', 'kidpool', 'pooltub', 'barrel', 'tin', 'tyre', 'tyres', 'chainlink', 'gascan', 'tank', 'watertop', 'awning', 'tent', 'planter', 'gardenbed', 'haybale', 'hayroll', 'cushion', 'sofa', 'bed', 'trampoline', 'clothesline', 'newsbox']);
const BREAKS = { beanrow: 'bush_brush', compost: 'dust_fall', tarp: 'tent_flap', tools: 'bin_lid', toys: 'toy_squeak', planks: 'tree_knock', waterbutt: 'splash_l', pots: 'dish_stack', basket: 'cloth', deadtree: 'branch_snap', swamptree: 'branch_snap', cattails: 'bush_brush', bonepile: 'branch_snap', eggsacs: 'flesh_thud', book: 'book_fall', dish: 'dish_stack', cutlery: 'cutlery', pan: 'pan', bush: 'bush_brush', shrub: 'bush_brush', plant: 'bush_brush', roadsign: 'sign_wobble', stopsign: 'sign_wobble', speedsign: 'sign_wobble', bin: 'metal_can', fence: 'fence_rattle', mailbox: 'mailbox_flap', pianobody: 'piano_smash', shelfgoods: 'groceries_fall', drum: 'metal_can', barrel: 'metal_can', tin: 'metal_can', curtain: 'curtain', blinds: 'blinds', carton: 'carton', bottle: 'bottle_clink', dishes2: 'dish_stack', fridge: 'bottle_clink', stove: 'pan', grill: 'pan', sheet: 'sign_wobble', keyboard: 'keyboard', hangers: 'hangers', swing: 'chain', backstop: 'chain', hoop: 'rim', newsbox: 'mailbox_flap', postbox: 'mailbox_flap', pooltub: 'splash_l', kidpool: 'splash_l', watertop: 'splash_l', trough: 'splash_l', tank: 'splash_l', tent: 'tent_flap', awning: 'tent_flap', dumpster: 'metal_can', propane: 'metal_can', bike: 'chain', forsale: 'sign_wobble', pricesign: 'sign_wobble', mower: 'pan', wheelbarrow: 'bin_lid', ladder: 'halyard', iron: 'halyard', cafetable: 'pan', meter: 'cutlery', firepit: 'dust_fall', hammock: 'cloth', yardflag: 'cloth', lawnchair: 'chair_scrape', patioset: 'chair_scrape', pallets: 'fence_rattle', barrier: 'fence_rattle', scoreboard: 'sign_wobble', bleachers: 'sign_wobble', trafficlight: 'glass_rattle', phonebox: 'glass_rattle', planter: 'bush_brush', gardenbed: 'bush_brush', hedge: 'bush_brush', haybale: 'bush_brush', hayroll: 'bush_brush', corn: 'bush_brush', woodpile: 'tree_knock', bell: 'bell', tyre: 'tyre_kick', tyres: 'tyre_kick', toy: 'toy_squeak' };

// What a piece of furniture answers when touched, from the object it belongs to and its own material. 'plain' means the
// bare material is right; null leaves it to the shape rules in kindOf.
// The part of a street or yard prop that makes its special sound; its other parts sound like what they are made of
const PMAT = { beanrow: /foliage/, compost: /wood|dirt/, tarp: /fabric/, tools: /metal|wood/, toys: /plastic|rubber/, planks: /wood/, waterbutt: /plastic/, pots: /ceramic/, basket: /fabric|wood/, planter: /foliage/, gardenbed: /foliage/, phonebox: /metal|glass|plastic/, statue: /concrete/, grave: /concrete/, playset: /wood/, sandbox: /dirt/, clothesline: /fabric/, campfire: /foliage/, firepit: /concrete/, mower: /metal/, wheelbarrow: /metal/, bike: /metal/, pallets: /wood/, barrier: /metal|wood/, propane: /metal/, lawnchair: /metal/, ladder: /metal/, forsale: /metal/, meter: /metal/, dumpster: /metal|plastic/, patioset: /wood|plastic|metal/, aframe: /wood/, cone: /rubber/, birdbath: /plastic/, busstop: /metal|plastic/, pole: /wood/, flagpole: /metal/, tent: /fabric/, trampoline: /fabric/, grill: /metal/, bandstand: /wood/, mailbox: /metal/, bridge: /concrete/, bench: /wood/, picnic: /wood/, trough: /plastic|metal/, kidpool: /plastic/, hammock: /fabric|wood/, cafetable: /metal|wood/, yardflag: /fabric|metal/, trailerboat: /plastic|wood/, shed: /wood/, doghouse: /wood/, hoop: /metal|plastic/, seesaw: /wood|metal/ };
const SOFT = /^(sofa|armchair|bed|cot2?|booth|seats|barber|exam|stool|officechair|patioset|rocker|bench|altar)$/, CHAIR = /^(chair|stool|officechair|rocker|schooldesk|patioset|seats|barber|bench)$/;
const SHEET = /^(lockers|toolchest|filecab|metalshelf|washer|dryers|acunit|rack|gondola|wallshelf|till|cooler|popcorn|pump)$/;
function furn(q) {
  const f = q.fk, n = q.snd, big = q.s ? Math.max(...q.s) : 1, y = q.s ? q.s[1] : 1;
  if (n === 'glass') return q.e > 0 ? 'bulb' : q.mir ? 'mirror' : f === 'blackboard' ? 'blackboard' : big > .45 || f === 'tv' ? 'window' : null;
  if (n === 'fabric') { if (/lamp|ceil/.test(f)) return 'shade'; if (f === 'toybox') return 'toy'; if (f === 'rack') return 'rackclothes'; if (/coatrack|clothtable|mannequin|towel|dryers/.test(f)) return 'clothes'; if (f === 'patioset' && big > 1) return 'awning'; if (/rug|mat/.test(f) || q.flat) return 'plain'; if (f === 'hay') return 'haybale'; if (f === 'display') return 'plain'; if (f === 'screen') return 'curtain'; if (SOFT.test(f)) return 'cushion'; return null; }
  if (n === 'foliage') return f === 'hay' ? 'haybale' : 'plant';
  if (f === 'piano') return n === 'plastic' ? 'pianokey' : n === 'paper' ? 'sheets' : 'pianobody'; if (f === 'pendant' && n === 'metal') return 'swinging'; if (f === 'pool') return 'pool';
  if (/^(plant|pot|fireplace)$/.test(f) && n === 'ceramic') return 'plain'; if (/^(toilet|bath|sink|vanity)$/.test(f) && n === 'ceramic') return big > .3 ? 'tank' : 'plain';
  if (n === 'rubber') return f === 'tyres' ? 'tyre' : 'plain'; if (f === 'gascan') return 'gascan'; if (f === 'barrel') return 'barrel'; if (f === 'bin') return 'bin';
  if (n === 'metal') { if (CHAIR.test(f)) return 'chair'; if (f === 'fridge') return 'fridge'; if (/^(stove|grill)$/.test(f)) return big > .25 ? 'stove' : null; if (big < .2 && !/rack|goods/.test(f)) return q.k === 'cyl' && big > .06 && /counter|gondola|wallshelf|metalshelf|cooler/.test(f) ? 'tin' : 'knob'; if (SHEET.test(f)) return q.k === 'cyl' && big < .3 ? 'tin' : 'sheet'; if (/lamp|ceil|tube/.test(f)) return 'plain'; if (f === 'mower') return 'mower'; if (f === 'hood') return 'sheet'; if (f === 'showercurtain') return 'rail'; if (f === 'rail') return 'rail'; if (f === 'pan') return 'pan'; return 'plain'; }
  if (f === 'bookledge') return /leather|books/.test(q.m) || n === 'paper' ? 'book' : 'plain'; if (/^(paperroll|kitchentowel|papers|poster)$/.test(f)) return n === 'paper' ? 'sheets' : 'plain'; if (f === 'kettle') return n === 'metal' ? 'pan' : 'plain'; if (f === 'cupshelf') return n === 'wood' ? 'plain' : 'dish'; if (/^(picture|menuboard)$/.test(f)) return 'frame'; if (f === 'hangsign' || f === 'pendant') return 'swinging'; if (f === 'medcab') return 'pills'; if (f === 'hooks') return 'plain'; if (/^(outlet|fruit)$/.test(f)) return 'plain';
  if (n === 'wood') { if (CHAIR.test(f)) return 'chair'; if (/^(counter|dresser|desk|side|night|cabinet|filecab|island|vanity|sink|workbench)$/.test(f)) return y < .06 ? 'plain' : 'drawers'; if (f === 'hutch') return 'dishes2'; if (f === 'wardrobe') return 'hangers2'; if (f === 'frame') return 'frame'; return 'plain'; }
  return null;
}

// Decibels that bring single sounds onto their rung of the ladder (tools/sound_levels.mjs measures it): steps and touches quiet, doors and
// hits moderate, breaks and voices louder, crashes, then guns, blasts the loudest. Nothing here touches the ambience.
const TRIM = [[/^(impact|bullet)_foliage/, -5.5], [/^break_paper_s/, -4], [/^break_plastic_[ml]/, 4.5], [/^step_(leaves|water)/, -4], [/^step_(concrete|tile|carpet)/, 3], [/^touch_/, 3],
  [/^toilet/, -8], [/^whoosh/, -4], [/^(flashlight|light_switch|gun_dry|shell_casing)$/, 3], [/^mon_brute_idle/, -6], [/^explosion(_(fuel|propane|gas))?$/, 5], [/^transformer_blow/, 3], [/^gun_(smg|minigun|glauncher|launcher)$/, 2.5]];
export class Sfx {
  constructor() { this.ready = false; this.volume = .9; this.buf = new Map(); this.meta = new Map(); this.voices = []; this.loops = new Set(); this.lp = [0, 0, 0]; this.lf = [0, 0, -1]; this.indoors = 0; this.amb = {}; this.quiet = 0; this._last = {}; this._next = {}; }

  // Call from a click, tap or key press. onProgress(0..1). Resolves when the core set can play; the rest arrives in the background.
  init(onProgress) {
    if (this._init) { this.ctx.resume?.(); return this._init; }
    const C = window.AudioContext || window.webkitAudioContext;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older browsers */ }
    this.ctx = new C({ latencyHint: 'interactive' }); this.ctx.resume?.();
    return this._init = this._setup(this.ctx, onProgress);
  }

  async _setup(ctx, onProgress) {
    this.ctx = ctx; this.touchDevice = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    // dry + two reverbs -> compressor -> limiter -> soft clip
    const clip = ctx.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.5, a = Math.abs(x); curve[i] = a < .7 ? x : Math.sign(x) * (.7 + .28 * Math.tanh((a - .7) / .28)); } clip.curve = curve;
    const pre = G(1 / 1.5, clip), lim = ctx.createDynamicsCompressor(), cmp = ctx.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09;
    cmp.threshold.value = -16; cmp.knee.value = 12; cmp.ratio.value = 3.5; cmp.attack.value = .004; cmp.release.value = .22; this.cmp = cmp; this.lim = lim;
    this.mud = ctx.createBiquadFilter(); this.mud.type = 'lowpass'; this.mud.frequency.value = 20000; this.mud.Q.value = .5; this.mud.connect(cmp); /* closes under water */ this.out = G(this.volume, this.mud); cmp.connect(lim); lim.connect(pre); clip.connect(ctx.destination);
    this.world = G(1, this.out); this.ui = G(1, this.out); this.bed = G(.6, this.out);
    this.sendOut = G(.2); this.sendIn = G(0); this.revOut = ctx.createConvolver(); this.revIn = ctx.createConvolver(); this.revOut.normalize = this.revIn.normalize = false; this.sendHall = G(0); this.revHall = ctx.createConvolver(); this.revHall.normalize = false; this.sendHall.connect(this.revHall); this.revHall.connect(this.out);
    this.sendOut.connect(this.revOut); this.sendIn.connect(this.revIn); this.revOut.connect(this.out); this.revIn.connect(this.out);
    this.wet = G(1); this.wet.connect(this.sendOut); this.wet.connect(this.sendIn); this.wet.connect(this.sendHall);

    // Only the core set is rendered up front. Everything else is made by the worker the first time it is needed (a few
    // milliseconds) and the least recently used of those are dropped again when the memory budget is reached.
    this.cap = this.touchDevice ? 22050 : 1e9; this.budget = (this.touchDevice ? 36 : 84) * 1e6; this.bytes = 0; this.used = new Map(); this.asked = new Set();
    this.synth = SYNTH(); for (const m of this.synth.meta) { m.sr = Math.min(m.sr, this.cap); if (this.touchDevice && m.n > 2 && !/^(piano|thunder|step_|bird_)/.test(m.name)) m.n = m.name.startsWith('break_') || m.name.startsWith('crash_') ? 2 : 3; this.meta.set(m.name, m); this.buf.set(m.name, new Array(m.n).fill(null)); }
    this._records(ctx); for (const m of this.meta.values()) { let d = 0; for (const [re, db] of TRIM) if (re.test(m.name)) d += db; if (d && !m.trim) { m.trim = 1; m.g *= 10 ** (d / 20); } }
    const jobs = []; for (const m of this.synth.meta) if (m.core) for (let i = 0; i < m.n; i++) jobs.push([m.name, i]);
    // one variation of everything important first, so the wait is short
    jobs.sort((a, b) => a[1] - b[1]); const firstN = jobs.filter(j => j[1] < 2).length; let got = 0, done; const core = new Promise(r => done = r);
    const count = () => { got++; if (onProgress && got <= firstN) onProgress(got / firstN); if (got === firstN) done(); };
    const setIR = (k, sr, ch) => { const b = ctx.createBuffer(2, ch[0].length, sr); ch.forEach((c, i) => b.copyToChannel(c, i)); ({ out: this.revOut, hall: this.revHall }[k] || this.revIn).buffer = b; };
    let ok = false;
    try {
      const url = URL.createObjectURL(new Blob([`const S=${SYNTH.toString()};(${workerMain.toString()})(S);`], { type: 'text/javascript' }));
      const w = this.worker = new Worker(url);
      await new Promise((res, rej) => { w.onerror = rej; const to = setTimeout(rej, 6000); w.onmessage = e => { if (e.data.ir) { setIR(e.data.ir, e.data.sr, e.data.ch); if (e.data.ir === 'in') { clearTimeout(to); res(); } } }; w.postMessage({ ir: 1, rate: ctx.sampleRate, cap: this.cap }); });
      w.onmessage = e => { this._store(e.data.name, e.data.i, e.data.d); count(); };
      w.onerror = () => this._mainRender(jobs, count);
      w.postMessage({ queue: jobs }); ok = true; URL.revokeObjectURL(url);
    } catch (e) { this.worker = null; }
    if (!ok) { for (const k of ['out', 'hall', 'in']) { const r = this.synth.impulse(k, ctx.sampleRate); setIR(k, r.sr, r.ch); } this._mainRender(jobs, count); }
    await core; this.ready = true; this._warm(); if (this._amb) this.ambience(this._amb);
  }
  async _mainRender(jobs, count) {
    const ch = new MessageChannel(); let t = performance.now();
    for (const [n, i] of jobs) { if (!this.buf.get(n)[i]) this._store(n, i, this.synth.render(n, i, this.cap)); count(); if (performance.now() - t > 6) { await new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); }); t = performance.now(); } }
  }
  // Recorded sounds (tools/pack_sounds.py) take the place of the synthesized ones as soon as their file is here. A clip is decoded, away
  // from the main thread, when it is first asked for; a few of the most common ones beforehand, one by one.
  _records(ctx) {
    for (const k in NEW) this.meta.set(k, { name: k, n: REC[k].length / 2, g: NEW[k][0], ref: NEW[k][1], loop: !!NEW[k][2], rec: 1 });
    for (const k in REC) if (!this.meta.has(k)) { const b = this.meta.get(k.replace(/_f$/, '')); if (b) this.meta.set(k, { ...b, name: k, n: REC[k].length / 2, core: false, rec: 1 }); }
    for (const [k, m] of this.meta) if (m.rec) this.buf.set(k, new Array(m.n).fill(null));
    this.pack = null; if (typeof ctx.decodeAudioData !== 'function' || this.recorded === false) return;
    this.packed = loadBytes('sounds.png').then(d => { this.pack = d; for (const k in REC) { const m = this.meta.get(k), a = this.buf.get(k); if (!m) continue; if (!m.rec) { for (const b of a) if (b) this.bytes -= b.length * 4; const n = REC[k].length / 2; this.buf.set(k, new Array(n).fill(null)); this.meta.set(k, { ...m, n, rec: 1 }); } for (let i = 0; i < this.meta.get(k).n; i++) this.asked.delete(k + i); if (this._wait && this._wait.has(k)) this._need(k); } this._warm(); }).catch(e => console.warn('recorded sounds', e.message));
  }
  _decode(name, i) {
    const k = name + i, r = REC[name]; if (!r || this.asked.has(k)) return; this.asked.add(k); const d = this.pack.slice(r[i * 2], r[i * 2] + r[i * 2 + 1]);
    return this.ctx.decodeAudioData(d.buffer).then(b => { this._keep(name, i, b); }, e => { this.asked.delete(k); console.warn('Sfx: cannot decode', name, e && e.message); });
  }
  async _warm() {
    if (!this.pack || !this.ready || this.warmed) return; this.warmed = 1; const L = []; for (let i = 0; i < 3; i++) for (const [k, m] of this.meta) if (m.rec && m.core && i < m.n) L.push([k, i]);
    for (const [k, i] of L) { if (this.bytes > this.budget * .5) break; if (!this.buf.get(k)[i]) await this._decode(k, i); await new Promise(r => setTimeout(r, 8)); }
    this.ruin(); this._quiet();
  }
  // Decoding takes a bite out of the frame it starts in, and a wall coming down would ask for dozens at once. So further takes of a
  // sound that has one already wait in a line, and what a crash or blast needs is made ready before there is one.
  _later(name, i) { const k = name + i, q = this.line || (this.line = []); if (this.asked.has(k) || q.some(e => e[2] === k)) return; q.push([name, i, k]); if (q.length > 160) q.shift(); this._quiet(); }
  _quiet() { if (this.lineT || !this.line?.length || !this.pack) return; this.lineT = setTimeout(() => { this.lineT = 0; const e = this.line.shift(); if (e && !this.buf.get(e[0])[e[1]]) this._decode(e[0], e[1]); this._quiet(); }, 90); }
  // what a building makes when something drives into it or blows it up
  ruin() { const L = ['glass_rattle', 'thud', 'body_fall']; for (const m of ['wood', 'glass', 'plaster', 'brick', 'metal', 'concrete']) L.push(...['s', 'm', 'l'].map(z => `break_${m}_${z}`), `impact_${m}_s`, `impact_${m}_m`, `impact_${m}_l`, `settle_${m}`, `scrape_${m}`); for (const z of ['s', 'm', 'l']) L.push('crash_' + z, 'crash_wood_' + z, 'crash_stone_' + z); this.preload(L.filter(n => this.meta.has(n) && !this.meta.get(n).rec)); this.expect(L.filter(n => this.meta.get(n)?.rec)); }
  expect(names, takes = 3) { if (!this.ready || !this.pack) return; for (let i = 0; i < takes; i++) for (const n of names) { const a = this.buf.get(n); if (a && i < a.length && !a[i] && this.bytes < this.budget * .85) this._later(n, i); } }
  _store(name, i, d) {
    const m = this.meta.get(name); if (m && m.rec) return; const b = this.ctx.createBuffer(1, d.length, m.sr); b.copyToChannel(d, 0); this._keep(name, i, b); }
  _keep(name, i, b) {
    const a = this.buf.get(name); this.asked.delete(name + i); if (!a || a[i]) return; a[i] = b; this.bytes += b.length * 4 * (b.numberOfChannels || 1); if (!this.used.has(name)) this.used.set(name, this.ctx.currentTime);
    if (this.bytes > this.budget) this._trim(name);
    const w = this._wait && this._wait.get(name); if (w) { this._wait.delete(name); w.forEach(f => f()); }
  }
  _trim(keep) {
    const busy = new Set([...this.loops].map(L => L.name)); for (const v of this.voices) busy.add(v.m.name);
    const old = [...this.used].filter(([n]) => !this.meta.get(n).core && n !== keep && !busy.has(n) && this.buf.get(n).some(Boolean)).sort((a, b) => a[1] - b[1]);
    for (const [n] of old) { if (this.bytes < this.budget * .8) break; const a = this.buf.get(n); for (let i = 0; i < a.length; i++) if (a[i]) { this.bytes -= a[i].length * 4 * (a[i].numberOfChannels || 1); a[i] = null; } this.used.delete(n); }
  }
  // have the worker make a sound; without a worker make it now
  _need(name, i = 0) { const k = name + i; if (this.asked.has(k)) return; if (this.meta.get(name).rec) { if (this.pack) this._decode(name, i); return; } if (this.worker) { this.asked.add(k); this.worker.postMessage({ need: [[name, i]] }); } else this._store(name, i, this.synth.render(name, i, this.cap)); }
  preload(names) { if (!this.ready) return; for (const n of names) { const a = this.buf.get(n); if (a && !a.some(Boolean)) this._need(n); } }
  _get(name, idx) {        // null while the worker is still making it
    const a = this.buf.get(name); if (!a) return null; this.used.set(name, this.ctx.currentTime);
    if (idx != null) { if (!a[idx]) this._need(name, idx); return a[idx]; }
    const have = [], miss = []; for (let i = 0; i < a.length; i++) (a[i] ? have : miss).push(i);
    if (!have.length) { this._need(name, Math.random() * a.length | 0); for (const x of a) if (x) return x; return null; }
    if (miss.length) { const k = miss[Math.random() * miss.length | 0]; if (this.pack && this.meta.get(name).rec) this._later(name, k); else this._need(name, k); }
    let i = have[Math.random() * have.length | 0]; if (have.length > 1 && i === this._last[name]) i = have[(have.indexOf(i) + 1) % have.length]; this._last[name] = i; return a[i];
  }

  listener(p, f, u = [0, 1, 0], indoors = 0) {
    if (!this.ctx) return; const L = this.ctx.listener, t = this.ctx.currentTime; this.lp = [p[0], p[1], p[2]]; this.lf = [f[0], f[1], f[2]];
    if (L.positionX) { const s = (a, v) => a.setTargetAtTime(v, t, .02); s(L.positionX, p[0]); s(L.positionY, p[1]); s(L.positionZ, p[2]); s(L.forwardX, f[0]); s(L.forwardY, f[1]); s(L.forwardZ, f[2]); s(L.upX, u[0]); s(L.upY, u[1]); s(L.upZ, u[2]); }
    else { L.setPosition(...p); L.setOrientation(...f, ...u); }
    if (this.sendOut && Math.abs(indoors - this.indoors) > .01) { this.sendOut.gain.setTargetAtTime(.2 * (1 - indoors) + .03, t, .12); this.indoors = indoors; this._rooms(t); if (this._amb) this.ambience({ ...this._amb, indoors }); }
    if (this.ready) this._tick(t);
  }
  // room volume in m3: a cupboard is dry, a living room short, a church or barn long
  room(v) { if (Math.abs(v - (this.vol || 60)) < 1) return; this.vol = v; if (this.sendIn && this.indoors > .01) this._rooms(this.ctx.currentTime); }
  _rooms(t) { const v = this.vol || 60, big = clamp(Math.log(v / 140) / Math.log(8)), n = this.indoors; this.sendIn.gain.setTargetAtTime(n * (1 - big * .8) * (.26 + .2 * clamp(Math.log(v / 12) / Math.log(10))), t, .12); this.sendHall.gain.setTargetAtTime(n * big * .85, t, .12); }
  _dist(p) { return Math.hypot(p[0] - this.lp[0], p[1] - this.lp[1], p[2] - this.lp[2]); }
  _air(d, occl) { return clamp(20000 * Math.exp(-d / 40) * Math.pow(.045, clamp(occl || 0)), 180, 20000); }

  // a voice: source -> lowpass -> gain -> panner -> dry + reverb sends
  _voice(buf, m, { p, v = 1, rate = 1, occl = 0, loop = false, lp = 20000, delay = 0, bus, wet = 1 }) {
    if (p && !Number.isFinite(p[0] + p[1] + p[2])) return null; // a sound from nowhere stays silent; it must never stop the game
    const c = this.ctx, d = p ? this._dist(p) : 0, ref = m.ref, vol = v * m.g, heard = vol * (p ? ref / (ref + Math.max(0, d - ref)) : 1) * (1 - .6 * occl);
    if (!loop && heard < .0015) return null;
    if (this.voices.length >= MAXV) {
      const now = c.currentTime; let w = null, ws = Infinity; for (const x of this.voices) { const s = x.heard * (x.loop ? 3 : 1) / (1 + (x.loop ? 0 : now - x.t0) * 2); if (s < ws) { ws = s; w = x; } }
      if (ws > heard * 1.5) return null; this._kill(w, .012);
    }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = loop; s.playbackRate.value = rate; f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = Math.min(lp, this._air(d, occl)); g.gain.value = vol * (1 - .45 * occl);
    s.connect(f); f.connect(g); let last = g, pan = null;
    if (p) { pan = c.createPanner(); pan.panningModel = this.touchDevice || d > 45 || d < .5 || this.voices.reduce((n, x) => n + (x.hr ? 1 : 0), 0) >= HRTF ? 'equalpower' : 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = ref; pan.rolloffFactor = 1; this._pos(pan, p); g.connect(pan); last = pan; }
    const dst = bus || (p ? this.world : this.ui); last.connect(dst); let sg = null; if (wet && dst === this.world || wet > 1) { sg = c.createGain(); sg.gain.value = wet; last.connect(sg); sg.connect(this.wet); }
    const o = { hr: pan && pan.panningModel === 'HRTF', s, f, g, pan, sg, m, loop, heard, vol, t0: c.currentTime, dead: false }; s.onended = () => this._drop(o); s.start(c.currentTime + delay, loop ? Math.random() * buf.duration : 0); this.voices.push(o); return o;
  }
  _pos(pan, p, t) { if (pan.positionX) { if (t) { pan.positionX.setTargetAtTime(p[0], t, .03); pan.positionY.setTargetAtTime(p[1], t, .03); pan.positionZ.setTargetAtTime(p[2], t, .03); } else { pan.positionX.value = p[0]; pan.positionY.value = p[1]; pan.positionZ.value = p[2]; } } else pan.setPosition(p[0], p[1], p[2]); }
  _drop(o) { if (o.dead) return; o.dead = true; const i = this.voices.indexOf(o); if (i >= 0) this.voices.splice(i, 1); for (const n of [o.s, o.f, o.g, o.pan, o.sg]) if (n) n.disconnect(); }
  _kill(o, fade = .05) { const i = this.voices.indexOf(o); if (i >= 0) this.voices.splice(i, 1); const t = this.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); try { o.s.stop(t + fade * 1.5); } catch (e) { /* already stopped */ } }

  // play any name from Sfx.names. Without p it plays in the head (own hands, interface).
  play(name, o = {}) {
    // voices of men and women are recordings of their own; without them one synthesized voice serves both
    if (name.startsWith('voice_') && !(this.pack && REC[name])) { const f = name.endsWith('_f'); if (f) name = name.slice(0, -2); if (this.meta.get(name)?.rec !== 1) o = { ...o, rate: (o.rate || 1) * (f ? 1.35 : .78) }; }
    if (!this.ready) return null; const m = this.meta.get(name); if (!m) { if (!this._bad) this._bad = new Set(); if (!this._bad.has(name)) { this._bad.add(name); console.warn('Sfx: no sound called', name); } return null; }
    if (!o.again) { const t = this.ctx.currentTime, b = this._burst || (this._burst = new Map()), q = b.get(name); if (q && t - q.t < .07) { if (++q.n > 3) return null; } else b.set(name, { t, n: 1 }); }   // a wall coming down is not twenty of the same
    const b = this._get(name, o.variant);
    if (!b) { if (!o.again) { const t = this.ctx.currentTime; this._ask(name, () => { const w = this.ctx.currentTime - t; if (w < 1.2) this.play(name, { ...o, delay: Math.max(0, (o.delay || 0) - w), again: 1 }); }, o.variant); } return null; }
    return this._voice(b, m, { ...o, rate: (o.rate || 1) * (o.exact ? 1 : NATURAL.test(name) ? .91 + Math.random() * .18 : .95 + Math.random() * .1), v: (o.v == null ? 1 : o.v) * (o.exact ? 1 : .86 + Math.random() * .2), wet: o.wet == null ? (o.p ? 1 : 0) : o.wet });
  }
  _loud(v) { if (v > this.quiet) this.quiet = v; }                       // crickets fall silent after a loud noise

  // a hit that does not break: energy 0..1 sets level and brightness
  impact(snd, energy = .5, { p, size, occl } = {}) {
    if (!MATERIALS.includes(snd)) snd = 'wood'; const e = clamp(energy); if (e < .015) return null; if (e > .6) this._loud(e * .7);
    const key = snd + (p ? Math.round(p[0]) + ',' + Math.round(p[2]) : ''), t = this.ctx ? this.ctx.currentTime : 0; if (t - (this._next[key] || -1) < .035) return null; this._next[key] = t;
    return this.play(`impact_${snd}_${SIZE(size)}`, { p, occl, v: Math.pow(e, .75) * 1.25, lp: 700 + 19000 * e, rate: (1.08 - e * .12) * PITCH(size) });
  }
  breakSnd(snd, size, { p, occl } = {}) { if (!MATERIALS.includes(snd)) snd = 'wood'; const s = SIZE(size); this._loud(.7); if (s !== 's' && Math.random() < .7) this.play(`settle_${snd}`, { p, occl, v: .8, delay: s === 'l' ? .8 : .45 }); return this.play(`break_${snd}_${s}`, { p, occl, rate: PITCH(size, s) }); }
  // the tool on top of the material: sledge, axe, crowbar, flashlight, or a fist
  tool(kind, snd, { p, v = 1, occl } = {}) { const k = TMAT[snd], t = TOOLS[kind]; if (kind === 'hammer') this._loud(.6); if (t && k) return this.play(`tool_${t}_${k}`, { p, v, occl }); if (kind === 'heavy') return this.play('thud', { p, v: .45 * v, occl }); return null; }
  touch(snd, { p, v = 1, size } = {}) { if (!MATERIALS.includes(snd)) snd = 'wood'; return this.play(`touch_${snd}`, { p, v, rate: size == null ? 1 : clamp(Math.pow(.65 / Math.max(.03, size), .16), .82, 1.28) }); }
  // room: floor area in square metres, so boards in a small room sound tighter than in a hall
  step(surface, { p, run, crouch, land, occl, self = true, room } = {}) {
    let s = SURFACE[surface] || surface; if (!this.meta.has('step_' + s)) s = 'dirt'; const v = land ? (typeof land === 'number' ? .5 + land * .7 : 1) : run ? 1.5 : crouch ? .3 : .85;
    if (self && Math.random() < (run ? .8 : .35)) this.play('cloth', { v: run ? 1.6 : .8 });
    const tight = s === 'wood' && room ? clamp(1.2 - room / 110, .82, 1.18) : 1; if (s === 'wood' && Math.random() < (crouch ? .05 : .11)) this.play('floorboard', { p, occl, rate: tight, v: land ? 1.6 : 1 });
    return this.play((land ? 'land_' : 'step_') + s, { p, occl, v, rate: (run ? 1.06 : crouch ? .92 : 1) * tight, lp: crouch ? 3200 : 20000 });
  }
  gun(kind, { p, occl = 0 } = {}) {
    if (/launcher$/.test(kind)) { this._loud(1); return this.play('gun_' + kind, { p, occl, wet: 1.5 }); }
    if (!this.meta.has('gun_' + kind)) kind = 'pistol'; const d = p ? this._dist(p) : 0, dl = d > 25 ? d / 343 : 0; this._loud(1); this._duck(.35, .5);
    this.play('tail_' + kind, { p, occl, delay: dl + .015, v: 1 - this.indoors * .6, bus: this.world }); return this.play('gun_' + kind, { p, occl, delay: dl, bus: this.world, wet: 1.6, v: d > 70 ? .7 : 1 });
  }
  explosion({ p, occl = 0, v = 1, kind } = {}) { const d = p ? this._dist(p) : 0, dl = d > 25 ? d / 343 : 0, n = { fuel: 'explosion_fuel', propane: 'explosion_propane', gas: 'explosion_gas', electric: 'transformer_blow', paint: 'can_pop', aerosol: 'can_pop', crackle: 'firework' }[kind] || 'explosion'; if (/can_pop|firework|transformer/.test(n)) return this.play(n, { p, occl, delay: dl, v: Math.min(1.2, v + .3) }); this._loud(1); this._duck(.1, 1.6); if (d < 140) this.play(n, { p, occl, delay: dl, v, wet: 1.8 }); if (d > 25) this.play('explosion_far', { p, delay: dl + .05, v }); }
  // size 's' 'm' 'l' or an impact speed in m/s
  crash(size, { p, occl, mat } = {}) { const s = typeof size === 'number' ? size < 6 ? 's' : size < 13 ? 'm' : 'l' : size; this._loud(.9); if (s === 'l') this._duck(.4, .8);
    const on = { wood: 'wood', brick: 'stone', concrete: 'stone', plaster: 'stone', ceramic: 'stone', stone: 'stone' }[mat], x = mat === 'tree' ? 'crash_tree' : on && `crash_${on}_${s === 'l' ? 'l' : 'm'}`; if (x) this.play(x, { p, occl, v: { s: .5, m: .85, l: 1 }[s] });   // the wall is heard first, the car under it
    return this.play('crash_' + s, { p, occl, v: x ? .5 : 1, delay: x ? .012 : 0 }); }
  // kind 'wood' 'metal' 'glass', act 'open' 'close' 'slam' 'locked', speed 0..1 changes the creak
  door(kind, act, { p, speed = .5, occl, bell } = {}) {
    const o = { p, occl };
    if (act === 'locked') return this.play('door_locked', o); if (bell) this.play('shop_bell', o);
    if (kind === 'glass') return this.play(act === 'open' ? 'door_glass_open' : 'door_glass_close', o);
    if (act === 'open') { this.play('door_latch', o); return this.play(kind === 'metal' ? 'door_creak_metal' : 'door_creak', { ...o, delay: .08, rate: .65 + speed * .8, v: .5 + speed * .6 }); }
    if (act === 'slam') { this._loud(.6); return this.play(kind === 'metal' ? 'door_metal_close' : 'door_slam', { ...o, v: kind === 'metal' ? 1.5 : 1 }); }
    return this.play(kind === 'metal' ? 'door_metal_close' : 'door_close', o);
  }
  piano(midi, { p, v = 1 } = {}) { const i = clamp(Math.round((midi - 36) / 12), 0, 4); return this.play('piano', { p, v, variant: i, rate: 2 ** ((midi - 36 - i * 12) / 12), exact: true }); }
  reload(kind, { p, step = 0 } = {}) { const s = { pistol: ['mag_out', 'mag_in', 'slide'], smg: ['mag_out', 'mag_in', 'slide'], rifle: ['bolt', 'shell_in', 'bolt'], shotgun: ['shell_in', 'shell_in', 'pump'], revolver: ['cylinder', 'shell_in', 'cylinder'], launcher: ['mag_out', 'mag_in', 'bolt'] }[kind] || ['mag_out', 'mag_in', 'slide']; return this.play(s[step % 3], { p }); }
  breath(run) { this._out = !this._out; return this.play(this._out ? 'breath_out' : 'breath_in', { v: run ? 1.5 : .7 }); }
  _duck(to, time) { const g = this.bed.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(.6 * to, t, .01); g.setTargetAtTime(.6, t + time * .4, time); }

  // looping sound at a place. set() may change p, v, rate, occl; far loops give up their voice and come back
  loop(name, { p, v = 1, rate = 1, occl = 0, lp } = {}) {
    const m = this.meta.get(name), L = { name, p, v, rate, occl, lp, voice: null, off: !m, bus: null };
    const h = { set: o => { Object.assign(L, o); this._loopUpdate(L); return h; }, stop: (fade = .08) => { L.off = true; if (L.voice && !L.voice.dead) this._kill(L.voice, fade); L.voice = null; this.loops.delete(L); } };
    if (!m) console.warn('Sfx: no loop called', name); else { this.loops.add(L); this._loopUpdate(L); } return h;
  }
  _loopUpdate(L) {
    if (L.off || !this.ready || L.p && !Number.isFinite(L.p[0] + L.p[1] + L.p[2])) return; const m = this.meta.get(L.name), d = L.p ? this._dist(L.p) : 0, vol = L.v * m.g, heard = vol * (L.p ? m.ref / Math.max(m.ref, d) : 1) * (1 - .6 * L.occl), t = this.ctx.currentTime;
    if (L.voice && (L.voice.dead || !this.voices.includes(L.voice))) L.voice = null;
    if (heard < .0025) { if (L.voice) { this._kill(L.voice, .15); L.voice = null; } return; }
    if (!L.voice) { const b = this._get(L.name, 0); if (!b) { if (!L.wait) { L.wait = 1; this._ask(L.name, () => { L.wait = 0; this._loopUpdate(L); }); } return; } L.voice = this._voice(b, m, { p: L.p, v: .0001, rate: L.rate, occl: L.occl, loop: true, bus: L.bus || this.world, wet: L.p ? .7 : 0 }); if (!L.voice) return; }
    const x = L.voice; x.heard = heard; x.g.gain.setTargetAtTime(vol * (1 - .45 * L.occl), t, .04); x.s.playbackRate.setTargetAtTime(L.rate, t, .05); x.f.frequency.setTargetAtTime(Math.min(L.lp || 20000, this._air(d, L.occl)), t, .06); if (L.p && x.pan) this._pos(x.pan, L.p, t);
  }
  _ask(name, fn, idx) { if (!this._wait) this._wait = new Map(); const w = this._wait.get(name); if (w) w.push(fn); else this._wait.set(name, [fn]); const a = this.buf.get(name); if (a && (idx == null ? a.some(Boolean) : a[idx])) { this._wait.delete(name); fn(); } }

  // vehicle: sedan wagon pickup van sport police tractor. rpm and load 0..1, speed in m/s, skid 0..1
  engine(kind) {
    const k = { sedan: 'sedan', wagon: 'sedan', police: 'van', sport: 'sport', van: 'van', pickup: 'van', tractor: 'tractor', jeep: 'sedan', hatchback: 'sedan', offroader: 'van', boxtruck: 'diesel', plow: 'diesel', snowmobile: 'sport', bus: 'diesel', p964: 'sport', countach: 'v12', truck: 'diesel', tank: 'tank' }[kind] || KNOWN[kind]?.eng || 'sedan', R = { diesel: [620, 1150, 1800, 2500], tank: [560, 1050, 1700, 2400], sedan: [780, 1900, 3600, 5800], sport: [900, 2400, 4600, 7600], ev: [700, 2300, 5200, 9000], v12: [880, 2300, 4400, 7300], van: [680, 1600, 2900, 4600], tractor: [520, 1000, 1600, 2300] }[k];
    const L = R.map((_, i) => this.loop(`eng_${k}_${i}`, { v: 0 })), air = this.loop('eng_intake', { v: 0 }), road = this.loop('road', { v: 0 }), skid = this.loop('skid', { v: 0 }); let sm = 0, off = false, p0 = null, t0 = 0, up = 0;
    return {
      rise: s => { t0 = this.ctx?.currentTime || 0; up = s; },   // comes in under the sound of the start
      set: ({ p = p0, rpm = 0, load = 0, speed = 0, skid: sk = 0, occl = 0, inside = 0 } = {}) => {
        if (off) return; p0 = p; sm += (load - sm) * .25; const r = R[0] * Math.pow(R[3] / R[0], clamp(rpm)), out = p, lp = (500 + 5200 * sm + 2600 * rpm) * (inside ? .45 : 1), vol = (.42 + .5 * sm + .28 * rpm) * (inside ? .8 : 1) * (up ? clamp(((this.ctx?.currentTime || 0) - t0) / up + .06) : 1);
        for (let i = 0; i < 4; i++) { const lo = i ? R[i - 1] : 0, hi = i < 3 ? R[i + 1] : 1e9; let w = r < R[i] ? (i ? Math.log(r / lo) / Math.log(R[i] / lo) : 1) : (i < 3 ? Math.log(hi / r) / Math.log(hi / R[i]) : 1); w = Math.sin(clamp(w) * Math.PI / 2); L[i].set({ p: out, v: w * vol, rate: r / R[i], lp, occl }); }
        air.set({ p: out, v: sm * (.3 + rpm), rate: .6 + rpm * 1.1, occl }); road.set({ p: out, v: Math.pow(clamp(speed / 28), 1.3) * 1.2, rate: .7 + clamp(speed / 30) * .6, occl }); skid.set({ p: out, v: clamp(sk), rate: .86 + clamp(speed / 25) * .22, occl });
      },
      stop: () => { off = true; for (const l of [...L, air, road, skid]) l.stop(.25); }
    };
  }

  // beds: each value 0..1. day 1 is full daylight, dusk 1 is early evening, trees is how leafy the place is
  ambience(o = {}) {
    const a = this._amb = { night: 0, dusk: 0, day: 1, rain: 0, snow: 0, wind: .35, trees: .4, meadow: .3, town: .6, shop: 0, indoors: this.indoors, ...o }; if (!this.ready) return; const inn = a.indoors, out = 1 - inn, dry = (1 - a.rain) * (1 - a.snow);
    const want = {
      amb_wind: (.18 + a.wind * .9) * (1 - a.snow) * (out + inn * .16), amb_leaves: a.wind * (.25 + 1.2 * a.trees) * (1 - a.snow) * (out + inn * .1), amb_winter: a.snow * (.3 + a.wind * .7) * (out + inn * .3),
      amb_crickets: Math.max(a.night, a.dusk * .6) * dry * (out + inn * .1), amb_meadow: a.day * dry * a.meadow * out, amb_town: a.town * (1 - a.night * .7) * (1 - a.snow * .5) * (out + inn * .3),
      amb_rain: a.rain * (out + inn * .14), amb_rain_roof: a.rain * inn, amb_room: inn * (1 - a.shop), amb_shop: a.shop * inn
    };
    for (const n in want) { const A = this.amb[n]; if (!A) { if (want[n] < .004) continue; this.amb[n] = this.loop(n, { v: 0 }); for (const L of this.loops) if (L.name === n) L.bus = this.bed; } const lp = inn > .5 && !/room|roof|shop/.test(n) ? 700 : 20000; if (A && Math.abs((A.want || 0) - want[n]) < .003 && A.lp === lp) continue; this.amb[n].want = want[n]; this.amb[n].lp = lp; this.amb[n].set({ v: want[n], lp }); }
  }
  _tick(t) {        // driven by listener(): refresh loops, crickets coming back, and night or storm sounds far off
    if (t - (this._t0 || 0) < .2) return; const dt = Math.min(1, t - (this._t0 || t)); this._t0 = t;
    for (const L of this.loops) if (L.p || !L.voice || L.voice.dead) this._loopUpdate(L);
    this.quiet = Math.max(0, this.quiet - dt / 7); const a = this._amb; if (!a) return;
    if (this.amb.amb_crickets) this.amb.amb_crickets.set({ v: this.amb.amb_crickets.want * clamp(1 - this.quiet * 2.2) });
    const far = (r1, r2, h) => { const an = Math.random() * 6.283, r = r1 + Math.random() * (r2 - r1); return [this.lp[0] + Math.cos(an) * r, this.lp[1] + h, this.lp[2] + Math.sin(an) * r]; };
    const every = (k, lo, hi, fn) => { if (this._next[k] == null) this._next[k] = t + (lo + Math.random() * (hi - lo)) * .5; else if (t > this._next[k]) { this._next[k] = t + lo + Math.random() * (hi - lo); fn(); } }, occl = a.indoors * .6;
    if (a.night > .7 && a.rain < .5 && this.quiet < .1) every('owl', 70, 200, () => this.play('owl', { p: far(45, 90, 8), occl }));
    if (a.rain > .5) every('thunder', 25, 80, () => { const near = Math.random() < .25; this.play('thunder', { p: far(150, 400, 80), occl, variant: near ? 0 : 1 + (Math.random() * 2 | 0) }); if (near && this.onThunder) this.onThunder(); });
    if (a.night > .7 && a.indoors > .6) every('house', 50, 160, () => this.play('house_creak', { p: far(3, 7, 1.5), v: .6 }));
  }

  // ---- things: a sound for the object, not just its material ----
  // thing(kind, {p, v}): curtain, fence, mailbox, car ... (see THINGS). Returns false if the kind is unknown.
  // money put into a hand: brass, small, a few pieces one after another
  coins(o = {}) { this.play('cloth', { ...o, v: .8 }); for (let i = 0, t = .05; i < 5; i++, t += .04 + Math.random() * .09) this.play('shell_casing', { ...o, v: (.5 - i * .06) * (o.v || 1), rate: 1.35 + Math.random() * .55, delay: t, again: i > 2 }); }
  thing(kind, o = {}) { const t = THINGS[kind]; if (!t) return false; const n = Array.isArray(t) ? t[Math.random() * t.length | 0] : t; if (typeof n === 'function') n(this, o); else this.play(n, o); return true; }
  // pc is a building or prop piece {k,s,m,snd,sup,g,mir,pic,leaf}, or anything with th: 'thing name'
  touchPiece(pc, o = {}) { const k = Sfx.kindOf(pc); if (k && this.thing(k, { ...o, snd: pc.snd })) return; this.touch(pc && pc.snd, { size: pc && pc.s ? Math.max(...pc.s) : undefined, ...o }); }
  hitPiece(pc, energy, o = {}) { const k = Sfx.kindOf(pc); this.impact(pc && pc.snd, energy, { size: pc && pc.s ? Math.max(...pc.s) : undefined, ...o }); if (k && HITS.has(k) && energy < .85) this.thing(k, { ...o, snd: pc.snd, v: .4 + energy * .6 }); }
  breakPiece(pc, o = {}) {
    const k = Sfx.kindOf(pc), size = pc && pc.s ? Math.max(...pc.s) : 1; this.breakSnd(pc && pc.snd, o.size || size, o); const x = BREAKS[k]; if (x) this.play(x, { ...o, size: undefined });
    if (pc && pc.fk === 'bookshelf' && size > .8) this.play('book_rain', o); if (pc && pc.fk === 'hutch' && size > .8) this.play('dish_stack', o); if (pc && /^(gondola|cooler|bottleshelf|metalshelf|wallshelf)$/.test(pc.fk) && size > .8) this.play('groceries_fall', o);
    if (pc && pc.sup === 'wall' && size > .9 && Math.random() < .3 || pc && pc.snd === 'plaster') this.play('dust_fall', { ...o, v: .6, delay: .15 });
  }
  splash(big, o = {}) { return this.play(big ? 'splash_l' : 'splash_s', o); }
  dull(on) { this.mud?.frequency.setTargetAtTime(on ? 420 : 20000, this.ctx.currentTime, on ? .04 : .09); }
  setVolume(v) { this.volume = v; if (this.out) this.out.gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  // which thing a piece is, worked out from its texture, shape and role
  static kindOf(q) {
    if (!q) return null; if (q.g && q.s && q.snd !== 'plastic') return 'window'; if (q.water) return q.kind === 'pool' ? 'pooltub' : 'watertop'; if (q.scr) return 'screen_'; const fk = q.fk && furn(q); if (fk) return fk === 'plain' ? null : fk; if (q.kind === 'pool') return 'pooltub'; if (/^(fence|fencepost)$/.test(q.kind) && q.snd === 'metal') return 'iron'; if (/^(patioset|cafetable)$/.test(q.kind) && q.snd === 'fabric' && q.s && Math.max(...q.s) > .8) return 'awning'; if (/^(mower|wheelbarrow|bike|trailerboat)$/.test(q.kind) && q.snd === 'rubber') return 'tyre'; if (PMAT[q.kind] && !PMAT[q.kind].test(q.snd)) return null; if (q.kind && THINGS[q.kind]) return q.kind; if (!q.s) return null; if (q.e > 0 && q.snd === 'glass') return 'bulb'; const s = [...q.s].sort((a, b) => a - b), big = s[2], thin = s[0], m = q.m, n = q.snd;
    if (q.leaf || m === 'moss') return 'plant'; if (q.mir) return 'mirror'; if (q.pic != null) return 'frame';
    if (m === 'books' || m === 'leather' && n === 'paper') return 'book'; if (m === 'cardboard') return 'carton';
    if (n === 'fabric') { if (q.flat || m === 'rug' || m === 'carpet') return null; if (thin < .05 && big > .7 && q.s[1] > .5) return 'curtain'; return big > .3 ? 'cushion' : null; }
    if (n === 'glass') return q.g && big > .45 ? 'window' : big < .45 ? 'bottle' : null;
    if (n === 'ceramic') return big < .4 ? 'dish' : null; if (n === 'plastic') { if (big < .5 && thin < .05 && s[1] > .1 && s[1] < .22) return 'keyboard'; return null; }
    if (n === 'metal' && !q.sup) { if (q.k === 'cyl' && big < .45 && s[0] > .02) return big > .16 ? 'pan' : null; if (big < .26 && s[1] < .04) return 'cutlery'; if (q.k === 'cyl' && s[0] > .3) return 'drum'; }
    return null;
  }
  suspend() { if (this.ctx) this.ctx.suspend?.(); } resume() { if (this.ctx) this.ctx.resume?.(); }
}
Sfx.materials = MATERIALS; Sfx.things = THINGS;
Sfx.synth = SYNTH;       // for the offline check

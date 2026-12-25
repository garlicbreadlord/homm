// The Roxy. Whoever walks into the cinema sees a newsreel, silent and grey, and it is about them: whenever something happens that the newspaper
// would print, a second and a half of what is on the screen is kept, a few small frames, and the film is cut together from the latest of these.
// Somebody who has done nothing yet sees a film about that.
//   W.roxy = new Roxy(W, scene, {glow, light})   update(dt)   roll(k, d): keep the next moments   take(canvas) after a frame while `due`
//   reel: [{k, d, no, c: canvas with N frames, n}], newest last   on: null | {t, cut: [...], i}   the film that runs
import * as THREE from 'three';
import { NEWS } from './paper.js';
import { TOWN } from './town.js';
const { min, max, sin, floor, random, PI } = Math, V3 = THREE.Vector3, M4 = THREE.Matrix4;
const CW = 448, CH = 200, FW = 256, FH = 144, N = 12, COLS = 4, STEP = 1 / 8, KEEP = 6, REST = 14, FPS = 12, NOT = /^(killed|visitor|rebuilt)$/;
const FONT = 'Georgia, "Times New Roman", serif', PAPER = '#d9d2c0', BLACK = '#0d0c0b', pick = a => a[random() * a.length | 0];
const AFTER = ['Everybody involved is fine. The wall is not.', 'Do not try this at home. Try it at somebody else\'s.', 'The cameraman has since moved away.', 'Experts are looking into it. They are looking at it, at least.', 'It will happen again.'];

export class Roxy {
  constructor(W, scene, o) {
    this.W = W; this.scene = scene; this.o = o; this.reel = []; this.on = null; this.t = 0; this.f = 0; this.rest = 0; this.last = -99; this.rec = null; this.dk = 0; this.dark = [];
    const p = W.paper, note = p.note.bind(p); p.note = (k, d) => { note(k, d); this.roll(k, d); };
  }

  // ---------- the camera
  roll(k, d) {
    const W = this.W; if (!W.paper.free || NOT.test(k) || this.rec || this.on || W.realm?.on || W.t - this.last < (this.reel.some(q => q.k === k) ? 40 : 8)) return; const c = document.createElement('canvas'); if (!c.getContext) return;
    c.width = FW * COLS; c.height = FH * N / COLS; this.last = W.t; this.rec = { k, d, c, g: c.getContext('2d'), n: 0, at: W.t + (k === 'favor' || k === 'fish' ? .1 : .02) };
  }
  get due() { const r = this.rec; return !!r && this.W.t >= r.at; }
  take(cv) {
    const r = this.rec; if (!cv?.width || this.W.realm?.on) { this.rec = null; return; } r.at = max(r.at + STEP, this.W.t); const k = max(FW / cv.width, FH / cv.height), w = cv.width * k, h = cv.height * k, x = r.n % COLS * FW, y = floor(r.n / COLS) * FH, g = r.g;
    try { g.save(); g.beginPath(); g.rect(x, y, FW, FH); g.clip(); g.filter = 'grayscale(1) contrast(1.25) brightness(1.12)'; g.drawImage(cv, x + (FW - w) / 2, y + (FH - h) / 2, w, h); g.restore(); } catch { this.rec = null; return; }
    if (++r.n >= N) this.done();
  }
  done() { const { k, d, c, n } = this.rec; this.rec = null; if (n < 4) return; const i = this.reel.findIndex(q => q.k === k); if (i >= 0) this.reel.splice(i, 1); this.reel.push({ k, d, c, n }); if (this.reel.length > KEEP) this.reel.shift(); this.W.log.push(['filmed', k]); }

  // one frame of a clip as a picture of its own
  still(q, i = q.n >> 1) { const c = document.createElement('canvas'); c.width = FW; c.height = FH; c.getContext('2d')?.drawImage(q.c, i % COLS * FW, floor(i / COLS) * FH, FW, FH, 0, 0, FW, FH); return c; }

  // ---------- the film: [seconds, draw(t, 0..1)]
  cut() {
    const card = (s, a, b) => [s, (t, u) => this.card(a, b)], L = [[2.7, (t, u) => this.leader(t)], card(3.2, TOWN.name.toUpperCase() + ' NEWSREEL', 'All of it true. Some of it on purpose.')], R = [...this.reel].reverse().sort((a, b) => NEWS[b.k].w(1) - NEWS[a.k].w(1)).slice(0, 4);
    if (!R.length) L.push(card(3.4, 'NOTHING HAPPENED', 'Here is a tree.'), [6, t => this.tree(t)], card(3.2, 'IT IS STILL THERE', 'Go out and do something. We will film it.'));
    const said = [...AFTER].sort(() => random() - .5); R.forEach((q, i) => { L.push(card(3.4, NEWS[q.k].t(1, q.d)[0], i ? '' : 'Yesterday, in this very town'), [N * STEP * 1.35 * 2, t => this.clip(q, t)]); if (i === 0 || i === 2) L.push(card(3, '', said.pop())); });
    L.push(card(4, 'THE END', 'Please take your popcorn with you. And your ladder.')); return L;
  }
  back() { const g = this.g; g.fillStyle = BLACK; g.fillRect(0, 0, CW, CH); }
  words(s, y, z, w = 380) { const g = this.g; g.fillStyle = PAPER; g.textAlign = 'center'; g.font = `${z}px ${FONT}`; const L = []; let l = ''; for (const q of s.split(' ')) { if (l && g.measureText(l + q).width > w) { L.push(l.trim()); l = ''; } l += q + ' '; } L.push(l.trim()); y -= (L.length - 1) * z * .58; for (const q of L) { g.fillText(q, CW / 2, y); y += z * 1.16; } return L.length; }
  card(a, b) { this.back(); const g = this.g; g.strokeStyle = PAPER; g.lineWidth = 1.5; g.strokeRect(22, 14, CW - 44, CH - 28); g.lineWidth = .8; g.strokeRect(27, 19, CW - 54, CH - 38); const z = a.length > 44 ? 20 : a.length > 26 ? 24 : 28; if (a) this.words(a, b ? 92 : 110, z); if (b) this.words(b, a ? 152 : 106, a ? 15 : 20); }
  leader(t) {
    const g = this.g, n = 3 - floor(t / .9), u = t / .9 % 1; g.fillStyle = '#a9a396'; g.fillRect(0, 0, CW, CH); g.fillStyle = 'rgba(20,18,16,.32)'; g.beginPath(); g.moveTo(CW / 2, CH / 2); g.arc(CW / 2, CH / 2, 300, -PI / 2, -PI / 2 + u * 2 * PI); g.fill(); g.strokeStyle = '#1a1816'; g.lineWidth = 2; for (const r of [78, 68]) { g.beginPath(); g.arc(CW / 2, CH / 2, r, 0, 2 * PI); g.stroke(); } g.beginPath(); g.moveTo(0, CH / 2); g.lineTo(CW, CH / 2); g.moveTo(CW / 2, 0); g.lineTo(CW / 2, CH); g.stroke(); g.fillStyle = '#1a1816'; g.textAlign = 'center'; g.font = `bold 92px ${FONT}`; g.fillText(max(1, n), CW / 2, CH / 2 + 32);
  }
  clip(q, t) { this.back(); const g = this.g, i = floor(t / (STEP * 1.35)) % q.n, h = CH - 8, w = h * FW / FH; g.save(); g.beginPath(); g.roundRect((CW - w) / 2, 4, w, h, 9); g.clip(); g.drawImage(q.c, i % COLS * FW, floor(i / COLS) * FH, FW, FH, (CW - w) / 2 - 2, 2, w + 4, h + 4); g.restore(); }
  tree(t) {
    this.back(); const g = this.g, L = CW / 2; g.save(); g.beginPath(); g.roundRect(56, 4, CW - 112, CH - 8, 9); g.clip(); const k = g.createLinearGradient(0, 0, 0, 150); k.addColorStop(0, '#8f8a7e'); k.addColorStop(1, '#d6cfbd'); g.fillStyle = k; g.fillRect(0, 0, CW, CH); g.fillStyle = '#57534a'; g.fillRect(0, 156, CW, 50); g.fillStyle = '#26231f'; g.fillRect(L - 8, 96, 16, 66);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + i * 1.75, s = 15 + (i * 7) % 9; g.fillStyle = ['#36332d', '#45413a', '#2d2a26'][i % 3]; g.beginPath(); g.arc(L + sin(a) * r + sin(t * 1.4 + i) * 1.1, 72 + sin(a + PI / 2) * r * .8, s, 0, 2 * PI); g.fill(); } if (t > 3.6) { const u = (t - 3.6) * 46; g.strokeStyle = '#26231f'; g.lineWidth = 2; g.beginPath(); const x = 90 + u, y = 38 + sin(u * .06) * 6, f = sin(t * 17) * 5; g.moveTo(x - 9, y - f); g.quadraticCurveTo(x - 3, y - 3, x, y); g.quadraticCurveTo(x + 3, y - 3, x + 9, y - f); g.stroke(); } g.restore();
  }
  // what time has done to it: it sways in the gate, flickers, and has scratches and dust
  age() {
    const g = this.g; for (let i = 0; i < 2; i++) if (random() < .5) { g.fillStyle = `rgba(230,224,208,${.08 + random() * .2})`; g.fillRect(this.sx = random() < .8 && this.sx || random() * CW, 0, 1, CH); } for (let i = 0; i < 5; i++) { g.fillStyle = random() < .5 ? 'rgba(10,9,8,.7)' : 'rgba(235,230,215,.6)'; g.beginPath(); g.arc(random() * CW, random() * CH, random() * 1.6 + .3, 0, 7); g.fill(); } g.fillStyle = `rgba(12,10,8,${random() * .16})`; g.fillRect(0, 0, CW, CH);
  }
  draw() {
    const o = this.on, g = this.g, [s, f] = o.cut[o.i]; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = BLACK; g.fillRect(0, 0, CW, CH); g.translate(random() * 1.4 - .7, random() * 1.6 - .8 + (o.t < .1 && o.i ? 9 : 0)); f(o.t, o.t / s); this.age(); this.tex.needsUpdate = true;
  }

  // ---------- the house
  // the screen of the one cinema that stands close by, or null
  find() {
    const L = this.L ||= this.W.stream.lots.find(l => l.l.plan === 'cinema'), B = L?.B; if (!B || B.inner !== 2) return null; if (this.B !== B) { this.B = B; const i = B.ps.findIndex(p => p.k === 'box' && p.m === 'fabric' && p.s[0] > 5 && p.s[1] > 2.5 && p.s[2] < .06); this.e = i < 0 ? null : B.ent(i); this.room = B.b.rooms?.find(r => r.n === 'auditorium'); this.inv = B.xf.clone().invert(); } return this.e && !this.e.dead && this.room ? this.e : null;
  }
  inside() { const r = this.room, p = v.set(this.W.player.p.x, this.W.player.p.y + .5, this.W.player.p.z).applyMatrix4(this.inv); return !this.W.drive && p.x > r.min[0] && p.x < r.max[0] && p.z > r.min[2] && p.z < r.max[2] && p.y > r.min[1] - .5 && p.y < r.max[1]; }
  start() {
    const W = this.W, e = this.e; if (!this.tex) { const c = this.c = document.createElement('canvas'); c.width = CW; c.height = CH; this.g = c.getContext('2d'); const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.mat = W.patch(new THREE.MeshStandardMaterial({ color: 0x080808, roughness: .9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .8 })); this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.m.matrixAutoUpdate = false; }
    const s = e.p.s, m = this.m; m.matrix.copy(e.wm).multiply(new M4().makeTranslation(0, 0, s[2] / 2 + .006)).multiply(new M4().makeScale(s[0], s[1], 1)); m.matrixWorldNeedsUpdate = true; this.scene.add(m); this.on = { t: 0, i: 0, cut: this.cut() }; this.f = 0;
    const r = this.room, B = this.B; this.dark = B.lights.filter(l => { if (l.dead || !l.on) return false; const p = v.set(l.x, l.y, l.z).applyMatrix4(this.inv); return p.x > r.min[0] && p.x < r.max[0] && p.z > r.min[2] && p.z < r.max[2]; }); for (const l of this.dark) { l.on = 0; this.o.glow(l); }
    const q = new V3(0, 0, 1.6).applyMatrix4(e.wm), c = [(r.min[0] + r.max[0]) / 2, (r.min[1] + r.max[1]) / 2, (r.min[2] + r.max[2]) / 2], lp = q.clone().applyMatrix4(this.inv).toArray(); this.lamp = this.o.light({ x: q.x, y: q.y, z: q.z, c: '#e6e2d6', i: 3.2, r: 13, kind: 1, B, yaw: B.yaw, bmin: r.min.map((n, i) => n - lp[i]), bmax: r.max.map((n, i) => n - lp[i]) }); this.lp = W.sfxRaw?.loop?.('projector', { v: .35 }); W.score?.play('film'); W.log.push(['film', this.reel.length]); this.draw();
  }
  stop() {
    if (!this.on) return; const W = this.W; this.on = null; this.rest = REST; this.scene.remove(this.m); for (const l of this.dark) if (!l.dead) { l.on = 1; this.o.glow(l); } this.dark = []; const i = W.lights.indexOf(this.lamp); this.lamp.on = 0; this.lamp.gone = 1; if (i >= 0) W.lights.splice(i, 1); this.lp?.stop(.2); this.lp = null; if (W.score?.on?.k === 'film') W.score.stop();
  }
  // With the lamps off a room still has the light of the day in it, and the eye makes up for the rest. Here it does not: everything gets
  // darker by and by, only the screen stays as bright as it was. Called right before a frame is drawn, after the sky has set the exposure
  dim(F) { if (this.dk < .004) return; const k = 1 - .8 * this.dk; F.uExp.value *= k; if (this.mat) this.mat.emissiveIntensity = .8 / k; }
  update(dt) {
    this.dk += ((this.on ? 1 : 0) - this.dk) * min(1, dt * 1.6);
    const W = this.W; this.rest -= dt; if (this.rec && W.t - this.rec.at > 3) this.rec = null; if ((this.t -= dt) <= 0) { this.t = .4; const e = W.realm?.on || W.flat?.on || W.royale?.on || W.story?.on ? null : this.find(), here = e && this.inside(); if (this.on && (!e || e !== this.e || !here)) { this.stop(); this.rest = 2; } else if (here && !this.on && this.rest <= 0) this.start(); } const o = this.on; if (!o) return;
    o.t += dt; if (o.t >= o.cut[o.i][0]) { o.t = 0; if (++o.i >= o.cut.length) { this.stop(); return; } } if ((this.f -= dt) > 0) return; this.f = 1 / FPS; this.draw(); this.lamp.i = 2.8 + random() * .9;
  }
}
const v = new V3();

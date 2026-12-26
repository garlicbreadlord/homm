// People over for dinner. Whoever owns a house has a grill in the front yard, and everybody they helped and never hurt comes when asked.
// The guests walk up from the street, stand around, talk about what the player did for them and eat what the player hunted. In the end they
// line up for a picture, taken by the player, which hangs on a wall at home and is in the next newspaper.
//   W.cookout = new Cookout(W, scene)   update(dt)   uses(c)   friends(): [0..7]   start()   shoot(canvas), after a frame when `due`
//   on: {list: [{q, i, x, z, face, here}], step: 'come' | 'here' | 'line', fed}   save: {n, who, pic}
import * as THREE from 'three';
import { propPieces } from './world.js';
import { lotAt, roadsAt } from './town.js';
import { NAMES } from './lost.js';
const { hypot, sin, cos, atan2, min, max, random, PI, ceil, abs } = Math, V3 = THREE.Vector3, SAVE = 'homm-cookout-1', FEW = 2, STAY = 300, AFTER = 60, pick = a => a[random() * a.length | 0], wrap = a => atan2(sin(a), cos(a));
const FOR = {
  ride: ['You drove me across town, so I walked here. It seemed safer.', 'I still tell people about that ride. My sister does not believe the part with the fence.'],
  bring: ['You brought me what I had run out of. So I brought something, too. It is salad. I am sorry.', 'I came hungry. You know what my kitchen looks like.'],
  beast: ['I sleep with the window open again. That was you.', 'I looked down the street before I left the house. Nothing there! I still ran.'],
  wreck: ['I have sun in my kitchen now, since that house is gone. Nice house you have here, by the way. Do not get ideas.', 'I heard you own a house now. I hope you treat it better than the last one.'],
  tree: ['I walked past that stump on the way. It is a very good stump.', 'You bring down trees and you grill. Is there a third thing?'],
  pie: ['I would have brought a pie, but I know how you drive.', 'Everybody here knows you as the one with the pie. That is better than most names.'],
  guard: ['I do not like standing outside. But with you here it is all right.', 'If something comes out of the bushes, that one is yours again.'],
  realm: ['You went in there for me. So of course I came.', 'I walked around the arch on the way here. All the way around.'],
  lost: ['You found it. I had stopped looking. I just wanted to say that again.', 'I have it with me. I do not let go of it any more.'] };
const YUM = ['That smells like when I was nine.', 'You caught this yourself? With those hands?', 'Is there more? I am asking for a friend. I am the friend.', 'Best thing I have eaten all week, and I own a cookbook.', 'Mine is a little black. I like it a little black.'];
const CHAT = [['Did you bring anything?', 'Myself.', 'Again?'], ['Nice house.', 'It has all of its walls. In this town that is something.'], ['I did not know you two knew each other.', 'Everybody knows everybody. That is what is wrong with this place.'], ['Is that smoke normal?', 'It is a barbecue.', 'I know. I am asking.'], ['We should do this every week.', 'We say that every time.', 'This is the first time.'], ['I had a dream about this yard.', 'What happened?', 'This, more or less.'], ['Whose radio is that?', 'I thought it was yours.']];
const read = () => { try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}') || {}; return { n: max(0, s.n | 0), who: Array.isArray(s.who) ? s.who.filter(i => NAMES[i]) : [], pic: /^data:image\/jpeg;base64,/.test(s.pic) ? s.pic : null }; } catch { return { n: 0, who: [], pic: null }; } };

export class Cookout {
  constructor(W, scene) { this.W = W; this.scene = scene; this.on = null; this.t = 0; this.save = read(); this.rec = null; this.last = -1; this.lp = []; }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on && !W.royale?.on && !W.net?.on && W.people?.on && W.people.max !== 0; }
  get n() { return this.on?.list.length || 0; } // the street has that many fewer
  keep() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked or full */ } }
  // what somebody would come for, or null
  why(i) { const W = this.W, s = W.favors?.save.who[i]; return s === 'hurt' ? null : W.lost?.save[NAMES[i]] === 2 ? 'lost' : FOR[s] ? s : null; }
  friends() { return NAMES.map((n, i) => i).filter(i => this.why(i)); }

  // ---------- where everybody stands
  ok(x, z) { const W = this.W; return !lotAt(x, z, .45) && !W.people.hitOb(x, z, .3) && !roadsAt(x, z).some(o => o.e < .4) && !(W.wet(x, W.ter.h(x, z) + .05, z) > 0) && abs(W.ter.h(x, z) - this.rec.y) < .7; }
  open(x, z) { const W = this.W, r = this.rec, dx = x - r.x, dz = z - r.z, l = hypot(dx, dz) || 1; if (!this.ok(x, z)) return false; const h = W.phys.ray(new V3(r.x + dx / l * .5, r.y + .75, r.z + dz / l * .5), new V3(dx / l, 0, dz / l), max(.1, l - .3), null); return !h || h.e?.t === 'person' || h.e?.t === 'player'; }
  ring(n) { const r = this.rec, out = [], far = (x, z) => out.every(o => hypot(o.x - x, o.z - z) > .85); for (const R of [1.7, 2.4, 3.1, 3.8]) for (let k = 0, m = 9; k < m && out.length < n; k++) { const a = r.yaw + (k + (R > 2 ? .5 : 0)) / m * 2 * PI, x = r.x + sin(a) * R, z = r.z + cos(a) * R; if (far(x, z) && this.open(x, z)) out.push({ x, z }); } return out; }
  // two rows, with their backs to the house if there is room behind the grill
  rows(n) {
    const r = this.rec, fx = sin(r.yaw), fz = cos(r.yaw), w = n > 5 ? ceil(n / 2) : n; let best = null; for (const [d0, dd] of [[-1.1, -.75], [-1.8, -.75], [1.7, -.75], [2.4, -.75]]) for (const side of [0, -1, 1]) { const L = []; for (let i = 0; i < n; i++) { const row = i < w ? 0 : 1, m = row ? n - w : w, u = (i - row * w - (m - 1) / 2) * .74 + side + (row ? .37 : 0), d = d0 + dd * row; L.push({ x: r.x + fx * d + fz * u, z: r.z + fz * d - fx * u }); } const c = L.filter(p => this.ok(p.x, p.z)).length; if (!best || c > best.c) best = { c, L }; if (c === n) return L; } return best.L;
  }
  // the grill itself, where the sign was
  stand(P) {
    const W = this.W, L = W.home?.lot, s = L && W.home.sales.find(q => q.L === L)?.rec; if (this.lot !== L) { this.gone(); this.lot = L; } if (!s) return; const no = W.paper?.no; if (this.rec?.dead?.[0] && this.no !== no && hypot(s.x - P.x, s.z - P.z) > 40) this.gone(); this.no = no; this.rec ||= { x: s.x, y: s.y, z: s.z, yaw: s.yaw, i: 'cookout' };
    const d = hypot(s.x - P.x, s.z - P.z); if (!this.rec.B && d < 110) W.stream.prop(this.rec, propPieces({ k: 'grill' }, 'cookout'), 1); else if (this.rec.B && d > 130) W.stream.unprop(this.rec);
  }
  gone() { if (this.on) this.end(); if (this.rec?.B) this.W.stream.unprop(this.rec); this.rec = null; this.down(); }

  // ---------- the evening
  start() {
    const W = this.W, F = this.friends(), r = this.rec; if (F.length < FEW) { W.ui.toast(F.length ? `Only ${NAMES[F[0]]} would come. Help somebody else, too` : 'Nobody would come. People come to whoever helped them. Walk up to anybody and press E', 6000); return false; }
    if (this.last === W.paper?.no) { W.ui.toast('They have only just gone home. Ask them again when the next Courier is out', 5000); return false; }
    const S = this.ring(F.length), N = W.people.nav.N.filter(n => { const d = hypot(n.x - r.x, n.z - r.z); return !n.off && d > 14 && d < 48; }), cam = W.cam.position, way = (n, s) => { let c = 0; const m = ceil(hypot(n.x - s.x, n.z - s.z) / .5); for (let k = 1; k < m; k++) { const x = n.x + (s.x - n.x) * k / m, z = n.z + (s.z - n.z) * k / m; if (lotAt(x, z, .3)) return 99; if (W.people.hitOb(x, z, .25)) c++; } return c; };
    const from = N.filter(n => way(n, r) < 99).sort((a, b) => W.people.seen(a.x, a.z, cam) - W.people.seen(b.x, b.z, cam) || hypot(a.x - r.x, a.z - r.z) - hypot(b.x - r.x, b.z - r.z)); if (!S.length || !from.length) { W.ui.toast('There is no room for guests here', 4000); return false; }
    this.on = { step: 'come', t: 0, fed: 0, need: ceil(min(F.length, S.length) / 3), list: [], wait: F.slice(0, S.length).map((i, k) => ({ i, ...S[k], face: atan2(-(r.x - S[k].x), -(r.z - S[k].z)), at: 1 + k * 1.6, from: from.slice(0, 24).map((n, j) => [n, way(n, S[k]) * 6 + (j + k * 5) % 24 * .2]).sort((a, b) => a[1] - b[1])[0][0] })), next: 14 }; this.last = W.paper?.no;
    this.lp = [W.sfxRaw?.loop?.('radio', { p: [r.x, r.y + 1, r.z], v: .5 }), W.sfxRaw?.loop?.('fire', { p: [r.x, r.y + .9, r.z], v: .12, rate: 1.3 })].filter(Boolean); W.sfx.play('stove_click', { p: new V3(r.x, r.y + .9, r.z) }); W.log.push(['cookout on', F.length]); W.ui.toast(`You lit the grill. ${this.on.wait.length === NAMES.length ? 'Everybody is' : this.on.wait.length + ' people are'} on the way${S.length < F.length ? '. The yard does not hold more' : ''}`, 5000); return true;
  }
  arrive(o) {
    const W = this.W, k = this.why(o.i) || 'bring', q = W.people.spawn(o.from.x, o.from.z, { who: o.i, yaw: atan2(-(o.x - o.from.x), -(o.z - o.from.z)) }); if (!q) return; Object.assign(q, { party: 1, called: NAMES[o.i], asked: 1, recalled: 1, read: 1, about: pick(FOR[k]), keep: 1, walk0: q.pace, pace: 2.1 }); o.q = q; this.on.list.push(o); this.send(o);
  }
  send(o) { const q = o.q; q.leave(); Object.assign(q, { sx: o.x, sz: o.z, sy: o.face, state: 'toSeat', till: this.W.t + 60, still: false, stuck: 0 }); o.here = 0; }
  settle(o) { const q = o.q; o.here = 1; q.leave(); q.state = 'stand'; q.still = true; q.vx = q.vz = 0; q.pace = q.walk0; }
  // one more word from somebody who stands there
  word() {
    const W = this.W, e = this.on, L = e.list.filter(o => o.here && o.q.state === 'stand' && W.talk?.q !== o.q); if (e.step !== 'here' || L.length < 2) return; const a = pick(L), b = L.filter(o => o !== a).sort((p, q) => hypot(p.x - a.x, p.z - a.z) - hypot(q.x - a.x, q.z - a.z))[0]; if (hypot(b.x - a.x, b.z - a.z) > 2.6) return;
    a.q.mate = b.q; b.q.mate = a.q; a.q.state = b.q.state = 'chat'; a.q.speak = b.q.speak = 1; a.q.till = b.q.till = W.t + 9;
  }
  chat(q) { if (!q.party) return null; const L = CHAT.filter(c => c !== this.said); return this.said = pick(L); }
  feed() {
    const W = this.W, S = W.store, e = this.on, r = this.rec, id = S.pocket.get('meat') ? 'meat' : 'fish', n = S.pocket.get(id) || 0; if (!n || !e) return; n > 1 ? S.pocket.set(id, n - 1) : S.pocket.delete(id); e.fed++; W.sfx.play('flame_out', { p: new V3(r.x, r.y + .9, r.z), v: .5 }); for (let i = 0; i < 7; i++) this.smoke(.34); W.log.push(['cookout meat', e.fed]);
    if (e.fed === 1 && W.favors) { W.favors.save.rep = min(10, W.favors.save.rep + 1); W.favors.keep(); } W.delay.push([4, () => { if (this.on !== e) return; W.player.hp = min(1, W.player.hp + .4); const L = e.list.filter(o => o.here && o.q.hp > 0 && !o.q.rag); if (L.length) W.talk.tell(pick(L).q, pick(YUM)); }]);
  }
  smoke(a = .16) { const r = this.rec, R = () => random() - .5; this.W.fx.puff({ x: r.x + R() * .25, y: r.y + 1.12, z: r.z + R() * .25 }, { x: .25 + R() * .2, y: .7 + random() * .5, z: R() * .3 }, { size: .16, grow: 3.4, life: 2.4 + random(), a, tone: .8 }); }

  // ---------- the picture
  line() { const e = this.on, L = this.rows(e.list.length); e.step = 'line'; e.lt = 0; e.list.sort((a, b) => a.q.s - b.q.s).forEach((o, k) => { Object.assign(o, L[k]); o.face = this.rec.yaw + PI; o.q.pace = 1.7; this.send(o); }); this.W.talk?.close(); this.W.ui.toast('Everybody is lining up. Step back until they are all in the picture', 6000); }
  // how many of them the player sees whole enough
  seen() { const C = this.W.cam, v = new V3(); C.updateMatrixWorld(); return this.on.list.filter(({ q }) => { if (q.rag || q.hp <= 0) return false; v.set(q.x, q.y + 1.55 * q.s, q.z); const d = v.distanceTo(C.getWorldPosition(new V3())); v.project(C); return d < 15 && abs(v.x) < .94 && abs(v.y) < .9 && v.z < 1; }).length; }
  // the part of the frame they are in, with some room around it: [x, y, w, h]
  crop(cv) {
    const C = this.W.cam, v = new V3(); let x0 = 1, x1 = -1, y0 = 1, y1 = -1; C.updateMatrixWorld(); for (const { q } of this.on.list) for (const y of [.8, 1.85]) { v.set(q.x, q.y + y * q.s, q.z).project(C); if (v.z > 1 || abs(v.x) > 1.1) continue; x0 = min(x0, v.x); x1 = max(x1, v.x); y0 = min(y0, v.y); y1 = max(y1, v.y); }
    const W_ = cv.width, H_ = cv.height, k = 16 / 9; let w = max(x1 - x0, 0) / 2 * W_ * 1.22, h = max(y1 - y0, 0) / 2 * H_ * 1.5; w = min(max(w, h * k, W_ * .25), W_, H_ * k); h = w / k; const cl = (a, b) => max(0, min(b, a)); return [cl(((x0 + x1) / 2 + 1) / 2 * W_ - w / 2, W_ - w), cl((1 - (y0 + y1) / 2) / 2 * H_ - h / 2, H_ - h), w, h];
  }
  take() { const W = this.W, e = this.on; if (e.shot) return; e.shot = 1; W.ui.subtitle?.(pick(['Everybody say cheese! CHEESE!', 'Nobody blink! Who blinked?', 'Smile! Not like that. Like before.']), 2600); for (const { q } of e.list) { q.greet = 1.9; q.lm = 1; } W.delay.push([.75, () => { if (this.on === e) this.due = 1; }]); }
  shoot(cv) {
    this.due = 0; const W = this.W, e = this.on; if (!e) return; const n = this.seen(); W.sfx.play('scope_click', {}); W.flash?.(W.cam.getWorldPosition(new V3()), [1, .97, .9], 60, 14, .14); let pic = cv; try { const c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(cv, ...this.crop(cv), 0, 0, 640, 360); pic = c; this.save.pic = c.toDataURL('image/jpeg', .84); } catch { /* a page may forbid it: the frame stays without a picture then */ }
    this.save.n++; this.save.who = e.list.map(o => o.i).sort((a, b) => a - b); this.keep(); this.down(); const p = W.paper; if (p) { p.shot = W.t; W.log.push(['cookout', n]); if (p.day.cookout) { p.of = 'cookout'; p.best = 70; p.shoot(pic); } } else W.log.push(['cookout', n]);
    e.step = 'here'; e.done = 1; e.t = max(e.t, STAY - AFTER); e.list.forEach(o => { o.q.pace = o.q.walk0; }); W.delay.push([1.6, () => W.ui.card(n >= NAMES.length ? 'Everybody is in it' : `${n} friends, one picture`, 'It hangs on a wall in your house', 5600)]);
  }
  // in its frame, on a free piece of wall. Looked for once the player is inside, like the shelf in home.js
  hang() {
    const W = this.W, H = W.home, B = H.lot?.B, near = B && B.inner === 2 && W.inB === B; if (this.wall && (!B || this.of !== B || B.inner !== 2)) this.down(); if (!near || this.wall || this.none === B || !this.save.pic || !H.rec?.B && !H.none) return; this.of = B; const g = H.gap(B, .9, .07); if (!g) { this.none = B; return; }
    g.i = 'cookoutpic'; const b = (s, p, c, m = 'wood_grain') => ({ k: 'box', m, c, s, p, snd: 'wood', hp: 14, b: .004, in: 1 }); W.stream.prop(g, { pieces: [b([.84, .49, .02], [0, .42, .012], '#efeadd', 'paper'), b([.86, .03, .035], [0, .67, .018], '#3a2a1e'), b([.86, .03, .035], [0, .17, .018], '#3a2a1e'), b([.03, .53, .035], [-.415, .42, .018], '#3a2a1e'), b([.03, .53, .035], [.415, .42, .018], '#3a2a1e')] }, 1);
    this.wall = g; if (typeof Image === 'undefined') return; const I = new Image(); I.onload = () => { if (this.wall !== g) return; const t = new THREE.Texture(I); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(.74, .416), W.patch(new THREE.MeshStandardMaterial({ map: t, roughness: .5 }))); m.position.set(g.x + sin(g.yaw) * .026, g.y + .42, g.z + cos(g.yaw) * .026); m.rotation.y = g.yaw; m.receiveShadow = true; this.scene.add(m); }; I.src = this.save.pic;
  }
  down() { if (this.wall?.B) this.W.stream.unprop(this.wall); this.wall = null; this.none = null; const m = this.mesh; if (m) { this.scene.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); this.mesh = null; } }

  end(why) {
    const W = this.W, e = this.on; if (!e) return; this.on = null; this.due = 0; for (const l of this.lp) l.stop?.(.6); this.lp = []; for (const { q } of e.list) { if (q.gone) continue; Object.assign(q, { still: false, mine: false, keep: 0, party: 0, pace: q.walk0, about: null }); if (q.rag || q.hp <= 0) continue; if (W.realm?.on) { W.people.remove(q); continue; } if (/toSeat|stand|chat|greet/.test(q.state)) { q.leave(); q.state = 'walk'; q.go(null); } }
    W.log.push(['cookout over', why || '']); if (why) W.ui.toast(why, 4500);
  }

  // ---------- every frame
  update(dt) {
    const W = this.W, P = W.drive ? W.drive.pos : W.player.p, slow = (this.t -= dt) <= 0; if (slow) { this.t = .5; if (!this.free) { if (this.on) this.end(); return; } if (W.realm?.on) { if (this.on) this.end(); if (this.mesh) this.mesh.visible = false; return; } this.stand(P); this.hang(); if (this.mesh) this.mesh.visible = !this.wall?.B?.dead?.[0]; }
    const e = this.on, r = this.rec; if (!e || !r) return; e.t += dt; if (e.step === 'line') e.lt += dt;
    for (const o of e.wait) if (e.t > o.at && !o.q) { this.arrive(o); o.at = 1e9; } e.wait = e.wait.filter(o => o.at < 1e9);
    for (const o of e.list) {
      const q = o.q; if (q.gone || q.hp <= 0 || q.rag || q.fear > 0) { this.end(q.hp <= 0 ? 'Nobody is hungry any more' : 'Everybody ran. Dinner is over'); return; } const d = hypot(q.x - o.x, q.z - o.z);
      if (!o.here) { if (d < .3 || q.state === 'sit' || W.t > q.till - 2) this.settle(o); else if (q.state === 'walk') this.send(o); else if (q.state === 'toSeat' && q.v < .15 && (o.slow = (o.slow || 0) + dt) > .8) { o.slow = 0; o.no = (o.no || 0) + 1; const a = atan2(o.x - q.x, o.z - q.z) + (o.no % 2 ? 1.4 : -1.4), l = 1 + o.no * .5; if (d < 1 || o.no > 9) this.settle(o); else { q.sx = q.x + sin(a) * l; q.sz = q.z + cos(a) * l; o.via = W.t + l / 1.5; } } else if (o.via && W.t > o.via) { o.via = 0; q.sx = o.x; q.sz = o.z; } }
      else if (q.state === 'walk' || q.state === 'sit') { q.state = 'stand'; q.still = true; } else if (q.state === 'stand') { const f = e.step === 'line' ? atan2(-(P.x - q.x), -(P.z - q.z)) : o.face; if (abs(wrap(f - q.yaw)) > .25) { q.state = 'greet'; q.face = f; q.greet = .4; } }
    }
    if (e.step === 'come' && !e.wait.length && e.list.every(o => o.here)) { e.step = 'here'; W.log.push(['cookout all here']); } if (e.step === 'line' && e.lt > 90 && !e.shot) { e.step = 'here'; e.t = max(e.t, STAY - AFTER); }
    if ((e.next -= dt) < 0) { e.next = 13 + random() * 6; this.word(); } if ((e.puff = (e.puff || 0) - dt) < 0) { e.puff = W.q.dim ? .5 : .28; if (e.step !== 'line') this.smoke(); } // not in front of their faces for the picture
    if (slow) { if (r.B?.dead?.[0] || !r.B) this.end('That was the grill. Dinner is over'); else if (hypot(P.x - r.x, P.z - r.z) > 75) this.end('You left your own party'); else if (e.t > STAY && !W.talk?.q) this.end('Everybody went home. Somebody left a salad'); }
  }
  uses(c) {
    const W = this.W, r = this.rec, P = W.player.p; if (!this.free || W.realm?.on) return; if (this.wall?.B && !this.wall.B.dead) c({ x: this.wall.x, y: this.wall.y + .42, z: this.wall.z }, 'Everybody at your place', () => W.ui.toast(`${this.save.who.map(i => NAMES[i]).join(', ').replace(/, (\w+)$/, ' and $1')}, at your place`, 5000), .3, -.3); if (!r?.B || r.B.dead?.[0]) return;
    const e = this.on, d = hypot(r.x - P.x, r.z - P.z); if (e?.step === 'line' && !e.shot && d < 16) { if (e.list.every(o => o.here)) { const n = this.seen(), C = W.cam, a = C.getWorldPosition(new V3()), v = C.getWorldDirection(new V3()); if (n) c({ x: a.x + v.x, y: a.y + v.y, z: a.z + v.z }, n === e.list.length ? 'Take the picture, everybody is in it' : `Take the picture, ${n} of ${e.list.length} in it`, () => this.take(), .5, -1); } return; }
    if (d > 4) return; const at = { x: r.x, y: r.y + .95, z: r.z }, meat = (W.store.pocket.get('meat') || 0) + (W.store.pocket.get('fish') || 0); if (!e) c(at, 'Have people over for dinner', () => this.start(), .5, -.2); else if (meat && e.fed < e.need && e.step === 'here') c(at, W.store.pocket.get('meat') ? 'Put meat on the grill' : 'Put a fish on the grill', () => this.feed(), .5, -.2); else if (e.step === 'here' && !e.done) c(at, 'Take a picture of everybody', () => this.line(), .5, -.2); else if (e.step === 'come') c(at, 'They are on their way', () => {}, .5, -.2);
  }
}

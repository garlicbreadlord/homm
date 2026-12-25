// Eight lost things in the Shadow Realm, one for each person of the town. They lie under open ground near a sundial, where only a shadow
// can reach them: a warm spark over the grass shows the place, and when the dial is turned so that its shadow falls there (dial.js), the
// thing comes up. Its owner gets it back in town. Whoever has something missing says so, asked about strange things, and marks the dial.
//   W.lost = new Lost(W)   update(dt)   uses(c)   opts(q)   say(q, k)   clue(q)   .n how many are back   .all every one
import * as THREE from 'three';
import { REALM_SUN } from './sky.js';
import { lotAt, roadsAt } from './town.js';
import { waterD } from './townapi.js';
const { hypot, sin, cos, min, max, abs, PI, random } = Math, V3 = THREE.Vector3, SAVE = 'homm-lost-1', AWAY = 13, PAY = 40, v = new V3();
// owner: [thing, how it is called, how big it is drawn, what they say has happened, what they say when it is back]
const THINGS = {
  Robin: ['candle', 'the last birthday candle', 2.6, 'I put a candle on a cake last week and blew it out. The light went, and then the candle went, straight down into its own shadow.', 'It is still warm! Do you want some cake? There is only the corner left.'],
  Jules: ['mugs', 'a favorite mug', 2.6, 'I put my mug down in the shade of the porch. When I reached for it there was only the shade.', 'My mug! And there is coffee in it. I am not going to drink that.'],
  Sam: ['cards', 'the missing queen', 2.8, 'I have played with fifty-one cards since spring. I dropped the queen, and the ground closed over her.', 'There she is. You have no idea how many games I have lost without her.'],
  Marty: ['wrench', 'a grandfather\'s wrench', 1.9, 'My wrench rolled under the car. It is not under the car. I moved the car. There is something odd about that shadow.', 'Three generations have used this one. All three have hit their thumb with it.'],
  Casey: ['watch', 'a stopped watch', 3, 'My watch fell off at noon exactly, when there is hardly any shadow. It found one anyway.', 'It runs again. It is four minutes fast now. Where has it been for four minutes?'],
  Alex: ['notebook', 'an unfinished story', 2, 'I left a notebook on the lawn, with half a story in it. The shadow of the fence went over it, and then it was a lawn.', 'Somebody has written the other half. It is good! It is better than mine.'],
  Lou: ['keys', 'the key to a house that is gone', 3, 'I had a key to the house I grew up in. The house is gone, and now so is the key.', 'Thank you. I know it opens nothing. That is not what it is for.'],
  Frankie: ['photo', 'the only photo of everybody', 2.6, 'I had one picture with all of us in it. I held it up to the sun to look at it, and it fell into my own shadow.', 'Look, there we all are. And at the back, is that you? You were not here yet.'] };
const NAMES = Object.keys(THINGS);

export class Lost {
  constructor(W) {
    this.W = W; this.t = 0; this.told = new Set(); this.save = {}; try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); for (const k of NAMES) if (s[k] === 1 || s[k] === 2) this.save[k] = s[k]; } catch { /* storage may be blocked */ }
    this.list = this.place();
  }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked */ } }
  get n() { return NAMES.filter(k => this.save[k] === 2).length; }
  get found() { return NAMES.filter(k => this.save[k]).length; }
  get all() { return this.n === NAMES.length; }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on; }
  // Always the same dials: the one nearest to the first arch, then each as far from the others as it can be
  place() {
    const W = this.W, r = W.realm.rifts[0], D = W.scenery.recs.filter(q => q.k === 'sundial').map(q => ({ q, at: this.spots(q) })).filter(d => d.at.length), out = [], far = d => min(...out.map(o => hypot(o.q.x - d.q.x, o.q.z - d.q.z)));
    for (const name of NAMES) { const L = D.filter(d => !out.includes(d)); if (!L.length) break; out.push(L.reduce((a, b) => (out.length ? far(b) > far(a) : hypot(b.q.x - r.x, b.q.z - r.z) < hypot(a.q.x - r.x, a.q.z - r.z)) ? b : a)); out.at(-1).name = name; }
    return out.map((d, i) => { const s = d.at[i % d.at.length]; return { name: d.name, q: d.q, ...s, up: 0 }; });
  }
  // where the shadow of a dial falls after one, two and three quarters, if one can walk there
  spots(q) {
    const W = this.W, L = []; for (let h = 1; h < 4; h++) {
      const a = (REALM_SUN[1] + h * 90) * PI / 180, x = q.x + sin(a) * AWAY, z = q.z - cos(a) * AWAY, y = W.ter.h(x, z); if (abs(y - q.y) > 1.5 || waterD(x, z) < 2 || lotAt(x, z, 1.5) || roadsAt(x, z).some(o => o.e < 1)) continue; let ok = 1;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of W.solidGrid.get(((x >> 4) + i) + ',' + ((z >> 4) + j)) || []) if (hypot(t.x - x, t.z - z) < 2.5) ok = 0; for (const o of W.scenery.recs) if (abs(o.x - x) < 3 && abs(o.z - z) < 3) ok = 0; if (ok) L.push({ h, x, y, z });
    } return L;
  }
  what(o) { return THINGS[o.name][1]; }

  // ---------- in town
  mine(q) { return q.net || !this.free || this.W.realm?.on ? null : this.list.find(o => o.name === this.W.favors?.name(q)); }
  opts(q) { const o = this.mine(q); return o && this.save[o.name] === 1 ? [[`Is this yours? (${this.what(o)})`, 'lost']] : []; }
  // what somebody says who misses something, or null
  clue(q) {
    const o = this.mine(q); if (!o || this.save[o.name]) return null; this.told.add(o.name); const m = this.W.map; if (!m.mark?.story) m.mark = { x: o.q.x, z: o.q.z };
    return THINGS[o.name][3] + ' I will mark it on your map. You would have to look from the other side.';
  }
  say(q, k) {
    if (k !== 'lost') return false; const W = this.W, T = W.talk, o = this.mine(q); if (!o || this.save[o.name] !== 1) return true; this.save[o.name] = 2; this.keep(); T.close(); T.tell(q, THINGS[o.name][4], 6000); q.greet = 5; q.recalled = 1;
    W.store.cash += PAY; W.sfxRaw?.coins?.(); const F = W.favors; F.save.rep = min(10, F.save.rep + 1); if (F.key(q) != null) F.save.who[F.key(q)] = 'realm'; F.keep(); W.home?.present(o.name); W.log.push(['lost', o.name, this.n]);
    this.later(() => W.ui.toast(`${o.name} gave you $${PAY}. ${this.n} of ${NAMES.length} lost things are back`, 5000), 1.4); if (this.all) this.later(() => { W.ui.card('Nothing is lost any more', 'The shadows know you now. They hide you even while your flashlight is on', 8000); }, 7); return true;
  }
  later(f, t) { this.W.delay.push([t, () => { if (this.free) f(); }]); }

  // ---------- over there
  uses(c) { const o = this.near; if (o && o.up > .6 && this.W.realm?.on) c({ x: o.x, y: o.y + .45, z: o.z }, `Take ${this.what(o)}`, () => this.take(o), .8, -.4); }
  take(o) {
    const W = this.W; if (this.save[o.name]) return; this.save[o.name] = 1; this.keep(); W.sfxRaw?.play?.('pickup', {}); W.sfxRaw?.play?.('church_bell', { v: .16, rate: 1.5 }); W.log.push(['found', o.name]); this.hide();
    W.ui.toast(`You found ${this.what(o)}. It belongs to ${o.name}, back in town. ${this.found} of ${NAMES.length} found`, 6500);
    if (W.creatures?.enabled) { const a = random() * 6.28, c = W.creatures.spawn(random() < .5 ? 'hound' : 'dragger', o.x + sin(a) * 26, o.z + cos(a) * 26, { mine: 1, one: 1 }); if (c) c.lull = W.t + 2; } // somebody has noticed
  }
  // it glows by itself: a lamp would wipe out the shadow that it lies in
  show(o) {
    if (this.of === o) return; this.hide(); this.of = o; const W = this.W, k = THINGS[o.name], g = this.g = new THREE.Group(), e = new THREE.Euler();
    for (const [kind, m, c, sx, sy, sz, x, y, z, x_] of W.store.shapeOf({ id: k[0], r: 3 })) {
      const geo = kind === 'cyl' ? new THREE.CylinderGeometry(.5, .5, 1, 18) : kind === 'cone' ? new THREE.ConeGeometry(.5, 1, 18) : kind === 'sph' ? new THREE.SphereGeometry(.5, 16, 10) : new THREE.BoxGeometry(1, 1, 1), M = new THREE.Mesh(geo, W.patch(new THREE.MeshStandardMaterial({ color: c, roughness: /metal/.test(m) ? .35 : .7, metalness: /metal_b/.test(m) ? .5 : 0, emissive: c, emissiveIntensity: .9 }), { KEEP: 1 }));
      M.scale.set(sx, sy, sz); M.position.set(x, y + sy / 2, z); if (x_?.r) M.rotation.copy(e.set(...x_.r, 'YXZ')); g.add(M);
    } if (k[0] === 'candle') { const i = new THREE.Group(); i.add(...g.children); i.rotation.z = PI / 2; g.add(i); } g.scale.setScalar(k[2]); W.scene.add(g);
  }
  hide() { const g = this.g; this.of = this.g = null; if (!g) return; this.W.scene.remove(g); g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
  update(dt) {
    const W = this.W, P = W.player.p; if (!W.realm?.on || !this.free) { if (this.g) this.hide(); this.near = null; return; }
    if ((this.t -= dt) < 0) { this.t = .3; let b = null, bd = 55; for (const o of this.list) { const d = hypot(o.x - P.x, o.z - P.z); if (!this.save[o.name] && d < bd) { bd = d; b = o; } } if (b !== this.near) { if (this.near) this.near.up = 0; this.near = b; this.hide(); } this.d = bd; }
    const o = this.near; if (!o) return; const D = W.dial, reach = D && !D.on && D.at === o.h && !D.hurt(o.q); o.up = max(0, min(1, o.up + (reach ? dt / 1.6 : -dt / .5)));
    if (reach && !o.was && o.up < .1) W.sfxRaw?.play?.('rift_open', { p: [o.x, o.y, o.z], v: .25, rate: 1.6 }); o.was = reach;
    if (o.up > 0) { this.show(o); const k = o.up * o.up * (3 - 2 * o.up), g = this.g; g.position.set(o.x, o.y - .35 + k * .75 + sin(W.t * 1.4) * .04, o.z); g.rotation.set(o.name === 'Robin' ? .12 : .5, W.t * .7, 0); } else if (this.g) this.hide();
    if (this.d < 30 && !o.up && W.play) W.ui.tip?.('lost', [['The spark', 'something lies under the ground there. Only a shadow can reach it'], ['E', 'on the sundial turns the sun']]);
    if ((this.sp = (this.sp || 0) - dt) < 0) { this.sp = o.up ? .22 : .06; const a = random() * 6.28, r = random() * .35; W.fx.p(v.set(o.x + cos(a) * r, o.y + .08, o.z + sin(a) * r), { x: 0, y: .7 + random() * .8, z: 0 }, { size: .06 + random() * .06, grow: 0, life: 1.2 + random() * .9, col: [.80, .10, .005], a: 1, g: -.05 }); }
  }
}
export { NAMES, THINGS };

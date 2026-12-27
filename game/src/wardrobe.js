// Who the player is and what they wear: the workings of the player editor, the clothes shop and the barber. Drawing the screens is
// up to whoever opens them (wardrobeui.js); this file knows what there is, what it costs, and puts it on the player.
//   W.wardrobe = new Wardrobe(W)
//   open(mode, done)   mode 'edit' (everything, for nothing), 'clothes' or 'barber' (their own things, for money). done(kept) is called when it closes
//   kinds()            what can be chosen now: [{id, n: name, g: group, value, options: [{id, n, p: dollars, own: already paid, color, pic}]}]
//   set(id, value)     put it on. Nothing is kept yet
//   bill()             {sum, cash, short: dollars missing, lines: [{n, p}]}
//   close(keep = true) keep: pay and save; returns false, and stays open, when the money is short. close(false) puts everything back
//   turn(radians), frame('head' | 'body' | 'feet' | null: by itself)
//   rect: {x, y, w, h} in parts of the window, 0 to 1: where the picture of the player is to be. The game fills the whole window as
//         always, but the player stands in the middle of that rectangle and fits its height. Leave a hole there in what lies on top
//   shuffle(), look: the choices as plain data, onChange: called after every change
//   body()             the look as W.people.spawn and lookOf take it (body.js)
import * as THREE from 'three';
import { NAMES, FACES } from './names.js';
import { FRIENDS, BUZZ, BIT, ERA, lookOf } from './body.js';
import { dressArms } from './handmodel.js';
import { SPEC } from './maps/index.js';
const V3 = THREE.Vector3, { sin, cos, max, min, abs, atan, exp, hypot, PI } = Math, KEY = 'homm-look-1', pick = a => a[Math.random() * a.length | 0];
const C = (...l) => l.map(([id, n, color, p = 0]) => ({ id, n, color, p }));
// colours go by name, so a saved look outlives a change of shade
const CLOTH = C(['white', 'White', '#e9e6de'], ['gray', 'Gray', '#8a8f94'], ['black', 'Black', '#22252a'], ['navy', 'Navy', '#2d3a52'], ['blue', 'Blue', '#5f7fa3'], ['sky', 'Light blue', '#b9d0d8'], ['green', 'Green', '#3d5b3a'], ['sage', 'Sage', '#6f8a6c'], ['red', 'Red', '#8a2420'], ['rust', 'Rust', '#a8532f'], ['pink', 'Pink', '#d98e86'], ['plum', 'Plum', '#6b4a77'], ['yellow', 'Yellow', '#d9a441'], ['sand', 'Sand', '#c9b48a']);
const COAT = C(['black', 'Black', '#1f1f21'], ['navy', 'Navy', '#2f3d52'], ['olive', 'Olive', '#4c5a45'], ['brown', 'Brown', '#5b4a34'], ['tan', 'Tan', '#a8875a'], ['gray', 'Gray', '#6d6a62'], ['cognac', 'Cognac', '#7a4a2c'], ['red', 'Red', '#7a2320'], ['yellow', 'Mustard', '#a87a22']);
const LEGS = C(['jeans', 'Blue jeans', '#2b3a55'], ['light', 'Light jeans', '#54627a'], ['raw', 'Dark jeans', '#232a38'], ['black', 'Black', '#26262a'], ['gray', 'Gray', '#4a4a48'], ['khaki', 'Khaki', '#a3916d'], ['olive', 'Olive', '#55583f'], ['navy', 'Navy', '#252c3c'], ['stone', 'Stone', '#c4bba6'], ['rust', 'Rust', '#7a4630']), DENIM = ['jeans', 'light', 'raw'];
const SHOES = C(['brown', 'Brown', '#5a3b22'], ['dark', 'Dark brown', '#2a1d14'], ['black', 'Black', '#1a1a1c'], ['white', 'White', '#e6e3dc'], ['gray', 'Gray', '#7d7f82'], ['red', 'Red', '#8c2f2a'], ['navy', 'Navy', '#2b3a5c'], ['green', 'Green', '#3f5a40']);
const WOOL = C(['red', 'Red', '#8c2622'], ['navy', 'Navy', '#24314a'], ['cream', 'Cream', '#d8cdb4'], ['green', 'Green', '#2f4a34'], ['orange', 'Orange', '#b0602a'], ['black', 'Black', '#26262a'], ['blue', 'Blue', '#5b7f94'], ['plum', 'Plum', '#6b2f45']);
const DYE = C(['own', 'Your own', null, 0], ['black', 'Black', '#1c1a1a', 10], ['dark', 'Dark brown', '#3a2a20', 10], ['brown', 'Brown', '#5f4430', 10], ['copper', 'Copper', '#8a4524', 12], ['blond', 'Blond', '#b8935c', 14], ['platinum', 'Platinum', '#d6cbb4', 18], ['silver', 'Silver', '#9a9b9c', 14], ['red', 'Red', '#8c1f1c', 16], ['pink', 'Pink', '#c8648a', 18], ['blue', 'Blue', '#2f55a8', 18], ['green', 'Green', '#3c7a44', 18], ['purple', 'Purple', '#5d3a86', 18]);
// the nine haircuts are the nine people's own (closehead.js can put any of them on anybody)
const CUTS = ['Long fringe', 'Short fringe', 'Tall and messy', 'Curtains', 'Choppy', 'Curly', 'Textured', 'Spiky fringe', 'Brushed up'], L = (...l) => l.map(([id, n, p = 0]) => ({ id, n, p }));
const TOPS = L(['tee', 'T-shirt', 12], ['shirt', 'Shirt', 22], ['sweater', 'Sweater', 28], ['jacket', 'Bomber jacket', 48], ['padded', 'Puffer jacket', 60]), BITS = { tee: BIT.tee, shirt: BIT.shirt, sweater: BIT.sweater, jacket: BIT.jacket, padded: BIT.sweater };
const PAT = { tee: L(['plain', 'Plain'], ['stripes', 'Stripes'], ['band', 'Chest stripe'], ['dots', 'Dots']), shirt: L(['plain', 'Plain'], ['checks', 'Checks'], ['dots', 'Dots']), jacket: L(['plain', 'Plain'], ['stripes', 'Stripes']) }, PATS = ['plain', 'stripes', 'checks', 'band', 'dots'];
const BOTTOM = L(['long', 'Pants', 24], ['shorts', 'Shorts', 16]), TRIM = L([1, 'As it is', 0], [.75, 'A little off', 6], [.5, 'Short', 8]), HAT = L(['none', 'None'], ['wool', 'Wool hat', 9]), SCARF = L(['none', 'None'], ['wool', 'Scarf', 9]);
export const LOOK0 = { who: 0, cut: 0, trim: 1, dye: 'own', top: 'shirt', topC: 'red', pat: 'checks', coatC: 'olive', bottom: 'long', botC: 'jeans', shoeC: 'brown', hat: 'none', scarf: 'none', hatC: 'navy' };
const has = (l, id) => l.find(o => o.id === id), hex = (l, id) => (has(l, id) || l[0]).color, coat = o => o.top === 'jacket' || o.top === 'padded';
// what belongs together on one hanger: the shop sells the piece, not its colour
const GROUP = { top: ['top', 'topC', 'pat', 'coatC'], bottom: ['bottom', 'botC'], shoes: ['shoeC'], hat: ['hat', 'hatC'], scarf: ['scarf', 'hatC'], cut: ['cut'], trim: ['trim'], dye: ['dye'] };
const COLORS = { topC: CLOTH, coatC: COAT, botC: LEGS, shoeC: SHOES, hatC: WOOL, dye: DYE }, KINDS = { top: TOPS, bottom: BOTTOM, trim: TRIM, hat: HAT, scarf: SCARF };

// Any data, for example a friend's from another page, made into a look that can be worn
export function clean(o) {
  const r = { ...LOOK0 }; if (!o || typeof o !== 'object') return r; const w = o.who | 0; if (w >= 0 && w < NAMES.length) r.who = w; if (o.cut === BUZZ || o.cut >= 1 && o.cut <= CUTS.length) r.cut = o.cut | 0; if (r.cut === r.who + 1) r.cut = 0;
  for (const k in COLORS) if (has(COLORS[k], o[k])) r[k] = o[k]; for (const k in KINDS) if (has(KINDS[k], o[k])) r[k] = o[k]; if (PATS.includes(o.pat)) r.pat = o.pat; if (!has(PAT[r.top] || [], r.pat)) r.pat = 'plain'; return r;
}
// the same in few letters, for friends in a room (net.js)
export const packLook = o => Object.keys(LOOK0).map(k => o[k]), unpackLook = a => clean(Array.isArray(a) ? Object.fromEntries(Object.keys(LOOK0).map((k, i) => [k, a[i]])) : null);
// A look as spawn() and lookOf() take it
export function outfit(o) {
  const c = coat(o), q = FRIENDS?.[o.who] || {};
  return { who: o.who, sex: 'man', mine_: 1, cut: o.cut || undefined, trim: o.trim === 1 ? undefined : o.trim, dye: o.dye === 'own' ? undefined : hex(DYE, o.dye), skin: q.skin, bits: BITS[o.top] | (o.bottom === 'shorts' ? BIT.shorts : BIT.trousers), top: hex(CLOTH, o.topC), outer: hex(COAT, o.coatC), pattern: max(0, PATS.indexOf(o.pat)), bottom: hex(LEGS, o.botC), denim: DENIM.includes(o.botC) ? 1 : 0, shoe: hex(SHOES, o.shoeC),
    warm: (o.hat === 'wool' ? 1 : 0) | (o.scarf === 'wool' ? 2 : 0) | (o.top === 'padded' ? 4 : 0), hat: hex(WOOL, o.hatC), tall: 1, heavy: 0, old: false, face: [0, 0, 0, 0] };
}

export class Wardrobe {
  static LOOK0 = LOOK0; static pack = packLook; static unpack = unpackLook;
  constructor(W, api) {
    this.W = W; this.api = api; this.on = null; this.rect = { x: 0, y: 0, w: 1, h: 1 }; this.yaw = 0; this.spin = 0; this.own = new Set(); let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* storage may be blocked */ }
    this.look = clean(s?.look); this.new = !s; if (Array.isArray(s?.own)) for (const k of s.own.slice(0, 400)) if (typeof k === 'string') this.own.add(k.slice(0, 60)); this.wear();
  }
  save() { this.new = false; try { localStorage.setItem(KEY, JSON.stringify({ look: this.look, own: [...this.own] })); } catch { /* storage may be blocked */ } }
  body() {
    const o = outfit(this.look); if (!ERA.now) return o; // on the old maps everybody wears what the others wear there; only the head is one's own
    if (!this.old) { const f = SPEC?.folk?.(0, 1e4, Math.random), l = lookOf(typeof f === 'string' ? { costume: f, hat: false } : f || {}); this.old = {}; for (const k of ['bits', 'top', 'bottom', 'outer', 'shoe', 'gear', 'costume', 'pattern', 'denim']) this.old[k] = l[k]; }
    return { ...o, warm: 0, ...this.old, hat: false };
  }
  // put the look on everything that shows the player
  wear() { const L = lookOf(this.body()), T = this.W.third; dressArms(L, BIT); if (T) { T.look = null; if (T.me.body) { this.W.people.remove(T.me.body); T.me.body = null; } } if (this.q) this.dress(); }
  dress() { const q = this.q; q.L = lookOf(this.body()); q.hair = null; this.W.people.crowd.dress(q.slot, q.L); }

  // ---------- what there is
  key(g, o = this.look) { return g + ':' + GROUP[g].filter(k => !(k === 'coatC' && !coat(o)) && !(k === 'topC' && o.top === 'padded') && !(k === 'pat' && !PAT[o.top])).map(k => o[k]).join(','); }
  price(g, o = this.look) { if (g === 'cut') return o.cut === BUZZ ? 8 : o.cut ? 14 : 0; if (g === 'dye') return has(DYE, o.dye).p; if (g === 'shoes') return 20; return has(KINDS[g], o[g])?.p || 0; }
  groups() { return this.on?.mode === 'barber' ? ['cut', 'trim', 'dye'] : ['top', 'bottom', 'shoes', 'hat', 'scarf']; }
  kinds() {
    const o = this.look, m = this.on?.mode || 'edit', free = m === 'edit', R = [], old = !!ERA.now;
    const put = (id, n, g, opts) => R.push({ id, n, g, value: o[id], options: opts.map(e => { const t = clean({ ...o, [id]: e.id }), G = Object.keys(GROUP).find(k => GROUP[k].includes(id)), own = free || !G || !this.price(G, t) || this.own.has(this.key(G, t)) || this.key(G, t) === this.key(G, this.was || o); return { ...e, p: free || !G ? 0 : own ? 0 : this.price(G, t), own }; }) });
    if (free) put('who', 'Character', 'who', NAMES.map((n, i) => ({ id: i, n, face: i, pic: FACES[i] || '' })));
    if (m !== 'clothes') { put('cut', 'Haircut', 'hair', [{ id: 0, n: 'Your own' }, ...CUTS.map((n, i) => ({ id: i + 1, n })).filter(e => e.id !== o.who + 1), { id: BUZZ, n: 'Buzz cut' }]); if (o.cut !== BUZZ) put('trim', 'Length', 'hair', TRIM); put('dye', 'Hair color', 'hair', DYE.map(e => e.id === 'own' ? { ...e, color: FRIENDS?.[o.who]?.hair || '#4a3a2c' } : e)); }
    if (m !== 'barber' && !old) {
      put('top', 'Top', 'clothes', TOPS); if (coat(o)) put('coatC', 'Jacket color', 'clothes', COAT); if (o.top !== 'padded') put('topC', o.top === 'jacket' ? 'T-shirt color' : 'Color', 'clothes', CLOTH); if (PAT[o.top]) put('pat', 'Pattern', 'clothes', PAT[o.top]);
      put('bottom', 'Legs', 'clothes', BOTTOM); put('botC', 'Color', 'clothes', LEGS); put('shoeC', 'Shoes', 'clothes', SHOES); put('hat', 'Hat', 'clothes', HAT); put('scarf', 'Scarf', 'clothes', SCARF); if (o.hat !== 'none' || o.scarf !== 'none') put('hatC', 'Wool color', 'clothes', WOOL);
    }
    return R;
  }
  set(id, v) {
    if (!(id in this.look)) return false; const n = { ...this.look, [id]: v }; if (id === 'who') { n.cut = 0; n.trim = 1; n.dye = 'own'; } if (id === 'cut' && v === BUZZ) n.trim = 1; const c = clean(n); if (c[id] !== v && !(id === 'cut' && v === c.who + 1)) return false;
    this.look = c; this.at = /^(who|cut|trim|dye|hat|scarf|hatC)$/.test(id) ? 'head' : id === 'shoeC' ? 'feet' : 'body'; this.wear(); this.onChange?.(); return true;
  }
  shuffle() { const o = { ...this.look }; for (const k of this.kinds()) if (k.id !== 'who' && (k.id !== 'dye' || Math.random() < .25)) o[k.id] = pick(k.options).id; this.look = clean(o); this.at = 'body'; this.wear(); this.onChange?.(); }
  bill() { const S = this.W.store, l = []; if (this.on && this.on.mode !== 'edit') for (const g of this.groups()) { const k = this.key(g); if (k === this.key(g, this.was) || this.own.has(k)) continue; const p = this.price(g); if (p) l.push({ n: g === 'shoes' ? has(SHOES, this.look.shoeC).n + ' shoes' : g === 'cut' ? this.look.cut === BUZZ ? 'Buzz cut' : CUTS[this.look.cut - 1] : g === 'dye' ? has(DYE, this.look.dye).n + ' hair dye' : has(KINDS[g], this.look[g]).n, p, k }); }
    const sum = l.reduce((a, e) => a + e.p, 0), cash = S?.cash || 0; return { sum, cash, short: max(0, sum - cash), lines: l }; }

  // ---------- in and out
  open(mode = 'edit', done) {
    const W = this.W; if (this.on || !W.people?.crowd) return false; const P = W.player, y = P.p.y - (P.swim ? 1.1 : 0); if (W.third.me.body) { W.people.remove(W.third.me.body); W.third.me.body = null; } W.third.shown = false; W.talk?.close();
    this.was = { ...this.look }; const p = this.place(P.p.x, y, P.p.z, P.yaw), q = W.people.spawn(p.x, p.z, { ...this.body(), still: 1, yaw: p.yaw, y }); if (!q) return false; q.me = 1; q.net = 'me'; q.anim.ground = () => y; this.q = q; this.on = { mode, done, p: new V3(p.x, y, p.z), yaw: p.yaw, room: p.room, stop: W.play && !W.paused }; if (this.on.stop) W.paused = true;
    this.at = mode === 'barber' ? 'head' : 'body'; this.pin = null; this.yaw = this.spin = .25; this.c = null; this.t = 0; if (this.api?.light) { const k = 1.7, dim = W.inB || W.dark?.() || /night|dusk|dawn/.test(W.time); this.lamp = this.api.light({ c: dim ? '#ffe9cf' : '#fff1de', i: dim ? 5 : 45, r: 7, prio: 9, x: p.x - sin(p.yaw + .5) * k, y: y + 2.1, z: p.z - cos(p.yaw + .5) * k }); } /* somebody turns up a light, by day a strong one against the shade of a tree */ W.log.push(['wardrobe', mode]); return true;
  }
  // The player stands where they are; the picture is taken from the side with the most room, rather from where they look to
  place(x, y, z, yaw) {
    const W = this.W, e = new V3(x, y + 1.3, z), d = new V3(), sun = !W.inB && W.time === 'day' && this.api?.sun?.(); let b = null; /* outdoors by day rather with the sun on the face */ for (let i = 0; i < 16; i++) { const a = yaw + (i % 2 ? -1 : 1) * ((i + 1) >> 1) * PI / 8; let r = 3.3; for (const w of [-.16, 0, .16]) { d.set(-sin(a + w), 0, -cos(a + w)); for (const h of [.5, 1.3, 1.75]) { e.y = y + h; const k = W.phys.ray(e, d, 3.5, null); if (k) r = min(r, k.t - .2); } } const s = r - i * .04 + (sun ? .7 * (sin(a) * -sun.x + cos(a) * -sun.z) : 0); if (!b || s > b.s) b = { s, room: max(1.1, r), yaw: a }; if (r >= 3.2 && !sun) break; } return { x, z, yaw: b.yaw, room: b.room };
  }
  close(keep = true) {
    const o = this.on, W = this.W; if (!o) return true; if (keep) { const b = this.bill(); if (b.short) return false; if (b.sum) { W.store.cash -= b.sum; W.sfx?.play('register', {}); W.log.push(['wardrobe paid', b.sum]); } for (const g of ['top', 'bottom', 'shoes', 'hat', 'scarf']) this.own.add(this.key(g)); this.own = new Set([...this.own].slice(-400)); } else this.look = this.was;
    if (this.lamp) { this.lamp.on = 0; this.lamp.gone = 1; const i = W.lights.indexOf(this.lamp); if (i >= 0) W.lights.splice(i, 1); this.lamp = null; } W.people.remove(this.q); this.q = null; this.on = null; this.was = null; if (o.stop) W.paused = false; this.wear(); if (keep) this.save(); W.snapF = 1; W.cam.clearViewOffset(); o.done?.(keep); return true;
  }
  turn(a) { this.spin += a; }
  frame(k) { this.pin = k; }
  // called instead of the usual view while it is open (main.js)
  view(dt) {
    const W = this.W, o = this.on, q = this.q, c = W.cam, D = min(dt, .05); this.t += D; if (!W.people.list.includes(q)) { this.close(false); return; }
    this.yaw += (this.spin - this.yaw) * (1 - exp(-9 * D)); q.x = o.p.x; q.z = o.p.z; q.y = o.p.y; q.yaw = o.yaw + this.yaw; q.v = 0; q.state = 'stand'; Object.assign(q.anim, { x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: 0, turn: 0, talk: 0, wave: 0, fear: 0 }); q.look[0] = max(-.75, min(.75, -Math.atan2(sin(this.yaw), cos(this.yaw)))) * .85; q.look[1] = 0;
    q.pose.animate(D, q.anim); q.pose.write(W.people.crowd.d, q.slot, q.s); q.pos.set(q.x, q.y, q.z); if ((this.bl = (this.bl ?? 2) - D) < -.14) this.bl = 1.5 + Math.random() * 3; W.people.crowd.blink(q.slot, this.bl < 0 ? sin(-this.bl / .14 * PI) : 0);
    // how much is in the picture: height of its middle, half its height, and how close one may stand
    const k = this.pin || this.at, F = k === 'head' ? [1.6, .27, 1.25] : k === 'feet' ? [.42, .5, 1.9] : [.93, 1.06, 3.1], d = min(o.room, F[2]), g = [F[0], F[1], d]; this.c = this.c ? this.c.map((v, i) => v + (g[i] - v) * (1 - exp(-6 * D))) : g; const [m, h, r] = this.c;
    const R = this.rect, H = innerHeight || 1080, B = innerWidth || 1920, fit = max(h, .36 * h * R.h * H / max(1, R.w * B)); /* in a narrow picture the shoulders set the distance */ c.fov = min(100, 2 * atan(fit / r / R.h) * 180 / PI); c.setViewOffset(B, H, (.5 - R.x - R.w / 2) * B, (.5 - R.y - R.h / 2) * H, B, H); const a = o.yaw; c.position.set(o.p.x - sin(a) * r, o.p.y + m + (k === 'body' ? .12 : .03), o.p.z - cos(a) * r); c.up.set(0, 1, 0); c.lookAt(o.p.x, o.p.y + m, o.p.z); c.updateMatrixWorld(); if (W.arms) W.arms.rig.visible = W.arms.body.visible = false;
  }
}

// Favors: people of the town who need something, and a town that remembers. A favor uses what is there already: a ride in any
// car, things out of drawers and trees, a creature in somebody's street, a house that has to go, something lost in the realm, a tree that
// leans over a house, something hot that has to get across town, company while things come out of the dark.
//   W.favors = new Favors(W, api)   update(dt)   drop()   uses(c)   wrong(person, killed)   offer(person)   take(person, favor)
// One favor at a time, in the box where the story puts its goals. Whoever asked stays where they are and is put back there when
// the player returns, since people far away are taken out of the world. talk.js asks opts() and say() for the lines to pick.
import * as THREE from 'three';
import { relic, RELICS } from './relics.js';
import { FRIENDS } from './figure.js';
import { seats } from './rider.js';
import { kerbSide } from './story.js';
import { lotAt, roadsAt } from './town.js';
import { waterD } from './townapi.js';
import { SPEC } from './maps/index.js';
import { still } from './creatures.js';
import { makeAerial, startAerial, stepAerial, stopAerial, useAerial } from './aerial.js';
const V3 = THREE.Vector3, { hypot, sin, cos, atan2, max, min, abs, round, PI, random } = Math, SAVE = 'homm-favors-1', pick = a => a[random() * a.length | 0], up1 = s => s.replace(/^./, c => c.toUpperCase());
// Every face has a name, so the town can remember one
const NAMES = ['Robin', 'Jules', 'Sam', 'Marty', 'Casey', 'Alex', 'Lou', 'Frankie'];
const THE = /^(diner|library|police|bank|church|bar|clinic|cafe|school|workshop|pharmacy|laundry|grocery|barber|bookshop|bakery|post office|hardware|town hall|gas station|motel|barn|farm|lake|fire station|thrift|toy shop)$/;
const called = n => ({ police: 'the police station', hardware: 'the hardware store', thrift: 'the thrift store', grocery: 'the grocery store', bar: 'the bar', barber: 'the barber' }[n] || (THE.test(n) ? 'the ' + n : up1(n)));
// what somebody may be short of: [thing, how many, in words, what for, where to look]
const WANTS = [
  ['wood', 3, 'three logs', 'The stove is cold and my back is worse. Could you bring me three logs?', 'Chop down a tree with an axe'], ['battery', 1, 'batteries', 'My radio died in the middle of the ball game. Do you have any batteries?', 'Drawers and desks, or the pharmacy sells them. K makes them, too'],
  ['milk', 1, 'milk', 'I have coffee and no milk. It is not a day, it is a punishment. Can you find some?', 'Look in fridges, or buy it at the grocery store'], ['eggs', 1, 'eggs', 'I promised somebody a cake. I did not mention that I have no eggs.', 'Look in fridges, or buy them at the bakery'],
  ['book', 1, 'a book', 'I have read everything I own, twice. Would you bring me a book? Any book.', 'TV cabinets and lockers. The bookshop and the library have some, too'], ['candle', 1, 'a candle', 'It is a birthday today and nobody has a candle. One is enough.', 'Drawers and sideboards, or the bookshop'],
  ['meat', 2, 'some fresh meat', 'I have people coming for dinner and nothing but beans. Could you get me some fresh meat?', 'Deer, boar and rabbits live in the woods. Go slowly, or crouch'],
  ['fish', 1, 'a fish', 'My doctor says that I should eat more fish. My doctor does not say where to get it. Could you?', 'Rods stand on the jetties at the lake and the lagoons. A jetty is a small pier'],
  ['nails', 1, 'a box of nails', 'The porch step is loose again. Do you know where I can get some nails?', 'Tool chests, or the hardware store'], ['towel', 2, 'two towels', 'The washing machine won. I need two towels, quickly.', 'Bathroom cupboards, or the laundry sells them'],
];
const LOST = [['watch', 'my father\'s watch', 'It still ran when I dropped it. It ran backwards.'], ['photo', 'a photograph', 'It is the only one I have of all of us.'], ['keys', 'my keys', 'I have been climbing in through the window for a week.'], ['letters', 'a bundle of letters', 'Do not read them. Well. Read one.']];
const BEASTS = [ // later ones are worse
  [['zombie', 2], 'Two people have been standing in the street since dawn. I do not think they are people any more.'], [['hound', 2], 'Something is going through the trash, and it is not raccoons. I saw two of them.'], [['dragger', 1], 'I heard something being dragged along the pavement. Then I saw that it was dragging itself.'],
  [['weaver', 1], 'There is a spider on a house down there. Do not say I should use a slipper. It is bigger than a car.'], [['walker', 2], 'They stand quite still when I look. When I do not look, they are closer.'], [['brute', 1], 'It walked through a fence as if the fence was not there. I would like it to be somebody else\'s problem.'],
];
const THANKS = ['You are a lifesaver.', 'I owe you one. Here.', 'I knew I asked the right person.', 'Nobody else even stopped. Thank you.'], REMEMBER = {
  ride: 'Thanks again for the ride. I can almost feel my legs.', bring: 'There you are! I still owe you for the other day.', beast: 'I slept all night. That was your doing.', wreck: 'That street looks better without that house. Everybody says so.', realm: 'You really went in there for me. I tell everybody about it.',
  tree: 'No more branches on the window at night. I sleep like that tree now. Lying down.', pie: 'They loved that pie, you know. They asked who drove.', guard: 'I still look out of the window at that hour. Nothing. Thanks to you.', aerial: 'A perfect picture, every evening. I have not been outside since. Well, now.', catch: 'My brother still does not talk about that fish. It is very peaceful.' };
const KINDS = ['ride', 'bring', 'tree', 'beast', 'pie', 'wreck', 'guard', 'realm', 'aerial', 'catch'];
const DISH = ['an apple pie', 'a lasagna', 'a chicken casserole', 'a tuna casserole'], SPILL = ['Something slides across the back seat', 'That did not sound like it stayed in the dish', 'There is some of it on the window now', 'You can smell it. You can also hear it'];
export const BUMP = ['My neck!', 'That was a wall! That was a whole wall!', 'Is this your first time?', 'I can walk from here. Really.', 'You are paying for that, not me.'], FAST = ['There is no hurry!', 'I have a family!', 'Slower! Slower!'], CHAT = ['Nice car. Is it yours?', 'I used to drive this road with my eyes shut. Not as a driver.', 'Mind if I open a window?', 'You missed a mailbox back there. Good job.'];
const PAY = { ride: 15, bring: 20, beast: 35, wreck: 25, realm: 45, tree: 30, pie: 30, guard: 40, aerial: 35, catch: 40 }, GRUDGE = ['I saw what you did. Stay away from me.', 'Not you. Anybody but you.', 'I have nothing to say to you.'], MOST = 999;
const road = (x, z) => { const o = roadsAt(x, z)[0]; return o?.r?.name || ''; };

export class Favors {
  constructor(W, api) {
    this.W = W; this.api = api; this.f = null; this.t = 0; this.hail = 25; this.missed = 0; this.bag = [...KINDS]; this.last = null;
    this.save = { n: 0, rep: 0, who: {} }; try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); this.save = { n: max(0, s.n | 0), rep: max(-10, min(10, +s.rep || 0)), who: s.who && typeof s.who === 'object' ? s.who : {} }; } catch { /* storage may be blocked */ }
  }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked */ } }
  name(q) { return q.called ||= NAMES[FRIENDS ? q.L.who % 8 : q.id % 8]; }
  key(q) { return FRIENDS ? q.L.who % 8 : null; } // without the eight faces nobody can be told apart
  get free() { const W = this.W; return !W.story?.on && !W.realm?.on && W.people?.on; }
  get loved() { return this.save.n >= 3 && this.save.rep >= 0; }

  // ---------- what talk.js asks for
  // the first words of somebody who has met the player before, or null
  greet(q) {
    if (!this.free) return null; const m = this.save.who[this.key(q)], f = this.f; if (f && f.id === q.id) return f.ready?.(q) ? 'There you are! Did you get it?' : { ride: 'Shall we? I will follow you to a car.', guard: 'Do not go far. Please.', tree: 'Away from the house. The other way. Yes.' }[f.kind] || 'Any luck?';
    if (this.save.rep <= -3 && !f) return pick(GRUDGE); if (m === 'hurt') return 'You hurt me, you know. I have not forgotten.'; return m && !q.recalled ? (q.recalled = 1, REMEMBER[m]) : null;
  }
  shuns(q) { return this.save.rep <= -3 && !(this.f?.id === q.id); }
  opts(q) {
    if (!this.free || q.net || q.guest) return []; const f = this.f; if (f?.to_ && f.to_ === q) return [[`${up1(f.dish)}, from ${f.who}`, 'favor:give']]; if (!f) return [[q.hailed ? 'What do you need?' : 'Need a hand with anything?', 'favor']];
    if (f.id === q.id) return [...(f.ready?.(q) ? [['Here you go', 'favor:give']] : []), ['I can not do it after all', 'favor:quit']]; return [[`Forget about ${f.who}'s favor`, 'favor:quit']];
  }
  // true when the line was one of these
  say(q, k) {
    const T = this.W.talk; if (typeof k !== 'string' || !k.startsWith('favor')) return false; this.missed = 0;
    if (k === 'favor:give') { this.done(q); return true; } if (k === 'favor:quit') { const mine = this.f?.id === q.id; this.drop(); T.tell(q, mine ? 'Oh. Well, thanks for telling me.' : 'Your secret is safe with me.'); T.open(q); return true; }
    if (k === 'favor:yes') { const o = q.ask; q.ask = null; T.close(); if (o) this.take(q, o); return true; } if (k === 'favor:no') { q.ask = null; q.asked = 1; T.tell(q, 'No harm in asking.'); T.open(q); return true; }
    const o = q.ask ||= this.offer(q); if (!o) { q.asked = 1; T.tell(q, pick(['Not today, but thank you for asking.', 'I am all right. Try somebody else.', 'No, everything still stands. For now.'])); T.open(q); return true; }
    q.hailed = 0; T.tell(q, o.say, 4500 + o.say.length * 70); T.list = [[o.yes || 'I will do it', 'favor:yes'], ['Not right now', 'favor:no']]; T.draw(); return true;
  }

  // ---------- making one up
  offer(q, kind) {
    if (this.f || !this.free) return null; if (!kind && !q.hailed && (q.asked || this.save.n && random() < .4)) return null;
    if (!this.bag.length) this.bag = [...KINDS].sort(() => random() - .5); if (this.bag[0] === this.last) this.bag.push(this.bag.shift());
    // what is left in the bag may not exist here, like houses to knock down in the city: then the bag is filled again
    const L = kind ? [kind] : [...this.bag, ...KINDS.filter(k => !this.bag.includes(k) && k !== this.last).sort(() => random() - .5)]; for (const k of L) { const o = this['make_' + k](q); if (o) { o.kind = k; if (!kind && !this.bag.includes(k)) this.bag = [...KINDS].sort(() => random() - .5); return o; } } return null;
  }
  // named places to go to, near ones if there are any: [name, [x, z], distance]
  places(q, a_, b) {
    const L = []; for (const [n, g] of this.W.console.places()) { if (/ (st|rd|ave|ln|dr|ct|loop|way|track|trail|lane|road|sq)$|^(alley|spawn|home|desert|dry wash|farm|barn)$/.test(n)) continue; const a = g(), d = hypot(a[0] - q.x, a[1] - q.z); if (d > a_ && d < b) L.push([n, a, d]); }
    const near = L.filter(l => l[2] < 420); return near.length ? near : L;
  }
  make_ride(q) {
    const L = this.places(q, 130, 700); if (!L.length) return null; const [n, a] = pick(L), to = called(n);
    return { to, at: a, say: pick([`I have to be at ${to} and my car will not start. Could you drive me?`, `Are you going past ${to}? You are now, if you want to be nice.`, `My feet are killing me. Would you drive me to ${to}?`]), yes: 'Hop in, I will drive you' };
  }
  // no map has every shop: a hint does not send anybody to one that is not there
  sold(t) {
    const L = this.W.stream.lots, here = p => L.some(l => l.l.plan === p), SHOP = { pharmacy: 'pharmacy', 'grocery store': 'grocery', bakery: 'bakery', bookshop: 'books', library: 'library', 'hardware store': 'hardware', laundry: 'laundry' };
    if (/The bookshop and the library/.test(t)) { const b = here('books'), l = here('library'); return b && l ? t : t.replace(/ The bookshop and the library have some, too/, b ? ' The bookshop has some, too' : l ? ' The library has some, too' : ''); }
    for (const n in SHOP) if (t.includes('the ' + n) && !here(SHOP[n])) t = t.replace(new RegExp(`,? or [^.]*the ${n}[^.]*`), ''); return t;
  }
  make_bring() { const w = pick(WANTS.filter(w => w[0] !== this.was && (w[0] !== 'fish' || this.W.fish?.spots.length))); return { item: w[0], n: w[1], what: w[2], say: w[3], where: w[0] === 'fish' ? this.W.fish.where : this.sold(w[4]), yes: 'I will find some' }; }
  // a place in the street some way off, where nobody stands in the walls
  spot(q, a, b) {
    for (let i = 0; i < 60; i++) { const an = random() * 2 * PI, d = a + random() * (b - a), x0 = q.x + sin(an) * d, z0 = q.z + cos(an) * d, o = roadsAt(x0, z0)[0]; if (o?.x === undefined || hypot(o.x - q.x, o.z - q.z) < a * .8) continue; if (lotAt(o.x, o.z, 2) || waterD(o.x, o.z) < 6) continue; return [o.x, o.z]; } return null;
  }
  make_beast(q) { if (!this.W.creatures?.enabled) return null; const at = this.spot(q, 70, 130); if (!at) return null; const i = min(BEASTS.length - 1, (this.save.n / 3 | 0) + random() * 3 | 0), [[k, n], say] = BEASTS[i]; return { beast: k, n, at, say, yes: 'I will take care of it' }; }
  make_wreck(q) {
    const s = this.W.town.spawn, L = this.W.stream.lots.filter(L => { const d = hypot(L.x - q.x, L.z - q.z); return L.l.kind === 'house' && d > 45 && d < 190 && !L.sv.dead && !L.gone && hypot(L.x - s.x, L.z - s.z) > 45; }); if (!L.length) return null; const l = pick(L), st = road(l.x, l.z);
    return { lot: l, at: this.front(l), say: `The empty house${st ? ' on ' + st : ' down the road'} has to go, and the wrecking crew never came. Would you knock it down? Any way you like.`, yes: 'With pleasure' };
  }
  // a tall tree so close to a house that it could hit it. Its trunk must be seen: no spruce, and no other tree right beside it
  make_tree(q) {
    const W = this.W, S = W.scat, s = W.town.spawn; if (!S?.T?.list || !W.chop) return null; const L = [], hs = W.stream.lots.filter(l => { const d = hypot(l.x - q.x, l.z - q.z); return l.l.kind === 'house' && d > 25 && d < 170 && !l.gone && !l.sv.dead; });
    for (const l of hs) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of W.solidGrid.get(((l.x >> 4) + i) + ',' + ((l.z >> 4) + j)) || []) { if (t.tree === undefined) continue; const k = S.T.list[t.tree], h = S.fk.trees[k.k].h * k.s, e = l.l.e, dx = t.x - l.x, dz = t.z - l.z, u = dx * cos(l.yaw) - dz * sin(l.yaw), v = dx * sin(l.yaw) + dz * cos(l.yaw), far = hypot(max(e.x0 - u, 0, u - e.x1), max(e.z0 - v, 0, v - e.z1)); if (h > 9.5 && S.fk.trees[k.k].name !== 'spruce' && far > 1.6 && far < h * .42 && !W.chop.cuts.has(t) && !roadsAt(t.x, t.z).some(o => o.e < 1) && !this.crowded(t)) L.push([t, l, h]); }
    if (!L.length) return null; const [t, l, h] = pick(L), st = road(l.x, l.z); return { tree: t, lot: l, h, at: [t.x, t.z], say: `There is a tall tree right beside a house${st ? ' on ' + st : ''}. One good storm and it is in somebody's bed. Could you bring it down? Away from the house, please. That is the hard part.`, yes: 'Away from the house. Got it' };
  }
  crowded(t) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of this.W.solidGrid.get(((t.x >> 4) + i) + ',' + ((t.z >> 4) + j)) || []) if (o !== t && o.tree !== undefined && hypot(o.x - t.x, o.z - t.z) < 4.5) return true; return false; }
  make_pie(q) {
    const L = this.places(q, 220, 640); if (!L.length) return null; const [n, a, d] = pick(L), to = called(n), dish = pick(DISH), who = pick(NAMES.filter(m => m !== this.name(q)));
    return { to, at: a, dish, whom: who, left: 50 + d / 6.5, say: `I made ${dish} for ${who}, who is at ${to}, and it has to get there hot. Would you drive it over? Quickly. But flat. It has to stay flat.`, yes: 'Quick and flat. All right' };
  }
  make_guard(q) { if (!this.W.creatures?.enabled) return null; const i = min(3, (this.save.n / 4 | 0) + random() * 2 | 0); return { level: i, say: 'It is always around this time. Scratching, and then breathing. Would you stand here with me until it is over? I will not talk much.', yes: 'I will stay with you' }; }
  // a bet about a fish: the kind and the weight count, so a small one is not enough
  make_catch(q) {
    const F = this.W.fish, s = F?.spots.map(s => [s, hypot(s.x - q.x, s.z - q.z)]).sort((a, b) => a[1] - b[1])[0]; if (!s || s[1] > 650) return null; const w = F.wish(), n = w.n.toLowerCase();
    return { fish: w, at: [s[0].x, s[0].z], say: `My brother says that nobody pulls a ${n} of more than ${w.lb} pounds out of this water. Not any more. He says it every single evening. Would you go and prove him wrong?`, yes: 'One large fish. All right' };
  }
  do_catch(f) {
    const c = this.W.fish?.last; if (f.step === 9 || !c || c === f.seen) return; f.seen = c; if (c.n !== f.fish.n) return;
    if (c.lb > f.fish.lb) this.back(`${c.lb} lb. The brother will have to find another subject`); else this.goal(...this.betOn(f), f.at);
  }
  betOn(f) { const c = f.seen?.n === f.fish.n ? f.seen : null, n = f.fish.n.toLowerCase(); return [`Catch a ${n} of more than ${f.fish.lb} lb`, c ? `The last one had ${c.lb} lb${SPEC?.ice ? '' : '. The large ones are further out'}` : SPEC?.ice ? this.W.fish.where : `A rod stands at the end of the ${SPEC?.sea ? 'pier' : 'jetty'}. The large ones are further out`]; }
  make_aerial(q) { return makeAerial(this, q); }
  do_aerial(f, dt) { stepAerial(this, f, dt); }
  front(L) { const d = (L.l.e?.z1 || 6) + 3; return [L.x + sin(L.yaw) * d, L.z + cos(L.yaw) * d]; }
  make_realm(q) {
    const W = this.W, r = W.realm?.nearest(q.x, q.z)?.r; if (!r || hypot(r.x - q.x, r.z - q.z) > 420) return null; const at = this.spot(r, 38, 75); if (!at) return null; const [item, what, why] = pick(LOST);
    return { rift: r, at, item, what, say: `I walked into that black arch once. Only once. I lost ${what} in there. ${why} Would you go and look?`, yes: 'I will go in' };
  }

  // ---------- taking it on
  take(q, o) {
    if (this.f || !o) return; const f = this.f = { ...o, id: q.id, who: this.name(q), q, face: this.key(q), home: { x: q.x, y: q.y, z: q.z, yaw: q.yaw, L: { ...q.L } }, step: 0, t: 0, bumps: 0 }; const i = this.bag.indexOf(f.kind); if (i >= 0) this.bag.splice(i, 1); this.last = f.kind; this.pin(q);
    this.W.talk.tell(q, f.kind === 'ride' ? 'Lead the way.' : f.kind === 'pie' ? 'Go, go, go! It is steaming!' : f.kind === 'guard' ? 'Thank you. I will stand right behind you, if that is all right.' : f.kind === 'aerial' ? 'I will stand by the window and shout. I am good at that.' : pick(['Thank you. I will wait here.', 'You are very kind. I will be right here.'])); this.W.log.push(['favor', f.kind]); this.play('ui_place');
    if (f.kind === 'ride') { q.still = false; this.goal(`Drive ${f.who} to ${f.to}`, 'Any car will do. The toolbox (Q) has some too', null); }
    if (f.kind === 'bring') { f.ready = () => (this.W.store.pocket.get(f.item) || 0) >= f.n; this.tellBring(); }
    if (f.kind === 'beast') { this.W.creatures.preload?.([f.beast]); this.goal('Get rid of what is in the street', `${f.who} saw it from here. Bring something heavier than your fists`, f.at); }
    if (f.kind === 'aerial') startAerial(this, f);
    if (f.kind === 'catch') { f.seen = this.W.fish.last; this.goal(...this.betOn({ fish: f.fish }), f.at); }
    if (f.kind === 'wreck') this.goal('Knock down the empty house', 'A sledgehammer, a car, grenades, a tank. Nobody is home', f.at);
    if (f.kind === 'tree') { this.ribbon(f); this.goal('Bring down the tree with the red ribbon', 'It falls toward the side you cut. An axe is in the toolbox (Q)', f.at); }
    if (f.kind === 'pie') { f.full = f.left; this.W.sfxRaw?.play('pickup', {}); f.sl = { x: 0, z: 0, vx: 0, vz: 0, v: null, rz: 0 }; still('casserole').then(m => { if (this.f !== f) return; f.pot = m; m.visible = false; this.W.scene.add(m); }).catch(e => console.warn('dish', e.message)); this.let(q); f.q = null; this.goal(this.pieGoal(f), 'Drive fast, and do not hit anything', f.at); }
    if (f.kind === 'guard') { this.W.creatures.preload?.(['zombie', 'hound', 'dragger']); f.wave = 0; f.next = 9; this.goal(`Stay with ${f.who}`, 'It is quiet. Get something ready', null); }
    if (f.kind === 'realm') { this.W.creatures?.preload?.(['hound', 'dragger']); f.ready = () => f.got; this.goal(`Find ${this.their(f.what)}`, 'Walk into the black arch. Keep to the shadows in there, they hide you', [f.rift.x, f.rift.z]); }
  }
  pieGoal(f) { return `Take ${f.dish.replace(/^an? /, 'the ')} to ${f.whom} at ${f.to}`; }
  // whoever asked goes their own way again
  let(q) { if (!q || q.gone) return; q.mine = false; q.brave = 0; if (!q.rag && q.hp > 0) { q.tail = 0; q.still = false; q.state = 'walk'; q.go?.(null); } }
  ribbon(f) {
    const W = this.W, t = f.tree, y = W.ter.h(t.x, t.z) + 1.75, [x, z, r] = this.girth(t, y), g = f.g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(r + .012, r + .016, .13, 20, 1, true), W.patch(new THREE.MeshStandardMaterial({ color: '#c4201c', roughness: .8, side: THREE.DoubleSide })))); g.position.set(x, y, z); W.scene.add(g);
  }
  // the middle of a trunk and how thick it is at a height: trunks lean, so it goes by the rings of the trunk just below and above
  girth(t, y) {
    const S = this.W.scat, F = S.fk.trees[S.T.list[t.tree].k], p = (F.trunk.geometry || F.trunk).attributes?.position, M = new THREE.Matrix4().fromArray(S.T.M, t.tree * 16), v = new V3(), P = [], s = v.setFromMatrixScale(M).x, R = F.r * s;
    for (let i = 0; i < (p?.count || 0); i++) if (hypot(p.getX(i), p.getZ(i)) < F.r * 2.2) P.push(v.fromBufferAttribute(p, i).applyMatrix4(M).toArray());
    const ring = (h, up) => { const q = P.filter(a => up ? a[1] > h : a[1] <= h); if (!q.length) return null; const e = up ? min(...q.map(a => a[1])) : max(...q.map(a => a[1])), l = q.filter(a => abs(a[1] - e) < .15), n = l.length, x = l.reduce((k, a) => k + a[0], 0) / n, z = l.reduce((k, a) => k + a[2], 0) / n; return n < 5 ? null : [e, x, z, max(...l.map(a => hypot(a[0] - x, a[2] - z)))]; };
    const a = ring(y), b = ring(y, true); if (!a || !b) return [t.x, t.z, R]; const k = (y - a[0]) / (b[0] - a[0] || 1), m = i => a[i] + (b[i] - a[i]) * k; return [m(1), m(2), m(3)];
  }
  their(s) { return s.replace(/^my\b/, this.f.who + '\'s').replace(/^an? /, 'the '); }
  pin(q) { q.leave?.(); q.mine = true; q.still = true; q.brave = 1; q.tail = 0; q.fear = 0; q.state = 'stand'; } // a loud favor makes them duck, not run
  goal(t, h, at) { const W = this.W, f = this.f; W.ui.setGoal(t, h || ''); f.goal = [t, h]; f.mark = at || null; if (at) W.map.mark = { x: at[0], z: at[1], story: 1, favor: 1 }; else if (W.map.mark?.favor) W.map.mark = null; }
  tellBring() { const f = this.f, n = min(f.n, this.W.store.pocket.get(f.item) || 0), ok = n >= f.n; f.had = n; this.goal(ok ? `Take it back to ${f.who}` : `Find ${f.what} for ${f.who}`, ok ? 'Walk up and press E' : f.where + (f.n > 1 ? `. You have ${n} of ${f.n}` : ''), ok ? [f.home.x, f.home.z] : null); }
  back(why) { const f = this.f; f.step = 9; this.goal(`Go back to ${f.who}`, why, [f.home.x, f.home.z]); f.ready = () => true; this.play('ui_place'); }
  play(n, v = 1) { this.W.sfx.play(n, { v }); }

  // ---------- the end of it, one way or another
  clear() {
    const W = this.W, f = this.f; this.f = null; if (!f) return; if (W.map.mark?.favor) W.map.mark = null; W.ui.setGoal(null); if (f.g) { W.scene.remove(f.g); f.g.traverse(o => { o.geometry?.dispose(); if (!o.userData.keep) o.material?.dispose?.(); }); } if (f.l) { f.l.on = 0; f.l.gone = 1; const i = W.lights.indexOf(f.l); if (i >= 0) W.lights.splice(i, 1); }
    if (f.pot) f.pot.removeFromParent(); if (f.kind === 'aerial') stopAerial(f);
    for (const c of f.foes || []) if (!c.gone && !c.dead) W.creatures.remove(c); const q = f.q; if (q?.pup?.car) this.out(q); this.let(q); this.let(f.to_); return f;
  }
  drop() { this.clear(); this.hail = 60; }
  fail(t) { this.clear(); this.hail = 75; this.W.ui.toast(t, 5000); }
  done(q) {
    const f = this.f, W = this.W, S = this.save; if (!f) return; if (f.kind === 'bring') W.store.add(f.item, -f.n); if (f.kind === 'realm') W.store.add(f.item, -1);
    const rough = f.kind === 'ride' && f.bumps > 2, poor = f.kind === 'pie' && (f.bumps > 2 || f.left <= 0) || f.kind === 'tree' && f.hit; this.clear(); S.n = min(MOST, S.n + 1); S.rep = min(10, S.rep + (rough || poor ? 1 : 2)); if (f.face != null) S.who[f.face] = rough ? 'hurt' : f.kind; q.recalled = 1; this.was = f.item || this.was; this.keep(); this.hail = 45 + random() * 40; W.log.push(['favor done', f.kind]);
    W.talk.close(); W.talk.tell(q, f.kind === 'ride' ? (rough ? 'We arrived. That is the best I can say about it.' : f.bumps ? 'A little rough, but here we are. Thank you.' : 'Smooth as butter. Thank you!') : f.kind === 'pie' ? (f.bumps > 2 ? `So this was ${f.dish}. I will need a spoon. And a towel.` : f.left <= 0 ? 'It is quite cold. I will say that it was hot. You say it, too.' : f.bumps ? 'Still hot! A bit to the left, but hot. Thank you!' : 'Hot, and flat! You drove like there was a baby in the car.') : f.kind === 'tree' ? (f.hit ? 'Well. It is down. So is some of the house. I will tell them it was a storm.' : 'Right between everything! Did you do this for a living?') : f.kind === 'guard' ? 'It is over. Listen. Nothing! I could kiss that silence.' : f.kind === 'catch' ? 'Ha! Let me carry it past his window. Twice.' : f.kind === 'aerial' ? 'A man just fell down some stairs, in full color. That is my program! Thank you.' : pick(THANKS), 4800); q.greet = 3;
    if (!rough && !poor) W.store.give(pick(/beast|realm|guard/.test(f.kind) ? ['ammo_shotgun', 'ammo_rifle', 'ammo_pistol', 'bandage'] : ['pie', 'battery', 'bandage', 'ammo_pistol', 'pie']), [q.x, q.y + 1, q.z]);
    const pay = rough ? 5 : poor ? 10 : PAY[f.kind]; W.store.cash += pay; W.sfxRaw?.coins?.(); this.later(() => W.ui.toast(`${f.kind === 'pie' ? f.whom : f.who} paid you $${pay}. You have $${W.store.cash}`, 4500), 1.2); if (!rough) W.home?.present(f.who);
    if (S.n === 3) this.later(() => W.ui.card('Three favors', 'People know your name', 5200)); if (S.n === 6) this.later(() => { W.ui.card('Six favors', 'They left a car at your house', 5200); this.gift(); }); if (S.n === 12) this.later(() => W.ui.card('Twelve favors', `The friend of ${W.town.name || 'the town'}`, 5200));
  }
  later(f, t = 4) { this.W.delay.push([t, () => { if (this.free) f(); }]); }
  // the thank-you car stands at the kerb by the player's house, in every visit from then on
  gift() { const W = this.W, h = W.console.places().get('home')?.(); if (!h || this.car && W.fleet.recs.includes(this.car)) return; const k = kerbSide(W, h[0], h[1]); this.car = this.api.addCar('sport', '#c8921e', k.x, k.z, k.yaw)?.rec; }

  // ---------- what the player did to people. Forgiven in time
  wrong(q, killed) { if (this.W.royale?.on) return;
    const W = this.W; if (q.net || W.story?.on || q.thief && !killed || q.wronged && !killed || q.wrongDead) return; q.wronged = 1; if (killed) q.wrongDead = 1; this.save.rep = max(-10, this.save.rep - (killed ? 2 : 1)); const k = this.key(q); if (k != null) this.save.who[k] = 'hurt'; this.keep();
    if (this.f?.to_ === q && !(killed && q.hp <= 0)) this.fail(`${this.f.whom} is not hungry any more`);
    if (this.f && this.f.q === q && !(killed && q.hp <= 0)) this.fail(`${this.f.who} does not want your help any more`);
  }

  // ---------- every frame
  hud() { const f = this.f, W = this.W; if (!f?.goal) return; if (W.ui.$?.goal?.hidden) W.ui.setGoal(...f.goal); if (f.mark && !W.map.mark) W.map.mark = { x: f.mark[0], z: f.mark[1], story: 1, favor: 1 }; }
  update(dt) {
    const W = this.W; if (W.story?.on) { if (this.f) { this.clear(); if (W.story.step) W.story.goal(W.story.step); } return; } this.t += dt;
    if (!this.gave && W.play && this.save.n >= 6 && !W.realm?.on) { this.gave = 1; this.gift(); }
    if (this.save.rep < 0 && (this.cool = (this.cool || 0) + dt) > 75) { this.cool = 0; this.save.rep = min(0, this.save.rep + 1); this.keep(); }
    if ((this.tick = (this.tick || 0) - dt) < 0) { this.tick = .5; if (!W.realm?.on) this.mind(); }
    const f = this.f; if (!f) return; f.t += dt; this.hud(); if (!W.realm?.on && f.kind !== 'pie' && this.giver() === false) return; this['do_' + f.kind](f, dt);
  }
  // Looked over twice a second: who calls out to the player, and who would rather not meet them
  mind() {
    const W = this.W, P = W.player.p; if (W.drive || W.paused) return; const near = W.people.list.filter(q => !q.net && !q.me && !q.job && !q.guest && !q.party && !q.rag && !q.pup && q.hp > 0 && hypot(q.x - P.x, q.z - P.z) < 9); if (this.save.rep <= -3) { for (const q of near) if (this.f?.q !== q && !(q.fear > 0) && random() < .2) { q.scare({ x: P.x, z: P.z }, 6); if (random() < .4) W.people.say(q, pick(GRUDGE)); } return; }
    if (this.f || W.talk.q || W.guide?.up || (W.ui.seen?.guide | 0) < 5 && !W.ui.touch || W.creatures?.list.some(c => !c.dead && !c.K.animal && c.dn < 40)) return; if ((this.hail -= .5) > 0) return;
    for (const q of near) { const d = hypot(q.x - P.x, q.z - P.z); if (q.fear > 0 || q.asked || q.hailed || q.state === 'chat' || ((q.x - P.x) * W.fx_ + (q.z - P.z) * W.fz_) / d < .55) continue; q.hailed = 1; q.ask = this.offer(q); if (!q.ask) { q.hailed = 0; q.asked = 1; continue; }
      this.missed++; this.hail = 50 * this.missed; q.leave(); q.state = 'greet'; q.face = atan2(-(P.x - q.x), -(P.z - q.z)); q.greet = 6; W.talk.tell(q, pick(['Excuse me! Do you have a minute?', 'Hey, you! Could you help me with something?', 'Sorry, are you busy? I need a hand.']), 4200); q.greet = 6; return; }
  }
  // Whoever asked: still there, gone with the distance, or past helping. False when the favor ended here
  giver() {
    const W = this.W, f = this.f, P = W.drive ? W.drive.pos : W.player.p; let q = f.q;
    if (q && (q.hp <= 0)) { this.fail(`${f.who} is dead. Nobody will thank you now`); return false; }
    if (!q || q.gone) { const h = f.home; if (f.kind === 'ride') { this.fail(`You lost ${f.who} on the way`); return false; } f.q = null; if (hypot(P.x - h.x, P.z - h.z) > 85) return null; const on = W.people.on; if (W.people.max === 0) return null; q = W.people.spawn(h.x, h.z, { ...h.L, still: 1, yaw: h.yaw }); W.people.on = on; if (!q) return null; f.q = q; f.id = q.id; q.met = 1; q.recalled = 1; q.called = f.who; this.pin(q); }
    // hurt by something else and gone to hide: that is where to find them now
    const h = f.home; if (f.kind !== 'ride' && !q.rag && !(q.fear > 0) && q.state === 'stand' && hypot(q.x - h.x, q.z - h.z) > 1.5) { if (f.mark && f.mark[0] === h.x && f.mark[1] === h.z) this.goal(...f.goal, [q.x, q.z]); h.x = q.x; h.z = q.z; h.y = q.y; }
    return q;
  }
  do_bring(f) { const n = min(f.n, this.W.store.pocket.get(f.item) || 0); if (n !== f.had) this.tellBring(); }
  do_beast(f) {
    const W = this.W, P = W.drive ? W.drive.pos : W.player.p; if (f.step === 9) return; const d = hypot(P.x - f.at[0], P.z - f.at[1]);
    if (!f.foes) { if (d > 62) return; f.foes = []; for (let i = 0; i < f.n; i++) { const c = W.creatures.spawn(f.beast, f.at[0] + i * 2.2, f.at[1] + i * 1.4, { mine: 1, one: 1 }); if (c) f.foes.push(c); } if (!f.foes.length) this.back('It is gone, for now'); f.left = -1; return; }
    let left = 0, n = null, b = 1e9; for (const c of f.foes) { if (c.gone || c.dead && !c.back) continue; left++; const e = hypot(c.x - P.x, c.z - P.z); if (e < b) { b = e; n = c; } }
    if (left !== f.left) { f.left = left; if (left) this.goal(left > 1 ? 'Get rid of them' : 'Get rid of it', n.K.hint || '', [n.x, n.z]); } if (n && W.map.mark?.favor) { W.map.mark.x = f.mark[0] = n.x; W.map.mark.z = f.mark[1] = n.z; } if (!left && (f.calm = (f.calm || 0) + 1) > 50) this.back('Tell them the street is quiet again'); else if (left) f.calm = 0;
  }
  do_wreck(f) {
    if (f.step === 9 || (f.look = (f.look || 0) + 1) % 20) return; const L = f.lot, B = L.B?.ready ? L.B : null; if (!B?.ps) return; let n = 0, gone = 0; for (let i = 0; i < B.n; i++) if (B.ps[i].sup === 'wall') { n++; if (B.isDead(i)) gone++; }
    const k = n ? gone / n : 0, p = min(99, round(k / .6 * 100)); if (k >= .6 && !this.W.des.wave.length) { this.back('There is nothing left to knock down'); return; } if (p !== f.p) { f.p = p; if (p) this.goal('Knock down the empty house', `${p}% done`, f.at); }
  }
  // the tree is down when it does not stand in the list of trees any more; a house in its way counts the blows
  do_tree(f) {
    if (f.step === 9) return; const W = this.W, C = W.chop.done.find(c => c.t === f.tree); if (C) { f.g && (f.g.visible = false); if (C.wall) f.hit = 1; if (!C.still && (f.rest = (f.rest || 0) + 1) < 900) return; this.back(f.hit ? 'It hit the house. Go and tell them yourself' : 'It is down, and the house still stands'); return; }
    // a tree with a notch in it is drawn by chop.js and already counts as gone from the woods
    if (W.scat.gone.has(f.tree.tree) && !W.chop.cuts.has(f.tree)) { f.g && (f.g.visible = false); this.back('The tree is gone. Nobody asked how'); }
  }
  // hot, flat, and there in time
  do_pie(f, dt) {
    const W = this.W, v = W.drive, P = v ? v.pos : W.player.p, d = hypot(P.x - f.at[0], P.z - f.at[1]); f.left -= dt; this.carry(f, dt); const c = f.left > 0 ? 0 : 1; let q = f.to_;
    const lv = v?.body3?.linvel(); if (lv) { const o = f.of === v ? f.lv : lv, j = hypot(lv.x - o.x, lv.y - o.y, lv.z - o.z); f.of = v; f.lv = { x: lv.x, y: lv.y, z: lv.z }; if (j > 3.2 && W.t - (f.log || 0) > 1.4) { f.log = W.t; f.bumps++; W.ui.subtitle?.(SPILL[min(SPILL.length, f.bumps) - 1], 2600); W.sfx.play('dish_stack', { v: .8 }); } } else f.of = null;
    const s = max(0, Math.ceil(f.left)), k = s + '|' + f.bumps + '|' + (d < 30); if (k !== f.k) { f.k = k; const how = c ? 'It has gone cold. Bring it anyway' : `Hot for another ${s > 59 ? (s / 60 | 0) + ' min ' + (s % 60) + ' s' : s + ' s'}`, look = f.bumps > 2 ? 'mostly outside the dish' : f.bumps ? 'a little tilted' : 'still flat'; this.goal(this.pieGoal(f), d < 30 ? `${f.whom} is right there. Walk up and press E` : `${how}, ${look}`, q ? [q.x, q.z] : f.at); }
    if (q?.hp <= 0) { this.fail(`${f.whom} will not be hungry again`); return; } if ((!q || q.gone) && d < 85 && W.people.max !== 0) { const i = NAMES.indexOf(f.whom), [x, z] = this.beside(f.at); q = f.to_ = W.people.spawn(x, z, { who: i, still: 1 }); if (q) { q.called = f.whom; q.asked = q.recalled = q.read = 1; this.pin(q); } }
    if (q && d < 16 && !(q.greet > 0) && !f.waved) { f.waved = 1; q.state = 'greet'; q.face = atan2(-(P.x - q.x), -(P.z - q.z)); q.greet = 3; W.people.say(q, pick(['Is that for me?', 'Over here! I can smell it from here!'])); }
  }
  // The dish: held in both hands on foot, on the seat beside the driver in a car. There it slides when the car brakes or turns, and sits
  // more crooked with every knock
  carry(f, dt) {
    const W = this.W, m = f.pot, v = W.drive, s = f.sl; if (!m) return; const seat = v && seats(v) && abs(v.seat[0]) > .2 ? v.seat : null, to = seat ? v.group : W.cam;
    m.visible = !!seat || !v && (!W.item || W.item.id === 'hands') && !W.third?.shown && !W.realm?.on; if (m.parent !== to) { to.add(m); Object.assign(s, { x: 0, z: 0, vx: 0, vz: 0, v: null }); }
    if (!seat) { const P = W.player, b = Math.sin((P.dist || 0) * 3.1) * .008; m.position.set(0, -.47 + b, -.74); m.rotation.set(.12, 0, f.bumps * .07); return; }
    const l = v.body3?.linvel(); if (l) { S.set(l.x, l.y, l.z).applyQuaternion(F4.copy(v.group.quaternion).invert()); if (s.v && dt > 0) { const ax = max(-14, min(14, (S.x - s.v[0]) / dt)), az = max(-14, min(14, (S.z - s.v[1]) / dt)), k = min(1, dt * 7); s.vx += (-ax * .011 - s.x) * k; s.vz += (-az * .011 - s.z) * k; s.x = max(-.09, min(.09, s.x + s.vx * k)); s.z = max(-.12, min(.07, s.z + s.vz * k)); s.vx *= 1 - k * .8; s.vz *= 1 - k * .8; } s.v = [S.x, S.z]; }
    s.rz += (min(.42, f.bumps * .13) - s.rz) * min(1, dt * 9); const h = seat[4] ?? seat[1] - .7; m.position.set(-seat[0] + s.x, h + .02 + s.rz * .12, seat[2] - .06 + s.z); m.rotation.set(-.08 - s.z * .8, .2 + f.bumps * .3, s.rz - s.x * .8);
  }
  // a free place on foot by a place on the map
  beside([x, z]) { const W = this.W, n = W.people.nav.near(x, z, 40, n => !n.off && !n.cross); return n ? [n.x, n.z] : [x, z]; }
  // three times something comes, each time more, and the one who asked must live
  do_guard(f, dt) {
    if (f.step === 9) return; const W = this.W, P = W.player.p, h = f.home, d = hypot(P.x - h.x, P.z - h.z); f.foes ||= []; const left = f.foes.filter(c => !c.gone && (!c.dead || c.back)); if (d > 45 && (f.gone_ = (f.gone_ || 0) + dt) > 12) { this.fail(`You left ${f.who} alone with it`); return; } if (d < 45) f.gone_ = 0; f.next -= dt;
    if (left.length) { const n = left.reduce((a, c) => hypot(c.x - h.x, c.z - h.z) < hypot(a.x - h.x, a.z - h.z) ? c : a); if (left.length !== f.had) { f.had = left.length; this.goal(`Stay with ${f.who}`, `${left.length === 1 ? 'One of them' : left.length + ' of them'} out there. ${n.K.hint || ''}`, [n.x, n.z]); } if (W.map.mark?.favor) { W.map.mark.x = f.mark[0] = n.x; W.map.mark.z = f.mark[1] = n.z; } f.next = max(f.next, 7); return; }
    if (f.had) { f.had = 0; if (f.wave >= 3) { this.back('It is over. Say something'); return; } this.goal(`Stay with ${f.who}`, f.wave === 2 ? 'Quiet again. Once more, I think' : 'Quiet again. It never comes only once', null); }
    if (f.next > 0) return; f.wave++; f.next = 7; const K = [['zombie', 'zombie', 'hound'], ['zombie', 'hound', 'hound'], ['hound', 'dragger', 'hound'], ['dragger', 'hound', 'dragger']][f.level], n = f.wave === 1 ? 1 : 2; for (let i = 0; i < n; i++) { const at = this.spot({ x: h.x, z: h.z }, 20, 34) || [h.x + 24, h.z + 6 * i]; const c = W.creatures.spawn(K[(f.wave + i) % 3], at[0], at[1], { mine: 1, one: 1 }); if (c) { c.alert = W.t; c.lx = P.x; c.lz = P.z; f.foes.push(c); } } this.play('rift_open', .3); if (!f.foes.some(c => !c.dead && !c.gone)) f.had = 1;
  }
  do_ride(f, dt) {
    const W = this.W, v = W.drive, q = f.q, d = hypot(q.x - f.at[0], q.z - f.at[1]), u = q.pup;
    if (q.rag) { if (u) { q.pup = null; f.bumps++; f.step = 0; } return; }
    if (!u?.car) { // on foot: comes along until there is a car to get into
      const P = v ? v.pos : W.player.p, l = hypot(P.x - q.x, P.z - q.z); if (q.state === 'rise' || q.state === 'crawl') return; if (q.fear > 0) q.fear = 0;
      if (d < 14 && !v) { this.done(q); return; }
      if (l < 44 && q.state !== 'greet' && !q.tail) { q.tail = 1; q.leave?.(); q.state = 'tail'; } if (l > 60 && !f.far) { f.far = 1; this.goal(`Go back for ${f.who}`, 'They can not run that fast', [q.x, q.z]); } if (l < 40 && f.far) { f.far = 0; this.goal(`Drive ${f.who} to ${f.to}`, 'Any car will do. The toolbox (Q) has some too', null); }
      if (!v || l > 14 || abs(v.fs || 0) > 1.6) { f.wait = 0; return; } if (!seats(v) || abs(v.seat[0]) < .2) { if (f.no !== v) { f.no = v; W.talk.tell(q, 'There is only one seat in that.'); } return; }
      f.wait = (f.wait || 0) + dt; if (l > 3.4 && f.wait < 5 || f.wait < .8) return; q.tail = 0; q.leave?.(); q.state = 'stand'; q.pup = { x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: 0, car: v, side: 1 }; f.car = v; this.play('cardoor_open', .8); W.delay.push([.45, () => this.play('cardoor_close', .9)]); f.log = W.t; f.said = W.t + 9; v.nudge = 0; this.goal(`Drive ${f.who} to ${f.to}`, 'In one piece, if you can', f.at); return;
    }
    const c = u.car, g = c.group; S.fromArray(c.seat); S.x *= -1; S.applyMatrix4(g.matrixWorld); F.set(0, 0, -1).applyQuaternion(g.quaternion); u.x = S.x; u.y = S.y - 1.2; u.z = S.z; u.yaw = atan2(-F.x, -F.z); u.v = 0;
    if (c.wreck || !W.fleet.recs.some(r => r.v === c)) { this.out(q); f.bumps += 3; f.wait = 0; this.goal(`Drive ${f.who} to ${f.to}`, 'You need another car', null); return; }
    if (v !== c) { if (abs(c.fs || 0) < 2) { this.out(q); f.wait = 0; if (d < 26) { this.done(q); return; } this.goal(`Drive ${f.who} to ${f.to}`, 'Any car will do. The toolbox (Q) has some too', null); } return; }
    // what the passenger thinks of it
    const lv = c.body3?.linvel(); if (lv) { const o = f.lv || lv, j = hypot(lv.x - o.x, lv.y - o.y, lv.z - o.z); f.lv = { x: lv.x, y: lv.y, z: lv.z }; if (j > 3.2 && W.t - f.log > 1.6) { f.log = W.t; f.bumps++; f.said = W.t + 6; W.people.voice(q, 'voice_ouch', .8); this.line(q, BUMP); } }
    if (W.t > f.said) { f.said = W.t + 16 + random() * 14; this.line(q, abs(c.fs || 0) > 24 ? FAST : CHAT); }
    const e = hypot(c.pos.x - f.at[0], c.pos.z - f.at[1]); if (e < 26 && !f.here) { f.here = 1; this.goal(`Stop at ${f.to}`, 'Slow down and they will get out', f.at); } else if (e > 45 && f.here) { f.here = 0; this.goal(`Drive ${f.who} to ${f.to}`, '', f.at); } if (e < 26 && abs(c.fs || 0) < 1.2) { this.out(q); this.done(q); }
  }
  line(q, L) { const f = this.f, l = L.filter(s => s !== f.sl), t = f.sl = pick(l); this.W.ui.subtitle(t, 2600); this.W.log.push(['say', t]); q.anim.talk = 1; }
  // out of the car on the passenger's side, or on the other when a wall is there
  out(q) {
    const c = q.pup?.car; q.pup = null; if (!c) return; if (q.slot >= 0) { q.nohead = 0; (this.W.people.crowd.cut || [])[q.slot] = 0; } R.set(1, 0, 0).applyQuaternion(c.group.quaternion); const w = c.size[0] / 2 + .6; let k = 1; if (lotAt(c.pos.x + R.x * w, c.pos.z + R.z * w, .3)) k = -1;
    q.x = c.pos.x + R.x * w * k; q.z = c.pos.z + R.z * w * k; q.y = q.fy = this.W.people.floor(q.x, q.z); q.vx = q.vz = q.v = 0; q.yaw = atan2(-R.x * k, -R.z * k); q.state = 'stand'; q.still = false; q.px = q.x; q.pz = q.z; this.W.people.place(q); this.play('cardoor_open', .8); this.W.delay.push([.5, () => this.play('cardoor_close', .9)]);
  }
  do_realm(f) {
    const W = this.W, P = W.player.p; if (f.got) { if (!W.realm.on && f.side !== 2) { f.side = 2; this.goal(`Take it back to ${f.who}`, 'Walk up and press E', [f.home.x, f.home.z]); } else if (W.realm.on) { const r = W.realm.nearest(P.x, P.z)?.r; if (r && f.side !== r) { f.side = r; this.goal('Get out through an arch', 'It is easier to come out than it was to go in', [r.x, r.z]); } } if (f.g) f.g.visible = false; return; }
    if (!W.realm.on) { if (f.side) { f.side = 0; this.goal(`Find ${this.their(f.what)}`, 'Walk into the black arch. Keep to the shadows in there, they hide you', [f.rift.x, f.rift.z]); } if (f.g) { f.g.visible = false; f.l.on = 0; } return; }
    if (f.side !== 1) { f.side = 1; this.lay(f); this.goal(`Find ${this.their(f.what)}`, 'It does not belong there, so it still has its color', f.at); } f.g.visible = true; f.l.on = 1; f.l.i = 7 + sin(W.t * 2.3) * 1.5;
    if (!f.foes && hypot(P.x - f.at[0], P.z - f.at[1]) < 26) { f.foes = []; if (W.creatures?.enabled) { const a = random() * 6.28, c = W.creatures.spawn(pick(['hound', 'dragger']), f.at[0] + sin(a) * 9, f.at[1] + cos(a) * 9, { mine: 1, one: 1 }); if (c) f.foes.push(c); } }
  }
  // the lost thing on a chair, with a light of its own. Like the player it does not belong there, so it keeps its colour (KEEP)
  lay(f) {
    if (f.g) return; const W = this.W, [x, z] = f.at, y = W.people.floor(x, z), g = f.g = new THREE.Group(), M = (c, r, m = 0) => W.patch(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), { KEEP: 1 }), add = (geo, mat, px, py, pz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); };
    const h = .468, wood = M('#5b3d28', .8), bar = (w, hh, d, x, y0, z0, rx = 0) => add(new THREE.BoxGeometry(w, hh, d).rotateX(rx), wood, x, y0, z0);
    // a kitchen chair in the middle of the road, as if somebody has just got up from it
    bar(.44, .035, .42, 0, .44, 0); for (const k of [-1, 1]) { bar(.036, .43, .036, k * .19, .215, -.18); bar(.036, .43, .036, k * .19, .215, .18); bar(.034, .5, .03, k * .19, .7, .21, .09); bar(.024, .024, .34, k * .19, .17, 0); bar(.028, .4, .014, k * .07, .67, .208, .09); } bar(.42, .085, .026, 0, .93, .235, .09); bar(.36, .024, .024, 0, .25, -.18);
const o = relic(W, RELICS.includes(f.item) ? f.item : 'letters'); o.scale.setScalar(1.25); o.rotation.x = -PI / 2; o.updateMatrixWorld(true); o.position.y = h - .01 - new THREE.Box3().setFromObject(o).min.y; g.add(o); g.position.set(x, y, z); g.rotation.y = x * 7 % PI; W.scene.add(g); f.l = this.api.light({ x, y: y + 1, z, r: 9, i: 7, kind: 0, c: '#ffcf8a', prio: 5, on: 1 });
  }
  // what E does near it
  uses(c) { const f = this.f, W = this.W; if (f?.kind === 'aerial') { useAerial(this, f, c); return; } if (!f || f.kind !== 'realm' || f.got || !f.g?.visible) return; const p = f.g.position; c({ x: p.x, y: p.y + .52, z: p.z }, 'Take ' + this.their(f.what), () => { f.got = 1; W.store.give(f.item, [p.x, p.y + .5, p.z]); f.l.on = 0; f.side = null; W.creatures?.act && (W.creatures.act.t = min(W.creatures.act.t, W.t + 4)); }, .55, -.6); }
}
const S = new V3(), F = new V3(), R = new V3(), F4 = new THREE.Quaternion();

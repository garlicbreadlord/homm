// The town's newspaper. Whatever the player did is noted down during the day; every morning the Hollow Pine Courier prints it, with
// a photograph taken when it happened, and the people of the town talk about it. The paper lies on the path where the player wakes up and in
// the blue boxes on Main Street. Small ads say what the town has to offer. Nothing here is drawn in the world but the folded paper.
//   W.paper = new Paper(W)   update(dt)   uses(c)   shoot(canvas), after a frame when `due`   gossip()   chat()
import { roadsAt, TOWN } from './town.js';
const { hypot, min, max, random, sin, cos, round } = Math, SAVE = 'homm-paper-1', pick = a => a[random() * a.length | 0], N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => N[n] || String(n), Cap = s => s.replace(/^./, c => c.toUpperCase()), s = n => n === 1 ? '' : 's';
const WAIT = 1200, SOON = 90, PLACE = { gas: 'the gas station', books: 'the bookshop', postoffice: 'the post office', thrift: 'the thrift store', grocery: 'the grocery store', hardware: 'the hardware store', police: 'the police station', barber: 'the barber shop', cafe: 'the cafe', townhall: 'the town hall' };
const BEAST = { zombie: 'stranger who would not go home', hound: 'very large dog', dragger: 'thing that crawled', weaver: 'spider the size of a car', walker: 'person who stood too still', wraith: 'bad smell with a face', watcher: 'tall onlooker', brute: 'large person without manners', stalker: 'ten-foot gentleman', lurker: 'thing from the water', leviathan: 'thing from the lake', warden: 'walking tree', sandworm: 'sandworm', wormqueen: 'sandworm the length of Main Street' };
const FAVOR = { tree: ['one tree fewer', 'took down a tree that had been looking into somebody\'s bedroom'], pie: ['a warm dish', 'drove a hot meal across town. The roads were cleared by the way it was driven'], guard: ['a long night', 'stood in the street with a frightened neighbor until whatever it was had stopped coming'], ride: ['a ride', 'got a neighbor where they had to be, more or less in one piece'], bring: ['groceries', 'went and found what a neighbor had run out of'], beast: ['a quiet street', 'went to look at what everybody else was walking away from'], wreck: ['one house fewer', 'took down an empty house that people had been complaining about for years'], realm: ['a lost thing', 'walked into one of the black arches and came back with something that was lost there'] };
// What can be in the paper: how much it matters for n of them, and [headline, story, what people say about it]
const NEWS = {
  queen: { w: () => 100, t: () => ['SHE IS DEAD', 'The largest worm anybody has ever measured was killed in Dry Wash. The measuring took all afternoon. Schools will stay open.', 'You heard about the big worm? They ran out of tape measure.'] },
  bought: { w: () => 90, t: (n, d) => ['NEW NEIGHBOR MOVES IN', `${d} has been sold. The buyer paid in small bills and did not ask about the roof. Neighbors describe them as "around a lot, all of a sudden".`, 'So you are the one who bought the house! Welcome.'] },
  razed: { w: n => 60 + n * 8, t: (n, d) => n === 1 ? [`${d.replace(/^(a|the) /i, '')} is gone`.toUpperCase(), `${Cap(d)} was there yesterday. It is not there today. The police are looking for somebody with a reason, or with a bulldozer.`, `Did you read about ${d}? Flat as a pancake.`] : [`${num(n)} buildings gone in a day`.toUpperCase(), `${Cap(num(n))} buildings came down yesterday, ${d} among them. The mayor calls it "a lot". The hardware store calls it "a good week".`, `${Cap(num(n))} buildings in one day. I counted twice.`] },
  own: { w: () => 58, t: () => ['HOMEOWNER REMOVES OWN WALL', 'A house was badly damaged yesterday by the person who had paid for it. "It is their wall," said the police, and drove on.', 'I read about your wall. It lets the light in, I suppose.'] },
  hole: { w: n => 22 + n * 3, t: (n, d) => ['A DRAFT IN TOWN', `Part of ${d} is now outdoors. Whoever did it left through the hole they had made, which the owner called "at least tidy".`, `They say one can wave right through ${d} now.`] },
  killed: { w: n => 55 + n * 6, t: n => n === 1 ? ['A SAD DAY', 'A resident lost their life yesterday. People leave flowers. People also lock their doors, for the first time in thirty years.', 'Somebody died yesterday. I do not feel like talking.'] : ['TOWN LOCKS ITS DOORS', `${Cap(num(n))} residents lost their lives yesterday. The Courier has no joke for this page.`, `${Cap(num(n))} people. Yesterday. Nobody sleeps.`] },
  beast: { w: n => 34 + n * 5, t: (n, d) => n === 1 ? ['IT WAS NOT A RACCOON', `A ${BEAST[d] || 'creature'} was found dead yesterday. Animal control has declined to come and look. The street is quiet again.`, 'Whoever got rid of that thing in the street, I would like to shake their hand.'] : ['SOMEBODY IS CLEANING UP', `${Cap(num(n))} creatures that nobody can name were found dead yesterday, a ${BEAST[d] || 'large one'} among them. Nobody can name who did it either, but the diner would like to buy them a pie.`, `${Cap(num(n))} of those things in one day! I slept like a child.`] },
  visitor: { w: () => 24, t: () => ['SEEN AT NIGHT', 'Something was seen coming out of one of the black arches after dark. It went back at dawn, like anybody with a night job.', 'I saw it, too, last night. By the arch. I closed the curtains.'] },
  realm: { w: () => 30, t: () => ['RESIDENT WALKS INTO ARCH, RETURNS', 'A resident stepped into a black arch yesterday and stepped out again. Asked what it was like, they said: "Bright." They had a sunburn in the shape of a shadow.', 'Is it true that you were in there? What is it like?'] },
  dial: { w: () => 33, t: () => ['ALL SHADOWS OFF BY A QUARTER', 'For six seconds yesterday every shadow in town was seen to point the wrong way, and then nobody could agree which way was right. Clocks were not affected. One cat was.', 'My own shadow went for a walk without me yesterday. Six seconds. Did you see it?'] },
  lost: { w: n => 46 + n, t: (n, d) => ['LOST AND FOUND', `${d || 'Somebody'} has something back that nobody expected to see again. The finder said it had been "under a shadow". The Courier has looked under all of its own shadows and found a sandwich.`, 'You find things, I hear. Did you see my other glove?'] },
  cookout: { w: () => 70, t: n => ['SMOKE WAS ONLY DINNER', `The fire department was called to a front yard yesterday and stayed for dessert. ${Cap(num(n))} ${n === 1 ? 'neighbor' : 'neighbors'} had come over, and all of them went home with all of their fingers. A photograph exists.`, 'I heard about your dinner. I heard about it from everybody, in fact.'] },
  ladder: { w: () => 54, t: () => ['LADDER WAS BEHIND STORE', 'The ladder of the hardware store, missing since spring, has been found behind the hardware store. In between it was at the library, on a church, next to a cow, at the motel and under forty-three footballs. "I looked there first," said the owner.', 'Behind the store! All that time! I had it for a weekend myself, but do not print that.'] },
  caught: { w: () => 52, t: (n, d) => ['THIEF STOPPED, MONEY BACK', `Somebody ran out of ${d} with the money yesterday. Somebody else ran faster. All of it was back in the till within minutes, which has not happened since there have been tills.`, 'You ran after that thief? In those shoes?'] },
  kept: { w: () => 50, t: (n, d) => ['MONEY FROM TILL STILL MISSING', `The thief who robbed ${d} was caught. The money was not. A witness describes "a person counting something, and whistling". The police would like to hear the tune.`, 'They never found that money. Funny, is it not? Very funny.'] },
  favor: { w: n => 32 + n * 4, t: (n, d) => n === 1 ? ['GOOD DEED REPORTED', `Somebody ${FAVOR[d]?.[1] || 'helped a neighbor'}. They took money for it, but not much, and they smiled.`, 'I heard you helped somebody out yesterday. That was nice of you.'] : [`${num(n)} favors in one day`.toUpperCase(), `It starts with ${FAVOR[d]?.[0] || 'a small thing'} and it does not stop. One resident did ${num(n)} favors yesterday. The church has asked whether they are free on Sunday.`, `${Cap(num(n))} favors in a day. Do you ever sit down?`] },
  wreck: { w: n => 28 + n * 4, t: n => [n === 1 ? 'CAR BURNS' : `${num(n)} cars burn`.toUpperCase(), `${n === 1 ? 'A car was' : Cap(num(n)) + ' cars were'} reduced to the parts that do not burn. The gas station reminds drivers that a car stops best with the pedal in the middle.`, 'My insurance called. They only laughed.'] },
  fell: { w: n => n < 3 ? 12 : 20 + n, t: n => n < 3 ? ['TREE DOWN', 'A tree fell in the woods. Somebody was there, so it did make a sound.', 'I heard that tree come down from my kitchen.'] : ['WHO NEEDS THIS MUCH WOOD?', `${Cap(num(n))} trees came down yesterday. The owls have written a letter to this paper.`, 'All those trees. Are you building a boat?'] },
  hunt: { w: n => 18 + n * 2, t: (n, d) => ['DINNER WALKED PAST', `${n === 1 ? `A ${d === 'doe' ? 'deer' : d} was` : Cap(num(n)) + ' animals were'} brought home from the woods yesterday. The diner pays well for fresh meat and asks that it arrives without a car.`, 'The diner had fresh meat last night. Was that you?'] },
  theft: { w: n => 36 + n, t: () => ['HAND IN THE REGISTER', 'A shop was robbed yesterday while its clerk was standing right there. "I said hello and everything," said the clerk.', 'Somebody robbed a shop in broad daylight. While the clerk was looking!'] },
  rebuilt: { w: n => 25 + n, t: (n, d) => n === 1 ? [`${d.replace(/^(a|the) /i, '')} is back`.toUpperCase(), `Carpenters worked all night, and ${d} stands again. They found the old plans in a drawer, next to a sandwich. The sandwich was not kept.`, `Have you seen it? They put ${d} back up! Same color and everything.`] : [`${num(n)} buildings are back`.toUpperCase(), `Carpenters worked all night and put up ${num(n)} buildings, ${d} among them. They ask whoever keeps doing this for one weekend off.`, 'They built all of it again. Overnight! I never heard a hammer.'] },
  died: { w: n => 26 + n * 2, t: n => ['FOUND ON THE LAWN AGAIN', `A resident woke up in front of the house ${n === 1 ? 'yesterday' : num(n) + ' times yesterday'}, unhurt, with no idea how they got there. The clinic would like a word.`, 'I saw you lying on the lawn yesterday. I thought it was a nap.'] },
};
const QUIET = [['NOTHING HAPPENED', 'The Courier sent three people to look for news yesterday. One of them found a glove.', 'Quiet day yesterday. I read that somebody found a glove.'], ['LADDER RETURNED', 'The hardware store has its ladder back. It does not wish to say where the ladder had been.', 'They found the ladder! Front page!'], ['CLOUD LOOKED LIKE TRACTOR', 'Several people saw it. One of them had a camera and did not think of it.', 'I saw that cloud, too. It was clearly a tractor.'], ['MACHINE FOUR EATS AGAIN', 'Another sock has been lost at the laundry. That makes three hundred and one.', 'I lost a sock to that machine once. A good one.']];
const FIRST = ['NEW FACE ON THE STREET', 'Somebody new was seen in town this morning, looking around as if they had just appeared there. They seem friendly. The Courier will keep an eye on them.', 'You are the new face from the paper! Hello.'];
const AD = ['Lost: one glove, left. Found: one glove, left. Please talk to each other.', 'Piano lessons. Bring your own patience.', 'For sale: ladder, hardly returned.', 'To whoever keeps moving my mailbox: it was fine where it was.'];

export class Paper {
  constructor(W) {
    W.town.name ||= TOWN.name; this.W = W; this.day = {}; this.no = 0; this.ed = null; this.t = 0; this.since = 0; this.best = 0; this.pic = null; this.shot = -1e9; this.lots = new Map(); this.ruins = new Set(); this.heard = new Set();
    try { const q = JSON.parse(localStorage.getItem(SAVE) || '{}'); if (q.no > 0 && Array.isArray(q.ed?.news) && q.ed.news.length && q.ed.news.every(a => Array.isArray(a) && a.every(t => typeof t === 'string'))) { this.no = q.no | 0; this.ed = { ...q.ed, ads: (q.ed.ads || []).filter(a => typeof a === 'string'), pic: /^data:image\/jpeg;base64,/.test(q.ed.pic) ? q.ed.pic : null }; } } catch { /* storage may be blocked */ }
    const L = W.log, push = L.push; L.push = (...a) => { for (const e of a) this.read(e); return push.apply(L, a); };
    const de = W.des, gone = de.gone.bind(de); de.gone = (e, how) => { gone(e, how); if (e.p?.sup === 'wall' && e.B?.L) this.wall(e.B.L); };
    const fu = W.fuel, wr = fu.wreck.bind(fu); fu.wreck = (v, fast) => { const was = v.wreck; wr(v, fast); if (!was) this.note('wreck'); };
    const F = W.favors, wrong = F.wrong.bind(F); F.wrong = (q, killed) => { const was = q.wrongDead; wrong(q, killed); if (killed && !was && !q.net) this.note('killed'); };
    if (!this.ed) this.print(true);
    const root = W.ui?.root; if (!root?.nodeType) return; const e = this.el = document.createElement('div'); e.className = 'courier'; e.hidden = true; e.onclick = () => this.close(); root.append(e);
  }
  get free() { const W = this.W; return W.play !== false && !W.story?.on && !W.flat?.on; }

  // ---------- what goes on during the day
  read(e) {
    const k = e?.[0]; if (k === 'creature') { if (e[1] === 'wormqueen') this.note('queen'); else if (BEAST[e[1]]) this.note('beast', e[1]); } else if (k === 'hunt') this.note('hunt', e[1]); else if (k === 'fell' || k === 'theft') this.note(k); else if (k === 'favor done') this.note('favor', e[1]); else if (k === 'bought') this.note('bought', e[1]); else if (k === 'cookout') { this.note('cookout'); if (this.day.cookout) this.day.cookout.n = e[1] || 1; } else if (k === 'ladder back') this.note('ladder'); else if (k === 'visitor') this.note('visitor'); else if (k === 'dial') this.note('dial'); else if (k === 'thief back') this.note('caught', PLACE[e[1]] || 'the ' + e[1]); else if (k === 'thief kept') this.note('kept', PLACE[e[1]] || 'the ' + e[1]); else if (k === 'lost') this.note('lost', e[1]); else if (k === 'realm' && !e[1]) this.note('realm');
    else if (k === 'slept' || k === 'hour' && e[1] === 'morning') this.morning = 1;
  }
  note(k, d) {
    if (!this.free) return; const q = this.day[k] ||= { n: 0, d: d || '' }; q.n++; if (d) q.d = d; const w = NEWS[k].w(q.n), t = this.W.t; if (w > this.best && t - this.shot > 40) { this.best = w; this.shot = t; this.of = k; this.W.delay.push([.7, () => { this.due = 1; }]); }
  }
  wall(L) { if (!this.free) return; let q = this.lots.get(L); if (!q) this.lots.set(L, q = { n: 0, all: L.B?.ps ? L.B.ps.filter(p => p.sup === 'wall').length : 1e9 }); q.n++; const k = q.n / q.all, to = k > .5 ? 2 : q.n > 5 ? 1 : 0; if (to <= (q.at || 0)) return; if (q.at === 1) { const h = this.day[q.own ? 'own' : 'hole']; if (h && !--h.n) delete this.day[q.own ? 'own' : 'hole']; } q.at = to; q.own = this.W.home?.lot === L; this.note(q.own ? 'own' : to === 2 ? 'razed' : 'hole', this.where(L)); }
  where(L) { const l = L.l, p = l.plan; if (l.kind === 'house') { const r = roadsAt(L.x, L.z)[0]?.r?.name; return r ? 'the house on ' + r.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/ (Ave|St|Rd|Ln|Dr|Ct)\.?$/, (m, k) => ' ' + { Ave: 'Avenue', St: 'Street', Rd: 'Road', Ln: 'Lane', Dr: 'Drive', Ct: 'Court' }[k]) : 'the house'; } return PLACE[p] || (/^[a-z]+$/.test(p || '') ? 'the ' + p : 'a building'); }
  // the picture, from the frame that was just drawn
  shoot(cv) { this.due = 0; if (!cv?.width || this.W.realm?.on) return; try { const w = 480, h = 270, c = document.createElement('canvas'); c.width = w; c.height = h; const k = max(w / cv.width, h / cv.height), g = c.getContext('2d'); g.drawImage(cv, (w - cv.width * k) / 2, (h - cv.height * k) / 2, cv.width * k, cv.height * k); this.pic = c; this.picOf = this.of; } catch { /* a page may forbid it */ } }
  // printed: grey, and made of dots
  dots(c) { const g = c.getContext('2d'), w = c.width, h = c.height, D = g.getImageData(0, 0, w, h), a = D.data, o = new Uint8ClampedArray(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, l = min(1, (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) / 255 * 1.15 + .04), u = (x + y) * 1.11, v = (x - y) * 1.11, d = .5 + .25 * (cos(u) + cos(v)), k = l + (d - .5) * .5 > .5 ? .9 : .16, q = k * .55 + l * .45; o[i] = 236 * q + 14; o[i + 1] = 228 * q + 13; o[i + 2] = 208 * q + 12; o[i + 3] = 255; } D.data.set(o); g.putImageData(D, 0, 0); return c.toDataURL('image/jpeg', .72); }

  // what was knocked down before the last edition is put up again, out of the player's sight
  mend() {
    const W = this.W, P = W.drive ? W.drive.pos : W.player.p, F = W.favors?.f; if (W.net?.on) return; for (const L of this.ruins) { if (L.thing || L.off) { this.ruins.delete(L); continue; } if (hypot(L.x - P.x, L.z - P.z) < 150 || F?.lot === L || W.fuel.fires.some(f => f.p && hypot(f.p.x - L.x, f.p.z - L.z) < L.r + 6)) continue;
      const D = W.des, near = p => hypot(p.x - L.x, p.z - L.z) < L.r + 4; for (let i = D.live.length - 1; i >= 0; i--) if (!D.live[i].thing && D.live[i].body && near(D.live[i].body.translation())) D.drop(i); D.bits = D.bits.filter(b => !near(b) || (W.prims.remove(b.h), false));
      W.stream.mend(L); W.signs.lot?.(L); this.ruins.delete(L); this.note('rebuilt', this.where(L)); }
  }

  // ---------- a new edition
  print(first) {
    if (!first) { this.mend(); for (const [L, q] of this.lots) if (q.at) this.ruins.add(L); }
    const W = this.W, L = Object.entries(this.day).map(([k, q]) => [NEWS[k].w(q.n), k, q]).sort((a, b) => b[0] - a[0]).slice(0, 4), news = first ? [FIRST] : L.map(([, k, q]) => NEWS[k].t(q.n, q.d)); const rest = QUIET.filter(q => !this.ed?.news.some(o => o[0] === q[0])).sort(() => random() - .5); while (news.length < 3) news.push(rest.pop());
    let pic = null; if (this.pic && this.picOf === L[0]?.[1]) try { pic = this.dots(this.pic); } catch { /* no picture then */ }
    this.ed = { news, ads: this.ads(), pic, sky: { clear: 'Fair', rain: 'Rain', snow: 'Snow', overcast: 'Clouds', storm: 'Storm' }[W.weather] || 'Fair' }; this.no++; this.day = {}; this.lots.clear(); this.best = 0; this.pic = null; this.since = 0; this.morning = 0; this.unread = 1; this.heard.clear(); this.keep(); if (!first) { W.log.push(['paper', this.no, news[0][0]]); }
  }
  // the small ads are true: houses for sale, who buys what, and what is out there
  ads() {
    const W = this.W, H = W.home, out = [], q = H?.sales?.filter(q => q.L !== H.lot); if (q?.length) { const h = pick(q.slice(0, H.lot ? 5 : 1)); out.push(`House for sale: ${h.name.replace(/^The/, 'the')}, $${H.cost(h)}. Look for the sign in the yard.`); }
    out.push(pick(['The diner pays best for fresh meat. Deer come to the edge of the woods.', 'The police station buys claws. No questions.', 'Workshop pays for scrap metal and wrenches.', 'The bookshop buys odd things from behind the arches. Ask quietly.', 'Thrift store buys hides, watches and old clothes.'])); out.push(pick(['Need a hand? Ask the new neighbor. They work for small money.', 'Help wanted, all over town. Just ask anybody on the street.', ...AD])); return out;
  }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify({ no: this.no, ed: this.ed })); } catch { /* storage may be blocked or full */ } }

  // ---------- on the path, in the boxes, and in the hand
  lay() {
    const W = this.W, a = W.town.spawn, x = a.x - sin(a.yaw) * 3 + cos(a.yaw) * .3, z = a.z - cos(a.yaw) * 3 - sin(a.yaw) * .3; this.rec = { x, y: W.ter.h(x, z), z, yaw: a.yaw + .5, i: 'courier' + this.no, no: this.no }; const b = (c, s, p) => ({ k: 'box', m: 'paper', c, s, p, snd: 'paper', hp: 6, b: .008, nocol: 1 });
    W.stream.prop(this.rec, { pieces: [b('#ddd8c8', [.36, .035, .2], [0, .055, 0]), b('#2c2a28', [.2, .003, .03], [-.03, .074, -.06]), b('#8f8b82', [.13, .003, .09], [-.09, .074, .025]), b('#b5b0a4', [.12, .003, .09], [.08, .074, .025])] }, 1);
  }
  away() { if (this.rec?.B) this.W.stream.unprop(this.rec); this.rec = null; }
  uses(c) {
    if (!this.free || this.W.realm?.on || !this.ed) return; const W = this.W, P = W.player.p, r = this.rec; if (r?.B && !r.B.dead && hypot(r.x - P.x, r.z - P.z) < 4) c({ x: r.x, y: r.y + .1, z: r.z }, 'Read the paper', () => this.open(), .4, -.2);
    for (const p of this.boxes ||= W.stream.props.filter(p => p.p.src?.k === 'newsbox')) if (!p.B?.dead && !p.dead && hypot(p.x - P.x, p.z - P.z) < 4) c({ x: p.x, y: p.y + .85, z: p.z }, 'Read the paper', () => this.open(), .45, -.3);
  }
  open() {
    const W = this.W, u = W.ui, E = this.ed, e = this.el; this.unread = 0; W.sfxRaw?.play('book_touch', {}); if (!e) return; const mk = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; }, sheet = mk('div', 'sheet'), top = mk('header'), main = mk('main'), side = mk('aside'), [a, ...more] = E.news;
    top.append(mk('h1', '', `The ${W.town.name || 'Town'} Courier`), mk('p', '', `No. ${this.no}`), mk('p', '', `Weather: ${E.sky}`), mk('p', '', 'Free, but be nice')); main.append(mk('h2', '', a[0])); if (E.pic) { const f = mk('figure'), i = mk('img'); i.src = E.pic; i.alt = ''; f.append(i, mk('figcaption', '', 'Photo sent in by a reader, who was shaking')); main.append(f); } main.append(mk('p', 'lead', a[1]));
    for (const m of more) { const x = mk('article'); x.append(mk('h3', '', m[0]), mk('p', '', m[1])); side.append(x); } const ad = mk('section'); ad.append(mk('h4', '', 'Small ads'), ...E.ads.map(t => mk('p', '', t))); sheet.append(top, main, side, ad, mk('footer', '', 'E to put it away')); e.replaceChildren(sheet); e.hidden = false; u.sheet = this; u.releaseAll(); u.root.classList.add('in-map');
  }
  close() { const u = this.W.ui; if (u.sheet !== this) return; u.sheet = null; this.el.hidden = true; u.root.classList.remove('in-map'); this.W.sfxRaw?.play('book_touch', {}); u.lock?.(); }

  // ---------- what people say about it: once each, until the next one is out
  gossip() { const L = (this.ed?.news || []).filter(a => a[2] && !this.heard.has(a[0])); if (!this.free || !L.length || random() < .35) return null; this.heard.add(L[0][0]); return L[0][2]; }
  chat() { const a = this.ed?.news[0]; return this.free && a && random() < .4 ? ['Did you read the paper?', a[2]] : null; }

  update(dt) {
    const W = this.W; if (this.free) this.since += dt; if ((this.t -= dt) > 0) return; this.t = .5; if (!this.free) { this.away(); return; }
    if (W.realm?.on) return;
    if (this.morning && this.since > SOON || this.since > WAIT && !W.clock?.on) { this.print(); W.ui.toast(W.home?.lot ? 'A new Courier is on your front path' : 'The new Courier is out. One is on the path where you started, and the blue boxes on Main Street have it, too', 5200); } this.morning = 0;
    const a = W.town.spawn, P = W.drive ? W.drive.pos : W.player.p, d = hypot(a.x - P.x, a.z - P.z), r = this.rec; if (r && (r.no !== this.no || d > 90 || hypot(r.x - a.x, r.z - a.z) > 4)) this.away(); if (!this.rec && d < 70) this.lay();
  }
}
export { NEWS };

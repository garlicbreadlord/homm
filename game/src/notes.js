// The player's notebook, on J: the eight people of the town and how one stands with each of them, and what there is to do that has
// not been done yet, with a word on how to begin. What is done is crossed out. It only looks things up; every line belongs to the part
// of the game that it is about.
//   W.notes = new Notes(W)   toggle()   people()   todo(): [{id, t, done, h, n}]   update(dt)
import { SPEC } from './maps/index.js';
import { NAMES, THINGS } from './lost.js';
import { TOTAL } from './home.js';
import { NEWS } from './paper.js';
const { min } = Math, SAVE = 'homm-notes-1', FEW = 8;
const STANDS = { ride: 'Got where they were going, thanks to you', bring: 'You found what they were out of', beast: 'Sleeps better since you dealt with that thing', wreck: 'Likes the street better without that house', realm: 'You went to the other side for them', tree: 'Has no tree over the bedroom any more', pie: 'You drove their cooking across town', guard: 'You stood by them when it came', hurt: 'Keeps a hand on the door when you come' };

export class Notes {
  constructor(W) {
    this.W = W; this.t = 9; this.seen = new Set(); let s = null; try { s = JSON.parse(localStorage.getItem(SAVE)); } catch { /* storage may be blocked */ } this.flags = { ...(s?.flags && typeof s.flags === 'object' ? s.flags : {}) }; if (Array.isArray(s?.seen)) this.seen = new Set(s.seen); else this.fresh = 1;
    const L = W.log, push = L.push; L.push = (...a) => { for (const e of a) { const k = e?.[0] === 'dial' ? 'dial' : e?.[0] === 'creature' && e[1] === 'wormqueen' ? 'queen' : e?.[0] === 'thief caught' ? 'thief' : e?.[0] === 'law' && e[1] === 'broke' ? 'cell' : e?.[0] === 'company' && e[1] === 'won' ? 'company' : e?.[0] === 'film' && e[1] ? 'film' : null; if (k && this.free && !this.flags[k]) { this.flags[k] = 1; this.keep(); } } return push.apply(L, a); };
    const root = W.ui?.root; if (!root?.nodeType) return; const e = this.el = document.createElement('div'); e.className = 'courier'; e.hidden = true; e.onclick = () => this.close(); root.append(e);
  }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify({ flags: this.flags, seen: [...this.seen] })); } catch { /* storage may be blocked */ } }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on && !W.royale?.on; }

  // ---------- what it says
  people() {
    const W = this.W, who = W.favors?.save.who || {}, lost = W.lost; return NAMES.map((name, i) => { const s = lost?.save[name], what = THINGS[name][1], told = lost?.told.has(name); return { name, know: !!who[i] || !!s || !!told, t: s === 1 ? `You have ${what}. It belongs here` : who[i] === 'hurt' ? STANDS.hurt : s === 2 ? `Has ${what} back` : told ? `Misses ${what}` : STANDS[who[i]] || 'You have not helped each other yet' }; });
  }
  todo() {
    const W = this.W, H = W.home, F = W.favors, got = H?.save.got || {}, cash = W.store.cash, cheap = H?.sales.length ? min(...H.sales.map(q => q.price)) : 0, r = W.realm?.nearest(W.player.p.x, W.player.p.z)?.r, lost = W.lost?.n || 0, all = THINGS && NAMES.length, wall = H?.n || 0;
    return [
      { id: 'favor', t: 'Do somebody a favor', done: F?.save.n > 0, h: 'Walk up to anybody and press E' },
      { id: 'home', t: 'Have a house of your own', done: !!H?.lot, h: `They start at $${cheap}. You have $${cash}. Favors pay, shops buy what you find` },
      { id: 'hunt', t: 'Bring something home from the woods', done: !!(got.deer || got.rabbit || got.turkey || got.boar), h: 'Crouch, and do not make noise. The diner pays for fresh meat' },
      { id: 'fish', t: 'Catch a fish', done: W.fish?.save.n > 0, h: SPEC?.sea || SPEC?.ice ? W.fish?.where : 'A rod stands on every jetty. The lake is in the southwest' },
      ...(W.fish?.save.n > 2 ? [SPEC?.sea ? { id: 'walter', t: 'Meet the Harbormaster', done: !!W.fish.met, h: 'It has never paid for a berth. Off the end of the pier, for those who have caught a few others' } : SPEC?.ice ? { id: 'walter', t: 'Meet Grandmother', done: !!W.fish.met, h: 'Under the ice, for those who have caught a few others. She is larger than the hole' } : { id: 'walter', t: 'Meet Old Walter', done: !!W.fish.met, h: 'Older than the jetty. Far out in the lake, for those who have caught a few others' }] : []),
      ...(W.sled ? [{ id: 'sled', t: 'Be the fastest on the sled run', n: W.sled.standing, done: W.sled.best > 0 && W.sled.first, h: 'From the peak in the northeast down to the lodge. Go through the gates' }] : []),
      { id: 'paper', t: 'Get into the newspaper', done: W.paper?.no > 1, h: 'Do something worth writing about. A new one lies by the door every morning' },
      { id: 'realm', t: 'Walk into a black arch and come out again', done: !!got.realm, h: r ? `The nearest is the ${r.name}. Shadows hide you in there` : 'Shadows hide you in there' },
      { id: 'dial', t: 'Find out what the sundials are for', done: !!this.flags.dial, h: 'They stand on open ground, on the other side of the arches' },
      { id: 'lost', t: 'Find what everybody has lost', n: `${lost} of ${all}`, done: lost === all, h: 'Ask people if they have seen anything strange' },
      { id: 'dinner', t: 'Have people over for dinner', n: H?.lot ? `${W.cookout?.friends().length || 0} would come` : '', done: W.cookout?.save.n > 0, h: H?.lot ? 'The grill is in your front yard. Bring meat, and take a picture' : 'You need a house first, and people who like you' },
      ...(W.stone?.open ? [{ id: 'stone', t: 'Find the stone that Wren threw away', done: !!W.stone.got, h: 'South, in the woods around Turquoise Lagoon. You will not see it. Listen' }] : []),
      { id: 'ladder', t: 'Find out who has the ladder', done: !!W.ladder?.done, h: W.ladder?.hint || '' },
      { id: 'six', t: 'Do six favors', n: `${min(6, F?.save.n || 0)} of 6`, done: F?.save.n >= 6, h: 'People like that have been given a car' },
      { id: 'thief', t: 'Catch a thief', done: !!this.flags.thief, h: 'Now and then one runs out of a shop with the money' },
      { id: 'company', t: 'Stand side by side with a friend', done: !!this.flags.company, h: 'Ask somebody you have helped to come with you. They ride along, and they do not run from monsters' },
      { id: 'cell', t: 'Leave a cell without waiting', done: !!this.flags.cell, h: 'Officer Hale has two. He does not care about walls, only about people and tills' },
      { id: 'film', t: 'See yourself in a film', done: !!this.flags.film, h: 'The Roxy shows the news. First be in it' },
      { id: 'queen', t: 'See what lives under Dry Wash', done: !!this.flags.queen, h: 'It is large. Bring more than an axe' },
      { id: 'wall', t: 'Fill the wall at home', n: `${wall} of ${TOTAL}`, done: wall >= TOTAL, h: 'A present from everybody, and one of everything you meet out there' },
    ].filter(o => !SPEC || SPEC.todo.includes(o.id));
  }

  // ---------- opening it
  toggle() { const u = this.W.ui; if (u.sheet === this) this.close(); else if (this.free) this.open(); else u.toast('The notebook is for free play'); }
  open() {
    const W = this.W, u = W.ui, e = this.el; W.sfxRaw?.play('book_touch', {}); W.talk?.close(); if (!e) return; const mk = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
    const book = mk('div', 'notes'), left = mk('section'), right = mk('section'), ul = mk('ul'), dl = mk('dl'), T = this.todo(), open = T.filter(q => !q.done), done = T.filter(q => q.done);
    for (const q of open.slice(0, FEW)) { const li = mk('li'), h = mk('b', '', q.t); if (q.n) h.append(mk('i', '', q.n)); li.append(h, mk('span', '', q.h)); ul.append(li); } for (const q of done) { const li = mk('li', 'done'); li.append(mk('b', '', q.t)); ul.append(li); }
    const P = this.people(), known = P.filter(p => p.know), rest = P.filter(p => !p.know).map(p => p.name); for (const p of known) { const d = mk('div'); d.append(mk('dt', '', p.name), mk('dd', '', p.t)); dl.append(d); }
    if (rest.length) { const d = mk('div', 'new'); d.append(mk('dt', '', rest.length > 1 ? `${rest.slice(0, -1).join(', ')} and ${rest.at(-1)}` : rest[0]), mk('dd', '', known.length ? 'You have not helped each other yet' : 'You have not helped anybody yet. They are the ones on the sidewalk')); dl.append(d); }
    left.append(mk('h2', '', open.length ? 'Still to do' : 'All done'), ul); right.append(mk('h2', '', 'People'), dl); if (known.length < 6) this.photos(right, known.length < 3 ? 2 : 1); book.append(left, right, mk('footer', '', `$${W.store.cash} in your pocket. J to put this away`)); e.replaceChildren(book); e.hidden = false; u.sheet = this; u.releaseAll(); u.root.classList.add('in-map');
  }
  // the last things that were filmed, stuck in as photographs
  photos(to, n) {
    const L = (this.W.roxy?.reel || []).slice(-n).reverse(); if (!L.length) return; const row = document.createElement('div'); row.className = 'photos';
    for (const q of L) { const f = document.createElement('figure'), t = document.createElement('figcaption'); f.append(this.W.roxy.still(q)); t.textContent = NEWS[q.k].t(1, q.d)[0].toLowerCase().replace(/^./, c => c.toUpperCase()); f.append(t); row.append(f); } to.append(row);
  }
  close() { const u = this.W.ui; if (u.sheet !== this) return; u.sheet = null; this.el.hidden = true; u.root.classList.remove('in-map'); this.W.sfxRaw?.play('book_touch', {}); u.lock?.(); }
  // says so when something is crossed out, a while after the thing itself had its own words
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 2; if (!this.free) return; const n = this.todo().find(q => q.done && !this.seen.has(q.id)); if (this.fresh) { this.fresh = 0; for (const q of this.todo()) if (q.done) this.seen.add(q.id); this.keep(); return; }
    if (!n) return; this.seen.add(n.id); this.keep(); this.t = 8; const W = this.W; W.log.push(['crossed out', n.id]); W.delay.push([6.5, () => { if (this.free) { W.ui.toast(`Crossed out in your notebook: ${n.t.replace(/^./, c => c.toLowerCase())}. J opens it`, 5000); W.sfxRaw?.play('book_touch', { v: .7 }); } }]);
  }
}

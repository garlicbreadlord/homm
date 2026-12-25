// The ladder of the hardware store. Everybody has borrowed it from somebody, and each left a note beside the door that says who has it now. The
// clerk asks about it, the notes lead right across the map, and in the end it leans where nobody looked. After that it stands at the
// player's house, unless somebody has borrowed it.
//   W.ladder = new Ladder(W)   update(dt)   uses(c)   opts(q)   say(q, k)   save.at: 0 not asked, 1..NOTES.length notes, then WALL, HAND, HOME
import { SPEC } from './maps/index.js';
import * as THREE from 'three';
import { propPieces } from './world.js';
import { NAMES } from './lost.js';
const { hypot, sin, cos, min, PI, round } = Math, V3 = THREE.Vector3, SAVE = 'homm-ladder-1', PAY = 100;
// where the note is, what it says, and what the notebook says about it before it is read
const NOTES = [
  [/^library$/, 'Notice', 'We do not have the ladder.\n\nWe did have it. It was four weeks overdue, so we fined ourselves. Then the church asked for it. They wanted to be a little closer.\n\nThe Library\n\nP.S. If you are the person with the book about knots: please.', 'The library borrowed it in spring. They never give anything back, which is funny for a library'],
  [/^church$/, 'To whom it may concern', 'Peace be with you. The ladder is not.\n\nA farmer from the old barn out west took it. There was a cow on the roof. We did not ask how, and they did not look as if they wanted to talk about it.\n\nWe pray for the cow.', 'The church has it. They wanted to be a little closer'],
  [/^barn$/, 'LADDER', 'Cow is down.\n\nCow went up again.\n\nCow is down. Gave the ladder to the people from the motel before it gets ideas. The cow, I mean. They have a sign with a letter out.', 'A farmer out west has it. There was a cow on a roof'],
  [/^motel$/, 'Dear guest', 'The sign is repaired! It now says MOTEL again and not MOTE.\n\nThe ladder checked out on Tuesday. The school came for it, about forty footballs on the roof.\n\nIt was a quiet guest. It would be welcome back.', 'The motel took it, all the way in the east. Their sign had a letter out'],
  [/^school$/, 'From the principal\'s office', 'Forty-three footballs, two kites, one shoe, and a pupil from 1998 who says hello.\n\nThe ladder was returned to its owner last week. Nobody answered at the front, so our janitor leaned it on the wall behind the store.\n\nWe did leave a note. The wind took it. Hence this note.', 'The school wanted it for the footballs on its roof'],
];
const WALL = NOTES.length + 1, HAND = WALL + 1, HOME = HAND + 1, BACK = ['Back soon. It is only for the one bulb.', 'I had it here first. Well, third.', 'There is a cat. I will explain.', 'You were asleep, so I took that as a yes.', 'I borrowed the ladder. I also borrowed the note paper.'];

export class Ladder {
  constructor(W) { this.W = W; this.t = 0; this.rec = null; this.save = { at: 0 }; try { const s = JSON.parse(localStorage.getItem(SAVE) || '{}'); if (s.at >= 0 && s.at <= HOME) this.save.at = s.at | 0; } catch { /* storage may be blocked */ } }
  keep() { try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { /* storage may be blocked */ } }
  get free() { const W = this.W; return !SPEC && !W.story?.on && !W.flat?.on && !W.royale?.on && !W.net?.on && !W.realm?.on; }
  get done() { return this.save.at === HOME; }
  get hint() { const a = this.save.at; return !a ? 'The hardware store has lost one. Ask there' : a <= NOTES.length ? NOTES[a - 1][3] : a === WALL ? 'It leans on the wall behind the hardware store. All this time' : 'Tell them at the hardware store'; }
  lot(re) { const W = this.W, P = this.shop || { x: 0, z: 0 }; const L = W.stream.lots.filter(l => re.test(l.l.plan) && !l.thing); return re.test('barn') ? L.sort((a, b) => a.x - b.x)[0] : L.sort((a, b) => hypot(a.x - P.x, a.z - P.z) - hypot(b.x - P.x, b.z - P.z))[0]; }
  get shop() { return this.store ||= this.W.stream.lots.filter(l => l.l.plan === 'hardware' && !l.thing).sort((a, b) => hypot(a.x, a.z) - hypot(b.x, b.z))[0]; }
  // whose turn it is to have borrowed it, or null: every third edition of the paper
  get borrowed() { const n = this.W.paper?.no || 0; return n % 3 === 2 ? NAMES[(n * 5) % NAMES.length] : null; }

  // ---------- where the note or the ladder is now
  // [lot, side it is on, what]. Sides: 0 front, 1 back, 2 and 3 the two others
  now() { const a = this.save.at; if (!a || a === HAND) return null; if (a <= NOTES.length) return [this.lot(NOTES[a - 1][0]), [0], 'note']; if (a === WALL) return [this.shop, [1], 'ladder']; const L = this.W.home?.lot; return L ? [L, [2, 3, 1], this.borrowed ? 'note' : 'ladder'] : null; }
  // a piece of outer wall with nothing in front of it
  place(L, sides, what) {
    const W = this.W, B = L.B, e = L.l.e, o = new V3(), d = new V3(), tall = what === 'ladder', front = L.l.front || 0; for (const s of sides) {
      const [ax, len, mid] = s < 2 ? [0, (e.x1 - e.x0) / 2, s ? (e.x0 + e.x1) / 2 : front] : [1, (e.z1 - e.z0) / 2, (e.z0 + e.z1) / 2], sg = s === 0 || s === 2 ? 1 : -1, face = s === 0 ? e.z1 : s === 1 ? e.z0 : s === 2 ? e.x1 : e.x0;
      for (let k = 1; k < 44; k++) {
        const u = mid + (k % 2 ? 1 : -1) * ((s ? 0 : .9) + (k >> 1) * .2); if (Math.abs(u - (ax ? (e.z0 + e.z1) / 2 : (e.x0 + e.x1) / 2)) > len - .5) continue; let t0 = null, ok = 1; for (const [v, y] of tall ? [[-.3, 1], [.3, 1], [0, 1.6], [-.25, 2.2], [.25, 2.2]] : [[-.13, 1.42], [.13, 1.42], [-.13, 1.62], [.13, 1.62]]) {
          const loc = ax ? [face + sg * 2.4, y, u + v] : [u + v, y, face + sg * 2.4], a = B.world(loc), b = B.world(ax ? [face, y, u + v] : [u + v, y, face]); d.set(b.x - a.x, 0, b.z - a.z).normalize(); o.set(a.x, a.y, a.z); const h = W.phys.ray(o, d, tall ? 5 : 8, null); if (!h || h.e?.t !== 'piece' || h.e.B !== B || h.e.p.sup !== 'wall' || h.e.p.g || (t0 ??= h.t) - h.t > .08 || h.t - t0 > .08) { ok = 0; break; } }
        if (!ok) continue; const f = face + sg * (2.4 - t0), p = B.world(ax ? [f, 0, u] : [u, 0, f]), out = B.world(ax ? [f + sg, 0, u] : [u, 0, f + sg]), nx = out.x - p.x, nz = out.z - p.z, off = tall ? .4 : .012, x = p.x + nx * off, z = p.z + nz * off, g = W.ter.h(x, z); if (tall && W.phys.ray(new V3(x + nx * 1.2, g + .9, z + nz * 1.2), new V3(-nx, 0, -nz), 1.1, null)) continue;
        return { x, y: tall ? g : B.world([0, 1.52, 0]).y, z, yaw: Math.atan2(nx, nz) };
      }
    } return null;
  }
  put() {
    const W = this.W, n = this.now(); if (!n?.[0]) return; const [L, sides, what] = n, at = this.place(L, sides, what); this.miss = at ? 0 : (this.miss || 0) + 1; if (!at) { if (this.miss < 4) return; const e = L.l.e, s = sides[0] === 1 ? e.z0 - 1.4 : e.z1 + 2.2, p = L.B.world([(L.l.front || 0) + 1.2, 0, s]); Object.assign(at || (this.lay = {}), { x: p.x, z: p.z, y: W.ter.h(p.x, p.z) + (what === 'note' ? .9 : 0), yaw: L.yaw }); }
    const r = this.rec = { ...(at || this.lay), i: 'ladder' + this.key(), what, key: this.key(), L }, b = (c, s, p, m = 'paper') => ({ k: 'box', m, c, s, p, snd: 'paper', hp: 4, b: .001, nocol: 1 }); W.stream.prop(r, what === 'ladder' ? propPieces({ k: 'ladder' }, r.i) : { pieces: [b('#f2df7c', [.25, .32, .006], [0, 0, 0]), b('#a8322a', [.07, .025, .004], [0, .15, .005]), ...[.07, .03, -.01, -.05].map((y, i) => b('#4a4436', [i === 3 ? .1 : .17, .008, .002], [i === 3 ? -.035 : 0, y, .004]))] }, 1);
  }
  key() { return this.save.at + (this.save.at === HOME ? ':' + (this.borrowed || '') + (this.W.home?.lot?.x | 0) : ''); }
  away() { if (this.rec?.B) this.W.stream.unprop(this.rec); this.rec = null; this.miss = 0; }

  // ---------- the counter
  opts(q) { const a = this.save.at; return q.job?.L !== this.shop || !this.free ? [] : !a ? [['Did you lose a ladder?', 'ladder:ask']] : a === HAND ? [['I found your ladder', 'ladder:back']] : a < HAND ? [['Where was the ladder again?', 'ladder:ask']] : []; }
  say(q, k) {
    if (k !== 'ladder:ask' && k !== 'ladder:back') return false; const W = this.W, T = W.talk, a = this.save.at;
    if (k === 'ladder:ask') { T.tell(q, a ? this.hint + '.' : 'Lost? Lent! To the library, in spring. I have written to them. They wrote back that I should whisper. Whoever brings me that ladder gets a hundred dollars.', a ? 4500 : 8000); if (!a) this.step(1); T.open(q); return true; }
    if (a !== HAND) return true; T.close(); T.tell(q, 'Where was it? ... Behind the... No. No, I looked there. I looked there FIRST. Keep it, please. I would only lose it again.', 8000); this.step(HOME); W.store.cash += PAY; W.sfxRaw?.coins?.(); const F = W.favors; F.save.rep = min(10, F.save.rep + 2); F.keep(); W.log.push(['ladder back']);
    W.delay.push([2.5, () => W.ui.toast(`They gave you $${PAY}. ${W.home?.lot ? 'The ladder is at your house' : 'The ladder will be at your house, once you have one'}`, 6000)]); return true;
  }
  step(n) { const W = this.W; this.save.at = n; this.keep(); this.away(); const L = this.now()?.[0]; W.log.push(['ladder', n]); if (n < HAND && L && !(W.map.mark?.story)) W.map.mark = { x: L.x + sin(L.yaw) * (n === WALL ? L.l.e.z0 - 1 : L.l.e.z1 + 1), z: L.z + cos(L.yaw) * (n === WALL ? L.l.e.z0 - 1 : L.l.e.z1 + 1), ladder: 1 }; else if (W.map.mark?.ladder) W.map.mark = null; }
  // E on a note: it stays in the hand until the next E
  read(title, text, then) { const W = this.W, u = W.ui; W.sfxRaw?.play('book_touch', {}); if (!u.setPaper) { then?.(); return; } u.setPaper(title, text); u.sheet = this; this.then = then; u.releaseAll(); u.root?.classList?.add('in-map'); }
  close() { const W = this.W, u = W.ui; if (u.sheet !== this) return; u.sheet = null; u.setPaper(); u.root?.classList?.remove('in-map'); W.sfxRaw?.play('book_touch', {}); u.lock?.(); const f = this.then; this.then = null; f?.(); }
  uses(c) {
    const r = this.rec, W = this.W, a = this.save.at; if (!r?.B || r.B.dead?.[0] || !this.free) return; if (r.what === 'note') { c({ x: r.x, y: r.y, z: r.z }, 'Read the note', () => { if (a === HOME) this.read('Your ladder', `${pick(BACK, W.paper?.no)}\n\n${this.borrowed}`); else this.read(NOTES[a - 1][1], NOTES[a - 1][2], () => { this.step(a + 1); W.ui.toast(a === NOTES.length ? 'Behind the hardware store?' : 'Somebody drew a small map on the back. It is marked on yours', 5000); }); }, .4, -.4); return; }
    c({ x: r.x, y: r.y + 1.3, z: r.z }, a === WALL ? 'Take the ladder' : 'The ladder', () => { if (a === WALL) { W.sfxRaw?.play('pickup', {}); W.sfx.impact?.('metal', .4, { p: new V3(r.x, r.y + 1, r.z) }); this.step(HAND); W.ui.card('The ladder', 'It was behind the store. Go in and tell them', 5600); } else W.ui.toast('It is yours now, more or less. Everybody knows where to find it', 5000); }, .6, -.2);
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .6; const W = this.W, r = this.rec, P = W.drive ? W.drive.pos : W.player.p; if (!this.free) { this.away(); return; } if (r && (r.key !== this.key() || hypot(r.x - P.x, r.z - P.z) > 90 || r.L.B !== r.B0 && r.B0)) { this.away(); return; } if (r) return;
    const L = this.now()?.[0]; if (!L || hypot(L.x - P.x, L.z - P.z) > 60 || !L.B?.ready) return; W.stream.solid([{ x: L.x, y: L.y + 1, z: L.z, r: L.r + 2 }], 400); this.put(); if (this.rec) this.rec.B0 = L.B;
  }
}
const pick = (a, n = 0) => a[round(n) % a.length];

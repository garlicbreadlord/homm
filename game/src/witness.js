// People who are near enough to see it say something about what the player has just done: a house comes down, a monster lies in the street,
// somebody steps out of a black arch. It hears of these things from the newspaper (paper.js), which notes them down anyway, and looks around
// once a second for the rest: a tank, a friend at the player's side, a dish on the seat. Two neighbors may talk about it with each other.
//   W.witness = new Witness(W)   update(dt)   saw(kind)
const { hypot, random, atan2, min } = Math, NEAR = 26, GAP = 11;
// kind: [seconds until it may come up again, lines]. A list of lines is a talk between two people
const SAW = {
  beast: [25, ['I saw that. Nobody is going to believe me.', 'Thank you. I will be under my bed if anybody asks.', ['Is it dead?', 'Poke it.', 'You poke it.'], ['What was that?', 'Dinner, almost. Ours or theirs, I am not sure.'], 'Remind me never to make you angry.', 'You got it! What was it?']],
  razed: [40, ['That was a house. That was a whole house!', 'I walked past that every day. Now I will have to look at something else.', ['It is gone.', 'More light for the rest of us.'], ['Were they home?', 'They are at the lake. Please let them be at the lake.'], 'The hardware store is going to have a very good week.']],
  hole: [60, ['You know there is a door, right?', 'That is one way in.', ['There will be a draft tonight.', 'Draft? I can see their stove.'], 'I am sure there is a reason. I would like to hear it one day.']],
  own: [90, ['It is your wall, I suppose.', 'And I thought I did not like my wallpaper.', ['Is that not their own house?', 'Do not say anything.']]],
  wreck: [45, ['That one is not going to start again.', 'I liked that car.', ['Was that your car?', 'It was. Past tense.'], 'Is it supposed to burn like that?']],
  hunt: [60, ['Somebody is eating well tonight.', 'My grandmother had a recipe for that. She took it with her.']],
  fish: [45, ['I have stood there for nine years. I once caught a boot.', 'That one is almost as big as you will say it was.', 'What do you use? Worms? Not the big ones, I hope.']],
  theft: [60, ['I saw nothing. I see nothing every day.', 'They count that money, you know.', ['Did they just take that?', 'Look at the clouds. Look at the lovely clouds.']]],
  bought: [600, ['So that sign can finally come down. Welcome!', 'You bought it? With the noise in the attic and everything? Congratulations!']],
  arch: [90, ['You just came out of there. People do not come out of there.', 'You are white as paper. Sit down for a moment.', 'What is on the other side? No. Do not tell me.', ['Did they walk out of that thing?', 'Count their shadows. Quietly.']]],
  tank: [150, ['Is that a tank? That is a tank.', 'There is no parking for those.', ['Is there a parade?', 'If there is, let us stand on this side of it.'], 'I think I paid for one wheel of that.']],
  pal: [240, ['You look like trouble, all of you. The good kind.', 'Off somewhere? Bring me something back.', 'It is nice to see people walk together again.']],
  dish: [70, ['That smells wonderful. Is it for me? No. Of course not.', 'Both hands on the wheel! Think of the dish!', ['What is that smell?', 'Hope. And onions.']]]
};

export class Witness {
  constructor(W) {
    this.W = W; this.t = 3; this.next = 0; this.cool = {}; this.used = {};
    const P = W.paper, note = P.note.bind(P); P.note = (k, d) => { note(k, d); if (SAW[k]) this.saw(k, k === 'razed' ? 2.6 : 1.6); };
    const L = W.log, push = L.push; L.push = (...a) => { for (const e of a) if (e?.[0] === 'realm' && !e[1]) this.saw('arch', 2.4); return push.apply(L, a); };
  }
  get free() { const W = this.W; return W.play !== false && !W.story?.on && !W.flat?.on && !W.royale?.on && !W.realm?.on; }
  // who could have seen it, the nearest first
  near(scared) {
    const W = this.W, P = W.drive ? W.drive.pos : W.player.p, L = []; for (const q of W.people.list) { if (q.me || q.net || q.rag || q.hp <= 0 || q.gone || q.law || q.tail || q.guest || q.state === 'chat' || W.talk.q === q || !scared && q.fear > 0) continue; const d = hypot(q.x - P.x, q.z - P.z); if (d < NEAR && Math.abs(q.y - P.y) < 5) L.push([d, q]); } return L.sort((a, b) => a[0] - b[0]).map(l => l[1]);
  }
  saw(kind, after = .1) { const W = this.W; if (!this.free || (this.cool[kind] || 0) > W.t || this.wait) return; this.wait = 1; W.delay.push([after, () => { this.wait = 0; this.speak(kind); }]); }
  speak(kind) {
    const W = this.W, [gap, all] = SAW[kind]; if (!this.free || W.t < this.next || W.talk.q || W.talk.ch) return false; const [a, ...rest] = this.near(kind === 'beast'), b = a && rest.find(q => hypot(q.x - a.x, q.z - a.z) < 9); if (!a) return false;
    let L = all.filter(l => b || typeof l === 'string'), old = this.used[kind] ||= []; const fresh = L.filter(l => !old.includes(l)); if (fresh.length) L = fresh; else old.length = 0; const l = L[min(L.length - 1, random() * L.length | 0)]; old.push(l);
    this.cool[kind] = W.t + gap; const lines = [].concat(l); this.next = W.t + GAP + lines.length * 2; W.log.push(['witness', kind]);
    const say = i => { const q = i % 2 ? b : a, o = i % 2 ? a : b; if (!this.free || q.gone || q.rag || q.hp <= 0 || W.talk.q) return; W.talk.tell(q, lines[i]); if (/^(walk|stand|greet)$/.test(q.state) && !q.job) { const to = lines.length > 1 ? o : W.drive ? W.drive.pos : W.player.p; q.state = 'greet'; q.face = atan2(-(to.x - q.x), -(to.z - q.z)); } if (i + 1 < lines.length) W.delay.push([1.5 + lines[i].length * .045, () => say(i + 1)]); };
    say(0); return true;
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 1; if (!this.free) return; const W = this.W, v = W.drive; if (v?.kind === 'tank' || v?.tank) this.saw('tank'); else if (W.favors?.f?.kind === 'pie') this.saw('dish'); else if (W.pals?.list.length) this.saw('pal');
  }
}
export { SAW };

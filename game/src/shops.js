// The people who work in the shops: one behind each till while the player is near. They sell what their shop is for and buy
// what the player found, made or hunted, in the dollars that W.store.cash counts. A hand in the till is noticed, and
// forgotten a moment later.
//   W.shops = new Shops(W)   update(dt)   hello(q)   opts(q)   say(q, k)   n: how many are out (people.js makes room for them)
// Where they stand comes from the till: its drawer opens towards whoever works it. A place without a till has a use 'staff'.
import * as THREE from 'three';
import { WORTH } from './craft.js';
import { NAME } from './storage.js';
import { TRADE } from './oldtown.js';
const { hypot, atan2, max, min, round, random } = Math, V3 = THREE.Vector3, pick = a => a[random() * a.length | 0], cap = s => s.replace(/^./, c => c.toUpperCase());
// what one unit of a material is worth, and the few things that are worth more or less than what they are made of
const MAT = { wood: 2, cloth: 1, metal: 1, paper: .5, glass: 1, plastic: .5, food: 2, chem: 1, fire: 1, bone: 6, silk: 9, essence: 15 }, VAL = { meat: 5, fish: 5, antler: 12, hide: 6, feather: 1, watch: 14, glasses: 3, photo: 0, keys: 0, bandage: 0, battery: 0 };
const meal = (n, p, t) => ({ n, p, do: W => { W.player.hp = 1; W.sfxRaw.play('cloth', {}); return t; } }), it = (id, p, n) => ({ id, p, n }), gun = (g, n, p) => ({ g, n, p });
const COFFEE = { n: 'Coffee', p: 2, do: W => { W.player.swift = max(W.player.swift || 0, W.t + 60); return 'Strong stuff. You will want to run a little.'; } };
// hi: the first words. sell: what is on offer. buy: materials they pay for, k: how well. late: open at night
const FOOD = { food: 1 }, SHOPS = {
  grocery: { top: '#2f6f4a', late: 1, hi: ['Welcome to the market. The apples are good today.', 'Hello! Mind the crates.'], life: 'I stack the cans. People take the cans. I stack the cans.', sell: [it('apple', 1), it('milk', 3), it('eggs', 3), it('flour', 3), it('cheese', 4), it('matches', 1)], buy: FOOD },
  hardware: { top: '#7c5a34', hi: ['Need something to build with, or something to break with?', 'Morning. If it is not on the shelf, it is behind the shelf.'], life: 'I have sold nine ladders this year. Eight of them came back without their owners. Joking.', sell: [gun('axe', 'Axe', 18), gun('crowbar', 'Crowbar', 15), gun('hammer', 'Sledgehammer', 30), it('nails', 3), it('rope', 5), it('ammo_shotgun', 12), it('ammo_rifle', 15)], buy: { wood: 1, metal: 1, fire: 1 } },
  bakery: { top: '#e8dcc4', hi: ['Good timing, the pies just came out.', 'Hello, dear. Smell that?'], life: 'I get up at three so that you can have rolls at eight. You are welcome.', sell: [it('pie', 5), it('flour', 2), it('eggs', 3), it('butter', 2)], buy: FOOD },
  cafe: { top: '#4a3428', hi: ['What can I get you?', 'Hi there. Sit anywhere, or stand, I do not judge.'], life: 'I know what everybody drinks. I know nobody\'s name.', sell: [COFFEE, it('pie', 6), meal('Toasted sandwich', 5, 'There you go. You look better already.'), it('soda', 2)], buy: FOOD, k: 1.2 },
  diner: { top: '#b03028', late: 1, hi: ['Take a stool, hon. Kitchen is open.', 'Hey there. Hungry?'], life: 'Twenty years behind this counter. I have heard everything twice.', sell: [meal('Burger and fries', 6, 'Best in town. Also the only one in town.'), COFFEE, it('pie', 6), it('soda', 2)], buy: FOOD, k: 1.5 },
  bar: { top: '#26303a', late: 1, hi: ['Evening. It is always evening in here.', 'What will it be?'], life: 'People tell me their secrets. I charge extra to forget them.', sell: [it('beer', 3, 'Cold beer'), it('soda', 2), meal('Bowl of stew', 5, 'Do not ask what is in it. It works.'), it('lighter', 2), it('cards', 3)], buy: { food: 1.2, fire: 1 } },
  pharmacy: { top: '#e4e8e6', late: 1, hi: ['Hello. Is it for you, or for a friend?', 'Good day. What hurts?'], life: 'I count pills. Nobody interrupts me while I count. Eleven. No, twelve.', sell: [it('bandage', 6), it('pills', 4), it('soap', 2), it('cleaner', 3), it('battery', 4)], buy: { chem: 1.4, silk: 1 } },
  clinic: { top: '#a8c8d0', late: 1, hi: ['Take a seat. Are you bleeding on my floor?', 'Hello. The doctor is me.'], life: 'Broken arms, mostly. Lately also bites. I would like to know from what.', sell: [{ n: 'Get patched up', p: 8, do: W => { W.player.hp = 1; W.sfxRaw.play('cloth', {}); return 'Good as new. Try to stay that way.'; } }, it('bandage', 6), it('pills', 4)], buy: { chem: 1.2, silk: 1.2 } },
  gas: { top: '#a8281e', late: 1, hi: ['Pump two sticks. Kick it.', 'Hey. Just the gas?'], life: 'Cars come in, cars go out. Once a tank came in. I did not ask.', sell: [it('battery', 4), it('lighter', 2), it('soda', 2), it('tape', 3), it('ammo_pistol', 10)], buy: { fire: 1, chem: 1, metal: 1 } },
  books: { top: '#3f5a54', hi: ['Oh! A customer. Come in, come in.', 'Hello. No, we do not sell phone cards.'], life: 'I read under the counter. Between us, I also buy odd things. Things from behind the arches.', sell: [it('book', 6), it('notebook', 3), it('cards', 3), it('candle', 2)], buy: { paper: 2, essence: 1.4 } },
  thrift: { top: '#6a3f7a', hi: ['Everything here had a life before you.', 'Second chances, first prices.'], life: 'One day somebody will bring in a treasure. So far, lamps.', sell: [it('watch', 20), it('jeans', 6), it('shirt', 4), it('towel', 3), it('pan', 5), it('glasses', 4)], buy: { cloth: 1.5, glass: 1, plastic: 1, metal: .7, paper: .8, bone: 1, feather: 1, watch: 1 } },
  clothes: { top: '#2f3a4c', hi: ['Welcome. The mirror is at the back, and it is a kind one.', 'Hello! Tell me if you need another size.'], life: 'People come in for socks and leave as somebody else. I love this job.', sell: [it('socks', 1), it('shirt', 6), it('jeans', 9), it('shoes', 12), it('towel', 3)], buy: { cloth: 1.2 } },
  barber: { top: '#d0d4d8', hi: ['Next! That is you.', 'Just a trim? They all say just a trim.'], life: 'Nobody lies in a barber\'s chair. You would be amazed.', sell: [it('soap', 2), it('towel', 3), it('toothpaste', 2)], buy: { cloth: 1 } },
  laundry: { top: '#4a86a8', late: 1, hi: ['Machine four eats socks. You have been warned.', 'Hello. Colors left, whites right.'], life: 'I have three hundred single socks. Ask me anything.', sell: [it('socks', 1), it('soap', 2), it('cleaner', 3), it('towel', 3)], buy: { cloth: 1.3 } },
  workshop: { top: '#3a4a5c', hi: ['If it still drives, it is not broken enough.', 'Watch the oil.'], life: 'You should see what people do to their cars. I think some of them do it on purpose.', sell: [it('wrench', 4), gun('crowbar', 'Crowbar', 14), it('scrap', 2), it('tape', 3), it('battery', 4)], buy: { metal: 1.6, plastic: 1 } },
  police: { top: '#26344e', late: 1, hi: ['Afternoon. Staying out of trouble?', 'Can I help you?'], life: 'There is a bounty on whatever comes out of those arches. Bring me the claws. I pay, no questions.', sell: [it('ammo_pistol', 9), it('ammo_shotgun', 11), it('bandage', 6)], buy: { bone: 2 } },
  firestation: { top: '#7a2420', late: 1, hi: ['Hello! Nothing on fire? Then come in.', 'Hey. Stay clear of the van, it leaves without asking.'], life: 'We had three calls this week. Two were barbecues. The third was a cat, and it did not want to come down.', sell: [{ n: 'First aid', p: 3, do: W => { W.player.hp = 1; W.sfxRaw.play('cloth', {}); return 'All patched up. Go easy out there.'; } }, gun('axe', 'Fire axe', 16), it('bandage', 5), it('rope', 5)], buy: { fire: 2, cloth: 1 } },
  library: { top: '#6a5a48', hi: ['Welcome. Quietly, please.', 'Shh. Hello.'], life: 'There is one book nobody ever returns. I think it is the book.', sell: [{ id: 'book', p: 0, once: 1 }], buy: { paper: 2 } },
  bank: { top: '#2a2c34', hi: ['Good day. Do you have an account with us? No?', 'Welcome to the savings bank.'], life: 'I count other people\'s money. It is very calming.', sell: [] },
  postoffice: { top: '#3a5a86', hi: ['Next window. I am joking, there is one window.'], life: 'Half the letters are for houses that you knocked down.', sell: [it('letters', 1), it('tape', 3)], buy: { paper: 1 } },
  motel: { top: '#7a4a3a', late: 1, hi: ['Room or directions?'], life: 'Room six has a view. I will not say of what.', sell: [it('towel', 3), it('soap', 2)] },
  tavern_m: { top: '#6a4a2c', late: 1, hi: ['Sit, sit. The stew is hot.', 'Welcome to the Crooked Crown. Mind the step, it is crooked, too.'], life: 'The crown on the sign was straight once. Then came a wedding.', sell: [it('beer', 2, 'Mug of ale'), meal('Bowl of stew', 4, 'Do not ask what is in it. It works.'), it('cheese', 3), it('cards', 3)], buy: FOOD, k: 1.5 },
  th_bake: { top: '#e8dcc4', hi: ['Good timing, the loaves just came out.', 'Hello, dear. Smell that?'], life: 'I am up before the rooster. He resents it.', sell: [it('pie', 4), it('flour', 2), it('eggs', 2), it('butter', 2)], buy: FOOD },
  smithy_m: { top: '#4a3a2c', hi: ['Mind the sparks.', 'Speak up! The hammer took my left ear.'], life: 'Horseshoes, mostly. Everybody wants a sword. Nobody wants to pay for a sword.', sell: [gun('axe', 'Axe', 14), gun('hammer', 'Sledgehammer', 24), it('nails', 2), it('scrap', 2)], buy: { metal: 1.8, bone: 1 } },
  ma_tea: { top: '#3f5a3a', late: 1, hi: ['Come in, come in. The water is just right.', 'Welcome. Shoes off, sorrows too.'], life: 'There are eleven ways to pour tea. I use the twelfth.', sell: [meal('Bowl of tea', 1, 'Slowly. It has waited for you, now you wait for it.'), meal('Rice dumplings', 3, 'Three on a stick. Pink, white and green. In that order, please.'), it('eggs', 2)], buy: FOOD, k: 1.3 },
  ma_inn: { top: '#7a2a22', late: 1, hi: ['Welcome to the Crane. The bath is hot.', 'A guest! Mind the low beam. Everybody finds it once.'], life: 'We have eleven rooms and one crane. He does not pay.', sell: [meal('Noodle soup', 4, 'You may slurp. It is a compliment.'), meal('Night on a soft mat', 6, 'You slept like a stone in a river.'), it('towel', 2), it('candle', 2)], buy: FOOD, k: 1.5 },
  ma_sake: { top: '#2f4468', late: 1, hi: ['One cup, or one barrel?', 'Welcome. This one is from the snow year.'], life: 'Rice, water and patience. I run out of patience first.', sell: [it('beer', 2, 'Cup of sake'), it('cards', 3), it('matches', 1)], buy: { food: 1.4 } },
  ma_smith: { top: '#4a3a2c', hi: ['Mind the sparks.', 'Quiet. The steel is listening.'], life: 'I fold it a thousand times. All right, ten. But I tell people a thousand.', sell: [gun('katana', 'Katana', 45), gun('star', 'Throwing stars', 15), gun('axe', 'Axe', 14), it('nails', 2)], buy: { metal: 1.8, bone: 1 } },
  ma_silk: { top: '#6a4a78', hi: ['Clean hands? Then you may touch.', 'Welcome. The pink one is this week, the white one is forever.'], life: 'Ten thousand worms work for me. Not one has ever complained.', sell: [it('towel', 3), it('rope', 4), it('socks', 1)], buy: { cloth: 1.5, silk: 2 } },
  cinema: { top: '#7a2a2c', late: 1, hi: ['One for the matinee? Go right in, it is free.', 'It starts when you walk in. It is that kind of cinema.'], life: 'I have seen every ending four hundred times. Now we show the news. It has you in it, did you know?', sell: [it('soda', 2)] } };
// the shops on the ground floors of Harrow's houses, by trade; oldtown.js says which house has which
const HOUSE = {
  records: { top: '#6a2f3a', late: 1, hi: ['Side B is better. It always is.', 'Hey. Tell me what you hate, I will find what you love.'], life: 'I lend one record a week. I have not seen one again since spring.', sell: [it('cards', 3), it('battery', 4), it('soda', 2)], buy: { paper: 1, plastic: 1.2 } },
  clothes: SHOPS.clothes, pub: SHOPS.bar,
  pawn: { top: '#4a4230', late: 1, hi: ['Buying or selling? I like both.', 'Everything on the shelf has a sad story and a price.'], life: 'Three wedding rings this month. Two came from the same hand.', sell: [it('watch', 20), it('glasses', 4), it('cards', 3), gun('crowbar', 'Crowbar', 15), it('lighter', 2)], buy: { metal: 1.4, watch: 1, glass: 1, bone: 1 } },
  deli: { top: '#2f5a46', late: 1, hi: ['What can I make you?', 'Morning! The usual? You do not have a usual yet.'], life: 'The cat runs the shop. I only work here.', sell: [meal('Sandwich to go', 5, 'Extra pickles. Do not thank me.'), COFFEE, it('milk', 3), it('apple', 1), it('soda', 2), it('matches', 1)], buy: FOOD },
  noodle: { top: '#8a2a24', late: 1, hi: ['Sit. Eat. Talk later.', 'Hot, or very hot?'], life: 'My grandmother pulled noodles faster than I can count them. She still tells me.', sell: [meal('Bowl of noodles', 5, 'You may slurp. It is a compliment.'), meal('Dumplings', 4, 'Six of them. Careful, the first one bites back.'), it('soda', 2)], buy: FOOD, k: 1.4 },
  pizza: { top: '#a8302a', late: 1, hi: ['Slice or a whole one?', 'Two minutes. Best two minutes of your day.'], life: 'Fold it. If you use a fork, I will see it, and I will say something.', sell: [meal('A slice', 3, 'Fold it. There you go.'), meal('A whole one', 8, 'For you alone? No questions.'), it('soda', 2)], buy: FOOD, k: 1.4 } };
for (const k in TRADE) SHOPS[k] = HOUSE[TRADE[k]];
// What a shop somewhere sells is never worth more than half of what it costs there, or one could buy and sell for ever
const CAP = {}; for (const S of Object.values(SHOPS)) for (const g of S.sell) if (g.id && g.p) CAP[g.id] = min(CAP[g.id] ?? 1e9, g.p / 2);
const DRESS = { clothes: ['I would like to try something on', 'clothes'], thrift: ['I would like to try something on', 'clothes'], barber: ['A haircut, please', 'barber'] };
// what they wear for it: an apron in this colour over a pale shirt, or a uniform
const APRON = { grocery: '#2f6f4a', hardware: '#7c5a34', bakery: '#e8dcc4', cafe: '#4a3428', diner: '#b03028', bar: '#1f2226', barber: '#26303a', workshop: '#5a4a34', tavern_m: '#5a4028', th_bake: '#e8dcc4', smithy_m: '#3e2f24' }, UNIFORM = { police: 'police', firestation: 'fire' };
for (const k in TRADE) { if (TRADE[k] === 'clothes') DRESS[k] = DRESS.clothes; else if (/deli|noodle|pizza|pub/.test(TRADE[k])) APRON[k] = { deli: '#2f5a46', noodle: '#7a2a24', pizza: '#e9e3d4', pub: '#1f2226' }[TRADE[k]]; }
const wear = k => /^ma_/.test(k) ? { costume: 'kimono', hat: false, top: SHOPS[k].top } : APRON[k] ? { work: 'apron', outer: APRON[k], top: pick(['#e9e6de', '#b9d0d8', '#8a8f94', '#c9b48a', '#5f7fa3']) } : UNIFORM[k] ? { work: UNIFORM[k] } : { top: SHOPS[k].top };
const NEAR = 30, FAR = 42, THEFT = ['Hey! Hands out of my register!', 'I saw that! Put it back!'];
// where one can change: what one says for it, and the mode of wardrobe.js
const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export class Shops {
  static ALL = SHOPS;
  constructor(W) {
    this.W = W; this.out = new Map(); this.shut = new Map(); this.t = 0; this.n = 0;
    const S = W.store, tg = S.toggle.bind(S); S.toggle = (B, a) => { tg(B, a); if (a.kd === 'till' && B.sto?.get(a.k)?.to) this.theft(B); };
  }
  get most() { const q = this.W.q; return q.low || q.lite ? 2 : 4; }
  open(S) { return S.late || !/night/.test(this.W.time); }
  // where whoever works here stands, and which way they look: {x, y, z, yaw}
  spot(B) {
    const W = this.W;
    for (const u of B.uses) {
      if (u.dead || u.t !== 'register' && u.t !== 'staff') continue; let dx, dz, r = 0, y = u.wp.y - 1; if (u.t === 'register') { const f = B.ps.find(p => p.sk && p.st === 'till' && p.grp === u.grp); if (!f) continue; const w = B.world(f.p), l = hypot(w.x - u.wp.x, w.z - u.wp.z) || 1; dx = (w.x - u.wp.x) / l; dz = (w.z - u.wp.z) / l; r = .6; y = u.wp.y - 1.165;
        // beside the register, towards the middle of the counter. A counter against a wall is worked from the room, back to it
        const c = B.world(B.ps.find(p => p.grp === u.grp).p), sx = c.x - u.wp.x, sz = c.z - u.wp.z, a = sx * dx + sz * dz, ex = sx - dx * a, ez = sz - dz * a, e = hypot(ex, ez), k = e > .05 && W.phys.ray(new V3(u.wp.x + dx * r + ex * min(.42, e) / e, y + 1, u.wp.z + dz * r + ez * min(.42, e) / e), new V3(0, -1, 0), .9) == null ? min(.42, e) / e : 0; // not onto the chair
        const w0 = W.phys.ray(new V3(u.wp.x - dx * .1, y + 1.7, u.wp.z - dz * .1), new V3(-dx, 0, -dz), 1.1); return { x: u.wp.x + dx * r + ex * k, y, z: u.wp.z + dz * r + ez * k, yaw: atan2(dx, dz) + (w0?.e?.t === 'piece' ? Math.PI : 0), u }; } else { const f = B.world([0, 0, 1]); dx = B.x - f.x; dz = B.z - f.z; }
      return { x: u.wp.x + dx * r, y, z: u.wp.z + dz * r, yaw: atan2(dx, dz), u };
    } return null;
  }
  update(dt) {
    const W = this.W; for (const o of this.out.values()) this.tend(o, dt); if ((this.t -= dt) > 0) return; this.t = .5;
    const P = W.drive ? W.drive.pos : W.player.p, off = W.story?.on || W.realm?.on || !W.people?.on || W.people.max === 0;
    for (const [L, o] of this.out) { const q = o.q, d = hypot(L.x - P.x, L.z - P.z); if (q.hp <= 0) { this.shut.set(L, W.t + 300); this.out.delete(L); q.mine = false; } else if (q.gone) this.out.delete(L); else if (off || L.B !== o.B || o.B.inner !== 2 || d > FAR || !this.open(o.S) || o.u.dead && !q.rag && d > 14) { W.people.remove(q); this.out.delete(L); } }
    if (!off) {
      const near = []; for (const B of W.near || []) { const L = B.L, S = L && SHOPS[L.l.plan]; if (!S || B.inner !== 2 || this.out.has(L) || (this.shut.get(L) || 0) > W.t || !this.open(S)) continue; const d = hypot(L.x - P.x, L.z - P.z); if (d < NEAR) near.push([d, L, B, S]); }
      near.sort((a, b) => a[0] - b[0]); for (const [d, L, B, S] of near.slice(0, 1)) {
        if (this.out.size >= this.most) { // the nearest shops have somebody, not the first ones
          let w = null, wd = d + 6; for (const [K, o] of this.out) { const e = hypot(K.x - P.x, K.z - P.z); if (e > wd && W.talk.q !== o.q && !o.q.rag) { wd = e; w = K; } } if (!w) break; W.people.remove(this.out.get(w).q); this.out.delete(w); }
        const s = this.spot(B); if (!s) { this.shut.set(L, W.t + 60); continue; } this.hire(L, B, S, s); }
    }
    this.n = this.out.size;
  }
  hire(L, B, S, s) {
    const W = this.W, h = hash(L.i), q = W.people.spawn(s.x, s.z, { still: 1, y: s.y, yaw: s.yaw, ...wear(L.l.plan), who: h % 9, sex: h & 8 ? 'woman' : 'man' }); if (!q) return; const o = { q, B, S, L, u: s.u, s }; Object.assign(q, { y0: s.y, y: s.y, fy: s.y, brave: 1, job: o, asked: 1, met: 1, gf: () => s.y }); W.people.place(q); this.out.set(L, o); return q;
  }
  // back to the till after a shove, and no peeping over the counter while it is loud
  tend(o, dt) {
    const q = o.q, s = o.s; if (q.gone || q.rag || q.hp <= 0 || q.fear > 0 || q.duck > 0) return; const dx = s.x - q.x, dz = s.z - q.z, d = hypot(dx, dz); if (d > .06 && q.state === 'stand') { const k = min(1, dt * .9 / d); q.x += dx * k; q.z += dz * k; }
    if (q.state === 'stand' && d < .1) q.yaw += Math.atan2(Math.sin(s.yaw - q.yaw), Math.cos(s.yaw - q.yaw)) * min(1, dt * 3);
  }
  theft(B) {
    const W = this.W; for (const o of this.out.values()) { const q = o.q; if (o.B !== B || q.hp <= 0 || q.rag || q.gone) continue; o.till = 1; q.wronged = 0; W.favors?.wrong(q); o.till = 0; W.talk.close(); W.talk.tell(q, pick(THEFT)); q.state = 'greet'; q.face = atan2(-(W.player.p.x - q.x), -(W.player.p.z - q.z)); q.greet = 3; W.log.push(['theft']); }
  }

  // ---------- talking, called by talk.js
  price(g) { return g.p && max(1, round(g.p)); }
  worth(S, id) { const w = WORTH[id], b = S.buy; if (!b) return 0; const v = VAL[id] ?? (w ? MAT[w[0]] * w[1] : 0); return min(CAP[id] ?? 1e9, v * (id in b ? b[id] : w && b[w[0]] || 0) * (S.k || 1)); }
  wares(S) { const W = this.W, f = W.favors?.f; return [...W.store.pocket].filter(([id]) => f?.item !== id).map(([id, n]) => [id, n, Math.floor(this.worth(S, id) * n)]).filter(l => l[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 7); }
  hello(q) {
    const W = this.W, T = W.talk, o = q.job; W.people.greet(q.ent(1)); T.tell(q, pick(o.S.hi), 3200); T.open(q);
  }
  opts(q) { const S = q.job.S, L = []; const D = DRESS[q.job.L.l.plan]; if (D) L.push([D[0], 'shop:' + D[1]]); if (S.sell.length) L.push(['What do you have?', 'shop:sell']); if (S.buy) L.push(['I have something to sell', 'shop:buy']); return [...L, ['How is work?', 'shop:life'], ['Seen anything strange lately?', 'odd'], ['How do I get to...', 'way'], ['Goodbye', 'bye']]; }
  show(q, list) { const T = this.W.talk; T.q = q; T.list = [...list, ['Something else', 'back']]; T.draw(); }
  menu(q) { this.show(q, q.job.S.sell.filter(g => !(g.once && q.job.had)).map(g => { const p = this.price(g); return [`${g.n || NAME(g.id)}, ${p ? '$' + p : 'free'}`, 'shop:get', g]; })); }
  wants(q) { const L = this.wares(q.job.S); this.show(q, L.map(([id, n, v]) => [`${NAME(id)}${n > 1 ? ' ×' + n : ''}, $${v}`, 'shop:give', id])); return L.length; }
  say(q, k, x) {
    if (!q.job || typeof k !== 'string' || !k.startsWith('shop:')) return false; const W = this.W, T = W.talk, S = q.job.S, st = W.store, tell = (t, ms) => T.tell(q, t, ms);
    if (k === 'shop:clothes' || k === 'shop:barber') { tell(pick(k === 'shop:barber' ? ['Sit down. Who are we today?', 'Have a seat. What will it be?'] : ['Try on what you like. The mirror does not lie.', 'Take your time. You pay for what you keep on.'])); W.fit?.open(k.slice(5)); return true; }
    if (k === 'shop:life') { tell(S.life, 4600); T.open(q); }
    if (k === 'shop:sell') { tell(`You have $${st.cash}.`, 5000); this.menu(q); }
    if (k === 'shop:buy') { const n = this.wants(q); tell(n ? 'Let me see. I can give you this much.' : `Nothing in your pockets for me. I pay for ${this.kinds(S)}.`, 4600); if (!n) T.open(q); }
    if (k === 'shop:get') {
      const p = this.price(x); if (st.cash < p) { tell(`That is $${p}. You are $${p - st.cash} short.`); return true; } st.cash -= p; W.sfx.play('register', { p: q.pos }); W.log.push(['buy', x.id || x.g || x.n, p]); if (x.once) q.job.had = 1;
      let t = pick(['Thank you. Come again.', 'There you go.', 'Good choice.']); if (x.do) t = x.do(W) || t; else if (x.g) W.craft.api.gun(x.g); else st.give(x.id); tell(t); this.menu(q);
    }
    if (k === 'shop:give') { const n = st.pocket.get(x) || 0, v = Math.floor(this.worth(S, x) * n); if (n && v) { st.add(x, -n); st.cash += v; W.sfx.play('register', { p: q.pos }); W.log.push(['sell', x, n, v]); tell(`$${v}. Pleasure doing business.`); st.list(4); } if (!this.wants(q)) T.open(q); }
    return true;
  }
  kinds(S) { const N = { bone: 'claws, antlers and bone', feather: 'feathers', chem: 'medicine and chemicals', fire: 'matches and lighters', essence: 'things from behind the arches', silk: 'silk', watch: 'watches' }, L = Object.keys(S.buy).filter(k => k !== 'watch').map(k => N[k] || k); return L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0]; }
}
export { SHOPS };

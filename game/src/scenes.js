// Life in the streets: small groups who do something together. A busker with listeners, drummers, a game of catch, people waiting for the bus,
// sellers behind their stalls, a painter, sword practice in the castle ward. Every map has places of its own (SITES); between them others are
// found along the walks, always the same ones. Only the groups nearest to the player are out, and whoever is frightened stops and runs.
//   W.scenes = new Scenes(W, scene, {adopt})   update(dt) in the fixed step, after the people   draw() every frame
//   n: how many people it has out   list: the places [{k, x, z, yaw, on, who: [person]}]   show(k, x, z, yaw) puts one there; the tests use it
// Who does what is in KIND: a role is {x, z, yaw, act, ...} seen from the middle of the group, -z is where the group looks.
import { Vector3 as V3, Quaternion as QT } from 'three';
import { MAP_ID, SPEC } from './maps/index.js';
import { TOWN, lotAt, roadsAt, waterD, bridgeAt } from './town.js';
import { HAND, HandRack } from './handprops.js';
import { GunRack } from './gunrack.js';
import { makeWeapon } from './weapons.js';
import { lay } from './holdgun.js';
import { CLOSED } from './acts.js';
import { propPieces } from './world.js';
const { hypot, sin, cos, atan2, min, max, abs, random, PI, floor, sqrt } = Math, R = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0], wrap = a => atan2(sin(a), cos(a)), UP = new V3(0, 1, 0), Y0 = new QT(), OLD = !!SPEC?.old, JP = SPEC?.era === 'japan', COLD = MAP_ID === 'snow';
const NEAR = 68, FAR = 88, CELL = 46;

// ------------------------------------------------------------------ music: [beat, note, loudness, beats it may ring] in one long round
const chords = (seq, pat, bass = 12) => { const o = []; seq.forEach((c, i) => { o.push([i * 4, c[0] - bass, .9], [i * 4 + 2, c[1] - bass, .6]); for (const [b, k, v] of pat) o.push([i * 4 + b, c[k % c.length] + (k >= c.length ? 12 : 0), v]); }); return o; };
const C = [60, 64, 67], G = [55, 59, 62, 67], Am = [57, 60, 64], F = [53, 57, 60, 65], Dm = [57, 62, 65], Em = [55, 59, 64], D = [57, 62, 66], A7 = [57, 61, 64], ROLL = [[.5, 1, .34], [1, 2, .42], [1.5, 1, .32], [2.5, 2, .36], [3, 3, .42], [3.5, 1, .32]], FOLK = [[1, 0, .3], [1.02, 1, .3], [1.04, 2, .34], [2.5, 1, .26], [2.52, 2, .28], [3, 0, .3], [3.02, 1, .32], [3.04, 2, .36], [3.5, 2, .2]];
const tune = (at, L, v = .62) => { let b = at; return L.map(([n, d]) => { const o = n ? [b, n, v] : null; b += d; return o; }).filter(Boolean); };
const TUNE = {
  porch: { bps: 1.75, beats: 64, inst: 'strum', notes: [...chords([C, Am, F, G, C, Em, F, G, Am, F, C, G, F, G, C, C], ROLL), ...tune(16, [[72, 1.5], [71, .5], [67, 2], [69, 1], [67, 1], [65, 1], [64, 1], [67, 3], [0, 1]]), ...tune(32, [[76, 1], [74, .5], [72, 1.5], [69, 1], [72, 1.5], [69, .5], [67, 2], [72, 1], [74, 1], [76, 2], [74, 3], [0, 1], [72, 1], [69, 1], [67, 2], [71, 1], [74, 1], [71, 2], [72, 4]])] },
  shanty: { bps: 2.1, beats: 64, inst: 'strum', notes: [...chords([Am, Am, G, G, Am, Am, Em, Am, C, G, Am, Em, F, G, Am, Am], FOLK), ...tune(0, [[69, 1], [69, .5], [71, .5], [72, 1], [69, 1], [72, 1], [71, 1], [69, 2], [67, 1], [67, .5], [69, .5], [71, 1], [67, 1], [71, 1], [69, 1], [67, 2], [69, 1], [69, .5], [71, .5], [72, 1], [74, 1], [76, 1], [74, 1], [72, 2], [71, 1], [67, 1], [64, 1], [67, 1], [69, 3], [0, 1]]), ...tune(32, [[76, 2], [76, 1], [74, 1], [71, 2], [67, 2], [72, 1], [71, 1], [69, 2], [71, 1], [67, 1], [64, 2], [65, 1], [69, 1], [72, 1], [69, 1], [71, 1], [74, 1], [71, 2], [69, 4]])] },
  lute: { bps: 2.5, beats: 48, inst: 'strum', notes: [...[62, 60, 62, 57, 62, 60, 57, 62].flatMap((r, i) => [[i * 6, r - 12, .85], [i * 6 + 3, r - 5, .6]]), ...tune(0, [[74, 2], [76, 1], [77, 1.5], [76, .5], [74, 1], [72, 2], [69, 1], [67, 2], [69, 1], [74, 2], [76, 1], [77, 1], [79, 1], [81, 1], [76, 3], [73, 3], [81, 2], [79, 1], [77, 1.5], [76, .5], [74, 1], [79, 2], [77, 1], [76, 2], [72, 1], [73, 1], [74, 1], [76, 1], [69, 2], [73, 1], [74, 6]], .7)] },
  jig: { bps: 3.1, beats: 48, inst: 'pipe', notes: tune(0, [[74, 1], [77, 1], [81, 1], [81, 2], [79, 1], [77, 1], [79, 1], [76, 1], [77, 2], [74, 1], [72, 1], [76, 1], [79, 1], [79, 2], [77, 1], [76, 1], [77, 1], [73, 1], [74, 3], [81, 2], [82, 1], [81, 1], [79, 1], [77, 1], [79, 2], [81, 1], [79, 1], [77, 1], [76, 1], [77, 1], [76, 1], [74, 1], [76, 1], [73, 1], [69, 1], [74, 3], [74, 2], [0, 1]], .8) },
  silk: { bps: 1.35, beats: 48, inst: 'silk', notes: [...tune(0, [[62, 2], [63, 1], [67, 1], [69, 2], [70, 1], [69, 1], [67, 1], [63, 1], [62, 2], [57, 2], [58, 1], [62, 1], [69, 1], [70, .5], [69, .5], [74, 2], [70, 1], [69, 1], [67, 1], [69, .5], [67, .5], [63, 2], [62, 2], [0, 2], [74, 1], [75, 1], [74, .5], [70, .5], [69, 1], [67, 1], [69, 1], [63, 1], [62, 3], [0, 2]], .85), ...[0, 8, 16, 24, 32, 40].map(b => [b, 50, .6])] },
  reed: { bps: .62, beats: 26, inst: 'pipe', notes: tune(0, [[69, 1.5], [70, .5], [69, 1], [67, 1], [63, 2], [62, 2], [0, 1], [62, .5], [63, .5], [67, 2], [69, 1], [74, 2], [70, 1], [69, 2], [0, 1], [67, 1], [63, 1], [62, 3], [0, 2]], .8) }
};
// drums: a bar of sixteenths each; X strong, x soft, o rim, . nothing
const BEAT = { taiko: { bps: 1.9, l: ['X...x.x.X.x.x.xx', 'X.x.X.x.XxxxX...', 'o.o.X...o.o.X.X.', 'X...X...XXX.....'], r: ['..x...x...x...x.', '..x...xX..x...xX', '..o...oo..o...o.', '..x...x....x.X.X'] }, hand: { bps: 1.85, l: ['X..x..X...x.X...', 'X..x..X.x...X.x.'], r: ['..o.o...o.o..oo.', '..o.o.o...o.oo.o'] }, dance: { bps: 2.5, l: ['X.....X.....', 'X.....X...x.'], r: ['..x.xx..x.xx', '..x.x...xxxx'], n: 12, div: 2 } };

// ------------------------------------------------------------------ who stands where
const ring = (n, r, from = -1, to = 1) => [...Array(n)].map((_, i) => { const a = from + (to - from) * (n > 1 ? i / (n - 1) : .5); return { x: sin(a) * r, z: -cos(a) * r, yaw: PI - a, i }; }); // in front of the middle, looking at it
const crowd = (n, r, from, to, acts) => ring(n, r, from, to).map((p, i) => ({ ...p, z: p.z - (i % 2) * .5, act: acts[i % acts.length], listen: 1 }));
const circle = (n, r, act, o = {}) => [...Array(n)].map((_, i) => { const a = i / n * 2 * PI + .3; return { x: sin(a) * r, z: cos(a) * r, yaw: a, act, ...o }; });
const CUP = JP ? 'teacup' : OLD ? 'mug' : 'cup', LISTEN = OLD ? ['stand', 'clap', 'lean', 'stand', 'clap'] : ['stand', 'clap', 'photo', 'lean', 'phone'], BROOM = OLD ? 'oldbroom' : 'broom';
const guitar = tool => ({ x: 0, z: 0, act: 'guitar', tool, lead: 1 }), box = OLD ? [['hat', 0, -.95, .3]] : [['case', .1, -1.05, H()]];
function H() { return PI / 2; }
export const KIND = {
  busker: { r: 3.4, tune: MAP_ID === 'harbor' ? 'shanty' : 'porch', who: () => [guitar('guitar'), ...crowd(4, 2.7, -.95, .95, LISTEN)], things: box, say: ['Any requests? I know four songs.', 'Thank you, thank you. That one was about a dog.', 'I play here every day. The acoustics are free.'] },
  minstrel: { r: 3.6, tune: 'lute', who: () => [guitar('lute'), { x: 1.1, z: .1, act: 'handdrum', drum: 'dance', side: 1 }, ...[-1, 1].map(s => ({ x: s * .75, z: -2.3, yaw: s * PI / 2, act: 'dance', v: 2 })), ...crowd(3, 3.6, -1.1, 1.1, ['clap', 'mug_', 'clap'])], things: [['handdrum', 1.1, -.36, 0], ...box], say: ['A song for a coin! A silence for two.', 'This one has eleven verses. The ninth is good.'] },
  piper: { r: 3.4, tune: 'jig', who: () => [{ x: 0, z: 0, act: 'flute', lead: 1 }, { x: -1.1, z: .1, act: 'handdrum', drum: 'dance', side: 1 }, ...[-1, 1].map(s => ({ x: s * .8, z: -2.3, yaw: s * PI / 2, act: 'dance', v: s > 0 ? 1 : 2 })), ...crowd(2, 3.5, -.8, .8, ['clap', 'cheer'])], things: [['handdrum', -1.1, -.36, 0], ['hat', .3, -.9, 0]], say: ['Dance, or I play the sad one!'] },
  shamisen: { r: 3.2, tune: 'silk', who: () => [guitar('shamisen'), ...crowd(3, 2.6, -.8, .8, ['stand', 'mug_', 'lean'])], things: [], say: ['Three strings. It is enough.', 'The song is older than the bridge.'] },
  reed: { r: 2, tune: 'reed', who: () => [{ x: 0, z: 0, act: 'flute', lead: 1 }], things: [], say: ['Listen to the pauses, too.'] },
  taiko: { r: 3.6, who: () => [-1, 0, 1].map(i => ({ x: i * 1.5, z: abs(i) * .5, act: 'drum', drum: 'taiko', big: .75, side: i, lead: !i, costume: 'kimono', hat: false })).concat(crowd(2, 4.0, -.6, .6, ['clap', 'stand'])), things: [-1, 0, 1].map(i => ['taiko', i * 1.5, abs(i) * .5 - .56, 0]), say: ['You feel it here. In the ribs.', 'We practice for the festival. The neighbors know.'] },
  drums: { r: 3.2, who: () => [{ x: -.6, z: 0, act: 'handdrum', drum: 'hand', lead: 1 }, { x: .6, z: 0, act: 'handdrum', drum: 'hand', side: 1 }, { x: 0, z: -2.1, yaw: PI, act: 'dance', v: 0 }, ...crowd(3, 3.6, -1, 1, ['clap', 'photo', 'dance'])], things: [['handdrum', -.6, -.36, 0], ['handdrum', .6, -.36, 0], ['hat', 0, -.8, 0]], say: ['Feel that? That is the pavement answering.'] },
  juggler: { r: 3, who: () => [{ x: 0, z: 0, act: 'juggle', lead: 1 }, ...crowd(3, 2.7, -.8, .8, ['clap', 'stand', OLD ? 'cheer' : 'photo'])], things: [['hat', .5, -.9, 0]], say: ['Do not talk to me now. Please.', 'The trick is a fourth ball. I do not have it.'] },
  sweeper: { r: 1.3, who: () => [{ x: 0, z: 0, act: 'sweep', tool: BROOM, lead: 1 }], things: [[JP ? 'petals' : 'leaves', -.55, -.9, 0]], say: JP ? ['They fall, I sweep. We have an understanding.'] : ['Every morning the same leaves. I recognise some.', 'Mind the pile. I am proud of the pile.'] },
  shovel: { r: 1.6, who: () => [{ x: 0, z: 0, act: 'shovel', lead: 1 }], things: [['snowheap', -1.5, -.9, .4]], say: ['It will all come down again tonight.', 'My back says spring.'] },
  painter: { r: 1.7, who: () => [{ x: 0, z: 0, act: 'paint', lead: 1 }, { x: .9, z: 1.05, yaw: .4, act: 'lean' }], things: [['easel', 0, -.86, 0]], say: ['The light changes every time I get it right.', 'It is the view. More or less. Mostly less.'] },
  catch: { r: 4.2, ball: JP ? 'temari' : OLD ? 'ball0' : 'football', who: () => [{ x: -3.4, z: 0, yaw: -PI / 2, act: 'toss' }, { x: 3.4, z: 0, yaw: PI / 2, act: 'toss' }], things: [], say: ['Go long!', 'I had it. The sun was in my eyes.'] },
  snowfight: { r: 4.4, snow: 1, who: () => [[-3.4, -.8], [-3.6, 1], [3.4, -.9], [3.6, .9]].map(([x, z]) => ({ x, z, yaw: x < 0 ? -PI / 2 : PI / 2, act: 'toss', tool: 'snowball' })), things: [['snowheap', -2.7, 0, 1.5], ['snowheap', 2.7, 0, 1.6]], say: ['You are on our side now. Or theirs. Throw something!'] },
  picture: { r: 2.4, who: () => [{ x: 0, z: 1.6, act: 'photo', lead: 1 }, { x: -.32, z: -1, yaw: PI + .1, act: 'pose' }, { x: .34, z: -1.05, yaw: PI - .1, act: 'cheer', slow: 1 }], things: [], say: ['One more. Somebody blinked.', 'Say cheese! No, with feeling.'] },
  coffee: { r: 1.3, who: () => circle(3 + (random() < .4), .82, 'drink', { tool: CUP, chat: 1 }), things: [], say: ['We were just saying.', 'You did not hear that from me.'] },
  warm: { r: 1.5, prop: OLD || JP ? 'brazier' : 'firebin', who: () => circle(3, .95, 'warm', { chat: 1 }), things: [], say: ['Come closer, there is room at the fire.', 'My hands are back! I missed them.'] },
  taichi: { r: 2.6, who: () => [{ x: 0, z: -1.5, yaw: 0, act: 'taichi', lead: 1 }, ...[[-1.3, .1], [0, .3], [1.3, .1], [-.7, 1.7], [.7, 1.7]].map(([x, z]) => ({ x, z, act: 'taichi' }))], things: [], say: ['Slower.', 'Breathe in. Now do it again, but slower.'] },
  tourists: { r: 1.8, who: () => [{ x: -.7, z: 0, act: 'photo', lead: 1 }, { x: .2, z: .3, act: 'photo' }, { x: 1, z: -.1, yaw: .5, act: 'phone' }], things: [], say: ['It looked bigger in the book.', 'Which way is the thing? The famous thing.'] },
  spar: { r: 3.4, arms: JP ? 'katana' : 'sword', who: () => [{ x: -.98, z: 0, yaw: -PI / 2, act: 'spar', lead: 1 }, { x: .98, z: 0, yaw: PI / 2, act: 'spar' }, ...crowd(3, 3, -.9, .9, ['clap', 'lean', 'cheer'])].map((p, i) => i < 2 ? { ...p, costume: JP ? 'samurai' : 'guard', hat: false } : p), things: [], say: ['Again! And keep the elbow in.', 'Blunt, both of them. Mostly.'] },
  archers: { r: 2.2, arms: 'bow', wide: 1, who: () => [{ x: -1.25, z: 0, act: 'shoot', lead: 1 }, { x: 1.25, z: 0, act: 'shoot' }].map(p => ({ ...p, costume: JP ? 'samurai' : 'guard', hat: false })), things: [], say: ['Do not stand over there.', 'I aim a little to the left of where I am bad.'] },
  chop: { r: 1.8, arms: 'axe', who: () => [{ x: 0, z: 0, act: 'chop', lead: 1 }], things: [], prop: 'chopblock', at: [0, -.95], say: ['Warms you twice, they say.'] },
  carriers: { r: 2.4, long: 11, tool: MAP_ID === 'harbor' ? 'fishbox' : OLD ? 'crate' : 'parcel', who: () => [{ x: 0, z: 0, act: 'carry', run: 0, lead: 1 }, { x: .6, z: 0, act: 'carry', run: 1 }], things: [], say: ['Heavy? No. Yes.', 'Two more after this. There are always two more.'] },
  fishers: { r: 1.4, who: () => [{ x: -.62, z: 0, act: 'fish', lead: 1 }, { x: .62, z: .1, act: 'fish' }], things: [], deck: 1, say: ['Shh.', 'They are down there. I can feel them laughing.', 'Nothing yet. It has been nothing since Tuesday.'] },
  stall: { r: 2, on: 'prop', who: () => [{ x: 0, z: -.85, yaw: PI, act: 'sell', lead: 1, chat: 1 }, { x: -.55, z: 2.0, yaw: 0, act: 'lean', buyer: 1 }, { x: .6, z: 2.15, yaw: .1, act: 'stand', buyer: 1, chat: 1 }].slice(0, random() < .3 ? 2 : 3), things: [], say: ['Fresh today! Yesterday too, but today more.', 'Look with your eyes, not with your hands.', 'For you, a special price. The usual one.'] },
  bus: { r: 1.6, on: 'prop', who: () => [{ x: -1.0, z: 1.05, yaw: PI, act: 'phone', lead: 1 }, { x: .15, z: 1.2, yaw: PI + .3, act: 'lean' }, { x: 1.1, z: 1.0, yaw: PI - .4, act: 'stand' }], things: [], say: ['It was due nine minutes ago.', 'If I light a cigarette it comes. I do not even smoke.'] },
  prayer: { r: 1.6, who: () => [{ x: -.55, z: 0, act: 'pray', lead: 1 }, { x: .5, z: .15, act: 'pray' }], things: [], say: ['...', 'Quietly, please.'] }
};
// what a map is known for, near the places where people pass; found spots between them get one of `any`
const Q = (k, x, z, yaw = 0) => [k, x, z, yaw];
const SITES = {
  town: { any: ['coffee', 'sweeper', 'busker', 'catch', 'coffee', 'picture', 'painter', 'juggler', 'tourists'], at: [Q('busker', 0, -22, PI), Q('catch', -28, -45), Q('taichi', 28, -58), Q('painter', -16, -66, .6), Q('coffee', 14, -30), Q('picture', 0, -36), Q('catch', -186, 288, 1.5), Q('busker', -178, 226, 2), Q('coffee', 74, 284), Q('catch', 100, 240)] },
  city: { any: ['coffee', 'busker', 'tourists', 'coffee', 'sweeper', 'juggler', 'drums', 'picture', 'carriers'], at: [Q('drums', 80, 28, 0), Q('busker', 56, 37, PI / 2), Q('taichi', 106, 48, 0), Q('tourists', 82, 47, 0), Q('juggler', 101, 36, -PI / 2), Q('coffee', 66, 24), Q('picture', 80, 58, PI), Q('catch', -113, 40, 1.5), Q('painter', -122, 10, PI / 2), Q('taichi', -110, -40, PI / 2), Q('busker', -112, -14, -PI / 2)] },
  snow: { any: ['coffee', 'shovel', 'warm', 'snowfight', 'coffee', 'shovel', 'picture'], at: [Q('warm', 6, 26), Q('snowfight', -8, 20), Q('busker', 14, 22, PI), Q('picture', 0, 14), Q('coffee', 22, 30)] },
  harbor: { any: ['coffee', 'carriers', 'busker', 'sweeper', 'tourists', 'painter'], at: [Q('fishers', -150, 175.6, PI), Q('fishers', -28, 175.6, PI), Q('fishers', -108, 175.6, PI), Q('busker', -70, 130, 0), Q('painter', -50, 134, PI), Q('carriers', -140, 130, PI / 2), Q('carriers', -72, 124, PI / 2), Q('coffee', -98, 128), Q('tourists', -84, 132, PI)] },
  medieval: { any: ['coffee', 'sweeper', 'chop', 'juggler', 'carriers', 'piper', 'coffee'], at: [Q('minstrel', -6, 48, 0), Q('juggler', 8, 46, 0), Q('piper', -20, 52, .8), Q('coffee', 4, 38), Q('spar', 38, -186, 0), Q('archers', 50, -183, PI), Q('carriers', 24, -176, 0), Q('warm', 31, -198), Q('coffee', 58, -190)] },
  japan: { any: ['coffee', 'sweeper', 'shamisen', 'coffee', 'carriers', 'reed', 'catch', 'chop'], at: [Q('taiko', 30, 90, 0), Q('shamisen', 22, 76, PI), Q('sweeper', 9, 120, 0), Q('spar', 38, -216, 0), Q('archers', 48.5, -215, PI), Q('prayer', -214, -50, 0), Q('sweeper', -206, -52, 0), Q('reed', -228, -58, -1), Q('prayer', 290, 45, -PI / 2), Q('painter', -10, 190, .6), Q('picture', 8, 184, 0)] }
}[MAP_ID] || { any: ['coffee'], at: [] };
const PROPS = { marketstall: 'stall', fishstall: 'stall', busstop: 'bus' };
// how much room big things take up; what is small is known to people.js
const BIG = { gazebo: 4.2, picnic: 1.7, statue: 1.9, well: 1.5, pillory: 1.8, oldcart: 2, haystack: 2, teaseat: 1.5, marketstall: 2, fishstall: 1.7, markethall: 9, bench: 1.1, planter: .9, netrack: 2.3, lobsterpots: 1.1, woodcrates: .9, stocks_logs: 1.9, townsign: 1.6, playset: 4, swing: 2.2, torii: .8, toro: .6, incense: 1.1, brazier: .7, archery: .9, busstop: 1.9, woodpile: 1.3, tent: 2, campfire: 1, hitchrail: 1.6, woodtrough: 1.1, cutpost: .5, nobori: .4, standard: .4, bikerack: 1.2, cafetable: 1.2 };
const hash = (a, b, c = 0) => { const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - floor(v); };

export class Scenes {
  constructor(W, scene, api) {
    this.W = W; this.rack = new GunRack(scene, { makeWeapon, ...api }); this.hands = new HandRack(scene, W.patch); this.t = .4; this.n = 0; this.fly = []; this.arrows = [];
    this.list = SITES.at.map(([k, x, z, yaw]) => ({ k, x0: x, z0: z, yaw0: yaw, sure: 1 }));
    for (const p of TOWN.streetProps) { const k = PROPS[p.k]; if (k) this.list.push({ k, x0: p.p[0], z0: p.p[2], y: p.p[1], yaw0: p.yaw, fixed: 1 }); }
    // along the walks: one place in every square of the map, unless a better one is close
    const best = new Map(); for (const a of W.people?.nav.N || []) { if (a.off || a.lot != null) continue; const i = floor(a.x / CELL), j = floor(a.z / CELL), h = hash(a.x, a.z) + (a.main ? .6 : 0), b = best.get(i + ',' + j); if (!b || b.h < h) best.set(i + ',' + j, { a, h, i, j }); }
    this.big = new Map(); for (const p of TOWN.streetProps) { const r = BIG[p.k] ?? (/^cov|barrier|pallet|crates|container|dumpster|rowboat/.test(p.k) ? 1.8 : (p.w || 0) > 1 ? p.w / 2 : 0); if (!r) continue; const x = p.p[0], z = p.p[2]; for (let i = floor((x - r - 1) / 8); i <= floor((x + r + 1) / 8); i++) for (let j = floor((z - r - 1) / 8); j <= floor((z + r + 1) / 8); j++) { const k = i + ',' + j; (this.big.get(k) || this.big.set(k, []).get(k)).push([x, z, r]); } }
    let last = ''; for (const { a, i, j } of best.values()) { if (MAP_ID === 'town' && max(abs(a.x), abs(a.z)) > (TOWN.size || 1600) / 2 - 60) continue; /* the railway */ if (![[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16], [11, 11], [-11, 11], [11, -11], [-11, -11]].some(([u, v]) => lotAt(a.x + u, a.z + v, 4))) continue; /* nobody plays for the trees */ if (this.list.some(s => hypot(s.x0 - a.x, s.z0 - a.z) < (s.fixed ? 16 : 34))) continue; let k = SITES.any[floor(hash(i, j, 3) * SITES.any.length)]; if (k === last) k = SITES.any[(SITES.any.indexOf(k) + 1) % SITES.any.length]; last = k; this.list.push({ k, x0: a.x, z0: a.z, yaw0: hash(i, j, 5) * 6.28, found: 1 }); }
  }
  get off() { const W = this.W, w = W.time; return !W.people?.on || W.people.max != null || W.story?.on || W.royale?.on || W.realm?.on || W.flat?.on || W.net?.on || W.weather === 'rain' || w === 'night'; }
  get most() { const q = this.W.q; return q.low || q.lite ? 5 : q.dim ? 11 : 22; }

  // ---------- where there is room
  free(x, z, y, m = .32) { const W = this.W; if (lotAt(x, z, m) || W.people.hitOb(x, z, m) || this.big.get(floor(x / 8) + ',' + floor(z / 8))?.some(o => hypot(o[0] - x, o[1] - z) < o[2] + .3) || waterD(x, z) < .6 && !bridgeAt(x, z, -.3)) return false; if (!OLD && roadsAt(x, z).some(o => o.e < .25)) return false; return y == null || abs(W.people.floor(x, z) - y) < .42; }
  fits(k, x, z, yaw) {
    const K = KIND[k], P = this.W.people, y = P.floor(x, z), c = cos(yaw), s = sin(yaw), ok = (u, v, m) => this.free(x + u * c + v * s, z - u * s + v * c, y, m); if (!ok(0, 0) || k === 'sweeper' && /grass|dirt|leaves/.test(P.under(x, z)) && !JP) return 0;
    for (const p of [...K.who(), ...(K.things || []).map(t => ({ x: t[1], z: t[2] }))]) if (!ok(p.x, p.z)) return 0; const L = K.long || (K.wide ? 13 : 0); for (let d = 2; d <= L; d += 1) if (!ok(0, -d, .5) || K.wide && !(ok(-1.2, -d) && ok(1.2, -d))) return 0;
    if (K.ball || K.snow) for (let d = -3; d <= 3; d += .75) if (!ok(d, 0)) return 0; if (K.wide) return 1;
    const a = new V3(x, y + 1, z), d = new V3(); for (const p of K.who()) { const u = p.x * c + p.z * s, v = -p.x * s + p.z * c, l = hypot(u, v); if (l < .3) continue; const h = this.W.phys.ray(a, d.set(u / l, 0, v / l), l + .2, null); if (h && h.e?.t !== 'person' && h.e?.t !== 'player') return 0; } return 1;
  }
  // the nearest spot with room for the group, near where it was meant to be
  place(S) {
    if (S.x != null) return S.x !== false; const K = KIND[S.k], P = this.W.people; S.tries = (S.tries || 0) + 1; if (S.fixed) { S.x = S.x0; S.z = S.z0; S.yaw = S.yaw0; return true; }
    if (K.deck) { const y = this.deck(S.x0, S.z0); if (y == null) return false; /* not built up yet, from this far */ S.x = S.x0; S.z = S.z0; S.yaw = S.yaw0; return true; }
    const far = S.found ? 7 : 13; for (let r = 0; r <= far; r += 1.1) for (let i = 0, n = r ? 5 + floor(r * 1.6) : 1; i < n; i++) { const a = i / n * 2 * PI + r, x = S.x0 + sin(a) * r, z = S.z0 + cos(a) * r; if (!this.free(x, z)) continue; for (const t of S.found ? [0, 1.57, 3.14, -1.57] : K.wide ? [0] : [0, .5, -.5, 1.57, -1.57, 3.14]) if (this.fits(S.k, x, z, S.yaw0 + t)) { S.x = x; S.z = z; S.yaw = S.yaw0 + t; return true; } }
    if (S.found && S.k !== 'coffee') { S.k = COLD && hash(S.x0, S.z0, 9) > .6 ? 'shovel' : 'coffee'; return false; } S.x = false; return false;
  }
  // the planks of a pier; the ground there is the bottom of the sea
  deck(x, z) { const W = this.W, y0 = W.ter.h(x, z), w = max(0, W.wet(x, y0 + .05, z) || 0), h = W.phys.ray(new V3(x, y0 + w + 4, z), new V3(0, -1, 0), w + 6, null); return h && h.e?.t !== 'person' && h.p.y > y0 + w + .1 ? h.p.y : null; }

  // ---------- coming and going
  open(S) {
    const W = this.W, M = W.people, K = KIND[S.k], c = cos(S.yaw), s = sin(S.yaw), Y = K.deck ? this.deck(S.x, S.z) : null; S.on = 1; S.who = []; S.clock = R(0, 20); S.beat = 0; S.i = 0; S.rest = R(0, 3); S.next = R(.5, 2); S.turn = 0; S.y = Y ?? M.floor(S.x, S.z); S.chat = 0; S.ends = null;
    for (const p of K.who()) {
      if (M.crowd.free.length < 6) break; const x = S.x + p.x * c + p.z * s, z = S.z - p.x * s + p.z * c; if (p.buyer && (lotAt(x, z, .3) || W.people.hitOb(x, z, .3))) continue; const y = Y != null ? this.deck(x, z) : null; if (Y != null && (y == null || abs(y - Y) > .3)) continue;
      const q = M.spawn(x, z, { still: 1, mine: 1, yaw: wrap(S.yaw + (p.yaw || 0)), ...(p.costume ? { costume: p.costume, hat: p.hat } : OLD && S.k !== 'warm' && p.act !== 'lean' ? { costume: JP ? 'kimono' : 'tunic' } : {}), ...(y != null ? { y } : {}), ...(K.arms || p.act === 'shovel' ? { sex: 'man' } : {}) }); if (!q) break;
      const act = p.act === 'mug_' ? 'drink' : p.act; q.act = { k: act, tool: p.tool || (act === 'drink' ? CUP : act === 'carry' ? K.tool : undefined), v: p.v, big: p.big, o: R(0, 6), t: R(0, 3), role: p }; q.scene = S; q.home_ = { x, z, yaw: q.yaw }; q.asked = 1; if (K.arms && p.act !== 'clap' && p.act !== 'lean' && p.act !== 'cheer') q.arms = { arm: 1, gun: K.arms, aim: 0, pitch: 0, sw: 0 };
      q.about = pick(K.say); if (y != null) Object.assign(q, { y0: y, y, fy: y, gf: () => y }); if (CLOSED.has(act) || q.act.tool && act !== 'carry') M.crowd.grip(q.slot, 1); M.place(q); S.who.push(q);
    }
    S.things = (K.things || []).map(([k, x, z, yaw]) => { const u = S.x + x * c + z * s, v = S.z - x * s + z * c; return { k, p: new V3(u, M.floor(u, v) - .01, v), r: new QT().setFromAxisAngle(UP, S.yaw + yaw) }; });
    if (K.prop && !S.rec) { const [px, pz] = K.at || [0, 0], u = S.x + px * c + pz * s, v = S.z - px * s + pz * c; S.rec = { x: u, y: M.floor(u, v) - .02, z: v, yaw: S.yaw, i: 'scene' + this.list.indexOf(S) }; } if (S.rec && !S.rec.B) W.stream.prop(S.rec, propPieces({ k: K.prop }, 'scene'), 1);
    if (K.wide && !S.marks) S.marks = [-1.25, 1.25].map((x, i) => { const u = S.x + x * c - 12 * s, v = S.z - x * s - 12 * c; return { rec: { x: u, y: M.floor(u, v) - .02, z: v, yaw: S.yaw, i: 'mark' + i + this.list.indexOf(S) } }; }); for (const m of S.marks || []) if (!m.rec.B) W.stream.prop(m.rec, propPieces({ k: 'archery' }, 'scene'), 1);
    if (K.ball) S.ball = { at: 0, u: 0, t: R(.5, 1.5), p: null };
  }
  close(S, gone) { const W = this.W; for (const q of S.who || []) this.free_(q, gone); S.who = []; S.on = 0; S.things = null; S.ball = null; for (const r of [S.rec, ...(S.marks || []).map(m => m.rec)]) if (r?.B && gone) W.stream.unprop(r); }
  // back to being anybody, or gone
  free_(q, gone) { if (q.scene) { q.act = null; q.arms = null; q.scene = null; if (q.held) q.held.length = 0; if (q.slot >= 0) this.W.people.crowd.grip(q.slot, 0); } if (q.gone) return; if (gone) { this.W.people.remove(q); return; } q.mine = false; q.still = 0; q.led = null; q.y0 = null; q.gf = null; if (q.state === 'stand' || q.state === 'led') { q.state = 'walk'; q.go(null); } else if (q.state === 'cower') q.state = 'run'; }

  update(dt) {
    const W = this.W; for (const S of this.list) if (S.on) this.play(S, dt); this.move(dt); if ((this.t -= dt) > 0) return; this.t = .35;
    const P = W.drive ? W.drive.pos : W.player.p, off = this.off, M = W.people, cam = W.cam.position; let n = 0;
    for (const S of this.list) { S.d = hypot((S.x || S.x0) - P.x, (S.z || S.z0) - P.z); if (!S.on) { if (S.rec?.B && S.d > FAR) W.stream.unprop(S.rec); continue; } if (off || S.d > FAR && !M.seen(S.x, S.z, cam) || S.d > 120) { this.close(S, 1); continue; } S.who = S.who.filter(q => !q.gone); n += S.who.length; } this.n = n; if (off || (W.weather !== 'clear' && MAP_ID !== 'snow' && random() < .5)) return;
    const fast = W.drive && hypot(W.drive.fs || 0) > 14; if (fast) return; const L = this.list.filter(S => !S.on && S.d < NEAR && S.x !== false && !((S.wait || 0) > W.t)).sort((a, b) => a.d - b.d), S = L[0]; if (!S) return;
    const need = KIND[S.k].who().length; if (n + need > this.most) { const o = this.list.filter(o => o.on && o.d > S.d + 16 && !M.seen(o.x, o.z, cam)).sort((a, b) => b.d - a.d)[0]; if (o) this.close(o, 1); else S.wait = W.t + 1.5; return; }
    if (!this.place(S)) { S.wait = W.t + 1; return; } if (this.first && hypot(S.x - P.x, S.z - P.z) < 40 && M.seen(S.x, S.z, cam) && !S.sure) { S.wait = W.t + 1; return; } if (hypot(S.x - P.x, S.z - P.z) < (S.fixed ? 2 : 3.5)) { S.wait = W.t + 1; return; }
    this.open(S); this.first ||= W.t > 6;
  }

  // ---------- while they are at it
  play(S, dt) {
    const W = this.W, K = KIND[S.k], who = S.who; if (!who.length) { this.close(S); S.wait = W.t + 60; return; }
    for (const q of who) if (q.gone || q.rag || q.hp <= 0 || q.fear > 0 || q.war?.foe || q.state === 'run' || q.state === 'cower' || q.state === 'crawl') { this.close(S); S.wait = W.t + 200; return; }
    for (const q of who) if (!q.led && q.state === 'stand') { const h = q.home_, dx = h.x - q.x, dz = h.z - q.z, d = hypot(dx, dz); if (d > .06) { const k = min(1, dt * .8 / d); q.x += dx * k; q.z += dz * k; } else q.yaw += wrap(h.yaw - q.yaw) * min(1, dt * 3); } /* back to the spot after a shove */
    S.clock += dt; const P = W.player.p, near = hypot(S.x - P.x, S.z - P.z), lead = who.find(q => q.act?.role.lead) || who[0];
    if (K.tune || who.some(q => q.act.role.drum)) this.music(S, K, dt, lead);
    // two or three in conversation: one speaks at a time, the others look there
    if (who.some(q => q.act.role.chat)) { if ((S.chat -= dt) < 0) { S.chat = R(2.2, 5); const L = who.filter(q => q.act.role.chat); S.talker = pick(L); } for (const q of who) { q.act.talk = q === S.talker && q.act.role.chat ? .8 : 0; if (S.k !== 'stall') q.act.at = q === S.talker ? S.other : S.talker; } if (S.talker) S.other = who.find(q => q !== S.talker); }
    if (K.ball) this.catch(S, dt); else if (K.snow) this.snow(S, dt, near); else if (S.k === 'spar') this.spar(S, dt); else if (S.k === 'archers') this.shoot(S, dt); else if (S.k === 'chop') this.chop(S, dt); else if (S.k === 'carriers') this.carry(S, dt);
    else if (S.k === 'fishers') for (const q of who) { const A = q.act; A.cast = (A.cast ?? R(5, 16)) - dt; if (A.cast < 0) { A.cast = R(9, 22); A.up = 1.6; } A.up = max(0, (A.up || 0) - dt); A.u = A.up > 0 ? sin(A.up / 1.6 * PI) : 0; if (A.up > 0 && A.up - dt <= .15 && !A.plop) { A.plop = 1; W.sfx.play('splash_s', { p: { x: q.x - sin(q.yaw) * 4, y: q.pos.y - 1.4, z: q.z - cos(q.yaw) * 4 }, v: .4 }); } if (A.up <= 0) A.plop = 0; }
    if ((S.k === 'sweeper' || S.k === 'shovel') && near < 24) { const A = lead.act; if (A.beat && !A.was) W.sfx.play(S.k === 'shovel' ? 'step_snow' : 'sweep', { p: lead.pos, v: S.k === 'shovel' ? .9 : 1 }); A.was = A.beat; if (A.fly && !A.flew) W.fx.dust(new V3(lead.x - cos(lead.yaw) * .9 - sin(lead.yaw) * .9, lead.y + .9, lead.z + sin(lead.yaw) * .9 - cos(lead.yaw) * .9), 5, .14, [.95, .97, 1], .7); A.flew = A.fly; }
    if (S.k === 'juggler') { S.next -= dt; if (S.next < 0) { S.next = R(9, 15); S.hands = 2.4; } this.applause(S, dt); }
    for (const q of who) if (q.act.role.listen) q.act.at = lead; else if (S.k === 'picture') q.act.at = q === lead ? who[1] : lead;
    for (const q of who) if (q.act.role.act === 'cheer' && q.act.role.slow) q.act.k = sin(S.clock * .5 + 1) > .2 ? 'cheer' : 'pose';
  }
  note(S, inst, m, v, delay, p) { const [base, n] = { strum: [40, 4], silk: [48, 3], pipe: [62, 3] }[inst], step = inst === 'pipe' ? 7 : 12, i = min(n - 1, max(0, Math.round((m - base) / step))); this.W.sfx.play(inst, { p, v, delay, variant: i, rate: 2 ** ((m - base - i * step) / 12), exact: true }); }
  music(S, K, dt, lead) {
    const T = TUNE[K.tune], drums = S.who.filter(q => q.act.role.drum), B = BEAT[drums[0]?.act.role.drum], bps = T?.bps || B.bps, hear = hypot(lead.x - this.W.cam.position.x, lead.z - this.W.cam.position.z) < 55, p = { x: lead.x, y: lead.pos.y + 1.1, z: lead.z };
    if (S.rest > 0) { S.rest -= dt; this.applause(S, dt); for (const q of S.who) if (/guitar|flute|drum|dance/.test(q.act.k) && q.act.role.act === q.act.k) q.act.k = 'stand'; return; }
    for (const q of S.who) if (/guitar|flute|drum|dance/.test(q.act.role.act)) q.act.k = q.act.role.act; const was = S.beat, b = S.beat += dt * bps, busy = lead.greet > 0; for (const q of S.who) q.act.bt = b;
    if (T) { const N = T.sorted ||= [...T.notes].sort((a, c) => a[0] - c[0]); while (S.i < N.length && N[S.i][0] < b + .1) { const [at, m, v] = N[S.i++]; if (hear && !busy) this.note(S, T.inst, m, v * R(.9, 1.05), max(0, (at - b) / bps), p); } }
    if (B) { const n = B.n || 16, div = B.div || 4; for (const q of drums) { const side = q.act.role.side || 0, a = b * div, i = floor(a), bar = floor(i / n), l = B.l[(bar + (S.k === 'taiko' ? 0 : side)) % B.l.length], r = B.r[(bar + (S.k === 'taiko' ? 0 : side)) % B.r.length], up = (s, off) => { let d = 9; for (let k = 0; k < 6; k++) if (s[(i + k) % n] !== '.') { d = k - (a - i) + (k ? 0 : 0); if (d >= 0) break; } return d < 0 ? 0 : min(1, d * .75) * (s[(i + max(0, Math.ceil(d))) % n] === 'X' ? 1 : .6); }; q.act.l = up(l); q.act.r = up(r); if (i !== q.act.i8) { q.act.i8 = i; if (hear && (S.k !== 'taiko' || !side)) for (const s of [l, r]) { const h = s[i % n]; if (h === '.') continue; const big = S.k === 'taiko'; this.W.sfx.play(h === 'o' ? big ? 'skin_rim' : 'skin_slap' : big ? 'skin_big' : 'skin_low', { p: { x: q.x, y: q.y + 1, z: q.z }, v: h === 'X' ? .95 : h === 'x' ? .5 : .55 }); } } } }
    if (b >= (T ? T.beats : 64)) { S.beat = 0; S.i = 0; S.rest = 7; S.hands = 4.6; for (const q of drums) q.act.i8 = -1; }
  }
  // those who listen clap for a while when it is over
  applause(S, dt) { const on = (S.hands = (S.hands || 0) - dt) > 0; for (const q of S.who) { const r = q.act.role; if (!r.listen) continue; q.act.k = on ? 'clap' : r.act === 'clap' ? 'stand' : r.act === 'mug_' ? 'drink' : r.act; q.act.bt = null; if (on) { q.act.sp ||= R(3.4, 4.4); q.act.t2 = (q.act.t2 || 0) + dt * q.act.sp; q.act.bt = q.act.t2; if (floor(q.act.t2) !== q.act.c8) { q.act.c8 = floor(q.act.t2); this.W.sfx.play('clap', { p: { x: q.x, y: q.y + 1.2, z: q.z }, v: R(.5, .9) }); } } } }

  // ---------- a ball, snow, blades, arrows
  hand(q, o = new V3()) { const c = cos(q.yaw), s = sin(q.yaw); return o.set(q.x + .1 * c - .62 * s, q.y + 1.62, q.z - .1 * s - .62 * c); }
  catch(S, dt) {
    const B = S.ball, a = S.who[B.at], b = S.who[1 - B.at], A = a?.act, G = b?.act; if (!a || !b) return; A.tool = G.tool = KIND[S.k].ball; a.act.at = b; b.act.at = a;
    if (B.p) { B.f += dt / B.d; G.g = min(1, B.f * 2.2); A.u = max(0, A.u - dt * 2.4); const f = min(1, B.f); B.p.lerpVectors(B.a, B.b, f); B.p.y += 4 * B.h * f * (1 - f); B.r += dt * 9; if (f >= 1) { B.p = null; B.at = 1 - B.at; B.t = R(.8, 2.2); G.has = 1; A.g = 0; A.u = 0; this.W.sfx.play('rustle', { p: b.pos, v: .6 }); } return; }
    A.has = 1; G.has = 0; A.g = max(0, (A.g || 0) - dt * 2); if ((B.t -= dt) > 0) { A.u = 0; return; } A.u = min(.9, (A.u || 0) + dt * 1.7); if (A.u >= .9) { A.has = 0; B.a = this.hand(a); B.b = this.hand(b); B.b.y -= .32; B.p = B.a.clone(); B.d = B.a.distanceTo(B.b) / 8.5; B.h = .55; B.f = 0; B.r = 0; this.W.sfx.play('swing_light', { p: a.pos, v: .35 }); }
  }
  snow(S, dt, near) {
    const W = this.W, P = W.player.p; for (const q of S.who) {
      const A = q.act; A.cd = (A.cd ?? R(.5, 3)) - dt; if (A.cd > 0) { A.u = max(0, (A.u || 0) - dt * 3); A.has = A.cd < 1; if (A.cd > .2) A.foe = null; continue; } const me = near < 11 && !W.drive; A.foe ||= me && random() < .22 ? 'me' : pick(S.who.filter(o => (o.home_.x - q.home_.x) ** 2 + (o.home_.z - q.home_.z) ** 2 > 16)); const f = A.foe; if (!f) { A.cd = 1; continue; } A.has = 1; const p = f === 'me' ? P : f; A.at = p; A.u = min(.9, (A.u || 0) + dt * 2); if (A.u < .9) continue;
      A.has = 0; A.cd = R(1.6, 4); const a = this.hand(q), b = new V3(p.x + R(-.35, .35), (f === 'me' ? P.y : f.y) + R(.9, 1.6), p.z + R(-.35, .35)); this.fly.push({ k: 'snowball', a, b, p: a.clone(), f: 0, d: a.distanceTo(b) / 11, h: .5, to: f }); W.sfx.play('swing_light', { p: q.pos, v: .4 }); }
  }
  move(dt) {
    const W = this.W; for (let i = this.fly.length; i--;) { const b = this.fly[i]; b.f += dt / b.d; const f = min(1, b.f); b.p.lerpVectors(b.a, b.b, f); b.p.y += 4 * b.h * f * (1 - f); if (f < 1) continue; this.fly.splice(i, 1); if (b.k === 'arrow') { W.sfx.play('arrow_hit', { p: b.b, v: .6 }); this.arrows.push(b); if (this.arrows.length > 10) this.arrows.shift(); continue; }
      W.fx.dust(b.b, W.q.low ? 5 : 12, .13, [.96, .98, 1], .6); W.sfx.play('step_snow', { p: b.b, v: 1.1 }); const q = b.to; if (q !== 'me' && !q.gone && q.act && random() < .5) { q.pose.fx -= .22; q.act.cd = max(q.act.cd || 0, .9); } }
  }
  spar(S, dt) {
    const [a, b] = S.who; if (!a?.arms || !b?.arms) return; a.act.at = b; b.act.at = a; for (const q of [a, b]) { q.arms.aim = 1; q.arms.sw = max(0, q.arms.sw - dt * .8); } if ((S.next -= dt) > 0) { if (S.hit != null && (S.hit -= dt) < 0) { S.hit = null; const p = new V3((a.x + b.x) / 2, a.y + 1.35, (a.z + b.z) / 2); this.W.sfx.play('sword_clang', { p, v: .75, rate: R(.9, 1.15) }); for (let i = 0; i < 5; i++) this.W.fx.p(p, { x: R(-1.6, 1.6), y: R(-.2, 1.9), z: R(-1.6, 1.6) }, { size: .014, grow: 0, life: R(.1, .25), col: [2.2, 1.5, .6], a: 1, k: 1 }); } return; }
    S.turn = 1 - S.turn; S.n8 = (S.n8 || 0) + 1; const q = S.turn ? a : b, o = S.turn ? b : a; q.arms.sw = .42; S.hit = .3; if (random() < .75) this.W.delay.push([.07, () => { if (o.arms && !o.gone) o.arms.sw = .42; }]); this.W.sfx.play('swing_light', { p: q.pos, v: .5 }); S.next = S.n8 % 5 === 0 ? R(2.2, 3.4) : R(.55, 1.1); if (S.n8 % 5 === 0) S.hands = 2.2;
  }
  shoot(S, dt) {
    S.who.forEach((q, i) => { const A = q.act, u = q.arms; if (!u) return; A.cd = (A.cd ?? 1 + i * 2.2) - dt; u.aim = A.cd < 1.6 && A.cd > -.5 ? 1 : 0; if (A.cd < 1.5 && !A.drew) { A.drew = 1; this.W.sfx.play('bow_draw', { p: q.pos, v: .5 }); } if (A.cd > -.1 || A.shot) { if (A.cd < -.6) { A.cd = R(4, 6.5); A.shot = A.drew = 0; } return; } A.shot = 1; const m = S.marks?.[i]?.rec; if (!m) return; const a = this.hand(q); a.y = q.y + 1.5; const r = sqrt(random()) * .42, w = R(0, 6.28), c = cos(S.yaw), s = sin(S.yaw), b = new V3(m.x + cos(w) * r * c + .12 * s, m.y + 1.2 + sin(w) * r, m.z - cos(w) * r * s + .12 * c); this.fly.push({ k: 'arrow', a, b, p: a.clone(), f: 0, d: a.distanceTo(b) / 42, h: .10 }); this.W.sfx.play('bow_shot', { p: q.pos, v: .7 }); });
  }
  chop(S, dt) { const q = S.who[0], u = q?.arms; if (!u) return; u.aim = 1; const was = u.sw; u.sw = max(0, u.sw - dt * .62); if (was > .17 && u.sw <= .17) { const s = sin(q.yaw), c = cos(q.yaw), p = new V3(q.x - s * .95, q.y + .55, q.z - c * .95); this.W.sfx.tool('axe', 'wood', { p, v: .9 }); this.W.fx.dust(p, 4, .05, [.72, .55, .36], .5); } if ((S.next -= dt) < 0) { S.next = R(1.8, 3.4); u.sw = .42; } }
  // to and fro between two piles, laden one way
  carry(S, dt) {
    S.who.forEach((q, i) => { const A = q.act, c = cos(S.yaw), s = sin(S.yaw), l = q.led || (q.led = {}), side = i ? .75 : -.45; A.leg ??= i; if (!(q.greet > 0)) { q.state = 'led'; } if (A.stay > 0) { A.stay -= dt; l.v = 0; if (A.stay < .5 && !A.done) { A.done = 1; A.k = A.leg ? 'carry' : 'stand'; this.W.sfx.play('carton', { p: q.pos, v: .7 }); } return; } const d = A.leg ? 10 : .4, x = S.x + side * c - d * s, z = S.z - side * s - d * c; l.x = x; l.z = z; l.yaw = null; l.v = A.k === 'carry' ? 1.05 : 1.35; if (hypot(q.x - x, q.z - z) < .4) { A.leg = 1 - A.leg; A.stay = 1.5; A.done = 0; l.v = 0; } });
  }

  // ---------- what they hold
  draw() {
    const H = this.hands, K = this.rack, t = Y0; H.begin(); K.begin();
    for (const S of this.list) { if (!S.on) continue; for (const o of S.things || []) H.put(o.k, o.p, o.r);
      for (const q of S.who) { if (q.gone || q.rag || q.slot < 0) continue; if (q.act && q.held?.length && (q.state === 'stand' || q.state === 'led')) for (const h of q.held) H.put(h.k, h.p, h.r, h.s); if (q.arms?.gun && q.vis !== false) { const g = (S.g ||= {})[q.id] ||= K.take(q.arms.gun); if (lay(q, g.group)) K.put(g); } }
      if (S.k === 'carriers') for (const [d, n] of [[0, 3], [10.9, 3]]) for (let i = 0; i < n; i++) { const c = cos(S.yaw), s = sin(S.yaw), u = -1.55 + (i % 2) * .52, x = S.x + u * c - d * s, z = S.z - u * s - d * c; H.put(KIND.carriers.tool, V1.set(x, this.W.people.floor(x, z) + .13 + (i > 1 ? .28 : 0), z), t.setFromAxisAngle(UP, S.yaw + i * .1)); }
      if (S.ball?.p) H.put(KIND[S.k].ball, S.ball.p, t.setFromAxisAngle(V2.set(cos(S.yaw), 0, -sin(S.yaw)), PI / 2 + (S.ball.at ? 1 : -1) * .1)); }
    for (const b of this.fly) if (b.k === 'snowball') H.put('snowball', b.p, t.identity()); for (const b of [...this.fly, ...this.arrows]) if (b.k === 'arrow') { V2.subVectors(b.b, b.a).normalize(); H.put('arrow', b.p, t.setFromUnitVectors(UP, V2)); } H.end(); K.end();
  }
}
const V1 = new V3(), V2 = new V3();

// A favor that needs a flat roof (favors.js): somebody's television shows nothing but snow. The antenna is on a roof, and turning it is a job for two:
// one up there, who turns it by looking round, and one in the street, who shouts what the picture does.
//   makeAerial(F, q)  a favor, or null where there is no roof with a way up      startAerial(F, f)   stepAerial(F, f, dt)   useAerial(F, f, c)   stopAerial(f)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const { hypot, sin, cos, abs, PI, random, atan2, sqrt, max, min } = Math, pick = a => a[random() * a.length | 0], wrap = a => atan2(sin(a), cos(a));
export const OVER = { wu_deli: 'the deli', wu_pizza: 'the pizza place', wu_pawn: 'the pawn shop', wu_clothes: 'the clothes shop', wu_noodle: 'the noodle shop', wu_tools: 'the tool shop', wu_records: 'the record shop', wu_flats: 'the Alden, the tall one with the flats' };
const WORSE = ['Worse!', 'No! Now it is all snow!', 'The other way! The other other way!', 'Now I get the weather. In Portuguese!', 'I can see you up there, but I can not see the picture!'], BETTER = ['Better!', 'I see somebody! They have a hat, or two heads!', 'Go on! Go on!', 'That is a face! Or a ham!'], CLOSE = ['Nearly! A tiny bit!', 'Almost! Do not breathe!'], THERE = ['There! Stop! Do not touch it! Do not even look at it!'];

export function makeAerial(F, q) {
  const L = F.W.stream.lots.filter(l => { const d = hypot(l.x - q.x, l.z - q.z); return OVER[l.plan] && d > 14 && d < 62 && !l.gone && !l.sv.dead; }); if (!L.length) return null; const l = pick(L), z = l.l.e.z0 - .6;
  return { lot: l, at: [l.x + sin(l.yaw) * z, l.z + cos(l.yaw) * z], over: OVER[l.plan], say: `My television shows nothing but snow, and my program is on in ten minutes. The antenna is on the roof over ${OVER[l.plan]}. Would you go up and turn it? I will shout.`, yes: 'You shout, I turn' };
}
export function startAerial(F, f) { F.goal('Go up on the roof over ' + f.over, 'The fire escape is behind the building. From the top floor, stairs inside go on to the roof', f.at); }

function build(F, f, w) {
  const W = F.W, B = f.lot.B, p = B.world([(w.x[0] + w.x[1]) / 2, 0, w.z[1] - .1]), steel = W.patch(new THREE.MeshStandardMaterial({ color: '#a9afb2', roughness: .42, metalness: .8 })), bar = (r, l, x, y, z, ax) => { const g = new THREE.CylinderGeometry(r, r, l, 7); if (ax === 'x') g.rotateZ(PI / 2); if (ax === 'z') g.rotateX(PI / 2); return g.translate(x, y, z); }, one = L => { const g = mergeGeometries(L); L.forEach(o => o.dispose()); const m = new THREE.Mesh(g, steel); m.castShadow = m.receiveShadow = true; return m; };
  const g = f.g = new THREE.Group(), h = f.head = new THREE.Group(); g.add(one([bar(.026, 2.1, 0, 1.05, 0), new THREE.BoxGeometry(.5, .04, .5).translate(0, .02, 0)]), h);
  // the head looks to -z: a long boom, short rods in front, longer ones behind, and a handle to turn it by
  const L = [bar(.014, 1.7, 0, 0, 0, 'z'), bar(.014, .42, 0, -.62, .2, 'z'), bar(.012, .62, 0, -.31, .4)]; for (let i = 0; i < 8; i++) L.push(bar(.008, .5 + i * .085, 0, .02, -.8 + i * .225, 'x')); h.add(one(L)); h.position.y = 2.02;
  g.position.set(p.x, w.y, p.z); g.rotation.y = 0; W.scene.add(g); f.a = random() * 2 * PI; f.good = f.a + (random() < .5 ? 1 : -1) * (1.7 + random() * 1.2); h.rotation.y = f.a; f.err = abs(wrap(f.a - f.good)); f.top = { x: p.x, y: w.y, z: p.z };
}
const off = f => { f.snow?.stop(.3); f.tele?.stop(.6); f.snow = f.tele = null; };
export function stopAerial(f) { off(f); }

export function stepAerial(F, f, dt) {
  const W = F.W, P = W.player, L = f.lot; if (f.step === 9) return; if (f.g && (f.look = (f.look || 0) - dt) < 0) { f.look = .5; if (L.gone || L.B?.ready && !W.phys.ray({ x: f.top.x + .4, y: f.top.y + .5, z: f.top.z }, { x: 0, y: -1, z: 0 }, 1.5, null) && hypot(P.p.x - f.top.x, P.p.z - f.top.z) < 40) { F.fail(`${f.who} says that the picture is no better now`); return; } }
  if (!f.g) { const w = L.B?.ready && W.royale.heights.way(L); if (!w) return; build(F, f, w); }
  const d = hypot(P.p.x - f.top.x, P.p.z - f.top.z), high = P.p.y > f.top.y - 1.2, up = high && d < 22; if (up !== f.up) { f.up = up; if (up) F.goal('Turn the antenna', `Press E at it and look round. ${f.who} shouts what it does`, [f.top.x, f.top.z]); else startAerial(F, f); }
  if (!up) { off(f); f.hold = 0; return; }
  // what comes in through the window under the roof: hiss, and voices when it points the right way
  const p = [f.top.x, f.top.y - .5, f.top.z], k = min(1, f.err / 1.2); f.snow ||= W.sfxRaw.loop('tv_snow', { p, v: 0 }); f.tele ||= W.sfxRaw.loop('tv', { p, v: 0 }); f.snow.set({ v: .06 + .5 * sqrt(k) }); f.tele.set({ v: .7 * max(0, 1 - k * 1.6) });
  if (!f.hold) return; if (d > 2.4 || W.drive) { f.hold = 0; return; }
  const a = f.a0 + wrap(P.yaw - f.y0), turn = abs(wrap(a - f.a)); f.a = a; f.head.rotation.y = a; f.err = abs(wrap(a - f.good)); f.way = (f.way || 0) + turn; f.moved = (f.moved || 0) + turn; if (f.way > .5) { f.way = 0; W.sfxRaw.play('tap_squeak', { p: [f.top.x, f.top.y + 2, f.top.z], v: .5, rate: .7 + random() * .2 }); }
  if (f.err < .14) { f.still = turn > .004 ? 0 : (f.still || 0) + dt; if (f.still > .7) { f.hold = 0; shout(F, f, THERE); off(f); f.tele = W.sfxRaw.loop('tv', { p, v: .7 }); W.delay.push([5, () => off(f)]); F.back('The picture is there. Do not touch anything on the way out'); return; } } else f.still = 0;
  f.wait = (f.wait || 0) - dt; if (f.wait < 0 && f.moved > .3) { const e = f.err; shout(F, f, e < .4 ? CLOSE : e < f.last ? BETTER : WORSE); f.last = e; f.moved = 0; f.wait = 2.3; }
}
function shout(F, f, L) { const W = F.W, l = L.filter(s => s !== f.said), t = f.said = pick(l.length ? l : L); W.ui.subtitle?.(`${f.who}, from the street: ${t}`, 2300); W.log.push(['say', t]); if (f.q && !f.q.gone) { W.people.voice(f.q, 'voice_hello', 1); f.q.anim.talk = 1; } }
export function useAerial(F, f, c) { if (f.step === 9 || !f.g) return; const p = f.top, P = F.W.player; c({ x: p.x, y: p.y + 1.4, z: p.z }, f.hold ? 'Let go of the antenna' : 'Turn the antenna', () => { if (f.hold) { f.hold = 0; return; } f.hold = 1; f.y0 = P.yaw; f.a0 = f.a; f.last = f.err; f.moved = 0; f.wait = .6; f.still = 0; F.play('ui_tick'); }, .7); }

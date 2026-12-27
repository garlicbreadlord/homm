// Spells: what the magic wand of the player casts, and what wizards (wizards.js) throw back.
//   W.magic = new Magic(W, W.bonk)   cast(g, o, d, mz) one flick of the wand   pick(n) the next or the last spell
//   foe(kind, q, o, v, target) a spell of the wizard q   update(dt) in the fixed step   draw(L, dt) into the glow lines of bonkers.js
// Whoever is under a spell carries it: x.ice (frozen: hold() instead of a step of their own), x.toad (a person who is an animal
// for a while). Everything wears off, and nobody remembers it.
import * as THREE from 'three';
import { patch } from './shaders.js';
const V3 = THREE.Vector3, { PI, sin, cos, min, max, abs, hypot, exp, atan2, random } = Math;
const cl = (v, a = 0, b = 1) => min(b, max(a, v)), R = (a, b) => a + random() * (b - a), pick = a => a[random() * a.length | 0], UP = new V3(0, 1, 0), DOWN = new V3(0, -1, 0), v1 = new V3(), v2 = new V3();
// n: name, gap: seconds until the next flick, col: its light, v: how fast it flies (the others work at once)
export const SPELLS = [
  { id: 'fire', n: 'Fireball', gap: .5, col: [3.2, 1.1, .2], v: 42 }, { id: 'bolt', n: 'Lightning', gap: .9, col: [.7, 1.4, 3.4] }, { id: 'frost', n: 'Freeze', gap: .6, col: [.5, 1.7, 3], v: 55 },
  { id: 'lift', n: 'Levitate', gap: .6, col: [2.6, 2, .5] }, { id: 'hex', n: 'Turn into an animal', gap: .7, col: [.7, 3, .4], v: 48 }, { id: 'blink', n: 'Blink', gap: .4, col: [1.6, .5, 3] }, { id: 'ward', n: 'Shield', gap: .8, col: [.4, 1.5, 3] },
  { id: 'gust', n: 'Gust', gap: .7, col: [1.4, 1.6, 1.8] }, { id: 'meteor', n: 'Meteor', gap: 1.6, col: [3.2, .8, .2] }, { id: 'grow', n: 'Change size', gap: .5, col: [3, .5, 1.8], v: 48 },
];
const BEASTS = ['rabbit', 'rabbit', 'turkey', 'turkey', 'boar', 'deer', 'doe'], ICED = 8, FLOAT = 5, HEXED = 20, WARD = 8;

// the sizes to choose from: name, times their own size
export const SIZES = [['Small', .7], ['Normal', 1], ['Giant', 12]];
const tough = k => cl(k ** 1.2, .5, 8); // how much more, or less, somebody of that size can take

export class Magic {
  constructor(W, B) {
    this.W = W; this.B = B; this.i = 0; this.size = 2; this.bolts = []; this.floats = []; this.hexed = []; this.sizes = []; this.rocks = []; this.strikes = []; this.marks = []; this.rings = []; this.ices = new Set(); this.wardT = 0;
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { v1.fromBufferAttribute(p, i); const k = 1 + .10 * sin(v1.x * 7.3 + v1.y * 3.1) * cos(v1.z * 6.1 - v1.y * 5.7) + .05 * sin(v1.y * 17 + v1.x * 11); p.setXYZ(i, v1.x * k, v1.y * k, v1.z * k); } g.computeVertexNormals(); this.iceG = g;
    this.iceM = patch(new THREE.MeshStandardMaterial({ color: '#a9dcf5', roughness: .1, metalness: 0, transparent: true, opacity: .46, depthWrite: false }), 'plain', { ICE: 1 });
    this.rockG = new THREE.DodecahedronGeometry(1, 1); const r = this.rockG.attributes.position; for (let i = 0; i < r.count; i++) { v1.fromBufferAttribute(r, i); const k = 1 + .16 * sin(v1.x * 5 + v1.y * 7) * cos(v1.z * 6); r.setXYZ(i, v1.x * k, v1.y * k, v1.z * k); } this.rockG.computeVertexNormals(); this.rockM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .75, .14) }); this.rockM.userData.keep = 1;
    this.wardM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uK: { value: 0 }, uH: { value: new V3(0, 0, 1) }, uHit: { value: 9 } }, vertexShader: 'varying vec3 vP,vN,vV;void main(){vP=position;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: `uniform float uT,uK,uHit;uniform vec3 uH;varying vec3 vP,vN,vV;
float hx(vec2 p){p*=vec2(1.,1.1547);p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
void main(){vec3 n=normalize(vP);vec2 q=vec2(atan(n.z,n.x)*3.82,n.y*4.4);float e=1.-smoothstep(.0,.07,hx(q)),f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.5);
 float h=acos(clamp(dot(n,uH),-1.,1.)),w=exp(-abs(h-uHit*5.)*7.)*exp(-uHit*3.);float s=.5+.5*sin(n.y*9.-uT*3.);gl_FragColor=vec4(vec3(.22,.62,1.25)*(e*(.05+.10*s)+f*.5+w*(1.2*e+.35)+.012)*uK,1.);}` });
    this.wardG = new THREE.Mesh(new THREE.SphereGeometry(1.45, 40, 28), this.wardM); this.wardG.visible = false; this.wardG.renderOrder = 9; this.wardG.name = 'magic shield'; B.h.scene.add(this.wardG);
  }
  get spell() { return SPELLS[this.i]; }
  get calm() { const W = this.W; return W.royale?.on || W.story?.on; } // no turning of fighters into turkeys
  play(n, p, o) { return this.B.play(n, p, o); }
  sound(p, n, o) { const W = this.W, c = W.cam.position; return hypot(p.x - c.x, p.z - c.z) < 90 ? this.play(n, p, o) : null; }

  // ---- the wand
  pick(n) { this.i = (this.i + n + SPELLS.length) % SPELLS.length; this.play('mg_pick', null, { rate: .9 + this.i * .03 }); this.label(); if (!this.told) { this.told = 1; this.W.ui?.toast('R and right click turn to another spell', 2600); } }
  // the wheel chooses the size, while the wand is out and turned to that spell
  get sizing() { const W = this.W; return W.item?.id === 'wand' && this.spell.id === 'grow' && W.play && !W.paused && !W.drive; }
  wheel(e) { if (!this.sizing) return false; const d = e.deltaY || e.deltaX, t = performance.now(); if (!d || t - (this.wt || 0) < 70) return true; this.wt = t; const i = cl(this.size - Math.sign(d), 0, SIZES.length - 1); if (i !== this.size) { this.size = i; this.play('mg_pick', null, { rate: 1.4 - i * .3 }); this.row(); } return true; }
  // the sizes in a row above the slots, the chosen one lit
  row() {
    const on = !!this.sizing; if (!this.bar) { if (!on || !this.W.ui?.$?.hud?.nodeType) return; const b = this.bar = document.createElement('div'); b.style.cssText = 'position:absolute;right:24px;bottom:96px;display:flex;align-items:flex-end;gap:6px;padding:8px 12px;border-radius:10px;background:rgba(12,10,20,.62);color:#fff;font:600 13px system-ui,sans-serif;pointer-events:none;z-index:4'; (this.W.ui?.$?.hud || document.body).appendChild(b); this.tags = SIZES.map(([n], i) => { const t = document.createElement('div'); t.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;width:52px'; const h = [17, 25, 54][i]; t.innerHTML = `<svg style="width:${Math.round(h * .62)}px;height:${h}px;flex:none" viewBox="0 0 10 16" preserveAspectRatio="none"><circle cx="5" cy="2.6" r="2.4" fill="currentColor"/><path d="M1.5 6h7v5H7.2v5H2.8v-5H1.5z" fill="currentColor"/></svg><span>${n}</span>`; b.appendChild(t); return t; }); }
    this.bar.style.display = on ? 'flex' : 'none'; if (on && this.shownSize !== this.size) { this.shownSize = this.size; this.tags.forEach((t, i) => { t.style.color = i === this.size ? '#ff9be6' : 'rgba(255,255,255,.55)'; }); }
  }
  // the animals are fetched as soon as the wand is out, or the first person turned would be nothing for a moment
  label() { if (!this.fetched && this.W.creatures) { this.fetched = 1; this.W.creatures.preload([...new Set(BEASTS)]); }  this.W.ui?.setAmmo(`${this.spell.n}  ${this.i + 1}/${SPELLS.length}`); }
  cast(g, o, d, mz) {
    const W = this.W, S = this.spell; W.next = W.t + S.gap; this.label(); this.lit = W.t; W.flash(mz, S.col.map(v => v / 3), 26, 8, .16); for (let i = 0; i < 7; i++) W.fx.p(mz, { x: d.x * 2 + R(-1, 1), y: d.y * 2 + R(-.6, 1.4), z: d.z * 2 + R(-1, 1) }, { size: R(.012, .03), grow: 0, life: R(.2, .6), col: S.col.map(v => v / 3), a: 1, k: 1, g: 2 });
    if (S.v) { this.play(`mg_${S.id}`); const t = this.near(o, d, 70, .992), a = t ? t.sub(o).normalize() : d; this.bolts.push({ S, p: o.clone(), off: mz.clone().sub(o), v: a.clone().multiplyScalar(S.v), far: 0, t: 3, T: t && this.who }); } else this[S.id](o, d, mz);
  }
  // The middle of whoever stands nearest the line of sight
  near(o, d, range, least) { const W = this.W; let b = null, bk = least; for (const L of [W.people?.list, W.creatures?.list]) for (const q of L || []) { if (q.me || q.gone || q.toad || q.dead && q.K) continue; const c = this.B.mid(q), l = c.distanceTo(o); if (l > range || l < .5) continue; const k = v1.subVectors(c, o).dot(d) / l; if (k > bk) { bk = k; b = c; this.who = q; } } return b; }
  fizz(p, col) { this.sound(p, 'mg_fizz'); this.spray(p, col, 10, 1.6); }
  spray(p, col, n, v, o = {}) { const W = this.W, c = col.map(x => x / 3); for (let i = 0; i < n * (W.q.low ? .5 : 1); i++) W.fx.p(p, { x: R(-v, v), y: R(-v * .4, v), z: R(-v, v) }, { size: R(.015, .045), grow: 0, life: R(.3, .9), col: c, a: 1, k: 1, g: 2.5, drag: 1.4, ...o }); }
  // a cloud somebody vanishes in
  poof(p, col = [.6, .3, 1], k = 1) { const W = this.W, n = (W.q.low ? 10 : 22) * k; this.sound(p, 'mg_poof'); W.flash(new V3(p.x, p.y, p.z), col, 40 * k, 8, .2); for (let i = 0; i < n; i++) { const a = random() * 6.28, r = R(.1, .5) * k; W.fx.p({ x: p.x + cos(a) * r, y: p.y + R(-.8, .8) * k, z: p.z + sin(a) * r }, { x: cos(a) * R(.4, 1.6), y: R(.1, 1), z: sin(a) * R(.4, 1.6) }, { size: R(.25, .5) * k, grow: 1.3, life: R(.6, 1.5), col: col.map(v => .28 + v * .42), a: .5, drag: 2.4 }); } this.spray(p, col.map(v => v * 3), 16 * k, 2.4 * k); }
  stars(p, rings) { const W = this.W, G = [[1, .8, .2], [.7, .35, 1], [1, .95, .7], [.3, .75, 1]]; this.sound(p, 'mg_stars'); W.flash(p.clone(), [1, .8, .4], 30, 9, .4); if (rings) for (let i = 0; i < 3; i++) this.rings.push({ p: p.clone(), t: -i * .16, L: .9, r: 2.2, col: G[i].map(v => v * 2.4) }); for (let i = 0; i < (W.q.low ? 30 : 70); i++) { const a = random() * 6.28, u = R(1, 3.6), s = random() * random() * 2.4; W.fx.p(p, { x: cos(a) * s, y: u, z: sin(a) * s }, { size: R(.018, .05), grow: 0, life: R(.7, 1.9), col: pick(G), a: 1, k: 1, g: 3.2, drag: .5 }); } }

  // ---- what flies
  step(b, dt) {
    const W = this.W, S = b.S, L = b.v.length() * dt, d = b.v.clone().normalize(), P = W.player; b.t -= dt; b.far += L;
    if (b.T && !b.T.gone && !b.T.toad) { v1.copy(this.B.mid(b.T)).sub(b.p); const l = v1.length(); if (l > .3 && v1.dot(d) > l * .6) { d.lerp(v1.multiplyScalar(1 / l), min(1, dt * 14)).normalize(); b.v.copy(d).multiplyScalar(S.v); } } // it leans towards whom it was meant for
    if (b.by && b.foe === 'player' && !W.drive) { const c = v1.set(P.p.x, P.p.y + 1.05, P.p.z).sub(b.p), k = cl(c.dot(d), 0, L); if (c.addScaledVector(d, -k).length() < .62) { this.struck(b, d); return true; } }
    const h = W.phys.ray(b.p, d, L + .05, b.by || null); if (!h) { b.p.addScaledVector(b.v, dt); if ((b.s = (b.s || 0) + dt) > (W.q.low ? .05 : .025)) { b.s = 0; const p = this.where(b), c = S.col.map(v => v / 3); if (S.id === 'fire') { W.fx.puff(p, { x: R(-.4, .4), y: R(.2, .8), z: R(-.4, .4) }, { size: R(.16, .28) * (b.by ? .6 : 1), grow: 1.2, life: R(.3, .6), heat: 1.1, cool: .4, a: .8, tone: .2, drag: 1.5, rise: .8 }); } W.fx.p(p, { x: R(-.5, .5), y: R(-.3, .6), z: R(-.5, .5) }, { size: R(.015, .04), grow: 0, life: R(.3, .8), col: c, a: 1, k: 1, g: 1.2 }); } return b.t <= 0; }
    this.land(b, h, d); return true;
  }
  where(b) { return b.p.clone().addScaledVector(b.off, cl(1 - b.far / 7)); }
  land(b, h, d) {
    const W = this.W, k = b.S.id, p = h.p.clone().addScaledVector(h.n, .12), e = h.e, x = e?.t === 'person' ? e.person : e?.t === 'creature' ? e.c : null; if (x && !b.by && k !== 'fire') W.ui?.hitMarker(false);
    if (k === 'fire') { this.sound(p, 'mg_fire_hit'); if (b.by) { W.flash(p, [1, .5, .15], 80, 12, .2); for (let i = 0; i < 12; i++) W.fx.puff(p, { x: R(-2, 2), y: R(.2, 2.4), z: R(-2, 2) }, { size: R(.3, .55), grow: 1.4, life: R(.4, .9), heat: 1.2, cool: .4, a: .8, tone: .2, drag: 2.5, rise: 1.2 }); if (x) x.hurt(38, p, d, undefined, { kind: 'fire', force: 60, bleed: 0 }); } else { W.des.blast(p, 2.7, .55); W.fuel.ignite(p, { s: .7, life: 6 }); if (x && !x.dead) x.hurt(45, p, d, undefined, { kind: 'fire', force: 90, bleed: 0 }); } return; }
    if (k === 'frost') { this.sound(p, 'mg_frost_hit'); this.snow(p, 14); if (e?.t === 'piece' || e?.t === 'ground') this.rime(h); if (x) this.freeze(x) || x.hurt(12, p, d, undefined, { kind: 'frost', force: 10, bleed: 0 }); return; }
    if (k === 'hex') { if (!x || !this.turn(x)) this.fizz(p, b.S.col); return; }
    if (k === 'grow') { if (!x || !this.resize(x)) this.fizz(p, b.S.col); }
  }
  snow(p, n) { const W = this.W; W.flash(new V3(p.x, p.y, p.z), [.5, .8, 1], 34, 7, .16); for (let i = 0; i < n; i++) W.fx.p(p, { x: R(-1.6, 1.6), y: R(-.4, 1.6), z: R(-1.6, 1.6) }, i % 3 ? { size: R(.012, .035), grow: 0, life: R(.4, 1.2), col: [.75, .92, 1], a: 1, k: 1, g: 3 } : { size: R(.12, .26), grow: 1.8, life: R(.6, 1.3), col: [.82, .9, .96], a: .32, drag: 2.2 }); }
  rime(h) { const W = this.W; for (let i = 0; i < 5; i++) { const a = i * 1.257, r = R(.12, .4); v1.set(cos(a) * r, sin(a) * r, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), h.n)); W.fx.chips(h.p.clone().add(v1), 1, [.8, .92, 1], .035, 1.6, h.n); } }

  // ---- frozen
  freeze(x) {
    const W = this.W; if (x.net || x.me || x.toad || x.rag || x.dead || x.gone) return false; if (x.K && (x.K.m > 3 || x.K.worm || x.sub)) return false; if (x.ice) { x.ice.t = ICED; return true; } const s = x.s || 1, m = new THREE.Mesh(this.iceG, this.iceM), Rr = x.K ? max(.4, (x.L?.R || .8) * s * .95) : 0;
    if (x.K) { m.scale.set(Rr, Rr * .8, Rr); m.position.set(x.x, x.y + (x.L?.C?.y || .7) * s, x.z); } else { m.scale.set(.5 * s, 1.04 * s, .47 * s); m.position.set(x.x, x.pos.y + .93 * s, x.z); if (x.wiz) m.scale.multiplyScalar(1.25); } m.rotation.y = x.yaw; m.renderOrder = 5; m.name = 'ice'; m.layers.mask = 7; this.B.h.scene.add(m); x.ice = { t: ICED, m, s: m.scale.clone(), a: 0 }; this.ices.add(x); this.sound(m.position, 'mg_freeze'); this.snow(m.position, 18); return true;
  }
  // instead of a step of their own
  hold(x, dt) {
    if (x.ice) { const I = x.ice; I.a = min(1, I.a + dt * 6); I.m.scale.copy(I.s).multiplyScalar(.8 + .2 * I.a); if (x.K) { x.px = x.x; x.py = x.y; x.pz = x.z; x.pyaw = x.yaw; x.vx = x.vz = 0; } else { x.vx = x.vz = x.v = 0; } if ((I.t -= dt) < 1.2) I.m.position.x += sin(this.W.t * 60) * .004; if (I.t <= 0) this.crack(x); return true; }
    const T = x.toad; if (!T) return false; const c = T.c; if (c.gone || c.dead) { x.toad = null; x.gone = 1; return true; } x.x = c.x; x.z = c.z; x.y = c.y; x.pos.set(c.x, c.y, c.z); x.fear = 0; if ((T.t -= dt) > 0) return true;
    if (x.still || x.job) { x.x = T.x; x.z = T.z; x.y = T.y; } this.poof({ x: c.x, y: c.y + .7, z: c.z }, [.5, 1, .3]); this.W.creatures.remove(c); x.toad = null; x.px = x.x; x.pz = x.z; x.fy = x.y; x.pos.set(x.x, x.y, x.z); if (!x.still && !x.job) { x.state = 'walk'; x.led = null; x.go(null); } else if (hypot(c.x - x.x, c.z - x.z) > 1) this.poof({ x: x.x, y: x.y + 1, z: x.z }, [.5, 1, .3]); return true;
  }
  crack(x) {
    const I = x.ice; if (!I) return; x.ice = null; this.ices.delete(x); const W = this.W, p = I.m.position; this.B.h.scene.remove(I.m); if (x.gone) return; this.sound(p, 'mg_ice_break'); this.snow(p, 12); for (let i = 0; i < 4; i++) W.fx.chips({ x: p.x + R(-.3, .3), y: p.y + R(-.7, .7), z: p.z + R(-.3, .3) }, W.q.low ? 3 : 7, [.72, .88, .97], .06, 2.6, UP);
  }

  // ---- somebody is an animal for a while
  turn(x) {
    const W = this.W, C = W.creatures; if (this.calm || x.net || x.me || x.dead || x.gone || x.rag || x.toad || !C) return false; if (x.ice) this.crack(x); const k = pick(BEASTS.filter(b => b !== x.kind)); if (x.K && (x.K.m > 3 || x.K.worm || x.sub)) return false;
    const c = C.spawn(k, x.x, x.z, { one: 1, mine: 1, yaw: x.yaw, y: x.K ? undefined : x.y }); if (!c) return false; this.poof({ x: x.x, y: (x.K ? x.y : x.pos.y) + .9, z: x.z }, [.5, 1, .3], 1.2);
    if (x.K) { const H = this.hexed.find(h => h.c === x); if (H) { H.c = c; H.t = HEXED; } else this.hexed.push({ c, kind: x.kind, s: x.s, t: HEXED, tame: x.K.animal }); C.remove(x); } else { x.leave?.(); x.toad = { c, t: HEXED, x: x.x, y: x.y, z: x.z }; if (W.talk?.q === x) W.talk.close(); } return true;
  }
  // ---- larger, smaller, as before
  resize(x) {
    if (this.calm || x.net || x.me || x.gone || x.rag || x.dead || x.toad || x.K && (x.K.m > 3 && !x.big || x.K.worm)) return false; if (x.ice) this.crack(x); x.s0 ??= x.s; const was = x.big || 1, k = SIZES[this.size][1]; if (k === was) return false; x.big = k; if (!x.K) { x.hpMax = 100 * tough(k); x.brave0 ??= x.brave || 0; x.brave = k > 2 ? 1 : x.brave0; if (k > 2) { x.fear = 0; if (/run|cower/.test(x.state)) x.state = x.still ? 'stand' : 'walk'; } /* whom should a giant be afraid of */ if (k > 2 && x.seat) { x.leave(); x.state = x.still ? 'stand' : 'walk'; } } this.sizes = this.sizes.filter(z => z.x !== x); this.sizes.push({ x, a: x.s, b: x.s0 * k, t: 0 }); x.hp = max(1, x.hp * tough(k) / tough(was)); const p = this.B.mid(x); this.sound(p, k < was ? 'mg_shrink' : 'mg_grow'); this.spray(p, [3, .6, 2], 26, 2.2); this.rings.push({ p: p.clone().setY(p.y - .7), t: 0, L: .6, r: 1.6 * max(.5, min(k, 6)), col: [3, .5, 1.8] }); return true;
  }

  // a giant sets a foot down: the ground shakes under whoever is near
  tread(q, k) { const W = this.W, p = q.pose.P[k ? 14 : 13] || q.pos, c = W.cam.position, d = hypot(q.x - c.x, q.z - c.z); if (d > 90) return; W.sfx.play('giant_step', { p: new V3(p.x, q.y + .2, p.z), v: 1 }); if (d < 40) W.shake(.22 * (1 - d / 40), q.pos); if (d < 60) W.fx.dust(new V3(p.x, q.y + .1, p.z), W.q.low ? 3 : 8, .9, [.6, .56, .5], 1.4); }

  // ---- lightning out of the sky
  bolt(o, d, mz) { const W = this.W, t = this.near(o, d, 120, .994), h = W.phys.ray(o, t ? v1.subVectors(t, o).normalize().clone() : d, 220, null), p = h ? h.p.clone() : o.clone().addScaledVector(d, 90).setY(W.ter.h(o.x + d.x * 90, o.z + d.z * 90)); this.strikes.push({ a: mz, b: mz.clone().addScaledVector(d, 2.2), t: 0, L: .12, w: .012 }); this.play('mg_bolt'); W.delay.push([.1, () => this.strike(p)]); }
  strike(p, by, foe) {
    const W = this.W, top = new V3(p.x + R(-9, 9), p.y + 75, p.z + R(-9, 9)); this.strikes.push({ a: top, b: p.clone(), t: 0, L: .34, w: .11, sky: 1 }); W.flash(p.clone().setY(p.y + 2.5), [.65, .8, 1], 900, 55, .16); W.sfxRaw.play('thunder', { p: [p.x, p.y + 3, p.z], v: 1, variant: 0 }); this.sound(p, 'mg_strike'); W.shake(.5, p); W.fx.sparks(p, 22, 9, UP);
    if (!by) { const k = W.des.kind; W.des.kind = 'electric'; W.des.blast(p.clone().setY(p.y + .3), 3.3, .9); W.des.kind = k; if (random() < .5) W.fuel.ignite(p, { s: .5, life: 5 }); return; }
    const P = W.player.p; if (foe === 'player') { if (hypot(P.x - p.x, P.z - p.z) < 2.1 && abs(P.y - p.y) < 3) W.hurt(.24, { x: p.x + .2, y: p.y, z: p.z }, 'A wizard'); } else if (foe && !foe.dead && !foe.gone && hypot(foe.pos.x - p.x, foe.pos.z - p.z) < 3) foe.hurt(80, foe.pos.clone(), UP, { kind: 'electric' });
  }
  // ---- things and people float up for a while
  lift(o, d, mz) {
    const W = this.W, t = this.near(o, d, 34, .99), a = t ? t.clone().sub(o).normalize() : d, h = W.phys.ray(o, a, 34, null), x = h?.e?.t === 'person' ? h.e.person : null, g = x && (x.toad || W.royale?.on || W.story?.on) ? null : this.B.seize(o, a), end = h ? h.p.clone() : o.clone().addScaledVector(a, 20); this.play('mg_lift'); this.strikes.push({ a: mz, b: end, t: 0, L: .3, w: .02, soft: 1, col: [2.6, 2, .5] }); if (!g) return this.fizz(end, this.spell.col);
    const y = g.b ? g.b.translation().y : g.q ? g.q.pos.y + .9 : g.c.pos.y; if (g.q?.ice) this.crack(g.q); if (g.c?.ice) this.crack(g.c); this.floats.push({ ...g, y, t: 0, sp: R(-.5, .5) }); if (this.floats.length > 8) this.floats.shift();
  }
  float(f, dt) {
    const W = this.W; f.t += dt; if (f.t > FLOAT || f.d && (!f.d.body || !W.des.live.includes(f.d)) || f.v && !f.v.body3 || f.q?.gone || f.c && (f.c.dead || f.c.gone)) return true; const top = f.y + min(2.4, f.t * 1.6) + sin(f.t * 1.9) * .14; let at = null;
    const steer = (b, k) => { const t = b.translation(), v = b.linvel(), m = cl(dt * 6); b.setLinvel({ x: v.x * (1 - m * .5), y: v.y + (cl((top - t.y) * 3, -3, 3) * k - v.y) * m + .1635, z: v.z * (1 - m * .5) }, true); return t; };
    if (f.b) { if (f.d) { f.d.age = min(f.d.age, 2); f.d.sl = 0; } else W.wakeCar(f.v); at = steer(f.b, 1); const w = f.b.angvel(); f.b.setAngvel({ x: w.x * .97 + f.sp * .02, y: w.y * .97 + .02, z: w.z * .97 }, true); } else if (f.q) { let n = 0; this.B.body(f.q, b => { const t = steer(b, 1); if (!n++) at = t; }); f.q.rag && (f.q.rag.t = min(f.q.rag.t, 1)); } else { const c = f.c; c.vx *= .94; c.vz *= .94; c.vy = cl((top - c.pos.y) * 3, -3, 3) + 14 * dt; c.air = 1; at = c.pos; }
    if (at) { (f.at ||= new V3()).set(at.x, at.y, at.z); if (random() < dt * 22) W.fx.p({ x: at.x + R(-.7, .7), y: at.y - R(.3, 1), z: at.z + R(-.7, .7) }, { x: 0, y: R(.5, 1.5), z: 0 }, { size: R(.012, .035), grow: 0, life: R(.5, 1.1), col: [1, .8, .3], a: 1, k: 1, g: -.4 }); } return false;
  }
  // ---- here, and then there
  blink(o, d) {
    const W = this.W, P = W.player, C = W.creative, h = W.phys.ray(o, d, 30, null), r = v2.set(P.p.x, P.p.y, P.p.z).clone(); if (W.drive) return; const p = h ? h.p.clone().addScaledVector(h.n, h.n.y > .6 ? .05 : .6).addScaledVector(d, h.n.y > .6 ? 0 : -.05) : o.clone().addScaledVector(d, 30), f = W.phys.ray(p.clone().setY(p.y + .25), DOWN, 60, null), g = W.ter.h(p.x, p.z), high = !h || h.n.y < -.3 || C?.aloft; let y = f ? f.p.y : g; if (h && h.n.y < -.3) y = max(y, p.y - 1.95); y = max(y, g); if (!h && C?.flying) y = p.y - 1.6;
    const c = W.phys.ray(new V3(p.x, y + .3, p.z), UP, 1.6, null); if (c && c.t < 1.35 || !Number.isFinite(y)) return this.fizz(p, this.spell.col); this.poof({ x: r.x, y: r.y + 1, z: r.z }, [.6, .3, 1]); this.strikes.push({ a: r.clone().setY(r.y + 1), b: new V3(p.x, y + 1, p.z), t: 0, L: .35, w: .05, soft: 1, col: [1.6, .5, 3] }); C.jumpTo(p.x, y + .04, p.z); P.v.set(0, 0, 0); P.air = 0; W.soft = 1; this.play('mg_blink'); W.arms.kv -= .3; W.delay.push([.02, () => this.spray({ x: P.p.x, y: P.p.y + .4, z: P.p.z }, [1.8, .8, 3], 16, 2)]);
  }
  // ---- a shell of light
  ward() { this.wardT = WARD; this.play('mg_ward'); }
  block(src, v) { if (!(this.wardT > 0) || !src) return false; const P = this.W.player.p, u = this.wardM.uniforms; u.uH.value.set(src.x - P.x, (src.y != null ? cl(src.y - P.y, -1, 1.5) : .2) * .5, src.z - P.z).normalize(); u.uHit.value = 0; if (this.W.t - (this.wt || -9) > .08) { this.wt = this.W.t; this.play('mg_ward_hit', null, { v: cl(.5 + v * 2, .5, 1) }); } return true; }
  // ---- wind: everything in front goes away
  gust(o, d) {
    const W = this.W, B = this.B, far = 14, in_ = (x, y, z) => { v1.set(x - o.x, y - o.y, z - o.z); const l = v1.length(); return l < far && (l < 1.4 || v1.dot(d) / l > .72) ? cl(1.25 - l / far) : 0; }, push = v => ({ x: d.x * v, y: max(.25, d.y + .28) * v, z: d.z * v }); this.play('mg_gust'); W.shake(.18); this.wind = { o: o.clone(), d: d.clone(), t: 0 };
    for (const q of [...W.people?.list || []]) { if (q.me || q.gone || q.net || q.toad) continue; const c = B.mid(q), k = in_(c.x, c.y, c.z); if (!k || this.behind(o, c)) continue; const p = push(12 * k); B.body(q, b => b.setLinvel(p, true)); if (q.wiz) q.hurt(4, c, d, undefined, { kind: 'gust', force: 1, bleed: 0 }); }
    for (const c of W.creatures?.list || []) { if (c.dead || c.sub || c.K.m > 3) continue; const k = in_(c.pos.x, c.pos.y, c.pos.z); if (!k) continue; if (c.ice) this.crack(c); const p = push(13 * k / max(.7, c.K.m)); c.vx = p.x; c.vz = p.z; c.vy = p.y; c.air = 1; c.hurt(14 * k, c.pos.clone(), d, { kind: 'gust' }); }
    for (const e of W.des.live) { if (!e.body) continue; const t = e.body.translation(), k = in_(t.x, t.y, t.z); if (!k) continue; if (e.fix) W.des.free(e); e.body.setLinvel(push(k * cl(20 - e.mass * .03, 6, 18)), true); } for (const c of W.cars) { if (!c.body3 || c === W.drive) continue; const k = in_(c.pos.x, c.pos.y + .6, c.pos.z); if (!k) continue; W.wakeCar(c); const p = push(8.5 * k); c.body3.setLinvel(p, true); c.body3.setAngvel({ x: d.z * 1.6 * k, y: R(-1, 1), z: -d.x * 1.6 * k }, true); }
    // light things in rooms come along
    let n = 0; W.stream?.within?.(o.clone().addScaledVector(d, 5), 5, e => { if (n > 8 || e.dead || e.p.sup || e.wq || !in_(e.wp.x, e.wp.y, e.wp.z) || W.des.live.length > W.des.max - 8) return; n++; const w = e; W.delay.push([.02 + n * .02, () => { if (!w.dead) W.des.loose(w, w.wp.clone(), d, 1.2); }]); });
    for (let i = 0; i < (W.q.low ? 16 : 44); i++) { const s = R(.4, 2.5), a = random() * 6.28, r = R(.1, .5) * s, x = v1.set(d.z, 0, -d.x).normalize(), p = o.clone().addScaledVector(d, s).addScaledVector(x, cos(a) * r).setY(o.y + d.y * s + sin(a) * r - .2), v = R(9, 20); W.fx.p(p, { x: d.x * v + R(-1.5, 1.5), y: d.y * v + R(-.6, 1.6), z: d.z * v + R(-1.5, 1.5) }, i % 3 ? { size: R(.14, .34), grow: 2.2, life: R(.35, .8), col: [.8, .82, .84], a: .16, drag: 1.4 } : { size: R(.02, .05), grow: 0, life: R(.5, 1.1), col: [.35, .4, .2], a: .9, g: 2, drag: 1.2 }); }
  }
  behind(o, c) { const v = c.clone().sub(o), l = v.length(), h = this.W.phys.ray(o, v.multiplyScalar(1 / l), l - .6, null); return !!h && (h.e?.t === 'piece' && !!h.e.p.sup || h.e?.t === 'ground'); }
  // ---- a rock from very far above
  meteor(o, d) { const W = this.W, h = W.phys.ray(o, d, 300, null); if (!h) return this.fizz(o.clone().addScaledVector(d, 2), this.spell.col); const p = h.p.clone(), a = random() * 6.28, m = new THREE.Mesh(this.rockG, this.rockM), from = new V3(p.x + cos(a) * 45, p.y + 110, p.z + sin(a) * 45); m.scale.setScalar(1.1); m.name = 'meteor'; m.position.copy(from); this.B.h.scene.add(m); this.play('mg_meteor'); this.rocks.push({ p, from, m, t: 0, T: 1.7, lp: 0, l: this.B.h.light({ x: from.x, y: from.y, z: from.z, r: 30, i: 0, c: '#ff8030', prio: 3, fast: 1, on: 1 }) }); }
  rock(r, dt) {
    const W = this.W, was = r.m.position.clone(); r.t += dt; const u = min(1, r.t / r.T); r.m.position.lerpVectors(r.from, r.p, u); r.m.rotation.set(r.t * 5, r.t * 3, 0); Object.assign(r.l, { x: r.m.position.x, y: r.m.position.y, z: r.m.position.z, i: 60 }); if (!r.lp && r.t > .35) { r.lp = 1; this.sound(r.p, 'mg_meteor_fall'); }
    for (let i = 0; i < (W.q.low ? 1 : 3); i++) { const p = was.clone().lerp(r.m.position, random()); W.fx.puff({ x: p.x + R(-.5, .5), y: p.y + R(-.5, .5), z: p.z + R(-.5, .5) }, { x: R(-1, 1), y: R(0, 2), z: R(-1, 1) }, { size: R(.8, 1.5), grow: 1.4, life: R(.6, 1.4), heat: 1.3, cool: .5, a: .8, tone: .16, drag: 1.5, rise: 1 }); } if (u < 1) return false;
    const p = r.p.clone(); this.B.h.scene.remove(r.m); this.B.dark(r.l); this.sound(p, 'mg_meteor_hit'); W.shake(1, p); W.flash(p.clone().setY(p.y + 3), [1, .6, .25], 1200, 60, .5); W.des.blast(p.clone().setY(p.y + .4), 6.8, 1.7); for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(0, 1), q = R(1.5, 4.5), x = p.x + cos(a) * q, z = p.z + sin(a) * q; W.fuel.ignite(new V3(x, max(W.ter.h(x, z), p.y - 1), z), { s: R(.5, 1), life: R(5, 10) }); } this.rings.push({ p: p.clone().setY(p.y + .4), t: 0, L: .55, r: 11, col: [3, 1.3, .4] }); return true;
  }

  // ---- the spells of a wizard. They hurt less than the player's, and can be stepped out of
  foe(k, q, o, v, foe) {
    const W = this.W; if (k === 'bolt') { const P = foe === 'player' ? W.player.p : foe.pos, p = new V3(P.x, W.ter.h(P.x, P.z), P.z), h = W.phys.ray(new V3(P.x, (foe === 'player' ? P.y : P.y - .5) + .6, P.z), DOWN, 4, q); if (h) p.y = h.p.y; this.sound(o, 'mg_bolt'); this.marks.push({ p, t: 0, T: .95, by: q, foe }); return; }
    const S = SPELLS.find(s => s.id === k); this.sound(o, `mg_${k}`); W.flash(o.clone(), S.col.map(c => c / 3), 26, 8, .16); this.bolts.push({ S, p: o.clone(), off: new V3(), v: v.clone().multiplyScalar(k === 'fire' ? 19 : 23), far: 9, t: 3, by: q, foe });
  }
  struck(b, d) { const W = this.W, P = W.player.p, p = new V3(P.x - d.x * .6, P.y + 1.2, P.z - d.z * .6), src = { x: b.p.x - d.x * 3, y: b.p.y, z: b.p.z - d.z * 3 }; if (b.S.id === 'fire') { this.sound(p, 'mg_fire_hit'); W.flash(p, [1, .5, .15], 60, 9, .2); for (let i = 0; i < 6; i++) W.fx.puff(p, { x: R(-2, 2), y: R(.2, 2), z: R(-2, 2) }, { size: R(.12, .25), grow: 1.4, life: R(.3, .6), heat: 1.2, cool: .3, a: .6, tone: .2, drag: 2.5, rise: 1.2 }); W.hurt(.15, src, 'A wizard'); } else { this.sound(p, 'mg_frost_hit'); this.snow(p, 10); const free = !(this.wardT > 0); W.hurt(.06, src, 'A wizard'); if (free && !W.god) W.creatures?.slow(.55, 2.2); } }

  // ---- the fixed step
  update(dt) {
    this.row();
    const W = this.W, on = W.item?.id === 'wand' && !W.drive && W.play && !W.paused; if (on && !this.on) this.label(); this.on = on; if (on && W.in.aim && !this.rmb) this.pick(-1); this.rmb = !!W.in.aim;
    const run = (L, f) => { for (let i = L.length - 1; i >= 0; i--) if (f(L[i])) L.splice(i, 1); }; run(this.bolts, b => this.step(b, dt)); run(this.floats, f => this.float(f, dt)); run(this.rocks, r => this.rock(r, dt));
    run(this.sizes, z => { z.t += dt / .45; const u = min(1, z.t), k = 1 + .18 * sin(u * PI * 2) * (1 - u), s = (z.a + (z.b - z.a) * u) * k; z.x.s = s; if (z.x.anim && !z.x.K) z.x.anim.s = s; return u >= 1 || z.x.gone; });
    run(this.hexed, h => { const c = h.c; if (c.gone || c.dead) return true; if ((h.t -= dt) > 0) return false; this.poof({ x: c.x, y: c.y + .7, z: c.z }, [.5, 1, .3]); W.creatures.remove(c); W.creatures.spawn(h.kind, c.x, c.z, { one: 1, mine: 1, s: h.s }); return true; });
    run(this.marks, m => { m.t += dt; if (m.t < m.T) return false; if (!m.by.gone && !m.by.rag && !m.by.ice) this.strike(m.p, m.by, m.foe); return true; }); for (const x of this.ices) if (x.gone) this.crack(x); if (this.wardT > 0 && (this.wardT -= dt) <= 0) this.play('mg_ward_off');
  }
  // ---- once a frame, with the other glowing lines
  draw(L, dt) {
    const W = this.W, u = this.wardM.uniforms, P = W.player.p, k = min(1, (WARD - this.wardT) * 5) * min(1, this.wardT * 2); this.wardG.visible = this.wardT > 0; if (this.wardG.visible) { u.uK.value = k; u.uT.value = W.t; u.uHit.value += dt; const c = W.cam.position; W.third.shown ? this.wardG.position.set(P.x, P.y + .95, P.z) : this.wardG.position.set(c.x, c.y - .5, c.z); }
    for (const b of this.bolts) { const p = this.where(b), t = v2.copy(b.v).normalize().clone(), s = b.S.id === 'fire' ? .19 : .1; L.seg(p.clone().addScaledVector(t, -1.1), p, .02, b.S.col, .1, .9, s); L.ball(p, s * (1 + .15 * sin(W.t * 50)), b.S.col, 1.6); if (b.S.id !== 'fire') for (let j = 0; j < 2; j++) { const a = W.t * 16 + j * PI, x = new V3(t.z, 0, -t.x).normalize(), q = p.clone().addScaledVector(x, cos(a) * .2); q.y += sin(a) * .2; L.ball(q, .025, b.S.col, 1.4); } }
    for (let i = this.strikes.length - 1; i >= 0; i--) { const s = this.strikes[i], f = 1 - s.t / s.L; s.t += dt; if (f <= 0) { this.strikes.splice(i, 1); continue; } const C = s.col || [.8, 1.5, 3.4]; if (s.soft) { L.seg(s.a, s.b, s.w * (1 + f), C, f); continue; } if (!s.sky) { L.bolt(s.a, s.b, s.w, C, f * 1.4, .16); continue; } if (!s.P) { s.P = [s.a.clone()]; for (let j = 1; j < 16; j++) { const q = s.a.clone().lerp(s.b, j / 16), w = 3.2 * sin(j / 16 * PI) + .4; q.x += R(-w, w); q.z += R(-w, w); s.P.push(q); } s.P.push(s.b); s.F = [3, 5, 8, 11].map(j => ({ a: s.P[j], b: s.P[j].clone().add(new V3(R(-13, 13), R(-18, -7), R(-13, 13))) })); } const g = f * (random() < .25 ? .4 : 1.5), w = max(s.w, s.b.distanceTo(this.W.cam.position) * .004); for (let j = 1; j < s.P.length; j++) L.bolt(s.P[j - 1], s.P[j], w, C, g, .1); for (const b of s.F) L.bolt(b.a, b.b, w * .4, C, g * .6, .12); }
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.t += dt; if (r.t < 0) continue; const f = r.t / r.L; if (f >= 1) { this.rings.splice(i, 1); continue; } this.ring(L, r.p, r.r * (1 - (1 - f) ** 2.4), .03 + r.r * .012, r.col, (1 - f) ** 1.5); }
    for (const f of this.floats) if (f.at) { const g = min(1, f.t * 3) * min(1, (FLOAT - f.t) * 2), s = f.v ? 2.5 : f.d ? max(.4, f.d.size * .6) : .8; for (let j = 0; j < 2; j++) this.ring(L, v1.copy(f.at).setY(f.at.y + sin(W.t * 2.4 + j * PI) * s * .5).clone(), s, .018, [2.6, 2, .5], g * .8); }
    for (const m of this.marks) { const f = m.t / m.T; this.ring(L, m.p.clone().setY(m.p.y + .06), 2.1, .04, [.7, 1.4, 3.4], .4 + f); this.ring(L, m.p.clone().setY(m.p.y + .06), 2.1 * (1 - f), .03, [.7, 1.4, 3.4], .5 + f); }
    for (const r of this.rocks) L.ball(r.m.position, 1.7, [3, 1.1, .25], 1.1); if (this.wind) { const w = this.wind; w.t += dt * 2.6; if (w.t > 1) this.wind = null; else { const x = new V3(w.d.z, 0, -w.d.x).normalize(), y = x.clone().cross(w.d); for (let j = 0; j < 4; j++) { const s = 1.5 + w.t * 12 - j * 1.1; if (s < 1) continue; const c = w.o.clone().addScaledVector(w.d, s), r = s * .3; let p = null; for (let n = 0; n <= 14; n++) { const a = n * .32 + j * 1.7 + w.t * 5, q = c.clone().addScaledVector(x, cos(a) * r).addScaledVector(y, sin(a) * r); if (p) L.seg(p, q, .02, [1.1, 1.25, 1.4], (1 - w.t) * .55 * sin(n / 14 * PI)); p = q; } } } }
  }
  ring(L, c, r, w, col, k) { let p = null; for (let j = 0; j <= 28; j++) { const a = j / 28 * 6.2832, q = new V3(c.x + cos(a) * r, c.y, c.z + sin(a) * r); if (p) L.seg(p, q, w, col, k); p = q; } }
  // another player's wand
  seen(o, d) { const W = this.W; this.sound(o, 'mg_hex'); W.flash(o.clone().addScaledVector(d, .9), [.6, .3, 1], 26, 8, .16); this.spray(o.clone().addScaledVector(d, .9), [1.8, .9, 3], 10, 1.6); }
  // everything as it was
  reset() { const S = this.B.h.scene; for (const x of [...this.ices]) { S.remove(x.ice.m); x.ice = null; } this.ices.clear(); for (const r of this.rocks) { S.remove(r.m); this.B.dark(r.l); } for (const h of this.hexed) h.t = 0; for (const q of this.W.people?.list || []) if (q.toad) q.toad.t = 0; for (const k of ['bolts', 'floats', 'rocks', 'strikes', 'marks', 'rings']) this[k].length = 0; this.wardT = 0; }
}

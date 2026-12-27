// The flat world: one of everything, side by side on a slab that floats in the void.
//   W.flat = new Flat(W, scene, {teleport, exitCar, makeWeapon, adopt}); .on, enter(), leave(), update(dt)
// It lies far east of the town, further than the camera sees, so that nothing of the town has to be put away for it. What stands
// on it is taken out of the toolbox when one gets there (creative.js), a few pieces a frame, so a thing that is added to the
// toolbox turns up here by itself. Terrain, ground physics and walkers ask FAR to know which of the two worlds a place is in.
import * as THREE from 'three';
import { patch, U } from './shaders.js';
import { G, RAPIER } from './physics.js';

export const FAR = 2000, MID = 4000; // from FAR on it is the flat world, whose middle is at MID
const V3 = THREE.Vector3, Q = THREE.Quaternion, X0 = MID, TOP = 60, WIDE = 136, DEEP = 14, FRONT = 9, AISLE = 5, GAP = .7, LANE = 1.9, { min, max, PI } = Math;
const PARTS = [['weapons', 'Weapons'], ['props', 'Furniture and props'], ['people', 'People'], ['build', 'Building parts'], ['vehicles', 'Vehicles'], ['creatures', 'Creatures and animals'], ['plants', 'Plants'], ['street', 'Street and yard'], ['houses', 'Buildings']];
const LONG = { sandworm: [5, 7], wormqueen: [12, 16], leviathan: [5, 9], weaver: [4, 4] };
const CELL = [512, 32], COLS = 4, ROWS = 128, INK = '#23262b';

export class Flat {
  constructor(W, scene, api) { Object.assign(this, { W, scene, api, on: false, made: [], guns: [], job: null }); }
  get h() { const D = this.deep; return (x, z) => (Math.abs(x - X0) <= WIDE / 2 && z <= FRONT && z >= FRONT - D ? TOP : TOP - 260); }

  // ---- where everything goes: rows from the front to the back, with a way through the middle
  plan() {
    const W = this.W, C = W.creative, out = [], heads = [], pen = document.createElement('canvas').getContext('2d'); pen.font = '600 22px system-ui, sans-serif'; let z = 0;
    for (const [tab, title] of PARTS) {
      const its = C.items.filter(i => i.tab === tab && i.id !== 'hands' && i.person !== 'walk' && !/^p_/.test(i.id)), L = []; if (!its.length) continue;
      for (const it of its) {
        if (it.creature && !W.creatures?.enabled && !W.creatures?.KINDS[it.creature]?.animal) continue;
        let T, b; if (tab === 'weapons') { T = { it, name: it.name, gun: it.id }; b = [-.65, 0, -.3, .65, 1, .3]; } else { T = C.fresh(it); b = T.bb; }
        const q = LONG[it.creature]; if (q) b = [-q[0] / 2, 0, -q[1] / 2, q[0] / 2, 3, q[1] / 2];
        if (T.plan) { const h = W.stream.lods.plans[it.plan], e = foot(h, W.stream.lots.find(l => l.plan === it.plan)?.l.e); b = [e[0], 0, e[1], e[2], h.h || 6, e[3]]; } else if (T.plant) { const r = T.plant.tree != null ? 2.6 : max(.5, b[3]); b = [-r, 0, -r, r, 1, r]; }
        const tw = pen.measureText(it.name).width / 200 * 1.35; L.push({ T, b, tw, w: max(b[3] - b[0], tw) + (T.plan ? 3 : GAP), d: b[5] - b[2] });
      }
      if (tab !== 'props' && tab !== 'build') L.sort((a, b) => a.d - b.d); // like depths share a row
      heads.push({ title, z: z - 1.6 }); z -= 4; const half = tab === 'houses' ? WIDE / 2 - 2 : 50; let row = [], x = 0, deep = 0;
      const start = i => { const w = L.slice(i).reduce((s, r) => s + r.w, 0); x = w < half * 2 - AISLE - 4 ? -w / 2 - AISLE / 2 : -half; }; // the last row stands in the middle
      const end = () => { if (!row.length) return; const left = row.filter(r => r.x < 0), w = left.length ? -AISLE / 2 - (left[left.length - 1].x + left[left.length - 1].w) : 0; for (const r of left) r.x += w; /* close up to the way */ for (const r of row) { r.z = z - .5 - r.b[5]; r.lz = z - .1; out.push(r); } z -= deep + LANE + (row[0].T.plan ? 3 : 0); row = []; deep = 0; };
      start(0); for (const [i, r] of L.entries()) {
        if (x < -AISLE / 2 && x + r.w > -AISLE / 2) x = AISLE / 2; if (x + r.w > half && row.length) { end(); start(i); if (x < -AISLE / 2 && x + r.w > -AISLE / 2) x = AISLE / 2; }
        r.x = x; row.push(r); x += r.w; deep = max(deep, r.d);
      }
      end(); z -= 1.5;
    }
    this.deep = FRONT - z + 3; out.sort((a, b) => b.z - a.z || Math.abs(a.x) - Math.abs(b.x)); return { out, heads };
  }

  // ---- the slab and the words on it
  slab({ out, heads }) {
    const S = this.scene, W = this.W, D = this.deep, zc = FRONT - D / 2, g = this.group = new THREE.Group(); S.add(g);
    const mat = this.mat || (this.mat = patch(new THREE.MeshStandardMaterial({ color: 0xffffff }), 'plain', {}, { uTop: { value: TOP } }, { key: 'flat', fp: 'uniform float uTop;\n', nrm: `{ vec3 n_=normalize(cross(dFdx(vWP),dFdy(vWP))); float up=step(.5,abs(n_.y))*step(uTop-1.,vWP.y); vec2 p=up>.5?vWP.xz:(abs(n_.x)>.5?vWP.zy:vWP.xy);
      vec2 f1=abs(fract(p+.5)-.5),f4=abs(fract(p/4.+.5)-.5)*4.,w=fwidth(p)+.0001; float fd=length(vWP-cameraPosition);
      float l1=max(1.-smoothstep(.006,.006+w.x*1.2,f1.x),1.-smoothstep(.006,.006+w.y*1.2,f1.y))*(1.-smoothstep(10.,30.,fd)),l4=max(1.-smoothstep(.02,.02+w.x*1.2,f4.x),1.-smoothstep(.02,.02+w.y*1.2,f4.y))*(1.-smoothstep(50.,140.,fd));
      float t=mod(floor(p.x/4.)+floor(p.y/4.),2.); vec3 c=mix(vec3(.27,.28,.29),vec3(.235,.243,.255),t); c*=.94+.12*vn(p*3.1)*vn(p*19.); c*=1.-.16*l1-.42*l4;
      if(up<.5){ c=mix(vec3(.17,.18,.20),vec3(.05,.052,.06),clamp((uTop-vWP.y)/9.,0.,1.)); c*=1.-.3*l1; c+=vec3(.30,.29,.26)*smoothstep(.10,.08,abs(uTop-.22-vWP.y)); }
      diffuseColor.rgb=c; gRough=.72; gMetal=0.; }` }));
    const box = new THREE.Mesh(new THREE.BoxGeometry(WIDE, DEEP, D), mat); box.position.set(X0, TOP - DEEP / 2, zc); box.receiveShadow = true; g.add(box);
    const c = this.col = W.phys.w.createCollider(RAPIER.ColliderDesc.cuboid(WIDE / 2, DEEP / 2, D / 2).setTranslation(X0, TOP - DEEP / 2, zc).setFriction(1).setCollisionGroups((G.STATIC << 16 | G.ALL) >>> 0)); W.phys.map.set(c.handle, { t: 'ground' });
    // one picture holds the names of all things, another those of the parts
    const sheet = (w, h, draw) => { const e = document.createElement('canvas'); e.width = w; e.height = h; const p = e.getContext('2d'); p.fillStyle = INK; p.textBaseline = 'middle'; draw(p); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const words = (t, quads) => { const P = [], u = [], n = [], I = []; for (const [x0, z0, x1, z1, a, b, c1, d] of quads) { const i = P.length / 3; P.push(x0, TOP + .012, z0, x1, TOP + .012, z0, x1, TOP + .012, z1, x0, TOP + .012, z1); u.push(a, d, c1, d, c1, b, a, b); for (let k = 0; k < 4; k++) n.push(0, 1, 0); I.push(i, i + 2, i + 1, i, i + 3, i + 2); }
      const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); e.setIndex(I);
      const m = new THREE.Mesh(e, patch(new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'plain', { SIGN: 1 })); m.renderOrder = 1; g.add(m); };
    const small = out.slice(0, COLS * ROWS), W0 = CELL[0] * COLS, H0 = CELL[1] * ROWS;
    words(sheet(W0, H0, p => { p.font = '600 22px system-ui, sans-serif'; small.forEach((r, i) => p.fillText(r.T.name, (i % COLS) * CELL[0] + 2, ((i / COLS | 0) + .5) * CELL[1], CELL[0] - 6)); }),
      small.map((r, i) => { const a = i % COLS / COLS, b = 1 - ((i / COLS | 0) + 1) / ROWS, w = min(CELL[0], r.tw * 200 / 1.35 + 6), x = X0 + r.x + (r.w - (r.T.plan ? 3 : GAP)) / 2 - w / 400, k = r.T.plan ? 3.2 : 1.35, m = x + w / 400; return [m - w / 400 * k, r.lz + (k - 1) * .2 - .16 * k, m + w / 400 * k, r.lz + (k - 1) * .2, a, b, a + w / W0, b + 1 / ROWS]; }));
    words(sheet(1024, 128 * heads.length, p => { p.font = '700 92px Georgia, serif'; heads.forEach((q, i) => p.fillText(q.title, 4, (i + .5) * 128, 1016)); }), heads.map((q, i) => [X0 + AISLE / 2, q.z - .8, X0 + AISLE / 2 + 12.8, q.z + .8, 0, 1 - (i + 1) / heads.length, 1, 1 - i / heads.length]));
  }

  // ---- putting things out, nearest first
  *fill(list) {
    const C = this.W.creative, W = this.W;
    for (const { T, b, x, z, w } of list) {
      if (!this.on) return; const gap = T.plan ? 3 : GAP; T.x = X0 + x + (w - gap) / 2 - (b[0] + b[3]) / 2; T.z = z; T.y = TOP; T.q = T.q || new Q();
      try {
        if (T.gun) this.gun(T);
        else {
          if (T.ps && (b[1] > 0 || b[4] < .35)) T.y -= b[1]; if (T.car) { T.y += .05; T.q.setFromAxisAngle(new V3(0, 1, 0), PI); } if (T.mon || T.person) T.q.identity(); // what hangs on walls stands on the floor here, what has roots keeps them in it
          C.build(T); if (T.gone) continue; if (T.o) { T.o.keep = 1; if (T.mon) { T.o.tame = 1; T.o.yaw = T.o.pyaw = PI; } } this.made.push(T);
        }
      } catch (e) { console.warn('flat', T.name, e); }
      yield;
    }
  }
  // A weapon lies on a stand of its own; F takes it in hand
  gun(T) {
    const m = this.api.makeWeapon(T.gun), g = m.group, A = this.api, box = new THREE.Box3(); A.adopt(g); g.updateMatrixWorld(true); box.setFromObject(g); const c = box.getCenter(new V3()), H = .95;
    const st = this.W.creative.build({ it: null, name: 'Stand', sc: 1, x: T.x, y: TOP, z: T.z, q: new Q(), bb: [-.62, 0, -.22, .62, H, .22], ps: [{ k: 'box', m: 'painted_wood', c: '#e6e2d8', s: [1.24, .05, .44], p: [0, H - .025, 0], hp: 40, snd: 'wood' }, { k: 'box', m: 'painted_wood', c: '#55595f', s: [1.1, H - .05, .32], p: [0, (H - .05) / 2, 0], hp: 60, snd: 'wood' }], lights: [], use: [], doors: [] });
    this.made.push(st); const s = new THREE.Group(); g.position.set(-c.x, -c.y, -c.z); const r = new THREE.Group(); r.add(g); const lie = box.max.z - box.min.z > (box.max.x - box.min.x) * 1.5; r.rotation.set(0, lie ? PI / 2 : 0, 0); s.add(r); s.position.set(T.x, TOP + H + .02 + (box.max.y - box.min.y) / 2, T.z); this.scene.add(s); this.guns.push({ s, st, T });
  }
  uses(c) { if (!this.on) return; const u = this.W.ui; for (const q of this.guns) if (q.s.visible && !q.st.B?.dead) c(q.s.position, 'Take ' + q.T.name.toLowerCase(), () => { const i = u.slots?.findIndex(s => s?.id === q.T.gun); if (i >= 0) u.selectSlot(i, true); else u.tapItem(q.T.it); }); }

  // ---- there and back
  enter() {
    const W = this.W; if (this.on) return true; if (W.net?.on || W.story?.on || W.realm?.on) return false; if (W.drive) this.api.exitCar();
    this.on = true; const L = this.plan(); W.ter.flat = this.h; this.slab(L); this.was = { people: W.people?.on }; if (W.people) { W.people.clear(); W.people.on = false; W.people.first = null; } W.animals && (W.animals.hold = 3);
    U.uVoid.value = 1; this.job = this.fill(L.out); this.api.teleport(X0, FRONT - 3, 0, TOP + .05); W.creative.setMode('creative'); W.ui.root?.classList?.add('in-flat'); return true;
  }
  leave() {
    if (!this.on) return; const W = this.W, C = W.creative; if (W.drive) this.api.exitCar(); this.on = false; this.job = null; const at = C.things.filter(T => T.x > FAR); for (const T of new Set([...this.made, ...at])) if (!T.gone) C.unbuild(T); this.made.length = 0; C.undo.length = 0;
    for (const r of [...W.fleet.recs]) if (r.v ? r.v.pos.x > FAR : r.x > FAR) { if (r.v) W.fleet.remove(r.v); else W.fleet.recs.splice(W.fleet.recs.indexOf(r), 1); } for (let i = W.des.live.length - 1; i >= 0; i--) if ((W.des.live[i].body?.translation().x ?? 0) > FAR) W.des.drop(i); W.creatures?.clear?.(); W.people?.clear();
    for (const q of this.guns) { this.scene.remove(q.s); q.s.traverse(o => o.geometry?.dispose()); } this.guns.length = 0; W.phys.drop(this.col); this.scene.remove(this.group); this.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== this.mat) { o.material.map?.dispose(); o.material.dispose(); } } });
    if (W.people) W.people.on = this.was.people !== false; W.ter.flat = null; U.uVoid.value = 0; C.setMode('survival'); W.ui.root?.classList?.remove('in-flat');
  }
  update() {
    if (!this.on) return; const W = this.W, d = W.drive, P = d ? d.pos : W.player.p, c = W.cam.position;
    if (this.job) { const t = performance.now(); while (performance.now() - t < 5) if (this.job.next().done) { this.job = null; break; } }
    for (const q of this.guns) q.s.visible = Math.hypot(q.s.position.x - c.x, q.s.position.z - c.z) < 45 && !q.st.gone && !q.st.B?.hurts;
    for (const v of [...W.cars]) if (v !== d && v.pos.x > FAR && v.pos.y < TOP - 60) { if (v.thing) W.creative.unbuild(v.thing); else W.fleet.remove(v); }
    for (let i = W.des.live.length - 1; i >= 0; i--) { const b = W.des.live[i].body; if (b && b.translation().y < TOP - 60) W.des.drop(i); }
    if (P.y < TOP - 45) { if (d) this.api.exitCar(); this.api.teleport(X0, FRONT - 3, 0, TOP + .05); W.player.black = 1; W.ui.toast('You fell into the void'); }
  }
}
// The ground a building takes up, from its model: [x0, z0, x1, z1]
function foot(h, e) { if (e) return [e.x0, e.z0, e.x1, e.z1]; const r = h.r * .68; return [-r, -r, r, r]; }

// The small stone that Wren threw away at the end of the story. Once the story is done it lies somewhere in the woods and hums, and can only be
// found by ear. Whoever carries it hears the same hum in the Shadow Realm, from where the nearest lost thing lies under the ground.
//   W.stone = new Stone(W, scene)   update(dt)   uses(c)   open: the story is done   got: it has been found
import * as THREE from 'three';
import { lotAt, roadsAt, waterD } from './town.js';
const { hypot, sin, cos, min, max } = Math, SAVE = 'homm-stone-1', FROM = [37, 403], HEAR = 75, OVER = 110;

export class Stone {
  constructor(W, scene) { this.W = W; this.scene = scene; this.t = 0; this.got = 0; try { this.got = localStorage.getItem(SAVE) === '1' ? 1 : 0; } catch { /* storage may be blocked */ } }
  get open() { return !!this.W.story?.save.done; }
  get free() { const W = this.W; return !W.story?.on && !W.flat?.on; }
  // always the same place: a long throw from the lagoon, on open ground between trees
  at() {
    if (this.spot) return this.spot; const W = this.W, half = W.size / 2 - 30, trees = (x, z) => { let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of W.solidGrid.get(((x >> 4) + i) + ',' + ((z >> 4) + j)) || []) { const d = hypot(t.x - x, t.z - z); if (d < 1.4) return 0; if (d < 12) n++; } return n; };
    let b = null, bn = 0; for (let r = 80; r < 150; r += 10) for (let k = 0; k < 24; k++) { const a = k * .2618 + r, x = FROM[0] + sin(a) * r, z = FROM[1] + cos(a) * r; if (max(Math.abs(x), Math.abs(z)) > half || waterD(x, z) < 4 || lotAt(x, z, 8) || roadsAt(x, z).some(o => o.e < 8)) continue; const n = trees(x, z); if (n > bn) { bn = n; b = { x, z }; } }
    b ||= { x: FROM[0] + 60, z: FROM[1] }; return this.spot = { ...b, y: W.ter.h(b.x, b.z) };
  }
  // how far one can hear it, from where, and how loud
  source() {
    const W = this.W, P = W.player.p; if (!this.free || !this.open) return null; if (!this.got) { if (W.realm?.on) return null; const s = this.at(), d = hypot(s.x - P.x, s.z - P.z); return d < HEAR ? { p: [s.x, s.y + .3, s.z], d, v: (1 - d / HEAR) ** 1.5 } : null; }
    if (!W.realm?.on) return null; let b = null, bd = OVER; for (const o of W.lost?.list || []) { const d = hypot(o.x - P.x, o.z - P.z); if (!W.lost.save[o.name] && d < bd) { bd = d; b = o; } } return b ? { p: [b.x, b.y + .3, b.z], d: bd, v: (1 - bd / OVER) ** 1.5 * .8 } : null;
  }
  show(on) {
    if (!on === !this.g) return; if (!on) { this.scene.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.g = null; return; }
    const W = this.W, s = this.at(), g = this.g = new THREE.Group(), add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m); return m; }; add(new THREE.DodecahedronGeometry(.11, 0), W.patch(new THREE.MeshStandardMaterial({ color: '#4d4a46', roughness: .95 })), .09).scale.set(1.25, .8, 1);
    for (let i = 0; i < 3; i++) { const m = add(new THREE.TorusGeometry(.03 + i * .022, .0035, 5, 24), new THREE.MeshBasicMaterial({ color: '#ff9a3c' }), .182 - i * .008); m.rotation.x = Math.PI / 2; m.castShadow = false; } g.position.set(s.x, s.y, s.z); this.scene.add(g);
  }
  take() {
    const W = this.W; if (this.got) return; this.got = 1; try { localStorage.setItem(SAVE, '1'); } catch { /* storage may be blocked */ } this.show(false); W.sfxRaw?.play('pickup', {}); W.sfxRaw?.play('church_bell', { v: .16, rate: 1.5 }); W.log.push(['stone']);
    W.ui.card('Wren\'s small stone', this.left ? 'It is quiet here. On the other side it hums for what is lost' : 'It is quiet. Nothing is lost any more', 7000);
  }
  get left() { return (this.W.lost?.list || []).filter(o => !this.W.lost.save[o.name]).length; }
  uses(c) { const s = this.g && this.spot; if (s) c({ x: s.x, y: s.y + .1, z: s.z }, 'Take the humming stone', () => this.take(), .5, -.4); }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .1; const W = this.W, s = this.source(); this.show(!!s && !this.got && s.d < 60);
    if (s) { if (!this.lp) this.lp = W.sfxRaw?.loop('stone_hum', { p: s.p, v: 0 }); this.lp?.set({ p: s.p, v: s.v }); } else if (this.lp) { this.lp.stop(.5); this.lp = null; }
  }
}

// Many guns at once, seen from outside: all of one kind are drawn together, one call for each of its materials.
//   R = new GunRack(scene, api)   api: {makeWeapon, adopt}
//   R.take(id)                    a place in the world, to be moved about: {id, group, muzzle}. Nothing is drawn for it by itself
//   R.begin(); R.put(t) for each that is to be seen; R.end()       every frame      R.clear()   out of the scene
import * as THREE from 'three';
import { drawn } from './gunsmith.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const MAX = 64;
export class GunRack {
  constructor(scene, api) { this.scene = scene; this.api = api; this.kinds = new Map(); }
  kind(id) {
    let K = this.kinds.get(id); if (K) return K; const w = this.api.makeWeapon(id), by = new Map(); this.api.adopt(w.group); drawn(w.group); w.group.position.set(0, 0, 0); w.group.rotation.set(0, 0, 0); w.group.updateMatrixWorld(true);
    w.group.traverse(o => {
      if (!o.isMesh || !o.visible || Array.isArray(o.material)) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const a of Object.keys(g.attributes)) if (!/^(position|normal|uv|color)$/.test(a)) g.deleteAttribute(a); g.morphAttributes = {}; g.applyMatrix4(o.matrixWorld);
      const k = o.material.uuid + Object.keys(g.attributes).sort().join() + Object.values(g.attributes).map(a => a.itemSize + a.array.constructor.name + a.normalized).join(); (by.get(k) || by.set(k, { m: o.material, g: [] }).get(k)).g.push(g);
    });
    K = { id, muzzle: w.muzzle, n: 0, parts: [] }; for (const { m, g } of by.values()) { const o = new THREE.InstancedMesh(mergeGeometries(g), m, MAX); o.frustumCulled = false; o.castShadow = !m.transparent; o.receiveShadow = true; o.count = 0; o.visible = false; o.name = 'guns ' + id; this.scene.add(o); K.parts.push(o); } this.kinds.set(id, K); return K;
  }
  take(id) { return { id, group: new THREE.Object3D(), muzzle: this.kind(id).muzzle }; }
  begin() { for (const K of this.kinds.values()) K.n = 0; }
  put(t) { const K = this.kind(t.id), g = t.group; if (K.n >= MAX) return; if (g.parent) g.updateWorldMatrix(true, false); else { g.updateMatrix(); g.matrixWorld.copy(g.matrix); } for (const o of K.parts) o.setMatrixAt(K.n, g.matrixWorld); K.n++; }
  end() { for (const K of this.kinds.values()) for (const o of K.parts) { o.count = K.n; o.visible = K.n > 0; if (K.n) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, K.n * 16); o.instanceMatrix.needsUpdate = true; } } }
  clear() { this.begin(); this.end(); }
}

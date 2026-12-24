// Things that stand still cost next to nothing: three.js composes the matrix of every object and multiplies it with its
// parent's each frame. Here that happens only when position, turn, size or parent changed since the last time.
import * as THREE from 'three';
const own = THREE.Object3D.prototype;
own.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) {
    const p = this.position, q = this.quaternion, s = this.scale; let c = this._st;
    if (!c) { c = this._st = new Float64Array(10); c[0] = NaN; }
    if (c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q.x || c[4] !== q.y || c[5] !== q.z || c[6] !== q.w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z || this._sp !== this.parent || this.pivot) {
      c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q.x; c[4] = q.y; c[5] = q.z; c[6] = q.w; c[7] = s.x; c[8] = s.y; c[9] = s.z; this._sp = this.parent; this.updateMatrix();
    }
  } else if (this._st) this._st = null;   // its matrix is set by hand: compose afresh if that ever stops
  if (this.matrixWorldNeedsUpdate || force) {
    if (this.matrixWorldAutoUpdate) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }
    this.matrixWorldNeedsUpdate = false; force = true;
  }
  const ch = this.children; for (let i = 0, l = ch.length; i < l; i++) ch[i].updateMatrixWorld(force);
};

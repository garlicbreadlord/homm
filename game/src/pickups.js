// Things on the ground that a fighter picks up, made by tools/pickups.py: 'ammo', 'medkit', 'vest', 'pack', 'helmet'.
//   await loadPickups()              once
//   pickup(kind, '#4d5138')          a mesh that stands on y 0; the colour is that of the gear (vest, pack, helmet only)
//   pickups(kind, n)                 the same as an InstancedMesh for n of them; its colours with setColorAt
//   await loadCrate()                once, when the first supply crate is on its way
//   crate()                          a supply crate as a Group, 1.2 m wide, on y 0, its front to +z; crate().open(k): the lid, 0 shut to 1 open
//   SIZE_OF[kind]                    [x, y, z] in metres
// The things share one material and one 512 picture; the crate has its own.
import * as THREE from 'three';
import { loadBytes, unstep } from './blob.js';
import { soon } from './late.js';
import { patch } from './shaders.js';
export const SIZE_OF = {}; const geo = {}, tint = {}; let mat = null, wood = null, hinge = null;
async function read(set) {
  const b = await loadBytes(set + '.png'), n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), d = b.subarray(4 + n), A = THREE.BufferAttribute;
  for (const k in h.parts) {
    const p = h.parts[k], v = unstep(d.subarray(p.v, p.v + p.n * 14), 14), D = new DataView(v.buffer), P = new Float32Array(p.n * 3), N = new Int8Array(p.n * 3), T = new Uint16Array(p.n * 2);
    for (let i = 0; i < p.n; i++) { const o = i * 14; for (let j = 0; j < 3; j++) { P[i * 3 + j] = D.getInt16(o + j * 2, true) / 32767 * p.p; N[i * 3 + j] = D.getInt8(o + 10 + j); } T[i * 2] = D.getUint16(o + 6, true); T[i * 2 + 1] = D.getUint16(o + 8, true); }
    const g = geo[k] = new THREE.BufferGeometry(); g.setAttribute('position', new A(P, 3)); g.setAttribute('normal', new A(N, 3, true)); g.setAttribute('uv', new A(T, 2, true)); g.setIndex(new A(new Uint16Array(unstep(d.subarray(p.x, p.x + p.i * 2), 2).buffer), 1)); g.computeBoundingSphere(); SIZE_OF[k] = p.size; tint[k] = p.tint;
  }
  if (h.hinge) hinge = h.hinge;
  const r = soon(`models/${set}_r.webp`), m = new THREE.MeshStandardMaterial({ map: soon(`models/${set}_c.webp`, 1), normalMap: soon(`models/${set}_n.webp`), roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, side: THREE.DoubleSide }); m.name = set; return patch(m, 'plain') || m;
}
export async function loadPickups() { mat ||= await read('pickups'); }
export async function loadCrate() { wood ||= await read('crate'); }
export function pickups(kind, n = 1) { const m = new THREE.InstancedMesh(geo[kind], mat, n), c = new THREE.Color(tint[kind] ? '#5a5a3c' : '#fff'); for (let i = 0; i < n; i++) m.setColorAt(i, c); m.name = 'pickup ' + kind; m.castShadow = m.receiveShadow = true; return m; }
export function pickup(kind, color) { const m = pickups(kind, 1); m.setMatrixAt(0, new THREE.Matrix4()); if (color && tint[kind]) m.setColorAt(0, new THREE.Color(color)); return m; }
export function crate() {
  const g = new THREE.Group(), box = new THREE.Mesh(geo.crate, wood), lid = new THREE.Mesh(geo.crate_lid, wood); for (const m of [box, lid]) m.castShadow = m.receiveShadow = true;
  lid.position.set(...hinge); g.add(box, lid); g.name = 'supply crate'; g.lid = lid; g.open = k => { lid.rotation.x = -1.9 * k; }; return g;
}

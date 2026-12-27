// The way through a building: doors, rooms and stairs. Made from the pieces that stand, by navcat (MIT, Recast's method in plain
// JavaScript), in a worker and in the building's own axes. What has been knocked down is no longer in the way.
//   floorplan(ps, ramps, dead, ext, top) -> the walkable floor up to that height (plain data, can be posted)
//   route(nav, a, b)                -> [[x, y, z], ...] corners from a to b, or null when there is no way
//   W.inside.next(c, P)             -> where c {x, y, z} should go now to get to P: {x, y, z, door}, or null: nothing known, or no house between them
import { findPath, DEFAULT_QUERY_FILTER, createFindNearestPolyResult, findNearestPoly } from 'navcat';
import { generateSoloNavMesh } from 'navcat/blocks';
const C = .1, H = .07, WIDE = .2, TALL = 1.62, CLIMB = .42, ROOM = 3; // cells, half a body, headroom, a step, how much garden comes along
const BOX = [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3];

export function floorplan(ps, ramps, dead, e, top = 1e9) {
  const P = [], I = [];
  const put = (s, p, r) => {
    const [x, y, z] = r || [0, 0, 0], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z), o = P.length / 3;
    for (let i = 0; i < 8; i++) { // turned YXZ, as everywhere in the game
      let a = (i & 4 ? .5 : -.5) * s[0], b = (i & 2 ? .5 : -.5) * s[1], c = (i & 1 ? .5 : -.5) * s[2];
      [a, b] = [a * cz - b * sz, a * sz + b * cz]; [b, c] = [b * cx - c * sx, b * sx + c * cx]; [a, c] = [a * cy + c * sy, c * cy - a * sy];
      P.push(a + p[0], b + p[1], c + p[2]);
    }
    for (const i of BOX) I.push(o + i);
  };
  ps.forEach((p, i) => { if (dead?.[i] || p.nocol || p.sup === 'roof' || p.p[1] - p.s[1] / 2 > top || Math.max(...p.s) < .12) return; put(p.s, p.p, p.r); });
  for (const r of ramps) if (r.p[1] < top) put(r.s, r.p, r.r);
  put([e.x1 - e.x0 + ROOM * 2, .1, e.z1 - e.z0 + ROOM * 2], [(e.x0 + e.x1) / 2, -.05, (e.z0 + e.z1) / 2]); // the garden
  const { navMesh } = generateSoloNavMesh({ positions: new Float32Array(P), indices: new Uint32Array(I) }, {
    cellSize: C, cellHeight: H, walkableRadiusVoxels: Math.round(WIDE / C), walkableRadiusWorld: WIDE, walkableClimbVoxels: Math.floor(CLIMB / H), walkableClimbWorld: CLIMB, walkableHeightVoxels: Math.ceil(TALL / H), walkableHeightWorld: TALL,
    walkableSlopeAngleDegrees: 48, borderSize: 0, minRegionArea: 12, mergeRegionArea: 40, maxSimplificationError: 1.1, maxEdgeLength: 60, maxVerticesPerPoly: 5, detailSampleDistance: C * 6, detailSampleMaxError: H * 2,
  });
  return navMesh;
}

const REACH = [.9, 1.1, .9], N0 = createFindNearestPolyResult();
export function route(nav, a, b) {
  const near = p => findNearestPoly(N0, nav, p, REACH, DEFAULT_QUERY_FILTER).success; if (!near(a) || !near(b)) return null;
  const r = findPath(nav, a, b, REACH, DEFAULT_QUERY_FILTER), n = r.path?.length; if (!r.success || !n) return null;
  const e = r.path[n - 1].position; if (Math.hypot(e[0] - b[0], e[2] - b[2]) > 1 || Math.abs(e[1] - b[1]) > 1.1) return null; // only part of the way
  return r.path.map(q => [...q.position]);
}

// ---- in the game: the floors of the houses near, and the way each one is on (c.ins)
const LOW = 11, WAIT = 1.5; // a house that falls apart is not looked over again more often than this
export class Inside {
  constructor(W) { this.W = W; this.on = true; this.ms = 0; }
  top(B) { return B.b.h > 30 ? LOW : B.b.h; } // of a tower only the lower floors
  has(B, p, m = 0) { const l = B.local(p), e = B.b.ext; return l[0] > e.x0 - m && l[0] < e.x1 + m && l[2] > e.z0 - m && l[2] < e.z1 + m && l[1] < this.top(B) + 2; } // in it, or at most m beside it
  at(p) { for (const B of this.W.near || []) if (!B.isProp && B.inner === 2 && B.b?.rooms?.length && this.has(B, p)) return B; return null; }
  nav(B) {
    const t = this.W.t, h = B.deaths || 0; if ((!B.nav || B.navH !== h) && !B.navQ && t > (B.navT || 0)) {
      B.navQ = 1; B.navH = h; B.navT = t + WAIT; this.asked = B;
      this.W.stream.w.postMessage({ t: 'nav', key: B.L.plan, id: B.L.i, dead: B.dead, ramps: B.ramps.filter(r => !r.off).map(r => r.s), ext: B.b.ext, top: B.b.h > 30 ? LOW : undefined });
    }
    return B.nav;
  }
  got(m) { const B = this.W.stream.lots[m.id]?.B; if (!B || B.L.plan !== m.key) return; B.navQ = 0; if (m.e) { console.error('way inside', m.key, m.e); B.navT = 1e9; return; } B.nav = m.nav; this.ms = m.ms; }
  // o.shut: a closed door is a wall for them, 'locked': only one that is locked
  next(c, P, o = {}) {
    if (!this.on) return null; const T = this.W.t, S = c.ins || (c.ins = { t: 0, L: null });
    if (T >= S.t && this.last !== T) {
      this.last = T; /* one of them a step */ S.t = T + .45 + Math.random() * .15; S.L = null; const to = this.at(P), B = to || this.at(c), n = B && this.has(B, c, ROOM - .4) && this.nav(B); if (to && !n) this.nav(to);
      if (n) {
        const a = B.local(c), b = B.local(P); if (!to) { const e = B.b.ext, m = ROOM - .6; b[0] = Math.max(e.x0 - m, Math.min(e.x1 + m, b[0])); b[2] = Math.max(e.z0 - m, Math.min(e.z1 + m, b[2])); b[1] = 0; } if (!this.has(B, c)) a[1] = Math.min(a[1], .3);
        const L = route(n, a, b); if (L && !(o.shut && this.shut(B, L, o.shut === 'locked'))) { S.L = L.slice(1).map(p => B.world(p)); S.B = B; }
      }
    }
    const L = S.L; if (!L) return null; while (L.length > 1 && Math.hypot(L[0].x - c.x, L[0].z - c.z) < .3 && Math.abs(L[0].y - c.y) < 1) L.shift(); return L[0];
  }
  // for people: opens the door they are about to walk through
  open(c, n) { const B = c.ins?.B; if (!B || B.out) return; const a = B.local(c), b = B.local(n), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, k = Math.min(1, 1.2 / l), D = this.shut(B, [a, a.map((v, i) => v + (b[i] - v) * k)]); if (D && !D.to) this.W.setDoor(D, 1); }
  // floors and stairs must be solid for people indoors too
  spots(o) { for (const q of this.W.people?.list || []) if (q.indoor && !q.rag) o.push({ x: q.x, y: q.y + 1, z: q.z, r: 2.4 }); }
  // a door in the way that is closed
  shut(B, L, locked) {
    for (const D of B.doors) {
      if (D.dead || D.ang > .8 || locked && !D.locked) continue; const q = B.local(D.wc());
      for (let i = 1; i < L.length; i++) { const [x, y, z] = L[i - 1], u = L[i][0] - x, v = L[i][2] - z, k = Math.max(0, Math.min(1, ((q[0] - x) * u + (q[2] - z) * v) / (u * u + v * v || 1))); if (Math.hypot(x + u * k - q[0], z + v * k - q[2]) < .4 && Math.abs(y + (L[i][1] - y) * k + 1 - q[1]) < 1) return D; }
    } return null;
  }
}

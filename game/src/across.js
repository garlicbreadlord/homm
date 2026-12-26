// The way across country for somebody on foot: over lawns, round houses, fences and water, two metres at a time. The network of
// pavements (people.nav) is for strolling; this is for whoever has somewhere to be and is at most some 60 m from it.
//   across(W, from, to) -> {path: [{x, z, cut: 1}], left: metres between the end of the path and the goal} or null when it is too far
//   open(W, a, b)       -> nothing stands in the straight line between the two
import { lotAt, waterD } from './town.js';
const { hypot, abs, ceil } = Math, S = 2, NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function open(W, a, b) {
  const d = hypot(b.x - a.x, b.z - a.z), n = ceil(d / .8);
  for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (lotAt(x, z, .5) || W.people.hitOb(x, z, .4) || waterD(x, z) < 1) return false; }
  return true;
}

export function across(W, from, to) {
  const { x: x0, z: z0 } = from, { x, z } = to, n = ceil((hypot(x - x0, z - z0) + 24) / S); if (n > 48) return null;
  const w = n * 2 + 1, was = new Map(), O = [[0, 0]], key = (i, j) => (i + n) * w + j + n, dist = (i, j) => hypot(x0 + i * S - x, z0 + j * S - z), free = (i, j) => { const u = x0 + i * S, v = z0 + j * S; return !lotAt(u, v, .7) && !W.people.hitOb(u, v, .45) && waterD(u, v) > 1; };
  was.set(key(0, 0), null); let best = [0, 0], bd = dist(0, 0);
  for (let k = 0; k < O.length && k < 2600; k++) {
    const [i, j] = O[k], d = dist(i, j); if (d < bd) { bd = d; best = O[k]; if (d < S) break; }
    for (const [a, b] of NEXT) { const p = i + a, q = j + b, c = key(p, q); if (abs(p) > n || abs(q) > n || was.has(c)) continue; if (!free(p, q)) { was.set(c, 0); continue; } was.set(c, O[k]); O.push([p, q]); }
  }
  const L = []; for (let e = best; e; e = was.get(key(...e))) L.push({ x: x0 + e[0] * S, z: z0 + e[1] * S, cut: 1 }); L.reverse();
  // only the corners are kept, where one cannot see any further
  const path = []; for (let i = 0; i < L.length - 1;) { let j = i + 1; while (j < L.length - 1 && j - i < 14 && open(W, L[i], L[j + 1])) j++; path.push(L[j]); i = j; }
  return { path, left: bd };
}

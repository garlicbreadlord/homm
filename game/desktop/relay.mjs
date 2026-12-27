// A tiny Nostr relay for tests: passes short-lived events to whoever asked for their kind and tag. relay() -> {url, seen, close}
import { WebSocketServer } from 'ws';
export function relay() {
  return new Promise(ok => { const w = new WebSocketServer({ port: 0, host: '127.0.0.1' }), subs = new Map(), seen = [];
    const fits = (f, e) => (!f.kinds || f.kinds.includes(e.kind)) && (!f.since || e.created_at >= f.since) && Object.entries(f).every(([k, v]) => k[0] !== '#' || e.tags.some(t => t[0] === k[1] && v.includes(t[1])));
    w.on('connection', c => { subs.set(c, new Map()); c.on('close', () => subs.delete(c)); c.on('message', m => { let a; try { a = JSON.parse(m); } catch { return; } const [t, x, ...r] = a;
      if (t === 'REQ') { subs.get(c).set(x, r); c.send(JSON.stringify(['EOSE', x])); } else if (t === 'CLOSE') subs.get(c)?.delete(x);
      else if (t === 'EVENT') { seen.push(x); c.send(JSON.stringify(['OK', x.id, true, ''])); for (const [d, S] of subs) for (const [id, F] of S) if (F.some(f => fits(f, x))) d.send(JSON.stringify(['EVENT', id, x])); } }); });
    w.on('listening', () => ok({ url: 'ws://127.0.0.1:' + w.address().port, seen, close: () => { for (const c of w.clients) c.terminate(); w.close(); } })); });
}

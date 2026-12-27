// Playing with friends in the Windows app. net.js asks for a room and passes small objects round; on claude.ai the platform does that, here the
// library Trystero does (MIT). Public relay servers only introduce the players, with the room word as the key; after that the PCs talk directly.
import { joinRoom, getRelaySockets } from 'trystero';
const OPEN = 1, WAIT = 12000, BIG = 16000; // letters in one message; net.js stays under a third of it
const online = () => Object.values(getRelaySockets()).some(s => s?.readyState === OPEN);
const until = (f, ms) => new Promise(ok => { const t0 = Date.now(), i = setInterval(() => { const v = f(); if (v || Date.now() - t0 > ms) { clearInterval(i); ok(!!v); } }, 100); });

async function join(name) {
  const seen = new Map(), subs = new Set(), links = new Set(), test = window.desktop?.relays; let me = null, link = true, next = null, busy = false, gone = false;
  const room = joinRoom({ appId: 'homm-town-friends-1', password: name, identity: 'none', relayConfig: test?.length ? { urls: test } : { redundancy: 6 } }, name);
  const act = room.makeAction('p'), list = () => [{ peer: me, sameTab: true, presence: null }, ...[...seen].map(([peer, presence]) => ({ peer, sameTab: false, presence }))], tell = () => { const peers = list(); for (const f of subs) f({ peers }); };
  act.onReceive(c => c.byteLength < BIG);
  act.onMessage((d, { peerId }) => { if (gone || !d || typeof d !== 'object' || Array.isArray(d)) return; seen.set(peerId, d); tell(); });
  room.onPeerLeave(({ peerId }) => { if (seen.delete(peerId)) tell(); });
  room.onError(e => { console.warn('friends', e.code, e.message); if (e.code === 'peer-connect-failed') window.W_?.ui?.toast('A friend is in the room, but the two networks do not allow a direct connection', 7000); });
  me = (await room.getSelf()).peerId;
  if (!await until(online, WAIT)) { room.leave().catch(() => {}); throw new Error('no relay answers'); }
  const watch = setInterval(() => { const on = online() || seen.size > 0; if (on !== link) { link = on; for (const f of links) f(on); } }, 2000);
  // Only the newest state matters. What happened is repeated in several of them, so one that is skipped loses nothing
  const send = async () => { if (busy) return; busy = true; while (next && !gone) { const o = next; next = null; try { await act.send(o); } catch (e) { console.warn('friends', e.message); } } busy = false; };
  return {
    presence: async o => { next = o; send(); }, peers: list,
    onPeers: f => { subs.add(f); f({ peers: list() }); return () => subs.delete(f); },
    onConnection: f => { links.add(f); f(link); return () => links.delete(f); },
    leave: async () => { gone = true; clearInterval(watch); subs.clear(); links.clear(); seen.clear(); await room.leave(); },
  };
}
globalThis.__room = { join };

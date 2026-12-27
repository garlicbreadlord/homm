// Playing with friends. Everyone who has the page open and types the same room word is in one town. Each game sends only what its
// own player does, as one small object the platform passes on: place, car, tool, and a short list of what just happened.
// Whoever breaks something says which piece it was, so every copy of the town ends up with the same holes in it.
// What arrives comes from other people's pages: numbers are checked, text is only ever shown as text.
import { MAP_ID, MAPS } from './maps/index.js';
import * as THREE from 'three';
import { makeWeapon } from './weapons.js';
import { drawn } from './gunsmith.js';
import { UAR, FAR, HAR, UAL, FAL, HAL, MOVE } from './body.js';
import { seats } from './rider.js';
import { packLook, unpackLook, outfit } from './wardrobe.js';
import { stance, settle, lay } from './holdgun.js';
const V3 = THREE.Vector3, { hypot, min, max, atan2, PI, sin, cos } = Math, SIZE = 1500;
const COLORS = ['#ffb347', '#6ec6ff', '#b5e36b', '#ff8fa3', '#c9a4ff', '#6fe0c5', '#ffd95e', '#f58a4b'];
const num = (v, a, b, d = 0) => (typeof v === 'number' && v === v ? min(b, max(a, v)) : d), txt = (v, n) => (typeof v === 'string' ? v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, n) : '');
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, hash = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return Math.abs(h); };
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), S = new V3(), UP = new V3(0, 1, 0), X = new V3(1, 0, 0);
const VIEWS = { time: ['day', 'morning', 'dusk', 'night', 'dawn'], weather: ['clear', 'rain', 'snow'] };
const word = () => { const a = ['maple', 'lagoon', 'diner', 'willow', 'copper', 'sparrow', 'cedar', 'harbor', 'lantern', 'meadow'], r = new Uint32Array(3); crypto.getRandomValues(r); return `${a[r[0] % a.length]}-${a[r[1] % a.length]}-${1000 + r[2] % 9000}`; }; // long enough that nobody guesses it

export class Net {
  constructor(W, scene, api) {
    this.W = W; this.scene = scene; this.api = api; this.on = false; this.peers = new Map(); this.known = new Set(); this.out = []; this.ring = []; this.n = 0; this.t = 0; this.pend = new Map(); this.deaths = 0; this.swings = 0; this.mute = 0; this.lots = W.stream.lots.length; this.made = new Map(); this.name = ''; this.code = '';
    try { this.name = txt(JSON.parse(localStorage.getItem('homm-friends-1') || '{}').name, 18); } catch { /* storage may be blocked */ }
    const de = W.des, gone = de.gone.bind(de), bl = de.blast.bind(de), rep = W.stream.repair.bind(W.stream);
    de.gone = (e, how) => { gone(e, how); if (this.on) this.broke(e); };
    de.blast = (p, r, k = 1) => { const q = p.clone?.() || p; if (this.on && !this.mute) this.say('x', r2(q.x), r2(q.y), r2(q.z), r2(r), r2(k), de.kind || ''); bl(p, r, k); };
    W.stream.repair = () => { rep(); if (!this.on) return; this.known.clear(); this.pend.clear(); if (!this.mute) this.say('r'); };
    this.form();
  }

  // ---------- the page in the main menu
  form() {
    const box = this.W.ui.$?.friends; if (!box) return; this.box = box; const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
    this.fName = el('input', { className: 'txt', maxLength: 18, value: this.name, placeholder: 'Your name', autocomplete: 'off', spellcheck: false }); this.fCode = el('input', { className: 'txt', maxLength: 24, value: word(), autocomplete: 'off', spellcheck: false });
    this.fGo = el('button', { className: 'btn main', textContent: 'Join the room' }); this.fMsg = el('p', { className: 'fmsg' }); this.fMsg.setAttribute('role', 'status'); this.fGo.onclick = () => this.join();
    for (const i of [this.fName, this.fCode]) i.addEventListener('keydown', e => { if (e.key === 'Enter') this.join(); });
    box.replaceChildren(el('p', { textContent: 'Everyone who types the same room word plays in the same town. Agree on a word, or send your friends this one. Pick the same map, too: this one is ' + MAPS.find(m => m.id === MAP_ID).name + '.' }), el('label', { className: 'fl' }, el('span', { textContent: 'Your name' }), this.fName), el('label', { className: 'fl' }, el('span', { textContent: 'Room word' }), this.fCode), this.fGo, this.fMsg,
      el('p', { className: 'fnote', textContent: 'Friends need the link to this page, an invitation from Share, and to be signed in to Claude. Creatures and people walking about are each player\'s own.' }));
  }
  msg(t) { if (this.fMsg) this.fMsg.textContent = t; }
  async join() {
    if (this.busy) return; const name = txt(this.fName.value, 18) || 'Player', code = this.fCode.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24); if (!code) { this.msg('Type a room word first.'); this.fCode.focus(); return; }
    this.busy = true; this.fGo.disabled = true; this.msg('Joining ' + code); this.name = name; try { localStorage.setItem('homm-friends-1', JSON.stringify({ name })); } catch { /* storage may be blocked */ }
    try {
      const lobby = await this.lobby(); if (!lobby) throw new Error('none'); const room = await this.party(lobby, MAP_ID === 'town' ? code : code + '-' + MAP_ID); this.enter(room, code); this.msg(''); this.W.ui.start('friends');
    } catch (e) { console.warn('room', e?.code || e?.message); this.msg({ not_permitted: 'This account cannot join rooms on this page. Ask the owner to invite you with Share.', not_granted: 'This account cannot join rooms on this page. Ask the owner to invite you with Share.', revoked: 'Access to this page was changed. Reload it.', limit_reached: 'The room service is full right now. Try again in a minute.' }[e?.code] || (e?.message === 'none' ? 'Playing together only works on claude.ai, signed in, on the shared page.' : 'The room did not answer. Try again.')); }
    this.busy = false; this.fGo.disabled = false;
  }
  lobby() { if (globalThis.__room) return globalThis.__room; if (!globalThis.claude?.use) return null; return Promise.race([globalThis.claude.use('room'), new Promise(r => setTimeout(() => r(null), 20000))]); }

  // A room of its own where the page may have one; otherwise the page's one room, where each keeps to those with the same word
  async party(lobby, code) {
    try { return await lobby.join('town-' + code); } catch (e) { if (e?.code !== 'not_permitted') throw e; }
    const mine = l => l.filter(q => q.sameTab || q.presence?.r === code); let sent = {};
    return { presence: o => { sent = o; return lobby.presence({ ...o, r: code }); }, onPeers: (f, bad) => lobby.onPeers(c => f({ ...c, peers: mine(c.peers) }), bad), onConnection: (f, bad) => lobby.onConnection?.(f, bad), peers: () => mine(lobby.peers()),
      leave: async () => lobby.presence(Object.fromEntries([...Object.keys(sent), 'r'].map(k => [k, null]))) };
  }

  // ---------- in and out
  enter(room, code) {
    this.room = room; this.code = code; this.on = true; this.since = Date.now(); this.known.clear(); this.pend.clear(); this.out = []; this.ring = []; this.synced = false; this.tag = Math.random().toString(36).slice(2, 7); this.send(true);
    this.off = [room.onPeers(c => { try { this.seen(c.peers); } catch (e) { console.error('peers', e); } }, () => this.lost()), room.onConnection?.(c => { if (this.link !== undefined && c !== this.link) this.W.ui.toast(c ? 'Connected again' : 'The connection to the room is gone. Trying again'); this.link = c; })];
  }
  lost() { if (!this.on) return; this.W.ui.toast('The room was closed. You are playing alone', 5000); this.leave(); }
  leave() { if (!this.on) return; this.on = false; for (const f of this.off || []) f?.(); for (const p of [...this.peers.values()]) this.drop(p); this.room?.leave?.()?.catch?.(() => {}); this.room = null; this.link = undefined; this.W.ui.setGoal?.(null); if (this.lab) this.lab.replaceChildren(); this.closeChat(); }

  // ---------- what this player does
  say(...e) { if (!this.on) return; this.out.push(e); if (this.out.length > 400) this.out.splice(0, this.out.length - 400); }
  broke(e) { const k = e.B?.key; if (!/^[LP]\d+$/.test(k || '') || k[0] === 'L' && +k.slice(1) >= this.lots) return; const id = k + ':' + e.i; if (this.known.has(id)) return; this.known.add(id); this.bits ||= []; this.bits.push([k, e.i]); }
  door(D, open) { if (this.on && !this.mute && D.B?.key && D.di != null) this.say('d', D.B.key, D.di, open ? 1 : 0); }
  shot(id, o, d) { if (this.on) this.say('s', id, r2(o.x), r2(o.y), r2(o.z), r3(d.x), r3(d.y), r3(d.z)); }
  hit(q, dmg) { const p = this.peers.get(q.net); if (p && this.on && dmg > 0) { p.owe = (p.owe || 0) + dmg; } }
  // Things put down from the toolbox. People and creatures stay each player's own
  placed(T, loose) { if (!this.on || this.mute || !T?.it?.id || T.person || T.mon) return; T.nid = this.tag + '.' + (this.made.size + 1); this.made.set(T.nid, T); if (T.v?.rec) T.v.rec.i = 'n' + T.nid; this.say('o', T.nid, T.it.id, r2(T.x), r2(T.y), r2(T.z), r3(T.q.x), r3(T.q.y), r3(T.q.z), r3(T.q.w), r2(T.sc || 1), loose); }
  taken(T) { if (this.on && !this.mute) this.say('u', T.nid); T.nid = null; }
  build(e) {
    const C = this.W.creative, it = this.W.items.find(i => i.id === e[3]), id = txt(e[2], 24); if (!it || !id || this.made.has(id) || this.made.size > 1500 || /people|creatures|weapons/.test(it.tab)) return; const T = C.fresh(it); if (!T || T.person || T.mon) return;
    T.it = it; T.ghost = 0; T.x = num(e[4], -SIZE, SIZE); T.y = num(e[5], -60, 400); T.z = num(e[6], -SIZE, SIZE); T.q = new THREE.Quaternion(num(e[7], -1, 1), num(e[8], -1, 1), num(e[9], -1, 1), num(e[10], -1, 1, 1)); if (T.q.lengthSq() < .5) T.q.identity(); T.q.normalize(); T.sc = num(e[11], .1, 8, 1); T.nid = id; this.made.set(id, T); C.build(T); if (T.v?.rec) T.v.rec.i = 'n' + id; if (e[12] && T.ps) C.free(T, 1);
  }
  world(k, v) { if (this.on && !this.mute) { this.say('w', k, v); } }
  flushBits() {
    if (this.bits?.length) { const by = new Map(); for (const [k, i] of this.bits.splice(0, 160)) (by.get(k) || by.set(k, []).get(k)).push(i); for (const [k, l] of by) for (let i = 0; i < l.length; i += 60) this.say('b', k, l.slice(i, i + 60)); }
    for (const p of this.peers.values()) if (p.owe) { this.say('h', p.id, r2(p.owe)); p.owe = 0; }
  }
  send(first) {
    const W = this.W, P = W.player, v = W.drive, now = performance.now(); this.flushBits(); this.ring = this.ring.filter(e => now - e.t < 1600); let len = this.ring.reduce((a, e) => a + e.l, 0);
    while (this.out.length) { const e = [++this.n, ...this.out[0]], l = JSON.stringify(e).length + 1; if (len + l > 2900) { this.n--; break; } this.out.shift(); this.ring.push({ e, l, t: now }); len += l; }
    const s = (W.realm?.on ? 1 : 0) | (W.torch ? 2 : 0) | (P.crouched || W.in.crouch ? 4 : 0) | (W.in.aim ? 8 : 0) | (P.swim ? 16 : 0) | (W.creative?.spec ? 32 : 0), pos = v ? v.pos : P.p;
    const o = { v: 1, n: this.name, g: this.since, p: [r2(pos.x), r2(pos.y), r2(pos.z), r3(P.yaw), r3(P.pitch), r2(P.sp || 0)], s, i: W.item?.id || '', k: this.deaths, a: this.swings, l: W.wardrobe ? packLook(W.wardrobe.look) : 0, w: [W.want || W.time, W.weather, r2(W.fog || 0)], c: v ? [v.rec.i, v.kind, v.rec.tint || v.rec.hex || '', r2(v.pos.x), r2(v.pos.y), r2(v.pos.z), r3(v.q.x), r3(v.q.y), r3(v.q.z), r3(v.q.w), r2(v.fs || 0), r2(v.steer || 0), (v.on ? 1 : 0) | (v.hn ? 2 : 0)] : null, e: this.ring.map(q => q.e) };
    if (W.realm?.on) o.w = [W.realm.back?.time || 'day', W.realm.back?.weather || 'clear', 0]; const j = JSON.stringify(o); if (!first && j === this.last && now - this.lt < 1000) return; this.last = j; this.lt = now; this.room.presence(o)?.catch?.(e => { if (/invalid/.test(e?.code || '')) console.warn('presence', e.message); });
  }

  // ---------- what the others do
  seen(list) {
    const here = new Set(); for (const q of list) {
      if (q.sameTab || q.kind === 'agent') continue; const d = q.presence; if (!d || d.v !== 1 || !Array.isArray(d.p)) continue; here.add(q.peer); let p = this.peers.get(q.peer);
      if (!p) { if (this.peers.size >= 15) continue; p = { id: q.peer, col: COLORS[hash(q.peer) % COLORS.length], buf: [], last: null, k: null, a: null }; this.peers.set(q.peer, p); p.name = txt(d.n, 18) || 'Player'; this.W.ui.toast(p.name + ' is here', 3000); p.since = num(d.g, 0, 1e15); this.newcomer(p, d); }
      if (d === p.d) continue; p.d = d; const n = d.p; p.name = txt(d.n, 18) || 'Player'; p.s = num(d.s, 0, 255) | 0; p.item = txt(d.i, 20); { const l = Array.isArray(d.l) ? JSON.stringify(d.l.slice(0, 20)) : ''; if (l !== p.lk && l.length < 400) { p.lk = l; p.look = l ? unpackLook(d.l) : null; if (p.body) { this.W.people.remove(p.body); p.body = null; } } } /* changed clothes */
      p.buf.push({ t: performance.now(), x: num(n[0], -SIZE, SIZE), y: num(n[1], -60, 400), z: num(n[2], -SIZE, SIZE), yaw: num(n[3], -1e5, 1e5), pitch: num(n[4], -1.6, 1.6), v: num(n[5], 0, 12) }); if (p.buf.length > 12) p.buf.shift();
      p.car = Array.isArray(d.c) ? d.c : null; const k = num(d.k, 0, 1e6) | 0; if (p.k !== null && k > p.k) this.died(p); p.k = k; const a = num(d.a, 0, 1e9) | 0; if (p.a !== null && a !== p.a) p.sw = .38; p.a = a;
      const ev = Array.isArray(d.e) ? d.e : [], top = ev.reduce((m, e) => max(m, Array.isArray(e) ? num(e[0], 0, 1e12) : 0), 0); if (p.last === null) p.last = top; else { for (const e of ev) if (Array.isArray(e) && num(e[0], 0, 1e12) > p.last) try { this.did(p, e); } catch (x) { console.warn('event', e[1], x.message); } p.last = max(p.last, top); }
    }
    for (const [id, p] of this.peers) if (!here.has(id)) { this.W.ui.toast(p.name + ' has left', 3000); this.drop(p); }
  }
  // The one who has been here longest tells whoever comes what is broken; whoever comes takes over the hour and the weather
  newcomer(p, d) {
    if (p.since < this.since && !this.synced) { this.synced = true; this.setWorld(d.w); }
    const eldest = [...this.peers.values()].every(q => q === p || q.since >= this.since); if (p.since >= this.since && eldest) { const l = [...this.known].slice(-4000).map(k => { const i = k.indexOf(':'); return [k.slice(0, i), +k.slice(i + 1)]; }); (this.bits ||= []).push(...l); }
  }
  setWorld(w) { if (!Array.isArray(w)) return; this.mute++; try { if (VIEWS.time.includes(w[0])) this.api.setWorld('time', w[0]); if (VIEWS.weather.includes(w[1])) this.api.setWorld('weather', w[1]); this.api.setWorld('fog', num(w[2], 0, 1)); } finally { this.mute--; } }
  did(p, e) {
    const W = this.W, t = e[1]; this.mute++; try {
      if (t === 'b' && /^[LP]\d+$/.test(e[2]) && Array.isArray(e[3])) for (const i of e[3].slice(0, 60)) { if (!Number.isInteger(i) || i < 0 || i > 20000) continue; const id = e[2] + ':' + i; if (this.known.has(id)) continue; this.known.add(id); (this.pend.get(e[2]) || this.pend.set(e[2], new Set()).get(e[2])).add(i); }
      else if (t === 'x') { const q = new V3(num(e[2], -SIZE, SIZE), num(e[3], -60, 400), num(e[4], -SIZE, SIZE)); if (W.des) { W.des.kind = txt(e[7], 12) || null; W.des.blast(q, num(e[5], 0, 14, 3), num(e[6], 0, 2, 1)); W.des.kind = null; } }
      else if (t === 'd') { const B = W.buildings.find(b => b.key === e[2]), D = B?.doors.find(q => q.di === e[3]); if (D) W.setDoor(D, e[4] ? 1 : 0); }
      else if (t === 's') this.fired(p, e);
      else if (t === 'h' && e[2] === this.me()) { const v = num(e[3], 0, 400); W.player.by = p.name; W.hurt(v / 130, p.p || p.pos, p.name); }
      else if (t === 'w' && VIEWS[e[2]]?.includes(e[3])) { this.api.setWorld(e[2], e[3]); if (W.ui.world) W.ui.world[e[2]] = e[3]; } else if (t === 'w' && e[2] === 'fog') this.api.setWorld('fog', num(e[3], 0, 1));
      else if (t === 'r') { W.ui.toast(p.name + ' repaired the town'); this.api.repair(); }
      else if (t === 'o') this.build(e); else if (t === 'u') { const T = this.made.get(e[2]); if (T && !T.gone) this.W.creative.unbuild(T); }
      else if (t === 'z') { const D = W.dial, n = num(e[2], 0, 3) | 0; if (D && !D.on && n !== D.at) { D.at = (n + 3) % 4; D.turn(null, 1); } }
      else if (t === 'm') this.line(p.name, txt(e[2], 140), p.col);
    } finally { this.mute--; }
  }
  me() { return this.room?.peers?.().find(q => q.sameTab)?.peer; }
  fired(p, e) {
    const W = this.W, id = txt(e[2], 20), g = this.api.GUNS[id], o = new V3(num(e[3], -SIZE, SIZE), num(e[4], -60, 400), num(e[5], -SIZE, SIZE)), d = new V3(num(e[6], -1, 1), num(e[7], -1, 1), num(e[8], -1, 1)); if (!g || g.melee || d.lengthSq() < .5 || o.distanceTo(W.cam.position) > 260) return; d.normalize(); if (g.odd) return W.bonk?.seen(id, o, d); const m = o.clone().addScaledVector(d, .9);
    W.sfxRaw.gun(g.proj === 'rocket' ? 'launcher' : g.shot === 'shell' ? 'glauncher' : id, { p: [m.x, m.y, m.z] }); W.flash?.(m, [1, .78, .45], 40, 12, .05); W.fx.p(m, { x: d.x * 2, y: d.y * 2, z: d.z * 2 }, { size: .2, grow: .6, life: .06, col: [1, .72, .35], a: .9, k: 1 }); W.fx.p(m, { x: d.x * 190, y: d.y * 190, z: d.z * 190 }, { size: .045, grow: 0, life: .3, col: [1.6, .9, .3], a: .8, k: 1, drag: 0 });
    if (!g.proj && g.shot !== 'shell') { const h = W.phys.ray(o, d, 140, null); if (h && h.e?.t !== 'person') { W.sfxRaw.play('bullet_' + (W.sfxRaw.meta?.has('bullet_' + (h.e?.p?.snd || 'dirt')) ? h.e?.p?.snd || 'dirt' : 'dirt'), { p: [h.p.x, h.p.y, h.p.z] }); W.fx.dust(h.p, 3, .18, [.5, .47, .42], .7); } }
  }
  died(p) { const q = p.body; if (q && this.W.people.list.includes(q) && !q.rag) { q.net = null; q.pup = null; q.story = null; q.hurt(400, q.pos.clone().setY(q.y + 1.2), new V3(0, 0, .3), 1, { kind: 'blast' }); p.body = null; p.wait = 3; } this.W.ui.toast(p.name + ' is down'); }
  drop(p) { this.peers.delete(p.id); if (p.body && this.W.people.list.includes(p.body)) this.W.people.remove(p.body); p.body = null; this.leaveCar(p); if (p.gun) { this.scene.remove(p.gun); p.gun = null; } p.el?.remove(); }

  // ---------- drawing the others: a tenth of a second late, so that there is always a next place to move to
  update(dt) {
    if (!this.on) return; const W = this.W; if ((this.t -= dt) <= 0) { this.t = 1 / 15; this.send(); this.mend(); }
    const now = performance.now() - 130; for (const p of this.peers.values()) {
      const b = p.buf; if (!b.length) continue; let i = b.length - 1; while (i > 0 && b[i - 1].t > now) i--; const A = b[max(0, i - 1)], B = b[i], k = B.t > A.t ? min(1, max(0, (now - A.t) / (B.t - A.t))) : 1; let dy = B.yaw - A.yaw; dy = atan2(sin(dy), cos(dy)); const far = hypot(B.x - A.x, B.z - A.z) > 12;
      const x = p.x = far ? B.x : A.x + (B.x - A.x) * k, y = p.y = far ? B.y : A.y + (B.y - A.y) * k, z = p.z = far ? B.z : A.z + (B.z - A.z) * k, yaw = p.yaw = A.yaw + dy * k; p.pitch = B.pitch; p.sw = max(0, (p.sw || 0) - dt); if (p.wait > 0) p.wait -= dt;
      const same = !!(p.s & 1) === !!W.realm?.on, in_ = same && p.car && seats(p.rec?.v) ? p.rec.v : null, show = same && (!p.car || in_) && !(p.s & 32) && !(p.wait > 0) && hypot(x - W.cam.position.x, z - W.cam.position.z) < 170; p.same = same;
      if (p.body && (!W.people.list.includes(p.body) || p.body.rag)) { if (p.body.rag && W.people.list.includes(p.body)) W.people.remove(p.body); p.body = null; }
      if (show && !p.body) { const h = hash(p.id), on = W.people.on, q = W.people.spawn(x, z, { ...(p.look ? outfit(p.look) : { sex: h & 1 ? 'man' : 'woman', top: p.col }), still: 1, yaw, y }); W.people.on = on; if (q) { q.net = p.id; p.body = q; q.pup = { x, y, z, yaw, v: 0 }; } } else if (!show && p.body) { W.people.remove(p.body); p.body = null; }
      if (p.body) { const u = p.body.pup, v = hypot(x - u.x, z - u.z) / max(dt, .001); u.x = x; u.y = y - (p.s & 16 ? 1.1 : 0); u.z = z; u.yaw = yaw; u.v = min(6, u.v + (v - u.v) * min(1, dt * 9)); u.arm = !in_ && p.item && p.item !== 'hands' ? 1 : 0; u.gun = p.item; u.aim = u.v > 3.6 ? 0 : 1; u.car = in_; if (in_) { u.turn = max(-1.1, min(1.1, (in_.steer || 0) * 1.9)); const g = in_.group; S.fromArray(in_.seat).applyQuaternion(g.quaternion).add(g.position); u.x = S.x; u.y = S.y - 1.2; u.z = S.z; u.v = 0; S.set(0, 0, -1).applyQuaternion(g.quaternion); u.yaw = atan2(-S.x, -S.z); } u.pitch = p.pitch; u.sw = p.sw; }
      this.drive(p, same, dt); this.tool(p);
    }
    this.labels();
  }
  // Pieces that others broke, taken out when their building stands here
  mend() { for (const [k, set] of this.pend) { const B = this.W.buildings.find(b => b.key === k && b.ready); if (!B) continue; let n = 0; for (const i of set) { if (n++ > 24) break; set.delete(i); if (i >= (B.n ?? B.ps.length) || B.isDead(i)) continue; const e = B.ent(i); if (!e.dead) this.W.des.break(e, e.wp, S.set((Math.random() - .5) * .4, .1, (Math.random() - .5) * .4).clone(), .7, n > 3); } if (!set.size) this.pend.delete(k); } }
  tool(p) {
    const q = p.body, id = q && (!q.pup?.car || q.pup.car.saddle) && p.item && p.item !== 'hands' && this.api.GUNS[p.item] ? p.item : null; if (p.gunId !== id) { if (p.gun) this.scene.remove(p.gun); p.gun = null; p.gunId = id; if (id) { try { const m = makeWeapon(id); p.gun = drawn(m.group); p.mz = m.muzzle; this.api.adopt(p.gun); this.scene.add(p.gun); } catch { p.gun = null; } } }
    if (p.gun && q) { const P = q.pose.P[HAR]; p.gun.visible = q.vis !== false; if (lay(q, p.gun)) return; p.gun.position.set(P.x, P.y, P.z); E.set((p.pitch || 0) * .8 - (p.sw > 0 ? sin(p.sw / .38 * PI) * 1.2 : 0), q.yaw, 0, 'YXZ'); p.gun.quaternion.setFromEuler(E); }
  }
  // Somebody else's car: the same parked car that stands here, moved to where they are
  drive(p, same, dt) {
    const W = this.W, c = same ? p.car : null; if (!c) { this.leaveCar(p); return; } const F = W.fleet, id = typeof c[0] === 'number' ? c[0] | 0 : txt(c[0], 24), kind = txt(c[1], 16); if (!F.kinds[kind] && !F.pool[kind]) return;
    let r = p.rec; if (!r || r.i !== id) { this.leaveCar(p); r = F.recs.find(q => q.i === id && q.kind === kind); if (!r) { r = { kind, hex: /^#[0-9a-f]{6}$/i.test(c[2]) ? c[2] : null, x: num(c[3], -SIZE, SIZE), y: num(c[4], -60, 400), z: num(c[5], -SIZE, SIZE), yaw: 0, i: id, v: null }; F.recs.push(r); } p.rec = r; p.cq = null; }
    const x = num(c[3], -SIZE, SIZE), y = num(c[4], -60, 400), z = num(c[5], -SIZE, SIZE); Q.set(num(c[6], -1, 1), num(c[7], -1, 1), num(c[8], -1, 1), num(c[9], -1, 1)); if (Q.lengthSq() < .5) Q.identity(); Q.normalize();
    const fs = num(c[10], -90, 90), v = r.v; if (!p.cq) { p.cq = Q.clone(); p.cp = new V3(x, y, z); } Q2.set(0, 0, 0, 1); const k = 1 - Math.exp(-11 * dt); S.set(0, 0, -1).applyQuaternion(Q); p.cp.addScaledVector(S, fs * dt); S.set(x, y, z).addScaledVector(S.clone(), 0); if (p.cp.distanceTo(S) > 14) p.cp.copy(S); else p.cp.lerp(S, k * .55); p.cq.slerp(Q, k); p.x = p.cp.x; p.y = p.cp.y; p.z = p.cp.z;
    if (!v) { r.x = p.cp.x; r.y = p.cp.y; r.z = p.cp.z; r.q = { x: p.cq.x, y: p.cq.y, z: p.cq.z, w: p.cq.w }; return; } if (v === W.drive || v.wreck) return;
    if (!v.remote) { v.remote = 1; v.frozen = 0; this.api.kinematic(v, true); if (!v.eng && W.sfxRaw.ready) v.eng = W.army.engine(v) || W.sfxRaw.engine(v.kind); } v.near = true; v.settled = 0; v.fs = fs; v.steer = num(c[11], -1, 1); v.on = !!(c[12] & 1); v.th = Math.abs(fs) > 1 ? .5 : 0; v.rpm = min(1, .12 + (Math.abs(fs) % 11) / 13);
    v.body3.setNextKinematicTranslation({ x: p.cp.x, y: p.cp.y, z: p.cp.z }); v.body3.setNextKinematicRotation(p.cq);
    if (!!(c[12] & 2) !== !!v.hn) { if (v.hn) { v.hn.stop(); v.hn = null; } else v.hn = W.sfxRaw.loop('horn', { p: [v.pos.x, v.pos.y, v.pos.z] }); }
  }
  leaveCar(p) { const v = p.rec?.v; if (v?.remote) { v.remote = 0; this.api.kinematic(v, false); v.eng?.stop(); v.eng = null; v.hn?.stop(); v.hn = null; v.fs = 0; } p.rec = null; }

  // ---------- names over heads, and talking
  labels() {
    const W = this.W, hud = W.ui.$?.hud; if (!hud) return; if (!this.lab) { this.lab = document.createElement('div'); this.lab.className = 'names'; hud.append(this.lab); }
    const w = innerWidth, h = innerHeight; for (const p of this.peers.values()) { if (!p.el) { p.el = document.createElement('span'); p.el.style.color = p.col; this.lab.append(p.el); } else if (!p.el.isConnected) this.lab.append(p.el); const d = hypot(p.x - W.cam.position.x, p.z - W.cam.position.z); S.set(p.x, p.y + (p.car ? 2.3 : 2.02), p.z).project(W.cam); const on = p.same && !(p.s & 32) && S.z < 1 && Math.abs(S.x) < 1.1 && Math.abs(S.y) < 1.1 && d < 260; if (p.el.hidden === on) p.el.hidden = !on; if (!on) continue; const t = d > 25 ? `${p.name}  ${Math.round(d)} m` : p.name; if (p.el.textContent !== t) p.el.textContent = t; p.el.style.transform = `translate(${((S.x * .5 + .5) * w).toFixed(1)}px,${((-S.y * .5 + .5) * h).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  key(e) { if (!this.on) return false; if (this.chat) return true; if (e.code === 'Enter' && !e.repeat) { this.openChat(); return true; } return false; }
  openChat() {
    const u = this.W.ui, i = this.chat = Object.assign(document.createElement('input'), { className: 'txt say', maxLength: 140, placeholder: 'Say something', autocomplete: 'off' }); u.over = 'chat'; u.releaseAll(); u.root.append(i);
    i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { const t = txt(i.value, 140); if (t) { this.say('m', t); this.line(this.name, t, '#ffffff'); } this.closeChat(); } else if (e.key === 'Escape') this.closeChat(); }; i.onblur = () => this.closeChat(); setTimeout(() => i.focus(), 0);
  }
  closeChat() { const i = this.chat; if (!i) return; this.chat = null; i.remove(); if (this.W.ui.over === 'chat') this.W.ui.over = null; if (this.W.ui.playing && !document.pointerLockElement) this.W.ui.lock(); }
  line(who, text, col) { if (!text) return; const root = this.W.ui.$?.hud; if (!root) return; if (!this.log) { this.log = document.createElement('div'); this.log.className = 'chatlog'; root.append(this.log); } const d = document.createElement('div'), b = document.createElement('b'); b.textContent = who; b.style.color = col; d.append(b, ' ' + text); this.log.append(d); while (this.log.children.length > 6) this.log.firstChild.remove(); setTimeout(() => d.remove(), 14000); this.W.sfxRaw?.play('ui_tick'); }
  // Arms that hold something forward: called by the body after its own movement, before it is drawn
  arms(q) { const u = q.arms || q.pup, P = q.pose; if (!u?.arm) { q.gunIn = null; return; } q.gunJoin ||= q => this.W.people.join(q); if (u.gun === 'hands' && MOVE.on) { q.gunIn = null; if (q.grips) this.W.people.crowd.grip?.(q.slot, q.grips = 0); return; } /* fists: Boxer in motion.js */ q.grips = 1; this.W.people.crowd.grip?.(q.slot, 1); if (stance(q, u)) { this.W.people.join(q); settle(q); return; } const a = (u.pitch || 0) * .8 - (u.sw > 0 ? sin(u.sw / .38 * PI) * 1.1 : 0); Q.setFromAxisAngle(UP, q.yaw); P.R[UAR].copy(Q).multiply(Q2.setFromAxisAngle(X, .75 + a)); P.R[FAR].copy(Q).multiply(Q2.setFromAxisAngle(X, 1.5 + a)); P.R[HAR].copy(P.R[FAR]); if (u.two) { P.R[UAL].copy(Q).multiply(Q2.setFromAxisAngle(UP, -.25)).multiply(Q2.setFromAxisAngle(X, 1 + a)); P.R[FAL].copy(Q).multiply(Q2.setFromAxisAngle(UP, -.62)).multiply(Q2.setFromAxisAngle(X, 1.5 + a)); P.R[HAL].copy(P.R[FAL]); } this.W.people.join(q); }
}

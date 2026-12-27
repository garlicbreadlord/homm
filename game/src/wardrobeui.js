// The screens of wardrobe.js: the player editor, the clothes shop and the barber. A sheet of choices on the table and beside it a
// large print, through which one looks at the player in the game's own picture (W.wardrobe.rect says where that is).
//   W.fit = new WardrobeUI(W)   open('edit' | 'clothes' | 'barber')   shut(keep)
const TITLE = { edit: 'Your player', clothes: 'Try it on', barber: 'At the barber' }, TABS = { who: 'Person', hair: 'Hair', clothes: 'Clothes' };
const TILT = 1.2, PIC = { x: 93.5, y: 6.5, w: 56, h: 66 }; // the picture in the large print, in units of the scene (160 by 90)
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const but = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = f; return b; };
export class WardrobeUI {
  constructor(W) {
    this.W = W; const root = W.ui?.root; if (!root?.nodeType) return;
    const e = this.el = el('div', 'fit'), s = el('div', 'scene'); e.hidden = true; e.setAttribute('role', 'dialog'); this.wood = el('div', 'fit-wood');
    this.h = el('h1'); this.tabs = el('nav', 'fit-tabs'); this.list = el('div', 'fit-list'); this.sum = el('div', 'note fit-bill'); this.print = el('div', 'fit-print'); this.name = el('b'); this.print.append(this.name, el('span', '', 'Drag to turn, wheel to come closer'));
    const foot = el('footer', 'fit-foot'); this.ok = but('note', '', () => this.shut(true)); this.any = but('', 'Surprise me', () => { W.wardrobe.frame(null); W.wardrobe.shuffle(); this.sound(); }); foot.append(this.ok, this.any, but('', 'Cancel', () => this.shut(false)));
    s.append(this.h, this.tabs, this.list, foot, this.sum, this.print); e.append(this.wood, s); root.append(e);
    let x = null; const P = this.print; P.onpointerdown = v => { x = v.clientX; P.setPointerCapture(v.pointerId); }; P.onpointermove = v => { if (x !== null) { W.wardrobe.turn((v.clientX - x) * .009); x = v.clientX; } }; P.onpointerup = P.onpointercancel = () => { x = null; };
    P.addEventListener('wheel', v => W.wardrobe.frame(v.deltaY < 0 ? 'head' : 'body'), { passive: true }); addEventListener('resize', () => { if (!e.hidden) this.place(); });
  }
  sound() { this.W.sfx?.play('cloth', {}); }
  // The hole in the table, a little under the paper's edge all round, and where the player stands in the window
  place() {
    const w = innerWidth, h = innerHeight, u = Math.min(w / 160, h / 90), ox = (w - 160 * u) / 2, oy = (h - 90 * u) / 2, cx = ox + (PIC.x + PIC.w / 2) * u, cy = oy + (PIC.y + PIC.h / 2) * u, a = TILT * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const at = (x, y) => { x *= (PIC.w / 2 + .6) * u; y *= (PIC.h / 2 + .6) * u; return `${(cx + x * c - y * s).toFixed(1)}px ${(cy + x * s + y * c).toFixed(1)}px`; }, first = at(-1, -1);
    this.wood.style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${first},${at(1, -1)},${at(1, 1)},${at(-1, 1)},${first})`;
    this.W.wardrobe.rect = { x: (cx - PIC.w / 2 * u) / w, y: (cy - PIC.h / 2 * u) / h, w: PIC.w * u / w, h: PIC.h * u / h };
  }
  open(mode = 'edit') {
    const W = this.W, D = W.wardrobe, ui = W.ui; if (!this.el || !D.open(mode, () => this.gone())) return false;
    this.title = ui.$?.title && !ui.$.title.hidden; if (this.title) ui.$.title.hidden = true;
    ui.wardOpen = true; ui.releaseAll?.(); document.exitPointerLock?.(); ui.root.classList.add('in-map'); this.el.hidden = false; this.h.textContent = TITLE[mode];
    this.place(); D.onChange = () => this.draw(); this.tab = D.kinds()[0].g; this.any.hidden = mode !== 'edit'; this.draw(); this.list.scrollTop = 0; return true;
  }
  draw() {
    const D = this.W.wardrobe, K = D.kinds(), G = [...new Set(K.map(k => k.g))], y = this.list.scrollTop, f = document.activeElement?.dataset?.fit; if (!G.includes(this.tab)) this.tab = G[0];
    this.tabs.hidden = G.length < 2; this.el.classList.toggle('bare', G.length < 2); this.tabs.replaceChildren(...G.map(g => { const b = but('', TABS[g] || g, () => { this.tab = g; D.frame(g === 'clothes' ? 'body' : 'head'); this.draw(); this.list.scrollTop = 0; }); b.dataset.fit = 'tab' + g; b.setAttribute('aria-pressed', g === this.tab); return b; }));
    this.list.replaceChildren(...K.filter(k => k.g === this.tab).map(k => {
      const s = el('section'), r = el('div', 'fit-row'), now = k.options.find(o => o.id === k.value), sw = k.options.some(o => o.color), face = k.options.some(o => o.pic); r.classList.toggle('faces', face); s.append(el('h3', '', k.n), r); if (sw && now) s.firstChild.append(el('em', '', now.n + (now.p ? `, $${now.p}` : '')));
      for (const o of k.options) {
        const b = but(sw ? 'dab' : 'opt', null, () => { D.frame(null); D.set(k.id, o.id); this.sound(); }); b.dataset.fit = k.id + o.id; b.setAttribute('aria-pressed', o.id === k.value);
        if (sw) { b.style.setProperty('--c', o.color); b.title = o.n + (o.p ? `, $${o.p}` : ''); b.setAttribute('aria-label', b.title); } else { if (o.pic) { const i = el('i'); i.style.backgroundImage = `url("${o.pic}")`; b.append(i); } b.append(o.n); if (o.p) b.append(el('small', '', `$${o.p}`)); }
        r.append(b);
      }
      return s;
    })); this.list.scrollTop = y; if (f) this.el.querySelector(`[data-fit="${f}"]`)?.focus({ preventScroll: true });
    const who = D.look.who, b = D.bill(), free = D.on.mode === 'edit', N = free && K[0].id === 'who' && K[0].options.find(o => o.id === who)?.n; if (N) this.called = N; this.name.textContent = this.called || 'You';
    this.sum.hidden = free; this.sum.replaceChildren(...b.lines.map(l => { const p = el('p', '', l.n); p.append(el('b', '', `$${l.p}`)); return p; }), Object.assign(el('p', 'all', b.short ? `You are $${b.short} short` : b.sum ? `Together, of your $${b.cash}` : `You have $${b.cash}`)));
    if (b.sum) this.sum.lastChild.append(el('b', '', `$${b.sum}`)); this.ok.textContent = free ? 'Save' : b.sum ? `Pay $${b.sum}` : 'Done'; this.ok.disabled = !!b.short;
  }
  shut(keep) { this.W.wardrobe.close(keep); }
  gone() { const ui = this.W.ui; this.el.hidden = true; ui.wardOpen = false; ui.root.classList.remove('in-map'); if (this.title) ui.$.title.hidden = false; else ui.lock?.(); }
}

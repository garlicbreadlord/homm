// A plain page for wardrobe.js: rows of buttons, nothing more. The real screens take its place; they need only the same calls.
//   W.fit = new WardrobeUI(W)   open('edit' | 'clothes' | 'barber')   shut(keep)
const TITLE = { edit: 'Your character', clothes: 'Try it on', barber: 'At the barber' };
const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), text == null ? {} : { textContent: text }, props);
export class WardrobeUI {
  constructor(W) {
    this.W = W; const root = W.ui?.root; if (!root?.nodeType) return;
    const e = this.el = el('div', null, { className: 'fit', hidden: true }), page = el('div', null, { className: 'fit-list' }), foot = el('footer');
    this.h = el('h2'); this.list = el('div'); this.sum = el('p'); this.ok = el('button', '', { type: 'button', onclick: () => this.shut(true) });
    foot.append(this.sum, this.ok, el('button', 'Cancel', { type: 'button', onclick: () => this.shut(false) })); page.append(this.h, this.list, foot); e.append(page); root.append(e);
    let x = null; e.addEventListener('pointerdown', v => { if (v.target === e) { x = v.clientX; e.setPointerCapture(v.pointerId); } });
    e.addEventListener('pointermove', v => { if (x !== null) { W.wardrobe.turn((v.clientX - x) * .009); x = v.clientX; } }); e.addEventListener('pointerup', () => { x = null; });
    e.addEventListener('wheel', v => { if (v.target === e) W.wardrobe.frame(v.deltaY < 0 ? 'head' : 'body'); }, { passive: true });
  }
  open(mode = 'edit') {
    const W = this.W, D = W.wardrobe, ui = W.ui; if (!this.el || !D.open(mode, () => this.gone())) return false;
    this.title = ui.$?.title && !ui.$.title.hidden; if (this.title) ui.$.title.hidden = true;
    ui.wardOpen = true; ui.releaseAll?.(); document.exitPointerLock?.(); ui.root.classList.add('in-map'); this.el.hidden = false; this.h.textContent = TITLE[mode];
    D.rect = { x: .34, y: .04, w: .64, h: .92 }; D.onChange = () => this.draw(); this.draw(); return true;
  }
  draw() {
    const D = this.W.wardrobe, y = this.list.scrollTop;
    this.list.replaceChildren(...D.kinds().map(k => {
      const s = el('section'), r = el('div'); s.append(el('h3', k.n), r);
      for (const o of k.options) { const b = el('button', o.n + (o.p ? ` $${o.p}` : ''), { type: 'button', onclick: () => { D.set(k.id, o.id); this.W.sfx?.play('cloth', {}); } }); b.setAttribute('aria-pressed', o.id === k.value); if (o.pic) { b.className = 'fit-face'; b.prepend(el('img', null, { src: o.pic, alt: '' })); } if (o.color) b.style.borderLeft = `14px solid ${o.color}`; r.append(b); }
      return s;
    })); this.list.scrollTop = y;
    const b = D.bill(), free = D.on.mode === 'edit'; this.sum.textContent = free ? '' : b.short ? `$${b.sum}. You are $${b.short} short` : b.sum ? `$${b.sum} of your $${b.cash}` : `You have $${b.cash}`;
    this.ok.textContent = free ? 'Done' : b.sum ? 'Pay and keep it' : 'Keep it'; this.ok.disabled = !!b.short;
  }
  shut(keep) { this.W.wardrobe.close(keep); }
  gone() { const ui = this.W.ui; this.el.hidden = true; ui.wardOpen = false; ui.root.classList.remove('in-map'); if (this.title) ui.$.title.hidden = false; else ui.lock?.(); }
}

// What the app adds to the game's own menus: quitting, full screen, and a plain word about playing with friends.
// It works on the finished menus from outside, so the game's own files need no change. build.mjs checks that the hooks are still there.
const at = s => document.querySelector(s), D = window.desktop;
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };

function graphics() { // the card the game really draws with
  const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }), x = g?.getExtension('WEBGL_debug_renderer_info'), s = g ? String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : '';
  g?.getExtension('WEBGL_lose_context')?.loseContext();
  const name = (/^ANGLE \([^,]*,\s*(.+?)(?:\s*\(0x[0-9a-f]+\))?(?:\s+Direct3D.*|,.*)?\)$/i.exec(s)?.[1] || s || 'none found').trim();
  return { name, soft: !g || /swiftshader|basic render|llvmpipe|software/i.test(s) };
}

function add() {
  const mm = at('.mm'), pause = at('[data-r=quit]'), set = at('section[data-p=settings]'), fr = at('section[data-mp=friends]'), frb = at('[data-pg=friends]'), G = graphics();
  mm.append(el('button', { textContent: 'Quit game', id: 'app-quit', onclick: () => D.quit() }));
  pause.after(el('button', { className: 'btn', textContent: 'Quit game', id: 'app-quit2', onclick: () => D.quit() }));
  const box = el('input', { type: 'checkbox', id: 'app-full', onchange: () => D.setFull(box.checked) }); box.setAttribute('role', 'switch');
  set.prepend(el('label', { className: 'row' }, el('span', { textContent: 'Full screen (F11)' }), box));
  set.append(el('div', { className: 'row' }, el('span', { textContent: 'Graphics card' }), el('span', { id: 'app-gpu', textContent: G.name })));
  D.isFull().then(v => { box.checked = v; }); D.onFull(v => { box.checked = v; });
  if (frb) frb.append(el('small', { textContent: 'Not in the app yet' }));
  if (fr) fr.replaceChildren(el('h2', { textContent: 'Play with friends' }), el('p', { textContent: 'This does not work in the Windows app yet. The app runs only on this PC and has no way to reach other players.' }), el('p', { textContent: 'Story and Free play work in full without it.' }));
  if (G.soft) mm.parentElement.append(el('p', { id: 'app-soft', textContent: 'Windows is not letting the game use your graphics card, so it will run very slowly. Updating the graphics driver usually fixes this.', style: 'max-width:34ch;margin-top:18px;color:#ffd95e;font-size:15px' }));
}
// The menus are made while the game loads
const ready = () => at('.mm') && at('[data-r=friends]')?.childElementCount && window.W_?.ready;
const t = setInterval(() => { if (!ready()) return; clearInterval(t); add(); }, 60);

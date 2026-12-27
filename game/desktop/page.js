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

// The app starts without a frame limit, so the pace is kept here: none while playing, 60 a second in menus and in the background
// (nothing moves there that needs more, and the card stays cool), the screen's own rate while the limit is switched on.
const pace = { limit: false, synced: true, hz: 60, waiting: () => 0 };
{ const raf = window.requestAnimationFrame.bind(window), q = new Map(); let id = 0, on = false, last = 0;
  const gap = () => { const W = window.W_; if (pace.synced) return 0; if (!W?.play || W.paused || W.ui?.menuOpen || !document.hasFocus()) return 1000 / 60; return pace.limit ? 1000 / pace.hz : 0; };
  // Without the screen's rate nothing makes the game wait for the graphics card: on a slow one thousands of frames would queue up and every move
  // would show seconds late. So at most two frames are on their way at any time.
  const F = []; let g = null;
  const mark = () => { g ||= window.W_?.R?.getContext(); const s = g?.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (s) { g.flush(); F.push([s, performance.now()]); } };
  const full = () => { while (F.length && (g.isContextLost() || g.getSyncParameter(F[0][0], g.SYNC_STATUS) === g.SIGNALED || performance.now() - F[0][1] > 2000)) g.deleteSync(F.shift()[0]); return F.length > 1; };
  const next = () => { on = true; raf(tick); };
  function tick(t) { if (!pace.synced && full()) { setTimeout(next, 0); return; }
    const w = gap(), left = last + w - t; if (w && left > .3) { if (left > 3) setTimeout(next, left - 2); else next(); return; }
    last = w ? Math.max(last + w, t - w) : t; on = false; const run = [...q.values()]; q.clear(); for (const f of run) try { f(t); } catch (e) { reportError(e); } if (!pace.synced) mark(); }
  // Windows can reset the graphics card, after a driver update for one. The old frames never arrive then, and the game shows its stop page
  addEventListener('webglcontextlost', e => { if (e.target.id !== 'view') return; F.length = 0; setTimeout(() => { const p = at('#fail p'); if (p) p.textContent = 'Windows reset the graphics card, so the picture is gone. Your story progress and settings are saved.'; }, 0); }, true);
  pace.waiting = () => F.length; window.appPace = pace;
  window.requestAnimationFrame = f => { q.set(++id, f); if (!on) next(); return id; }; window.cancelAnimationFrame = i => { q.delete(i); }; }

// An open world is saved every 20 seconds, so once more on the way out. preload.cjs hands the last state to the app's own file after this
const keep = () => { try { window.W_?.worlds?.keep(); } catch (e) { reportError(e); } }, quit = () => { keep(); D.quit(); };
addEventListener('beforeunload', keep);

function add() {
  const mm = at('.mm'), pause = at('[data-r=quit]'), set = at('section[data-p=graphics]'), fr = at('section[data-mp=friends]'), frb = at('[data-pg=friends]'), G = graphics();
  // with Quit game the menu is longer than a low window: smaller there, then in two columns, so nothing falls off the bottom
  document.head.append(el('style', { textContent: `@media (max-height:900px){.title{padding-block:24px}.tin{gap:14px}.title h1{font-size:clamp(34px,7.5vh,56px);white-space:nowrap}.title h1 br{display:none}.ui .mm{gap:0}.ui .mm button{min-height:38px;padding-block:3px;font-size:19px}.mm small{font-size:13px}}
    @media (max-height:680px){.ui .mm{grid-template-columns:auto auto;column-gap:18px}}` }));
  mm.append(el('button', { textContent: 'Quit game', id: 'app-quit', onclick: quit }));
  pause.after(el('button', { className: 'btn', textContent: 'Quit game', id: 'app-quit2', onclick: quit }));
  const box = el('input', { type: 'checkbox', id: 'app-full', onchange: () => D.setFull(box.checked) }); box.setAttribute('role', 'switch');
  set.prepend(el('label', { className: 'row' }, el('span', { textContent: 'Full screen (F11)' }), box));
  const lim = el('input', { type: 'checkbox', id: 'app-limit', onchange: () => { pace.limit = lim.checked; D.setLimit(lim.checked); } }); lim.setAttribute('role', 'switch');
  set.querySelector('label.row').after(el('label', { className: 'row' }, el('span', { textContent: 'Limit frame rate' }, el('small', { textContent: 'Turn on if the picture tears or the PC runs hot. Tearing stops the next time you open the game.', style: 'display:block;opacity:.7;font-size:13px' })), lim));
  D.rate().then(r => { Object.assign(pace, r); lim.checked = r.limit; });
  if (!at('[data-r=card]')) set.append(el('div', { className: 'row' }, el('span', { textContent: 'Graphics card' }), el('span', { textContent: G.name })));
  else if (G.soft && W_.perf?.tell) { const tell = W_.perf.tell.bind(W_.perf); W_.perf.tell = () => { tell(); at('[data-r=card]').textContent = `No graphics card in use (${G.name}). Update the graphics driver, then open the game again.`; }; W_.perf.tell(); }
  D.isFull().then(v => { box.checked = v; }); D.onFull(v => { box.checked = v; });
  if (frb) frb.append(el('small', { textContent: 'Not in the app yet' }));
  if (fr) fr.replaceChildren(el('h2', { textContent: 'Play with friends' }), el('p', { textContent: 'This does not work in the Windows app yet. The app runs only on this PC and has no way to reach other players.' }), el('p', { textContent: 'Story and Free play work in full without it.' }));
  if (G.soft) mm.parentElement.append(el('p', { id: 'app-soft', textContent: 'Windows is not letting the game use your graphics card, so it will run very slowly. Updating the graphics driver usually fixes this.', style: 'max-width:34ch;margin-top:18px;color:#ffd95e;font-size:15px' }));
}
// The menus are made while the game loads
const ready = () => at('.mm') && at('[data-r=friends]')?.childElementCount && window.W_?.ready;
const t = setInterval(() => { if (!ready()) return; clearInterval(t); add(); }, 60);

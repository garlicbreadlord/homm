// The Windows app: one window that runs the built game from its own files. It reaches the internet for one thing only: playing with friends (friends.js),
// and only the servers in hosts.json, which build.mjs writes. Nothing is contacted before somebody joins a room.
const { app, BrowserWindow, protocol, session, ipcMain, dialog, Menu, screen } = require('electron');
const fs = require('node:fs'), path = require('node:path');

const ROOT = path.join(__dirname, 'game'), HOME = 'game://town/index.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };

app.setName('HOMM Town'); // saves live in %APPDATA%\HOMM Town, so a newer version keeps them
app.setPath('userData', process.env.HOMM_DATA || path.join(app.getPath('appData'), 'HOMM Town'));
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
for (const s of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(s); // nothing calls home
const HOSTS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'hosts.json'), 'utf8')); } catch { return { relays: [], stun: [] }; } })();
const RELAY = /^ws:\/\/127\.0\.0\.1:\d+$/.test(process.env.HOMM_RELAY || '') ? process.env.HOMM_RELAY : ''; // friends_check.mjs tests with a relay of its own. *.local: friends in the same house find each other that way
app.commandLine.appendSwitch('host-resolver-rules', ['MAP * ~NOTFOUND', 'EXCLUDE *.local', ...[...HOSTS.relays, ...HOSTS.stun].map(h => 'EXCLUDE ' + h), ...(RELAY ? ['EXCLUDE 127.0.0.1'] : [])].join(' , '));
Menu.setApplicationMenu(null); // also drops Ctrl+W and Ctrl+R: Ctrl is crouch and W is forward

protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

const stateFile = () => path.join(app.getPath('userData'), 'window.json');
let state = { full: true, limit: false, width: 1280, height: 720 }, win = null, saveTimer = 0;
function loadState() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    for (const k of ['full', 'limit']) if (typeof s[k] === 'boolean') state[k] = s[k];
    for (const k of ['width', 'height']) if (s[k] >= 480 && s[k] <= 16000) state[k] = Math.round(s[k]);
  } catch { /* first start */ }
}
function saveState() { try { fs.writeFileSync(stateFile(), JSON.stringify(state)); } catch { /* the game still runs */ } }

loadState(); // before the window: whether frames wait for the screen can only be chosen while Chromium starts
const synced = state.limit; if (!synced) for (const s of ['disable-frame-rate-limit', 'disable-gpu-vsync']) app.commandLine.appendSwitch(s);

// Story progress and settings, kept in a file as well: Chromium's own storage has come up empty when the app was opened again right after closing.
// preload.cjs sends every change and puts back what is missing before the game reads it. The file before the last one stays as saves.old.json
const savesFile = (n = 'saves.json') => path.join(app.getPath('userData'), n);
const okSaves = o => !!o && typeof o === 'object' && !Array.isArray(o) && Object.entries(o).every(([k, v]) => /^homm-/.test(k) && typeof v === 'string');
function readSaves() { for (const n of ['saves.json', 'saves.old.json']) try { const o = JSON.parse(fs.readFileSync(savesFile(n), 'utf8')); if (okSaves(o)) return o; } catch { /* the next one */ } return {}; }
function writeSaves(o) {
  if (!okSaves(o) || !Object.keys(o).length) return; const t = savesFile('saves.new.json');
  try { const f = fs.openSync(t, 'w'); try { fs.writeSync(f, JSON.stringify(o)); fs.fsyncSync(f); } finally { fs.closeSync(f); } try { fs.renameSync(savesFile(), savesFile('saves.old.json')); } catch { /* none yet */ } fs.renameSync(t, savesFile()); } catch (e) { console.error('saves:', e.message); }
}

function serve(req) {
  const u = new URL(req.url), f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname)));
  if (u.host !== 'town' || !f.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
  try { return new Response(fs.readFileSync(f), { headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } }); } catch { return new Response('', { status: 404 }); }
}

function setFull(on) { state.full = on; saveState(); win?.setFullScreen(on); }

function open() {
  win = new BrowserWindow({
    title: 'HŌMM Town', width: state.width, height: state.height, minWidth: 800, minHeight: 500, useContentSize: true, fullscreen: state.full, backgroundColor: '#0f1a22', show: false,
    ...(process.platform !== 'win32' && { icon: path.join(__dirname, 'icon.png') }),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, ...(RELAY && { additionalArguments: ['--homm-relay=' + RELAY] }), devTools: !app.isPackaged || !!process.env.HOMM_DEV },
  });
  const wc = win.webContents;
  win.once('ready-to-show', () => { win.show(); win.focus(); });
  win.on('resize', () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { if (!win || win.isFullScreen() || win.isMaximized() || win.isMinimized()) return; [state.width, state.height] = win.getContentSize(); saveState(); }, 400); });
  for (const [e, on] of [['enter-full-screen', true], ['leave-full-screen', false]]) win.on(e, () => { state.full = on; saveState(); wc.send('full', on); });
  win.on('closed', () => { win = null; });
  wc.on('page-title-updated', e => e.preventDefault());
  wc.on('will-prevent-unload', e => e.preventDefault()); // the game asks before closing while crouched, which only a browser tab needs
  wc.on('will-navigate', (e, url) => { if (!url.startsWith('game://town/')) e.preventDefault(); });
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && !i.isAutoRepeat && (i.key === 'F11' || (i.key === 'Enter' && i.alt))) { e.preventDefault(); setFull(!win.isFullScreen()); } });
  wc.on('render-process-gone', async (e, d) => {
    if (d.reason === 'clean-exit' || !win) return;
    console.error('page stopped:', d.reason, d.exitCode);
    const r = await dialog.showMessageBox(win, { type: 'error', message: 'The game stopped', detail: `Your story progress and settings are saved. (${d.reason})`, buttons: ['Start again', 'Quit'], noLink: true });
    if (r.response === 0) wc.reload(); else app.quit();
  });
  wc.loadURL(HOME + (process.env.HOMM_HASH || ''));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    const s = session.defaultSession; s.setSpellCheckerEnabled(false); s.setSpellCheckerLanguages([]); s.setSpellCheckerDictionaryDownloadURL('game://none/'); /* it would fetch a dictionary */ protocol.handle('game', serve);
    const friend = u => { try { const q = new URL(u); return (q.protocol === 'wss:' && !q.port && HOSTS.relays.includes(q.hostname)) || (!!RELAY && q.origin === RELAY); } catch { return false; } };
    s.webRequest.onBeforeRequest((d, go) => go({ cancel: !/^(game|blob|data|devtools):/.test(d.url) && !friend(d.url) }));
    const may = p => p === 'pointerLock' || p === 'fullscreen' || p === 'keyboardLock';
    s.setPermissionRequestHandler((w, p, go) => go(may(p))); s.setPermissionCheckHandler((w, p) => may(p));
    const mine = e => !!win && e.sender === win.webContents;
    ipcMain.on('quit', e => { if (mine(e)) app.quit(); });
    ipcMain.on('full', (e, on) => { if (mine(e)) setFull(!!on); });
    ipcMain.on('saves-read', e => { e.returnValue = mine(e) ? readSaves() : {}; });
    ipcMain.on('saves', (e, o) => { if (mine(e)) writeSaves(o); e.returnValue = 1; });
    ipcMain.on('limit', (e, on) => { if (mine(e)) { state.limit = !!on; saveState(); } });
    ipcMain.handle('is-full', () => !!win?.isFullScreen());
    ipcMain.handle('rate', () => ({ limit: state.limit, synced, hz: (win && screen.getDisplayMatching(win.getBounds()).displayFrequency) || 60 }));
    open();
  });
  // Saves reach the disk a little later by themselves. So they are written out every few seconds, and the app stays a moment after its window is gone
  let done = false; const flush = () => session.defaultSession.flushStorageData(); app.whenReady().then(() => setInterval(flush, 5000));
  app.on('before-quit', e => { if (done || !app.isReady()) return; e.preventDefault(); flush(); win?.destroy(); win = null; setTimeout(flush, 100); setTimeout(() => { done = true; app.quit(); }, 1000); });
  app.on('window-all-closed', () => app.quit());
}

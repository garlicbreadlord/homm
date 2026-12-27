const { contextBridge, ipcRenderer } = require('electron');
// See the saves in main.cjs
if (location.protocol === 'game:') {
  const now = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('homm-')) o[k] = localStorage.getItem(k); } return o; };
  const kept = ipcRenderer.sendSync('saves-read'); for (const k in kept) if (localStorage.getItem(k) === null) localStorage.setItem(k, kept[k]);
  // looked at every second, so only a change costs anything: the save of a world can be a few hundred thousand letters
  let last = {}; const same = (a, b) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(i => a[i] === b[i]); };
  const send = sync => { const o = now(); if (same(o, last)) return; last = o; sync ? ipcRenderer.sendSync('saves', o) : ipcRenderer.send('saves', o); };
  send(); setInterval(() => send(), 1000); addEventListener('pagehide', () => send(true)); addEventListener('beforeunload', () => send(true));
}

contextBridge.exposeInMainWorld('desktop', {
  relays: process.argv.filter(a => a.startsWith('--homm-relay=')).map(a => a.slice(13)), // only in tests
  quit: () => { dispatchEvent(new Event('pagehide')); ipcRenderer.send('quit'); },
  setFull: on => ipcRenderer.send('full', !!on),
  isFull: () => ipcRenderer.invoke('is-full'),
  setLimit: on => ipcRenderer.send('limit', !!on),
  rate: () => ipcRenderer.invoke('rate'), // {limit: wanted, synced: frames wait for the screen since the start, hz}
  onFull: f => { ipcRenderer.on('full', (e, on) => f(!!on)); },
});

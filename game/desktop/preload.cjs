const { contextBridge, ipcRenderer } = require('electron');
// See the saves in main.cjs
if (location.protocol === 'game:') {
  const now = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('homm-')) o[k] = localStorage.getItem(k); } return o; };
  const kept = ipcRenderer.sendSync('saves-read'); for (const k in kept) if (localStorage.getItem(k) === null) localStorage.setItem(k, kept[k]);
  let last = ''; const send = sync => { const o = now(), s = JSON.stringify(o); if (s === last) return; last = s; sync ? ipcRenderer.sendSync('saves', o) : ipcRenderer.send('saves', o); };
  send(); setInterval(() => send(), 1000); addEventListener('pagehide', () => send(true)); addEventListener('beforeunload', () => send(true));
}

contextBridge.exposeInMainWorld('desktop', {
  quit: () => { dispatchEvent(new Event('pagehide')); ipcRenderer.send('quit'); },
  setFull: on => ipcRenderer.send('full', !!on),
  isFull: () => ipcRenderer.invoke('is-full'),
  setLimit: on => ipcRenderer.send('limit', !!on),
  rate: () => ipcRenderer.invoke('rate'), // {limit: wanted, synced: frames wait for the screen since the start, hz}
  onFull: f => { ipcRenderer.on('full', (e, on) => f(!!on)); },
});

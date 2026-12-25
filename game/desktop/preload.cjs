const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  quit: () => ipcRenderer.send('quit'),
  setFull: on => ipcRenderer.send('full', !!on),
  isFull: () => ipcRenderer.invoke('is-full'),
  setLimit: on => ipcRenderer.send('limit', !!on),
  rate: () => ipcRenderer.invoke('rate'), // {limit: wanted, synced: frames wait for the screen since the start, hz}
  onFull: f => { ipcRenderer.on('full', (e, on) => f(!!on)); },
});

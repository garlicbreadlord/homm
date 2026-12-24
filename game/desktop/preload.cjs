const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  quit: () => ipcRenderer.send('quit'),
  setFull: on => ipcRenderer.send('full', !!on),
  isFull: () => ipcRenderer.invoke('is-full'),
  onFull: f => { ipcRenderer.on('full', (e, on) => f(!!on)); },
});

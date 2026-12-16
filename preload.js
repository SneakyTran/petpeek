const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pet', {
  geometry: () => ipcRenderer.invoke('geometry'),
  domMouse: (m) => ipcRenderer.send('dom-mouse', m),
  sendRects: (r) => ipcRenderer.send('rects', r),
  onMouse: (fn) => ipcRenderer.on('mouse', (_e, m) => fn(m)),
  onReset: (fn) => ipcRenderer.on('reset', () => fn()),
  config: () => ipcRenderer.sendSync('config:get-sync'),
  propsMoved: (list) => ipcRenderer.send('props-moved', list),
  onConfig: (fn) => ipcRenderer.on('config', (_e, c) => fn(c)),
  onWallpaper: (fn) => ipcRenderer.on('wallpaper', (_e, w) => fn(w)),
});

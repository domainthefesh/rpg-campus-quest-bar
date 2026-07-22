const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rpgCampus', {
  storage: {
    load: () => ipcRenderer.invoke('storage:load'),
    save: (state) => ipcRenderer.invoke('storage:save', state),
    onChanged: (callback) => {
      const listener = (_event, state) => callback(state);
      ipcRenderer.on('storage:changed', listener);
      return () => ipcRenderer.removeListener('storage:changed', listener);
    },
  },
  window: {
    close: () => ipcRenderer.invoke('window:close'),
    minimize: () => ipcRenderer.invoke('window:minimize'),
    togglePin: (shouldPin) => ipcRenderer.invoke('window:toggle-pin', shouldPin),
    toggleFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
    openMain: (options) => ipcRenderer.invoke('window:open-main', options),
    openMap: () => ipcRenderer.invoke('window:open-map'),
    showTracker: () => ipcRenderer.invoke('window:show-tracker'),
  },
});

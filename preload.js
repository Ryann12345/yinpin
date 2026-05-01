const { contextBridge, ipcRenderer } = require('electron');

console.log('[Preload] preload.js 加载');

contextBridge.exposeInMainWorld('electronAPI', {
  selectAudioFile: () => {
    console.log('[Preload] 调用 select-audio-file');
    return ipcRenderer.invoke('select-audio-file');
  },
  getAudioFileUrl: (filePath) => {
    console.log('[Preload] 调用 get-audio-file-url:', filePath);
    return ipcRenderer.invoke('get-audio-file-url', filePath);
  },
  saveJsonReport: (data) => {
    console.log('[Preload] 调用 save-json-report');
    return ipcRenderer.invoke('save-json-report', data);
  },
  minimizeWindow: () => {
    console.log('[Preload] 调用 minimize-window');
    return ipcRenderer.invoke('minimize-window');
  },
  maximizeWindow: () => {
    console.log('[Preload] 调用 maximize-window');
    return ipcRenderer.invoke('maximize-window');
  },
  closeWindow: () => {
    console.log('[Preload] 调用 close-window');
    return ipcRenderer.invoke('close-window');
  }
});

console.log('[Preload] electronAPI 已暴露到 window');
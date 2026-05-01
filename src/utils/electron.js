export const isElectron = () => {
  return typeof window !== 'undefined' && window.electronAPI !== undefined;
};

export const electronAPI = {
  selectAudioFile: async () => {
    console.log('[Electron API] selectAudioFile 被调用');
    console.log('[Electron API] isElectron:', isElectron());
    console.log('[Electron API] window.electronAPI:', window.electronAPI);
    
    if (isElectron()) {
      console.log('[Electron API] Electron 环境，调用 IPC');
      try {
        const result = await window.electronAPI.selectAudioFile();
        console.log('[Electron API] IPC 返回:', result);
        return result;
      } catch (error) {
        console.error('[Electron API] IPC 错误:', error);
        throw error;
      }
    }
    
    console.log('[Electron API] 非 Electron 环境，使用 fallback input[type=file]');
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.mp3,.wav,.ogg,.flac,.m4a';
      input.style.display = 'none';
      
      input.onchange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
          console.log('[Fallback] 选择文件:', file.name);
          resolve(file);
        } else {
          console.log('[Fallback] 未选择文件');
          resolve(null);
        }
        document.body.removeChild(input);
      };
      
      input.oncancel = () => {
        console.log('[Fallback] 用户取消');
        resolve(null);
        document.body.removeChild(input);
      };
      
      document.body.appendChild(input);
      console.log('[Fallback] 触发 input.click()');
      input.click();
    });
  },

  getAudioFileUrl: async (filePath) => {
    console.log('[Electron API] getAudioFileUrl 被调用:', filePath);
    
    if (isElectron() && window.electronAPI.getAudioFileUrl) {
      try {
        const result = await window.electronAPI.getAudioFileUrl(filePath);
        console.log('[Electron API] getAudioFileUrl 返回:', result);
        return result;
      } catch (error) {
        console.error('[Electron API] getAudioFileUrl 错误:', error);
        throw error;
      }
    }
    
    return null;
  },

  saveJsonReport: async (data) => {
    if (isElectron()) {
      console.log('[Electron API] 调用 saveJsonReport');
      try {
        const result = await window.electronAPI.saveJsonReport(data);
        console.log('[Electron API] saveJsonReport 返回:', result);
        return result;
      } catch (error) {
        console.error('[Electron API] saveJsonReport 错误:', error);
        throw error;
      }
    }
    
    console.log('[Fallback] 使用浏览器下载保存 JSON');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audio-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return 'downloaded';
  },

  minimizeWindow: () => {
    if (isElectron()) {
      console.log('[Electron API] 调用 minimizeWindow');
      window.electronAPI.minimizeWindow();
    } else {
      console.log('[Electron API] 非 Electron 环境，忽略 minimizeWindow');
    }
  },

  maximizeWindow: () => {
    if (isElectron()) {
      console.log('[Electron API] 调用 maximizeWindow');
      window.electronAPI.maximizeWindow();
    } else {
      console.log('[Electron API] 非 Electron 环境，忽略 maximizeWindow');
    }
  },

  closeWindow: () => {
    if (isElectron()) {
      console.log('[Electron API] 调用 closeWindow');
      window.electronAPI.closeWindow();
    } else {
      console.log('[Electron API] 非 Electron 环境，忽略 closeWindow');
    }
  }
};

export default electronAPI;
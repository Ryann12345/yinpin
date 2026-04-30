const { app, BrowserWindow, ipcMain, dialog, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');

console.log('[Main] 应用启动');
console.log('[Main] app.isPackaged:', app.isPackaged);
console.log('[Main] __dirname:', __dirname);

let mainWindow;

function createWindow() {
  console.log('[Main] 创建窗口');
  
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    frame: false,
    backgroundColor: '#0a0a0f',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: !app.isPackaged ? false : true
    }
  });

  const isDev = !app.isPackaged;
  
  console.log('[Main] 开发模式:', isDev);

  if (isDev) {
    console.log('[Main] 加载开发服务器: http://localhost:4000');
    mainWindow.loadURL('http://localhost:4000');
    mainWindow.webContents.openDevTools();
  } else {
    console.log('[Main] 加载打包文件');
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Main] 页面加载完成');
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('[Main] 页面加载失败:', errorCode, errorDescription);
  });

  mainWindow.on('closed', () => {
    console.log('[Main] 窗口关闭');
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  console.log('[Main] app 准备就绪');
  
  protocol.handle('audio-file', (request) => {
    const url = request.url.replace('audio-file://', 'file://');
    console.log('[Main] 处理音频文件请求:', url);
    return net.fetch(url);
  });
  
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

ipcMain.handle('select-audio-file', async () => {
  console.log('[Main] IPC: select-audio-file 被调用');
  
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [
        { name: '音频文件', extensions: ['mp3', 'wav', 'ogg', 'flac', 'm4a'] },
        { name: '所有文件', extensions: ['*'] }
      ]
    });
    
    console.log('[Main] dialog.showOpenDialog 结果:', result);
    
    if (result.canceled || result.filePaths.length === 0) {
      console.log('[Main] 用户取消了文件选择');
      return null;
    }
    
    const filePath = result.filePaths[0];
    console.log('[Main] 选择的文件:', filePath);
    
    return {
      path: filePath,
      name: path.basename(filePath)
    };
  } catch (error) {
    console.error('[Main] select-audio-file 错误:', error);
    throw error;
  }
});

ipcMain.handle('get-audio-file-url', async (event, filePath) => {
  console.log('[Main] IPC: get-audio-file-url 被调用:', filePath);
  
  try {
    const stats = fs.statSync(filePath);
    if (!stats.isFile()) {
      throw new Error('不是有效的文件');
    }
    
    const fileUrl = `audio-file://${filePath.replace(/\\/g, '/')}`;
    console.log('[Main] 返回音频 URL:', fileUrl);
    
    return {
      success: true,
      url: fileUrl,
      name: path.basename(filePath),
      size: stats.size
    };
  } catch (error) {
    console.error('[Main] get-audio-file-url 错误:', error);
    return {
      success: false,
      error: error.message
    };
  }
});

ipcMain.handle('save-json-report', async (event, data) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出 JSON 报告',
    defaultPath: path.join(app.getPath('documents'), `audio-report-${Date.now()}.json`),
    filters: [
      { name: 'JSON 文件', extensions: ['json'] }
    ]
  });

  if (result.canceled || !result.filePath) {
    return null;
  }

  try {
    fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf-8');
    return result.filePath;
  } catch (error) {
    console.error('保存文件失败:', error);
    return null;
  }
});

ipcMain.handle('minimize-window', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.handle('maximize-window', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle('close-window', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});
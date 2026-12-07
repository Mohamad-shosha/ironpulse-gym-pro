const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

let mainWindow = null;
let apiServer = null;
let serverPort = Number(process.env.GYM_PORT || 4545);

const isDev = !app.isPackaged && (process.env.ELECTRON_DEV === '1' || process.argv.includes('--dev'));

// Enforce Single Instance: if user double-clicks Desktop icon while app is open, bring existing window to front!
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

async function startEmbeddedBackend() {
  if (app.isPackaged) {
    process.env.GYM_DATA_DIR = path.join(app.getPath('userData'), 'gym-data');
  }
  const serverEntry = pathToFileURL(path.join(__dirname, '../server/index.js')).href;
  const { startServer } = await import(serverEntry);
  apiServer = await startServer();
  if (apiServer && apiServer.actualPort) {
    serverPort = apiServer.actualPort;
  }
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    title: 'IronPulse Gym Pro — نظام إدارة الجيم الاحترافي',
    backgroundColor: '#090B10',
    icon: path.join(__dirname, '../public/assets/gym-logo.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
    mainWindow.focus();
  });

  // Open WhatsApp & external links in default system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://wa.me')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  if (isDev) {
    await mainWindow.loadURL('http://127.0.0.1:5173');
  } else {
    await mainWindow.loadURL(`http://127.0.0.1:${serverPort}`);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

if (gotLock) {
  app.whenReady().then(async () => {
    try {
      if (!isDev) {
        await startEmbeddedBackend();
      }
      await createWindow();
    } catch (err) {
      console.error('[Electron Boot Error]', err);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    if (apiServer) {
      apiServer.close();
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

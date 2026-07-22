const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { createAppWindow, snapToTopRight } = require('./window');
const { loadState, saveState } = require('./state');
const { defaultState } = require('./defaultState');

let mainWindow = null;
let trackerWindow = null;
let mapWindow = null;
let appState = defaultState();

async function bootstrapState() {
  appState = await loadState(app, defaultState());
}

function rendererPath(kind) {
  return {
    pathname: path.join(__dirname, '../renderer/index.html'),
    query: { window: kind },
  };
}

function liveWindows() {
  return BrowserWindow.getAllWindows().filter((window) => !window.isDestroyed());
}

function broadcastState() {
  liveWindows().forEach((window) => {
    window.webContents.send('storage:changed', appState);
  });
}

async function ensureMainWindow(options = {}) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    mainWindow = createAppWindow('main');
    mainWindow.on('closed', () => {
      mainWindow = null;
    });
    await mainWindow.loadFile(rendererPath('main').pathname, { query: rendererPath('main').query });
  }

  if (options.tab) {
    appState = {
      ...appState,
      ui: {
        ...appState.ui,
        activeTab: options.tab,
        editingQuestId: options.questId ?? appState.ui.editingQuestId,
      },
    };
    await saveState(app, appState);
    broadcastState();
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
  return mainWindow;
}

async function ensureTrackerWindow() {
  if (!trackerWindow || trackerWindow.isDestroyed()) {
    trackerWindow = createAppWindow('tracker');
    trackerWindow.on('closed', () => {
      trackerWindow = null;
    });
    await trackerWindow.loadFile(rendererPath('tracker').pathname, { query: rendererPath('tracker').query });
  }

  snapToTopRight(trackerWindow, 'tracker');
  trackerWindow.showInactive();
  return trackerWindow;
}

async function ensureMapWindow() {
  if (!mapWindow || mapWindow.isDestroyed()) {
    mapWindow = createAppWindow('map');
    mapWindow.on('closed', () => {
      mapWindow = null;
    });
    await mapWindow.loadFile(rendererPath('map').pathname, { query: rendererPath('map').query });
  }

  if (mapWindow.isMinimized()) {
    mapWindow.restore();
  }
  mapWindow.show();
  mapWindow.focus();
  return mapWindow;
}

function getEventWindow(event) {
  return BrowserWindow.fromWebContents(event.sender);
}

function registerIpc() {
  ipcMain.handle('storage:load', async () => appState);
  ipcMain.handle('storage:save', async (_event, nextState) => {
    appState = nextState;
    await saveState(app, appState);
    broadcastState();
    return { ok: true };
  });

  ipcMain.handle('window:close', async (event) => {
    const window = getEventWindow(event);
    if (window && !window.isDestroyed()) {
      await saveState(app, appState);
      window.close();
    }
    return { ok: true };
  });

  ipcMain.handle('window:minimize', async (event) => {
    const window = getEventWindow(event);
    if (window && !window.isDestroyed()) {
      window.minimize();
    }
    return { ok: true };
  });

  ipcMain.handle('window:toggle-pin', async (event, shouldPin) => {
    const window = getEventWindow(event);
    if (window && !window.isDestroyed()) {
      window.setAlwaysOnTop(Boolean(shouldPin), 'screen-saver');
    }
    return { ok: true };
  });

  ipcMain.handle('window:toggle-fullscreen', async (event) => {
    const window = getEventWindow(event);
    if (window && !window.isDestroyed()) {
      if (window.isMaximized()) {
        window.unmaximize();
      } else {
        window.maximize();
      }
    }
    return { ok: true };
  });

  ipcMain.handle('window:open-main', async (_event, options = {}) => {
    await ensureMainWindow(options);
    return { ok: true };
  });

  ipcMain.handle('window:open-map', async () => {
    await ensureMapWindow();
    return { ok: true };
  });

  ipcMain.handle('window:show-tracker', async () => {
    await ensureTrackerWindow();
    return { ok: true };
  });
}

app.whenReady().then(async () => {
  await bootstrapState();
  registerIpc();
  await ensureMainWindow();
  await ensureTrackerWindow();

  app.on('activate', async () => {
    await ensureMainWindow();
    await ensureTrackerWindow();
  });
});

app.on('before-quit', async () => {
  await saveState(app, appState).catch(() => {});
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

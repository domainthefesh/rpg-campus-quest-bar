const path = require('path');
const { BrowserWindow, screen } = require('electron');

const WINDOW_MARGIN = 18;

const WINDOW_PROFILES = {
  main: {
    width: 1040,
    height: 760,
    minWidth: 880,
    minHeight: 620,
    title: 'RPG Campus Quest Bar',
    alwaysOnTop: false,
    skipTaskbar: false,
    resizable: true,
  },
  tracker: {
    width: 360,
    height: 360,
    minWidth: 320,
    minHeight: 260,
    title: 'Tracked Campus Quests',
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
  },
  map: {
    width: 980,
    height: 720,
    minWidth: 820,
    minHeight: 560,
    title: 'Campus Map',
    alwaysOnTop: false,
    skipTaskbar: false,
    resizable: true,
  },
};

function getWorkArea() {
  return screen.getPrimaryDisplay().workArea;
}

function getTopRightBounds(kind = 'main') {
  const profile = WINDOW_PROFILES[kind] ?? WINDOW_PROFILES.main;
  const workArea = getWorkArea();
  const x = workArea.x + workArea.width - profile.width - WINDOW_MARGIN;
  const y = workArea.y + WINDOW_MARGIN;

  return {
    x: Math.max(workArea.x, x),
    y,
    width: Math.min(profile.width, workArea.width),
    height: Math.min(profile.height, workArea.height - WINDOW_MARGIN * 2),
  };
}

function getCenteredBounds(kind = 'map') {
  const profile = WINDOW_PROFILES[kind] ?? WINDOW_PROFILES.map;
  const workArea = getWorkArea();

  return {
    x: Math.round(workArea.x + (workArea.width - profile.width) / 2),
    y: Math.round(workArea.y + (workArea.height - profile.height) / 2),
    width: Math.min(profile.width, workArea.width),
    height: Math.min(profile.height, workArea.height),
  };
}

function createAppWindow(kind = 'main') {
  const profile = WINDOW_PROFILES[kind] ?? WINDOW_PROFILES.main;
  const bounds = kind === 'map' ? getCenteredBounds(kind) : getTopRightBounds(kind);

  const window = new BrowserWindow({
    ...bounds,
    minWidth: profile.minWidth,
    minHeight: profile.minHeight,
    title: profile.title,
    frame: false,
    transparent: true,
    resizable: profile.resizable,
    movable: true,
    alwaysOnTop: profile.alwaysOnTop,
    skipTaskbar: profile.skipTaskbar,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (kind === 'tracker') {
    window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    window.setAlwaysOnTop(true, 'screen-saver');
  }

  return window;
}

function snapToTopRight(window, kind = 'main') {
  if (!window || window.isDestroyed()) {
    return;
  }

  window.setBounds(getTopRightBounds(kind), false);
}

module.exports = {
  createAppWindow,
  snapToTopRight,
};

"use strict";
const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow, screen } = require('electron');
const { CHANNELS } = require('../shared/channels.cjs');
const {
  defaultWindowState, sanitizeWindowState, isVisibleOnDisplays, MIN_WIDTH, MIN_HEIGHT
} = require('../shared/window-state.cjs');

const DEV_URL = 'http://127.0.0.1:5174';
let mainWindow = null;

const stateFile = () => path.join(app.getPath('userData'), 'window-state.json');
const getMainWindow = () => mainWindow;

/** Reads saved bounds; falls back to defaults and drops off-screen positions. */
function loadWindowState() {
  let state;
  try { state = sanitizeWindowState(JSON.parse(fs.readFileSync(stateFile(), 'utf8'))); }
  catch { return { ...defaultWindowState }; }
  const hasPosition = 'x' in state && 'y' in state;
  if (hasPosition && !isVisibleOnDisplays(state, screen.getAllDisplays())) {
    delete state.x;
    delete state.y;
  }
  return state;
}

/** Persists size/position and maximized flag so the next launch restores them. */
function saveWindowState(win) {
  if (!win || win.isDestroyed()) return false;
  try {
    const state = { ...win.getNormalBounds(), isMaximized: win.isMaximized() };
    fs.writeFileSync(stateFile(), JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Could not save window state:', error.message);
    return false;
  }
}

/** Only the app's own page may be loaded in the window. */
function isAllowedNavigation(url, isProd) {
  return isProd ? url.startsWith('file:') : url.startsWith(DEV_URL);
}

/** Forwards an action (from menu, tray, shortcut) to the renderer. */
function send(action) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(CHANNELS.ACTION, action);
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  return true;
}

function createWindow({ isProd = false } = {}) {
  const { isMaximized, ...bounds } = loadWindowState();
  const win = new BrowserWindow({
    ...bounds,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    title: 'MediTrack Desktop',
    backgroundColor: '#F8FAFC',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });
  mainWindow = win;
  if (isMaximized) win.maximize();

  win.once('ready-to-show', () => win.show());
  win.on('resized', () => saveWindowState(win));
  win.on('moved', () => saveWindowState(win));
  win.on('close', () => saveWindowState(win));
  win.on('closed', () => { mainWindow = null; });

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => {
    if (!isAllowedNavigation(url, isProd)) event.preventDefault();
  });

  if (isProd) win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  else win.loadURL(DEV_URL);
  return win;
}

module.exports = {
  DEV_URL, createWindow, loadWindowState, saveWindowState, isAllowedNavigation,
  send, showMainWindow, getMainWindow
};

"use strict";
/**
 * Lightweight fake of the `electron` module so main-process code can be tested
 * under Jest without launching Electron. Each call to create() gives a fresh set.
 */
function create() {
  const appHandlers = {};
  const app = {
    userData: '',
    isPackaged: false,
    lockResult: true,
    getPath: jest.fn(() => app.userData),
    getVersion: jest.fn(() => '9.9.9'),
    quit: jest.fn(),
    requestSingleInstanceLock: jest.fn(() => app.lockResult),
    whenReady: jest.fn(() => Promise.resolve()),
    on: jest.fn((event, cb) => { appHandlers[event] = cb; }),
    emit: (event, ...args) => appHandlers[event](...args)
  };

  class BrowserWindow {
    constructor(options) {
      this.options = options;
      this.destroyed = false;
      this.minimized = false;
      this.maximized = false;
      this.bounds = { x: 5, y: 6, width: 1100, height: 700 };
      this.listeners = {};
      this.webContents = {
        send: jest.fn(),
        listeners: {},
        setWindowOpenHandler: jest.fn(handler => { this.openHandler = handler; }),
        on: jest.fn((event, cb) => { this.webContents.listeners[event] = cb; })
      };
      this.loadURL = jest.fn();
      this.loadFile = jest.fn();
      this.show = jest.fn();
      this.focus = jest.fn();
      this.restore = jest.fn();
      this.maximize = jest.fn(() => { this.maximized = true; });
      BrowserWindow.instances.push(this);
    }
    once(event, cb) { this.listeners[event] = cb; }
    on(event, cb) { this.listeners[event] = cb; }
    emit(event) { this.listeners[event](); }
    isDestroyed() { return this.destroyed; }
    isMinimized() { return this.minimized; }
    isMaximized() { return this.maximized; }
    getNormalBounds() { return this.bounds; }
  }
  BrowserWindow.instances = [];
  BrowserWindow.getAllWindows = jest.fn(() => BrowserWindow.instances);

  const ipcHandlers = {};
  const ipcMain = {
    handle: jest.fn((channel, fn) => { ipcHandlers[channel] = fn; }),
    invoke: (channel, event, ...args) => ipcHandlers[channel](event, ...args)
  };

  class Tray {
    constructor(icon) {
      this.icon = icon;
      this.listeners = {};
      this.setToolTip = jest.fn();
      this.setContextMenu = jest.fn();
      Tray.instances.push(this);
    }
    on(event, cb) { this.listeners[event] = cb; }
  }
  Tray.instances = [];

  class Notification {
    constructor(options) { this.options = options; this.show = jest.fn(); Notification.instances.push(this); }
  }
  Notification.instances = [];
  Notification.isSupported = jest.fn(() => true);

  const webRequest = { onHeadersReceived: jest.fn() };
  const session = {
    defaultSession: { setPermissionRequestHandler: jest.fn(), webRequest }
  };

  return {
    app,
    BrowserWindow,
    ipcMain,
    Tray,
    Notification,
    session,
    screen: { getAllDisplays: jest.fn(() => [{ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }]) },
    Menu: { buildFromTemplate: jest.fn(template => ({ template })), setApplicationMenu: jest.fn() },
    nativeImage: { createFromPath: jest.fn(() => ({ resize: jest.fn(() => 'resized-icon') })) },
    contextBridge: { exposeInMainWorld: jest.fn() },
    ipcRenderer: { invoke: jest.fn(() => Promise.resolve('ok')), on: jest.fn(), removeListener: jest.fn() }
  };
}

/** Flattens a menu template into every item that has a click handler. */
function clickableItems(template) {
  return template.flatMap(item => [
    ...(item.click ? [item] : []),
    ...(item.submenu ? clickableItems(item.submenu) : [])
  ]);
}

module.exports = { create, clickableItems };

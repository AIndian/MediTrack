"use strict";
const { app, BrowserWindow } = require('electron');
const { createWindow, send, getMainWindow, showMainWindow } = require('./window.cjs');
const { installMenu } = require('./menu.cjs');
const { registerIpc } = require('./ipc.cjs');
const { createTray } = require('./tray.cjs');
const { configureSecurity } = require('./security.cjs');
const { initUpdater, checkForUpdates } = require('./updater.cjs');

/** Application bootstrap: wires every main-process module together. */
function start(argv = process.argv) {
  const isProd = app.isPackaged || argv.includes('--prod');

  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return false;
  }
  app.on('second-instance', () => showMainWindow());

  app.whenReady().then(() => {
    configureSecurity({ isProd });
    registerIpc();
    const updater = initUpdater({ enabled: isProd && app.isPackaged });
    installMenu({ send, isMac: process.platform === 'darwin', isDev: !isProd, checkForUpdates: updater ? checkForUpdates : null });
    createWindow({ isProd });
    createTray();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow({ isProd });
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
  return true;
}

module.exports = { start, getMainWindow };

"use strict";
const path = require('node:path');
const { Tray, Menu, nativeImage, app } = require('electron');
const { send, showMainWindow } = require('./window.cjs');

/** System tray icon with quick actions. Returns the Tray so callers can destroy it. */
function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.png'));
  const tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('MediTrack Desktop');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show MediTrack', click: () => showMainWindow() },
    { label: 'Add Medication', click: () => { showMainWindow(); send('add'); } },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]));
  tray.on('click', () => showMainWindow());
  return tray;
}

module.exports = { createTray };

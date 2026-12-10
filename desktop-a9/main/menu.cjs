"use strict";
const { Menu } = require('electron');

/**
 * Builds the native menu template. `send(action)` forwards an action to the renderer.
 * Pure function of its inputs so it can be unit tested without Electron running.
 */
function buildMenuTemplate({ send, isMac = false, isDev = false, checkForUpdates = null }) {
  const goTo = (label, action, n) => ({ label, accelerator: `CmdOrCtrl+${n}`, click: () => send(action) });
  const viewItems = [
    { label: 'Search Medications', accelerator: 'CmdOrCtrl+F', click: () => send('search') },
    {
      label: 'Go To',
      submenu: [
        goTo('Dashboard', 'go-dashboard', 1),
        goTo("Today's Doses", 'go-doses', 2),
        goTo('Medications', 'go-medications', 3),
        goTo('History', 'go-history', 4),
        goTo('Settings', 'go-settings', 5)
      ]
    },
    { type: 'separator' },
    { role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
    { role: 'togglefullscreen' }
  ];
  if (isDev) viewItems.push({ role: 'toggleDevTools' });

  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Add Medication', accelerator: 'CmdOrCtrl+N', click: () => send('add') },
        { label: 'Save Medications', accelerator: 'CmdOrCtrl+S', click: () => send('save') },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }
      ]
    },
    { label: 'View', submenu: viewItems },
    { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'close' }] },
    {
      label: 'Help',
      submenu: [
        { label: 'MediTrack Help', accelerator: 'F1', click: () => send('help') },
        ...(checkForUpdates ? [{ type: 'separator' }, { label: 'Check for Updates…', click: () => checkForUpdates() }] : [])
      ]
    }
  ];
  if (isMac) template.unshift({ role: 'appMenu' });
  return template;
}

function installMenu(options) {
  const menu = Menu.buildFromTemplate(buildMenuTemplate(options));
  Menu.setApplicationMenu(menu);
  return menu;
}

module.exports = { buildMenuTemplate, installMenu };

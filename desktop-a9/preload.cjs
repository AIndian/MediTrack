"use strict";
// Sandboxed preload (sandbox: true): Electron only lets a sandboxed preload require a small set of
// built-in modules ('electron', 'events', 'timers', 'url'), NOT local files. The channel names and
// action whitelist are therefore declared here; tests/preload.test.cjs asserts they stay identical
// to shared/channels.cjs, which the main process uses.
const { contextBridge, ipcRenderer } = require('electron');

const CHANNELS = Object.freeze({
  LOAD: 'meditrack:load',
  SAVE: 'meditrack:save',
  ABOUT: 'meditrack:about',
  ACTION: 'meditrack:action'
});
const ACTIONS = Object.freeze([
  'add', 'search', 'save', 'help',
  'go-dashboard', 'go-doses', 'go-medications', 'go-history', 'go-settings'
]);

const allowed = new Set(ACTIONS);

/**
 * The only bridge between renderer and main. Exposes a narrow, frozen API:
 * the renderer never receives ipcRenderer itself.
 */
const api = Object.freeze({
  loadMedications: () => ipcRenderer.invoke(CHANNELS.LOAD),
  saveMedications: items => ipcRenderer.invoke(CHANNELS.SAVE, items),
  about: () => ipcRenderer.invoke(CHANNELS.ABOUT),
  onAction: callback => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, action) => { if (allowed.has(action)) callback(action); };
    ipcRenderer.on(CHANNELS.ACTION, listener);
    return () => ipcRenderer.removeListener(CHANNELS.ACTION, listener);
  }
});

contextBridge.exposeInMainWorld('meditrackDesktop', api);
module.exports = { CHANNELS, ACTIONS };

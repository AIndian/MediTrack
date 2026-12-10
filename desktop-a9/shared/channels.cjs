"use strict";
/**
 * IPC channel names and renderer actions shared by the main process and the
 * preload script. Keeping them in one place guarantees both sides agree.
 */
const CHANNELS = Object.freeze({
  LOAD: 'meditrack:load',
  SAVE: 'meditrack:save',
  ABOUT: 'meditrack:about',
  ACTION: 'meditrack:action'
});

/** Actions the main process may push to the renderer (menu / tray / shortcuts). */
const ACTIONS = Object.freeze([
  'add', 'search', 'save', 'help',
  'go-dashboard', 'go-doses', 'go-medications', 'go-history', 'go-settings'
]);

module.exports = { CHANNELS, ACTIONS };

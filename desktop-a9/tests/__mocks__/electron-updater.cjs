"use strict";
/** Test double for electron-updater (mapped in package.json "moduleNameMapper"); never touches the network. */
const handlers = {};
const autoUpdater = {
  autoDownload: false,
  autoInstallOnAppQuit: false,
  on: jest.fn((event, cb) => { handlers[event] = cb; }),
  emit: (event, ...args) => handlers[event](...args),
  checkForUpdatesAndNotify: jest.fn(() => Promise.resolve(null)),
  checkForUpdates: jest.fn(() => Promise.resolve(null))
};
module.exports = { autoUpdater };

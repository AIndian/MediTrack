"use strict";
const { notify } = require('./notifications.cjs');

/**
 * Auto-update (electron-updater + GitHub Releases, configured under "build.publish" in package.json).
 * Runs only in the installed (packaged) app: it checks once at startup, downloads in the background,
 * shows a Windows notification, and installs the update when the user quits.
 */
let updater = null;
let manualCheck = false;

/** Loads electron-updater. Returns null if the package is unavailable so the app still starts. */
function loadUpdater(req = require) {
  try {
    return req('electron-updater').autoUpdater;
  } catch {
    return null;
  }
}

function initUpdater({ enabled, load = loadUpdater } = {}) {
  if (!enabled) return null;
  const u = load();
  if (!u) return null;
  u.autoDownload = true;
  u.autoInstallOnAppQuit = true;
  u.on('update-available', info => notify('Update available', `MediTrack ${info.version} is downloading.`));
  u.on('update-downloaded', info => notify('Update ready', `MediTrack ${info.version} will be installed when you quit.`));
  u.on('update-not-available', () => {
    if (manualCheck) notify('MediTrack is up to date', 'You have the latest version.');
    manualCheck = false;
  });
  u.on('error', () => {
    if (manualCheck) notify('Update check failed', 'MediTrack could not check for updates. Try again later.');
    manualCheck = false;
  });
  updater = u;
  u.checkForUpdatesAndNotify().catch(() => {});
  return u;
}

/** Help > Check for Updates. */
function checkForUpdates() {
  if (!updater) {
    notify('Updates', 'Automatic updates work in the installed app (MediTrack Desktop Setup).');
    return false;
  }
  manualCheck = true;
  updater.checkForUpdates().catch(() => {});
  return true;
}

module.exports = { initUpdater, checkForUpdates, loadUpdater };

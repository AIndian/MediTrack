"use strict";
const path = require('node:path');
const fs = require('node:fs');
const { app, ipcMain } = require('electron');
const { CHANNELS } = require('../shared/channels.cjs');
const { validateMedications } = require('../shared/validation.cjs');
const { DEV_URL } = require('./window.cjs');
const { notify } = require('./notifications.cjs');

const dataFile = () => path.join(app.getPath('userData'), 'medications.json');

/** Only pages we loaded ourselves may call IPC (Electron security checklist #17). */
function isTrustedSender(event) {
  const url = event && event.senderFrame && event.senderFrame.url;
  return typeof url === 'string' && (url.startsWith('file:') || url.startsWith(DEV_URL));
}

function assertTrusted(event) {
  if (!isTrustedSender(event)) throw new Error('Untrusted IPC sender');
}

async function loadMedications(event) {
  assertTrusted(event);
  try {
    return validateMedications(JSON.parse(await fs.promises.readFile(dataFile(), 'utf8')));
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Medication load:', error.message);
    return null;
  }
}

async function saveMedications(event, items) {
  assertTrusted(event);
  const safe = validateMedications(items);
  await fs.promises.mkdir(path.dirname(dataFile()), { recursive: true });
  await fs.promises.writeFile(dataFile(), JSON.stringify(safe, null, 2), { encoding: 'utf8', mode: 0o600 });
  notify('MediTrack', `${safe.length} medication(s) saved`);
  return { success: true, count: safe.length };
}

async function getAbout(event) {
  assertTrusted(event);
  return { version: app.getVersion(), platform: process.platform };
}

function registerIpc() {
  ipcMain.handle(CHANNELS.LOAD, loadMedications);
  ipcMain.handle(CHANNELS.SAVE, saveMedications);
  ipcMain.handle(CHANNELS.ABOUT, getAbout);
}

module.exports = { registerIpc, loadMedications, saveMedications, getAbout, isTrustedSender, dataFile };

/** @jest-environment node */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
jest.mock('electron', () => require('./helpers/electron-mock.cjs').create());

const trusted = { senderFrame: { url: 'file:///app/dist/index.html' } };
const evil = { senderFrame: { url: 'https://evil.example/' } };
const sample = [{ name: 'Iron', dose: '65 mg', time: '6:00 PM', status: 'Upcoming' }];

describe('IPC main <-> renderer', () => {
  let ipc, electron, dir;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meditrack-ipc-'));
    electron.app.userData = dir;
    ipc = require('../main/ipc.cjs');
    ipc.registerIpc();
  });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); jest.restoreAllMocks(); });

  test('registers load, save and about channels', () => {
    expect(electron.ipcMain.handle.mock.calls.map(c => c[0]).sort())
      .toEqual(['meditrack:about', 'meditrack:load', 'meditrack:save']);
  });

  describe('isTrustedSender', () => {
    test.each([
      [trusted, true],
      [{ senderFrame: { url: 'http://127.0.0.1:5174/' } }, true],
      [evil, false],
      [{ senderFrame: {} }, false],
      [{ senderFrame: { url: 42 } }, false],
      [{}, false],
      [null, false]
    ])('%j -> %s', (event, expected) => expect(ipc.isTrustedSender(event)).toBe(expected));
  });

  describe('meditrack:save', () => {
    test('validates, persists and acknowledges', async () => {
      const result = await electron.ipcMain.invoke('meditrack:save', trusted, sample);
      expect(result).toEqual({ success: true, count: 1 });
      expect(JSON.parse(fs.readFileSync(ipc.dataFile(), 'utf8'))).toEqual(sample);
    });
    test('shows a native notification', async () => {
      await electron.ipcMain.invoke('meditrack:save', trusted, sample);
      expect(electron.Notification.instances[0].options).toMatchObject({ title: 'MediTrack' });
      expect(electron.Notification.instances[0].show).toHaveBeenCalled();
    });
    test('creates the data directory when missing', async () => {
      electron.app.userData = path.join(dir, 'nested', 'dir');
      await electron.ipcMain.invoke('meditrack:save', trusted, sample);
      expect(fs.existsSync(ipc.dataFile())).toBe(true);
    });
    test('rejects invalid payloads and writes nothing', async () => {
      await expect(electron.ipcMain.invoke('meditrack:save', trusted, [{ name: '' }])).rejects.toThrow('Invalid medication');
      await expect(electron.ipcMain.invoke('meditrack:save', trusted, 'bad')).rejects.toThrow('Invalid medication list');
      expect(fs.existsSync(ipc.dataFile())).toBe(false);
    });
    test('rejects untrusted senders', async () => {
      await expect(electron.ipcMain.invoke('meditrack:save', evil, sample)).rejects.toThrow('Untrusted IPC sender');
      expect(fs.existsSync(ipc.dataFile())).toBe(false);
    });
  });

  describe('meditrack:load', () => {
    test('returns null when nothing was saved yet', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      expect(await electron.ipcMain.invoke('meditrack:load', trusted)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });
    test('round-trips saved data', async () => {
      await electron.ipcMain.invoke('meditrack:save', trusted, sample);
      expect(await electron.ipcMain.invoke('meditrack:load', trusted)).toEqual(sample);
    });
    test('returns null and warns when the file is corrupt', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      fs.writeFileSync(ipc.dataFile(), '{broken');
      expect(await electron.ipcMain.invoke('meditrack:load', trusted)).toBeNull();
      expect(warn).toHaveBeenCalled();
    });
    test('rejects untrusted senders', async () => {
      await expect(electron.ipcMain.invoke('meditrack:load', evil)).rejects.toThrow('Untrusted IPC sender');
    });
  });

  describe('meditrack:about', () => {
    test('returns version and platform', async () => {
      expect(await electron.ipcMain.invoke('meditrack:about', trusted))
        .toEqual({ version: '9.9.9', platform: process.platform });
    });
    test('rejects untrusted senders', async () => {
      await expect(electron.ipcMain.invoke('meditrack:about', evil)).rejects.toThrow('Untrusted IPC sender');
    });
  });
});

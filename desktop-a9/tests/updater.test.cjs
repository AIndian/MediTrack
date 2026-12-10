/** @jest-environment node */
jest.mock('electron', () => require('./helpers/electron-mock.cjs').create());

const flush = () => new Promise(resolve => setImmediate(resolve));

describe('auto-update (electron-updater)', () => {
  let electron, updater, autoUpdater;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    ({ autoUpdater } = require('electron-updater'));
    updater = require('../main/updater.cjs');
  });
  const toasts = () => electron.Notification.instances.map(n => n.options.title);

  test('is disabled in development (not packaged)', () => {
    expect(updater.initUpdater({ enabled: false })).toBeNull();
    expect(autoUpdater.checkForUpdatesAndNotify).not.toHaveBeenCalled();
  });

  test('called with no options it stays disabled', () => {
    expect(updater.initUpdater()).toBeNull();
  });

  test('when enabled it downloads automatically, installs on quit and checks at startup', () => {
    expect(updater.initUpdater({ enabled: true })).toBe(autoUpdater);
    expect(autoUpdater.autoDownload).toBe(true);
    expect(autoUpdater.autoInstallOnAppQuit).toBe(true);
    expect(autoUpdater.checkForUpdatesAndNotify).toHaveBeenCalledTimes(1);
  });

  test('notifies the user when an update is available and when it is ready', () => {
    updater.initUpdater({ enabled: true });
    autoUpdater.emit('update-available', { version: '1.1.0' });
    autoUpdater.emit('update-downloaded', { version: '1.1.0' });
    expect(toasts()).toEqual(['Update available', 'Update ready']);
    expect(electron.Notification.instances[1].options.body).toBe('MediTrack 1.1.0 will be installed when you quit.');
  });

  test('startup check stays silent when there is no update or an error', () => {
    updater.initUpdater({ enabled: true });
    autoUpdater.emit('update-not-available');
    autoUpdater.emit('error', new Error('offline'));
    expect(toasts()).toEqual([]);
  });

  test('Help > Check for Updates reports "up to date" or a failure', () => {
    updater.initUpdater({ enabled: true });
    expect(updater.checkForUpdates()).toBe(true);
    expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
    autoUpdater.emit('update-not-available');
    expect(updater.checkForUpdates()).toBe(true);
    autoUpdater.emit('error', new Error('offline'));
    expect(toasts()).toEqual(['MediTrack is up to date', 'Update check failed']);
  });

  test('manual check before the updater starts explains it works in the installed app', () => {
    expect(updater.checkForUpdates()).toBe(false);
    expect(toasts()).toEqual(['Updates']);
  });

  test('network failures are caught (no unhandled rejection)', async () => {
    autoUpdater.checkForUpdatesAndNotify.mockReturnValueOnce(Promise.reject(new Error('offline')));
    autoUpdater.checkForUpdates.mockReturnValueOnce(Promise.reject(new Error('offline')));
    updater.initUpdater({ enabled: true });
    updater.checkForUpdates();
    await flush();
    expect(autoUpdater.checkForUpdates).toHaveBeenCalled();
  });

  test('loadUpdater returns the autoUpdater, or null when the package is missing', () => {
    expect(updater.loadUpdater()).toBe(autoUpdater);
    expect(updater.loadUpdater(() => { throw new Error('Cannot find module'); })).toBeNull();
  });

  test('a missing package leaves the app running without updates', () => {
    expect(updater.initUpdater({ enabled: true, load: () => null })).toBeNull();
    expect(updater.checkForUpdates()).toBe(false);
  });
});

describe('Help menu update item', () => {
  test('appears only when an updater is wired in, and calls it', () => {
    jest.resetModules();
    const { buildMenuTemplate } = require('../main/menu.cjs');
    const help = t => t[t.length - 1].submenu;
    expect(help(buildMenuTemplate({ send: jest.fn() })).map(i => i.label)).toEqual(['MediTrack Help']);
    const checkForUpdates = jest.fn();
    const item = help(buildMenuTemplate({ send: jest.fn(), checkForUpdates })).find(i => i.label === 'Check for Updates…');
    item.click();
    expect(checkForUpdates).toHaveBeenCalled();
  });
});

describe('bootstrap wires the updater', () => {
  test('packaged production app starts the updater and adds the menu item', async () => {
    jest.resetModules();
    const electron = require('electron');
    const { autoUpdater } = require('electron-updater');
    const fs = require('node:fs');
    electron.app.userData = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'meditrack-upd-'));
    electron.app.isPackaged = true;
    require('../main/app.cjs').start([]);
    await flush();
    expect(autoUpdater.checkForUpdatesAndNotify).toHaveBeenCalled();
    const template = electron.Menu.buildFromTemplate.mock.calls[0][0];
    expect(template[template.length - 1].submenu.map(i => i.label)).toContain('Check for Updates…');
    fs.rmSync(electron.app.userData, { recursive: true, force: true });
  });
});

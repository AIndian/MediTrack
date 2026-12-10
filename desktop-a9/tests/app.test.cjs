/** @jest-environment node */
jest.mock('electron', () => require('./helpers/electron-mock.cjs').create());

const flush = () => new Promise(resolve => setImmediate(resolve));
const setPlatform = value => Object.defineProperty(process, 'platform', { value });
const realPlatform = process.platform;

describe('application bootstrap', () => {
  let electron, appModule, userData;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    userData = require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'meditrack-app-'));
    electron.app.userData = userData;
    appModule = require('../main/app.cjs');
  });
  afterEach(() => {
    setPlatform(realPlatform);
    require('node:fs').rmSync(userData, { recursive: true, force: true });
  });

  test('quits immediately when another instance already holds the lock', () => {
    electron.app.lockResult = false;
    expect(appModule.start([])).toBe(false);
    expect(electron.app.quit).toHaveBeenCalled();
    expect(electron.BrowserWindow.instances).toHaveLength(0);
  });

  test('on ready: secures the session, registers IPC, installs menu, opens window and tray', async () => {
    expect(appModule.start([])).toBe(true);
    await flush();
    expect(electron.session.defaultSession.setPermissionRequestHandler).toHaveBeenCalled();
    expect(electron.ipcMain.handle).toHaveBeenCalledTimes(3);
    expect(electron.Menu.setApplicationMenu).toHaveBeenCalled();
    expect(electron.BrowserWindow.instances).toHaveLength(1);
    expect(electron.BrowserWindow.instances[0].loadURL).toHaveBeenCalled();
    expect(electron.Tray.instances).toHaveLength(1);
    expect(appModule.getMainWindow()).toBe(electron.BrowserWindow.instances[0]);
  });

  test('--prod flag and packaged builds load the built page', async () => {
    appModule.start(['electron', '.', '--prod']);
    await flush();
    expect(electron.BrowserWindow.instances[0].loadFile).toHaveBeenCalled();
  });

  test('packaged app loads the built page without flags', async () => {
    electron.app.isPackaged = true;
    appModule.start([]);
    await flush();
    expect(electron.BrowserWindow.instances[0].loadFile).toHaveBeenCalled();
  });

  test('uses process.argv by default', () => {
    expect(appModule.start()).toBe(true);
  });

  test('menu is built for macOS when on darwin', async () => {
    setPlatform('darwin');
    appModule.start([]);
    await flush();
    const template = electron.Menu.buildFromTemplate.mock.calls[0][0];
    expect(template[0]).toEqual({ role: 'appMenu' });
  });

  test('a second launch focuses the existing window', async () => {
    appModule.start([]);
    await flush();
    const w = electron.BrowserWindow.instances[0];
    electron.app.emit('second-instance');
    expect(w.focus).toHaveBeenCalled();
  });

  test('activate recreates the window only when none are open', async () => {
    appModule.start([]);
    await flush();
    electron.app.emit('activate');
    expect(electron.BrowserWindow.instances).toHaveLength(1);
    electron.BrowserWindow.getAllWindows.mockReturnValueOnce([]);
    electron.app.emit('activate');
    expect(electron.BrowserWindow.instances).toHaveLength(2);
  });

  test('quits when all windows close, except on macOS', async () => {
    appModule.start([]);
    await flush();
    setPlatform('linux');
    electron.app.emit('window-all-closed');
    expect(electron.app.quit).toHaveBeenCalledTimes(1);
    setPlatform('darwin');
    electron.app.emit('window-all-closed');
    expect(electron.app.quit).toHaveBeenCalledTimes(1);
  });

  test('electron.cjs entry point boots the app', () => {
    jest.resetModules();
    const fresh = require('electron');
    require('../electron.cjs');
    expect(fresh.app.requestSingleInstanceLock).toHaveBeenCalled();
  });
});

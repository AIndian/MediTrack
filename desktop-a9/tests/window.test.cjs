/** @jest-environment node */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
jest.mock('electron', () => require('./helpers/electron-mock.cjs').create());

describe('window management', () => {
  let win, electron, dir;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meditrack-win-'));
    electron.app.userData = dir;
    win = require('../main/window.cjs');
  });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); jest.restoreAllMocks(); });

  const writeState = state => fs.writeFileSync(path.join(dir, 'window-state.json'), JSON.stringify(state));

  describe('loadWindowState', () => {
    test('defaults when nothing is saved', () => expect(win.loadWindowState()).toEqual({ width: 1440, height: 900 }));
    test('defaults when the file is corrupt', () => {
      fs.writeFileSync(path.join(dir, 'window-state.json'), '{not json');
      expect(win.loadWindowState()).toEqual({ width: 1440, height: 900 });
    });
    test('restores saved size and visible position', () => {
      writeState({ x: 40, y: 50, width: 1300, height: 800, isMaximized: true });
      expect(win.loadWindowState()).toEqual({ x: 40, y: 50, width: 1300, height: 800, isMaximized: true });
    });
    test('drops a position that is off every screen (monitor unplugged)', () => {
      writeState({ x: 5000, y: 50, width: 1300, height: 800 });
      expect(win.loadWindowState()).toEqual({ width: 1300, height: 800 });
    });
    test('keeps size when only one coordinate was saved', () => {
      writeState({ x: 10, width: 1300, height: 800 });
      expect(win.loadWindowState()).toEqual({ x: 10, width: 1300, height: 800 });
    });
  });

  describe('saveWindowState', () => {
    test('ignores missing or destroyed windows', () => {
      expect(win.saveWindowState(null)).toBe(false);
      const w = win.createWindow();
      w.destroyed = true;
      expect(win.saveWindowState(w)).toBe(false);
    });
    test('writes bounds plus maximized flag', () => {
      const w = win.createWindow();
      w.maximized = true;
      expect(win.saveWindowState(w)).toBe(true);
      expect(JSON.parse(fs.readFileSync(path.join(dir, 'window-state.json'), 'utf8')))
        .toEqual({ x: 5, y: 6, width: 1100, height: 700, isMaximized: true });
    });
    test('reports (does not throw) when the file cannot be written', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const w = win.createWindow();
      electron.app.userData = path.join(dir, 'missing', 'dir');
      expect(win.saveWindowState(w)).toBe(false);
      expect(spy).toHaveBeenCalledWith('Could not save window state:', expect.any(String));
    });
  });

  describe('createWindow', () => {
    test('creates a secure, hidden window with minimum size', () => {
      const w = win.createWindow();
      expect(w.options).toMatchObject({
        show: false, minWidth: 1024, minHeight: 650, width: 1440, height: 900,
        webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
      });
      expect(w.options.webPreferences.preload).toMatch(/preload\.cjs$/);
      expect(win.getMainWindow()).toBe(w);
    });
    test('restores position and maximized state from the last session', () => {
      writeState({ x: 20, y: 30, width: 1200, height: 700, isMaximized: true });
      const w = win.createWindow();
      expect(w.options).toMatchObject({ x: 20, y: 30, width: 1200, height: 700 });
      expect(w.maximize).toHaveBeenCalled();
    });
    test('does not maximize by default', () => {
      expect(win.createWindow().maximize).not.toHaveBeenCalled();
    });
    test('shows only when ready', () => {
      const w = win.createWindow();
      expect(w.show).not.toHaveBeenCalled();
      w.emit('ready-to-show');
      expect(w.show).toHaveBeenCalled();
    });
    test.each(['resized', 'moved', 'close'])('persists state on %s', event => {
      const w = win.createWindow();
      w.emit(event);
      expect(fs.existsSync(path.join(dir, 'window-state.json'))).toBe(true);
    });
    test('forgets the window when closed', () => {
      const w = win.createWindow();
      w.emit('closed');
      expect(win.getMainWindow()).toBeNull();
    });
    test('loads the dev server in development and the built file in production', () => {
      const dev = win.createWindow({ isProd: false });
      expect(dev.loadURL).toHaveBeenCalledWith(win.DEV_URL);
      const prod = win.createWindow({ isProd: true });
      expect(prod.loadFile).toHaveBeenCalledWith(expect.stringMatching(/dist[\\/]index\.html$/));
    });
    test('denies new windows', () => {
      const w = win.createWindow();
      expect(w.openHandler()).toEqual({ action: 'deny' });
    });
    test('blocks navigation away from the app', () => {
      const w = win.createWindow({ isProd: true });
      const handler = w.webContents.listeners['will-navigate'];
      const evil = { preventDefault: jest.fn() };
      handler(evil, 'https://evil.example');
      expect(evil.preventDefault).toHaveBeenCalled();
      const fine = { preventDefault: jest.fn() };
      handler(fine, 'file:///app/dist/index.html');
      expect(fine.preventDefault).not.toHaveBeenCalled();
    });
  });

  describe('isAllowedNavigation', () => {
    test('production allows only file:', () => {
      expect(win.isAllowedNavigation('file:///x', true)).toBe(true);
      expect(win.isAllowedNavigation('http://127.0.0.1:5174', true)).toBe(false);
    });
    test('development allows only the dev server', () => {
      expect(win.isAllowedNavigation('http://127.0.0.1:5174/', false)).toBe(true);
      expect(win.isAllowedNavigation('file:///x', false)).toBe(false);
    });
  });

  describe('send / showMainWindow', () => {
    test('send does nothing without a window', () => expect(() => win.send('add')).not.toThrow());
    test('send forwards actions to the renderer', () => {
      const w = win.createWindow();
      win.send('add');
      expect(w.webContents.send).toHaveBeenCalledWith('meditrack:action', 'add');
    });
    test('send skips destroyed windows', () => {
      const w = win.createWindow();
      w.destroyed = true;
      win.send('add');
      expect(w.webContents.send).not.toHaveBeenCalled();
    });
    test('showMainWindow returns false without a usable window', () => {
      expect(win.showMainWindow()).toBe(false);
      const w = win.createWindow();
      w.destroyed = true;
      expect(win.showMainWindow()).toBe(false);
    });
    test('showMainWindow restores a minimized window and focuses it', () => {
      const w = win.createWindow();
      w.minimized = true;
      expect(win.showMainWindow()).toBe(true);
      expect(w.restore).toHaveBeenCalled();
      expect(w.show).toHaveBeenCalled();
      expect(w.focus).toHaveBeenCalled();
    });
    test('showMainWindow does not restore a visible window', () => {
      const w = win.createWindow();
      win.showMainWindow();
      expect(w.restore).not.toHaveBeenCalled();
    });
  });
});

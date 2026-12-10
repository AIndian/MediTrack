/** @jest-environment node */
jest.mock('electron', () => require('./helpers/electron-mock.cjs').create());

describe('notifications', () => {
  test('shows a toast when supported', () => {
    jest.resetModules();
    const electron = require('electron');
    const { notify } = require('../main/notifications.cjs');
    expect(notify('T', 'B')).toBe(true);
    expect(electron.Notification.instances[0].options).toEqual({ title: 'T', body: 'B', silent: true });
    expect(electron.Notification.instances[0].show).toHaveBeenCalled();
  });
  test('does nothing when unsupported', () => {
    jest.resetModules();
    const electron = require('electron');
    electron.Notification.isSupported.mockReturnValue(false);
    const { notify } = require('../main/notifications.cjs');
    expect(notify('T', 'B')).toBe(false);
    expect(electron.Notification.instances).toHaveLength(0);
  });
});

describe('system tray', () => {
  let electron, windowModule, tray;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    windowModule = require('../main/window.cjs');
    tray = require('../main/tray.cjs').createTray();
  });

  test('creates a tray with icon and tooltip', () => {
    expect(electron.nativeImage.createFromPath).toHaveBeenCalledWith(expect.stringMatching(/icon\.png$/));
    expect(tray.icon).toBe('resized-icon');
    expect(tray.setToolTip).toHaveBeenCalledWith('MediTrack Desktop');
  });

  test('context menu shows the window, adds a medication and quits', () => {
    const w = windowModule.createWindow();
    const [{ template }] = [electron.Menu.buildFromTemplate.mock.results[0].value];
    const byLabel = Object.fromEntries(template.filter(i => i.label).map(i => [i.label, i]));
    byLabel['Show MediTrack'].click();
    expect(w.show).toHaveBeenCalled();
    byLabel['Add Medication'].click();
    expect(w.webContents.send).toHaveBeenCalledWith('meditrack:action', 'add');
    byLabel.Quit.click();
    expect(electron.app.quit).toHaveBeenCalled();
  });

  test('clicking the tray icon shows the window', () => {
    const w = windowModule.createWindow();
    tray.listeners.click();
    expect(w.show).toHaveBeenCalled();
  });
});

describe('security', () => {
  let electron, security;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    security = require('../main/security.cjs');
  });

  test('production CSP has no inline or remote scripts', () => {
    const csp = security.buildCsp(true);
    expect(csp).toContain("script-src 'self';");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).toContain("object-src 'none'");
  });
  test('development CSP allows the Vite dev server only', () => {
    const csp = security.buildCsp(false);
    expect(csp).toContain("'unsafe-inline'");
    expect(csp).toContain('ws://127.0.0.1:5174');
    expect(csp).not.toContain('unsafe-eval');
  });
  test('denies every permission request', () => {
    security.configureSecurity({ isProd: true });
    const handler = electron.session.defaultSession.setPermissionRequestHandler.mock.calls[0][0];
    const callback = jest.fn();
    handler({}, 'media', callback);
    expect(callback).toHaveBeenCalledWith(false);
  });
  test('adds the CSP header to every response and keeps the others', () => {
    security.configureSecurity({ isProd: true });
    const listener = electron.session.defaultSession.webRequest.onHeadersReceived.mock.calls[0][0];
    const callback = jest.fn();
    listener({ responseHeaders: { 'X-Test': ['1'] } }, callback);
    expect(callback).toHaveBeenCalledWith({
      responseHeaders: { 'X-Test': ['1'], 'Content-Security-Policy': [security.buildCsp(true)] }
    });
  });
});

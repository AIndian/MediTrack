/** @jest-environment node */
jest.mock('electron', () => require('./helpers/electron-mock.cjs').create());

describe('preload bridge', () => {
  let api, electron;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    require('../preload.cjs');
    [[, api]] = electron.contextBridge.exposeInMainWorld.mock.calls;
  });

  test('exposes one frozen API under window.meditrackDesktop', () => {
    expect(electron.contextBridge.exposeInMainWorld).toHaveBeenCalledWith('meditrackDesktop', expect.any(Object));
    expect(Object.isFrozen(api)).toBe(true);
    expect(Object.keys(api).sort()).toEqual(['about', 'loadMedications', 'onAction', 'saveMedications']);
  });

  test('never leaks ipcRenderer to the page', () => {
    expect(JSON.stringify(Object.keys(api))).not.toMatch(/ipc/i);
  });

  test('invokes the correct IPC channels', async () => {
    await api.loadMedications();
    await api.saveMedications([{ name: 'a' }]);
    await api.about();
    expect(electron.ipcRenderer.invoke.mock.calls).toEqual([
      ['meditrack:load'], ['meditrack:save', [{ name: 'a' }]], ['meditrack:about']
    ]);
  });

  test('onAction forwards only whitelisted actions', () => {
    const cb = jest.fn();
    api.onAction(cb);
    const [channel, listener] = electron.ipcRenderer.on.mock.calls[0];
    expect(channel).toBe('meditrack:action');
    listener({}, 'add');
    listener({}, 'rm -rf');
    expect(cb).toHaveBeenCalledTimes(1);
    expect(cb).toHaveBeenCalledWith('add');
  });

  test('onAction returns an unsubscribe function', () => {
    const off = api.onAction(jest.fn());
    off();
    const [channel, listener] = electron.ipcRenderer.on.mock.calls[0];
    expect(electron.ipcRenderer.removeListener).toHaveBeenCalledWith(channel, listener);
  });

  test('works in a sandboxed preload: requires only the electron module, no local files', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'preload.cjs'), 'utf8');
    const required = [...src.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => m[1]);
    expect(required).toEqual(['electron']);
  });

  test('channel names and actions match shared/channels.cjs used by the main process', () => {
    const preload = require('../preload.cjs');
    const shared = require('../shared/channels.cjs');
    expect(preload.CHANNELS).toEqual(shared.CHANNELS);
    expect(preload.ACTIONS).toEqual(shared.ACTIONS);
  });

  test('onAction ignores non-function callbacks', () => {
    const off = api.onAction('not a function');
    expect(electron.ipcRenderer.on).not.toHaveBeenCalled();
    expect(off()).toBeUndefined();
  });
});

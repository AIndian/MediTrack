/** @jest-environment node */
const { clickableItems } = require('./helpers/electron-mock.cjs');
jest.mock('electron', () => require('./helpers/electron-mock.cjs').create());

describe('native menu', () => {
  let menu, electron;
  beforeEach(() => {
    jest.resetModules();
    electron = require('electron');
    menu = require('../main/menu.cjs');
  });

  const labels = template => template.map(m => m.label);

  test('has File, Edit, View, Window and Help menus', () => {
    expect(labels(menu.buildMenuTemplate({ send: jest.fn() }))).toEqual(['File', 'Edit', 'View', 'Window', 'Help']);
  });

  test('every clickable item sends its action with the right accelerator', () => {
    const send = jest.fn();
    const items = clickableItems(menu.buildMenuTemplate({ send }));
    const expected = {
      'Add Medication': ['add', 'CmdOrCtrl+N'],
      'Save Medications': ['save', 'CmdOrCtrl+S'],
      'Search Medications': ['search', 'CmdOrCtrl+F'],
      'Dashboard': ['go-dashboard', 'CmdOrCtrl+1'],
      "Today's Doses": ['go-doses', 'CmdOrCtrl+2'],
      'Medications': ['go-medications', 'CmdOrCtrl+3'],
      'History': ['go-history', 'CmdOrCtrl+4'],
      'Settings': ['go-settings', 'CmdOrCtrl+5'],
      'MediTrack Help': ['help', 'F1']
    };
    expect(items.map(i => i.label).sort()).toEqual(Object.keys(expected).sort());
    items.forEach(item => {
      item.click();
      expect(send).toHaveBeenLastCalledWith(expected[item.label][0]);
      expect(item.accelerator).toBe(expected[item.label][1]);
    });
  });

  test('Edit menu uses native roles (clipboard works in text inputs)', () => {
    const edit = menu.buildMenuTemplate({ send: jest.fn() })[1].submenu.map(i => i.role).filter(Boolean);
    expect(edit).toEqual(['undo', 'redo', 'cut', 'copy', 'paste', 'selectAll']);
  });

  test('macOS gets an app menu first; other platforms do not', () => {
    expect(menu.buildMenuTemplate({ send: jest.fn(), isMac: true })[0]).toEqual({ role: 'appMenu' });
    expect(menu.buildMenuTemplate({ send: jest.fn() })[0].label).toBe('File');
  });

  test('developer tools only exist in development', () => {
    const roles = t => t[2].submenu.map(i => i.role);
    expect(roles(menu.buildMenuTemplate({ send: jest.fn(), isDev: true }))).toContain('toggleDevTools');
    expect(roles(menu.buildMenuTemplate({ send: jest.fn(), isDev: false }))).not.toContain('toggleDevTools');
  });

  test('installMenu sets the application menu', () => {
    const built = menu.installMenu({ send: jest.fn() });
    expect(electron.Menu.setApplicationMenu).toHaveBeenCalledWith(built);
  });
});

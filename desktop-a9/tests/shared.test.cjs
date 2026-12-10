const { sanitizeWindowState, defaultWindowState, isVisibleOnDisplays } = require('../shared/window-state.cjs');
const { validateMedications, MAX_ITEMS } = require('../shared/validation.cjs');
const { CHANNELS, ACTIONS } = require('../shared/channels.cjs');

describe('window state', () => {
  test('defaults when no state exists', () => expect(sanitizeWindowState(null)).toEqual(defaultWindowState));
  test('defaults for non-object state', () => expect(sanitizeWindowState('nope')).toEqual(defaultWindowState));
  test('keeps valid saved bounds', () =>
    expect(sanitizeWindowState({ x: 10, y: 20, width: 1200, height: 800 })).toEqual({ x: 10, y: 20, width: 1200, height: 800 }));
  test('clamps undersized windows', () =>
    expect(sanitizeWindowState({ width: 100, height: 100 })).toMatchObject({ width: 1024, height: 650 }));
  test('clamps oversized windows', () =>
    expect(sanitizeWindowState({ width: 9999, height: 9999 })).toMatchObject({ width: 3840, height: 2160 }));
  test('ignores nonnumeric or absurd coordinates', () =>
    expect(sanitizeWindowState({ x: 'bad', y: 30000 })).not.toHaveProperty('x'));
  test('remembers the maximized flag', () => {
    expect(sanitizeWindowState({ isMaximized: true })).toHaveProperty('isMaximized', true);
    expect(sanitizeWindowState({ isMaximized: 'yes' })).not.toHaveProperty('isMaximized');
  });
  test('defaults are frozen', () => expect(Object.isFrozen(defaultWindowState)).toBe(true));

  describe('isVisibleOnDisplays', () => {
    const displays = [{ workArea: { x: 0, y: 0, width: 1920, height: 1080 } }];
    test('inside a display', () => expect(isVisibleOnDisplays({ x: 100, y: 100 }, displays)).toBe(true));
    test.each([[-10, 5], [5, -10], [1920, 5], [5, 1080]])('outside (%i,%i)', (x, y) =>
      expect(isVisibleOnDisplays({ x, y }, displays)).toBe(false));
    test('no displays', () => expect(isVisibleOnDisplays({ x: 0, y: 0 }, [])).toBe(false));
  });
});

describe('validateMedications', () => {
  const ok = { name: ' Iron ', dose: ' 65 mg ', time: '6:00 PM', status: 'Taken' };

  test('trims and keeps valid items', () =>
    expect(validateMedications([ok])).toEqual([{ name: 'Iron', dose: '65 mg', time: '6:00 PM', status: 'Taken' }]));
  test('applies defaults for time and status', () =>
    expect(validateMedications([{ name: 'A', dose: 'B', time: 5, status: 'Bogus' }]))
      .toEqual([{ name: 'A', dose: 'B', time: 'Not scheduled', status: 'Upcoming' }]));
  test('truncates long time strings', () =>
    expect(validateMedications([{ ...ok, time: 'x'.repeat(100) }])[0].time).toHaveLength(40));
  test.each([[null], ['str'], [{}], [undefined]])('rejects non-array %p', input =>
    expect(() => validateMedications(input)).toThrow('Invalid medication list'));
  test('rejects too many items', () =>
    expect(() => validateMedications(new Array(MAX_ITEMS + 1).fill(ok))).toThrow('Invalid medication list'));
  test.each([
    [null], [{}], [{ name: 1, dose: 'x' }], [{ name: 'x', dose: 2 }],
    [{ name: '  ', dose: 'x' }], [{ name: 'x', dose: '   ' }],
    [{ name: 'x'.repeat(121), dose: 'x' }], [{ name: 'x', dose: 'x'.repeat(81) }]
  ])('rejects invalid item %j', item => expect(() => validateMedications([item])).toThrow('Invalid medication'));
});

describe('channels', () => {
  test('are frozen and namespaced', () => {
    expect(Object.isFrozen(CHANNELS)).toBe(true);
    Object.values(CHANNELS).forEach(c => expect(c).toMatch(/^meditrack:/));
  });
  test('actions include navigation shortcuts', () => {
    expect(ACTIONS).toEqual(expect.arrayContaining(['add', 'search', 'save', 'help', 'go-settings']));
  });
});

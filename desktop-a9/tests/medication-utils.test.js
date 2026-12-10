import {
  initialMedications, makeMedication, searchMedications, summarize,
  updateStatus, removeMedication, historyEntries, STATUSES
} from '../src/medication-utils';

describe('makeMedication', () => {
  test('initial data contains three medications', () => expect(initialMedications).toHaveLength(3));
  test('trims fields and defaults schedule/status', () =>
    expect(makeMedication('  Vitamin C ', ' 500 mg ')).toEqual({
      name: 'Vitamin C', dose: '500 mg', time: 'Not scheduled', status: 'Upcoming'
    }));
  test.each([['', '1 mg'], ['A', ''], ['  ', '1 mg'], [undefined, '1 mg'], ['A', undefined], [null, null]])(
    'rejects missing values (%p, %p)', (name, dose) =>
      expect(() => makeMedication(name, dose)).toThrow('Enter both a medication name and dosage.'));
  test('rejects overly long names', () =>
    expect(() => makeMedication('x'.repeat(121), '1 mg')).toThrow('too long'));
  test('rejects overly long dosage', () =>
    expect(() => makeMedication('A', 'x'.repeat(81))).toThrow('too long'));
  test('accepts values at the limits', () =>
    expect(() => makeMedication('x'.repeat(120), 'y'.repeat(80))).not.toThrow());
});

describe('searchMedications', () => {
  test('is case insensitive', () => expect(searchMedications(initialMedications, 'VITAMIN')).toHaveLength(2));
  test('returns empty for missing terms', () => expect(searchMedications(initialMedications, 'xxxx')).toEqual([]));
  test('blank, null and undefined queries return nothing', () => {
    expect(searchMedications(initialMedications, ' ')).toEqual([]);
    expect(searchMedications(initialMedications, null)).toEqual([]);
    expect(searchMedications(initialMedications, undefined)).toEqual([]);
  });
});

describe('summarize', () => {
  test('counts statuses and percentage', () =>
    expect(summarize(initialMedications)).toEqual({ total: 3, taken: 1, missed: 0, upcoming: 2, percent: 33 }));
  test('handles an empty list without dividing by zero', () =>
    expect(summarize([])).toEqual({ total: 0, taken: 0, missed: 0, upcoming: 0, percent: 0 }));
  test('counts missed doses', () =>
    expect(summarize([{ status: 'Missed' }, { status: 'Taken' }])).toMatchObject({ missed: 1, taken: 1, percent: 50 }));
});

describe('updateStatus', () => {
  test('changes one item immutably', () => {
    const next = updateStatus(initialMedications, 1, 'Taken');
    expect(next[1].status).toBe('Taken');
    expect(next[0]).toBe(initialMedications[0]);
    expect(initialMedications[1].status).toBe('Upcoming');
  });
  test('rejects unknown statuses', () => expect(() => updateStatus(initialMedications, 0, 'Done')).toThrow('Invalid status.'));
  test('exposes allowed statuses', () => expect(STATUSES).toEqual(['Taken', 'Missed', 'Upcoming']));
});

describe('removeMedication / historyEntries', () => {
  test('removes by index', () => expect(removeMedication(initialMedications, 0).map(m => m.name)).toEqual(['Vitamin D', 'Iron']));
  test('out-of-range index removes nothing', () => expect(removeMedication(initialMedications, 9)).toHaveLength(3));
  test('history excludes upcoming doses', () => expect(historyEntries(initialMedications).map(m => m.name)).toEqual(['Vitamin B12']));
});

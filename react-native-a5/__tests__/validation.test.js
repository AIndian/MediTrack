import {
  normaliseTimes, parseTimes, validateMedicine, validateRequired, validateSupply, validateTimes,
} from '../src/utils/validation';

describe('validation helpers', () => {
  test('parseTimes splits, trims and drops blanks', () => {
    expect(parseTimes(' 08:00, ,18:00 ')).toEqual(['08:00', '18:00']);
    expect(parseTimes(undefined)).toEqual([]);
  });
  test.each([
    ['', 'Please enter a value'],
    ['8am', 'Use times such as 08:00, 18:00'],
    ['24:00', 'Use times such as 08:00, 18:00'],
    ['08:00, 23:59', null],
  ])('validateTimes(%p)', (input, expected) => {
    expect(validateTimes(input)).toBe(expected);
  });
  test('validateRequired and validateSupply', () => {
    expect(validateRequired('  ')).toBe('Please enter a value');
    expect(validateRequired(undefined)).toBe('Please enter a value');
    expect(validateRequired('x')).toBeNull();
    expect(validateSupply('0')).toBeNull();
    expect(validateSupply('-1')).toBe('Enter a whole number, zero or more');
    expect(validateSupply('2.5')).toBe('Enter a whole number, zero or more');
    expect(validateSupply(undefined)).toBe('Enter a whole number, zero or more');
  });
  test('validateMedicine reports every invalid field', () => {
    expect(Object.keys(validateMedicine({ name: '', strength: '', times: 'x', supply: 'a' })))
      .toEqual(['name', 'strength', 'times', 'supply']);
    expect(validateMedicine({ name: 'A', strength: '1 mg', times: '08:00', supply: '3' })).toEqual({});
  });
  test('normaliseTimes removes duplicates and sorts', () => {
    expect(normaliseTimes('18:00, 08:00, 18:00')).toEqual(['08:00', '18:00']);
  });
});

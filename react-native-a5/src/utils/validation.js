// Pure validation helpers shared by the medicine form and symptom screens.
// Kept free of React so they are easy to unit test.

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function parseTimes(text) {
  return (text ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t !== '');
}

export function validateTimes(text) {
  const times = parseTimes(text);
  if (times.length === 0) return 'Please enter a value';
  if (!times.every((t) => TIME.test(t))) return 'Use times such as 08:00, 18:00';
  return null;
}

export function validateRequired(text) {
  return (text ?? '').trim() === '' ? 'Please enter a value' : null;
}

export function validateSupply(text) {
  const t = (text ?? '').trim();
  return /^\d+$/.test(t) ? null : 'Enter a whole number, zero or more';
}

// Returns { field: message } for every invalid field; empty object = valid
export function validateMedicine(values) {
  const errors = {};
  const name = validateRequired(values.name);
  const strength = validateRequired(values.strength);
  const times = validateTimes(values.times);
  const supply = validateSupply(values.supply);
  if (name) errors.name = name;
  if (strength) errors.strength = strength;
  if (times) errors.times = times;
  if (supply) errors.supply = supply;
  return errors;
}

// Removes duplicate times and sorts them, as the Flutter form does
export function normaliseTimes(text) {
  return [...new Set(parseTimes(text))].sort();
}

"use strict";
/**
 * Validation for medication data crossing the IPC boundary.
 * The main process never trusts the renderer: every payload is re-validated here.
 */
const MAX_ITEMS = 1000;
const MAX_NAME = 120;
const MAX_DOSE = 80;
const MAX_TIME = 40;
const STATUSES = ['Taken', 'Missed', 'Upcoming'];

function validateMedications(items) {
  if (!Array.isArray(items) || items.length > MAX_ITEMS) {
    throw new Error('Invalid medication list');
  }
  return items.map(item => {
    const valid = item
      && typeof item.name === 'string' && typeof item.dose === 'string'
      && item.name.trim().length > 0 && item.name.length <= MAX_NAME
      && item.dose.trim().length > 0 && item.dose.length <= MAX_DOSE;
    if (!valid) throw new Error('Invalid medication');
    return {
      name: item.name.trim(),
      dose: item.dose.trim(),
      time: typeof item.time === 'string' ? item.time.slice(0, MAX_TIME) : 'Not scheduled',
      status: STATUSES.includes(item.status) ? item.status : 'Upcoming'
    };
  });
}

module.exports = { validateMedications, STATUSES, MAX_ITEMS, MAX_NAME, MAX_DOSE, MAX_TIME };

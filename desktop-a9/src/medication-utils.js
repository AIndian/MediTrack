export const STATUSES = ['Taken', 'Missed', 'Upcoming'];

export const initialMedications = [
  { name: 'Vitamin B12', dose: '500 mcg', time: '8:00 AM', status: 'Taken' },
  { name: 'Vitamin D', dose: '1,000 IU', time: '2:00 PM', status: 'Upcoming' },
  { name: 'Iron', dose: '65 mg', time: '6:00 PM', status: 'Upcoming' }
];

export function makeMedication(name, dose) {
  const cleanName = String(name || '').trim();
  const cleanDose = String(dose || '').trim();
  if (!cleanName || !cleanDose) throw new Error('Enter both a medication name and dosage.');
  if (cleanName.length > 120 || cleanDose.length > 80) throw new Error('Medication name or dosage is too long.');
  return { name: cleanName, dose: cleanDose, time: 'Not scheduled', status: 'Upcoming' };
}

export function searchMedications(items, query) {
  const term = String(query || '').trim().toLowerCase();
  if (!term) return [];
  return items.filter(item => item.name.toLowerCase().includes(term));
}

/** Dose counts and completion percentage used by the dashboard. */
export function summarize(items) {
  const count = status => items.filter(item => item.status === status).length;
  const taken = count('Taken');
  return {
    total: items.length,
    taken,
    missed: count('Missed'),
    upcoming: count('Upcoming'),
    percent: items.length ? Math.round((taken / items.length) * 100) : 0
  };
}

/** Returns a new list with one medication's status changed. */
export function updateStatus(items, index, status) {
  if (!STATUSES.includes(status)) throw new Error('Invalid status.');
  return items.map((item, i) => (i === index ? { ...item, status } : item));
}

export function removeMedication(items, index) {
  return items.filter((_, i) => i !== index);
}

/** Doses that have already been resolved (taken or missed). */
export function historyEntries(items) {
  return items.filter(item => item.status !== 'Upcoming');
}

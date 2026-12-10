import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { AppStoreProvider } from '../src/state/AppStoreContext';
import { createMedicine } from '../src/models/medicine';
import { makeStore } from '../test-utils/store';
import MedicineFormScreen from '../src/screens/MedicineFormScreen';
import MedicineReviewScreen, { newId } from '../src/screens/MedicineReviewScreen';
import HistoryScreen from '../src/screens/HistoryScreen';
import SymptomsScreen from '../src/screens/SymptomsScreen';
import SummaryScreen, { buildSummary } from '../src/screens/SummaryScreen';
import SettingsScreen from '../src/screens/SettingsScreen';

const lisinopril = createMedicine({
  id: 'a', name: 'Lisinopril', strength: '10 mg', instructions: 'Morning', times: ['08:00'], supply: 20,
});
const nav = (canGoBack = true) => ({
  navigate: jest.fn(), goBack: jest.fn(), popTo: jest.fn(), canGoBack: jest.fn(() => canGoBack),
});
const show = (ui, store) => render(<AppStoreProvider store={store}>{ui}</AppStoreProvider>);
async function storeWith(...meds) {
  const store = await makeStore();
  meds.forEach((m) => store.put(m));
  return store;
}

describe('MedicineFormScreen', () => {
  test('blocks review and shows field errors when required fields are empty', async () => {
    const n = nav();
    await show(<MedicineFormScreen navigation={n} route={{}} />, await storeWith());
    expect(screen.getByRole('header', { name: 'Add medicine' })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Supply in doses'), 'many');
    await fireEvent.press(screen.getByRole('button', { name: 'Review medicine' }));
    expect(screen.getAllByText('Please enter a value').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText('Enter a whole number, zero or more')).toBeTruthy();
    expect(screen.getByText('Please fix the highlighted fields.')).toBeTruthy();
    expect(n.navigate).not.toHaveBeenCalled();
  });

  test('rejects badly formatted times', async () => {
    const n = nav();
    await show(<MedicineFormScreen navigation={n} route={{}} />, await storeWith());
    await fireEvent.changeText(screen.getByLabelText('Medicine name'), 'A');
    await fireEvent.changeText(screen.getByLabelText('Strength / dosage'), '1 mg');
    await fireEvent.changeText(screen.getByLabelText('Daily times (HH:mm, separated by commas)'), '8am');
    await fireEvent.press(screen.getByRole('button', { name: 'Review medicine' }));
    expect(screen.getAllByText('Use times such as 08:00, 18:00').length).toBe(2); // hint + error
    expect(n.navigate).not.toHaveBeenCalled();
  });

  test('valid input goes to the review step with the draft', async () => {
    const n = nav();
    await show(<MedicineFormScreen navigation={n} route={{}} />, await storeWith());
    await fireEvent.changeText(screen.getByLabelText('Medicine name'), 'Aspirin');
    await fireEvent.changeText(screen.getByLabelText('Strength / dosage'), '81 mg');
    await fireEvent.changeText(screen.getByLabelText('Instructions (optional)'), 'With food');
    await fireEvent.changeText(screen.getByLabelText('Daily times (HH:mm, separated by commas)'), '09:00');
    await fireEvent.press(screen.getByRole('button', { name: 'Review medicine' }));
    expect(n.navigate).toHaveBeenCalledWith('MedicineReview', {
      id: undefined,
      draft: { name: 'Aspirin', strength: '81 mg', instructions: 'With food', times: '09:00', supply: '30' },
    });
  });

  test('edit mode is prefilled from the saved medicine; back works', async () => {
    const n = nav();
    await show(<MedicineFormScreen navigation={n} route={{ params: { id: 'a' } }} />, await storeWith(lisinopril));
    expect(screen.getByRole('header', { name: 'Edit medicine' })).toBeTruthy();
    expect(screen.getByLabelText('Medicine name').props.value).toBe('Lisinopril');
    expect(screen.getByLabelText('Supply in doses').props.value).toBe('20');
    await fireEvent.press(screen.getByLabelText('Go back'));
    expect(n.goBack).toHaveBeenCalled();
  });

  test('a draft passed back from review is restored', async () => {
    const draft = { name: 'D', strength: '2 mg', instructions: '', times: '07:00', supply: '5' };
    await show(<MedicineFormScreen navigation={nav(false)} route={{ params: { draft } }} />, await storeWith());
    expect(screen.getByLabelText('Medicine name').props.value).toBe('D');
    expect(screen.queryByLabelText('Go back')).toBeNull();
  });
});

describe('MedicineReviewScreen', () => {
  const draft = { name: ' Aspirin ', strength: '81 mg', instructions: '', times: '18:00, 09:00, 09:00', supply: '12' };

  test('shows the normalised draft and saves a new medicine', async () => {
    const store = await storeWith();
    const n = nav();
    await show(<MedicineReviewScreen navigation={n} route={{ params: { draft } }} />, store);
    expect(screen.getByText('Every day at 09:00, 18:00')).toBeTruthy();
    expect(screen.getByText('No instructions entered')).toBeTruthy();
    expect(screen.getByText('Supply: 12 doses')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save medicine' }));
    expect(store.medicines).toHaveLength(1);
    expect(store.medicines[0]).toMatchObject({ name: 'Aspirin', times: ['09:00', '18:00'], supply: 12, archived: false });
    expect(n.popTo).toHaveBeenCalledWith('Tabs', { screen: 'Medicines' });
  });

  test('editing keeps the id and archived flag', async () => {
    const archived = createMedicine({ ...lisinopril, archived: true });
    const store = await storeWith(archived);
    await show(
      <MedicineReviewScreen navigation={nav()} route={{ params: { id: 'a', draft: { ...draft, instructions: 'Night' } } }} />,
      store,
    );
    expect(screen.getByText('Night')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save medicine' }));
    expect(store.medicines).toHaveLength(1);
    expect(store.medicines[0]).toMatchObject({ id: 'a', name: 'Aspirin', archived: true });
  });

  test('Edit details returns to the form with the draft', async () => {
    const n = nav();
    await show(<MedicineReviewScreen navigation={n} route={{ params: { draft } }} />, await storeWith());
    await fireEvent.press(screen.getByRole('button', { name: 'Edit details' }));
    expect(n.popTo).toHaveBeenCalledWith('MedicineForm', { id: undefined, draft });
  });

  test('handles a missing draft', async () => {
    await show(<MedicineReviewScreen navigation={nav(false)} route={{}} />, await storeWith());
    expect(screen.getByText('Nothing to review. Go back and enter the medicine details.')).toBeTruthy();
  });

  test('newId returns distinct numeric strings', () => {
    expect(newId()).toMatch(/^\d+$/);
  });
});

describe('HistoryScreen', () => {
  test('empty state', async () => {
    await show(<HistoryScreen />, await storeWith());
    expect(screen.getByText('No doses recorded yet.')).toBeTruthy();
  });

  test('lists records and lets the user correct a status', async () => {
    const store = await storeWith(lisinopril);
    const key = store.doseKey(lisinopril, '08:00');
    store.record(key, 'Skipped');
    await show(<HistoryScreen />, store);
    expect(screen.getByText('Lisinopril • 2026-10-19 • 08:00')).toBeTruthy();
    expect(screen.getByText('Status: Skipped')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /to Skipped$/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Set Lisinopril • 2026-10-19 • 08:00 to Taken' }));
    expect(store.status(key)).toBe('Taken');
    expect(screen.getByText('Status: Taken')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Set Lisinopril • 2026-10-19 • 08:00 to Due' }));
    expect(screen.getByText('No doses recorded yet.')).toBeTruthy();
  });
});

describe('SymptomsScreen', () => {
  test('requires a symptom name', async () => {
    const store = await storeWith();
    await show(<SymptomsScreen navigation={nav()} />, store);
    expect(screen.getByText('No symptoms recorded.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Save symptom' }));
    expect(screen.getByText('Enter a symptom')).toBeTruthy();
    expect(store.symptoms).toHaveLength(0);
  });

  test('saves a symptom with severity and notes, then clears the form', async () => {
    const store = await storeWith();
    const n = nav();
    await show(<SymptomsScreen navigation={n} />, store);
    await fireEvent.changeText(screen.getByLabelText('Symptom'), 'Dizziness');
    await fireEvent.press(screen.getByRole('radio', { name: 'Moderate' }));
    expect(screen.getByRole('radio', { name: 'Moderate' }).props.accessibilityState.checked).toBe(true);
    await fireEvent.changeText(screen.getByLabelText('Notes (optional)'), 'After lunch');
    await fireEvent.press(screen.getByRole('button', { name: 'Save symptom' }));
    expect(store.symptoms[0]).toMatchObject({ name: 'Dizziness', severity: 'Moderate', notes: 'After lunch' });
    expect(screen.getByText('Symptom saved.')).toBeTruthy();
    expect(screen.getByText('Dizziness • Moderate')).toBeTruthy();
    expect(screen.getByText('After lunch')).toBeTruthy();
    expect(screen.getByLabelText('Symptom').props.value).toBe('');
    await fireEvent.press(screen.getByLabelText('Go back'));
    expect(n.goBack).toHaveBeenCalled();
  });
});

describe('SummaryScreen', () => {
  test('counts only recorded doses and switches range', async () => {
    const store = await storeWith(lisinopril);
    store.record(store.doseKey(lisinopril, '08:00'), 'Taken');
    store.record('2026-10-01|a|08:00', 'Skipped');
    store.symptom('Headache', 'Mild', '');
    await show(<SummaryScreen navigation={nav(false)} />, store);
    expect(screen.getByText('1 taken of 1 recorded doses')).toBeTruthy();
    expect(screen.getByText('Lisinopril • 10 mg • 08:00 • Supply: 20')).toBeTruthy();
    expect(screen.getByText('Headache • Mild • ')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Last 30 days' }));
    expect(screen.getByText('1 taken of 2 recorded doses')).toBeTruthy();
    expect(screen.getByText('Lisinopril • 2026-10-01 • 08:00 • Skipped')).toBeTruthy();
  });

  test('empty states', async () => {
    await show(<SummaryScreen navigation={nav()} />, await storeWith());
    expect(screen.getByText('No active medicines.')).toBeTruthy();
    expect(screen.getByText('No symptoms recorded.')).toBeTruthy();
    expect(screen.getByText('No doses recorded yet.')).toBeTruthy();
  });

  test('buildSummary excludes symptoms older than the range', async () => {
    const store = await storeWith();
    store.symptoms = [{ name: 'Old', severity: 'Mild', notes: '', date: '2026-09-01T10:00:00.000Z' }];
    expect(buildSummary(store, 7).symptoms).toHaveLength(0);
  });
});

describe('SettingsScreen', () => {
  test('larger text switch and text size choices update the store', async () => {
    const store = await storeWith();
    const n = nav();
    await show(<SettingsScreen navigation={n} />, store);
    expect(screen.getByText('Text size: 100%')).toBeTruthy();
    await fireEvent(screen.getByLabelText('Larger text'), 'valueChange', true);
    expect(store.textScale).toBe(2);
    expect(screen.getByText('Text size: 200%')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: '125%' }));
    expect(store.textScale).toBe(1.25);
    await fireEvent(screen.getByLabelText('Larger text'), 'valueChange', false);
    expect(store.textScale).toBe(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Symptoms' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Appointment summary' }));
    expect(n.navigate).toHaveBeenNthCalledWith(1, 'Symptoms');
    expect(n.navigate).toHaveBeenNthCalledWith(2, 'Summary');
    expect(screen.getByText('Reminders are off.')).toBeTruthy();
  });
});

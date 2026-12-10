// Integration tests: the real tab + stack navigators, the real store and real screens together.
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { AppNavigator, TABS } from '../App';
import { AppStoreProvider } from '../src/state/AppStoreContext';
import { createMedicine } from '../src/models/medicine';
import { makeStore } from '../test-utils/store';

const lisinopril = createMedicine({
  id: 'a', name: 'Lisinopril', strength: '10 mg', instructions: 'Morning', times: ['08:00'], supply: 20,
});

async function renderApp(...meds) {
  const store = await makeStore();
  meds.forEach((m) => store.put(m));
  await render(
    <AppStoreProvider store={store}>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </AppStoreProvider>,
  );
  return store;
}
const tab = (name, i) => screen.getByLabelText(`${name}, tab ${i} of 4`);

test('has the same four tabs as the Flutter app', () => {
  expect(TABS.map((t) => t.name)).toEqual(['Today', 'Medicines', 'History', 'More']);
});

test('switches between all four tabs', async () => {
  await renderApp(lisinopril);
  expect(screen.getByRole('header', { name: 'Today' })).toBeTruthy();
  await fireEvent.press(tab('Medicines', 2));
  expect(screen.getByRole('header', { name: 'Your medicines' })).toBeTruthy();
  await fireEvent.press(tab('History', 3));
  expect(screen.getByRole('header', { name: 'Dose history' })).toBeTruthy();
  await fireEvent.press(tab('More', 4));
  expect(screen.getByRole('header', { name: 'Settings & sharing' })).toBeTruthy();
});

test('add medicine flow: form → review → saved and listed', async () => {
  const store = await renderApp();
  await fireEvent.press(screen.getByRole('button', { name: 'Add medicine' }));
  expect(screen.getByRole('header', { name: 'Add medicine' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Medicine name'), 'Aspirin');
  await fireEvent.changeText(screen.getByLabelText('Strength / dosage'), '81 mg');
  await fireEvent.changeText(screen.getByLabelText('Daily times (HH:mm, separated by commas)'), '09:00');
  await fireEvent.press(screen.getByRole('button', { name: 'Review medicine' }));
  expect(screen.getByRole('header', { name: 'Review medicine' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Save medicine' }));
  expect(store.medicines.map((m) => m.name)).toEqual(['Aspirin']);
  expect(screen.getByRole('header', { name: 'Your medicines' })).toBeTruthy();
  expect(screen.getByText('Aspirin')).toBeTruthy();
});

test('edit flow from details, with Edit details going back to the form', async () => {
  const store = await renderApp(lisinopril);
  await fireEvent.press(tab('Medicines', 2));
  await fireEvent.press(screen.getByRole('button', { name: 'View details for Lisinopril' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Edit Lisinopril' }));
  expect(screen.getByRole('header', { name: 'Edit medicine' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Strength / dosage'), '20 mg');
  await fireEvent.press(screen.getByRole('button', { name: 'Review medicine' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Edit details' }));
  expect(screen.getByLabelText('Strength / dosage').props.value).toBe('20 mg');
  await fireEvent.press(screen.getByRole('button', { name: 'Review medicine' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save medicine' }));
  expect(store.medicines[0]).toMatchObject({ id: 'a', strength: '20 mg' });
});

test('dose taken on Today appears in History and can be corrected', async () => {
  const store = await renderApp(lisinopril);
  await fireEvent.press(screen.getByLabelText('Mark Taken'));
  await fireEvent.press(tab('History', 3));
  expect(screen.getByText('Status: Taken')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Set Lisinopril • 2026-10-19 • 08:00 to Skipped' }));
  expect(store.status('2026-10-19|a|08:00')).toBe('Skipped');
});

test('More → Symptoms and Summary, and Today shortcuts', async () => {
  await renderApp(lisinopril);
  await fireEvent.press(screen.getByRole('button', { name: 'Log symptom' }));
  expect(screen.getByRole('header', { name: 'Symptoms' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Symptom'), 'Cough');
  await fireEvent.press(screen.getByRole('button', { name: 'Save symptom' }));
  await fireEvent.press(screen.getByLabelText('Go back'));
  await fireEvent.press(tab('More', 4));
  await fireEvent.press(screen.getByRole('button', { name: 'Appointment summary' }));
  expect(screen.getByRole('header', { name: 'Appointment summary' })).toBeTruthy();
  expect(screen.getByText('Cough • Mild • ')).toBeTruthy();
});

test('text size chosen in More applies across the app', async () => {
  const store = await renderApp(lisinopril);
  await fireEvent.press(tab('More', 4));
  await fireEvent.press(screen.getByRole('radio', { name: '200%' }));
  expect(store.textScale).toBe(2);
  await fireEvent.press(tab('Today', 1));
  const title = screen.getByRole('header', { name: 'Today' });
  expect(title.props.style).toEqual(expect.arrayContaining([expect.objectContaining({ fontSize: 64 })]));
});

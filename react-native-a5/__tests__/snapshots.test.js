// Snapshot tests: one per screen, so an unintended layout or text change shows up in review.
import React from 'react';
import { render } from '@testing-library/react-native';
import { AppStoreProvider } from '../src/state/AppStoreContext';
import { createMedicine } from '../src/models/medicine';
import { makeStore } from '../test-utils/store';
import TodayScreen from '../src/screens/TodayScreen';
import MedicinesScreen from '../src/screens/MedicinesScreen';
import MedicineDetailsScreen from '../src/screens/MedicineDetailsScreen';
import DoseScreen from '../src/screens/DoseScreen';
import MedicineFormScreen from '../src/screens/MedicineFormScreen';
import MedicineReviewScreen from '../src/screens/MedicineReviewScreen';
import HistoryScreen from '../src/screens/HistoryScreen';
import SymptomsScreen from '../src/screens/SymptomsScreen';
import SummaryScreen from '../src/screens/SummaryScreen';
import SettingsScreen from '../src/screens/SettingsScreen';

// The live clock would change every snapshot, so replace it with a fixed label
jest.mock('../src/components/HeaderClock', () => {
  const { Text } = require('react-native');
  return { __esModule: true, default: () => <Text>9:00 AM</Text>, formatTime: () => '9:00 AM' };
});

const med = createMedicine({
  id: 'a', name: 'Lisinopril', strength: '10 mg', instructions: 'Take in the morning', times: ['08:00', '20:00'], supply: 20,
});
const nav = { navigate: jest.fn(), goBack: jest.fn(), popTo: jest.fn(), canGoBack: () => true };
const draft = { name: 'Aspirin', strength: '81 mg', instructions: 'With food', times: '09:00', supply: '30' };

async function storeWithData() {
  const store = await makeStore();
  store.put(med);
  store.record(store.doseKey(med, '08:00'), 'Taken');
  store.symptom('Headache', 'Mild', 'Morning');
  store.symptoms[0].date = '2026-10-19T13:00:00.000Z';
  return store;
}

const cases = [
  ['Today', () => <TodayScreen navigation={nav} />],
  ['Medicines', () => <MedicinesScreen navigation={nav} />],
  ['MedicineDetails', () => <MedicineDetailsScreen navigation={nav} route={{ params: { id: 'a' } }} />],
  ['Dose', () => <DoseScreen navigation={nav} route={{ params: { medicineId: 'a', time: '20:00' } }} />],
  ['MedicineForm (add)', () => <MedicineFormScreen navigation={nav} route={{}} />],
  ['MedicineForm (edit)', () => <MedicineFormScreen navigation={nav} route={{ params: { id: 'a' } }} />],
  ['MedicineReview', () => <MedicineReviewScreen navigation={nav} route={{ params: { draft } }} />],
  ['History', () => <HistoryScreen />],
  ['Symptoms', () => <SymptomsScreen navigation={nav} />],
  ['Summary', () => <SummaryScreen navigation={nav} />],
  ['Settings', () => <SettingsScreen navigation={nav} />],
];

test.each(cases)('%s screen matches snapshot', async (_name, ui) => {
  const store = await storeWithData();
  const { toJSON } = await render(<AppStoreProvider store={store}>{ui()}</AppStoreProvider>);
  expect(toJSON()).toMatchSnapshot();
});

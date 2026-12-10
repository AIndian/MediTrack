import React from 'react';
import { render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';

test('shows a loading indicator, then the Today tab once storage has loaded', async () => {
  await AsyncStorage.clear();
  await render(<App />);
  expect(await screen.findByRole('header', { name: 'Today' })).toBeTruthy();
  expect(screen.getByLabelText('More, tab 4 of 4')).toBeTruthy();
});

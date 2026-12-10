import React from 'react';
import { render } from '@testing-library/react';
import { App } from '../../src/App.jsx';

/** Installs a fake preload bridge on window and returns it plus a way to fire menu actions. */
export function installBridge(overrides = {}) {
  let actionCallback = null;
  const unsubscribe = jest.fn();
  const bridge = {
    loadMedications: jest.fn(() => Promise.resolve(null)),
    saveMedications: jest.fn(() => Promise.resolve({ success: true })),
    about: jest.fn(() => Promise.resolve({ version: '1.2.3', platform: 'win32' })),
    onAction: jest.fn(cb => { actionCallback = cb; return unsubscribe; }),
    ...overrides
  };
  window.meditrackDesktop = bridge;
  return { bridge, unsubscribe, fire: action => actionCallback(action) };
}

export function removeBridge() {
  delete window.meditrackDesktop;
}

export function renderApp() {
  return render(<App />);
}

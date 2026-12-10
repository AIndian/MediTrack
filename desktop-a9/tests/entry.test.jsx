import React from 'react';

describe('renderer entry (main.jsx)', () => {
  afterEach(() => { document.body.innerHTML = ''; jest.resetModules(); jest.dontMock('react-dom/client'); });

  test('mounts <App/> inside StrictMode when #root exists', () => {
    document.body.innerHTML = '<div id="root"></div>';
    const render = jest.fn();
    const createRoot = jest.fn(() => ({ render }));
    jest.doMock('react-dom/client', () => ({ createRoot }));
    require('../src/main.jsx');
    expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
    const tree = render.mock.calls[0][0];
    expect(tree.type).toBe(React.StrictMode);
  });

  test('does nothing when #root is missing', () => {
    const createRoot = jest.fn();
    jest.doMock('react-dom/client', () => ({ createRoot }));
    require('../src/main.jsx');
    expect(createRoot).not.toHaveBeenCalled();
  });

  test('really renders the app into the DOM end to end', () => {
    document.body.innerHTML = '<div id="root"></div>';
    const { act } = require('react');
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    act(() => { require('../src/main.jsx'); });
    expect(document.querySelector('h1').textContent).toBe('Dashboard Overview');
  });
});

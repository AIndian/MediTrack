import React from 'react';
import { screen, within, act, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { installBridge, removeBridge, renderApp } from './helpers/render-helpers.jsx';

afterEach(removeBridge);

const nav = name => within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name });
const status = () => screen.getByRole('status');

describe('layout and navigation (browser preview, no Electron bridge)', () => {
  test('renders landmarks, skip link and the dashboard', () => {
    renderApp();
    expect(screen.getByRole('banner')).toHaveTextContent('MediTrack');
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard Overview' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toBeInTheDocument();
    expect(nav('Dashboard')).toHaveAttribute('aria-current', 'page');
  });

  test('dashboard shows computed values from the data', () => {
    renderApp();
    expect(screen.getByText(/1 of 3 doses completed \(33%\)/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Doses completed' })).toHaveAttribute('value', '1');
    expect(screen.getByText(/Vitamin D — 2:00 PM/)).toBeInTheDocument();
    expect(screen.getByText('0 missed doses today')).toBeInTheDocument();
  });

  test.each([
    ["Today's Doses", "Today's Doses"],
    ['Medications', 'Medications'],
    ['History', 'History'],
    ['Settings', 'Settings'],
    ['Dashboard', 'Dashboard Overview']
  ])('navigates to %s and moves focus to its heading', async (button, heading) => {
    const user = userEvent.setup();
    renderApp();
    if (button === 'Dashboard') await user.click(nav('Settings'));
    await user.click(nav(button));
    const h1 = screen.getByRole('heading', { level: 1, name: heading });
    expect(h1).toHaveFocus();
    expect(nav(button)).toHaveAttribute('aria-current', 'page');
    expect(status()).toHaveTextContent(`Ready • ${button}`);
  });

  test('the Refresh toolbar button returns to the dashboard', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('History'));
    await user.click(screen.getByRole('button', { name: /Refresh/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard Overview' })).toBeInTheDocument();
  });

  test('toolbar is a labelled toolbar', () => {
    renderApp();
    expect(screen.getByRole('toolbar', { name: 'Actions' })).toBeInTheDocument();
  });

  test('skip link moves focus to the content region', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('link', { name: 'Skip to main content' }));
    expect(screen.getByRole('region', { name: 'Page content' })).toHaveFocus();
  });

  test('keyboard-only: Tab reaches skip link first, then the nav', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus();
    await user.tab();
    expect(nav('Dashboard')).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(nav("Today's Doses")).toHaveFocus();
    await user.keyboard(' ');
    expect(screen.getByRole('heading', { level: 1, name: "Today's Doses" })).toBeInTheDocument();
  });
});

describe('dose tracking', () => {
  test("marking a dose taken updates Today's Doses, Dashboard and History", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav("Today's Doses"));
    await user.click(screen.getByRole('button', { name: 'Mark Vitamin D as taken' }));
    expect(screen.getByRole('button', { name: 'Mark Vitamin D as taken' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Mark Iron as missed' }));
    expect(screen.getByRole('button', { name: 'Mark Iron as missed' })).toBeDisabled();

    await user.click(nav('Dashboard'));
    expect(screen.getByText(/2 of 3 doses completed \(67%\)/)).toBeInTheDocument();
    expect(screen.getByText('1 missed dose today')).toBeInTheDocument();
    expect(screen.getByText('No upcoming doses.')).toBeInTheDocument();

    await user.click(nav('History'));
    expect(screen.getByText(/2:00 PM — Vitamin D — Taken/)).toBeInTheDocument();
    expect(screen.getByText(/6:00 PM — Iron — Missed/)).toBeInTheDocument();
  });

  test('History is empty until doses are resolved', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav("Today's Doses"));
    await user.click(screen.getByRole('button', { name: 'Mark Vitamin B12 as missed' }));
    await user.click(nav('Medications'));
    for (const name of ['Vitamin B12', 'Vitamin D', 'Iron']) {
      await user.click(screen.getByRole('button', { name: `Remove ${name}` }));
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    }
    expect(screen.getByText('No medications added yet.')).toBeInTheDocument();
    await user.click(nav("Today's Doses"));
    expect(screen.getByText('No medications scheduled.')).toBeInTheDocument();
    await user.click(nav('History'));
    expect(screen.getByText('No doses recorded yet.')).toBeInTheDocument();
    await user.click(nav('Dashboard'));
    expect(screen.getByText(/0 of 0 doses completed \(0%\)/)).toBeInTheDocument();
  });

  test('removing a medication keeps the others', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('Medications'));
    await user.click(screen.getByRole('button', { name: 'Remove Iron' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Remove medication?' })).getByRole('button', { name: 'Remove' }));
    const list = screen.getByRole('list', { name: 'Medication list' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).queryByText(/Iron/)).not.toBeInTheDocument();
  });
});

describe('Add Medication dialog', () => {
  async function openAdd(user) {
    await user.click(screen.getByRole('button', { name: /Add Medication/ }));
    return screen.getByRole('dialog', { name: 'Add Medication' });
  }

  test('opens as an accessible modal with focus on the first field', async () => {
    const user = userEvent.setup();
    renderApp();
    const dialog = await openAdd(user);
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByLabelText('Medication name')).toHaveFocus();
  });

  test('shows an announced error for missing fields and keeps the dialog open', async () => {
    const user = userEvent.setup();
    renderApp();
    await openAdd(user);
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter both a medication name and dosage.');
    expect(screen.getByLabelText('Medication name')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('rejects an over-long name', async () => {
    const user = userEvent.setup();
    renderApp();
    await openAdd(user);
    fireEvent.change(screen.getByLabelText('Medication name'), { target: { value: 'x'.repeat(121) } });
    await user.type(screen.getByLabelText('Dosage'), '1 mg');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('too long');
  });

  test('saves a valid medication, navigates to Medications and returns focus', async () => {
    const user = userEvent.setup();
    renderApp();
    await openAdd(user);
    await user.type(screen.getByLabelText('Medication name'), 'Zinc');
    await user.type(screen.getByLabelText('Dosage'), '20 mg');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Medications' })).toBeInTheDocument();
    expect(screen.getByText('Zinc — 20 mg')).toBeInTheDocument();
  });

  test('Cancel and Escape close the dialog and restore focus to the opener', async () => {
    const user = userEvent.setup();
    renderApp();
    const opener = screen.getByRole('button', { name: /Add Medication/ });
    await openAdd(user);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();

    await user.click(opener);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  test('Tab is trapped inside the dialog (forward and backward)', async () => {
    const user = userEvent.setup();
    renderApp();
    await openAdd(user);
    const name = screen.getByLabelText('Medication name');
    const save = screen.getByRole('button', { name: 'Save' });
    save.focus();
    await user.tab();
    expect(name).toHaveFocus();
    await user.tab({ shift: true });
    expect(save).toHaveFocus();
    await user.tab();
    await user.tab();
    expect(screen.getByLabelText('Dosage')).toHaveFocus();
  });
});

describe('Search dialog', () => {
  test('empty search shows an error', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Search/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Search' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a medication name.');
  });

  test('finds matches case-insensitively', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Search/ }));
    await user.type(screen.getByLabelText('Medication name'), 'vitamin{Enter}');
    expect(screen.getByText('Vitamin B12 — 500 mcg')).toBeInTheDocument();
    expect(screen.getByText('Vitamin D — 1,000 IU')).toBeInTheDocument();
  });

  test('reports no match, and clears the error after a valid query', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Search/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Search' }));
    await user.type(screen.getByLabelText('Medication name'), 'zzz{Enter}');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('No matching medication found.')).toBeInTheDocument();
  });

  test('an empty search after a result clears the previous results', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Search/ }));
    await user.type(screen.getByLabelText('Medication name'), 'iron{Enter}');
    expect(screen.getByText('Iron — 65 mg')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Medication name'));
    await user.keyboard('{Enter}');
    expect(screen.queryByText('Iron — 65 mg')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  test('Ctrl+F opens search; Ctrl+Shift+F and other keys do not', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.keyboard('{Control>}{Shift>}f{/Shift}{/Control}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.keyboard('x');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.keyboard('{Control>}f{/Control}');
    expect(screen.getByRole('dialog', { name: 'Search Medications' })).toBeInTheDocument();
    expect(screen.getByLabelText('Medication name')).toHaveFocus();
  });

  test('Close button closes the dialog', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Search/ }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Help dialog', () => {
  test('lists keyboard shortcuts and focuses the dialog itself', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Help/ }));
    const dialog = screen.getByRole('dialog', { name: 'MediTrack Help' });
    expect(dialog).toHaveFocus();
    expect(within(dialog).getByText(/Ctrl\+N/)).toBeInTheDocument();
    expect(within(dialog).getByText(/F1/)).toBeInTheDocument();
  });

  test('Shift+Tab from the dialog wraps to the last control; Tab wraps back to the first', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Help/ }));
    const close = screen.getByRole('button', { name: 'Close' });
    await user.tab({ shift: true });
    expect(close).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
  });

  test('Close button dismisses it', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Help/ }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('other keys inside a dialog are ignored by the focus trap', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Help/ }));
    await user.keyboard('a');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('Electron bridge integration (IPC)', () => {
  test('loads saved medications from the main process', async () => {
    const saved = [{ name: 'Saved Med', dose: '1 mg', time: '9:00 AM', status: 'Taken' }];
    const { bridge } = installBridge({ loadMedications: jest.fn(() => Promise.resolve(saved)) });
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(bridge.loadMedications).toHaveBeenCalled());
    await user.click(nav('Medications'));
    expect(await screen.findByText('Saved Med — 1 mg')).toBeInTheDocument();
  });

  test('keeps demo data when nothing was saved (null)', async () => {
    const { bridge } = installBridge();
    const user = userEvent.setup();
    renderApp();
    await waitFor(() => expect(bridge.about).toHaveBeenCalled());
    await user.click(nav('Medications'));
    expect(screen.getByText('Vitamin B12 — 500 mcg')).toBeInTheDocument();
  });

  test('an empty saved list is respected', async () => {
    installBridge({ loadMedications: jest.fn(() => Promise.resolve([])) });
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('Medications'));
    expect(await screen.findByText('No medications added yet.')).toBeInTheDocument();
  });

  test('reports a load failure in the status bar', async () => {
    installBridge({ loadMedications: jest.fn(() => Promise.reject(new Error('disk'))) });
    renderApp();
    expect(await screen.findByText(/Load failed: disk/)).toBeInTheDocument();
  });

  test('ignores late responses after unmount', async () => {
    let resolveLoad, resolveAbout, rejectLoad;
    const { bridge } = installBridge({
      loadMedications: jest.fn(() => new Promise(r => { resolveLoad = r; })),
      about: jest.fn(() => new Promise(r => { resolveAbout = r; }))
    });
    const first = renderApp();
    first.unmount();
    await act(async () => { resolveLoad([{ name: 'x', dose: 'y', time: 't', status: 'Taken' }]); resolveAbout({}); });
    expect(bridge.loadMedications).toHaveBeenCalled();

    installBridge({ loadMedications: jest.fn(() => new Promise((_, rej) => { rejectLoad = rej; })) });
    const second = renderApp();
    second.unmount();
    await act(async () => { rejectLoad(new Error('late')); });
  });

  test('tolerates the about call failing', async () => {
    installBridge({ about: jest.fn(() => Promise.reject(new Error('nope'))) });
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('Settings'));
    expect(screen.getByText('Running in browser preview')).toBeInTheDocument();
  });

  test('Settings shows the version and platform from the main process', async () => {
    installBridge();
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('Settings'));
    expect(await screen.findByText('Version 1.2.3 (win32)')).toBeInTheDocument();
  });

  test('adding a medication saves through IPC and reports success', async () => {
    const { bridge } = installBridge();
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: /Add Medication/ }));
    await user.type(screen.getByLabelText('Medication name'), 'Zinc');
    await user.type(screen.getByLabelText('Dosage'), '20 mg');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(bridge.saveMedications).toHaveBeenCalledTimes(1));
    expect(bridge.saveMedications.mock.calls[0][0].at(-1)).toMatchObject({ name: 'Zinc', dose: '20 mg' });
    expect(await screen.findByText(/Medications saved/)).toBeInTheDocument();
  });

  test('reports a save failure', async () => {
    installBridge({ saveMedications: jest.fn(() => Promise.reject(new Error('read-only'))) });
    const user = userEvent.setup();
    renderApp();
    await user.click(nav("Today's Doses"));
    await user.click(screen.getByRole('button', { name: 'Mark Iron as taken' }));
    expect(await screen.findByText(/Save failed: read-only/)).toBeInTheDocument();
  });

  test('status changes and removals are persisted', async () => {
    const { bridge } = installBridge();
    const user = userEvent.setup();
    renderApp();
    await user.click(nav("Today's Doses"));
    await user.click(screen.getByRole('button', { name: 'Mark Iron as taken' }));
    await user.click(nav('Medications'));
    await user.click(screen.getByRole('button', { name: 'Remove Iron' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(bridge.saveMedications).toHaveBeenCalledTimes(2));
    expect(bridge.saveMedications.mock.calls[1][0]).toHaveLength(2);
  });

  describe('native menu / tray actions pushed from the main process', () => {
    test.each([
      ['add', 'Add Medication'],
      ['search', 'Search Medications'],
      ['help', 'MediTrack Help']
    ])('"%s" opens the %s dialog', async (action, title) => {
      const { fire } = installBridge();
      renderApp();
      act(() => fire(action));
      expect(await screen.findByRole('dialog', { name: title })).toBeInTheDocument();
    });

    test.each([
      ['go-dashboard', 'Dashboard Overview', 'History'],
      ['go-doses', "Today's Doses", null],
      ['go-medications', 'Medications', null],
      ['go-history', 'History', null],
      ['go-settings', 'Settings', null]
    ])('"%s" navigates to %s', async (action, heading, preNav) => {
      const { fire } = installBridge();
      const user = userEvent.setup();
      renderApp();
      if (preNav) await user.click(nav(preNav));
      act(() => fire(action));
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    });

    test('"save" persists the latest list, including unsaved changes', async () => {
      const { bridge, fire } = installBridge();
      const user = userEvent.setup();
      renderApp();
      await user.click(nav('Medications'));
      await user.click(screen.getByRole('button', { name: 'Remove Iron' }));
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
      bridge.saveMedications.mockClear();
      await act(async () => fire('save'));
      expect(bridge.saveMedications).toHaveBeenCalledTimes(1);
      expect(bridge.saveMedications.mock.calls[0][0]).toHaveLength(2);
      expect(await screen.findByText(/Medications saved/)).toBeInTheDocument();
    });

    test('a menu action while a dialog is open swaps the dialog', async () => {
      const { fire } = installBridge();
      renderApp();
      act(() => fire('help'));
      expect(await screen.findByRole('dialog', { name: 'MediTrack Help' })).toBeInTheDocument();
      act(() => fire('search'));
      expect(await screen.findByRole('dialog', { name: 'Search Medications' })).toBeInTheDocument();
      expect(screen.getAllByRole('dialog')).toHaveLength(1);
    });

    test('unsubscribes from main-process actions on unmount', () => {
      const { unsubscribe } = installBridge();
      renderApp().unmount();
      expect(unsubscribe).toHaveBeenCalled();
    });
  });
});

describe('without the Electron bridge', () => {
  test('edits still work in memory and nothing tries to save', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav("Today's Doses"));
    await user.click(screen.getByRole('button', { name: 'Mark Iron as taken' }));
    expect(status()).toHaveTextContent('Ready • Today\'s Doses');
    expect(status()).not.toHaveTextContent('saved');
  });
});

describe('Remove confirmation (WCAG 3.3.4 error prevention)', () => {
  test('asks first, names the medication, and Cancel keeps it', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('Medications'));
    await user.click(screen.getByRole('button', { name: 'Remove Iron' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove medication?' });
    expect(within(dialog).getByText(/Remove Iron from your medication list/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Iron — 65 mg')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove Iron' })).toHaveFocus();
  });

  test('Escape cancels too', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('Medications'));
    await user.click(screen.getByRole('button', { name: 'Remove Iron' }));
    await user.keyboard('{Escape}');
    expect(screen.getByText('Iron — 65 mg')).toBeInTheDocument();
  });

  test('confirming removes it and moves focus to the page heading', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('Medications'));
    await user.click(screen.getByRole('button', { name: 'Remove Iron' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove' }));
    expect(screen.queryByText('Iron — 65 mg')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Medications' })).toHaveFocus();
  });
});

import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { renderApp } from './helpers/render-helpers.jsx';
import { arrowNavigate } from '../src/App.jsx';

/* ---------- WCAG contrast maths (WCAG 2.1 relative luminance) ---------- */
const channel = c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'style.css'), 'utf8');
const token = name => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))[1];

describe('WCAG 1.4.3 / 1.4.11 colour contrast (real values from style.css)', () => {
  const T = token;
  test('contrast helper matches known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrast('#777777', '#ffffff')).toBeLessThan(4.5);
  });
  test.each([
    ['body text on page background', 'text', 'bg'],
    ['body text on cards/dialogs', 'text', 'surface'],
    ['body text on sidebar', 'text', 'nav-bg'],
    ['active nav item', 'accent-strong', 'nav-active-bg'],
    ['primary button text', 'surface', 'accent'],
    ['status / muted text', 'muted', 'bg'],
    ['error text', 'error', 'surface']
  ])('text contrast >= 4.5:1 — %s', (_name, fg, bg) => {
    expect(contrast(T(fg), T(bg))).toBeGreaterThanOrEqual(4.5);
  });
  test.each([
    ['body text on page background', 'text', 'bg'],
    ['body text on cards/dialogs', 'text', 'surface'],
    ['body text on sidebar', 'text', 'nav-bg'],
    ['active nav item', 'accent-strong', 'nav-active-bg'],
    ['primary button text', 'surface', 'accent'],
    ['status / muted text', 'muted', 'bg'],
    ['muted text on sidebar', 'muted', 'nav-bg'],
    ['error text', 'error', 'surface']
  ])('AAA 1.4.6 enhanced contrast >= 7:1 — %s', (_name, fg, bg) => {
    expect(contrast(T(fg), T(bg))).toBeGreaterThanOrEqual(7);
  });
  test('header text meets AAA 7:1 too', () => {
    const header = css.match(/header\s*{[^}]*background:\s*(#[0-9a-f]{6})/s)[1];
    expect(contrast('#ffffff', header)).toBeGreaterThanOrEqual(7);
  });
  test.each(['bg', 'surface', 'nav-bg', 'nav-active-bg'])(
    'UI component borders >= 3:1 against %s', bg => {
      expect(contrast(T('border-ui'), T(bg))).toBeGreaterThanOrEqual(3);
    });
  test.each(['bg', 'nav-bg', 'surface'])('focus ring (accent) >= 3:1 against %s', bg => {
    expect(contrast(T('accent'), T(bg))).toBeGreaterThanOrEqual(3);
  });
  test('header text (white on #14283e) >= 4.5:1', () => {
    const header = css.match(/header\s*{[^}]*background:\s*(#[0-9a-f]{6})/s)[1];
    expect(contrast('#ffffff', header)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('CSS accessibility rules (focus, forced colours, motion)', () => {
  test('keyboard focus is never removed without a visible replacement', () => {
    expect(css).toMatch(/button:focus-visible[\s\S]*outline:\s*3px solid/);
    expect(css).toMatch(/\.skip-link:focus\s*{\s*top:\s*8px/);
  });
  test('supports Windows High Contrast (forced-colors) and prefers-contrast', () => {
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('@media (prefers-contrast: more)');
    expect(css).toMatch(/Highlight/);
  });
  test('AAA 2.5.5: all buttons, inputs and the skip link are at least 44px tall', () => {
    expect(css).toMatch(/button,\s*input,\s*\.skip-link\s*{\s*min-height:\s*44px/);
    expect(css).toMatch(/button\s*{\s*min-width:\s*44px/);
  });
  test('WCAG 1.4.10 reflow: narrow-window sidebar buttons keep their size instead of overlapping', () => {
    expect(css).toMatch(/@media \(max-width: 750px\)[\s\S]*nav button\s*{[^}]*flex:\s*0 0 auto/);
  });
  test('honours prefers-reduced-motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});

/* ---------- axe-style structural rules, run against every page and dialog ---------- */
function accessibleName(el) {
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) return labelledBy.split(' ').map(id => document.getElementById(id)?.textContent ?? '').join(' ').trim();
  const label = el.getAttribute('aria-label');
  if (label) return label.trim();
  if (el.id) {
    const forLabel = document.querySelector(`label[for="${el.id}"]`);
    if (forLabel) return forLabel.textContent.trim();
  }
  const clone = el.cloneNode(true);
  clone.querySelectorAll('[aria-hidden="true"]').forEach(n => n.remove());
  return clone.textContent.trim();
}

function auditDom(root = document.body) {
  const problems = [];
  root.querySelectorAll('button, a[href], input, [role="dialog"], [role="toolbar"], nav, progress, section[aria-label]').forEach(el => {
    if (!accessibleName(el)) problems.push(`no accessible name: <${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}>`);
  });
  const ids = [...root.querySelectorAll('[id]')].map(e => e.id);
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach(id => problems.push(`duplicate id: ${id}`));
  root.querySelectorAll('[aria-labelledby],[aria-describedby]').forEach(el => {
    ['aria-labelledby', 'aria-describedby'].forEach(attr => {
      (el.getAttribute(attr) || '').split(' ').filter(Boolean).forEach(id => {
        if (!document.getElementById(id)) problems.push(`${attr} points to missing id ${id}`);
      });
    });
  });
  if (root.querySelectorAll('h1').length !== 1) problems.push('page must have exactly one h1');
  if (root.querySelectorAll('main').length !== 1) problems.push('page must have exactly one main landmark');
  if (root.querySelectorAll('[tabindex]:not([tabindex="-1"]):not([tabindex="0"])').length) problems.push('positive tabindex');
  root.querySelectorAll('img').forEach(img => { if (!img.hasAttribute('alt')) problems.push('img without alt'); });
  root.querySelectorAll('[role="alert"],[role="status"]').forEach(() => {});
  return problems;
}

const nav = name => within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name });
const PAGES = ["Dashboard", "Today's Doses", 'Medications', 'History', 'Settings'];

describe('automated structural audit (axe-equivalent rules)', () => {
  test('audit helper detects problems', () => {
    document.body.innerHTML = '<main><button></button><h1>a</h1><h1>b</h1><div id="x"></div><div id="x"></div></main><input id="q"/>';
    const found = auditDom();
    expect(found).toEqual(expect.arrayContaining([
      'no accessible name: <button>', 'no accessible name: <input#q>', 'duplicate id: x', 'page must have exactly one h1'
    ]));
    document.body.innerHTML = '<div aria-labelledby="nope"></div>';
    expect(auditDom().join()).toContain('missing id nope');
    document.body.innerHTML = '<main><h1>t</h1><img src="a.png"><div tabindex="3"></div></main>';
    expect(auditDom()).toEqual(expect.arrayContaining(['img without alt', 'positive tabindex']));
    document.body.innerHTML = '';
  });

  test.each(PAGES)('%s page has zero violations', async page => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav(page));
    expect(auditDom()).toEqual([]);
  });

  test.each([
    ['Add Medication', /Add Medication/],
    ['Search Medications', /Search/],
    ['MediTrack Help', /Help/]
  ])('%s dialog has zero violations', async (title, opener) => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getAllByRole('button', { name: opener })[0]);
    expect(screen.getByRole('dialog', { name: title })).toBeInTheDocument();
    expect(auditDom()).toEqual([]);
  });

  test('dialogs with validation errors still have zero violations', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Add Medication' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(auditDom()).toEqual([]);
  });

  test('heading hierarchy never skips a level', async () => {
    const user = userEvent.setup();
    renderApp();
    for (const page of PAGES) {
      await user.click(nav(page));
      const levels = screen.getAllByRole('heading').map(h => Number(h.tagName[1]));
      expect(levels[0]).toBe(1);
      levels.slice(1).forEach((l, i) => expect(l - levels[i]).toBeLessThanOrEqual(1));
    }
  });

  test('decorative toolbar glyphs are hidden from screen readers', () => {
    renderApp();
    const add = screen.getByRole('button', { name: 'Add Medication' });
    expect(add.querySelector('[aria-hidden="true"]')).toHaveTextContent('＋');
    ['Search', 'Refresh', 'Help'].forEach(n => expect(screen.getByRole('button', { name: n })).toBeInTheDocument());
  });
});

describe('screen-reader semantics (WCAG 4.1.2, 4.1.3, 3.3.1)', () => {
  test('validation error is announced and tied to the invalid fields', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Add Medication' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    const alert = screen.getByRole('alert');
    expect(screen.getByLabelText('Medication name')).toHaveAccessibleDescription(alert.textContent);
    expect(screen.getByLabelText('Dosage')).toHaveAttribute('aria-invalid', 'true');
  });

  test('search error is linked to its field and cleared when valid', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    const input = screen.getByLabelText('Medication name');
    await user.type(input, '{Enter}');
    expect(input).toHaveAttribute('aria-describedby', 'searchError');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    await user.type(input, 'iron{Enter}');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  test('search results are in a polite live region', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(document.querySelector('[aria-live="polite"]')).toBeInTheDocument();
  });

  test('status bar is a live status region', () => {
    renderApp();
    expect(screen.getByRole('status')).toHaveTextContent('Ready • Dashboard');
  });

  test('current page is exposed with aria-current', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav('History'));
    expect(nav('History')).toHaveAttribute('aria-current', 'page');
    expect(nav('Dashboard')).not.toHaveAttribute('aria-current');
  });

  test('progress bar has a label and value', () => {
    renderApp();
    expect(screen.getByRole('progressbar', { name: 'Doses completed' })).toBeInTheDocument();
  });
});

describe('keyboard operation (WCAG 2.1.1, 2.1.2, 2.4.3, 2.4.7)', () => {
  test('arrow keys, Home and End move through the sidebar', async () => {
    const user = userEvent.setup();
    renderApp();
    nav('Dashboard').focus();
    await user.keyboard('{ArrowDown}');
    expect(nav("Today's Doses")).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(nav('Medications')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(nav("Today's Doses")).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(nav('Dashboard')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(nav('Settings')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(nav('Dashboard')).toHaveFocus();
    await user.keyboard('{End}');
    expect(nav('Settings')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(nav('Dashboard')).toHaveFocus();
  });

  test('arrow keys also work in the toolbar and other keys are ignored', async () => {
    const user = userEvent.setup();
    renderApp();
    const toolbar = within(screen.getByRole('toolbar', { name: 'Actions' }));
    toolbar.getByRole('button', { name: 'Add Medication' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(toolbar.getByRole('button', { name: 'Search' })).toHaveFocus();
    await user.keyboard('a');
    expect(toolbar.getByRole('button', { name: 'Search' })).toHaveFocus();
  });

  test('arrowNavigate ignores keys it does not handle without preventing default', () => {
    const event = { key: 'x', currentTarget: document.createElement('div'), preventDefault: jest.fn() };
    arrowNavigate(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  test('every interactive control can be reached with Tab alone', async () => {
    const user = userEvent.setup();
    renderApp();
    const reached = new Set();
    for (let i = 0; i < 20; i += 1) {
      await user.tab();
      reached.add(accessibleName(document.activeElement));
    }
    ['Skip to main content', 'Dashboard', 'Settings', 'Add Medication', 'Search', 'Refresh', 'Help']
      .forEach(name => expect(reached).toContain(name));
  });

  test('Enter and Space both activate buttons', async () => {
    const user = userEvent.setup();
    renderApp();
    nav('History').focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeInTheDocument();
    nav('Settings').focus();
    await user.keyboard(' ');
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
  });

  test('there is no keyboard trap: dialog can always be left with Escape', async () => {
    const user = userEvent.setup();
    renderApp();
    for (const opener of ['Add Medication', 'Search', 'Help']) {
      await user.click(screen.getByRole('button', { name: opener }));
      await user.keyboard('{Tab}{Tab}{Tab}{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: opener })).toHaveFocus();
    }
  });

  test('page heading receives focus after navigation (screen readers announce it)', async () => {
    const user = userEvent.setup();
    renderApp();
    fireEvent.click(nav('Medications'));
    expect(screen.getByRole('heading', { level: 1, name: 'Medications' })).toHaveFocus();
    await user.keyboard('{Tab}');
    expect(document.activeElement).not.toBe(document.body);
  });

  test('Today\'s Doses buttons have unique, descriptive names', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(nav("Today's Doses"));
    const names = screen.getAllByRole('button').map(b => accessibleName(b));
    ['Mark Iron as taken', 'Mark Iron as missed', 'Mark Vitamin D as taken'].forEach(n => expect(names).toContain(n));
  });
});

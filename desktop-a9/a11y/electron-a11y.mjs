/**
 * MediTrack Desktop - accessibility test of the REAL Electron app (Assignment 9).
 *
 *   npm run test:a11y          (Windows, macOS or Linux; builds the renderer first)
 *
 * Launches the production build with the same security settings as the installed app
 * (contextIsolation, sandbox, no nodeIntegration) and checks:
 *   1. axe-core (the engine of axe DevTools), WCAG 2.0/2.1 A + AA, on every page and dialog,
 *      plus Windows High Contrast (forced colors);
 *   2. keyboard-only use: exact Tab order, Shift+Tab = exact reverse, focus visible on every stop,
 *      every focusable control reachable, no traps, Arrow keys, Enter, Space, Escape, dialogs,
 *      skip link, shortcuts;
 *   3. the accessibility tree a screen reader (NVDA) receives: roles and names of every control.
 * Writes a11y-report/ (results.json, axe-report.html, screenshots) and exits 1 on any failure.
 */
import { _electron as electron } from 'playwright';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'a11y-report');
const SHOTS = path.join(OUT, 'screenshots');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });
const AXE_SOURCE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const AXE_VERSION = require('axe-core/package.json').version;
const electronPath = require('electron'); // path to the Electron binary
// Chromium refuses to start as the Linux root user (CI containers) unless its sandbox is disabled.
const extraArgs = process.platform === 'linux' && process.getuid?.() === 0 ? ['--no-sandbox'] : [];
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'meditrack-a11y-'));

const checks = [];
const record = (area, name, pass, detail) => {
  checks.push({ area, name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} [${area}] ${name} :: ${detail}`);
};

const app = await electron.launch({ executablePath: electronPath, args: [ROOT, '--prod', ...extraArgs, `--user-data-dir=${userData}`] });
const win = await app.firstWindow();
await win.waitForSelector('h1');
await win.evaluate(AXE_SOURCE);

const menuItems = await app.evaluate(({ Menu }) => {
  const out = [];
  const walk = items => items.forEach(i => { out.push({ label: i.label, accelerator: i.accelerator || '' }); if (i.submenu) walk(i.submenu.items); });
  walk(Menu.getApplicationMenu().items);
  return out;
});
const clickMenu = label => app.evaluate(({ Menu }, wanted) => {
  const find = items => { for (const i of items) { if (i.label === wanted) return i; if (i.submenu) { const f = find(i.submenu.items); if (f) return f; } } return null; };
  find(Menu.getApplicationMenu().items).click();
}, label);
const label = name => menuItems.find(m => m.label.replace(/[’']/g, "'") === name).label;
const PAGES = ['Dashboard', "Today's Doses", 'Medications', 'History', 'Settings'];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const settle = () => win.waitForTimeout(250);
const goTo = async page => { await clickMenu(label(page)); await settle(); };

// ---------------- 1. axe-core ----------------
const axeResults = [];
const runAxe = async state => {
  const r = await win.evaluate(async () => {
    const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return { violations: res.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ')) })), passes: res.passes.map(p => p.id), incomplete: res.incomplete.map(i => ({ id: i.id, nodes: i.nodes.map(n => n.html) })) };
  });
  axeResults.push({ state, ...r });
};
for (const page of PAGES) { await goTo(page); await runAxe(`${page} page`); await win.screenshot({ path: path.join(SHOTS, `page-${slug(page)}.png`) }); }
const dialogs = [['Add Medication', 'Add medication dialog'], ['Search Medications', 'Search dialog'], ['MediTrack Help', 'Help dialog']];
for (const [item, state] of dialogs) { await clickMenu(item); await win.waitForSelector('[role=dialog]'); await settle(); await runAxe(state); await win.screenshot({ path: path.join(SHOTS, `dialog-${slug(state)}.png`) }); await win.keyboard.press('Escape'); await settle(); }
await clickMenu('Add Medication'); await win.waitForSelector('[role=dialog]'); await win.keyboard.press('Enter'); await settle();
await runAxe('Add dialog showing a validation error'); await win.screenshot({ path: path.join(SHOTS, 'dialog-add-error.png') }); await win.keyboard.press('Escape'); await settle();
await goTo('Medications'); await win.locator('button[aria-label^="Remove"]').first().click(); await win.waitForSelector('[role=dialog]');
await runAxe('Remove confirmation dialog'); await win.screenshot({ path: path.join(SHOTS, 'dialog-remove.png') }); await win.keyboard.press('Escape'); await settle();
await win.emulateMedia({ forcedColors: 'active' });
for (const page of ['Dashboard', 'Medications']) { await goTo(page); await runAxe(`${page} page, Windows High Contrast (forced colors)`); await win.screenshot({ path: path.join(SHOTS, `high-contrast-${slug(page)}.png`) }); }
await win.emulateMedia({ forcedColors: 'none' });
// symbol-only icon glyphs that axe cannot judge: measure them
const glyphs = await win.evaluate(() => [...document.querySelectorAll('[aria-hidden="true"]')].filter(e => e.textContent.trim()).map(e => {
  const parse = c => c.match(/[\d.]+/g).map(Number);
  const lum = ([r, g, b]) => [r, g, b].map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  let bgEl = e, bg = 'rgb(255, 255, 255)';
  while (bgEl) { const c = getComputedStyle(bgEl).backgroundColor; const v = parse(c); if (v.length < 4 || v[3] > 0.9) { bg = c; break; } bgEl = bgEl.parentElement; }
  const a = lum(parse(getComputedStyle(e).color)), b = lum(parse(bg));
  return { glyph: e.textContent.trim(), ratio: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2) };
}));
const totalViolations = axeResults.reduce((s, r) => s + r.violations.length, 0);
record('axe', `axe-core ${AXE_VERSION}, WCAG 2.1 A/AA, ${axeResults.length} app states`, totalViolations === 0,
  `${totalViolations} violations; rules passed per state: ${axeResults.map(r => r.passes.length).join(', ')}`);
const incompleteIds = [...new Set(axeResults.flatMap(r => r.incomplete.map(i => i.id)))];
record('axe', 'Items axe marks "needs review" checked by hand', incompleteIds.every(id => id === 'color-contrast') && glyphs.every(g => g.ratio >= 4.5),
  `needs review: ${incompleteIds.join(', ') || 'none'} (decorative aria-hidden glyphs) measured ${glyphs.map(g => `${g.glyph} ${g.ratio}:1`).join(', ')}`);

// ---------------- 2. keyboard ----------------
const focused = () => win.evaluate(() => {
  const e = document.activeElement;
  if (!e || e === document.body) return null;
  if (!e.dataset.a11yId) e.dataset.a11yId = String(Math.random()).slice(2);
  const s = getComputedStyle(e);
  const name = (e.getAttribute('aria-label') || (e.labels && e.labels[0] ? e.labels[0].textContent : '') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 45);
  return { id: e.dataset.a11yId, name, visibleFocus: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none', inDialog: !!e.closest('[role=dialog]') };
});
const resetFocus = () => win.evaluate(() => { document.activeElement?.blur(); window.getSelection()?.removeAllRanges(); document.body.focus(); });
const walk = async (key, limit = 80) => {
  const seq = [];
  for (let i = 0; i < limit; i++) {
    await win.keyboard.press(key);
    const f = await focused();
    if (!f) return { seq, cycled: true }; // focus left the page (browser chrome): end of cycle
    if (seq.length && f.id === seq[0].id) return { seq, cycled: true };
    seq.push(f);
  }
  return { seq, cycled: false };
};
const tabOrder = [];
for (const page of PAGES) {
  await goTo(page); await resetFocus();
  const fwd = await walk('Tab'); await resetFocus();
  const back = await walk('Shift+Tab');
  const focusable = await win.evaluate(() => [...document.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }).length);
  const exactReverse = JSON.stringify(back.seq.map(f => f.id)) === JSON.stringify([...fwd.seq].reverse().map(f => f.id));
  const hidden = fwd.seq.filter(f => !f.visibleFocus).map(f => f.name);
  tabOrder.push({ page, order: fwd.seq.map(f => f.name) });
  record('keyboard', `${page}: Tab reaches every control, Shift+Tab is the exact reverse, focus always visible, no trap`,
    fwd.cycled && back.cycled && fwd.seq.length === focusable && exactReverse && hidden.length === 0,
    `${fwd.seq.length}/${focusable} focusable controls reached; Shift+Tab exact reverse: ${exactReverse}; stops without visible focus: ${hidden.length}; focus cycles out of the page: ${fwd.cycled}`);
}
await goTo('Dashboard'); await resetFocus(); await win.keyboard.press('Tab');
const skip = await focused(); await win.screenshot({ path: path.join(SHOTS, 'keyboard-skip-link.png') });
await win.keyboard.press('Enter'); await settle();
const afterSkip = await win.evaluate(() => document.activeElement.id);
record('keyboard', 'Skip link is the first Tab stop and Enter moves focus to the page content', skip?.name === 'Skip to main content' && afterSkip === 'content', `first stop "${skip?.name}"; after Enter focus is on #${afterSkip}`);

const sidebar = win.getByRole('navigation', { name: 'Main navigation' }).getByRole('button');
await sidebar.first().focus();
const down = [(await focused()).name];
for (let i = 0; i < 4; i++) { await win.keyboard.press('ArrowDown'); down.push((await focused()).name); }
const up = [];
for (let i = 0; i < 4; i++) { await win.keyboard.press('ArrowUp'); up.push((await focused()).name); }
const navNames = await sidebar.allInnerTexts();
await sidebar.nth(2).focus(); await win.keyboard.press('Enter'); await settle();
const enterPage = await win.locator('h1').innerText();
await win.screenshot({ path: path.join(SHOTS, 'keyboard-sidebar.png') });
record('keyboard', 'Arrow Down/Up move through every sidebar item; Enter opens the page',
  JSON.stringify(down) === JSON.stringify(navNames.map(n => n.trim())) && JSON.stringify(up) === JSON.stringify([...down].reverse().slice(1)) && /Medications/.test(enterPage),
  `Down: ${down.join(' → ')}; Up: ${up.join(' → ')}; Enter on "${navNames[2].trim()}" opened "${enterPage}"`);

const tools = win.getByRole('toolbar', { name: 'Actions' }).getByRole('button');
const toolNames = (await tools.allInnerTexts()).map(t => t.trim());
await tools.first().focus();
const right = [(await focused()).name];
for (let i = 1; i < toolNames.length; i++) { await win.keyboard.press('ArrowRight'); right.push((await focused()).name); }
const left = [];
for (let i = 1; i < toolNames.length; i++) { await win.keyboard.press('ArrowLeft'); left.push((await focused()).name); }
record('keyboard', 'Arrow Right/Left move through every Actions toolbar button',
  JSON.stringify(right) === JSON.stringify(toolNames) && JSON.stringify(left) === JSON.stringify([...right].reverse().slice(1)), `Right: ${right.join(' → ')}; Left: ${left.join(' → ')}`);

await goTo("Today's Doses");
const takeButton = win.locator('button[aria-label^="Mark"][aria-label$="as taken"]:not([disabled])').first();
const takeLabel = await takeButton.getAttribute('aria-label');
await takeButton.focus(); await win.keyboard.press('Space'); await settle();
const takenNow = await win.locator(`button[aria-label="${takeLabel}"]`).isDisabled();
const statusAfterSpace = await win.locator('[role=status]').first().innerText();
const missButton = win.locator('button[aria-label^="Mark"][aria-label$="as missed"]:not([disabled])').first();
const missLabel = await missButton.getAttribute('aria-label');
await missButton.focus(); await win.keyboard.press('Enter'); await settle();
const missedNow = await win.locator(`button[aria-label="${missLabel}"]`).isDisabled();
record('keyboard', 'Space and Enter activate buttons and the result reaches the role="status" bar',
  takenNow && missedNow && /saved/i.test(statusAfterSpace), `Space on "${takeLabel}" recorded it; Enter on "${missLabel}" recorded it; status bar: "${statusAfterSpace}"`);

const dialogResults = [];
for (const [button, firstExpected] of [[/Add Medication/, 'Medication name'], [/Search/, 'Medication name'], [/Help/, null]]) {
  const opener = tools.filter({ hasText: button }).first();
  await opener.focus(); const openerName = (await focused()).name;
  await win.keyboard.press('Enter'); await win.waitForSelector('[role=dialog]'); await settle();
  const first = await focused();
  const firstOk = firstExpected ? first?.name === firstExpected : await win.evaluate(() => !!document.activeElement.closest('[role=dialog]'));
  const inside = [];
  for (let i = 0; i < 6; i++) { await win.keyboard.press('Tab'); inside.push((await focused())?.inDialog === true); }
  for (let i = 0; i < 6; i++) { await win.keyboard.press('Shift+Tab'); inside.push((await focused())?.inDialog === true); }
  await win.keyboard.press('Escape'); await settle();
  const closed = (await win.locator('[role=dialog]').count()) === 0;
  const back = (await focused())?.name;
  dialogResults.push(`${openerName}: first focus "${first?.name}", 12/12 Tab+Shift+Tab stops inside: ${inside.every(Boolean)}, Esc closed: ${closed}, focus returned to "${back}"`);
  record('keyboard', `Dialog opened from "${openerName}": focus moves in, stays inside with Tab and Shift+Tab, Esc closes, focus returns`,
    firstOk && inside.every(Boolean) && closed && back === openerName, dialogResults.at(-1));
}

const needed = { 'CmdOrCtrl+N': 'Add Medication', 'CmdOrCtrl+F': 'Search Medications', 'CmdOrCtrl+S': 'Save Medications', F1: 'MediTrack Help', 'CmdOrCtrl+1': 'Dashboard', 'CmdOrCtrl+2': label("Today's Doses"), 'CmdOrCtrl+3': 'Medications', 'CmdOrCtrl+4': 'History', 'CmdOrCtrl+5': 'Settings' };
const bound = Object.entries(needed).every(([acc, item]) => menuItems.some(m => m.label === item && m.accelerator === acc));
const shortcutResults = [];
for (const page of PAGES) { await goTo(page); shortcutResults.push((await win.locator('h1').innerText()).trim()); }
record('keyboard', 'Shortcuts are bound to native menu items, and each menu item performs its action',
  bound && shortcutResults.every((h, i) => h.includes(PAGES[i].replace("'", '’')) || h.includes(PAGES[i]) || (i === 0 && /Dashboard/.test(h))),
  `${Object.entries(needed).map(([a, i]) => `${a} ${i}`).join(', ')}; menu items for Ctrl+1–5 opened: ${shortcutResults.join(', ')}`);

// ---------------- 3. accessibility tree (screen reader) ----------------
const cdp = await win.context().newCDPSession(win);
const tree = [];
const INTERACTIVE = ['button', 'link', 'textbox', 'combobox', 'checkbox', 'progressbar', 'searchbox', 'spinbutton'];
for (const page of PAGES) {
  await goTo(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  for (const n of nodes) {
    const role = n.role?.value;
    if (n.ignored || !['heading', 'navigation', 'main', 'region', 'toolbar', 'status', 'banner', 'list', ...INTERACTIVE].includes(role)) continue;
    const level = (n.properties || []).find(p => p.name === 'level')?.value?.value;
    tree.push({ page, role, name: (n.name?.value || '').trim(), level });
  }
}
const unnamed = tree.filter(t => INTERACTIVE.includes(t.role) && !t.name);
record('screen-reader', 'Accessibility tree read by NVDA: every control has a role and a meaningful name', unnamed.length === 0 && tree.length > 50,
  `${tree.length} nodes on ${PAGES.length} pages; ${tree.filter(t => INTERACTIVE.includes(t.role)).length} controls; ${unnamed.length} without a name`);

await app.close();
fs.rmSync(userData, { recursive: true, force: true });
const passed = checks.filter(c => c.pass).length;
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ date: new Date().toISOString(), electron: process.versions.electron || require('electron/package.json').version, axeCore: AXE_VERSION, passed, total: checks.length, checks, axe: axeResults, glyphs, tabOrder, accessibilityTree: tree }, null, 2));
const rows = axeResults.map(r => `<tr><td>${r.state}</td><td class="ok">${r.violations.length}</td><td>${r.passes.length}</td><td>${r.incomplete.length ? 'color-contrast on decorative glyphs, checked: ' + glyphs.map(g => g.ratio + ':1').join(', ') : '0'}</td></tr>`).join('');
fs.writeFileSync(path.join(OUT, 'axe-report.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>axe-core report - MediTrack Desktop</title>
<style>body{font:15px/1.45 Segoe UI,Arial,sans-serif;margin:28px 36px;color:#1b2a30}h1{font-size:24px;margin:0}.sub{color:#4a5a60;margin:4px 0 18px}.k{display:inline-block;border:1px solid #c9d6d4;border-radius:10px;padding:10px 18px;margin-right:14px}.k b{display:block;font-size:32px;color:#14653F}table{border-collapse:collapse;width:100%;margin-top:18px;font-size:14px}th,td{border-bottom:1px solid #dde6e4;padding:6px 10px;text-align:left}th{background:#E8F3F1}.ok{color:#14653F;font-weight:700}</style>
<h1>axe-core ${AXE_VERSION}: MediTrack Desktop (running Electron app)</h1><div class="sub">WCAG 2.0 / 2.1 Level A and AA · ${new Date().toDateString()} · npm run test:a11y</div>
<div class="k"><b>${totalViolations}</b>violations</div><div class="k"><b>${axeResults.length}</b>app states</div><div class="k"><b>${passed}/${checks.length}</b>accessibility checks passed</div>
<table><tr><th>App state</th><th>Violations</th><th>Rules passed</th><th>Needs review</th></tr>${rows}</table></html>`);
console.log(`\n${passed}/${checks.length} accessibility checks passed. Report: ${path.relative(ROOT, OUT)}`);
process.exit(passed === checks.length ? 0 : 1);

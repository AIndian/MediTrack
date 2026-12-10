# MediTrack Desktop — SWEN 661 Assignment 9 revised

An accessible **Electron + React** desktop application for tracking medication doses.
Target platform: **Windows** (NSIS installer). *Demonstration only — not for clinical use or real patient data.*

## Features
- **5 pages** — Dashboard, Today's Doses, Medications, History, Settings (live statistics computed from your data)
- **Add / search / remove medications** (removal asks for confirmation), mark doses **Taken** or **Missed**
- **Native menu bar** — File, Edit, View (incl. *Go To* submenu), Window, Help
- **Keyboard shortcuts** — see table below
- **Window state** — size, position and maximized state are remembered (and ignored safely if a monitor was unplugged)
- **File-system persistence** — medications stored as JSON in the per-user app-data folder (validated, file mode 0600)
- **System tray** — Show / Add Medication / Quit
- **Native notifications** — Windows toast when medications are saved
- **Single-instance lock** — launching twice focuses the existing window
- **Auto-update** — electron-updater + GitHub Releases: checks at startup in the installed app, downloads in the background, notifies, installs on quit; *Help → Check for Updates…*
- **Accessibility (WCAG 2.1 AA target)** — see the section below

## Keyboard shortcuts
| Shortcut | Action |
|---|---|
| Ctrl+N | Add medication |
| Ctrl+F | Search medications |
| Ctrl+S | Save medications |
| Ctrl+1 … Ctrl+5 | Go to Dashboard / Today's Doses / Medications / History / Settings |
| F1 | Help |
| Tab / Shift+Tab | Move between controls (trapped inside dialogs) |
| Enter / Space | Activate focused button |
| Arrow keys / Home / End | Move between sidebar buttons and between toolbar buttons |
| Esc | Close dialog (focus returns to where you were) |

## Quick start (Windows)
Prerequisites: [Node.js](https://nodejs.org) 22.22.2 (or a compatible version >=22.12) and Git.

```bash
# from the submission zip: Source_Code/MediTrack-Desktop
cd MediTrack-Desktop
npm ci
npm run desktop        # development: Vite dev server + Electron
npm run start:prod     # builds the React bundle, then runs Electron from dist/ (no security warnings)
```

## Test, lint, build, package
```bash
npm test               # Jest + coverage (same as: npm test -- --coverage)
npm run lint           # ESLint (must print nothing)
npm run build          # production React bundle -> dist/
npm run dist:win       # Windows installer -> release/MediTrack Desktop Setup 1.0.0.exe (+ latest.yml for updates)
npm run release:win    # build + publish the installer to GitHub Releases (needs GH_TOKEN) so installed apps auto-update
```
`package-lock.json` is up to date, so `npm ci` gives a reproducible install.

**Installer without Wine (Linux/macOS build machines):** `npm run installer:nsis` packages `release/win-unpacked` with `build-installer/installer.nsi` (NSIS 3, per-user install, Start-menu and desktop shortcuts, uninstaller in Apps & features, silent `/S` mode used by auto-update). The supplied package describes the installer as built this way; a fresh Windows build and installation have not been independently verified.
- Coverage HTML report: `coverage/lcov-report/index.html` (open it in a browser)
- Coverage thresholds are enforced in `package.json` (`coverageThreshold`); the build fails if coverage drops.

## Install the Windows app (no Node.js needed)
1. Run **MediTrack Desktop Setup 1.0.0.exe** (in `Windows_Installer/` of the submission, or `release/` after `npm run dist:win`).
2. If Windows SmartScreen appears: **More info → Run anyway** (student build, not code-signed).
3. Choose the install folder, finish, and start **MediTrack Desktop** from the Start menu or desktop shortcut.
4. Uninstall from **Settings → Apps → MediTrack Desktop**.

## Auto-update
- `main/updater.cjs` uses **electron-updater** with the GitHub provider (`build.publish` in `package.json`: AIndian/MediTrack).
- Runs only in the packaged app: startup check → background download → Windows notification → install on quit.
- **Help → Check for Updates…** runs a manual check and reports "up to date" or a failure.
- To ship an update: raise `version` in `package.json`, then `npm run release:win` with a `GH_TOKEN` that can create releases.
- In development the updater is disabled; tests replace electron-updater with a mock (`tests/__mocks__/electron-updater.cjs`).

## Accessibility test of the real app (Assignment 9)
```bash
npm ci
npm run test:a11y      # builds, launches the real Electron app, runs 16 checks, writes a11y-report/
```
- **axe-core 4.14.1** (the axe DevTools engine), WCAG 2.1 A/AA, on 5 pages, 5 dialogs and 2 Windows High Contrast (forced-colors) states.
- **Keyboard:** every focusable control reached; Shift+Tab is the exact reverse; focus visible on every stop; no traps; Arrow keys in the sidebar and toolbar; Enter and Space; three dialogs (focus in, Tab/Shift+Tab stay inside, Esc closes, focus returns); skip link; menu shortcuts.
- **Accessibility-tree inspection:** supplied run reports 105 nodes, 60 controls and no unnamed controls. Actual NVDA speech and navigation are pending.
- Intended for Windows, macOS and Linux (headless Linux may require `xvfb-run`); fresh Windows execution remains to be verified. Exits with code 1 if any check fails.

## Accessibility (Assignment 9)
Target: **WCAG 2.1 Level AA**; full conformance is not established. Documents in `docs/`: **MediTrack_VPAT_Desktop_Electron.docx** (Accessibility Conformance Report) and **MediTrack_Desktop_Accessibility_Testing_Checklist.docx**.
- Semantic landmarks, one `h1` per page, labelled inputs, `aria-current`, labelled dialogs/toolbar/progress bar
- Errors: `role="alert"` + `aria-invalid` + `aria-describedby`; status bar is `role="status"`; search results are a polite live region
- Focus: 3 px visible focus ring, skip link, focus moves to the page heading after navigation, dialog focus trap + focus return
- Keyboard: Tab, Arrow keys/Home/End, Enter/Space, Esc, Ctrl+N/F/S/1–5, F1 (no single-character shortcuts)
- Contrast: all text ≥ 4.5:1 and UI borders/focus ring ≥ 3:1 (design tokens at the top of `src/style.css`, verified by tests)
- Windows High Contrast (`forced-colors`), `prefers-contrast`, `prefers-reduced-motion`, zoom via View menu
- Deleting data requires confirmation (WCAG 3.3.4)

**Run a supplementary axe DevTools scan of the desktop renderer in Chrome (not the native Electron shell):** `npm run dev`, open `http://127.0.0.1:5174` in Chrome, install the *axe DevTools* extension, then DevTools → axe DevTools → *Scan ALL of my page* (repeat with each dialog open).

## Architecture
```
electron.cjs          Entry point (2 lines) – boots main/app.cjs
main/                 MAIN PROCESS (Node.js, full OS access)
  app.cjs             Bootstrap: single-instance lock, lifecycle, wiring
  window.cjs          BrowserWindow, window-state persistence, navigation guards
  menu.cjs            Native menu template + accelerators
  ipc.cjs             ipcMain handlers (load / save / about) + sender validation
  tray.cjs            System tray
  notifications.cjs   Native OS notifications
  updater.cjs         Auto-update (electron-updater, GitHub Releases)
  security.cjs        CSP header + permission-request denial
preload.cjs           Sandboxed bridge: contextBridge exposes a narrow, frozen API (requires only 'electron';
                      sandboxed preloads cannot load local files, so channel names are declared inline and a
                      test keeps them identical to shared/channels.cjs)
shared/               Pure logic shared by main & preload (channels, validation, window-state)
src/                  RENDERER (React, no Node access)
  App.jsx             State, IPC wiring, dialogs, keyboard handling
  components/         Card, ModalDialog, Dialogs, Pages
  medication-utils.js Business logic (create/search/summarize/status)
tests/                Jest unit + integration tests (main, preload, IPC, renderer)
assets/icon.png       App + tray icon
```
**Process separation:** the renderer has no access to Node or the file system. It talks to the main
process only through `window.meditrackDesktop` (`loadMedications`, `saveMedications`, `about`, `onAction`).

## Security notes
- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`
- Preload exposes only 4 functions; `ipcRenderer` is never exposed; pushed actions are whitelisted
- Every IPC payload is re-validated in the main process; every IPC handler verifies the sender's URL
- Content-Security-Policy: `<meta>` tag injected into the production build (file://) and a response header in dev
- New windows denied; navigation away from the app blocked; all permission requests denied
- Developer tools are only in the View menu in development builds
- The JSON data file is **not encrypted** — do not store real patient information
- The installer is **not code-signed**: a Windows code-signing certificate is a paid credential not available for coursework, so SmartScreen may warn. electron-updater verifies downloads against the SHA-512 in `latest.yml` from the GitHub release.
- Updates are fetched only over HTTPS from the project's GitHub Releases; the updater is disabled outside the packaged app.

## Testing summary
| Area | Test files |
|---|---|
| Business logic | `medication-utils.test.js`, `shared.test.cjs` |
| **Accessibility** (axe-style audit of every page/dialog, contrast, keyboard, ARIA) | `accessibility.test.jsx` |
| React components (React Testing Library + user-event) | `app.test.jsx`, `components.test.jsx`, `entry.test.jsx` |
| IPC main ⇄ renderer | `ipc.test.cjs`, `preload.test.cjs`, plus bridge tests in `app.test.jsx` |
| Window management | `window.test.cjs`, `app.test.cjs` |
| Menu, tray, notifications, security | `menu.test.cjs`, `main-support.test.cjs` |
| Auto-update | `updater.test.cjs` |

Electron itself is replaced by a fake (`tests/helpers/electron-mock.cjs`) so main-process code runs under Jest;
IPC tests use the real file system in a temporary directory.

## Known limitations
- Dose history is derived from the current day's statuses (no multi-day history database)
- Code signing is not configured (see Security notes)
- NVDA, axe DevTools and Windows High Contrast verification are manual — see `docs/MediTrack_Desktop_Accessibility_Testing_Checklist.docx` (PDF copy alongside)
- Actual NVDA, JAWS and Narrator speech testing has not been verified in the supplied evidence

### A9 evidence in this repo
The assignment submission includes original automated reports and screenshots. The corrected checklist and working ACR in docs/ distinguish those results from pending manual tests.

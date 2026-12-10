# MediTrack — React Native (Expo)

MediTrack helps adults aged 65+ follow a daily medication routine: see today's doses, record them as Taken or Skipped, manage medicines, correct mistakes in the dose history, log symptoms, and prepare an appointment summary.

This folder is the **React Native** port of the team's Flutter app. It has the same ten screens, the same four-tab navigation, the same data model and storage key, and the same accessibility choices (48 dp touch targets, visible labels, 100–200% in-app text size).

SWEN 661 · Assignment 5 · Group 1 (Eugene Masamuna, Amol Bhatia, Caleb Afunyah)
Repository: https://github.com/AIndian/MediTrack · PR #3 (branch `eugene-assignment5-react-native`)

---

## 1. Features and Flutter parity

| Flutter screen (`lib/screens`) | React Native screen (`src/screens`) | Where it is reached |
|---|---|---|
| `home_shell.dart` (NavigationBar, 4 tabs) | `App.js` → `HomeTabs` (bottom tabs) | Always visible |
| `today_screen.dart` | `TodayScreen.js` | Tab 1 |
| `medicines_screen.dart` | `MedicinesScreen.js` | Tab 2 |
| `history_screen.dart` | `HistoryScreen.js` | Tab 3 |
| `settings_screen.dart` | `SettingsScreen.js` | Tab 4 "More" |
| `medicine_details_screen.dart` | `MedicineDetailsScreen.js` | Medicines → View details |
| `medicine_form_screen.dart` | `MedicineFormScreen.js` | Medicines / Today → Add medicine; Details → Edit |
| `medicine_review_screen.dart` | `MedicineReviewScreen.js` | Form → Review medicine |
| `dose_screen.dart` | `DoseScreen.js` | Today → Open dose |
| `symptoms_screen.dart` | `SymptomsScreen.js` | Today → Log symptom; More → Symptoms |
| `summary_screen.dart` | `SummaryScreen.js` | Today / More → Appointment summary |

These behaviours are ported one-for-one:

- **Today** lists every active dose by time, with the Next dose highlighted. It has Mark Taken, Skip and Undo, a progress bar ("x of y doses recorded Taken"), and shortcuts to Log symptom and Appointment summary.
- **Add/Edit medicine** has a validation step: name and strength are required, times must use 24-hour `HH:mm`, and supply must be a whole number ≥ 0. A **Review** step comes before saving, and duplicate times are removed and sorted.
- **Dose history** covers the last 30 days. Any entry can be corrected to Due, Taken or Skipped.
- **Symptoms** has a required name, a Mild/Moderate/Severe severity and optional notes, plus a list of recorded symptoms.
- **Appointment summary** offers a 7 or 30 day range. It shows the taken/recorded count, current medicines, symptoms and dose records.
- **More** has a Larger-text switch (100% ↔ 200%) and five text sizes (100–200% in 25% steps). It also has links to Symptoms and Summary, and notes on Reminders and Privacy.
- **Storage**: AsyncStorage under key `meditrack.v1`, the same JSON shape as Flutter's `shared_preferences`. A save failure shows an alert banner.

## 2. Project structure

```
meditrack-rn/
├── App.js                    # Root: store loading, tab + stack navigators
├── app.json / eas.json       # Expo + EAS build configuration (Android & iOS)
├── assets/icons/             # App icon (bundled inside the project)
├── src/
│   ├── components/           # AppText, DesignWidgets (AppPage, Panel, ActionButton…),
│   │                         # FormField, ChoiceChips, DoseControls, HeaderClock
│   ├── models/medicine.js    # Immutable medicine model + JSON mapping
│   ├── screens/              # 10 screens (table above)
│   ├── state/                # AppStore (business logic) + React context hooks
│   ├── utils/validation.js   # Pure form validation helpers
│   ├── propTypes.js          # Shared PropTypes shapes
│   └── theme.js              # Colours (WCAG AA contrast)
├── __tests__/                # 14 Jest suites (unit, component, integration, snapshot)
└── test-utils/store.js       # Fake storage + fixed clock for deterministic tests
```

**State management.** `AppStore` is a plain class with no React in it, ported from Flutter's `ChangeNotifier`. Screens subscribe through `useSyncExternalStore`, which sits inside `AppStoreProvider`. This keeps the business rules unit-testable without rendering anything.

**Type safety.** The project is JavaScript. Every component declares `propTypes`, and ESLint enforces this with `react/prop-types: error`.

## 3. Setup

Requirements: Node.js 20 LTS or 22, npm 10+, and the Expo Go app (SDK 58) on a phone, or an Android emulator / iOS simulator.

```bash
npm ci                 # install exact versions from package-lock.json
npx expo start         # then press a (Android), i (iOS) or scan the QR code with Expo Go
npm run web            # optional: run in a browser
```

In development builds (`__DEV__`), the app seeds two sample medicines the first time it runs. Release builds start empty.

## 4. Testing and quality

```bash
npm test               # 132 tests, 14 suites
npm run coverage       # adds the HTML report in coverage/index.html
npm run lint           # ESLint, zero warnings allowed
npm audit --omit=dev   # production dependency audit
```

| Test type | File(s) | What it proves |
|---|---|---|
| Unit | `AppStore*.test.js`, `medicine.test.js`, `validation.test.js` | Store rules, persistence, model mapping, form validation |
| Component | `screens.test.js`, `newScreens.test.js`, `MedicinesScreen.test.js`, `components.test.js`, `additionalWidgets.test.js`, `reviewFixes.test.js` | Each screen renders, validates and updates the store; accessibility roles and labels |
| Integration | `navigation.integration.test.js`, `App.test.js` | Real tab + stack navigators with the real store: add → review → save; edit; Today → History correction; More → Symptoms/Summary; text size applied app-wide |
| Snapshot | `snapshots.test.js` (11 snapshots) | One snapshot per screen state, to catch unintended UI changes |

Latest local run (10 Dec 2026): **132/132 tests passed, 11/11 snapshots. Coverage 97.95% statements, 95.21% branches, 95% functions, 98.97% lines.** ESLint: 0 errors, 0 warnings.

**Security.** `npm audit --omit=dev` reports **0 vulnerabilities**. A `minimatch` override (`overrides` in package.json) fixes the advisory in Expo's build-time fingerprint tool. The full audit still lists 20 moderate advisories in `glob`, which only Jest uses at test time and which is never shipped in the app. Its fixed release, glob 14.0.6, is a major version that Jest 30 does not support yet. See `SECURITY_AUDIT.md` for the before and after.

## 5. Building and deployment (EAS)

The project is linked to Expo project `a702daa7-b47b-4512-a6e9-5006e20327bf` under the account `eugemass`.

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview      # installable .apk (internal distribution)
eas build -p android --profile production   # .aab for Google Play
eas build -p ios --profile preview          # iOS Simulator build (no Apple account needed)
eas build -p ios --profile production       # device/App Store build (needs Apple Developer Program)
eas submit -p android                       # optional store submission
```

Identifiers: Android `com.eugemass.meditrackrn`, iOS `com.eugemass.meditrackrn`.

## 6. Differences from the Flutter version

| Topic | Flutter | React Native |
|---|---|---|
| Language / UI | Dart, widget tree | JavaScript, React components + JSX |
| Rendering | Own engine (Impeller/Skia) | Native platform views (Fabric) |
| State | `ChangeNotifier` + `ListenableBuilder` | Same class pattern + `useSyncExternalStore` |
| Navigation | `NavigationBar` + `Navigator.push` | React Navigation bottom-tabs + native-stack |
| Text size slider | Material `Slider` (5 divisions) | Five 48 dp radio chips. There is no core RN slider, and chips are easier to tap for users 65+ |
| Severity / range pickers | `DropdownButtonFormField` | Radio chips, for the same reason |
| Storage | `shared_preferences` | AsyncStorage (same key and JSON) |
| Tests | 30 tests, 98.07% line coverage | 132 tests, 98.97% line coverage |
| Release APK (all ABIs) | 50.7 MB | 79.2 MB (adds an x86 ABI and the Hermes engine) |

`Framework_Comparison` in the submission covers this in more depth, with code examples and the performance analysis.

## 7. Troubleshooting

| Problem | Fix |
|---|---|
| `npm ci` fails with ERESOLVE | Use npm 10+. Do not use `--force`; the lockfile is consistent. |
| Expo Go says "Project is incompatible" | Install the Expo Go build for **SDK 58**, or use the EAS preview APK instead. |
| Metro shows a stale screen or a "Unable to resolve module" error | `npx expo start -c` (clears the Metro cache). |
| Tests hang | This version of React Native Testing Library makes events async, so always `await fireEvent…` and `await render(…)`. |
| A snapshot fails after an intentional UI change | Review the diff, then run `npx jest -u`. |
| `expo-doctor` reports "schema" / "Directory" failures offline | Those two checks need internet access to exp.host. The other 18 checks run offline. |
| Android build fails on the icon | Icons must live inside the project (`./assets/icons/app_icon.png`), which they now do. |
| iOS device build is refused | Device and App Store builds need a paid Apple Developer account. Use `--profile preview` for a simulator build. |
| Text looks cut off at 200% | The tab bar caps labels at 130% to fit four tabs. Screen text scales fully. |

## 8. Known limitations

- Reminders and notifications are not implemented (and are also off in Flutter).
- Storage is not encrypted. Use sample data only.
- Accessibility has been tested automatically (roles, labels, states). A manual TalkBack/VoiceOver pass has not been recorded for this build.

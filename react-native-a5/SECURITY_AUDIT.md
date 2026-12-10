# Security analysis — MediTrack React Native

Date: 10 December 2026 · Tool: `npm audit` (npm 10) · Raw JSON is in `security/`.

## 1. Dependency audit: before and after

| Audit | Critical | High | Moderate | Low | Total |
|---|---|---|---|---|---|
| Original submission (`security-audit.json`, Oct 2026 advisory data) | 0 | 3 | 0 | 12 | 15 |
| Same lockfile re-audited 10 Dec 2026 (new advisories published since) | 1 | 4 | 28 | 0 | 33 |
| **After fixes, production dependencies** (`npm audit --omit=dev`) | **0** | **0** | **0** | **0** | **0** |
| After fixes, including dev/test tools (`npm audit`) | 0 | 0 | 20 | 0 | 20 |

### What was changed

| Package | Advisory | Before → after | How |
|---|---|---|---|
| cross-spawn | Command injection on Windows (critical) | 7.0.6 → 7.1.2 | `npm audit fix` |
| node-forge | ASN.1 OID truncation (high) | 1.4.0 → 1.4.4 | `npm audit fix` |
| ws | Memory-exhaustion DoS (high) | 7.5.13 → 7.5.15 | `npm audit fix` |
| zod / @expo/cli | Memory exhaustion (high) | zod 3.25.76 → 4.6.7; @expo/cli 58.1.15 → 58.1.24 | `npm audit fix` (Expo SDK stays 58: expo 58.0.19 → 58.0.26) |
| minimatch (inside @expo/fingerprint) | ReDoS / escape bug (moderate) | 10.2.6 → 11.0.12 | `overrides` in package.json; checked by running `npx @expo/fingerprint .` |
| jest, jest-expo | Were listed under `dependencies` | moved to `devDependencies` | Test tools are no longer part of the production dependency tree |

### What remains, and why it is accepted

All 20 remaining advisories trace back to one package: **glob ≤ 14.0.5**, rated moderate. It is pulled in by Jest's coverage tooling (`test-exclude`, `@jest/reporters`). The fixed release, glob 14.0.6, is a new major version that Jest 30 / jest-expo 58 do not yet support. `npm audit fix --force` would *downgrade* jest-expo to 56 and expo to 52, which would break the SDK.

glob only runs on the developer's machine, during `npm test`. It is not bundled into the APK or IPA. **Risk: low. Action:** upgrade when jest-expo releases a version that depends on glob ≥ 14.0.6.

## 2. Application-level review

| Area | Finding | Status |
|---|---|---|
| Secrets | No API keys, tokens or credentials in source or config. GitGuardian check on PR #3 passed. | OK |
| Network | The app makes no network requests. All data stays on the device. | OK |
| Data at rest | AsyncStorage is **not encrypted**. The UI warns "Prototype storage is not encrypted. Use sample information only." | Documented limitation. A real release would use `expo-secure-store` or encrypted SQLite. |
| Input validation | Medicine name and strength are required. Times must match `^([01]\d\|2[0-3]):[0-5]\d$`. Supply must be a whole number ≥ 0. The symptom name is required. All inputs are trimmed. Covered by `validation.test.js`. | OK |
| Untrusted data parsing | Saved JSON is parsed inside `try/catch`. Bad data shows "Could not load data" and the app does not crash. Text scale values outside the allowed list are ignored. | OK |
| Code injection | No `eval`, no `Function()`, no `dangerouslySetInnerHTML`, no WebView. | OK |
| Logging | Only `console.warn` on load/save failure, without user data. ESLint `no-console` blocks other logging. | OK |
| Sourcery review (PR #3) | Reported 2 blocking findings in `package-lock.json`; the details were not visible in the screenshots. The lockfile has since been regenerated, and the production audit is now clean. | Re-run Sourcery on the updated PR |
| Permissions | No camera, location, contacts or notification permissions are requested. | OK |

## 3. How to reproduce

```bash
npm ci
npm audit --omit=dev     # expected: found 0 vulnerabilities
npm audit                # expected: 20 moderate (glob via Jest, dev only)
npx eslint . --max-warnings 0
```

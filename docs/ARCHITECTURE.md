# Architecture and modular-refactor plan

## Current runtime (baseline)

The browser loads `app.js` as the single ES-module entry point from `index.html`.
At present, `app.js` imports only three named data exports:

- `i18n.js`: the `TXT` translation catalogue.
- `data.js`: `SENT`, `DICT`, and `MEAN`.
- `app.js`: application state, persistence, Firebase integration, dictionary and speech services, learning logic, view rendering, actions, event delegation, and startup.

The runtime is therefore already using native browser ES modules, but most application responsibilities remain coupled inside one large entry module.

## Current test architecture

- `tests/unit.test.js` extracts pure learning logic from the application source and checks it in a Node VM-like function context.
- `tests/smoke.test.js` runs the full application source against a lightweight fake browser.
- `tests/load.js` is a compatibility loader: it concatenates `i18n.js`, `data.js`, and `app.js` after removing ESM syntax. This is intentionally a legacy test adapter, not the desired architecture for new tests.
- `tests/e2e/` exercises the browser UI with Playwright.
- `tests/firestore.rules.test.js` checks Firestore rules against the emulator.

The current tests are valuable characterization tests. They must remain in place while the code is moved. Do not silently weaken, skip, or replace them during refactoring.

## Target module boundaries

The following boundaries are the intended direction. They are not created in this preparation change.

| Area | Intended responsibility | Must not own |
|---|---|---|
| `src/core` | app bootstrap, shared state contracts, event wiring | business rules or DOM templates |
| `src/data` | local persistence, migration, profile storage | Firebase transport or view rendering |
| `src/services` | Firebase, dictionary network access, speech, OCR | learning policy or page composition |
| `src/domain` | spelling validation, quiz progression, FSRS, statistics | browser globals, DOM, network calls |

`src/domain/fsrs.js` is the first extracted domain module. It owns the FSRS-4.5 weights, retrievability and interval calculations, and the state-mutating `fsrs` scheduling function. The application imports this pure module; it does not depend on browser APIs.
| `src/ui` | views, components, user actions, navigation | direct persistence implementation |
| `src/i18n` | translation catalogue and translation helpers | application state and business logic |

Keep `data.js` and `i18n.js` as compatibility entry points until their consumers have migrated and tests prove the replacement is equivalent.

## Migration rules

1. Move one responsibility at a time; avoid a large rewrite.
2. Preserve visible behavior, local-storage keys, Firestore document shapes, and share/challenge URLs.
3. Keep Firestore security rules and their emulator tests unchanged unless a separately reviewed security change is required.
4. Keep Playwright E2E tests mandatory in CI.
5. Add focused tests for extracted pure modules before switching production imports.
6. Do not make test-only production branches or introduce fake implementations into runtime code.
7. Keep each migration pull request small enough to review and revert independently.
8. Do not delete `tests/load.js` until unit and smoke tests no longer depend on its concatenation contract.

## Preparation milestone

This milestone adds an architecture contract test and this document only. It does not move production code, change browser behavior, alter Firebase rules, or change data formats. The contract test protects the current entry point and CI expectations while future PRs introduce independently testable modules.

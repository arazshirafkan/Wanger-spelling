# Architecture and modular-refactor plan

## Runtime entry point

The browser loads `app.js` as the application ES-module entry point from `index.html`.
The entry point imports:

- `i18n.js`: the `TXT` translation catalogue.
- `data.js`: `SENT`, `DICT`, and `MEAN`.
- `src/domain/fsrs.js`: the pure FSRS-4.5 scheduling algorithm.
- `src/domain/quiz.js`: pure quiz answer normalization, answer comparison, missing-letter prompts, and scrambled-word generation.
- `src/core/state.js`: factory and reset helpers for shared transient UI state (dictionary search, list sorting, and intro progress).
- `src/data/local-storage.js`: versioned account namespace reads/writes and selected-profile persistence.
- `src/data/indexed-db.js`: shared IndexedDB open/read/write/list/delete primitives used by the offline dictionary and local recordings.\n- `src/data/recording-store.js`: local recording load/save/delete orchestration and in-memory object URL tracking.

Most application responsibilities remain coupled inside `app.js`, including application state, persistence, Firebase integration, dictionary and speech services, other learning logic, view rendering, actions, event delegation, and startup.

## Current test architecture

- `tests/unit.test.js` extracts pure learning logic from the application source and checks it in a Node VM-like function context.
- `tests/fsrs.test.js` imports the extracted FSRS module directly and checks its scheduling behavior.
- `tests/quiz.test.js` imports the extracted quiz helpers directly and checks answer matching and prompt generation.
- `tests/smoke.test.js` runs the application against a lightweight fake browser.
- `tests/load.js` is a compatibility loader: it concatenates the translation catalogue, data exports, extracted pure domain module, and application source after removing ESM syntax. It remains a legacy adapter for characterization tests.
- `tests/e2e/` exercises the browser UI with Playwright.
- `tests/firestore.rules.test.js` checks Firestore rules against the emulator.

The characterization tests remain in place while code is moved. Do not silently weaken, skip, or replace them during refactoring.

## Target module boundaries

| Area | Intended responsibility | Must not own |
|---|---|---|
| `src/core` | app bootstrap, shared state contracts, event wiring | business rules or DOM templates |
| `src/data` | local persistence, migration, profile storage | Firebase transport or view rendering |
| `src/services` | Firebase, dictionary network access, speech, OCR | learning policy or page composition |
| `src/domain` | spelling validation, quiz progression, FSRS, statistics | browser globals, DOM, network calls |
| `src/ui` | views, components, user actions, navigation | direct persistence implementation |
| `src/i18n` | translation catalogue and translation helpers | application state and business logic |

`src/data/indexed-db.js` owns low-level IndexedDB operations. `src/data/recording-store.js` owns local recording load/save/delete orchestration and the in-memory object URL map; it receives the IndexedDB operations and object-URL factory as dependencies. The existing `sp_dict` database / `d` store / `xwords` key and `sp_rec` database / `r` store / lowercase-word keys remain unchanged; stored values and account-scoping behavior are unchanged. Offline dictionary orchestration remains in `app.js`.

`src/data/local-storage.js` is the first extracted persistence module. It preserves the `sp2_<namespace>` key, malformed-JSON fallback, `{v,u}` record payloads, and the `sp_pf` selected-profile key. Account merge, record mutation/debounce, migration orchestration, and unrelated localStorage keys remain in `app.js` for separate work.

`src/domain/fsrs.js` is the first extracted domain module. It owns the FSRS-4.5 default weights, difficulty initialization, retrievability and interval calculations, and the state-mutating `fsrs` scheduling function. It has no browser or DOM dependencies. The application imports it directly, while the compatibility loader includes it for the existing smoke-test harness.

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

## FSRS extraction milestone

This change extracts the existing FSRS-4.5 implementation from `app.js` into `src/domain/fsrs.js`. It preserves the default weights, grade selection, difficulty and stability updates, retention handling, interval clamping, and card fields (`s`, `d`, `l`, `iv`, and `due`). A focused test suite covers initial scheduling, successful reviews, lapses, fast answers, and custom retention. No storage schema, Firebase behavior, UI, or Firestore rules are changed.


## Quiz domain extraction

The quiz module contains deterministic, browser-independent helpers used by the quiz flow: answer normalization and comparison (including the existing case-sensitive setting and phrase punctuation behavior), missing-letter prompt generation, and scrambled-word generation. Quiz rendering, timers, speech, persistence, list progress updates, and Firebase challenge handling remain in `app.js`; this first extraction deliberately avoids moving side-effectful orchestration.


## Statistics domain extraction

The statistics module contains pure calculations for streaks, XP and levels, daily and weekly summaries, activity-calendar counts, exercise-kind frequencies, achievement eligibility, slow and difficult words, per-list summaries, and the family leaderboard. It has no browser, storage, or DOM dependencies. The report view remains responsible for formatting these results into UI. Focused tests cover the calculations; the existing characterization, smoke, Firestore, and browser E2E suites remain required.

## Core UI state extraction

`src/core/state.js` owns the creation and reset contract for transient UI state used by dictionary search, list sorting, and the onboarding introduction. The state factory is browser-independent, creates isolated instances, and keeps the search object identity stable when reset so existing event handlers and render functions continue to share the same object. Persistent application data, quiz progression, navigation, Firebase state, and storage remain in `app.js` for later, separately reviewed extractions.


## Adaptive learning and community boundaries

The application is being extracted incrementally from the legacy browser shell:
- `src/domain/learning-queues.js`: pure queue classification, unique choice generation, Fisher–Yates shuffle, transcript normalization and similarity scoring.
- `src/learning/learning.js`: profile-aware learning workflows, daily progress, Gemini tutor orchestration and speech lifecycle.
- `src/services/social-client.js`: Firebase client adapter for social callables and scoped Firestore reads.
- `src/community/community-view.js`: Community workspace rendering.
- `src/community/social-actions.js`: profile, friend, notification and abuse-report UI actions.
- `src/core/logger.js`: bounded, in-memory structured logging with sensitive-key redaction.
- `functions/`: trusted server-side profile, friend, notification, report, challenge scoring and leaderboard operations.

The Gemini tutor currently uses a browser-stored API key. The key is visible to scripts running in the same origin; restrict it by HTTP referrer and quota, and replace this with a server-side provider proxy plus per-user quotas before opening the product to the public.

The main `app.js` remains the legacy application shell and still contains routing, quiz orchestration, Firebase initialization, and several older screens. The new boundaries reduce new feature coupling, but a full application-wide decomposition is not complete and should be handled in separately tested migrations rather than a risky rewrite.

## Security and integrity boundaries

- Firestore clients can only read/write their own sync items. Social profiles, handles, friend graph, reports, leaderboard documents, challenge attempts and challenge scores are server-owned.
- Challenge scores are computed from the canonical words and submitted answers in a callable transaction. The function limits attempts, enforces one final score per user, and applies a bounded duration.
- The server-side checks deter casual score forgery but cannot prove a human completed the challenge unaided. No financial or prize-based competition should rely on this system.
- Reports are private and rate-limited. Moderator-only list/resolve callables and an in-app moderator dashboard are available. An operational review policy, escalation path and moderator onboarding process still need to be established. Moderator access requires the custom Auth claim moderator=true, assigned only through trusted Firebase Admin SDK operations.
- Notifications currently appear inside the app. Operating-system push delivery is not configured.


## Lexical dictionary data layer

The spelling lexicon and the lexical knowledge database are deliberately separate. The bundled word-list files power fast offline spelling search. The lexical data layer lives in `src/dictionary/`:

- `schema.js` normalizes provider responses into a versioned, provider-independent record.
- `provider.js` retrieves structured English entries and translation metadata from Open Dictionary API v3.
- `repository.js` provides cache-first lookup, a six-month refresh window, and stale-cache fallback when offline.
- `src/domain/morphology.js` separates source-verified inflections and derived words from explicitly heuristic spelling patterns.

Full lexical records are stored in IndexedDB (`sp_dict` / `d`) under `lexical:v1:<word>`. They are not copied into user vocabulary documents or synced to Firestore. User-authored word lists keep their existing compact data shape. The service worker caches the local dictionary modules; fetched lexical entries remain in IndexedDB.

Wiktionary content is provided through Open Dictionary API and is licensed CC BY-SA 4.0. Each word profile must retain a source URL and display attribution. Audio files carry separate per-file licenses and must not be redistributed without preserving those individual terms. See `docs/DICTIONARY-SOURCES.md`.

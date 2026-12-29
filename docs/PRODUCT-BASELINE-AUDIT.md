# Product Baseline Audit

Date: 2026-12-29
Audited ref: `main` at `0974229d04522eaa980e967bce1f6fdf59f9aac4`
Audit type: source-level inventory and evidence review
Scope: current application entry points, rendered views, navigation, localization and quality automation.

## What was inspected

- `index.html`, `app.js`, `style.css`, `package.json`
- `docs/UI-DESIGN-SYSTEM.md`, `docs/LOCALIZATION-REVIEW.md`
- `tests/premium-ui.test.js`
- GitHub Actions workflow definitions and the latest main push run
- Open pull requests and current branch inventory

This report does not claim a live screenshot or hands-on browser audit. The connected browser session was not available to the audit, and the deployed GitHub Pages URL could not be opened by the available page reader. Visual acceptance therefore remains open.

## Current user-facing view inventory

| Area | View / entry | Current responsibility |
|---|---|---|
| Home | `home` | Daily goal, streak, XP/level, lists, profile selection |
| Vocabulary | `list`, `menu` | List management, word CRUD, import/export, sharing, homework, print |
| Dictionary | `add` | Search suggestions, custom word entry, meanings/examples and pronunciation |
| Practice | `quiz` | Listen, spelling, hints, cloze, scramble, missing letters, meaning and look-cover-write-check |
| Results | `result` | Score, mistakes, retry and add missed words |
| History | `hist` | Per-list session history |
| Progress | `stats` | Daily/weekly charts, activity calendar, weak/hard words and achievements |
| Settings | `settings` | Learning, audio, appearance, accessibility and review preferences |
| Learning | `learning` and learning subviews | Dedicated learning module |
| Studio | `studio` and studio subviews | Dedicated study/workspace module |
| Community | `community` | Social and community features |

Primary navigation currently exposes Home, Smart Learning, Studio, Today, Community, Reports and Settings. Several secondary views are entered through list cards, menus or contextual actions.

## Verified baseline facts

1. The repository's README advertises four interface languages: Persian, English, Russian and Simplified Chinese.
2. Runtime locale direction is currently binary: Persian is RTL; the other three locales are LTR.
3. UI strings are authored primarily in Persian and translated by a runtime string-replacement catalog in `i18n.js`. This is a working four-locale approach, but it is not yet a locale-resource architecture designed for dozens of languages, plural rules, locale-specific formatting or translator workflows.
4. The dictionary search uses a local word-list path and external free services. Definition lookup uses dictionaryapi.dev; automatic meaning translation uses MyMemory. These services need availability, rate-limit, attribution, quality and fallback checks before a global reliability claim.
5. The main application entry file is large (GitHub tree reports 104,494 bytes for `app.js`). It contains view rendering, event orchestration, Firebase integration, dictionary logic and substantial application state. This is a maintainability and regression-risk hotspot.
6. The premium UI contract test checks source-level markup and CSS tokens. It does not replace screenshot comparison, visual regression, accessibility-tree inspection or manual interaction review.
7. The main CI workflow runs unit/smoke tests, Firestore rules, Firestore emulator integration, optional live Gemini checks and Playwright E2E on pull requests. A separate `branch-fast-checks.yml` workflow now runs localization, architecture/runtime and premium-UI contract checks on non-main branch pushes without duplicating the expensive full suite.
8. The latest push to main has a successful test workflow run. That result is evidence for that commit and workflow only, not for untested deployments or all product-quality dimensions.
9. The localization review explicitly states that Russian and Chinese have not received native-human certification.
10. PR #26 remains open and contains the structured lexical dictionary integration. Its description explicitly says the full Wiktextract source dump has not yet been downloaded, processed or hosted.

## Risks to resolve

### P1 — Cross-PR integration order

PR #26 (structured lexical dictionary) and PR #28 (world-class quality programme) both modify six shared files: `README.md`, `app.js`, `package.json`, `sw.js`, `tests/architecture.test.js` and `tests/load.js`. PR #26 is based on an older base commit. Both PRs currently remain separate and untouched by this audit. When the owner authorizes integration, reconcile/merge the dictionary PR first, then rebase the quality branch onto the updated `main`, resolve the shared-file changes deliberately, and rerun the complete CI suite. Do not merge PR #28 against the old base before this reconciliation.



### P1 — Internationalization architecture
Adding dozens of locales to a Persian-source string replacement mechanism would create translation, pluralization, date/number, typography and QA risks. First build a proper locale layer and translation-key inventory. Do not promise 100 languages until each advertised locale has a complete, reviewed experience.

### P1 — Dictionary provenance and availability
Definitions, audio, translations, morphology and examples come from different sources with different licences, coverage and uptime. The product needs source-level provenance and visible confidence/availability states. A word list alone is not a complete lexical dictionary.

### P1 — Maintainability
The main application file has too many responsibilities. Refactor incrementally behind tests, extracting one bounded domain at a time and preserving storage/sync contracts. Avoid a risky rewrite.

### P1 — Visual proof
The premium redesign has automated CSS contract coverage, but current evidence does not establish a world-class visual experience across all views and device sizes. A live visual audit with repeatable screenshots is still required.

### P2 — CI feedback speed
Full tests currently run on PR events, not every feature branch push. Consider a lightweight fast branch-push workflow plus the full PR gate, while avoiding duplicate expensive jobs.

### P2 — Accessibility proof
CSS focus/reduced-motion rules are present. There is not yet evidence here of a complete keyboard, screen-reader, zoom/reflow and automated axe-style audit across every primary flow.

## Required next audit actions

- Obtain a working browser session or reproducible local preview to inspect the deployed/preview build.
- Capture desktop (1440px), tablet (768px) and mobile (390px and 360px) screenshots for all primary views.
- Exercise the complete flows: first visit, profile selection, create list, add/search word, word detail, practice, feedback, results, review, progress, settings, sign-in/sync and offline recovery.
- Record screenshots, console errors, network failures, overflow and keyboard/focus defects.
- Add a browser visual regression suite based on reviewed reference screenshots, not CSS string assertions alone.
- Verify current GitHub Pages deployment and Firebase configuration separately from repository contents.

## Latest isolated quality branch verification

Working branch: `feat/world-class-product-experience`
Verified head: `fd657e12e1a1c04c5f06976b918f47d44d5b7436`

- Unit and smoke suite: passed.
- Firestore security rules tests: passed.
- Firestore emulator integration: passed, including per-user sync/restore, live listeners, list send/receive, challenges, leaderboard and cross-user isolation.
- Playwright browser suite: 27/27 passed.
- Premium UI contract: passed.
- A new browser audit checks programmatic names for visible form controls, buttons, links and image alt attributes across Home, Settings, Stats, Studio, Learning, Community, Dictionary and Quiz.
- Firebase Functions runtime and CI were moved from decommissioned Node.js 20 to supported Node.js 22; Firebase CLI was upgraded to 16.0.1 and the emulator CI uses Java 25.
- The live Gemini integration test was skipped because `GEMINI_API_KEY` is not configured. This is not a pass for the live Gemini service.
- These results apply to the isolated PR branch, not to `main`; no merge or production deployment was performed.

This was the earlier baseline. New axe, Firefox/WebKit/mobile and screenshot-evidence checks have since been added; their latest CI result must be reviewed before claiming completion. Automated screenshots are not yet a human visual sign-off or deployed-site audit.

## Audit conclusion

The repository has a substantial feature set and meaningful automated coverage. It is not yet evidence-based to call it world-class. The largest structural gaps are internationalization architecture, dictionary completeness/provenance, maintainability of the main application module, and missing end-to-end visual proof. These are the next engineering targets, not cosmetic extras.

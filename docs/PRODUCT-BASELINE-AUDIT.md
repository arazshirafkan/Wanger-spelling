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

Automated Playwright screenshot capture now covers the primary workspaces plus dictionary, list menu, word list, history, quiz, feedback and results at 390px, 768px and 1440px. These artifacts are uploaded by CI for 14 days. They are repeatable browser evidence, not a human visual sign-off or proof that the deployed GitHub Pages build matches this branch. The live/deployed visual acceptance gate remains open.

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
3. `src/i18n/locale-registry.js` now centralizes canonical BCP 47 tags, direction, locale metadata, fallback, number/date formatting and plural-category selection. However, the UI catalog still uses Persian source-text keys in `i18n.js`; stable message IDs, per-locale resource files, ICU message formatting and a translator review workflow remain incomplete.
4. The dictionary search uses a local word-list path and external free services. Definition lookup uses dictionaryapi.dev; automatic meaning translation uses MyMemory. These services need availability, rate-limit, attribution, quality and fallback checks before a global reliability claim.
5. The main application entry file is large (GitHub tree reports 104,494 bytes for `app.js`). It contains view rendering, event orchestration, Firebase integration, dictionary logic and substantial application state. This is a maintainability and regression-risk hotspot.
6. The quality branch now includes axe-core WCAG 2.2 A/AA scans across six primary workspaces and dictionary/quiz journeys in light, dark and black themes; cross-browser/mobile Playwright projects; screenshot artifacts; Lighthouse budgets; and a native Safari WebDriver smoke. These automated checks do not replace manual assistive-technology testing or visual review.
7. The main CI workflow now runs unit/smoke tests, Firestore rules, Firestore emulator integration, optional live Gemini checks, Chromium/Firefox/WebKit and mobile Playwright, Lighthouse, and native macOS Safari smoke. Separate workflows run fast branch checks, dependency audit and CodeQL.
8. The latest push to main has a successful test workflow run. That result is evidence for that commit and workflow only, not for untested deployments or all product-quality dimensions.
9. The localization review explicitly states that Russian and Chinese have not received native-human certification.
10. The bundled spelling lexicon contains 371,526 unique entries and its source/attribution is documented as the union of the existing Wanger list and Moby Words II public-domain grant. This is a spelling list, not a complete lexical dictionary. PR #26 provides the structured Wiktextract builder/provider but explicitly says the multi-gigabyte source dump has not yet been downloaded, processed or hosted.

## Risks to resolve

### P1 — Cross-PR integration order

PR #26 (structured lexical dictionary) and PR #28 (world-class quality programme) both modify six shared files: `README.md`, `app.js`, `package.json`, `sw.js`, `tests/architecture.test.js` and `tests/load.js`. PR #26 is based on an older base commit. Both PRs currently remain separate and untouched by this audit. When the owner authorizes integration, reconcile/merge the dictionary PR first, then rebase the quality branch onto the updated `main`, resolve the shared-file changes deliberately, and rerun the complete CI suite. Do not merge PR #28 against the old base before this reconciliation.



### P1 — Internationalization architecture
The locale registry is implemented, but the Persian-source string replacement catalog remains. Stable message IDs, per-locale resources, ICU plural/select interpolation, placeholder validation and native review are still required. Do not promise additional locales until each has a complete, reviewed experience.

### P1 — Dictionary provenance and availability
Definitions, audio, translations, morphology and examples come from different sources with different licences, coverage and uptime. The product needs source-level provenance and visible confidence/availability states. A word list alone is not a complete lexical dictionary.

### P1 — Maintainability
The main application file has too many responsibilities. Refactor incrementally behind tests, extracting one bounded domain at a time and preserving storage/sync contracts. Avoid a risky rewrite.

### P1 — Visual proof
Automated screenshots now cover the primary workspaces and critical learning flows at mobile/tablet/desktop sizes. Human review of those artifacts and a deployed preview remains outstanding; CI cannot certify visual quality.

### P2 — CI feedback speed
A lightweight fast branch-push workflow is implemented. Full PR gates remain separate to avoid duplicate expensive runs.

### P2 — Accessibility proof
Automated axe WCAG 2.2 A/AA checks and keyboard/semantic regression tests are present for core flows. Human NVDA, VoiceOver and TalkBack sessions, zoom/reflow verification and manual keyboard sign-off are still not run.

## Required next audit actions

- Obtain a working browser session or reproducible local preview to inspect the deployed/preview build.
- Review the CI screenshot artifacts for desktop (1440px), tablet (768px) and mobile (390px) across all captured primary and learning-flow views; add 360px screenshots if a defect indicates they are needed.
- Exercise the complete flows: first visit, profile selection, create list, add/search word, word detail, practice, feedback, results, review, progress, settings, sign-in/sync and offline recovery.
- Record screenshots, console errors, network failures, overflow and keyboard/focus defects.
- Add a browser visual regression suite based on reviewed reference screenshots, not CSS string assertions alone.
- Verify current GitHub Pages deployment and Firebase configuration separately from repository contents.

## Latest isolated quality branch verification

Working branch: `feat/world-class-product-experience`
Latest authored head at this audit update: `0107c35154a0a3cbdab4be67ad8b01f7d00f5c7d`.

- Earlier full-suite checkpoint `cd4afe98fb8d400b8704070863863faba40aa4bb`: unit/smoke, Firestore rules, Firestore emulator integration, Premium UI contract and 27/27 Playwright tests passed.
- A later full quality checkpoint reported in PR history passed unit/smoke, rules, cloud emulator, dependency audit, native Safari and Lighthouse (98 performance, 100 accessibility, 100 best practices, 100 SEO); the exact report/artifact must be tied to the final head before release.
- The current head adds deep-flow screenshot and multi-theme axe evidence for dictionary, list menu, history, word list, quiz, feedback and results at 390px, 768px and 1440px. Its full CI is running; no pass is claimed until each job completes.
- Cross-browser coverage targets Chromium, Firefox, WebKit, Pixel 7/Chromium and iPhone 13/WebKit; native Safari has a separate macOS WebDriver smoke.
- Dependency audit and CodeQL are configured as separate CI workflows.
- Live Gemini remains unverified unless the workflow receives a valid `GEMINI_API_KEY` secret and the test passes.
- All results apply to the isolated PR branch, not `main`; no merge or production deployment was performed.

Automated evidence is not a substitute for human screen-reader testing, native editorial review or visual sign-off.

## Audit conclusion

The repository has a substantial feature set and meaningful automated coverage. It is not yet evidence-based to call it world-class. The largest structural gaps are internationalization architecture, dictionary completeness/provenance, maintainability of the main application module, and missing end-to-end visual proof. These are the next engineering targets, not cosmetic extras.

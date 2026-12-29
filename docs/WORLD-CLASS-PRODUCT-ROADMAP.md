# World-Class Product Quality Roadmap

Status: active execution plan
Baseline: `main` at `0974229d04522eaa980e967bce1f6fdf59f9aac4` (2026-12-29)
Working branch: `feat/world-class-product-experience`
Release rule: no changes are merged to `main` without explicit owner approval.

This is a quality programme, not a claim that the product is already world-class. A premium stylesheet is only one layer of product quality.

## Product bar

Wanger Spelling is only considered ready for a broad international launch when it meets all of these gates:

1. **Visual craft:** distinctive, coherent design system; polished loading, empty, error, success and offline states; no broken layouts at supported viewport sizes; real screenshot review of every primary flow.
2. **Learning quality:** evidence-based spaced repetition, meaningful feedback, adaptive practice, clear mastery criteria, useful explanations and measurable learning outcomes.
3. **Content integrity:** licensed and traceable lexical data; clear source attribution; robust British/American variants; no fabricated definitions, pronunciations or etymologies; offline behaviour that is honestly described.
4. **International readiness:** locale-aware layouts, dates, numbers, accessibility and typography; complete translations reviewed in context by qualified native editors before claiming native-quality support.
5. **Accessibility:** keyboard and screen-reader operation, visible focus, contrast, reduced motion, scalable text, semantic controls and automated accessibility checks.
6. **Reliability:** deterministic unit tests, browser end-to-end coverage, cross-browser/mobile checks, safe migrations, offline recovery, resilient sync and observable failures.
7. **Security and privacy:** least-privilege Firestore rules, tested authorization boundaries, safe handling of user content, transparent data/export/delete controls and no exposed privileged credentials.
8. **Performance:** measured Core Web Vitals and bundle/network budgets on representative mobile hardware and constrained networks.
9. **Product completeness:** onboarding, account recovery expectations, settings, progress, review flows, vocabulary management, backup/export, help, privacy and support paths all work end-to-end.
10. **Release operations:** repeatable CI, deployment verification, rollback procedure, smoke tests and documented known limitations.

## Baseline findings from the repository

- The app currently documents four UI locales: Persian, English, Russian and Simplified Chinese. This is not yet broad multilingual coverage.
- `app.js` is approximately 104 KB and contains substantial application orchestration and feature logic. This increases regression and maintenance risk.
- The lexical dictionary PR #26 is still open. Its own description says the complete Wiktextract source dump has not yet been downloaded, processed or hosted; current behaviour relies on API lookup and per-word offline caching.
- The localization review explicitly says Russian and Chinese received an internal editorial pass, not native-human certification.
- Existing automated tests are extensive, and the latest main push workflow passed. Passing tests do not establish visual quality, accessibility conformance, learning efficacy or production readiness.
- The premium UI redesign is merged, but a real visual audit across live pages, viewports and interaction states remains outstanding.
- The repository contains Firestore rules and deployment workflows; production security and deployment state must be verified independently rather than inferred from file presence.

## Execution sequence and exit criteria

### Track A — Establish evidence and baseline
- Inventory every route/view, modal, form, empty/error/loading state and primary user journey.
- Run the full CI suite and inspect all workflow results.
- Establish reproducible desktop, tablet and mobile browser screenshots.
- Measure accessibility, performance, responsive layout and JavaScript/runtime errors.
- Record defects with severity, reproduction steps and screenshots.
- Exit: a verified baseline report with no guessed or self-certified results.

### Track B — World-class visual and interaction system
- Define a distinctive Wanger visual identity rather than a generic dashboard theme.
- Standardize typography, spacing, colour, elevation, iconography, density and responsive breakpoints.
- Redesign core journeys: first-run onboarding, dashboard, vocabulary list, word detail, practice, results, review and progress.
- Add purposeful interaction feedback and complete loading/empty/error/offline states.
- Validate RTL and LTR independently, including mixed-script content.
- Exit: all critical journeys pass visual review at mobile, tablet and desktop sizes; no P0/P1 visual or interaction defects.

### Track C — Learning experience and pedagogy
- Audit FSRS scheduling, answer grading, mastery thresholds and explanations against documented behaviour.
- Improve adaptive queues, diagnostic feedback, recall practice and progress explanations.
- Make the learner's next best action obvious without overwhelming the interface.
- Add tests for scheduling boundaries, time zones, interruptions and data migration.
- Exit: documented learning rules, robust regression coverage and usability evidence from real learners.

### Track D — Dictionary and content quality
- Complete the lexical data pipeline only with compatible licences and reproducible provenance.
- Validate normalization, senses, IPA, examples, morphology, inflections and regional variants.
- Distinguish verified facts from heuristic suggestions in both UI and API.
- Build a data-quality audit for missing, duplicated, malformed and suspicious entries.
- Exit: reproducible data build, source/licence manifest, integrity report and tested offline fallback.

### Track E — Internationalization
- Separate locale infrastructure from translation strings and remove assumptions tied to four hard-coded locales.
- Add locale-aware formatting, plural rules, script direction, font fallback and mixed-script handling.
- Prioritize new locales based on learner demand and availability of qualified reviewers; do not claim support merely because machine translation exists.
- Require native-editor review for launch locales.
- Exit: every advertised locale passes automated completeness checks and human contextual review.

### Track F — Accessibility, security and privacy
- Add automated accessibility checks and manual keyboard/screen-reader review.
- Test Firestore authorization for cross-user reads/writes, social features, sharing, moderation and leaderboard opt-in.
- Audit data minimization, account deletion/export and sync conflict behaviour.
- Exit: no unresolved critical/high findings; documented privacy and security model.

### Track G — Performance and resilience
- Set measurable budgets for initial load, JS/CSS size, images, API calls and Core Web Vitals.
- Test low-end mobile devices, slow networks, offline launch, cache refresh and interrupted sync.
- Add safe retries, user-visible sync status and recovery paths.
- Exit: agreed performance budgets met in repeatable runs and no data-loss defects in resilience tests.

### Track H — Release quality
- Verify GitHub Pages deployment and Firebase production configuration.
- Add smoke tests against the deployed build, deployment health checks and rollback instructions.
- Publish accurate privacy, data-source, accessibility and support documentation.
- Exit: all release gates green, known limitations disclosed and owner accepts the release candidate.

## Severity and stop conditions

- **P0:** data loss, account/data exposure, broken core app, unsafe authorization. Block all release work until fixed.
- **P1:** major user journey broken, severe mobile/RTL failure, incorrect learning or dictionary facts. Block release.
- **P2:** meaningful usability/accessibility/performance defect. Must be fixed or explicitly documented with an owner and deadline.
- **P3:** polish and low-impact inconsistencies. Track until the quality bar is met.

## Current execution checkpoint

- [x] Confirm repository and default branch.
- [x] Confirm latest main SHA and latest main CI run.
- [x] Confirm open lexical-dictionary PR is separate and must not be overwritten.
- [x] Create isolated working branch from current main.
- [x] Add responsive, locale, keyboard, contrast and programmatic accessible-name browser checks.
- [x] Verify current PR branch CI: unit/smoke, Firestore rules, Firestore emulator integration, Premium UI contract and 27/27 Playwright tests passed at `fd657e12e1a1c04c5f06976b918f47d44d5b7436`.
- [x] Upgrade Firebase Functions runtime to Node.js 22, Firebase CLI to 16.0.1 and emulator CI Java to 25.
- [x] Identify shared-file overlap between PR #26 and PR #28; preserve both branches and document safe integration order.
- [ ] Complete full route/component and interaction inventory.
- [x] Add automated axe WCAG 2.2 A/AA scans and capture screenshot evidence at mobile/tablet/desktop sizes; human visual sign-off remains open.
- [ ] Complete manual screen-reader and native-device visual review; axe and screenshot artifacts are automated evidence, not human certification.
- [ ] Complete cross-browser CI, Lighthouse and real-device performance review on a passing run.
- [ ] Complete locale resource migration and native Russian/Chinese review.
- [ ] Process, checksum, host and license-review the complete structured dictionary pack.
- [ ] Obtain a valid Gemini secret and record a live integration pass.
- [ ] Rehearse backup restore and production rollback on disposable staging resources.


A gate is complete only when supported by test output, screenshots, source review, deployment evidence or human review as appropriate. Documentation or a green unit-test run alone is not proof of completion.

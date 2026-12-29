# Premium Global UI Redesign

## Intent
Elevate Wanger Spelling from a functional learning utility into a polished, internationally credible vocabulary-learning product. Preserve its existing learning logic, storage, sync, dictionary, studio, and community behavior while improving visual hierarchy, motion, and responsive presentation.

## Goals
- Establish a cohesive visual system with a calm dark/light-neutral foundation, vivid indigo/teal accents, layered surfaces, clear typography, and consistent spacing.
- Improve the perceived quality of the existing dashboard, cards, navigation, forms, learning and quiz surfaces without changing their behavior.
- Add purposeful motion: entrance transitions, hover lift, subtle ambient hero treatment, progress animation, and focused feedback.
- Preserve RTL and LTR layouts, keyboard focus visibility, semantic structure, and reduced-motion preferences, including correct logical active-navigation indicators and Persian typography.
- Keep the interface compatible with the existing vanilla JavaScript app and offline/PWA architecture.

## Non-goals
- No framework migration or rewrite of app.js.
- No changes to learning algorithms, user data, authentication, Firestore, dictionary data, or cloud behavior.
- No claim of supporting 100 UI languages. The current product ships Persian, English, Russian, and Chinese; this work keeps the presentation localization-ready and does not fabricate translations.
- No deployment, release, or merge into main as part of this branch.

## Approaches considered
1. Premium additive redesign (chosen): append a dedicated premium visual layer to the existing stylesheet, preserving the existing component contracts and making visual rollback simple.
2. Rewrite the current stylesheet: broader visual control but higher regression risk and merge conflict risk with the open dictionary work.
3. Rebuild the UI in a framework: unnecessary for a visual upgrade and would increase migration cost without improving the learning product itself.

## Design
- Use a refined indigo/teal identity, responsive spacing, softer layered shadows, restrained glass effects, clearer surface contrast, and a consistent radius scale. Preserve native checkbox, radio, range, and file input behavior while styling text-entry controls.
- Keep the existing desktop sidebar and mobile bottom navigation, but improve active states, depth, spacing, and touch feedback.
- Upgrade hero, cards, progress bars, quiz controls, settings, tables, and feedback states through selectors already used by the app.
- Use short, purposeful CSS animations only; no continuous distracting motion. Honor prefers-reduced-motion globally.
- Add a dedicated automated UI contract test and GitHub Actions workflow so the visual layer is checked independently of the main application suite.

## Constraints and implementation calls
- Keep the app's existing HTML structure and JavaScript view rendering intact.
- Append a clearly marked premium visual layer to the existing style.css so the current service-worker precache automatically includes it.
- Keep all animation and styling CSS-only, with no new runtime dependency or remote font requirement.
- Leave PR #26 (lexical dictionary database) untouched. This branch is based on main and intentionally avoids files modified by PR #26.

## Acceptance criteria
- Premium visual layer is appended to the stylesheet already linked and precached by the PWA service worker.
- Existing app selectors receive the new visual treatment without requiring JavaScript changes.
- RTL/LTR, narrow/wide layouts, keyboard focus, and reduced-motion behavior are explicitly covered by CSS contracts.
- The new UI contract test runs in a dedicated GitHub Actions workflow.
- Existing app behavior and existing tests remain unchanged.

# Localization architecture and release gates

## Current state (verified from source)

- The runtime catalog is still a four-column pipe-delimited compatibility source in `i18n.js`: Persian source, English, Russian and Simplified Chinese.
- Implemented on this branch: `src/i18n/locale-registry.js` centralizes locale IDs, canonical BCP 47 tags, Intl locale identifiers, direction, fallback, display names, font stacks, number/date formatting and plural-category selection. `app.js` now uses it for document `lang`/`dir` and core number/date output; invalid stored locale IDs safely fall back to Persian.
- `tests/i18n.test.js` checks column count, empty cells, duplicate-key consistency and a curated set of terminology rows.
- The UI currently sets document language and direction using a four-locale conditional. Persian is RTL; English, Russian and Simplified Chinese are LTR.
- The legacy catalog is still string-replacement based. The new registry provides locale fallback metadata and Intl helpers, but stable message IDs, per-locale resource files, ICU plural/select interpolation, translator comments and a translation review workflow are not yet integrated.
- The internal editorial pass is not native-speaker certification. Russian and Simplified Chinese must not be marketed as human-certified.

## Migration design and current progress

1. [x] Freeze the existing four-column catalog as the compatibility source and add the central runtime locale registry.
2. [ ] Replace source-text keys with stable message IDs and per-locale resource files under `locales/<locale>/messages.json`; preserve a temporary adapter for legacy Persian-key lookups. Do not bulk machine-translate and silently publish additional locales.
3. [x] Add a locale registry with explicit language tag, direction, plural rules, number/date formatting, fallback locale and font stack.
4. [ ] Use ICU MessageFormat (or an equivalent tested formatter) for plural/select/interpolation rather than concatenated sentence fragments.
5. [ ] Add catalog schema validation: duplicate IDs, missing required messages, invalid placeholders, unsupported locale tags, accidental untranslated source text and bidi-control review.
6. [ ] Add translation metadata: source revision, translator/editor, review status, terminology glossary and release date.
7. [ ] Add pseudo-localization and long-string expansion tests; test RTL/LTR and mixed-script strings at mobile/tablet/desktop breakpoints.
8. [ ] Require native editorial approval for each locale before enabling it in the public locale picker.

## Launch acceptance

- Every enabled locale has complete required resources and no missing-key fallback in core journeys.
- Native reviewer approval is recorded for context-sensitive learning terminology and critical consent/privacy text.
- Keyboard, screen-reader, truncation, line wrapping, pluralization and date/number formatting pass per locale.
- Locale switching persists and updates `lang`, `dir`, accessible labels and formatting without corrupting learner data.

## Current release decision

Do not add more advertised locales until the resource architecture and human review gates above are implemented. Four selectable locales are not evidence of internationalization readiness.

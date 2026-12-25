# Russian and Simplified Chinese localization review

Review scope: all 413 catalog rows in `i18n.js` (Persian source, English, Russian, Simplified Chinese).

## Internal editorial pass

The catalog was reviewed for meaning, UI context, consistency, natural phrasing, and terminology. The following corrections were made:

- Simplified Chinese "day streak": changed the unnatural word order to `连续天数`.
- Russian "Each list": corrected `По спискам` to `Каждый список`.
- Simplified Chinese "Days of the week": clarified as `一周七天`.
- Corrected the Russian term for pronunciation respelling to `Фонетическая запись произношения`, rather than a literal "syllabic transcription".
- Corrected the English/Russian/Chinese explanatory example so it explains that the user should enter the equivalent Persian meaning without leaking a Persian-only example into those translated interfaces.
- Replaced an untranslated English source key with the Persian source text `کلمه را بنویس`.
- Standardized duplicate source-key translations so the runtime dictionary does not silently overwrite one variant with another.

## Automated safeguards

`tests/i18n.test.js` checks:
- Every catalog row has exactly four non-empty locale columns.
- Duplicate Persian keys do not contain conflicting translations.
- The reviewed terminology corrections remain present.

The test is part of `npm test`.

## Human review status

This was an internal language/editorial review, not a review performed or certified by native-speaking human translators. No human reviewer was contacted or represented as having approved the catalog. Before claiming native-level localization quality for a public international launch, ask at least one native Russian editor and one native Simplified Chinese editor to review the UI in context, especially educational terminology, tone, and regional wording. Their approved changes should be merged back into `i18n.js`.

Russian target: contemporary standard Russian (`ru-RU`).
Chinese target: Simplified Chinese for mainland China (`zh-CN`).

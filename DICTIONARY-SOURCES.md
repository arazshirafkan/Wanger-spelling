# Dictionary sources and provenance

## Bundled word list

The eight files `words-part-01.txt` through `words-part-08.txt` form one alphabetically sorted, case-insensitively unique word list containing 371,526 entries.

The list is the union of:

1. The pre-existing Wanger Spelling word list, retained to preserve British/American spellings, abbreviations, proper names, contractions, and application-specific additions.
2. The single-word list from **Moby Words II** (354,984 source entries), released into the public domain by author Grady Ward in January 2001.

The Moby list is distributed by Project Gutenberg as eText #3201. Its public-domain grant is stated in the Project Gutenberg documentation. The repository copy used for the import is the `SINGLE.TXT` mirror in SecLists.

- Project Gutenberg documentation: https://www.gutenberg.org/files/3201/3201-h/3201-h.htm
- Project Gutenberg single-word file: https://www.gutenberg.org/files/3201/files/single.txt
- Import mirror: https://github.com/danielmiessler/SecLists/blob/master/Miscellaneous/Words/Moby-Project/Moby-Words-II/SINGLE.TXT

## Merge rules

- Existing Wanger entries are retained.
- Moby entries are accepted only when they match the application's one-word spelling format: an ASCII letter followed by ASCII letters, apostrophes, or hyphens, with a maximum length of 40 characters.
- Entries are deduplicated case-insensitively.
- Existing Wanger capitalization is retained where available.
- The final list is sorted by lowercase spelling and split into eight consecutive files for reliable Git operations.

## Important limitations

This is a broad spelling word list, not a complete dictionary of lexical information. It does not provide definitions, IPA, examples, translations, grammatical categories, or reliable usage frequency for every entry. Moby includes archaic and unusual forms; inclusion is not a claim that a word is common or suitable in every context.

The separate `dwyl/english-words` list is not bundled. Although that repository contains an Unlicense file, its README states that copyright in the underlying source data remains with the original provider. The project therefore uses the Moby public-domain source for this bundled expansion instead.

## Attribution

Moby Words II by Grady Ward, Project Gutenberg eText #3201. Public-domain material by grant from the author, January 2001. The original Moby notice is preserved in `MOBY-WORDS-II-NOTICE.txt`.

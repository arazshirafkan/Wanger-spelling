# Lexical dictionary data sources and licensing

## Structured English entries

**Provider:** Open Dictionary API v3  
**API:** https://api.opendictionary.dev  
**Data pipeline:** Wiktionary → Wiktextract → kaikki.org → Open Dictionary API  
**Dictionary text licence:** Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)

The API provides structured English entries with available definitions, parts of speech, IPA pronunciations, etymologies, inflected forms, examples, semantic relations, and translations. Coverage varies by word and sense. An absent field means the source did not provide it; the application must not invent it.

Each response carries the applicable dictionary licence and one or more Wiktionary source URLs. Wanger stores these fields in its local lexical record and displays a link to the source entry and licence in the word profile.

- API documentation and source/licence statement: https://opendictionary.dev/docs/
- Wiktionary copyright and reuse policy: https://en.wiktionary.org/wiki/Wiktionary:Copyrights
- CC BY-SA 4.0 legal code: https://creativecommons.org/licenses/by-sa/4.0/legalcode
- Wiktionary: https://en.wiktionary.org/
- Wiktextract: https://github.com/tatuylonen/wiktextract
- kaikki.org: https://kaikki.org/

### Attribution and share-alike

Wanger must retain the original Wiktionary source URL and display attribution to Wiktionary and Open Dictionary API. If adapted dictionary text is redistributed, the applicable CC BY-SA 4.0 attribution and share-alike obligations must be followed. The application code and the third-party dictionary data are separate works with separate licences; do not imply that the application source code is automatically CC BY-SA merely because it displays dictionary content.

### Audio is separate

Pronunciation audio is served from Wikimedia Commons. Every audio item has its own author and licence metadata. Wanger may link to or play the supplied audio, but must not bulk-copy or redistribute audio files unless the individual file's licence permits it and its attribution requirements are met. The current lexical data layer stores audio metadata only.

## Local storage and offline behaviour

Structured entries are cached in IndexedDB:
- Database: \`sp_dict\`
- Object store: \`d\`
- Key prefix: \`lexical:v1:\`
- Cache policy: 30-day refresh window
- Offline behaviour: a previously cached entry is returned when the network is unavailable, even after its refresh time has passed.

The full lexical record is not added to a user's Firestore vocabulary document. This avoids inflating synced user data and keeps the existing account-sync schema unchanged. The cache is device-local and can be evicted by the browser; it is not a permanent backup.

## Spelling list is a separate resource

The bundled 371,526-entry spelling lexicon is maintained separately in the repository root. It is not a complete lexical database and does not provide definitions or etymologies for every spelling entry. See the root \`DICTIONARY-SOURCES.md\` and \`MOBY-WORDS-II-NOTICE.txt\` for its provenance.

## Morphology integrity

- Forms explicitly supplied by Wiktionary are labelled source-verified.
- Derived words are displayed only when supplied by the source.
- Automatically generated spelling patterns and prefix/suffix segmentations are labelled heuristic and unverified.
- Heuristic segmentation is not presented as an etymology or as proof of a word's historical root.
- A missing source form must not be silently inferred for irregular words.

## Full offline lexical pack build

Kaikki's English machine-readable dictionary page currently reports 1,396,111 distinct word forms. Its post-processed English JSONL download is about 3.2 GB; the raw Wiktextract download is about 2.9 GB compressed and contains entries from many languages. The builder filters the raw data to English entries.

Build a pack from a downloaded raw Wiktextract JSONL or JSONL.GZ file:

```bash
node scripts/build-lexical-pack.mjs ./enwiktionary-extract.jsonl.gz ./dist/lexical-pack 2026-10-01
```

The streaming builder emits two-letter-prefix shards such as `ba.jsonl.gz`, plus `manifest.json`, including the supplied source revision, the source file's SHA-256 checksum and each shard's SHA-256 checksum. The manifest also records source byte size, line count, English record count, unique word count, duplicate word-record count, skipped non-English/unsupported records and compressed shard sizes. Malformed JSONL now fails the build with its line number instead of being silently counted as skipped. The builder does not load the complete source dump into memory. Each shard contains normalized, per-part-of-speech records. The browser loads only the matching prefix shard, caches the compressed shard in IndexedDB, and resolves the requested word from it.

To enable a hosted pack, publish the generated directory to a static HTTPS object store with CORS enabled, then set `globalThis.WANGER_LEXICAL_PACK_BASE_URL` to the directory URL before `app.js` loads. The repository tries the configured pack first and falls back to the public API when no pack is configured or a word is missing. Do not commit the multi-gigabyte source dump or generated shards into Git history.

The repository includes the builder and runtime reader, but the complete source dump has not yet been downloaded, processed, or hosted. The current production behaviour therefore remains on-demand API lookup plus per-word offline caching until that data-pack build and hosting operation is completed. Record the exact upstream dump revision/date in the generated manifest before release.

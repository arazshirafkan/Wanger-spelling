# Dictionary data release gates

## Current baseline

- The bundled spelling lexicon is separately tested at 371,526 unique, sorted entries across eight text shards.
- The structured lexical database work is isolated in PR #26 (`feat/lexical-dictionary-database`). It adds schema normalization, Open Dictionary API v3 lookup, IndexedDB cache-first behaviour, morphology metadata and a streaming Wiktextract pack builder.
- PR #26 explicitly states that the compressed upstream dump (reported by its authoring notes as approximately 2.9 GB) has not yet been downloaded, processed or hosted. Therefore the full offline structured dictionary is not complete.
- The source and licensing documentation currently lives in PR #26, not in this quality branch. Keep that PR isolated until its integration order is approved.

## Data pipeline acceptance

1. Record the exact upstream dump URL, retrieval timestamp, source revision, SHA-256 checksum and licence/attribution metadata.
2. Preserve the upstream licence and attribution notices with every generated shard and the published manifest. Review share-alike obligations before combining or redistributing data.
3. Build from a pinned source revision in a reproducible environment; never fetch an unpinned "latest" dump during release.
4. Validate every JSONL row, language filter, schema version, word form, sense, IPA, example, etymology, inflection, semantic relation and audio file licence.
5. Produce a machine-readable manifest with source hash, builder version, row counts, shard hashes, rejected-row counts and licence references.
6. Fail the build on malformed gzip/JSONL, duplicate canonical IDs, invalid language tags, missing attribution, checksum mismatch or unexplained count drift.
7. Test cache-first lookup, stale-cache fallback, missing-word fallback, request deduplication, offline shard loading, interrupted download and corrupted shard recovery.
8. Publish a small canary pack first; verify size, CDN cache headers, offline cache quota and service-worker update behaviour before the complete dataset.
9. Keep heuristic morphology visibly distinct from source-verified morphology. Never label an inferred form as lexically verified.

## Release status

The builder/runtime code in PR #26 is not equivalent to a completed dataset. Do not claim the full structured dictionary is available offline until the upstream data build, licence review, checksums, hosting and production-like offline tests have all passed.

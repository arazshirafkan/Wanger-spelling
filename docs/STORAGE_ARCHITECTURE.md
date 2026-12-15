# Storage Architecture and Future Account Sync

## Status

This document records the current persistence behavior and the intended boundaries for a gradual storage refactor. It is a design contract, not an implementation. No runtime behavior, Firestore schema, Firebase configuration, or security rules are changed by this document.

## Current persistence inventory

| Data | Current location | Current identity / key | Current cloud behavior |
|---|---|---|---|
| Lists, sessions, progress, settings, profile catalogue | `localStorage` under `sp2_<namespace>` | Record keys such as `L_<id>`, `S_<date>`, `P`, `C`, and raw `PF` | Synced as one Firestore document per record under `users/{uid}/items/{key}` |
| Selected profile | `localStorage` key `sp_pf` | Profile ID | Device-local |
| Interface language | `localStorage` key `sp_lang` | Language code | Device-local |
| Dictionary definition/audio cache | `localStorage` key `sp_dict` | Lowercase word | Device-local cache; not user-authored vocabulary |
| User-added offline dictionary words | IndexedDB `sp_dict`, object store `d`, key `xwords` | One array of words | Not synced |
| Personal word recordings | IndexedDB `sp_rec`, object store `r` | Lowercase word | Not synced; currently shared across profiles and local sign-in states on the same origin |
| Legacy v1 data | `localStorage` key `sp_v1` | Legacy payload | Migrated locally by `migrate()` |
| Backup | Downloaded JSON generated from the current `D` object | Current app data records | Does not include IndexedDB dictionary additions or recordings |

### Existing compatibility contracts

- Keep the `sp2_<namespace>` localStorage namespace and the current record envelope `{ v, u }` unchanged during the first extraction.
- Keep profile prefixing through `bk()`, raw `PF` handling, and the existing `sp_pf` selection behavior.
- Keep legacy `sp_v1` migration semantics until a separately tested migration replaces them.
- Keep Firestore records under `users/{uid}/items/{key}` and preserve their `{ v, u }` shape.
- Preserve tombstone behavior: records with `v: null` are meaningful to synchronization and must not be silently removed.
- Preserve the existing local-first behavior and offline operation.

## Target module boundaries

```text
src/data/
  storage.js          # stable public facade for app persistence
  local-storage.js   # localStorage namespace and record envelope
  indexed-db.js      # IndexedDB database/store operations
  migrations.js      # versioned, retry-safe local migrations
  backup.js          # export/import and validation
  profiles.js        # profile catalogue and profile scoping

src/services/
  firebase/
    sync.js           # Firestore record sync
    dictionary-sync.js
    recording-sync.js
```

The `data` layer owns local persistence and local data contracts. Firebase transport remains in `services`. UI code must not directly open IndexedDB or directly manipulate persistence keys after the migration is complete.

## Future account sync requirements

### User-added dictionary words

- Sync only the user's additions (currently the `xwords` collection), not the bundled `words.txt` dictionary, built-in packs, or transient network definition cache in `sp_dict`.
- Preserve case-normalization and deduplication behavior from `mergeWL()`.
- Keep dictionary additions available offline; cloud sync supplements local IndexedDB rather than replacing it.
- Use account-owned records with bounded, validated payloads. Prefer independently mergeable word records over a single unbounded array document.
- Deletion and replacement behavior must be explicit and testable; do not rely on silent whole-array overwrites.

### Personal recordings

- Keep binary audio out of Firestore documents. Firestore should contain only metadata and the storage object identifier; audio bytes belong in Firebase Storage or another object-storage service.
- The repository currently imports Firestore but does not import Firebase Storage or define Storage security rules. The configured `storageBucket` value alone does not prove that the bucket is provisioned or that Storage rules are deployed. Verify both before implementation.
- Preserve the current local recording playback path and offline behavior.
- Uploading personal recordings must be an explicit user-enabled capability with clear account scope and a way to disable it. Do not silently upload existing microphone recordings merely because the user signs in.
- Scope cloud recordings by authenticated account. The current local object store is origin-wide and keyed only by lowercase word; migration must not accidentally expose one Google account's recordings to another account on a shared browser.
- Preserve the current practical behavior that one recording for a normalized word can be reused across lists on the same local installation, unless a separately approved product decision changes that behavior.
- Use a stable, collision-safe object identifier. Do not use a raw word as a Storage path or assume a display string is a globally unique record ID.
- Define deletion semantics across local IndexedDB, cloud metadata, and the binary object. A failed remote deletion must be retryable and must not silently resurrect deleted audio.

### Sync and conflict handling

- Keep local-first writes and offline usability.
- Define deterministic conflict handling for two devices editing the same dictionary entry or recording metadata.
- Do not assume device wall clocks are perfectly synchronized. A future sync contract should use server-backed ordering or an explicit revision strategy rather than relying solely on `Date.now()`.
- Represent deletions explicitly until all devices have observed them; do not immediately erase the only evidence of a deletion.
- Do not mix the existing `items/{key}` record sync with the new binary-object lifecycle.
- Report sync failures without discarding the local copy.

## Migration and privacy requirements

1. Existing users must retain all local lists, sessions, settings, profiles, dictionary additions, and recordings through every migration.
2. Migration must be idempotent: running it more than once must not duplicate or overwrite newer data.
3. Validate imported and synchronized payloads before writing them.
4. A user must be able to continue using the app while signed out or offline.
5. Account switching must not leak local recordings or dictionary additions between accounts.
6. Existing recordings remain local unless the user explicitly enables recording sync.
7. Backup format changes must be versioned. A future backup should include user-added dictionary words and, only when deliberately selected, recordings or a documented export manifest. Large audio blobs should not be embedded blindly in the current JSON backup.
8. Browser storage is not an absolute backup. IndexedDB and localStorage can be subject to browser quotas and eviction, so cloud recovery and downloadable backup remain distinct protections. See [MDN storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).

## Safe implementation sequence

1. Add characterization tests for current localStorage, profile, tombstone, migration, dictionary-addition, and recording behavior.
2. Extract the existing localStorage contract without changing keys, values, or sync behavior.
3. Extract IndexedDB operations while preserving database names, object-store names, and keys.
4. Extract backup and migration with explicit validation and versioned fixtures.
5. Add dictionary account sync as a separate service and test offline merge, duplicate handling, deletion, and account switching.
6. Verify Firebase Storage availability and deployable Storage rules before implementing recording upload.
7. Add opt-in recording sync, metadata, object upload/download, deletion, retry, and account-isolation tests.
8. Keep Firestore emulator tests and Playwright E2E mandatory. Any change to Firestore or Storage rules must have emulator coverage and a separately documented deployment step.

## Non-goals for the first extraction

- No changes to Firestore rules or existing Firestore document shapes.
- No automatic upload of existing recordings.
- No changes to the current backup format.
- No changes to user-visible UI or learning behavior.
- No migration of the bundled dictionary or transient definition cache to cloud storage.

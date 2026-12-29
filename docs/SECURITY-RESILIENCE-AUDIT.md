# Security, sync and recovery audit

Date: 2026-12-29
Scope: source review of Firestore rules, callable functions, local persistence and emulator tests on the quality branch. This is not a penetration test or a production security certification.

## Verified controls

- User vocabulary sync documents are scoped to `users/{uid}/items/{itemId}` and require the authenticated UID to match the path.
- Shared lists require a verified sender, truthful sender UID/email, bounded fields and pending status; recipients can read/delete but cannot edit the pending share.
- Client writes are denied for profiles, friend graph, notifications creation, moderation reports, rate limits, leaderboard records, challenge scores and attempt records.
- Challenge submission is routed through trusted callable functions, with UID-bound attempts, attempt limits, expiry checks, elapsed-time checks and server-side answer validation.
- Emulator tests exercise per-user isolation, share send/receive, forged leaderboard rejection, challenge write restrictions and listener-based sync/restore.
- Local storage namespace helpers catch malformed JSON during reads; IndexedDB primitives reject failed/aborted operations.
- Local backup export now uses a versioned `wanger-spelling-backup` envelope (schema 1); restore still accepts the previous raw record-map format. Restore rejects files over 50 MiB, invalid JSON, unsupported versions, malformed records and dangerous object keys before touching live data. It merges only missing/newer records by update timestamp, preserves newer local records and queues accepted records through the existing cloud sync adapter. The service worker precaches the backup module.

## Risks and unverified areas

1. `profiles/{uid}`, `handles/{username}` and `boards/{uid}` are intentionally readable by authenticated users, but read rules now enforce explicit public-field allowlists. Emulator tests seed documents containing email/privateNotes and assert those reads are denied. This limits accidental exposure if a future server writer adds private fields.
2. The current cloud integration test simulates a second authenticated context for the same UID in the Firestore emulator. It does not prove real-device offline conflict resolution, simultaneous writes, account switching, token expiry or production latency.
3. Automated backup tests now cover versioned export/restore, legacy backup compatibility, invalid JSON, malformed records, unsupported schema versions, dangerous keys, timestamp conflict resolution and non-mutation of local state during validation. They do not yet prove quota exhaustion, browser storage eviction, private-browsing behaviour, or a full restore on a real device.
4. No independent penetration test, dependency vulnerability triage, CSP review, secret scan report or production IAM review is claimed here.
5. Firestore rules and Functions need a least-privilege review against the deployed Firebase project, not only emulator configuration.
6. A successful emulator run does not prove production backup retention or a tested restore from an independently stored backup.

## Required hardening tests

- Expand unauthenticated and cross-user read/write denial tests to every private collection.
- Keep the new public-document allowlist tests and add callable-level payload validation for every future profile/leaderboard writer.
- Exercise every callable with missing auth, malformed IDs, oversized payloads, replayed attempts, rate-limit boundaries and unauthorized ownership.
- Test two clients editing the same list offline, reconnect ordering, duplicate events, stale writes and account switching.
- [x] Test backup import with malformed JSON, unsupported schema versions, malformed records, dangerous keys and legacy format; validate before mutation.
- [ ] Exercise interrupted reads, browser quota/storage failures and a complete restore on a clean real-device profile.
- Run dependency audit and secret scanning; review CSP, Firebase IAM, callable quotas and App Check before release.

## Recovery acceptance

A release is not recoverable until a clean browser profile can restore a real exported backup, verify record counts/checksums, preserve profile separation and continue working offline. Cloud restore must be tested against a disposable Firebase project with a documented rollback. Do not test destructive restore against production user data.

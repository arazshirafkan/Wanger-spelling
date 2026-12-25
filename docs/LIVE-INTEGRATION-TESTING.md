# Live integration test coverage

## What CI now verifies

- Firestore Emulator with the repository's actual `firestore.rules`.
- Same-UID data visibility from a second client session and restoration after a fresh read.
- Firestore snapshot listener delivery.
- Share creation and recipient inbox query, including cross-user isolation.
- Challenge creation, participant read, own-score submission, and score spoof rejection.
- Leaderboard writes, reads, and owner-only write protection.
- Live Gemini model discovery and `generateContent` when `GEMINI_API_KEY` is configured as a GitHub Actions secret.

## What this does not claim

The Firestore Emulator is a real Firebase SDK integration against an emulator, not the production Firestore project. Production rules deployment must be independently verified.

A successful Gemini check proves the external API key, model discovery, and generation endpoint work at CI time. It does not prove every Studio prompt produces ideal educational content.

Google's production OAuth consent and account login cannot be truthfully certified by a headless CI run without a dedicated OAuth test tenant and interactive provider flow. The browser suite must not pretend that a mocked login is a real Google login. Use the release checklist below with two dedicated test Google accounts and two separate browser profiles.

## Release smoke test: real Google OAuth

1. Open the deployed HTTPS site in a clean browser profile.
2. Sign in with test account A through Google's real consent/login flow.
3. Create a uniquely named list and wait until sync status is successful.
4. Open a separate browser profile/device and sign in as account A.
5. Confirm the list and its words load after a hard refresh.
6. Sign in as account B in a third clean profile.
7. From A, send the list to B's exact Google email. Confirm it appears in B's inbox.
8. Accept it in B and confirm the list appears in B's account.
9. From A, create a challenge and open its share link in B. Complete it in B and verify the score appears for that challenge.
10. Enable leaderboard publishing in A, finish a short session, then load the leaderboard from B.
11. Sign out of A, sign in again, and verify the original list and progress return.
12. In Studio, configure a dedicated Gemini API key and run the AI podcast action. Confirm a real response appears. Never use a personal production account or commit keys for this test.

Record date, deployed commit, browser/device, and pass/fail for each step. Do not mark any step passed without observing it.

## Latest verified CI run

- Commit: `d4e2d8f08969588d40bbc948a14c10daaed5f5b1`
- Unit/smoke suite: passed.
- Firestore rules emulator suite: passed.
- Firestore cloud integration suite: passed.
- Browser E2E suite: passed (9 tests).
- Gemini live API: **skipped**, because `GEMINI_API_KEY` was empty in the Actions environment. A green workflow does not mean Gemini was called.

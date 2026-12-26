# Community and international UX

## Community workspace
The dedicated Community tab brings together friendly challenges from a selected local vocabulary list, the existing opt-in global leaderboard, and direct access to privacy settings. A challenge samples up to ten words and creates a shareable link. Participants sign in, complete the same spelling test, and submit one bounded score under their own Firebase UID.

## Privacy and account controls
- Google sign-in is required for cloud challenges and the global leaderboard. Local learning remains available without signing in.
- Leaderboard participation is opt-in. The app publishes only a display name and server-derived weekly challenge words/XP, not email addresses or vocabulary list contents.
- Turning off leaderboard participation calls a trusted function that deletes the user's leaderboard entry. Clients cannot create, update, or delete leaderboard documents.
- On sign-in, the app reconciles the stored opt-in preference through a trusted callable. Old client-reported XP is not imported into the server-owned leaderboard.
- Challenge documents can be fetched by a known shared ID; collection listing is denied. A participant can submit only one server-validated score under their own UID; direct client writes are denied.

## Integrity limitations
The global leaderboard is updated only by trusted Cloud Functions after challenge answers are checked against the canonical challenge words. Firestore rules deny client writes to scores and leaderboard documents. The server also enforces a minimum/maximum attempt duration and one submitted score per user. This raises the cost of score forgery but cannot prove that a human completed the test unaided; do not use it for cash prizes or high-stakes competition.

## International UX
The Community workspace follows the app's four interface languages (Persian, English, Russian, and Simplified Chinese), root document language and direction, theme tokens, and responsive layout conventions. Seven-item mobile navigation uses horizontally scrollable, touch-sized destinations. A localized skip-to-content link is keyboard reachable; focus-visible states remain visible, and motion respects reduced-motion preferences.

## Verification
The end-to-end suite covers the community route, opt-in state, list selection, sign-in affordance, and narrow-screen overflow. Firestore rules tests verify that clients cannot write scores, profiles, friend requests, reports, or notifications. Cloud Functions domain tests cover answer normalization, challenge score calculation, username validation, and display-name sanitization. CI remains the source of truth for verification.

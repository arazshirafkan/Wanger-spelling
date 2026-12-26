# Community and international UX

## Community workspace
The dedicated Community tab brings together friendly challenges from a selected local vocabulary list, the existing opt-in global leaderboard, and direct access to privacy settings. A challenge samples up to ten words and creates a shareable link. Participants sign in, complete the same spelling test, and submit one bounded score under their own Firebase UID.

## Privacy and account controls
- Google sign-in is required for cloud challenges and the global leaderboard. Local learning remains available without signing in.
- Leaderboard participation is opt-in. The app publishes only the chosen display name, seven-day practice count, and XP, not email addresses or vocabulary list contents.
- Turning off leaderboard participation deletes the signed-in user's own leaderboard document. Firestore rules permit a user to delete only their own record.
- On sign-in, the app reconciles the stored opt-in preference by republishing an opted-in entry or deleting an entry when participation is off.
- Challenge documents can be fetched by a known shared ID; collection listing is denied. A participant can submit only one score under their own UID.

## Integrity limitations
The global leaderboard uses client-reported practice totals and XP. Firestore rules validate ownership, field types, and bounds, but cannot prove a reported score came from a genuine test session. This is a casual motivation feature, not a cheat-proof competitive ranking, and must not be used for prizes, cash, or high-stakes competition. Strong integrity would require trusted server-side scoring and server-owned progression records.

## International UX
The Community workspace follows the app's four interface languages (Persian, English, Russian, and Simplified Chinese), root document language and direction, theme tokens, and responsive layout conventions. Seven-item mobile navigation uses horizontally scrollable, touch-sized destinations. A localized skip-to-content link is keyboard reachable; focus-visible states remain visible, and motion respects reduced-motion preferences.

## Verification
The end-to-end suite covers the community route, opt-in state, list selection, sign-in affordance, and narrow-screen overflow. Firestore rules tests cover owner-only leaderboard deletion. CI remains the source of truth for verification.

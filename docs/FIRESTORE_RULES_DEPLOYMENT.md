# Firestore rules deployment

Firebase project: `spelling-app-cd3e8`.

## Automated deployment

- Pull requests run the Firestore Emulator tests through `npm run test:rules`.
- Changes to `firestore.rules`, `firebase.json`, `.firebaserc`, or this workflow on `main` trigger a real Firebase deployment.
- The deploy workflow runs the Firestore Emulator rules tests again before authenticating and publishing.
- A successful **Deploy Firestore rules / Publish Firestore security rules** job is the evidence that Firebase accepted and published the rules. Emulator success alone is not production deployment evidence.

## One-time setup

**Billing requirement:** publishing the trusted Cloud Functions in this workflow requires the Firebase project to use the Blaze (pay-as-you-go) plan. Firestore Emulator tests and GitHub-hosted static web hosting do not require Blaze. Moving to Blaze does not automatically mean a charge, but deployed Functions, network use, and other billable resources can incur costs. Set a Google Cloud budget alert before enabling billing; budget alerts notify you but do not cap or stop spending. Do not enable billing without the project owner's explicit decision.

1. In Google Cloud Console, select Firebase project `spelling-app-cd3e8`.
2. Create a dedicated service account for GitHub Actions. Grant only the permissions needed to deploy Firestore Security Rules. Start with Firebase Rules Admin (`roles/firebaserules.admin`). If a permission error identifies another missing permission, add only that permission. Do not grant Owner or Editor.
3. Create a JSON key and save it as a GitHub Actions repository secret named exactly `FIREBASE_SERVICE_ACCOUNT_SPELLING_APP_CD3E8`.
4. Never commit the JSON key or put it in application JavaScript.
5. Run **Deploy Firestore rules** manually from GitHub Actions and confirm the deployment job is green.

The Firebase web config in `app.js` identifies the project. It is public client configuration, not an administrative credential.

## Ongoing operation

After the secret is configured, changes to Firestore rules merged into `main` deploy automatically. A failed deployment means production publication is not confirmed.

## Verification boundary

A green Emulator test proves the checked-in rules behave as expected in the emulator. Only a green deployment job proves that the Firebase Rules API accepted the release. The current production rules cannot be verified from repository contents alone.

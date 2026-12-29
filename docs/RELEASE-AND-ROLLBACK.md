# Release and rollback runbook

## Current release status

Not release-ready. This runbook defines the gates; it does not claim a production deployment or a successful rollback rehearsal.

## Pre-release gates

- [ ] Resolve PR #26 / PR #28 shared-file overlap in the documented order; rebase and rerun all CI after reconciliation.
- [ ] Full unit, Firestore rules, cloud emulator, Gemini (if enabled), axe/WCAG, Chromium, Firefox, WebKit and mobile-device suites pass on the exact release commit.
- [ ] Native editorial sign-off exists for every advertised locale.
- [ ] Dictionary source hashes, licences, attribution and generated manifest are verified.
- [ ] Security review, dependency audit, secret scan, CSP and Firebase IAM review have no unresolved critical/high findings.
- [ ] Lighthouse and real-device performance evidence meet budgets agreed by the product owner.
- [ ] Backup export/import and cloud restore have been rehearsed on disposable data.
- [ ] Privacy, data sources, accessibility limitations and support documentation are current.
- [ ] Firebase billing plan, quotas, secrets, authorized domains, API restrictions and deploy permissions are verified.
- [ ] A release candidate is tested on a staging project and approved by the owner.

## Deployment sequence

1. Freeze the release commit and record its SHA.
2. Export a pre-deploy backup and verify its checksum and record counts.
3. Deploy Firestore rules and Functions to staging; run smoke/integration tests.
4. Publish the static app to a staging URL and verify cache headers, service worker and all critical journeys.
5. Deploy production from the same immutable commit only after staging approval.
6. Run post-deploy health checks and smoke journeys; monitor auth, callable errors, Firestore errors, sync failures and frontend exceptions.

## Rollback

- Static app: redeploy the last known-good immutable artifact/commit and invalidate stale service-worker caches by publishing a higher cache version.
- Functions: redeploy the last known-good Functions revision. Avoid schema changes that make the prior revision incompatible.
- Firestore rules: restore the previous reviewed rules file and deploy it; never widen rules as an emergency shortcut.
- Data: restore only from a verified backup into a controlled recovery path, compare checksums/counts, then obtain explicit approval before replacing live data.
- After rollback, verify sign-in, local mode, sync, dictionary lookup, backup export and core practice journeys.

## Rehearsal evidence

Record date, operator, source commit, backup checksum, restore target, elapsed time, verification results, rollback commit and any data loss. A written procedure without a successful rehearsal is not proof of recoverability.

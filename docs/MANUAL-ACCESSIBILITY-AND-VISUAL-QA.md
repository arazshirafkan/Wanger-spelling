# Manual accessibility and visual QA record

This checklist is intentionally separate from automated axe, Playwright and Lighthouse results. CI cannot certify the behaviour of a real screen reader or the visual quality of a real device.

## Screen-reader matrix

| Platform | Browser / assistive technology | Status | Evidence / defects |
|---|---|---|---|
| Windows 11 | Firefox + NVDA | Not run | Requires a Windows desktop and NVDA |
| Windows 11 | Chrome + NVDA | Not run | Requires a Windows desktop and NVDA |
| macOS | Safari + VoiceOver | Not run | Requires a Mac and VoiceOver |
| iOS | Safari + VoiceOver | Not run | Requires a physical iPhone/iPad |
| Android | Chrome + TalkBack | Not run | Requires a physical Android device |

## Keyboard-only checks

- [ ] Every control is reachable in a logical order with Tab / Shift+Tab.
- [ ] Focus is visible in all themes and never hidden behind sticky navigation or dialogs.
- [ ] Enter and Space activate the expected controls; Escape closes dismissible overlays.
- [ ] No keyboard trap exists in quiz, dialogs, menus, settings or community views.
- [ ] Skip link moves focus to the main content.
- [ ] Dynamic feedback, errors, quiz results and sync state are announced once, with useful context.

## Screen-reader journey checks

For each supported platform above, test:
- First visit and primary navigation landmarks.
- Create a list, search the dictionary, add a word and inspect its details.
- Start a quiz, hear the prompt, enter an answer, receive feedback and inspect results.
- Open learning, studio, statistics and settings.
- Switch Persian/English/Russian/Chinese and verify the spoken language and direction.
- Use form controls without relying on placeholder text as the only accessible name.
- Verify icon-only buttons, progress indicators, charts, status messages and errors have meaningful names or alternatives.
- Verify modal/dialog focus entry, containment and restoration.

## Automated screenshot evidence

CI now captures repeatable screenshots at 390px mobile, 768px tablet and 1440px desktop for Home, Stats, Settings, Studio, Learning, Community, Dictionary Search, List Menu, History, Word List, Quiz, Quiz Feedback and Results. The artifacts are uploaded as `browser-audit-evidence` and retained for 14 days. Review them manually before marking the visual gate complete.

## Human visual review matrix

| View | 390px mobile | 768px tablet | 1440px desktop | Reviewer / notes |
|---|---|---|---|---|
| Home | Pending | Pending | Pending | |
| Vocabulary list and list menu | Pending | Pending | Pending | |
| Dictionary search and word detail | Pending | Pending | Pending | |
| Quiz, feedback and results | Pending | Pending | Pending | |
| Learning and review | Pending | Pending | Pending | |
| Studio | Pending | Pending | Pending | |
| Statistics | Pending | Pending | Pending | |
| Community | Pending | Pending | Pending | |
| Settings and account | Pending | Pending | Pending | |

## Acceptance criteria

- No clipped content, accidental horizontal scroll, overlapping controls or obscured focus.
- Persian RTL and English/Russian/Chinese LTR layouts are reviewed independently.
- Mixed Persian/Latin words, punctuation, IPA, numbers, dates and long translated strings remain readable.
- Touch targets are comfortably usable; controls do not depend on hover.
- Empty, loading, error, offline, signed-in and signed-out states are included.
- Screenshots are reviewed against actual device rendering; CI screenshots alone do not close this gate.

## Sign-off

Do not mark this checklist complete without naming the human reviewer, recording device/OS/browser/assistive-technology versions, date, affected build SHA and defects. No screen-reader or native-device sign-off is currently claimed.

# Adaptive language learning

The adaptive learning workspace is available from the main navigation under **Smart learning**.

## Capabilities

- **Daily learning plan:** profile-aware word collection, configurable daily target, due queue, repeated-error queue, and not-yet-reviewed queue.
- **Spaced repetition:** review sessions reuse the app's existing FSRS scheduler and the normal quiz/result flow. Review sessions across multiple lists retain the source list mapping.
- **Weak-word insights:** repeated mistakes are surfaced from the learner's own word history rather than a static sample. FSRS retrievability is also used to flag words below an 80% estimated recall probability, even if their next scheduled review is still in the future.
- **Practice lab:** creates short multiple-choice meaning-recall exercises when a translation is available, and falls back to missing-letter spelling recall when it is not. Outcomes are recorded against the originating word and in session analytics.
- **Pronunciation and listening practice:** includes an audio-first dictation quiz, browser speech synthesis for playback, and the browser SpeechRecognition API when available. Speech recognition is optional and requires a secure context and microphone permission.
- **AI tutor:** uses the learner-supplied Gemini API key already stored by Studio, discovers a supported Flash text model if one is not selected, and provides contextual explanations and exercises using the learner's level, saved vocabulary, and repeated-error words.
- **Offline behavior:** dashboard, review queues, practice lab, and speech synthesis work without Gemini. The service worker caches the new learning module. AI tutoring and browser speech recognition depend on network/browser support.

## Data and privacy

The displayed A1–C1 level is a lightweight heuristic based on vocabulary size and quiz accuracy, not a standardized CEFR placement result. A proper level assessment needs a validated placement test covering reading, listening, grammar and vocabulary.\n\nLearning metadata and daily goals are stored through the existing profile-aware storage layer. Word review scheduling remains on each existing vocabulary word, so the feature does not create a second conflicting spaced-repetition database. The AI tutor sends the current prompt, a bounded vocabulary sample, and a bounded repeated-error sample to Google Gemini when the learner submits a message. The Gemini key remains in local browser storage and is not copied into Firestore sync or backups.

The speaking exercise compares the browser's recognized transcript with the target spelling. This is a spelling/transcript check, not phoneme-level accent scoring. Browser support and recognition quality vary by device and language pack.

## Verification

- `npm test` includes `tests/learning.test.js`.
- Playwright covers navigation, starting a real review quiz, daily progress, and the practice lab.
- Manual verification is still required for microphone permissions, real speech recognition on target browsers, and live Gemini requests with a user's own API key.

## Vocabulary platform workflows

The vocabulary extension adds three connected learning stages without replacing existing spelling lists or FSRS records:

1. **Discover:** browse a curated starter vocabulary set or look up an English word through the free dictionary API. Word profiles show definition, Persian gloss where available, IPA text, example, synonyms, antonyms and collocations. A word can be saved into the learner's existing vocabulary list.
2. **Remember:** active-recall prompts hide the meaning until the learner attempts retrieval. Again/Hard/Good/Easy feedback is recorded on the original word and updates the existing scheduler. This is separate from merely opening a word profile.
3. **Use:** the learner writes an original sentence. The local check verifies that the target word appears in a sentence of at least four tokens. The learner must explicitly self-confirm natural and correct usage; this is not represented as automated grammar assessment. A word is marked mastered only when both recall and usage flags are complete.

**Reading in context** currently provides three short, curated situations (work, university and daily decisions). Highlighted target words open their word profiles and can be saved. This is an initial content set, not a claim of a complete graded reader catalogue.

Vocabulary details, recall/usage evidence and mastery flags are stored inside the existing word record in the profile-aware local/cloud sync model. No separate vocabulary database or new Firebase collection is introduced. Dictionary lookup requires network access; curated starter entries and saved vocabulary remain available offline. The service worker precaches the vocabulary module.

## Limitations and next validation

- Dictionary coverage and quality depend on the public dictionary provider; Persian glosses and collocations are curated only for the starter words.
- The sentence step is learner-confirmed, not a grammar checker. A future tutor-backed assessment must be optional, privacy-disclosed and never silently mark a word mastered.
- The initial reading library is deliberately small. Expand it with licensed/original content and CEFR-reviewed metadata before presenting it as a full reading curriculum.
- Run npm test and the Playwright suite on the PR head. Manually check the new flows at mobile widths and in offline mode.

## Voice selection

- Learners can choose among English voices exposed by the current browser and operating system. British English is preferred by default, followed by US English and then another available English voice.
- The selected `voiceURI` is saved in the existing profile settings and used by browser speech synthesis. The settings screen refreshes when the browser finishes loading its voice list.
- The preview button speaks a dedicated sample through the selected voice, bypassing dictionary audio so the selected system voice can be heard.
- Voice availability, accent labels and quality depend on the device and browser. The app does not download or bundle proprietary voices. If no English system voice is installed, an explicit empty state is shown.
- Voice playback must still be checked on real iOS and Android devices because the operating system supplies the available voices.

### Manual voice validation checklist

- On each target device, open Settings after granting any required audio permission and wait for the operating system voice list to load.
- Confirm that only English voices appear, the saved voice remains selected after reopening Settings, and the preview uses that voice rather than dictionary audio.
- Confirm the automatic choice prefers `en-GB`, falls back to `en-US`, and then to another available English voice; confirm the empty state when none are installed.
- Repeat after a page reload and with the app installed as a PWA. Browser-provided voice inventories can differ between Safari, Chrome and the operating system.

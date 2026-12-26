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
## Voice selection

- Learners can choose among English voices exposed by the current browser/operating system, with a British English voice preferred by default, then US English, then the first available English voice.
- The selected `voiceURI` is saved in the existing profile settings and used by browser speech synthesis. The settings screen refreshes when the browser finishes loading its voice list.
- The preview button speaks a dedicated sample through the selected voice. It deliberately bypasses dictionary audio files, which otherwise mask the selected system voice.
- Voice availability, accent labels and voice quality are controlled by the device/browser. The app does not download or bundle proprietary voices. If no English system voice is installed, the user sees an explicit empty-state message.
- The selector is limited to English voices because the current spelling and pronunciation curriculum targets English. Native speech voices are not guaranteed to exist on every device.

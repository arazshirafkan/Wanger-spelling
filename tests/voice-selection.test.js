'use strict';
const assert = require('node:assert/strict');
(async () => {
  const { listEnglishVoices, selectPreferredEnglishVoice } = await import('../src/speech/voice-selection.js');
  const voices = [
    { voiceURI: 'us-1', name: 'US Voice', lang: 'en-US' },
    { voiceURI: 'uk-1', name: 'UK Voice', lang: 'en_GB' },
    { voiceURI: 'fr-1', name: 'French Voice', lang: 'fr-FR' },
    { voiceURI: 'us-1', name: 'Duplicate', lang: 'en-US' },
    { voiceURI: 'en-au', name: 'Australian Voice', lang: 'en-AU' },
    { voiceURI: 'generic-en', name: 'Generic English', lang: 'en' },
    { name: 'Missing URI', lang: 'en-GB' }
  ];
  const available = listEnglishVoices(voices);
  assert.deepEqual(available.map(v => v.voiceURI), ['generic-en', 'en-au', 'uk-1', 'us-1']);
  assert.equal(selectPreferredEnglishVoice(available, 'us-1').voiceURI, 'us-1');
  assert.equal(selectPreferredEnglishVoice(available).voiceURI, 'uk-1');
  assert.equal(selectPreferredEnglishVoice([available[1]]).voiceURI, 'en-au');
  assert.equal(selectPreferredEnglishVoice([available[0]]).voiceURI, 'generic-en');
  assert.equal(selectPreferredEnglishVoice([]), null);
  console.log('Voice selection tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });

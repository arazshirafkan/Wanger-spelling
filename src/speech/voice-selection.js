export function listEnglishVoices(voices = []) {
  const seen = new Set();
  return voices
    .filter(voice => {
      const uri = String(voice?.voiceURI || '');
      const lang = String(voice?.lang || '').replaceAll('_', '-').toLowerCase();
      if (!uri || !lang.startsWith('en-') || seen.has(uri)) return false;
      seen.add(uri);
      return true;
    })
    .sort((a, b) => {
      const languageOrder = String(a.lang).replaceAll('_', '-').toLowerCase()
        .localeCompare(String(b.lang).replaceAll('_', '-').toLowerCase(), 'en');
      if (languageOrder !== 0) return languageOrder;
      return String(a.name).localeCompare(String(b.name), 'en');
    });
}

export function selectPreferredEnglishVoice(voices = [], preferredURI = '') {
  return voices.find(voice => voice.voiceURI === preferredURI)
    || voices.find(voice => String(voice.lang).replaceAll('_', '-').toLowerCase() === 'en-gb')
    || voices.find(voice => String(voice.lang).replaceAll('_', '-').toLowerCase() === 'en-us')
    || voices[0]
    || null;
}

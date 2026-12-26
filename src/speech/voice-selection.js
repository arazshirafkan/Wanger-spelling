export function listEnglishVoices(voices = []) {
  const seen = new Set();
  return voices
    .filter(voice => {
      const uri = String(voice?.voiceURI || '');
      const lang = String(voice?.lang || '').replaceAll('_', '-').toLowerCase();
      if (!uri || !lang.startsWith('en') || seen.has(uri)) return false;
      seen.add(uri);
      return true;
    })
    .sort((a, b) => String(a.lang).localeCompare(String(b.lang)) || String(a.name).localeCompare(String(b.name)));
}

export function selectPreferredEnglishVoice(voices = [], preferredURI = '') {
  return voices.find(voice => voice.voiceURI === preferredURI)
    || voices.find(voice => String(voice.lang).replaceAll('_', '-').toLowerCase() === 'en-gb')
    || voices.find(voice => String(voice.lang).replaceAll('_', '-').toLowerCase() === 'en-us')
    || voices[0]
    || null;
}

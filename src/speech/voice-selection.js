export function listEnglishVoices(voices = []) {
  const seen = new Set();
  return voices
    .filter(voice => {
      const uri = String(voice?.voiceURI || '');
      const lang = String(voice?.lang || '').replaceAll('_', '-').toLowerCase();
      if (!uri || !(lang === 'en' || lang.startsWith('en-')) || seen.has(uri)) return false;
      seen.add(uri);
      return true;
    })
    .sort((a, b) => {
      const languageA = String(a.lang).replaceAll('_', '-').toLowerCase();
      const languageB = String(b.lang).replaceAll('_', '-').toLowerCase();
      if (languageA !== languageB) return languageA < languageB ? -1 : 1;
      const nameA = String(a.name || '');
      const nameB = String(b.name || '');
      return nameA === nameB ? 0 : nameA < nameB ? -1 : 1;
    });
}

export function selectPreferredEnglishVoice(voices = [], preferredURI = '') {
  return voices.find(voice => voice.voiceURI === preferredURI)
    || voices.find(voice => String(voice.lang).replaceAll('_', '-').toLowerCase() === 'en-gb')
    || voices.find(voice => String(voice.lang).replaceAll('_', '-').toLowerCase() === 'en-us')
    || voices[0]
    || null;
}

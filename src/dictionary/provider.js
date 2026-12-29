import { normalizeDictionaryEntry, normalizeTranslations } from './schema.js';

const BASE = 'https://api.opendictionary.dev/api/v3';

async function readJson(fetchImpl, url, signal) {
  const response = await fetchImpl(url, { method: 'GET', signal, headers: { Accept: 'application/json' } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Dictionary provider returned HTTP ' + response.status);
  return response.json();
}

export async function fetchDictionaryEntry(word, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable');
  const normalized = String(word || '').trim().toLowerCase();
  if (!/^[a-z][a-z'-]{0,39}$/.test(normalized)) throw new TypeError('Enter one valid English word');

  const encoded = encodeURIComponent(normalized);
  const [entryPayload, translationPayload] = await Promise.all([
    readJson(fetchImpl, BASE + '/entries/en/' + encoded, options.signal),
    readJson(fetchImpl, BASE + '/translations/en/' + encoded, options.signal).catch(() => null)
  ]);
  if (!entryPayload) return null;
  return {
    ...normalizeDictionaryEntry(entryPayload, normalized, (options.now || Date.now)()),
    translations: normalizeTranslations(translationPayload)
  };
}

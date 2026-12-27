import { fetchDictionaryEntry } from './provider.js';
import { fetchLexicalPackEntry } from './pack-provider.js';

const CACHE_PREFIX = 'lexical:v1:';
const DEFAULT_TTL = 180 * 24 * 60 * 60 * 1000;

export function createDictionaryRepository(options = {}) {
  const get = options.get || (async () => undefined);
  const put = options.put || (async () => {});
  const fetchEntry = options.fetchEntry || (async (word, fetchOptions = {}) => {
    try {
      const packed = await fetchLexicalPackEntry(word, {
        ...fetchOptions, baseUrl: options.packBaseUrl || globalThis.WANGER_LEXICAL_PACK_BASE_URL,
        get, put
      });
      if (packed) return packed;
    } catch (_) { /* The public API remains the fallback if the optional pack is unavailable. */ }
    return fetchDictionaryEntry(word, fetchOptions);
  });
  const now = options.now || Date.now;
  const ttl = Math.max(60_000, Number(options.ttl) || DEFAULT_TTL);
  const pending = new Map();

  const keyFor = word => CACHE_PREFIX + String(word).trim().toLowerCase();

  async function getCached(word) {
    try {
      const record = await get(keyFor(word));
      if (!record || record.schemaVersion !== 1 || !record.entry) return null;
      return record;
    } catch (_) {
      return null;
    }
  }

  async function lookup(word, lookupOptions = {}) {
    const normalized = String(word || '').trim().toLowerCase();
    if (!/^[a-z][a-z'-]{0,39}$/.test(normalized)) throw new TypeError('Enter one valid English word');
    const key = keyFor(normalized);
    if (!lookupOptions.forceRefresh && pending.has(key)) return pending.get(key);

    const operation = (async () => {
      const cached = await getCached(normalized);
      const currentTime = now();
      if (!lookupOptions.forceRefresh && cached && cached.expiresAt > currentTime) {
        return { ...cached.entry, cache: { status: 'hit', fetchedAt: cached.fetchedAt } };
      }
      try {
        const entry = await fetchEntry(normalized, { fetchImpl: options.fetchImpl, now });
        if (!entry) {
          if (cached) return { ...cached.entry, cache: { status: 'stale', fetchedAt: cached.fetchedAt } };
          return null;
        }
        const record = {
          schemaVersion: 1, word: normalized, fetchedAt: currentTime,
          expiresAt: currentTime + ttl, entry
        };
        try { await put(key, record); } catch (_) { /* Keep the live result usable if storage is unavailable. */ }
        return { ...entry, cache: { status: 'miss', fetchedAt: currentTime } };
      } catch (error) {
        if (cached) return { ...cached.entry, cache: { status: 'stale', fetchedAt: cached.fetchedAt } };
        throw error;
      }
    })();
    pending.set(key, operation);
    try { return await operation; }
    finally { if (pending.get(key) === operation) pending.delete(key); }
  }
  return { lookup, getCached: async word => (await getCached(word))?.entry || null, keyFor };
}

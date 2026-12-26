export const normalizeWord = value => String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase('en');

export function fisherYates(items, random = Math.random) {
  const result = Array.from(items || []);
  for (let i = result.length - 1; i > 0; i -= 1) {
    const sample = Number(random());
    const j = Math.min(i, Math.max(0, Math.floor((Number.isFinite(sample) ? sample : 0) * (i + 1))));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function buildLearningQueues(words, now, getRetrievability) {
  const unique = [];
  const seen = new Set();
  for (const word of words || []) {
    const key = normalizeWord(word.t);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(word);
  }
  const fresh = unique.filter(w => !Number(w.l) && !Number(w.s) && !Number(w.box) && !Number(w.miss) && !w.pend);
  const reviewed = unique.filter(w => !fresh.includes(w));
  const forgotten = reviewed.filter(w => Number(w.s) > 0 && Number(w.l) > 0 && typeof getRetrievability === 'function')
    .map(word => ({ word, recall: getRetrievability(Math.max(0, (now - Number(word.l)) / 864e5), Number(word.s)) }))
    .filter(item => Number.isFinite(item.recall) && item.recall < 0.8)
    .sort((a, b) => a.recall - b.recall).map(item => item.word);
  const forgottenKeys = new Set(forgotten.map(w => normalizeWord(w.t)));
  const hardCandidates = reviewed.filter(w => Number(w.miss || 0) >= 2 || (w.pend && Number(w.miss || 0) > 0))
    .filter(w => !forgottenKeys.has(normalizeWord(w.t)))
    .sort((a, b) => Number(b.miss || 0) - Number(a.miss || 0));
  const hardKeys = new Set(hardCandidates.map(w => normalizeWord(w.t)));
  const due = reviewed.filter(w => Number.isFinite(Number(w.due)) && Number(w.due) <= now
    && !forgottenKeys.has(normalizeWord(w.t)) && !hardKeys.has(normalizeWord(w.t)))
    .sort((a, b) => Number(a.due || 0) - Number(b.due || 0));
  const hard = hardCandidates;
  return { all: unique, fresh, due, hard, forgotten };
}

export function buildUniqueChoices(target, candidates, limit = 4, random = Math.random, keyFn = word => word?.t) {
  const targetKey = normalizeWord(keyFn(target));
  if (!targetKey) return [];
  const unique = new Map();
  for (const candidate of candidates || []) {
    const key = normalizeWord(keyFn(candidate));
    if (!key || key === targetKey || unique.has(key)) continue;
    unique.set(key, candidate);
  }
  return fisherYates([target, ...fisherYates([...unique.values()], random).slice(0, Math.max(0, limit - 1))], random);
}

export function normalizeSpeechTranscript(value) {
  return String(value ?? '').normalize('NFKC').toLocaleLowerCase('en')
    .replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}'\s-]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}

function editDistance(left, right) {
  const a = Array.from(left), b = Array.from(right);
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

export function evaluateSpeechTranscript(expected, alternatives) {
  const target = normalizeSpeechTranscript(expected);
  const candidates = (alternatives || []).map(item => typeof item === 'string' ? item : item?.transcript || '')
    .filter(Boolean).map(raw => {
      const normalized = normalizeSpeechTranscript(raw);
      const denominator = Math.max(target.length, normalized.length, 1);
      return { heard: raw, normalized, similarity: Math.max(0, 1 - editDistance(target, normalized) / denominator) };
    }).sort((a, b) => b.similarity - a.similarity);
  const best = candidates[0] || { heard: '', normalized: '', similarity: 0 };
  return { exact: !!target && best.normalized === target, similarity: best.similarity, heard: best.heard };
}

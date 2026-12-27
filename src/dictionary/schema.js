export const DICTIONARY_SCHEMA_VERSION = 1;

const text = value => typeof value === 'string' ? value.trim() : '';
const strings = values => [...new Set((Array.isArray(values) ? values : []).map(text).filter(Boolean))];

export function normalizeDictionaryEntry(payload, requestedWord, fetchedAt = Date.now()) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.entries)) {
    throw new TypeError('Dictionary response does not contain an entries array');
  }
  const word = text(payload.word || requestedWord).toLowerCase();
  if (!/^[a-z][a-z'-]{0,39}$/.test(word)) throw new TypeError('Invalid dictionary headword');

  const definitions = [];
  const forms = [];
  const synonyms = new Set();
  const antonyms = new Set();
  const related = new Set();
  const derived = new Set();
  const hypernyms = new Set();
  const hyponyms = new Set();
  const meronyms = new Set();
  const holonyms = new Set();
  const pronunciations = [];
  const audio = [];
  const etymologies = [];

  for (const entry of payload.entries) {
    if (text(entry.etymology)) etymologies.push({ number: Number(entry.etymologyNumber) || null, text: text(entry.etymology) });
    for (const pronunciation of entry.pronunciations || []) {
      if (text(pronunciation.ipa) || text(pronunciation.enpr)) pronunciations.push({
        ipa: text(pronunciation.ipa), enpr: text(pronunciation.enpr),
        accents: strings(pronunciation.accents), tags: strings(pronunciation.tags), note: text(pronunciation.note)
      });
    }
    for (const item of entry.audio || []) {
      if (text(item.mp3Url) || text(item.oggUrl)) audio.push({
        file: text(item.file), mp3Url: text(item.mp3Url), oggUrl: text(item.oggUrl),
        accents: strings(item.accents), sourceUrl: text(item.sourceUrl),
        author: text(item.author), license: item.license || null
      });
    }
    for (const part of entry.partsOfSpeech || []) {
      const partOfSpeech = text(part.partOfSpeech) || 'unknown';
      for (const form of part.forms || []) {
        const value = text(form.form);
        if (value) forms.push({ form: value, tags: strings(form.tags), partOfSpeech, verified: true });
      }
      const relations = part.relations || {};
      for (const value of relations.synonyms || []) if (text(value.word)) synonyms.add(text(value.word));
      for (const value of relations.antonyms || []) if (text(value.word)) antonyms.add(text(value.word));
      for (const value of relations.related || []) if (text(value.word)) related.add(text(value.word));
      for (const value of relations.derived || []) if (text(value.word)) derived.add(text(value.word));
      for (const value of relations.hypernyms || []) if (text(value.word)) hypernyms.add(text(value.word));
      for (const value of relations.hyponyms || []) if (text(value.word)) hyponyms.add(text(value.word));
      for (const value of relations.meronyms || []) if (text(value.word)) meronyms.add(text(value.word));
      for (const value of relations.holonyms || []) if (text(value.word)) holonyms.add(text(value.word));
      for (const sense of part.senses || []) {
        const definition = text(sense.definition);
        if (!definition) continue;
        const examples = (sense.examples || []).map(example => ({
          text: text(example.text), type: text(example.type), reference: text(example.reference),
          translation: text(example.translation)
        })).filter(example => example.text);
        const senseRelations = sense.relations || {};
        for (const value of senseRelations.synonyms || []) if (text(value.word)) synonyms.add(text(value.word));
        for (const value of senseRelations.antonyms || []) if (text(value.word)) antonyms.add(text(value.word));
        definitions.push({
          partOfSpeech, definition, examples, tags: strings(sense.tags), topics: strings(sense.topics),
          parentDefinitions: strings(sense.parentDefinitions), formOf: text(sense.formOf?.word || sense.formOf),
          altOf: text(sense.altOf?.word || sense.altOf)
        });
      }
    }
  }

  return {
    schemaVersion: DICTIONARY_SCHEMA_VERSION,
    word,
    fetchedAt,
    etymologies,
    pronunciations,
    audio,
    definitions,
    forms: [...new Map(forms.map(item => [item.form.toLowerCase() + '|' + item.partOfSpeech, item])).values()],
    relations: {
      synonyms: [...synonyms], antonyms: [...antonyms], related: [...related], derived: [...derived],
      hypernyms: [...hypernyms], hyponyms: [...hyponyms], meronyms: [...meronyms], holonyms: [...holonyms]
    },
    rhymes: strings(payload.entries.flatMap(entry => entry.rhymes || [])),
    homophones: strings(payload.entries.flatMap(entry => entry.homophones || [])),
    hyphenation: strings(payload.entries.flatMap(entry => entry.hyphenation || [])),
    license: payload.license || null,
    sourceUrls: strings(payload.sourceUrls),
    source: 'Open Dictionary API / Wiktionary'
  };
}

export function normalizeTranslations(payload) {
  const translations = {};
  for (const item of payload?.translations || []) {
    const code = text(item.languageCode).toLowerCase();
    const value = text(item.translation);
    if (!code || !value) continue;
    (translations[code] ||= []).push({
      word: text(item.word), translation: value, partOfSpeech: text(item.partOfSpeech), sense: text(item.sense)
    });
  }
  return translations;
}

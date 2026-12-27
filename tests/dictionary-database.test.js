'use strict';
const assert = require('node:assert/strict');
const { normalizeDictionaryEntry, normalizeTranslations } = require('../src/dictionary/schema.js');
const { fetchDictionaryEntry } = require('../src/dictionary/provider.js');
const { createDictionaryRepository } = require('../src/dictionary/repository.js');
const { analyseMorphology } = require('../src/domain/morphology.js');

const fixture = {
  word: 'organise',
  license: { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0' },
  sourceUrls: ['https://en.wiktionary.org/wiki/organise'],
  entries: [{
    etymology: 'From French organiser.',
    pronunciations: [{ ipa: '/ˈɔː.ɡən.aɪz/', accents: ['UK'], tags: ['Received Pronunciation'] }],
    audio: [{ file: 'organise.ogg', mp3Url: 'https://example.test/organise.mp3', author: 'Speaker', license: {name:'CC BY 3.0'} }],
    partsOfSpeech: [{
      partOfSpeech: 'verb',
      forms: [{ form: 'organises', tags: ['third-person singular'] }, { form: 'organised', tags: ['simple past'] }],
      relations: { synonyms: [{word:'arrange'}], antonyms: [{word:'disorganise'}], derived: [{word:'organisation'}] },
      senses: [{
        definition: 'To arrange systematically.',
        tags: ['transitive'],
        topics: ['business'],
        examples: [{ text: 'They organise the event every year.', type: 'example' }],
        relations: { synonyms: [{word:'order'}] }
      }]
    }]
  }]
};

(async () => {
  const normalized = normalizeDictionaryEntry(fixture, 'organise', 1234);
  assert.equal(normalized.word, 'organise');
  assert.equal(normalized.etymologies[0].text, 'From French organiser.');
  assert.equal(normalized.pronunciations[0].ipa, '/ˈɔː.ɡən.aɪz/');
  assert.equal(normalized.definitions[0].partOfSpeech, 'verb');
  assert.equal(normalized.definitions[0].examples[0].text, 'They organise the event every year.');
  assert.deepEqual(normalized.relations.synonyms.sort(), ['arrange','order']);
  assert.deepEqual(normalized.relations.antonyms, ['disorganise']);
  assert.deepEqual(normalized.relations.derived, ['organisation']);
  assert.equal(normalized.license.name, 'CC BY-SA 4.0');
  assert.equal(normalized.sourceUrls[0], 'https://en.wiktionary.org/wiki/organise');
  assert.equal(normalizeTranslations({translations:[{languageCode:'fa',translation:'سازمان‌دهی کردن'}]}).fa[0].translation,'سازمان‌دهی کردن');

  const calls = [];
  const fetchImpl = async url => {
    calls.push(String(url));
    if (String(url).includes('/translations/')) return {ok:true,status:200,json:async()=>({translations:[{languageCode:'fa',translation:'سازمان‌دهی کردن'}]})};
    return {ok:true,status:200,json:async()=>fixture};
  };
  const fetched = await fetchDictionaryEntry('ORGANISE', {fetchImpl, now:()=>1234});
  assert.equal(fetched.word, 'organise');
  assert.equal(fetched.translations.fa[0].translation, 'سازمان‌دهی کردن');
  assert.equal(calls.length, 2, 'entry and translation endpoints are fetched together');

  const cache = new Map();
  let now = 10_000;
  let providerCalls = 0;
  let providerFails = false;
  const repository = createDictionaryRepository({
    get: async key => cache.get(key),
    put: async (key,value) => cache.set(key,value),
    now: () => now,
    ttl: 60_000,
    fetchEntry: async word => {
      providerCalls++;
      if (providerFails) throw new Error('offline');
      return {word,definitions:[{partOfSpeech:'verb',definition:'To organise things.'}],sourceUrls:fixture.sourceUrls};
    }
  });
  const first = await repository.lookup('organise');
  assert.equal(first.cache.status, 'miss');
  const second = await repository.lookup('organise');
  assert.equal(second.cache.status, 'hit');
  assert.equal(providerCalls, 1, 'fresh cache avoids another network request');
  now += 61_000;
  providerFails = true;
  const stale = await repository.lookup('organise');
  assert.equal(stale.cache.status, 'stale', 'stale data remains available offline');
  assert.equal(stale.definitions[0].definition, 'To organise things.');
  assert.equal(providerCalls, 2);
  await assert.rejects(() => repository.lookup('bad word'), /valid English word/);

  const morphology = analyseMorphology('organise', normalized);
  assert.ok(morphology.verifiedForms.some(form => form.form === 'organised'));
  assert.ok(morphology.derivedWords.includes('organisation'));
  assert.ok(morphology.possibleForms.some(form => form.form === 'organising'));
  assert.ok(morphology.possibleForms.every(form => form.verified === false), 'inferred forms must never be labelled verified');
  const heuristic = analyseMorphology('unhelpful', null);
  assert.ok(heuristic.possibleAffixes.some(item => item.affix === 'un'));
  assert.ok(heuristic.possibleAffixes.every(item => item.verified === false), 'heuristic affixes must be marked unverified');

  console.log('Lexical dictionary database tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });

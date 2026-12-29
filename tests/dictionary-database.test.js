'use strict';
const assert = require('node:assert/strict');
const { normalizeDictionaryEntry, normalizeTranslations } = require('../src/dictionary/schema.js');
const { fetchDictionaryEntry } = require('../src/dictionary/provider.js');
const { createDictionaryRepository } = require('../src/dictionary/repository.js');
const { fetchLexicalPackEntry, clearLexicalPackMemory } = require('../src/dictionary/pack-provider.js');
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
  const { normalizeWiktextractRecord, buildLexicalPack } = await import('../scripts/build-lexical-pack.mjs');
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

  const rawBaby = {
    word:'baby', lang:'English', lang_code:'en', pos:'noun',
    etymology_text:'From Middle English.',
    forms:[{form:'babies',tags:['plural']}],
    sounds:[{ipa:'/ˈbeɪ.bi/',tags:['General-American']}],
    senses:[{glosses:['A very young human.'],examples:[{text:'The baby smiled.'}],synonyms:[{word:'infant'}]}],
    translations:[{lang_code:'fa',word:'نوزاد'}],
    synonyms:[{word:'infant'}], antonyms:[], derived:[{word:'babyhood'}]
  };
  const rawRecord=normalizeWiktextractRecord(rawBaby);
  assert.equal(rawRecord.word,'baby');
  assert.equal(rawRecord.entry.partsOfSpeech[0].senses[0].definition,'A very young human.');
  assert.equal(rawRecord.entry.partsOfSpeech[0].forms[0].form,'babies');

  const fs=require('node:fs/promises');
  const os=require('node:os');
  const path=require('node:path');
  const {gunzipSync,gzipSync}=require('node:zlib');
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'wanger-lexical-pack-'));
  const inputPath=path.join(temp,'source.jsonl');
  const outputDir=path.join(temp,'pack');
  const rawFrench={word:'bonjour',lang:'French',lang_code:'fr',pos:'interjection',senses:[{glosses:['hello']} ]};
  await fs.writeFile(inputPath,[rawBaby,rawFrench].map(JSON.stringify).join('\n')+'\n');
  const manifest=await buildLexicalPack(inputPath,outputDir);
  assert.equal(manifest.englishRecords,1);
  assert.equal(manifest.uniqueWords,1);
  assert.equal(manifest.duplicateWordRecords,0);
  assert.match(manifest.inputSha256,/^[a-f0-9]{64}$/);
  assert.ok(manifest.inputBytes>0);
  assert.ok(manifest.shards.ba);
  assert.match(manifest.shards.ba.sha256,/^[a-f0-9]{64}$/);
  const shardBytes=await fs.readFile(path.join(outputDir,'ba.jsonl.gz'));
  const shardRows=gunzipSync(shardBytes).toString('utf8').trim().split(/\r?\n/).map(JSON.parse);
  assert.equal(shardRows[0].word,'baby');

  clearLexicalPackMemory();
  const packCache=new Map();
  const packed=await fetchLexicalPackEntry('baby',{
    baseUrl:'https://pack.example/lexical',
    fetchImpl:async url=>({ok:true,status:200,arrayBuffer:async()=>gzipSync(Buffer.from(shardRows.map(JSON.stringify).join('\n')+'\n'))}),
    get:async key=>packCache.get(key),
    put:async (key,value)=>packCache.set(key,value)
  });
  assert.equal(packed.definitions[0].definition,'A very young human.');
  assert.equal(packed.forms[0].form,'babies');
  assert.equal(packed.translations.fa[0].translation,'نوزاد');
  assert.equal(packed.relations.synonyms[0],'infant');
  const malformedPath=path.join(temp,'malformed.jsonl');
  await fs.writeFile(malformedPath,'{"word":"baby"}\\n{not-json}\\n');
  await assert.rejects(()=>buildLexicalPack(malformedPath,path.join(temp,'bad-pack'),'fixture-revision'),/Invalid JSONL at line 2/);

  await fs.rm(temp,{recursive:true,force:true});

  console.log('Lexical dictionary database tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });

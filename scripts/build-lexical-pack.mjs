#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { once } from 'node:events';
import { finished } from 'node:stream/promises';
import { createGzip, createGunzip } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const LINK_FIELDS = ['synonyms','antonyms','hypernyms','hyponyms','meronyms','holonyms','related','derived','coordinate_terms'];
const text = value => typeof value === 'string' ? value.trim() : '';
const list = value => Array.isArray(value) ? value : [];
const links = value => list(value).filter(item => text(item?.word)).map(item => ({
  word: text(item.word), tags: list(item.tags), sense: text(item.sense)
}));

export function normalizeWiktextractRecord(raw) {
  if (!raw || typeof raw !== 'object' || (raw.lang_code !== 'en' && raw.lang !== 'English')) return null;
  const originalWord = text(raw.word);
  const word = originalWord.toLowerCase();
  if (!/^[a-z][a-z'-]{0,39}$/.test(word) || !text(raw.pos)) return null;

  const relationData = {};
  for (const field of LINK_FIELDS) relationData[field] = links(raw[field]);
  const senses = list(raw.senses).map(sense => {
    const senseRelations = {};
    for (const field of LINK_FIELDS) senseRelations[field] = links(sense[field]);
    const formOf = list(sense.form_of)[0]?.word || '';
    const altOf = list(sense.alt_of)[0]?.word || '';
    return {
      definition: list(sense.glosses).map(text).filter(Boolean).join('; ') || list(sense.raw_glosses).map(text).filter(Boolean).join('; '),
      tags: list(sense.tags), topics: list(sense.topics).map(item => typeof item === 'string' ? item : item?.name).filter(Boolean),
      parentDefinitions: [], formOf, altOf,
      examples: list(sense.examples).map(example => ({
        text: text(example.text), type: text(example.type), reference: text(example.ref),
        translation: text(example.english || example.translation)
      })).filter(example => example.text),
      relations: senseRelations
    };
  }).filter(sense => sense.definition);

  const sounds = list(raw.sounds);
  const pronunciations = sounds.filter(sound => text(sound.ipa) || text(sound.enpr)).map(sound => ({
    ipa: text(sound.ipa), enpr: text(sound.enpr), accents: list(sound.tags), tags: list(sound.tags), note: text(sound.note)
  }));
  const audio = sounds.filter(sound => text(sound.mp3_url) || text(sound.ogg_url) || text(sound.audio)).map(sound => ({
    file: text(sound.audio), mp3Url: text(sound.mp3_url), oggUrl: text(sound.ogg_url),
    accents: list(sound.tags), sourceUrl: text(sound.source_url), author: '', license: null
  }));

  const entry = {
    word: originalWord,
    etymology: text(raw.etymology_text),
    etymologyNumber: Number(raw.etymology_number) || null,
    pronunciations, audio,
    rhymes: sounds.map(sound => text(sound.rhymes)).filter(Boolean),
    homophones: sounds.flatMap(sound => list(sound.homophones).map(text)).filter(Boolean),
    hyphenation: list(raw.hyphenation).map(text).filter(Boolean),
    partsOfSpeech: [{
      partOfSpeech: text(raw.pos), headword: originalWord,
      forms: list(raw.forms).filter(form => text(form.form) && form.form !== '-').map(form => ({form:form.form,tags:list(form.tags)})),
      relations: relationData, senses
    }]
  };
  return {
    word, entry,
    translations: list(raw.translations).filter(item => text(item.word)).map(item => ({
      languageCode: text(item.lang_code || item.code).toLowerCase(),
      translation: text(item.word), word: originalWord,
      partOfSpeech: text(raw.pos), sense: text(item.sense)
    })).filter(item => item.languageCode && item.translation)
  };
}

async function sha256File(filePath) {
  const hash=createHash('sha256');
  for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

function prefixFor(word) {
  return word.length === 1 ? word + '_' : word.slice(0,2);
}

export async function buildLexicalPack(inputPath, outputDir, sourceRevision = process.env.WIKTEXTRACT_SOURCE_REVISION || null) {
  if (!inputPath || !outputDir) throw new TypeError('Usage: buildLexicalPack(input.jsonl[.gz], output-directory)');
  await fs.promises.mkdir(outputDir, {recursive:true});
  const input = fs.createReadStream(inputPath);
  const source = inputPath.endsWith('.gz') ? input.pipe(createGunzip()) : input;
  const reader = readline.createInterface({input:source,crlfDelay:Infinity});
  const shards = new Map();
  const uniqueWords = new Set();
  let lines=0, englishRecords=0, skipped=0;

  const getShard = prefix => {
    if (shards.has(prefix)) return shards.get(prefix);
    const outputPath=path.join(outputDir,prefix+'.jsonl.gz');
    const output=fs.createWriteStream(outputPath);
    const gzip=createGzip({level:9});
    gzip.pipe(output);
    const state={gzip,output,path:outputPath,records:0};
    shards.set(prefix,state);
    return state;
  };

  try {
    for await (const line of reader) {
      if (!line.trim()) continue;
      lines++;
      let raw;
      try { raw=JSON.parse(line); } catch (error) { throw new Error('Invalid JSONL at line '+lines+': '+error.message); }
      const record=normalizeWiktextractRecord(raw);
      if (!record) { skipped++; continue; }
      englishRecords++;
      uniqueWords.add(record.word);
      const prefix=prefixFor(record.word);
      const shard=getShard(prefix);
      const row=JSON.stringify(record)+'\n';
      if (!shard.gzip.write(row)) await once(shard.gzip,'drain');
      shard.records++;
    }
  } finally {
    reader.close();
  }

  for (const shard of shards.values()) shard.gzip.end();
  await Promise.all([...shards.values()].map(shard=>finished(shard.gzip)));
  const shardManifest={};
  let compressedBytes=0;
  for (const [prefix,shard] of shards) {
    const stat=await fs.promises.stat(shard.path);
    compressedBytes+=stat.size;
    shardManifest[prefix]={file:prefix+'.jsonl.gz',records:shard.records,compressedBytes:stat.size,sha256:await sha256File(shard.path)};
  }
  const inputStat=await fs.promises.stat(inputPath);
  const manifest={
    schemaVersion:1,
    source:'English Wiktionary via Wiktextract / kaikki.org',
    sourceUrl:'https://kaikki.org/dictionary/English/',
    sourceLicense:'CC BY-SA 4.0',
    generatedAt:new Date().toISOString(),
    sourceRevision:sourceRevision||null,
    inputFile:path.basename(inputPath),
    inputBytes:inputStat.size,
    inputSha256:await sha256File(inputPath),
    inputLines:lines,
    englishRecords,
    uniqueWords:uniqueWords.size,
    duplicateWordRecords:englishRecords-uniqueWords.size,
    skipped,
    compressedBytes,
    shardCount:shards.size,
    shards:shardManifest
  };
  await fs.promises.writeFile(path.join(outputDir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [, , inputPath, outputDir, sourceRevision] = process.argv;
  try {
    const manifest=await buildLexicalPack(inputPath,outputDir,sourceRevision);
    process.stdout.write(JSON.stringify({
      inputLines:manifest.inputLines,englishRecords:manifest.englishRecords,
      uniqueWords:manifest.uniqueWords,shards:manifest.shardCount,
      compressedMiB:(manifest.compressedBytes/1024/1024).toFixed(1)
    },null,2)+'\n');
  } catch (error) {
    process.stderr.write((error.stack||String(error))+'\n');
    process.exitCode=1;
  }
}

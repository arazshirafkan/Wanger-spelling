'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const files = Array.from({length: 8}, (_, i) => path.join(root, 'words-part-' + String(i + 1).padStart(2, '0') + '.txt'));
const words = files.flatMap(file => fs.readFileSync(file, 'utf8').trim().split(/\r?\n/));
const normalized = words.map(word => word.toLowerCase());
assert.equal(words.length, 371526, 'bundled dictionary entry count must match the published manifest');
assert.equal(new Set(normalized).size, words.length, 'dictionary entries must be unique case-insensitively');
assert.deepEqual(normalized, [...normalized].sort(), 'dictionary must be sorted for prefix lookup');
for (const word of words) {
  assert.ok(word.length > 0 && word.length <= 40, 'word length must fit application constraints: ' + word);
  assert.match(word, /^[A-Za-z][A-Za-z'-]*$/, 'entry must match the supported single-word format: ' + word);
}
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
assert.ok(app.includes("const DICT_PARTS=Array.from({length:8}"), 'application must enumerate all eight dictionary parts');
assert.ok(app.includes("chunks.join('\\n').split('\\n')"), 'dictionary chunks must be joined and split on newline characters');
assert.ok(app.includes("words-part-${String(i+1).padStart(2,'0')}.txt"), 'application must construct the expected dictionary part paths');
for (let i = 1; i <= 8; i++) {
  const name = 'words-part-' + String(i).padStart(2, '0') + '.txt';
  assert.ok(sw.includes(name), 'service worker must precache ' + name);
}
assert.doesNotMatch(app, /raw\.githubusercontent\.com\/dwyl\/english-words/, 'runtime must not depend on the external dwyl dictionary');
assert.match(sw, /sp-v26/, 'dictionary release must invalidate the previous service-worker cache');
assert.ok(fs.existsSync(path.join(root, 'DICTIONARY-SOURCES.md')), 'dictionary provenance must be documented');
assert.ok(fs.existsSync(path.join(root, 'MOBY-WORDS-II-NOTICE.txt')), 'original Moby notice must be preserved');
console.log('Bundled dictionary passed: ' + words.length.toLocaleString('en-US') + ' unique entries');

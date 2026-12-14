'use strict';

const assert = require('node:assert/strict');
const { createSearchState, resetSearchState, createUiState } = require('../src/core/state.js');

const search = createSearchState();
assert.deepEqual(search, { q: '', n: 80, sug: [], busy: false, more: false });
search.q = 'apple';
search.sug.push('apple');
search.busy = true;
const sameSearch = resetSearchState(search);
assert.equal(sameSearch, search, 'reset must preserve the shared search-state object identity');
assert.deepEqual(search, { q: '', n: 80, sug: [], busy: false, more: false });

const first = createUiState();
const second = createUiState();
assert.deepEqual(first, { search: createSearchState(), sort: '', introStep: 0 });
first.search.q = 'test';
first.sort = 'az';
first.introStep = 2;
assert.equal(second.search.q, '', 'UI state instances must not share nested search state');
assert.equal(second.sort, '');
assert.equal(second.introStep, 0);

console.log('UI state tests passed');

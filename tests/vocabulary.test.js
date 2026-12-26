'use strict';
const assert = require('node:assert/strict');
global.document = {
  addEventListener() {},
  querySelector(selector) { return global.elements?.[selector] || null; }
};
(async () => {
  const { initVocabulary } = await import('../src/learning/vocabulary.js');
  const data = {};
  let currentView = '';
  const listValues = () => Object.keys(data).filter(k => k.startsWith('L_')).map(k => data[k]);
  global.elements = {
    '#vocab-sentence': { value: 'She was reluctant to accept the offer.' },
    '#vocab-usage-confirm': { checked: true },
    '#vocab-lookup-input': { value: '' },
    '#vocab-search': { value: '' }
  };
  const api = initVocabulary({
    get: key => data[key],
    put: (key, value) => { data[key] = value; },
    lists: listValues,
    getL: id => data['L_'+id],
    info: () => null,
    say() {},
    sched(word, ok) { word.due = Date.now() + (ok ? 86400000 : 0); },
    esc: value => String(value).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
    toast() {},
    setView: value => { currentView = value; },
    render() {}
  });
  assert.match(api.views.vocabdiscover(), /WORD DISCOVERY/);
  assert.match(api.views.vocabreading(), /VOCABULARY IN CONTEXT/);
  api.actions.vocabreading();
  assert.equal(currentView, 'vocabreading', 'the learning dashboard action opens contextual reading');
  assert.match(api.views.vocabreading(), /A new project at work/);
  api.actions['vocab-open']('reluctant');
  assert.match(api.views.worddetail(), /reluctant/);
  api.actions['vocab-add']('reluctant');
  let word = listValues()[0].words[0];
  assert.equal(word.t, 'reluctant');
  assert.equal(word.tr, 'بی‌میل، مردد');
  api.actions['vocab-open']('reluctant');
  assert.match(api.views.worddetail(), /بی‌میل، مردد/, 'saved translations remain visible in word profiles');
  api.actions['vocab-recall']('reluctant');
  api.actions['vocab-reveal']();
  assert.match(api.views.vocabrecall(), /Again/);
  api.actions['vocab-rate']('good');
  word = listValues()[0].words[0];
  assert.equal(word.mastery.recall, true);
  api.actions['vocab-sentence']('reluctant');
  api.actions['vocab-sentence-save']();
  api.actions['vocab-usage-submit']();
  word = listValues()[0].words[0];
  assert.equal(word.mastery.usage, true);
  assert.equal(word.mastery.mastered, true);
  assert.equal(word.lastSentence, 'She was reluctant to accept the offer.');
  assert.equal(currentView, 'worddetail');
  console.log('Vocabulary learning tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });

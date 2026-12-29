'use strict';
const assert = require('node:assert/strict');
global.document = {
  addEventListener() {},
  querySelector(selector) { return global.elements?.[selector] || null; }
};
(async () => {
  const { initVocabulary } = await import('../src/learning/vocabulary.js');
  const data = {};
  const ratings = [];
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
    sched(word, ok, now = Date.now(), fast = false) { ratings.push({ok, fast}); word.due = now + (ok ? (fast ? 48 : 24) * 3600000 : 0); },
    esc: value => String(value).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
    toast() {},
    setView: value => { currentView = value; },
    render() {},
    async dictionaryLookup(term) {
      if(term!=='thoughtful')return null;
      return {
        word:'thoughtful',
        definitions:[{partOfSpeech:'adjective',definition:'Showing careful consideration for the needs of others.',examples:[{text:'That was a thoughtful gesture.'}]}],
        pronunciations:[{ipa:'/ˈθɔːt.fəl/'}],
        relations:{synonyms:['considerate'],antonyms:['thoughtless'],derived:['thoughtfully']},
        etymologies:[{text:'From thought + -ful.'}],
        sourceUrls:['https://en.wiktionary.org/wiki/thoughtful'],
        translations:{fa:[{translation:'با ملاحظه'}]}
      };
    }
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
  api.actions['vocab-recall']('consistent');
  api.actions['vocab-reveal']();
  api.actions['vocab-rate']('hard');
  let hardWord = listValues()[0].words.find(item => item.t === 'consistent');
  assert.equal(hardWord.mastery.recall, true, 'Hard is a successful but difficult recall');
  assert.equal(hardWord.miss || 0, 0, 'Hard does not count as a failed recall');
  assert.ok(hardWord.due > Date.now() && hardWord.due < Date.now() + 86400000, 'Hard schedules an earlier review than Good');
  assert.deepEqual(ratings.at(-1), {ok:true, fast:false});
  api.actions['vocab-recall']('consistent');
  api.actions['vocab-reveal']();
  api.actions['vocab-rate']('again');
  hardWord = listValues()[0].words.find(item => item.t === 'consistent');
  assert.equal(hardWord.mastery.recall, false, 'Again does not pass recall');
  assert.equal(hardWord.miss, 1, 'Again increments the failed-recall counter');
  assert.equal(hardWord.due <= Date.now(), true, 'Again makes the word due immediately');
  assert.deepEqual(ratings.at(-1), {ok:false, fast:false});
  api.actions['vocab-recall']('approach');
  api.actions['vocab-reveal']();
  api.actions['vocab-rate']('easy');
  const easyWord = listValues()[0].words.find(item => item.t === 'approach');
  assert.equal(easyWord.mastery.recall, true);
  assert.deepEqual(ratings.at(-1), {ok:true, fast:true}, 'Easy uses the scheduler fast interval');
  await api.actions.vocabLookup('thoughtful');
  api.actions['vocab-add']('thoughtful');
  const savedLookup = listValues()[0].words.find(item => item.t === 'thoughtful');
  assert.equal(savedLookup.definition, 'Showing careful consideration for the needs of others.', 'dictionary definitions are persisted with saved words');
  const reloadedApi = initVocabulary({get:key=>data[key],put:(key,value)=>{data[key]=value;},lists:listValues,getL:id=>data['L_'+id],info:()=>null,say(){},sched(word,ok,now=Date.now(),fast=false){word.due=now+(ok?(fast?48:24)*3600000:0);},esc:value=>String(value).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c])),toast(){},setView:value=>{currentView=value;},render(){}});
  reloadedApi.actions['vocab-open']('thoughtful');
  assert.match(reloadedApi.views.worddetail(), /Showing careful consideration/, 'saved dictionary definitions remain available after reinitialising the learning module');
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

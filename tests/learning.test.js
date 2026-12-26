'use strict';
const assert = require('node:assert/strict');

global.document = { addEventListener() {} };
(async () => {
  const { initLearning } = await import('../src/learning/learning.js');
  const words = [
    { t: 'apple', tr: 'سیب', miss: 0, box: 1, s: 3, l: Date.now() - 864e5, due: 0 },
    { t: 'because', tr: 'زیرا', miss: 3, pend: true, box: 1, s: 3, l: Date.now() - 864e5, due: 0 },
    { t: 'window', tr: 'پنجره', miss: 1, box: 2, due: Date.now() + 864e5 },
    { t: 'memory', tr: 'حافظه', miss: 0, box: 3, s: 10, l: Date.now() - 30 * 864e5, due: Date.now() + 864e5 }
  ];
  const data = {};
  const calls = { begin: null, puts: [] };
  const list = { id: 'list-1', name: 'Core', words };
  const api = initLearning({
    get: key => data[key],
    put: (key, value) => { data[key] = value; calls.puts.push([key, value]); },
    lists: () => [list],
    getL: id => id === list.id ? list : null,
    sessions: () => [{ d: Date.now(), score: 8, total: 10 }],
    begin: (...args) => { calls.begin = args; },
    info: () => ({ d: 'sample definition' }),
    say() {}, tts() {}, sched(word, ok) { word.due = Date.now() + (ok ? 864e5 : 0); },
    retrievability: (elapsed, stability) => Math.pow(1 + elapsed / stability, -0.5),
    esc: value => String(value).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
    U: value => String(value), tr: value => value, toast() {}, lang: () => 'fa',
    render() {}, setView() {}
  });

  const dashboard = api.views.learning();
  assert.match(dashboard, /یادگیری هوشمند زبان/);
  assert.match(dashboard, /واژه‌های دشوار/);
  assert.match(dashboard, /برنامه‌ی امروز/);
  api.actions.learnreview();
  assert.ok(calls.begin, 'review action starts the app quiz flow');
  assert.equal(calls.begin[0], '*');
  assert.equal(calls.begin[5], 'review');
  assert.ok(calls.begin[1].includes('apple'));
  assert.ok(!calls.begin[1].includes('because'), 'repeated-error words are reserved for the hard queue');
  assert.ok(!calls.begin[1].includes('window'), 'future-due words are not included');
  assert.equal(calls.begin[4].apple, list.id, 'multi-list review maps each word to its source list');
  api.actions.learnhard();
  assert.ok(calls.begin[1].includes('because'), 'repeated-error words are isolated in the hard queue');

  api.actions.learnpractice();
  assert.match(api.views.learnpractice(), /learning-options/);
  api.actions.learnchoice('0');
  assert.ok(Object.keys(data).some(key => key.startsWith('S_') && key.includes('_practice_')), 'practice results are included in session analytics');

  api.actions.learnforgotten();
  assert.ok(calls.begin[1].includes('memory'), 'low-retrievability words are prioritized for forgetting-risk review');
  assert.equal(calls.begin[5], 'review');

  const previousRandom = Math.random;
  Math.random = () => 0;
  global.window = { SpeechRecognition: class {
    start() { this.onresult({ results: [[{ transcript: 'apple', confidence: 0.99 }]] }); this.onend?.(); }
    abort() {}
    stop() {}
  }};
  api.actions.learnpron();
  api.actions.learnlisten();
  assert.ok(Object.keys(data).some(key => key.includes('_speaking_')), 'speaking attempts are included in global daily analytics');
  assert.equal(Object.values(data).find(value => value && typeof value === 'object' && 'reviewed' in value)?.reviewed, 2,
    'speaking activity increments the daily learning counter');
  delete global.window;
  Math.random = previousRandom;

  api.actions.learnGoal('20');
  assert.equal(data.LEARN_META.goal, 20);
  api.actions.learnGoal('999');
  assert.equal(data.LEARN_META.goal, 20, 'unsupported daily goals are ignored');

  console.log('Adaptive learning module tests passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

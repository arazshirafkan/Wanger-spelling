'use strict';
const assert = require('node:assert/strict');
(async () => {
  const { buildLearningQueues, buildUniqueChoices, fisherYates, normalizeSpeechTranscript, evaluateSpeechTranscript } = await import('../src/domain/learning-queues.js');
  const now = 2_000_000_000_000;
  const words = [
    {t:'new',tr:'نو',box:0,due:0},
    {t:'due',tr:'سررسید',box:1,l:now-864e5,s:3,due:now-100},
    {t:'future',tr:'آینده',box:2,l:now-864e5,s:4,due:now+864e5},
    {t:'hard',tr:'سخت',box:1,l:now-864e5,s:3,due:now+864e5,miss:3,pend:true},
    {t:'legacy-hard',tr:'قدیمی',box:0,due:0,miss:2,pend:true},
    {t:'forgotten',tr:'فراموش',box:2,l:now-60*864e5,s:2,due:0,miss:2,pend:true},
    {t:'due',tr:'تکراری',box:1,l:now-864e5,s:3,due:now-100}
  ];
  const q = buildLearningQueues(words, now, (elapsed, stability) => Math.pow(1 + elapsed / stability, -.5));
  assert.deepEqual(q.fresh.map(x=>x.t), ['new']);
  assert.deepEqual(q.due.map(x=>x.t), ['due']);
  assert.ok(!q.due.some(x=>q.hard.includes(x)||q.forgotten.includes(x)), 'due, hard and forgotten queues must be disjoint');
  assert.deepEqual(q.hard.map(x=>x.t), ['hard','legacy-hard']);
  assert.deepEqual(q.forgotten.map(x=>x.t), ['forgotten']);
  assert.ok(!q.due.some(x=>q.fresh.includes(x)));
  assert.equal(q.all.length, 6);
  const choices = buildUniqueChoices({t:'apple'}, [{t:'APPLE'}, {t:'pear'}, {t:'pear'}, {t:'plum'}, {t:'lime'}], 4, () => .5);
  assert.ok(choices.some(x=>x.t==='apple'), 'the target must remain among the choices');
  assert.equal(new Set(choices.map(x=>x.t.toLowerCase())).size, choices.length);
  assert.equal(choices.length, 4);
  const tiny = buildUniqueChoices({t:'apple'}, [{t:'pear'}, {t:'pear'}], 4);
  assert.equal(tiny.length, 2);
  assert.ok(tiny.some(x=>x.t==='apple'));
  assert.ok(tiny.some(x=>x.t==='pear'));
  const semantic = buildUniqueChoices({t:'cat',tr:'animal'}, [
    {t:'cat',tr:'animal'},{t:'feline',tr:'animal'},{t:'dog',tr:'animal'},
    {t:'pet',tr:'companion'},{t:'apple',tr:'fruit'}
  ], 4, () => 0, word => word.tr);
  assert.equal(new Set(semantic.map(x=>x.tr)).size, semantic.length, 'meaning-based distractors must not repeat meanings');
  assert.ok(semantic.some(x=>x.t==='cat'));
  assert.deepEqual(fisherYates([1,2,3,4], () => 0), [2,3,4,1]);
  assert.equal(normalizeSpeechTranscript('  Don’t, STOP!  '), "don't stop");
  assert.deepEqual(evaluateSpeechTranscript('colour', ['color', 'colour']), {exact:true,similarity:1,heard:'colour'});
  const near = evaluateSpeechTranscript('colour', ['colur']);
  assert.equal(near.exact, false);
  assert.ok(near.similarity >= 0.75);
  console.log('Learning queue helper tests passed');
})().catch(error => { console.error(error); process.exitCode = 1; });

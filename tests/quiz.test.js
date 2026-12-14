'use strict';

const assert = require('node:assert/strict');

(async () => {
  const {
    normalizeQuizAnswer,
    isQuizAnswerCorrect,
    makeMissingPattern,
    scrambleWord
  } = await import('../src/domain/quiz.js');

  assert.equal(normalizeQuizAnswer('  GOOD,  MORNING! ', 'good morning'), 'good morning');
  assert.equal(normalizeQuizAnswer("DON'T", "don't"), "don't");
  assert.equal(isQuizAnswerCorrect('Good, morning!', 'good morning'), true);
  assert.equal(isQuizAnswerCorrect('colour', 'colour'), true);
  assert.equal(isQuizAnswerCorrect('Colour', 'colour', true), false);
  assert.equal(isQuizAnswerCorrect('colour!', 'colour', true), false);
  assert.equal(makeMissingPattern('apple'), '_ _ p l _');
  assert.equal(makeMissingPattern('A1-b'), '_ 1 - b');
  const scrambledWord = scrambleWord('word', () => 0);
  const scrambledTest = scrambleWord('test', () => 0.99);
  assert.equal([...scrambledWord].sort().join(''), 'dorw');
  assert.equal([...scrambledTest].sort().join(''), 'estt');
  assert.equal(scrambledWord.length, 4);
  assert.equal(scrambledTest.length, 4);
  console.log('Quiz domain tests passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

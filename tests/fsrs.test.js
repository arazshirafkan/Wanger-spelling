'use strict';

const assert = require('node:assert/strict');

(async () => {
  const {
    FW,
    FF,
    initialDifficulty,
    retrievability,
    intervalFor,
    fsrs
  } = await import('../src/domain/fsrs.js');

  const DAY = 864e5;

  assert.equal(FW.length, 17, 'FSRS-4.5 must retain all 17 default weights');
  assert.equal(FF, 19 / 81);
  assert.equal(initialDifficulty(3), 5.1618);
  assert.ok(Math.abs(retrievability(10, 10) - 0.9) < 1e-9,
    'retrievability at elapsed time equal to stability is 0.9');
  assert.ok(Math.abs(intervalFor(10, 0.9) - 10) < 1e-9,
    'retention 0.9 produces an interval equal to stability');

  const first = {};
  fsrs(first, true, 0);
  assert.ok(first.iv >= 3 && first.iv <= 5, 'first successful review gets a short initial interval');
  assert.equal(first.l, 0);
  assert.equal(first.due, first.iv * DAY);
  const initialStability = first.s;

  fsrs(first, true, first.due);
  assert.ok(first.s > initialStability, 'successful review increases stability');

  const lapse = {};
  fsrs(lapse, true, 0);
  const priorStability = lapse.s;
  fsrs(lapse, false, 5 * DAY);
  assert.ok(lapse.s < priorStability, 'a lapse reduces stability');
  assert.equal(lapse.iv, 0, 'a lapse schedules immediate review');
  assert.equal(lapse.due, 5 * DAY);

  const fast = {};
  fsrs(fast, true, 0, true);
  assert.equal(fast.s, FW[3], 'fast correct answer uses grade 4 initial stability');

  const customRetention = {};
  fsrs(customRetention, true, 0, false, 0.8);
  assert.equal(customRetention.iv, Math.min(365, Math.max(1, Math.round(intervalFor(customRetention.s, 0.8)))),
    'custom retention is applied when calculating the interval');

  console.log('FSRS module tests passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

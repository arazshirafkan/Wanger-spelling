'use strict';

const assert = require('node:assert/strict');

(async () => {
  const stats = await import('../src/domain/statistics.js');
  const { calculateStreak, calculateXp, calculateLevel, countTodayWords,
    buildDailyStats, buildWeeklyStats, buildActivityCounts, countSessionKinds,
    getAchievements, collectSlowWords, collectHardWords, summarizeListSessions,
    buildFamilyLeaderboard } = stats;
  const dayMs = 86400000;
  const now = Date.UTC(2026, 11, 14, 12);
  const day = value => new Date(value).toISOString().slice(0, 10);
  const session = (daysAgo, score, total, extra = {}) => ({
    d: now - daysAgo * dayMs, score, total, ...extra
  });
  const sessions = [
    session(0, 5, 5, { kinds: ['listen', 'listen'], listId: 'a' }),
    session(1, 3, 5, { kinds: ['meaning'], listId: 'a' }),
    session(3, 2, 4, { kinds: ['listen'], listId: 'b' }),
    session(8, 1, 2, { listId: 'a' })
  ];

  assert.equal(calculateStreak(sessions, now, day), 2);
  assert.equal(calculateXp(sessions), 133);
  assert.equal(calculateLevel(200), 3);
  assert.equal(countTodayWords(sessions, now, day), 5);
  assert.deepEqual(buildDailyStats(sessions, now, day).slice(0, 2), [
    { k: '2026-12-14', n: 1, p: 100 },
    { k: '2026-12-13', n: 1, p: 60 }
  ]);
  assert.equal(buildWeeklyStats(sessions, now)[11].t, 10);
  assert.equal(buildActivityCounts(sessions, now, day).length, 84);
  assert.equal(buildActivityCounts(sessions, now, day).at(-1).t, 5);
  assert.deepEqual(countSessionKinds(sessions), { listen: 3, meaning: 1 });
  assert.deepEqual(getAchievements(sessions, 7), [
    '🔥 ۳ روز پیاپی', '🏅 هفته‌ی کامل', '📚 ۱۰۰ کلمه', '⭐ آزمون بی‌نقص'
  ]);

  const lists = [{ id: 'a', name: 'A', words: [
    { t: 'slow', ms: 7000, miss: 3, box: 2 },
    { t: 'known', ms: 1000, miss: 0, box: 4 }
  ] }];
  assert.deepEqual(collectSlowWords(lists), [{ t: 'slow', m: 7000 }]);
  assert.deepEqual(collectHardWords(lists), [{ t: 'slow', m: 3, l: 'A' }]);
  assert.deepEqual(summarizeListSessions(sessions, lists[0], 3), {
    sessions: sessions.filter(item => item.listId === 'a'), count: 3,
    accuracy: 75, learned: 1, all: 2
  });
  assert.deepEqual(buildFamilyLeaderboard([{ id: 'a', name: 'A' }], () => sessions, now), [
    { n: 'A', x: 133, w: 10 }
  ]);
  console.log('Statistics domain tests passed');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

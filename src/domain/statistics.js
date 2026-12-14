// Pure statistics and progress calculations. No browser, storage, or DOM dependencies.
export function calculateStreak(sessions, now, day, dayMs = 864e5) {
  const days = new Set(sessions.map(session => day(session.d)));
  let count = 0;
  let time = now;
  let lastGap = -9;
  let index = 0;
  if (!days.has(day(time))) {
    time -= dayMs;
    index = 1;
  }
  for (; index < 400; index += 1, time -= dayMs) {
    if (days.has(day(time))) count += 1;
    else if (index - lastGap > 7) lastGap = index;
    else break;
  }
  return count;
}

export function calculateXp(sessions) {
  return sessions.reduce((total, session) =>
    total + session.score * 10 + (session.score === session.total && session.total >= 5 ? 20 : 0), 0);
}

export function calculateLevel(points) {
  return Math.floor(Math.sqrt(points / 50)) + 1;
}

export function countTodayWords(sessions, now, day) {
  const today = day(now);
  return sessions.filter(session => day(session.d) === today)
    .reduce((total, session) => total + session.total, 0);
}

export function buildDailyStats(sessions, now, day, dayMs = 864e5, days = 7) {
  return Array.from({ length: days }, (_, index) => {
    const key = day(now - index * dayMs);
    const matching = sessions.filter(session => day(session.d) === key);
    const score = matching.reduce((total, session) => total + session.score, 0);
    const total = matching.reduce((sum, session) => sum + session.total, 0);
    return { k: key, n: matching.length, p: total ? Math.round(score / total * 100) : 0 };
  });
}

export function buildWeeklyStats(sessions, now, dayMs = 864e5, weeks = 12) {
  return Array.from({ length: weeks }, (_, index) => {
    const end = now - (weeks - 1 - index) * 7 * dayMs;
    const start = end - 7 * dayMs;
    const matching = sessions.filter(session => session.d > start && session.d <= end);
    const total = matching.reduce((sum, session) => sum + session.total, 0);
    const score = matching.reduce((sum, session) => sum + session.score, 0);
    return { t: total, p: total ? score / total : 0 };
  });
}

export function buildActivityCounts(sessions, now, day, dayMs = 864e5, days = 84) {
  return Array.from({ length: days }, (_, index) => {
    const key = day(now - (days - 1 - index) * dayMs);
    return { k: key, t: sessions.filter(session => day(session.d) === key)
      .reduce((sum, session) => sum + session.total, 0) };
  });
}

export function countSessionKinds(sessions) {
  const counts = {};
  sessions.forEach(session => (session.kinds || []).forEach(kind => {
    counts[kind] = (counts[kind] || 0) + 1;
  }));
  return counts;
}

export function getAchievements(sessions, streak) {
  const total = sessions.reduce((sum, session) => sum + session.total, 0);
  return [
    [streak >= 3, '🔥 ۳ روز پیاپی'],
    [streak >= 7, '🏅 هفته‌ی کامل'],
    [streak >= 30, '🏆 ۳۰ روز'],
    [total >= 100, '📚 ۱۰۰ کلمه'],
    [total >= 500, '🎓 ۵۰۰ کلمه'],
    [sessions.some(session => session.total >= 5 && session.score === session.total), '⭐ آزمون بی‌نقص']
  ].filter(([earned]) => earned).map(([, label]) => label);
}

export function collectSlowWords(lists, threshold = 6000) {
  const words = [];
  lists.forEach(list => list.words.forEach(word => {
    if (word.ms > threshold) words.push({ t: word.t, m: word.ms });
  }));
  return words.sort((a, b) => b.m - a.m);
}

export function collectHardWords(lists, threshold = 2) {
  const words = [];
  lists.forEach(list => list.words.forEach(word => {
    if (word.miss >= threshold) words.push({ t: word.t, m: word.miss, l: list.name });
  }));
  return words.sort((a, b) => b.m - a.m);
}

export function summarizeListSessions(sessions, list, learnedThreshold) {
  const matching = sessions.filter(session => session.listId === list.id);
  const score = matching.reduce((sum, session) => sum + session.score, 0);
  const total = matching.reduce((sum, session) => sum + session.total, 0);
  return {
    sessions: matching,
    count: matching.length,
    accuracy: total ? Math.round(score / total * 100) : null,
    learned: list.words.filter(word => word.box >= learnedThreshold).length,
    all: list.words.length
  };
}

export function buildFamilyLeaderboard(profiles, sessionsForProfile, now, dayMs = 864e5) {
  return profiles.map(profile => {
    const sessions = sessionsForProfile(profile.id);
    return {
      n: profile.name,
      x: calculateXp(sessions),
      w: sessions.filter(session => now - session.d < 7 * dayMs)
        .reduce((sum, session) => sum + session.total, 0)
    };
  }).sort((a, b) => b.w - a.w);
}

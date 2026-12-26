const normalizeAnswer = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('en')
  .replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}'\s-]/gu, ' ').replace(/\s+/g, ' ').trim();

function validateChallengeSubmission(words, answers) {
  if (!Array.isArray(words) || !Array.isArray(answers) || words.length < 1 || words.length > 20 || answers.length !== words.length) {
    return { valid: false, score: 0, total: Array.isArray(words) ? words.length : 0 };
  }
  let score = 0;
  for (let i = 0; i < words.length; i += 1) {
    if (typeof words[i] !== 'string' || !words[i].trim() || words[i].length > 120 || typeof answers[i] !== 'string' || answers[i].length > 120) {
      return { valid: false, score: 0, total: words.length };
    }
    if (normalizeAnswer(words[i]) && normalizeAnswer(words[i]) === normalizeAnswer(answers[i])) score += 1;
  }
  return { valid: true, score, total: words.length };
}

function validateUsername(value) {
  const username = String(value ?? '').trim().toLowerCase();
  return /^[a-z0-9_]{3,20}$/.test(username) ? username : null;
}

function sanitizeDisplayName(value, fallback = 'Learner') {
  const name = String(value ?? '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 24);
  return name || fallback;
}

module.exports = { normalizeAnswer, validateChallengeSubmission, validateUsername, sanitizeDisplayName };

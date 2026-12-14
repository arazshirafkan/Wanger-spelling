// Pure quiz-domain helpers. No browser, storage, or application-state dependencies.
export function normalizeQuizAnswer(value, expected) {
  const text = String(value ?? '');
  if (String(expected ?? '').includes(' ')) {
    return text.toLowerCase().replace(/[^\\w'\\s]/g, '').replace(/\\s+/g, ' ').trim();
  }
  return text.toLowerCase();
}

export function isQuizAnswerCorrect(value, expected, caseSensitive = false) {
  const actual = String(value ?? '').trim();
  const target = String(expected ?? '');
  if (caseSensitive) return actual === target;
  return normalizeQuizAnswer(actual, target) === normalizeQuizAnswer(target, target);
}

export function makeMissingPattern(word) {
  return [...String(word ?? '')]
    .map((character, index) =>
      /[a-z]/i.test(character) && (/[aeiou]/i.test(character) || index % 3 === 1)
        ? '_'
        : character
    )
    .join(' ');
}

export function scrambleWord(word, random = Math.random) {
  const original = String(word ?? '');
  let scrambled = original;
  for (let attempt = 0; attempt < 9 && scrambled === original; attempt += 1) {
    scrambled = [...original].sort(() => random() - 0.5).join('');
  }
  return scrambled;
}

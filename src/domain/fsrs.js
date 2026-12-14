// FSRS-4.5 (default weights, not personalised); retention 0.9 gives interval = stability.
const FSRS_DAY = 864e5;

export const FW = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
export const FF = 19 / 81;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const initialDifficulty = grade => clamp(FW[4] - FW[5] * (grade - 3), 1, 10);
export const retrievability = (elapsedDays, stability) => Math.pow(1 + FF * elapsedDays / stability, -0.5);
export const intervalFor = (stability, retention) => stability / FF * (Math.pow(retention, -2) - 1);

export function fsrs(card, correct, now = Date.now(), fast = false, retention = 0.9) {
  const grade = correct ? (fast ? 4 : 3) : 1;

  if (!card.s) {
    card.s = FW[grade - 1];
    card.d = initialDifficulty(grade);
  } else {
    const elapsedDays = Math.max(0, (now - (card.l ?? now)) / FSRS_DAY);
    const recall = retrievability(elapsedDays, card.s);
    const difficulty = card.d;

    card.d = clamp(
      FW[7] * initialDifficulty(3) + (1 - FW[7]) * (difficulty - FW[6] * (grade - 3)),
      1,
      10
    );

    card.s = grade > 1
      ? card.s * (
          1
          + Math.exp(FW[8]) * (11 - difficulty) * Math.pow(card.s, -FW[9])
          * (Math.exp((1 - recall) * FW[10]) - 1)
          * (grade === 4 ? FW[16] : 1)
        )
      : Math.min(
          card.s,
          FW[11] * Math.pow(difficulty, -FW[12])
          * (Math.pow(card.s + 1, FW[13]) - 1)
          * Math.exp((1 - recall) * FW[14])
        );
  }

  card.l = now;
  card.iv = grade === 1 ? 0 : clamp(Math.round(intervalFor(card.s, retention)), 1, 365);
  card.due = now + card.iv * FSRS_DAY;
}

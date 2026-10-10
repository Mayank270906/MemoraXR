/**
 * SuperMemo 2 (SM-2) Algorithm Service for Spaced Repetition
 * 
 * Quality Rating Scale (0-5):
 * 5: Perfect response, flawless recall with high confidence
 * 4: Correct response with slight hesitation
 * 3: Correct response recalled with serious difficulty
 * 2: Incorrect response, but upon seeing the answer it seemed easy to remember
 * 1: Incorrect response, familiar with the concept
 * 0: Complete blackout, total memory failure
 */

/**
 * Calculates updated SM-2 parameters after a review response.
 * 
 * @param {Object} params
 * @param {number} params.quality - Rating from 0 to 5
 * @param {number} [params.repetitions=0] - Current repetition count
 * @param {number} [params.easeFactor=2.5] - Current ease factor (min 1.3)
 * @param {number} [params.interval=0] - Current interval in days
 * @returns {Object} { repetitions, easeFactor, interval, nextReviewDate, isMastered }
 */
function calculateSM2({ quality, repetitions = 0, easeFactor = 2.5, interval = 0 }) {
  // Validate quality bounds
  const q = Math.max(0, Math.min(5, Math.round(Number(quality) || 0)));
  let ef = Number(easeFactor) || 2.5;
  let reps = Number(repetitions) || 0;
  let nextInterval = Number(interval) || 0;

  if (q >= 3) {
    // Successful recall
    if (reps === 0) {
      nextInterval = 1;
    } else if (reps === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.round(nextInterval * ef);
    }
    reps += 1;
  } else {
    // Failed recall: reset repetitions count and restart interval
    reps = 0;
    nextInterval = 1;
  }

  // Update Ease Factor: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  
  // Ease Factor lower bound is 1.3
  if (ef < 1.3) {
    ef = 1.3;
  }
  
  // Keep EF within reasonable decimal precision
  ef = Math.round(ef * 1000) / 1000;

  // Calculate next review timestamp
  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + nextInterval);

  return {
    repetitions: reps,
    easeFactor: ef,
    interval: nextInterval,
    nextReviewDate: nextReviewDate.toISOString(),
    isMastered: reps >= 4 && ef >= 2.0
  };
}

module.exports = {
  calculateSM2
};

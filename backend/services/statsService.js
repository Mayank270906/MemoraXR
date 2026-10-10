/**
 * MemoraXR Live Telemetry & Streak Calculation Engine
 * 
 * Computes 100% genuine statistics for each user account without hardcoded mocks:
 *  - Real consecutive active recall streak (in days)
 *  - Real mastery count (only awarded when scoring 100% on that topic's test)
 *  - Real due review queue based on SM-2 timestamps
 *  - Real retention rate based on review quality logs
 */

const mockStore = require("./mockStore");

/**
 * Calculates genuine streak and telemetry for a user.
 * @param {string} userId 
 */
function calculateUserTelemetry(userId) {
  if (!mockStore.reviews) mockStore.reviews = [];
  if (!mockStore.concepts) mockStore.concepts = [];
  if (!mockStore.quizSubmissions) mockStore.quizSubmissions = [];
  if (!mockStore.testSubmissions) mockStore.testSubmissions = [];
  if (!mockStore.flashcards) mockStore.flashcards = [];

  const userReviews = mockStore.reviews.filter(r => r.userId === userId);
  const userConcepts = mockStore.concepts.filter(c => c.userId === userId);
  const userFlashcards = mockStore.flashcards.filter(f => f.userId === userId);

  // ───────────────────────────────────────────────────────────────────────────
  // 1. REAL CONSECUTIVE DAY STREAK
  // ───────────────────────────────────────────────────────────────────────────
  // Extract all unique calendar dates (YYYY-MM-DD) on which user did any review or test
  const activeDates = new Set();

  userReviews.forEach(r => {
    if (r.reviewedAt) {
      activeDates.add(new Date(r.reviewedAt).toISOString().split("T")[0]);
    }
  });

  (mockStore.quizSubmissions.filter(s => s.userId === userId)).forEach(s => {
    if (s.submittedAt) {
      activeDates.add(new Date(s.submittedAt).toISOString().split("T")[0]);
    }
  });

  (mockStore.testSubmissions.filter(s => s.userId === userId)).forEach(s => {
    if (s.submittedAt) {
      activeDates.add(new Date(s.submittedAt).toISOString().split("T")[0]);
    }
  });

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];

  let streak = 0;
  let checkCursor = new Date(now);

  if (activeDates.has(todayStr)) {
    // User reviewed today: count today + consecutive days backwards
    while (true) {
      const dStr = checkCursor.toISOString().split("T")[0];
      if (activeDates.has(dStr)) {
        streak++;
        checkCursor.setDate(checkCursor.getDate() - 1);
      } else {
        break;
      }
    }
  } else if (activeDates.has(yesterdayStr)) {
    // User reviewed yesterday: streak is alive, count backwards from yesterday
    checkCursor = new Date(yesterday);
    while (true) {
      const dStr = checkCursor.toISOString().split("T")[0];
      if (activeDates.has(dStr)) {
        streak++;
        checkCursor.setDate(checkCursor.getDate() - 1);
      } else {
        break;
      }
    }
  } else {
    // Gap of 2 or more days: streak is 0
    streak = 0;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // 2. CONCEPTS MASTERED (100% Score Requirement)
  // "If someone can score 100% on a topics test then only we will consider that topic mastered."
  // ───────────────────────────────────────────────────────────────────────────
  const masteredConceptIds = new Set();

  // Check 100% test submissions
  mockStore.testSubmissions
    .filter(s => s.userId === userId && Number(s.score) === 100)
    .forEach(s => {
      if (s.conceptId) masteredConceptIds.add(s.conceptId);
      else if (s.testId) masteredConceptIds.add(s.testId);
    });

  // Check 100% quiz submissions
  mockStore.quizSubmissions
    .filter(s => s.userId === userId && Number(s.score) === 100)
    .forEach(s => {
      if (s.conceptId) masteredConceptIds.add(s.conceptId);
      else if (s.quizId) masteredConceptIds.add(s.quizId);
    });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. REVIEWS DUE TODAY (SM-2 nextReviewDate <= now)
  // ───────────────────────────────────────────────────────────────────────────
  const nowIso = new Date().toISOString();
  const dueConcepts = userConcepts.filter(c => {
    if (!c.sm2 || !c.sm2.nextReviewDate) return true;
    return c.sm2.nextReviewDate <= nowIso;
  });

  const dueFlashcards = userFlashcards.filter(f => {
    if (!f.sm2 || !f.sm2.nextReviewDate) return true;
    return f.sm2.nextReviewDate <= nowIso;
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. RETENTION RATE (% of reviews rated Quality >= 3)
  // ───────────────────────────────────────────────────────────────────────────
  const totalReviews = userReviews.length;
  const successfulReviews = userReviews.filter(r => Number(r.quality) >= 3).length;
  const retentionRate = totalReviews > 0
    ? Math.round((successfulReviews / totalReviews) * 1000) / 10
    : 100.0;

  return {
    streak,
    currentStreak: streak,
    streakLabel: `${streak} ${streak === 1 ? 'Day' : 'Days'}`,
    masteredCount: masteredConceptIds.size,
    conceptsMastered: masteredConceptIds.size,
    totalConcepts: userConcepts.length,
    masteredPercentage: userConcepts.length > 0 ? Math.round((masteredConceptIds.size / userConcepts.length) * 100) : 0,
    dueReviewsCount: dueConcepts.length + dueFlashcards.length,
    dueConceptsCount: dueConcepts.length,
    dueFlashcardsCount: dueFlashcards.length,
    retentionRate,
    totalReviews,
    activeDaysCount: activeDates.size
  };
}

module.exports = {
  calculateUserTelemetry
};

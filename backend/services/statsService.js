/**
 * MemoraXR Live Telemetry, Streak, XP Points & Rankings Engine
 */

const mockStore = require("./mockStore");

const XP_VALUES = {
  flashcard_review: 5,
  concept_review: 10,
  feynman_pass: 25,
  elaboration_drill: 15,
  interleaved_session: 20,
  test_mastery_100: 50,
  note_import: 15,
  bundle_publish_global: 20
};

function awardXp(userId, action, customPoints = null, metadata = {}) {
  if (!Array.isArray(mockStore.xpEvents)) mockStore.xpEvents = [];
  const points = typeof customPoints === "number" ? customPoints : (XP_VALUES[action] || 10);
  const event = {
    id: `xp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: userId || "user_001",
    action,
    points,
    metadata,
    createdAt: new Date().toISOString()
  };
  mockStore.xpEvents.push(event);
  if (mockStore.saveToFile) mockStore.saveToFile();
  return event;
}

function calculateUserTelemetry(userId) {
  if (!mockStore.reviews) mockStore.reviews = [];
  if (!mockStore.concepts) mockStore.concepts = [];
  if (!mockStore.quizSubmissions) mockStore.quizSubmissions = [];
  if (!mockStore.testSubmissions) mockStore.testSubmissions = [];
  if (!mockStore.flashcards) mockStore.flashcards = [];
  if (!mockStore.feynmanSessions) mockStore.feynmanSessions = [];
  if (!mockStore.xpEvents) mockStore.xpEvents = [];

  const userReviews = mockStore.reviews.filter(r => r.userId === userId);
  const userConcepts = mockStore.concepts.filter(c => c.userId === userId);
  const userFlashcards = mockStore.flashcards.filter(f => f.userId === userId);
  const userFeynman = mockStore.feynmanSessions.filter(s => s.userId === userId);

  // 1. Consecutive Day Streak (100% genuine activity dates)
  const activeDates = new Set();
  userReviews.forEach(r => { if (r.reviewedAt) activeDates.add(new Date(r.reviewedAt).toISOString().split("T")[0]); });
  mockStore.quizSubmissions.filter(s => s.userId === userId).forEach(s => { if (s.submittedAt) activeDates.add(new Date(s.submittedAt).toISOString().split("T")[0]); });
  mockStore.testSubmissions.filter(s => s.userId === userId).forEach(s => { if (s.submittedAt) activeDates.add(new Date(s.submittedAt).toISOString().split("T")[0]); });
  userFeynman.forEach(s => { if (s.createdAt) activeDates.add(new Date(s.createdAt).toISOString().split("T")[0]); });
  mockStore.xpEvents.filter(e => e.userId === userId).forEach(e => { if (e.createdAt) activeDates.add(new Date(e.createdAt).toISOString().split("T")[0]); });

  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];

  let streak = 0;
  let checkCursor = new Date(now);
  if (activeDates.has(todayStr)) {
    while (activeDates.has(checkCursor.toISOString().split("T")[0])) {
      streak++;
      checkCursor.setDate(checkCursor.getDate() - 1);
    }
  } else if (activeDates.has(yesterdayStr)) {
    checkCursor = new Date(yesterday);
    while (activeDates.has(checkCursor.toISOString().split("T")[0])) {
      streak++;
      checkCursor.setDate(checkCursor.getDate() - 1);
    }
  }

  // 2. Concepts Mastered (100% Score Requirement)
  const masteredConceptIds = new Set();
  mockStore.testSubmissions
    .filter(s => s.userId === userId && Number(s.score) === 100)
    .forEach(s => {
      if (s.conceptId) masteredConceptIds.add(s.conceptId);
      else if (s.testId) masteredConceptIds.add(s.testId);
    });
  mockStore.quizSubmissions
    .filter(s => s.userId === userId && Number(s.score) === 100)
    .forEach(s => {
      if (s.conceptId) masteredConceptIds.add(s.conceptId);
      else if (s.quizId) masteredConceptIds.add(s.quizId);
    });

  // 3. Reviews Due Today
  const nowIso = new Date().toISOString();
  const dueConcepts = userConcepts.filter(c => !c.sm2 || !c.sm2.nextReviewDate || c.sm2.nextReviewDate <= nowIso);
  const dueFlashcards = userFlashcards.filter(f => !f.sm2 || !f.sm2.nextReviewDate || f.sm2.nextReviewDate <= nowIso);

  // 4. Retention Rate
  const totalReviews = userReviews.length;
  const successfulReviews = userReviews.filter(r => Number(r.quality) >= 3).length;
  const retentionRate = totalReviews > 0 ? Math.round((successfulReviews / totalReviews) * 1000) / 10 : 0;

  // 5. Points (XP) & Rank Score — strictly earned from real activity
  const eventXp = mockStore.xpEvents
    .filter(e => e.userId === userId)
    .reduce((sum, e) => sum + (Number(e.points) || 0), 0);
  const historicalReviewXp = totalReviews * XP_VALUES.flashcard_review;
  const masteryXp = masteredConceptIds.size * XP_VALUES.test_mastery_100;
  const xpPoints = historicalReviewXp + masteryXp + eventXp;

  // Composite rank score weights consistent daily streaks + earned XP
  const rankScore = xpPoints + (streak * 50);
  const level = Math.floor(xpPoints / 250) + 1;

  return {
    streak,
    currentStreak: streak,
    streakLabel: `${streak} ${streak === 1 ? "Day" : "Days"}`,
    masteredCount: masteredConceptIds.size,
    conceptsMastered: masteredConceptIds.size,
    totalConcepts: userConcepts.length,
    masteredPercentage: userConcepts.length > 0 ? Math.round((masteredConceptIds.size / userConcepts.length) * 100) : 0,
    dueReviewsCount: dueConcepts.length + dueFlashcards.length,
    dueConceptsCount: dueConcepts.length,
    dueFlashcardsCount: dueFlashcards.length,
    retentionRate,
    totalReviews,
    activeDaysCount: activeDates.size,
    xpPoints,
    rankScore,
    level,
    feynmanCount: userFeynman.length
  };
}

function getLeaderboard(sortBy = "composite", currentUserId = "user_001") {
  const seen = new Set();
  const users = (mockStore.users || []).filter(u => {
    if (seen.has(u.id)) return false;
    seen.add(u.id);
    return true;
  });
  const entries = users.map(u => {
    const t = calculateUserTelemetry(u.id);
    return {
      userId: u.id,
      name: u.name,
      isCurrentUser: u.id === currentUserId,
      xpPoints: t.xpPoints,
      streak: t.streak,
      streakLabel: t.streakLabel,
      rankScore: t.rankScore,
      level: t.level,
      masteredCount: t.masteredCount,
      retentionRate: t.retentionRate,
      feynmanCount: t.feynmanCount
    };
  });

  if (sortBy === "streak") {
    entries.sort((a, b) => (b.streak - a.streak) || (b.xpPoints - a.xpPoints));
  } else if (sortBy === "points") {
    entries.sort((a, b) => (b.xpPoints - a.xpPoints) || (b.streak - a.streak));
  } else {
    entries.sort((a, b) => (b.rankScore - a.rankScore) || (b.streak - a.streak));
  }

  return entries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

module.exports = {
  XP_VALUES,
  awardXp,
  calculateUserTelemetry,
  getLeaderboard
};

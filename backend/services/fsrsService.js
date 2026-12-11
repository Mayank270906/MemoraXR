/**
 * MemoraXR FSRS (Free Spaced Repetition Scheduler) Service
 * Powered by open-spaced-repetition/ts-fsrs
 */

const { fsrs, createEmptyCard, Rating, generatorParameters } = require("ts-fsrs");

const schedulerEngine = fsrs(generatorParameters({ enable_fuzz: false }));

function toFsrsCard(existingFsrs) {
  if (!existingFsrs || !existingFsrs.due) {
    return createEmptyCard(new Date());
  }
  return {
    due: new Date(existingFsrs.due),
    stability: Number(existingFsrs.stability) || 0,
    difficulty: Number(existingFsrs.difficulty) || 0,
    elapsed_days: Number(existingFsrs.elapsed_days) || 0,
    scheduled_days: Number(existingFsrs.scheduled_days) || 0,
    learning_steps: Number(existingFsrs.learning_steps) || 0,
    reps: Number(existingFsrs.reps) || 0,
    lapses: Number(existingFsrs.lapses) || 0,
    state: Number(existingFsrs.state) || 0,
    last_review: existingFsrs.last_review ? new Date(existingFsrs.last_review) : undefined
  };
}

function qualityToFsrsRating(quality) {
  const q = Number(quality);
  if (q <= 1) return Rating.Again;
  if (q === 2) return Rating.Hard;
  if (q === 3 || q === 4) return Rating.Good;
  return Rating.Easy;
}

function formatIntervalLabel(scheduledDays, dueIso) {
  const days = Number(scheduledDays) || 0;
  if (days >= 1) return `${days}d`;
  const diffMins = Math.max(1, Math.round((new Date(dueIso).getTime() - Date.now()) / 60000));
  if (diffMins < 60) return `${diffMins}m`;
  const hrs = Math.round(diffMins / 60);
  return `${hrs}h`;
}

function scheduleFSRS(existingFsrs, quality, now = new Date()) {
  const card = toFsrsCard(existingFsrs);
  const rating = qualityToFsrsRating(quality);
  const outcomes = schedulerEngine.repeat(card, now);
  const chosen = outcomes[rating];
  const nextCard = chosen.card;

  return {
    due: nextCard.due.toISOString(),
    stability: Math.round((nextCard.stability || 0) * 1000) / 1000,
    difficulty: Math.round((nextCard.difficulty || 0) * 1000) / 1000,
    elapsed_days: nextCard.elapsed_days || 0,
    scheduled_days: nextCard.scheduled_days || 0,
    learning_steps: nextCard.learning_steps || 0,
    reps: nextCard.reps || 0,
    lapses: nextCard.lapses || 0,
    state: nextCard.state || 0,
    last_review: now.toISOString(),
    interval: nextCard.scheduled_days || 0,
    nextReviewDate: nextCard.due.toISOString()
  };
}

function previewFSRSIntervals(existingFsrs, now = new Date()) {
  const card = toFsrsCard(existingFsrs);
  const outcomes = schedulerEngine.repeat(card, now);
  return {
    1: formatIntervalLabel(outcomes[Rating.Again].card.scheduled_days, outcomes[Rating.Again].card.due),
    2: formatIntervalLabel(outcomes[Rating.Hard].card.scheduled_days, outcomes[Rating.Hard].card.due),
    3: formatIntervalLabel(outcomes[Rating.Good].card.scheduled_days, outcomes[Rating.Good].card.due),
    4: formatIntervalLabel(outcomes[Rating.Good].card.scheduled_days, outcomes[Rating.Good].card.due),
    5: formatIntervalLabel(outcomes[Rating.Easy].card.scheduled_days, outcomes[Rating.Easy].card.due)
  };
}

module.exports = {
  scheduleFSRS,
  previewFSRSIntervals,
  formatIntervalLabel
};

/**
 * MemoraXR Bayesian Knowledge Tracing (BKT) Mastery Engine
 * Adapted from intelligent tutoring systems (OATutor / Adaptive Knowledge Graph)
 *
 * Strictly penalizes misconceptions/wrong responses (never rewards errors)
 * and advances P(L) on verified correct/passing performance.
 */

const DEFAULT_PARAMS = {
  pInit: 0.25,
  pTransit: 0.22,
  pGuess: 0.25,
  pSlip: 0.10
};

function updateBKT(priorMasteryProb, isCorrect, weight = 1.0, params = DEFAULT_PARAMS) {
  const pL = Math.max(0.02, Math.min(0.98, Number(priorMasteryProb) || params.pInit));
  const { pTransit, pGuess, pSlip } = params;

  if (isCorrect) {
    const num = pL * (1 - pSlip);
    const den = num + (1 - pL) * pGuess;
    const posterior = den > 0 ? num / den : pL;
    const effectiveTransit = Math.min(0.55, pTransit * weight);
    const nextPL = posterior + (1 - posterior) * effectiveTransit;
    const clamped = Math.max(0.02, Math.min(0.99, Math.round(nextPL * 1000) / 1000));
    return {
      bktProbability: clamped,
      masteryScore: Math.round(clamped * 100)
    };
  }

  // Wrong answer / failed Feynman / detected factual fault: strictly lower mastery
  const num = pL * pSlip;
  const den = num + (1 - pL) * (1 - pGuess);
  const posterior = den > 0 ? num / den : pL * 0.5;
  const penalized = Math.min(pL - 0.06 * Math.max(0.5, weight), (posterior * 0.65) + (pL * 0.35));
  const clamped = Math.max(0.02, Math.min(0.95, Math.round(penalized * 1000) / 1000));
  return {
    bktProbability: clamped,
    masteryScore: Math.round(clamped * 100)
  };
}

module.exports = {
  DEFAULT_PARAMS,
  updateBKT
};

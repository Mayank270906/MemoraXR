/**
 * MemoraXR Core Adaptive Learning Loop Engine
 *
 * Implements:
 * Input -> Understand -> Teach -> Practice -> Retrieve -> Diagnose -> Reinforce -> Adapt
 */

const mockStore = require("./mockStore");

function computeAdaptivePlan(userId, bundleId = null) {
  const bundles = bundleId
    ? (mockStore.palaces || []).filter(p => p.id === bundleId)
    : (mockStore.palaces || []).filter(p => p.userId === userId);

  const bundleIds = new Set(bundles.map(b => b.id));
  const nodes = (mockStore.bundleNodes || []).filter(n => bundleIds.has(n.bundleId));
  const topicNodes = nodes.filter(n => n.nodeType === "topic");
  const flashcards = (mockStore.flashcards || []).filter(f => bundleIds.has(f.palaceId) && (f.userId === userId || bundleId));
  const nowIso = new Date().toISOString();
  const dueCards = flashcards.filter(f => !f.sm2 || !f.sm2.nextReviewDate || f.sm2.nextReviewDate <= nowIso);

  const diagnoses = [];
  const recommendations = [];

  // 1. Diagnose Weak Topics & Conceptual Gaps
  const weakTopics = [...topicNodes]
    .sort((a, b) => (a.masteryScore || 0) - (b.masteryScore || 0))
    .slice(0, 5);

  weakTopics.forEach(topic => {
    const hasMisconceptions = Array.isArray(topic.misconceptions) && topic.misconceptions.length > 0;
    const needsFeynman = topic.feynmanScore === null || topic.feynmanScore < 75;
    const topicCards = flashcards.filter(f => f.topicId === topic.id || (topic.linkedConceptId && f.conceptId === topic.linkedConceptId));
    const hasDueCard = topicCards.some(c => !c.sm2 || !c.sm2.nextReviewDate || c.sm2.nextReviewDate <= nowIso);

    let chosenTechnique = "active_recall";
    let reason = "Verify recall stability.";
    if (hasMisconceptions || needsFeynman) {
      chosenTechnique = "feynman";
      reason = hasMisconceptions
        ? `Unresolved misconception: ${topic.misconceptions[0]}`
        : "No strong plain-language explanation recorded yet.";
    } else if (hasDueCard) {
      chosenTechnique = "spaced_repetition";
      reason = "SM-2 review interval is due today.";
    } else if ((topic.masteryScore || 0) < 70) {
      chosenTechnique = "deliberate_practice";
      reason = `Mastery at ${topic.masteryScore || 0}% — target weak details via elaboration & practice testing.`;
    }

    diagnoses.push({
      topicId: topic.id,
      bundleId: topic.bundleId,
      title: topic.title,
      masteryScore: topic.masteryScore || 0,
      feynmanScore: topic.feynmanScore,
      misconceptions: topic.misconceptions || [],
      recommendedTechnique: chosenTechnique,
      reason
    });
  });

  // 2. Build Ordered Adaptive Session Steps
  if (dueCards.length > 0) {
    recommendations.push({
      step: 1,
      stage: "Retrieve",
      technique: "spaced_repetition",
      title: `Review ${dueCards.length} Due Flashcard${dueCards.length > 1 ? "s" : ""}`,
      description: "Reinforce decaying memory traces at your optimal SM-2 interval.",
      targetCount: dueCards.length,
      bundleId: bundleId || dueCards[0].palaceId
    });
  }

  const feynmanTarget = diagnoses.find(d => d.recommendedTechnique === "feynman") || weakTopics[0];
  if (feynmanTarget) {
    recommendations.push({
      step: recommendations.length + 1,
      stage: "Diagnose",
      technique: "feynman",
      title: `Feynman Teach-Back: ${feynmanTarget.title}`,
      description: feynmanTarget.reason || "Explain this concept in plain language to expose hidden gaps.",
      topicId: feynmanTarget.id || feynmanTarget.topicId,
      bundleId: feynmanTarget.bundleId
    });
  }

  if (topicNodes.length >= 2) {
    recommendations.push({
      step: recommendations.length + 1,
      stage: "Reinforce",
      technique: "interleaving",
      title: "Interleaved Mixed Practice Drill",
      description: "Mix questions across multiple topics/units to strengthen discrimination and exam transfer.",
      bundleId: bundleId || topicNodes[0].bundleId
    });
  }

  const palaceBundle = bundles.find(b => b.enable3D !== false);
  if (palaceBundle) {
    recommendations.push({
      step: recommendations.length + 1,
      stage: "Encode (Optional Visual)",
      technique: "memory_palace_3d",
      title: `Spatial Recall Walk: ${palaceBundle.name}`,
      description: "Dual-code weak concepts by anchoring them to 3D loci in your Memory Palace.",
      bundleId: palaceBundle.id
    });
  }

  const avgMastery = topicNodes.length > 0
    ? Math.round(topicNodes.reduce((s, n) => s + (n.masteryScore || 0), 0) / topicNodes.length)
    : 0;

  return {
    bundleCount: bundles.length,
    topicCount: topicNodes.length,
    dueFlashcardsCount: dueCards.length,
    averageMastery: avgMastery,
    weakestTopics: diagnoses,
    nextActions: recommendations
  };
}

function buildInterleavedSession(bundleId, limit = 8) {
  const nodes = (mockStore.bundleNodes || []).filter(n => n.bundleId === bundleId && n.nodeType === "topic");
  const concepts = (mockStore.concepts || []).filter(c => c.palaceId === bundleId);
  const conceptIds = new Set(concepts.map(c => c.id));
  const nodeIds = new Set(nodes.map(n => n.id));

  const questions = (mockStore.quizQuestions || []).filter(
    q => q.palaceId === bundleId || (q.conceptId && conceptIds.has(q.conceptId)) || (q.topicId && nodeIds.has(q.topicId))
  );

  const flashcards = (mockStore.flashcards || []).filter(f => f.palaceId === bundleId);

  // Interleave across distinct topics (round-robin by topic/concept so consecutive items come from different subtopics)
  const buckets = new Map();
  questions.forEach(q => {
    const key = q.topicId || q.conceptId || "general";
    if (!buckets.has(key)) buckets.set(key, []);
    const topicNode = nodes.find(n => n.id === q.topicId || (q.conceptId && n.linkedConceptId === q.conceptId));
    const scaffoldHint = topicNode?.summary
      ? `Topic context: ${topicNode.summary}`
      : (q.explanation ? `Focus on: ${String(q.explanation).split(/[.;]/)[0]}` : "");
    buckets.get(key).push({
      itemType: "mcq",
      id: q.id,
      topicKey: key,
      prompt: q.question,
      options: q.options,
      correctAnswerIndex: q.correctAnswerIndex,
      explanation: q.explanation,
      hint: scaffoldHint
    });
  });

  flashcards.forEach(f => {
    const key = f.topicId || f.conceptId || f.id;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push({
      itemType: "recall_card",
      id: f.id,
      topicKey: key,
      prompt: f.front,
      answer: f.back,
      hint: f.hint || ""
    });
  });

  const mixed = [];
  const iterators = [...buckets.values()];
  let index = 0;
  while (mixed.length < limit && iterators.some(arr => arr.length > index)) {
    for (const bucket of iterators) {
      if (bucket[index] && mixed.length < limit) {
        mixed.push(bucket[index]);
      }
    }
    index++;
  }

  return mixed;
}

module.exports = {
  computeAdaptivePlan,
  buildInterleavedSession
};

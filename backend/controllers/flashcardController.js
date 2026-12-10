const mockStore = require("../services/mockStore");
const { calculateSM2 } = require("../services/sm2");

/**
 * Get all flashcards for the current user (with optional filters)
 */
exports.getFlashcards = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    const { palaceId, conceptId, dueOnly } = req.query;

    if (!Array.isArray(mockStore.flashcards)) {
      mockStore.flashcards = [];
    }

    let cards = mockStore.flashcards.filter(f => f.userId === userId);

    if (palaceId) {
      cards = cards.filter(f => f.palaceId === palaceId);
    }
    if (conceptId) {
      cards = cards.filter(f => f.conceptId === conceptId);
    }
    if (dueOnly === "true") {
      const nowIso = new Date().toISOString();
      cards = cards.filter(f => !f.sm2 || !f.sm2.nextReviewDate || f.sm2.nextReviewDate <= nowIso);
    }

    return res.json({
      success: true,
      count: cards.length,
      flashcards: cards
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Create a new user flashcard
 */
exports.createFlashcard = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { front, back, hint, palaceId, conceptId, topicId, tags } = req.body;

    if (!front || !front.trim()) {
      return res.status(400).json({ success: false, message: "Front (Question / Prompt) is required." });
    }
    if (!back || !back.trim()) {
      return res.status(400).json({ success: false, message: "Back (Answer / Explanation) is required." });
    }

    if (!Array.isArray(mockStore.flashcards)) {
      mockStore.flashcards = [];
    }

    const card = {
      id: `fc_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      userId,
      palaceId: palaceId || null,
      conceptId: conceptId || null,
      topicId: topicId || null,
      front: front.trim(),
      back: back.trim(),
      hint: hint ? hint.trim() : "",
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : []),
      sm2: {
        repetitions: 0,
        easeFactor: 2.5,
        interval: 0,
        lastReviewed: null,
        nextReviewDate: new Date().toISOString()
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    mockStore.flashcards.push(card);
    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.status(201).json({
      success: true,
      message: "Flashcard created successfully!",
      flashcard: card
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Update an existing flashcard
 */
exports.updateFlashcard = async (req, res) => {
  try {
    const userId = req.user?.id || "user_001";
    const { cardId } = req.params;
    const { front, back, hint, tags, palaceId, conceptId } = req.body;

    if (!Array.isArray(mockStore.flashcards)) mockStore.flashcards = [];
    const card = mockStore.flashcards.find(f => f.id === cardId && (f.userId === userId || userId === "user_001"));

    if (!card) {
      return res.status(404).json({ success: false, message: "Flashcard not found." });
    }

    if (front) card.front = front.trim();
    if (back) card.back = back.trim();
    if (hint !== undefined) card.hint = hint.trim();
    if (palaceId !== undefined) card.palaceId = palaceId;
    if (conceptId !== undefined) card.conceptId = conceptId;
    if (tags !== undefined) {
      card.tags = Array.isArray(tags) ? tags : tags.split(",").map(t => t.trim()).filter(Boolean);
    }
    card.updatedAt = new Date().toISOString();

    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.json({
      success: true,
      message: "Flashcard updated successfully!",
      flashcard: card
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Delete a flashcard
 */
exports.deleteFlashcard = async (req, res) => {
  try {
    const userId = req.user?.id || "user_001";
    const { cardId } = req.params;

    if (!Array.isArray(mockStore.flashcards)) mockStore.flashcards = [];
    const idx = mockStore.flashcards.findIndex(f => f.id === cardId && (f.userId === userId || userId === "user_001"));

    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Flashcard not found." });
    }

    mockStore.flashcards.splice(idx, 1);
    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.json({ success: true, message: "Flashcard deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Review a flashcard using SM-2 algorithm
 */
exports.reviewFlashcard = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { cardId } = req.params;
    const { quality } = req.body;

    if (quality === undefined || quality < 0 || quality > 5) {
      return res.status(400).json({ success: false, message: "Quality rating must be an integer between 0 and 5." });
    }

    if (!Array.isArray(mockStore.flashcards)) mockStore.flashcards = [];
    const card = mockStore.flashcards.find(f => f.id === cardId);

    if (!card) {
      return res.status(404).json({ success: false, message: "Flashcard not found." });
    }

    const currentSM2 = card.sm2 || { repetitions: 0, easeFactor: 2.5, interval: 0 };
    const sm2Result = calculateSM2({
      quality: Number(quality),
      repetitions: currentSM2.repetitions,
      easeFactor: currentSM2.easeFactor,
      interval: currentSM2.interval
    });

    card.sm2 = {
      repetitions: sm2Result.repetitions,
      easeFactor: sm2Result.easeFactor,
      interval: sm2Result.interval,
      lastReviewed: new Date().toISOString(),
      nextReviewDate: sm2Result.nextReviewDate
    };
    card.updatedAt = new Date().toISOString();

    // Log review
    if (!Array.isArray(mockStore.reviews)) mockStore.reviews = [];
    const reviewRecord = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      userId,
      flashcardId: card.id,
      conceptId: card.conceptId,
      quality: Number(quality),
      repetitions: sm2Result.repetitions,
      easeFactor: sm2Result.easeFactor,
      interval: sm2Result.interval,
      reviewedAt: new Date().toISOString()
    };
    mockStore.reviews.push(reviewRecord);

    // Sync mastery on linked topic node if present
    if (card.topicId && Array.isArray(mockStore.bundleNodes)) {
      const node = mockStore.bundleNodes.find(n => n.id === card.topicId);
      if (node) {
        const delta = Number(quality) >= 3 ? 8 : -5;
        node.masteryScore = Math.max(0, Math.min(100, (node.masteryScore || 0) + delta));
        node.updatedAt = new Date().toISOString();
      }
    }

    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.json({
      success: true,
      message: "Flashcard review recorded with SM-2!",
      sm2: sm2Result,
      flashcard: card
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

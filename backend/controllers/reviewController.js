const db = require("../config/db");
const { calculateSM2 } = require("../services/sm2");
const { calculateUserTelemetry } = require("../services/statsService");

exports.getDueReviews = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    const dueConcepts = await db.getDueReviews(userId);
    const telemetry = calculateUserTelemetry(userId);

    return res.json({
      success: true,
      count: dueConcepts.length,
      dueConcepts,
      telemetry
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.submitReview = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { conceptId, quality } = req.body;

    if (!conceptId) {
      return res.status(400).json({ success: false, message: "conceptId is required" });
    }

    if (quality === undefined || quality < 0 || quality > 5) {
      return res.status(400).json({ success: false, message: "quality rating must be an integer between 0 and 5" });
    }

    const concept = await db.getConceptById(conceptId);
    if (!concept) {
      return res.status(404).json({ success: false, message: "Concept not found" });
    }

    const currentSM2 = concept.sm2 || {
      repetitions: 0,
      easeFactor: 2.5,
      interval: 0
    };

    const sm2Result = calculateSM2({
      quality: Number(quality),
      repetitions: currentSM2.repetitions,
      easeFactor: currentSM2.easeFactor,
      interval: currentSM2.interval
    });

    const updatedConcept = await db.updateConcept(conceptId, {
      sm2: {
        repetitions: sm2Result.repetitions,
        easeFactor: sm2Result.easeFactor,
        interval: sm2Result.interval,
        lastReviewed: new Date().toISOString(),
        nextReviewDate: sm2Result.nextReviewDate
      }
    });

    const reviewLog = await db.recordReview({
      userId,
      conceptId,
      quality: Number(quality),
      repetitions: sm2Result.repetitions,
      easeFactor: sm2Result.easeFactor,
      interval: sm2Result.interval
    });

    const telemetry = calculateUserTelemetry(userId);

    return res.json({
      success: true,
      message: "Review recorded successfully",
      sm2: sm2Result,
      review: reviewLog,
      concept: updatedConcept,
      telemetry
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

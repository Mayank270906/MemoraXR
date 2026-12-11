const express = require("express");
const router = express.Router();
const studyController = require("../controllers/studyController");
const { authOptional } = require("../middleware/auth");

router.get("/status", studyController.getStudyStatus);
router.get("/config", authOptional, studyController.getAiConfig);
router.post("/config", authOptional, studyController.saveAiConfig);
router.post("/config/test", authOptional, studyController.testAiConfig);
router.get("/adaptive-plan", authOptional, studyController.getAdaptivePlan);
router.post("/explain", authOptional, studyController.explainTopic);

router.post("/feynman", authOptional, studyController.submitFeynman);
router.get("/feynman/:bundleId", authOptional, studyController.getFeynmanHistory);

router.post("/generate/flashcards", authOptional, studyController.generateFlashcards);
router.post("/generate/test", authOptional, studyController.generateTest);

router.get("/interleaved/:bundleId", authOptional, studyController.getInterleavedSession);
router.post("/interleaved/complete", authOptional, studyController.completeInterleavedSession);

router.post("/tutor", authOptional, studyController.askTutor);
router.post("/grade-answer", authOptional, studyController.gradeShortAnswer);
router.post("/auto-organize", authOptional, studyController.autoOrganizeBundle);

router.get("/leaderboard", authOptional, studyController.getLeaderboard);

module.exports = router;

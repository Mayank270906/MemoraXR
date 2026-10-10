const express = require("express");
const router = express.Router();
const quizController = require("../controllers/quizController");
const { authOptional } = require("../middleware/auth");

router.get("/questions", authOptional, quizController.getQuizQuestions);
router.get("/tests", authOptional, quizController.getTests);
router.post("/question", authOptional, quizController.createQuestion);
router.post("/test", authOptional, quizController.createTest);
router.post("/test/:testId/questions", authOptional, quizController.addQuestionToTest);
router.post("/submit", authOptional, quizController.submitQuizAnswer);
router.post("/test-submit", authOptional, quizController.submitTest);

module.exports = router;

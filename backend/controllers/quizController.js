const mockStore = require("../services/mockStore");
const { calculateSM2 } = require("../services/sm2");
const { updateBKT } = require("../services/bkt");
const { awardXp } = require("../services/statsService");
const db = require("../config/db");

/**
 * Get quiz questions (filtered by concept or palace)
 */
exports.getQuizQuestions = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    const { conceptId, palaceId, testId } = req.query;

    if (!Array.isArray(mockStore.quizQuestions)) {
      mockStore.quizQuestions = [];
    }

    let questions = mockStore.quizQuestions;

    if (testId) {
      if (testId.startsWith("topic_test_palace_")) {
        const pId = testId.replace("topic_test_palace_", "");
        const palaceConcepts = (mockStore.concepts || []).filter(c => c.palaceId === pId).map(c => c.id);
        questions = questions.filter(q => q.palaceId === pId || palaceConcepts.includes(q.conceptId) || q.testId === testId);
      } else {
        const test = (mockStore.customTests || []).find(t => t.id === testId);
        if (test && Array.isArray(test.questionIds) && test.questionIds.length > 0) {
          questions = questions.filter(q => test.questionIds.includes(q.id) || q.testId === testId);
        } else {
          questions = questions.filter(q => q.testId === testId);
        }
      }
    } else if (conceptId) {
      questions = questions.filter(q => q.conceptId === conceptId);
    } else if (palaceId) {
      const palaceConcepts = (mockStore.concepts || []).filter(c => c.palaceId === palaceId).map(c => c.id);
      questions = questions.filter(q => q.palaceId === palaceId || palaceConcepts.includes(q.conceptId));
    } else {
      const userConceptIds = new Set((mockStore.concepts || []).filter(c => c.userId === userId).map(c => c.id));
      const userTestIds = new Set((mockStore.customTests || []).filter(t => t.userId === userId || t.isCommunity).map(t => t.id));
      questions = questions.filter(q =>
        q.userId === userId ||
        (q.conceptId && userConceptIds.has(q.conceptId)) ||
        (q.testId && userTestIds.has(q.testId))
      );
    }

    // Return client-safe questions (hide correct answers for active recall testing)
    const clientSafeQuestions = questions.map(q => ({
      id: q.id,
      conceptId: q.conceptId,
      palaceId: q.palaceId,
      testId: q.testId,
      question: q.question,
      questionType: q.questionType || "multiple-choice",
      options: q.options,
      topicTitle: (mockStore.concepts || []).find(c => c.id === q.conceptId)?.title || "General Science"
    }));

    return res.json({
      success: true,
      count: clientSafeQuestions.length,
      questions: clientSafeQuestions
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


/**
 * Create a custom user quiz question
 */
exports.createQuestion = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { question, options, correctAnswerIndex, explanation, conceptId, palaceId } = req.body;

    if (!question || !question.trim()) {
      return res.status(400).json({ success: false, message: "Question prompt is required." });
    }

    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ success: false, message: "At least 2 answer options are required." });
    }

    const correctIdx = Number(correctAnswerIndex) || 0;
    if (correctIdx < 0 || correctIdx >= options.length) {
      return res.status(400).json({ success: false, message: "Invalid correct answer index." });
    }

    if (!Array.isArray(mockStore.quizQuestions)) mockStore.quizQuestions = [];

    const newQ = {
      id: `quiz_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      userId,
      conceptId: conceptId || null,
      palaceId: palaceId || null,
      question: question.trim(),
      questionType: "multiple-choice",
      options: options.map(o => String(o).trim()),
      correctAnswerIndex: correctIdx,
      explanation: explanation ? explanation.trim() : "Correct answer confirmed.",
      createdAt: new Date().toISOString()
    };

    mockStore.quizQuestions.push(newQ);
    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.status(201).json({
      success: true,
      message: "Custom quiz question created successfully!",
      question: newQ
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Create a full custom topic test with multiple questions (Supports Community Publishing)
 */
exports.createTest = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const userName = req.user?.name || "Mayank Dixit";
    const { title, description, conceptId, palaceId, questions, isCommunity } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: "Test title is required." });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: "At least 1 question is required to create a test." });
    }

    if (!Array.isArray(mockStore.customTests)) mockStore.customTests = [];
    if (!Array.isArray(mockStore.quizQuestions)) mockStore.quizQuestions = [];

    const testId = `test_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const createdQuestionIds = [];

    questions.forEach((q, idx) => {
      const qId = `quiz_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 4)}`;
      const newQ = {
        id: qId,
        testId,
        userId,
        conceptId: conceptId || q.conceptId || null,
        palaceId: palaceId || q.palaceId || null,
        question: (q.question || `Question ${idx + 1}`).trim(),
        questionType: "multiple-choice",
        options: Array.isArray(q.options) ? q.options.map(o => String(o).trim()) : ["Option A", "Option B", "Option C", "Option D"],
        correctAnswerIndex: Number(q.correctAnswerIndex) || 0,
        explanation: q.explanation ? q.explanation.trim() : "Correct answer confirmed."
      };
      mockStore.quizQuestions.push(newQ);
      createdQuestionIds.push(qId);
    });

    const isCommunityTest = Boolean(isCommunity);

    const testRecord = {
      id: testId,
      userId,
      authorName: userName,
      title: title.trim(),
      description: description ? description.trim() : "",
      conceptId: conceptId || null,
      palaceId: palaceId || null,
      isCommunity: isCommunityTest,
      questionIds: createdQuestionIds,
      questionCount: createdQuestionIds.length,
      createdAt: new Date().toISOString()
    };

    mockStore.customTests.push(testRecord);
    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.status(201).json({
      success: true,
      message: isCommunityTest ? "🌟 Community Challenge published successfully!" : "Custom test created successfully!",
      test: testRecord
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get available tests and topic challenges grouped by topic
 * Excludes single-question tests; groups questions into comprehensive palace and community tests.
 */
exports.getTests = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    if (!Array.isArray(mockStore.customTests)) mockStore.customTests = [];
    if (!Array.isArray(mockStore.quizQuestions)) mockStore.quizQuestions = [];
    if (!Array.isArray(mockStore.testSubmissions)) mockStore.testSubmissions = [];

    // 1. Comprehensive Palace/Room Tests (Aggregating all questions in each room)
    const userPalaces = (mockStore.palaces || []).filter(p => p.userId === userId || (userId === "user_001" && (p.id === "palace_astronomy" || p.id === "palace_biology")));

    const topicTests = userPalaces.map(palace => {
      const palaceConcepts = (mockStore.concepts || []).filter(c => c.palaceId === palace.id).map(c => c.id);
      const qs = mockStore.quizQuestions.filter(q => q.palaceId === palace.id || palaceConcepts.includes(q.conceptId));
      
      const testId = `topic_test_palace_${palace.id}`;
      const submissions = mockStore.testSubmissions.filter(s => (s.testId === testId || s.palaceId === palace.id) && s.userId === userId);
      const bestScore = submissions.length > 0 ? Math.max(...submissions.map(s => s.score)) : null;
      const isMastered = bestScore === 100;

      return {
        id: testId,
        type: "palace_test",
        title: `${palace.name} Mastery Challenge`,
        description: `Comprehensive active recall test covering all spatial mnemonics in ${palace.name}.`,
        palaceId: palace.id,
        topicName: palace.name,
        questionCount: qs.length > 0 ? qs.length : 5,
        bestScore,
        isMastered,
        lastAttempted: submissions.length > 0 ? submissions[submissions.length - 1].submittedAt : null
      };
    }).filter(t => t.questionCount > 1); // Strictly filter out single-question tests

    // 2. Custom Tests & Community Tests
    const accessibleCustomTests = mockStore.customTests.filter(t => t.userId === userId || t.isCommunity);

    const userCustomTests = accessibleCustomTests.map(t => {
      const submissions = mockStore.testSubmissions.filter(s => s.testId === t.id && s.userId === userId);
      const bestScore = submissions.length > 0 ? Math.max(...submissions.map(s => s.score)) : null;
      const palace = (mockStore.palaces || []).find(p => p.id === t.palaceId);
      const qs = mockStore.quizQuestions.filter(q => (t.questionIds || []).includes(q.id) || q.testId === t.id);

      const topicName = t.isCommunity 
        ? "🌐 Community Challenges" 
        : (palace ? palace.name : "Custom Studies");

      return {
        ...t,
        type: t.isCommunity ? "community_test" : "custom_test",
        topicName,
        questionCount: qs.length || t.questionCount || (t.questionIds ? t.questionIds.length : 1),
        bestScore,
        isMastered: bestScore === 100,
        lastAttempted: submissions.length > 0 ? submissions[submissions.length - 1].submittedAt : null
      };
    }).filter(t => t.questionCount > 1); // Strictly filter out single-question tests

    return res.json({
      success: true,
      topicTests,
      customTests: userCustomTests
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Add a new question to an existing test
 */
exports.addQuestionToTest = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { testId } = req.params;
    const { question, options, correctAnswerIndex, explanation } = req.body;

    if (!testId) {
      return res.status(400).json({ success: false, message: "testId parameter is required." });
    }

    if (!question || !question.trim()) {
      return res.status(400).json({ success: false, message: "Question text is required." });
    }

    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ success: false, message: "At least 2 answer options are required." });
    }

    const correctIdx = Number(correctAnswerIndex) || 0;
    if (correctIdx < 0 || correctIdx >= options.length) {
      return res.status(400).json({ success: false, message: "Invalid correct answer index." });
    }

    if (!Array.isArray(mockStore.quizQuestions)) mockStore.quizQuestions = [];
    if (!Array.isArray(mockStore.customTests)) mockStore.customTests = [];

    const qId = `quiz_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

    // Check if it's a concept test (starts with topic_test_)
    if (testId.startsWith("topic_test_")) {
      const conceptId = testId.replace("topic_test_", "");
      const concept = (mockStore.concepts || []).find(c => c.id === conceptId);
      
      const newQ = {
        id: qId,
        testId,
        userId,
        conceptId: concept ? concept.id : null,
        palaceId: concept ? concept.palaceId : null,
        question: question.trim(),
        questionType: "multiple-choice",
        options: options.map(o => String(o).trim()),
        correctAnswerIndex: correctIdx,
        explanation: explanation ? explanation.trim() : "Correct answer confirmed.",
        createdAt: new Date().toISOString()
      };

      mockStore.quizQuestions.push(newQ);
      if (mockStore.saveToFile) mockStore.saveToFile();

      return res.status(201).json({
        success: true,
        message: "Question added to topic test successfully!",
        question: newQ
      });
    }

    // Otherwise, find custom test
    const customTest = mockStore.customTests.find(t => t.id === testId);
    if (!customTest) {
      return res.status(404).json({ success: false, message: "Test not found." });
    }

    const newQ = {
      id: qId,
      testId: customTest.id,
      userId,
      conceptId: customTest.conceptId || null,
      palaceId: customTest.palaceId || null,
      question: question.trim(),
      questionType: "multiple-choice",
      options: options.map(o => String(o).trim()),
      correctAnswerIndex: correctIdx,
      explanation: explanation ? explanation.trim() : "Correct answer confirmed.",
      createdAt: new Date().toISOString()
    };

    mockStore.quizQuestions.push(newQ);

    if (!Array.isArray(customTest.questionIds)) customTest.questionIds = [];
    customTest.questionIds.push(qId);
    customTest.questionCount = customTest.questionIds.length;

    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.status(201).json({
      success: true,
      message: "Question added to test successfully!",
      question: newQ,
      test: customTest
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Submit single quiz question answer
 */
exports.submitQuizAnswer = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { quizId, selectedAnswerIndex, timeSpentSeconds } = req.body;

    if (!quizId) {
      return res.status(400).json({ success: false, message: "quizId is required." });
    }

    if (selectedAnswerIndex === undefined || selectedAnswerIndex === null) {
      return res.status(400).json({ success: false, message: "selectedAnswerIndex is required." });
    }

    if (!Array.isArray(mockStore.quizQuestions)) mockStore.quizQuestions = [];
    const question = mockStore.quizQuestions.find(q => q.id === quizId);

    if (!question) {
      return res.status(404).json({ success: false, message: "Quiz question not found." });
    }

    const isCorrect = Number(selectedAnswerIndex) === question.correctAnswerIndex;
    const score = isCorrect ? 100 : 0;
    const quality = isCorrect ? (timeSpentSeconds && timeSpentSeconds < 10 ? 5 : 4) : 2;

    let sm2Update = null;
    let isMastered = false;

    if (question.conceptId) {
      const concept = (mockStore.concepts || []).find(c => c.id === question.conceptId);
      if (concept) {
        const currentSM2 = concept.sm2 || { repetitions: 0, easeFactor: 2.5, interval: 0 };
        sm2Update = calculateSM2({
          quality,
          repetitions: currentSM2.repetitions,
          easeFactor: currentSM2.easeFactor,
          interval: currentSM2.interval
        });

        concept.sm2 = {
          repetitions: sm2Update.repetitions,
          easeFactor: sm2Update.easeFactor,
          interval: sm2Update.interval,
          lastReviewed: new Date().toISOString(),
          nextReviewDate: sm2Update.nextReviewDate
        };
        concept.updatedAt = new Date().toISOString();

        // Check if 100% scored
        if (score === 100) {
          isMastered = true;
        }

        // Record review
        if (!Array.isArray(mockStore.reviews)) mockStore.reviews = [];
        mockStore.reviews.push({
          id: `rev_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          userId,
          conceptId: question.conceptId,
          quality,
          repetitions: sm2Update.repetitions,
          easeFactor: sm2Update.easeFactor,
          interval: sm2Update.interval,
          reviewedAt: new Date().toISOString()
        });
      }
    }

    // Record submission
    if (!Array.isArray(mockStore.quizSubmissions)) mockStore.quizSubmissions = [];
    mockStore.quizSubmissions.push({
      id: `sub_${Date.now()}`,
      userId,
      quizId,
      conceptId: question.conceptId,
      selectedAnswerIndex,
      isCorrect,
      score,
      timeSpentSeconds,
      submittedAt: new Date().toISOString()
    });

    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.json({
      success: true,
      quizId,
      conceptId: question.conceptId,
      isCorrect,
      score,
      isMastered,
      correctAnswerIndex: question.correctAnswerIndex,
      explanation: question.explanation,
      sm2: sm2Update
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Submit full topic test
 * Strict criteria: 100% score unlocks Mastery for the topic!
 */
exports.submitTest = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { testId, conceptId, palaceId, answers } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: "Test answers are required." });
    }

    let correctCount = 0;
    const evaluatedQuestions = [];

    answers.forEach(ans => {
      const q = (mockStore.quizQuestions || []).find(x => x.id === ans.quizId);
      if (q) {
        const isCorrect = Number(ans.selectedAnswerIndex) === q.correctAnswerIndex;
        if (isCorrect) correctCount++;
        evaluatedQuestions.push({
          quizId: q.id,
          question: q.question,
          selectedAnswerIndex: ans.selectedAnswerIndex,
          correctAnswerIndex: q.correctAnswerIndex,
          isCorrect,
          explanation: q.explanation
        });
      }
    });

    const totalQuestions = evaluatedQuestions.length || 1;
    const score = Math.round((correctCount / totalQuestions) * 100);

    // CRITICAL: Mastered ONLY if score is 100%
    const isMastered = (score === 100);
    const quality = score === 100 ? 5 : (score >= 80 ? 4 : (score >= 50 ? 3 : 1));

    // Update concept SM-2 if concept test
    const targetConceptId = conceptId || answers[0]?.conceptId;
    let sm2Update = null;

    if (targetConceptId) {
      const concept = (mockStore.concepts || []).find(c => c.id === targetConceptId);
      if (concept) {
        const currentSM2 = concept.sm2 || { repetitions: 0, easeFactor: 2.5, interval: 0 };
        sm2Update = calculateSM2({
          quality,
          repetitions: currentSM2.repetitions,
          easeFactor: currentSM2.easeFactor,
          interval: currentSM2.interval
        });

        concept.sm2 = {
          repetitions: sm2Update.repetitions,
          easeFactor: sm2Update.easeFactor,
          interval: sm2Update.interval,
          lastReviewed: new Date().toISOString(),
          nextReviewDate: sm2Update.nextReviewDate
        };
        concept.updatedAt = new Date().toISOString();

        // Record review
        if (!Array.isArray(mockStore.reviews)) mockStore.reviews = [];
        mockStore.reviews.push({
          id: `rev_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          userId,
          conceptId: targetConceptId,
          quality,
          repetitions: sm2Update.repetitions,
          easeFactor: sm2Update.easeFactor,
          interval: sm2Update.interval,
          reviewedAt: new Date().toISOString()
        });
      }
    }

    // Save test submission
    if (!Array.isArray(mockStore.testSubmissions)) mockStore.testSubmissions = [];
    const submissionRecord = {
      id: `testsub_${Date.now()}`,
      userId,
      testId: testId || null,
      conceptId: targetConceptId || null,
      palaceId: palaceId || null,
      score,
      correctCount,
      totalQuestions,
      isMastered,
      evaluatedQuestions,
      submittedAt: new Date().toISOString()
    };
    mockStore.testSubmissions.push(submissionRecord);

    if (isMastered) {
      awardXp(userId, "test_mastery_100", null, { testId, conceptId: targetConceptId, score });
    }
    if (palaceId && Array.isArray(mockStore.bundleNodes)) {
      mockStore.bundleNodes
        .filter(n => n.bundleId === palaceId && n.nodeType === "topic" && (!targetConceptId || n.linkedConceptId === targetConceptId))
        .forEach(n => {
          const prior = typeof n.bktProbability === "number" ? n.bktProbability : ((n.masteryScore || 25) / 100);
          const bkt = updateBKT(prior, score >= 75, 1.2);
          n.bktProbability = bkt.bktProbability;
          n.masteryScore = score === 100 ? Math.max(bkt.masteryScore, 95) : bkt.masteryScore;
          n.updatedAt = new Date().toISOString();
        });
    }

    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.json({
      success: true,
      score,
      correctCount,
      totalQuestions,
      isMastered,
      masteryMessage: isMastered
        ? "🏆 PERFECT 100% SCORE! You have officially MASTERED this topic!"
        : `You scored ${score}%. Score 100% on this test to earn TOPIC MASTERY.`,
      evaluatedQuestions,
      sm2: sm2Update
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

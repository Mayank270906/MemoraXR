const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const mockStore = require("../services/mockStore");
const aiService = require("../services/aiService");
const adaptiveService = require("../services/adaptiveService");
const { awardXp, getLeaderboard, calculateUserTelemetry } = require("../services/statsService");

const ENV_PATH = path.join(__dirname, "../../.env");

function upsertEnvKeys(updates) {
  let content = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf-8") : "";
  const lines = content.split(/\r?\n/);
  const seen = new Set();

  const updatedLines = lines.map(line => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=/);
    if (m && Object.prototype.hasOwnProperty.call(updates, m[1])) {
      seen.add(m[1]);
      return `${m[1]}=${updates[m[1]]}`;
    }
    return line;
  });

  Object.entries(updates).forEach(([k, v]) => {
    if (!seen.has(k)) updatedLines.push(`${k}=${v}`);
  });

  fs.writeFileSync(ENV_PATH, updatedLines.join("\n").replace(/\n{3,}/g, "\n\n"), "utf-8");
}

exports.getAiConfig = (req, res) => {
  res.json({
    success: true,
    activeProvider: aiService.getActiveProviderName(),
    configured: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      geminiModel: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      groq: Boolean(process.env.GROQ_API_KEY),
      groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      ollamaUrl: process.env.OLLAMA_URL || "",
      ollamaModel: process.env.OLLAMA_MODEL || "llama3.2",
      hfToken: Boolean(process.env.HF_TOKEN),
      hf3dSpaceUrl: process.env.HF_3D_SPACE_URL || ""
    }
  });
};

exports.saveAiConfig = (req, res) => {
  try {
    const allowed = [
      "GEMINI_API_KEY",
      "GEMINI_MODEL",
      "GROQ_API_KEY",
      "GROQ_MODEL",
      "OLLAMA_URL",
      "OLLAMA_MODEL",
      "HF_TOKEN",
      "HF_3D_SPACE_URL"
    ];
    const updates = {};
    allowed.forEach(key => {
      if (req.body[key] !== undefined) {
        const val = String(req.body[key]).trim();
        process.env[key] = val;
        updates[key] = val;
      }
    });

    upsertEnvKeys(updates);

    res.json({
      success: true,
      message: "AI provider settings saved.",
      activeProvider: aiService.getActiveProviderName()
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.testAiConfig = async (req, res) => {
  try {
    const result = await aiService.testConnection();
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(400).json({ success: false, connected: false, message: error.message });
  }
};

exports.getStudyStatus = (req, res) => {
  res.json({
    success: true,
    aiProvider: aiService.getActiveProviderName(),
    features: {
      feynman: true,
      adaptiveLoop: true,
      knowledgeGraph: true,
      interleaving: true,
      ocrImport: true,
      textTo3D: true
    }
  });
};

exports.getAdaptivePlan = (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    const { bundleId } = req.query;
    const plan = adaptiveService.computeAdaptivePlan(userId, bundleId || null);
    const telemetry = calculateUserTelemetry(userId);
    return res.json({ success: true, plan, telemetry });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.explainTopic = async (req, res) => {
  try {
    const { bundleId, topicId, title, text, level = "standard" } = req.body;
    let topicTitle = title || "Topic";
    let refText = text || "";
    let goal = "";

    if (bundleId) {
      const bundle = await db.getPalaceById(bundleId);
      if (bundle) goal = bundle.goal || "";
    }
    if (topicId) {
      const node = await db.getNodeById(topicId);
      if (node) {
        topicTitle = node.title;
        refText = node.contentMarkdown || node.summary || refText;
      }
    }

    if (!refText.trim()) {
      return res.status(400).json({ success: false, message: "No topic notes available to explain." });
    }

    const result = await aiService.explainAtLevel(topicTitle, refText, level, goal);
    return res.json({ success: true, ...result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.submitFeynman = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { bundleId, topicId, topicTitle, referenceText, explanation } = req.body;

    if (!explanation || !explanation.trim()) {
      return res.status(400).json({ success: false, message: "Please write or dictate your explanation first." });
    }

    let resolvedTitle = topicTitle || "Concept";
    let resolvedRef = referenceText || "";
    let node = null;

    if (topicId) {
      node = await db.getNodeById(topicId);
      if (node) {
        resolvedTitle = node.title;
        resolvedRef = node.contentMarkdown || node.summary || resolvedRef;
      }
    }

    const evaluation = await aiService.evaluateFeynmanExplanation(resolvedTitle, resolvedRef, explanation);

    if (!Array.isArray(mockStore.feynmanSessions)) mockStore.feynmanSessions = [];
    const session = {
      id: `feyn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      bundleId: bundleId || (node ? node.bundleId : null),
      topicId: topicId || null,
      topicTitle: resolvedTitle,
      userExplanation: explanation.trim(),
      ...evaluation,
      createdAt: new Date().toISOString()
    };
    mockStore.feynmanSessions.unshift(session);

    // Update topic node mastery & misconceptions based on Feynman diagnosis
    if (node) {
      const blendedMastery = Math.round(((node.masteryScore || 0) * 0.4) + (evaluation.overallScore * 0.6));
      await db.updateBundleNode(node.id, {
        feynmanScore: evaluation.overallScore,
        masteryScore: Math.max(node.masteryScore || 0, blendedMastery),
        misconceptions: evaluation.misconceptions.length > 0 ? evaluation.misconceptions : evaluation.missingConcepts.slice(0, 2)
      });
    }

    const bonusXp = evaluation.overallScore >= 75 ? 35 : 20;
    const xpEvent = awardXp(userId, "feynman_pass", bonusXp, { topicId, score: evaluation.overallScore });
    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.json({
      success: true,
      session,
      xpAwarded: xpEvent.points,
      telemetry: calculateUserTelemetry(userId)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFeynmanHistory = (req, res) => {
  const { bundleId } = req.params;
  const userId = req.user?.id || req.query.userId || "user_001";
  const sessions = (mockStore.feynmanSessions || []).filter(
    s => s.bundleId === bundleId && (s.userId === userId || userId === "user_001")
  );
  res.json({ success: true, count: sessions.length, sessions });
};

exports.generateFlashcards = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { bundleId, topicId, title, text, count = 5, save = false } = req.body;

    let resolvedTitle = title || "Study Notes";
    let resolvedText = text || "";

    if (topicId) {
      const node = await db.getNodeById(topicId);
      if (node) {
        resolvedTitle = node.title;
        resolvedText = node.contentMarkdown || node.summary || resolvedText;
      }
    }

    if (!resolvedText.trim()) {
      return res.status(400).json({ success: false, message: "Provide note text or select a topic with notes." });
    }

    const generated = await aiService.generateFlashcardsFromText(resolvedTitle, resolvedText, count);

    let savedCards = [];
    if (save && generated.flashcards.length > 0) {
      if (!Array.isArray(mockStore.flashcards)) mockStore.flashcards = [];
      savedCards = generated.flashcards.map(c => {
        const card = {
          id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          userId,
          palaceId: bundleId || null,
          conceptId: null,
          topicId: topicId || null,
          front: c.front,
          back: c.back,
          hint: c.hint || "",
          tags: c.tags || [],
          sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        mockStore.flashcards.push(card);
        return card;
      });
      if (mockStore.saveToFile) mockStore.saveToFile();
    }

    return res.json({
      success: true,
      provider: generated.provider,
      flashcards: save ? savedCards : generated.flashcards,
      savedCount: savedCards.length
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.generateTest = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { bundleId, topicId, title, text, count = 5, save = false, testTitle } = req.body;

    let resolvedTitle = title || "Practice Test";
    let resolvedText = text || "";

    if (topicId) {
      const node = await db.getNodeById(topicId);
      if (node) {
        resolvedTitle = node.title;
        resolvedText = node.contentMarkdown || node.summary || resolvedText;
      }
    }

    if (!resolvedText.trim()) {
      return res.status(400).json({ success: false, message: "Provide note text or select a topic with notes." });
    }

    const generated = await aiService.generateTestFromText(resolvedTitle, resolvedText, count);

    let createdTest = null;
    if (save && generated.questions.length > 0) {
      if (!Array.isArray(mockStore.quizQuestions)) mockStore.quizQuestions = [];
      if (!Array.isArray(mockStore.customTests)) mockStore.customTests = [];

      const newTestId = `test_auto_${Date.now()}`;
      const qIds = [];
      generated.questions.forEach(q => {
        const qId = `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        qIds.push(qId);
        mockStore.quizQuestions.push({
          id: qId,
          userId,
          palaceId: bundleId || null,
          topicId: topicId || null,
          testId: newTestId,
          question: q.question,
          questionType: "multiple-choice",
          options: q.options,
          correctAnswerIndex: q.correctAnswerIndex,
          explanation: q.explanation,
          createdAt: new Date().toISOString()
        });
      });

      const owner = (mockStore.users || []).find(u => u.id === userId);
      createdTest = {
        id: newTestId,
        userId,
        authorName: owner ? owner.name : "Scholar",
        title: (testTitle || `${resolvedTitle} — Auto Practice Test`).trim(),
        description: `Auto-generated diagnostic quiz from ${resolvedTitle} (${generated.provider})`,
        palaceId: bundleId || null,
        topicId: topicId || null,
        isCommunity: false,
        questionIds: qIds,
        createdAt: new Date().toISOString()
      };
      mockStore.customTests.push(createdTest);
      if (mockStore.saveToFile) mockStore.saveToFile();
    }

    return res.json({
      success: true,
      provider: generated.provider,
      questions: generated.questions,
      test: createdTest
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getInterleavedSession = (req, res) => {
  try {
    const { bundleId } = req.params;
    const limit = Number(req.query.limit) || 8;
    const items = adaptiveService.buildInterleavedSession(bundleId, limit);
    return res.json({ success: true, count: items.length, items });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.completeInterleavedSession = (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { bundleId, correctCount = 0, totalCount = 0, mode = "interleaved" } = req.body;
    const action = mode === "elaboration" ? "elaboration_drill" : "interleaved_session";
    const xp = awardXp(userId, action, null, { bundleId, correctCount, totalCount });
    return res.json({
      success: true,
      xpAwarded: xp.points,
      telemetry: calculateUserTelemetry(userId)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getLeaderboard = (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    const sortBy = req.query.sort || "composite";
    const rankings = getLeaderboard(sortBy, userId);
    return res.json({ success: true, sortBy, rankings });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

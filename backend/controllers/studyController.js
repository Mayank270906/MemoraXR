const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const mockStore = require("../services/mockStore");
const aiService = require("../services/aiService");
const adaptiveService = require("../services/adaptiveService");
const { updateBKT } = require("../services/bkt");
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

exports.getAiConfig = async (req, res) => {
  const ollama = await aiService.detectLocalOllama(true);
  const activeProvider = await aiService.getActiveProviderNameAsync();
  res.json({
    success: true,
    activeProvider,
    ollama: {
      serverReachable: ollama.serverReachable,
      available: ollama.available,
      url: ollama.url,
      selectedModel: ollama.selectedModel,
      models: ollama.models
    },
    configured: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      geminiModel: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      groq: Boolean(process.env.GROQ_API_KEY),
      groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      ollamaUrl: process.env.OLLAMA_URL || ollama.url || "",
      ollamaModel: process.env.OLLAMA_MODEL || ollama.selectedModel || "qwen2.5:7b",
      hfToken: Boolean(process.env.HF_TOKEN),
      hf3dSpaceUrl: process.env.HF_3D_SPACE_URL || ""
    }
  });
};

exports.saveAiConfig = async (req, res) => {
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
    await aiService.detectLocalOllama(true);

    res.json({
      success: true,
      message: "AI provider settings saved.",
      activeProvider: await aiService.getActiveProviderNameAsync()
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

    let masteryBefore = node ? (node.masteryScore || 25) : 0;
    let masteryAfter = masteryBefore;
    if (node) {
      const prior = typeof node.bktProbability === "number" ? node.bktProbability : (masteryBefore / 100);
      const bkt = updateBKT(prior, Boolean(evaluation.passed), 1.35);
      masteryAfter = bkt.masteryScore;
      await db.updateBundleNode(node.id, {
        feynmanScore: evaluation.overallScore,
        bktProbability: bkt.bktProbability,
        masteryScore: bkt.masteryScore,
        misconceptions: evaluation.misconceptions.length > 0
          ? evaluation.misconceptions
          : (evaluation.passed ? [] : evaluation.missingConcepts.slice(0, 3))
      });
    }

    if (!Array.isArray(mockStore.feynmanSessions)) mockStore.feynmanSessions = [];
    const session = {
      id: `feyn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      bundleId: bundleId || (node ? node.bundleId : null),
      topicId: topicId || null,
      topicTitle: resolvedTitle,
      userExplanation: explanation.trim(),
      masteryBefore,
      masteryAfter,
      masteryDelta: masteryAfter - masteryBefore,
      ...evaluation,
      createdAt: new Date().toISOString()
    };
    mockStore.feynmanSessions.unshift(session);

    let xpAwarded = 0;
    if (evaluation.passed) {
      const xpEvent = awardXp(userId, "feynman_pass", 35, { topicId, score: evaluation.overallScore });
      xpAwarded = xpEvent.points;
    }
    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.json({
      success: true,
      session,
      xpAwarded,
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

exports.askTutor = async (req, res) => {
  try {
    const { bundleId, question, mode = "explain", history = [] } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ success: false, message: "Ask a question or share your reasoning first." });
    }
    const bundle = bundleId ? await db.getPalaceById(bundleId) : null;
    const nodes = bundleId ? await db.getBundleNodes(bundleId) : [];

    const result = await aiService.askStudyTutor({
      bundleName: bundle ? bundle.name : "Study Bundle",
      goal: bundle ? bundle.goal : "",
      nodes,
      userQuestion: question.trim(),
      mode,
      history
    });

    return res.json({ success: true, ...result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.gradeShortAnswer = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { topicId, question, answer } = req.body;
    const node = topicId ? await db.getNodeById(topicId) : null;
    const refText = node ? (node.contentMarkdown || node.summary || "") : "";
    const title = node ? node.title : "Topic";

    const graded = await aiService.gradeShortAnswer(title, refText, question || `Explain ${title}`, answer);

    let masteryAfter = node ? (node.masteryScore || 25) : 0;
    if (node) {
      const prior = typeof node.bktProbability === "number" ? node.bktProbability : (masteryAfter / 100);
      const bkt = updateBKT(prior, Boolean(graded.passed), 1.0);
      masteryAfter = bkt.masteryScore;
      await db.updateBundleNode(node.id, {
        bktProbability: bkt.bktProbability,
        masteryScore: bkt.masteryScore
      });
    }

    let xpAwarded = 0;
    if (graded.passed) {
      xpAwarded = awardXp(userId, "elaboration_drill", 15, { topicId, score: graded.score }).points;
    }

    return res.json({ success: true, ...graded, masteryAfter, xpAwarded });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.autoOrganizeBundle = async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const { bundleId, nodeId, title, text } = req.body;
    if (!bundleId) return res.status(400).json({ success: false, message: "bundleId is required." });

    let sourceTitle = title || "Study Material";
    let sourceText = text || "";
    let parentId = null;

    if (nodeId) {
      const node = await db.getNodeById(nodeId);
      if (node) {
        sourceTitle = node.title;
        sourceText = node.contentMarkdown || node.summary || sourceText;
        parentId = node.id;
      }
    }
    if (!sourceText.trim()) {
      return res.status(400).json({ success: false, message: "No note text found to organize." });
    }

    const extracted = await aiService.extractConceptsAndEdges(sourceTitle, sourceText);
    const createdTopics = [];
    const titleToId = new Map();

    for (const t of extracted.topics) {
      const created = await db.createBundleNode(bundleId, {
        userId,
        parentId,
        nodeType: "topic",
        title: t.title,
        summary: t.summary || "",
        contentMarkdown: t.contentMarkdown || `# ${t.title}`
      });
      createdTopics.push(created);
      titleToId.set(t.title.toLowerCase(), created.id);
    }

    const createdEdges = [];
    for (const e of (extracted.edges || [])) {
      const srcId = titleToId.get(String(e.sourceTitle || "").toLowerCase());
      const tgtId = titleToId.get(String(e.targetTitle || "").toLowerCase());
      if (srcId && tgtId && srcId !== tgtId) {
        const edge = await db.createGraphEdge(bundleId, {
          sourceNodeId: srcId,
          targetNodeId: tgtId,
          relation: e.relation || "prerequisite",
          label: e.label || e.relation
        });
        createdEdges.push(edge);
      }
    }

    return res.status(201).json({
      success: true,
      provider: extracted.provider,
      createdTopicsCount: createdTopics.length,
      createdEdgesCount: createdEdges.length,
      topics: createdTopics,
      edges: createdEdges
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

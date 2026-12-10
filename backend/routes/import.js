const express = require("express");
const router = express.Router();
const multer = require("multer");
const db = require("../config/db");
const mockStore = require("../services/mockStore");
const importService = require("../services/importService");
const aiService = require("../services/aiService");
const { awardXp } = require("../services/statsService");
const { authOptional } = require("../middleware/auth");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

/**
 * POST /api/import
 * Accepts either multipart/form-data (field "file") OR JSON { pastedText, title, bundleId, parentId, autoGenerate }
 */
router.post("/", authOptional, upload.single("file"), async (req, res) => {
  try {
    const userId = req.user?.id || req.body.userId || "user_001";
    const {
      bundleId,
      parentId = null,
      sourceHint = "auto",
      pastedText,
      title = "Imported Notes",
      autoFlashcards = "false",
      autoGraph = "false"
    } = req.body;

    let parsed;
    if (req.file) {
      parsed = await importService.importFile({
        buffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        sourceHint
      });
    } else if (pastedText && String(pastedText).trim()) {
      parsed = {
        sourceFormat: "text",
        items: importService.splitMarkdownIntoTopics(title, pastedText),
        rawText: pastedText
      };
    } else {
      return res.status(400).json({ success: false, message: "Upload a file or paste note content to import." });
    }

    const createdNodes = [];
    const createdCards = [];
    const createdEdges = [];

    if (bundleId) {
      const bundle = await db.getPalaceById(bundleId);
      if (!bundle) {
        return res.status(404).json({ success: false, message: "Target bundle not found." });
      }

      const unitCache = new Map();
      for (const item of parsed.items) {
        let targetParentId = parentId || null;

        if (item.unitTitle) {
          if (!unitCache.has(item.unitTitle)) {
            const unitNode = await db.createBundleNode(bundleId, {
              userId,
              parentId: parentId || null,
              nodeType: "unit",
              title: item.unitTitle,
              summary: `Imported folder: ${item.unitTitle}`,
              contentMarkdown: `## ${item.unitTitle}`
            });
            unitCache.set(item.unitTitle, unitNode.id);
            createdNodes.push(unitNode);
          }
          targetParentId = unitCache.get(item.unitTitle);
        }

        const topicNode = await db.createBundleNode(bundleId, {
          userId,
          parentId: targetParentId,
          nodeType: item.nodeType || "topic",
          title: item.title,
          summary: aiService.stripMarkdown(item.contentMarkdown).slice(0, 140),
          contentMarkdown: item.contentMarkdown,
          tags: item.tags || []
        });
        createdNodes.push(topicNode);

        if (String(autoFlashcards) === "true") {
          const gen = await aiService.generateFlashcardsFromText(topicNode.title, topicNode.contentMarkdown, 3);
          if (!Array.isArray(mockStore.flashcards)) mockStore.flashcards = [];
          gen.flashcards.forEach(c => {
            const card = {
              id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              userId,
              palaceId: bundleId,
              topicId: topicNode.id,
              conceptId: null,
              front: c.front,
              back: c.back,
              hint: c.hint || "",
              tags: c.tags || [],
              sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            mockStore.flashcards.push(card);
            createdCards.push(card);
          });
        }
      }

      // Connect imported sequential topics in Knowledge Graph when requested
      if (String(autoGraph) === "true") {
        const topicsOnly = createdNodes.filter(n => n.nodeType === "topic");
        for (let i = 0; i < topicsOnly.length - 1; i++) {
          const edge = await db.createGraphEdge(bundleId, {
            sourceNodeId: topicsOnly[i].id,
            targetNodeId: topicsOnly[i + 1].id,
            relation: "prerequisite",
            label: "leads to"
          });
          createdEdges.push(edge);
        }
      }

      awardXp(userId, "note_import", null, { bundleId, format: parsed.sourceFormat, count: createdNodes.length });
      if (mockStore.saveToFile) mockStore.saveToFile();
    }

    return res.status(201).json({
      success: true,
      sourceFormat: parsed.sourceFormat,
      previewItems: parsed.items,
      rawText: parsed.rawText,
      createdNodesCount: createdNodes.length,
      createdNodes,
      createdCardsCount: createdCards.length,
      createdEdgesCount: createdEdges.length
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;

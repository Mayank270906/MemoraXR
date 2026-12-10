const db = require("../config/db");
const mockStore = require("../services/mockStore");

function buildNodeTree(flatNodes) {
  const map = new Map();
  const roots = [];
  flatNodes.forEach(n => {
    map.set(n.id, { ...n, children: [] });
  });
  map.forEach(node => {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId).children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

function canAccessBundle(bundle, userId, shareToken) {
  if (!bundle) return false;
  if (bundle.visibility === "global") return true;
  if (bundle.userId === userId) return true;
  if (shareToken && bundle.shareToken && shareToken === bundle.shareToken) return true;
  return false;
}

exports.getBundles = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    const scope = req.query.scope || "mine";
    const search = (req.query.q || "").trim().toLowerCase();

    let bundles = await db.getPalaces(userId, scope);
    if (search) {
      bundles = bundles.filter(b =>
        (b.name || "").toLowerCase().includes(search) ||
        (b.description || "").toLowerCase().includes(search) ||
        (b.goal || "").toLowerCase().includes(search) ||
        (Array.isArray(b.tags) && b.tags.some(t => t.toLowerCase().includes(search)))
      );
    }

    const enriched = bundles.map(b => {
      const nodeCount = (mockStore.bundleNodes || []).filter(n => n.bundleId === b.id).length;
      const cardCount = (mockStore.flashcards || []).filter(f => f.palaceId === b.id).length;
      return { ...b, nodeCount, flashcardCount: cardCount };
    });

    return res.json({ success: true, count: enriched.length, bundles: enriched, palaces: enriched });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBundleByShareToken = async (req, res) => {
  try {
    const { shareToken } = req.params;
    const bundle = await db.getBundleByShareToken(shareToken);
    if (!bundle || bundle.visibility === "private") {
      return res.status(404).json({ success: false, message: "Shared bundle not found or is private." });
    }
    const [concepts, nodes, edges] = await Promise.all([
      db.getConceptsByPalace(bundle.id),
      db.getBundleNodes(bundle.id),
      db.getGraphEdges(bundle.id)
    ]);
    return res.json({
      success: true,
      bundle: { ...bundle, concepts, nodes, tree: buildNodeTree(nodes), edges }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBundleById = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const userId = req.user?.id || req.query.userId || "user_001";
    const shareToken = req.query.token || req.headers["x-share-token"];

    const bundle = await db.getPalaceById(bundleId);
    if (!bundle) {
      return res.status(404).json({ success: false, message: "Bundle not found" });
    }
    if (!canAccessBundle(bundle, userId, shareToken)) {
      return res.status(403).json({ success: false, message: "This bundle is private." });
    }

    const [concepts, nodes, edges] = await Promise.all([
      db.getConceptsByPalace(bundleId),
      db.getBundleNodes(bundleId),
      db.getGraphEdges(bundleId)
    ]);

    return res.json({
      success: true,
      bundle: {
        ...bundle,
        concepts,
        nodes,
        tree: buildNodeTree(nodes),
        edges
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createBundle = async (req, res) => {
  try {
    const { name, description, theme, goal, targetLevel, visibility, enable3D, tags } = req.body;
    const userId = req.user?.id || req.body.userId || "user_001";

    if (!name || name.trim() === "") {
      return res.status(400).json({ success: false, message: "Bundle name is required" });
    }

    const parsedTags = Array.isArray(tags)
      ? tags
      : (typeof tags === "string" ? tags.split(",").map(t => t.trim()).filter(Boolean) : []);

    const bundle = await db.createPalace({
      name: name.trim(),
      description: description ? description.trim() : "",
      goal: goal ? goal.trim() : "",
      targetLevel: targetLevel || "intermediate",
      visibility: visibility || "private",
      enable3D: enable3D !== undefined ? Boolean(enable3D) : true,
      tags: parsedTags,
      theme: theme || "modern_study",
      userId
    });

    // Seed an initial root Subject node so the student immediately has a clean note hierarchy
    await db.createBundleNode(bundle.id, {
      userId,
      parentId: null,
      nodeType: "subject",
      title: bundle.name,
      summary: bundle.goal || bundle.description || "Primary subject outline",
      contentMarkdown: `# ${bundle.name}\n\n${bundle.goal ? `**Learning Goal:** ${bundle.goal}\n\n` : ""}${bundle.description || "Add units, chapters, topics, or import notes to begin."}`,
      order: 1
    });

    return res.status(201).json({
      success: true,
      message: "Bundle created successfully",
      bundle,
      palace: bundle
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateBundle = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const userId = req.user?.id || "user_001";
    const existing = await db.getPalaceById(bundleId);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Bundle not found" });
    }
    if (existing.userId !== userId && userId !== "user_001") {
      return res.status(403).json({ success: false, message: "Only the bundle owner can update it." });
    }

    const allowed = ["name", "description", "goal", "targetLevel", "visibility", "enable3D", "theme", "tags", "floorColor", "wallColor", "ceilColor", "trimColor", "roomWidth", "roomDepth", "roomHeight", "nextRoomId", "prevRoomId"];
    const updates = {};
    allowed.forEach(k => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    if (typeof updates.tags === "string") {
      updates.tags = updates.tags.split(",").map(t => t.trim()).filter(Boolean);
    }

    const updated = await db.updatePalace(bundleId, updates);
    return res.json({ success: true, message: "Bundle updated successfully", bundle: updated, palace: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteBundle = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const deleted = await db.deletePalace(bundleId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Bundle not found" });
    }
    return res.json({ success: true, message: "Bundle deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.cloneBundle = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const userId = req.user?.id || req.body.userId || "user_001";
    const shareToken = req.body.token || req.query.token;

    const source = await db.getPalaceById(bundleId);
    if (!source) {
      return res.status(404).json({ success: false, message: "Source bundle not found" });
    }
    if (!canAccessBundle(source, userId, shareToken)) {
      return res.status(403).json({ success: false, message: "Cannot clone a private bundle without a valid link." });
    }

    const cloned = await db.createPalace({
      name: `${source.name} (Copy)`,
      description: source.description,
      goal: source.goal,
      targetLevel: source.targetLevel,
      visibility: "private",
      enable3D: source.enable3D,
      tags: [...(source.tags || [])],
      theme: source.theme,
      userId
    });

    // Clone hierarchical notes preserving parent-child relationships
    const sourceNodes = await db.getBundleNodes(bundleId);
    const idMap = new Map();
    for (const n of sourceNodes) {
      const created = await db.createBundleNode(cloned.id, {
        userId,
        parentId: n.parentId ? (idMap.get(n.parentId) || null) : null,
        nodeType: n.nodeType,
        title: n.title,
        summary: n.summary,
        contentMarkdown: n.contentMarkdown,
        levelExplanations: n.levelExplanations || null,
        order: n.order,
        tags: [...(n.tags || [])]
      });
      idMap.set(n.id, created.id);
    }

    // Clone graph edges
    const sourceEdges = await db.getGraphEdges(bundleId);
    for (const e of sourceEdges) {
      if (idMap.has(e.sourceNodeId) && idMap.has(e.targetNodeId)) {
        await db.createGraphEdge(cloned.id, {
          sourceNodeId: idMap.get(e.sourceNodeId),
          targetNodeId: idMap.get(e.targetNodeId),
          relation: e.relation,
          label: e.label
        });
      }
    }

    // Clone flashcards
    const sourceCards = (mockStore.flashcards || []).filter(f => f.palaceId === bundleId);
    for (const c of sourceCards) {
      mockStore.flashcards.push({
        id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId,
        palaceId: cloned.id,
        conceptId: null,
        topicId: c.topicId ? (idMap.get(c.topicId) || null) : null,
        front: c.front,
        back: c.back,
        hint: c.hint || "",
        tags: [...(c.tags || [])],
        sm2: { repetitions: 0, easeFactor: 2.5, interval: 0, lastReviewed: null, nextReviewDate: new Date().toISOString() },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    // Clone 3D concepts
    const sourceConcepts = await db.getConceptsByPalace(bundleId);
    for (const sc of sourceConcepts) {
      await db.createConcept(cloned.id, { ...sc, id: undefined, userId });
    }

    await db.updatePalace(bundleId, { forkCount: (source.forkCount || 0) + 1 });
    if (mockStore.saveToFile) mockStore.saveToFile();

    return res.status(201).json({
      success: true,
      message: "Bundle cloned to your library!",
      bundle: cloned
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ── Hierarchical Notes (Subject -> Unit -> Chapter -> Topic -> Notes) ────────
exports.getNodes = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const nodes = await db.getBundleNodes(bundleId);
    return res.json({
      success: true,
      count: nodes.length,
      nodes,
      tree: buildNodeTree(nodes)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createNode = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const userId = req.user?.id || req.body.userId || "user_001";
    const { parentId, nodeType, title, summary, contentMarkdown, tags, order } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: "Node title is required" });
    }

    const bundle = await db.getPalaceById(bundleId);
    if (!bundle) {
      return res.status(404).json({ success: false, message: "Bundle not found" });
    }

    const node = await db.createBundleNode(bundleId, {
      userId,
      parentId: parentId || null,
      nodeType: nodeType || "topic",
      title: title.trim(),
      summary: summary || "",
      contentMarkdown: contentMarkdown || "",
      tags: Array.isArray(tags) ? tags : [],
      order
    });

    return res.status(201).json({ success: true, node });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateNode = async (req, res) => {
  try {
    const { nodeId } = req.params;
    const allowed = ["title", "summary", "contentMarkdown", "nodeType", "parentId", "order", "tags", "masteryScore", "levelExplanations", "linkedConceptId"];
    const updates = {};
    allowed.forEach(k => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const updated = await db.updateBundleNode(nodeId, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Note node not found" });
    }
    return res.json({ success: true, node: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteNode = async (req, res) => {
  try {
    const { nodeId } = req.params;
    const deleted = await db.deleteBundleNode(nodeId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Note node not found" });
    }
    return res.json({ success: true, message: "Node deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ── Knowledge Graph / Mind Map ───────────────────────────────────────────────
exports.getGraph = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const nodes = await db.getBundleNodes(bundleId);
    const customEdges = await db.getGraphEdges(bundleId);
    const dueNow = new Date().toISOString();

    const graphNodes = nodes.map(n => {
      const relatedCards = (mockStore.flashcards || []).filter(f => f.palaceId === bundleId && (f.topicId === n.id || (n.linkedConceptId && f.conceptId === n.linkedConceptId)));
      const hasDue = relatedCards.some(c => !c.sm2 || !c.sm2.nextReviewDate || c.sm2.nextReviewDate <= dueNow);
      const score = Number(n.masteryScore || 0);
      const status = score >= 80 ? "mastered" : (score >= 40 ? "learning" : "weak");
      return {
        id: n.id,
        parentId: n.parentId,
        nodeType: n.nodeType,
        label: n.title,
        summary: n.summary,
        masteryScore: score,
        feynmanScore: n.feynmanScore,
        status,
        hasDueReview: hasDue,
        linkedConceptId: n.linkedConceptId || null
      };
    });

    // Include hierarchical parent->child edges for Mind Map mode alongside semantic concept edges
    const hierarchyEdges = nodes
      .filter(n => n.parentId)
      .map(n => ({
        id: `hier_${n.parentId}_${n.id}`,
        bundleId,
        sourceNodeId: n.parentId,
        targetNodeId: n.id,
        relation: "part_of",
        label: "contains",
        isHierarchy: true
      }));

    return res.json({
      success: true,
      nodes: graphNodes,
      edges: [...hierarchyEdges, ...customEdges],
      semanticEdges: customEdges
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createGraphEdge = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const { sourceNodeId, targetNodeId, relation, label } = req.body;
    if (!sourceNodeId || !targetNodeId || sourceNodeId === targetNodeId) {
      return res.status(400).json({ success: false, message: "Valid distinct sourceNodeId and targetNodeId are required." });
    }
    const edge = await db.createGraphEdge(bundleId, { sourceNodeId, targetNodeId, relation, label });
    return res.status(201).json({ success: true, edge });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteGraphEdge = async (req, res) => {
  try {
    const { edgeId } = req.params;
    const deleted = await db.deleteGraphEdge(edgeId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Edge not found" });
    }
    return res.json({ success: true, message: "Edge removed" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Database Layer Abstraction for MemoraXR
 * Interacts with Firebase Firestore when active, or with in-memory mockStore.
 */

const { firestore, isFirebaseActive } = require("./firebase");
const mockStore = require("../services/mockStore");

const db = {
  // Users
  async getUser(userId) {
    if (isFirebaseActive()) {
      const doc = await firestore.collection("users").doc(userId).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    }
    return mockStore.users.find(u => u.id === userId) || mockStore.users[0];
  },

  // Palaces / Bundles
  async getPalaces(userId, scope = "mine") {
    if (isFirebaseActive()) {
      let query = firestore.collection("palaces");
      if (scope === "global") {
        query = query.where("visibility", "==", "global");
      } else if (userId && scope !== "all") {
        query = query.where("userId", "==", userId);
      }
      const snapshot = await query.get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
    if (scope === "global") {
      return mockStore.palaces.filter(p => p.visibility === "global");
    }
    if (scope === "all") {
      return mockStore.palaces.filter(p => p.userId === userId || p.visibility === "global");
    }
    if (userId) {
      return mockStore.palaces.filter(p => p.userId === userId);
    }
    return mockStore.palaces;
  },

  async getPalaceById(palaceId) {
    if (isFirebaseActive()) {
      const doc = await firestore.collection("palaces").doc(palaceId).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    }
    return mockStore.palaces.find(p => p.id === palaceId) || null;
  },

  async getBundleByShareToken(shareToken) {
    if (!shareToken) return null;
    if (isFirebaseActive()) {
      const snapshot = await firestore.collection("palaces").where("shareToken", "==", shareToken).get();
      if (snapshot.empty) return null;
      const doc = snapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    }
    return mockStore.palaces.find(p => p.shareToken === shareToken) || null;
  },

  async createPalace(data) {
    const id = data.id || `bundle_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const crypto = require("crypto");
    const shareToken = data.shareToken || crypto.createHash("sha256").update(id + Date.now()).digest("hex").slice(0, 10);
    const owner = mockStore.users.find(u => u.id === (data.userId || "user_001"));

    const palace = {
      id,
      userId: data.userId || "user_001",
      authorName: data.authorName || (owner ? owner.name : "Scholar"),
      name: data.name,
      description: data.description || "",
      goal: data.goal || "",
      targetLevel: data.targetLevel || "intermediate",
      visibility: ["private", "unlisted", "global"].includes(data.visibility) ? data.visibility : "private",
      shareToken,
      enable3D: data.enable3D !== undefined ? Boolean(data.enable3D) : true,
      tags: Array.isArray(data.tags) ? data.tags : [],
      forkCount: 0,
      theme: data.theme || "modern_study",
      conceptCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (isFirebaseActive()) {
      await firestore.collection("palaces").doc(palace.id).set(palace);
      return palace;
    }

    mockStore.palaces.push(palace);
    if (mockStore.saveToFile) mockStore.saveToFile();
    return palace;
  },

  async updatePalace(palaceId, updates) {
    if (isFirebaseActive()) {
      await firestore.collection("palaces").doc(palaceId).update({
        ...updates,
        updatedAt: new Date().toISOString()
      });
      const doc = await firestore.collection("palaces").doc(palaceId).get();
      return { id: doc.id, ...doc.data() };
    }

    const index = mockStore.palaces.findIndex(p => p.id === palaceId);
    if (index === -1) return null;
    mockStore.palaces[index] = {
      ...mockStore.palaces[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    if (mockStore.saveToFile) mockStore.saveToFile();
    return mockStore.palaces[index];
  },

  async deletePalace(palaceId) {
    if (isFirebaseActive()) {
      await firestore.collection("palaces").doc(palaceId).delete();
      return true;
    }

    const index = mockStore.palaces.findIndex(p => p.id === palaceId);
    if (index === -1) return false;
    mockStore.palaces.splice(index, 1);
    // Cascade delete concepts, nodes, and edges
    mockStore.concepts = mockStore.concepts.filter(c => c.palaceId !== palaceId);
    if (Array.isArray(mockStore.bundleNodes)) {
      mockStore.bundleNodes = mockStore.bundleNodes.filter(n => n.bundleId !== palaceId);
    }
    if (Array.isArray(mockStore.graphEdges)) {
      mockStore.graphEdges = mockStore.graphEdges.filter(e => e.bundleId !== palaceId);
    }
    if (mockStore.saveToFile) mockStore.saveToFile();
    return true;
  },

  // Hierarchical Curriculum Nodes (Subject -> Unit -> Chapter -> Topic -> Notes)
  async getBundleNodes(bundleId) {
    if (!Array.isArray(mockStore.bundleNodes)) mockStore.bundleNodes = [];
    return mockStore.bundleNodes
      .filter(n => n.bundleId === bundleId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  async getNodeById(nodeId) {
    if (!Array.isArray(mockStore.bundleNodes)) mockStore.bundleNodes = [];
    return mockStore.bundleNodes.find(n => n.id === nodeId) || null;
  },

  async createBundleNode(bundleId, data) {
    if (!Array.isArray(mockStore.bundleNodes)) mockStore.bundleNodes = [];
    const allowedTypes = ["subject", "unit", "chapter", "topic"];
    const node = {
      id: data.id || `node_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      bundleId,
      userId: data.userId || "user_001",
      parentId: data.parentId || null,
      nodeType: allowedTypes.includes(data.nodeType) ? data.nodeType : "topic",
      title: (data.title || "Untitled Note").trim(),
      summary: data.summary ? data.summary.trim() : "",
      contentMarkdown: data.contentMarkdown || "",
      levelExplanations: data.levelExplanations || null,
      linkedConceptId: data.linkedConceptId || null,
      order: typeof data.order === "number" ? data.order : mockStore.bundleNodes.filter(n => n.bundleId === bundleId).length + 1,
      masteryScore: typeof data.masteryScore === "number" ? data.masteryScore : 0,
      feynmanScore: data.feynmanScore ?? null,
      misconceptions: Array.isArray(data.misconceptions) ? data.misconceptions : [],
      tags: Array.isArray(data.tags) ? data.tags : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockStore.bundleNodes.push(node);
    if (mockStore.saveToFile) mockStore.saveToFile();
    return node;
  },

  async updateBundleNode(nodeId, updates) {
    if (!Array.isArray(mockStore.bundleNodes)) mockStore.bundleNodes = [];
    const idx = mockStore.bundleNodes.findIndex(n => n.id === nodeId);
    if (idx === -1) return null;
    mockStore.bundleNodes[idx] = {
      ...mockStore.bundleNodes[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    if (mockStore.saveToFile) mockStore.saveToFile();
    return mockStore.bundleNodes[idx];
  },

  async deleteBundleNode(nodeId) {
    if (!Array.isArray(mockStore.bundleNodes)) mockStore.bundleNodes = [];
    const toDelete = new Set([nodeId]);
    let added = true;
    while (added) {
      added = false;
      for (const n of mockStore.bundleNodes) {
        if (n.parentId && toDelete.has(n.parentId) && !toDelete.has(n.id)) {
          toDelete.add(n.id);
          added = true;
        }
      }
    }
    const before = mockStore.bundleNodes.length;
    mockStore.bundleNodes = mockStore.bundleNodes.filter(n => !toDelete.has(n.id));
    if (Array.isArray(mockStore.graphEdges)) {
      mockStore.graphEdges = mockStore.graphEdges.filter(
        e => !toDelete.has(e.sourceNodeId) && !toDelete.has(e.targetNodeId)
      );
    }
    if (mockStore.saveToFile) mockStore.saveToFile();
    return mockStore.bundleNodes.length < before;
  },

  // Knowledge Graph Edges
  async getGraphEdges(bundleId) {
    if (!Array.isArray(mockStore.graphEdges)) mockStore.graphEdges = [];
    return mockStore.graphEdges.filter(e => e.bundleId === bundleId);
  },

  async createGraphEdge(bundleId, data) {
    if (!Array.isArray(mockStore.graphEdges)) mockStore.graphEdges = [];
    const edge = {
      id: data.id || `edge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      bundleId,
      sourceNodeId: data.sourceNodeId,
      targetNodeId: data.targetNodeId,
      relation: data.relation || "related",
      label: data.label || data.relation || "related",
      createdAt: new Date().toISOString()
    };
    mockStore.graphEdges.push(edge);
    if (mockStore.saveToFile) mockStore.saveToFile();
    return edge;
  },

  async deleteGraphEdge(edgeId) {
    if (!Array.isArray(mockStore.graphEdges)) mockStore.graphEdges = [];
    const before = mockStore.graphEdges.length;
    mockStore.graphEdges = mockStore.graphEdges.filter(e => e.id !== edgeId);
    if (mockStore.saveToFile) mockStore.saveToFile();
    return mockStore.graphEdges.length < before;
  },

  // Concepts
  async getConceptsByPalace(palaceId) {
    if (isFirebaseActive()) {
      const snapshot = await firestore.collection("concepts").where("palaceId", "==", palaceId).get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
    return mockStore.concepts.filter(c => c.palaceId === palaceId);
  },

  async getConceptById(conceptId) {
    if (isFirebaseActive()) {
      const doc = await firestore.collection("concepts").doc(conceptId).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    }
    return mockStore.concepts.find(c => c.id === conceptId) || null;
  },

  async createConcept(palaceId, data) {
    const concept = {
      id: data.id || `concept_${Date.now()}`,
      palaceId,
      userId: data.userId || "user_001",
      title: data.title,
      mnemonic: data.mnemonic || "",
      location: data.location || "entrance",
      modelUrl: data.modelUrl || "",
      modelScale: data.modelScale || { x: 1, y: 1, z: 1 },
      modelRotation: data.modelRotation || { x: 0, y: 0, z: 0 },
      position: data.position || { x: 0, y: 1.5, z: 0 },
      description: data.description || "",
      notes: data.notes || "",
      imageUrl: data.imageUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80",
      tags: data.tags || [],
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

    if (isFirebaseActive()) {
      await firestore.collection("concepts").doc(concept.id).set(concept);
      return concept;
    }

    mockStore.concepts.push(concept);
    const palace = mockStore.palaces.find(p => p.id === palaceId);
    if (palace) palace.conceptCount = (palace.conceptCount || 0) + 1;

    // If quiz question was provided with the concept, add it
    if (data.quizQuestion && data.quizQuestion.question) {
      const q = {
        id: `quiz_${Date.now()}`,
        conceptId: concept.id,
        question: data.quizQuestion.question,
        questionType: "multiple-choice",
        options: data.quizQuestion.options || ["Option A", "Option B", "Option C", "Option D"],
        correctAnswerIndex: data.quizQuestion.correctAnswerIndex || 0,
        explanation: data.quizQuestion.explanation || `Key takeaway for ${concept.title}.`
      };
      mockStore.quizQuestions.push(q);
    }

    if (mockStore.saveToFile) mockStore.saveToFile();
    return concept;
  },

  async updateConcept(conceptId, updates) {
    if (isFirebaseActive()) {
      await firestore.collection("concepts").doc(conceptId).update({
        ...updates,
        updatedAt: new Date().toISOString()
      });
      const doc = await firestore.collection("concepts").doc(conceptId).get();
      return { id: doc.id, ...doc.data() };
    }

    const index = mockStore.concepts.findIndex(c => c.id === conceptId);
    if (index === -1) return null;
    mockStore.concepts[index] = {
      ...mockStore.concepts[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    if (mockStore.saveToFile) mockStore.saveToFile();
    return mockStore.concepts[index];
  },

  async deleteConcept(conceptId) {
    if (isFirebaseActive()) {
      await firestore.collection("concepts").doc(conceptId).delete();
      return true;
    }

    const index = mockStore.concepts.findIndex(c => c.id === conceptId);
    if (index === -1) return false;
    const palaceId = mockStore.concepts[index].palaceId;
    mockStore.concepts.splice(index, 1);
    const palace = mockStore.palaces.find(p => p.id === palaceId);
    if (palace && palace.conceptCount > 0) palace.conceptCount -= 1;
    if (mockStore.saveToFile) mockStore.saveToFile();
    return true;
  },

  // Reviews & SM-2
  async getDueReviews(userId) {
    const now = new Date();
    if (isFirebaseActive()) {
      const snapshot = await firestore.collection("concepts")
        .where("userId", "==", userId)
        .where("sm2.nextReviewDate", "<=", now.toISOString())
        .get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    return mockStore.concepts.filter(c => {
      if (!c.sm2 || !c.sm2.nextReviewDate) return true;
      return new Date(c.sm2.nextReviewDate) <= now;
    });
  },

  async recordReview(data) {
    const review = {
      id: `rev_${Date.now()}`,
      userId: data.userId || "user_001",
      conceptId: data.conceptId,
      quality: data.quality,
      repetitions: data.repetitions,
      easeFactor: data.easeFactor,
      interval: data.interval,
      reviewedAt: new Date().toISOString()
    };

    if (isFirebaseActive()) {
      await firestore.collection("reviews").doc(review.id).set(review);
    } else {
      mockStore.reviews.push(review);
      if (mockStore.saveToFile) mockStore.saveToFile();
    }

    return review;
  },

  // Quizzes
  async getQuizByConcept(conceptId) {
    if (isFirebaseActive()) {
      const snapshot = await firestore.collection("quizzes").where("conceptId", "==", conceptId).get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
    return mockStore.quizQuestions.filter(q => q.conceptId === conceptId);
  },

  async getAllQuizzes() {
    if (isFirebaseActive()) {
      const snapshot = await firestore.collection("quizzes").get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }
    return mockStore.quizQuestions;
  }
};

module.exports = db;

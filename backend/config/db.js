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

  // Palaces
  async getPalaces(userId) {
    if (isFirebaseActive()) {
      let query = firestore.collection("palaces");
      if (userId) query = query.where("userId", "==", userId);
      const snapshot = await query.get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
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

  async createPalace(data) {
    const palace = {
      id: data.id || `palace_${Date.now()}`,
      userId: data.userId || "user_001",
      name: data.name,
      description: data.description || "",
      theme: data.theme || "astronomy",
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
    // Cascade delete concepts
    mockStore.concepts = mockStore.concepts.filter(c => c.palaceId !== palaceId);
    if (mockStore.saveToFile) mockStore.saveToFile();
    return true;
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

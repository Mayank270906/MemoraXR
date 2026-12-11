/**
 * MemoraXR Frontend API Client
 * Connects to Express backend with JWT auth headers, robust error handling, and offline fallbacks
 */

const API = {
  BASE_URL: "/api",

  getToken() {
    return localStorage.getItem("memoraxr_token") || null;
  },

  setToken(token) {
    if (token) {
      localStorage.setItem("memoraxr_token", token);
    } else {
      localStorage.removeItem("memoraxr_token");
    }
  },

  clearToken() {
    localStorage.removeItem("memoraxr_token");
  },

  async request(endpoint, options = {}) {
    try {
      const token = this.getToken();
      const isFormData = options.body instanceof FormData;
      const headers = isFormData
        ? { ...options.headers }
        : { "Content-Type": "application/json", ...options.headers };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`${this.BASE_URL}${endpoint}`, {
        headers,
        ...options
      });

      const data = await response.json();
      if (!response.ok) {
        // If 401 Unauthorized, notify app session expired
        if (response.status === 401 && !endpoint.includes("/login") && !endpoint.includes("/register")) {
          window.dispatchEvent(new CustomEvent("auth-expired"));
        }
        throw new Error(data.message || `API Error: ${response.status}`);
      }
      return data;
    } catch (error) {
      console.warn(`[API] Failure on ${endpoint}:`, error.message);
      throw error;
    }
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Authentication & User Accounts
  // ───────────────────────────────────────────────────────────────────────────
  async register(name, email, password) {
    const res = await this.request("/users/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password })
    });
    if (res.token) this.setToken(res.token);
    return res;
  },

  async login(email, password) {
    const res = await this.request("/users/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    if (res.token) this.setToken(res.token);
    return res;
  },

  async getMe() {
    return this.request("/users/me");
  },

  async updateProfile(data) {
    return this.request("/users/me", {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  async getUser(userId) {
    return this.request(`/users/${userId}`);
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Palaces / 3D Rooms
  // ───────────────────────────────────────────────────────────────────────────
  async getPalaces(userId) {
    const query = userId ? `?userId=${userId}` : "";
    return this.request(`/palaces${query}`);
  },

  async getPalaceById(palaceId) {
    return this.request(`/palaces/${palaceId}`);
  },

  async createPalace(data) {
    return this.request("/palaces", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async updatePalace(palaceId, data) {
    return this.request(`/palaces/${palaceId}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  async deletePalace(palaceId) {
    return this.request(`/palaces/${palaceId}`, {
      method: "DELETE"
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Concepts / Anchors
  // ───────────────────────────────────────────────────────────────────────────
  async getConceptsByPalace(palaceId) {
    return this.request(`/palaces/${palaceId}/concepts`);
  },

  async createConcept(palaceId, data) {
    return this.request(`/palaces/${palaceId}/concepts`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async deleteConcept(conceptId) {
    return this.request(`/concepts/${conceptId}`, {
      method: "DELETE"
    });
  },

  async updateConcept(conceptId, data) {
    return this.request(`/concepts/${conceptId}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3D Models
  // ───────────────────────────────────────────────────────────────────────────
  async getModels() {
    return this.request("/models");
  },

  async uploadModel(formData) {
    return this.request("/models/upload", {
      method: "POST",
      body: formData
    });
  },

  async generate3DModel(formDataOrObj) {
    if (formDataOrObj instanceof FormData) {
      return this.request("/models/generate", {
        method: "POST",
        body: formDataOrObj
      });
    }
    return this.request("/models/generate", {
      method: "POST",
      body: JSON.stringify(formDataOrObj)
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Bundles, Hierarchical Notes & Knowledge Graph
  // ───────────────────────────────────────────────────────────────────────────
  async getBundles(scope = "mine", q = "") {
    const params = new URLSearchParams();
    if (scope) params.append("scope", scope);
    if (q) params.append("q", q);
    return this.request(`/bundles?${params.toString()}`);
  },

  async getBundleById(bundleId, token = "") {
    const qs = token ? `?token=${encodeURIComponent(token)}` : "";
    return this.request(`/bundles/${bundleId}${qs}`);
  },

  async getSharedBundle(shareToken) {
    return this.request(`/bundles/shared/${encodeURIComponent(shareToken)}`);
  },

  async createBundle(data) {
    return this.request("/bundles", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async updateBundle(bundleId, data) {
    return this.request(`/bundles/${bundleId}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  async cloneBundle(bundleId, token = "") {
    return this.request(`/bundles/${bundleId}/clone`, {
      method: "POST",
      body: JSON.stringify({ token })
    });
  },

  async getBundleNodes(bundleId) {
    return this.request(`/bundles/${bundleId}/nodes`);
  },

  async createBundleNode(bundleId, data) {
    return this.request(`/bundles/${bundleId}/nodes`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async updateBundleNode(bundleId, nodeId, data) {
    return this.request(`/bundles/${bundleId}/nodes/${nodeId}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  async deleteBundleNode(bundleId, nodeId) {
    return this.request(`/bundles/${bundleId}/nodes/${nodeId}`, {
      method: "DELETE"
    });
  },

  async getBundleGraph(bundleId) {
    return this.request(`/bundles/${bundleId}/graph`);
  },

  async createGraphEdge(bundleId, data) {
    return this.request(`/bundles/${bundleId}/graph/edges`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async deleteGraphEdge(bundleId, edgeId) {
    return this.request(`/bundles/${bundleId}/graph/edges/${edgeId}`, {
      method: "DELETE"
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Multi-Format Note Import & OCR
  // ───────────────────────────────────────────────────────────────────────────
  async importNotes(formDataOrJson) {
    if (formDataOrJson instanceof FormData) {
      return this.request("/import", { method: "POST", body: formDataOrJson });
    }
    return this.request("/import", {
      method: "POST",
      body: JSON.stringify(formDataOrJson)
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Adaptive Study Loop, Feynman, Auto-Gen & Leaderboard
  // ───────────────────────────────────────────────────────────────────────────
  async getStudyStatus() {
    return this.request("/study/status");
  },

  async getAiConfig() {
    return this.request("/study/config");
  },

  async saveAiConfig(data) {
    return this.request("/study/config", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async testAiConfig() {
    return this.request("/study/config/test", {
      method: "POST"
    });
  },

  async getAdaptivePlan(bundleId = "") {
    const qs = bundleId ? `?bundleId=${encodeURIComponent(bundleId)}` : "";
    return this.request(`/study/adaptive-plan${qs}`);
  },

  async explainTopic(data) {
    return this.request("/study/explain", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async submitFeynman(data) {
    return this.request("/study/feynman", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async getFeynmanHistory(bundleId) {
    return this.request(`/study/feynman/${bundleId}`);
  },

  async generateFlashcards(data) {
    return this.request("/study/generate/flashcards", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async generateTest(data) {
    return this.request("/study/generate/test", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async getInterleavedSession(bundleId, limit = 8) {
    return this.request(`/study/interleaved/${bundleId}?limit=${limit}`);
  },

  async completeInterleavedSession(data) {
    return this.request("/study/interleaved/complete", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async askTutor(data) {
    return this.request("/study/tutor", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async gradeShortAnswer(data) {
    return this.request("/study/grade-answer", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async autoOrganizeBundle(data) {
    return this.request("/study/auto-organize", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async getLeaderboard(sort = "composite") {
    return this.request(`/study/leaderboard?sort=${encodeURIComponent(sort)}`);
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Reviews & SM-2 Spaced Repetition
  // ───────────────────────────────────────────────────────────────────────────
  async getDueReviews(userId) {
    const query = userId ? `?userId=${userId}` : "";
    return this.request(`/reviews/due${query}`);
  },

  async submitReview(conceptId, quality) {
    return this.request("/reviews", {
      method: "POST",
      body: JSON.stringify({ conceptId, quality })
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Tests & Active Recall Quizzes
  // ───────────────────────────────────────────────────────────────────────────
  async getQuizQuestions(conceptId, palaceId, testId) {
    const params = new URLSearchParams();
    if (conceptId) params.append("conceptId", conceptId);
    if (palaceId) params.append("palaceId", palaceId);
    if (testId) params.append("testId", testId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return this.request(`/quiz/questions${qs}`);
  },

  async getTests() {
    return this.request("/quiz/tests");
  },

  async createCustomQuestion(data) {
    return this.request("/quiz/question", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async createCustomTest(data) {
    return this.request("/quiz/test", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async addQuestionToTest(testId, questionData) {
    return this.request(`/quiz/test/${testId}/questions`, {
      method: "POST",
      body: JSON.stringify(questionData)
    });
  },

  async submitQuizAnswer(quizId, selectedAnswerIndex, timeSpentSeconds) {
    return this.request("/quiz/submit", {
      method: "POST",
      body: JSON.stringify({ quizId, selectedAnswerIndex, timeSpentSeconds })
    });
  },

  async submitTest(data) {
    return this.request("/quiz/test-submit", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Flashcards (User-Created & SM-2 Spaced Repetition)
  // ───────────────────────────────────────────────────────────────────────────
  async getFlashcards(filters = {}) {
    const params = new URLSearchParams();
    if (filters.palaceId) params.append("palaceId", filters.palaceId);
    if (filters.conceptId) params.append("conceptId", filters.conceptId);
    if (filters.dueOnly) params.append("dueOnly", "true");
    const qs = params.toString() ? `?${params.toString()}` : "";
    return this.request(`/flashcards${qs}`);
  },

  async createFlashcard(data) {
    return this.request("/flashcards", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async updateFlashcard(cardId, data) {
    return this.request(`/flashcards/${cardId}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  async deleteFlashcard(cardId) {
    return this.request(`/flashcards/${cardId}`, {
      method: "DELETE"
    });
  },

  async reviewFlashcard(cardId, quality, scheduler = "fsrs") {
    return this.request(`/flashcards/${cardId}/review`, {
      method: "POST",
      body: JSON.stringify({ quality, scheduler })
    });
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Decorations (Aesthetic Furniture & Accessories)
  // ───────────────────────────────────────────────────────────────────────────
  async getDecorations(palaceId) {
    return this.request(`/palaces/${palaceId}/decorations`);
  },

  async createDecoration(palaceId, data) {
    return this.request(`/palaces/${palaceId}/decorations`, {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  async updateDecoration(decorId, data) {
    return this.request(`/decorations/${decorId}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  async deleteDecoration(decorId) {
    return this.request(`/decorations/${decorId}`, {
      method: "DELETE"
    });
  }
};

window.API = API;

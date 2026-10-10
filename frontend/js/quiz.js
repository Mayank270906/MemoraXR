/**
 * MemoraXR Active Recall & Spaced Repetition Testing Engine
 * 
 * Includes topic-wise grouping, multi-question test building, dynamic question addition to existing tests,
 * and 100% score mastery badges.
 */

const Quiz = {
  questions: [],
  currentIndex: 0,
  score: 0,
  startTime: null,
  answered: false,
  activeTestId: null,
  activeConceptId: null,
  collectedAnswers: [],

  // Tests cache and active filter
  cachedTopicTests: [],
  cachedCustomTests: [],
  selectedTopicFilter: "all",
  builderQuestionCounter: 0,

  init() {
    this.bindEvents();
    this.initTestBuilder();
  },

  bindEvents() {
    const btnCreateTest = document.getElementById("btn-new-custom-test");
    const modal = document.getElementById("modal-create-test");
    const btnClose = document.getElementById("btn-close-test-modal");
    const btnCancel = document.getElementById("btn-cancel-test");
    const form = document.getElementById("form-create-test");

    const openModal = () => {
      this.populatePalaceDropdown();
      this.initTestBuilder();
      if (modal) modal.classList.add("active");
    };

    const closeModal = () => {
      if (modal) modal.classList.remove("active");
      if (form) form.reset();
      this.initTestBuilder();
    };

    if (btnCreateTest) btnCreateTest.addEventListener("click", openModal);
    if (btnClose) btnClose.addEventListener("click", closeModal);
    if (btnCancel) btnCancel.addEventListener("click", closeModal);

    // Handle Create Test Form Submission (Extracts ALL dynamic questions)
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const title = document.getElementById("test-title").value.trim();
        const palaceId = document.getElementById("test-palace-select").value;
        const description = document.getElementById("test-description") ? document.getElementById("test-description").value.trim() : "";

        const questionRows = document.querySelectorAll(".test-builder-q-card");
        if (questionRows.length === 0) {
          App.showToast("Please add at least one question to your test.", "warning");
          return;
        }

        const questions = [];
        let hasError = false;

        questionRows.forEach((row, idx) => {
          if (hasError) return;
          const promptInput = row.querySelector(".builder-q-prompt");
          const optA = row.querySelector(".builder-q-a");
          const optB = row.querySelector(".builder-q-b");
          const optC = row.querySelector(".builder-q-c");
          const optD = row.querySelector(".builder-q-d");
          const correctSelect = row.querySelector(".builder-q-correct");
          const expInput = row.querySelector(".builder-q-exp");

          const prompt = promptInput ? promptInput.value.trim() : "";
          const a = optA ? optA.value.trim() : "";
          const b = optB ? optB.value.trim() : "";
          const c = optC ? optC.value.trim() : "";
          const d = optD ? optD.value.trim() : "";
          const correctIdx = correctSelect ? parseInt(correctSelect.value) || 0 : 0;
          const exp = expInput ? expInput.value.trim() : "";

          if (!prompt || !a || !b) {
            App.showToast(`Question ${idx + 1} requires a prompt and at least Options A & B.`, "warning");
            hasError = true;
            return;
          }

          questions.push({
            question: prompt,
            options: [a, b, c || "Option C", d || "Option D"],
            correctAnswerIndex: correctIdx,
            explanation: exp || `Recall takeaway for ${title}.`
          });
        });

        const isCommunity = document.getElementById("test-is-community") ? document.getElementById("test-is-community").checked : false;

        if (hasError) return;

        try {
          await API.createCustomTest({ title, palaceId, description, isCommunity, questions });
          App.showToast(isCommunity ? `🌟 Community Test published with ${questions.length} question(s)!` : `✨ Test created with ${questions.length} question(s)!`, "success");
          closeModal();
          this.loadTestsDirectory();
        } catch (err) {
          App.showToast("Failed to create test: " + err.message, "error");
        }
      });
    }

    // Handle Add Question to Existing Test Form
    const formAddQ = document.getElementById("form-add-question-to-test");
    if (formAddQ) {
      formAddQ.addEventListener("submit", async (e) => {
        e.preventDefault();
        const testId = document.getElementById("add-q-target-testid").value;
        const prompt = document.getElementById("add-q-prompt").value.trim();
        const optA = document.getElementById("add-q-opt-a").value.trim();
        const optB = document.getElementById("add-q-opt-b").value.trim();
        const optC = document.getElementById("add-q-opt-c").value.trim();
        const optD = document.getElementById("add-q-opt-d").value.trim();
        const correct = parseInt(document.getElementById("add-q-correct").value) || 0;
        const exp = document.getElementById("add-q-exp").value.trim();

        if (!testId) {
          App.showToast("Target test not specified.", "error");
          return;
        }

        if (!prompt || !optA || !optB) {
          App.showToast("Please provide question prompt and at least Options A and B.", "warning");
          return;
        }

        const questionData = {
          question: prompt,
          options: [optA, optB, optC || "Option C", optD || "Option D"],
          correctAnswerIndex: correct,
          explanation: exp || "Scientific recall verified."
        };

        try {
          await API.addQuestionToTest(testId, questionData);
          App.showToast("➕ Question appended to test successfully!", "success");
          this.closeAddQuestionModal();
          this.loadTestsDirectory();
        } catch (err) {
          App.showToast("Failed to add question: " + err.message, "error");
        }
      });
    }
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Multi-Question Test Builder
  // ───────────────────────────────────────────────────────────────────────────
  initTestBuilder() {
    const container = document.getElementById("test-builder-questions-container");
    if (!container) return;
    container.innerHTML = "";
    this.builderQuestionCounter = 0;
    this.addQuestionRowToBuilder();
  },

  addQuestionRowToBuilder() {
    const container = document.getElementById("test-builder-questions-container");
    if (!container) return;

    this.builderQuestionCounter++;
    const qNum = this.builderQuestionCounter;

    const card = document.createElement("div");
    card.className = "test-builder-q-card";
    card.dataset.questionIndex = qNum;

    card.innerHTML = `
      <div class="test-builder-q-header">
        <span class="test-builder-q-title">Question ${qNum}</span>
        ${qNum > 1 ? `<button type="button" class="btn-remove-q" onclick="Quiz.removeQuestionRow(this)">✕ Remove</button>` : ''}
      </div>

      <div class="form-group" style="margin-bottom:0.75rem;">
        <label class="form-label" style="font-size:0.78rem;">Question Prompt</label>
        <input type="text" class="form-input builder-q-prompt" placeholder="e.g. What is the primary function of this organelle/system?" required>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; margin-bottom:0.75rem;">
        <div>
          <label style="font-size:0.72rem; color:var(--text-muted);">Option A</label>
          <input type="text" class="form-input builder-q-a" placeholder="Option A" required>
        </div>
        <div>
          <label style="font-size:0.72rem; color:var(--text-muted);">Option B</label>
          <input type="text" class="form-input builder-q-b" placeholder="Option B" required>
        </div>
        <div>
          <label style="font-size:0.72rem; color:var(--text-muted);">Option C</label>
          <input type="text" class="form-input builder-q-c" placeholder="Option C (Optional)">
        </div>
        <div>
          <label style="font-size:0.72rem; color:var(--text-muted);">Option D</label>
          <input type="text" class="form-input builder-q-d" placeholder="Option D (Optional)">
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 2fr; gap:0.75rem;">
        <div>
          <label class="form-label" style="font-size:0.75rem;">Correct Option</label>
          <select class="form-select builder-q-correct">
            <option value="0">Option A</option>
            <option value="1">Option B</option>
            <option value="2">Option C</option>
            <option value="3">Option D</option>
          </select>
        </div>
        <div>
          <label class="form-label" style="font-size:0.75rem;">Scientific Explanation</label>
          <input type="text" class="form-input builder-q-exp" placeholder="Why this option is correct...">
        </div>
      </div>
    `;

    container.appendChild(card);
    this.updateBuilderCount();
  },

  removeQuestionRow(btn) {
    const card = btn.closest(".test-builder-q-card");
    if (card) {
      card.remove();
      this.reindexBuilderQuestions();
    }
  },

  reindexBuilderQuestions() {
    const rows = document.querySelectorAll(".test-builder-q-card");
    this.builderQuestionCounter = rows.length;
    rows.forEach((row, idx) => {
      const title = row.querySelector(".test-builder-q-title");
      if (title) title.textContent = `Question ${idx + 1}`;
    });
    this.updateBuilderCount();
  },

  updateBuilderCount() {
    const badge = document.getElementById("test-builder-q-count");
    const rows = document.querySelectorAll(".test-builder-q-card");
    if (badge) badge.textContent = rows.length;
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Add Question to Existing Test Modal
  // ───────────────────────────────────────────────────────────────────────────
  openAddQuestionModal(testId, testTitle) {
    const modal = document.getElementById("modal-add-question-to-test");
    const targetInput = document.getElementById("add-q-target-testid");
    const subtitle = document.getElementById("modal-add-q-test-subtitle");
    const form = document.getElementById("form-add-question-to-test");

    if (form) form.reset();
    if (targetInput) targetInput.value = testId;
    if (subtitle) subtitle.textContent = `Adding question to "${testTitle || 'Selected Test'}"`;
    if (modal) modal.classList.add("active");
  },

  closeAddQuestionModal() {
    const modal = document.getElementById("modal-add-question-to-test");
    const form = document.getElementById("form-add-question-to-test");
    if (modal) modal.classList.remove("active");
    if (form) form.reset();
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Topic-wise Tests Directory & Grouping
  // ───────────────────────────────────────────────────────────────────────────
  async populatePalaceDropdown() {
    const select = document.getElementById("test-palace-select");
    if (!select) return;

    try {
      const res = await API.getPalaces();
      const palaces = res.palaces || [];
      select.innerHTML = `<option value="">-- General Topic Test --</option>` +
        palaces.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
    } catch (_) {}
  },

  async loadTestsDirectory() {
    try {
      const res = await API.getTests();
      this.cachedTopicTests = res.topicTests || [];
      this.cachedCustomTests = res.customTests || [];

      this.renderTopicFilters();
      this.renderGroupedTests();
    } catch (err) {
      console.warn("[Quiz] Error loading tests:", err);
    }
  },

  filterByTopic(topicKey) {
    this.selectedTopicFilter = topicKey;

    // Update filter buttons
    const btns = document.querySelectorAll(".topic-filter-btn");
    btns.forEach(b => {
      if (b.dataset.topic === topicKey) {
        b.classList.add("active");
      } else {
        b.classList.remove("active");
      }
    });

    this.renderGroupedTests();
  },

  renderTopicFilters() {
    const filterContainer = document.getElementById("test-topic-filters");
    if (!filterContainer) return;

    const allTests = [...this.cachedTopicTests, ...this.cachedCustomTests];
    
    // Extract unique topics
    const topicMap = new Map();
    allTests.forEach(t => {
      const topic = t.topicName || "General Science";
      topicMap.set(topic, (topicMap.get(topic) || 0) + 1);
    });

    let buttonsHTML = `
      <button class="topic-filter-btn ${this.selectedTopicFilter === 'all' ? 'active' : ''}" data-topic="all" onclick="Quiz.filterByTopic('all')">
        🌐 All Topics (${allTests.length})
      </button>
    `;

    topicMap.forEach((count, topicName) => {
      const isActive = this.selectedTopicFilter === topicName;
      buttonsHTML += `
        <button class="topic-filter-btn ${isActive ? 'active' : ''}" data-topic="${topicName}" onclick="Quiz.filterByTopic('${topicName.replace(/'/g, "\\'")}')">
          📚 ${topicName} (${count})
        </button>
      `;
    });

    filterContainer.innerHTML = buttonsHTML;

    // Update Summary Stats
    const statsContainer = document.getElementById("tests-summary-stats");
    if (statsContainer) {
      const totalTests = allTests.length;
      const totalMastered = allTests.filter(t => t.isMastered).length;
      statsContainer.innerHTML = `
        <span>🏆 <strong>${totalMastered}</strong> / ${totalTests} Tests Mastered (100%)</span>
      `;
    }
  },

  renderGroupedTests() {
    const container = document.getElementById("tests-directory-grid");
    if (!container) return;

    const allTests = [...this.cachedTopicTests, ...this.cachedCustomTests];

    if (allTests.length === 0) {
      container.innerHTML = `
        <div class="glass-card" style="text-align:center; padding:3rem 2rem; color:var(--text-muted);">
          <div style="font-size:2.5rem; margin-bottom:0.75rem;">🧠</div>
          <h3 style="color:var(--text-primary); margin-bottom:0.5rem;">No Active Tests Found</h3>
          <p style="margin-bottom:1.5rem;">Create your first custom recall test or explore 3D rooms to unlock topic challenges!</p>
          <button class="btn btn-primary btn-sm" onclick="document.getElementById('btn-new-custom-test').click()">➕ Create Test</button>
        </div>
      `;
      return;
    }

    // Filter tests by selected topic if not 'all'
    const filteredTests = (this.selectedTopicFilter === "all")
      ? allTests
      : allTests.filter(t => (t.topicName || "General Science") === this.selectedTopicFilter);

    if (filteredTests.length === 0) {
      container.innerHTML = `
        <div class="glass-card" style="text-align:center; padding:2rem; color:var(--text-muted);">
          No tests found for topic: <strong>${this.selectedTopicFilter}</strong>.
        </div>
      `;
      return;
    }

    // Group filtered tests by topicName
    const groups = {};
    filteredTests.forEach(t => {
      const topic = t.topicName || "General Science";
      if (!groups[topic]) groups[topic] = [];
      groups[topic].push(t);
    });

    // Render grouped sections
    container.innerHTML = Object.keys(groups).map(topicName => {
      const testsInTopic = groups[topicName];
      const masteredCount = testsInTopic.filter(t => t.isMastered).length;
      const totalCount = testsInTopic.length;
      const isTopicFullyMastered = masteredCount === totalCount && totalCount > 0;

      return `
        <div class="topic-group-section">
          <div class="topic-group-header">
            <div class="topic-group-title">
              <span>🏛️ ${topicName}</span>
              ${isTopicFullyMastered ? `<span class="tag-badge emerald" style="font-size:0.72rem;">✨ ALL MASTERED</span>` : ''}
            </div>
            <div style="display:flex; align-items:center; gap:0.75rem;">
              <span class="topic-group-badge">
                🏆 ${masteredCount} / ${totalCount} Mastered (100%)
              </span>
            </div>
          </div>

          <div class="tests-grid">
            ${testsInTopic.map(t => {
              const isMastered = t.isMastered;
              const safeTitle = (t.title || "Recall Test").replace(/'/g, "\\'");
              return `
                <div class="glass-card test-card-item">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.75rem; flex-wrap:wrap; gap:0.4rem;">
                    <div style="display:flex; gap:0.4rem; align-items:center;">
                      <span class="tag-badge ${isMastered ? 'emerald' : 'cyan'}" style="font-size:0.75rem;">
                        ${isMastered ? '🏆 MASTERED (100%)' : (t.bestScore !== null ? `Best: ${t.bestScore}%` : '⚡ Unattempted')}
                      </span>
                      ${t.isCommunity ? `<span class="tag-badge" style="background:rgba(168,85,247,0.15); border:1px solid rgba(168,85,247,0.4); color:#c084fc; font-size:0.72rem;">🌐 Community</span>` : ''}
                    </div>
                    <span style="font-size:0.78rem; color:var(--text-muted); font-weight:600;">
                      📝 ${t.questionCount || 1} Question${(t.questionCount || 1) > 1 ? 's' : ''}
                    </span>
                  </div>

                  <h3 style="font-size:1.15rem; margin-bottom:0.3rem; color:var(--text-primary); line-height:1.3;">${t.title}</h3>
                  ${t.authorName ? `<div style="font-size:0.75rem; color:var(--accent-secondary); margin-bottom:0.4rem;">👤 Published by ${t.authorName}</div>` : ''}
                  <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:1.25rem; line-height:1.4;">${t.description || 'Test your active recall on this spatial memory topic.'}</p>
                  
                  <div style="margin-top:auto; display:flex; flex-direction:column; gap:0.6rem; border-top:1px solid var(--border-subtle); padding-top:0.75rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <span style="font-size:0.75rem; color:${isMastered ? 'var(--success)' : 'var(--warning)'}; font-weight:600;">
                        ${isMastered ? '✓ 100% Score Earned' : '⚡ 100% Required for Mastery'}
                      </span>
                      <button class="btn btn-secondary btn-sm" style="font-size:0.75rem; padding:0.25rem 0.55rem;" onclick="Quiz.openAddQuestionModal('${t.id}', '${safeTitle}')" title="Add more questions to this test">
                        ➕ Add Q
                      </button>
                    </div>

                    <button class="btn btn-primary btn-sm" style="width:100%;" onclick="Quiz.startSpecificTest('${t.conceptId || ''}', '${t.id}')">
                      ${isMastered ? '🔄 Re-Test Recall' : '⚡ Start Test'}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }).join("");
  },

  async startSpecificTest(conceptId, testId) {
    this.activeConceptId = conceptId || null;
    this.activeTestId = testId || null;
    App.navigateTo("quiz-player");
    await this.initQuiz(conceptId, testId);
  },

  async initQuiz(conceptId = null, testId = null) {
    try {
      const res = await API.getQuizQuestions(conceptId, null, testId);
      this.questions = res.questions || [];
      this.currentIndex = 0;
      this.score = 0;
      this.collectedAnswers = [];
      this.renderQuestion();
    } catch (err) {
      console.error("[Quiz] Failed to load quiz questions:", err);
      App.showToast("Failed to load quiz questions.", "error");
    }
  },

  renderQuestion() {
    this.answered = false;
    this.startTime = Date.now();

    const qNum = document.getElementById("quiz-q-num");
    const qTotal = document.getElementById("quiz-q-total");
    const qText = document.getElementById("quiz-question-text");
    const optionsContainer = document.getElementById("quiz-options-container");
    const feedbackBox = document.getElementById("quiz-feedback");
    const nextBtn = document.getElementById("quiz-btn-next");
    const progressFill = document.getElementById("quiz-progress-fill");

    if (!this.questions.length || this.currentIndex >= this.questions.length) {
      this.renderCompletionScreen();
      return;
    }

    const currentQ = this.questions[this.currentIndex];

    if (qNum) qNum.textContent = this.currentIndex + 1;
    if (qTotal) qTotal.textContent = this.questions.length;
    if (qText) qText.textContent = currentQ.question;
    if (progressFill) {
      const pct = Math.round(((this.currentIndex) / this.questions.length) * 100);
      progressFill.style.width = `${pct}%`;
    }

    if (feedbackBox) {
      feedbackBox.classList.remove("show");
      feedbackBox.innerHTML = "";
    }

    if (nextBtn) {
      nextBtn.style.display = "none";
      nextBtn.onclick = () => {
        this.currentIndex++;
        this.renderQuestion();
      };
    }

    if (optionsContainer) {
      optionsContainer.innerHTML = "";
      currentQ.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.className = "quiz-option-btn";
        btn.innerHTML = `<strong>${String.fromCharCode(65 + idx)}.</strong> <span>${opt}</span>`;
        btn.addEventListener("click", () => this.handleAnswer(currentQ.id, idx, btn));
        optionsContainer.appendChild(btn);
      });
    }
  },

  async handleAnswer(quizId, selectedIdx, clickedBtn) {
    if (this.answered) return;
    this.answered = true;

    const timeSpent = Math.round((Date.now() - this.startTime) / 1000);
    const buttons = document.querySelectorAll(".quiz-option-btn");
    buttons.forEach(b => b.disabled = true);

    try {
      const result = await API.submitQuizAnswer(quizId, selectedIdx, timeSpent);
      
      this.collectedAnswers.push({
        quizId,
        selectedAnswerIndex: selectedIdx,
        isCorrect: result.isCorrect
      });

      if (result.isCorrect) {
        clickedBtn.classList.add("correct");
        this.score++;
      } else {
        clickedBtn.classList.add("incorrect");
        if (buttons[result.correctAnswerIndex]) {
          buttons[result.correctAnswerIndex].classList.add("correct");
        }
      }

      // Display Detailed Feedback & SM-2 Telemetry
      const feedbackBox = document.getElementById("quiz-feedback");
      if (feedbackBox) {
        feedbackBox.innerHTML = `
          <div style="font-weight: 700; color: ${result.isCorrect ? 'var(--success)' : 'var(--danger)'}; margin-bottom: 0.35rem;">
            ${result.isCorrect ? '✅ Correct Recall!' : '❌ Incorrect Recall'}
          </div>
          <div style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 0.5rem;">
            ${result.explanation}
          </div>
          ${result.sm2 ? `
            <div style="font-size: 0.8rem; background: rgba(99, 102, 241, 0.15); padding: 0.4rem 0.75rem; border-radius: 6px; color: var(--accent-secondary);">
              🧠 <strong>SM-2 Update</strong>: Reps: ${result.sm2.repetitions} | Interval: ${result.sm2.interval}d | EF: ${result.sm2.easeFactor}
            </div>
          ` : ''}
        `;
        feedbackBox.classList.add("show");
      }

      const nextBtn = document.getElementById("quiz-btn-next");
      if (nextBtn) {
        nextBtn.style.display = "inline-flex";
        nextBtn.textContent = (this.currentIndex === this.questions.length - 1) ? "View Test Results" : "Next Question →";
      }
    } catch (err) {
      console.error("[Quiz] Error submitting answer:", err);
      App.showToast("Error recording quiz answer", "error");
    }
  },

  async renderCompletionScreen() {
    const qText = document.getElementById("quiz-question-text");
    const optionsContainer = document.getElementById("quiz-options-container");
    const feedbackBox = document.getElementById("quiz-feedback");
    const nextBtn = document.getElementById("quiz-btn-next");
    const progressFill = document.getElementById("quiz-progress-fill");

    if (progressFill) progressFill.style.width = "100%";
    if (qText) qText.textContent = "🏆 Active Recall Test Complete!";

    const total = this.questions.length || 1;
    const percentage = Math.round((this.score / total) * 100);
    const isMastered = (percentage === 100);

    // If active test, submit to backend
    if (this.activeTestId || this.activeConceptId) {
      try {
        await API.submitTest({
          testId: this.activeTestId,
          conceptId: this.activeConceptId,
          answers: this.collectedAnswers
        });
      } catch (_) {}
    }

    // Refresh user profile telemetry
    if (FirebaseClient.refreshProfile) FirebaseClient.refreshProfile();

    if (optionsContainer) {
      optionsContainer.innerHTML = `
        <div style="text-align: center; padding: 2rem 0;">
          <div style="font-size: 3.5rem; font-family: var(--font-heading); font-weight: 800; background: ${isMastered ? 'linear-gradient(135deg, #10b981, #06b6d4)' : 'var(--accent-gradient)'}; -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
            ${percentage}%
          </div>
          
          ${isMastered ? `
            <div style="margin: 1rem auto; padding: 0.75rem 1.25rem; background: rgba(16, 185, 129, 0.15); border: 1.5px solid var(--success); border-radius: 10px; max-width: 480px; box-shadow: var(--success-glow);">
              <div style="font-size: 1.25rem; font-weight: 800; color: var(--success);">🏆 TOPIC OFFICIALLY MASTERED!</div>
              <p style="font-size: 0.9rem; color: var(--text-primary); margin-top: 0.25rem;">
                You achieved a flawless 100% active recall score. This concept is now recorded in your permanently mastered knowledge base.
              </p>
            </div>
          ` : `
            <div style="margin: 1rem auto; padding: 0.6rem 1rem; background: rgba(245, 158, 11, 0.12); border: 1px solid var(--warning); border-radius: 8px; max-width: 450px; color: #f59e0b; font-size: 0.88rem;">
              ⚡ <em>Scoring 100% on this test is required to unlock Topic Mastery. Review your mnemonic in the 3D room and try again!</em>
            </div>
          `}

          <p style="color: var(--text-secondary); font-size: 1.05rem; margin-top: 0.75rem;">
            You correctly recalled <strong>${this.score}</strong> out of <strong>${this.questions.length}</strong> questions.
          </p>

          <div style="margin-top: 2rem; display: flex; justify-content: center; gap: 1rem; flex-wrap: wrap;">
            <button class="btn btn-secondary" onclick="App.navigateTo('scene')">🏛️ Return to 3D Palace</button>
            <button class="btn btn-outline-cyan" onclick="App.navigateTo('quiz')">📋 Tests Directory</button>
            <button class="btn btn-primary" onclick="App.navigateTo('dashboard')">📊 View True Telemetry</button>
          </div>
        </div>
      `;
    }

    if (feedbackBox) feedbackBox.style.display = "none";
    if (nextBtn) nextBtn.style.display = "none";
  }
};

window.Quiz = Quiz;

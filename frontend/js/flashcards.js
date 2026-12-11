/**
 * MemoraXR Flashcards System & SM-2 Spaced Repetition Study Engine
 */

const Flashcards = {
  list: [],
  studyQueue: [],
  currentStudyIndex: 0,
  isFlipped: false,
  scheduler: "fsrs", // "fsrs" | "sm2"

  init() {
    this.bindEvents();
    const schedSel = document.getElementById("fc-scheduler-select");
    if (schedSel) {
      schedSel.value = this.scheduler;
      schedSel.addEventListener("change", (e) => {
        this.scheduler = e.target.value;
        const badge = document.getElementById("study-scheduler-badge");
        if (badge) badge.textContent = this.scheduler === "fsrs" ? "FSRS-6 Adaptive Recall" : "SM-2 Spaced Recall";
        if (this.studyQueue.length > 0 && this.currentStudyIndex < this.studyQueue.length) {
          this.updateIntervalPreviews(this.studyQueue[this.currentStudyIndex]);
        }
      });
    }
  },

  bindEvents() {
    // Navigation to create flashcard
    const btnNew = document.getElementById("btn-new-flashcard");
    const modal = document.getElementById("modal-create-flashcard");
    const btnClose = document.getElementById("btn-close-flashcard-modal");
    const btnCancel = document.getElementById("btn-cancel-flashcard");
    const form = document.getElementById("form-create-flashcard");

    const openModal = () => {
      this.populatePalaceDropdown();
      if (modal) modal.classList.add("active");
    };

    const closeModal = () => {
      if (modal) modal.classList.remove("active");
      if (form) form.reset();
    };

    if (btnNew) btnNew.addEventListener("click", openModal);
    if (btnClose) btnClose.addEventListener("click", closeModal);
    if (btnCancel) btnCancel.addEventListener("click", closeModal);

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const front = document.getElementById("fc-front").value.trim();
        const back = document.getElementById("fc-back").value.trim();
        const hint = document.getElementById("fc-hint").value.trim();
        const palaceId = document.getElementById("fc-palace-select").value;
        const tags = document.getElementById("fc-tags").value.trim();

        if (!front || !back) {
          App.showToast("Please provide both front question and back answer.", "error");
          return;
        }

        try {
          await API.createFlashcard({ front, back, hint, palaceId, tags });
          App.showToast("✨ Flashcard created successfully!", "success");
          closeModal();
          this.loadFlashcards();
        } catch (err) {
          App.showToast("Failed to create flashcard: " + err.message, "error");
        }
      });
    }

    // Study Player buttons
    const cardEl = document.getElementById("study-card-inner");
    if (cardEl) {
      cardEl.addEventListener("click", () => this.flipCard());
    }

    const flipBtn = document.getElementById("fc-flip-btn");
    if (flipBtn) {
      flipBtn.addEventListener("click", () => this.flipCard());
    }

    // SM-2 rating buttons
    document.querySelectorAll("[data-sm2-quality]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const quality = parseInt(e.currentTarget.getAttribute("data-sm2-quality"));
        this.submitStudyResponse(quality);
      });
    });

    // Spacebar to flip card
    document.addEventListener("keydown", (e) => {
      if (e.code === "Space" && App.currentScreen === "flashcards-study") {
        e.preventDefault();
        this.flipCard();
      }
    });
  },

  async populatePalaceDropdown() {
    const select = document.getElementById("fc-palace-select");
    if (!select) return;

    try {
      const res = await API.getPalaces();
      const palaces = res.palaces || [];
      select.innerHTML = `<option value="">-- General / No Specific Room --</option>` +
        palaces.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
    } catch (_) {}
  },

  async loadFlashcards(filter = "all") {
    try {
      const filters = {};
      if (filter === "due") filters.dueOnly = true;

      const res = await API.getFlashcards(filters);
      this.list = res.flashcards || [];

      this.renderFlashcardsGrid();
      this.updateCounters();
    } catch (err) {
      console.warn("[Flashcards] Error loading:", err.message);
    }
  },

  renderFlashcardsGrid() {
    const container = document.getElementById("flashcards-grid");
    if (!container) return;

    if (this.list.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
          <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">🗂️</div>
          <h3>No Flashcards Found</h3>
          <p style="margin-top: 0.25rem;">Create your own custom flashcards with SM-2 spaced repetition for active recall.</p>
          <button class="btn btn-primary btn-sm" style="margin-top: 1rem;" onclick="document.getElementById('btn-new-flashcard').click()">➕ Create Your First Flashcard</button>
        </div>
      `;
      return;
    }

    const nowIso = new Date().toISOString();

    container.innerHTML = this.list.map(card => {
      const isDue = !card.sm2?.nextReviewDate || card.sm2.nextReviewDate <= nowIso;
      const reps = card.sm2?.repetitions || 0;
      const interval = card.sm2?.interval || 0;

      return `
        <div class="glass-card flashcard-preview-item">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem;">
            <span class="tag-badge ${isDue ? 'amber' : 'emerald'}" style="font-size: 0.75rem;">
              ${isDue ? '⚡ Due for Recall' : `Next in ${interval}d`}
            </span>
            <span style="font-size: 0.78rem; color: var(--text-muted);">Reps: ${reps}</span>
          </div>
          <h4 style="font-size: 1.05rem; margin-bottom: 0.5rem; color: var(--text-primary); line-height: 1.4;">${card.front}</h4>
          <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 1rem; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${card.back}</p>
          ${card.hint ? `<div style="font-size: 0.78rem; color: var(--accent-secondary); margin-bottom: 0.75rem;">💡 Hint: ${card.hint}</div>` : ''}
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-subtle); padding-top: 0.75rem; margin-top: auto;">
            <button class="btn btn-outline-cyan btn-sm" onclick="Flashcards.startSingleStudy('${card.id}')">📖 Review</button>
            <button class="btn btn-danger btn-sm" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;" onclick="Flashcards.deleteCard('${card.id}')">🗑️</button>
          </div>
        </div>
      `;
    }).join("");
  },

  updateCounters() {
    const dueCount = this.list.filter(f => !f.sm2?.nextReviewDate || f.sm2.nextReviewDate <= new Date().toISOString()).length;
    const dueLabel = document.getElementById("fc-due-badge-count");
    if (dueLabel) dueLabel.textContent = dueCount;
    const totalLabel = document.getElementById("fc-total-badge-count");
    if (totalLabel) totalLabel.textContent = this.list.length;
  },

  async deleteCard(cardId) {
    if (!confirm("Are you sure you want to delete this flashcard?")) return;
    try {
      await API.deleteFlashcard(cardId);
      App.showToast("Flashcard deleted.", "info");
      this.loadFlashcards();
    } catch (err) {
      App.showToast("Failed: " + err.message, "error");
    }
  },

  // ───────────────────────────────────────────────────────────────────────────
  // Study Player Mode
  // ───────────────────────────────────────────────────────────────────────────
  startStudySession(dueOnly = false) {
    const nowIso = new Date().toISOString();
    let queue = this.list;
    if (dueOnly) {
      queue = queue.filter(f => !f.sm2?.nextReviewDate || f.sm2.nextReviewDate <= nowIso);
    }

    if (queue.length === 0) {
      App.showToast("🎉 No flashcards due right now! Great job on your spaced repetition.", "success");
      return;
    }

    this.studyQueue = [...queue];
    this.currentStudyIndex = 0;
    App.navigateTo("flashcards-study");
    this.showCurrentStudyCard();
  },

  startSingleStudy(cardId) {
    const card = this.list.find(c => c.id === cardId);
    if (!card) return;
    this.studyQueue = [card];
    this.currentStudyIndex = 0;
    App.navigateTo("flashcards-study");
    this.showCurrentStudyCard();
  },

  showCurrentStudyCard() {
    this.isFlipped = false;
    const card = this.studyQueue[this.currentStudyIndex];
    if (!card) {
      this.completeStudySession();
      return;
    }

    const cardInner = document.getElementById("study-card-inner");
    if (cardInner) cardInner.classList.remove("flipped");

    const frontEl = document.getElementById("study-card-front-text");
    const backEl = document.getElementById("study-card-back-text");
    const hintEl = document.getElementById("study-card-hint");
    const stepEl = document.getElementById("study-step-indicator");
    const progressFill = document.getElementById("study-progress-fill");

    if (frontEl) frontEl.textContent = card.front;
    if (backEl) backEl.textContent = card.back;
    if (hintEl) {
      hintEl.textContent = card.hint ? `💡 Hint: ${card.hint}` : "";
      hintEl.style.display = card.hint ? "block" : "none";
    }

    if (stepEl) {
      stepEl.textContent = `Card ${this.currentStudyIndex + 1} of ${this.studyQueue.length}`;
    }

    if (progressFill) {
      const pct = Math.round(((this.currentStudyIndex) / this.studyQueue.length) * 100);
      progressFill.style.width = `${pct}%`;
    }

    // Toggle response controls vs flip button
    const flipBtn = document.getElementById("fc-flip-btn");
    const sm2Controls = document.getElementById("study-sm2-controls");

    if (flipBtn) flipBtn.style.display = "inline-flex";
    if (sm2Controls) sm2Controls.style.display = "none";

    this.updateIntervalPreviews(card);
  },

  updateIntervalPreviews(card) {
    const previews = card?.intervalPreviews?.[this.scheduler] || {};
    document.querySelectorAll("[data-sm2-quality]").forEach(btn => {
      const q = btn.getAttribute("data-sm2-quality");
      const small = btn.querySelector("small");
      if (small && previews[q]) {
        small.textContent = previews[q];
      }
    });
  },

  flipCard() {
    this.isFlipped = !this.isFlipped;
    const cardInner = document.getElementById("study-card-inner");
    if (cardInner) {
      cardInner.classList.toggle("flipped", this.isFlipped);
    }

    const flipBtn = document.getElementById("fc-flip-btn");
    const sm2Controls = document.getElementById("study-sm2-controls");

    if (this.isFlipped) {
      if (flipBtn) flipBtn.style.display = "none";
      if (sm2Controls) sm2Controls.style.display = "flex";
    } else {
      if (flipBtn) flipBtn.style.display = "inline-flex";
      if (sm2Controls) sm2Controls.style.display = "none";
    }
  },

  async submitStudyResponse(quality) {
    const card = this.studyQueue[this.currentStudyIndex];
    if (!card) return;

    try {
      const res = await API.reviewFlashcard(card.id, quality, this.scheduler);
      if (res && res.sm2) {
        card.sm2 = res.sm2;
      }
      if (res && res.fsrs) {
        card.fsrs = res.fsrs;
      }
      if (res && res.intervalPreviews) {
        card.intervalPreviews = res.intervalPreviews;
      }
    } catch (_) {}

    this.currentStudyIndex++;
    if (this.currentStudyIndex < this.studyQueue.length) {
      this.showCurrentStudyCard();
    } else {
      this.completeStudySession();
    }
  },

  completeStudySession() {
    const progressFill = document.getElementById("study-progress-fill");
    if (progressFill) progressFill.style.width = "100%";

    App.showToast("🎉 Deck completed! Spaced repetition schedules updated.", "success");
    // Refresh user telemetry and stats
    if (FirebaseClient.refreshProfile) FirebaseClient.refreshProfile();
    App.navigateTo("flashcards");
  }
};

window.Flashcards = Flashcards;

/**
 * MemoraXR Master Single Page Application Router & State Manager
 */

const App = {
  currentScreen: "auth",
  palacesList: [],

  init() {
    console.log("[MemoraXR] Initializing Astronomy & Biology 3D WebXR Revamp with Real Auth & Spaced Repetition...");
    FirebaseClient.init();
    Auth.init();
    Builder.init();
    if (typeof Decorations !== 'undefined') {
      Decorations.init();
    }
    if (typeof Flashcards !== 'undefined') {
      Flashcards.init();
    }
    if (typeof Quiz !== 'undefined') {
      Quiz.init();
    }
    this.bindNavigation();

    // Check user session
    const user = FirebaseClient.getCurrentUser();
    if (user) {
      this.navigateTo("dashboard");
    } else {
      this.navigateTo("auth");
    }
  },

  bindNavigation() {
    // Nav Links
    document.querySelectorAll("[data-navigate]").forEach(el => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        const target = el.getAttribute("data-navigate");
        this.navigateTo(target);
      });
    });

    // Locus Quick Teleport dropdown
    const locusSelect = document.getElementById("locus-quick-jump");
    if (locusSelect) {
      locusSelect.addEventListener("change", (e) => {
        if (e.target.value) {
          Palace.teleportToLocus(e.target.value);
        }
      });
    }

    // Start Walkthrough Button
    const walkthroughBtn = document.getElementById("btn-start-walkthrough");
    if (walkthroughBtn) {
      walkthroughBtn.addEventListener("click", () => {
        const concepts = (Palace.currentPalace && Palace.currentPalace.concepts) ? Palace.currentPalace.concepts : [];
        Walkthrough.startTour(concepts);
      });
    }

    // Walkthrough Next/Prev buttons
    const wtNext = document.getElementById("wt-next");
    const wtPrev = document.getElementById("wt-prev");
    const wtClose = document.getElementById("wt-close");
    const wtQuiz = document.getElementById("wt-quiz");

    if (wtNext) wtNext.addEventListener("click", () => Walkthrough.next());
    if (wtPrev) wtPrev.addEventListener("click", () => Walkthrough.prev());
    if (wtClose) wtClose.addEventListener("click", () => Walkthrough.stopTour());
    if (wtQuiz) {
      wtQuiz.addEventListener("click", () => {
        const activeConcept = Walkthrough.concepts[Walkthrough.currentIndex];
        Walkthrough.stopTour();
        this.startSpecificQuiz(activeConcept ? activeConcept.id : null);
      });
    }

    // HUD Close Button
    const hudClose = document.getElementById("hud-close-btn");
    if (hudClose) hudClose.addEventListener("click", () => Hotspots.closeHUD());

    // HUD Quiz Button
    const hudQuiz = document.getElementById("hud-test-recall-btn");
    if (hudQuiz) {
      hudQuiz.addEventListener("click", () => {
        const concept = Hotspots.selectedConcept;
        Hotspots.closeHUD();
        this.startSpecificQuiz(concept ? concept.id : null);
      });
    }

    // Edit Mode toggle
    const editModeBtn = document.getElementById("btn-edit-mode");
    if (editModeBtn) {
      editModeBtn.addEventListener("click", () => EditMode.toggle());
    }

    // Keyboard 'Escape' key to close HUD, edit panel, and modals
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (typeof Hotspots !== 'undefined') Hotspots.closeHUD();
        if (typeof EditMode !== 'undefined' && EditMode.active) EditMode.toggle();
        document.querySelectorAll(".modal-overlay.active").forEach(m => m.classList.remove("active"));
      }
    });
  },

  navigateTo(screenId) {
    this.currentScreen = screenId;

    // Toggle screen views
    document.querySelectorAll(".screen-view").forEach(view => {
      view.classList.remove("active");
    });

    const targetView = document.getElementById(`screen-${screenId}`);
    if (targetView) {
      targetView.classList.add("active");
    }

    // Update active nav link
    document.querySelectorAll(".nav-link").forEach(link => {
      link.classList.toggle("active", link.getAttribute("data-navigate") === screenId);
    });

    // Handle Navbar visibility (hide on auth screen)
    const navbar = document.getElementById("main-navbar");
    if (navbar) {
      navbar.style.display = (screenId === "auth") ? "none" : "flex";
    }

    // Screen specific data loading
    if (screenId === "dashboard") {
      this.loadDashboardData();
    } else if (screenId === "palaces") {
      this.loadPalacesList();
    } else if (screenId === "scene") {
      const activeId = (Palace.currentPalace && Palace.currentPalace.id) ? Palace.currentPalace.id : null;
      this.renderSceneRoomSwitcher();
      Palace.loadPalace(activeId);
      // Trigger A-Frame Canvas recalculation on screen show
      setTimeout(() => {
        const scene = document.querySelector("a-scene");
        if (scene && scene.resize) {
          scene.resize();
        }
        window.dispatchEvent(new Event("resize"));
      }, 100);
    } else if (screenId === "flashcards") {
      Flashcards.loadFlashcards();
    } else if (screenId === "quiz") {
      Quiz.loadTestsDirectory();
    } else if (screenId === "progress") {
      Progress.loadProgress();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  async loadDashboardData() {
    try {
      let meRes = null;
      try {
        meRes = await API.getMe();
      } catch (_) {}

      const user = (meRes && meRes.user) ? meRes.user : (FirebaseClient.getCurrentUser() || {});
      const stats = user.stats || {};

      let dueConceptsCount = 0;
      try {
        const dueRes = await API.getDueReviews();
        dueConceptsCount = (dueRes.dueConcepts || []).length;
      } catch (_) {}

      let dueFlashcardsCount = 0;
      try {
        const fcRes = await API.getFlashcards({ dueOnly: true });
        dueFlashcardsCount = (fcRes.flashcards || []).length;
      } catch (_) {}

      try {
        const palacesRes = await API.getPalaces();
        this.palacesList = palacesRes.palaces || [];
      } catch (_) {
        this.palacesList = [];
      }

      // Update Dashboard Hero Greeting
      const greeting = document.getElementById("dash-user-name");
      if (greeting) greeting.textContent = user.name || "Scientist";

      // Update Stat Cards with TRUE dynamic telemetry
      const dueElem = document.getElementById("dash-due-count");
      const masteredElem = document.getElementById("dash-mastered-count");
      const streakElem = document.getElementById("dash-streak-count");

      if (dueElem) dueElem.textContent = dueConceptsCount + dueFlashcardsCount;
      if (masteredElem) {
        const total = stats.totalConcepts || (stats.conceptsMastered || 0);
        masteredElem.textContent = `${stats.conceptsMastered || 0} / ${total || 0}`;
      }
      if (streakElem) {
        const streakVal = stats.currentStreak || 0;
        streakElem.textContent = `${streakVal} ${streakVal === 1 ? 'Day' : 'Days'}`;
      }

      // Render Palaces in Dashboard
      const palacesGrid = document.getElementById("dash-palaces-grid");
      if (palacesGrid) {
        if (this.palacesList.length === 0) {
          palacesGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
              <h3>No 3D Rooms Found</h3>
              <p style="margin-top: 0.35rem;">Create your first custom 3D spatial room to begin anchoring scientific concepts!</p>
              <button class="btn btn-primary btn-sm" style="margin-top: 1rem;" onclick="document.getElementById('modal-create-room').classList.add('active')">➕ Create Room</button>
            </div>
          `;
        } else {
          palacesGrid.innerHTML = this.palacesList.map(p => {
            const isAstro = p.theme === "astronomy";
            const icon = isAstro ? "🌌" : (p.theme === "biology" ? "🧬" : "🏛️");
            return `
              <div class="glass-card palace-card">
                <div>
                  <div class="palace-meta">
                    <span class="tag-badge ${isAstro ? 'cyan' : 'emerald'}">${icon} Theme: ${p.theme}</span>
                    <span class="tag-badge">${p.conceptCount || 0} 3D Models</span>
                  </div>
                  <h3 style="font-size: 1.3rem; margin-bottom: 0.5rem;">${p.name}</h3>
                  <p style="color: var(--text-secondary); font-size: 0.9rem;">${p.description}</p>
                </div>
                <div class="palace-actions">
                  <button class="btn btn-primary btn-sm" onclick="App.enterPalace('${p.id}')">🏛️ Enter 3D Scene</button>
                  <button class="btn btn-secondary btn-sm" onclick="App.launchWalkthrough('${p.id}')">🚶 Tour Loci</button>
                </div>
              </div>
            `;
          }).join("");
        }
      }
    } catch (err) {
      console.error("[Dashboard] Error loading dashboard:", err);
    }
  },

  async loadPalacesList() {
    try {
      const res = await API.getPalaces();
      this.palacesList = res.palaces || [];
      const grid = document.getElementById("palaces-list-grid");
      if (grid) {
        if (this.palacesList.length === 0) {
          grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
              <h3>No Rooms in Directory</h3>
              <p>Create a custom spatial memory room to get started.</p>
              <button class="btn btn-primary btn-sm" style="margin-top: 1rem;" onclick="document.getElementById('modal-create-room').classList.add('active')">➕ Create Room</button>
            </div>
          `;
          return;
        }

        grid.innerHTML = this.palacesList.map(p => {
          const isAstro = p.theme === "astronomy";
          const icon = isAstro ? "🌌" : (p.theme === "biology" ? "🧬" : "🏛️");
          return `
            <div class="glass-card palace-card">
              <div>
                <div class="palace-meta">
                  <span class="tag-badge ${isAstro ? 'cyan' : 'emerald'}">${icon} ${p.theme}</span>
                  <span class="tag-badge">${p.conceptCount || 0} Models</span>
                </div>
                <h3 style="font-size: 1.35rem; margin-bottom: 0.5rem;">${p.name}</h3>
                <p style="color: var(--text-secondary); font-size: 0.9rem;">${p.description}</p>
              </div>
              <div class="palace-actions">
                <button class="btn btn-primary" onclick="App.enterPalace('${p.id}')">🏛️ Open 3D Room</button>
              </div>
            </div>
          `;
        }).join("");
      }
    } catch (err) {
      console.error("[Palaces] Error loading list:", err);
    }
  },

  async renderSceneRoomSwitcher() {
    try {
      const res = await API.getPalaces();
      const palaces = res.palaces || [];
      const container = document.getElementById("scene-room-buttons");
      if (!container) return;

      container.innerHTML = palaces.map(p => {
        const isAstro = p.theme === "astronomy";
        const icon = isAstro ? "🌌" : (p.theme === "biology" ? "🧬" : "🏛️");
        const isActive = Palace.currentPalace && Palace.currentPalace.id === p.id;
        return `
          <button class="btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}" onclick="App.switchRoom('${p.id}')">
            ${icon} ${p.name.split(" ")[0]}
          </button>
        `;
      }).join("");
    } catch (err) {
      console.warn("[Scene] Could not render room switcher buttons:", err);
    }
  },

  switchRoom(palaceId) {
    Palace.loadPalace(palaceId);
    this.renderSceneRoomSwitcher();
  },

  enterPalace(palaceId) {
    this.navigateTo("scene");
    Palace.loadPalace(palaceId);
  },

  async launchWalkthrough(palaceId) {
    this.navigateTo("scene");
    await Palace.loadPalace(palaceId);
    const concepts = (Palace.currentPalace && Palace.currentPalace.concepts) ? Palace.currentPalace.concepts : [];
    Walkthrough.startTour(concepts);
  },

  startSpecificQuiz(conceptId) {
    Quiz.startSpecificTest(conceptId, null);
  },

  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    const icon = type === "success" ? "✅" : (type === "error" ? "⚠️" : "ℹ️");
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(50px)";
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }
};

window.App = App;

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});


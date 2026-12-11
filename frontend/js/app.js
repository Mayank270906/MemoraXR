/**
 * MemoraXR Master Single Page Application Router & State Manager
 */

const App = {
  currentScreen: "auth",
  palacesList: [],
  bundleScope: "mine",

  init() {
    console.log("[MemoraXR] Initializing Multimodal Bundles, Knowledge Graph, Feynman & WebXR...");
    FirebaseClient.init();
    Auth.init();
    Builder.init();
    if (typeof Workspace !== "undefined") Workspace.init();
    if (typeof Leaderboard !== "undefined") Leaderboard.init();
    if (typeof Decorations !== 'undefined') Decorations.init();
    if (typeof Flashcards !== 'undefined') Flashcards.init();
    if (typeof Quiz !== 'undefined') Quiz.init();
    this.bindNavigation();
    this.initAiSettings();

    // Check share link (?share=TOKEN) or user session
    const params = new URLSearchParams(window.location.search);
    const shareToken = params.get("share");
    const user = FirebaseClient.getCurrentUser();
    if (user) {
      if (shareToken && typeof Workspace !== "undefined") {
        Workspace.openSharedToken(shareToken);
      } else {
        this.navigateTo("dashboard");
      }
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

    // Keyboard 'Escape' key and backdrop click to close HUD, edit panel, and modals
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (typeof Hotspots !== 'undefined') Hotspots.closeHUD();
        if (typeof EditMode !== 'undefined' && EditMode.active) EditMode.toggle();
        document.querySelectorAll(".modal-overlay.active").forEach(m => m.classList.remove("active"));
      }
    });
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.classList.remove("active");
      });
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
        const bundlesRes = await API.getBundles("mine");
        this.palacesList = bundlesRes.bundles || bundlesRes.palaces || [];
      } catch (_) {
        this.palacesList = [];
      }

      // Update Dashboard Hero Greeting
      const greeting = document.getElementById("dash-user-name");
      if (greeting) greeting.textContent = user.name || "Scholar";

      // Update Stat Cards with TRUE dynamic telemetry
      const dueElem = document.getElementById("dash-due-count");
      const masteredElem = document.getElementById("dash-mastered-count");
      const streakElem = document.getElementById("dash-streak-count");
      const xpElem = document.getElementById("dash-xp-count");

      if (dueElem) dueElem.textContent = dueConceptsCount + dueFlashcardsCount;
      if (masteredElem) {
        const total = stats.totalConcepts || (stats.conceptsMastered || 0);
        masteredElem.textContent = `${stats.conceptsMastered || 0} / ${total || 0}`;
      }
      if (streakElem) {
        const streakVal = stats.currentStreak || 0;
        streakElem.textContent = `${streakVal} ${streakVal === 1 ? "Day" : "Days"}`;
      }
      if (xpElem) {
        xpElem.textContent = `${stats.xpPoints || 0} XP`;
      }

      // Load Adaptive Next-Step Card
      const adaptiveBox = document.getElementById("dash-adaptive-box");
      if (adaptiveBox) {
        try {
          const planRes = await API.getAdaptivePlan();
          const next = planRes.plan?.nextActions?.[0];
          const weak = planRes.plan?.weakestTopics?.[0];
          adaptiveBox.innerHTML = next ? `
            <div class="adaptive-strip">
              <div>
                <span class="meta-label">Recommended Next Step • ${next.stage}</span>
                <div style="font-weight:600; margin-top:0.2rem;">${next.title}</div>
                <div style="font-size:0.85rem; color:var(--text-secondary);">${next.description}</div>
              </div>
              <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                ${next.bundleId ? `<button class="btn btn-primary btn-sm" onclick="Workspace.openBundle('${next.bundleId}')">Open Bundle</button>` : ""}
                ${weak ? `<button class="btn btn-secondary btn-sm" onclick="Workspace.openBundle('${weak.bundleId}')">Fix Weak Spot: ${weak.title.slice(0, 26)}</button>` : ""}
              </div>
            </div>
          ` : "";
        } catch (_) {
          adaptiveBox.innerHTML = "";
        }
      }

      // Render Bundles in Dashboard
      const palacesGrid = document.getElementById("dash-palaces-grid");
      if (palacesGrid) {
        if (this.palacesList.length === 0) {
          palacesGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
              <h3>No Learning Bundles Found</h3>
              <p style="margin-top: 0.35rem;">Create a study bundle to organize notes, knowledge graphs, flashcards, Feynman reviews, and optional 3D palaces.</p>
              <button class="btn btn-primary btn-sm" style="margin-top: 1rem;" onclick="document.getElementById('modal-create-room').classList.add('active')">New Bundle</button>
            </div>
          `;
        } else {
          palacesGrid.innerHTML = this.palacesList.map(p => {
            const visLabel = p.visibility === "global" ? "Global" : (p.visibility === "unlisted" ? "Link-Only" : "Private");
            return `
              <div class="glass-card palace-card">
                <div>
                  <div class="palace-meta">
                    <span class="tag-badge">${visLabel}</span>
                    <span class="tag-badge">${p.nodeCount || 0} Notes</span>
                    <span class="tag-badge">${p.flashcardCount || 0} Cards</span>
                  </div>
                  <h3 style="font-size: 1.2rem; margin-bottom: 0.4rem;">${p.name}</h3>
                  <p style="color: var(--text-secondary); font-size: 0.88rem;">${p.goal || p.description || ""}</p>
                </div>
                <div class="palace-actions">
                  <button class="btn btn-primary btn-sm" onclick="Workspace.openBundle('${p.id}')">Open Study Workspace</button>
                  ${p.enable3D !== false ? `<button class="btn btn-secondary btn-sm" onclick="App.enterPalace('${p.id}')">3D Palace</button>` : ""}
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

  async loadPalacesList(scope = null, query = "") {
    if (scope) this.bundleScope = scope;
    try {
      const activeScope = this.bundleScope || "mine";
      document.querySelectorAll("[data-bundle-scope]").forEach(btn => {
        btn.classList.toggle("active", btn.getAttribute("data-bundle-scope") === activeScope);
      });

      const res = await API.getBundles(activeScope, query);
      this.palacesList = res.bundles || res.palaces || [];
      const grid = document.getElementById("palaces-list-grid");
      if (grid) {
        if (this.palacesList.length === 0) {
          grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 2.5rem 1rem; color: var(--text-muted);">
              <h3>No Bundles Found</h3>
              <p>Create a study bundle or switch to Global Community Bundles.</p>
              <button class="btn btn-primary btn-sm" style="margin-top: 1rem;" onclick="document.getElementById('modal-create-room').classList.add('active')">New Bundle</button>
            </div>
          `;
          return;
        }

        const currentUser = FirebaseClient.getCurrentUser();
        grid.innerHTML = this.palacesList.map(p => {
          const isOwner = !currentUser || p.userId === currentUser.id || p.userId === "user_001";
          const visLabel = p.visibility === "global" ? "Global" : (p.visibility === "unlisted" ? "Link-Only" : "Private");
          return `
            <div class="glass-card palace-card">
              <div>
                <div class="palace-meta">
                  <span class="tag-badge">${visLabel}</span>
                  <span class="tag-badge">${p.nodeCount || 0} Notes</span>
                  <span class="tag-badge">${p.conceptCount || 0} 3D Models</span>
                </div>
                <h3 style="font-size: 1.25rem; margin-bottom: 0.4rem;">${p.name}</h3>
                <p style="color: var(--text-secondary); font-size: 0.88rem;">${p.goal || p.description || ""}</p>
                ${p.authorName && !isOwner ? `<div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.4rem;">By ${p.authorName} • ${p.forkCount || 0} clones</div>` : ""}
              </div>
              <div class="palace-actions">
                <button class="btn btn-primary btn-sm" onclick="Workspace.openBundle('${p.id}')">Open Workspace</button>
                ${p.enable3D !== false ? `<button class="btn btn-secondary btn-sm" onclick="App.enterPalace('${p.id}')">3D Palace</button>` : ""}
                ${!isOwner ? `<button class="btn btn-secondary btn-sm" onclick="App.cloneAndOpen('${p.id}')">Clone</button>` : ""}
              </div>
            </div>
          `;
        }).join("");
      }
    } catch (err) {
      console.error("[Bundles] Error loading list:", err);
    }
  },

  async cloneAndOpen(bundleId) {
    try {
      const res = await API.cloneBundle(bundleId);
      App.showToast("Bundle cloned to your library.", "success");
      await Workspace.openBundle(res.bundle.id);
    } catch (err) {
      App.showToast("Failed to clone bundle: " + err.message, "error");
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

  async initAiSettings() {
    const btn = document.getElementById("btn-nav-ai-settings");
    const modal = document.getElementById("modal-ai-settings");
    const form = document.getElementById("form-ai-settings");
    const testBtn = document.getElementById("btn-test-ai-conn");
    const statusText = document.getElementById("ai-settings-status-text");
    const testResult = document.getElementById("ai-test-result");

    const refreshBadge = async () => {
      try {
        const cfg = await API.getAiConfig();
        const p = cfg.activeProvider || "local-heuristic";
        if (btn) btn.textContent = p === "local-heuristic" ? "AI: Offline Mode" : `AI: ${p.split(":")[0]}`;
        if (statusText) {
          statusText.textContent = p === "local-heuristic"
            ? "Active: Offline Text Parser (configure Gemini, Groq, or Ollama below for full AI)"
            : `Active Engine: ${p}`;
        }
        const olUrl = document.getElementById("ai-ollama-url");
        const olMod = document.getElementById("ai-ollama-model");
        const hfSp = document.getElementById("ai-hf-space");
        const olHint = document.getElementById("ai-ollama-hint");
        if (olUrl && cfg.configured?.ollamaUrl) olUrl.value = cfg.configured.ollamaUrl;
        if (olMod && cfg.configured?.ollamaModel) olMod.value = cfg.configured.ollamaModel;
        if (hfSp && cfg.configured?.hf3dSpaceUrl) hfSp.value = cfg.configured.hf3dSpaceUrl;
        if (olHint) {
          const ol = cfg.ollama || {};
          if (ol.available && ol.models?.length) {
            olHint.innerHTML = `Local Ollama online (${ol.models.length} model(s): <strong>${ol.models.map(m => m.name).join(", ")}</strong>). Active: <strong>${ol.selectedModel}</strong>`;
          } else if (ol.serverReachable) {
            olHint.innerHTML = `Ollama server is running, but no models are installed. Run in terminal: <code>ollama pull qwen2.5:7b</code>`;
          } else {
            olHint.innerHTML = `Ollama not running. Start local GPU AI in terminal: <code>ollama serve</code> then <code>ollama pull qwen2.5:7b</code>`;
          }
        }
      } catch (_) {}
    };

    await refreshBadge();

    if (btn && modal) {
      btn.addEventListener("click", async () => {
        await refreshBadge();
        modal.classList.add("active");
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {};
        const gKey = document.getElementById("ai-gemini-key")?.value.trim();
        const qKey = document.getElementById("ai-groq-key")?.value.trim();
        const oUrl = document.getElementById("ai-ollama-url")?.value.trim();
        const oMod = document.getElementById("ai-ollama-model")?.value.trim();
        const hfSp = document.getElementById("ai-hf-space")?.value.trim();

        if (gKey) payload.GEMINI_API_KEY = gKey;
        if (qKey) payload.GROQ_API_KEY = qKey;
        if (oUrl !== undefined) payload.OLLAMA_URL = oUrl;
        if (oMod) payload.OLLAMA_MODEL = oMod;
        if (hfSp !== undefined) payload.HF_3D_SPACE_URL = hfSp;

        try {
          await API.saveAiConfig(payload);
          await refreshBadge();
          App.showToast("AI settings saved to .env.", "success");
          if (testResult) testResult.textContent = "Saved. Click 'Test Live Connection' to verify.";
        } catch (err) {
          App.showToast("Failed to save settings: " + err.message, "error");
        }
      });
    }

    if (testBtn) {
      testBtn.addEventListener("click", async () => {
        if (testResult) testResult.textContent = "Testing live connection...";
        try {
          const res = await API.testAiConfig();
          if (testResult) testResult.textContent = res.message || "Connected!";
        } catch (err) {
          if (testResult) testResult.textContent = `Connection failed: ${err.message}`;
        }
      });
    }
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


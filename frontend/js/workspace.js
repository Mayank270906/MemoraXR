/**
 * MemoraXR Bundle Workspace Controller
 * Unifies:
 *  - Hierarchical Notes (Subject -> Unit -> Chapter -> Topic -> Notes)
 *  - Multi-format Import & Physical Note OCR
 *  - Explain-at-Level & Auto-Flashcards / Auto-Tests
 *  - Interactive Knowledge Graph & Mind Map (SVG)
 *  - Feynman Technique Studio (Text + Voice Dictation) & Interleaved Practice
 *  - Visibility & Sharing Controls (Private / Link-Only / Global)
 */

const Workspace = {
  currentBundle: null,
  nodes: [],
  tree: [],
  edges: [],
  activeNodeId: null,
  activeTab: "notes",
  graphMode: "mindmap", // "mindmap" | "concept"
  interleavedItems: [],
  interleavedIdx: 0,
  interleavedCorrect: 0,
  recognition: null,

  init() {
    this.bindEvents();
  },

  bindEvents() {
    // Workspace sub-tabs
    document.querySelectorAll("[data-ws-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.switchTab(btn.getAttribute("data-ws-tab"));
      });
    });

    // Graph mode toggle
    const gmMind = document.getElementById("btn-graph-mindmap");
    const gmConcept = document.getElementById("btn-graph-concept");
    if (gmMind) gmMind.addEventListener("click", () => { this.graphMode = "mindmap"; this.loadAndRenderGraph(); });
    if (gmConcept) gmConcept.addEventListener("click", () => { this.graphMode = "concept"; this.loadAndRenderGraph(); });

    // Save Note button
    const saveNoteBtn = document.getElementById("btn-ws-save-node");
    if (saveNoteBtn) saveNoteBtn.addEventListener("click", () => this.saveCurrentNode());

    // Delete Note button
    const delNoteBtn = document.getElementById("btn-ws-delete-node");
    if (delNoteBtn) delNoteBtn.addEventListener("click", () => this.deleteCurrentNode());

    // Auto-Generate Flashcards / Test
    const genFcBtn = document.getElementById("btn-ws-gen-fc");
    if (genFcBtn) genFcBtn.addEventListener("click", () => this.autoGenerateFlashcards());

    const genTestBtn = document.getElementById("btn-ws-gen-test");
    if (genTestBtn) genTestBtn.addEventListener("click", () => this.autoGenerateTest());

    // Explain at Level buttons
    document.querySelectorAll("[data-explain-level]").forEach(btn => {
      btn.addEventListener("click", () => this.explainActiveNode(btn.getAttribute("data-explain-level")));
    });

    // Auto-organize notes into Knowledge Graph topics
    const autoOrgBtn = document.getElementById("btn-ws-auto-organize");
    if (autoOrgBtn) {
      autoOrgBtn.addEventListener("click", () => this.autoOrganizeCurrentNote());
    }

    // AI Study Tutor chat form
    const tutorForm = document.getElementById("form-tutor");
    if (tutorForm) {
      tutorForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.askTutor();
      });
    }

    // Free-text Short Answer Grader
    const saForm = document.getElementById("form-short-answer");
    if (saForm) {
      saForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.gradeShortAnswer();
      });
    }

    // Jump to Feynman with selected topic
    const toFeynmanBtn = document.getElementById("btn-ws-to-feynman");
    if (toFeynmanBtn) {
      toFeynmanBtn.addEventListener("click", () => {
        this.switchTab("studio");
        const sel = document.getElementById("feynman-topic-select");
        if (sel && this.activeNodeId) sel.value = this.activeNodeId;
      });
    }

    // Add child node buttons
    const addNodeForm = document.getElementById("form-ws-add-node");
    if (addNodeForm) {
      addNodeForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.createNodeFromForm();
      });
    }

    // Import form (File / OCR / Paste)
    const importForm = document.getElementById("form-ws-import");
    if (importForm) {
      importForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.handleImportSubmit();
      });
    }

    // Feynman submit & mic dictation
    const feynmanForm = document.getElementById("form-feynman");
    if (feynmanForm) {
      feynmanForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.submitFeynman();
      });
    }

    const micBtn = document.getElementById("btn-feynman-mic");
    if (micBtn) micBtn.addEventListener("click", () => this.toggleVoiceDictation());

    // Add Graph Edge
    const edgeForm = document.getElementById("form-ws-add-edge");
    if (edgeForm) {
      edgeForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.createEdgeFromForm();
      });
    }

    // Interleaved practice start
    const startInterleavedBtn = document.getElementById("btn-start-interleaved");
    if (startInterleavedBtn) {
      startInterleavedBtn.addEventListener("click", () => this.startInterleavedPractice());
    }

    // Bundle Settings & Sharing form
    const settingsForm = document.getElementById("form-ws-settings");
    if (settingsForm) {
      settingsForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        await this.saveBundleSettings();
      });
    }

    const copyLinkBtn = document.getElementById("btn-ws-copy-link");
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener("click", () => {
        const input = document.getElementById("ws-share-url");
        if (input && input.value) {
          navigator.clipboard?.writeText(input.value).catch(() => {});
          App.showToast("Share link copied to clipboard.", "success");
        }
      });
    }

    const cloneBtn = document.getElementById("btn-ws-clone-bundle");
    if (cloneBtn) {
      cloneBtn.addEventListener("click", async () => {
        if (!this.currentBundle) return;
        try {
          const res = await API.cloneBundle(this.currentBundle.id, this.currentBundle.shareToken || "");
          App.showToast("Bundle cloned to your library.", "success");
          await this.openBundle(res.bundle.id);
        } catch (err) {
          App.showToast("Clone failed: " + err.message, "error");
        }
      });
    }
  },

  async openBundle(bundleId, shareToken = "") {
    try {
      const res = await API.getBundleById(bundleId, shareToken);
      this.currentBundle = res.bundle;
      this.nodes = res.bundle.nodes || [];
      this.tree = res.bundle.tree || [];
      this.edges = res.bundle.edges || [];

      App.navigateTo("workspace");
      this.renderHeader();
      await this.loadAdaptiveBanner();
      this.renderNodeTree();

      // Auto-select first topic or first node
      const firstTopic = this.nodes.find(n => n.nodeType === "topic") || this.nodes[0];
      if (firstTopic) {
        this.selectNode(firstTopic.id);
      } else {
        this.activeNodeId = null;
        this.renderEmptyEditor();
      }

      this.populateTopicSelectors();
      this.populateSettingsForm();
      this.switchTab(this.activeTab || "notes");
    } catch (err) {
      App.showToast("Could not open bundle: " + err.message, "error");
    }
  },

  async openSharedToken(shareToken) {
    try {
      const res = await API.getSharedBundle(shareToken);
      if (res && res.bundle) {
        await this.openBundle(res.bundle.id, shareToken);
      }
    } catch (err) {
      App.showToast("Shared link invalid or private.", "error");
    }
  },

  switchTab(tabId) {
    this.activeTab = tabId;
    document.querySelectorAll("[data-ws-tab]").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-ws-tab") === tabId);
    });
    document.querySelectorAll(".ws-tab-panel").forEach(p => {
      p.style.display = p.id === `ws-tab-${tabId}` ? "block" : "none";
    });

    if (tabId === "graph") {
      this.loadAndRenderGraph();
    } else if (tabId === "studio") {
      this.loadFeynmanHistory();
    }
  },

  renderHeader() {
    const b = this.currentBundle;
    if (!b) return;
    const titleEl = document.getElementById("ws-bundle-title");
    const goalEl = document.getElementById("ws-bundle-goal");
    const visBadge = document.getElementById("ws-bundle-visibility-badge");
    const enter3dBtn = document.getElementById("btn-ws-enter-3d");
    const cloneBtn = document.getElementById("btn-ws-clone-bundle");

    if (titleEl) titleEl.textContent = b.name;
    if (goalEl) goalEl.textContent = b.goal || b.description || "Set a learning goal in Bundle Settings to personalize your adaptive path.";
    if (visBadge) {
      const labels = { private: "Private", unlisted: "Link-Only", global: "Global" };
      visBadge.textContent = labels[b.visibility] || "Private";
    }
    if (enter3dBtn) {
      enter3dBtn.style.display = b.enable3D === false ? "none" : "inline-flex";
      enter3dBtn.onclick = () => App.enterPalace(b.id);
    }

    const currentUser = FirebaseClient.getCurrentUser();
    const isOwner = !currentUser || b.userId === currentUser.id || b.userId === "user_001";
    if (cloneBtn) cloneBtn.style.display = isOwner ? "none" : "inline-flex";
  },

  async loadAdaptiveBanner() {
    if (!this.currentBundle) return;
    const box = document.getElementById("ws-adaptive-banner");
    if (!box) return;
    try {
      const res = await API.getAdaptivePlan(this.currentBundle.id);
      const plan = res.plan || {};
      const next = (plan.nextActions || [])[0];
      box.innerHTML = `
        <div class="adaptive-strip">
          <div>
            <span class="meta-label">Adaptive Next Step (${next ? next.stage : "Ready"})</span>
            <div style="font-weight: 600; color: var(--text-primary); margin-top: 0.15rem;">
              ${next ? next.title : "Add or import notes to begin your learning loop"}
            </div>
            <div style="font-size: 0.85rem; color: var(--text-secondary);">
              ${next ? next.description : "Input material -> Understand -> Teach -> Retrieve -> Diagnose -> Reinforce"}
              • Avg Mastery: <strong>${plan.averageMastery || 0}%</strong>
            </div>
          </div>
          ${next && next.technique === "feynman" ? `<button class="btn btn-primary btn-sm" onclick="Workspace.launchRecommendedFeynman('${next.topicId || ""}')">Start Feynman</button>` : ""}
          ${next && next.technique === "spaced_repetition" ? `<button class="btn btn-primary btn-sm" onclick="Flashcards.startStudySession(true)">Review Due Cards</button>` : ""}
          ${next && next.technique === "interleaving" ? `<button class="btn btn-primary btn-sm" onclick="Workspace.switchTab('studio'); Workspace.startInterleavedPractice();">Start Mixed Drill</button>` : ""}
        </div>
      `;
    } catch (_) {
      box.innerHTML = "";
    }
  },

  launchRecommendedFeynman(topicId) {
    this.switchTab("studio");
    const sel = document.getElementById("feynman-topic-select");
    if (sel && topicId) sel.value = topicId;
  },

  renderNodeTree() {
    const container = document.getElementById("ws-node-tree");
    if (!container) return;

    if (!this.nodes.length) {
      container.innerHTML = `<p style="color: var(--text-muted); font-size: 0.85rem;">No notes yet. Add a Subject/Topic or import notes below.</p>`;
      return;
    }

    const typeBadge = { subject: "S", unit: "U", chapter: "C", topic: "T" };
    const renderBranch = (items, depth = 0) => {
      return items.map(node => {
        const isActive = node.id === this.activeNodeId;
        const pad = depth * 12;
        return `
          <div class="tree-node ${isActive ? "active" : ""}" style="padding-left: ${8 + pad}px;" onclick="Workspace.selectNode('${node.id}')">
            <span class="tree-type-tag">${typeBadge[node.nodeType] || "N"}</span>
            <span class="tree-node-title">${this.escapeHtml(node.title)}</span>
            ${node.nodeType === "topic" ? `<span class="tree-mastery">${node.masteryScore || 0}%</span>` : ""}
          </div>
          ${node.children && node.children.length ? renderBranch(node.children, depth + 1) : ""}
        `;
      }).join("");
    };

    container.innerHTML = renderBranch(this.tree);

    // Populate parent selector in add-node form
    const parentSel = document.getElementById("ws-new-node-parent");
    if (parentSel) {
      parentSel.innerHTML = `<option value="">Top-Level (Root)</option>` +
        this.nodes.map(n => `<option value="${n.id}">[${n.nodeType}] ${this.escapeHtml(n.title)}</option>`).join("");
      if (this.activeNodeId) parentSel.value = this.activeNodeId;
    }
  },

  selectNode(nodeId) {
    const node = this.nodes.find(n => n.id === nodeId);
    if (!node) return;
    this.activeNodeId = nodeId;
    this.renderNodeTree();

    const editorWrap = document.getElementById("ws-node-editor-wrap");
    if (editorWrap) editorWrap.style.display = "block";

    document.getElementById("ws-node-type-badge").textContent = (node.nodeType || "topic").toUpperCase();
    document.getElementById("ws-node-mastery-badge").textContent = `Mastery: ${node.masteryScore || 0}%`;
    document.getElementById("ws-node-title-input").value = node.title || "";
    document.getElementById("ws-node-summary-input").value = node.summary || "";
    document.getElementById("ws-node-markdown-input").value = node.contentMarkdown || "";

    const explainBox = document.getElementById("ws-explain-output");
    if (explainBox) explainBox.style.display = "none";

    const genOutput = document.getElementById("ws-autogen-output");
    if (genOutput) genOutput.style.display = "none";
  },

  renderEmptyEditor() {
    document.getElementById("ws-node-title-input").value = "";
    document.getElementById("ws-node-summary-input").value = "";
    document.getElementById("ws-node-markdown-input").value = "";
  },

  async createNodeFromForm() {
    if (!this.currentBundle) return;
    const nodeType = document.getElementById("ws-new-node-type").value;
    const parentId = document.getElementById("ws-new-node-parent").value || null;
    const title = document.getElementById("ws-new-node-title").value.trim();
    if (!title) return;

    try {
      const res = await API.createBundleNode(this.currentBundle.id, {
        nodeType,
        parentId,
        title,
        contentMarkdown: `# ${title}\n\nWrite your structured notes here...`
      });
      document.getElementById("ws-new-node-title").value = "";
      await this.refreshNodes(res.node.id);
      App.showToast(`Added ${nodeType}: "${title}"`, "success");
    } catch (err) {
      App.showToast("Failed to create node: " + err.message, "error");
    }
  },

  async saveCurrentNode() {
    if (!this.currentBundle || !this.activeNodeId) return;
    const title = document.getElementById("ws-node-title-input").value.trim();
    const summary = document.getElementById("ws-node-summary-input").value.trim();
    const contentMarkdown = document.getElementById("ws-node-markdown-input").value;

    try {
      await API.updateBundleNode(this.currentBundle.id, this.activeNodeId, {
        title,
        summary,
        contentMarkdown
      });
      await this.refreshNodes(this.activeNodeId);
      App.showToast("Notes saved.", "success");
    } catch (err) {
      App.showToast("Save failed: " + err.message, "error");
    }
  },

  async deleteCurrentNode() {
    if (!this.currentBundle || !this.activeNodeId) return;
    if (!confirm("Delete this node and any nested sub-notes?")) return;
    try {
      await API.deleteBundleNode(this.currentBundle.id, this.activeNodeId);
      this.activeNodeId = null;
      await this.refreshNodes();
      App.showToast("Node deleted.", "info");
    } catch (err) {
      App.showToast("Delete failed: " + err.message, "error");
    }
  },

  async refreshNodes(selectId = null) {
    if (!this.currentBundle) return;
    const res = await API.getBundleNodes(this.currentBundle.id);
    this.nodes = res.nodes || [];
    this.tree = res.tree || [];
    if (selectId) this.activeNodeId = selectId;
    else if (!this.activeNodeId && this.nodes.length) this.activeNodeId = this.nodes[0].id;
    this.renderNodeTree();
    if (this.activeNodeId) this.selectNode(this.activeNodeId);
    this.populateTopicSelectors();
  },

  async explainActiveNode(level) {
    if (!this.currentBundle) return;
    const title = document.getElementById("ws-node-title-input").value.trim();
    const text = document.getElementById("ws-node-markdown-input").value.trim();
    const box = document.getElementById("ws-explain-output");
    if (!box) return;

    box.style.display = "block";
    box.innerHTML = `<p style="color: var(--text-muted);">Generating ${level} explanation...</p>`;
    try {
      const res = await API.explainTopic({
        bundleId: this.currentBundle.id,
        topicId: this.activeNodeId,
        title,
        text,
        level
      });
      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
          <strong>${level.toUpperCase()} Explanation</strong>
          <span class="tag-badge">${res.provider}</span>
        </div>
        <p style="margin-bottom:0.75rem;">${this.escapeHtml(res.explanation)}</p>
        ${(res.analogies || []).length ? `<div style="margin-bottom:0.6rem;"><strong>Mental Model / Analogy:</strong> ${this.escapeHtml(res.analogies.join(" "))}</div>` : ""}
        ${(res.elaborationPrompts || []).length ? `<div><strong>Elaboration Check (Think Why/How):</strong><ul style="margin-left:1.2rem; margin-top:0.25rem;">${res.elaborationPrompts.map(q => `<li>${this.escapeHtml(q)}</li>`).join("")}</ul></div>` : ""}
      `;
    } catch (err) {
      box.innerHTML = `<p style="color: var(--danger);">${this.escapeHtml(err.message)}</p>`;
    }
  },

  async autoGenerateFlashcards() {
    if (!this.currentBundle) return;
    const title = document.getElementById("ws-node-title-input").value.trim() || this.currentBundle.name;
    const text = document.getElementById("ws-node-markdown-input").value.trim();
    const out = document.getElementById("ws-autogen-output");

    try {
      const res = await API.generateFlashcards({
        bundleId: this.currentBundle.id,
        topicId: this.activeNodeId,
        title,
        text,
        count: 5,
        save: true
      });
      App.showToast(`Created ${res.savedCount} SM-2 flashcards (${res.provider}).`, "success");
      if (out) {
        out.style.display = "block";
        out.innerHTML = `
          <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem;">
            <strong>Generated ${res.savedCount} Flashcards (Saved to Deck)</strong>
            <button class="btn btn-sm btn-secondary" onclick="App.navigateTo('flashcards')">Open Flashcards</button>
          </div>
          ${(res.flashcards || []).map(c => `<div class="mini-item"><strong>Q:</strong> ${this.escapeHtml(c.front)}<br><span style="color:var(--text-secondary);"><strong>A:</strong> ${this.escapeHtml(c.back)}</span></div>`).join("")}
        `;
      }
    } catch (err) {
      App.showToast("Flashcard generation failed: " + err.message, "error");
    }
  },

  async autoGenerateTest() {
    if (!this.currentBundle) return;
    const title = document.getElementById("ws-node-title-input").value.trim() || this.currentBundle.name;
    const text = document.getElementById("ws-node-markdown-input").value.trim();
    const out = document.getElementById("ws-autogen-output");

    try {
      const res = await API.generateTest({
        bundleId: this.currentBundle.id,
        topicId: this.activeNodeId,
        title,
        text,
        count: 5,
        save: true
      });
      App.showToast(`Generated practice test "${res.test?.title || title}"!`, "success");
      if (out) {
        out.style.display = "block";
        out.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong>Generated ${(res.questions || []).length}-Question Practice Test</strong>
            ${res.test ? `<button class="btn btn-sm btn-primary" onclick="Quiz.startSpecificTest(null, null, '${res.test.id}')">Take Test Now</button>` : ""}
          </div>
          ${(res.questions || []).map((q, idx) => `<div class="mini-item">${idx + 1}. ${this.escapeHtml(q.question)}</div>`).join("")}
        `;
      }
    } catch (err) {
      App.showToast("Test generation failed: " + err.message, "error");
    }
  },

  async handleImportSubmit() {
    if (!this.currentBundle) return;
    const fileInput = document.getElementById("ws-import-file");
    const pasteInput = document.getElementById("ws-import-paste");
    const titleInput = document.getElementById("ws-import-title");
    const autoFc = document.getElementById("ws-import-autofc")?.checked;
    const autoGraph = document.getElementById("ws-import-autograph")?.checked;
    const statusEl = document.getElementById("ws-import-status");

    const file = fileInput?.files?.[0];
    const pastedText = pasteInput?.value?.trim();
    if (!file && !pastedText) {
      App.showToast("Select a file (PDF, DOCX, TXT, MD, Notion ZIP, Keep JSON, or Photo for OCR) or paste notes.", "error");
      return;
    }

    if (statusEl) statusEl.textContent = "Processing & extracting structure (OCR may take a few seconds)...";

    try {
      let res;
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("bundleId", this.currentBundle.id);
        if (this.activeNodeId) fd.append("parentId", this.activeNodeId);
        fd.append("autoFlashcards", autoFc ? "true" : "false");
        fd.append("autoGraph", autoGraph ? "true" : "false");
        res = await API.importNotes(fd);
      } else {
        res = await API.importNotes({
          bundleId: this.currentBundle.id,
          parentId: this.activeNodeId || null,
          title: titleInput?.value?.trim() || "Pasted Study Notes",
          pastedText,
          autoFlashcards: autoFc ? "true" : "false",
          autoGraph: autoGraph ? "true" : "false"
        });
      }

      if (statusEl) {
        statusEl.textContent = `Imported ${res.createdNodesCount} note(s) via ${res.sourceFormat} • ${res.createdCardsCount} flashcards • ${res.createdEdgesCount} graph links.`;
      }
      if (fileInput) fileInput.value = "";
      if (pasteInput) pasteInput.value = "";
      await this.refreshNodes(res.createdNodes?.[0]?.id || null);
      await this.loadAdaptiveBanner();
      App.showToast("Notes imported cleanly!", "success");
    } catch (err) {
      if (statusEl) statusEl.textContent = `Import error: ${err.message}`;
      App.showToast("Import failed: " + err.message, "error");
    }
  },

  populateTopicSelectors() {
    const topics = this.nodes;
    const opts = topics.map(n => `<option value="${n.id}">${this.escapeHtml(n.title)} (${n.nodeType})</option>`).join("");
    const feynSel = document.getElementById("feynman-topic-select");
    if (feynSel) feynSel.innerHTML = opts;
    const saSel = document.getElementById("short-answer-topic-select");
    if (saSel) saSel.innerHTML = opts;
    const srcSel = document.getElementById("ws-edge-source");
    const tgtSel = document.getElementById("ws-edge-target");
    if (srcSel && tgtSel) {
      const plainOpts = topics.map(n => `<option value="${n.id}">${this.escapeHtml(n.title)}</option>`).join("");
      srcSel.innerHTML = plainOpts;
      tgtSel.innerHTML = plainOpts;
      if (topics.length > 1) tgtSel.selectedIndex = 1;
    }
  },

  // ── Knowledge Graph & Mind Map (Force-Directed + Hierarchical SVG) ─────────
  async loadAndRenderGraph(highlightPathIds = null) {
    if (!this.currentBundle) return;
    const container = document.getElementById("ws-graph-canvas");
    if (!container) return;

    try {
      const res = await API.getBundleGraph(this.currentBundle.id);
      const nodes = res.nodes || [];
      this.graphEdgesCache = res.edges || [];
      const edges = this.graphMode === "mindmap"
        ? this.graphEdgesCache.filter(e => e.isHierarchy)
        : this.graphEdgesCache;

      if (nodes.length === 0) {
        container.innerHTML = `<p style="padding: 2rem; text-align: center; color: var(--text-muted);">Add topics or import notes to visualize your Knowledge Graph.</p>`;
        return;
      }

      const width = 820;
      const height = 420;
      const positions = new Map();

      if (this.graphMode === "mindmap") {
        const depthMap = new Map();
        const getDepth = (n) => {
          if (depthMap.has(n.id)) return depthMap.get(n.id);
          if (!n.parentId) { depthMap.set(n.id, 0); return 0; }
          const parent = nodes.find(x => x.id === n.parentId);
          const d = parent ? getDepth(parent) + 1 : 0;
          depthMap.set(n.id, d);
          return d;
        };
        nodes.forEach(n => getDepth(n));
        const layers = new Map();
        nodes.forEach(n => {
          const d = depthMap.get(n.id) || 0;
          if (!layers.has(d)) layers.set(d, []);
          layers.get(d).push(n);
        });
        const maxD = Math.max(1, ...layers.keys());
        layers.forEach((arr, d) => {
          const y = 55 + (d / Math.max(1, maxD)) * (height - 110);
          arr.forEach((n, idx) => {
            const x = ((idx + 1) / (arr.length + 1)) * width;
            positions.set(n.id, { x, y, vx: 0, vy: 0 });
          });
        });
      } else {
        // 2D Force-Directed Layout (repulsion + spring attraction + center gravity)
        const cx = width / 2, cy = height / 2;
        nodes.forEach((n, i) => {
          const angle = (i / Math.max(1, nodes.length)) * Math.PI * 2;
          const r = i === 0 ? 10 : 150;
          positions.set(n.id, {
            x: cx + Math.cos(angle) * r,
            y: cy + Math.sin(angle) * r,
            vx: 0,
            vy: 0
          });
        });

        for (let iter = 0; iter < 65; iter++) {
          // Pairwise repulsion
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
              const a = positions.get(nodes[i].id);
              const b = positions.get(nodes[j].id);
              let dx = b.x - a.x;
              let dy = b.y - a.y;
              const distSq = Math.max(120, dx * dx + dy * dy);
              const dist = Math.sqrt(distSq);
              const force = 3200 / distSq;
              const fx = (dx / dist) * force;
              const fy = (dy / dist) * force;
              a.vx -= fx; a.vy -= fy;
              b.vx += fx; b.vy += fy;
            }
          }
          // Spring attraction along edges
          edges.forEach(e => {
            const a = positions.get(e.sourceNodeId);
            const b = positions.get(e.targetNodeId);
            if (!a || !b) return;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const targetLen = e.isHierarchy ? 110 : 145;
            const spring = (dist - targetLen) * 0.04;
            const fx = (dx / dist) * spring;
            const fy = (dy / dist) * spring;
            a.vx += fx; a.vy += fy;
            b.vx -= fx; b.vy -= fy;
          });
          // Center gravity + damping + bounds
          nodes.forEach(n => {
            const p = positions.get(n.id);
            p.vx = (p.vx + (cx - p.x) * 0.015) * 0.72;
            p.vy = (p.vy + (cy - p.y) * 0.015) * 0.72;
            p.x = Math.max(58, Math.min(width - 58, p.x + p.vx));
            p.y = Math.max(46, Math.min(height - 54, p.y + p.vy));
          });
        }
      }

      const colorByStatus = {
        mastered: "#16a34a",
        learning: "#d97706",
        weak: "#dc2626"
      };

      const edgeSvg = edges.map(e => {
        const s = positions.get(e.sourceNodeId);
        const t = positions.get(e.targetNodeId);
        if (!s || !t) return "";
        const dx = t.x - s.x, dy = t.y - s.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const endOffset = 20;
        const x2 = t.x - (dx / dist) * endOffset;
        const y2 = t.y - (dy / dist) * endOffset;
        const mx = (s.x + t.x) / 2;
        const my = (s.y + t.y) / 2;
        const isPath = highlightPathIds && highlightPathIds.has(e.sourceNodeId) && highlightPathIds.has(e.targetNodeId);
        return `
          <line x1="${s.x}" y1="${s.y}" x2="${x2}" y2="${y2}"
            stroke="${isPath ? "#60a5fa" : (e.isHierarchy ? "#475569" : "#94a3b8")}"
            stroke-width="${isPath ? 2.8 : (e.isHierarchy ? 1.5 : 2)}"
            stroke-dasharray="${e.isHierarchy ? "4 3" : "none"}"
            ${!e.isHierarchy ? 'marker-end="url(#kg-arrow)"' : ""} />
          ${!e.isHierarchy ? `<text x="${mx}" y="${my - 5}" text-anchor="middle" fill="#94a3b8" font-size="10">${this.escapeHtml(e.label || e.relation)}</text>` : ""}
        `;
      }).join("");

      const nodeSvg = nodes.map(n => {
        const pos = positions.get(n.id);
        const fill = colorByStatus[n.status] || "#475569";
        const isHighlighted = !highlightPathIds || highlightPathIds.has(n.id);
        const short = n.label.length > 20 ? n.label.slice(0, 19) + "…" : n.label;
        return `
          <g class="kg-node" style="cursor:pointer; opacity:${isHighlighted ? 1 : 0.35};" onclick="Workspace.inspectGraphNode('${n.id}')">
            <circle cx="${pos.x}" cy="${pos.y}" r="${n.nodeType === "subject" ? 22 : 16}"
              fill="#1e293b" stroke="${fill}" stroke-width="${n.hasDueReview ? 3.5 : 2.5}" />
            <text x="${pos.x}" y="${pos.y + 4}" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="600">${n.masteryScore}%</text>
            <text x="${pos.x}" y="${pos.y + 32}" text-anchor="middle" fill="#cbd5e1" font-size="11">${this.escapeHtml(short)}</text>
          </g>
        `;
      }).join("");

      container.innerHTML = `
        <svg viewBox="0 0 ${width} ${height}" style="width:100%; height:auto; max-height:440px; display:block;">
          <defs>
            <marker id="kg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
          </defs>
          ${edgeSvg}
          ${nodeSvg}
        </svg>
      `;
    } catch (err) {
      container.innerHTML = `<p style="color:var(--danger); padding:1rem;">${this.escapeHtml(err.message)}</p>`;
    }
  },

  highlightPrerequisitePath(targetNodeId) {
    const visited = new Set([targetNodeId]);
    const queue = [targetNodeId];
    const edges = this.graphEdgesCache || [];
    while (queue.length) {
      const cur = queue.shift();
      edges.forEach(e => {
        if (e.targetNodeId === cur && !visited.has(e.sourceNodeId)) {
          visited.add(e.sourceNodeId);
          queue.push(e.sourceNodeId);
        }
      });
    }
    this.loadAndRenderGraph(visited);
  },

  inspectGraphNode(nodeId) {
    const node = this.nodes.find(n => n.id === nodeId);
    const panel = document.getElementById("ws-graph-inspector");
    if (!node || !panel) return;
    const connected = (this.graphEdgesCache || []).filter(e => !e.isHierarchy && (e.sourceNodeId === nodeId || e.targetNodeId === nodeId));
    panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <div>
          <strong>${this.escapeHtml(node.title)}</strong>
          <span class="tag-badge" style="margin-left:0.5rem;">${node.nodeType} • ${node.masteryScore || 0}% Mastery</span>
          <div style="font-size:0.85rem; color:var(--text-secondary); margin-top:0.25rem;">${this.escapeHtml(node.summary || "")}</div>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button class="btn btn-sm btn-secondary" onclick="Workspace.highlightPrerequisitePath('${node.id}')">Trace Prerequisites</button>
          <button class="btn btn-sm btn-secondary" onclick="Workspace.loadAndRenderGraph(null)">Reset Highlight</button>
          <button class="btn btn-sm btn-secondary" onclick="Workspace.switchTab('notes'); Workspace.selectNode('${node.id}')">Open Notes</button>
          <button class="btn btn-sm btn-primary" onclick="Workspace.launchRecommendedFeynman('${node.id}')">Feynman Check</button>
        </div>
      </div>
      ${connected.length ? `
        <div style="margin-top:0.6rem; padding-top:0.5rem; border-top:1px solid var(--border-subtle); display:flex; gap:0.4rem; flex-wrap:wrap;">
          ${connected.map(e => `
            <span class="tag-badge">
              ${this.escapeHtml(e.label || e.relation)}
              <button type="button" style="background:none; border:none; color:var(--danger); cursor:pointer; margin-left:0.3rem;" onclick="Workspace.deleteEdge('${e.id}')">×</button>
            </span>
          `).join("")}
        </div>
      ` : ""}
    `;
  },

  async deleteEdge(edgeId) {
    if (!this.currentBundle) return;
    try {
      await API.deleteGraphEdge(this.currentBundle.id, edgeId);
      await this.loadAndRenderGraph();
      App.showToast("Link removed.", "info");
    } catch (err) {
      App.showToast(err.message, "error");
    }
  },

  async createEdgeFromForm() {
    if (!this.currentBundle) return;
    const sourceNodeId = document.getElementById("ws-edge-source").value;
    const targetNodeId = document.getElementById("ws-edge-target").value;
    const relation = document.getElementById("ws-edge-relation").value;
    const label = document.getElementById("ws-edge-label").value.trim() || relation;

    try {
      await API.createGraphEdge(this.currentBundle.id, { sourceNodeId, targetNodeId, relation, label });
      document.getElementById("ws-edge-label").value = "";
      this.graphMode = "concept";
      await this.loadAndRenderGraph();
      App.showToast("Concept connection added.", "success");
    } catch (err) {
      App.showToast(err.message, "error");
    }
  },

  // ── Feynman Technique Studio ───────────────────────────────────────────────
  toggleVoiceDictation() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const btn = document.getElementById("btn-feynman-mic");
    const textarea = document.getElementById("feynman-input");
    if (!SpeechRec) {
      App.showToast("Voice dictation requires a Chromium/Web Speech compatible browser; type your explanation instead.", "info");
      return;
    }
    if (this.recognition) {
      this.recognition.stop();
      this.recognition = null;
      if (btn) btn.textContent = "Voice Dictate";
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal && textarea) {
          textarea.value += (textarea.value ? " " : "") + event.results[i][0].transcript;
        }
      }
    };
    rec.onerror = () => {
      if (btn) btn.textContent = "Voice Dictate";
      this.recognition = null;
    };
    rec.onend = () => {
      if (btn) btn.textContent = "Voice Dictate";
      this.recognition = null;
    };
    rec.start();
    this.recognition = rec;
    if (btn) btn.textContent = "Stop Recording";
  },

  async submitFeynman() {
    if (!this.currentBundle) return;
    const topicId = document.getElementById("feynman-topic-select").value;
    const explanation = document.getElementById("feynman-input").value.trim();
    const out = document.getElementById("feynman-feedback-box");
    if (!explanation) {
      App.showToast("Write your explanation in plain words first.", "error");
      return;
    }

    if (out) {
      out.style.display = "block";
      out.innerHTML = `<p style="color:var(--text-muted);">Analyzing clarity, jargon, and conceptual gaps...</p>`;
    }

    try {
      const res = await API.submitFeynman({
        bundleId: this.currentBundle.id,
        topicId,
        explanation
      });
      const s = res.session;
      if (out) {
        const delta = Number(s.masteryDelta || 0);
        const deltaStr = delta > 0 ? `+${delta}%` : `${delta}%`;
        const verdictColor = s.passed ? "var(--success)" : "var(--danger)";
        const verdictLabel = s.passed ? "PASSED" : "NEEDS CORRECTION";
        const errorsHtml = (s.factualErrors || []).length
          ? `<div style="margin:0.65rem 0; padding:0.65rem; border:1px solid var(--danger); border-radius:6px; background:rgba(220,38,38,0.08);">
              <strong style="color:var(--danger);">Factual Faults &amp; Contradictions Detected:</strong>
              ${s.factualErrors.map(e => `
                <div style="margin-top:0.45rem; font-size:0.84rem;">
                  <div><span class="tag-badge">${this.escapeHtml(e.severity || "fault")}</span> <strong>Your claim:</strong> "${this.escapeHtml(e.studentClaim || "")}"</div>
                  <div style="color:var(--text-secondary);"><strong>Why wrong:</strong> ${this.escapeHtml(e.whyWrong || "")}</div>
                  <div style="color:var(--success);"><strong>Correction:</strong> ${this.escapeHtml(e.correction || "")}</div>
                </div>
              `).join("")}
            </div>`
          : "";

        out.innerHTML = `
          ${s.aiRequiredNotice ? `<div style="margin-bottom:0.65rem; padding:0.55rem 0.7rem; border:1px solid var(--warning); border-radius:6px; font-size:0.82rem; color:var(--warning);">${this.escapeHtml(s.aiRequiredNotice)}</div>` : ""}
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <strong style="color:${verdictColor};">${verdictLabel}</strong>
              <span class="tag-badge">${s.provider}</span>
              <span class="tag-badge">Mastery: ${s.masteryBefore}% → ${s.masteryAfter}% (${deltaStr})</span>
              ${res.xpAwarded > 0 ? `<span class="tag-badge">+${res.xpAwarded} XP</span>` : ""}
            </div>
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
              <span class="tag-badge">Accuracy: ${s.accuracyScore ?? s.overallScore}%</span>
              <span class="tag-badge">Clarity: ${s.clarityScore}%</span>
              <span class="tag-badge">Completeness: ${s.completenessScore}%</span>
            </div>
          </div>
          <p style="margin-bottom:0.75rem;">${this.escapeHtml(s.simplifiedFeedback)}</p>
          ${errorsHtml}
          ${(s.causalGaps || []).length ? `<div style="margin-bottom:0.5rem;"><strong>Causal Gaps:</strong><ul style="margin-left:1.2rem;">${s.causalGaps.map(x => `<li>${this.escapeHtml(x)}</li>`).join("")}</ul></div>` : ""}
          ${(s.strengths || []).length ? `<div style="margin-bottom:0.5rem;"><strong>Accurate Points:</strong> ${s.strengths.map(x => this.escapeHtml(x)).join(" ")}</div>` : ""}
          ${(s.missingConcepts || []).length ? `<div style="margin-bottom:0.5rem;"><strong>Missing Concepts:</strong><ul style="margin-left:1.2rem;">${s.missingConcepts.map(x => `<li>${this.escapeHtml(x)}</li>`).join("")}</ul></div>` : ""}
          ${(s.jargonFlags || []).length ? `<div style="margin-bottom:0.5rem;"><strong>Unexplained Jargon:</strong><ul style="margin-left:1.2rem;">${s.jargonFlags.map(x => `<li>${this.escapeHtml(typeof x === "string" ? x : `${x.term}: ${x.issue}`)}</li>`).join("")}</ul></div>` : ""}
          ${(s.socraticFollowUps || []).length ? `
            <div style="margin:0.65rem 0; padding:0.65rem; background:var(--bg-secondary); border:1px solid var(--border-subtle); border-radius:6px;">
              <strong>Socratic Follow-Up Questions:</strong>
              <ul style="margin-left:1.2rem; margin-top:0.25rem;">${s.socraticFollowUps.map(q => `<li>${this.escapeHtml(q)}</li>`).join("")}</ul>
              <button type="button" class="btn btn-sm btn-secondary" style="margin-top:0.45rem;" onclick="document.getElementById('feynman-input').focus(); document.getElementById('feynman-input').value += '\\n\\nCorrection: '">Revise &amp; Fix Faults</button>
            </div>
          ` : ""}
          <div style="font-size:0.85rem; color:var(--text-secondary); margin-top:0.5rem;"><strong>Next Step:</strong> ${this.escapeHtml(s.suggestedNextStep)}</div>
        `;
      }
      await this.refreshNodes(topicId);
      await this.loadAdaptiveBanner();
      await this.loadFeynmanHistory();
      App.showToast(s.passed ? `Feynman passed! (+${res.xpAwarded} XP)` : "Faults/gaps detected — see feedback and revise.", s.passed ? "success" : "warning");
    } catch (err) {
      if (out) out.innerHTML = `<p style="color:var(--danger);">${this.escapeHtml(err.message)}</p>`;
    }
  },

  async loadFeynmanHistory() {
    if (!this.currentBundle) return;
    const list = document.getElementById("feynman-history-list");
    if (!list) return;
    try {
      const res = await API.getFeynmanHistory(this.currentBundle.id);
      const sessions = res.sessions || [];
      if (!sessions.length) {
        list.innerHTML = `<p style="color:var(--text-muted); font-size:0.85rem;">No Feynman sessions recorded yet for this bundle.</p>`;
        return;
      }
      list.innerHTML = sessions.slice(0, 5).map(s => `
        <div class="mini-item">
          <div style="display:flex; justify-content:space-between;">
            <strong>${this.escapeHtml(s.topicTitle)}</strong>
            <span class="tag-badge">${s.overallScore}%</span>
          </div>
          <div style="font-size:0.82rem; color:var(--text-secondary); margin-top:0.2rem;">${this.escapeHtml(s.simplifiedFeedback)}</div>
        </div>
      `).join("");
    } catch (_) {}
  },

  // ── Interleaved & Deliberate Practice ──────────────────────────────────────
  async startInterleavedPractice() {
    if (!this.currentBundle) return;
    const container = document.getElementById("interleaved-player");
    if (!container) return;

    try {
      const res = await API.getInterleavedSession(this.currentBundle.id, 8);
      this.interleavedItems = res.items || [];
      this.interleavedIdx = 0;
      this.interleavedCorrect = 0;

      if (!this.interleavedItems.length) {
        container.innerHTML = `<p style="color:var(--text-muted);">Add flashcards or generate a practice test from your notes to unlock interleaved mixed drills.</p>`;
        return;
      }
      this.renderInterleavedItem();
    } catch (err) {
      container.innerHTML = `<p style="color:var(--danger);">${this.escapeHtml(err.message)}</p>`;
    }
  },

  renderInterleavedItem() {
    const container = document.getElementById("interleaved-player");
    if (!container) return;

    if (this.interleavedIdx >= this.interleavedItems.length) {
      const total = this.interleavedItems.length;
      const pct = Math.round((this.interleavedCorrect / Math.max(1, total)) * 100);
      API.completeInterleavedSession({
        bundleId: this.currentBundle.id,
        correctCount: this.interleavedCorrect,
        totalCount: total
      }).then(res => {
        App.showToast(`Interleaved drill finished (+${res.xpAwarded} XP)`, "success");
      }).catch(() => {});

      container.innerHTML = `
        <div style="padding:1rem; border:1px solid var(--border-subtle); border-radius:8px;">
          <strong>Mixed Drill Complete: ${this.interleavedCorrect} / ${total} (${pct}%)</strong>
          <p style="font-size:0.85rem; color:var(--text-secondary); margin-top:0.3rem;">Switching between different topics strengthens long-term discrimination and exam transfer.</p>
          <button class="btn btn-sm btn-primary" style="margin-top:0.75rem;" onclick="Workspace.startInterleavedPractice()">Run Another Mixed Set</button>
        </div>
      `;
      return;
    }

    const item = this.interleavedItems[this.interleavedIdx];
    const progress = `Item ${this.interleavedIdx + 1} of ${this.interleavedItems.length}`;

    if (item.itemType === "mcq") {
      container.innerHTML = `
        <div style="padding:1rem; border:1px solid var(--border-subtle); border-radius:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
            <span style="font-size:0.8rem; color:var(--text-muted);">${progress} • Interleaved MCQ</span>
            ${item.hint ? `<button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('interleaved-hint-box').style.display='block'">Show Hint</button>` : ""}
          </div>
          <div id="interleaved-hint-box" style="display:none; font-size:0.82rem; color:var(--accent-secondary); margin-bottom:0.6rem;">Hint: ${this.escapeHtml(item.hint || "")}</div>
          <div style="font-weight:600; margin-bottom:0.75rem;">${this.escapeHtml(item.prompt)}</div>
          <div style="display:flex; flex-direction:column; gap:0.4rem;">
            ${item.options.map((opt, i) => `
              <button class="btn btn-sm btn-secondary" style="justify-content:flex-start; text-align:left;" onclick="Workspace.answerInterleavedMcq(${i})">${this.escapeHtml(opt)}</button>
            `).join("")}
          </div>
          <div id="interleaved-item-feedback" style="margin-top:0.6rem; font-size:0.85rem;"></div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div style="padding:1rem; border:1px solid var(--border-subtle); border-radius:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem;">
            <span style="font-size:0.8rem; color:var(--text-muted);">${progress} • Active Recall Prompt</span>
            ${item.hint ? `<button type="button" class="btn btn-sm btn-secondary" onclick="document.getElementById('interleaved-hint-box').style.display='block'">Show Hint</button>` : ""}
          </div>
          <div id="interleaved-hint-box" style="display:none; font-size:0.82rem; color:var(--accent-secondary); margin-bottom:0.6rem;">Hint: ${this.escapeHtml(item.hint || "")}</div>
          <div style="font-weight:600; margin-bottom:0.75rem;">${this.escapeHtml(item.prompt)}</div>
          <button class="btn btn-sm btn-secondary" onclick="document.getElementById('interleaved-reveal').style.display='block'">Reveal Answer</button>
          <div id="interleaved-reveal" style="display:none; margin-top:0.75rem; padding-top:0.75rem; border-top:1px solid var(--border-subtle);">
            <div style="margin-bottom:0.6rem;">${this.escapeHtml(item.answer)}</div>
            <div style="display:flex; gap:0.5rem;">
              <button class="btn btn-sm btn-primary" onclick="Workspace.advanceInterleaved(true)">Recalled Correctly</button>
              <button class="btn btn-sm btn-secondary" onclick="Workspace.advanceInterleaved(false)">Missed / Need Review</button>
            </div>
          </div>
        </div>
      `;
    }
  },

  answerInterleavedMcq(selectedIdx) {
    const item = this.interleavedItems[this.interleavedIdx];
    const isRight = selectedIdx === item.correctAnswerIndex;
    if (isRight) this.interleavedCorrect++;
    const fb = document.getElementById("interleaved-item-feedback");
    if (fb) {
      fb.innerHTML = `
        <span style="color:${isRight ? "var(--success)" : "var(--danger)"}; font-weight:600;">
          ${isRight ? "Correct." : `Incorrect — Answer: ${this.escapeHtml(item.options[item.correctAnswerIndex])}`}
        </span>
        <div style="color:var(--text-secondary); margin-top:0.25rem;">${this.escapeHtml(item.explanation || "")}</div>
        <button class="btn btn-sm btn-primary" style="margin-top:0.5rem;" onclick="Workspace.interleavedIdx++; Workspace.renderInterleavedItem();">Next</button>
      `;
    }
  },

  advanceInterleaved(wasCorrect) {
    if (wasCorrect) this.interleavedCorrect++;
    this.interleavedIdx++;
    this.renderInterleavedItem();
  },

  // ── AI Study Tutor, Short-Answer Grader & Auto-Organize ───────────────────
  async askTutor() {
    if (!this.currentBundle) return;
    const input = document.getElementById("tutor-input");
    const mode = document.getElementById("tutor-mode-select")?.value || "explain";
    const log = document.getElementById("tutor-chat-log");
    const q = input?.value.trim();
    if (!q || !log) return;

    if (!this.tutorHistory) this.tutorHistory = [];
    this.tutorHistory.push({ role: "user", content: q });
    input.value = "";

    log.innerHTML += `<div style="margin-bottom:0.55rem;"><strong>You:</strong> ${this.escapeHtml(q)}</div>`;
    const pendingId = `tutor_pend_${Date.now()}`;
    log.innerHTML += `<div id="${pendingId}" style="margin-bottom:0.55rem; color:var(--text-muted);">Thinking...</div>`;
    log.scrollTop = log.scrollHeight;

    try {
      const res = await API.askTutor({
        bundleId: this.currentBundle.id,
        question: q,
        mode,
        history: this.tutorHistory.slice(-6)
      });
      this.tutorHistory.push({ role: "assistant", content: res.reply });
      const pend = document.getElementById(pendingId);
      const citeHtml = (res.citedTopics || []).length
        ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.2rem;">Sources: ${res.citedTopics.map(t => this.escapeHtml(t.title)).join(", ")} • ${res.provider}</div>`
        : "";
      if (pend) {
        pend.style.color = "var(--text-primary)";
        pend.innerHTML = `<strong>Tutor:</strong> ${this.escapeHtml(res.reply).replace(/\n/g, "<br>")}${citeHtml}`;
      }
      log.scrollTop = log.scrollHeight;
    } catch (err) {
      const pend = document.getElementById(pendingId);
      if (pend) pend.innerHTML = `<span style="color:var(--danger);">${this.escapeHtml(err.message)}</span>`;
    }
  },

  async gradeShortAnswer() {
    if (!this.currentBundle) return;
    const topicId = document.getElementById("short-answer-topic-select")?.value;
    const question = document.getElementById("short-answer-question")?.value.trim();
    const answer = document.getElementById("short-answer-input")?.value.trim();
    const out = document.getElementById("short-answer-feedback");
    if (!answer || !out) return;

    out.style.display = "block";
    out.innerHTML = `<span style="color:var(--text-muted);">Grading your answer...</span>`;

    try {
      const res = await API.gradeShortAnswer({ topicId, question, answer });
      out.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
          <strong style="color:${res.passed ? "var(--success)" : "var(--danger)"};">${res.passed ? "PASSED" : "NEEDS WORK"} (${res.score}%)</strong>
          <span class="tag-badge">Mastery: ${res.masteryAfter}% • ${res.provider}</span>
        </div>
        ${res.fault ? `<div style="color:var(--danger); margin-bottom:0.35rem;"><strong>Fault:</strong> ${this.escapeHtml(res.fault)}</div>` : ""}
        <div style="margin-bottom:0.35rem;">${this.escapeHtml(res.feedback)}</div>
        ${res.idealAnswer ? `<div style="font-size:0.82rem; color:var(--text-secondary);"><strong>Ideal Answer:</strong> ${this.escapeHtml(res.idealAnswer)}</div>` : ""}
      `;
      await this.refreshNodes(topicId);
    } catch (err) {
      out.innerHTML = `<span style="color:var(--danger);">${this.escapeHtml(err.message)}</span>`;
    }
  },

  async autoOrganizeCurrentNote() {
    if (!this.currentBundle) return;
    const title = document.getElementById("ws-node-title-input")?.value.trim();
    const text = document.getElementById("ws-node-markdown-input")?.value.trim();
    if (!text) {
      App.showToast("Write or import notes first to auto-split into topics & graph links.", "error");
      return;
    }
    try {
      App.showToast("Structuring notes into topics & Knowledge Graph...", "info");
      const res = await API.autoOrganizeBundle({
        bundleId: this.currentBundle.id,
        nodeId: this.activeNodeId,
        title,
        text
      });
      await this.refreshNodes();
      App.showToast(`Created ${res.createdTopicsCount} topics and ${res.createdEdgesCount} graph links (${res.provider}).`, "success");
    } catch (err) {
      App.showToast("Auto-organize failed: " + err.message, "error");
    }
  },

  // ── Bundle Settings & Sharing ──────────────────────────────────────────────
  populateSettingsForm() {
    const b = this.currentBundle;
    if (!b) return;
    document.getElementById("ws-set-name").value = b.name || "";
    document.getElementById("ws-set-goal").value = b.goal || "";
    document.getElementById("ws-set-visibility").value = b.visibility || "private";
    document.getElementById("ws-set-level").value = b.targetLevel || "intermediate";
    document.getElementById("ws-set-enable3d").checked = b.enable3D !== false;

    const shareUrl = `${window.location.origin}/?share=${b.shareToken || ""}`;
    document.getElementById("ws-share-url").value = b.visibility === "private" ? "(Switch visibility to Link-Only or Global to share)" : shareUrl;
  },

  async saveBundleSettings() {
    if (!this.currentBundle) return;
    try {
      const res = await API.updateBundle(this.currentBundle.id, {
        name: document.getElementById("ws-set-name").value.trim(),
        goal: document.getElementById("ws-set-goal").value.trim(),
        visibility: document.getElementById("ws-set-visibility").value,
        targetLevel: document.getElementById("ws-set-level").value,
        enable3D: document.getElementById("ws-set-enable3d").checked
      });
      this.currentBundle = { ...this.currentBundle, ...res.bundle };
      this.renderHeader();
      this.populateSettingsForm();
      App.showToast("Bundle settings updated.", "success");
    } catch (err) {
      App.showToast("Could not update settings: " + err.message, "error");
    }
  },

  escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

window.Workspace = Workspace;

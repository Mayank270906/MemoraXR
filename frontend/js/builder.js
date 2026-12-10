/**
 * MemoraXR Room & 3D Model / Fact Builder
 * Enables dynamic room creation, GLB 3D model anchoring, and scientific fact authoring.
 */

const Builder = {
  availableModels: [],

  init() {
    this.bindEvents();
    this.fetchAvailableModels();
  },

  async fetchAvailableModels() {
    try {
      const res = await API.getModels();
      this.availableModels = res.models || [];
      this.populateModelDropdown();
    } catch (err) {
      console.warn("[Builder] Could not fetch model list:", err);
    }
  },

  async populatePalaceDropdown() {
    const select = document.getElementById("concept-palace-select");
    if (!select) return;

    try {
      let palaces = Palace.allPalaces || [];
      if (!palaces.length) {
        const res = await API.getPalaces();
        palaces = res.palaces || [];
        Palace.allPalaces = palaces;
      }

      select.innerHTML = "";
      palaces.forEach(p => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = `${p.name} (${p.theme || 'custom'})`;
        select.appendChild(opt);
      });

      if (Palace.currentPalace) {
        select.value = Palace.currentPalace.id;
      }
    } catch (err) {
      console.warn("[Builder] Could not populate palace dropdown:", err);
    }
  },

  populateModelDropdown() {
    const select = document.getElementById("concept-model-select");
    if (!select) return;

    select.innerHTML = `<option value="">-- Choose from Pre-Installed 3D Models --</option>`;

    const categories = {
      astronomy: "🌌 Astronomy & Cosmos Models",
      biology: "🧬 Biology & Anatomy Models",
      uploads: "📁 Custom Uploaded Models"
    };

    Object.keys(categories).forEach(cat => {
      const group = document.createElement("optgroup");
      group.label = categories[cat];

      const catModels = this.availableModels.filter(m => m.category === cat);
      catModels.forEach(m => {
        const opt = document.createElement("option");
        opt.value = m.url;
        opt.textContent = `${m.name} (${m.filename})`;
        opt.setAttribute("data-category", cat);
        group.appendChild(opt);
      });

      if (catModels.length > 0) {
        select.appendChild(group);
      }
    });
  },

  bindEvents() {
    // -------------------------------------------------------------
    // 1. CREATE NEW ROOM MODAL
    // -------------------------------------------------------------
    const createRoomBtn = document.getElementById("btn-create-room");
    const createRoomNavBtn = document.getElementById("btn-nav-create-room");
    const roomModal = document.getElementById("modal-create-room");
    const closeRoomBtn = document.getElementById("btn-close-room-modal");
    const cancelRoomBtn = document.getElementById("btn-cancel-room");
    const roomForm = document.getElementById("form-create-room");

    const openRoomModal = () => {
      if (roomModal) roomModal.classList.add("active");
    };

    const closeRoomModal = () => {
      if (roomModal) roomModal.classList.remove("active");
      if (roomForm) roomForm.reset();
    };

    if (createRoomBtn) createRoomBtn.addEventListener("click", openRoomModal);
    if (createRoomNavBtn) createRoomNavBtn.addEventListener("click", openRoomModal);
    if (closeRoomBtn) closeRoomBtn.addEventListener("click", closeRoomModal);
    if (cancelRoomBtn) cancelRoomBtn.addEventListener("click", closeRoomModal);

    if (roomForm) {
      roomForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("room-name").value.trim();
        const theme = document.getElementById("room-theme").value;
        const description = document.getElementById("room-desc").value.trim();
        const goal = document.getElementById("bundle-goal")?.value.trim() || "";
        const visibility = document.getElementById("bundle-visibility")?.value || "private";
        const targetLevel = document.getElementById("bundle-level")?.value || "intermediate";
        const enable3D = document.getElementById("bundle-enable-3d") ? document.getElementById("bundle-enable-3d").checked : true;

        if (!name) {
          App.showToast("Please enter a bundle name.", "error");
          return;
        }

        try {
          const res = await API.createBundle({
            name,
            theme,
            description,
            goal,
            visibility,
            targetLevel,
            enable3D
          });

          App.showToast(`Bundle "${name}" created.`, "success");
          closeRoomModal();

          // Refresh and open the new bundle workspace
          await App.loadDashboardData();
          await App.loadPalacesList();
          if (typeof Workspace !== "undefined") {
            await Workspace.openBundle(res.bundle.id);
          } else {
            App.enterPalace(res.bundle.id);
          }
        } catch (err) {
          App.showToast("Failed to create bundle: " + err.message, "error");
        }
      });
    }

    // -------------------------------------------------------------
    // 2. ADD 3D MODEL & FACT MODAL
    // -------------------------------------------------------------
    const addConceptBtn = document.getElementById("btn-add-concept");
    const conceptModal = document.getElementById("modal-add-concept");
    const closeConceptBtn = document.getElementById("btn-close-concept-modal");
    const cancelConceptBtn = document.getElementById("btn-cancel-concept");
    const conceptForm = document.getElementById("form-add-concept");
    const fileUploadInput = document.getElementById("concept-model-file");
    const modelSelect = document.getElementById("concept-model-select");
    const modelUrlInput = document.getElementById("concept-model-url");

    const openConceptModal = async () => {
      await this.populatePalaceDropdown();
      this.populateModelDropdown();
      if (conceptModal) conceptModal.classList.add("active");
    };

    const closeConceptModal = () => {
      if (conceptModal) conceptModal.classList.remove("active");
      if (conceptForm) conceptForm.reset();
    };

    if (addConceptBtn) addConceptBtn.addEventListener("click", openConceptModal);
    if (closeConceptBtn) closeConceptBtn.addEventListener("click", closeConceptModal);
    if (cancelConceptBtn) cancelConceptBtn.addEventListener("click", closeConceptModal);

    // Sync Model selection with URL field and auto-set optimal scale
    if (modelSelect && modelUrlInput) {
      modelSelect.addEventListener("change", (e) => {
        const val = e.target.value;
        if (val) {
          modelUrlInput.value = val;
          const scaleInput = document.getElementById("concept-model-scale");
          if (scaleInput) {
            const urlLower = val.toLowerCase();
            if (urlLower.includes("sun") || urlLower.includes("jupiter") || urlLower.includes("saturn") || urlLower.includes("black_hole")) {
              scaleInput.value = "0.0008";
            } else if (urlLower.includes("heart")) {
              scaleInput.value = "0.0028";
            } else if (urlLower.includes("brain")) {
              scaleInput.value = "0.0016";
            } else if (urlLower.includes("neuron") || urlLower.includes("dna")) {
              scaleInput.value = "0.0015";
            } else if (urlLower.includes("burger")) {
              scaleInput.value = "0.008";
            } else {
              scaleInput.value = "0.001";
            }
          }
        }
      });
    }

    // Handle Custom GLB File Upload
    if (fileUploadInput) {
      fileUploadInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("model", file);

        try {
          App.showToast("Uploading 3D model...", "info");
          const res = await API.uploadModel(formData);
          if (res && res.model) {
            App.showToast(`Uploaded "${res.model.name}"!`, "success");
            if (modelUrlInput) modelUrlInput.value = res.model.url;
            // Refresh models list
            await this.fetchAvailableModels();
          }
        } catch (err) {
          App.showToast("Model upload failed: " + err.message, "error");
        }
      });
    }

    // Handle Text / Image to 3D GLB Generation
    const gen3dBtn = document.getElementById("btn-generate-3d");
    if (gen3dBtn) {
      gen3dBtn.addEventListener("click", async () => {
        const prompt = document.getElementById("gen-3d-prompt")?.value.trim() || document.getElementById("concept-title")?.value.trim();
        const imgFile = document.getElementById("gen-3d-image")?.files?.[0];
        if (!prompt && !imgFile) {
          App.showToast("Enter a 3D prompt (e.g. 'DNA Helix' or 'Atom Orbit') or attach an image.", "error");
          return;
        }
        try {
          gen3dBtn.disabled = true;
          gen3dBtn.textContent = "Generating...";
          const fd = new FormData();
          fd.append("prompt", prompt || "Study Artifact");
          if (imgFile) fd.append("image", imgFile);
          const res = await API.generate3DModel(fd);
          if (res && res.model) {
            if (modelUrlInput) modelUrlInput.value = res.model.url;
            const scaleInput = document.getElementById("concept-model-scale");
            if (scaleInput) scaleInput.value = "1.0";
            await this.fetchAvailableModels();
            App.showToast(`Generated 3D model (${res.model.engine})`, "success");
          }
        } catch (err) {
          App.showToast("3D generation failed: " + err.message, "error");
        } finally {
          gen3dBtn.disabled = false;
          gen3dBtn.textContent = "Generate 3D";
        }
      });
    }

    // Submit Concept & 3D Model Form
    if (conceptForm) {
      conceptForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const title = document.getElementById("concept-title").value.trim();
        const mnemonic = document.getElementById("concept-mnemonic").value.trim();
        const location = document.getElementById("concept-location").value;
        
        let modelUrl = document.getElementById("concept-model-url").value.trim();
        if (!modelUrl && modelSelect && modelSelect.value) {
          modelUrl = modelSelect.value;
        }

        const scaleVal = parseFloat(document.getElementById("concept-model-scale").value) || 0.001;
        const description = document.getElementById("concept-desc").value.trim();
        const notes = document.getElementById("concept-notes").value.trim();
        const tags = document.getElementById("concept-tags").value.split(",").map(t => t.trim()).filter(Boolean);

        // Optional Quiz Field values
        const quizQ = document.getElementById("concept-quiz-q") ? document.getElementById("concept-quiz-q").value.trim() : "";
        const quizOptA = document.getElementById("concept-quiz-opt-a") ? document.getElementById("concept-quiz-opt-a").value.trim() : "";
        const quizOptB = document.getElementById("concept-quiz-opt-b") ? document.getElementById("concept-quiz-opt-b").value.trim() : "";
        const quizOptC = document.getElementById("concept-quiz-opt-c") ? document.getElementById("concept-quiz-opt-c").value.trim() : "";
        const quizOptD = document.getElementById("concept-quiz-opt-d") ? document.getElementById("concept-quiz-opt-d").value.trim() : "";
        const quizCorrectIdx = document.getElementById("concept-quiz-correct") ? parseInt(document.getElementById("concept-quiz-correct").value) : 0;
        const quizExp = document.getElementById("concept-quiz-exp") ? document.getElementById("concept-quiz-exp").value.trim() : "";

        if (!title) {
          App.showToast("Please provide at least a concept title.", "error");
          return;
        }

        // Resolve 3D position based on numbered locus
        let position = { x: 0, y: 1.4, z: 0 };
        if (Palace.lociPositions && Palace.lociPositions[location]) {
          position = { ...Palace.lociPositions[location].position };
        } else {
          const idx = (parseInt(location, 10) - 1) || 0;
          if (Palace.slotPositions && Palace.slotPositions[idx % Palace.slotPositions.length]) {
            const slot = Palace.slotPositions[idx % Palace.slotPositions.length];
            position = { x: slot.x, y: 1.4, z: slot.z };
          }
        }

        const palaceSelect = document.getElementById("concept-palace-select");
        const palaceId = palaceSelect && palaceSelect.value
          ? palaceSelect.value
          : (Palace.currentPalace ? Palace.currentPalace.id : "palace_astronomy");

        const conceptData = {
          title,
          mnemonic,
          location,
          modelUrl,
          modelScale: { x: scaleVal, y: scaleVal, z: scaleVal },
          modelRotation: { x: 0, y: 0, z: 0 },
          position,
          description,
          notes,
          tags
        };

        if (quizQ && quizOptA && quizOptB) {
          conceptData.quizQuestion = {
            question: quizQ,
            options: [quizOptA, quizOptB, quizOptC || "Option C", quizOptD || "Option D"],
            correctAnswerIndex: quizCorrectIdx,
            explanation: quizExp || `Key scientific takeaway for ${title}.`
          };
        }

        try {
          await API.createConcept(palaceId, conceptData);
          App.showToast(`✨ 3D Model & Fact "${title}" anchored into room at Locus ${location}!`, "success");
          closeConceptModal();
          
          // Reload active 3D room to reflect newly added model instantly
          if (Palace.currentPalace && Palace.currentPalace.id === palaceId) {
            await Palace.loadPalace(palaceId);
          } else {
            await App.enterPalace(palaceId);
          }
        } catch (err) {
          App.showToast("Failed to save concept: " + err.message, "error");
        }
      });
    }
  }
};

window.Builder = Builder;

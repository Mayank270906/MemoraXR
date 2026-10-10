/**
 * MemoraXR Hotspot & 3D Model Renderer — Home Edition
 *
 * Key design decisions:
 *  • NO rotation on models – they sit statically on wooden tables.
 *  • Clicking is fixed by attaching an invisible box collider (with real
 *    geometry) as the raycast target. A-Frame's raycaster can only intersect
 *    entities that have actual THREE.js meshes. The gltf-model's parent entity
 *    has none of its own, so clicks were silently missing. The invisible box
 *    owns both the `clickable-hotspot` class and the `hotspot-listener`
 *    component, so events fire correctly.
 */

// ─────────────────────────────────────────────────────────────────────────────
// A-Frame component: click / hover handler on the invisible collider
// ─────────────────────────────────────────────────────────────────────────────
if (typeof AFRAME !== 'undefined') {
  AFRAME.registerComponent('hotspot-listener', {
    schema: { conceptId: { type: 'string' } },
    init() {
      const conceptId = this.data.conceptId;

      this.el.addEventListener('mouseenter', () => {
        this.el.setAttribute('material', 'opacity', '0.08');
      });
      this.el.addEventListener('mouseleave', () => {
        this.el.setAttribute('material', 'opacity', '0');
      });
      this.el.addEventListener('click', () => {
        if (typeof EditMode !== 'undefined' && EditMode.active) {
          EditMode.selectForEdit(conceptId);
        } else {
          Hotspots.selectConcept(conceptId);
        }
      });
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function makeEl(tag, attrs = {}) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

// ─────────────────────────────────────────────────────────────────────────────
// EditMode — side-panel controls
// ─────────────────────────────────────────────────────────────────────────────
const EditMode = {
  active: false,
  selectedConceptId: null,

  toggle() {
    this.active = !this.active;
    this.active
      ? App.showToast('✏️ Edit Mode ON — Click any model', 'info')
      : App.showToast('Edit Mode OFF', 'info');
    if (!this.active) this.hideEditPanel();
    this._syncBtn();
  },

  _syncBtn() {
    const btn = document.getElementById('btn-edit-mode');
    if (!btn) return;
    if (this.active) {
      btn.textContent = '✅ Exit Edit';
      btn.style.background = 'linear-gradient(135deg,#5a3e2b,#7a5c3e)';
    } else {
      btn.textContent = '✏️ Edit Mode';
      btn.style.background = '';
    }
  },

  selectForEdit(conceptId) {
    this.selectedConceptId = conceptId;
    const concept = Hotspots.conceptsList.find(c => c.id === conceptId);
    if (!concept) return;
    this.showEditPanel(concept);
    App.showToast(`Selected: ${concept.title}`, 'info');
  },

  showEditPanel(concept) {
    const panel = document.getElementById('edit-panel');
    if (!panel) return;
    panel.classList.add('active');

    if (!concept) {
      document.getElementById('edit-no-selection').style.display = 'block';
      document.getElementById('edit-controls').style.display = 'none';
      if (document.getElementById('edit-decor-controls')) document.getElementById('edit-decor-controls').style.display = 'none';
      return;
    }

    document.getElementById('edit-no-selection').style.display = 'none';
    if (document.getElementById('edit-decor-controls')) document.getElementById('edit-decor-controls').style.display = 'none';
    document.getElementById('edit-controls').style.display = 'block';
    document.getElementById('edit-concept-title').textContent = concept.title;

    const scale = concept.modelScale;
    const sv = scale
      ? (typeof scale === 'object' ? scale.x : parseFloat(scale))
      : 0.001;
    document.getElementById('edit-scale-display').textContent = sv.toExponential(3);
    document.getElementById('edit-scale-input').value = sv;
    document.getElementById('edit-scale-slider').value = Math.min(sv, 5);

    const pos = concept.position || { x: 0, y: 0, z: 0 };
    document.getElementById('edit-pos-x').value = pos.x;
    document.getElementById('edit-pos-y').value = pos.y;
    document.getElementById('edit-pos-z').value = pos.z;
  },

  hideEditPanel() {
    const panel = document.getElementById('edit-panel');
    if (panel) panel.classList.remove('active');
    this.selectedConceptId = null;
    if (typeof Decorations !== 'undefined') Decorations.selectedDecorId = null;
  },

  applyScale(val) {
    if (!this.selectedConceptId) return;
    const v = parseFloat(val);
    if (isNaN(v) || v <= 0) return;
    const concept = Hotspots.conceptsList.find(c => c.id === this.selectedConceptId);
    if (!concept) return;
    concept.modelScale = { x: v, y: v, z: v };
    document.getElementById('edit-scale-display').textContent = v.toExponential(3);
    const me = document.querySelector(`[data-concept-id="${this.selectedConceptId}"] .model-entity`);
    if (me) me.setAttribute('scale', `${v} ${v} ${v}`);
    this._save(concept);
  },

  applyPosition() {
    if (!this.selectedConceptId) return;
    const x = parseFloat(document.getElementById('edit-pos-x').value) || 0;
    const y = parseFloat(document.getElementById('edit-pos-y').value) || 0;
    const z = parseFloat(document.getElementById('edit-pos-z').value) || 0;
    const concept = Hotspots.conceptsList.find(c => c.id === this.selectedConceptId);
    if (!concept) return;
    concept.position = { x, y, z };
    const anchor = document.querySelector(`[data-concept-id="${this.selectedConceptId}"]`);
    if (anchor) anchor.setAttribute('position', `${x} ${y} ${z}`);
    this._save(concept);
    App.showToast(`📍 Position for "${concept.title}" saved!`, 'success');
  },

  removeConcept() {
    if (!this.selectedConceptId) return;
    const concept = Hotspots.conceptsList.find(c => c.id === this.selectedConceptId);
    if (!confirm(`Remove "${concept ? concept.title : 'this model'}" from the room?`)) return;
    API.deleteConcept(this.selectedConceptId)
      .then(() => {
        App.showToast('Model removed.', 'success');
        this.hideEditPanel();
        if (Palace.currentPalace) Palace.loadPalace(Palace.currentPalace.id);
      })
      .catch(err => App.showToast('Failed: ' + err.message, 'error'));
  },

  _save(concept) {
    API.updateConcept(concept.id, {
      modelScale: concept.modelScale,
      position: concept.position
    }).catch(err => console.warn('[EditMode] Save failed:', err));
  }
};
window.EditMode = EditMode;

// ─────────────────────────────────────────────────────────────────────────────
// Hotspots — renderer
// ─────────────────────────────────────────────────────────────────────────────
const Hotspots = {
  conceptsList: [],
  selectedConcept: null,

  /**
   * Render concept hotspots — each is just the 3D model + invisible click box + name label.
   * No furniture is attached. Tables/chairs etc. are placed separately via the Décor system.
   */
  renderHotspots(concepts) {
    this.conceptsList = concepts || [];
    const container = document.getElementById('hotspots-container');
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);

    this.conceptsList.forEach((concept, index) => {
      const pos = concept.position || { x: index * 3 - 6, y: 0, z: 0 };

      // ── Root anchor at the concept's stored position ──────────────────
      const anchor = makeEl('a-entity', {
        id: `anchor-${concept.id}`,
        position: `${pos.x} ${pos.y} ${pos.z}`,
        'data-concept-id': concept.id
      });

      // ── 3D Model (static, no rotation, no animation) ──────────────────
      let modelEl;
      if (concept.modelUrl) {
        const sc = concept.modelScale;
        let sx = 0.001, sy = 0.001, sz = 0.001;
        if (sc) {
          if (typeof sc === 'object') { sx = sc.x || 0.001; sy = sc.y || 0.001; sz = sc.z || 0.001; }
          else { sx = sy = sz = parseFloat(sc) || 0.001; }
        }
        const ro = concept.modelRotation;
        const rx = ro ? (ro.x || 0) : 0;
        const ry = ro ? (ro.y || 0) : 0;
        const rz = ro ? (ro.z || 0) : 0;

        modelEl = makeEl('a-entity', {
          class: 'model-entity',
          'gltf-model': `url(${concept.modelUrl})`,
          scale: `${sx} ${sy} ${sz}`,
          rotation: `${rx} ${ry} ${rz}`
          // No position offset — sits at anchor's position
        });
      } else {
        // Fallback: simple cube placeholder
        modelEl = makeEl('a-box', {
          class: 'model-entity',
          width: '0.5', height: '0.5', depth: '0.5',
          position: '0 0.25 0',
          color: '#C4A882',
          material: 'roughness: 0.7; metalness: 0.05'
        });
      }

      // ── INVISIBLE CLICK COLLIDER ──────────────────────────────────────
      // A box with real geometry so the A-Frame raycaster can hit it.
      // This is the ONLY entity that carries class + hotspot-listener.
      const clickBox = makeEl('a-box', {
        class: 'clickable-hotspot',
        width: '1.2',
        height: '2.0',
        depth: '1.2',
        position: '0 1.0 0',
        material: 'transparent: true; opacity: 0; side: double; depthWrite: false',
        'hotspot-listener': `conceptId: ${concept.id}`
      });

      // ── Name label floating above the model ───────────────────────────
      const locusNum = concept.location ? `${concept.location}` : `${index + 1}`;
      const label = makeEl('a-entity', { position: '0 2.2 0' });
      const labelBg = makeEl('a-plane', {
        width: '1.8',
        height: '0.34',
        color: '#3B2A1A',
        material: 'transparent: true; opacity: 0.85; side: double'
      });
      const labelText = makeEl('a-text', {
        value: `Locus ${locusNum}: ${concept.title}`,
        align: 'center',
        position: '0 0 0.02',
        scale: '0.36 0.36 0.36',
        color: '#F5DEB3',
        font: 'roboto',
        side: 'double',
        'wrap-count': '28'
      });
      label.appendChild(labelBg);
      label.appendChild(labelText);

      // ── Assemble ──────────────────────────────────────────────────────
      anchor.appendChild(modelEl);
      anchor.appendChild(clickBox);
      anchor.appendChild(label);

      container.appendChild(anchor);
    });

    console.log(`[Hotspots] Rendered ${this.conceptsList.length} models (no tables, static)`);
  },

  selectConcept(conceptId) {
    const concept = this.conceptsList.find(c => c.id === conceptId)
      || (Palace.currentPalace?.concepts?.find(c => c.id === conceptId));
    if (!concept) return;
    this.selectedConcept = concept;
    this.displayHUD(concept);
  },

  displayHUD(concept) {
    const hud = document.getElementById('scene-hud');
    if (!hud) return;
    const q = id => document.getElementById(id);
    if (q('hud-title'))       q('hud-title').textContent = concept.title;
    if (q('hud-locus')) {
      const locDisplay = concept.location ? `Locus ${concept.location}` : 'Locus 1';
      q('hud-locus').textContent = `LOCATION: ${locDisplay.toUpperCase()}`;
    }
    if (q('hud-mnemonic'))    q('hud-mnemonic').textContent = concept.mnemonic ? `Mnemonic: "${concept.mnemonic}"` : '';
    if (q('hud-description')) q('hud-description').textContent = concept.description || '';
    if (q('hud-notes'))       q('hud-notes').textContent = concept.notes ? `Note: ${concept.notes}` : '';
    if (q('hud-model-tag'))   q('hud-model-tag').textContent = concept.modelUrl ? concept.modelUrl.split('/').pop() : 'Object';
    hud.classList.add('active');
  },

  closeHUD() {
    const hud = document.getElementById('scene-hud');
    if (hud) hud.classList.remove('active');
  }
};
window.Hotspots = Hotspots;

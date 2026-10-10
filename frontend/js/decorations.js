/**
 * MemoraXR Decoration System — Home Ambience & Aesthetic Items
 *
 * Decorations are aesthetic objects (tables, chairs, lamps, plants, shelves, etc.)
 * placed purely for decoration. They are NOT tied to concepts/facts.
 *
 * Presets:
 *   table | small_table | shelf | lamp | plant | rug | chair | cabinet | fireplace
 */

// ─────────────────────────────────────────────────────────────────────────────
// A-Frame click listener on decoration colliders
// ─────────────────────────────────────────────────────────────────────────────
if (typeof AFRAME !== 'undefined') {
  AFRAME.registerComponent('decor-listener', {
    schema: { decorId: { type: 'string' } },
    init() {
      const decorId = this.data.decorId;
      this.el.addEventListener('click', () => {
        if (typeof EditMode !== 'undefined' && EditMode.active) {
          Decorations.selectForEdit(decorId);
        }
      });
      this.el.addEventListener('mouseenter', () => {
        if (typeof EditMode !== 'undefined' && EditMode.active) {
          this.el.setAttribute('material', 'opacity', '0.12');
        }
      });
      this.el.addEventListener('mouseleave', () => {
        this.el.setAttribute('material', 'opacity', '0');
      });
    }
  });
}

function _mk(tag, attrs = {}) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function _shadeColor(hex, percent) {
  if (!hex || !hex.startsWith('#')) return hex || '#8B5E3C';
  const n = parseInt(hex.slice(1), 16);
  if (isNaN(n)) return hex;
  const r = Math.max(0, Math.min(255, ((n >> 16) & 0xff) + percent));
  const g = Math.max(0, Math.min(255, ((n >> 8)  & 0xff) + percent));
  const b = Math.max(0, Math.min(255, ( n        & 0xff) + percent));
  return `#${((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// PRESETS CATALOGUE
// ─────────────────────────────────────────────────────────────────────────────
const DECOR_PRESETS = {
  table: {
    label: 'Study Table',
    icon: '🪑',
    defaultColor: '#8B5E3C',
    description: 'A classic wooden study desk for room ambiance',
    boxSize: { w: 1.6, h: 0.9, d: 0.9 }
  },
  small_table: {
    label: 'Side Table',
    icon: '🟫',
    defaultColor: '#A0785A',
    description: 'Compact side table for corners or between models',
    boxSize: { w: 0.8, h: 0.7, d: 0.6 }
  },
  shelf: {
    label: 'Bookshelf',
    icon: '📚',
    defaultColor: '#7A5533',
    description: 'Tall wooden bookshelf with colourful scientific texts',
    boxSize: { w: 1.3, h: 2.5, d: 0.5 }
  },
  lamp: {
    label: 'Floor Lamp',
    icon: '💡',
    defaultColor: '#B8964A',
    description: 'Standing brass lamp emitting a warm ambient glow',
    boxSize: { w: 0.7, h: 2.1, d: 0.7 }
  },
  plant: {
    label: 'Potted Plant',
    icon: '🪴',
    defaultColor: '#3A7D44',
    description: 'Lush green potted plant to bring life into the room',
    boxSize: { w: 0.8, h: 1.1, d: 0.8 }
  },
  rug: {
    label: 'Area Rug',
    icon: '🟥',
    defaultColor: '#8B3A2A',
    description: 'Cosy patterned floor rug to define floor areas',
    boxSize: { w: 2.5, h: 0.1, d: 1.7 }
  },
  chair: {
    label: 'Armchair',
    icon: '🛋️',
    defaultColor: '#6B4E3D',
    description: 'Comfortable reading chair with wood armrests',
    boxSize: { w: 0.8, h: 1.0, d: 0.8 }
  },
  cabinet: {
    label: 'Wood Cabinet',
    icon: '🗄️',
    defaultColor: '#8B6B4A',
    description: 'Storage cabinet with brass door handles',
    boxSize: { w: 1.1, h: 1.4, d: 0.5 }
  },
  fireplace: {
    label: 'Fireplace',
    icon: '🔥',
    defaultColor: '#5A3A2A',
    description: 'Cosy stone fireplace with glowing embers',
    boxSize: { w: 2.0, h: 2.2, d: 0.6 }
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PRIMITIVE BUILDERS
// ─────────────────────────────────────────────────────────────────────────────
const DecorBuilders = {
  table(color = '#8B5E3C') {
    const g = _mk('a-entity');
    const dark = _shadeColor(color, -25);
    // Tabletop
    g.appendChild(_mk('a-box', {
      position: '0 0.75 0', width: '1.4', height: '0.06', depth: '0.7',
      color, material: 'roughness: 0.9'
    }));
    // 4 Legs
    [[-0.62,0,-0.3],[0.62,0,-0.3],[-0.62,0,0.3],[0.62,0,0.3]].forEach(([x,,z]) => {
      g.appendChild(_mk('a-box', {
        position: `${x} 0.375 ${z}`, width: '0.07', height: '0.75', depth: '0.07',
        color: dark, material: 'roughness: 0.9'
      }));
    });
    return g;
  },

  small_table(color = '#A0785A') {
    const g = _mk('a-entity');
    const dark = _shadeColor(color, -20);
    g.appendChild(_mk('a-box', {
      position: '0 0.55 0', width: '0.7', height: '0.05', depth: '0.5',
      color, material: 'roughness: 0.9'
    }));
    [[-0.3,0,-0.2],[0.3,0,-0.2],[-0.3,0,0.2],[0.3,0,0.2]].forEach(([x,,z]) => {
      g.appendChild(_mk('a-box', {
        position: `${x} 0.275 ${z}`, width: '0.05', height: '0.55', depth: '0.05',
        color: dark, material: 'roughness: 0.9'
      }));
    });
    return g;
  },

  shelf(color = '#7A5533') {
    const g = _mk('a-entity');
    const dark = _shadeColor(color, -20);
    g.appendChild(_mk('a-box', {
      position: '0 1.2 -0.18', width: '1.2', height: '2.4', depth: '0.05',
      color: dark, material: 'roughness: 0.95'
    }));
    [-0.575, 0.575].forEach(x => {
      g.appendChild(_mk('a-box', {
        position: `${x} 1.2 0`, width: '0.05', height: '2.4', depth: '0.36',
        color, material: 'roughness: 0.9'
      }));
    });
    [0.0, 0.6, 1.2, 1.8, 2.4].forEach(y => {
      g.appendChild(_mk('a-box', {
        position: `0 ${y} 0`, width: '1.15', height: '0.04', depth: '0.36',
        color, material: 'roughness: 0.9'
      }));
    });
    const bookColors = ['#C0392B','#2471A3','#1E8449','#8E44AD','#E67E22'];
    [0.3, 0.9, 1.5].forEach((sy, si) => {
      let bx = -0.45;
      for (let b = 0; b < 5; b++) {
        const bw = 0.04 + (b % 3) * 0.02;
        g.appendChild(_mk('a-box', {
          position: `${bx + bw/2} ${sy + 0.1} 0.04`,
          width: `${bw}`, height: '0.2', depth: '0.28',
          color: bookColors[(si * 5 + b) % 5],
          material: 'roughness: 1'
        }));
        bx += bw + 0.015;
      }
    });
    return g;
  },

  lamp(color = '#B8964A') {
    const g = _mk('a-entity');
    g.appendChild(_mk('a-cylinder', {
      position: '0 0.06 0', radius: '0.18', height: '0.12',
      color: _shadeColor(color, -30), material: 'roughness: 0.8; metalness: 0.3'
    }));
    g.appendChild(_mk('a-cylinder', {
      position: '0 0.9 0', radius: '0.025', height: '1.6',
      color: '#7A6040', material: 'roughness: 0.7; metalness: 0.2'
    }));
    g.appendChild(_mk('a-cylinder', {
      position: '0 1.76 0', radius: '0.28', height: '0.28',
      color, material: 'transparent: true; opacity: 0.9; side: double; roughness: 0.95'
    }));
    g.appendChild(_mk('a-light', {
      type: 'point', color: '#FFE4A0', intensity: '1.2', distance: '6',
      position: '0 1.7 0'
    }));
    return g;
  },

  plant(color = '#3A7D44') {
    const g = _mk('a-entity');
    g.appendChild(_mk('a-cylinder', {
      position: '0 0.18 0', radius: '0.18', height: '0.36',
      color: '#8B5E3C', material: 'roughness: 0.95'
    }));
    g.appendChild(_mk('a-cylinder', {
      position: '0 0.365 0', radius: '0.17', height: '0.02',
      color: '#5C3A1E', material: 'roughness: 1'
    }));
    g.appendChild(_mk('a-sphere', {
      position: '0 0.75 0', radius: '0.32',
      color, material: 'roughness: 1'
    }));
    g.appendChild(_mk('a-sphere', {
      position: '-0.18 0.65 0.1', radius: '0.2',
      color: _shadeColor(color, 15), material: 'roughness: 1'
    }));
    g.appendChild(_mk('a-sphere', {
      position: '0.15 0.7 -0.12', radius: '0.22',
      color: _shadeColor(color, -15), material: 'roughness: 1'
    }));
    return g;
  },

  rug(color = '#8B3A2A') {
    const g = _mk('a-entity');
    g.appendChild(_mk('a-plane', {
      position: '0 0.01 0', rotation: '-90 0 0',
      width: '2.4', height: '1.6',
      color, material: 'roughness: 1; side: double'
    }));
    g.appendChild(_mk('a-plane', {
      position: '0 0.015 0', rotation: '-90 0 0',
      width: '2.1', height: '1.3',
      color: _shadeColor(color, 20), material: 'roughness: 1; side: double'
    }));
    return g;
  },

  chair(color = '#6B4E3D') {
    const g = _mk('a-entity');
    const dark = _shadeColor(color, -20);
    g.appendChild(_mk('a-box', {
      position: '0 0.46 0', width: '0.56', height: '0.07', depth: '0.52',
      color, material: 'roughness: 0.9'
    }));
    g.appendChild(_mk('a-box', {
      position: '0 0.82 -0.23', width: '0.56', height: '0.74', depth: '0.06',
      color, material: 'roughness: 0.9'
    }));
    [[-0.22,0,-0.2],[0.22,0,-0.2],[-0.22,0,0.2],[0.22,0,0.2]].forEach(([x,,z]) => {
      g.appendChild(_mk('a-box', {
        position: `${x} 0.225 ${z}`, width: '0.05', height: '0.45', depth: '0.05',
        color: dark, material: 'roughness: 0.9'
      }));
    });
    [-0.26, 0.26].forEach(x => {
      g.appendChild(_mk('a-box', {
        position: `${x} 0.62 -0.05`, width: '0.05', height: '0.07', depth: '0.4',
        color: dark, material: 'roughness: 0.9'
      }));
    });
    return g;
  },

  cabinet(color = '#8B6B4A') {
    const g = _mk('a-entity');
    const dark = _shadeColor(color, -20);
    g.appendChild(_mk('a-box', {
      position: '0 0.65 0', width: '1.0', height: '1.3', depth: '0.42',
      color, material: 'roughness: 0.9'
    }));
    g.appendChild(_mk('a-box', {
      position: '-0.25 0.65 0.215', width: '0.46', height: '1.22', depth: '0.02',
      color: _shadeColor(color, 15), material: 'roughness: 0.85'
    }));
    g.appendChild(_mk('a-box', {
      position: '0.25 0.65 0.215', width: '0.46', height: '1.22', depth: '0.02',
      color: _shadeColor(color, 15), material: 'roughness: 0.85'
    }));
    [-0.07, 0.07].forEach(x => {
      g.appendChild(_mk('a-sphere', {
        position: `${x} 0.65 0.23`, radius: '0.025',
        color: '#B8964A', material: 'roughness: 0.3; metalness: 0.7'
      }));
    });
    g.appendChild(_mk('a-box', {
      position: '0 0.04 0', width: '1.02', height: '0.08', depth: '0.44',
      color: dark, material: 'roughness: 0.95'
    }));
    return g;
  },

  fireplace(color = '#5A3A2A') {
    const g = _mk('a-entity');
    const stone = '#6B6050';
    const dark = '#2A1A10';
    g.appendChild(_mk('a-box', {
      position: '0 1.0 0', width: '1.8', height: '2.0', depth: '0.3',
      color: stone, material: 'roughness: 1'
    }));
    g.appendChild(_mk('a-box', {
      position: '0 0.55 0.16', width: '1.0', height: '0.9', depth: '0.05',
      color: dark, material: 'roughness: 1'
    }));
    g.appendChild(_mk('a-box', {
      position: '0 2.06 0.06', width: '2.0', height: '0.12', depth: '0.38',
      color, material: 'roughness: 0.9'
    }));
    g.appendChild(_mk('a-box', {
      position: '0 0.06 0.2', width: '1.4', height: '0.12', depth: '0.5',
      color: stone, material: 'roughness: 1'
    }));
    g.appendChild(_mk('a-light', {
      type: 'point', color: '#FF6020', intensity: '1.2', distance: '5',
      position: '0 0.5 0.2'
    }));
    return g;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DECORATIONS MANAGER
// ─────────────────────────────────────────────────────────────────────────────
const Decorations = {
  list: [],
  selectedDecorId: null,
  _nextLocalId: 1,

  init() {
    this.bindEvents();
    this.renderPresetsGrid();
  },

  bindEvents() {
    const btnAddDecor = document.getElementById('btn-add-decor');
    const modal = document.getElementById('modal-add-decor');
    const btnClose = document.getElementById('btn-close-decor-modal');
    const btnCancel = document.getElementById('btn-cancel-decor');
    const form = document.getElementById('form-add-decor');

    const openModal = () => {
      if (modal) modal.classList.add('active');
    };
    const closeModal = () => {
      if (modal) modal.classList.remove('active');
      if (form) form.reset();
      this.renderPresetsGrid();
    };

    if (btnAddDecor) btnAddDecor.addEventListener('click', openModal);
    if (btnClose)    btnClose.addEventListener('click', closeModal);
    if (btnCancel)   btnCancel.addEventListener('click', closeModal);

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const palaceId = Palace.currentPalace ? Palace.currentPalace.id : 'palace_astronomy';
        const type = document.getElementById('decor-selected-type').value || 'table';
        const label = document.getElementById('decor-label').value.trim() || DECOR_PRESETS[type]?.label || 'Decoration';
        const color = document.getElementById('decor-color').value || DECOR_PRESETS[type]?.defaultColor;
        const x = parseFloat(document.getElementById('decor-pos-x').value) || 0;
        const y = parseFloat(document.getElementById('decor-pos-y').value) || 0;
        const z = parseFloat(document.getElementById('decor-pos-z').value) || 0;

        await this.place(palaceId, type, color, { x, y, z }, label);
        closeModal();
      });
    }

    // Color swatch quick pick
    const swatches = document.querySelectorAll('.decor-swatch');
    swatches.forEach(sw => {
      sw.addEventListener('click', () => {
        const c = sw.getAttribute('data-color');
        const colorInput = document.getElementById('decor-color');
        if (colorInput && c) colorInput.value = c;
      });
    });
  },

  renderPresetsGrid() {
    const container = document.getElementById('decor-presets-grid');
    if (!container) return;
    container.innerHTML = '';

    Object.entries(DECOR_PRESETS).forEach(([key, p], index) => {
      const card = document.createElement('div');
      card.className = `decor-card ${index === 0 ? 'active' : ''}`;
      card.setAttribute('data-type', key);
      card.innerHTML = `
        <div class="decor-card-icon">${p.icon}</div>
        <div class="decor-card-name">${p.label}</div>
        <div class="decor-card-desc">${p.description}</div>
      `;
      card.addEventListener('click', () => {
        document.querySelectorAll('.decor-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const typeInput = document.getElementById('decor-selected-type');
        const labelInput = document.getElementById('decor-label');
        const colorInput = document.getElementById('decor-color');
        if (typeInput) typeInput.value = key;
        if (labelInput) labelInput.value = p.label;
        if (colorInput) colorInput.value = p.defaultColor;
      });
      container.appendChild(card);
    });

    const typeInput = document.getElementById('decor-selected-type');
    const labelInput = document.getElementById('decor-label');
    const colorInput = document.getElementById('decor-color');
    if (typeInput) typeInput.value = 'table';
    if (labelInput) labelInput.value = DECOR_PRESETS.table.label;
    if (colorInput) colorInput.value = DECOR_PRESETS.table.defaultColor;
  },

  async loadForPalace(palaceId) {
    try {
      const res = await API.getDecorations(palaceId);
      this.list = (res && res.decorations) ? res.decorations : [];
    } catch (_) {
      this.list = [];
    }
    this.renderAll();
    this.syncEditPanelDecorList();
  },

  renderAll() {
    const container = document.getElementById('decorations-container');
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);

    this.list.forEach(decor => this._renderOne(decor));
    console.log(`[Decorations] Rendered ${this.list.length} decorations in room`);
  },

  _renderOne(decor) {
    const container = document.getElementById('decorations-container');
    if (!container) return;

    const pos = decor.position || { x: 0, y: 0, z: 0 };
    const sc  = decor.scale    || { x: 1, y: 1, z: 1 };
    const rot = decor.rotation || { x: 0, y: 0, z: 0 };
    const preset = DECOR_PRESETS[decor.type] || DECOR_PRESETS.table;

    const wrapper = _mk('a-entity', {
      id: `decor-${decor.id}`,
      position: `${pos.x} ${pos.y} ${pos.z}`,
      scale:    `${sc.x}  ${sc.y}  ${sc.z}`,
      rotation: `${rot.x} ${rot.y} ${rot.z}`,
      'data-decor-id': decor.id
    });

    const builder = DecorBuilders[decor.type] || DecorBuilders.table;
    const mesh = builder(decor.color || preset.defaultColor);
    wrapper.appendChild(mesh);

    // Clickable collider for edit mode raycast
    const bs = preset.boxSize || { w: 1.2, h: 1.0, d: 1.0 };
    const collider = _mk('a-box', {
      class: 'clickable-hotspot decor-collider',
      width: `${bs.w}`,
      height: `${bs.h}`,
      depth: `${bs.d}`,
      position: `0 ${bs.h / 2} 0`,
      material: 'transparent: true; opacity: 0; side: double; depthWrite: false',
      'decor-listener': `decorId: ${decor.id}`
    });
    wrapper.appendChild(collider);

    container.appendChild(wrapper);
  },

  async place(palaceId, type, color, position, label) {
    const preset = DECOR_PRESETS[type] || DECOR_PRESETS.table;
    const decor = {
      id: `decor_${Date.now()}_${this._nextLocalId++}`,
      palaceId,
      type,
      label: label || preset.label,
      color: color || preset.defaultColor,
      position: position || { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      rotation: { x: 0, y: 0, z: 0 }
    };

    try {
      const res = await API.createDecoration(palaceId, decor);
      if (res && res.decoration) decor.id = res.decoration.id;
    } catch (_) {}

    this.list.push(decor);
    this._renderOne(decor);
    this.syncEditPanelDecorList();
    App.showToast(`${preset.icon} "${decor.label}" placed in room!`, 'success');
    return decor;
  },

  async remove(decorId) {
    const d = this.list.find(x => x.id === decorId);
    if (!confirm(`Remove "${d ? d.label : 'this decoration'}" from the room?`)) return;

    try {
      await API.deleteDecoration(decorId);
    } catch (_) {}

    this.list = this.list.filter(x => x.id !== decorId);
    const el = document.getElementById(`decor-${decorId}`);
    if (el && el.parentNode) el.parentNode.removeChild(el);

    this.syncEditPanelDecorList();
    if (this.selectedDecorId === decorId) {
      this.selectedDecorId = null;
      if (typeof EditMode !== 'undefined') EditMode.hideEditPanel();
    }
    App.showToast('Decoration removed.', 'info');
  },

  async update(decorId, changes) {
    const d = this.list.find(x => x.id === decorId);
    if (!d) return;
    Object.assign(d, changes);

    try {
      await API.updateDecoration(decorId, changes);
    } catch (_) {}

    const el = document.getElementById(`decor-${decorId}`);
    if (el) {
      if (changes.position) el.setAttribute('position', `${changes.position.x} ${changes.position.y} ${changes.position.z}`);
      if (changes.scale)    el.setAttribute('scale',    `${changes.scale.x} ${changes.scale.y} ${changes.scale.z}`);
      if (changes.rotation) el.setAttribute('rotation', `${changes.rotation.x} ${changes.rotation.y} ${changes.rotation.z}`);
    }
    this.syncEditPanelDecorList();
  },

  selectForEdit(decorId) {
    const d = this.list.find(x => x.id === decorId);
    if (!d) return;
    this.selectedDecorId = decorId;

    const panel = document.getElementById('edit-panel');
    if (panel) panel.classList.add('active');

    // Show decor edit controls
    const modelControls = document.getElementById('edit-controls');
    const decorControls = document.getElementById('edit-decor-controls');
    const noSelection = document.getElementById('edit-no-selection');

    if (noSelection)   noSelection.style.display = 'none';
    if (modelControls) modelControls.style.display = 'none';
    if (decorControls) decorControls.style.display = 'block';

    const p = DECOR_PRESETS[d.type] || DECOR_PRESETS.table;
    const titleEl = document.getElementById('edit-decor-title');
    if (titleEl) titleEl.textContent = `${p.icon} ${d.label} (${d.type})`;

    const pos = d.position || { x: 0, y: 0, z: 0 };
    if (document.getElementById('edit-decor-pos-x')) document.getElementById('edit-decor-pos-x').value = pos.x;
    if (document.getElementById('edit-decor-pos-y')) document.getElementById('edit-decor-pos-y').value = pos.y;
    if (document.getElementById('edit-decor-pos-z')) document.getElementById('edit-decor-pos-z').value = pos.z;

    const sc = d.scale || { x: 1, y: 1, z: 1 };
    const sv = typeof sc === 'object' ? sc.x : parseFloat(sc) || 1;
    if (document.getElementById('edit-decor-scale-input')) document.getElementById('edit-decor-scale-input').value = sv;

    App.showToast(`Selected Decor: ${d.label}`, 'info');
  },

  applyEditPosition() {
    if (!this.selectedDecorId) return;
    const x = parseFloat(document.getElementById('edit-decor-pos-x').value) || 0;
    const y = parseFloat(document.getElementById('edit-decor-pos-y').value) || 0;
    const z = parseFloat(document.getElementById('edit-decor-pos-z').value) || 0;
    this.update(this.selectedDecorId, { position: { x, y, z } });
    App.showToast('Decor position updated!', 'success');
  },

  applyEditScale(val) {
    if (!this.selectedDecorId) return;
    const v = parseFloat(val);
    if (isNaN(v) || v <= 0) return;
    this.update(this.selectedDecorId, { scale: { x: v, y: v, z: v } });
  },

  syncEditPanelDecorList() {
    const listContainer = document.getElementById('edit-decor-list');
    if (!listContainer) return;
    listContainer.innerHTML = '';

    if (this.list.length === 0) {
      listContainer.innerHTML = `<div style="font-size:0.8rem; color:var(--text-muted); text-align:center; padding:0.5rem 0;">No decorations in this room yet.</div>`;
      return;
    }

    this.list.forEach(d => {
      const preset = DECOR_PRESETS[d.type] || DECOR_PRESETS.table;
      const row = document.createElement('div');
      row.className = 'decor-item-row';
      row.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.4rem; overflow:hidden;">
          <span>${preset.icon}</span>
          <span style="font-size:0.82rem; font-weight:600; color:#F5DEB3; white-space:nowrap; text-overflow:ellipsis; overflow:hidden;">${d.label}</span>
        </div>
        <div style="display:flex; gap:0.3rem;">
          <button class="btn btn-secondary btn-sm edit-decor-btn" style="padding:0.2rem 0.4rem; font-size:0.75rem;" title="Edit Position">📍</button>
          <button class="btn btn-danger btn-sm del-decor-btn" style="padding:0.2rem 0.4rem; font-size:0.75rem;" title="Remove">🗑️</button>
        </div>
      `;
      row.querySelector('.edit-decor-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectForEdit(d.id);
      });
      row.querySelector('.del-decor-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.remove(d.id);
      });
      row.addEventListener('click', () => this.selectForEdit(d.id));
      listContainer.appendChild(row);
    });
  }
};

window.DECOR_PRESETS = DECOR_PRESETS;
window.Decorations   = Decorations;

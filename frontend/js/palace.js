/**
 * MemoraXR Palace Manager — Home-Style Rectangular Rooms
 *
 * Room design:
 *  • Rectangular (W=18, D=12, H=3.2) — like a real home study/library room.
 *  • Warm materials: wood floor, cream-painted walls, off-white ceiling.
 *  • Soft warm lighting (no neon/glow).
 *  • Rooms can be chained: a doorway at the far wall leads to the next palace.
 *  • The room geometry is built dynamically so each palace can have its own
 *    wall color, floor color, and dimensions stored in the palace object.
 */

const Palace = {
  currentPalace: null,
  allPalaces: [],

  // Default room dimensions (in metres, overridable per-palace)
  defaultDimensions: { w: 18, d: 12, h: 3.2 },

  // ── Numbered Loci Positions & Camera Targets inside the room ────────────────
  lociPositions: {
    "1": { position: { x: -6, y: 1.4, z:  0 }, cameraTarget: { x: -6, y: 1.6, z:  2.2 } },
    "2": { position: { x: -3, y: 1.4, z:  0 }, cameraTarget: { x: -3, y: 1.6, z:  2.2 } },
    "3": { position: { x:  0, y: 1.4, z:  0 }, cameraTarget: { x:  0, y: 1.6, z:  2.2 } },
    "4": { position: { x:  3, y: 1.4, z:  0 }, cameraTarget: { x:  3, y: 1.6, z:  2.2 } },
    "5": { position: { x:  6, y: 1.4, z:  0 }, cameraTarget: { x:  6, y: 1.6, z:  2.2 } },
    "6": { position: { x: -4, y: 1.4, z: -3 }, cameraTarget: { x: -4, y: 1.6, z: -0.8 } },
    "7": { position: { x:  0, y: 1.4, z: -3 }, cameraTarget: { x:  0, y: 1.6, z: -0.8 } },
    "8": { position: { x:  4, y: 1.4, z: -3 }, cameraTarget: { x:  4, y: 1.6, z: -0.8 } },
    // Fallback aliases for legacy locus keys
    "entrance": { position: { x: -6, y: 1.4, z: 0 }, cameraTarget: { x: -6, y: 1.6, z: 2.2 } },
    "center":   { position: { x:  0, y: 1.4, z: 0 }, cameraTarget: { x:  0, y: 1.6, z: 2.2 } },
    "pedestal": { position: { x:  3, y: 1.4, z: 0 }, cameraTarget: { x:  3, y: 1.6, z: 2.2 } },
    "wall":     { position: { x:  6, y: 1.4, z: 0 }, cameraTarget: { x:  6, y: 1.6, z: 2.2 } },
    "balcony":  { position: { x: -4, y: 1.4, z: -3 }, cameraTarget: { x: -4, y: 1.6, z: -0.8 } }
  },

  // 5-8 default slot positions arranged in room
  slotPositions: [
    { x: -6,  y: 1.4, z:  0 },   // slot 0 (Locus 1)
    { x: -3,  y: 1.4, z:  0 },   // slot 1 (Locus 2)
    { x:  0,  y: 1.4, z:  0 },   // slot 2 (Locus 3)
    { x:  3,  y: 1.4, z:  0 },   // slot 3 (Locus 4)
    { x:  6,  y: 1.4, z:  0 },   // slot 4 (Locus 5)
    { x: -4,  y: 1.4, z: -3 },   // slot 5 (Locus 6)
    { x:  0,  y: 1.4, z: -3 },   // slot 6 (Locus 7)
    { x:  4,  y: 1.4, z: -3 },   // slot 7 (Locus 8)
  ],

  async loadPalace(palaceId = 'palace_astronomy') {
    try {
      let palace = null;

      const res = await API.getPalaceById(palaceId);
      if (res && res.palace) {
        palace = res.palace;
      } else {
        const listRes = await API.getPalaces();
        if (listRes && listRes.palaces) {
          const found = listRes.palaces.find(p => p.id === palaceId) || listRes.palaces[0];
          const cRes  = await API.getConceptsByPalace(found.id);
          palace = { ...found, concepts: cRes.concepts || [] };
        }
      }

      if (!palace) { App.showToast('Palace not found', 'error'); return; }
      this.currentPalace = palace;

      // Assign slot positions to concepts (preserving any manually set positions)
      this._assignSlots(palace.concepts || []);

      // Build the 3D room geometry
      this._buildRoom(palace);

      // Render 3D model hotspots
      Hotspots.renderHotspots(palace.concepts || []);

      // Load and render decorative items (tables, lamps, plants, shelves, etc.)
      if (typeof Decorations !== 'undefined') {
        Decorations.loadForPalace(palace.id);
      }

      // Update UI
      this._updateToolbar();
      this._teleportToEntrance(palace);

    } catch (err) {
      console.error('[Palace] loadPalace error:', err);
      App.showToast('Failed to load palace', 'error');
    }
  },

  // Assign slot positions to concepts only if they do not have a position already saved
  _assignSlots(concepts) {
    concepts.forEach((concept, idx) => {
      if (!concept.position || typeof concept.position.x !== 'number') {
        if (concept.location && this.lociPositions[concept.location]) {
          concept.position = { ...this.lociPositions[concept.location].position };
        } else {
          concept.position = { ...this.slotPositions[idx % this.slotPositions.length] };
        }
      }
    });
  },

  // ── Build rectangular room geometry ──────────────────────────────────────
  _buildRoom(palace) {
    const arch = document.getElementById('room-architecture');
    if (!arch) return;

    // Clear old room geometry
    while (arch.firstChild) arch.removeChild(arch.firstChild);

    const dim = {
      w: palace.roomWidth  || this.defaultDimensions.w,
      d: palace.roomDepth  || this.defaultDimensions.d,
      h: palace.roomHeight || this.defaultDimensions.h
    };

    // Per-palace customisable colours (fallback to warm defaults)
    const floorColor  = palace.floorColor  || '#C8A97A';  // warm wood
    const wallColor   = palace.wallColor   || '#EDE5D5';  // cream
    const ceilColor   = palace.ceilColor   || '#F7F4EE';  // off-white
    const trimColor   = palace.trimColor   || '#8B6B4A';  // dark wood trim

    const mk = (tag, attrs) => {
      const el = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      return el;
    };

    // ── FLOOR ──────────────────────────────────────────────────────────────
    arch.appendChild(mk('a-box', {
      id: 'main-room-floor',
      position: `0 -0.1 0`,
      width:    `${dim.w}`,
      height:   '0.2',
      depth:    `${dim.d}`,
      color:    floorColor,
      material: 'roughness: 0.95; metalness: 0'
    }));

    // Floor skirting / baseboard strip
    const hw = dim.w / 2, hd = dim.d / 2;
    [
      { pos: `0 0.04 ${hd}`,  w: dim.w, d: 0.06 },   // front
      { pos: `0 0.04 ${-hd}`, w: dim.w, d: 0.06 },   // back
      { pos: `${hw}  0.04 0`, w: 0.06,  d: dim.d },   // right
      { pos: `${-hw} 0.04 0`, w: 0.06,  d: dim.d },   // left
    ].forEach(s => arch.appendChild(mk('a-box', {
      position: s.pos,
      width:    `${s.w}`,
      height:   '0.08',
      depth:    `${s.d}`,
      color:    trimColor,
      material: 'roughness: 0.8'
    })));

    // ── CEILING ────────────────────────────────────────────────────────────
    arch.appendChild(mk('a-box', {
      position: `0 ${dim.h} 0`,
      width:    `${dim.w}`,
      height:   '0.15',
      depth:    `${dim.d}`,
      color:    ceilColor,
      material: 'roughness: 1; metalness: 0'
    }));

    // ── WALLS ─────────────────────────────────────────────────────────────
    // Back wall (no door)
    arch.appendChild(mk('a-box', {
      position: `0 ${dim.h / 2} ${-hd}`,
      width:    `${dim.w}`,
      height:   `${dim.h}`,
      depth:    '0.2',
      color:    wallColor,
      material: 'roughness: 1; side: front'
    }));
    // Left wall
    arch.appendChild(mk('a-box', {
      position: `${-hw} ${dim.h / 2} 0`,
      width:    '0.2',
      height:   `${dim.h}`,
      depth:    `${dim.d}`,
      color:    wallColor,
      material: 'roughness: 1; side: front'
    }));
    // Right wall
    arch.appendChild(mk('a-box', {
      position: `${hw} ${dim.h / 2} 0`,
      width:    '0.2',
      height:   `${dim.h}`,
      depth:    `${dim.d}`,
      color:    wallColor,
      material: 'roughness: 1; side: front'
    }));

    // ── FRONT WALL with doorway opening ──────────────────────────────────
    // Split into: left section, right section, lintel above door
    const doorW = 1.4, doorH = 2.4;
    const wallH = dim.h, wallW = dim.w;
    const sideW = (wallW - doorW) / 2;
    // Left piece
    arch.appendChild(mk('a-box', {
      position: `${-(sideW / 2 + doorW / 2)} ${wallH / 2} ${hd}`,
      width:    `${sideW}`,
      height:   `${wallH}`,
      depth:    '0.2',
      color:    wallColor,
      material: 'roughness: 1; side: front'
    }));
    // Right piece
    arch.appendChild(mk('a-box', {
      position: `${sideW / 2 + doorW / 2} ${wallH / 2} ${hd}`,
      width:    `${sideW}`,
      height:   `${wallH}`,
      depth:    '0.2',
      color:    wallColor,
      material: 'roughness: 1; side: front'
    }));
    // Lintel (above door)
    const lintelH = wallH - doorH;
    arch.appendChild(mk('a-box', {
      position: `0 ${doorH + lintelH / 2} ${hd}`,
      width:    `${doorW + 0.2}`,
      height:   `${lintelH}`,
      depth:    '0.22',
      color:    wallColor,
      material: 'roughness: 1; side: front'
    }));
    // Door frame trim
    arch.appendChild(mk('a-box', {
      position: `0 ${doorH / 2} ${hd}`,
      width:    `${doorW + 0.15}`,
      height:   `${doorH + 0.08}`,
      depth:    '0.08',
      color:    trimColor,
      material: 'roughness: 0.8'
    }));

    // ── CEILING LIGHT FIXTURE (central pendant) ────────────────────────
    arch.appendChild(mk('a-light', {
      id: 'ambient-light',
      type: 'ambient',
      color: '#FFF8EE',
      intensity: '0.75'
    }));
    arch.appendChild(mk('a-light', {
      id: 'accent-light',
      type: 'point',
      color: '#FFE4A0',
      intensity: '1.0',
      distance: '16',
      position: '0 3.0 0'
    }));
    // Corner lamps for warmth
    [[-6, 2.8, -4], [6, 2.8, -4]].forEach(([lx, ly, lz]) => {
      arch.appendChild(mk('a-light', {
        type: 'point',
        color: '#FFD070',
        intensity: '0.6',
        distance: '8',
        position: `${lx} ${ly} ${lz}`
      }));
    });

    // ── ROOM NAME PLACARD on back wall ────────────────────────────────
    const roomName = palace.name || 'Memory Room';
    const placard = document.createElement('a-entity');
    placard.setAttribute('position', `0 2.4 ${-hd + 0.15}`);
    const placardBg = mk('a-plane', {
      width: '4', height: '0.55',
      color: '#4A3322',
      material: 'roughness: 0.9; side: double'
    });
    const placardText = mk('a-text', {
      id: 'room-signboard-text',
      value: roomName.toUpperCase(),
      align: 'center',
      position: '0 0 0.03',
      scale: '0.9 0.9 0.9',
      color: '#F5DEB3',
      font: 'roboto',
      side: 'double'
    });
    placard.appendChild(placardBg);
    placard.appendChild(placardText);
    arch.appendChild(placard);

    // ── NEXT-ROOM DOORWAY PORTAL (clickable) ─────────────────────────
    if (palace.nextRoomId) {
      const portal = mk('a-entity', {
        position: `0 0 ${-hd + 0.25}`,
        class: 'clickable-hotspot room-portal',
        'data-next-room': palace.nextRoomId
      });
      const portalGlow = mk('a-plane', {
        width: `${doorW}`,
        height: `${doorH}`,
        position: `0 ${doorH / 2} 0`,
        color: '#FFF3DC',
        material: 'transparent: true; opacity: 0.18; side: double; emissive: #FFF3DC; emissiveIntensity: 0.3'
      });
      const portalLabel = mk('a-text', {
        value: '→ Next Room',
        align: 'center',
        position: `0 ${doorH + 0.25} 0`,
        scale: '0.7 0.7 0.7',
        color: '#A07850',
        font: 'roboto'
      });
      portal.appendChild(portalGlow);
      portal.appendChild(portalLabel);
      arch.appendChild(portal);

      // Wire up click to load next room
      portal.addEventListener('click', () => {
        Palace.loadPalace(palace.nextRoomId);
      });
    }

    // ── PREV-ROOM DOORWAY PORTAL (clickable, in front doorway) ────────
    if (palace.prevRoomId) {
      const label = mk('a-text', {
        value: '← Prev Room',
        align: 'center',
        position: `0 2.9 ${hd - 0.3}`,
        scale: '0.7 0.7 0.7',
        color: '#A07850',
        font: 'roboto'
      });
      const prevPortal = mk('a-plane', {
        class: 'clickable-hotspot',
        width: `${doorW}`,
        height: `${doorH}`,
        position: `0 ${doorH / 2} ${hd - 0.1}`,
        color: '#FFF3DC',
        material: 'transparent: true; opacity: 0.12; side: double'
      });
      prevPortal.addEventListener('click', () => {
        Palace.loadPalace(palace.prevRoomId);
      });
      arch.appendChild(label);
      arch.appendChild(prevPortal);
    }

    // Update a-sky to neutral dark (room is enclosed, sky barely visible)
    const sky = document.querySelector('a-sky');
    if (sky) sky.setAttribute('color', '#1A1208');

    // Theme badge
    const badge = document.getElementById('room-theme-badge');
    if (badge) {
      badge.textContent = (palace.theme || 'custom').toUpperCase();
      badge.className = 'tag-badge amber';
    }
  },

  _updateToolbar() {
    const t = document.getElementById('active-room-title');
    if (t && this.currentPalace) t.textContent = this.currentPalace.name;

    const sel = document.getElementById('locus-quick-jump');
    if (sel && this.currentPalace?.concepts) {
      sel.innerHTML = '<option value="">📍 Jump to Locus...</option>';
      this.currentPalace.concepts.forEach((c, i) => {
        const o = document.createElement('option');
        o.value = c.id;
        const locusNumber = c.location ? c.location : (i + 1);
        o.textContent = `Locus ${locusNumber}: ${c.title}`;
        sel.appendChild(o);
      });
    }
  },

  _teleportToEntrance(palace) {
    const dim = {
      d: palace.roomDepth || this.defaultDimensions.d
    };
    const rig = document.getElementById('camera-rig');
    if (rig) rig.setAttribute('position', `0 1.6 ${dim.d / 2 - 0.5}`);
  },

  teleportToLocus(key) {
    const rig = document.getElementById('camera-rig');
    if (!rig) return;

    if (this.currentPalace?.concepts) {
      const concept = this.currentPalace.concepts.find(c => c.id === key);
      if (concept && concept.position) {
        const p = concept.position;
        // Stand 2 units in front of the table, at eye level
        rig.setAttribute('position', `${p.x} 1.6 ${p.z + 2.2}`);
        Hotspots.selectConcept(concept.id);
        App.showToast(`Navigated to: ${concept.title}`, 'info');
      }
    }
  }
};

window.Palace = Palace;

/**
 * Decoration Controller
 * Persistent storage for room decorations, synced with mockStore and store.json.
 */

const mockStore = require("../services/mockStore");

let _seq = 1;

function _getAll(palaceId) {
  if (!Array.isArray(mockStore.decorations)) {
    mockStore.decorations = [];
  }
  return mockStore.decorations.filter(d => d.palaceId === palaceId);
}

exports.getDecorations = (req, res) => {
  const { palaceId } = req.params;
  const decorations = _getAll(palaceId);
  return res.json({ success: true, count: decorations.length, decorations });
};

exports.createDecoration = (req, res) => {
  const { palaceId } = req.params;
  const body = req.body;
  if (!Array.isArray(mockStore.decorations)) {
    mockStore.decorations = [];
  }

  const decoration = {
    id:       body.id || `decor_${Date.now()}_${_seq++}`,
    palaceId,
    type:     body.type     || 'table',
    label:    body.label    || body.type || 'Decoration',
    color:    body.color    || '#8B5E3C',
    position: body.position || { x: 0, y: 0, z: 0 },
    scale:    body.scale    || { x: 1, y: 1, z: 1 },
    rotation: body.rotation || { x: 0, y: 0, z: 0 },
    createdAt: new Date().toISOString()
  };

  mockStore.decorations.push(decoration);
  if (mockStore.saveToFile) mockStore.saveToFile();

  return res.status(201).json({ success: true, decoration });
};

exports.updateDecoration = (req, res) => {
  const { decorId } = req.params;
  if (!Array.isArray(mockStore.decorations)) mockStore.decorations = [];

  const d = mockStore.decorations.find(x => x.id === decorId);
  if (d) {
    Object.assign(d, req.body);
    if (mockStore.saveToFile) mockStore.saveToFile();
    return res.json({ success: true, decoration: d });
  }
  return res.status(404).json({ success: false, message: 'Decoration not found' });
};

exports.deleteDecoration = (req, res) => {
  const { decorId } = req.params;
  if (!Array.isArray(mockStore.decorations)) mockStore.decorations = [];

  const idx = mockStore.decorations.findIndex(x => x.id === decorId);
  if (idx !== -1) {
    mockStore.decorations.splice(idx, 1);
    if (mockStore.saveToFile) mockStore.saveToFile();
    return res.json({ success: true });
  }
  return res.status(404).json({ success: false, message: 'Decoration not found' });
};

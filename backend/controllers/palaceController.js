const db = require("../config/db");

exports.getPalaces = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || "user_001";
    const palaces = await db.getPalaces(userId);
    return res.json({ success: true, count: palaces.length, palaces });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPalaceById = async (req, res) => {
  try {
    const { palaceId } = req.params;
    const palace = await db.getPalaceById(palaceId);
    if (!palace) {
      return res.status(404).json({ success: false, message: "Palace not found" });
    }
    const concepts = await db.getConceptsByPalace(palaceId);
    return res.json({ success: true, palace: { ...palace, concepts } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createPalace = async (req, res) => {
  try {
    const { name, description, theme } = req.body;
    const userId = req.user?.id || req.body.userId || "user_001";

    if (!name || name.trim() === "") {
      return res.status(400).json({ success: false, message: "Palace name is required" });
    }

    const palace = await db.createPalace({
      name: name.trim(),
      description: description ? description.trim() : "",
      theme: theme || "modern_study",
      userId
    });

    return res.status(201).json({ success: true, message: "Palace created successfully", palace });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updatePalace = async (req, res) => {
  try {
    const { palaceId } = req.params;
    const updates = req.body;
    const updated = await db.updatePalace(palaceId, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Palace not found" });
    }
    return res.json({ success: true, message: "Palace updated successfully", palace: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deletePalace = async (req, res) => {
  try {
    const { palaceId } = req.params;
    const deleted = await db.deletePalace(palaceId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Palace not found" });
    }
    return res.json({ success: true, message: "Palace deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

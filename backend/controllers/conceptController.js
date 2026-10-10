const db = require("../config/db");

exports.getConceptsByPalace = async (req, res) => {
  try {
    const { palaceId } = req.params;
    const concepts = await db.getConceptsByPalace(palaceId);
    return res.json({ success: true, count: concepts.length, concepts });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createConcept = async (req, res) => {
  try {
    const { palaceId } = req.params;
    const userId = req.user?.id || req.body.userId || "user_001";
    const {
      title,
      description,
      mnemonic,
      location,
      position,
      modelUrl,
      modelScale,
      modelRotation,
      notes,
      imageUrl,
      tags,
      quizQuestion
    } = req.body;

    if (!title || title.trim() === "") {
      return res.status(400).json({ success: false, message: "Concept title is required" });
    }

    const concept = await db.createConcept(palaceId, {
      title: title.trim(),
      description: description || "",
      mnemonic: mnemonic || "",
      location: location || "entrance",
      position: position || { x: 0, y: 1.5, z: 0 },
      modelUrl: modelUrl || "",
      modelScale: modelScale || { x: 1, y: 1, z: 1 },
      modelRotation: modelRotation || { x: 0, y: 0, z: 0 },
      notes: notes || "",
      imageUrl: imageUrl || "",
      tags: tags || [],
      userId,
      quizQuestion
    });

    return res.status(201).json({ success: true, message: "Concept created successfully", concept });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateConcept = async (req, res) => {
  try {
    const { conceptId } = req.params;
    const updates = req.body;
    const updated = await db.updateConcept(conceptId, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Concept not found" });
    }
    return res.json({ success: true, message: "Concept updated successfully", concept: updated });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteConcept = async (req, res) => {
  try {
    const { conceptId } = req.params;
    const deleted = await db.deleteConcept(conceptId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Concept not found" });
    }
    return res.json({ success: true, message: "Concept deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

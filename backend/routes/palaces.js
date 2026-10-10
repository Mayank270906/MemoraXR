const express = require("express");
const router = express.Router();
const palaceController = require("../controllers/palaceController");
const conceptController = require("../controllers/conceptController");

// Palaces CRUD
router.get("/", palaceController.getPalaces);
router.get("/:palaceId", palaceController.getPalaceById);
router.post("/", palaceController.createPalace);
router.put("/:palaceId", palaceController.updatePalace);
router.delete("/:palaceId", palaceController.deletePalace);

// Nested Concept endpoints
router.get("/:palaceId/concepts", conceptController.getConceptsByPalace);
router.post("/:palaceId/concepts", conceptController.createConcept);

module.exports = router;

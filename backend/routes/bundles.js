const express = require("express");
const router = express.Router();
const bundleController = require("../controllers/bundleController");
const conceptController = require("../controllers/conceptController");
const { authOptional } = require("../middleware/auth");

// Bundle CRUD & Sharing
router.get("/", authOptional, bundleController.getBundles);
router.get("/shared/:shareToken", authOptional, bundleController.getBundleByShareToken);
router.get("/:bundleId", authOptional, bundleController.getBundleById);
router.post("/", authOptional, bundleController.createBundle);
router.put("/:bundleId", authOptional, bundleController.updateBundle);
router.delete("/:bundleId", authOptional, bundleController.deleteBundle);
router.post("/:bundleId/clone", authOptional, bundleController.cloneBundle);

// Hierarchical Notes (Subject -> Unit -> Chapter -> Topic -> Notes)
router.get("/:bundleId/nodes", authOptional, bundleController.getNodes);
router.post("/:bundleId/nodes", authOptional, bundleController.createNode);
router.put("/:bundleId/nodes/:nodeId", authOptional, bundleController.updateNode);
router.delete("/:bundleId/nodes/:nodeId", authOptional, bundleController.deleteNode);

// Knowledge Graph & Mind Map
router.get("/:bundleId/graph", authOptional, bundleController.getGraph);
router.post("/:bundleId/graph/edges", authOptional, bundleController.createGraphEdge);
router.delete("/:bundleId/graph/edges/:edgeId", authOptional, bundleController.deleteGraphEdge);

// Nested 3D Concept endpoints (backward-compatible with /api/palaces/:id/concepts)
router.get("/:palaceId/concepts", authOptional, conceptController.getConceptsByPalace);
router.post("/:palaceId/concepts", authOptional, conceptController.createConcept);

module.exports = router;

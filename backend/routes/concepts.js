const express = require("express");
const router = express.Router();
const conceptController = require("../controllers/conceptController");

router.put("/:conceptId", conceptController.updateConcept);
router.delete("/:conceptId", conceptController.deleteConcept);

module.exports = router;

const express = require("express");
const router = express.Router();
const flashcardController = require("../controllers/flashcardController");
const { authOptional } = require("../middleware/auth");

router.get("/", authOptional, flashcardController.getFlashcards);
router.post("/", authOptional, flashcardController.createFlashcard);
router.put("/:cardId", authOptional, flashcardController.updateFlashcard);
router.delete("/:cardId", authOptional, flashcardController.deleteFlashcard);
router.post("/:cardId/review", authOptional, flashcardController.reviewFlashcard);

module.exports = router;
